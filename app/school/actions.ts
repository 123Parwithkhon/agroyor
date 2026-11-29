'use server';

import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/lib/auth-guards';
import { db } from '@/lib/db';

export type ProgressResult = 'saved' | 'guest' | 'wrong' | 'error';

/**
 * Засчитать урок. Ответы перепроверяются на сервере: урок засчитывается, только если все ответы верные
 * (у урока без теста — просто «прочитал»). Гостю ничего не сохраняем.
 */
export async function completeLessonAction(lessonId: number, answers: number[]): Promise<ProgressResult> {
  if (!Number.isInteger(lessonId) || lessonId <= 0 || !Array.isArray(answers) || answers.length > 20) return 'error';
  const sql = db();
  const questions = await sql<{ correct: number }[]>`
    SELECT q.correct FROM quiz_questions q JOIN lessons l ON l.id = q.lesson_id
    WHERE q.lesson_id = ${lessonId} AND l.published ORDER BY q.sort_order, q.id`;
  const [lesson] = await sql<{ slug: string; course: string }[]>`
    SELECT l.slug, c.slug AS course FROM lessons l JOIN courses c ON c.id = l.course_id
    WHERE l.id = ${lessonId} AND l.published AND c.published`;
  if (!lesson) return 'error';
  const score = questions.filter((q, i) => answers[i] === q.correct).length;
  if (score < questions.length) return 'wrong';

  const user = await getCurrentUser();
  if (!user) return 'guest';
  await sql`
    INSERT INTO lesson_progress (user_id, lesson_id, quiz_score, quiz_total)
    VALUES (${user.id}, ${lessonId}, ${score}, ${questions.length})
    ON CONFLICT (user_id, lesson_id) DO UPDATE SET quiz_score = EXCLUDED.quiz_score, completed_at = now()`;
  revalidatePath('/school', 'layout');
  return 'saved';
}
