import 'server-only';
import { db } from '@/lib/db';

/** Коды действий — ключи словаря log.* (подпись в журнале на /admin). */
export type AdminAction =
  | 'role' | 'block' | 'reset' | 'hide' | 'bookingCancel' | 'requestClose' | 'requestReopen'
  | 'reviewDelete' | 'priceDelete' | 'catalog' | 'school';

/** Записать действие админа. Ошибка журнала не должна ломать само действие. */
export async function logAdmin(adminId: string, action: AdminAction, target: string): Promise<void> {
  try {
    await db()`INSERT INTO admin_log (admin_id, action, target) VALUES (${adminId}, ${action}, ${target.slice(0, 200)})`;
  } catch (err) {
    console.error('admin_log:', err instanceof Error ? err.message : err);
  }
}
