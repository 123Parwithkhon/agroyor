'use client';

import { useActionState } from 'react';
import { RegionDistrictSelect } from '@/components/RegionDistrictSelect';
import type { PlaceOptions } from '@/lib/districts';
import type { FormState } from '@/lib/form-state';
import PhotoUploader from './PhotoUploader';

type Option = { value: string; label: string };

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  msgs: Record<string, string>;
  types: Option[];
  units: Option[];
  places: PlaceOptions;
  placeLabels: React.ComponentProps<typeof RegionDistrictSelect>['labels'];
  works: Option[];
  initial?: {
    type: string;
    title: string;
    description: string;
    district: string;
    locality: string;
    price: number;
    priceUnit: string;
    withOperator: boolean;
    photos: string[];
    works: string[];
    workWidthM: number | null;
    fuelLPerH: number | null;
    powerHp: number | null;
    serviceRadiusKm: number | null;
  };
  labels: {
    works: string;
    worksHint: string;
    specs: string;
    specsHint: string;
    workWidthM: string;
    fuelLPerH: string;
    powerHp: string;
    serviceRadiusKm: string;
    type: string;
    title: string;
    description: string;
    locality: string;
    localityHint: string;
    price: string;
    priceUnit: string;
    withOperator: string;
    photos: string;
    photosAdd: string;
    photoRemove: string;
    photoUploading: string;
    save: string;
  };
};

const control = 'min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-base';

function Select({
  id, label, options, value, error,
}: { id: string; label: string; options: Option[]; value: string; error?: string }) {
  return (
    <div className="space-y-1">
      <label htmlFor={`f-${id}`} className="block text-sm font-medium">{label}</label>
      <select id={`f-${id}`} name={id} required defaultValue={value} className={control}>
        <option value="" disabled />
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      {error && <p role="alert" className="text-sm text-anor-700">{error}</p>}
    </div>
  );
}

export default function EquipmentForm({ action, msgs, types, units, places, placeLabels, works, initial, labels }: Props) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, null);
  const m = (key?: string) => (key ? (msgs[key] ?? msgs['err.generic']) : undefined);
  const f = state?.fields;
  const v = (key: string, fallback?: string | number | null) =>
    state?.values?.[key] ?? (fallback === undefined || fallback === null ? '' : String(fallback));
  // После ошибки — отмеченные пользователем работы, иначе сохранённые
  const checkedWorks = state?.values ? (state.values.works ?? '').split(',') : (initial?.works ?? []);

  const spec = (id: 'workWidthM' | 'fuelLPerH' | 'powerHp' | 'serviceRadiusKm', integer: boolean) => (
    <div className="space-y-1">
      <label htmlFor={`f-${id}`} className="block text-sm font-medium">{labels[id]}</label>
      <input
        id={`f-${id}`}
        name={id}
        type="text"
        inputMode={integer ? 'numeric' : 'decimal'}
        defaultValue={v(id, initial?.[id])}
        className={control}
      />
      {f?.[id] && <p role="alert" className="text-sm text-anor-700">{m(f[id])}</p>}
    </div>
  );

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && (
        <p role="alert" className="rounded-lg bg-anor-50 p-3 text-sm text-anor-700">{m(state.error)}</p>
      )}
      <Select id="type" label={labels.type} options={types} value={v('type', initial?.type)} error={m(f?.type)} />
      <div className="space-y-1">
        <label htmlFor="f-title" className="block text-sm font-medium">{labels.title}</label>
        <input id="f-title" name="title" required defaultValue={v('title', initial?.title)} className={control} />
        {f?.title && <p role="alert" className="text-sm text-anor-700">{m(f.title)}</p>}
      </div>
      <div className="space-y-1">
        <label htmlFor="f-description" className="block text-sm font-medium">{labels.description}</label>
        <textarea
          id="f-description"
          name="description"
          rows={5}
          defaultValue={v('description', initial?.description)}
          className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base"
        />
        {f?.description && <p role="alert" className="text-sm text-anor-700">{m(f.description)}</p>}
      </div>
      <RegionDistrictSelect
        options={places}
        labels={placeLabels}
        defaultDistrict={v('district', initial?.district) || undefined}
        required
        idPrefix="eq"
        selectClassName={control}
        error={m(f?.district)}
      />
      <div className="space-y-1">
        <label htmlFor="f-locality" className="block text-sm font-medium">{labels.locality}</label>
        <input id="f-locality" name="locality" maxLength={100} defaultValue={v('locality', initial?.locality)} className={control} aria-describedby="f-locality-hint" />
        <p id="f-locality-hint" className="text-sm text-stone-600">{labels.localityHint}</p>
        {f?.locality && <p role="alert" className="text-sm text-anor-700">{m(f.locality)}</p>}
      </div>
      <div className="space-y-1">
        <label htmlFor="f-price" className="block text-sm font-medium">{labels.price}</label>
        <input
          id="f-price"
          name="price"
          type="number"
          inputMode="decimal"
          min="1"
          step="any"
          required
          defaultValue={v('price', initial?.price)}
          className={control}
        />
        {f?.price && <p role="alert" className="text-sm text-anor-700">{m(f.price)}</p>}
      </div>
      <Select id="priceUnit" label={labels.priceUnit} options={units} value={v('priceUnit', initial?.priceUnit)} error={m(f?.priceUnit)} />
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" name="withOperator" defaultChecked={state?.values ? state.values.withOperator === 'on' : initial?.withOperator} className="size-5" />
        <span className="text-base">{labels.withOperator}</span>
      </label>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{labels.works}</legend>
        <div className="grid grid-cols-2 gap-x-3">
          {works.map((w) => (
            <label key={w.value} className="flex min-h-11 items-center gap-3">
              <input type="checkbox" name="works" value={w.value} defaultChecked={checkedWorks.includes(w.value)} className="size-5" />
              <span>{w.label}</span>
            </label>
          ))}
        </div>
        <p className="text-xs text-stone-600">{labels.worksHint}</p>
      </fieldset>
      <fieldset className="space-y-3 rounded-lg border border-sand-200 p-3">
        <legend className="px-1 text-sm font-medium">{labels.specs}</legend>
        <p className="text-xs text-stone-600">{labels.specsHint}</p>
        <div className="grid grid-cols-2 gap-3">
          {spec('workWidthM', false)}
          {spec('fuelLPerH', false)}
          {spec('powerHp', true)}
          {spec('serviceRadiusKm', true)}
        </div>
      </fieldset>
      <div className="space-y-2">
        <p className="text-sm font-medium">{labels.photos}</p>
        <PhotoUploader
          initial={initial?.photos ?? []}
          labels={{
            add: labels.photosAdd,
            remove: labels.photoRemove,
            uploading: labels.photoUploading,
            error: msgs['err.photoInvalid'] ?? '',
          }}
        />
        {f?.photos && <p role="alert" className="text-sm text-anor-700">{m(f.photos)}</p>}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="min-h-11 w-full rounded-lg bg-leaf-700 px-4 font-semibold text-white disabled:opacity-60"
      >
        {labels.save}
      </button>
    </form>
  );
}