'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { loginAction } from '@/app/login/actions';
import type { FormState } from '@/lib/form-state';
import Field from './Field';

type Props = {
  next: string;
  msgs: Record<string, string>;
  labels: { login: string; loginHint: string; password: string; submit: string; forgot: string };
};

export default function LoginForm({ next, msgs, labels }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(loginAction, null);
  const m = (key?: string) => (key ? (msgs[key] ?? msgs['err.generic']) : undefined);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      {state?.error && (
        <p role="alert" className="rounded-lg bg-anor-50 p-3 text-sm text-anor-700">
          {m(state.error)}
        </p>
      )}
      <Field
        label={labels.login}
        defaultValue={state?.values?.login}
        name="login"
        autoComplete="username"
        hint={labels.loginHint}
        error={m(state?.fields?.login)}
      />
      <Field
        label={labels.password}
        name="password"
        type="password"
        autoComplete="current-password"
        error={m(state?.fields?.password)}
      />
      <button
        type="submit"
        disabled={pending}
        className="min-h-11 w-full rounded-lg bg-leaf-700 px-4 font-semibold text-white disabled:opacity-60"
      >
        {labels.submit}
      </button>
      <p className="text-center text-sm">
        <Link href="/forgot-password" className="inline-flex min-h-11 items-center font-semibold text-leaf-700 underline">
          {labels.forgot}
        </Link>
      </p>
    </form>
  );
}