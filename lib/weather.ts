// Погода + тип техники: прогноз Open-Meteo (бесплатно, без ключа, лицензия CC BY 4.0)
// и правила, когда работать в поле опасно или невыгодно. Без зависимостей от сервера:
// прогноз запрашивает браузер, поэтому подсказка работает и в демо-версии на GitHub Pages.
import type { EquipmentType } from '@/lib/equipment';

/** Как погода влияет на работу техники. */
export type WorkKind = 'soil' | 'spray' | 'harvest' | 'none';

export function workKindOf(type: EquipmentType): WorkKind {
  if (type === 'tractor' || type === 'cultivator' || type === 'seeder' || type === 'motoblock') return 'soil';
  if (type === 'sprayer' || type === 'drone') return 'spray';
  if (type === 'harvester') return 'harvest';
  return 'none';
}

export type DayWeather = {
  date: string;
  /** Осадки за сутки, мм */
  rain: number;
  tMax: number;
  tMin: number;
  /** Максимум ветра и порывов в светлое время (06–20), м/с */
  wind: number;
  gust: number;
  /** Средняя влажность воздуха утром (06–10), % */
  morningHumidity: number;
  /** Влажность верхнего слоя почвы, м³/м³ (может не быть на дальние дни) */
  soil: number | null;
  /** Лучшее окно для опрыскивания: тихо (ветер ≤ 4, порывы ≤ 7 м/с), сухо и 3 часа после без дождя */
  sprayWindow: { from: number; to: number } | null;
};

export const FORECAST_DAYS = 16;

