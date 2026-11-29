import Link from 'next/link';
import { OrnateHeading } from '@/components/ornaments';
import { requireRole } from '@/lib/auth-guards';
import { db } from '@/lib/db';
import { getT, pageMetadata } from '@/lib/i18n-server';
import { listCourses, pick } from '@/lib/queries/school';
import { saveCourseAction, saveLessonAction, toggleCourseAction, toggleLessonAction } from './actions';

export const generateMetadata = () => pageMetadata('admin.school');

const LANGS = ['tj', 'ru', 'en'] as const;
const input = 'min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-base';
type LessonLite = { id: number; course_id: number; slug: string; sort_order: number; published: boolean; title_ru: string; title_tj: string; title_en: string; learners: number; questions: number };

/** Школа в админке: курсы и уроки (порядок, публикация, тексты), сколько учеников прошло каждый урок. */
export default async function AdminSchoolPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireRole('admin', '/admin/school');
  const sp = await searchParams;
  const { lang, t } = await getT();
  const courses = await listCourses(null, { all: true });
  const lessons = await db()<LessonLite[]>`
    SELECT l.id, l.course_id, l.slug, l.sort_order, l.published, l.title_ru, l.title_tj, l.title_en,
           (SELECT count(*)::int FROM lesson_progress p WHERE p.lesson_id = l.id) AS learners,
           (SELECT count(*)::int FROM quiz_questions q WHERE q.lesson_id = l.id) AS questions
    FROM lessons l ORDER BY l.sort_order, l.id`;

  const courseFields = (c?: (typeof courses)[number]) => (
    <>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-medium">{t('admin.slug')}<input name="slug" required defaultValue={c?.slug} className={input} /></label>
        <label className="grid gap-1 text-sm font-medium">{t('admin.sortOrder')}<input name="sort" type="number" min={0} defaultValue={c?.sort_order ?? (courses.length + 1) * 10} className={input} /></label>
      </div>
      {LANGS.map((l) => (
        <fieldset key={l} className="grid gap-2 rounded-xl border border-sand-200 p-3">
          <legend className="px-1 text-sm font-bold">{t(`admin.lang.${l}`)}</legend>
          <input name={`title_${l}`} required maxLength={120} defaultValue={c?.[`title_${l}`]} aria-label={t('admin.titleRu')} placeholder={t('admin.titleRu')} className={input} />
          <textarea name={`summary_${l}`} maxLength={400} rows={2} defaultValue={c?.[`summary_${l}`]} aria-label={t('admin.summary')} placeholder={t('admin.summary')} className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2" />
        </fieldset>
      ))}
    </>
  );

  return (
    <div className="flex flex-col gap-6 py-6">
      <OrnateHeading as="h1">{t('admin.school')}</OrnateHeading>
      {sp.saved && <p role="status" className="rounded-lg bg-leaf-50 p-3 text-sm">{t('admin.savedOk')}</p>}
      {sp.error && <p role="alert" className="rounded-lg bg-anor-50 p-3 text-sm text-anor-700">{t('admin.formError')}</p>}

      {courses.map((c) => (
        <section key={c.id} className={`rounded-2xl bg-white p-4 ring-1 ring-sand-200 ${c.published ? '' : 'opacity-70'}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-forest-900">
              {pick(c, 'title', lang)}
              <span className={`ms-2 rounded-full px-2 py-0.5 text-xs ${c.published ? 'bg-leaf-50 text-leaf-800' : 'bg-anor-50 text-anor-700'}`}>
                {c.published ? t('admin.published') : t('admin.draft')}
              </span>
            </h2>
            <div className="flex gap-2">
              <Link href={`/school/${c.slug}`} className="inline-flex min-h-11 items-center rounded-lg border border-stone-300 px-3 text-sm font-semibold">{t('admin.open')}</Link>
              <form action={toggleCourseAction}>
                <input type="hidden" name="id" value={c.id} />
                <button className="min-h-11 rounded-lg border border-stone-300 px-3 text-sm font-semibold">{c.published ? t('admin.unpublish') : t('admin.publish')}</button>
              </form>
            </div>
          </div>

          <ol className="mt-3 divide-y divide-sand-100">
            {lessons.filter((l) => l.course_id === c.id).map((l) => (
              <li key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                <Link href={`/admin/school/${l.id}`} className={`font-semibold underline ${l.published ? 'text-forest-900' : 'text-stone-500 line-through'}`}>
                  {pick(l, 'title', lang)}
                </Link>
                <span className="text-xs text-stone-500">? {l.questions} · {t('admin.learners')}: {l.learners}</span>
                <form action={toggleLessonAction} className="ms-auto">
                  <input type="hidden" name="id" value={l.id} />
                  <button className="min-h-11 rounded-lg px-2 text-sm font-semibold text-leaf-700 underline">{l.published ? t('admin.unpublish') : t('admin.publish')}</button>
                </form>
              </li>
            ))}
          </ol>

          <details className="mt-3">
            <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-leaf-700">+ {t('admin.addLesson')}</summary>
            <form action={saveLessonAction} className="mt-2 grid gap-2">
              <input type="hidden" name="id" value="" />
              <input type="hidden" name="course_id" value={c.id} />
              <input type="hidden" name="sort" value={(lessons.filter((l) => l.course_id === c.id).length + 1) * 10} />
              <input type="hidden" name="minutes" value="5" />
              <input type="hidden" name="action_href" value="" />
              <label className="grid gap-1 text-sm font-medium">{t('admin.slug')}<input name="slug" required className={input} /></label>
              {LANGS.map((l) => (
                <label key={l} className="grid gap-1 text-sm font-medium">
                  {t(`admin.title${l === 'tj' ? 'Tj' : l === 'ru' ? 'Ru' : 'En'}`)}
                  <input name={`title_${l}`} required maxLength={160} className={input} />
                  <input type="hidden" name={`body_${l}`} value="" />
                  <input type="hidden" name={`tip_${l}`} value="" />
                </label>
              ))}
              <button className="min-h-11 justify-self-start rounded-lg bg-leaf-700 px-4 font-semibold text-white">{t('admin.addLesson')}</button>
            </form>
          </details>
          <details className="mt-1">
            <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-stone-700">{t('admin.edit')}</summary>
            <form action={saveCourseAction} className="mt-2 grid gap-3">
              <input type="hidden" name="id" value={c.id} />
              {courseFields(c)}
              <button className="min-h-11 justify-self-start rounded-lg bg-leaf-700 px-4 font-semibold text-white">{t('admin.saveItem')}</button>
            </form>
          </details>
        </section>
      ))}

      <details className="rounded-2xl border-2 border-dashed border-sand-300 p-4">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-bold text-leaf-700">+ {t('admin.addCourse')}</summary>
        <form action={saveCourseAction} className="mt-3 grid gap-3">
          <input type="hidden" name="id" value="" />
          {courseFields()}
          <button className="min-h-11 justify-self-start rounded-lg bg-leaf-700 px-4 font-semibold text-white">{t('admin.addCourse')}</button>
        </form>
      </details>
    </div>
  );
}
