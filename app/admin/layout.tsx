import { AdminTabs } from '@/components/admin/AdminTabs';
import { requireRole } from '@/lib/auth-guards';
import { db } from '@/lib/db';
import { getT } from '@/lib/i18n-server';

/** Панель администратора: всё под контролем — люди, объявления, брони, кличи, отзывы, цены и школа. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole('admin', '/admin');
  const { t } = await getT();
  // Бейдж на «Брони»: заявки, на которые владелец не отвечает больше 3 дней
  const [c] = await db()<{ pending: number }[]>`
    SELECT count(*)::int AS pending FROM bookings WHERE status = 'pending' AND created_at < now() - interval '3 days'`;

  return (
    <div className="mx-auto w-full max-w-5xl">
      <AdminTabs
        label={t('nav.admin')}
        items={[
          { href: '/admin', label: t('admin.overview') },
          { href: '/admin/users', label: t('admin.users') },
          { href: '/admin/equipment', label: t('admin.equipment') },
          { href: '/admin/bookings', label: t('admin.bookings'), count: c?.pending },
          { href: '/admin/requests', label: t('admin.requests') },
          { href: '/admin/reviews', label: t('admin.reviews') },
          { href: '/admin/prices', label: t('admin.prices') },
          { href: '/admin/school', label: t('admin.school') },
        ]}
      />
      {children}
    </div>
  );
}
