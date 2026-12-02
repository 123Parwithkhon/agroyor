// Большая проверка AgroYor AI на живых вопросах: три языка, опечатки, числа словами, уточнения,
// сроки, подкормка, цена работы, «можно ли завтра». Данные — снимок демо-каталога и цен по 35 рынкам
// (tests/fixtures/ai-snapshot.json). Для каждого ответа на ТҶ/РУ/EN — общие требования качества.
// Добавляя возможность ИИ — добавьте сюда вопрос: этот файл ловит регрессии, которые не видны глазом.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { speechText } from '../components/ai/speech.ts';
import { localAnswer } from '../lib/ai/engine.ts';
import { parseQuery, toContext } from '../lib/ai/nlu.ts';
import type { AiResponse, AiSnapshot } from '../lib/ai/types.ts';
import type { DayWeather } from '../lib/weather.ts';

const SNAPSHOT = JSON.parse(readFileSync(new URL('./fixtures/ai-snapshot.json', import.meta.url), 'utf8')) as AiSnapshot;
const day = (date: string, over: Partial<DayWeather> = {}): DayWeather => ({
  date, rain: 0, tMax: 12, tMin: 2, wind: 2, gust: 4, morningHumidity: 60, soil: 0.2, sprayWindow: { from: 7, to: 12 }, ...over,
});
// 1 дек — дождь, 2 дек — сильный ветер, дальше — хорошие дни
const WEEK = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07'].map((d, i) =>
  day(d, i === 0 ? { rain: 9.4 } : i === 1 ? { wind: 9, gust: 14.6 } : {}),
);
const LANGS = ['tj', 'ru', 'en'] as const;

type Exp = {
  intent?: string; topic?: string; question?: string | null; day?: number | null;
  district?: string | null; crop?: string | null; area?: number | null; qty?: number | null; product?: string | null;
  equipment?: boolean; listingPrice?: number; listingType?: string; hasImage?: boolean; reply?: RegExp;
};