/** Прогноз по координатам. Часовой пояс — Душанбе. */
export async function fetchForecast(lat: number, lng: number, signal?: AbortSignal): Promise<DayWeather[]> {
  const q = new URLSearchParams({
    latitude: lat.toFixed(3),
    longitude: lng.toFixed(3),
    daily: 'precipitation_sum,temperature_2m_max,temperature_2m_min',
    hourly: 'precipitation,wind_speed_10m,wind_gusts_10m,relative_humidity_2m,soil_moisture_0_to_1cm',
    wind_speed_unit: 'ms',
    timezone: 'Asia/Dushanbe',
    forecast_days: String(FORECAST_DAYS),
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`, { signal });
  if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
  return parseForecast(await res.json());
}

type Raw = {
  daily: { time: string[]; precipitation_sum: (number | null)[]; temperature_2m_max: (number | null)[]; temperature_2m_min: (number | null)[] };
  hourly: {
    time: string[];
    precipitation: (number | null)[];
    wind_speed_10m: (number | null)[];
    wind_gusts_10m: (number | null)[];
    relative_humidity_2m: (number | null)[];
    soil_moisture_0_to_1cm?: (number | null)[];
  };
};

const num = (v: number | null | undefined) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/** Сводка по дням из ответа Open-Meteo (вынесена отдельно — проверяется тестами без сети). */
export function parseForecast(raw: Raw): DayWeather[] {
  const h = raw.hourly;
  return raw.daily.time.map((date, di) => {
    const idx: number[] = [];
    h.time.forEach((t, i) => {
      if (t.startsWith(date)) idx.push(i);
    });
    const hourOf = (i: number) => Number(h.time[i]!.slice(11, 13));
    const day = idx.filter((i) => hourOf(i) >= 6 && hourOf(i) <= 20);
    const morning = idx.filter((i) => hourOf(i) >= 6 && hourOf(i) <= 10);
    const soilVals = idx.map((i) => h.soil_moisture_0_to_1cm?.[i]).filter((v): v is number => typeof v === 'number');

    // Окно для опрыскивания: подряд идущие часы 05–20 с тихим ветром и без дождя,
    // и чтобы в 3 часа после окна дождя тоже не было (иначе смоет)
    const calm = (i: number) =>
      hourOf(i) >= 5 && hourOf(i) <= 20 && num(h.wind_speed_10m[i]) <= 4 && num(h.wind_gusts_10m[i]) <= 7 &&
      num(h.precipitation[i]) === 0 && [1, 2, 3].every((k) => num(h.precipitation[i + k]) === 0);
    let best: { from: number; to: number } | null = null;
    let start: number | null = null;
    for (const i of [...idx, -1]) {
      if (i >= 0 && calm(i)) {
        if (start === null) start = hourOf(i);
        continue;
      }
      if (start !== null) {
        const end = i >= 0 ? hourOf(i) : 21;
        if (!best || end - start > best.to - best.from) best = { from: start, to: end };
        start = null;
      }
    }

    return {
      date,
      rain: Math.round(num(raw.daily.precipitation_sum[di]) * 10) / 10,
      tMax: Math.round(num(raw.daily.temperature_2m_max[di])),
      tMin: Math.round(num(raw.daily.temperature_2m_min[di])),
      wind: Math.round(Math.max(0, ...day.map((i) => num(h.wind_speed_10m[i]))) * 10) / 10,
      gust: Math.round(Math.max(0, ...day.map((i) => num(h.wind_gusts_10m[i]))) * 10) / 10,
      morningHumidity: Math.round(morning.reduce((s, i) => s + num(h.relative_humidity_2m[i]), 0) / Math.max(1, morning.length)),
      soil: soilVals.length ? Math.round((soilVals.reduce((a, b) => a + b, 0) / soilVals.length) * 1000) / 1000 : null,
      sprayWindow: best && best.to - best.from >= 2 ? best : null,
    };
  });
}

export type Level = 'ok' | 'warn' | 'bad';

/** Почему день плохой. Тексты — в словаре (wx.reason.*), числа подставляются. */
export type Reason =
  | { code: 'rain'; mm: number }
  | { code: 'wetSoil'; mm: number }
  | { code: 'washOff'; mm: number }
  | { code: 'wind'; gust: number; window: { from: number; to: number } | null }
  | { code: 'grainWet'; humidity: number }
  | { code: 'harvestRain'; mm: number };

export type DayVerdict = { date: string; level: Level; reasons: Reason[] };

const worse = (a: Level, b: Level): Level => (a === 'bad' || b === 'bad' ? 'bad' : a === 'warn' || b === 'warn' ? 'warn' : 'ok');

/**
 * Оценка дня для работы. Пороги — простые агрономические правила:
 * почва: ливень ≥ 10 мм — нельзя, ≥ 3 мм или мокрая почва после дождя — с осторожностью;
 * опрыскивание: дождь ≥ 1 мм смывает препарат, ветер > 5 м/с или порывы > 8 м/с — снос;
 * уборка: дождь ≥ 2 мм — нельзя, роса/дождь накануне — зерно влажное до обеда.
 */
export function judgeDay(day: DayWeather, prev: DayWeather | undefined, kind: WorkKind): DayVerdict {
  const reasons: Reason[] = [];
  let level: Level = 'ok';
  const add = (l: Level, r: Reason) => {
    level = worse(level, l);
    reasons.push(r);
  };
  const prevRain = prev?.rain ?? 0;
  if (kind === 'soil') {
    if (day.rain >= 10) add('bad', { code: 'rain', mm: day.rain });
    else if (day.rain >= 3) add('warn', { code: 'rain', mm: day.rain });
    else if (prevRain >= 10 || (day.soil !== null && day.soil >= 0.4)) add('warn', { code: 'wetSoil', mm: prevRain });
  } else if (kind === 'spray') {
    if (day.rain >= 1) add('bad', { code: 'washOff', mm: day.rain });
    if (day.wind > 5 || day.gust > 8) add(day.sprayWindow ? 'warn' : 'bad', { code: 'wind', gust: Math.max(day.gust, day.wind), window: day.sprayWindow });
  } else if (kind === 'harvest') {
    if (day.rain >= 2) add('bad', { code: 'harvestRain', mm: day.rain });
    else if (prevRain >= 2 || day.morningHumidity >= 85) add('warn', { code: 'grainWet', humidity: day.morningHumidity });
  }
  return { date: day.date, level, reasons };
}

export function judgeAll(days: DayWeather[], kind: WorkKind): DayVerdict[] {
  return days.map((d, i) => judgeDay(d, days[i - 1], kind));
}

const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const diffDays = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

/**
 * Ближайшие к выбранным даты той же длины, где вся погода «ok» и техника свободна (isFree).
 * Ближайшие по расстоянию от выбранной даты (не раньше today), при равенстве — более поздние.
 */
export function suggestDates(
  verdicts: DayVerdict[],
  sel: { start: string; end: string },
  today: string,
  isFree: (start: string, end: string) => boolean,
): { start: string; end: string } | null {
  const len = diffDays(sel.start, sel.end);
  const byDate = new Map(verdicts.map((v) => [v.date, v.level]));
  const candidates = verdicts
    .map((v) => v.date)
    .filter((d) => d >= today && d !== sel.start)
    .sort((a, b) => {
      const da = diffDays(sel.start, a);
      const db = diffDays(sel.start, b);
      // Ближайший день в любую сторону; при равном расстоянии — более поздний
      return Math.abs(da) - Math.abs(db) || db - da;
    });
  for (const start of candidates) {
    const end = addDays(start, len);
    let ok = true;
    for (let d = start; d <= end; d = addDays(d, 1)) {
      if (byDate.get(d) !== 'ok') {
        ok = false;
        break;
      }
    }
    if (ok && isFree(start, end)) return { start, end };
  }
  return null;
}

/** Худшая оценка за выбранные даты и все причины (по дням). */
export function judgeRange(verdicts: DayVerdict[], start: string, end: string) {
  const inRange = verdicts.filter((v) => v.date >= start && v.date <= end);
  const level = inRange.reduce<Level>((l, v) => worse(l, v.level), 'ok');
  return { level, days: inRange.filter((v) => v.level !== 'ok'), covered: inRange.length > 0 };
}
