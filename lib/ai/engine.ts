// Локальный движок «AgroYor AI»: из разобранного запроса и реальных данных (каталог, цены, погода)
// собирает структурированный ответ. Работает без сети и без ключей: на сервере — как запасной
// вариант и «скелет» для ответа модели, в браузере — когда нет связи или это статическая демо-версия.
// Факты (техника, цены, расстояния, погода) берутся ТОЛЬКО из данных — модель их не выдумывает.
import { DISTRICT_CENTERS, DEFAULT_RADIUS_KM, distanceKm, districtDistanceKm, marketPoint } from '@/lib/geo';
import { districtName, regionOf, type DistrictCode } from '@/lib/districts';
import type { EquipmentType, PriceUnit } from '@/lib/equipment';
import { fill } from '@/lib/fill';
import { formatDateShort, formatDecimal, formatMoney } from '@/lib/format';
import type { Lang } from '@/lib/i18n';
import { DIESEL_TJS_PER_L, FUEL_L_PER_KM } from '@/lib/impact';
import { machineHours, rentCost, TRAILER_T_PER_TRIP, type Crop } from '@/lib/matcher';
import { judgeDay, type DayWeather, type Level, type WorkKind } from '@/lib/weather';
import { resolveWorks, type Work } from '@/lib/works';
import { CROP_INFO, problemById, SAFETY_NOTE, typicalProblems } from '@/lib/ai/knowledge';
import { CROP_GUIDE, GUIDE_NOTE } from '@/lib/ai/crop-guide';
import { MOUNTAIN_DISTRICTS, PLANTING, SEASON_NAME, seasonOfDate } from '@/lib/ai/planting';
import { findModel, parseQuery } from '@/lib/ai/nlu';
import { NEAREST_MARKETS, nearestMarkets } from '@/lib/margin';
import { topicAnswer } from '@/lib/ai/about-kb';
import {
  LISTING_PLACE, LISTING_TEMPLATE, OPERATOR_TEXT, TYPE_TITLE, WORK_NAME, txt, type AiTextKey,
} from '@/lib/ai/texts';
import type {
  AiConfidence, AiContext, AiCrop, AiEquipment, AiEquipmentCard, AiHints, AiIntent, AiListingDraft, AiMarketAdvice,
  AiMarketRow, AiPreset, AiPrices, AiResponse, AiSnapshot, AiSource, AiStep, AiWeatherAdvice, AiWeatherDay, LlmOutput,
} from '@/lib/ai/types';

type L3 = Record<Lang, string>;

/** Район по умолчанию, если его нет ни в запросе, ни в профиле. */
export const DEFAULT_DISTRICT: DistrictCode = 'khujand';
/** Цена прицепа в день, если в каталоге нет ни одного (для расчёта перевозки). */
export const TRAILER_FALLBACK_TJS_DAY = 150;
/** Дороги длиннее прямой линии примерно на четверть. */
const ROAD_FACTOR = 1.25;
/** Дальше этого техника для района почти не выезжает — показываем, только если ближе ничего нет. */
const FAR_KM = 120;

// ---------- Выверенные запросы для пресетов (и подсказки в поле ввода) ----------

export const PRESET_PROMPTS: Record<AiPreset, L3> = {
  advisor: {
    tj: '1,5 га пиёз дар Бобоҷон Ғафуров, баргҳо зард шуда истодаанд. Чӣ кор кунам ва кадом техника лозим?',
    ru: '1,5 га лука в Б. Гафурове, желтеют листья. Что делать и какую технику взять?',
    en: '1.5 ha of onion in B. Gafurov, the leaves are turning yellow. What should I do and which machine do I need?',
  },
  photo: {
    tj: 'Акси баргҳои пиёз аз майдонам дар Спитамен — чӣ шудааст?',
    ru: 'Фото листьев лука с моего поля в Спитамене — что с ними?',
    en: 'Photo of onion leaves from my field in Spitamen — what is wrong with them?',
  },
  listing: {
    tj: 'Трактор МТЗ-82 бо плуг, Исфара, 350 сомонӣ барои гектар, худам кор мекунам',
    ru: 'Трактор МТЗ-82 с плугом, Исфара, 350 сомони за гектар, работаю сам',
    en: 'MTZ-82 tractor with a plough, Isfara, 350 somoni per hectare, I operate it myself',
  },
  market: {
    tj: 'Дар куҷо 5 тонна пиёзро аз Конибодом фоиданоктар фурӯшам ва оё ин ҳафта ядак гирам?',
    ru: 'Где выгоднее продать 5 тонн лука из Канибадама и стоит ли брать прицеп на этой неделе?',
    en: 'Where is it better to sell 5 tonnes of onion from Konibodom, and should I rent a trailer this week?',
  },
};

/** Фото-пресет в демо-режиме: выверенный результат «доктора полей» (лук, Спитамен). */
const DEMO_DIAGNOSIS: { id: string; confidence: AiConfidence }[] = [
  { id: 'thrips', confidence: 'high' },
  { id: 'downy', confidence: 'medium' },
  { id: 'nitrogen', confidence: 'low' },
];

// ---------- Слияние подсказок ----------

