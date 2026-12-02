// Разбор запроса без ИИ: по словам на трёх языках находим район, культуру, площадь, вид работ,
// технику, продукт рынка, цену и модель. Этого хватает, чтобы локальный движок ответил без сети,
// а ответ модели (Gemini/Groq) проверить и дополнить реальными данными.
import { DISTRICTS, type DistrictCode } from '@/lib/districts';
import type { EquipmentType, PriceUnit } from '@/lib/equipment';
import type { Work } from '@/lib/works';
import { CROP_INFO, rankProblems } from '@/lib/ai/knowledge';
import { AI_CROPS, AI_INTENTS, type AiContext, type AiCrop, type AiHints, type AiIntent } from '@/lib/ai/types';
import { EQUIPMENT_TYPES, PRICE_UNITS } from '@/lib/equipment';
import { isWork } from '@/lib/works';
import { findTopic } from '@/lib/ai/about-kb';
import { seasonFromText } from '@/lib/ai/planting';

// Буквы, из которых состоят слова (кириллица с таджикскими, латиница, цифры)
const LETTER = 'a-zа-яёғӣқӯҳҷ0-9';

/** Нижний регистр, ё → е, типографские дефисы и точки — к обычным. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[‐-―−]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Слово начинается с основы stem (левая граница — не буква). */
function hasStem(text: string, stem: string): boolean {
  return stem.startsWith('=') ? wordIndex(text, stem.slice(1)) >= 0 : stemIndex(text, stem) >= 0;
}

function stemIndex(text: string, stem: string): number {
  const esc = stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`(^|[^${LETTER}])${esc}`, 'u').exec(text);
  return m ? m.index + m[1]!.length : -1;
}

function wordIndex(text: string, word: string): number {
  const esc = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`(^|[^${LETTER}])${esc}(?![${LETTER}])`, 'u').exec(text);
  return m ? m.index + m[1]!.length : -1;
}

const countStems = (text: string, stems: string[]) => stems.reduce((n, s) => n + (hasStem(text, s) ? 1 : 0), 0);

// ---------- Районы ----------

/** Основа названия: без последней гласной, чтобы ловить падежи («в Исфаре», «в Спитамене»). */
function stemOf(name: string): string {
  const n = normalize(name);
  return n.length > 5 && /[аеиоуыэюяӣӯ]$/.test(n) ? n.slice(0, -1) : n;
}

/** Слова, совпадающие с обычными словами («панҷ» — пять, «айни» — тот же): район — только после «район/ноҳия». */
const AMBIGUOUS = new Set<DistrictCode>(['panj', 'ayni', 'dusti', 'vose', 'asht', 'vanj']);
const PLACE_MARKER = /(ноҳияи|нохияи|район[а-я]*|р-н|district|шаҳри|город[а-я]*|г\.)\s*$/u;

const EXTRA_ALIASES: [string, DistrictCode][] = [
  ['гафуров', 'b-gafurov'],
  ['ғафуров', 'b-gafurov'],
  ['gafurov', 'b-gafurov'],
  ['ghafurov', 'b-gafurov'],
  ['бободжон', 'b-gafurov'],
  ['б. гафуров', 'b-gafurov'],
  ['ходжент', 'khujand'],
  ['khojand', 'khujand'],
  ['khudjand', 'khujand'],
  ['khorog', 'khorugh'],
  ['канибадам', 'konibodom'],
  ['kanibadam', 'konibodom'],
  ['ура-тюб', 'istaravshan'],
  ['пенджикент', 'panjakent'],
  ['penjikent', 'panjakent'],
  ['джаббор', 'j-rasulov'],
  ['matcha', 'mastchoh'],
];

const DISTRICT_ALIASES: [string, DistrictCode][] = (() => {
  const out: [string, DistrictCode][] = [...EXTRA_ALIASES.map(([a, c]) => [normalize(a), c] as [string, DistrictCode])];
  for (const d of DISTRICTS) {
    for (const name of [d.tj, d.ru, d.en]) {
      out.push([stemOf(name), d.code]);
      const words = normalize(name).split(' ');
      // «Бободжон Гафуров» → «гафуров»: в речи часто называют по фамилии
      if (words.length > 1) out.push([stemOf(words.at(-1)!), d.code]);
    }
  }
  // Длинные названия раньше: «Кухистони Мастчох» не должен стать «Мастчох»
  return out.filter(([a]) => a.length >= 3).sort((a, b) => b[0].length - a[0].length);
})();

