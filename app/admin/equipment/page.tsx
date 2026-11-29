import Link from 'next/link';
import { OrnateHeading } from '@/components/ornaments';
import { db } from '@/lib/db';
import { requireRole } from '@/lib/auth-guards';
import { districtName, districtsOf, isRegion, placeOptions } from '@/lib/districts';
import { priceUnitKey, typeKey, type EquipmentType, type PriceUnit } from '@/lib/equipment';
import { formatMoney } from '@/lib/format';
import { getT, pageMetadata } from '@/lib/i18n-server';
import { formatPhone } from '@/lib/phone';
import { toggleHiddenAction } from './actions';

export const generateMetadata = () => pageMetadata('admin.equipment');

type Row = {
  id: string; title: string; type: EquipmentType; district: string; price: number; price_unit: PriceUnit;
  active: boolean; owner_name: string; owner_phone: string; hidden_by_admin: boolean;
};

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** Все объявления: поиск по названию/владельцу, фильтр по региону и скрытым; скрыть или показать. */
export default async function AdminEquipmentPage({ searchParams }: { searchParams: Promise<{ q?: string; region?: string; hidden?: string }> }) {
  await requireRole('admin', '/admin/equipment');
  const sp = await searchParams;
  const { lang, t } = await getT();
  const term = (sp.q ?? '').trim().slice(0, 60);
  const region = isRegion(sp.region) ? sp.region : undefined;
  const onlyHidden = sp.hidden === '1';
  const like = `%${escapeLike(term)}%`;
  const sql = db();
  const rows = await sql<Row[]>`
    SELECT e.id::text AS id, e.title, e.type, e.district, e.price::float AS price, e.price_unit, e.active,
           u.name AS owner_name, u.phone AS owner_phone, e.hidden_by_admin
    FROM equipment e JOIN users u ON u.id = e.owner_id
    WHERE ${term ? sql`(e.title ILIKE ${like} OR u.name ILIKE ${like})` : sql`true`}
      AND ${region ? sql`e.district = ANY(${districtsOf(region)})` : sql`true`}
      AND ${onlyHidden ? sql`e.hidden_by_admin` : sql`true`}
    ORDER BY e.created_at DESC LIMIT 200`;
  const control = 'min-h-11 rounded-lg border border-stone-300 bg-white px-3 text-base';

  return (
    <div className="flex flex-col gap-5 py-6">
      <OrnateHeading as="h1">{t('admin.equipment')}</OrnateHeading>
      <form className="flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={term} aria-label={t('admin.search')} placeholder={t('admin.search')} className={`${control} min-w-0 flex-1`} />
        <select name="region" defaultValue={region ?? ''} aria-label={t('place.region')} className={control}>
          <option value="">{t('place.anyRegion')}</option>
          {placeOptions(lang).regions.map((r) => <option key={r.code} value={r.code}>{r.label}</option>)}
        </select>
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" name="hidden" value="1" defaultChecked={onlyHidden} className="size-5" />
          {t('admin.hiddenLabel')}
        </label>
        <button type="submit" className="min-h-11 rounded-lg bg-leaf-700 px-4 font-semibold text-white">{t('admin.search')}</button>
      </form>
      {rows.length === 0 ? (
        <p className="text-stone-600">{t('admin.nothing')}</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {rows.map((r) => (
            <li key={r.id} className={`rounded-2xl bg-white p-4 ring-1 ${r.hidden_by_admin ? 'ring-anor-600' : 'ring-sand-200'}`}>
              <Link href={`/equipment/${r.id}`} className="font-bold text-forest-900 underline">{r.title}</Link>
              <p className="mt-1 text-sm text-stone-700">
                {t(typeKey(r.type))} · {districtName(r.district, lang)} · {formatMoney(r.price, lang)} / {t(priceUnitKey(r.price_unit))}
              </p>
              <p className="text-sm text-stone-600">
                {r.owner_name} · {formatPhone(r.owner_phone)}
                {r.hidden_by_admin && <span className="ms-2 rounded bg-anor-50 px-2 py-0.5 text-xs text-anor-700">{t('admin.hiddenLabel')}</span>}
              </p>
              <form action={toggleHiddenAction} className="mt-3">
                <input type="hidden" name="id" value={r.id} />
                <button type="submit" className="min-h-11 rounded-lg border border-stone-300 px-3 text-sm font-semibold">
                  {r.hidden_by_admin ? t('admin.show') : t('admin.hide')}
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