// Вопрос → что должен понять помощник (ответ проверяется на русском, качество текста — на всех трёх)
const CASES: [string, Exp][] = [
  // о проекте
  ['Расскажи об этом проекте', { intent: 'general', topic: 'about', reply: /AgroYor — платформа/ }],
  ['расскажи про агроёр', { intent: 'general', topic: 'about' }],
  ['Что такое AgroYor?', { intent: 'general', topic: 'about' }],
  ['что это за сайт', { intent: 'general', topic: 'about' }],
  ['Дар бораи AgroYor маълумот деҳ', { intent: 'general', topic: 'about' }],
  ['Tell me about this project', { intent: 'general', topic: 'about' }],
  ['что ты умеешь', { intent: 'general', topic: 'help' }],
  ['Ту чӣ кор карда метавонӣ?', { intent: 'general', topic: 'help' }],
  ['Как забронировать технику?', { intent: 'general', topic: 'howBook' }],
  ['Чӣ тавр трактор иҷора гирам?', { intent: 'general', topic: 'howBook' }],
  ['Как подать объявление?', { intent: 'general', topic: 'howList' }],
  ['how to list my tractor', { intent: 'general', topic: 'howList' }],
  ['забыл пароль', { intent: 'general', topic: 'register' }],
  ['откуда цены', { intent: 'general', topic: 'prices' }],
  ['это бесплатно?', { intent: 'general', topic: 'cost' }],
  ['работает без интернета?', { intent: 'general', topic: 'offline' }],
  ['кто создал этот сайт', { intent: 'general', topic: 'plans' }],
  ['привет', { intent: 'general', topic: 'greeting' }],
  ['Ташаккур', { intent: 'general', topic: 'thanks' }],
  ['asdfgh', { intent: 'general', topic: 'help' }],
  // подбор техники
  ['нужно вспахать 3 га в Спитамене', { intent: 'advisor', district: 'spitamen', area: 3, equipment: true }],
  ['нужен комбайн на 10 гектаров пшеницы в Зафарабаде', { intent: 'advisor', district: 'zafarobod', area: 10, crop: 'wheat', equipment: true }],
  ['1,5 га лука в Б. Гафурове, желтеют листья', { intent: 'advisor', district: 'b-gafurov', area: 1.5, crop: 'onion', equipment: true }],
  ['хлопок 5 га, тля, Джаббор Расулов', { intent: 'advisor', crop: 'cotton', area: 5, district: 'j-rasulov', equipment: true }],
  ['Барои 2 гектар пахта трактор лозим, ноҳияи Спитамен', { intent: 'advisor', crop: 'cotton', area: 2, district: 'spitamen', equipment: true }],
  ['need a tractor to plough 2 ha in Khujand', { intent: 'advisor', district: 'khujand', area: 2, equipment: true }],
  ['нужнен трактр в спитамени', { intent: 'advisor', district: 'spitamen', equipment: true }],
  // числа словами (голосовой ввод)
  ['нужно вспахать три гектара в Исфаре', { intent: 'advisor', area: 3, district: 'isfara', equipment: true }],
  ['полтора гектара лука', { crop: 'onion', area: 1.5 }],
  ['два с половиной гектара пшеницы', { crop: 'wheat', area: 2.5 }],
  ['ду гектар замин шудгор кардан лозим', { intent: 'advisor', area: 2, equipment: true }],
  ['two hectares of wheat', { crop: 'wheat', area: 2, reply: /октябр/ }],
  ['продать пять тонн лука', { intent: 'market', qty: 5000, product: 'Onion' }],
  ['панҷ тонна пиёз фурӯшам', { intent: 'market', qty: 5000, product: 'Onion' }],
  // сроки и подкормка
  ['когда сеять пшеницу?', { intent: 'advisor', question: 'timing', crop: 'wheat', reply: /октябр/ }],
  ['когда убирать хлопок', { intent: 'advisor', question: 'timing', crop: 'cotton', reply: /сентябрь/ }],
  ['Пахтаро кай кишт мекунанд?', { intent: 'advisor', question: 'timing', crop: 'cotton' }],
  ['when to plant potatoes', { intent: 'advisor', question: 'timing', crop: 'potato' }],
  ['когда сеять?', { intent: 'advisor', reply: /Для какой культуры/ }],
  ['чем подкормить пшеницу весной', { intent: 'advisor', question: 'feeding', crop: 'wheat', reply: /азот/ }],
  ['сколько удобрений нужно на гектар хлопка', { intent: 'advisor', question: 'feeding', crop: 'cotton' }],
  ['когда продавать лук', { intent: 'market', product: 'Onion' }],
  // новые культуры
  ['дыня 2 га, листья сохнут', { intent: 'advisor', crop: 'melon', area: 2 }],
  ['кукуруза 5 га посеять', { intent: 'advisor', crop: 'corn', area: 5, equipment: true }],
  ['рис нужен комбайн', { intent: 'advisor', crop: 'rice', equipment: true }],
  ['капуста гусеницы', { intent: 'advisor', crop: 'cabbage', reply: /Гусеницы/ }],
  ['харбуза 1 гектар', { crop: 'melon', area: 1 }],
  ['рисунок трактора', { crop: null }],
  // цена работы
  ['сколько стоит вспахать гектар?', { intent: 'advisor', question: 'price', reply: /от \d+\sс\. до \d+\sс\. за гектар/ }],
  ['сколько стоит вспахать 3 гектара', { question: 'price', area: 3, reply: /На 3 га — около/ }],
  ['какая средняя цена дрона за гектар', { intent: 'advisor', question: 'price', reply: /за гектар/ }],
  // можно ли завтра
  ['можно ли опрыскивать завтра в Спитамене?', { intent: 'advisor', question: 'canDo', day: 1, reply: /Завтра .*с оговорками.*Ближайший подходящий день — 3/ }],
  ['можно ли опрыскивать послезавтра', { question: 'canDo', day: 2, reply: /Послезавтра .*подходящий день/ }],
  ['можно ли сегодня пахать в Исфаре', { question: 'canDo', day: 0, reply: /Сегодня .*(с оговорками|не подходит)/ }],
  // «что посадить» — совет по сезону и месту, цены, техника
  ['у меня 2 гектара в Бободжан Гафурове, что посоветуешь посадить летом', { intent: 'advisor', question: 'whatToPlant', district: 'b-gafurov', area: 2, equipment: true, reply: /второй урожай.*кукуруза/ }],
  ['Ман дар Бобоҷон Ғафуров 2 гектар замин дорам, тобистон чӣ кишт кунам?', { intent: 'advisor', question: 'whatToPlant', district: 'b-gafurov', area: 2 }],
  ['I have 2 hectares in Khorog, what should I grow in spring?', { intent: 'advisor', question: 'whatToPlant', district: 'khorugh', area: 2 }],
  ['что посадить осенью в Исфаре', { question: 'whatToPlant', district: 'isfara', reply: /пшеница/ }],
  ['какую культуру выгодно выращивать', { intent: 'advisor', question: 'whatToPlant' }],
  ['нужно посадить картошку 2 га', { intent: 'advisor', question: null, crop: 'potato' }],
  // свободные вопросы — не путать с фото и техникой
  ['как работает фотосинтез?', { intent: 'general', question: 'open' }],
  ['what is photosynthesis', { intent: 'general', question: 'open' }],
  ['аксар вақт трактор лозим', { intent: 'advisor' }],
  // фото
  ['что с листьями?', { intent: 'photo', hasImage: true }],
  ['', { intent: 'photo', hasImage: true }],
  // объявление
  ['Трактор МТЗ-82 с плугом, Исфара, 350 сомони за гектар, работаю сам', { intent: 'listing', listingPrice: 350, listingType: 'tractor', district: 'isfara' }],
  ['сдаю комбайн Нива СК-5 в Зафарабаде 600 сомони за гектар', { intent: 'listing', listingPrice: 600, listingType: 'harvester', district: 'zafarobod' }],
  ['У меня есть прицеп 2ПТС-4, Гафуров, 150 в день', { intent: 'listing', listingPrice: 150, listingType: 'trailer', district: 'b-gafurov' }],
  ['Трактор МТЗ-82 дорам, Исфара, 350 сомонӣ барои гектар, худам кор мекунам', { intent: 'listing', listingPrice: 350, listingType: 'tractor' }],
  ['I rent out my MTZ-82 tractor in Isfara, 350 somoni per hectare', { intent: 'listing', listingPrice: 350, listingType: 'tractor' }],
  // рынок
  ['Где выгоднее продать 5 тонн лука из Канибадама?', { intent: 'market', product: 'Onion', qty: 5000, district: 'konibodom' }],
  ['цена картошки в Худжанде', { intent: 'market', product: 'Potato' }],
  ['Дар куҷо 3 тонна картошкаро фурӯшам?', { intent: 'market', product: 'Potato', qty: 3000 }],
  ['where to sell 4 tons of onions', { intent: 'market', product: 'Onion', qty: 4000 }],
  ['почём урюк', { intent: 'market', product: 'Dried apricots' }],
  ['стоит ли брать прицеп на этой неделе', { intent: 'market' }],
];

