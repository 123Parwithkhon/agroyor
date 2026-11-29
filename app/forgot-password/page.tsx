import Link from 'next/link';
import { ForgotForm } from '@/components/auth/ForgotForms';
import { OrnateHeading } from '@/components/ornaments';
import { authMessages } from '@/lib/auth-messages';
import { getT, pageMetadata } from '@/lib/i18n-server';

export const generateMetadata = () => pageMetadata('auth.forgotTitle');

export default async function ForgotPasswordPage() {
  const { t } = await getT();
  const msgs = { ...(await authMessages()), 'auth.forgotSent': t('auth.forgotSent') };
  return (
    <div className="mx-auto w-full max-w-md">
      <OrnateHeading as="h1">{t('auth.forgotTitle')}</OrnateHeading>
      <p className="mt-3 text-stone-700">{t('auth.forgotText')}</p>
      <div className="mt-6">
        <ForgotForm msgs={msgs} labels={{ email: t('auth.email'), submit: t('auth.forgotSubmit'), devLink: t('auth.devLink') }} />
      </div>
      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="inline-flex min-h-11 items-center font-semibold text-leaf-700 underline">
          {t('auth.toLogin')}
        </Link>
      </p>
    </div>
  );
}
