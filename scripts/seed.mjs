// Начальные данные: рынки, продукты, админ из ADMIN_PHONE/ADMIN_PASSWORD.
// Флаг --demo (локальная PGlite) или SEED_DEMO=1 (онлайн-база) добавляет демо-пользователей, технику и цены за 30 дней.
import {
  DEMO_BOOKINGS, DEMO_EQUIPMENT, DEMO_GROUPS, DEMO_PHOTOS, DEMO_REQUESTS, DEMO_SPECS, DEMO_TRIPS, DEMO_USERS, MARKET_FACTORS,
  demoEmail, demoPhone,
} from './lib/demo-data.mjs';
import { connectForScript } from './lib/local-db.mjs';
import { SCHOOL, shuffleQuestion } from './lib/school-data.mjs';
import { todayInDushanbe } from '../lib/format.ts';
import { hashPassword } from '../lib/password.ts';
import { normalizePhone } from '../lib/phone.ts';
import { resolveWorks } from '../lib/works.ts';

const PLACEHOLDER_PASSWORD = 'change-me-please';

// Онлайн-база (Neon) получает демо-данные только по явному SEED_DEMO=1 — например, для показа на выставке.
const demoOnline = process.env.SEED_DEMO === '1';
const demo = process.argv.includes('--demo') || demoOnline;
const { sql, local, close } = await connectForScript();

const MARKETS = [
  { tj: 'Хуҷанд', ru: 'Худжанд', en: 'Khujand' },
  { tj: 'Истаравшан', ru: 'Истаравшан', en: 'Istaravshan' },
  { tj: 'Исфара', ru: 'Исфара', en: 'Isfara' },
];

const PRODUCTS = [
  { tj: 'Пиёз', ru: 'Лук', en: 'Onion', base: 3 },
  { tj: 'Картошка', ru: 'Картофель', en: 'Potato', base: 4 },
  { tj: 'Сабзӣ', ru: 'Морковь', en: 'Carrot', base: 3 },
  { tj: 'Помидор', ru: 'Помидор', en: 'Tomato', base: 8 },
  { tj: 'Себ', ru: 'Яблоки', en: 'Apples', base: 7 },
  { tj: 'Қайса', ru: 'Курага', en: 'Dried apricots', base: 35 },
  { tj: 'Орд', ru: 'Мука', en: 'Flour', base: 6 },
  { tj: 'Гӯшти гов', ru: 'Говядина', en: 'Beef', base: 75 },
  { tj: 'Ангур', ru: 'Виноград', en: 'Grapes', base: 12 },
  { tj: 'Анор', ru: 'Гранат', en: 'Pomegranate', base: 15 },
  { tj: 'Бодиринг', ru: 'Огурцы', en: 'Cucumbers', base: 6 },
  { tj: 'Гандум', ru: 'Пшеница', en: 'Wheat', base: 4 },
];

async function seedMarkets() {
  const [{ count }] = await sql`SELECT count(*)::int AS count FROM markets`;
  if (count > 0) return console.log('Рынки уже есть — пропускаю');
  for (const [i, m] of MARKETS.entries()) {
    await sql`INSERT INTO markets (name_tj, name_ru, name_en, sort_order) VALUES (${m.tj}, ${m.ru}, ${m.en}, ${i + 1})`;
  }
  console.log(`✔ Рынки: ${MARKETS.length}`);
}

async function seedProducts() {
  // Добавляет недостающие продукты (по английскому названию); существующие не трогает
  let added = 0;
  for (const [i, p] of PRODUCTS.entries()) {
    const [exists] = await sql`SELECT 1 FROM products WHERE name_en = ${p.en}`;
    if (exists) continue;
    await sql`INSERT INTO products (name_tj, name_ru, name_en, unit, sort_order) VALUES (${p.tj}, ${p.ru}, ${p.en}, 'kg', ${i + 1})`;
    added++;
  }
  console.log(`✔ Продукты: ${PRODUCTS.length} (новых ${added})`);
}

