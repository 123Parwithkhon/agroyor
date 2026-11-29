import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildAnswer, localAnswer, PRESET_PROMPTS, weatherAdvice } from '../lib/ai/engine.ts';
import { PROBLEMS } from '../lib/ai/knowledge.ts';
import { findArea, findDistrict, findModel, findPrice, findQtyKg, parseQuery } from '../lib/ai/nlu.ts';
import { parseModelJson } from '../lib/ai/schema.ts';
import { AI_TEXT, LISTING_TEMPLATE, OPERATOR_TEXT, TYPE_TITLE, WORK_NAME } from '../lib/ai/texts.ts';
import type { AiSnapshot } from '../lib/ai/types.ts';
import type { DayWeather } from '../lib/weather.ts';

const SNAPSHOT: AiSnapshot = {
  today: '2026-12-01',
  catalog: [
    { id: 1, type: 'tractor', title: 'Трактор МТЗ-82', district: 'b-gafurov', price: 350, unit: 'hectare', withOperator: true, photo: null, rating: 4.8, radiusKm: null },
    { id: 5, type: 'sprayer', title: 'Опрыскиватель ОП-2000', district: 'istaravshan', price: 300, unit: 'day', withOperator: true, photo: null, rating: null, radiusKm: 60 },
    { id: 6, type: 'trailer', title: 'Прицеп 2ПТС-4', district: 'b-gafurov', price: 150, unit: 'day', withOperator: false, photo: null, rating: null, radiusKm: null },
    { id: 9, type: 'drone', title: 'Дрон DJI Agras T40', district: 'konibodom', price: 120, unit: 'hectare', withOperator: true, photo: null, rating: 5, radiusKm: 80 },
    { id: 11, type: 'tractor', title: 'Трактор ЮМЗ-6', district: 'spitamen', price: 300, unit: 'hectare', withOperator: true, photo: null, rating: null, radiusKm: null },
    { id: 12, type: 'other', title: 'Насоси обёрӣ (дизелӣ)', district: 'spitamen', price: 80, unit: 'day', withOperator: false, photo: null, rating: null, radiusKm: null },
    { id: 20, type: 'drone', title: 'Дрон DJI Agras T30', district: 'kulob', price: 110, unit: 'hectare', withOperator: true, photo: null, rating: null, radiusKm: null },
  ],
  prices: {
    date: '2026-11-30',
    markets: [
      { id: 1, name_tj: 'Хуҷанд', name_ru: 'Худжанд', name_en: 'Khujand' },
      { id: 2, name_tj: 'Истаравшан', name_ru: 'Истаравшан', name_en: 'Istaravshan' },
      { id: 3, name_tj: 'Исфара', name_ru: 'Исфара', name_en: 'Isfara' },
    ],
    rows: [
      {
        product: { id: 1, name_tj: 'Пиёз', name_ru: 'Лук', name_en: 'Onion', unit: 'kg' },
        cells: { 1: { price: 3.5, prev: 3.2 }, 2: { price: 2.8, prev: 2.8 }, 3: { price: 3.1, prev: 3.3 } },
      },
      {
        product: { id: 2, name_tj: 'Картошка', name_ru: 'Картофель', name_en: 'Potato', unit: 'kg' },
        cells: { 1: { price: 4, prev: 4 }, 2: { price: 4.1, prev: 4 }, 3: { price: 4, prev: null } },
      },
    ],
  },
};

const day = (date: string, over: Partial<DayWeather> = {}): DayWeather => ({
  date, rain: 0, tMax: 12, tMin: 2, wind: 2, gust: 4, morningHumidity: 60, soil: 0.2, sprayWindow: { from: 7, to: 12 }, ...over,
});
const WEEK: DayWeather[] = [
  day('2026-12-01', { rain: 12 }),
  day('2026-12-02', { rain: 4 }),
  day('2026-12-03'),
  day('2026-12-04'),
  day('2026-12-05', { wind: 9, gust: 14, sprayWindow: null }),
  day('2026-12-06'),
  day('2026-12-07'),
];

test('районы: падежи, сокращения и двусмысленные слова', () => {
  assert.equal(findDistrict('1.5 га лука в Б. Гафурове'), 'b-gafurov');
  assert.equal(findDistrict('нужно вспахать 3 га в Спитамене'), 'spitamen');
  assert.equal(findDistrict('Трактор, Исфара, 350'), 'isfara');
  assert.equal(findDistrict('рынок в Худжанде'), 'khujand');
  assert.equal(findDistrict('лук из Канибадама'), 'konibodom');
  assert.equal(findDistrict('майдон дар Бобоҷон Ғафуров'), 'b-gafurov');
  assert.equal(findDistrict('Кухистони Мастчох'), 'k-mastchoh');
  // «панҷ» — это «пять», а не район Пяндж
  assert.equal(findDistrict('панҷ гектар пиёз'), null);
  assert.equal(findDistrict('ноҳияи Панҷ'), 'panj');
});

