import { AgroYorAI } from '@/components/ai/AgroYorAI';
import { getCurrentUser } from '@/lib/auth-guards';
import { loadSnapshot } from '@/lib/ai/context';
import { aiLabels } from '@/lib/ai/labels';
import { getT, pageMetadata } from '@/lib/i18n-server';
import { getUserDistrict } from '@/lib/queries/user';

export const generateMetadata = () => pageMetadata('ai.pageTitle');

// Отдельная страница помощника (на неё ведёт плавающая кнопка). ?demo=1 — режим демо-стенда.
export default async function AiPage() {
  const { lang, t } = await getT();
  const user = await getCurrentUser().catch(() => null);
  const [snapshot, district] = await Promise.all([
    loadSnapshot(),
    user ? getUserDistrict(user.id).catch(() => null) : Promise.resolve(null),
  ]);
  return (
    <div className="pt-2">
      <h1 className="sr-only">{t('ai.pageTitle')}</h1>
      <AgroYorAI lang={lang} labels={aiLabels(t)} snapshot={snapshot} district={district} variant="page" />
    </div>
  );
}
