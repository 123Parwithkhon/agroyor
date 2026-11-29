import Link from 'next/link';
import { notFound } from 'next/navigation';
import Icon from '@/components/landing/Icon';
import { OrnateHeading } from '@/components/ornaments';
import { LessonBody } from '@/components/school/LessonBody';
import { Quiz } from '@/components/school/Quiz';
import { getCurrentUser } from '@/lib/auth-guards';
import { fill } from '@/lib/fill';
import { getT } from '@/lib/i18n-server';
import { getCourse, getQuestions, pick } from '@/lib/queries/school';

type Params = { params: Promise<{ course: string; lesson: string }> };

async function load(courseSlug: string, lessonSlug: string, userId: string | null) {
  const data = await getCourse(courseSlug, userId);
  const index = data?.lessons.findIndex((l) => l.slug === lessonSlug) ?? -1;
  if (!data || index < 0) return null;
  return { ...data, lesson: data.lessons[index]!, index };
}

export async function generateMetadata({ params }: Params) {
  const { course, lesson } = await params;
  const { lang, t } = await getT();
  const data = await load(course, lesson, null);
  return { title: data ? pick(data.lesson, 'title', lang) : t('notFound.title') };
}

export default async function LessonPage({ params }: Params) {
  const { course: courseSlug, lesson: lessonSlug } = await params;
  const { lang, t } = await getT();
  const user = await getCurrentUser();
  const data = await load(courseSlug, lessonSlug, user?.id ?? null);
  if (!data) notFound();
  const { course, lessons, lesson, index } = data;
  const questions = await getQuestions(lesson.id);
  const next = lessons[index + 1];
  const nextHref = next ? `/school/${course.slug}/${next.slug}` : '/school';
  const tip = pick(lesson, 'tip', lang);

  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <nav className="flex flex-wrap gap-x-4 text-sm font-semibold text-leaf-700">
        <Link href="/school" className="inline-flex min-h-11 items-center">{t('school.title')}</Link>
        <Link href={`/school/${course.slug}`} className="inline-flex min-h-11 items-center">← {pick(course, 'title', lang)}</Link>
      </nav>
      <header>
        <p className="text-sm font-semibold text-stone-500">
          {index + 1} / {lessons.length} · {fill(t('school.minutes'), { n: lesson.minutes })}
          {lesson.done && <span className="ms-2 rounded-full bg-leaf-50 px-2 py-0.5 text-leaf-800">✓ {t('school.done')}</span>}
        </p>
        <OrnateHeading as="h1">{pick(lesson, 'title', lang)}</OrnateHeading>
      </header>

      <LessonBody text={pick(lesson, 'body', lang)} />

      {tip && (
        <aside className="flex gap-3 rounded-2xl border-s-4 border-wheat-500 bg-wheat-50 p-4">
          <Icon name="sparkles" className="size-6 shrink-0 text-wheat-700" />
          <p>
            <b className="block text-forest-900">{t('school.tip')}</b>
            {tip}
          </p>
        </aside>
      )}

      {lesson.action_href && (
        <Link
          href={lesson.action_href}
          className="inline-flex min-h-12 items-center gap-2 self-start rounded-xl border-2 border-leaf-700 bg-white px-5 font-bold text-leaf-800 hover:bg-leaf-50"
        >
          <Icon name="arrow" className="size-5" />
          {t('school.try')}
        </Link>
      )}

      <Quiz
        lessonId={lesson.id}
        alreadyDone={lesson.done}
        nextHref={nextHref}
        questions={questions.map((q) => ({
          id: q.id,
          question: pick(q, 'question', lang),
          options: q[`options_${lang}`]?.length ? q[`options_${lang}`] : q.options_ru,
          correct: q.correct,
          explain: pick(q, 'explain', lang),
        }))}
        labels={{
          title: t('school.quizTitle'), check: t('school.check'), answerAll: t('school.answerAll'),
          correct: t('school.correct'), wrong: t('school.wrong'), passed: t('school.passed'), failed: t('school.failed'),
          retry: t('school.retry'), next: next ? t('school.next') : t('school.backSchool'), markRead: t('school.markRead'),
          guest: t('school.guestSaved'), login: t('auth.login'), done: t('school.done'),
        }}
      />
    </article>
  );
}