// Уточнения: [первый вопрос, второй, ожидание]
const DIALOGS: [string, string, Exp & { followUp: boolean }][] = [
  ['нужно вспахать 3 га в Спитамене', 'а в Исфаре?', { followUp: true, intent: 'advisor', district: 'isfara', area: 3, equipment: true }],
  ['нужно вспахать 3 га в Спитамене', 'а пять гектаров?', { followUp: true, intent: 'advisor', district: 'spitamen', area: 5 }],
  ['Где выгоднее продать 5 тонн лука из Канибадама?', 'а картошку?', { followUp: true, intent: 'market', product: 'Potato', qty: 5000 }],
  ['Где выгоднее продать 5 тонн лука из Канибадама?', 'а из Исфары?', { followUp: true, intent: 'market', district: 'isfara' }],
  ['Дар куҷо 3 тонна картошкаро фурӯшам?', 'дар Исфара чӣ?', { followUp: true, intent: 'market', district: 'isfara', qty: 3000 }],
  ['need a tractor to plough 2 ha in Khujand', 'what about Isfara?', { followUp: true, district: 'isfara', area: 2 }],
  ['нужно вспахать 3 га в Спитамене', 'Где выгоднее продать 5 тонн лука?', { followUp: false, intent: 'market' }],
  ['нужно вспахать 3 га в Спитамене', 'Расскажи об этом проекте', { followUp: false, intent: 'general', topic: 'about' }],
  ['Расскажи об этом проекте', 'а в Исфаре?', { followUp: false, intent: 'general' }],
];

