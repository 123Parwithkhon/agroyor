import { ConfirmButton } from '@/components/admin/ConfirmButton';
import { OrnateHeading } from '@/components/ornaments';
import { requireRole } from '@/lib/auth-guards';
import { db } from '@/lib/db';
import { districtName } from '@/lib/districts';
import { typeKey, type EquipmentType } from '@/lib/equipment';
import { formatDate } from '@/lib/format';
import { getT, pageMetadata } from '@/lib/i18n-server';
import { formatPhone } from '@/lib/phone';
import { adminToggleRequestAction } from '../moderation-actions';

export const generateMetadata = () => pageMetadata('admin.requests');

type Row = {
  id: number; type: EquipmentType; district: string; need_date: string; area_ha: number; note: string;
  closed: boolean; author: string; phone: string; responses: number;
};

/** Кличи фермеров: открытые сверху; админ закрывает спам и дубли или открывает снова. */
export default async function AdminRequestsPage() {
  await requireRole('admin', '/admin/requests');
  const { lang, t } = await getT();
  const rows = await db()<Row[]>`
    SELECT d.id, d.type, d.district, d.need_date::text AS need_date, d.area_ha::float AS area_ha, d.note, d.closed,
           u.name AS author, u.phone, (SELECT count(*)::int FROM demand_responses r WHERE r.request_id = d.id) AS responses
    FROM demand_requests d JOIN users u ON u.id = d.user_id
    ORDER BY d.closed, d.created_at DESC LIMIT 200`;

  return (
    <div className="flex flex-col gap-5 py-6">
      <OrnateHeading as="h1">{t('admin.requests')}</OrnateHeading>
      {rows.length === 0 ? (
        <p className="text-stone-600">{t('admin.nothing')}</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.id} className={`rounded-2xl bg-white p-4 ring-1 ring-sand-200 ${r.closed ? 'opacity-60' : ''}`}>
              <p className="font-bold text-forest-900">
                #{r.id} · {t(typeKey(r.type))} · {districtName(r.district, lang)} · {r.area_ha} га · {formatDate(r.need_date, lang)}
              </p>
              <p className="mt-1 text-sm">{t('admin.author')}: <b>{r.author}</b> {formatPhone(r.phone)} · ↩ {r.responses}</p>
              {r.note && <p className="mt-1 text-sm italic text-stone-600">«{r.note}»</p>}
              <form action={adminToggleRequestAction} className="mt-3">
                <input type="hidden" name="id" value={r.id} />
                <ConfirmButton label={r.closed ? t('admin.reopen') : t('admin.closeRequest')} confirm={t('admin.confirm')} danger={!r.closed} />
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
