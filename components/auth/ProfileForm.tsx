'use client';

import { useActionState } from 'react';
import { updateProfileAction } from '@/app/me/profile/actions';
import { RegionDistrictSelect } from '@/components/RegionDistrictSelect';
import type { PlaceOptions } from '@/lib/districts';
import type { FormState } from '@/lib/form-state';
import Field from './Field';

type Props = {
  msgs: Record<string, string>;
  places: PlaceOptions;
  placeLabels: React.ComponentProps<typeof RegionDistrictSelect>['labels'];
  current: { name: string; phone: string; district: string; locality: string };
  labels: { name: string; phone: string; phoneHint: string; locality: string; localityHint: string; save: string };
};

/** Профиль: имя, телефон для связи, регион → район, джамоат/кишлак. При ошибке введённое не теряется. */
export default function ProfileForm({ msgs, places, placeLabels, current, labels }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfileAction, null);
  const m = (key?: string) => (key ? (msgs[key] ?? msgs['err.generic']) : undefined);
  const v = (k: keyof Props['current']) => state?.values?.[k] ?? current[k];

  return (
    <form action={action} className="space-y-4">
      {state?.error && (
        <p role="alert" className="rounded-lg bg-anor-50 p-3 text-sm text-anor-700">{m(state.error)}</p>
      )}
      <Field label={labels.name} name="name" autoComplete="name" defaultValue={v('name')} error={m(state?.fields?.name)} />
      <Field
        label={labels.phone}
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        hint={labels.phoneHint}
        defaultValue={v('phone')}
        error={m(state?.fields?.phone)}
      />
      <RegionDistrictSelect
        options={places}
        labels={placeLabels}
        defaultDistrict={v('district') || undefined}
        required
        idPrefix="prof"
        error={m(state?.fields?.district)}
      />
      <Field
        label={labels.locality}
        name="locality"
        autoComplete="address-level3"
        required={false}
        maxLength={100}
        hint={labels.localityHint}
        defaultValue={v('locality')}
        error={m(state?.fields?.locality)}
      />
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 w-full rounded-xl bg-leaf-700 px-4 text-lg font-semibold text-white hover:bg-leaf-800 disabled:opacity-60"
      >
        {labels.save}
      </button>
    </form>
  );
}
