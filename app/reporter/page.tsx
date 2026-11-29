import Link from 'next/link';
import { OrnateHeading } from '@/components/ornaments';
import PriceEntryForm from '@/components/reporter/PriceEntryForm';
import { requireRole } from '@/lib/auth-guards';
import { productUnitKey } from '@/lib/equipment';
import { getT, pageMetadata } from '@/lib/i18n-server';
import { formatDate, todayInDushanbe } from '@/lib/format';
import { pickName, shiftDate } from '@/lib/prices-rules';
import { getEnteredPrices, getPreviousPrices, listMarkets, listProducts } from '@/lib/queries/prices-manage';
import { RegionDistrictSelect } from '@/components/RegionDistrictSelect';
import { getCurrentUser } from '@/lib/auth-guards';
import { districtName, placeOptions, REGIONS, regionOf } from '@/lib/districts';
import { fill } from '@/lib/fill';
import { placeLabels } from '@/lib/place-labels';
import { getUserDistrict } from '@/lib/queries/user';
import { addMarketAction, savePricesAction } from './actions';

export const generateMetadata = () => pageMetadata('page.reporter');

export default async function ReporterPage({
  searchParams,
}: {
  searchParams: Promise<{ market?: string; saved?: string; d?: string; add?: string }>;
}) {
  await requireRole('reporter', '/reporter');
  const sp = await searchParams;
  const { t, lang } = await getT();
  const today = todayInDushanbe();
  const dayKey = sp.d === 'yesterday' ? 'yesterday' : 'today';
  const date = dayKey === 'yesterday' ? shiftDate(today, -1) : today;

  const markets = await listMarkets(true);
  const market = markets.find((m) => m.id === sp.market);

  if (!market) {
    // Рынки по регионам (порядок — как в справочнике), регион репортёра — первым и раскрытым
    const user = await getCurrentUser();
    const home = user ? await getUserDistrict(user.id).catch(() => null) : null;
    const homeRegion = (home ? regionOf(home) : null) ?? 'sughd';
    const groups = [...REGIONS.map((r) => r.code as string | null), null]
      .sort((a, b) => Number(b === homeRegion) - Number(a === homeRegion))
      .map((code) => ({
        code,
        title: code ? (REGIONS.find((r) => r.code === code)?.[lang] ?? code) : t('prc.noDistrict'),
        items: markets.filter((m) => (m.district ? regionOf(m.district) : null) === code),
      }))
      .filter((g) => g.items.length > 0);
    const control = 'min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-base';

    return (
      <div className="mx-auto w-full max-w-md">
        <OrnateHeading>{t('prc.reporterTitle')}</OrnateHeading>
        <p className="mt-4 font-medium">{t('prc.chooseMarket')}</p>
        {markets.length === 0 ? (
          <p className="mt-3 text-sm">{t('prc.noMarkets')}</p>
        ) : (
          <div className="mt-3 space-y-3">
            {groups.map((g) => (
              <details key={g.code ?? 'none'} open={g.code === homeRegion} className="group rounded-xl bg-white ring-1 ring-sand-200">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 font-bold text-forest-900">
                  <span>{g.title}</span>
                  <span className="shrink-0 text-sm font-medium text-stone-500">
                    {fill(t('prc.marketsIn'), { n: g.items.length })}
                    <span className="ms-2 inline-block transition group-open:rotate-180" aria-hidden="true">▾</span>
                  </span>
                </summary>
                <ul className="space-y-2 px-3 pb-3">
                  {g.items.map((m) => {
                    const name = pickName(m, lang);
                    const where = [m.district ? districtName(m.district, lang) : '', m.locality].filter((x) => x && x !== name).join(', ');
                    return (
                      <li key={m.id}>
                        <Link
                          href={`/reporter?market=${encodeURIComponent(m.id)}`}
                          className="flex min-h-12 w-full flex-col justify-center rounded-lg border border-leaf-700 px-4 py-2 font-semibold text-leaf-700 hover:bg-leaf-50"
                        >
                          {name}
                          {where && <span className="text-sm font-normal text-stone-600">{where}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </details>
            ))}
          </div>
        )}

        {/* Базар кишлака или района, которого нет в списке, — репортёр добавляет сам */}
        <form id="add-market" action={addMarketAction} className="mt-8 space-y-3 rounded-xl border border-dashed border-sand-300 bg-sand-50 p-4">
          <h2 className="font-bold text-forest-900">{t('prc.addMarketTitle')}</h2>
          <p className="text-sm text-stone-600">{t('prc.addMarketText')}</p>
          {sp.add === 'error' && <p className="text-sm font-medium text-anor-700" role="alert">{t('prc.marketAddError')}</p>}
          <div className="space-y-1">
            <label htmlFor="m-name" className="block text-sm font-medium">{t('prc.marketName')}</label>
            <input id="m-name" name="name" required maxLength={80} className={control} />
          </div>
          <RegionDistrictSelect
            options={placeOptions(lang)}
            labels={placeLabels(t)}
            defaultRegion={homeRegion}
            defaultDistrict={home ?? undefined}
            required
            idPrefix="m-place"
          />
          <div className="space-y-1">
            <label htmlFor="m-locality" className="block text-sm font-medium">{t('place.locality')}</label>
            <input id="m-locality" name="locality" maxLength={100} className={control} />
            <p className="text-xs text-stone-500">{t('place.localityHint')}</p>
          </div>
          <button type="submit" className="min-h-11 w-full rounded-lg bg-leaf-700 px-4 font-semibold text-white hover:bg-leaf-800">
            {t('prc.addMarket')}
          </button>
        </form>
      </div>
    );
  }

  const products = await listProducts(true);
  const entered = await getEnteredPrices(market.id, date);
  // Последняя цена этого рынка до выбранного дня — подсказка репортёру
  const last = Object.fromEntries(
    (await getPreviousPrices(date)).filter((p) => p.market_id === market.id).map((p) => [p.product_id, p.price]),
  );

  const base = `/reporter?market=${encodeURIComponent(market.id)}`;
  const tab = (active: boolean) =>
    `inline-flex min-h-11 flex-1 items-center justify-center rounded-lg border px-3 text-sm font-medium ${
      active ? 'border-leaf-700 bg-leaf-700 text-white' : 'border-stone-300 bg-white'
    }`;

  return (
    <div className="mx-auto w-full max-w-md">
      <OrnateHeading>{pickName(market, lang)}</OrnateHeading>
      <p className="mt-2 text-sm">
        <Link href="/reporter" className="underline">{t('prc.change')}</Link>
      </p>
      {sp.add === 'exists' && <p className="mt-2 rounded-lg bg-wheat-50 px-3 py-2 text-sm text-wheat-700">{t('prc.marketExists')}</p>}

      <div className="mt-4 flex gap-2" role="group" aria-label={t('prc.date')}>
        <Link href={`${base}&d=today`} className={tab(dayKey === 'today')} aria-current={dayKey === 'today' ? 'page' : undefined}>
          {t('prc.today')}
        </Link>
        <Link href={`${base}&d=yesterday`} className={tab(dayKey === 'yesterday')} aria-current={dayKey === 'yesterday' ? 'page' : undefined}>
          {t('prc.yesterday')}
        </Link>
      </div>
      <p className="mt-2 text-sm">
        {t('prc.date')}: <strong>{formatDate(date, lang)}</strong>
      </p>

      {sp.saved === '1' && (
        <div role="status" className="mt-4 rounded-lg bg-leaf-50 p-3 text-sm">
          <p className="font-semibold text-leaf-800">{t('prc.saved')}</p>
          {/* На питче: сохранили с телефона — сразу показываем на сайте и в выгрузке */}
          <div className="mt-2 flex flex-wrap gap-2">
            <Link href="/prices" className="inline-flex min-h-11 items-center rounded-lg bg-leaf-700 px-3 font-semibold text-white">
              {t('rep.viewSite')}
            </Link>
            <a href={`/api/prices.xlsx?from=${date}&to=${date}&market=${encodeURIComponent(market.id)}`}
              className="inline-flex min-h-11 items-center rounded-lg border border-leaf-700 px-3 font-semibold text-leaf-800">
              {t('prc.xlsx')}
            </a>
          </div>
        </div>
      )}
      <div className="mt-6">
        <PriceEntryForm
          key={`${market.id}-${dayKey}`}
          action={savePricesAction.bind(null, market.id, dayKey)}
          msgs={{
            'err.pricesInvalid': t('err.pricesInvalid'),
            'err.pricesEmpty': t('err.pricesEmpty'),
            'err.generic': t('err.generic'),
          }}
          items={products.map((p) => ({
            id: p.id,
            name: pickName(p, lang),
            unit: t(productUnitKey(p.unit)),
            value: entered[p.id] !== undefined ? String(entered[p.id]).replace('.', ',') : '',
            last: last[p.id] ?? null,
          }))}
          labels={{
            hint: t('prc.hint'), save: t('prc.save'), last: t('rep.last'), fillLast: t('rep.fillLast'),
            quick: t('rep.quick'), check: t('rep.check'),
          }}
        />
      </div>
    </div>
  );
}