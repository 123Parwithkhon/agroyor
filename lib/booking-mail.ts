import 'server-only';
import { after } from 'next/server';
import { db } from '@/lib/db';
import { sendTemplate, siteUrl } from '@/lib/emails';
import { formatDateRange } from '@/lib/format';
import { isLang } from '@/lib/i18n';

// Письма о бронях: владельцу — о новой заявке, арендатору — о решении владельца.
// Только на подтверждённую почту (чтобы не писать на чужой адрес, введённый с ошибкой).
// Отправляются после ответа (after): нажатие «Забронировать» не ждёт почтовый сервер.

type Kind = 'bookingNew' | 'bookingConfirmed' | 'bookingRejected';

type Row = {
  title: string;
  start_date: string;
  end_date: string;
  owner_name: string;
  owner_email: string | null;
  owner_ok: boolean;
  owner_lang: string;
  renter_name: string;
  renter_email: string | null;
  renter_ok: boolean;
  renter_lang: string;
};

export async function notifyBooking(bookingId: string, kind: Kind): Promise<void> {
  const site = await siteUrl(); // заголовки запроса читаем до after()
  after(async () => {
    try {
      const [b] = await db()<Row[]>`
        SELECT e.title, b.start_date::text AS start_date, b.end_date::text AS end_date,
               o.name AS owner_name, o.email AS owner_email, o.email_verified_at IS NOT NULL AS owner_ok, o.lang AS owner_lang,
               r.name AS renter_name, r.email AS renter_email, r.email_verified_at IS NOT NULL AS renter_ok, r.lang AS renter_lang
        FROM bookings b
        JOIN equipment e ON e.id = b.equipment_id
        JOIN users o ON o.id = e.owner_id
        JOIN users r ON r.id = b.renter_id
        WHERE b.id = ${bookingId}`;
      if (!b) return;
      const toOwner = kind === 'bookingNew';
      const email = toOwner ? b.owner_email : b.renter_email;
      const ok = toOwner ? b.owner_ok : b.renter_ok;
      if (!email || !ok) return;
      const lang = toOwner ? b.owner_lang : b.renter_lang;
      const fl = isLang(lang) ? lang : 'tj';
      const dates = formatDateRange(b.start_date, b.end_date, fl);
      await sendTemplate(
        kind,
        lang,
        email,
        { name: toOwner ? b.owner_name : b.renter_name, equipment: b.title, renter: b.renter_name, dates },
        kind === 'bookingRejected' ? `${site}/equipment` : `${site}/me`,
      );
    } catch (err) {
      console.error('✉ Письмо о брони не отправлено:', err instanceof Error ? err.message : err);
    }
  });
}