/** Подсказки из текста + ответ модели: текст надёжнее для района/площади, модель — для фото и смысла. */
export function mergeHints(h: AiHints, llm: LlmOutput | null, hasImage: boolean): AiHints {
  if (!llm) return h;
  let intent: AiIntent = llm.intent ?? h.intent;
  if (hasImage && (intent === 'advisor' || intent === 'general')) intent = 'photo';
  // «Что посадить?» — всегда совет с планом, ценами и техникой, как бы модель ни назвала сценарий
  if (h.question === 'whatToPlant' && !hasImage) intent = 'advisor';
  const useModelDistrict = h.districtSource !== 'text' && llm.district;
  return {
    ...h,
    intent,
    district: useModelDistrict ? llm.district : h.district,
    districtSource: useModelDistrict ? 'model' : h.districtSource,
    crop: hasImage ? (llm.crop ?? h.crop) : (h.crop ?? llm.crop),
    areaHa: h.areaHa ?? llm.areaHa,
    works: uniq([...h.works, ...llm.works]),
    types: uniq([...h.types, ...llm.equipmentTypes]),
    product: h.product ?? llm.product,
    qtyKg: h.qtyKg ?? llm.qtyKg,
  };
}

const uniq = <T,>(xs: T[]) => [...new Set(xs)];
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** «15 922 с..» → «15 922 с.»: сокращение валюты в конце фразы. */
const tidy = (s: string) => s.replace(/(с|TJS)\.\./g, '$1.').replace(/\s{2,}/g, ' ').trim();

const CYR_LAT: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n',
  о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y',
  ь: '', э: 'e', ю: 'yu', я: 'ya', ғ: 'gh', ӣ: 'i', қ: 'q', ӯ: 'u', ҳ: 'h', ҷ: 'j',
};
/** Модель для английского текста: «МТЗ-82» → «MTZ-82», «Беларус 1221» → «Belarus 1221». */
export function latinModel(model: string): string {
  return model.replace(/[а-яёғӣқӯҳҷ]/giu, (ch) => {
    const lat = CYR_LAT[ch.toLowerCase()] ?? ch;
    return ch === ch.toLowerCase() ? lat : lat.toUpperCase();
  });
}

/**
 * Название техники из каталога для ответа: в английском — латиницей («Прицеп 2ПТС-4» → «Trailer 2PTS-4»),
 * в остальных языках — как написал владелец.
 */
export function displayTitle(title: string, type: EquipmentType, lang: Lang): string {
  if (lang !== 'en' || !/[а-яёғқҳҷӣӯ]/i.test(title)) return title;
  const model = findModel(title);
  return model ? `${TYPE_TITLE[type].en} ${latinModel(model)}` : TYPE_TITLE[type].en;
}

// ---------- Техника ----------

const WORK_TO_KIND: Record<Work, WorkKind> = {
  plowing: 'soil',
  sowing: 'soil',
  spraying: 'spray',
  harvesting: 'harvest',
  irrigation: 'none',
  transport: 'none',
};

const TYPE_WORK: Partial<Record<EquipmentType, Work>> = {
  tractor: 'plowing',
  cultivator: 'plowing',
  motoblock: 'plowing',
  seeder: 'sowing',
  sprayer: 'spraying',
  drone: 'spraying',
  harvester: 'harvesting',
  trailer: 'transport',
};

/** Какая работа нужна: явно названная → по проблеме → по виду техники. */
export function workFor(h: AiHints): Work | null {
  if (h.works.length) return h.works[0]!;
  const p = h.problems[0] ? problemById(h.problems[0]) : undefined;
  if (p) return p.work;
  for (const t of h.types) if (TYPE_WORK[t]) return TYPE_WORK[t]!;
  return null;
}

/** Подходящие виды техники в порядке предпочтения (маленький участок — мотоблок, большой — дрон). */
export function typesFor(work: Work, h: AiHints): EquipmentType[] {
  const area = h.areaHa;
  const byWork: Record<Work, EquipmentType[]> = {
    plowing: area !== null && area <= 0.5 ? ['motoblock', 'tractor', 'cultivator'] : ['tractor', 'cultivator', 'motoblock'],
    sowing: ['seeder', 'tractor', 'motoblock'],
    spraying: area !== null && area < 0.3 ? ['sprayer', 'drone'] : ['drone', 'sprayer'],
    harvesting: ['harvester', 'tractor'],
    irrigation: ['other'],
    transport: ['trailer', 'other', 'tractor'],
  };
  const named = h.types.filter((t) => byWork[work].includes(t));
  return uniq([...named, ...byWork[work]]);
}

const MATCHER_CROP: Record<AiCrop, Crop> = {
  onion: 'onion',
  potato: 'potato',
  carrot: 'potato',
  tomato: 'potato',
  cucumber: 'potato',
  cotton: 'cotton',
  wheat: 'cotton',
  orchard: 'orchard',
  grape: 'orchard',
  melon: 'potato',
  cabbage: 'potato',
  corn: 'cotton',
  rice: 'cotton',
};

const PUMP_RE = /насос|pump|обёр|обер/i;
const HAUL_RE = /газел|боркаш|грузов|truck|прицеп|ядак|trailer/i;

