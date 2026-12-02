import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildAnswer, displayTitle, localAnswer, mergeHints, PRESET_PROMPTS, weatherAdvice } from '../lib/ai/engine.ts';
import { PROBLEMS } from '../lib/ai/knowledge.ts';
import { cleanContext, findArea, findDistrict, findModel, findPrice, findQtyKg, fixTypos, parseQuery, toContext } from '../lib/ai/nlu.ts';
import { parseModelJson } from '../lib/ai/schema.ts';
import { AI_TOPICS, topicAnswer } from '../lib/ai/about-kb.ts';
import { chunks, speechText } from '../components/ai/speech.ts';
import { generateContentAudio, interactionAudio, pcmToWav, tajikForRussianVoice, toWav } from '../lib/ai/tts-format.ts';
import { AI_TEXT, LISTING_TEMPLATE, OPERATOR_TEXT, TYPE_TITLE, WORK_NAME } from '../lib/ai/texts.ts';
import type { AiSnapshot, LlmOutput } from '../lib/ai/types.ts';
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

// ---------- Вопросы о проекте и озвучка ----------

test('вопросы о проекте: тема и сценарий general на трёх языках', () => {
  const cases: [string, string][] = [
    ['Расскажи об этом проекте', 'about'],
    ['что за сайт AgroYor?', 'about'],
    ['Дар бораи ин лоиҳа нақл кун', 'about'],
    ['Tell me about this project', 'about'],
    ['что ты умеешь?', 'help'],
    ['Ту кистӣ?', 'help'],
    ['Как забронировать трактор?', 'howBook'],
    ['как подать объявление о своей технике', 'howList'],
    ['Откуда берутся цены и как часто обновляются?', 'prices'],
    ['это бесплатно?', 'cost'],
    ['Работает без интернета?', 'offline'],
    ['Привет', 'greeting'],
    ['Раҳмат!', 'thanks'],
    ['Where do prices come from?', 'prices'],
  ];
  for (const [q, topic] of cases) {
    const h = parseQuery(q);
    assert.equal(h.intent, 'general', q);
    assert.equal(h.topic, topic, q);
  }
});

test('вопросы о проекте не перехватывают рабочие сценарии', () => {
  assert.equal(parseQuery('Привет, нужно вспахать 3 га в Спитамене').intent, 'advisor');
  assert.equal(parseQuery('Расскажи о болезнях лука, листья желтеют').intent, 'advisor');
  assert.equal(parseQuery(PRESET_PROMPTS.listing.ru).intent, 'listing');
  assert.equal(parseQuery(PRESET_PROMPTS.market.tj).intent, 'market');
  assert.equal(parseQuery('Расскажи о проекте', { hasImage: true }).intent, 'photo');
  // Непонятный вопрос — справка о том, что умеет помощник
  const h = parseQuery('сколько будет дважды два');
  assert.equal(h.intent, 'general');
  assert.equal(h.topic, 'help');
});

test('ответ о проекте: живые числа, ссылки, без погоды и техники', () => {
  const r = localAnswer({ text: 'Расскажи об этом проекте', lang: 'ru', hasImage: false, snapshot: SNAPSHOT, weather: WEEK, source: 'local', notice: null });
  assert.equal(r.intent, 'general');
  assert.match(r.reply, /AgroYor — платформа/);
  assert.ok(r.bullets.some((b) => b.includes(String(SNAPSHOT.catalog.length))));
  assert.ok(r.links.some((l) => l.href === '/about'));
  assert.equal(r.weather, null);
  assert.equal(r.equipment.length, 0);
  const tj = localAnswer({ text: 'Чӣ тавр иҷора гирам?', lang: 'tj', hasImage: false, snapshot: SNAPSHOT, weather: null, source: 'local', notice: null });
  assert.equal(tj.intent, 'general');
  assert.match(tj.reply, /тақвим/);
});

