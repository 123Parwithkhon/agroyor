'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { forgotAction, resetAction } from '@/app/forgot-password/actions';
import type { FormState } from '@/lib/form-state';
import Field from './Field';

type Msgs = Record<string, string>;

/** Ссылка из письма в режиме разработки (без SMTP) — только когда сервер её вернул. */
function DevLink({ href, label }: { href?: string; label: string }) {
  if (!href) return null;
  return (
    <p className="rounded-lg border border-dashed border-wheat-500 bg-wheat-50 p-3 text-sm">
      {label}{' '}
      <a href={href} className="break-all font-semibold text-leaf-700 underline">{href}</a>
    </p>
  );
}

export function ForgotForm({ msgs, labels }: { msgs: Msgs; labels: { email: string; submit: string; devLink: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(forgotAction, null);
  const m = (key?: string) => (key ? (msgs[key] ?? msgs['err.generic']) : undefined);
  if (state?.notice) {
    return (
      <div className="space-y-4">
        <p role="status" className="rounded-xl bg-leaf-50 p-4 font-semibold text-leaf-800">{msgs[state.notice]}</p>
        <DevLink href={state.values?.devLink} label={labels.devLink} />
      </div>
    );
  }
  return (
    <form action={action} className="space-y-4">
      {state?.error && <p role="alert" className="rounded-lg bg-anor-50 p-3 text-sm text-anor-700">{m(state.error)}</p>}
      <Field
        label={labels.email}
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state?.values?.email}
        error={m(state?.fields?.email)}
      />
      <button type="submit" disabled={pending} className="min-h-12 w-full rounded-xl bg-leaf-700 px-4 font-semibold text-white hover:bg-leaf-800 disabled:opacity-60">
        {labels.submit}
      </button>
    </form>
  );
}

export function ResetForm({
  token,
  msgs,
  labels,
}: {
  token: string;
  msgs: Msgs;
  labels: { password: string; submit: string; toLogin: string };
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(resetAction, null);
  const m = (key?: string) => (key ? (msgs[key] ?? msgs['err.generic']) : undefined);
  if (state?.notice) {
    return (
      <div className="space-y-4 text-center">
        <p role="status" className="rounded-xl bg-leaf-50 p-4 font-semibold text-leaf-800">{msgs[state.notice]}</p>
        <Link href="/login" className="inline-flex min-h-11 items-center rounded-xl bg-leaf-700 px-5 font-semibold text-white">
          {labels.toLogin}
        </Link>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      {state?.error && <p role="alert" className="rounded-lg bg-anor-50 p-3 text-sm text-anor-700">{m(state.error)}</p>}
      <Field label={labels.password} name="password" type="password" autoComplete="new-password" error={m(state?.fields?.password)} />
      <button type="submit" disabled={pending} className="min-h-12 w-full rounded-xl bg-leaf-700 px-4 font-semibold text-white hover:bg-leaf-800 disabled:opacity-60">
        {labels.submit}
      </button>
    </form>
  );
}