export function findDistrict(text: string): DistrictCode | null {
  const t = normalize(text);
  for (const [alias, code] of DISTRICT_ALIASES) {
    const i = stemIndex(t, alias);
    if (i < 0) continue;
    if (AMBIGUOUS.has(code) && !PLACE_MARKER.test(t.slice(0, i))) continue;
    return code;
  }
  return null;
}

// ---------- Числа ----------

const toNum = (s: string) => Number(s.replace(',', '.'));

/** Площадь: «1.5 га», «3 гектара», «20 соток», «2 ha». 0,01…5000 га. */
export function findArea(text: string): number | null {
  const t = normalize(text);
  const ha = /(\d+(?:[.,]\d+)?)\s*(?:га|гектар[а-яӣ]*|ha|hectares?)(?![a-zа-я])/u.exec(t);
  if (ha) {
    const n = toNum(ha[1]!);
    return n > 0 && n <= 5000 ? Math.round(n * 100) / 100 : null;
  }
  const sotka = /(\d+(?:[.,]\d+)?)\s*(?:сот[а-я]*|сотих)/u.exec(t);
  if (sotka) {
    const n = toNum(sotka[1]!) / 100;
    return n > 0 && n <= 50 ? Math.round(n * 100) / 100 : null;
  }
  if (/(полгектара|ним гектар|half a hectare)/u.test(t)) return 0.5;
  return null;
}

/** Количество продукции: «5 тонн», «2 т», «800 кг», «3 tons». В килограммах. */
export function findQtyKg(text: string): number | null {
  const t = normalize(text);
  const tons = /(\d+(?:[.,]\d+)?)\s*(?:тонн[а-я]*|тонна|tons?|т)(?![a-zа-яӣ])/u.exec(t);
  if (tons) {
    const n = toNum(tons[1]!) * 1000;
    return n > 0 && n <= 1_000_000 ? n : null;
  }
  const kg = /(\d+(?:[.,]\d+)?)\s*(?:кг|kg|килограмм[а-я]*|kilos?)(?![a-zа-я])/u.exec(t);
  if (kg) {
    const n = toNum(kg[1]!);
    return n > 0 && n <= 1_000_000 ? n : null;
  }
  return null;
}

const B = `(?:^|[^${LETTER}])`;
const UNIT_WORDS: [PriceUnit, RegExp][] = [
  ['hectare', new RegExp(`${B}(гектар|га|ha|hectare)(?![${LETTER}])`, 'u')],
  ['hour', new RegExp(`${B}(час|часа|соат|hour|hourly)(?![${LETTER}])`, 'u')],
  ['day', new RegExp(`${B}(день|дня|сутки|суток|рӯз|руз|day|daily)(?![${LETTER}])`, 'u')],
];

/** Цена объявления: «350 сомони за гектар», «300 с. в день», «40 somoni per hour». */
export function findPrice(text: string): { price: number | null; unit: PriceUnit | null } {
  const t = normalize(text);
  const m =
    /(\d{2,6}(?:[.,]\d{1,2})?)\s*(?:сомон[а-яӣ]*|сом(?![а-я])|с\.|tjs|somoni|смн)/u.exec(t) ??
    /(\d{2,6}(?:[.,]\d{1,2})?)(?=\s*(?:\/|в|за|per|a|барои|дар)\s*(?:день|дня|сутки|час|гектар|га|рӯз|руз|соат|day|hour|hectare|ha)(?![а-яa-zӣ]))/u.exec(t) ??
    // «цена 400», «нархаш 400», «price 400» (уточнение к объявлению)
    /(?:цена|цену|нарх[а-яӣ]*|price)\s*[:—-]?\s*(\d{2,6}(?:[.,]\d{1,2})?)(?![\d.,]*\s*(?:кг|т|тонн|kg|га|%))/u.exec(t);
  const price = m ? toNum(m[1]!) : null;
  let unit: PriceUnit | null = null;
  // Единица — сразу после цены, иначе где угодно в тексте
  const after = m ? t.slice(m.index, m.index + m[0].length + 25) : '';
  for (const [u, re] of UNIT_WORDS) if (after && re.test(after.slice(m![0].length))) unit ??= u;
  if (!unit) for (const [u, re] of UNIT_WORDS) if (re.test(t)) unit ??= u;
  return { price: price !== null && price > 0 && price < 100_000 ? price : null, unit };
}

