'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { monthGrid } from '@/lib/booking-rules';
import { formatDate, MONTH_NAMES, monthTitle, WEEKDAYS_FULL, WEEKDAYS_SHORT, weekdayIndex } from '@/lib/format';
import { isLang, type Lang } from '@/lib/i18n';

// Подписи кнопок календаря — короткие и служебные, рядом с названиями месяцев (lib/format.ts)
const UI: Record<Lang, { pick: string; today: string; prev: string; next: string; close: string }> = {
  tj: { pick: 'Санаро интихоб кунед', today: 'Имрӯз', prev: 'Моҳи гузашта', next: 'Моҳи оянда', close: 'Пӯшидан' },
  ru: { pick: 'Выберите дату', today: 'Сегодня', prev: 'Предыдущий месяц', next: 'Следующий месяц', close: 'Закрыть' },
  en: { pick: 'Choose a date', today: 'Today', prev: 'Previous month', next: 'Next month', close: 'Close' },
};

type Props = {
  name: string;
  id?: string;
  /** Управляемое значение 'YYYY-MM-DD' ('' — не выбрано) */
  value?: string;
  defaultValue?: string;
  onChange?: (iso: string) => void;
  min?: string;
  max?: string;
  required?: boolean;
  /** Язык подписей; по умолчанию — язык страницы (<html lang>) */
  lang?: Lang;
  className?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
};

const subscribe = () => () => {};
const ISO = /^\d{4}-\d{2}-\d{2}$/;

function pageLang(): Lang {
  const l = document.documentElement.lang;
  return l === 'tg' ? 'tj' : isLang(l) ? l : 'tj';
}

function todayLocal(): string {
  // Сегодня по Душанбе (UTC+5) — как todayInDushanbe на сервере
  return new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10);
}

