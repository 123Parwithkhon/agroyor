import Link from 'next/link';
import { OrnateHeading } from '@/components/ornaments';
import Icon from '@/components/landing/Icon';
import { db } from '@/lib/db';
import { requireRole } from '@/lib/auth-guards';
import { districtName } from '@/lib/districts';
import { fill } from '@/lib/fill';
import { formatDate } from '@/lib/format';
import { getT, pageMetadata } from '@/lib/i18n-server';
import { formatPhone } from '@/lib/phone';
import ResetPassword from '@/components/admin/ResetPassword';
import { resetPasswordAction, toggleBlockAction, toggleRoleAction } from '../actions';

type UserRow = {
  id: string; name: string; phone: string; district: string; roles: string[]; blocked: boolean;
  since: string; listings: number; bookings: number;
};

export const generateMetadata = () => pageMetadata('admin.users');

// Экранируем символы шаблона LIKE
const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

const FILTERS = ['all', 'admins', 'reporters', 'blocked', 'new'] as const;
type Filter = (typeof FILTERS)[number];
const isFilter = (v: unknown): v is Filter => typeof v === 'string' && (FILTERS as readonly string[]).includes(v);

/**
 * Пользователи: поиск, фильтр по ролям, компактная строка на человека (роли, район, дата, объявления, брони).
 * Действия — в раскрывающемся меню «Действия», с понятными подписями («Сделать репортёром» и т. п.).
 */
