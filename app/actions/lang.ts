'use server';

import { cookies } from 'next/headers';
import { getCurrentUser } from '@/lib/auth-guards';
import { db } from '@/lib/db';
import { isLang, LANG_COOKIE } from '@/lib/i18n';

/** Переключение языка: сохраняем выбор в cookie на год. */
export async function setLang(formData: FormData): Promise<void> {
  const lang = formData.get('lang');
  if (!isLang(lang)) return;
  (await cookies()).set(LANG_COOKIE, lang, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  });
  // Письма (о бронях и т. п.) приходят на последнем выбранном языке
  const user = await getCurrentUser().catch(() => null);
  if (user) await db()`UPDATE users SET lang = ${lang} WHERE id = ${user.id}`;
}