// ---------- Слова ----------

const WORK_STEMS: Record<Work, string[]> = {
  plowing: ['вспах', 'вспаш', 'пахат', 'пахот', 'культивац', 'шудгор', 'шудгор', 'plow', 'plough', 'till', 'cultivat'],
  sowing: ['посев', 'посеят', 'посеять', 'сеять', 'посад', 'кишт', 'sow', 'plant', 'seeding'],
  spraying: ['опрыск', 'обработ', 'дорупош', 'обпош', 'коркард', 'spray', 'treat'],
  harvesting: ['убор', 'убрат', 'жатв', 'скосит', 'ҷамъовар', 'дарав', 'harvest', 'combine'],
  irrigation: ['полив', 'полит', 'насос', 'орош', 'обёр', 'обер', 'irrigat', 'pump', 'watering'],
  transport: ['перевез', 'вывез', 'отвез', 'довез', 'прицеп', 'кашон', 'боркаш', 'transport', 'trailer', 'haul', 'truck'],
};

const TYPE_STEMS: Record<EquipmentType, string[]> = {
  tractor: ['трактор', 'tractor', 'мтз', 'юмз', 'беларус', 'belarus'],
  cultivator: ['культиватор', 'култиватор', 'cultivator'],
  seeder: ['сеялк', 'тухмипошак', 'seeder', 'planter', 'drill'],
  sprayer: ['опрыскивател', 'дорупошак', 'sprayer'],
  harvester: ['комбайн', 'пахтачин', 'harvester', 'combine'],
  motoblock: ['мотоблок', 'motoblock', 'walk-behind', 'культиватор-мотоблок'],
  drone: ['дрон', 'беспилотн', 'drone', 'agras'],
  trailer: ['прицеп', 'ядак', 'trailer'],
  other: ['насос', 'pump', 'газел', 'боркаш'],
};

const INTENT_STEMS: Record<Exclude<AiIntent, 'general'>, string[]> = {
  advisor: [
    'нужен', 'нужна', 'нужно', 'надо', 'подобр', 'посовет', 'помоги', 'что делать', 'лечит', 'желте', 'болеют', 'болезн',
    'лозим', 'даркор', 'чӣ кор', 'маслиҳат', 'need', 'recommend', 'what should', 'help', 'advice',
  ],
  // «=» — целое слово: «фото» не ловит «фотосинтез», «акс» — таджикское «аксар» (часто)
  photo: ['=фото', 'фотограф', 'фотк', 'снимок', 'снимк', 'картинк', 'сурат', '=акс', 'акси', 'аксро', 'аксҳо', '=photo', '=photos', '=picture', '=image', '=images', 'диагноз', 'diagnos'],
  listing: [
    'объявлен', 'сдаю', 'сдам', 'сдать', 'отдаю', 'предлагаю', 'работаю сам', 'мой трактор', 'моя техника', 'у меня есть',
    'эълон', 'иҷора медиҳам', 'ба иҷора', 'худам кор', 'ман дорам', 'rent out', 'listing', 'post an ad', 'i offer', 'i have a',
    'опубликова',
  ],
  market: [
    'цен', 'рынок', 'рынк', 'базар', 'продат', 'продам', 'продаж', 'выгодн', 'погод', 'дожд', 'стоит ли', 'прогноз',
    'нарх', 'бозор', 'фурӯш', 'фуруш', 'обу ҳаво', 'борон', 'price', 'market', 'sell', 'weather', 'rain', 'worth', 'forecast',
    'почем', 'чанд пул', 'how much', 'продава',
  ],
};

