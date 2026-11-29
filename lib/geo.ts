// Координаты для карты Таджикистана. У объявлений нет точного адреса — только район,
// поэтому техника ставится у центра района (приблизительно) с небольшим разбросом.
import type { DistrictCode } from '@/lib/districts';

export type LatLng = [number, number];

/** Примерные центры городов и районов (широта, долгота) — по районному центру, точность ~5–10 км. */
export const DISTRICT_CENTERS: Record<DistrictCode, LatLng> = {
  khujand: [40.283, 69.622],
  buston: [40.226, 69.695],
  guliston: [40.27, 69.82],
  istaravshan: [39.911, 69.006],
  istiqlol: [40.567, 69.65],
  isfara: [40.117, 70.625],
  konibodom: [40.283, 70.417],
  panjakent: [39.495, 67.61],
  ayni: [39.396, 68.537],
  asht: [40.667, 70.3],
  'b-gafurov': [40.217, 69.733],
  ghonchi: [39.97, 69.18],
  devashtich: [39.93, 69.3],
  'j-rasulov': [40.2, 69.55],
  zafarobod: [40.15, 68.83],
  'k-mastchoh': [39.35, 69.6],
  mastchoh: [40.25, 69.18],
  spitamen: [40.15, 69.37],
  shahriston: [39.77, 68.82],
  // Хатлон
  bokhtar: [37.836, 68.78],
  kulob: [37.914, 69.784],
  levakant: [37.86, 68.92],
  norak: [38.389, 69.32],
  'a-jomi': [37.93, 68.9],
  baljuvon: [38.31, 69.66],
  vakhsh: [37.71, 68.83],
  vose: [37.8, 69.65],
  danghara: [38.1, 69.33],
  jayhun: [37.25, 68.62],
  'j-balkhi': [37.59, 68.66],
  dusti: [37.35, 68.67],
  qubodiyon: [37.35, 68.17],
  kushoniyon: [37.8, 68.66],
  muminobod: [38.1, 70.03],
  'n-khusrav': [37.15, 68.25],
  panj: [37.24, 69.1],
  temurmalik: [38.02, 69.6],
  farkhor: [37.49, 69.4],
  hamadoni: [37.65, 69.65],
  khovaling: [38.34, 69.97],
  khuroson: [38.04, 68.66],
  shahrituz: [37.26, 68.14],
  'sh-shohin': [37.84, 70.04],
  yovon: [38.31, 69.04],
  // Районы республиканского подчинения
  vahdat: [38.556, 69.01],
  hisor: [38.526, 68.55],
  roghun: [38.69, 69.77],
  tursunzoda: [38.51, 68.23],
  varzob: [38.76, 68.82],
  lakhsh: [39.21, 70.86],
  nurobod: [38.68, 70.37],
  rasht: [39.04, 70.38],
  rudaki: [38.47, 68.8],
  sangvor: [38.69, 70.48],
  tojikobod: [39.1, 70.85],
  fayzobod: [38.55, 69.32],
  shahrinav: [38.57, 68.33],
  // Душанбе
  dushanbe: [38.56, 68.79],
  // ГБАО
  khorugh: [37.49, 71.55],
  vanj: [38.37, 71.45],
  darvoz: [38.46, 70.88],
  ishkoshim: [36.73, 71.61],
  murghob: [38.17, 73.96],
  roshtqala: [37.26, 71.82],
  rushon: [37.95, 71.55],
  shughnon: [37.53, 71.53],
};

/** Рынки по названию города (из БД: name_tj / name_ru / name_en). */
const MARKET_POINTS: { names: string[]; at: LatLng }[] = [
  { names: ['хуҷанд', 'худжанд', 'khujand'], at: [40.2843, 69.6313] },
  { names: ['истаравшан', 'istaravshan'], at: [39.9116, 69.004] },
  { names: ['исфара', 'isfara'], at: [40.124, 70.625] },
];

export function marketPoint(names: (string | null)[], district?: string | null): LatLng | null {
  const lower = names.filter(Boolean).map((n) => String(n).toLowerCase());
  const known = MARKET_POINTS.find((m) => m.names.some((n) => lower.some((l) => l.includes(n))))?.at;
  if (known) return known;
  // Остальные рынки (районные, кишлачные) — у центра своего района
  return (district && DISTRICT_CENTERS[district as DistrictCode]) || null;
}

/**
 * Детерминированный разброс вокруг центра района (по id объявления),
 * чтобы точки одного района не сливались в одну. До ~3 км.
 */
export function jitter([lat, lng]: LatLng, id: number): LatLng {
  const a = ((id * 137.508) % 360) * (Math.PI / 180);
  const r = 0.012 + ((id * 7) % 10) * 0.0025;
  return [lat + r * Math.sin(a), lng + r * Math.cos(a) * 1.3];
}

/** Радиус выезда по умолчанию, если владелец не указал (км). */
export const DEFAULT_RADIUS_KM = 20;

/** Расстояние по прямой между точками, км (формула гаверсинусов). */
export function distanceKm([lat1, lng1]: LatLng, [lat2, lng2]: LatLng): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLng = (lng2 - lng1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Расстояние между центрами районов, км (0 — тот же район; null — неизвестный код). */
export function districtDistanceKm(a: string, b: string): number | null {
  if (a === b) return 0;
  const pa = DISTRICT_CENTERS[a as DistrictCode];
  const pb = DISTRICT_CENTERS[b as DistrictCode];
  if (!pa || !pb) return null;
  return Math.round(distanceKm(pa, pb) * 10) / 10;
}

/** Районы, центры которых не дальше radiusKm от центра district (включая сам район). */
export function nearbyDistricts(district: string, radiusKm: number): string[] {
  return (Object.keys(DISTRICT_CENTERS) as DistrictCode[]).filter((code) => {
    const d = districtDistanceKm(district, code);
    return d !== null && d <= radiusKm;
  });
}

/** Ближайший к району рынок (индекс в списке точек рынков) — «точка А» для рейса с поля. */
export function nearestIndex(from: LatLng, points: (LatLng | null)[]): number | null {
  let best: number | null = null;
  let bestKm = Infinity;
  points.forEach((p, i) => {
    if (!p) return;
    const km = distanceKm(from, p);
    if (km < bestKm) {
      bestKm = km;
      best = i;
    }
  });
  return best;
}
