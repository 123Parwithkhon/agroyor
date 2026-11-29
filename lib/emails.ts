import 'server-only';
import { headers } from 'next/headers';
import { fill } from '@/lib/fill';
import { getDictionary, isLang, type DictKey, type Lang } from '@/lib/i18n';
import { sendMail, type MailResult } from '@/lib/mail';

// Письма AgroYor: подтверждение почты, сброс пароля, уведомления о бронях.
// Тексты — в словаре (mail.*) на трёх языках; письмо уходит на языке получателя.

export type MailKind = 'verify' | 'reset' | 'bookingNew' | 'bookingConfirmed' | 'bookingRejected';

/**
 * Адрес сайта для ссылок в письмах. В продакшене задайте APP_URL (например, https://agroyor.vercel.app):
 * без него адрес берётся из заголовков запроса, а им нельзя доверять в письме о сбросе пароля.
 */
export async function siteUrl(): Promise<string> {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '') + base;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}${base}`;
  if (process.env.NODE_ENV === 'production') console.warn('APP_URL не задан — ссылки в письмах строятся по заголовку Host');
  const h = await headers();
  const host = h.get('host') ?? 'localhost:3000';
  const local = /^(localhost|127\.|\[::1\])/.test(host);
  return `${local ? 'http' : 'https'}://${host}${base}`;
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

type Vars = Record<string, string | number>;

/** Собирает и отправляет письмо. link — главная кнопка письма. */
export async function sendTemplate(
  kind: MailKind,
  lang: string,
  to: string,
  vars: Vars,
  link: string,
): Promise<MailResult> {
  const dict = getDictionary(isLang(lang) ? (lang as Lang) : 'tj');
  const k = (name: string) => dict(`mail.${kind}.${name}` as DictKey);
  const subject = fill(k('subject'), vars);
  const hello = fill(dict('mail.hello'), vars);
  const body = k('body');
  const button = k('button');
  const footer = dict('mail.footer');

  const text = `${hello}\n\n${fill(body, vars)}\n\n${button}: ${link}\n\n${footer}`;

  const safeVars = Object.fromEntries(Object.entries(vars).map(([key, v]) => [key, escapeHtml(String(v))]));
  const html = `<!doctype html><html><body style="margin:0;background:#f7f5ec;font-family:Arial,Helvetica,sans-serif;color:#1f2a1f">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f5ec;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e3dcc5">
<tr><td style="background:#2d6a3e;padding:20px 24px;color:#ffffff;font-size:22px;font-weight:bold">🌾 AgroYor</td></tr>
<tr><td style="padding:24px;font-size:16px;line-height:1.55">
<p style="margin:0 0 12px;font-weight:bold">${escapeHtml(hello)}</p>
<p style="margin:0 0 20px">${fill(escapeHtml(body), safeVars).replaceAll('\n', '<br>')}</p>
<p style="margin:0 0 20px"><a href="${escapeHtml(link)}" style="display:inline-block;background:#258038;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:10px">${escapeHtml(button)}</a></p>
<p style="margin:0;font-size:13px;color:#6b6b5e;word-break:break-all">${escapeHtml(link)}</p>
</td></tr>
<tr><td style="padding:16px 24px;background:#fbf8ee;font-size:12px;color:#6b6b5e">${escapeHtml(footer)}</td></tr>
</table></td></tr></table></body></html>`;

  return sendMail({ to, subject, text, html }, link);
}