/** Марка/модель: «МТЗ-82», «Беларус 1221», «DJI Agras T40», «ОП-2000», «2ПТС-4». */
const MODEL_RE =
  /(dji\s*agras\s*[a-z]?\d+|agras\s*[a-z]?\d+|мтз[- ]?\d+(?:\.\d)?|mtz[- ]?\d+|юмз[- ]?\d+|yumz[- ]?\d+|беларус[ь]?\s*\d+|belarus\s*\d+|john deere\s*\d*|claas\s*[a-z]+|нива\s*ск[- ]?\d|kubota\s*[a-z0-9-]+|оп[шм]?[- ]\d{3,4}|\dптс[- ]?\d|кпс[- ]?\d|крн[- ]?\d(?:\.\d)?|сз[- ]?\d(?:\.\d)?|стх[- ]?\d)/iu;

export function findModel(text: string): string | null {
  const m = MODEL_RE.exec(text);
  if (!m) return null;
  return m[0]
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(мтз|mtz|юмз|yumz)\s?(\d)/iu, (_s, a: string, d: string) => `${a.toUpperCase()}-${d}`)
    .replace(/^dji\s*agras/iu, 'DJI Agras')
    .replace(/^agras/iu, 'Agras')
    .replace(/^(беларус)ь?/iu, 'Беларус');
}

function findOperator(t: string): boolean | null {
  if (/(без (механизатора|оператора|тракториста|водителя)|бе механизатор|without (an )?(operator|driver))/u.test(t)) return false;
  if (
    /(работаю сам|сам работаю|с механизатор|с тракторист|с оператор|с водител|бо механизатор|худам кор|худам меронам|with (an )?(operator|driver)|i operate|i drive|myself)/u.test(
      t,
    )
  )
    return true;
  return null;
}

/** Продукт рынка — английское название из справочника продуктов (как в seed). */
const PRODUCT_STEMS: [string, string[]][] = [
  ['Onion', ['лук', 'пиёз', 'onion']],
  ['Potato', ['картоф', 'картош', 'potato']],
  ['Carrot', ['морков', 'сабзӣ', 'сабзи', 'carrot']],
  ['Tomato', ['помидор', 'томат', 'tomato']],
  ['Apples', ['яблок', 'яблоч', 'себ', 'apple']],
  ['Dried apricots', ['кураг', 'қайса', 'урюк', 'зардолу', 'абрикос', 'dried apricot', 'apricot']],
  ['Flour', ['мук', 'орд', 'flour']],
  ['Beef', ['говяд', 'гӯшт', 'beef']],
  ['Grapes', ['виноград', 'ангур', 'grape']],
  ['Pomegranate', ['гранат', 'анор', 'pomegranate']],
  ['Cucumbers', ['огур', 'бодиринг', 'cucumber']],
  ['Wheat', ['пшениц', 'гандум', 'wheat']],
];

export function findProduct(text: string): string | null {
  const t = normalize(text);
  let best: { en: string; at: number } | null = null;
  for (const [en, stems] of PRODUCT_STEMS) {
    for (const s of stems) {
      const at = stemIndex(t, s);
      if (at >= 0 && (!best || at < best.at)) best = { en, at };
    }
  }
  return best?.en ?? null;
}

export function findCrop(text: string): AiCrop | null {
  const t = normalize(text);
  let best: { crop: AiCrop; at: number } | null = null;
  for (const crop of AI_CROPS) {
    for (const s of CROP_INFO[crop].keywords) {
      // «=рис» — только целое слово (не «рисунок», не «риск»)
      const at = s.startsWith('=') ? wordIndex(t, normalize(s.slice(1))) : stemIndex(t, normalize(s));
      if (at >= 0 && (!best || at < best.at)) best = { crop, at };
    }
  }
  return best?.crop ?? null;
}


// ---------- Числа словами ----------
// Голосовой ввод и быстрый набор часто дают «три гектара», «панҷ тонна», «two hectares».
// Меняем на цифры, только если сразу после числа идёт единица (га, т, кг, сомони) — «сад» и «як» в
// обычной речи не трогаем.