// «Мактаби деҳқон»: добавляет недостающие курсы и уроки (по slug); правки админа не трогает
async function seedSchool() {
  let courses = 0;
  let lessons = 0;
  let q = 0;
  for (const [ci, c] of SCHOOL.entries()) {
    let [course] = await sql`SELECT id FROM courses WHERE slug = ${c.slug}`;
    if (!course) {
      [course] = await sql`
        INSERT INTO courses (slug, icon, sort_order, title_tj, title_ru, title_en, summary_tj, summary_ru, summary_en)
        VALUES (${c.slug}, ${c.icon}, ${(ci + 1) * 10}, ${c.title.tj}, ${c.title.ru}, ${c.title.en},
                ${c.summary.tj}, ${c.summary.ru}, ${c.summary.en})
        RETURNING id`;
      courses++;
    }
    for (const [li, l] of c.lessons.entries()) {
      const [exists] = await sql`SELECT 1 FROM lessons WHERE course_id = ${course.id} AND slug = ${l.slug}`;
      if (exists) continue;
      const [lesson] = await sql`
        INSERT INTO lessons (course_id, slug, sort_order, minutes, action_href,
                             title_tj, title_ru, title_en, body_tj, body_ru, body_en, tip_tj, tip_ru, tip_en)
        VALUES (${course.id}, ${l.slug}, ${(li + 1) * 10}, ${l.minutes}, ${l.action},
                ${l.title.tj}, ${l.title.ru}, ${l.title.en}, ${l.body.tj}, ${l.body.ru}, ${l.body.en},
                ${l.tip.tj}, ${l.tip.ru}, ${l.tip.en})
        RETURNING id`;
      lessons++;
      for (const [qi, raw] of l.quiz.entries()) {
        const x = shuffleQuestion(raw, ci * 7 + li * 3 + qi);
        await sql`
          INSERT INTO quiz_questions (lesson_id, sort_order, question_tj, question_ru, question_en,
                                      options_tj, options_ru, options_en, correct, explain_tj, explain_ru, explain_en)
          VALUES (${lesson.id}, ${(qi + 1) * 10}, ${x.q.tj}, ${x.q.ru}, ${x.q.en},
                  ${x.options.tj}, ${x.options.ru}, ${x.options.en}, ${x.correct},
                  ${x.explain.tj}, ${x.explain.ru}, ${x.explain.en})`;
        q++;
      }
    }
  }
  console.log(`✔ Школа: курсов ${SCHOOL.length} (новых ${courses}), новых уроков ${lessons}, вопросов ${q}`);
}

/** Демо-прогресс в школе: farmer7 прошёл почти всё (виден уровень «Мастер»), farmer8 — начал. */
async function seedDemoSchool(userIds) {
  const lessons = await sql`SELECT l.id FROM lessons l JOIN courses c ON c.id = l.course_id ORDER BY c.sort_order, l.sort_order`;
  const plan = [[7, 8], [8, 3], [5, 1]];
  for (const [n, count] of plan) {
    for (const l of lessons.slice(0, count)) {
      await sql`
        INSERT INTO lesson_progress (user_id, lesson_id, quiz_score, quiz_total, completed_at)
        VALUES (${userIds.get(n)}, ${l.id}, 3, 3, now() - make_interval(days => ${count}))
        ON CONFLICT DO NOTHING`;
    }
  }
  console.log('✔ Демо-прогресс в школе');
}

