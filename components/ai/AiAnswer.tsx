'use client';

import Link from 'next/link';
import { useState } from 'react';
import { EquipmentArt } from '@/components/EquipmentArt';
import Icon from '@/components/landing/Icon';
import type { AiLabels } from '@/lib/ai/labels';
import type { AiResponse, AiSource, AiWeatherDay } from '@/lib/ai/types';
import { districtName } from '@/lib/districts';
import { fill } from '@/lib/fill';
import { formatDate, formatDateShort, formatDecimal, formatMoney, WEEKDAYS_SHORT, weekdayIndex } from '@/lib/format';
import type { Lang } from '@/lib/i18n';

type Props = {
  result: AiResponse;
  labels: AiLabels;
  lang: Lang;
  /** Сервер не ответил — ответ собран в браузере */
  failed: boolean;
  /** Кнопка «Перенести в форму» (в статической демо-версии форм нет) */
  canApply: boolean;
  /** Ответ сейчас читается вслух */
  speaking: boolean;
  /** Есть чем озвучить (голос браузера или сервер) */
  canSpeak: boolean;
  onSpeak: () => void;
  onAgain: () => void;
};

const SOURCE_TONE: Record<AiSource, string> = {
  gemini: 'bg-leaf-50 text-leaf-800 ring-leaf-600/30',
  groq: 'bg-leaf-50 text-leaf-800 ring-leaf-600/30',
  local: 'bg-wheat-50 text-wheat-700 ring-wheat-500/40',
  demo: 'bg-sky-50 text-sky-700 ring-sky-500/30',
};
const CONF_TONE = { high: 'bg-anor-600 text-white', medium: 'bg-wheat-400 text-forest-900', low: 'bg-sand-200 text-stone-700' };
const LEVEL_TONE = { ok: 'border-leaf-600 bg-leaf-50', warn: 'border-wheat-500 bg-wheat-50', bad: 'border-anor-600 bg-anor-50' };
const TREND = { up: { s: '▲', c: 'text-leaf-700' }, down: { s: '▼', c: 'text-anor-600' }, same: { s: '=', c: 'text-stone-500' } };
const card = 'mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-sand-200 sm:p-5';
const h3 = 'flex items-center gap-2 text-base font-bold text-forest-900';

const shortDate = (iso: string, lang: Lang) => formatDateShort(iso, lang);

const weekday = (iso: string, lang: Lang) => WEEKDAYS_SHORT[lang][weekdayIndex(iso)] ?? '';