const NUM_WORDS: Record<string, number> = {
  один: 1, одна: 1, одну: 1, одного: 1, два: 2, две: 2, двух: 2, три: 3, трех: 3, четыре: 4, четырех: 4, пять: 5, пяти: 5,
  шесть: 6, семь: 7, восемь: 8, девять: 9, десять: 10, одиннадцать: 11, двенадцать: 12, тринадцать: 13, четырнадцать: 14,
  пятнадцать: 15, шестнадцать: 16, семнадцать: 17, восемнадцать: 18, девятнадцать: 19, двадцать: 20, тридцать: 30, сорок: 40,
  пятьдесят: 50, шестьдесят: 60, семьдесят: 70, восемьдесят: 80, девяносто: 90, сто: 100, двести: 200, триста: 300,
  четыреста: 400, пятьсот: 500, тысяча: 1000, тысячи: 1000,
  як: 1, ду: 2, се: 3, чор: 4, чаҳор: 4, панҷ: 5, шаш: 6, ҳафт: 7, ҳашт: 8, нӯҳ: 9, даҳ: 10, ёздаҳ: 11, дувоздаҳ: 12,
  понздаҳ: 15, бист: 20, сӣ: 30, чил: 40, панҷоҳ: 50, сад: 100, дусад: 200, сесад: 300, панҷсад: 500, ҳазор: 1000,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100, thousand: 1000,
};
const NUM_ALT = Object.keys(NUM_WORDS).sort((a, b) => b.length - a.length).join('|');
const UNIT_AHEAD = `(?=\\s*(?:гектар|га(?![${LETTER}])|сотк|сотых|сотих|тонн|т(?![${LETTER}])|кг|кило|hectare|ha(?![${LETTER}])|ton|kg|kilo|сомон|somoni|сом(?![${LETTER}])|с\\.))`;
const NUM_SEQ = new RegExp(`(^|[^${LETTER}])((?:${NUM_ALT})(?:\\s+(?:и\\s+|ва\\s+|and\\s+)?(?:${NUM_ALT}))*)${UNIT_AHEAD}`, 'gu');

// «два с половиной гектара», «ду ва ним гектар»
const HALF_SEQ = new RegExp(`(^|[^${LETTER}])((?:${NUM_ALT})(?:\\s+(?:${NUM_ALT}))*)\\s+(?:с половиной|ва ним|and a half)`, 'gu');

function sumWords(seq: string): number {
  let total = 0;
  let cur = 0;
  for (const w of seq.split(/\s+/)) {
    const v = NUM_WORDS[w];
    if (v === undefined) continue;
    if ((v === 100 || v === 1000) && cur > 0 && cur < v) cur *= v; // «two hundred», «ду ҳазор»
    else cur += v;
    if (v === 1000) {
      total += cur;
      cur = 0;
    }
  }
  return total + cur;
}

export function wordsToNumbers(t: string): string {
  return t
    .replace(/(^|[^а-яa-zӣ])(полтора|полторы|якуним|one and a half)(?![а-яa-zӣ])/gu, '$11.5')
    .replace(/(^|[^а-яa-zӣ])(дуним|two and a half)(?![а-яa-zӣ])/gu, '$12.5')
    .replace(HALF_SEQ, (_m, pre: string, seq: string) => `${pre}${sumWords(seq) + 0.5}`)
    .replace(NUM_SEQ, (_m, pre: string, seq: string) => `${pre}${sumWords(seq)}`)
    .replace(/(\d+)\s+с половиной/gu, (_m, n: string) => String(Number(n) + 0.5));
}

// ---------- Тип вопроса ----------