test('база знаний о проекте: все темы на трёх языках, таджикский без русских букв', () => {
  for (const topic of AI_TOPICS) {
    for (const lang of ['tj', 'ru', 'en'] as const) {
      const a = topicAnswer(topic, lang, { listings: 7, markets: 3 });
      assert.ok(a.reply.length > 20, `${topic}/${lang}`);
      assert.ok(!a.reply.includes('{'), `${topic}/${lang}: подстановка`);
      if (lang === 'tj') for (const t of [a.reply, ...a.bullets]) assert.ok(!NOT_TAJIK.test(t), `tj ${topic}: ${t}`);
      if (lang === 'en') for (const t of [a.reply, ...a.bullets, ...a.links.map((l) => l.label)]) assert.ok(!CYRILLIC.test(t.replace(/ТҶ \/ РУ/g, '')), `en ${topic}: ${t}`);
    }
  }
});

test('озвучка: текст без значков, длинный ответ — на короткие фразы', () => {
  const r = localAnswer({ text: PRESET_PROMPTS.market.ru, lang: 'ru', hasImage: false, snapshot: SNAPSHOT, weather: WEEK, source: 'local', notice: null });
  const said = speechText(r);
  assert.ok(!/[▲▼→«»]/.test(said));
  assert.ok(!/\d\s?с\./.test(said), said);
  assert.match(said, /сомони/);
  const parts = chunks(`${'Очень длинное предложение, '.repeat(20)}конец. Второе.`);
  assert.ok(parts.every((p) => p.length <= 220), parts.join('|'));
  assert.ok(parts.join(' ').includes('Второе.'));
});

