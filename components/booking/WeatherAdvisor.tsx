'use client';

import { useEffect, useMemo, useState } from 'react';
import { fill } from '@/lib/fill';
import { formatDateShort } from '@/lib/format';
import type { Lang } from '@/lib/i18n';
import {
  fetchForecast, judgeAll, judgeRange, suggestDates, type DayWeather, type Reason, type WorkKind,
} from '@/lib/weather';

export type WeatherLabels = Record<
  | 'title' | 'legend' | 'loading' | 'error' | 'ok' | 'warnTitle' | 'badTitle' | 'pick' | 'beyond' | 'source'
  | 'rain' | 'wetSoil' | 'washOff' | 'wind' | 'window' | 'noWindow' | 'grainWet' | 'harvestRain'
  | 'adviceSoil' | 'adviceOther' | 'move' | 'moveDry' | 'moved' | 'noSlot' | 'mm' | 'ms',
  string
>;

type Props = {
  lat: number;
  lng: number;
  kind: WorkKind;
  lang: Lang;
  today: string;
  place: string;
  /** Подписи дней недели с понедельника (из calendarLabels) */
  weekdays: string[];
  labels: WeatherLabels;
  /** Выбранные даты брони (нет — показываем только прогноз на неделю) */
  sel?: { start: string; end: string };
  /** Свободна ли техника на даты (по подтверждённым броням) */
  isFree?: (start: string, end: string) => boolean;
  /** Перенос брони в один клик */
  onMove?: (range: { start: string; end: string }) => void;
};

const TONE = {
  ok: 'border-leaf-600',
  warn: 'border-wheat-500',
  bad: 'border-anor-600',
} as const;

/**
 * «Погода + тип техники»: прогноз Open-Meteo на неделю и предупреждение на выбранные даты
 * с кнопкой «перенести на ближайший подходящий день», где техника свободна.
 */
