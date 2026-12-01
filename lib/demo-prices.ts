// Демо-цены рынков: одна формула для scripts/seed.mjs и для досоздания цен «до сегодня» на сайте
// (lib/queries/demo-prices.ts). Без импортов — файл читает и Node-скрипт напрямую.

/** Демо-репортёр (farmer3): его цены можно перезаписывать, цены настоящих репортёров — никогда. */
export const DEMO_REPORTER_PHONE = '+992900000003';

/** Базовая цена за кг, сомони (ключ — products.name_en). */
export const DEMO_BASE_PRICES: Record<string, number> = {
  Onion: 3,
  Potato: 4,
  Carrot: 3,
  Tomato: 8,
  Apples: 7,
  'Dried apricots': 35,
  Flour: 6,
  Beef: 75,
  Grapes: 12,
  Pomegranate: 15,
  Cucumbers: 6,
  Wheat: 4,
};

/** Разница главных рынков Согда: Худжанд, Истаравшан, Исфара (sort_order 1–3). */
export const DEMO_MARKET_FACTORS = [1.06, 1.0, 0.96];

/**
 * Множитель цены рынка. Главные рынки Согда — как раньше; остальные — по региону (полосы sort_order
 * из миграции 014: 10–29 Согд, 30–49 Хатлон, 50–59 РРП, 60–69 Душанбе, 70+ ГБАО) ± до 3% у каждого рынка.
 * В Душанбе дороже (большой спрос), в ГБАО — дальний завоз, в Хатлоне чуть дешевле (много своего урожая).
 */
export function demoMarketFactor(sortOrder: number): number {
  if (sortOrder >= 1 && sortOrder <= DEMO_MARKET_FACTORS.length) return DEMO_MARKET_FACTORS[sortOrder - 1]!;
  const region = sortOrder >= 70 ? 1.22 : sortOrder >= 60 ? 1.1 : sortOrder >= 50 ? 1.03 : sortOrder >= 30 ? 0.96 : 1.0;
  return region * (1 + (noise(sortOrder, 3.7, 11) - 0.5) * 0.06);
}

/** Цены меняются раз в столько дней. */
export const DEMO_PRICE_STEP_DAYS = 2;

/** Сколько дней истории держим (графики, «прошлая цена»). */
export const DEMO_PRICE_HISTORY_DAYS = 30;

const DAY_MS = 86_400_000;

function epochDay(iso: string): number {
  return Math.floor(Date.parse(`${iso}T00:00:00Z`) / DAY_MS);
}

export function addDaysIso(iso: string, days: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Детерминированный «шум» 0..1: одна и та же дата всегда даёт одну и ту же цену. */
function noise(a: number, b: number, c: number): number {
  const x = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Демо-цена продукта на рынке в дату: плавный сезонный тренд ±7% + шаг ±6% каждые DEMO_PRICE_STEP_DAYS дней
 * + разница рынков и регионов (demoMarketFactor). Внутри одного шага (2 дня) цена не меняется, на следующем — обязательно другая.
 */
export function demoPrice(base: number, productId: number, marketSortOrder: number, isoDate: string): number {
  const step = Math.floor(epochDay(isoDate) / DEMO_PRICE_STEP_DAYS);
  const unit = priceUnit(base);
  // Идём от нескольких шагов назад: если округление «съело» изменение, цена всё равно сдвигается на unit
  // (направление — по «шуму»), и сравнение идёт с уже сдвинутой ценой прошлого шага.
  let prev = roundTo(rawPrice(base, productId, marketSortOrder, step - 8), unit);
  for (let s = step - 7; s <= step; s++) {
    let cur = roundTo(rawPrice(base, productId, marketSortOrder, s), unit);
    if (cur === prev) {
      const up = noise(productId, marketSortOrder, s + 0.5) >= 0.5 || prev <= unit;
      cur = Math.round((up ? cur + unit : cur - unit) * 100) / 100;
    }
    prev = cur;
  }
  return prev;
}

/** Шаг цены: дешёвые продукты — 5 дирамов, дорогие (мясо, курага) — 25 дирамов. */
function priceUnit(base: number): number {
  return base < 20 ? 0.05 : 0.25;
}

function roundTo(value: number, unit: number): number {
  return Math.max(unit, Math.round(Math.round(value / unit) * unit * 100) / 100);
}

function rawPrice(base: number, productId: number, marketSortOrder: number, step: number): number {
  const trend = 1 + 0.07 * Math.sin((step * DEMO_PRICE_STEP_DAYS + productId * 5) / 6);
  const jitter = 1 + (noise(productId, marketSortOrder, step) - 0.5) * 0.12;
  return base * trend * jitter * demoMarketFactor(marketSortOrder);
}
