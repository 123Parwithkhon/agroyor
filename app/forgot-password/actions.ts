'use server';

import { db } from '@/lib/db';
import { consumeEmailToken, createEmailToken } from '@/lib/email-tokens';
import { sendTemplate, siteUrl } from '@/lib/emails';
import type { FormState } from '@/lib/form-state';
import { formValues } from '@/lib/form-values';
import { hashPassword } from '@/lib/password';
import { hitRateLimit } from '@/lib/rate-limit';
import { fieldErrors, forgotSchema, resetSchema } from '@/lib/validation';

/**
 * «Забыли пароль?»: письмо со ссылкой на 1 час. Ответ одинаковый, есть такая почта или нет,
 * чтобы по форме нельзя было узнать, кто зарегистрирован.
 */
export async function forgotAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = formValues(formData, ['email']);
  const parsed = forgotSchema.safeParse({ email: String(formData.get('email') ?? '') });
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values };
  const { email } = parsed.data;

  if (!(await hitRateLimit('reset', email))) return { error: 'err.rateLimited', values };

  const [u] = await db()<{ id: string; name: string; lang: string; blocked: boolean }[]>`
    SELECT id::text AS id, name, lang, blocked FROM users WHERE email = ${email}`;
  let devLink: string | undefined;
  if (u && !u.blocked) {
    const token = await createEmailToken(u.id, 'reset', email);
    const sent = await sendTemplate('reset', u.lang, email, { name: u.name }, `${await siteUrl()}/reset-password?token=${token}`);
    devLink = sent.devLink;
  }
  return { notice: 'auth.forgotSent', values: devLink ? { ...values, devLink } : values };
}

/** Новый пароль по ссылке из письма. Ссылка одноразовая. */
export async function resetAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = resetSchema.safeParse({
    token: String(formData.get('token') ?? ''),
    password: String(formData.get('password') ?? ''),
  });
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  const { token, password } = parsed.data;

  // Хеш считаем до расхода ссылки: если scrypt упадёт, ссылка останется рабочей
  const passwordHash = await hashPassword(password);
  const row = await consumeEmailToken(token, 'reset');
  if (!row) return { error: 'auth.linkInvalid' };
  // Ссылка пришла на почту — значит, почта подтверждена
  await db()`
    UPDATE users SET password_hash = ${passwordHash}, email_verified_at = coalesce(email_verified_at, now())
    WHERE id = ${row.user_id} AND email = ${row.email}`;
  return { notice: 'auth.resetDone' };
}
