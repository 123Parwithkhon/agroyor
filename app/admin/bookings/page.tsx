import Link from 'next/link';
import { ConfirmButton } from '@/components/admin/ConfirmButton';
import { OrnateHeading } from '@/components/ornaments';
import { requireRole } from '@/lib/auth-guards';
import { db } from '@/lib/db';
import { districtName } from '@/lib/districts';
import { formatDateRange } from '@/lib/format';
import type { DictKey } from '@/lib/i18n';
import { getT, pageMetadata } from '@/lib/i18n-server';
import { formatPhone } from '@/lib/phone';
import { adminCancelBookingAction } from '../moderation-actions';

export const generateMetadata = () => pageMetadata('admin.bookings');

const STATUSES = ['pending', 'confirmed', 'done', 'rejected', 'cancelled'] as const;
type Row = {
  id: number; status: (typeof STATUSES)[number]; start_date: string; end_date: string; note: string; stale: boolean;
  equipment_id: number; title: string; district: string; owner: string; owner_phone: string; renter: string; renter_phone: string;
};

/** Все брони сайта: фильтр по статусу, контакты обеих сторон, отмена брони админом. */
export default async function AdminBookingsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireRole('admin', '/admin/bookings');
  const { status: raw } = await searchParams;
  const status = STATUSES.find((s) => s === raw);
  const { lang, t } = await getT();
  const sql = db();
  const rows = await sql<Row[]>`
    SELECT b.id, b.status, b.start_date::text AS start_date, b.end_date::text AS end_date, b.note,
           (b.status = 'pending' AND b.created_at < now() - interval '3 days') AS stale,
           e.id AS equipment_id, e.title, e.district, o.name AS owner, o.phone AS owner_phone,
           r.name AS renter, r.phone AS renter_phone
    FROM bookings b JOIN equipment e ON e.id = b.equipment_id
    JOIN users o ON o.id = e.owner_id JOIN users r ON r.id = b.renter_id
    WHERE ${status ? sql`b.status = ${status}` : sql`true`}
    ORDER BY b.created_at DESC LIMIT 200`;

  const chip = (active: boolean) =>
    `inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold ${active ? 'border-leaf-700 bg-leaf-700 text-white' : 'border-stone-300 bg-white'}`;

  return (
    <div className="flex flex-col gap-5 py-6">
      <OrnateHeading as="h1">{t('admin.bookings')}</OrnateHeading>
      <nav className="flex flex-wrap gap-2" aria-label={t('admin.status')}>
        <Link href="/admin/bookings" className={chip(!status)}>{t('admin.all')}</Link>
        {STATUSES.map((s) => (
          <Link key={s} href={`/admin/bookings?status=${s}`} className={chip(status === s)}>{t(`bk.${s}` as DictKey)}</Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <p className="text-stone-600">{t('admin.nothing')}</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((b) => (
            <li key={b.id} className={`rounded-2xl bg-white p-4 ring-1 ${b.stale ? 'ring-anor-600' : 'ring-sand-200'}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <Link href={`/equipment/${b.equipment_id}`} className="font-bold text-forest-900 underline">{b.title}</Link>
                <span className="rounded-full bg-sand-100 px-2.5 py-0.5 text-sm font-semibold">#{b.id} · {t(`bk.${b.status}` as DictKey)}</span>
              </div>
              <p className="mt-1 text-sm text-stone-700">
                {formatDateRange(b.start_date, b.end_date, lang)} · {districtName(b.district, lang)}
              </p>
              <p className="mt-1 text-sm">
                {t('admin.owner')}: <b>{b.owner}</b> {formatPhone(b.owner_phone)} · {t('admin.renter')}: <b>{b.renter}</b> {formatPhone(b.renter_phone)}
              </p>
              {b.note && <p className="mt-1 text-sm italic text-stone-600">«{b.note}»</p>}
              {(b.status === 'pending' || b.status === 'confirmed') && (
                <form action={adminCancelBookingAction} className="mt-3">
                  <input type="hidden" name="id" value={b.id} />
                  <ConfirmButton label={t('admin.cancelBooking')} confirm={t('admin.confirm')} danger />
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
