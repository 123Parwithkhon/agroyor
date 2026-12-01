'use client';

import Link from 'next/link';
import { useState } from 'react';
import { GirihStar } from '@/components/ornaments';
import type { PlaceOptions } from '@/lib/districts';
import { fill } from '@/lib/fill';
import { formatMoney } from '@/lib/format';
import { DISTRICT_CENTERS, distanceKm, type LatLng } from '@/lib/geo';
import type { Lang } from '@/lib/i18n';
import { DIESEL_TJS_PER_L, FUEL_L_PER_KM } from '@/lib/impact';
import { compareMarkets, LOCAL_KM, nearestMarkets, parseAmount, ROAD_FACTOR, tripCost } from '@/lib/margin';

type Option = { id: number; name: string };

type Props = {
  lang: Lang;
  products: Option[];
  /** Все рынки страны с ценами на дату таблицы и их точка на карте (null — неизвестна) */
  markets: (Option & { at: LatLng | null })[];
  /** Цены на дату таблицы: prices[productId][marketId] */
  prices: Record<number, Record<number, number | null>>;
  /** Все регионы и города/районы страны — откуда везут урожай */
  places: PlaceOptions;
  /** Район по умолчанию (из профиля) */
  defaultFrom: string;
  /** Аренда прицепа за день по умолчанию — самая дешёвая из каталога */
  defaultRent: number;
  /** Ссылка «Найти прицеп» (каталог с фильтром перевозки и районом пользователя) */
  transportHref: string;
  labels: {
    title: string; intro: string; product: string; qty: string; home: string; rent: string; fuel: string;
    market: string; revenue: string; transport: string; net: string; gain: string; homeTag: string;
    best: string; bestText: string; stayHome: string; findTrailer: string; noPrice: string; enterQty: string;
    km: string; fuelNote: string;
  };
};

const control = 'min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-base';

/**
 * «Где выгоднее продать урожай?»: откуда везёте (любой город или район страны) → дорога до каждого
 * рынка по расстоянию (аренда прицепа + погрузка + солярка туда и обратно) → что останется на руках.
 * Сравниваются NEAREST_MARKETS ближайших рынков с ценой на продукт; «свой» рынок — самый близкий из них.
 */