export function pickEquipment(
  catalog: AiEquipment[],
  opts: { work: Work; types: EquipmentType[]; district: string; areaHa: number | null; crop: AiCrop | null; lang: Lang; limit?: number },
): AiEquipmentCard[] {
  const { work, types, district, areaHa, lang } = opts;
  const crop = MATCHER_CROP[opts.crop ?? 'onion'];
  const scored = catalog
    .filter((e) => types.includes(e.type))
    .filter((e) => e.type !== 'other' || (work === 'irrigation' ? PUMP_RE.test(e.title) : work === 'transport' && HAUL_RE.test(e.title)))
    .map((e) => {
      const distance = districtDistanceKm(district, e.district);
      const inRadius = distance !== null && distance <= (e.radiusKm ?? DEFAULT_RADIUS_KM);
      const estimate = areaHa ? rentCost(e.price, e.unit, areaHa, machineHours(e.type, work, areaHa, crop)) : null;
      return { e, distance, inRadius, estimate, typeRank: types.indexOf(e.type) };
    });
  const near = scored.filter((s) => s.distance !== null && s.distance <= FAR_KM);
  const pool = near.length ? near : scored;
  pool.sort(
    (a, b) =>
      Number(b.inRadius) - Number(a.inRadius) ||
      (a.distance ?? 999) - (b.distance ?? 999) ||
      a.typeRank - b.typeRank ||
      (a.estimate?.total ?? a.e.price) - (b.estimate?.total ?? b.e.price),
  );
  const limit = opts.limit ?? 3;
  const picked: (typeof pool)[number][] = [];
  const reasons = new Map<number, string>();
  const first = pool[0];
  if (first) {
    picked.push(first);
    reasons.set(first.e.id, txt(first.inRadius ? 'reasonRadius' : 'reasonNear', lang));
  }
  // Самый дешёвый на площадь (или по цене) — отдельной карточкой, если это другая машина
  const cheapest = [...pool].sort((a, b) => (a.estimate?.total ?? a.e.price) - (b.estimate?.total ?? b.e.price))[0];
  if (cheapest && !picked.includes(cheapest) && areaHa) {
    picked.push(cheapest);
    reasons.set(cheapest.e.id, txt('reasonCheap', lang));
  }
  for (const s of pool) {
    if (picked.length >= limit) break;
    if (picked.includes(s)) continue;
    picked.push(s);
    reasons.set(s.e.id, txt(s.e.rating !== null && s.e.rating >= 4.5 ? 'reasonRated' : 'reasonAlt', lang));
  }
  return picked.map((s) => ({
    ...s.e,
    title: displayTitle(s.e.title, s.e.type, lang),
    distanceKm: s.distance,
    inRadius: s.inRadius,
    estimate: s.estimate,
    reason: reasons.get(s.e.id) ?? txt('reasonAlt', lang),
  }));
}

// ---------- Цена работы ----------

/** Цены каталога на работу: самая частая единица (га/день/час), минимум, медиана, максимум. */
export function workPrice(catalog: AiEquipment[], types: EquipmentType[], work: Work) {
  const pool = catalog.filter((e) => types.includes(e.type) && e.type !== 'other' && (work !== 'transport' || e.type === 'trailer'));
  if (!pool.length) return null;
  const byUnit = new Map<PriceUnit, number[]>();
  for (const e of pool) byUnit.set(e.unit, [...(byUnit.get(e.unit) ?? []), e.price]);
  const [unit, prices] = [...byUnit.entries()].sort((a, b) => b[1].length - a[1].length || Number(b[0] === 'hectare') - Number(a[0] === 'hectare'))[0]!;
  const sorted = [...prices].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid]! : Math.round((sorted[mid - 1]! + sorted[mid]!) / 2);
  return { unit, min: sorted[0]!, max: sorted.at(-1)!, median, count: sorted.length };
}

