import 'server-only';
// Данные для «AgroYor AI» на сервере: каталог техники, цены рынков и прогноз погоды.
// Всё с таймаутом и кэшем в памяти: повторные запросы на стенде отвечают мгновенно,
// а при сбое БД или Open-Meteo отдаётся последняя удачная копия (до суток), а не ошибка.
import { DISTRICT_CENTERS } from '@/lib/geo';
import type { DistrictCode } from '@/lib/districts';
import { EQUIPMENT_TYPES } from '@/lib/equipment';
import { todayInDushanbe } from '@/lib/format';
import { getPriceBoard } from '@/lib/queries/prices';
import { listForMatching } from '@/lib/queries/equipment-search';
import { fetchForecast, type DayWeather } from '@/lib/weather';
import type { AiEquipment, AiPrices, AiSnapshot } from '@/lib/ai/types';

const SNAPSHOT_TTL_MS = 60_000;
const WEATHER_TTL_MS = 30 * 60_000;
const STALE_MS = 24 * 60 * 60_000;
const DB_TIMEOUT_MS = 4000;
const WEATHER_TIMEOUT_MS = 3500;

type Cached<T> = { at: number; value: T };

// Кэш переживает горячую перезагрузку в dev (как подключение к БД в lib/db.ts)
const store = globalThis as typeof globalThis & {
  __agroyorAiSnapshot?: Cached<AiSnapshot>;
  __agroyorAiWeather?: Map<string, Cached<DayWeather[]>>;
};

function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label}: таймаут ${ms} мс`)), ms);
    p.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e: unknown) => {
        clearTimeout(timer);
        reject(e instanceof Error ? e : new Error(String(e)));
      },
    );
  });
}

const EMPTY_PRICES: AiPrices = { date: null, markets: [], rows: [] };

async function loadCatalog(): Promise<AiEquipment[]> {
  const rows = await listForMatching([...EQUIPMENT_TYPES]);
  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    title: r.title,
    district: r.district,
    price: Number(r.price),
    unit: r.price_unit,
    withOperator: r.with_operator,
    photo: r.photo,
    rating: r.owner_rating === null ? null : Number(r.owner_rating),
    radiusKm: r.service_radius_km,
  }));
}

async function loadPrices(today: string): Promise<AiPrices> {
  const board = await getPriceBoard(today);
  return {
    date: board.date,
    markets: board.markets,
    rows: board.rows.map((r) => ({ product: r.product, cells: r.cells })),
  };
}

/**
 * Каталог + цены. Кэш на минуту; если БД не ответила — последняя удачная копия
 * или пустые данные (помощник всё равно ответит советом, просто без карточек).
 */
export async function loadSnapshot(): Promise<AiSnapshot> {
  const today = todayInDushanbe();
  const cached = store.__agroyorAiSnapshot;
  if (cached && Date.now() - cached.at < SNAPSHOT_TTL_MS && cached.value.today === today) return cached.value;
  try {
    const [catalog, prices] = await withTimeout(Promise.all([loadCatalog(), loadPrices(today)]), DB_TIMEOUT_MS, 'БД');
    const value: AiSnapshot = { today, catalog, prices };
    store.__agroyorAiSnapshot = { at: Date.now(), value };
    return value;
  } catch (e) {
    console.warn('[agroyor-ai] каталог/цены:', e instanceof Error ? e.message : e);
    if (cached && Date.now() - cached.at < STALE_MS) return { ...cached.value, today };
    return { today, catalog: [], prices: EMPTY_PRICES };
  }
}

/** Прогноз по центру района (Open-Meteo). null — нет ни свежего, ни сохранённого. */
export async function forecastFor(district: DistrictCode): Promise<DayWeather[] | null> {
  const cache = (store.__agroyorAiWeather ??= new Map());
  const hit = cache.get(district);
  if (hit && Date.now() - hit.at < WEATHER_TTL_MS) return hit.value;
  const center = DISTRICT_CENTERS[district];
  if (!center) return null;
  try {
    const days = await fetchForecast(center[0], center[1], AbortSignal.timeout(WEATHER_TIMEOUT_MS));
    cache.set(district, { at: Date.now(), value: days });
    return days;
  } catch (e) {
    console.warn('[agroyor-ai] погода:', e instanceof Error ? e.message : e);
    return hit && Date.now() - hit.at < STALE_MS ? hit.value : null;
  }
}
