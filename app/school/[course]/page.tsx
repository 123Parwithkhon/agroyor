import Link from 'next/link';
import { notFound } from 'next/navigation';
import Icon from '@/components/landing/Icon';
import { OrnateHeading } from '@/components/ornaments';
import { getCurrentUser } from '@/lib/auth-guards';
import { fill } from '@/lib/fill';
import { getT } from '@/lib/i18n-server';
import { getCourse, pick } from '@/lib/queries/school';

type Params = { params: Promise<{ course: string }> };

export async function generateMetadata({ params }: Params) {
  const { lang, t } = await getT();
  const data = await getCourse((await params).course, null);
  return { title: data ? pick(data.course, 'title', lang) : t('notFound.title') };
}

export default async function CoursePage({ params }: Params) {
  const { lang, t } = await getT();
  const user = await getCurrentUser();
  const data = await getCourse((await params).course, user?.id ?? null);
  if (!data) notFound();
  const { course, lessons } = data;
  const done = lessons.filter((l) => l.done).length;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <Link href="/school" className="inline-flex min-h-11 items-center self-start font-semibold text-leaf-700">← {t('school.backSchool')}</Link>
      <div>
        <OrnateHeading as="h1">{pick(course, 'title', lang)}</OrnateHeading>
        <p className="mt-2 text-lg text-stone-700">{pick(course, 'summary', lang)}</p>
        {user && (
          <p className="mt-2 font-semibold text-leaf-800">
            {done >= lessons.length && lessons.length > 0 ? `✓ ${t('school.courseDone')}` : fill(t('school.progress'), { done, total: lessons.length })}
          </p>
        )}
      </div>
      <ol className="space-y-3">
        {lessons.map((l, i) => (
          <li key={l.id}>
            <Link
              href={`/school/${course.slug}/${l.slug}`}
              className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-sand-200 hover:ring-leaf-600"
            >
              <span className={`flex size-11 shrink-0 items-center justify-center rounded-full font-bold ${l.done ? 'bg-leaf-700 text-white' : 'bg-sand-100 text-forest-900'}`}>
                {l.done ? <Icon name="check" className="size-5" /> : i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-forest-900">{pick(l, 'title', lang)}</span>
                <span className="text-sm text-stone-600">
                  {fill(t('school.minutes'), { n: l.minutes })}{l.done && ` · ${t('school.done')}`}
                </span>
              </span>
              <span aria-hidden="true" className="text-xl text-leaf-700">→</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