test('озвучка на трёх языках: ответ Gemini TTS, WAV и таджикский для русского голоса', () => {
  // Interactions API (gemini-3.8-flash-tts): последний аудиоблок модели
  const wav = pcmToWav(new Uint8Array([1, 0, 2, 0]), 24000);
  const b64 = Buffer.from(wav).toString('base64');
  const resp = { steps: [{ type: 'user_input', content: [{ type: 'text', text: 'Салом' }] }, { type: 'model_output', content: [{ type: 'audio', data: b64 }] }] };
  assert.equal(interactionAudio(resp)?.data, b64);
  assert.equal(interactionAudio({ steps: [] }), null);
  assert.equal(interactionAudio(null), null);
  // Готовый WAV не трогаем, «сырой» PCM получает заголовок с частотой из mime
  assert.equal(toWav(wav).length, wav.length);
  const raw = toWav(new Uint8Array([1, 0, 2, 0]), 'audio/L16;codec=pcm;rate=16000');
  assert.equal(String.fromCharCode(...raw.subarray(0, 4)), 'RIFF');
  assert.equal(new DataView(raw.buffer).getUint32(24, true), 16000);
  // generateContent (старые модели)
  assert.equal(generateContentAudio({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/L16;rate=24000', data: 'AAAA' } }] } }] })?.mime, 'audio/L16;rate=24000');
  // Таджикские буквы → ближайшие русские, чтобы русский голос их не пропускал
  assert.equal(tajikForRussianVoice('Ҳосили ғалла дар Ҷиликӯл қимат аст, ӣ'), 'Хосили галла дар Джиликул кимат аст, и');
});

test('опечатки с телефона: понимаем, но настоящие слова не трогаем', () => {
  const h = parseQuery('нужнен трактр в спитамени');
  assert.equal(h.intent, 'advisor');
  assert.equal(h.district, 'spitamen');
  assert.ok(h.types.includes('tractor'));
  assert.equal(fixTypos('как подать объявление'), 'как подать объявление');
  assert.equal(fixTypos('protect my crops'), 'protect my crops');
  assert.equal(parseQuery('Как подать объявление?').topic, 'howList');
});

test('цена объявления без слова «сомони» и «почём»', () => {
  assert.deepEqual(findPrice('прицеп 2ПТС-4, Гафуров, 150 в день'), { price: 150, unit: 'day' });
  assert.deepEqual(findPrice('350 за гектар'), { price: 350, unit: 'hectare' });
  assert.equal(findPrice('вспахать 3 га').price, null);
  assert.equal(findPrice('а цена 400').price, 400);
  assert.equal(findPrice('продать 5 тонн').price, null);
  const h = parseQuery('почём урюк');
  assert.equal(h.intent, 'market');
  assert.equal(h.product, 'Dried apricots');
});

test('уточнения: «а в Исфаре?» продолжает прошлый вопрос, новый вопрос — нет', () => {
  const plough = toContext(parseQuery('нужно вспахать 3 га в Спитамене'));
  const a = parseQuery('а в Исфаре?', { context: plough });
  assert.equal(a.followUp, true);
  assert.equal(a.intent, 'advisor');
  assert.equal(a.district, 'isfara');
  assert.equal(a.areaHa, 3);
  const sell = toContext(parseQuery('Где выгоднее продать 5 тонн лука из Канибадама?'));
  const b = parseQuery('а картошку?', { context: sell });
  assert.equal(b.intent, 'market');
  assert.equal(b.product, 'Potato');
  assert.equal(b.qtyKg, 5000);
  assert.equal(parseQuery('дар Исфара чӣ?', { context: sell }).district, 'isfara');
  assert.equal(parseQuery('what about Isfara?', { context: plough }).district, 'isfara');
  assert.equal(parseQuery('Расскажи об этом проекте', { context: plough }).followUp, false);
  assert.equal(parseQuery('Где выгоднее продать 5 тонн лука?', { context: plough }).intent, 'market');
  const r = localAnswer({ text: 'а в Исфаре?', lang: 'ru', hasImage: false, snapshot: SNAPSHOT, weather: WEEK, source: 'local', notice: null, context: plough });
  assert.equal(r.followUp, true);
  assert.ok(r.equipment.length > 0);
});

test('контекст от браузера: лишнее и неверное отбрасывается', () => {
  assert.equal(cleanContext(null), null);
  assert.equal(cleanContext({ intent: 'hack' }), null);
  const c = cleanContext({ intent: 'advisor', district: 'atlantis', crop: 'onion', areaHa: -5, works: ['plowing', 'x'], types: ['tractor', 'ufo'], qtyKg: 1e12, model: 'x'.repeat(500) });
  assert.equal(c?.district, null);
  assert.equal(c?.crop, 'onion');
  assert.equal(c?.areaHa, null);
  assert.deepEqual(c?.works, ['plowing']);
  assert.deepEqual(c?.types, ['tractor']);
  assert.equal(c?.qtyKg, null);
  assert.equal(c?.model, null);
});

test('английский ответ: модели латиницей, а не «Tractor МТЗ-82»', () => {
  const r = localAnswer({ text: PRESET_PROMPTS.listing.ru, lang: 'en', hasImage: false, snapshot: SNAPSHOT, weather: null, source: 'local', notice: null });
  assert.match(r.listing!.title, /MTZ-82/);
  assert.equal(displayTitle('Прицеп 2ПТС-4', 'trailer', 'en'), 'Trailer 2PTS-4');
  assert.equal(displayTitle('Прицеп 2ПТС-4', 'trailer', 'ru'), 'Прицеп 2ПТС-4');
});

test('где продать: из десятков рынков — пять ближайших, от ближнего к дальнему', () => {
  const list: [string, string][] = [['Худжанд', 'khujand'], ['Истаравшан', 'istaravshan'], ['Исфара', 'isfara'], ['Канибадам', 'konibodom'],
    ['Пенджикент', 'panjakent'], ['Душанбе — Мехргон', 'dushanbe'], ['Куляб', 'kulob'], ['Хорог', 'khorugh']];
  const markets = list.map(([n, district], i) => ({ id: i + 1, name_tj: n, name_ru: n, name_en: null, district }));
  const cells = Object.fromEntries(markets.map((m) => [m.id, { price: 3 + m.id / 10, prev: null }]));
  const snap: AiSnapshot = { ...SNAPSHOT, prices: { date: '2026-12-01', markets, rows: [{ product: { id: 1, name_tj: 'Пиёз', name_ru: 'Лук', name_en: 'Onion', unit: 'kg' }, cells }] } };
  const r = localAnswer({ text: 'Где продать 2 тонны лука из Канибадама?', lang: 'ru', hasImage: false, snapshot: snap, weather: null, source: 'local', notice: null });
  const rows = r.market!.rows;
  assert.equal(rows.length, 5);
  assert.equal(rows[0]!.market, 'Канибадам');
  assert.ok(rows.every((x, i) => i === 0 || (x.distanceKm ?? 999) >= (rows[i - 1]!.distanceKm ?? 999)));
  assert.ok(!rows.some((x) => x.market === 'Хорог'));
});

const LLM_BASE: LlmOutput = {
  intent: null, reply: '', bullets: [], crop: null, district: null, areaHa: null, works: [], equipmentTypes: [],
  diagnosis: [], product: null, qtyKg: null, listing: null,
};

test('модель: свободный вопрос — её ответ целиком, без ссылки «О проекте»', () => {
  const hints = parseQuery('как работает фотосинтез?');
  const llm = { ...LLM_BASE, intent: 'general' as const, reply: 'Фотосинтез — это процесс, при котором растение на свету превращает воду и CO2 в сахар.', bullets: ['Больше света — больше урожая.'] };
  const r = buildAnswer({ lang: 'ru', text: 'как работает фотосинтез?', hints: mergeHints(hints, llm, false), llm, hasImage: false, snapshot: SNAPSHOT, weather: null, source: 'gemini', steps: [], notice: null });
  assert.equal(r.intent, 'general');
  assert.match(r.reply, /Фотосинтез/);
  assert.deepEqual(r.bullets, ['Больше света — больше урожая.']);
  assert.equal(r.links.length, 0);
});

test('модель: «что посадить» — текст модели, но цены по культурам, техника и ссылки — из данных', () => {
  const q = 'у меня 2 гектара в Бободжан Гафурове, что посоветуешь посадить летом';
  const hints = parseQuery(q);
  // Модель назвала сценарий «general» — всё равно совет с планом
  const llm = { ...LLM_BASE, intent: 'general' as const, reply: 'Летом после пшеницы лучше всего второй урожай: кукуруза или маш.', bullets: ['Пункт модели'] };
  const r = buildAnswer({ lang: 'ru', text: q, hints: mergeHints(hints, llm, false), llm, hasImage: false, snapshot: SNAPSHOT, weather: WEEK, source: 'gemini', steps: [], notice: null });
  assert.equal(r.intent, 'advisor');
  assert.match(r.reply, /второй урожай/);
  assert.ok(r.bullets.some((b) => /Картофель — .*Сейчас на рынке/.test(b)), r.bullets.join(' | '));
  assert.ok(!r.bullets.includes('Пункт модели'));
  assert.ok(r.equipment.length > 0);
  assert.ok(r.links.some((l) => l.href === '/prices'));
});

test('без модели открытый вопрос — честно: «отвечаю полностью, когда подключена модель»', () => {
  const r = localAnswer({ text: 'как работает фотосинтез?', lang: 'ru', hasImage: false, snapshot: SNAPSHOT, weather: null, source: 'local', notice: null });
  assert.equal(r.intent, 'general');
  assert.match(r.reply, /когда подключена модель/);
});

test('«что посадить летом» в декабре — без сегодняшнего прогноза', () => {
  const r = localAnswer({ text: 'что посадить летом в Спитамене', lang: 'ru', hasImage: false, snapshot: SNAPSHOT, weather: WEEK, source: 'local', notice: null });
  assert.equal(r.weather, null);
  const now = localAnswer({ text: 'что посадить в Спитамене', lang: 'ru', hasImage: false, snapshot: { ...SNAPSHOT, today: '2026-04-10' }, weather: [], source: 'local', notice: null });
  assert.match(now.reply, /весна/);
});
