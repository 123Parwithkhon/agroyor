'use server';

import { signOut } from '@/auth';

/** Выход из аккаунта (кнопка «Выйти» в шапке). */
export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: '/' });
}
