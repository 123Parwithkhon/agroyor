import assert from 'node:assert/strict';
import { test } from 'node:test';
import { judgeAll, judgeDay, judgeRange, parseForecast, suggestDates, workKindOf, type DayWeather } from '@/lib/weather';

const day = (date: string, p: Partial<DayWeather> = {}): DayWeather => ({
  date, rain: 0, tMax: 15, tMin: 5, wind: 2, gust: 4, morningHumidity: 60, soil: 0.25,
  sprayWindow: { from: 6, to: 12 }, ...p,
});

test('тип техники → вид работ', () => {
  assert.equal(workKindOf('tractor'), 'soil');
  assert.equal(workKindOf('seeder'), 'soil');
  assert.equal(workKindOf('drone'), 'spray');
  assert.equal(workKindOf('sprayer'), 'spray');
  assert.equal(workKindOf('harvester'), 'harvest');
  assert.equal(workKindOf('trailer'), 'none');
});

test('трактор: ливень — нельзя, дождь — осторожно, мокрая почва после ливня — осторожно', () => {
  assert.equal(judgeDay(day('2026-11-30', { rain: 14 }), undefined, 'soil').level, 'bad');
  assert.equal(judgeDay(day('2026-11-30', { rain: 4 }), undefined, 'soil').level, 'warn');
  assert.equal(judgeDay(day('2026-12-01'), day('2026-11-30', { rain: 14 }), 'soil').reasons[0]?.code, 'wetSoil');
  assert.equal(judgeDay(day('2026-12-02'), day('2026-12-01'), 'soil').level, 'ok');
});

test('опрыскиватель и дрон: дождь смывает, сильный ветер — снос (с окном — предупреждение)', () => {
  assert.equal(judgeDay(day('d', { rain: 2 }), undefined, 'spray').reasons[0]?.code, 'washOff');
  const windy = judgeDay(day('d', { gust: 9, wind: 6 }), undefined, 'spray');
  assert.equal(windy.level, 'warn');
  assert.deepEqual(windy.reasons[0], { code: 'wind', gust: 9, window: { from: 6, to: 12 } });
  assert.equal(judgeDay(day('d', { gust: 9, sprayWindow: null }), undefined, 'spray').level, 'bad');
  // Дождь 4 мм — не беда для опрыскивания? Беда: смоет
  assert.equal(judgeDay(day('d', { rain: 4 }), undefined, 'spray').level, 'bad');
});

test('комбайн: дождь — нельзя, роса/дождь накануне — влажное зерно', () => {
  assert.equal(judgeDay(day('d', { rain: 3 }), undefined, 'harvest').level, 'bad');
  assert.equal(judgeDay(day('d', { morningHumidity: 90 }), undefined, 'harvest').reasons[0]?.code, 'grainWet');
  assert.equal(judgeDay(day('d'), day('p', { rain: 5 }), 'harvest').level, 'warn');
});

test('перенос: ближайшие сухие даты той же длины, где техника свободна', () => {
  const days = [
    day('2026-11-29'), day('2026-11-30', { rain: 14 }), day('2026-12-01'), day('2026-12-02'), day('2026-12-03'),
  ];
  const v = judgeAll(days, 'soil');
  const sel = { start: '2026-11-30', end: '2026-11-30' };
  assert.equal(judgeRange(v, sel.start, sel.end).level, 'bad');
  // Сегодня (29.11) нельзя раньше: 1 декабря почва ещё мокрая после ливня → 2 декабря
  assert.deepEqual(suggestDates(v, sel, '2026-11-30', () => true), { start: '2026-12-02', end: '2026-12-02' });
  // 2 декабря трактор занят → 3 декабря
  assert.deepEqual(suggestDates(v, sel, '2026-11-30', (s) => s !== '2026-12-02'), { start: '2026-12-03', end: '2026-12-03' });
  // Сухой день накануне ближе, чем 2 декабря → переносим на него
  assert.deepEqual(suggestDates(v, sel, '2026-11-29', () => true), { start: '2026-11-29', end: '2026-11-29' });
  // Две даты подряд
  assert.deepEqual(suggestDates(v, { start: '2026-11-30', end: '2026-12-01' }, '2026-11-30', () => true), { start: '2026-12-02', end: '2026-12-03' });
});

test('разбор ответа Open-Meteo: ветер днём, окно опрыскивания без дождя после', () => {
  const hours = Array.from({ length: 24 }, (_, h) => `2026-11-30T${String(h).padStart(2, '0')}:00`);
  const wind = hours.map((_, h) => (h >= 13 && h <= 18 ? 8 : 2));
  const rain = hours.map((_, h) => (h === 12 ? 0.5 : 0));
  const parsed = parseForecast({
    daily: { time: ['2026-11-30'], precipitation_sum: [0.5], temperature_2m_max: [12.4], temperature_2m_min: [1] },
    hourly: { time: hours, precipitation: rain, wind_speed_10m: wind, wind_gusts_10m: wind.map((w) => w + 2), relative_humidity_2m: hours.map(() => 80), soil_moisture_0_to_1cm: hours.map(() => null) },
  });
  const d = parsed[0]!;
  assert.equal(d.wind, 8);
  assert.equal(d.gust, 10);
  assert.equal(d.soil, null);
  // 05–08 тихо и сухо (дождь в 12:00 — за пределом 3 часов после 08), 09–11 — дождь в течение 3 часов
  assert.deepEqual(d.sprayWindow, { from: 5, to: 9 });
});
