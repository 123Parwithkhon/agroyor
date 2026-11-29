import 'server-only';
import { db } from '@/lib/db';
import type { Lang } from '@/lib/i18n';

// «Мактаби деҳқон»: курсы → уроки → тест. Тексты хранятся по языкам (title_tj, title_ru, title_en…).

type L3 = Record<`${'title' | 'summary'}_${Lang}`, string>;

export type CourseRow = L3 & {
  id: number;
  slug: string;
  icon: string;
  sort_order: number;
  published: boolean;
  lessons: number;
  done: number;
  minutes: number;
};

export type LessonRow = {
  id: number;
  course_id: number;
  slug: string;
  sort_order: number;
  minutes: number;
  published: boolean;
  action_href: string;
  done: boolean;
} & Record<`${'title' | 'body' | 'tip'}_${Lang}`, string>;

export type QuestionRow = {
  id: number;
  sort_order: number;
  correct: number;
} & Record<`question_${Lang}` | `explain_${Lang}`, string> &
  Record<`options_${Lang}`, string[]>;

export const pick = <K extends string>(row: Record<`${K}_${Lang}`, string>, key: K, lang: Lang): string =>
  row[`${key}_${lang}`] || row[`${key}_ru` as `${K}_${Lang}`];

/** Курсы с числом уроков и пройденных (userId — для прогресса; null — гость). */
export async function listCourses(userId: string | null, { all = false } = {}): Promise<CourseRow[]> {
  const sql = db();
  return sql<CourseRow[]>`
    SELECT c.id, c.slug, c.icon, c.sort_order, c.published,
           c.title_tj, c.title_ru, c.title_en, c.summary_tj, c.summary_ru, c.summary_en,
           count(l.id)::int AS lessons,
           coalesce(sum(l.minutes), 0)::int AS minutes,
           count(p.lesson_id)::int AS done
    FROM courses c
    LEFT JOIN lessons l ON l.course_id = c.id AND (${all} OR l.published)
    LEFT JOIN lesson_progress p ON p.lesson_id = l.id AND p.user_id = ${userId ?? null}::int
    WHERE ${all} OR c.published
    GROUP BY c.id
    ORDER BY c.sort_order, c.id`;
}

export async function getCourse(slug: string, userId: string | null) {
  if (!/^[a-z0-9-]{2,40}$/.test(slug)) return null;
  const sql = db();
  const [course] = await sql<CourseRow[]>`
    SELECT c.*, 0 AS lessons, 0 AS done, 0 AS minutes FROM courses c WHERE c.slug = ${slug} AND c.published`;
  if (!course) return null;
  const lessons = await sql<LessonRow[]>`
    SELECT l.*, (p.lesson_id IS NOT NULL) AS done
    FROM lessons l
    LEFT JOIN lesson_progress p ON p.lesson_id = l.id AND p.user_id = ${userId ?? null}::int
    WHERE l.course_id = ${course.id} AND l.published
    ORDER BY l.sort_order, l.id`;
  return { course, lessons };
}

export async function getQuestions(lessonId: number): Promise<QuestionRow[]> {
  return db()<QuestionRow[]>`
    SELECT * FROM quiz_questions WHERE lesson_id = ${lessonId} ORDER BY sort_order, id`;
}

/** Уровень ученика по числу пройденных уроков. */
export type Level = 'novice' | 'grower' | 'skilled' | 'master';

export function levelOf(done: number, total: number): Level {
  if (total > 0 && done >= total) return 'master';
  if (done >= Math.ceil(total * 0.6)) return 'skilled';
  if (done >= 2) return 'grower';
  return 'novice';
}

/** Следующий непройденный урок по порядку курсов (для кнопки «Продолжить»). */
export async function nextLesson(userId: string | null) {
  const [row] = await db()<{ course: string; lesson: string; title_tj: string; title_ru: string; title_en: string }[]>`
    SELECT c.slug AS course, l.slug AS lesson, l.title_tj, l.title_ru, l.title_en
    FROM lessons l JOIN courses c ON c.id = l.course_id
    LEFT JOIN lesson_progress p ON p.lesson_id = l.id AND p.user_id = ${userId ?? null}::int
    WHERE c.published AND l.published AND p.lesson_id IS NULL
    ORDER BY c.sort_order, c.id, l.sort_order, l.id
    LIMIT 1`;
  return row ?? null;
}
