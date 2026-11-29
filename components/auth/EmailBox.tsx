'use client';

import { useActionState } from 'react';
import { emailAction } from '@/app/me/email-actions';
import { fill } from '@/lib/fill';
import type { FormState } from '@/lib/form-state';

type Props = {
  email: string | null;
  verified: boolean;
  /** Ссылка из письма при регистрации (только разработка без SMTP) */
  devLink?: string;
  welcome: boolean;
  msgs: Record<string, string>;
  labels: {
    pending: string;
    resend: string;
    sent: string;
    add: string;
    addSubmit: string;
    email: string;
    devLink: string;
  };
};

/** Кабинет: почта не подтверждена — «отправить ещё раз»; почты нет — «добавить». Подтверждённая почта — ничего не показываем. */
export function EmailBox({ email, verified, devLink, welcome, msgs, labels }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(emailAction, null);
  if (email && verified) return null;
  const m = (key?: string) => (key ? (msgs[key] ?? msgs['err.generic']) : undefined);
  const sentTo = state?.notice ? state.values?.email : welcome ? email : null;
  const link = state?.values?.devLink ?? (welcome ? devLink : undefined);

  return (
    <section className="rounded-2xl border border-wheat-300 bg-wheat-50 p-4">
      {sentTo ? (
        <p role="status" className="font-semibold text-forest-900">{fill(labels.sent, { email: sentTo })}</p>
      ) : email ? (
        <p className="font-semibold text-forest-900">{fill(labels.pending, { email })}</p>
      ) : (
        <p className="font-semibold text-forest-900">{labels.add}</p>
      )}
      {link && (
        <p className="mt-2 text-sm">
          {labels.devLink} <a href={link} className="break-all font-semibold text-leaf-700 underline">{link}</a>
        </p>
      )}
      {state?.error && <p role="alert" className="mt-2 text-sm text-anor-700">{m(state.error)}</p>}
      <form action={action} className="mt-3 flex flex-wrap gap-2">
        {email ? (
          <>
            <input type="hidden" name="intent" value="resend" />
            <button type="submit" disabled={pending} className="min-h-11 rounded-lg border border-leaf-700 bg-white px-4 font-semibold text-leaf-700 disabled:opacity-60">
              {labels.resend}
            </button>
          </>
        ) : (
          <>
            <input type="hidden" name="intent" value="add" />
            <label className="sr-only" htmlFor="me-email">{labels.email}</label>
            <input
              id="me-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="name@gmail.com"
              defaultValue={state?.values?.email}
              aria-invalid={state?.fields?.email ? true : undefined}
              className="min-h-11 min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-3 text-base"
            />
            <button type="submit" disabled={pending} className="min-h-11 rounded-lg bg-leaf-700 px-4 font-semibold text-white disabled:opacity-60">
              {labels.addSubmit}
            </button>
            {state?.fields?.email && <p role="alert" className="w-full text-sm text-anor-700">{m(state.fields.email)}</p>}
          </>
        )}
      </form>
    </section>
  );
}
