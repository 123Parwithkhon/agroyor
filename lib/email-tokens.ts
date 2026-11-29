import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { db } from '@/lib/db';

// Одноразовые ссылки из писем. В базе — только SHA-256 токена; сам токен есть лишь в письме.

export type TokenPurpose = 'verify' | 'reset';

/** Сколько живёт ссылка: подтверждение почты — 3 дня, сброс пароля — 1 час. */
const TTL_MINUTES: Record<TokenPurpose, number> = { verify: 3 * 24 * 60, reset: 60 };

const hash = (token: string) => createHash('sha256').update(token).digest('hex');

export async function createEmailToken(userId: string, purpose: TokenPurpose, email: string): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  const sql = db();
  // Новая ссылка отменяет прежние того же назначения
  await sql`UPDATE email_tokens SET used_at = now() WHERE user_id = ${userId} AND purpose = ${purpose} AND used_at IS NULL`;
  await sql`
    INSERT INTO email_tokens (user_id, purpose, token_hash, email, expires_at)
    VALUES (${userId}, ${purpose}, ${hash(token)}, ${email},
            now() + make_interval(mins => ${TTL_MINUTES[purpose]}::int))`;
  return token;
}

type TokenRow = { user_id: string; email: string };

/** Проверяет ссылку, не расходуя её (страница сброса пароля показывает форму только по живой ссылке). */
export async function peekEmailToken(token: string, purpose: TokenPurpose): Promise<TokenRow | null> {
  if (!/^[\w-]{20,100}$/.test(token)) return null;
  const [row] = await db()<TokenRow[]>`
    SELECT user_id::text AS user_id, email FROM email_tokens
    WHERE token_hash = ${hash(token)} AND purpose = ${purpose} AND used_at IS NULL AND expires_at > now()`;
  return row ?? null;
}

/** Расходует ссылку (одним запросом — повторно её не использовать). */
export async function consumeEmailToken(token: string, purpose: TokenPurpose): Promise<TokenRow | null> {
  if (!/^[\w-]{20,100}$/.test(token)) return null;
  const [row] = await db()<TokenRow[]>`
    UPDATE email_tokens SET used_at = now()
    WHERE token_hash = ${hash(token)} AND purpose = ${purpose} AND used_at IS NULL AND expires_at > now()
    RETURNING user_id::text AS user_id, email`;
  return row ?? null;
}
