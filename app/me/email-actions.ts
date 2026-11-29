'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth-guards';
import { db } from '@/lib/db';
import { createEmailToken } from '@/lib/email-tokens';
import { sendTemplate, siteUrl } from '@/lib/emails';
import type { FormState } from '@/lib/form-state';
import { formValues } from '@/lib/form-values';
import { hitRateLimit } from '@/lib/rate-limit';
import { email as emailSchema } from '@/lib/validation';

/**
 * Почта в кабинете: intent=resend — письмо для подтверждения ещё раз;
 * intent=add — добавить почту (у пользователей, зарегистрированных до входа по почте).
 */
export async function emailAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser('/me');
  const intent = String(formData.get('intent') ?? '');
  const sql = db();
  const [u] = await sql<{ email: string | null; verified: boolean; name: string; lang: string }[]>`
    SELECT email, email_verified_at IS NOT NULL AS verified, name, lang FROM users WHERE id = ${user.id}`;
  if (!u) return { error: 'err.generic' };

  let email = u.email;
  if (intent === 'add') {
    const values = formValues(formData, ['email']);
    if (u.email) return { error: 'err.generic', values };
    const parsed = emailSchema.safeParse(String(formData.get('email') ?? ''));
    if (!parsed.success) return { fields: { email: 'err.emailInvalid' }, values };
    email = parsed.data;
    try {
      await sql`UPDATE users SET email = ${email}, email_verified_at = NULL WHERE id = ${user.id} AND email IS NULL`;
    } catch (e) {
      if ((e as { code?: string }).code === '23505') return { fields: { email: 'err.emailTaken' }, values };
      throw e;
    }
  } else if (intent !== 'resend' || !email || u.verified) {
    return { error: 'err.generic' };
  }
  if (!email) return { error: 'err.generic' };

  if (!(await hitRateLimit('email', user.id))) return { error: 'err.rateLimited' };
  const token = await createEmailToken(user.id, 'verify', email);
  const sent = await sendTemplate('verify', u.lang, email, { name: u.name }, `${await siteUrl()}/verify-email?token=${token}`);
  revalidatePath('/me');
  return { notice: 'auth.verifySent', values: { email, ...(sent.devLink ? { devLink: sent.devLink } : {}) } };
}
