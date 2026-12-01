// «Где выгоднее продать урожай?» — сравнение рынков с учётом затрат на перевозку.
// Чистые функции: используются в клиентском калькуляторе и проверяются тестами.
import { rentalCost } from '@/lib/booking-rules';
import { DIESEL_TJS_PER_L, FUEL_L_PER_KM } from '@/lib/impact';

export type MarketPrice = {
  marketId: number;
  price: number | null;
  /** Своя стоимость перевозки до этого рынка (по расстоянию); нет — rent + fuel для чужого рынка */
  transport?: number;
};

export type MarginRow = {
  marketId: number;
  price: number;
  /** Выручка: количество × цена */
  revenue: number;
  /** Затраты на перевозку (0 — продажа на своём рынке) */
  transport: number;
  /** Выручка минус перевозка */
  net: number;
  /** Разница с продажей на своём рынке (null, если на своём рынке нет цены) */
  gain: number | null;
  home: boolean;
};

export type MarginInput = {
  /** Количество в единицах продукта (кг) */
  qty: number;
  homeMarketId: number;
  prices: MarketPrice[];
  /** Аренда транспорта за рейс (например, прицеп на день) */
  rent: number;
  /** Топливо и прочие расходы за рейс */
  fuel: number;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Строки по рынкам с ценой, самый выгодный — первым. */
export function compareMarkets({ qty, homeMarketId, prices, rent, fuel }: MarginInput): MarginRow[] {
  const rows: MarginRow[] = [];
  for (const p of prices) {
    if (p.price === null) continue;
    const home = p.marketId === homeMarketId;
    const revenue = rentalCost(qty, p.price);
    const transport = p.transport !== undefined ? round2(p.transport) : home ? 0 : round2(rent + fuel);
    const net = round2(revenue - transport);
    rows.push({ marketId: p.marketId, price: p.price, revenue, transport, net, gain: null, home });
  }
  // Сравниваем с тем, что реально останется на ближайшем рынке — с его дорогой
  // (раньше брали выручку без дороги: из Вахша до Истаравшана 307 км считались бесплатными).
  const homeNet = rows.find((r) => r.home)?.net ?? null;
  for (const r of rows) r.gain = homeNet === null ? null : round2(r.net - homeNet);
  return rows.sort((a, b) => b.net - a.net || Number(b.home) - Number(a.home));
}

/** Сколько ближайших рынков сравнивать: по всей стране их десятки, везти урожай за 300 км смысла нет. */
export const NEAREST_MARKETS = 5;

/**
 * Ближайшие к точке отправления рынки (по расстоянию по дороге), не больше limit.
 * Рынки без известного расстояния (km === null) — в конце.
 */
export function nearestMarkets<T extends { km: number | null }>(markets: T[], limit = NEAREST_MARKETS): T[] {
  return [...markets]
    .sort((a, b) => (a.km ?? Number.POSITIVE_INFINITY) - (b.km ?? Number.POSITIVE_INFINITY))
    .slice(0, limit);
}

/** Число из поля ввода (запятая или точка), неотрицательное; иначе null. */
export function parseAmount(raw: string): number | null {
  const s = raw.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) && n <= 10_000_000 ? n : null;
}

/** Ближе этого рынок считается «своим» — везти недалеко, перевозку не считаем. */
export const LOCAL_KM = 15;
/** Дороги длиннее прямой примерно на четверть. */
export const ROAD_FACTOR = 1.25;

/**
 * Перевозка одного рейса по расстоянию (км по дороге в одну сторону): аренда прицепа за рейс,
 * погрузка и прочие расходы, солярка туда и обратно. До LOCAL_KM — 0.
 */
export function tripCost(roadKm: number, rent: number, other: number): number {
  if (roadKm <= LOCAL_KM) return 0;
  // До целого сомони: копейки в оценке дороги только мешают читать
  return Math.round(rent + other + 2 * roadKm * FUEL_L_PER_KM * DIESEL_TJS_PER_L);
}