export function WeatherAdvisor({ lat, lng, kind, lang, today, place, weekdays, labels, sel, isFree, onMove }: Props) {
  const [days, setDays] = useState<DayWeather[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [moved, setMoved] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchForecast(lat, lng, ctrl.signal)
      .then(setDays)
      .catch((e) => {
        if (!ctrl.signal.aborted) {
          console.warn('Прогноз погоды:', e);
          setFailed(true);
        }
      });
    return () => ctrl.abort();
  }, [lat, lng]);

  const verdicts = useMemo(() => (days ? judgeAll(days, kind) : []), [days, kind]);
  const d = (iso: string) => formatDateShort(iso, lang);
  const weekday = (iso: string) => weekdays[(new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7] ?? '';

  if (failed) return <p className="text-sm text-stone-500">{labels.error}</p>;
  if (!days) return <p className="text-sm text-stone-500" aria-live="polite">{labels.loading}</p>;

  const week = verdicts.filter((v) => v.date >= today).slice(0, 7);
  const byDate = new Map(days.map((x) => [x.date, x]));
  const reasonText = (date: string, r: Reason): string => {
    const base = { date: d(date) };
    switch (r.code) {
      case 'rain': return fill(labels.rain, { ...base, mm: r.mm });
      case 'wetSoil': return fill(labels.wetSoil, { ...base, mm: r.mm });
      case 'washOff': return fill(labels.washOff, { ...base, mm: r.mm });
      case 'harvestRain': return fill(labels.harvestRain, { ...base, mm: r.mm });
      case 'grainWet': return fill(labels.grainWet, { ...base, h: r.humidity });
      case 'wind':
        return `${fill(labels.wind, { ...base, gust: r.gust })} ${
          r.window ? fill(labels.window, { date: d(date), from: pad(r.window.from), to: pad(r.window.to) }) : labels.noWindow
        }`;
    }
  };

  let verdict: React.ReactNode = null;
  if (kind !== 'none' && sel?.start) {
    const end = sel.end || sel.start;
    const range = judgeRange(verdicts, sel.start, end);
    if (!range.covered) {
      verdict = <p className="text-sm text-stone-600">{labels.beyond}</p>;
    } else if (range.level === 'ok') {
      verdict = <p className="rounded-lg bg-leaf-50 p-3 text-sm font-semibold text-leaf-800">✓ {moved ? labels.moved : labels.ok}</p>;
    } else {
      const next = suggestDates(verdicts, { start: sel.start, end }, today, isFree ?? (() => true));
      const bad = range.level === 'bad';
      verdict = (
        <div role="alert" className={`rounded-xl border-s-4 p-3 text-sm ${bad ? 'border-anor-600 bg-anor-50' : 'border-wheat-500 bg-wheat-50'}`}>
          <p className={`font-bold ${bad ? 'text-anor-700' : 'text-wheat-700'}`}>⚠ {bad ? labels.badTitle : labels.warnTitle}</p>
          <ul className="mt-1 space-y-1 text-stone-800">
            {range.days.flatMap((v) => v.reasons.map((r, i) => <li key={`${v.date}-${i}`}>{reasonText(v.date, r)}</li>))}
          </ul>
          {next ? (
            <>
              <p className="mt-2 font-semibold text-forest-900">
                {fill(kind === 'soil' ? labels.adviceSoil : labels.adviceOther, { date: d(next.start) })}
              </p>
              {onMove && (
                <button
                  type="button"
                  onClick={() => {
                    onMove(next);
                    setMoved(true);
                  }}
                  className="mt-2 min-h-11 rounded-lg bg-leaf-700 px-4 font-semibold text-white hover:bg-leaf-800"
                >
                  {fill(kind === 'soil' ? labels.moveDry : labels.move, { date: d(next.start) })}
                </button>
              )}
            </>
          ) : (
            <p className="mt-2 text-stone-700">{labels.noSlot}</p>
          )}
        </div>
      );
    }
  } else if (kind !== 'none') {
    verdict = <p className="text-sm text-stone-600">{labels.pick}</p>;
  }

  return (
    <section className="space-y-3" aria-label={fill(labels.title, { place })}>
      <p className="text-sm font-semibold text-forest-900">{fill(labels.title, { place })}</p>
      <ol className="grid grid-cols-7 gap-1">
        {week.map((v) => {
          const w = byDate.get(v.date)!;
          const selected = sel?.start && v.date >= sel.start && v.date <= (sel.end || sel.start);
          return (
            <li
              key={v.date}
              className={`flex flex-col items-center rounded-lg border-t-4 bg-sand-50 px-0.5 py-1.5 text-center text-[11px] leading-tight ${
                kind === 'none' ? 'border-sky-300' : TONE[v.level]
              } ${selected ? 'ring-2 ring-leaf-700' : ''}`}
              title={v.reasons.map((r) => reasonText(v.date, r)).join(' ')}
            >
              <span className="font-semibold text-stone-700">{weekday(v.date)}</span>
              <span className="text-stone-500">{d(v.date)}</span>
              <span aria-hidden="true" className="my-0.5 text-base">{w.rain >= 1 ? '🌧' : w.gust > 8 ? '💨' : w.rain > 0 ? '🌦' : '☀'}</span>
              <span className="font-bold tabular-nums">{w.tMax}°</span>
              {w.rain > 0 && <span className="tabular-nums text-sky-700">{w.rain} {labels.mm}</span>}
              {kind === 'spray' && <span className="tabular-nums text-stone-600">{w.gust} {labels.ms}</span>}
            </li>
          );
        })}
      </ol>
      {kind !== 'none' && <p className="text-xs text-stone-500">{labels.legend}</p>}
      <div aria-live="polite">{verdict}</div>
      <p className="text-[11px] text-stone-400">
        <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" className="underline">{labels.source}</a>
      </p>
    </section>
  );
}

const pad = (h: number) => String(h).padStart(2, '0');