const shiftIso = (iso: string, days: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

// ---------- Погода ----------

const shortDate = (iso: string, lang: Lang) => formatDateShort(iso, lang);

function dayNote(day: DayWeather, prev: DayWeather | undefined, work: Work | 'none', lang: Lang): { level: Level; note: string | null } {
  const n = (v: number) => formatDecimal(v, lang);
  if (work === 'irrigation') {
    if (day.rain >= 5) return { level: 'bad', note: fill(txt('noteIrrigation', lang), { mm: n(day.rain) }) };
    if (day.rain >= 2) return { level: 'warn', note: fill(txt('noteIrrigation', lang), { mm: n(day.rain) }) };
    return { level: 'ok', note: null };
  }
  if (work === 'transport' || work === 'none') {
    if (day.rain >= 8) return { level: 'warn', note: fill(txt('noteRoad', lang), { mm: n(day.rain) }) };
    return { level: 'ok', note: null };
  }
  const v = judgeDay(day, prev, WORK_TO_KIND[work]);
  const r = v.reasons[0];
  if (!r) return { level: v.level, note: null };
  const notes: Record<typeof r.code, () => string> = {
    rain: () => fill(txt('noteRainSoil', lang), { mm: n('mm' in r ? r.mm : 0) }),
    wetSoil: () => txt('noteWetSoil', lang),
    washOff: () => fill(txt('noteWashOff', lang), { mm: n('mm' in r ? r.mm : 0) }),
    wind: () => fill(txt('noteWind', lang), { gust: n('gust' in r ? r.gust : 0) }),
    grainWet: () => fill(txt('noteGrainWet', lang), { h: 'humidity' in r ? r.humidity : 0 }),
    harvestRain: () => fill(txt('noteHarvestRain', lang), { mm: n('mm' in r ? r.mm : 0) }),
  };
  return { level: v.level, note: notes[r.code]() };
}

export function weatherAdvice(
  days: DayWeather[] | null,
  opts: { work: Work | 'none'; today: string; place: string; lang: Lang },
): AiWeatherAdvice | null {
  const { work, today, place, lang } = opts;
  if (!days || days.length === 0) return null;
  const all = days.filter((d) => d.date >= today).slice(0, 7);
  if (all.length === 0) return null;
  const out: AiWeatherDay[] = all.map((d) => {
    const prev = days[days.indexOf(d) - 1];
    const { level, note } = dayNote(d, prev, work, lang);
    return { date: d.date, rain: d.rain, tMax: d.tMax, tMin: d.tMin, wind: d.wind, gust: d.gust, level, note };
  });
  const best = out.find((d) => d.level === 'ok') ?? null;
  const soonBad = out.slice(0, 3).filter((d) => d.level !== 'ok');
  const workName = work === 'none' ? WORK_NAME.transport[lang] : WORK_NAME[work][lang];
  let summary: string;
  if (!best) summary = fill(txt('wxNoGood', lang), { work: workName });
  else if (soonBad.length === 0) summary = fill(txt('wxOk', lang), { work: workName });
  else
    summary = fill(txt('wxMove', lang), {
      bad: soonBad.map((d) => shortDate(d.date, lang)).join(', '),
      work: workName,
      best: shortDate(best.date, lang),
    });
  const raw = best ? days.find((d) => d.date === best.date) : undefined;
  const window = work === 'spraying' && raw?.sprayWindow ? raw.sprayWindow : null;
  if (window) summary += ' ' + fill(txt('wxWindow', lang), window);
  return { place, work, days: out, bestDate: best?.date ?? null, window, summary };
}

// ---------- Рынок ----------

const nameIn = (n: { name_tj: string; name_ru: string; name_en: string | null }, lang: Lang) =>
  (lang === 'en' ? n.name_en : lang === 'ru' ? n.name_ru : n.name_tj) || n.name_ru || n.name_tj;

export function marketAdvice(
  prices: AiPrices,
  catalog: AiEquipment[],
  opts: { product: string | null; qtyKg: number | null; district: string; lang: Lang },
): { advice: AiMarketAdvice | null; picked: boolean } {
  const { lang } = opts;
  const withPrices = prices.rows.filter((r) => Object.values(r.cells).some((c) => c.price !== null));
  let row = opts.product
    ? withPrices.find((r) => (r.product.name_en ?? '').toLowerCase() === opts.product!.toLowerCase())
    : undefined;
  let picked = false;
  if (!row && !opts.product) {
    // Продукт не назван — берём тот, где разница цен между рынками больше всего (в процентах)
    const spread = (r: (typeof withPrices)[number]) => {
      const ps = Object.values(r.cells).map((c) => c.price).filter((p): p is number => p !== null);
      return ps.length > 1 ? (Math.max(...ps) - Math.min(...ps)) / Math.min(...ps) : 0;
    };
    row = [...withPrices].sort((a, b) => spread(b) - spread(a))[0];
    picked = !!row;
  }
  if (!row) return { advice: null, picked: false };

  const from = DISTRICT_CENTERS[opts.district as DistrictCode] ?? DISTRICT_CENTERS[DEFAULT_DISTRICT];
  const qtyKg = opts.qtyKg ?? 1000;
  const trips = Math.max(1, Math.ceil(qtyKg / 1000 / TRAILER_T_PER_TRIP));
  const trailers = catalog
    .filter((e) => e.type === 'trailer' && e.unit === 'day')
    .map((e) => ({ e, d: districtDistanceKm(opts.district, e.district) ?? 999 }))
    .sort((a, b) => a.d - b.d || a.e.price - b.e.price);
  const trailer = trailers[0]?.e ?? null;
  const rent = trailer?.price ?? TRAILER_FALLBACK_TJS_DAY;

  const all: AiMarketRow[] = [];
  for (const m of prices.markets) {
    const cell = row.cells[m.id];
    if (!cell || cell.price === null) continue;
    const point = marketPoint([m.name_tj, m.name_ru, m.name_en], m.district);
    const km = point ? Math.round(distanceKm(from, point) * ROAD_FACTOR) : null;
    const fuel = km !== null ? 2 * km * FUEL_L_PER_KM * DIESEL_TJS_PER_L * trips : 0;
    const transport = Math.round(trips * rent + fuel);
    const trend = cell.prev === null ? null : cell.price > cell.prev ? 'up' : cell.price < cell.prev ? 'down' : 'same';
    all.push({
      market: nameIn(m, lang),
      price: cell.price,
      prev: cell.prev,
      trend,
      distanceKm: km,
      transport,
      net: Math.round(cell.price * qtyKg - transport),
    });
  }
  if (all.length === 0) return { advice: null, picked };
  // Рынков с ценами может быть десятки — сравниваем ближайшие (как калькулятор на странице цен)
  // От ближнего к дальнему
  const rows = nearestMarkets(all.map((r, i) => ({ i, km: r.distanceKm })), NEAREST_MARKETS).map((x) => all[x.i]!);
  const best = rows.reduce((bi, r, i) => (r.net > rows[bi]!.net ? i : bi), 0);
  const nearest = rows.reduce((ni, r, i) => ((r.distanceKm ?? 999) < (rows[ni]!.distanceKm ?? 999) ? i : ni), 0);
  return {
    picked,
    advice: {
      product: nameIn(row.product, lang),
      productId: row.product.id,
      qtyKg,
      from: districtName(opts.district, lang),
      date: prices.date,
      rows,
      best,
      gain: best !== nearest ? rows[best]!.net - rows[nearest]!.net : null,
      trailer: trailer ? { id: trailer.id, title: trailer.title, price: trailer.price } : null,
      trips,
    },
  };
}

// ---------- Объявление ----------

const DEFAULT_UNIT: Record<EquipmentType, PriceUnit> = {
  tractor: 'hectare',
  cultivator: 'day',
  seeder: 'hectare',
  sprayer: 'day',
  harvester: 'hectare',
  motoblock: 'hour',
  drone: 'hectare',
  trailer: 'day',
  other: 'day',
};

export function listingDraft(h: AiHints, llm: LlmOutput | null, lang: Lang): AiListingDraft {
  const l = llm?.listing ?? null;
  const type: EquipmentType = l?.type ?? h.types.find((t) => t !== 'other') ?? h.types[0] ?? 'tractor';
  const typeWord = TYPE_TITLE[type][lang];
  const model = h.model;
  const shownModel = model && lang === 'en' ? latinModel(model) : model;
  const autoTitle = shownModel
    ? new RegExp(`^${typeWord}`, 'i').test(shownModel) ? shownModel : `${typeWord} ${shownModel}`
    : typeWord;
  const title = (l?.title?.trim() || autoTitle).slice(0, 100);
  const district = h.districtSource === 'text' ? h.district : (l?.district ?? h.district);
  const price = h.price ?? l?.price ?? null;
  const unit = h.unit ?? l?.unit ?? DEFAULT_UNIT[type];
  const withOperator = h.withOperator ?? l?.withOperator ?? (type === 'tractor' || type === 'harvester' || type === 'drone');
  const works = resolveWorks(h.works, type);

  const description: Record<Lang, string> = { tj: '', ru: '', en: '' };
  for (const lg of ['tj', 'ru', 'en'] as const) {
    const fromModel = l?.description?.[lg]?.trim();
    if (fromModel) {
      description[lg] = fromModel.slice(0, 600);
      continue;
    }
    const place = district ? ' ' + fill(LISTING_PLACE[lg], { place: districtName(district, lg) }) : '';
    description[lg] = (
      fill(LISTING_TEMPLATE[type][lg], {
        model: model ? `${TYPE_TITLE[type][lg]} ${lg === 'en' ? latinModel(model) : model}` : TYPE_TITLE[type][lg],
        op: OPERATOR_TEXT[withOperator ? 'yes' : 'no'][lg],
      }) + place
    ).replace(/\s+/g, ' ').trim();
  }
  const missing: AiListingDraft['missing'] = [];
  if (!district) missing.push('district');
  if (price === null) missing.push('price');
  if (title.length < 3) missing.push('title');

  // Описание в форму — на языке пользователя первым, затем остальные два (покупатели разные)
  const order = [lang, ...(['tj', 'ru', 'en'] as const).filter((x) => x !== lang)];
  const q = new URLSearchParams({ type, title, unit, op: withOperator ? '1' : '0', works: works.join(',') });
  if (district) q.set('district', district);
  if (price !== null) q.set('price', String(price));
  q.set('description', order.map((x) => description[x]).join('\n\n').slice(0, 2000));
  return { type, title, district, price, unit, withOperator, works, description, missing, applyHref: `/me/equipment/new?${q}` };
}

// ---------- Сборка ответа ----------

export type EngineInput = {
  lang: Lang;
  text: string;
  hints: AiHints;
  llm: LlmOutput | null;
  hasImage: boolean;
  snapshot: AiSnapshot;
  weather: DayWeather[] | null;
  source: AiSource;
  /** Шаги, которые уже прошёл вызывающий (модель, фото) */
  steps: AiStep[];
  notice: string | null;
  /** Демо-пресет фото: выверенный диагноз */
  demoPhoto?: boolean;
};

const TITLE_KEY: Record<AiIntent, AiTextKey> = {
  advisor: 'titleAdvisor',
  photo: 'titlePhoto',
  listing: 'titleListing',
  market: 'titleMarket',
  general: 'titleGeneral',
};

const UNIT_SHORT: Record<PriceUnit, L3> = {
  hectare: { tj: 'га', ru: 'га', en: 'ha' },
  day: { tj: 'рӯз', ru: 'день', en: 'day' },
  hour: { tj: 'соат', ru: 'час', en: 'hour' },
};

export function priceLabel(price: number, unit: PriceUnit, lang: Lang): string {
  return `${formatMoney(price, lang)}/${UNIT_SHORT[unit][lang]}`;
}

function qtyLabel(kg: number, lang: Lang): string {
  return kg >= 1000 ? `${String(Math.round((kg / 1000) * 10) / 10).replace('.', lang === 'en' ? '.' : ',')} ${txt('tonnes', lang)}` : `${kg} ${txt('kg', lang)}`;
}

const areaLabel = (ha: number, lang: Lang) => `${String(ha).replace('.', lang === 'en' ? '.' : ',')} ${txt('ha', lang)}`;

export function buildAnswer(input: EngineInput): AiResponse {
  const { lang, hints: h, llm, snapshot, source } = input;
  const steps: AiStep[] = [...input.steps];
  const intent = h.intent;
  const district = (h.district ?? DEFAULT_DISTRICT) as DistrictCode;
  const place = districtName(district, lang);
  const facts: AiResponse['facts'] = [];
  const bullets: string[] = [];
  const parts: string[] = [];
  let equipment: AiEquipmentCard[] = [];
  let diagnosis: AiResponse['diagnosis'] = [];
  let listing: AiListingDraft | null = null;
  let market: AiMarketAdvice | null = null;
  let weather: AiWeatherAdvice | null = null;
  let catalogHref: string | null = null;
  let links: AiResponse['links'] = [];

  if (h.crop) facts.push({ label: txt('factCrop', lang), value: CROP_INFO[h.crop].name[lang] });
  if (h.areaHa) facts.push({ label: txt('factArea', lang), value: areaLabel(h.areaHa, lang) });
  if (h.district) facts.push({ label: txt('factPlace', lang), value: place });
  if (intent !== 'general') steps.push({ key: 'place', ok: h.district !== null, detail: place });

  const equipmentFor = (work: Work) => {
    const types = typesFor(work, h);
    equipment = pickEquipment(snapshot.catalog, { work, types, district, areaHa: h.areaHa, crop: h.crop, lang });
    const region = regionOf(district);
    catalogHref = `/equipment?work=${work}${region ? `&region=${region}` : ''}`;
    steps.push({ key: 'catalog', ok: equipment.length > 0, detail: String(equipment.length) });
    facts.push({ label: txt('factWork', lang), value: WORK_NAME[work][lang] });
  };

  const addWeather = (work: Work | 'none'): AiWeatherAdvice | null => {
    const w = weatherAdvice(input.weather, { work, today: snapshot.today, place, lang });
    steps.push({ key: 'weather', ok: w !== null });
    if (!w && work !== 'none' && work !== 'transport') bullets.push(txt('wxUnavailable', lang));
    return w;
  };

  if (intent === 'general') {
    // Вопрос о проекте или справка: ответ из базы знаний с живыми числами каталога и цен
    const topic = llm && h.question === 'open' ? null : (h.topic ?? (llm ? null : 'help'));
    if (topic) {
      const markets = snapshot.prices.markets.filter((m) => snapshot.prices.rows.some((r) => r.cells[m.id]?.price != null)).length;
      const a = topicAnswer(topic, lang, { listings: snapshot.catalog.length, markets });
      if (h.question === 'open' && !llm) parts.push(txt('openNoModel', lang));
      else parts.push(a.reply);
      bullets.push(...a.bullets);
      links = a.links;
    }
    steps.push({ key: 'knowledge', ok: !!topic || !!llm, detail: topic ?? undefined });
  } else if (intent === 'advisor' && h.question === 'whatToPlant') {
    // «Что посадить?» — советы по сезону и месту + живые цены этих культур + техника для сева рядом
    const season = h.season ?? seasonOfDate(snapshot.today);
    const zone = MOUNTAIN_DISTRICTS.has(district) ? 'mountain' : 'valley';
    const plan = PLANTING[season][zone];
    const subject = [h.areaHa ? areaLabel(h.areaHa, lang) : '', place].filter(Boolean).join(lang === 'tj' ? ' дар ' : lang === 'en' ? ' in ' : ', ');
    const names = plan.crops.map((p) => CROP_INFO[p.crop].name[lang]);
    parts.push(fill(txt('plantLead', lang), { subject: capitalize(subject), season: SEASON_NAME[season][lang], lead: plan.lead[lang], crops: names.join(', ') }));
    for (const p of plan.crops) {
      let line = fill(txt('plantItem', lang), { crop: capitalize(CROP_INFO[p.crop].name[lang]), why: p.why[lang], sow: CROP_GUIDE[p.crop].sow[lang] });
      const product = CROP_INFO[p.crop].product;
      const m = product ? marketAdvice(snapshot.prices, snapshot.catalog, { product, qtyKg: null, district, lang }).advice : null;
      const near = m?.rows[0];
      if (near) {
        const trend = near.trend === 'up' ? txt('plantTrendUp', lang) : near.trend === 'down' ? txt('plantTrendDown', lang) : '';
        line += fill(txt('plantPrice', lang), { market: near.market, price: formatMoney(near.price, lang), trend });
      }
      bullets.push(line);
    }
    if (plan.tip) bullets.push(plan.tip[lang]);
    bullets.push(txt('plantMore', lang));
    steps.push({ key: 'knowledge', ok: true, detail: season });
    steps.push({ key: 'prices', ok: snapshot.prices.rows.length > 0 });
    if (season !== 'winter') {
      equipmentFor('sowing');
      // Прогноз на неделю — только если спрашивают про нынешний сезон (про «лето» в декабре он ни к чему)
      if (season === seasonOfDate(snapshot.today)) weather = addWeather('sowing');
    }
    links = [
      { href: '/prices', label: txt('linkPrices', lang) },
      { href: '/school', label: txt('linkSchool', lang) },
    ];
  } else if (intent === 'listing') {
    listing = listingDraft(h, llm, lang);
    steps.push({ key: 'draft', ok: listing.missing.length === 0 });
    parts.push(
      fill(txt('listingLead', lang), {
        title: listing.title,
        place: listing.district ? districtName(listing.district, lang) : txt('placeUnknown', lang),
        price: listing.price !== null ? priceLabel(listing.price, listing.unit, lang) : txt('priceUnknown', lang),
      }),
    );
    if (listing.missing.length) {
      const names: Record<AiListingDraft['missing'][number], AiTextKey> = { district: 'fieldDistrict', price: 'fieldPrice', title: 'fieldTitle' };
      parts.push(fill(txt('listingMissing', lang), { fields: listing.missing.map((m) => txt(names[m], lang)).join(', ') }));
    }
  } else if (intent === 'market') {
    const r = marketAdvice(snapshot.prices, snapshot.catalog, { product: h.product, qtyKg: h.qtyKg, district, lang });
    market = r.advice;
    steps.push({ key: 'prices', ok: market !== null, detail: snapshot.prices.date ?? undefined });
    if (market) {
      const best = market.rows[market.best]!;
      if (r.picked) parts.push(fill(txt('marketPick', lang), { product: market.product }));
      parts.push(
        fill(txt('marketLead', lang), {
          product: market.product,
          qty: qtyLabel(market.qtyKg, lang),
          market: best.market,
          price: formatMoney(best.price, lang),
          net: formatMoney(best.net, lang),
        }),
      );
      const nearest = market.rows.reduce((a, b) => ((a.distanceKm ?? 999) <= (b.distanceKm ?? 999) ? a : b));
      parts.push(
        market.gain !== null
          ? fill(txt('marketGain', lang), { near: nearest.market, gain: formatMoney(market.gain, lang) })
          : txt('marketNearBest', lang),
      );
      bullets.push(
        fill(txt(h.qtyKg ? 'marketAssumeQty' : 'marketAssume', lang), {
          trips: market.trips,
          trailer: market.trailer ? displayTitle(market.trailer.title, 'trailer', lang) : TYPE_TITLE.trailer[lang],
          rent: formatMoney(market.trailer?.price ?? TRAILER_FALLBACK_TJS_DAY, lang),
          fuel: String(FUEL_L_PER_KM).replace('.', lang === 'en' ? '.' : ','),
          diesel: DIESEL_TJS_PER_L,
        }),
      );
      const rising = market.rows.find((x) => x.trend === 'up');
      if (rising) bullets.push(fill(txt('trendHint', lang), { market: rising.market }));
    } else {
      parts.push(txt('marketNoData', lang));
    }
    // «Стоит ли брать технику сейчас?» — погода для названной работы, иначе для перевозки
    const work = workFor(h) ?? 'transport';
    if (work === 'transport' && snapshot.catalog.some((e) => e.type === 'trailer')) {
      equipment = pickEquipment(snapshot.catalog, { work, types: ['trailer'], district, areaHa: null, crop: h.crop, lang, limit: 2 });
      steps.push({ key: 'catalog', ok: equipment.length > 0, detail: String(equipment.length) });
    } else if (work !== 'transport') {
      equipmentFor(work);
    }
    weather = addWeather(work);
  } else {
    // advisor и photo: диагноз (если есть) + техника + погода
    const isPhoto = intent === 'photo';
    let problemIds = h.problems;
    if (input.demoPhoto) {
      diagnosis = DEMO_DIAGNOSIS.map((d) => ({ name: problemById(d.id)!.name[lang], confidence: d.confidence }));
      problemIds = DEMO_DIAGNOSIS.map((d) => d.id);
    } else if (llm?.diagnosis.length) {
      diagnosis = llm.diagnosis.slice(0, 3);
    } else if (isPhoto) {
      if (problemIds.length === 0 && h.crop) problemIds = typicalProblems(h.crop).slice(0, 3);
      diagnosis = problemIds.slice(0, 3).map((id, i) => ({ name: problemById(id)!.name[lang], confidence: i === 0 && h.problems.length ? 'medium' : 'low' }));
    }
    const main = problemIds[0] ? problemById(problemIds[0]) : undefined;
    steps.push({ key: 'knowledge', ok: !!main || diagnosis.length > 0 || !!h.crop });

    if (isPhoto && !llm && !input.demoPhoto && input.hasImage && diagnosis.length) parts.push(txt('photoLocal', lang));
    if (main && !(isPhoto && !llm && !input.demoPhoto)) parts.push(fill(txt('problemLead', lang), { name: main.name[lang] }));
    if (main) {
      bullets.push(...main.actions[lang]);
      if (main.work === 'spraying') bullets.push(SAFETY_NOTE[lang]);
      // «Также проверьте»: другие совпадения, а если их нет — типичные проблемы культуры
      const alsoIds = uniq([...problemIds.slice(1), ...(h.crop ? typicalProblems(h.crop) : [])]).filter((id) => id !== main.id);
      const others = alsoIds.slice(0, 2).map((id) => problemById(id)?.name[lang]).filter(Boolean);
      if (others.length && !isPhoto) parts.push(fill(txt('problemAlso', lang), { names: others.join(', ') }));
    }
    if (isPhoto && !main && diagnosis.length === 0) parts.push(txt('photoAsk', lang));

    // Сроки и подкормка — из справочника культур
    const guide = h.crop ? CROP_GUIDE[h.crop] : null;
    const cropName = h.crop ? capitalize(CROP_INFO[h.crop].name[lang]) : '';
    const asksGuide = h.question === 'timing' || h.question === 'feeding';
    if (asksGuide) {
      if (guide) {
        parts.push(
          h.question === 'timing'
            ? fill(txt('guideTiming', lang), { crop: cropName, sow: guide.sow[lang], harvest: guide.harvest[lang] })
            : fill(txt('guideFeeding', lang), { crop: cropName, feed: guide.feed[lang] }),
        );
        bullets.push(guide.tip[lang], GUIDE_NOTE[lang]);
      } else parts.push(txt('guideAskCrop', lang));
    }

    const work = workFor(h) ?? (isPhoto ? 'spraying' : null);
    if (work) {
      equipmentFor(work);
      const typeCount = equipment.length;
      if (h.question === 'price') {
        // Назван вид техники («цена дрона») — считаем только по нему
        const named = h.types.filter((t) => t !== 'other');
        const stat = workPrice(snapshot.catalog, named.length ? named : typesFor(work, h), work);
        if (stat) {
          const money = (n: number) => priceLabel(n, stat.unit, lang).split('/')[0]!;
          const unitWord = txt(stat.unit === 'hectare' ? 'unitHectare' : stat.unit === 'day' ? 'unitDay' : 'unitHour', lang);
          parts.push(
            fill(txt(stat.count > 1 ? 'priceRange' : 'priceOne', lang), {
              work: capitalize(WORK_NAME[work][lang]), min: money(stat.min), max: money(stat.max), median: money(stat.median),
              unit: unitWord, count: stat.count,
            }),
          );
          if (h.areaHa && stat.unit === 'hectare') {
            parts.push(fill(txt('priceTotal', lang), { area: areaLabel(h.areaHa, lang), total: formatMoney(Math.round(stat.median * h.areaHa), lang) }));
          }
        }
      }
      parts.push(
        typeCount
          ? fill(txt('advisorLead', lang), {
              subject: capitalize(
                [h.areaHa ? areaLabel(h.areaHa, lang) : '', h.crop ? CROP_INFO[h.crop].name[lang] : ''].filter(Boolean).join(' ') ||
                  txt('fieldWord', lang),
              ),
              place,
              work: WORK_NAME[work][lang],
              count: typeCount,
            })
          : txt('advisorNone', lang),
      );
      // Напоминания о площади и районе — только когда подбираем технику, а не отвечаем про сроки или цену
      const quiet = asksGuide || h.question === 'price' || h.question === 'canDo';
      if (!quiet && !h.areaHa && typeCount) parts.push(txt('advisorNoArea', lang));
      if (!asksGuide && !h.district) parts.push(txt('advisorNoPlace', lang));
      weather = addWeather(work);
      if (h.question === 'canDo' && weather && h.day !== null) {
        const date = shiftIso(snapshot.today, h.day);
        const d = weather.days.find((x) => x.date === date);
        if (d) {
          const dayWord = txt(h.day === 0 ? 'dayToday' : h.day === 1 ? 'dayTomorrow' : 'dayAfter', lang);
          const key = d.level === 'ok' ? 'canDoOk' : d.level === 'warn' ? 'canDoWarn' : 'canDoBad';
          const note = (d.note ?? '').trim().replace(/([^.!?])$/, '$1.');
          const lead = fill(txt(key, lang), { day: dayWord, date: shortDate(date, lang), work: WORK_NAME[work][lang], note });
          // Ближайший хороший день — не раньше спрошенного
          const next = weather.days.find((x) => x.date > date && x.level === 'ok');
          const best = d.level !== 'ok' && next ? ' ' + fill(txt('canDoBest', lang), { best: shortDate(next.date, lang) }) : '';
          parts.unshift(lead + best);
        }
      }
    } else if (!main && diagnosis.length === 0 && !asksGuide) {
      if (guide) {
        parts.push(fill(txt('guideTiming', lang), { crop: cropName, sow: guide.sow[lang], harvest: guide.harvest[lang] }));
        parts.push(txt('guideAskWork', lang));
        bullets.push(fill(txt('guideFeeding', lang), { crop: cropName, feed: guide.feed[lang] }), guide.tip[lang]);
      } else parts.push(txt('unclear', lang));
    }
    if (isPhoto && (diagnosis.length || main)) bullets.push(txt('photoConfirm', lang));
  }

  // Текст модели заменяет шаблонный, но факты (карточки, цены, погода) остаются из данных
  const reply = tidy(llm?.reply?.trim() ? llm.reply.trim() : parts.join(' '));
  // В «что посадить» пункты с живыми ценами по культурам важнее общих пунктов модели
  const useModelBullets = !!llm?.bullets.length && h.question !== 'whatToPlant';
  const finalBullets = (useModelBullets ? llm!.bullets.slice(0, 6) : bullets).map(tidy);
  if (llm && weather) finalBullets.push(weather.summary);

  return {
    intent,
    source,
    lang,
    title: txt(TITLE_KEY[intent], lang),
    reply,
    bullets: uniq(finalBullets).slice(0, 7),
    facts,
    diagnosis,
    equipment,
    catalogHref,
    listing,
    market,
    weather,
    steps,
    notice: input.notice,
    links,
    followUp: h.followUp,
  };
}

/**
 * Полностью локальный ответ (без модели): сервер при сбое провайдеров, браузер без сети,
 * демо-пресеты. preset — фиксированный сценарий (в демо-режиме запрос берётся из PRESET_PROMPTS).
 */
export function localAnswer(opts: {
  text: string;
  lang: Lang;
  district?: string | null;
  hasImage: boolean;
  snapshot: AiSnapshot;
  weather: DayWeather[] | null;
  source: AiSource;
  notice: string | null;
  preset?: AiPreset | null;
  steps?: AiStep[];
  context?: AiContext | null;
}): AiResponse {
  const hints = parseQuery(opts.text, { hasImage: opts.hasImage, fallbackDistrict: opts.district, context: opts.preset ? null : opts.context });
  if (opts.preset) hints.intent = opts.preset;
  return buildAnswer({
    lang: opts.lang,
    text: opts.text,
    hints,
    llm: null,
    hasImage: opts.hasImage,
    snapshot: opts.snapshot,
    weather: opts.weather,
    source: opts.source,
    steps: [{ key: 'intent', ok: true, detail: hints.intent }, ...(opts.steps ?? [])],
    notice: opts.notice,
    demoPhoto: opts.preset === 'photo' && opts.source === 'demo',
  });
}

/** Район, для которого нужен прогноз: из запроса/профиля или по умолчанию. */
export function forecastDistrict(h: AiHints): DistrictCode {
  return (h.district ?? DEFAULT_DISTRICT) as DistrictCode;
}

/** Нужен ли прогноз для сценария (для объявления — нет). */
export const needsWeather = (intent: AiIntent) => intent !== 'listing' && intent !== 'general';

export { txt };