test('числа: площадь, количество, цена с единицей, модель', () => {
  assert.equal(findArea('1.5 га лука'), 1.5);
  assert.equal(findArea('1,5 гектара'), 1.5);
  assert.equal(findArea('20 соток'), 0.2);
  assert.equal(findArea('3 ha of wheat'), 3);
  assert.equal(findArea('продам лук'), null);
  assert.equal(findQtyKg('5 тонн лука'), 5000);
  assert.equal(findQtyKg('800 кг'), 800);
  assert.deepEqual(findPrice('350 сомони за гектар'), { price: 350, unit: 'hectare' });
  assert.deepEqual(findPrice('300 с. в день'), { price: 300, unit: 'day' });
  assert.deepEqual(findPrice('40 somoni per hour'), { price: 40, unit: 'hour' });
  // «сейчас» — не «час»
  assert.equal(findPrice('стоит ли брать технику сейчас').unit, null);
  assert.equal(findModel('Трактор МТЗ-82 с плугом'), 'МТЗ-82');
  assert.equal(findModel('дрон dji agras t40'), 'DJI Agras t40');
});

test('намерение: четыре сценария по тексту', () => {
  assert.equal(parseQuery(PRESET_PROMPTS.advisor.ru).intent, 'advisor');
  assert.equal(parseQuery('нужно вспахать 3 га в Спитамене').intent, 'advisor');
  assert.equal(parseQuery(PRESET_PROMPTS.listing.ru).intent, 'listing');
  assert.equal(parseQuery(PRESET_PROMPTS.listing.tj).intent, 'listing');
  assert.equal(parseQuery(PRESET_PROMPTS.listing.en).intent, 'listing');
  assert.equal(parseQuery(PRESET_PROMPTS.market.ru).intent, 'market');
  assert.equal(parseQuery(PRESET_PROMPTS.market.en).intent, 'market');
  assert.equal(parseQuery('что это?', { hasImage: true }).intent, 'photo');
  const h = parseQuery(PRESET_PROMPTS.advisor.ru);
  assert.equal(h.crop, 'onion');
  assert.equal(h.areaHa, 1.5);
  assert.equal(h.district, 'b-gafurov');
  assert.ok(h.problems.includes('nitrogen'));
});

test('подбор: карточки из каталога, ближе и дешевле, со стоимостью на площадь', () => {
  const r = localAnswer({ text: 'нужно вспахать 3 га в Спитамене', lang: 'ru', hasImage: false, snapshot: SNAPSHOT, weather: WEEK, source: 'local', notice: null });
  assert.equal(r.intent, 'advisor');
  assert.ok(r.equipment.length > 0);
  assert.equal(r.equipment[0]!.title, 'Трактор ЮМЗ-6');
  assert.deepEqual(r.equipment[0]!.estimate, { total: 900, qty: 3, unit: 'hectare' });
  assert.ok(r.equipment.every((e) => e.type === 'tractor' || e.type === 'cultivator' || e.type === 'motoblock'));
  // Погода: 1–2 декабря дождь, пахать лучше 3-го
  assert.equal(r.weather?.bestDate, '2026-12-03');
  assert.equal(r.weather?.days[0]?.level, 'bad');
  assert.match(r.catalogHref ?? '', /work=plowing&region=sughd/);
});

test('совет по болезни: шаги из базы знаний и техника для опрыскивания рядом', () => {
  const r = localAnswer({ text: PRESET_PROMPTS.advisor.ru, lang: 'ru', hasImage: false, snapshot: SNAPSHOT, weather: WEEK, source: 'local', notice: null });
  assert.ok(r.bullets.length >= 3);
  assert.ok(r.equipment.some((e) => e.type === 'drone' || e.type === 'sprayer'));
  assert.ok(!r.equipment.some((e) => e.district === 'kulob'), 'Хатлон слишком далеко для Б. Гафурова');
  assert.equal(r.weather?.bestDate, '2026-12-03');
  assert.deepEqual(r.weather?.window, { from: 7, to: 12 });
});

test('объявление: поля, три языка и ссылка в форму', () => {
  const r = localAnswer({ text: PRESET_PROMPTS.listing.ru, lang: 'ru', hasImage: false, snapshot: SNAPSHOT, weather: null, source: 'local', notice: null });
  const l = r.listing!;
  assert.equal(l.type, 'tractor');
  assert.equal(l.title, 'Трактор МТЗ-82');
  assert.equal(l.district, 'isfara');
  assert.equal(l.price, 350);
  assert.equal(l.unit, 'hectare');
  assert.equal(l.withOperator, true);
  assert.deepEqual(l.missing, []);
  assert.ok(l.description.tj && l.description.ru && l.description.en);
  const q = new URL(l.applyHref, 'http://x').searchParams;
  assert.equal(q.get('district'), 'isfara');
  assert.equal(q.get('price'), '350');
  assert.equal(q.get('op'), '1');
});

