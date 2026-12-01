import { DateField } from '@/components/DateField';
import Link from 'next/link';
import { DownloadIcon } from '@/components/icons';
import { OrnateHeading } from '@/components/ornaments';
import { PriceTable } from '@/components/PriceTable';
import MarginCalculator from '@/components/prices/MarginCalculator';
import { SmartHints } from '@/components/prices/SmartHints';
import { getCurrentUser } from '@/lib/auth-guards';
import { todayInDushanbe } from '@/lib/format';
import { localizedName } from '@/lib/i18n';
import { getT, pageMetadata } from '@/lib/i18n-server';
import { isIsoDate } from '@/lib/prices-rules';
import { isSeason, isSeasonalProduct, seasonOf, seasonTitleKey, SEASONS } from '@/lib/season';
import { getCheapestTransportPerDay, getPriceBoard, getWeekTrend } from '@/lib/queries/prices';
import { getUserDistrict } from '@/lib/queries/user';
import { isRegion, placeOptions, regionName, regionOf, REGIONS, type RegionCode } from '@/lib/districts';
import { marketPoint } from '@/lib/geo';
import { ProductPhotoCredits } from '@/components/prices/ProductPhotoCredits';

export const generateMetadata = () => pageMetadata('prc.pageTitle');

type Props = { searchParams: Promise<{ date?: string; season?: string; region?: string }> };

