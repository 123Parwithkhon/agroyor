'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { logAdmin } from '@/lib/admin-log';
import { requireRole } from '@/lib/auth-guards';
import { db } from '@/lib/db';

// Управление «Мактаби деҳқон»: курсы, уроки, вопросы. Тексты — на трёх языках.

const LANGS = ['tj', 'ru', 'en'] as const;
type L = (typeof LANGS)[number];
type CourseInput = { id: string; slug: string; sort: number } & Record<`title_${L}` | `summary_${L}`, string>;
type LessonInput = { id: string; course_id: string; slug: string; sort: number; minutes: number; action_href: string } &
  Record<`title_${L}` | `body_${L}` | `tip_${L}`, string>;
const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,40}$/);
const text = (max: number, min = 0) => z.string().trim().min(min).max(max);
const id = z.string().regex(/^\d{1,9}$/);
const s = (fd: FormData, k: string) => String(fd.get(k) ?? '');

function done(path: string, ok: boolean): never {
  revalidatePath('/school', 'layout');
  revalidatePath('/admin/school', 'layout');
  redirect(`${path}${path.includes('?') ? '&' : '?'}${ok ? 'saved=1' : 'error=1'}`);
}

export async function saveCourseAction(fd: FormData): Promise<void> {
  const admin = await requireRole('admin', '/admin/school');
  const parsed = z
    .object({
      id: id.or(z.literal('')),
      slug,
      sort: z.coerce.number().int().min(0).max(9999),
      ...Object.fromEntries(LANGS.flatMap((l) => [[`title_${l}`, text(120, 1)], [`summary_${l}`, text(400)]])),
    })
    .safeParse(Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v)])));
  if (!parsed.success) done('/admin/school', false);
  const d = parsed.data as unknown as CourseInput;
  const sql = db();
  try {
    if (d.id) {
      await sql`
        UPDATE courses SET slug = ${d.slug}, sort_order = ${d.sort},
          title_tj = ${d.title_tj}, title_ru = ${d.title_ru}, title_en = ${d.title_en},
          summary_tj = ${d.summary_tj}, summary_ru = ${d.summary_ru}, summary_en = ${d.summary_en}
        WHERE id = ${d.id}`;
    } else {
      await sql`
        INSERT INTO courses (slug, sort_order, title_tj, title_ru, title_en, summary_tj, summary_ru, summary_en)
        VALUES (${d.slug}, ${d.sort}, ${d.title_tj}, ${d.title_ru}, ${d.title_en}, ${d.summary_tj}, ${d.summary_ru}, ${d.summary_en})`;
    }
  } catch {
    done('/admin/school', false); // занятый slug
  }
  await logAdmin(admin.id, 'school', d.title_ru);
  done('/admin/school', true);
}

export async function toggleCourseAction(fd: FormData): Promise<void> {
  const admin = await requireRole('admin', '/admin/school');
  const cid = s(fd, 'id');
  if (!id.safeParse(cid).success) return;
  await db()`UPDATE courses SET published = NOT published WHERE id = ${cid}`;
  await logAdmin(admin.id, 'school', `course #${cid}`);
  done('/admin/school', true);
}

