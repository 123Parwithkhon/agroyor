import Link from 'next/link';
import { OrnateHeading } from '@/components/ornaments';
import ProfileForm from '@/components/auth/ProfileForm';
import { requireUser } from '@/lib/auth-guards';
import { authMessages } from '@/lib/auth-messages';
import { db } from '@/lib/db';
import { placeOptions } from '@/lib/districts';
import { getT, pageMetadata } from '@/lib/i18n-server';
import { formatPhone } from '@/lib/phone';
import { placeLabels } from '@/lib/place-labels';

export const generateMetadata = () => pageMetadata('me.profile');

/** Мой профиль: имя, телефон, район и кишлак. Почта и пароль — на своих местах в кабинете. */
export default async function ProfilePage() {
  const user = await requireUser('/me/profile');
  const { lang, t } = await getT();
  const msgs = await authMessages();
  const [u] = await db()<{ name: string; phone: string; district: string; locality: string }[]>`
    SELECT name, phone, district, locality FROM users WHERE id = ${user.id}`;

  return (
    <div className="mx-auto w-full max-w-md">
      <Link href="/me" className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-leaf-700 hover:underline">
        ← {t('bk.cabinet')}
      </Link>
      <OrnateHeading as="h1">{t('me.profile')}</OrnateHeading>
      <div className="mt-6 rounded-2xl bg-white p-4 ring-1 ring-sand-200 sm:p-5">
        <ProfileForm
          msgs={msgs}
          places={placeOptions(lang)}
          placeLabels={placeLabels(t)}
          current={{
            name: u?.name ?? user.name,
            phone: u ? formatPhone(u.phone) : '',
            district: u?.district ?? '',
            locality: u?.locality ?? '',
          }}
          labels={{
            name: t('auth.name'),
            phone: t('auth.phone'),
            phoneHint: t('auth.phoneRegHint'),
            locality: t('place.locality'),
            localityHint: t('place.localityHint'),
            save: t('me.passwordSave'),
          }}
        />
      </div>
    </div>
  );
}
