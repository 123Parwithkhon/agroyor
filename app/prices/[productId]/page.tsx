import { productPhoto } from '@/lib/product-photos';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeftIcon } from '@/components/icons';
import { OrnateHeading } from '@/components/ornaments';
import Delta from '@/components/prices/Delta';
import PriceChart, { type ChartSeries } from '@/components/prices/PriceChart';
import { productUnitKey } from '@/lib/equipment';
import { formatDate, formatDateShort, formatMoney, todayInDushanbe } from '@/lib/format';
import { getT } from '@/lib/i18n-server';
import { pickName, shiftDate } from '@/lib/prices-rules';
import { getHistory, getProduct, listMarkets } from '@/lib/queries/prices-manage';

// Линии рынков различаются и цветом, и штрихом (для дальтоников и печати)
const COLORS = ['#1e3a8a', '#0f766e', '#b0183f', '#a16207'];
const DASHES = ['0', '6 3', '2 3', '10 3 2 3'];

type Props = {
  params: Promise<{ productId: string }>;
  searchParams: Promise<{ days?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).productId);
  const { lang, t } = await getT();
  return { title: product ? pickName(product, lang) : t('notFound.title') };
}

export default async function ProductPricesPage({ params, searchParams }: Props) {
  const { productId } = await params;
  const sp = await searchParams;
  const days = sp.days === '7' ? 7 : 30;
  const { t, lang } = await getT();

  const product = await getProduct(productId);
  if (!product) notFound();

  const from = shiftDate(todayInDushanbe(), -(days - 1));
  const allMarkets = await listMarkets(true);
  const history = await getHistory(product.id, from);
  // На графике — только рынки, по которым есть цены за период
  const withHistory = new Set(history.map((r) => r.market_id));
  const markets = withHistory.size ? allMarkets.filter((m) => withHistory.has(m.id)) : allMarkets;

  const keyOf = new Map(markets.map((m, i) => [m.id, `m${i}`]));
  const series: ChartSeries[] = markets.map((m, i) => ({
    key: `m${i}`,
    name: pickName(m, lang),
    color: COLORS[i % COLORS.length] ?? '#1e3a8a',
    dash: DASHES[i % DASHES.length] ?? '0',
  }));

  // История упорядочена по дате: строка графика на каждый день, последняя и предпоследняя цена по рынку
  const byDate = new Map<string, Record<string, string | number>>();
  const latest = new Map<string, { date: string; price: number }>();
  const prev = new Map<string, number>();
  for (const r of history) {
    const k = keyOf.get(r.market_id);
    if (!k) continue;
    const row = byDate.get(r.price_date) ?? { label: formatDateShort(r.price_date, lang) };
    row[k] = r.price;
    byDate.set(r.price_date, row);
    const old = latest.get(r.market_id);
    if (old) prev.set(r.market_id, old.price);
    latest.set(r.market_id, { date: r.price_date, price: r.price });
  }
  const data = [...byDate.values()];

  const deltaLabels = { up: t('prc.up'), down: t('prc.down'), same: t('prc.same') };
  const name = pickName(product, lang);
  const photo = productPhoto(product.name_en);
  const tab = (active: boolean) =>
    `inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-medium ${
      active ? 'border-leaf-700 bg-leaf-700 text-white' : 'border-stone-300 bg-white'
    }`;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Link href="/prices" className="inline-flex min-h-11 items-center gap-1 self-start font-semibold text-leaf-700">
        <ArrowLeftIcon className="size-5" />
        {t('prc.back')}
      </Link>
      <div className="flex items-center gap-4">
        {photo && (
          <figure className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element -- статичный файл 400 px */}
            <img src={photo.src} alt={name} width={112} height={112} className="size-24 rounded-2xl object-cover ring-1 ring-sand-200 sm:size-28" />
            <figcaption className="mt-1 max-w-28 truncate text-[10px] text-stone-500">
              <a href={photo.source} className="underline" rel="noopener noreferrer" target="_blank">{photo.author}</a>, {photo.license}
            </figcaption>
          </figure>
        )}
        <div>
          <OrnateHeading as="h1">{name}</OrnateHeading>
          <p className="mt-1 text-sm text-stone-600">
            {t('prices.currency')} · 1 {t(productUnitKey(product.unit))}
          </p>
        </div>
      </div>

      <div className="flex gap-2">
        <Link href={`/prices/${product.id}?days=7`} className={tab(days === 7)} aria-current={days === 7 ? 'page' : undefined}>
          {t('prc.days7')}
        </Link>
        <Link href={`/prices/${product.id}?days=30`} className={tab(days === 30)} aria-current={days === 30 ? 'page' : undefined}>
          {t('prc.days30')}
        </Link>
      </div>

      <h2 className="text-lg font-semibold text-forest-900">{t('prc.chartTitle')}</h2>
      {data.length === 0 ? (
        <p className="rounded-xl border border-sand-200 bg-white p-5 text-center text-stone-600">{t('prc.noHistory')}</p>
      ) : (
        <div className="rounded-xl border border-sand-200 bg-white p-2">
          <PriceChart data={data} series={series} ariaLabel={`${t('prc.chartTitle')}: ${name}`} />
        </div>
      )}

      {latest.size > 0 && (
        <section>
          <h2 className="text-lg font-semibold text-forest-900">{t('prc.latest')}</h2>
          <ul className="mt-3 space-y-2">
            {markets.map((m) => {
              const l = latest.get(m.id);
              if (!l) return null;
              const old = prev.get(m.id);
              return (
                <li key={m.id} className="flex justify-between gap-3 rounded-lg border border-sand-200 bg-white p-3 text-sm">
                  <span className="font-medium">{pickName(m, lang)}</span>
                  <span className="text-right tabular-nums">
                    <strong>{formatMoney(l.price, lang)}</strong> · {formatDate(l.date, lang)}
                    <Delta delta={old === undefined ? null : l.price - old} labels={deltaLabels} lang={lang} />
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