const TIMING_RE = /(^|[^а-яa-zӣ])(когда|в какое время|в каком месяце|в какие сроки|сроки|кай(?![а-яӣ])|кадом моҳ|кадом вақт|чӣ вақт|when|what month)/u;
// «Что посадить?»: вопросительное слово + глагол посадки (в любом порядке и с любыми словами между)
const PLANT_VERB = /(посадит|посеят|сажат|сеят|выращива|вырастит|кишт|шинон|парвариш|plant|grow|sow)/u;
const PLANT_ASK = /(^|[^а-яa-zӣ])(что|чего|какую|какие|какой|посовет|подскаж|чӣ|чи|чиро|кадом|маслиҳат|маслихат|what|which|recommend|advice|suggest)(?![а-яa-zӣ])/u;
const SELL_RE = /(прода|фурӯш|фуруш|sell|рынок|рынк|бозор|market)/u;
const FEED_STEMS = ['подкорм', 'удобр', 'нурӣ', 'нури', 'пору', 'fertili', 'feed', 'npk', 'селитр', 'карбамид', 'мочевин'];
const PRICE_Q_RE = /(сколько сто|сколько будет сто|стоимост|средн[а-я]* цен|почем|какая цена|какие цены|цена|расценк|чанд пул|чанд пули|нархи?ш|нархи|how much|cost|price|rate)/u;
const CAN_DO_RE = /(можно ли|стоит ли|получится ли|нормально ли|мумкин|метавонам|оё|can i|should i|is it ok|is it good|good day)/u;
const DAY_WORDS: [RegExp, number][] = [
  [/(послезавтра|пасфардо|day after tomorrow)/u, 2],
  [/(завтра|фардо|tomorrow)/u, 1],
  [/(сегодня|имрӯз|имруз|today)/u, 0],
];

function findDay(t: string): number | null {
  for (const [re, d] of DAY_WORDS) if (re.test(t)) return d;
  return null;
}

// ---------- Опечатки ----------

/**
 * Слова, которые чаще всего пишут с ошибкой с телефона. Слово из запроса длиной от 5 букв,
 * отличающееся от словарного на одну букву (пропуск, лишняя, замена, перестановка), заменяется.
 */
const VOCAB = [
  'трактор', 'трактора', 'комбайн', 'культиватор', 'опрыскиватель', 'сеялка', 'мотоблок', 'прицеп', 'нужен', 'нужна',
  'нужно', 'вспахать', 'опрыскать', 'посеять', 'убрать', 'гектар', 'гектара', 'гектаров', 'картошка', 'картофель',
  'пшеница', 'пшеницу', 'хлопок', 'помидоры', 'виноград', 'огурцы', 'морковь', 'яблоки', 'продать', 'рынок', 'рынке',
  'погода', 'цена', 'цены', 'объявление', 'забронировать', 'расскажи', 'проект', 'проекте', 'трактори', 'лозим', 'даркор',
  'гандум', 'tractor', 'combine', 'harvest', 'plough', 'sprayer', 'trailer', 'onion', 'onions', 'potato', 'potatoes',
  'wheat', 'cotton', 'weather', 'market', 'price', 'prices',
];
const VOCAB_SET = new Set(VOCAB);
/** Настоящие слова, похожие на словарные на одну букву, — их не трогаем («подать» ≠ «продать»). */
const REAL_WORDS = new Set(['подать', 'продам', 'рынка', 'protect', 'cotten', 'prince', 'pricey', 'marker', 'onions', 'трактат', 'гектаре', 'нужны', 'нужное', 'нужную']);