async function seedAdmin() {
  const phone = normalizePhone(process.env.ADMIN_PHONE ?? '');
  const password = process.env.ADMIN_PASSWORD ?? '';
  if (!phone || password.length < 8) {
    throw new Error('Задайте ADMIN_PHONE (+992XXXXXXXXX) и ADMIN_PASSWORD (не короче 8 символов) в .env');
  }
  if (password === PLACEHOLDER_PASSWORD) {
    // Пароль из .env.example в продакшене = открытая админка
    if (!local) throw new Error('ADMIN_PASSWORD всё ещё из .env.example — задайте свой пароль');
    console.warn('⚠ ADMIN_PASSWORD из .env.example — годится только для локальной разработки');
  }
  const hash = await hashPassword(password);
  // Почта админа (необязательно): по ней можно входить и восстанавливать пароль
  const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase() || null;
  // Существующему пользователю только добавляем роль admin (и почту, если её не было), пароль не трогаем
  await sql`
    INSERT INTO users (phone, name, password_hash, district, roles, email, email_verified_at)
    VALUES (${phone}, 'Admin', ${hash}, 'khujand', ARRAY['user', 'admin'], ${email}, ${email ? sql`now()` : null})
    ON CONFLICT (phone) DO UPDATE
      SET roles = (SELECT array_agg(DISTINCT r) FROM unnest(users.roles || ARRAY['admin']) AS r),
          email = coalesce(users.email, EXCLUDED.email),
          email_verified_at = coalesce(users.email_verified_at, EXCLUDED.email_verified_at)`;
  console.log(`✔ Админ: ${phone}${email ? `, ${email}` : ''}`);
}

async function upsertDemoUser(n, name, district, roles, hash) {
  const [row] = await sql`
    INSERT INTO users (phone, email, email_verified_at, name, password_hash, district, roles)
    VALUES (${demoPhone(n)}, ${demoEmail(n)}, now(), ${name}, ${hash}, ${district}, ${roles})
    ON CONFLICT (phone) DO UPDATE SET name = EXCLUDED.name, district = EXCLUDED.district,
      email = coalesce(users.email, EXCLUDED.email), email_verified_at = coalesce(users.email_verified_at, now())
    RETURNING id`;
  return row.id;
}

/** 'YYYY-MM-DD' со смещением в днях от сегодняшнего дня по Душанбе. */
function dayOffset(days) {
  const today = new Date(`${todayInDushanbe()}T00:00:00Z`);
  return new Date(today.getTime() + days * 86_400_000).toISOString().slice(0, 10);
}

/** Детерминированный «шум» 0..1 — одинаковые цены при каждом запуске, но без гладкой синусоиды. */
function noise(a, b, c) {
  const x = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return x - Math.floor(x);
}

async function seedDemoUsers(hash) {
  const ids = new Map();
  for (const u of DEMO_USERS) {
    ids.set(u.n, await upsertDemoUser(u.n, u.name, u.district, u.roles, hash));
  }
  console.log(`✔ Демо-пользователи: ${ids.size} (вход: farmerN@example.com или +992 90000000N, пароль demo1234)`);
  return ids;
}

async function seedDemoEquipment(userIds) {
  const ids = new Map();
  let added = 0;
  // Порядок вставки задаёт «свежесть»: первые в списке — самые новые
  for (const [i, e] of DEMO_EQUIPMENT.entries()) {
    const ownerId = userIds.get(e.owner);
    const [existing] = await sql`SELECT id FROM equipment WHERE owner_id = ${ownerId} AND title = ${e.title}`;
    if (existing) {
      // Обновляем описание и цену у ранее созданных демо-объявлений
      await sql`
        UPDATE equipment SET description = ${e.description}, price = ${e.price}, price_unit = ${e.unit},
               with_operator = ${e.op}, type = ${e.type}, district = ${e.district}, locality = ${e.locality ?? ''}
        WHERE id = ${existing.id}`;
      ids.set(e.key, existing.id);
      continue;
    }
    const [row] = await sql`
      INSERT INTO equipment (owner_id, type, title, description, district, locality, price, price_unit, with_operator, created_at)
      VALUES (${ownerId}, ${e.type}, ${e.title}, ${e.description}, ${e.district}, ${e.locality ?? ''}, ${e.price}, ${e.unit}, ${e.op},
              now() - make_interval(hours => ${i * 7}))
      RETURNING id`;
    ids.set(e.key, row.id);
    added++;
  }
  // Виды работ (как в приложении: не указаны — по виду техники) и характеристики
  for (const e of DEMO_EQUIPMENT) {
    const s = DEMO_SPECS[e.key] ?? {};
    await sql`
      UPDATE equipment SET works = ${resolveWorks(s.works ?? [], e.type)},
        work_width_m = ${s.width ?? null}, fuel_l_per_h = ${s.fuel ?? null},
        power_hp = ${s.power ?? null}, service_radius_km = ${s.radius ?? null},
        photos = ${DEMO_PHOTOS[e.key] ? [DEMO_PHOTOS[e.key]] : []}
      WHERE id = ${ids.get(e.key)}`;
  }
  console.log(`✔ Демо-техника: ${DEMO_EQUIPMENT.length} (новых ${added})`);
  return ids;
}

