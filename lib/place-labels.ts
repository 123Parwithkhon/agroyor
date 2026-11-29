import type { T } from '@/lib/i18n';

/** Подписи для RegionDistrictSelect. anyRegion/anyDistrict — только там, где место можно не выбирать (фильтры). */
export function placeLabels(t: T, { filter = false }: { filter?: boolean } = {}) {
  return {
    region: t('place.region'),
    district: t('place.district'),
    pickRegion: t('place.pickRegion'),
    cities: t('place.cities'),
    districts: t('place.districts'),
    ...(filter ? { anyRegion: t('place.anyRegion'), anyDistrict: t('place.anyDistrict') } : {}),
  };
}