function addDays(iso: string, n: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Поле даты с календарём на языке сайта (месяцы и дни недели переключаются вместе с ТҶ / РУ / EN).
 * До загрузки JavaScript — обычное <input type="date">, поэтому форма работает всегда.
 * Значение уходит в форму в формате YYYY-MM-DD, как и раньше.
 */
export function DateField({
  name, id, value, defaultValue = '', onChange, min, max, required, lang: langProp, className = '',
  'aria-invalid': ariaInvalid, 'aria-describedby': describedBy,
}: Props) {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const controlled = value !== undefined;
  const [inner, setInner] = useState(defaultValue);
  const current = controlled ? value : inner;
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<{ y: number; m: number } | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const autoId = useId();
  const fieldId = id ?? `date-${autoId}`;

  const lang = langProp ?? (hydrated ? pageLang() : 'tj');
  const ui = UI[lang];

  const allowed = (d: string) => (!min || d >= min) && (!max || d <= max);

  function set(iso: string) {
    if (!controlled) setInner(iso);
    onChange?.(iso);
  }

  function openAt(iso?: string) {
    const base = iso && ISO.test(iso) ? iso : current && ISO.test(current) ? current : min && todayLocal() < min ? min : todayLocal();
    setView({ y: Number(base.slice(0, 4)), m: Number(base.slice(5, 7)) - 1 });
    setFocus(base);
    setOpen(true);
  }

  // Закрытие: клик снаружи и Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        rootRef.current?.querySelector<HTMLButtonElement>('button[data-trigger]')?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Фокус на выбранном/текущем дне при открытии и переходах стрелками
  useEffect(() => {
    if (open && focus) gridRef.current?.querySelector<HTMLButtonElement>(`button[data-day="${focus}"]`)?.focus();
  }, [open, focus, view]);

  if (!hydrated) {
    return (
      <input
        id={fieldId}
        type="date"
        name={name}
        min={min}
        max={max}
        required={required}
        defaultValue={current}
        className={className}
        aria-invalid={ariaInvalid}
        aria-describedby={describedBy}
      />
    );
  }

  function moveFocus(days: number) {
    if (!focus) return;
    const next = addDays(focus, days);
    setFocus(next);
    const y = Number(next.slice(0, 4));
    const m = Number(next.slice(5, 7)) - 1;
    if (!view || view.y !== y || view.m !== m) setView({ y, m });
  }

  function shiftMonth(delta: number) {
    if (!view) return;
    const m0 = view.m + delta;
    const y = view.y + Math.floor(m0 / 12);
    const m = ((m0 % 12) + 12) % 12;
    setView({ y, m });
    setFocus(`${y}-${String(m + 1).padStart(2, '0')}-01`);
  }

  const today = todayLocal();
  const weeks = view ? monthGrid(view.y, view.m) : [];
  const firstOfView = view ? `${view.y}-${String(view.m + 1).padStart(2, '0')}-01` : '';
  const prevDisabled = !!min && !!view && addDays(firstOfView, -1) < min;
  const nextMonthFirst = view
    ? `${view.m === 11 ? view.y + 1 : view.y}-${String(view.m === 11 ? 1 : view.m + 2).padStart(2, '0')}-01`
    : '';
  const nextDisabled = !!max && !!view && nextMonthFirst > max;

  return (
    <div ref={rootRef} className="relative">
      <button
        id={fieldId}
        type="button"
        data-trigger
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-describedby={describedBy}
        onClick={() => (open ? setOpen(false) : openAt())}
        className={`${className} flex items-center justify-between gap-2 text-start ${ariaInvalid ? 'border-anor-600 ring-1 ring-anor-600' : ''}`}
      >
        <span className={current ? 'text-stone-900' : 'text-stone-400'}>{current ? formatDate(current, lang) : ui.pick}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="size-5 shrink-0 text-forest-700" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M8 3v4M16 3v4M3 10h18" />
        </svg>
      </button>

      {/* Значение для формы (после кнопки: <label> вокруг поля указывает на кнопку). Невидимое поле с required даёт обычную проверку браузера «заполните поле» */}
      <input
        tabIndex={-1}
        aria-hidden="true"
        name={name}
        value={current}
        required={required}
        onChange={() => {}}
        onInvalid={() => openAt()}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px opacity-0"
      />
      {open && view && (
        <div
          role="dialog"
          aria-label={ui.pick}
          className="absolute start-0 z-40 mt-2 w-[19rem] max-w-[calc(100vw-2rem)] rounded-2xl bg-white p-3 shadow-2xl shadow-forest-900/20 ring-1 ring-sand-200"
        >
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => shiftMonth(-1)} disabled={prevDisabled} aria-label={ui.prev}
              className="inline-flex size-10 items-center justify-center rounded-lg text-forest-800 hover:bg-sand-100 disabled:opacity-30">‹</button>
            <p className="font-bold text-forest-900" aria-live="polite">{monthTitle(view.y, view.m, lang)}</p>
            <button type="button" onClick={() => shiftMonth(1)} disabled={nextDisabled} aria-label={ui.next}
              className="inline-flex size-10 items-center justify-center rounded-lg text-forest-800 hover:bg-sand-100 disabled:opacity-30">›</button>
          </div>
          <div className="mt-2 grid grid-cols-7 text-center text-xs font-semibold text-stone-500" aria-hidden="true">
            {WEEKDAYS_SHORT[lang].map((w) => <span key={w} className="py-1">{w}</span>)}
          </div>
          <div
            ref={gridRef}
            role="grid"
            aria-label={`${MONTH_NAMES[lang][view.m]} ${view.y}`}
            className="grid grid-cols-7 gap-1"
            onKeyDown={(e) => {
              const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
              if (step) {
                e.preventDefault();
                moveFocus(step);
              } else if (e.key === 'PageUp' || e.key === 'PageDown') {
                e.preventDefault();
                shiftMonth(e.key === 'PageUp' ? -1 : 1);
              }
            }}
          >
            {weeks.flat().map((d, i) => {
              if (!d) return <span key={`e${i}`} />;
              const ok = allowed(d);
              const selected = d === current;
              const isToday = d === today;
              return (
                <button
                  key={d}
                  type="button"
                  data-day={d}
                  disabled={!ok}
                  tabIndex={d === focus ? 0 : -1}
                  aria-pressed={selected}
                  aria-label={`${WEEKDAYS_FULL[lang][weekdayIndex(d)]}, ${formatDate(d, lang)}`}
                  onClick={() => {
                    set(d);
                    setOpen(false);
                    rootRef.current?.querySelector<HTMLButtonElement>('button[data-trigger]')?.focus();
                  }}
                  className={`flex aspect-square items-center justify-center rounded-lg text-sm tabular-nums transition ${
                    selected
                      ? 'bg-leaf-700 font-bold text-white'
                      : ok
                        ? `text-stone-800 hover:bg-leaf-50 ${isToday ? 'font-bold ring-1 ring-leaf-600' : ''}`
                        : 'text-stone-300 line-through'
                  }`}
                >
                  {Number(d.slice(8, 10))}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 border-t border-sand-200 pt-2 text-sm">
            <button
              type="button"
              disabled={!allowed(today)}
              onClick={() => {
                set(today);
                setOpen(false);
              }}
              className="min-h-10 rounded-lg px-3 font-semibold text-leaf-700 hover:bg-leaf-50 disabled:opacity-40"
            >
              {ui.today}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="min-h-10 rounded-lg px-3 font-semibold text-stone-600 hover:bg-sand-100">
              {ui.close}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
