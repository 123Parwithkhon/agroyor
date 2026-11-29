import type { Metadata } from 'next';
import Link from 'next/link';
import Icon from '@/components/landing/Icon';
import { OrnateHeading } from '@/components/ornaments';
import { ABOUT, BUSINESS_PLAN_URL } from '@/lib/about';
import { db } from '@/lib/db';
import { DISTRICTS } from '@/lib/districts';
import { getT } from '@/lib/i18n-server';

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getT();
  return { title: ABOUT.title[lang], description: ABOUT.lead[lang] };
}

/** «О проекте»: проблема, решение, модель дохода, план — короткий бизнес-питч для жюри и партнёров. */
export default async function AboutPage() {
  const { lang } = await getT();
  const [n] = await db()<{ listings: number; markets: number; lessons: number }[]>`
    SELECT (SELECT count(*)::int FROM equipment WHERE active AND NOT hidden_by_admin) AS listings,
           (SELECT count(*)::int FROM markets WHERE active) AS markets,
           (SELECT count(*)::int FROM lessons WHERE published) AS lessons`;
  const numbers = [
    { value: n?.listings ?? 0, label: ABOUT.numbers.listings[lang] },
    { value: DISTRICTS.length, label: ABOUT.numbers.districts[lang] },
    { value: n?.markets ?? 0, label: ABOUT.numbers.markets[lang] },
    { value: n?.lessons ?? 0, label: ABOUT.numbers.lessons[lang] },
  ];
  const h2 = 'text-2xl font-extrabold text-forest-900';

  return (
    <div className="flex flex-col gap-12">
      <section className="full-bleed hero-sky -mt-6 px-4 pt-12 pb-14">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-forest-900 sm:text-5xl">{ABOUT.title[lang]}</h1>
          <p className="mt-5 text-lg leading-relaxed text-forest-900/85 sm:text-xl">{ABOUT.lead[lang]}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/equipment" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-wheat-400 px-6 font-bold text-forest-900 hover:bg-wheat-300">{ABOUT.ctaFarmer[lang]}</Link>
            <Link href="/me/equipment/new" className="inline-flex min-h-12 items-center justify-center rounded-xl border-2 border-leaf-700 bg-white/80 px-6 font-semibold text-leaf-800 hover:bg-white">{ABOUT.ctaOwner[lang]}</Link>
          </div>
        </div>
      </section>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {numbers.map((x) => (
          <div key={x.label} className="flex flex-col-reverse items-center rounded-2xl bg-white p-5 text-center shadow-sm ring-1 ring-sand-200">
            <dt className="text-sm text-stone-600">{x.label}</dt>
            <dd className="text-4xl font-extrabold tabular-nums text-leaf-700">{x.value}</dd>
          </div>
        ))}
      </dl>

      <section>
        <OrnateHeading>{ABOUT.problemTitle[lang]}</OrnateHeading>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {ABOUT.problems.map((p) => (
            <li key={p.ru} className="flex gap-3 rounded-2xl bg-anor-50 p-4 text-stone-800">
              <span aria-hidden="true" className="font-bold text-anor-700">!</span>
              {p[lang]}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <OrnateHeading>{ABOUT.solutionTitle[lang]}</OrnateHeading>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ABOUT.solutions.map((s) => (
            <li key={s.title.ru} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-sand-200">
              <span className="flex size-12 items-center justify-center rounded-xl bg-leaf-50 text-leaf-700"><Icon name={s.icon} /></span>
              <p className="mt-3 font-bold text-forest-900">{s.title[lang]}</p>
              <p className="mt-1 text-sm leading-relaxed text-stone-600">{s.text[lang]}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="on-dark rounded-3xl bg-forest-800 p-6 text-white sm:p-8">
        <h2 className="text-2xl font-extrabold">{ABOUT.modelTitle[lang]}</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {ABOUT.model.map((m) => (
            <li key={m.ru} className="flex gap-3 rounded-2xl bg-white/10 p-4">
              <Icon name="coins" className="size-6 shrink-0 text-wheat-300" />
              <span>{m[lang]}</span>
            </li>
          ))}
        </ul>
        <a href={BUSINESS_PLAN_URL} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex min-h-11 items-center font-semibold text-wheat-300 underline">
          {ABOUT.planLink[lang]} →
        </a>
      </section>

      <section>
        <h2 className={h2}>{ABOUT.planTitle[lang]}</h2>
        <ol className="mt-4 space-y-3 border-s-4 border-leaf-600 ps-5">
          {ABOUT.plan.map((p) => (
            <li key={p.when.ru}>
              <p className="text-sm font-bold uppercase tracking-wide text-leaf-700">{p.when[lang]}</p>
              <p className="text-stone-800">{p.what[lang]}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href="/equipment" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-leaf-700 px-6 font-bold text-white">{ABOUT.ctaFarmer[lang]}</Link>
        <Link href="/school" className="inline-flex min-h-12 items-center justify-center rounded-xl border-2 border-leaf-700 px-6 font-bold text-leaf-800">{ABOUT.ctaSchool[lang]}</Link>
      </div>
    </div>
  );
}
