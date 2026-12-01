import 'server-only';
import { db } from '@/lib/db';
import {
  DEMO_BASE_PRICES, DEMO_PRICE_HISTORY_DAYS, DEMO_REPORTER_PHONE, addDaysIso, demoPrice,
} from '@/lib/demo-prices';
import { todayInDushanbe } from '@/lib/format';

/**
 * Демо-цены всегда «на сегодня»: если в базе есть демо-репортёр, а его последние цены старше сегодняшнего дня,
 * досоздаём недостающие дни по формуле lib/demo-prices.ts (меняются каждые 2 дня).
 * Цены настоящих репортёров не трогаем (ON CONFLICT DO NOTHING). Проверка — один раз в день на процесс.
 * Выключить: DEMO_PRICES=0.
 */
let state: { day: string; run: Promise<void> } | null = null;

export function ensureDemoPrices(): Promise<void> {
  if (process.env.DEMO_PRICES === '0') return Promise.resolve();
  const day = todayInDushanbe();
  if (state?.day === day) return state.run;
  const run = topUp(day).catch((err) => {
    console.error('Демо-цены: не удалось обновить до сегодня:', err instanceof Error ? err.message : err);
    state = null; // попробуем при следующем запросе
  });
  state = { day, run };
  return run;
}

async function topUp(today: string): Promise<void> {
  const sql = db();
  const [reporter] = await sql<{ id: number }[]>`SELECT id FROM users WHERE phone = ${DEMO_REPORTER_PHONE}`;
  if (!reporter) return; // настоящая база без демо-данных
  // Каждый активный рынок — со своей последней демо-датой (рынки по всей стране, не только Согд)
  const markets = await sql<{ id: number; sort_order: number; last: string | null }[]>`
    SELECT m.id, m.sort_order,
           (SELECT max(date) FROM prices x WHERE x.market_id = m.id AND x.reporter_id = ${reporter.id}) AS last
    FROM markets m WHERE m.active ORDER BY m.sort_order, m.id`;
  const products = await sql<{ id: number; name_en: string }[]>`SELECT id, name_en FROM products`;
  const oldest = addDaysIso(today, -(DEMO_PRICE_HISTORY_DAYS - 1));
  type Row = { market_id: number; product_id: number; date: string; price: number; reporter_id: number };
  let rows: Row[] = [];
  const flush = async () => {
    if (rows.length === 0) return;
    await sql`
      INSERT INTO prices ${sql(rows, 'market_id', 'product_id', 'date', 'price', 'reporter_id')}
      ON CONFLICT (market_id, product_id, date) DO NOTHING`;
    rows = [];
  };
  for (const m of markets) {
    if (m.last !== null && m.last >= today) continue;
    for (let date = m.last !== null && m.last >= oldest ? addDaysIso(m.last, 1) : oldest; date <= today; date = addDaysIso(date, 1)) {
      for (const p of products) {
        const base = DEMO_BASE_PRICES[p.name_en];
        if (base === undefined) continue; // продукт добавил админ — демо-цен у него нет
        rows.push({ market_id: m.id, product_id: p.id, date, price: demoPrice(base, p.id, m.sort_order, date), reporter_id: reporter.id });
      }
    }
    if (rows.length >= 2000) await flush();
  }
  await flush();
}