async function seedDemoBookings(userIds, equipmentIds) {
  // Брони добавляются только технике, у которой их ещё нет: повторный запуск ничего не дублирует,
  // а новые примеры появляются и в уже заполненной базе
  const withBookings = new Set(
    (await sql`SELECT DISTINCT equipment_id FROM bookings WHERE equipment_id = ANY(${[...equipmentIds.values()]})`)
      .map((r) => r.equipment_id),
  );
  let reviews = 0;
  let added = 0;
  for (const b of DEMO_BOOKINGS) {
    const equipmentId = equipmentIds.get(b.eq);
    if (withBookings.has(equipmentId)) continue;
    added++;
    const renterId = userIds.get(b.renter);
    const [{ owner_id: ownerId }] = await sql`SELECT owner_id FROM equipment WHERE id = ${equipmentId}`;
    const decided = b.status === 'pending' ? null : dayOffset(Math.min(b.from - 2, -1));
    const [booking] = await sql`
      INSERT INTO bookings (equipment_id, renter_id, start_date, end_date, status, note, created_at, decided_at)
      VALUES (${equipmentId}, ${renterId}, ${dayOffset(b.from)}, ${dayOffset(b.to)}, ${b.status}, ${b.note},
              ${dayOffset(Math.min(b.from - 3, -1))}::timestamptz, ${decided}::timestamptz)
      RETURNING id`;
    for (const r of b.reviews ?? []) {
      const author = r.by === 'renter' ? renterId : ownerId;
      const target = r.by === 'renter' ? ownerId : renterId;
      await sql`
        INSERT INTO reviews (booking_id, author_id, target_user_id, rating, text, created_at)
        VALUES (${booking.id}, ${author}, ${target}, ${r.rating}, ${r.text}, ${dayOffset(b.to + 1)}::timestamptz)`;
      reviews++;
    }
  }
  console.log(`✔ Демо-брони: новых ${added}, отзывов ${reviews}`);
}

async function seedDemoGroups(userIds, equipmentIds) {
  const [{ count }] = await sql`SELECT count(*)::int AS count FROM bookings WHERE group_open`;
  if (count > 0) return console.log('Демо-складчины уже есть — пропускаю');
  for (const g of DEMO_GROUPS) {
    const [b] = await sql`
      INSERT INTO bookings (equipment_id, renter_id, start_date, end_date, status, note, qty, group_open, group_target_ha, decided_at)
      VALUES (${equipmentIds.get(g.eq)}, ${userIds.get(g.organizer)}, ${dayOffset(g.from)}, ${dayOffset(g.to)},
              ${g.status}, ${g.note}, ${g.qty}, true, ${g.target},
              ${g.status === 'confirmed' ? dayOffset(-1) : null}::timestamptz)
      RETURNING id`;
    for (const j of g.joins) {
      await sql`INSERT INTO booking_joins (booking_id, user_id, area_ha) VALUES (${b.id}, ${userIds.get(j.user)}, ${j.area})`;
    }
  }
  console.log(`✔ Демо-складчины: ${DEMO_GROUPS.length}`);
}

