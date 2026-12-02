import Link from 'next/link';
import { signOut } from '@/auth';
import { OrnateHeading } from '@/components/ornaments';
import BookingItem from '@/components/booking/BookingItem';
import { requireUser } from '@/lib/auth-guards';
import { getT, pageMetadata } from '@/lib/i18n-server';
import { RequestCard } from '@/components/demand/RequestCard';
import { MyRequests } from '@/components/demand/MyRequests';
import { authMessages } from '@/lib/auth-messages';
import { getMyRequests, getNearbyRequests, markDemandSeen } from '@/lib/queries/demand';
import { closeRequestAction, respondAction } from '@/app/requests/actions';
import {
  getIncomingBookings,
  getMyBookings,
  markBookingsSeen,
  refreshDoneBookings,
} from '@/lib/queries/bookings';
import Icon, { type IconName } from '@/components/landing/Icon';
import { EmailBox } from '@/components/auth/EmailBox';
import { db } from '@/lib/db';

export const generateMetadata = () => pageMetadata('page.me');

async function logoutAction(): Promise<void> {
  'use server';
  await signOut({ redirectTo: '/' });
}

export default async function MePage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; error?: string; welcome?: string; dev?: string }>;
}) {
  const user = await requireUser('/me');
  const { notice, error, welcome, dev } = await searchParams;
  const { lang, t } = await getT();

  await refreshDoneBookings();
  const incoming = await getIncomingBookings(user.id);
  const mine = await getMyBookings(user.id);
  // Пользователь увидел изменения статусов — бейдж обнулится при следующем переходе
  await markBookingsSeen(user.id);
  // «Сигнал дефицита»: мои запросы с откликами и запросы фермеров рядом с моей техникой
  const myRequests = await getMyRequests(user.id);
  const nearby = await getNearbyRequests(user.id);
  await markDemandSeen(user.id);
  const msgs: Record<string, string> = await authMessages();
  const [account] = await db()<{ email: string | null; verified: boolean }[]>`
    SELECT email, email_verified_at IS NOT NULL AS verified FROM users WHERE id = ${user.id}`;

  const isAdmin = user.roles.includes('admin');
  const isReporter = user.roles.includes('reporter') || isAdmin;
  const pendingIncoming = incoming.filter((b) => b.status === 'pending').length;
  const openRequests = myRequests.filter((r) => !r.closed).length;
  const initial = (user.name?.trim()[0] ?? '?').toUpperCase();

  // Быстрые действия — крупные плитки с иконкой: 2 в ряд на телефоне, 3–6 на компьютере
  const actions: { href: string; icon: IconName; label: string; accent?: boolean }[] = [
    { href: '/me/equipment/new', icon: 'plus', label: t('eq.add'), accent: true },
    { href: '/me/equipment', icon: 'tractor', label: t('eq.my') },
    { href: '/equipment', icon: 'search', label: t('land.ctaFind') },
    { href: '/requests/new', icon: 'megaphone', label: t('demand.cta') },
    ...(isReporter ? [{ href: '/reporter', icon: 'chart' as const, label: t('nav.reporter') }] : []),
    ...(isAdmin ? [{ href: '/admin', icon: 'shield' as const, label: t('nav.admin') }] : []),
  ];
  // Переходы к разделам страницы с числом записей; красная точка — есть новое или ждёт ответа
  const jumps = [
    { href: '#incoming', label: t('bk.incoming'), count: incoming.length, hot: pendingIncoming > 0 },
    ...(nearby.length > 0
      ? [{ href: '#nearby', label: t('demand.nearbyTitle'), count: nearby.length, hot: nearby.some((r) => r.is_new) }]
      : []),
    { href: '#my-bookings', label: t('bk.mine'), count: mine.length, hot: mine.some((b) => b.is_new) },
    { href: '#my-requests', label: t('demand.myTitle'), count: openRequests, hot: false },
  ];
  const outline =
    'inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-stone-300 bg-white px-3 text-sm font-medium text-stone-800 hover:bg-sand-50';

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <OrnateHeading as="h1">{t('bk.cabinet')}</OrnateHeading>

      {/* Кто я: аватар, имя, роли; пароль и выход — второстепенные кнопки */}
      <section className="-mt-2 flex flex-col gap-4 rounded-2xl bg-white p-4 ring-1 ring-sand-200 sm:flex-row sm:items-center sm:p-5">
        <div className="flex min-w-0 items-center gap-4">
          <span aria-hidden className="flex size-14 shrink-0 items-center justify-center rounded-full bg-leaf-700 text-2xl font-bold text-white">
            {initial}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xl font-bold text-forest-900">{user.name}</p>
            {(isAdmin || user.roles.includes('reporter')) && (
              <p className="mt-1 flex flex-wrap gap-1.5">
                {isAdmin && (
                  <span className="rounded-full bg-forest-800 px-2.5 py-0.5 text-xs font-semibold text-white">{t('admin.roleAdmin')}</span>
                )}
                {user.roles.includes('reporter') && (
                  <span className="rounded-full bg-wheat-300 px-2.5 py-0.5 text-xs font-semibold text-forest-900">{t('admin.roleReporter')}</span>
                )}
              </p>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:ms-auto sm:flex">
          <Link href="/me/profile" className={`${outline} col-span-2`}>
            <Icon name="user" className="size-4" />
            {t('me.profile')}
          </Link>
          <Link href="/me/password" className={outline}>
            <Icon name="shield" className="size-4" />
            {t('me.password')}
          </Link>
          <form action={logoutAction} className="contents">
            <button type="submit" className={outline}>
              <Icon name="arrow" className="size-4" />
              {t('auth.logout')}
            </button>
          </form>
        </div>
      </section>

      <EmailBox
        email={account?.email ?? null}
        verified={account?.verified ?? false}
        welcome={welcome === '1'}
        // Ссылка из письма в адресе страницы — только в разработке без SMTP (см. lib/mail.ts)
        devLink={process.env.NODE_ENV !== 'production' && dev?.startsWith('http') ? dev : undefined}
        msgs={msgs}
        labels={{
          pending: t('auth.verifyPending'),
          resend: t('auth.verifyResend'),
          sent: t('auth.verifySent'),
          add: t('auth.addEmail'),
          addSubmit: t('auth.addEmailSubmit'),
          email: t('auth.email'),
          devLink: t('auth.devLink'),
        }}
      />

      {notice === 'sent' && <Notice>{t('bk.sent')}</Notice>}
      {notice === 'overlap' && <Notice error>{t('bk.noticeOverlap')}</Notice>}
      {notice === 'request' && <Notice>{t('demand.sentNotice')}</Notice>}
      {notice === 'responded' && <Notice>{t('demand.respondedNotice')}</Notice>}
      {notice === 'pwchanged' && <Notice>{t('me.passwordChanged')}</Notice>}
      {notice === 'profile' && <Notice>{t('me.profileSaved')}</Notice>}
      {error && <Notice error>{msgs[error] ?? t('err.generic')}</Notice>}

      <nav aria-label={t('nav.me')} className={`grid grid-cols-2 gap-3 ${TILE_COLS[actions.length] ?? 'sm:grid-cols-3 lg:grid-cols-6'}`}>
        {actions.map((a) => (
          <Link
            key={a.href}
            href={a.href}
            className={`flex min-h-24 flex-col items-start justify-between gap-2 rounded-2xl p-4 font-semibold ring-1 transition hover:-translate-y-0.5 hover:shadow-md ${
              a.accent ? 'bg-leaf-700 text-white ring-leaf-700 hover:bg-leaf-800' : 'bg-white text-forest-900 ring-sand-200 hover:ring-leaf-600'
            }`}
          >
            <span className={`flex size-10 items-center justify-center rounded-xl ${a.accent ? 'bg-white/15' : 'bg-leaf-50 text-leaf-700'}`}>
              <Icon name={a.icon} className="size-5" />
            </span>
            <span className="leading-tight">{a.label}</span>
          </Link>
        ))}
      </nav>

      {/* Сводка: сколько записей в каждом разделе; на телефоне листается вбок */}
      <nav aria-label={t('bk.cabinet')} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {jumps.map((j) => (
          <a
            key={j.href}
            href={j.href}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-white px-4 text-sm font-medium text-forest-900 ring-1 ring-sand-200 hover:ring-leaf-600"
          >
            {j.hot && <span aria-hidden className="size-2 rounded-full bg-anor-600" />}
            {j.label}
            <span className="rounded-full bg-sand-100 px-2 py-0.5 text-xs font-bold tabular-nums">{j.count}</span>
          </a>
        ))}
      </nav>

      <Section id="incoming" icon="handshake" title={t('bk.incoming')} count={incoming.length}>
        {incoming.length === 0 ? (
          <Empty text={t('bk.none')} href="/me/equipment/new" cta={t('land.ctaOwner')} />
        ) : (
          <ul className="grid gap-3">
            {incoming.map((b) => (
              <BookingItem key={b.id} b={b} role="owner" lang={lang} t={t} />
            ))}
          </ul>
        )}
      </Section>

      {nearby.length > 0 && (
        <Section id="nearby" icon="megaphone" title={t('demand.nearbyTitle')} count={nearby.length} hint={t('demand.nearbyHint')}>
          <ul className="grid gap-3">
            {nearby.map((r) => (
              <RequestCard
                key={r.id}
                r={r}
                lang={lang}
                t={t}
                options={r.options}
                isNew={r.is_new}
                respond={(eqId) => respondAction.bind(null, r.id, eqId, 'me')}
              />
            ))}
          </ul>
        </Section>
      )}

      <Section id="my-bookings" icon="calendar" title={t('bk.mine')} count={mine.length}>
        {mine.length === 0 ? (
          <Empty text={t('bk.none')} href="/equipment" cta={t('land.ctaFind')} />
        ) : (
          <ul className="grid gap-3">
            {mine.map((b) => (
              <BookingItem key={b.id} b={b} role="renter" lang={lang} t={t} />
            ))}
          </ul>
        )}
      </Section>

      <Section
        id="my-requests"
        icon="megaphone"
        title={t('demand.myTitle')}
        count={openRequests}
        action={
          <Link
            href="/requests/new"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-anor-600 px-3 text-sm font-semibold text-anor-700 hover:bg-anor-50"
          >
            <Icon name="megaphone" className="size-4" />
            {t('demand.cta')}
          </Link>
        }
      >
        <MyRequests list={myRequests} lang={lang} t={t} close={(id) => closeRequestAction.bind(null, id)} />
      </Section>
    </div>
  );
}

// Колонок плиток на широком экране — по числу действий (классы целиком, чтобы Tailwind их увидел)
const TILE_COLS: Record<number, string> = {
  4: 'sm:grid-cols-4',
  5: 'sm:grid-cols-3 lg:grid-cols-5',
  6: 'sm:grid-cols-3 lg:grid-cols-6',
};

function Notice({ children, error = false }: { children: React.ReactNode; error?: boolean }) {
  return (
    <p
      role={error ? 'alert' : 'status'}
      className={`rounded-xl p-3 text-sm ${error ? 'bg-anor-50 text-anor-700' : 'bg-leaf-50 text-leaf-800'}`}
    >
      {children}
    </p>
  );
}

/** Раздел кабинета: иконка, заголовок, число записей, необязательная кнопка справа. */
function Section({
  id,
  icon,
  title,
  count,
  hint,
  action,
  children,
}: {
  id: string;
  icon: IconName;
  title: string;
  count: number;
  hint?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-bold text-forest-900">
          <Icon name={icon} className="size-5 text-leaf-700" />
          {title}
          <span className="rounded-full bg-sand-100 px-2 py-0.5 text-xs font-bold tabular-nums text-stone-700">{count}</span>
        </h2>
        {action}
      </div>
      {hint && <p className="-mt-2 mb-3 text-sm text-stone-600">{hint}</p>}
      {children}
    </section>
  );
}

/** Пусто — не просто «Пока пусто», а подсказка, что сделать дальше. */
function Empty({ text, href, cta }: { text: string; href: string; cta: string }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border-2 border-dashed border-sand-300 bg-white/60 p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-stone-600">{text}</p>
      <Link href={href} className="inline-flex min-h-11 items-center rounded-xl bg-leaf-700 px-4 text-sm font-semibold text-white hover:bg-leaf-800">
        {cta}
      </Link>
    </div>
  );
}
