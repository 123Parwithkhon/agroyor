import Link from 'next/link';
import Icon, { type IconName } from '@/components/landing/Icon';
import { OrnateHeading } from '@/components/ornaments';
import { getCurrentUser } from '@/lib/auth-guards';
import { fill } from '@/lib/fill';
import type { DictKey } from '@/lib/i18n';
import { getT, pageMetadata } from '@/lib/i18n-server';
import { levelOf, listCourses, nextLesson, pick } from '@/lib/queries/school';
import { PrintButton } from '@/components/school/PrintButton';

export const generateMetadata = () => pageMetadata('school.title');

const ICONS: Record<string, IconName> = { sprout: 'sprout', drop: 'drop', shield: 'shield', basket: 'basket', coins: 'coins' };
const LEVELS = ['novice', 'grower', 'skilled', 'master'] as const;

/** «Мактаби деҳқон»: путь из курсов, прогресс и звание ученика, свидетельство после всех уроков. */
export default async function SchoolPage() {
  const { lang, t } = await getT();
  const user = await getCurrentUser();
  const courses = await listCourses(user?.id ?? null);
  const next = await nextLesson(user?.id ?? null);
  const total = courses.reduce((s, c) => s + c.lessons, 0);
  const done = courses.reduce((s, c) => s + c.done, 0);
  const level = levelOf(done, total);
  const percent = total ? Math.round((done / total) * 100) : 0;

  return (
    <div className="flex flex-col gap-8">
      <section className="full-bleed -mt-6 bg-gradient-to-b from-leaf-50 to-sand-50 px-4 pt-10 pb-8">
        <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div>
            <OrnateHeading as="h1">{t('school.title')}</OrnateHeading>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-stone-700">{t('school.intro')}</p>
            <ol className="mt-6 grid gap-3 sm:grid-cols-3">
              {(['school.step1', 'school.step2', 'school.step3'] as const).map((k, i) => (
                <li key={k} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-sand-200">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-leaf-700 font-bold text-white">{i + 1}</span>
                  <span className="text-sm font-semibold text-forest-900">{t(k)}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Карточка ученика: звание, прогресс, «Продолжить» */}
          <div className="rounded-3xl bg-forest-800 p-6 text-white shadow-xl on-dark">
            {user ? (
              <>
                <p className="text-sm font-semibold text-forest-100">{t('school.level')}</p>
                <p className="mt-1 flex items-center gap-2 text-2xl font-extrabold text-wheat-300">
                  <Icon name="award" className="size-7" />
                  {t(`school.level.${level}` as DictKey)}
                </p>
                <ol className="mt-4 flex gap-1.5" aria-hidden="true">
                  {LEVELS.map((l) => (
                    <li key={l} className={`h-2 flex-1 rounded-full ${LEVELS.indexOf(l) <= LEVELS.indexOf(level) ? 'bg-wheat-400' : 'bg-white/20'}`} />
                  ))}
                </ol>
                <p className="mt-4 text-white">{fill(t('school.progress'), { done, total })} · {percent}%</p>
              </>
            ) : (
              <p className="text-lg font-semibold">{t('school.loginHint')}</p>
            )}
            {next ? (
              <Link
                href={`/school/${next.course}/${next.lesson}`}
                className="mt-5 flex min-h-12 items-center justify-center rounded-xl bg-wheat-400 px-4 text-center font-bold text-forest-900 hover:bg-wheat-300"
              >
                {done > 0 ? fill(t('school.continueLesson'), { title: pick(next, 'title', lang) }) : t('school.start')} →
              </Link>
            ) : null}
            {!user && (
              <Link href="/login?next=/school" className="mt-3 flex min-h-11 items-center justify-center font-semibold text-wheat-300 underline">
                {t('auth.login')}
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Свидетельство: все уроки пройдены */}
      {user && level === 'master' && (
        <section className="mx-auto w-full max-w-2xl rounded-3xl border-4 border-double border-wheat-500 bg-wheat-50 p-8 text-center">
          <Icon name="award" className="mx-auto size-14 text-wheat-700" />
          <h2 className="mt-3 text-2xl font-extrabold text-forest-900">{t('school.certTitle')}</h2>
          <p className="mt-3 text-lg text-stone-800">{fill(t('school.certText'), { name: user.name })}</p>
          <div className="mt-5 print:hidden"><PrintButton label={t('school.print')} /></div>
        </section>
      )}

      {/* Путь: курсы по порядку */}
      <ol className="grid gap-4 md:grid-cols-2">
        {courses.map((c, i) => {
          const complete = c.lessons > 0 && c.done >= c.lessons;
          return (
            <li key={c.id}>
              <Link
                href={`/school/${c.slug}`}
                className="group flex h-full gap-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-sand-200 transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <span className={`flex size-14 shrink-0 items-center justify-center rounded-2xl ${complete ? 'bg-leaf-700 text-white' : 'bg-leaf-50 text-leaf-700'}`}>
                  {complete ? <Icon name="check" className="size-7" /> : <Icon name={ICONS[c.icon] ?? 'sprout'} className="size-7" />}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-xs font-bold uppercase tracking-wide text-stone-500">{i + 1}</span>
                  <span className="text-lg font-bold text-forest-900 group-hover:underline">{pick(c, 'title', lang)}</span>
                  <span className="mt-1 text-sm text-stone-600">{pick(c, 'summary', lang)}</span>
                  <span className="mt-3 text-xs font-semibold text-stone-500">
                    {fill(t('school.lessonsCount'), { n: c.lessons, min: c.minutes })}
                    {user && ` · ${c.done}/${c.lessons}`}
                  </span>
                  {user && (
                    <span className="mt-2 h-2 overflow-hidden rounded-full bg-sand-100" aria-hidden="true">
                      <span className="block h-full rounded-full bg-leaf-600" style={{ width: `${c.lessons ? (c.done / c.lessons) * 100 : 0}%` }} />
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
