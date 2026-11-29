import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ConfirmButton } from '@/components/admin/ConfirmButton';
import { OrnateHeading } from '@/components/ornaments';
import { requireRole } from '@/lib/auth-guards';
import { db } from '@/lib/db';
import { getT, pageMetadata } from '@/lib/i18n-server';
import { getQuestions, pick, type LessonRow } from '@/lib/queries/school';
import { addQuestionAction, deleteQuestionAction, saveLessonAction, toggleLessonAction } from '../actions';

export const generateMetadata = () => pageMetadata('admin.school');

const LANGS = ['tj', 'ru', 'en'] as const;
const input = 'min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-base';
const area = 'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base';

/** Редактирование урока: тексты на трёх языках, ссылка «Попробовать», вопросы теста. */
export default async function AdminLessonPage({
  params,
  searchParams,
}: {
  params: Promise<{ lessonId: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  await requireRole('admin', '/admin/school');
  const { lessonId } = await params;
  const sp = await searchParams;
  if (!/^\d{1,9}$/.test(lessonId)) notFound();
  const { lang, t } = await getT();
  const [lesson] = await db()<(LessonRow & { course_slug: string })[]>`
    SELECT l.*, false AS done, c.slug AS course_slug FROM lessons l JOIN courses c ON c.id = l.course_id WHERE l.id = ${lessonId}`;
  if (!lesson) notFound();
  const questions = await getQuestions(lesson.id);

  return (
    <div className="flex flex-col gap-6 py-6">
      <Link href="/admin/school" className="inline-flex min-h-11 items-center self-start font-semibold text-leaf-700">← {t('admin.school')}</Link>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <OrnateHeading as="h1">{pick(lesson, 'title', lang)}</OrnateHeading>
        <div className="flex gap-2">
          <Link href={`/school/${lesson.course_slug}/${lesson.slug}`} className="inline-flex min-h-11 items-center rounded-lg border border-stone-300 px-3 text-sm font-semibold">{t('admin.open')}</Link>
          <form action={toggleLessonAction}>
            <input type="hidden" name="id" value={lesson.id} />
            <input type="hidden" name="back" value="lesson" />
            <button className="min-h-11 rounded-lg border border-stone-300 px-3 text-sm font-semibold">{lesson.published ? t('admin.unpublish') : t('admin.publish')}</button>
          </form>
        </div>
      </div>
      {sp.saved && <p role="status" className="rounded-lg bg-leaf-50 p-3 text-sm">{t('admin.savedOk')}</p>}
      {sp.error && <p role="alert" className="rounded-lg bg-anor-50 p-3 text-sm text-anor-700">{t('admin.formError')}</p>}

      <form action={saveLessonAction} className="grid gap-4 rounded-2xl bg-white p-4 ring-1 ring-sand-200">
        <input type="hidden" name="id" value={lesson.id} />
        <input type="hidden" name="course_id" value={lesson.course_id} />
        <div className="grid gap-2 sm:grid-cols-4">
          <label className="grid gap-1 text-sm font-medium">{t('admin.slug')}<input name="slug" required defaultValue={lesson.slug} className={input} /></label>
          <label className="grid gap-1 text-sm font-medium">{t('admin.sortOrder')}<input name="sort" type="number" min={0} defaultValue={lesson.sort_order} className={input} /></label>
          <label className="grid gap-1 text-sm font-medium">{t('admin.minutes')}<input name="minutes" type="number" min={1} max={120} defaultValue={lesson.minutes} className={input} /></label>
          <label className="grid gap-1 text-sm font-medium">{t('admin.actionHref')}<input name="action_href" defaultValue={lesson.action_href} className={input} /></label>
        </div>
        <p className="text-sm text-stone-600">{t('admin.bodyHint')}</p>
        {LANGS.map((l) => (
          <fieldset key={l} className="grid gap-2 rounded-xl border border-sand-200 p-3">
            <legend className="px-1 text-sm font-bold">{t(`admin.lang.${l}`)}</legend>
            <input name={`title_${l}`} required maxLength={160} defaultValue={lesson[`title_${l}`]} aria-label={t('admin.titleRu')} className={`${input} font-semibold`} />
            <textarea name={`body_${l}`} rows={10} maxLength={8000} defaultValue={lesson[`body_${l}`]} aria-label={t('admin.body')} className={area} />
            <textarea name={`tip_${l}`} rows={2} maxLength={600} defaultValue={lesson[`tip_${l}`]} aria-label={t('admin.tip')} placeholder={t('admin.tip')} className={area} />
          </fieldset>
        ))}
        <button className="min-h-11 justify-self-start rounded-lg bg-leaf-700 px-5 font-semibold text-white">{t('admin.saveItem')}</button>
      </form>

      <section className="grid gap-3">
        <h2 className="text-lg font-bold text-forest-900">{t('admin.questions')}</h2>
        {questions.map((q, i) => (
          <div key={q.id} className="rounded-2xl bg-white p-4 ring-1 ring-sand-200">
            <p className="font-semibold">{i + 1}. {pick(q, 'question', lang)}</p>
            <ol className="mt-1 list-decimal ps-6 text-sm">
              {(q[`options_${lang}`] ?? q.options_ru).map((o, j) => (
                <li key={j} className={j === q.correct ? 'font-bold text-leaf-800' : ''}>{o}{j === q.correct && ' ✓'}</li>
              ))}
            </ol>
            <form action={deleteQuestionAction} className="mt-2">
              <input type="hidden" name="id" value={q.id} />
              <input type="hidden" name="lesson_id" value={lesson.id} />
              <ConfirmButton label={t('admin.delete')} confirm={t('admin.confirm')} danger />
            </form>
          </div>
        ))}
        <details className="rounded-2xl border-2 border-dashed border-sand-300 p-4">
          <summary className="inline-flex min-h-11 cursor-pointer items-center font-bold text-leaf-700">+ {t('admin.addQuestion')}</summary>
          <form action={addQuestionAction} className="mt-3 grid gap-3">
            <input type="hidden" name="lesson_id" value={lesson.id} />
            {LANGS.map((l) => (
              <fieldset key={l} className="grid gap-2 rounded-xl border border-sand-200 p-3">
                <legend className="px-1 text-sm font-bold">{t(`admin.lang.${l}`)}</legend>
                <input name={`question_${l}`} required maxLength={300} placeholder={t('admin.question')} aria-label={t('admin.question')} className={input} />
                <textarea name={`options_${l}`} required rows={3} placeholder={t('admin.options')} aria-label={t('admin.options')} className={area} />
                <input name={`explain_${l}`} maxLength={500} placeholder={t('admin.explain')} aria-label={t('admin.explain')} className={input} />
              </fieldset>
            ))}
            <label className="grid max-w-xs gap-1 text-sm font-medium">
              {t('admin.correctIndex')}
              <input name="correct" type="number" min={1} max={5} required defaultValue={1} className={input} />
            </label>
            <button className="min-h-11 justify-self-start rounded-lg bg-leaf-700 px-4 font-semibold text-white">{t('admin.addQuestion')}</button>
          </form>
        </details>
      </section>
    </div>
  );
}
