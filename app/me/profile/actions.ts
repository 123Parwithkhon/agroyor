'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { requireUser } from '@/lib/auth-guards';
import { formValues } from '@/lib/form-values';
import { fieldErrors, profileSchema } from '@/lib/validation';
import type { FormState } from '@/lib/form-state';

/** Сохраняет имя, телефон, район и джамоат/кишлак. Телефон уникален: занятый — ошибка у поля. */
export async function updateProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser('/me/profile');
  const values = formValues(formData, ['name', 'phone', 'district', 'locality']);
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values };

  const { name, phone, district, locality } = parsed.data;
  try {
    await db()`
      UPDATE users SET name = ${name}, phone = ${phone}, district = ${district}, locality = ${locality}
      WHERE id = ${user.id}`;
  } catch (e) {
    if (typeof e === 'object' && e !== null && (e as { code?: string }).code === '23505') {
      return { fields: { phone: 'err.phoneTaken' }, values };
    }
    throw e;
  }
  revalidatePath('/', 'layout');
  redirect('/me?notice=profile');
}
