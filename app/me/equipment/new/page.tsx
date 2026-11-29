import { OrnateHeading } from '@/components/ornaments';
import EquipmentForm from '@/components/equipment/EquipmentForm';
import { requireUser } from '@/lib/auth-guards';
import { isDistrict } from '@/lib/districts';
import { EQUIPMENT_TYPES, PRICE_UNITS } from '@/lib/equipment';
import { equipmentFormProps } from '@/lib/equipment-options';
import { getT, pageMetadata } from '@/lib/i18n-server';
import { isWork } from '@/lib/works';
import { createEquipmentAction } from '../actions';

export const generateMetadata = () => pageMetadata('page.newEquipment');

type SP = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

/**
 * Черновик из AgroYor AI («Перенести в форму»): поля приходят в адресе и только подставляются
 * в форму — владелец проверяет их и сохраняет сам, проверка на сервере та же, что и обычно.
 */
function draftFrom(sp: SP) {
  const type = one(sp.type);
  if (!(EQUIPMENT_TYPES as readonly string[]).includes(type)) return undefined;
  const unit = one(sp.unit);
  const price = Number(one(sp.price));
  const district = one(sp.district);
  return {
    type,
    title: one(sp.title).slice(0, 100),
    description: one(sp.description).slice(0, 2000),
    district: isDistrict(district) ? district : '',
    locality: '',
    price: Number.isFinite(price) && price > 0 && price < 100_000 ? price : ('' as unknown as number),
    priceUnit: (PRICE_UNITS as readonly string[]).includes(unit) ? unit : 'day',
    withOperator: one(sp.op) === '1',
    photos: [],
    works: one(sp.works).split(',').filter(isWork),
    workWidthM: null,
    fuelLPerH: null,
    powerHp: null,
    serviceRadiusKm: null,
  };
}

export default async function NewEquipmentPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireUser('/me/equipment/new');
  const sp = await searchParams;
  const { t } = await getT();
  const props = await equipmentFormProps();

  return (
    <div className="mx-auto w-full max-w-md">
      <OrnateHeading as="h1">{t('eq.add')}</OrnateHeading>
      <div className="mt-6">
        <EquipmentForm action={createEquipmentAction} initial={draftFrom(sp)} {...props} />
      </div>
    </div>
  );
}
