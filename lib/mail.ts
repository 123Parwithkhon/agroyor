import 'server-only';
import nodemailer, { type Transporter } from 'nodemailer';

// Отправка писем через любой SMTP (Gmail с «паролем приложения», Brevo, Mail.ru, Яндекс…).
// Настройки — в .env: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM.
// Без SMTP_HOST письмо не отправляется: в разработке оно печатается в консоль,
// а ссылка из письма показывается на странице (devLink), чтобы можно было пройти весь путь.

export type Mail = { to: string; subject: string; text: string; html: string };
export type MailResult = { sent: boolean; devLink?: string };

let transporter: Transporter | null = null;

function transport(): Transporter | null {
  if (!process.env.SMTP_HOST) return null;
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT ?? 587);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? '' } : undefined,
      // Письма — только текст и HTML из нашего шаблона: файлы и URL в содержимом не нужны
      disableFileAccess: true,
      disableUrlAccess: true,
    });
  }
  return transporter;
}

export function mailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST);
}

/** Отправляет письмо. Ошибку SMTP не пробрасывает: регистрация и бронь не должны падать из-за почты. */
export async function sendMail(mail: Mail, link?: string): Promise<MailResult> {
  // Демо-адреса (example.com/org/net зарезервированы): письма туда не уходят
  if (/@example\.(com|org|net)$/i.test(mail.to)) {
    console.log(`✉ Демо-адрес ${mail.to} — письмо «${mail.subject}» не отправляется`);
    return { sent: false };
  }
  const t = transport();
  if (!t) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`\n✉ Письмо (SMTP не настроен) → ${mail.to}\n  ${mail.subject}\n  ${mail.text.replaceAll('\n', '\n  ')}\n`);
      return { sent: false, devLink: link };
    }
    console.warn('✉ SMTP не настроен (SMTP_HOST) — письмо не отправлено:', mail.subject);
    return { sent: false };
  }
  try {
    await t.sendMail({ from: process.env.MAIL_FROM ?? process.env.SMTP_USER, ...mail });
    return { sent: true };
  } catch (err) {
    console.error('✉ Не удалось отправить письмо:', err instanceof Error ? err.message : err);
    return { sent: false };
  }
}