/** Расстояние Дамерау–Левенштейна не больше 1 (быстрая проверка). */
function oneEdit(a: string, b: string): boolean {
  if (a === b) return true;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0;
  while (i < la && i < lb && a[i] === b[i]) i++;
  if (la === lb) {
    // замена или перестановка соседних
    if (a.slice(i + 1) === b.slice(i + 1)) return true;
    return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  }
  return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

export function fixTypos(t: string): string {
  return t.replace(new RegExp(`[${LETTER}]{5,}`, 'gu'), (w) => {
    if (VOCAB_SET.has(w) || REAL_WORDS.has(w) || /\d/.test(w)) return w;
    return VOCAB.find((v) => Math.abs(v.length - w.length) <= 1 && v[0] === w[0] && oneEdit(w, v)) ?? w;
  });
}

/**
 * Полный разбор. hasImage — к запросу приложено фото (тогда сценарий «доктор полей»,
 * если текст явно не про объявление). fallbackDistrict — район из профиля/интерфейса.
 */
export function parseQuery(
  text: string,
  opts: { hasImage?: boolean; fallbackDistrict?: string | null; context?: AiContext | null } = {},
): AiHints {
  const t = wordsToNumbers(fixTypos(normalize(text)));
  const works = (Object.keys(WORK_STEMS) as Work[]).filter((w) => countStems(t, WORK_STEMS[w]) > 0);
  const types = (Object.keys(TYPE_STEMS) as EquipmentType[]).filter((k) => countStems(t, TYPE_STEMS[k]) > 0);
  const crop = findCrop(t);
  const problems = rankProblems(t, crop);
  const { price, unit } = findPrice(t);
  const model = findModel(text);
  const topic = findTopic(t);

  const score: Record<AiIntent, number> = {
    advisor: countStems(t, INTENT_STEMS.advisor) + (works.length ? 1 : 0) + (problems.length ? 1.5 : 0) + (findArea(t) ? 1 : 0),
    photo: countStems(t, INTENT_STEMS.photo) * 2 + (opts.hasImage ? 5 : 0),
    listing: countStems(t, INTENT_STEMS.listing) * 2 + (price !== null ? 1.5 : 0) + (model ? 0.5 : 0) + (findOperator(t) ? 1 : 0),
    market: countStems(t, INTENT_STEMS.market) * 1.5 + (findQtyKg(t) ? 1 : 0),
    // Вопросы о самом проекте: «расскажи об этом проекте», «как забронировать», «откуда цены»
    general: topic.score * 1.6,
  };
  // Цена «за гектар» + техника — это объявление, а не вопрос о ценах рынка
  if (price !== null && types.length) score.listing += 1.5;
  // Что именно спрашивают: сроки, подкормку, цену работы, «можно ли завтра»
  const day = findDay(t);
  const product0 = findProduct(t);
  let question: AiHints['question'] = null;
  // «у меня 2 га, что посоветуешь посадить летом» — культуру ещё не выбрали, спрашивают совет
  if (PLANT_VERB.test(t) && PLANT_ASK.test(t) && !TIMING_RE.test(t) && !SELL_RE.test(t) && !crop) question = 'whatToPlant';
  else if (TIMING_RE.test(t) && (crop || works.length) && !SELL_RE.test(t)) question = 'timing';
  else if (countStems(t, FEED_STEMS) > 0) question = 'feeding';
  else if (CAN_DO_RE.test(t) && day !== null && (works.length || types.length)) question = 'canDo';
  else if (PRICE_Q_RE.test(t) && (types.length || works.length) && !product0 && !findQtyKg(t) && price === null) question = 'price';
  if (question === 'timing' || question === 'feeding') score.advisor += 2;
  if (question === 'whatToPlant') score.advisor += 4;
  // «Сколько стоит вспахать гектар?», «средняя цена дрона» — цена работы, а не цены рынка
  if (question === 'price' || question === 'canDo') score.advisor += 3;
  if (opts.hasImage && score.listing < 4) score.photo += 3;

  const ranked = (Object.entries(score) as [AiIntent, number][]).sort((a, b) => b[1] - a[1]);
  const [top, second] = ranked;
  // Ничего не узнали: если в тексте есть культура, работа или техника — совет, иначе справка о помощнике
  const intent: AiIntent = top![1] > 0 ? top![0] : crop || works.length || types.length || problems.length ? 'advisor' : 'general';
  const confidence = top![1] <= 0 ? 0.2 : Math.min(1, 0.4 + (top![1] - (second?.[1] ?? 0)) / 5);

  const district = findDistrict(t);
  const fallback = opts.fallbackDistrict && DISTRICTS.some((d) => d.code === opts.fallbackDistrict)
    ? (opts.fallbackDistrict as DistrictCode)
    : null;

  const h: AiHints = {
    intent,
    confidence: Math.round(confidence * 100) / 100,
    district: district ?? fallback,
    districtSource: district ? 'text' : fallback ? 'profile' : null,
    crop,
    areaHa: findArea(t),
    works,
    types,
    problems,
    product: findProduct(t) ?? (crop ? CROP_INFO[crop].product : null),
    qtyKg: findQtyKg(t),
    price,
    unit,
    withOperator: findOperator(t),
    model,
    topic: topic.topic ?? (intent === 'general' ? 'help' : null),
    followUp: false,
    // Ничего не узнали — открытый вопрос: модель ответит свободно, встроенный помощник честно скажет
    question: question ?? (intent === 'general' && !topic.topic ? 'open' : null),
    day,
    season: seasonFromText(t),
  };

  // Уточнение к прошлому вопросу: «а в Исфаре?», «а картошка?», «а 5 тонн?», «дар Исфара чӣ?», «what about Khujand?»
  const ctx = opts.context;
  const marker = FOLLOW_UP.test(t);
  const recognizedNothing = top![1] <= 0 && !crop && !works.length && !types.length && !problems.length;
  if (ctx && ctx.intent !== 'general' && !topic.topic && !opts.hasImage && (marker || recognizedNothing) && t.split(' ').length <= 10) {
    // Новый вопрос явно о другом («а как продать лук?» после подбора техники) — меняем сценарий
    const strongOther = top![1] >= 2 && top![0] !== ctx.intent && top![0] !== 'general';
    return {
      ...h,
      intent: strongOther ? top![0] : ctx.intent,
      district: district ?? ctx.district ?? fallback,
      districtSource: district ? 'text' : ctx.district ? 'text' : fallback ? 'profile' : null,
      crop: crop ?? ctx.crop,
      areaHa: h.areaHa ?? ctx.areaHa,
      works: works.length ? works : ctx.works,
      types: types.length ? types : ctx.types,
      problems: problems.length ? problems : crop ? [] : ctx.problems,
      product: h.product ?? ctx.product,
      qtyKg: h.qtyKg ?? ctx.qtyKg,
      price: price ?? ctx.price,
      unit: unit ?? ctx.unit,
      withOperator: h.withOperator ?? ctx.withOperator,
      model: model ?? ctx.model,
      topic: null,
      followUp: true,
    };
  }
  return h;
}

/** Слова, с которых начинают уточнение на трёх языках. */
const FOLLOW_UP = /^(а|и|ну а|ну|тогда|а если|ва|ва дар|пас|агар|and|what about|how about|and if|then)(?![a-zа-яёғӣқӯҳҷ0-9])|(чӣ|чи)\??$/u;

/** Контекст для следующего вопроса — из разобранного текущего. */
export function toContext(h: AiHints, intent: AiIntent = h.intent): AiContext {
  return {
    intent, district: h.district, crop: h.crop, areaHa: h.areaHa, works: h.works, types: h.types, problems: h.problems,
    product: h.product, qtyKg: h.qtyKg, price: h.price, unit: h.unit, withOperator: h.withOperator, model: h.model,
  };
}

/** Контекст от браузера — только допустимые значения (всё лишнее отбрасывается). */
export function cleanContext(raw: unknown): AiContext | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const str = (v: unknown, max = 60) => (typeof v === 'string' && v.length <= max ? v : null);
  const num = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= max ? v : null);
  const list = <T extends string>(v: unknown, ok: (x: string) => boolean) =>
    (Array.isArray(v) ? v.filter((x): x is T => typeof x === 'string' && ok(x)).slice(0, 6) : []) as T[];
  const intent = str(r.intent);
  if (!intent || !(AI_INTENTS as readonly string[]).includes(intent)) return null;
  const district = str(r.district);
  const crop = str(r.crop);
  const unit = str(r.unit);
  return {
    intent: intent as AiIntent,
    district: district && DISTRICTS.some((d) => d.code === district) ? (district as DistrictCode) : null,
    crop: crop && (AI_CROPS as readonly string[]).includes(crop) ? (crop as AiCrop) : null,
    areaHa: num(r.areaHa, 5000),
    works: list(r.works, isWork),
    types: list(r.types, (x) => (EQUIPMENT_TYPES as readonly string[]).includes(x)),
    problems: list(r.problems, (x) => /^[a-z0-9-]{2,40}$/.test(x)),
    product: str(r.product, 40),
    qtyKg: num(r.qtyKg, 1_000_000),
    price: num(r.price, 100_000),
    unit: unit && (PRICE_UNITS as readonly string[]).includes(unit) ? (unit as AiContext['unit']) : null,
    withOperator: typeof r.withOperator === 'boolean' ? r.withOperator : null,
    model: str(r.model, 60),
  };
}
