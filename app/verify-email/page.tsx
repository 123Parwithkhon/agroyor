import Link from 'next/link';
import { OrnateHeading } from '@/components/ornaments';
import { db } from '@/lib/db';
import { consumeEmailToken } from '@/lib/email-tokens';
import { getT, pageMetadata } from '@/lib/i18n-server';

export const generateMetadata = () => pageMetadata('auth.verifyTitle');

/** Ссылка из письма «Подтвердите почту». Ссылка одноразовая; подтверждается именно тот адрес, на который ушло письмо. */
export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const { t } = await getT();
  const row = token ? await consumeEmailToken(token, 'verify') : null;
  if (row) {
    await db()`UPDATE users SET email_verified_at = now() WHERE id = ${row.user_id} AND email = ${row.email}`;
  }

  return (
    <div className="mx-auto w-full max-w-md text-center">
      <OrnateHeading as="h1">{t('auth.verifyTitle')}</OrnateHeading>
      <p
        role="status"
        className={`mt-6 rounded-xl p-4 font-semibold ${row ? 'bg-leaf-50 text-leaf-800' : 'bg-anor-50 text-anor-700'}`}
      >
        {row ? t('auth.verifyDone') : t('auth.linkInvalid')}
      </p>
      <Link href="/me" className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-leaf-700 px-5 font-semibold text-white hover:bg-leaf-800">
        {t('nav.me')}
      </Link>
    </div>
  );
}
