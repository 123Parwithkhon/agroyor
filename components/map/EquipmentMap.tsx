'use client';

import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, useState } from 'react';
import type { LatLng } from '@/lib/geo';

export type MapPoint = {
  id: number;
  at: LatLng;
  title: string;
  typeLabel: string;
  priceText: string;
  radiusKm: number;
  href: string;
};

export type MapMarket = { name: string; at: LatLng };

type Props = {
  points: MapPoint[];
  markets: MapMarket[];
  products: { id: number; name: string }[];
  /** Цена дня (готовый текст) по продукту и индексу рынка: prices[productId][i] */
  prices: Record<number, (string | null)[]>;
  labels: { priceOf: string; open: string; error: string; approx: string };
};

// Весь Таджикистан — если техники по фильтру нет; иначе карта подстраивается под найденную технику
const TAJIKISTAN_BOUNDS: [LatLng, LatLng] = [
  [36.65, 67.35],
  [41.05, 75.15],
];

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  // textContent, а не innerHTML: названия приходят из базы (защита от XSS)
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * Карта Согда (Leaflet + OpenStreetMap): точки техники с радиусом выезда и
 * пульсирующие маркеры рынков с ценой дня выбранного продукта.
 * Leaflet загружается только здесь (динамический импорт) — обычный каталог не тяжелеет.
 */
export default function EquipmentMap({ points, markets, products, prices, labels }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const priceNodes = useRef<HTMLSpanElement[]>([]);
  const [productId, setProductId] = useState(products[0]?.id ?? 0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let map: import('leaflet').Map | null = null;
    let cancelled = false;
    import('leaflet')
      .then((L) => {
        if (cancelled || !box.current) return;
        const bounds = points.length > 0 ? L.latLngBounds(points.map((p) => p.at)) : L.latLngBounds(TAJIKISTAN_BOUNDS);
        map = L.map(box.current, { scrollWheelZoom: false }).fitBounds(bounds, { padding: [32, 32], maxZoom: 11 });
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 18,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(map);

        for (const p of points) {
          // Радиус выезда — полупрозрачный круг, точка — сама техника
          L.circle(p.at, { radius: p.radiusKm * 1000, color: '#2e7d23', weight: 1, opacity: 0.4, fillOpacity: 0.06 }).addTo(map);
          const popup = el('div', 'text-sm');
          popup.append(el('b', 'block text-forest-900', p.title), el('span', 'block text-stone-600', p.typeLabel));
          popup.append(el('span', 'block font-semibold text-leaf-800', p.priceText));
          const link = el('a', 'mt-1 inline-block font-semibold underline', labels.open);
          link.href = p.href;
          popup.append(link);
          L.circleMarker(p.at, { radius: 8, color: '#fff', weight: 2, fillColor: '#2e7d23', fillOpacity: 1 })
            .bindPopup(popup)
            .addTo(map);
        }

        priceNodes.current = [];
        markets.forEach((m, i) => {
          const root = el('div', 'ay-market');
          const label = el('div', 'ay-market-label', m.name);
          const price = el('span', 'ay-market-price', prices[products[0]?.id ?? 0]?.[i] ?? '');
          label.append(price);
          root.append(label, el('div', 'ay-market-dot'));
          priceNodes.current[i] = price;
          L.marker(m.at, {
            icon: L.divIcon({ html: root, className: '', iconSize: [0, 0] }),
            keyboard: false,
            interactive: false,
          }).addTo(map!);
        });
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      map?.remove();
    };
    // Карта строится один раз на набор точек; цена на маркерах обновляется отдельно ниже
  }, [points, markets, prices, products, labels.open]);

  // Смена продукта — меняем только текст цены на маркерах рынков, карту не пересоздаём
  useEffect(() => {
    priceNodes.current.forEach((node, i) => {
      node.textContent = prices[productId]?.[i] ?? '—';
    });
  }, [productId, prices]);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="map-product" className="text-sm font-medium">{labels.priceOf}</label>
        <select
          id="map-product"
          value={productId}
          onChange={(e) => setProductId(Number(e.target.value))}
          className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 text-base"
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>
      {failed ? (
        <p role="alert" className="rounded-xl border border-sand-200 bg-white p-5 text-center text-stone-600">{labels.error}</p>
      ) : (
        <div ref={box} className="isolate h-[60vh] min-h-80 w-full overflow-hidden rounded-xl border border-sand-200 sm:h-[65vh]" />
      )}
      <p className="text-xs text-stone-600">{labels.approx}</p>
    </div>
  );
}