export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; f?: string }>;
}) {
  const me = await requireRole('admin', '/admin/users');
  const { q = '', f } = await searchParams;
  const filter: Filter = isFilter(f) ? f : 'all';
  const { lang, t } = await getT();

  const term = q.trim().slice(0, 60);
  const nameLike = `%${escapeLike(term)}%`;
  const phoneLike = `%${escapeLike(term.replace(/[\s()-]/g, ''))}%`;

  const sql = db();
  const where = {
    all: sql`true`,
    admins: sql`'admin' = ANY(u.roles)`,
    reporters: sql`'reporter' = ANY(u.roles)`,
    blocked: sql`u.blocked`,
    new: sql`u.created_at > now() - interval '7 days'`,
  }[filter];
  const rows = await sql<UserRow[]>`
    SELECT u.id::text AS id, u.name, u.phone, u.district, u.roles, u.blocked,
           (u.created_at AT TIME ZONE 'Asia/Dushanbe')::date::text AS since,
           (SELECT count(*)::int FROM equipment e WHERE e.owner_id = u.id) AS listings,
           (SELECT count(*)::int FROM bookings b WHERE b.renter_id = u.id) AS bookings
    FROM users u
    WHERE ${where}
      AND ${term === '' ? sql`true` : sql`(u.name ILIKE ${nameLike} OR u.phone ILIKE ${phoneLike})`}
    ORDER BY u.created_at DESC
    LIMIT 100
  `;
  const [counts] = await sql<Record<Filter, number>[]>`
    SELECT count(*)::int AS all,
           count(*) FILTER (WHERE 'admin' = ANY(roles))::int AS admins,
           count(*) FILTER (WHERE 'reporter' = ANY(roles))::int AS reporters,
           count(*) FILTER (WHERE blocked)::int AS blocked,
           count(*) FILTER (WHERE created_at > now() - interval '7 days')::int AS new
    FROM users`;

  const resetLabels = {
    button: t('admin.resetPassword'),
    confirm: t('admin.resetConfirm'),
    result: t('admin.tempPassword'),
    hint: t('admin.tempHint'),
    error: t('err.generic'),
  };
  const filterLabel: Record<Filter, string> = {
    all: t('admin.filter.all'),
    admins: t('admin.filter.admins'),
    reporters: t('admin.filter.reporters'),
    blocked: t('admin.filter.blocked'),
    new: t('admin.filter.new'),
  };
  const href = (next: Filter) => {
    const p = new URLSearchParams();
    if (term) p.set('q', term);
    if (next !== 'all') p.set('f', next);
    const s = p.toString();
    return s ? `/admin/users?${s}` : '/admin/users';
  };
  const menuBtn =
    'flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-start text-sm font-medium hover:bg-sand-50 disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <div className="flex flex-col gap-5 py-6">
      <OrnateHeading as="h1">{t('admin.users')}</OrnateHeading>

      <form className="flex gap-2" role="search">
        {filter !== 'all' && <input type="hidden" name="f" value={filter} />}
        <div className="relative min-w-0 flex-1">
          <Icon name="search" className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-stone-400" />
          <input
            name="q"
            defaultValue={term}
            placeholder={t('admin.searchPlaceholder')}
            aria-label={t('admin.search')}
            className="min-h-11 w-full rounded-xl border border-stone-300 bg-white ps-10 pe-3 text-base"
          />
        </div>
        <button type="submit" className="min-h-11 rounded-xl bg-leaf-700 px-4 font-semibold text-white hover:bg-leaf-800">
          {t('admin.search')}
        </button>
      </form>

      <nav aria-label={t('admin.users')} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {FILTERS.map((key) => (
          <Link
            key={key}
            href={href(key)}
            aria-current={filter === key ? 'page' : undefined}
            className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-3.5 text-sm font-medium ring-1 ${
              filter === key ? 'bg-leaf-700 text-white ring-leaf-700' : 'bg-white text-forest-900 ring-sand-200 hover:ring-leaf-600'
            }`}
          >
            {filterLabel[key]}
            <span className={`rounded-full px-1.5 text-xs font-bold tabular-nums ${filter === key ? 'bg-white/20' : 'bg-sand-100'}`}>
              {counts?.[key] ?? 0}
            </span>
          </Link>
        ))}
      </nav>

      <p className="-mt-2 text-sm text-stone-600">{fill(t('admin.found'), { n: rows.length })}</p>

      {rows.length === 0 ? (
        <p className="rounded-2xl border-2 border-dashed border-sand-300 p-4 text-stone-600">{t('admin.noUsers')}</p>
      ) : (
        <ul className="divide-y divide-sand-100 overflow-hidden rounded-2xl bg-white ring-1 ring-sand-200">
          {rows.map((u) => {
            const isMe = u.id === me.id;
            const isAdmin = u.roles.includes('admin');
            const isReporter = u.roles.includes('reporter');
            return (
              <li key={u.id} className={`p-3 sm:p-4 ${u.blocked ? 'bg-anor-50/40' : ''}`}>
                <div className="flex flex-wrap items-start gap-3">
                  <span
                    aria-hidden
                    className={`flex size-11 shrink-0 items-center justify-center rounded-full text-lg font-bold ${
                      u.blocked ? 'bg-stone-200 text-stone-500' : isAdmin ? 'bg-forest-800 text-white' : 'bg-leaf-50 text-leaf-800'
                    }`}
                  >
                    {(u.name.trim()[0] ?? '?').toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-1.5 font-semibold text-forest-900">
                      <span className="truncate">{u.name}</span>
                      {isMe && <span className="text-sm font-normal text-stone-500">({t('admin.you')})</span>}
                      {isAdmin && <Badge className="bg-forest-800 text-white">{t('admin.roleAdmin')}</Badge>}
                      {isReporter && <Badge className="bg-wheat-300 text-forest-900">{t('admin.roleReporter')}</Badge>}
                      {u.blocked && <Badge className="bg-anor-600 text-white">{t('admin.blockedLabel')}</Badge>}
                    </p>
                    <p className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-stone-600">
                      <a href={`tel:${u.phone}`} className="tabular-nums hover:underline">{formatPhone(u.phone)}</a>
                      <span>{districtName(u.district, lang)}</span>
                      <span>{fill(t('admin.user.since'), { date: formatDate(u.since, lang) })}</span>
                    </p>
                    <p className="mt-1 flex flex-wrap gap-2 text-xs">
                      <span className="rounded-full bg-sand-100 px-2 py-0.5">{t('admin.user.listings')}: <b>{u.listings}</b></span>
                      <span className="rounded-full bg-sand-100 px-2 py-0.5">{t('admin.user.bookings')}: <b>{u.bookings}</b></span>
                    </p>
                  </div>

                  {!isMe && (
                    <details className="group relative w-full sm:w-auto">
                      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800 hover:bg-sand-50 [&::-webkit-details-marker]:hidden">
                        {t('admin.actions')}
                        <span aria-hidden className="transition group-open:rotate-180">▾</span>
                      </summary>
                      <div className="mt-2 grid gap-1 rounded-xl bg-white p-2 shadow-lg ring-1 ring-sand-200 sm:absolute sm:end-0 sm:z-10 sm:w-64">
                        <RoleButton userId={u.id} role="reporter" className={menuBtn} icon="chart"
                          label={isReporter ? t('admin.removeReporter') : t('admin.makeReporter')} />
                        <RoleButton userId={u.id} role="admin" className={menuBtn} icon="shield"
                          label={isAdmin ? t('admin.removeAdmin') : t('admin.makeAdmin')} />
                        <ResetPassword
                          action={resetPasswordAction.bind(null, u.id)}
                          labels={resetLabels}
                          className=""
                          buttonClassName={menuBtn}
                        />
                        <form action={toggleBlockAction} className="border-t border-sand-100 pt-1">
                          <input type="hidden" name="userId" value={u.id} />
                          <button type="submit" className={`${menuBtn} ${u.blocked ? 'text-leaf-800' : 'text-anor-700'}`}>
                            <Icon name={u.blocked ? 'check' : 'flame'} className="size-4" />
                            {u.blocked ? t('admin.unblock') : t('admin.block')}
                          </button>
                        </form>
                      </div>
                    </details>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Badge({ className, children }: { className: string; children: React.ReactNode }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${className}`}>{children}</span>;
}

function RoleButton({
  userId, role, label, className, icon,
}: {
  userId: string; role: 'reporter' | 'admin'; label: string; className: string; icon: 'chart' | 'shield';
}) {
  return (
    <form action={toggleRoleAction}>
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="role" value={role} />
      <button type="submit" className={className}>
        <Icon name={icon} className="size-4 text-leaf-700" />
        {label}
      </button>
    </form>
  );
}
