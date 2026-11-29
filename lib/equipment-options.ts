import 'server-only';
import { getT } from '@/lib/i18n-server';
import { authMessages } from '@/lib/auth-messages';
import { placeOptions } from '@/lib/districts';
import { placeLabels } from '@/lib/place-labels';
import { EQUIPMENT_TYPES, PRICE_UNITS, priceUnitKey, typeKey } from '@/lib/equipment';
import { WORKS, workKey } from '@/lib/works';

// Подписи и списки для формы объявления на языке пользователя
export async function equipmentFormProps() {
  const { lang, t } = await getT();
  return {
    msgs: await authMessages(),
    types: EQUIPMENT_TYPES.map((k) => ({ value: k, label: t(typeKey(k)) })),
    units: PRICE_UNITS.map((u) => ({ value: u, label: t(priceUnitKey(u)) })),
    places: placeOptions(lang),
    placeLabels: placeLabels(t),
    works: WORKS.map((w) => ({ value: w, label: t(workKey(w)) })),
    labels: {
      works: t('eq.works'),
      worksHint: t('eq.worksHint'),
      specs: t('eq.specs'),
      specsHint: t('eq.specsHint'),
      workWidthM: t('eq.width'),
      fuelLPerH: t('eq.fuel'),
      powerHp: t('eq.power'),
      serviceRadiusKm: t('eq.radius'),
      type: t('eq.kind'),
      title: t('eq.title'),
      description: t('eq.description'),
      locality: t('place.locality'),
      localityHint: t('place.localityHint'),
      price: t('eq.price'),
      priceUnit: t('eq.priceUnit'),
      withOperator: t('eq.withOperator'),
      photos: t('eq.photos'),
      photosAdd: t('eq.photosAdd'),
      photoRemove: t('eq.photoRemove'),
      photoUploading: t('eq.photoUploading'),
      save: t('eq.save'),
    },
  };
}
