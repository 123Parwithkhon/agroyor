'use server';

import { revalidatePath } from 'next/cache';
import { logAdmin } from '@/lib/admin-log';
import { requireRole } from '@/lib/auth-guards';
import { db } from '@/lib/db';

// Модерация: брони, кличи, отзывы, цены. Каждое действие пишется в журнал (admin_log).

const idOf = (fd: FormData) => {
  const id = String(fd.get('id') ?? '');
  return /^\d{1,9}$/.test(id) ? id : null;
};

/** Отменить бронь (ожидающую или подтверждённую) — например, по жалобе. Арендатор увидит смену статуса. */
export async function adminCancelBookingAction(formData: FormData): Promise<void> {
  const admin = await requireRole('admin', '/admin/bookings');
  const id = idOf(formData);
  if (!id) return;
  const rows = await db()`
    UPDATE bookings SET status = 'cancelled', renter_seen = false, decided_at = now()
    WHERE id = ${id} AND status IN ('pending', 'confirmed') RETURNING id`;
  if (rows.length > 0) await logAdmin(admin.id, 'bookingCancel', `#${id}`);
  revalidatePath('/admin', 'layout');
  revalidatePath('/equipment', 'layout');
}

/** Закрыть или снова открыть клич фермера (спам, дубль, неактуален). */
export async function adminToggleRequestAction(formData: FormData): Promise<void> {
  const admin = await requireRole('admin', '/admin/requests');
  const id = idOf(formData);
  if (!id) return;
  const [row] = await db()<{ closed: boolean }[]>`
    UPDATE demand_requests SET closed = NOT closed WHERE id = ${id} RETURNING closed`;
  if (row) await logAdmin(admin.id, row.closed ? 'requestClose' : 'requestReopen', `#${id}`);
  revalidatePath('/admin', 'layout');
  revalidatePath('/requests');
}

/** Удалить отзыв (оскорбления, неправда). Рейтинг владельца пересчитается сам. */
export async function adminDeleteReviewAction(formData: FormData): Promise<void> {
  const admin = await requireRole('admin', '/admin/reviews');
  const id = idOf(formData);
  if (!id) return;
  const [row] = await db()<{ text: string }[]>`DELETE FROM reviews WHERE id = ${id} RETURNING text`;
  if (row) await logAdmin(admin.id, 'reviewDelete', `#${id} ${row.text.slice(0, 80)}`);
  revalidatePath('/admin', 'layout');
  revalidatePath('/equipment', 'layout');
}

/** Удалить ошибочно введённую цену. */
export async function adminDeletePriceAction(formData: FormData): Promise<void> {
  const admin = await requireRole('admin', '/admin/prices');
  const id = idOf(formData);
  if (!id) return;
  const [row] = await db()<{ info: string }[]>`
    DELETE FROM prices p USING products pr, markets m
    WHERE p.id = ${id} AND pr.id = p.product_id AND m.id = p.market_id
    RETURNING pr.name_ru || ', ' || m.name_ru || ', ' || p.date::text || ': ' || p.price::text AS info`;
  if (row) await logAdmin(admin.id, 'priceDelete', row.info);
  revalidatePath('/admin', 'layout');
  revalidatePath('/prices', 'layout');
  revalidatePath('/');
}
