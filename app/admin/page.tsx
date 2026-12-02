import Link from 'next/link';
import Icon, { type IconName } from '@/components/landing/Icon';
import { OrnateHeading } from '@/components/ornaments';
import { requireRole } from '@/lib/auth-guards';
import { db } from '@/lib/db';
import { fill } from '@/lib/fill';
import { todayInDushanbe } from '@/lib/format';
import type { DictKey } from '@/lib/i18n';
import { getT, pageMetadata } from '@/lib/i18n-server';

export const generateMetadata = () => pageMetadata('page.admin');

type Stats = {
  users: number; new_week: number; blocked: number; equipment: number; hidden: number;
  pending: number; confirmed: number; stale: number; requests: number; prices_today: number;
  lessons_done: number; learners: number;
};
type LogRow = { id: number; admin: string; action: string; target: string; at: string };

/** Обзор для админа: цифры по всему сайту, что требует внимания, журнал последних действий. */
export default async function AdminOverviewPage() {
  await requireRole('admin', '/admin');
  const { t } = await getT();
  const sql = db();
  const today = todayInDushanbe();
  const [s] = await sql<Stats[]>`
    SELECT
      (SELECT count(*)::int FROM users) AS users,
      (SELECT count(*)::int FROM users WHERE created_at > now() - interval '7 days') AS new_week,
      (SELECT count(*)::int FROM users WHERE blocked) AS blocked,
      (SELECT count(*)::int FROM equipment WHERE active AND NOT hidden_by_admin) AS equipment,
      (SELECT count(*)::int FROM equipment WHERE hidden_by_admin) AS hidden,
      (SELECT count(*)::int FROM bookings WHERE status = 'pending') AS pending,
      (SELECT count(*)::int FROM bookings WHERE status = 'confirmed') AS confirmed,
      (SELECT count(*)::int FROM bookings WHERE status = 'pending' AND created_at < now() - interval '3 days') AS stale,
      (SELECT count(*)::int FROM demand_requests WHERE NOT closed) AS requests,
      (SELECT count(*)::int FROM prices WHERE date = ${today}::date) AS prices_today,
      (SELECT count(*)::int FROM lesson_progress) AS lessons_done,
      (SELECT count(DISTINCT user_id)::int FROM lesson_progress) AS learners`;
  const log = await sql<LogRow[]>`
    SELECT l.id, u.name AS admin, l.action, l.target, to_char(l.created_at, 'DD.MM HH24:MI') AS at
    FROM admin_log l JOIN users u ON u.id = l.admin_id
    ORDER BY l.created_at DESC LIMIT 15`;
  if (!s) return null;

  type Card = { label: string; value: number; href: string; warn?: boolean };
  // Цифры по смыслу: люди, техника и брони, цены и обучение
  const groups: { title: string; icon: IconName; cards: Card[] }[] = [
    {
      title: t('admin.group.people'),
      icon: 'users',
      cards: [
        { label: t('admin.stat.users'), value: s.users, href: '/admin/users' },
        { label: t('admin.stat.newWeek'), value: s.new_week, href: '/admin/users?f=new' },
        { label: t('admin.filter.blocked'), value: s.blocked, href: '/admin/users?f=blocked', warn: s.blocked > 0 },
      ],
    },
    {
      title: t('admin.group.work'),
      icon: 'tractor',
      cards: [
        { label: t('admin.stat.equipment'), value: s.equipment, href: '/admin/equipment' },
        { label: t('admin.stat.hidden'), value: s.hidden, href: '/admin/equipment' },
        { label: t('admin.stat.pending'), value: s.pending, href: '/admin/bookings?status=pending', warn: s.stale > 0 },
        { label: t('admin.stat.confirmed'), value: s.confirmed, href: '/admin/bookings?status=confirmed' },
        { label: t('admin.stat.requests'), value: s.requests, href: '/admin/requests' },
      ],
    },
    {
      title: t('admin.group.prices'),
      icon: 'coins',
      cards: [
        { label: t('admin.stat.pricesToday'), value: s.prices_today, href: '/admin/prices', warn: s.prices_today === 0 },
        { label: t('admin.stat.lessons'), value: s.lessons_done, href: '/admin/school' },
        { label: t('admin.learners'), value: s.learners, href: '/admin/school' },
      ],
    },
  ];
  const attention = [
    s.stale > 0 && { text: fill(t('admin.stalePending'), { n: s.stale }), href: '/admin/bookings?status=pending' },
    s.prices_today === 0 && { text: t('admin.noPricesToday'), href: '/reporter' },
    s.blocked > 0 && { text: fill(t('admin.blockedCount'), { n: s.blocked }), href: '/admin/users?f=blocked' },
  ].filter(Boolean) as { text: string; href: string }[];
  const quick: { href: string; icon: IconName; label: string; main?: boolean }[] = [
    { href: '/reporter', icon: 'chart', label: t('admin.pricesEntry'), main: true },
    { href: '/admin/bookings?status=pending', icon: 'calendar', label: t('admin.bookings') },
    { href: '/admin/users?f=new', icon: 'users', label: t('admin.filter.new') },
    { href: '/admin/school', icon: 'book', label: t('admin.school') },
    { href: '/', icon: 'arrow', label: t('admin.toSite') },
  ];

  return (
    <div className="flex flex-col gap-6 py-6">
      <OrnateHeading as="h1">{t('page.admin')}</OrnateHeading>

      {/* Что требует внимания — первым: это то, ради чего админ открывает страницу */}
      <section aria-labelledby="attention">
        <h2 id="attention" className="sr-only">{t('admin.attention')}</h2>
        {attention.length === 0 ? (
          <p className="flex items-center gap-2 rounded-2xl bg-leaf-50 p-4 font-semibold text-leaf-800 ring-1 ring-leaf-600/30">
            <Icon name="check" className="size-5 shrink-0" />
            {t('admin.allGood')}
          </p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {attention.map((a) => (
              <li key={a.text}>
                <Link
                  href={a.href}
                  className="flex min-h-14 items-center justify-between gap-3 rounded-2xl bg-anor-50 px-4 font-semibold text-anor-700 ring-1 ring-anor-600/30 hover:ring-anor-600"
                >
                  <span className="flex items-center gap-2">
                    <Icon name="flame" className="size-5 shrink-0" />
                    {a.text}
                  </span>
                  <span aria-hidden>→</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <nav aria-label={t('admin.quick')} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {quick.map((q) => (
          <Link
            key={q.href + q.label}
            href={q.href}
            className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold ring-1 ${
              q.main ? 'bg-leaf-700 text-white ring-leaf-700 hover:bg-leaf-800' : 'bg-white text-forest-900 ring-sand-200 hover:ring-leaf-600'
            }`}
          >
            <Icon name={q.icon} className={`size-4 ${q.main ? '' : 'text-leaf-700'}`} />
            {q.label}
          </Link>
        ))}
      </nav>

      <div className="grid gap-4 lg:grid-cols-3">
        {groups.map((g) => (
          <section key={g.title} className="rounded-2xl bg-white p-4 ring-1 ring-sand-200">
            <h2 className="mb-3 flex items-center gap-2 font-bold text-forest-900">
              <span className="flex size-8 items-center justify-center rounded-lg bg-leaf-50 text-leaf-700">
                <Icon name={g.icon} className="size-4" />
              </span>
              {g.title}
            </h2>
            <dl className="grid grid-cols-2 gap-2">
              {g.cards.map((c) => (
                <Link
                  key={c.label}
                  href={c.href}
                  className={`flex flex-col-reverse rounded-xl p-3 ring-1 transition hover:ring-leaf-600 ${
                    c.warn ? 'bg-anor-50 ring-anor-600/40' : 'bg-sand-50 ring-transparent'
                  }`}
                >
                  <dt className="text-xs leading-tight text-stone-600">{c.label}</dt>
                  <dd className={`text-2xl font-extrabold tabular-nums ${c.warn ? 'text-anor-700' : 'text-forest-900'}`}>{c.value}</dd>
                </Link>
              ))}
            </dl>
          </section>
        ))}
      </div>

      <section>
        <h2 className="text-lg font-bold text-forest-900">{t('admin.logTitle')}</h2>
        {log.length === 0 ? (
          <p className="mt-2 text-stone-600">{t('admin.logEmpty')}</p>
        ) : (
          <ul className="mt-2 divide-y divide-sand-100 overflow-hidden rounded-2xl bg-white ring-1 ring-sand-200">
            {log.map((l) => (
              <li key={l.id} className="flex flex-wrap gap-x-3 px-4 py-2 text-sm">
                <span className="tabular-nums text-stone-500">{l.at}</span>
                <b>{l.admin}</b>
                <span>{t(`log.${l.action}` as DictKey)}</span>
                <span className="text-stone-600">{l.target}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