const NOT_TAJIK = /[ыщцьЫЩЦЬ]/;
const CYR = /[Ѐ-ӿ]/;
// Названия из каталога — как написал владелец; проверяем только наши тексты
const CATALOG_WORDS = /Трактор|ЮМЗ|МТЗ|Беларус|Нива|[Пп]рицеп|Дрон|Сеялка|Культиватор|Опрыскиватель|Комбайн|Мотоблок|Насос\S*|Плуг|Борона|Газель/g;

/** Общие требования к любому ответу; возвращает список нарушений. */
function quality(r: AiResponse, lang: string): string[] {
  const bad: string[] = [];
  const texts = [r.title, r.reply, ...r.bullets, ...r.facts.map((f) => `${f.label} ${f.value}`), ...r.links.map((l) => l.label),
    r.weather?.summary ?? '', ...r.equipment.map((e) => e.reason), r.notice ?? ''];
  for (const t of texts) {
    if (/undefined|NaN|null|\{[a-z]+\}|\[object/.test(t)) bad.push(`[${lang}] мусор: ${t}`);
    if (lang === 'tj' && NOT_TAJIK.test(t.replace(CATALOG_WORDS, ''))) bad.push(`[tj] русские буквы: ${t}`);
  }
  // Дробные числа в таджикском и русском — с запятой («7,2 мм», а не «7.2 мм»)
  if (lang !== 'en') {
    for (const t of [r.reply, ...r.bullets, r.weather?.summary ?? '', ...(r.weather?.days.map((d) => d.note ?? '') ?? [])]) {
      if (/\d\.\d+\s?(мм|м\/с|°|га)/.test(t)) bad.push(`[${lang}] точка вместо запятой: ${t}`);
    }
  }
  if (!r.reply.trim()) bad.push(`[${lang}] пустой ответ`);
  if (r.reply.length > 900) bad.push(`[${lang}] ответ длиннее 900 (${r.reply.length})`);
  if (lang === 'en') {
    for (const t of [r.title, r.reply, ...r.bullets]) {
      const own = t.replace(/[«"“][^»"”]*[»"”]/g, '').replace('ТҶ / РУ', '');
      if (CYR.test(own)) bad.push(`[en] кириллица: ${t}`);
    }
  }
  const said = speechText(r);
  if (!said || /[▲▼«»]/.test(said)) bad.push(`[${lang}] озвучка: ${said.slice(0, 60)}`);
  return bad;
}

function check(q: string, e: Exp, h: ReturnType<typeof parseQuery>, r: AiResponse): string[] {
  const bad: string[] = [];
  const cmp = (name: string, want: unknown, got: unknown) => {
    if (want !== undefined && want !== got) bad.push(`${name}: ждали ${JSON.stringify(want)}, получили ${JSON.stringify(got)}`);
  };
  cmp('сценарий', e.intent, h.intent);
  cmp('тема', e.topic, h.topic);
  cmp('вопрос', e.question, h.question);
  cmp('день', e.day, h.day);
  cmp('район', e.district, h.district);
  cmp('культура', e.crop, h.crop);
  cmp('площадь', e.area, h.areaHa);
  cmp('количество', e.qty, h.qtyKg);
  cmp('продукт', e.product, h.product);
  if (e.equipment && r.equipment.length === 0) bad.push('нет карточек техники');
  if (e.listingPrice !== undefined) {
    cmp('цена объявления', e.listingPrice, r.listing?.price);
    cmp('вид техники', e.listingType, r.listing?.type);
  }
  if (e.intent === 'market' && e.product && !r.market) bad.push('нет таблицы рынков');
  if (r.market && r.market.rows.length > 5) bad.push(`рынков в таблице ${r.market.rows.length} (больше 5 ближайших)`);
  if (e.reply && !e.reply.test(r.reply)) bad.push(`ответ без ${e.reply}: ${r.reply.slice(0, 160)}`);
  return bad.map((b) => `«${q}»: ${b}`);
}

const answer = (text: string, lang: (typeof LANGS)[number], hasImage = false, context: ReturnType<typeof toContext> | null = null) =>
  localAnswer({ text, lang, hasImage, snapshot: SNAPSHOT, weather: WEEK, source: 'local', notice: null, context });

test(`ИИ: ${CASES.length} живых вопросов — понимание и ответ`, () => {
  const bad: string[] = [];
  for (const [q, e] of CASES) bad.push(...check(q, e, parseQuery(q, { hasImage: e.hasImage }), answer(q, 'ru', !!e.hasImage)));
  assert.deepEqual(bad, []);
});

test('ИИ: каждый ответ на ТҶ / РУ / EN без мусора, русских букв в таджикском и кириллицы в английском', () => {
  const bad: string[] = [];
  for (const [q, e] of CASES) for (const lang of LANGS) bad.push(...quality(answer(q, lang, !!e.hasImage), lang).map((b) => `«${q}» ${b}`));
  assert.deepEqual(bad, []);
});

test(`ИИ: ${DIALOGS.length} диалогов — уточнение продолжает прошлый вопрос`, () => {
  const bad: string[] = [];
  for (const [first, second, e] of DIALOGS) {
    const ctx = toContext(parseQuery(first));
    const h = parseQuery(second, { context: ctx });
    const q = `${first} → ${second}`;
    if (h.followUp !== e.followUp) bad.push(`«${q}»: уточнение ${h.followUp}, ждали ${e.followUp}`);
    bad.push(...check(q, e, h, answer(second, 'ru', false, ctx)));
    for (const lang of LANGS) bad.push(...quality(answer(second, lang, false, ctx), lang).map((b) => `«${q}» ${b}`));
  }
  assert.deepEqual(bad, []);
});

test('ИИ: странный и вредный ввод не ломает разбор и ответ', () => {
  const inputs = [
    '', ' ', '?', '🚜🚜🚜', '<script>alert(1)</script>', "'; DROP TABLE equipment; --", '\u0000\u0007​',
    'а'.repeat(1000), '9'.repeat(900), 'пять '.repeat(200), 'гектар '.repeat(150), 'трактор трактор трактор в в в',
    'Ҳ ҳ ҳ ғ қ ҷ ӣ ӯ', 'NaN undefined null {crop}', '1e309 га', '-5 га', '0 тонн лука', '999999999 тонн лука',
  ];
  for (const text of inputs) {
    for (const lang of LANGS) {
      const t0 = performance.now();
      const r = answer(text, lang);
      assert.ok(performance.now() - t0 < 200, `медленно: «${text.slice(0, 20)}»`);
      assert.ok(r.reply.trim().length > 0, `пустой ответ: «${text.slice(0, 20)}»`);
      assert.ok(!/undefined|NaN|\[object/.test(r.reply), `мусор: «${text.slice(0, 20)}» → ${r.reply.slice(0, 80)}`);
    }
  }
  // Отрицательные и огромные числа не превращаются в площадь или количество
  assert.equal(parseQuery('-5 га').areaHa, 5);
  assert.equal(parseQuery('0 тонн лука').qtyKg, null);
  assert.equal(parseQuery('999999999 тонн лука').qtyKg, null);
});
