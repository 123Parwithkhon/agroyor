'use client';

import { DateField } from '@/components/DateField';
import { useActionState, useState } from 'react';
import BookingCalendar from '@/components/booking/BookingCalendar';
import {
  daysInclusive, MAX_BOOKING_DAYS, parseQty, pickDate, rangeOverlaps, rentalCost, type DateRange,
} from '@/lib/booking-rules';
import type { CalendarLabels } from '@/lib/calendar-labels';
import type { FormState } from '@/lib/form-state';
import { formatAmount, formatMoney } from '@/lib/format';
import type { Lang } from '@/lib/i18n';
import { WeatherAdvisor } from '@/components/booking/WeatherAdvisor';

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  msgs: Record<string, string>;
  lang: Lang;
  today: string;
  price: number;
  /** Единица цены: день — считаем по датам; гектар и час — по введённому количеству */
  unit: 'day' | 'hectare' | 'hour';
  booked: DateRange[];
  calendar: CalendarLabels;
  /** Погодная подсказка под тип техники (без координат района — не показываем) */
  weather?: Omit<React.ComponentProps<typeof WeatherAdvisor>, 'sel' | 'onMove' | 'isFree' | 'today' | 'lang' | 'weekdays'>;
  labels: {
    start: string; end: string; comment: string; submit: string;
    calcTitle: string; qty: string; total: string; busy: string; note: string; pickHint: string;
    unitDays: string; unitHa: string; unitHours: string;
    calBusy: string; calFree: string; calSelected: string;
    groupOpen: string; groupHint: string; groupTarget: string;
  };
};

const control = 'min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-base';

/**
 * Заявка на бронь: выбор дат нажатием в календаре (или в полях дат) и мгновенный расчёт стоимости.
 * Расчёт — подсказка для фермера; сервер всё равно проверяет даты и пересечения сам.
 */