export default function MarginCalculator({ lang, products, markets, prices, places, defaultFrom, defaultRent, transportHref, labels }: Props) {
  const [productId, setProductId] = useState(products[0]?.id ?? 0);
  const [from, setFrom] = useState(places.districts.some((d) => d.code === defaultFrom) ? defaultFrom : places.districts[0]?.code ?? '');
  const [qtyRaw, setQtyRaw] = useState('2000');
  const [rentRaw, setRentRaw] = useState(String(defaultRent));
  const [otherRaw, setOtherRaw] = useState('100');

  const qty = parseAmount(qtyRaw);
  const rent = parseAmount(rentRaw) ?? 0;
  const other = parseAmount(otherRaw) ?? 0;
  const productPrices = prices[productId] ?? {};
  const origin = DISTRICT_CENTERS[from as keyof typeof DISTRICT_CENTERS] ?? null;

  // Расстояние по дороге до каждого рынка с ценой на этот продукт; сравниваем только ближайшие
  const withPrice = nearestMarkets(
    markets
      .filter((m) => (productPrices[m.id] ?? null) !== null)
      .map((m) => ({ ...m, km: origin && m.at ? Math.round(distanceKm(origin, m.at) * ROAD_FACTOR) : null })),
  );
  const nearest = withPrice.reduce<(typeof withPrice)[number] | null>(
    (best, m) => (m.km !== null && (best === null || best.km === null || m.km < best.km) ? m : best),
    null,
  );
  const homeId = nearest?.id ?? withPrice[0]?.id ?? 0;
  const kmOf = new Map(withPrice.map((m) => [m.id, m.km]));

  const rows =
    qty && qty > 0
      ? compareMarkets({
          qty,
          homeMarketId: homeId,
          rent,
          fuel: other,
          prices: withPrice.map((m) => ({
            marketId: m.id,
            price: productPrices[m.id] ?? null,
            // Неизвестна точка рынка — считаем как раньше: аренда + расходы за рейс
            transport: m.km === null ? (m.id === homeId ? 0 : rent + other) : tripCost(m.km, rent, other),
          })),
        })
      : [];
  const nameOf = (id: number) => markets.find((m) => m.id === id)?.name ?? '';
  const best = rows[0];
  const money = (n: number) => formatMoney(n, lang);
  const signed = (n: number) => (n > 0 ? `+${money(n)}` : n < 0 ? `−${money(-n)}` : money(0));
  const num = (n: number) => (lang === 'en' ? String(n) : String(n).replace('.', ','));

  return (
    <section className="rounded-xl border border-sand-200 bg-white p-4 shadow-sm sm:p-5" aria-labelledby="margin-title">
      <h2 id="margin-title" className="flex items-center gap-2 text-xl font-bold text-forest-900">
        <GirihStar className="size-5 shrink-0 text-anor-600" />
        {labels.title}
      </h2>
      <p className="mt-1 text-sm text-stone-600">{labels.intro}</p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1">
          <label htmlFor="m-product" className="block text-sm font-medium">{labels.product}</label>
          <select id="m-product" value={productId} onChange={(e) => setProductId(Number(e.target.value))} className={control}>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="m-qty" className="block text-sm font-medium">{labels.qty}</label>
          <input id="m-qty" inputMode="decimal" value={qtyRaw} onChange={(e) => setQtyRaw(e.target.value)} className={control} />
        </div>
        <div className="space-y-1">
          <label htmlFor="m-from" className="block text-sm font-medium">{labels.home}</label>
          {/* Все регионы страны: города и районы сгруппированы по регионам */}
          <select id="m-from" value={from} onChange={(e) => setFrom(e.target.value)} className={control}>
            {places.regions.map((r) => (
              <optgroup key={r.code} label={r.label}>
                {places.districts
                  .filter((d) => d.region === r.code)
                  .map((d) => <option key={d.code} value={d.code}>{d.label}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="m-rent" className="block text-sm font-medium">{labels.rent}</label>
          <input id="m-rent" inputMode="decimal" value={rentRaw} onChange={(e) => setRentRaw(e.target.value)} className={control} />
        </div>
        <div className="space-y-1">
          <label htmlFor="m-fuel" className="block text-sm font-medium">{labels.fuel}</label>
          <input id="m-fuel" inputMode="decimal" value={otherRaw} onChange={(e) => setOtherRaw(e.target.value)} className={control} />
        </div>
        <p className="self-end text-xs leading-relaxed text-stone-500 sm:col-span-2 lg:col-span-1">
          {fill(labels.fuelNote, { fuel: num(FUEL_L_PER_KM), diesel: DIESEL_TJS_PER_L, local: LOCAL_KM })}
        </p>
      </div>

      <div className="mt-4" aria-live="polite">
        {!qty ? (
          <p className="text-stone-600">{labels.enterQty}</p>
        ) : rows.length === 0 ? (
          <p className="text-stone-600">{labels.noPrice}</p>
        ) : (
          <>
            {best && (
              <p className={`rounded-lg p-3 font-semibold ${best.home ? 'bg-sand-100 text-stone-800' : 'bg-leaf-50 text-leaf-800'}`}>
                {best.home || best.gain === null || best.gain <= 0
                  ? labels.stayHome
                  : fill(labels.bestText, { market: nameOf(best.marketId), gain: money(best.gain) })}
              </p>
            )}
            {/* Карточки вместо широкой таблицы — читаются на экране 320px */}
            <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map((r, i) => {
                const km = kmOf.get(r.marketId) ?? null;
                return (
                  <li
                    key={r.marketId}
                    className={`rounded-lg border p-3 text-sm ${i === 0 ? 'border-leaf-700 ring-1 ring-leaf-700' : 'border-sand-200'}`}
                  >
                    <p className="flex flex-wrap items-center justify-between gap-1 font-semibold text-forest-900">
                      <span>
                        {nameOf(r.marketId)}
                        {r.home && <span className="ms-1 text-xs font-normal text-stone-500">({labels.homeTag})</span>}
                      </span>
                      {i === 0 && <span className="rounded-full bg-leaf-700 px-2 py-0.5 text-xs text-white">{labels.best}</span>}
                    </p>
                    {km !== null && <p className="text-xs text-stone-500">{fill(labels.km, { km })}</p>}
                    <dl className="mt-2 grid grid-cols-2 gap-y-1 tabular-nums">
                      <dt className="text-stone-600">{labels.revenue}</dt>
                      <dd className="text-end">{money(r.revenue)}</dd>
                      <dt className="text-stone-600">{labels.transport}</dt>
                      <dd className="text-end">{r.transport ? `−${money(r.transport)}` : '—'}</dd>
                      <dt className="font-semibold">{labels.net}</dt>
                      <dd className="text-end font-semibold">{money(r.net)}</dd>
                      {r.gain !== null && !r.home && (
                        <>
                          <dt className="text-stone-600">{labels.gain}</dt>
                          <dd className={`text-end font-semibold ${r.gain > 0 ? 'text-leaf-800' : 'text-anor-700'}`}>{signed(r.gain)}</dd>
                        </>
                      )}
                    </dl>
                  </li>
                );
              })}
            </ul>
            <Link href={transportHref} className="mt-3 inline-flex min-h-11 items-center font-semibold text-leaf-700 underline">
              {labels.findTrailer}
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
