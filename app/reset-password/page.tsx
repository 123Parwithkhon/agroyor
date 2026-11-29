import Link from 'next/link';
import { ResetForm } from '@/components/auth/ForgotForms';
import { OrnateHeading } from '@/components/ornaments';
import { authMessages } from '@/lib/auth-messages';
import { peekEmailToken } from '@/lib/email-tokens';
import { getT, pageMetadata } from '@/lib/i18n-server';

export const generateMetadata = () => pageMetadata('auth.resetTitle');

/** Ссылка из письма «Новый пароль». Форма — только по живой ссылке; расходуется ссылка при сохранении. */
export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const { t } = await getT();
  const valid = token ? await peekEmailToken(token, 'reset') : null;
  const msgs = { ...(await authMessages()), 'auth.resetDone': t('auth.resetDone'), 'auth.linkInvalid': t('auth.linkInvalid') };

  return (
    <div className="mx-auto w-full max-w-md">
      <OrnateHeading as="h1">{t('auth.resetTitle')}</OrnateHeading>
      <div className="mt-6">
        {valid && token ? (
          <ResetForm token={token} msgs={msgs} labels={{ password: t('auth.resetTitle'), submit: t('auth.resetSubmit'), toLogin: t('auth.toLogin') }} />
        ) : (
          <div className="space-y-4 text-center">
            <p role="alert" className="rounded-xl bg-anor-50 p-4 font-semibold text-anor-700">{t('auth.linkInvalid')}</p>
            <Link href="/forgot-password" className="inline-flex min-h-11 items-center font-semibold text-leaf-700 underline">
              {t('auth.forgot')}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