export default function BookingForm({ action, msgs, lang, today, price, unit, booked, calendar, weather, labels }: Props) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, null);
  const [sel, setSel] = useState({ start: state?.values?.startDate ?? '', end: state?.values?.endDate ?? '' });
  const [qtyRaw, setQtyRaw] = useState(state?.values?.qty ?? '');
  const [group, setGroup] = useState(state?.values?.group === 'on');
  const m = (key?: string) => (key ? (msgs[key] ?? msgs['err.generic']) : undefined);
  const f = state?.fields;

  const days = sel.start && sel.end ? daysInclusive(sel.start, sel.end) : null;
  const validRange = days !== null && days > 0;
  const busy = validRange && rangeOverlaps(sel.start, sel.end, booked);
  const tooLong = validRange && days > MAX_BOOKING_DAYS;
  const qty = unit === 'day' ? (validRange ? days : null) : parseQty(qtyRaw);
  const qtyBad = unit !== 'day' && qtyRaw.trim() !== '' && qty === null;
  const total = qty !== null && !busy && !tooLong ? rentalCost(qty, price) : null;
  const unitLabel = unit === 'day' ? labels.unitDays : unit === 'hectare' ? labels.unitHa : labels.unitHours;

  return (
    <form action={formAction} className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-3 rounded-xl border border-sand-200 bg-white p-4">
        <p className="text-sm text-stone-600">{labels.pickHint}</p>
        <BookingCalendar
          labels={calendar}
          booked={booked}
          today={today}
          text={{ busy: labels.calBusy, free: labels.calFree, selected: labels.calSelected }}
          selected={sel}
          onPick={(d) => setSel((s) => pickDate(s, d))}
        />
        {weather && (
          <div className="border-t border-sand-200 pt-3">
            <WeatherAdvisor
              {...weather}
              lang={lang}
              today={today}
              weekdays={calendar.weekdays}
              sel={sel.start ? sel : undefined}
              isFree={(s, e) => !rangeOverlaps(s, e, booked)}
              onMove={(r) => setSel(r)}
            />
          </div>
        )}
      </div>

      <div className="space-y-4 rounded-xl border border-sand-200 bg-white p-4">
        {state?.error && (
          <p role="alert" className="rounded-lg bg-anor-50 p-3 text-sm text-anor-700">{m(state.error)}</p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="f-startDate" className="block text-sm font-medium">{labels.start}</label>
            <DateField id="f-startDate" name="startDate" min={today} required value={sel.start} lang={lang}
              onChange={(v) => setSel((s) => ({ start: v, end: s.end && s.end < v ? '' : s.end }))}
              className={control} />
          </div>
          <div className="space-y-1">
            <label htmlFor="f-endDate" className="block text-sm font-medium">{labels.end}</label>
            <DateField id="f-endDate" name="endDate" min={sel.start || today} required value={sel.end} lang={lang}
              onChange={(v) => setSel((s) => ({ ...s, end: v }))} className={control} />
          </div>
        </div>
        {(f?.startDate || f?.endDate) && (
          <p role="alert" className="text-sm text-anor-700">{m(f.startDate ?? f.endDate)}</p>
        )}

        {unit !== 'day' && (
          <div className="space-y-1">
            <label htmlFor="f-qty" className="block text-sm font-medium">{labels.qty}</label>
            <input id="f-qty" name="qty" type="text" inputMode="decimal" value={qtyRaw}
              onChange={(e) => setQtyRaw(e.target.value)} className={control} aria-invalid={qtyBad} />
            {(qtyBad || f?.qty) && <p role="alert" className="text-sm text-anor-700">{m(f?.qty ?? 'err.qtyInvalid')}</p>}
          </div>
        )}

        {/* Складчина: только для оплаты за гектар — каждый сосед платит за свои гектары */}
        {unit === 'hectare' && (
          <div className="space-y-2 rounded-lg border border-leaf-600 bg-leaf-50 p-3">
            <label className="flex min-h-11 items-center gap-3 font-semibold text-leaf-800">
              <input type="checkbox" name="group" checked={group} onChange={(e) => setGroup(e.target.checked)} className="size-5" />
              {labels.groupOpen}
            </label>
            <p className="text-xs text-stone-700">{labels.groupHint}</p>
            {group && (
              <div className="space-y-1">
                <label htmlFor="f-groupTarget" className="block text-sm font-medium">{labels.groupTarget}</label>
                <input id="f-groupTarget" name="groupTarget" inputMode="decimal" required
                  defaultValue={state?.values?.groupTarget ?? '5'} className={control} />
                {f?.groupTarget && <p role="alert" className="text-sm text-anor-700">{m(f.groupTarget)}</p>}
              </div>
            )}
          </div>
        )}

        <div className="space-y-1">
          <label htmlFor="f-comment" className="block text-sm font-medium">{labels.comment}</label>
          <textarea id="f-comment" name="comment" rows={3} maxLength={500}
            defaultValue={state?.values?.comment}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base" />
        </div>

        {/* Расчёт стоимости обновляется сразу при выборе дат или вводе площади */}
        <div className="rounded-lg border-2 border-wheat-300 bg-wheat-50 p-3" aria-live="polite">
          <p className="text-sm font-semibold text-forest-900">{labels.calcTitle}</p>
          {busy && <p role="alert" className="mt-1 text-sm font-medium text-anor-700">{labels.busy}</p>}
          {tooLong && <p role="alert" className="mt-1 text-sm font-medium text-anor-700">{m('err.datesTooLong')}</p>}
          {total !== null && qty !== null && (
            <p className="mt-1 text-lg tabular-nums">
              {formatAmount(qty, lang)} {unitLabel} × {formatMoney(price, lang)} ={' '}
              <strong className="text-leaf-800">{formatMoney(total, lang)}</strong>
            </p>
          )}
          <p className="mt-1 text-xs text-stone-600">{labels.note}</p>
        </div>

        <button type="submit" disabled={pending || busy || tooLong}
          className="min-h-12 w-full rounded-lg bg-leaf-700 px-4 font-semibold text-white disabled:opacity-60">
          {labels.submit}
        </button>
      </div>
    </form>
  );
}