export async function saveLessonAction(fd: FormData): Promise<void> {
  const admin = await requireRole('admin', '/admin/school');
  const raw = Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v)]));
  const back = raw.id ? `/admin/school/${raw.id}` : '/admin/school';
  const parsed = z
    .object({
      id: id.or(z.literal('')),
      course_id: id,
      slug,
      sort: z.coerce.number().int().min(0).max(9999),
      minutes: z.coerce.number().int().min(1).max(120),
      action_href: z.string().trim().max(200).regex(/^(\/[^/].*)?$/),
      ...Object.fromEntries(LANGS.flatMap((l) => [[`title_${l}`, text(160, 1)], [`body_${l}`, text(8000)], [`tip_${l}`, text(600)]])),
    })
    .safeParse(raw);
  if (!parsed.success) done(back, false);
  const d = parsed.data as unknown as LessonInput;
  const sql = db();
  let lessonId = d.id;
  try {
    if (d.id) {
      await sql`
        UPDATE lessons SET slug = ${d.slug}, sort_order = ${d.sort}, minutes = ${d.minutes}, action_href = ${d.action_href},
          title_tj = ${d.title_tj}, title_ru = ${d.title_ru}, title_en = ${d.title_en},
          body_tj = ${d.body_tj}, body_ru = ${d.body_ru}, body_en = ${d.body_en},
          tip_tj = ${d.tip_tj}, tip_ru = ${d.tip_ru}, tip_en = ${d.tip_en}
        WHERE id = ${d.id}`;
    } else {
      const [row] = await sql<{ id: number }[]>`
        INSERT INTO lessons (course_id, slug, sort_order, minutes, action_href, title_tj, title_ru, title_en,
                             body_tj, body_ru, body_en, tip_tj, tip_ru, tip_en)
        VALUES (${d.course_id}, ${d.slug}, ${d.sort}, ${d.minutes}, ${d.action_href}, ${d.title_tj}, ${d.title_ru}, ${d.title_en},
                ${d.body_tj}, ${d.body_ru}, ${d.body_en}, ${d.tip_tj}, ${d.tip_ru}, ${d.tip_en})
        RETURNING id`;
      lessonId = String(row?.id ?? '');
    }
  } catch {
    done(back, false);
  }
  await logAdmin(admin.id, 'school', d.title_ru);
  done(lessonId ? `/admin/school/${lessonId}` : '/admin/school', true);
}

export async function toggleLessonAction(fd: FormData): Promise<void> {
  const admin = await requireRole('admin', '/admin/school');
  const lid = s(fd, 'id');
  if (!id.safeParse(lid).success) return;
  await db()`UPDATE lessons SET published = NOT published WHERE id = ${lid}`;
  await logAdmin(admin.id, 'school', `lesson #${lid}`);
  done(s(fd, 'back') === 'lesson' ? `/admin/school/${lid}` : '/admin/school', true);
}

/** Вопрос теста. Варианты — по строке; число вариантов на всех языках должно совпадать. */
export async function addQuestionAction(fd: FormData): Promise<void> {
  const admin = await requireRole('admin', '/admin/school');
  const lid = s(fd, 'lesson_id');
  if (!id.safeParse(lid).success) return;
  const back = `/admin/school/${lid}`;
  const opts = Object.fromEntries(
    LANGS.map((l) => [l, s(fd, `options_${l}`).split('\n').map((o) => o.trim()).filter(Boolean)]),
  ) as Record<(typeof LANGS)[number], string[]>;
  const n = opts.ru.length;
  const correct = Number.parseInt(s(fd, 'correct'), 10) - 1;
  const q = Object.fromEntries(LANGS.map((l) => [l, s(fd, `question_${l}`).trim()]));
  const ex = Object.fromEntries(LANGS.map((l) => [l, s(fd, `explain_${l}`).trim().slice(0, 500)]));
  const ok =
    n >= 2 && n <= 5 && LANGS.every((l) => opts[l].length === n && opts[l].every((o) => o.length <= 200)) &&
    correct >= 0 && correct < n && LANGS.every((l) => q[l]!.length >= 1 && q[l]!.length <= 300);
  if (!ok) done(back, false);
  await db()`
    INSERT INTO quiz_questions (lesson_id, sort_order, question_tj, question_ru, question_en,
                                options_tj, options_ru, options_en, correct, explain_tj, explain_ru, explain_en)
    VALUES (${lid}, (SELECT coalesce(max(sort_order), 0) + 10 FROM quiz_questions WHERE lesson_id = ${lid}),
            ${q.tj!}, ${q.ru!}, ${q.en!}, ${opts.tj}, ${opts.ru}, ${opts.en}, ${correct}, ${ex.tj!}, ${ex.ru!}, ${ex.en!})`;
  await logAdmin(admin.id, 'school', q.ru!);
  done(back, true);
}

export async function deleteQuestionAction(fd: FormData): Promise<void> {
  const admin = await requireRole('admin', '/admin/school');
  const qid = s(fd, 'id');
  const lid = s(fd, 'lesson_id');
  if (!id.safeParse(qid).success || !id.safeParse(lid).success) return;
  await db()`DELETE FROM quiz_questions WHERE id = ${qid} AND lesson_id = ${lid}`;
  await logAdmin(admin.id, 'school', `question #${qid}`);
  done(`/admin/school/${lid}`, true);
}
