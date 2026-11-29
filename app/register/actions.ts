'use server';

import { AuthError } from 'next-auth';
import { signIn } from '@/auth';
import { db } from '@/lib/db';
import { createEmailToken } from '@/lib/email-tokens';
import { sendTemplate, siteUrl } from '@/lib/emails';
import { getLang } from '@/lib/i18n-server';
import { hashPassword } from '@/lib/password';
import { hitRateLimit } from '@/lib/rate-limit';
import { formValues } from '@/lib/form-values';
import { fieldErrors, registerSchema } from '@/lib/validation';
import type { FormState } from '@/lib/form-state';

function uniqueViolation(e: unknown): string | null {
  if (typeof e !== 'object' || e === null || (e as { code?: string }).code !== '23505') return null;
  return (e as { constraint_name?: string }).constraint_name ?? '';
}

export async function registerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = formValues(formData, ['name', 'email', 'phone', 'district', 'locality']);
  const parsed = registerSchema.safeParse({
    email: String(formData.get('email') ?? ''),
    phone: String(formData.get('phone') ?? ''),
    password: String(formData.get('password') ?? ''),
    name: String(formData.get('name') ?? ''),
    district: String(formData.get('district') ?? ''),
    locality: String(formData.get('locality') ?? ''),
  });
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values };
  const { email, phone, password, name, district, locality } = parsed.data;

  if (!(await hitRateLimit('register', email))) return { error: 'err.rateLimited', values };

  const lang = await getLang();
  const passwordHash = await hashPassword(password);
  let userId: string | undefined;
  try {
    const [row] = await db()<{ id: string }[]>`
      INSERT INTO users (email, phone, password_hash, name, district, locality, lang)
      VALUES (${email}, ${phone}, ${passwordHash}, ${name}, ${district}, ${locality}, ${lang})
      RETURNING id::text AS id
    `;
    userId = row?.id;
  } catch (e) {
    const constraint = uniqueViolation(e);
    if (constraint !== null) {
      return { fields: constraint.includes('email') ? { email: 'err.emailTaken' } : { phone: 'err.phoneTaken' }, values };
    }
    throw e;
  }
  if (!userId) return { error: 'err.generic', values };

  // Письмо для подтверждения почты. Ошибка почты не мешает регистрации — письмо можно отправить ещё раз из кабинета
  const token = await createEmailToken(userId, 'verify', email);
  const sent = await sendTemplate('verify', lang, email, { name }, `${await siteUrl()}/verify-email?token=${token}`);

  // В разработке без SMTP ссылка из письма показывается в кабинете (только не в продакшене)
  const dev = sent.devLink ? `&dev=${encodeURIComponent(sent.devLink)}` : '';
  try {
    await signIn('credentials', { login: email, password, redirectTo: `/me?welcome=1${dev}` });
  } catch (e) {
    if (e instanceof AuthError) return { error: 'err.generic', values };
    throw e;
  }
  return null;
}
