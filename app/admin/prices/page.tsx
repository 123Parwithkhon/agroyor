import { OrnateHeading } from '@/components/ornaments';
import CatalogForm from '@/components/admin/CatalogForm';
import { requireRole } from '@/lib/auth-guards';
import { PRODUCT_UNITS, productUnitKey } from '@/lib/equipment';
import { getT, pageMetadata } from '@/lib/i18n-server';
import { listMarkets, listProducts } from '@/lib/queries/prices-manage';
import { saveMarketAction, saveProductAction } from './actions';
import Link from 'next/link';
import { ConfirmButton } from '@/components/admin/ConfirmButton';
import { db } from '@/lib/db';
import { formatAmount, formatDate } from '@/lib/format';
import { localizedName } from '@/lib/i18n';
import { placeOptions } from '@/lib/districts';
import { placeLabels } from '@/lib/place-labels';
import { adminDeletePriceAction } from '../moderation-actions';

export const generateMetadata = () => pageMetadata('admin.prices');

export default async function AdminPricesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  await requireRole('admin', '/admin/prices');
  const sp = await searchParams;
  const { lang, t } = await getT();
  const markets = await listMarkets(false);
  const places = { options: placeOptions(lang), labels: placeLabels(t), locality: t('place.locality') };
  const products = await listProducts(false);
  const recent = await db()<{ id: number; date: string; price: number; reporter: string; m_tj: string; m_ru: string; m_en: string; p_tj: string; p_ru: string; p_en: string }[]>`
    SELECT p.id, p.date::text AS date, p.price::float AS price, u.name AS reporter,
           m.name_tj AS m_tj, m.name_ru AS m_ru, m.name_en AS m_en, pr.name_tj AS p_tj, pr.name_ru AS p_ru, pr.name_en AS p_en
    FROM prices p JOIN markets m ON m.id = p.market_id JOIN products pr ON pr.id = p.product_id JOIN users u ON u.id = p.reporter_id
    ORDER BY p.date DESC, p.created_at DESC LIMIT 40`;

  const labels = {
    nameTj: t('admin.nameTj'),
    nameRu: t('admin.nameRu'),
    nameEn: t('admin.nameEn'),
    unit: t('admin.unit'),
    sortOrder: t('admin.sortOrder'),
    active: t('admin.activeLabel'),
  };
  const units = PRODUCT_UNITS.map((u) => ({ value: u, label: t(productUnitKey(u)) }));

  return (
    <div className="mx-auto w-full max-w-3xl py-4">
      <OrnateHeading as="h1">{t('admin.prices')}</OrnateHeading>

      {sp.error && (
        <p role="alert" className="mt-4 rounded-lg bg-anor-50 p-3 text-sm text-anor-700">{t('admin.formError')}</p>
      )}
      {sp.saved && (
        <p role="status" className="mt-4 rounded-lg bg-leaf-50 p-3 text-sm">{t('admin.savedOk')}</p>
      )}

      <div className="mt-4">
        <Link href="/reporter" className="inline-flex min-h-11 items-center rounded-lg bg-leaf-700 px-4 font-semibold text-white">{t('admin.pricesEntry')} →</Link>
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">{t('admin.recentPrices')}</h2>
        <div className="mt-3 overflow-x-auto rounded-2xl bg-white ring-1 ring-sand-200">
          <table className="w-full text-sm">
            <thead className="bg-sand-50 text-left">
              <tr>
                <th className="px-3 py-2">{t('admin.date')}</th>
                <th className="px-3 py-2">{t('admin.products')}</th>
                <th className="px-3 py-2">{t('admin.markets')}</th>
                <th className="px-3 py-2 text-right">{t('admin.price')}</th>
                <th className="px-3 py-2">{t('admin.reporter')}</th>
                <th className="px-3 py-2"><span className="sr-only">{t('admin.delete')}</span></th>
              </tr>
            </thead>
            <tbody>
              {recent.map((r) => (
                <tr key={r.id} className="border-t border-sand-100">
                  <td className="px-3 py-1.5 whitespace-nowrap">{formatDate(r.date, lang)}</td>
                  <td className="px-3 py-1.5">{localizedName({ name_tj: r.p_tj, name_ru: r.p_ru, name_en: r.p_en }, lang)}</td>
                  <td className="px-3 py-1.5">{localizedName({ name_tj: r.m_tj, name_ru: r.m_ru, name_en: r.m_en }, lang)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{formatAmount(r.price, lang)}</td>
                  <td className="px-3 py-1.5">{r.reporter}</td>
                  <td className="px-3 py-1.5">
                    <form action={adminDeletePriceAction}>
                      <input type="hidden" name="id" value={r.id} />
                      <ConfirmButton label={t('admin.delete')} confirm={t('admin.confirm')} danger />
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-8 space-y-3">
        <h2 className="text-lg font-semibold">{t('admin.markets')}</h2>
        {markets.map((m) => (
          <CatalogForm
            key={m.id}
            action={saveMarketAction}
            prefix="m"
            initial={m}
            places={places}
            labels={{ ...labels, submit: t('admin.saveItem') }}
          />
        ))}
        <CatalogForm action={saveMarketAction} prefix="m" places={places} labels={{ ...labels, submit: t('admin.addItem') }} />
      </section>

      <section className="mt-10 space-y-3">
        <h2 className="text-lg font-semibold">{t('admin.products')}</h2>
        {products.map((p) => (
          <CatalogForm
            key={p.id}
            action={saveProductAction}
            prefix="p"
            units={units}
            initial={p}
            labels={{ ...labels, submit: t('admin.saveItem') }}
          />
        ))}
        <CatalogForm
          action={saveProductAction}
          prefix="p"
          units={units}
          labels={{ ...labels, submit: t('admin.addItem') }}
        />
      </section>
    </div>
  );
}
