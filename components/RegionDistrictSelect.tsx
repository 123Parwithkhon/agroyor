'use client';

import { useState, useSyncExternalStore } from 'react';
import type { PlaceOptions } from '@/lib/districts';

type Labels = {
  region: string;
  district: string;
  /** «Все регионы» — если регион можно не выбирать (фильтры) */
  anyRegion?: string;
  /** «Все города и районы» — если район можно не выбирать */
  anyDistrict?: string;
  /** «Сначала выберите регион» */
  pickRegion: string;
  /** Подписи групп в списке районов */
  cities: string;
  districts: string;
};

type Props = {
  options: PlaceOptions;
  labels: Labels;
  defaultRegion?: string;
  defaultDistrict?: string;
  /** Имя поля района в форме */
  name?: string;
  /** Имя поля региона; без него регион не отправляется (нужен только для выбора района) */
  regionName?: string;
  required?: boolean;
  /** Подписи над полями (в формах) или только aria-label (в строке фильтров) */
  visibleLabels?: boolean;
  selectClassName?: string;
  idPrefix?: string;
  error?: string;
};

const subscribe = () => () => {};

/**
 * Два списка: регион → город/район. С JavaScript второй список показывает только города и районы
 * выбранного региона. Без JavaScript (и до загрузки скрипта) — все районы, сгруппированные по регионам,
 * поэтому форма работает всегда.
 */
export function RegionDistrictSelect({
  options,
  labels,
  defaultRegion,
  defaultDistrict,
  name = 'district',
  regionName,
  required = false,
  visibleLabels = true,
  selectClassName = 'min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-base',
  idPrefix = 'place',
  error,
}: Props) {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const initialRegion =
    defaultRegion ?? options.districts.find((d) => d.code === defaultDistrict)?.region ?? '';
  const [region, setRegion] = useState(initialRegion);
  const [district, setDistrict] = useState(defaultDistrict ?? '');

  const inRegion = options.districts.filter((d) => d.region === region);
  const regionId = `${idPrefix}-region`;
  const districtId = `${idPrefix}-district`;

  const districtOptions = (list: PlaceOptions['districts']) => {
    const cities = list.filter((d) => d.city);
    const others = list.filter((d) => !d.city);
    return (
      <>
        {cities.length > 0 && (
          <optgroup label={labels.cities}>
            {cities.map((d) => <option key={d.code} value={d.code}>{d.label}</option>)}
          </optgroup>
        )}
        {others.length > 0 && (
          <optgroup label={labels.districts}>
            {others.map((d) => <option key={d.code} value={d.code}>{d.label}</option>)}
          </optgroup>
        )}
      </>
    );
  };

  return (
    <>
      <div className="grid gap-1">
        {visibleLabels && (
          <label htmlFor={regionId} className="text-sm font-medium">
            {labels.region}
          </label>
        )}
        <select
          id={regionId}
          name={regionName}
          aria-label={visibleLabels ? undefined : labels.region}
          value={region}
          onChange={(e) => {
            setRegion(e.target.value);
            setDistrict('');
          }}
          className={selectClassName}
        >
          <option value="">{labels.anyRegion ?? labels.pickRegion}</option>
          {options.regions.map((r) => <option key={r.code} value={r.code}>{r.label}</option>)}
        </select>
      </div>
      <div className="grid gap-1">
        {visibleLabels && (
          <label htmlFor={districtId} className="text-sm font-medium">
            {labels.district}
          </label>
        )}
        <select
          id={districtId}
          name={name}
          aria-label={visibleLabels ? undefined : labels.district}
          required={required}
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          // Регион не выбран — выбирать район рано (но поле остаётся в форме: пустое значение = «все»)
          disabled={hydrated && !region}
          aria-invalid={error ? true : undefined}
          className={`${selectClassName} disabled:cursor-not-allowed disabled:opacity-60`}
        >
          <option value="" disabled={required}>
            {hydrated && !region ? (labels.anyDistrict ?? labels.pickRegion) : (labels.anyDistrict ?? labels.district)}
          </option>
          {hydrated
            ? districtOptions(inRegion)
            : options.regions.map((r) => (
                <optgroup key={r.code} label={r.label}>
                  {options.districts.filter((d) => d.region === r.code).map((d) => (
                    <option key={d.code} value={d.code}>{d.label}</option>
                  ))}
                </optgroup>
              ))}
        </select>
        {error && <p role="alert" className="text-sm text-anor-700">{error}</p>}
      </div>
    </>
  );
}
