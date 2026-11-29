'use client';

import { useActionState } from 'react';
import { registerAction } from '@/app/register/actions';
import { RegionDistrictSelect } from '@/components/RegionDistrictSelect';
import type { PlaceOptions } from '@/lib/districts';
import type { FormState } from '@/lib/form-state';
import Field from './Field';

type Props = {
  msgs: Record<string, string>;
  places: PlaceOptions;
  placeLabels: React.ComponentProps<typeof RegionDistrictSelect>['labels'];
  labels: {
    email: string;
    emailHint: string;
    phone: string;
    phoneHint: string;
    password: string;
    name: string;
    locality: string;
    localityHint: string;
    submit: string;
  };
};

/** Регистрация: имя, почта (для входа и писем), телефон (для связи), пароль, регион → район, джамоат/кишлак. */
export default function RegisterForm({ msgs, places, placeLabels, labels }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(registerAction, null);
  const m = (key?: string) => (key ? (msgs[key] ?? msgs['err.generic']) : undefined);

  return (
    <form action={action} className="space-y-4">
      {state?.error && (
        <p role="alert" className="rounded-lg bg-anor-50 p-3 text-sm text-anor-700">
          {m(state.error)}
        </p>
      )}
      <Field label={labels.name} name="name" autoComplete="name" defaultValue={state?.values?.name} error={m(state?.fields?.name)} />
      <Field
        label={labels.email}
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        hint={labels.emailHint}
        defaultValue={state?.values?.email}
        error={m(state?.fields?.email)}
      />
      <Field
        label={labels.phone}
        name="phone"
        defaultValue={state?.values?.phone}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        hint={labels.phoneHint}
        error={m(state?.fields?.phone)}
      />
      <Field
        label={labels.password}
        name="password"
        type="password"
        autoComplete="new-password"
        error={m(state?.fields?.password)}
      />
      <RegionDistrictSelect
        options={places}
        labels={placeLabels}
        defaultDistrict={state?.values?.district || undefined}
        required
        idPrefix="reg"
        error={m(state?.fields?.district)}
      />
      <Field
        label={labels.locality}
        name="locality"
        autoComplete="address-level3"
        required={false}
        maxLength={100}
        hint={labels.localityHint}
        defaultValue={state?.values?.locality}
        error={m(state?.fields?.locality)}
      />
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 w-full rounded-xl bg-leaf-700 px-4 text-lg font-semibold text-white hover:bg-leaf-800 disabled:opacity-60"
      >
        {labels.submit}
      </button>
    </form>
  );
}