/** Структурированный ответ AgroYor AI: текст, диагноз, шаги, погода, цены, техника, объявление. */
export function AiAnswer({ result: r, labels, lang, failed, canApply, speaking, canSpeak, onSpeak, onAgain }: Props) {
  const [descLang, setDescLang] = useState<Lang>(lang);
  const [copied, setCopied] = useState(false);

  return (
    <section className="mt-5" aria-live="polite">
      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-sand-200 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-forest-900">{r.title}</h2>
          <span className="flex flex-wrap items-center gap-2">
          {canSpeak && (
            <button
              type="button"
              onClick={onSpeak}
              aria-pressed={speaking}
              data-testid="ai-listen"
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ring-1 transition ${
                speaking ? 'bg-forest-900 text-wheat-300 ring-forest-900' : 'bg-white text-forest-800 ring-sand-300 hover:bg-sand-50'
              }`}
            >
              {speaking ? (
                <span className="flex h-4 items-end gap-0.5" aria-hidden="true">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="w-1 rounded-full bg-current motion-safe:animate-pulse" style={{ height: `${8 + i * 4}px`, animationDelay: `${i * 150}ms` }} />
                  ))}
                </span>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true">
                  <path d="M4 9h4l5-4v14l-5-4H4z" />
                  <path d="M16.5 8.5a5 5 0 0 1 0 7" />
                </svg>
              )}
              {speaking ? labels.listenStop : labels.listen}
            </button>
          )}
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${SOURCE_TONE[r.source]}`}>
            <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
            {labels.sourceLabel}: {labels.source[r.source]}
          </span>
          </span>
        </div>
        {r.followUp && (
          <p className="mt-2 text-sm font-medium text-leaf-800" data-testid="ai-followup">↪ {labels.followUp}</p>
        )}
        {(r.notice || failed) && (
          <p className="mt-3 rounded-lg bg-wheat-50 px-3 py-2 text-sm text-wheat-700">{failed ? labels.error : r.notice}</p>
        )}
        {r.facts.length > 0 && (
          <dl className="mt-3 flex flex-wrap gap-2 text-sm">
            {r.facts.map((f) => (
              <div key={f.label} className="rounded-full bg-sand-100 px-3 py-1">
                <dt className="inline text-stone-500">{f.label}: </dt>
                <dd className="inline font-semibold text-forest-900">{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <p className="mt-3 whitespace-pre-line leading-relaxed text-stone-800">{r.reply}</p>

        {r.diagnosis.length > 0 && (
          <div className="mt-4">
            <h3 className={h3}>
              <Icon name="leaf" className="size-5 text-leaf-700" />
              {labels.diagnosis}
            </h3>
            <ul className="mt-2 space-y-1.5">
              {r.diagnosis.map((d) => (
                <li key={d.name} className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-stone-900">{d.name}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${CONF_TONE[d.confidence]}`}>{labels.conf[d.confidence]}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {r.bullets.length > 0 && (
          <div className="mt-4">
            <h3 className={h3}>
              <Icon name="check" className="size-5 text-leaf-700" />
              {r.intent === 'general' || r.intent === 'market' ? labels.keyPoints : labels.steps}
            </h3>
            <ol className="mt-2 space-y-2">
              {r.bullets.map((b, i) => (
                <li key={b} className="flex gap-3 leading-relaxed">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-forest-900 text-xs font-bold text-wheat-300">{i + 1}</span>
                  <span>{b}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
        {r.links.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {r.links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-leaf-50 px-4 text-sm font-semibold text-leaf-800 ring-1 ring-leaf-600/30 hover:bg-leaf-100"
              >
                {l.label}
                <Icon name="arrow" className="size-4" />
              </Link>
            ))}
          </div>
        )}
      </div>

      {r.weather && (
        <div className={card}>
          <h3 className={h3}>
            <Icon name="drop" className="size-5 text-sky-700" />
            {fill(labels.weather, { place: r.weather.place })}
          </h3>
          <ul className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-7">
            {r.weather.days.map((d) => (
              <WeatherCell key={d.date} d={d} lang={lang} best={d.date === r.weather!.bestDate} bestLabel={labels.bestDay} />
            ))}
          </ul>
          <p className="mt-3 text-sm leading-relaxed text-stone-700">{r.weather.summary}</p>
          <p className="mt-1 text-xs text-stone-400">{labels.wxSource}</p>
        </div>
      )}

      {r.market && (
        <div className={card}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className={h3}>
              <Icon name="coins" className="size-5 text-wheat-700" />
              {labels.market}: {r.market.product}
            </h3>
            {r.market.date && <span className="text-xs text-stone-500">{fill(labels.pricesOn, { date: formatDate(r.market.date, lang) })}</span>}
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[30rem] text-sm">
              <thead>
                <tr className="border-b border-sand-200 text-start text-xs uppercase tracking-wide text-stone-500">
                  {(['market', 'price', 'km', 'transport', 'net'] as const).map((c) => (
                    <th key={c} className="px-2 py-2 text-start font-semibold">{labels.col[c]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {r.market.rows.map((row, i) => {
                  const best = i === r.market!.best;
                  return (
                    <tr key={row.market} className={`border-b border-sand-100 ${best ? 'bg-leaf-50 font-semibold' : ''}`}>
                      <td className="px-2 py-2">
                        {row.market}
                        {best && <span className="ms-2 rounded-full bg-leaf-700 px-2 py-0.5 text-xs text-white">{labels.best}</span>}
                      </td>
                      <td className="px-2 py-2 tabular-nums">
                        {formatMoney(row.price, lang)}{' '}
                        {row.trend && (
                          <span className={TREND[row.trend].c} title={labels.trend[row.trend]} aria-label={labels.trend[row.trend]}>
                            {TREND[row.trend].s}
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-2 tabular-nums">{row.distanceKm !== null ? fill(labels.km, { km: row.distanceKm }) : '—'}</td>
                      <td className="px-2 py-2 tabular-nums">−{formatMoney(row.transport, lang)}</td>
                      <td className="px-2 py-2 tabular-nums">{formatMoney(row.net, lang)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap gap-3 text-sm font-semibold">
            <Link href={`/prices/${r.market.productId}`} className="text-leaf-700 hover:underline">{r.market.product} →</Link>
            <Link href="/prices" className="text-leaf-700 hover:underline">{labels.allPrices} →</Link>
          </div>
        </div>
      )}

      {r.equipment.length > 0 && (
        <div className={card}>
          <h3 className={h3}>
            <Icon name="tractor" className="size-5 text-forest-800" />
            {labels.equipment}
          </h3>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {r.equipment.map((e) => (
              <li key={e.id} className="flex flex-col overflow-hidden rounded-xl ring-1 ring-sand-200">
                {e.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={e.photo} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />
                ) : (
                  <EquipmentArt type={e.type} className="aspect-[16/9] w-full" />
                )}
                <div className="flex flex-1 flex-col gap-1.5 p-3">
                  <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
                    <span className="rounded-full bg-wheat-400 px-2 py-0.5 text-forest-900">{e.reason}</span>
                    {e.withOperator && <span className="rounded-full bg-leaf-50 px-2 py-0.5 text-leaf-800">{labels.withOperator}</span>}
                  </div>
                  <p className="font-bold text-forest-900">{e.title}</p>
                  <p className="text-lg font-bold text-leaf-800">
                    {formatMoney(e.price, lang)}
                    <span className="text-sm font-medium text-stone-600"> / {labels.unit[e.unit]}</span>
                  </p>
                  <p className="text-sm text-stone-600">
                    {districtName(e.district, lang)} ·{' '}
                    {e.distanceKm === 0 ? labels.sameDistrict : e.distanceKm !== null ? fill(labels.km, { km: Math.round(e.distanceKm) }) : ''}
                  </p>
                  {e.estimate && (
                    <p className="text-sm font-semibold text-forest-900">{fill(labels.estimate, { sum: formatMoney(e.estimate.total, lang) })}</p>
                  )}
                  <Link
                    href={`/equipment/${e.id}`}
                    className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-leaf-700 px-4 font-bold text-white transition hover:bg-leaf-800"
                  >
                    <Icon name="calendar" className="size-5" />
                    {labels.book}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
          {r.catalogHref && (
            <Link href={r.catalogHref} className="mt-3 inline-flex min-h-11 items-center gap-1 font-semibold text-leaf-700 hover:underline">
              {labels.allCatalog}
              <Icon name="arrow" className="size-4" />
            </Link>
          )}
        </div>
      )}

      {r.listing && (
        <div className={card}>
          <h3 className={h3}>
            <Icon name="megaphone" className="size-5 text-anor-600" />
            {labels.listing}
          </h3>
          <dl className="mt-3 grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
            {[
              [labels.field.type, labels.type[r.listing.type]],
              [labels.field.title, r.listing.title],
              [labels.field.district, r.listing.district ? districtName(r.listing.district, lang) : '—'],
              [labels.field.price, r.listing.price !== null ? `${formatMoney(r.listing.price, lang)} / ${labels.unit[r.listing.unit]}` : '—'],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg bg-sand-50 px-3 py-2">
                <dt className="text-xs text-stone-500">{k}</dt>
                <dd className={`font-semibold ${v === '—' ? 'text-anor-600' : 'text-forest-900'}`}>{v}</dd>
              </div>
            ))}
            <div className="rounded-lg bg-sand-50 px-3 py-2 sm:col-span-2">
              <dd className="font-semibold text-forest-900">{r.listing.withOperator ? labels.withOperator : '—'}</dd>
            </div>
          </dl>
          <div className="mt-3 flex gap-1" role="tablist">
            {(['tj', 'ru', 'en'] as const).map((l) => (
              <button
                key={l}
                type="button"
                role="tab"
                aria-selected={descLang === l}
                onClick={() => setDescLang(l)}
                className={`min-h-9 rounded-lg px-3 text-sm font-bold ${descLang === l ? 'bg-forest-900 text-wheat-300' : 'bg-sand-100 text-forest-800'}`}
              >
                {l === 'tj' ? 'ТҶ' : l === 'ru' ? 'РУ' : 'EN'}
              </button>
            ))}
          </div>
          <p className="mt-2 rounded-lg border border-sand-200 p-3 text-sm leading-relaxed">{r.listing.description[descLang]}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {canApply && (
              <Link
                href={r.listing.applyHref}
                prefetch={false}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-leaf-700 px-5 font-bold text-white hover:bg-leaf-800"
              >
                <Icon name="plus" className="size-5" />
                {labels.apply}
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(`${r.listing!.title}\n\n${r.listing!.description[descLang]}`).then(() => setCopied(true));
              }}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl px-5 font-semibold text-leaf-800 ring-2 ring-leaf-700 hover:bg-leaf-50"
            >
              {copied ? labels.copied : labels.copy}
            </button>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-stone-500">
          {r.steps.map((s, i) => (
            <li key={`${s.key}-${i}`} className="inline-flex items-center gap-1">
              <span className={s.ok ? 'text-leaf-700' : 'text-stone-400'}>{s.ok ? '✓' : '–'}</span>
              {labels.step[s.key]}
            </li>
          ))}
        </ul>
        <button type="button" onClick={onAgain} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 font-semibold text-forest-800 ring-1 ring-sand-300 hover:bg-white">
          {labels.again}
        </button>
      </div>
    </section>
  );
}

function WeatherCell({ d, lang, best, bestLabel }: { d: AiWeatherDay; lang: Lang; best: boolean; bestLabel: string }) {
  return (
    <li className={`relative rounded-xl border-t-4 p-2 text-center text-xs ${LEVEL_TONE[d.level]} ${best ? 'ring-2 ring-leaf-600' : ''}`} title={d.note ?? undefined}>
      <p className="font-bold text-forest-900">{weekday(d.date, lang)}</p>
      <p className="text-stone-500">{shortDate(d.date, lang)}</p>
      <p className="mt-1 font-semibold tabular-nums">{formatDecimal(d.tMax, lang)}° / {formatDecimal(d.tMin, lang)}°</p>
      <p className="tabular-nums text-sky-700">{formatDecimal(d.rain, lang)} {lang === 'en' ? 'mm' : 'мм'}</p>
      <p className="tabular-nums text-stone-600">{formatDecimal(d.wind, lang)} {lang === 'en' ? 'm/s' : 'м/с'}</p>
      {best && <p className="mt-1 font-bold text-leaf-800">{bestLabel}</p>}
      {d.note && <p className="mt-1 hidden leading-tight text-stone-600 sm:block">{d.note}</p>}
    </li>
  );
}
