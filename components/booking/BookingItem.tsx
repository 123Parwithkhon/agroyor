import Link from 'next/link';
import type { Lang, T } from '@/lib/i18n';
import type { BookingRow } from '@/lib/queries/bookings';
import { formatDateRange } from '@/lib/format';
import Icon from '@/components/landing/Icon';
import { formatPhone, telLink, whatsappLink } from '@/lib/phone';
import {
  cancelBookingAction,
  confirmBookingAction,
  rejectBookingAction,
  reviewAction,
} from '@/app/me/actions';

type TFn = T;

const STATUS_KEY = {
  pending: 'bk.pending',
  confirmed: 'bk.confirmed',
  rejected: 'bk.rejected',
  cancelled: 'bk.cancelled',
  done: 'bk.done',
} as const;

// Цвет статуса: ждёт — пшеница, подтверждено — зелень, завершено — небо, отказ и отмена — серый
const STATUS_STYLE = {
  pending: 'bg-wheat-50 text-wheat-700 ring-wheat-400',
  confirmed: 'bg-leaf-50 text-leaf-800 ring-leaf-600',
  done: 'bg-sky-50 text-sky-700 ring-sky-500',
  rejected: 'bg-stone-100 text-stone-600 ring-stone-300',
  cancelled: 'bg-stone-100 text-stone-600 ring-stone-300',
} as const;

const btn = 'inline-flex min-h-11 items-center rounded-xl border border-stone-300 bg-white px-4 text-sm font-medium hover:bg-sand-50';
const btnMain = 'inline-flex min-h-11 items-center rounded-xl bg-leaf-700 px-4 text-sm font-semibold text-white hover:bg-leaf-800';

export default function BookingItem({
  b,
  role,
  lang,
  t,
}: {
  b: BookingRow;
  role: 'renter' | 'owner';
  lang: Lang;
  t: TFn;
}) {
  return (
    <li
      className={`rounded-2xl bg-white p-4 ${
        role === 'owner' && b.status === 'pending' ? 'ring-2 ring-wheat-400' : 'ring-1 ring-sand-200'
      } ${b.status === 'rejected' || b.status === 'cancelled' ? 'opacity-75' : ''}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <Link href={`/equipment/${b.equipment_id}`} className="text-base font-bold text-forest-900 underline-offset-2 hover:underline">
          {b.title}
        </Link>
        <span className="flex flex-wrap gap-1.5">
          {b.is_new && (
            <span className="rounded-full bg-anor-600 px-2.5 py-0.5 text-xs font-semibold text-white">{t('bk.new')}</span>
          )}
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${STATUS_STYLE[b.status]}`}>
            {t(STATUS_KEY[b.status])}
          </span>
        </span>
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-stone-800">
        <Icon name="calendar" className="size-4 shrink-0 text-leaf-700" />
        {formatDateRange(b.start_date, b.end_date, lang)}
      </p>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-stone-600">
        <Icon name="user" className="size-4 shrink-0 text-stone-500" />
        <span>
          {role === 'renter' ? t('bk.owner') : t('bk.renter')}: <span className="font-medium text-stone-800">{b.other_name}</span>
        </span>
      </p>
      {b.qty !== null && b.price_unit !== 'day' && (
        <p className="text-sm text-stone-700">
          {b.price_unit === 'hectare' ? t('calc.qtyHa') : t('calc.qtyHours')}: <b>{b.qty}</b>
        </p>
      )}
      {b.group_open && b.group_target_ha !== null && (
        <p className="mt-1 rounded-lg bg-leaf-50 px-2 py-1 text-sm font-medium text-leaf-800">
          {t('group.ownerSummary')
            .replace('{collected}', String(Math.round(((b.qty ?? 0) + b.group_joined_ha) * 100) / 100))
            .replace('{target}', String(b.group_target_ha))
            .replace('{members}', String(b.group_members))}
        </p>
      )}
      {b.comment && <p className="mt-1 text-sm">{b.comment}</p>}

      {b.other_phone && (
        <div className="mt-3 flex flex-wrap gap-2">
          <a href={telLink(b.other_phone)} className={btnMain}>
            {t('bk.call')} {formatPhone(b.other_phone)}
          </a>
          <a href={whatsappLink(b.other_phone)} className={btn} target="_blank" rel="noopener noreferrer">
            {t('bk.whatsapp')}
          </a>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {role === 'owner' && b.status === 'pending' && (
          <>
            <form action={confirmBookingAction}>
              <input type="hidden" name="id" value={b.id} />
              <button type="submit" className={btnMain}>{t('bk.confirm')}</button>
            </form>
            <form action={rejectBookingAction}>
              <input type="hidden" name="id" value={b.id} />
              <button type="submit" className={btn}>{t('bk.reject')}</button>
            </form>
          </>
        )}
        {role === 'renter' && (b.status === 'pending' || b.status === 'confirmed') && (
          <form action={cancelBookingAction}>
            <input type="hidden" name="id" value={b.id} />
            <button type="submit" className={btn}>{t('bk.cancel')}</button>
          </form>
        )}
      </div>

      {b.status === 'done' &&
        (b.reviewed ? (
          <p className="mt-3 flex items-center gap-1.5 text-sm text-leaf-800">
            <Icon name="check" className="size-4 shrink-0" />
            {t('bk.reviewed')}
          </p>
        ) : (
          // Отзыв — компактно: оценка, комментарий и кнопка в одну строку на широком экране
          <form action={reviewAction} className="mt-3 rounded-xl bg-sand-50 p-3">
            <input type="hidden" name="bookingId" value={b.id} />
            <label className="mb-1 block text-sm font-medium" htmlFor={`rt-${b.id}`}>{t('bk.rating')}</label>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
              <select
                id={`rt-${b.id}`}
                name="rating"
                defaultValue="5"
                className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 text-base sm:w-32"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{'★'.repeat(n)}</option>
                ))}
              </select>
              <input
                name="comment"
                maxLength={500}
                aria-label={t('bk.reviewComment')}
                placeholder={t('bk.reviewComment')}
                className="min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-base sm:flex-1"
              />
              <button type="submit" className={`${btnMain} justify-center`}>{t('bk.reviewSend')}</button>
            </div>
          </form>
        ))}
    </li>
  );
}