async function seedDemoPrices(reporterId) {
  // Демо-цены — только по трём главным рынкам Согда (остальные заполняют репортёры)
  const markets = await sql`SELECT id FROM markets WHERE sort_order <= 3 ORDER BY sort_order, id`;
  const products = await sql`SELECT id, sort_order FROM products ORDER BY sort_order`;
  const rows = [];
  for (let day = 29; day >= 0; day--) {
    const date = dayOffset(-day);
    for (const [mi, m] of markets.entries()) {
      for (const p of products) {
        const base = PRODUCTS[p.sort_order - 1]?.base ?? 10;
        // Плавный тренд за месяц + ежедневный шум ±6% + разница рынков
        const trend = 1 + 0.07 * Math.sin((29 - day + p.id * 5) / 6);
        const daily = 1 + (noise(p.id, mi, day) - 0.5) * 0.12;
        const price = Math.round(base * trend * daily * (MARKET_FACTORS[mi] ?? 1) * 4) / 4;
        rows.push({ market_id: m.id, product_id: p.id, date, price, reporter_id: reporterId });
      }
    }
  }
  // Демо-цены демо-репортёра перезаписываются; цены других репортёров не трогаем
  const result = await sql`
    INSERT INTO prices ${sql(rows, 'market_id', 'product_id', 'date', 'price', 'reporter_id')}
    ON CONFLICT (market_id, product_id, date) DO UPDATE SET price = EXCLUDED.price
    WHERE prices.reporter_id = ${reporterId}`;
  console.log(`✔ Демо-цены: ${result.count} записей за 30 дней`);
}

async function seedDemoRequests(userIds, equipmentIds) {
  let added = 0;
  for (const r of DEMO_REQUESTS) {
    const [exists] = await sql`
      SELECT 1 FROM demand_requests WHERE user_id = ${userIds.get(r.user)} AND type = ${r.type} AND district = ${r.district}`;
    if (exists) continue;
    added++;
    const [row] = await sql`
      INSERT INTO demand_requests (user_id, type, district, need_date, area_ha, budget_per_ha, note, created_at, author_seen_at)
      VALUES (${userIds.get(r.user)}, ${r.type}, ${r.district}, ${dayOffset(r.from)}, ${r.area}, ${r.budget}, ${r.note},
              now() - interval '1 day', now() - interval '1 day')
      RETURNING id`;
    for (const key of r.respond ?? []) {
      const equipmentId = equipmentIds.get(key);
      const [{ owner_id: ownerId }] = await sql`SELECT owner_id FROM equipment WHERE id = ${equipmentId}`;
      await sql`INSERT INTO demand_responses (request_id, owner_id, equipment_id) VALUES (${row.id}, ${ownerId}, ${equipmentId})`;
    }
  }
  console.log(`✔ Демо-кличи: новых ${added}`);
}

async function seedDemoTrips(userIds) {
  const [{ count }] = await sql`SELECT count(*)::int AS count FROM trips`;
  if (count > 0) return console.log('Демо-рейсы уже есть — пропускаю');
  for (const tr of DEMO_TRIPS) {
    await sql`
      INSERT INTO trips (user_id, product_id, tons, from_district, market_id, trip_date)
      SELECT ${userIds.get(tr.user)}, p.id, ${tr.tons}, ${tr.from}, m.id, ${dayOffset(tr.day)}
      FROM products p, markets m WHERE p.name_en = ${tr.product} AND m.name_en = ${tr.market}
      ON CONFLICT DO NOTHING`;
  }
  console.log(`✔ Демо-рейсы: ${DEMO_TRIPS.length}`);
}

async function seedDemo() {
  const hash = await hashPassword('demo1234');
  const userIds = await seedDemoUsers(hash);
  const equipmentIds = await seedDemoEquipment(userIds);
  await seedDemoBookings(userIds, equipmentIds);
  await seedDemoGroups(userIds, equipmentIds);
  await seedDemoPrices(userIds.get(3));
  await seedDemoRequests(userIds, equipmentIds);
  await seedDemoTrips(userIds);
  await seedDemoSchool(userIds);
}

try {
  if (demo && !local && !demoOnline) {
    throw new Error('--demo разрешён только для локальной БД; для онлайн-базы задайте SEED_DEMO=1 (см. docs/DEPLOY.md)');
  }
  await seedMarkets();
  await seedProducts();
  await seedSchool();
  await seedAdmin();
  if (demo) await seedDemo();
} catch (err) {
  console.error('Ошибка сида:', err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  await close();
}
