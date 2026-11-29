import Link from 'next/link';
import { ConfirmButton } from '@/components/admin/ConfirmButton';
import { OrnateHeading } from '@/components/ornaments';
import { requireRole } from '@/lib/auth-guards';
import { db } from '@/lib/db';
import { getT, pageMetadata } from '@/lib/i18n-server';
import { adminDeleteReviewAction } from '../moderation-actions';

export const generateMetadata = () => pageMetadata('admin.reviews');

type Row = { id: number; rating: number; text: string; author: string; target: string; equipment_id: number; title: string; at: string };

/** Отзывы: самые низкие оценки сверху — их чаще нужно проверить. */
export default async function AdminReviewsPage() {
  await requireRole('admin', '/admin/reviews');
  const { t } = await getT();
  const rows = await db()<Row[]>`
    SELECT rv.id, rv.rating, rv.text, a.name AS author, tg.name AS target, e.id AS equipment_id, e.title,
           to_char(rv.created_at, 'DD.MM.YYYY') AS at
    FROM reviews rv JOIN users a ON a.id = rv.author_id JOIN users tg ON tg.id = rv.target_user_id
    JOIN bookings b ON b.id = rv.booking_id JOIN equipment e ON e.id = b.equipment_id
    ORDER BY rv.rating, rv.created_at DESC LIMIT 200`;

  return (
    <div className="flex flex-col gap-5 py-6">
      <OrnateHeading as="h1">{t('admin.reviews')}</OrnateHeading>
      {rows.length === 0 ? (
        <p className="text-stone-600">{t('admin.nothing')}</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.id} className={`rounded-2xl bg-white p-4 ring-1 ${r.rating <= 2 ? 'ring-anor-600' : 'ring-sand-200'}`}>
              <p className="flex flex-wrap items-center gap-x-3">
                <span className="font-bold text-wheat-700" aria-label={`${r.rating}/5`}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                <span className="text-sm text-stone-600">{r.at}</span>
              </p>
              <p className="mt-1">{r.text || '—'}</p>
              <p className="mt-1 text-sm text-stone-600">
                {r.author} → {r.target} · <Link href={`/equipment/${r.equipment_id}`} className="underline">{r.title}</Link>
              </p>
              <form action={adminDeleteReviewAction} className="mt-3">
                <input type="hidden" name="id" value={r.id} />
                <ConfirmButton label={t('admin.delete')} confirm={t('admin.confirm')} danger />
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