test('рынок: лучший рынок с учётом перевозки, стрелки и прицеп из каталога', () => {
  const r = localAnswer({ text: PRESET_PROMPTS.market.ru, lang: 'ru', hasImage: false, snapshot: SNAPSHOT, weather: WEEK, source: 'local', notice: null });
  const m = r.market!;
  assert.equal(m.product, 'Лук');
  assert.equal(m.qtyKg, 5000);
  assert.equal(m.trips, 2);
  assert.equal(m.trailer?.title, 'Прицеп 2ПТС-4');
  assert.equal(m.rows[m.best]!.market, 'Худжанд');
  assert.equal(m.rows.find((x) => x.market === 'Худжанд')!.trend, 'up');
  assert.equal(m.rows.find((x) => x.market === 'Исфара')!.trend, 'down');
  assert.ok(m.rows.every((x) => x.net === Math.round(x.price * 5000 - x.transport)));
  assert.ok(r.weather, 'погода для перевозки');
});

test('фото без связи с моделью: честно говорим и даём вероятные причины по культуре', () => {
  const r = localAnswer({ text: 'пиёз', lang: 'tj', hasImage: true, snapshot: SNAPSHOT, weather: null, source: 'local', notice: null });
  assert.equal(r.intent, 'photo');
  assert.ok(r.diagnosis.length > 0);
  assert.ok(r.diagnosis.every((d) => d.confidence !== 'high'));
  assert.match(r.reply, /ИИ/);
});

test('демо-пресет фото: выверенный диагноз', () => {
  const r = localAnswer({ text: PRESET_PROMPTS.photo.ru, lang: 'ru', hasImage: false, snapshot: SNAPSHOT, weather: WEEK, source: 'demo', notice: null, preset: 'photo' });
  assert.equal(r.intent, 'photo');
  assert.equal(r.diagnosis[0]?.name, 'Луковый трипс');
  assert.equal(r.diagnosis[0]?.confidence, 'high');
});

test('ответ модели: текст от модели, факты — из данных', () => {
  const llm = parseModelJson('```json\n{"intent":"advisor","reply":"Совет модели.","bullets":["шаг"],"crop":"onion","district":"spitamen","areaHa":"2","works":["plowing","bad"],"equipmentTypes":["tractor","ufo"],"diagnosis":[],"product":null,"qtyKg":null,"listing":null}\n```');
  assert.ok(llm);
  assert.equal(llm.areaHa, 2);
  assert.deepEqual(llm.works, ['plowing']);
  assert.deepEqual(llm.equipmentTypes, ['tractor']);
  const hints = parseQuery('нужно вспахать поле');
  const r = buildAnswer({ lang: 'ru', text: '', hints: { ...hints, district: 'spitamen', areaHa: 2 }, llm, hasImage: false, snapshot: SNAPSHOT, weather: null, source: 'gemini', steps: [], notice: null });
  assert.equal(r.reply, 'Совет модели.');
  assert.equal(r.equipment[0]?.id, 11);
  assert.equal(parseModelJson('не json'), null);
  assert.equal(parseModelJson('{"foo":1}'), null);
});

test('погода: окно опрыскивания и перенос с ветреного дня', () => {
  const w = weatherAdvice([day('2026-12-01', { wind: 9, gust: 14, sprayWindow: null }), day('2026-12-02')], {
    work: 'spraying', today: '2026-12-01', place: 'X', lang: 'en',
  })!;
  assert.equal(w.days[0]!.level, 'bad');
  assert.equal(w.bestDate, '2026-12-02');
  assert.deepEqual(w.window, { from: 7, to: 12 });
  assert.match(w.summary, /07:00|7:00/);
});

const NOT_TAJIK = /[ыщцьЫЩЦЬ]/;
const CYRILLIC = /[Ѐ-ӿ]/;

test('тексты ИИ: таджикский без русских букв, английский без кириллицы', () => {
  const all: { tj: string; ru: string; en: string }[] = [
    ...Object.values(AI_TEXT), ...Object.values(WORK_NAME), ...Object.values(LISTING_TEMPLATE),
    ...Object.values(OPERATOR_TEXT), ...Object.values(TYPE_TITLE), ...Object.values(PRESET_PROMPTS),
    ...PROBLEMS.map((p) => p.name),
    ...PROBLEMS.flatMap((p) => p.actions.tj.map((tj, i) => ({ tj, ru: p.actions.ru[i]!, en: p.actions.en[i]! }))),
  ];
  for (const x of all) {
    assert.ok(!NOT_TAJIK.test(x.tj.replace(/плодожорка/g, '')), `tj: ${x.tj}`);
    assert.ok(!CYRILLIC.test(x.en), `en: ${x.en}`);
    assert.ok(x.tj && x.ru && x.en);
  }
});
