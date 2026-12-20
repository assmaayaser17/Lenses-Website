'use client';

import { useActionState } from 'react';
import { login, type LoginState } from '@/lib/actions/auth';

const input =
  'w-full px-3.5 py-2.5 bg-surface border border-outline-variant focus:border-primary focus:ring-0 rounded-sm text-body-md text-on-surface placeholder:text-on-surface-variant';

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action} className="flex flex-col gap-5">
      {next && <input type="hidden" name="next" value={next} />}
      <label className="flex flex-col gap-1.5">
        <span className="text-label-md text-on-surface">E-mail</span>
        <input name="email" type="email" required autoComplete="username" autoFocus defaultValue={state.email} className={input} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-label-md text-on-surface">Password</span>
        <input name="password" type="password" required autoComplete="current-password" className={input} />
      </label>
      {state.error && (
        <p role="alert" className="text-body-sm text-error">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full inline-flex items-center justify-center px-7 py-3.5 bg-primary text-on-primary rounded-sm border border-primary hover:bg-charcoal hover:border-charcoal transition-colors disabled:opacity-60"
      >
        <span className="text-label-lg uppercase tracking-wider">{pending ? 'Signing in…' : 'Sign In'}</span>
      </button>
    </form>
  );
}
