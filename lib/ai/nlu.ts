// Разбор запроса без ИИ: по словам на трёх языках находим район, культуру, площадь, вид работ,
// технику, продукт рынка, цену и модель. Этого хватает, чтобы локальный движок ответил без сети,
// а ответ модели (Gemini/Groq) проверить и дополнить реальными данными.
import { DISTRICTS, type DistrictCode } from '@/lib/districts';
import type { EquipmentType, PriceUnit } from '@/lib/equipment';
import type { Work } from '@/lib/works';
import { CROP_INFO, rankProblems } from '@/lib/ai/knowledge';
import { AI_CROPS, type AiCrop, type AiHints, type AiIntent } from '@/lib/ai/types';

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
  return stemIndex(text, stem) >= 0;
}

function stemIndex(text: string, stem: string): number {
  const esc = stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`(^|[^${LETTER}])${esc}`, 'u').exec(text);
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
  const m = /(\d{2,6}(?:[.,]\d{1,2})?)\s*(?:сомон[а-яӣ]*|сом(?![а-я])|с\.|tjs|somoni|смн)/u.exec(t);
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

const INTENT_STEMS: Record<AiIntent, string[]> = {
  advisor: [
    'нужен', 'нужна', 'нужно', 'надо', 'подобр', 'посовет', 'помоги', 'что делать', 'лечит', 'желте', 'болеют', 'болезн',
    'лозим', 'даркор', 'чӣ кор', 'маслиҳат', 'need', 'recommend', 'what should', 'help', 'advice',
  ],
  photo: ['фото', 'снимок', 'снимк', 'картинк', 'сурат', 'акс', 'photo', 'picture', 'image', 'диагноз', 'diagnos'],
  listing: [
    'объявлен', 'сдаю', 'сдам', 'сдать', 'отдаю', 'предлагаю', 'работаю сам', 'мой трактор', 'моя техника', 'у меня есть',
    'эълон', 'иҷора медиҳам', 'ба иҷора', 'худам кор', 'ман дорам', 'rent out', 'listing', 'post an ad', 'i offer', 'i have a',
    'опубликова',
  ],
  market: [
    'цен', 'рынок', 'рынк', 'базар', 'продат', 'продам', 'продаж', 'выгодн', 'погод', 'дожд', 'стоит ли', 'прогноз',
    'нарх', 'бозор', 'фурӯш', 'фуруш', 'обу ҳаво', 'борон', 'price', 'market', 'sell', 'weather', 'rain', 'worth', 'forecast',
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
  ['Dried apricots', ['кураг', 'қайса', 'dried apricot']],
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
      const at = stemIndex(t, normalize(s));
      if (at >= 0 && (!best || at < best.at)) best = { crop, at };
    }
  }
  return best?.crop ?? null;
}

/**
 * Полный разбор. hasImage — к запросу приложено фото (тогда сценарий «доктор полей»,
 * если текст явно не про объявление). fallbackDistrict — район из профиля/интерфейса.
 */
export function parseQuery(text: string, opts: { hasImage?: boolean; fallbackDistrict?: string | null } = {}): AiHints {
  const t = normalize(text);
  const works = (Object.keys(WORK_STEMS) as Work[]).filter((w) => countStems(t, WORK_STEMS[w]) > 0);
  const types = (Object.keys(TYPE_STEMS) as EquipmentType[]).filter((k) => countStems(t, TYPE_STEMS[k]) > 0);
  const crop = findCrop(t);
  const problems = rankProblems(t, crop);
  const { price, unit } = findPrice(t);
  const model = findModel(text);

  const score: Record<AiIntent, number> = {
    advisor: countStems(t, INTENT_STEMS.advisor) + (works.length ? 1 : 0) + (problems.length ? 1.5 : 0) + (findArea(t) ? 1 : 0),
    photo: countStems(t, INTENT_STEMS.photo) * 2 + (opts.hasImage ? 5 : 0),
    listing: countStems(t, INTENT_STEMS.listing) * 2 + (price !== null ? 1.5 : 0) + (model ? 0.5 : 0) + (findOperator(t) ? 1 : 0),
    market: countStems(t, INTENT_STEMS.market) * 1.5 + (findQtyKg(t) ? 1 : 0),
  };
  // Цена «за гектар» + техника — это объявление, а не вопрос о ценах рынка
  if (price !== null && types.length) score.listing += 1.5;
  if (opts.hasImage && score.listing < 4) score.photo += 3;

  const ranked = (Object.entries(score) as [AiIntent, number][]).sort((a, b) => b[1] - a[1]);
  const [top, second] = ranked;
  const intent: AiIntent = top![1] > 0 ? top![0] : 'advisor';
  const confidence = top![1] <= 0 ? 0.2 : Math.min(1, 0.4 + (top![1] - (second?.[1] ?? 0)) / 5);

  const district = findDistrict(t);
  const fallback = opts.fallbackDistrict && DISTRICTS.some((d) => d.code === opts.fallbackDistrict)
    ? (opts.fallbackDistrict as DistrictCode)
    : null;

  return {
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
  };
}