// Цены рынков на выбранную дату: таблица с мини-графиками за неделю, умная подсказка,
// калькулятор «где выгоднее продать». Выбор даты — обычная GET-форма (работает без JS).
export default async function PricesPage({ searchParams }: Props) {
  const sp = await searchParams;
  const today = todayInDushanbe();
  const date = isIsoDate(sp.date) && sp.date <= today ? sp.date : today;
  const { lang, t } = await getT();

  // Последовательно, а не Promise.all: локальная PGlite работает через одно соединение
  const board = await getPriceBoard(date);
  const trend = board.date ? await getWeekTrend(board.date) : {};
  const rent = (await getCheapestTransportPerDay()) ?? 150;
  // Агро-календарь: сезонные продукты (текущего периода или выбранного на главной) подсвечены
  const season = isSeason(sp.season) ? sp.season : seasonOf(today);
  const seasonal = new Set(board.rows.filter((r) => isSeasonalProduct(season, r.product.name_en)).map((r) => r.product.id));
  const user = await getCurrentUser();
  const district = user ? await getUserDistrict(user.id) : null;

  // Рынков по стране десятки: в таблице — рынки одного региона (по умолчанию — регион пользователя, иначе Согд).
  // Калькулятор ниже получает все рынки и сам берёт ближайшие к месту, откуда везут.
  const regionsWithData = REGIONS.map((r) => r.code).filter((code) => board.markets.some((m) => regionOf(m.district ?? '') === code));
  const preferred: RegionCode = isRegion(sp.region) ? sp.region : ((district && regionOf(district)) || 'sughd');
  const region = regionsWithData.includes(preferred) ? preferred : (regionsWithData[0] ?? preferred);
  const regionMarkets = board.markets.filter((m) => regionOf(m.district ?? '') === region);
  const tableBoard = regionMarkets.length ? { ...board, markets: regionMarkets } : board;
  const query = (extra: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ date: sp.date, season: sp.season, region: sp.region, ...extra })) if (v) q.set(k, v);
    const str = q.toString();
    return str ? `/prices?${str}` : '/prices';
  };

  const transportHref = `/equipment?work=transport${district ? `&district=${district}` : ''}`;
  const priceMap: Record<number, Record<number, number | null>> = {};
  for (const row of board.rows) {
    priceMap[row.product.id] = Object.fromEntries(Object.entries(row.cells).map(([m, c]) => [m, c.price]));
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <OrnateHeading as="h1">{t('prc.pageTitle')}</OrnateHeading>
        <div className="flex flex-wrap gap-2">
          <a
            href={`/api/prices.xlsx?from=${board.date ?? date}&to=${board.date ?? date}`}
            className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 font-medium text-leaf-800"
          >
            <DownloadIcon className="size-5" />
            {t('prc.xlsx')}
          </a>
          {(user?.roles.includes('reporter') || user?.roles.includes('admin')) && (
            <Link href="/reporter" className="inline-flex min-h-11 items-center rounded-lg bg-leaf-700 px-3 font-semibold text-white">
              {t('prc.reporterLink')}
            </Link>
          )}
        </div>
      </div>

      <form className="flex flex-wrap items-end gap-2" role="search">
        {/* Регион и сезон сохраняются при смене даты */}
        {sp.region && <input type="hidden" name="region" value={region} />}
        {sp.season && <input type="hidden" name="season" value={season} />}
        <div className="space-y-1">
          <label htmlFor="p-date" className="block text-sm font-medium">{t('prc.date')}</label>
          <DateField
            id="p-date"
            name="date"
            max={today}
            defaultValue={date}
            lang={lang}
            className="min-h-11 min-w-48 rounded-lg border border-stone-300 bg-white px-3 text-base"
          />
        </div>
        <button type="submit" className="min-h-11 rounded-lg bg-leaf-700 px-4 font-semibold text-white hover:bg-leaf-800">
          {t('prc.show')}
        </button>
      </form>

      {board.date && board.date !== date && (
        <p className="text-sm text-stone-600">{t('prc.noData')}</p>
      )}
      <div>
        {seasonal.size > 0 && (
          <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full bg-wheat-300 px-2 py-0.5 text-xs font-bold text-forest-900">{t('season.badge')}</span>
            <span className="text-stone-700">{t('season.pricesHint')}: <b>{t(seasonTitleKey(season))}</b></span>
            <span className="flex flex-wrap gap-1">
              {SEASONS.filter((s) => s !== season).map((s) => (
                <Link key={s} href={query({ season: s })}
                  className="rounded-full px-2 py-0.5 text-xs text-leaf-700 ring-1 ring-sand-300 hover:bg-leaf-50">
                  {t(seasonTitleKey(s))}
                </Link>
              ))}
            </span>
          </div>
        )}
        {regionsWithData.length > 1 && (
          <nav aria-label={t('place.region')} className="mb-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-medium text-stone-700">{t('place.region')}:</span>
            {regionsWithData.map((code) => (
              <Link
                key={code}
                href={query({ region: code })}
                aria-current={code === region ? 'page' : undefined}
                className={`inline-flex min-h-9 items-center rounded-full px-3 ring-1 ${
                  code === region ? 'bg-leaf-700 font-semibold text-white ring-leaf-700' : 'text-leaf-800 ring-sand-300 hover:bg-leaf-50'
                }`}
              >
                {regionName(code, lang)}
              </Link>
            ))}
          </nav>
        )}
        <PriceTable board={tableBoard} lang={lang} t={t} trend={trend} highlight={seasonal} />
        {board.rows.length > 0 && <p className="mt-2 text-sm text-stone-600">{t('prc.chartsHint')}</p>}
      </div>

      <SmartHints board={board} lang={lang} t={t} district={district} />

      {board.rows.length > 0 && (
        <MarginCalculator
          lang={lang}
          products={board.rows.map((r) => ({ id: r.product.id, name: localizedName(r.product, lang) }))}
          markets={board.markets.map((m) => ({ id: m.id, name: localizedName(m, lang), at: marketPoint([m.name_tj, m.name_ru, m.name_en], m.district) }))}
          places={placeOptions(lang)}
          defaultFrom={district ?? 'isfara'}
          prices={priceMap}
          defaultRent={rent}
          transportHref={transportHref}
          labels={{
            title: t('margin.title'), intro: t('margin.intro'), product: t('margin.product'), qty: t('margin.qty'),
            home: t('margin.home'), rent: t('margin.rent'), fuel: t('margin.fuel'), market: t('margin.market'),
            revenue: t('margin.revenue'), transport: t('margin.transport'), net: t('margin.net'), gain: t('margin.gain'),
            homeTag: t('margin.homeTag'), best: t('margin.best'), bestText: t('margin.bestText'),
            stayHome: t('margin.stayHome'), findTrailer: t('margin.findTrailer'), noPrice: t('margin.noPrice'),
            enterQty: t('margin.enterQty'), km: t('margin.km'), fuelNote: t('margin.fuelNote'),
          }}
        />
      )}
      <ProductPhotoCredits title={t('prc.photoCredits')} />
    </div>
  );
}
