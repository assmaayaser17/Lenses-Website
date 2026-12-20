'use client';

import { useState } from 'react';

export function NewsletterForm() {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [email, setEmail] = useState('');

  return (
    <>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setState('busy');
          try {
            const r = await fetch('/api/newsletter', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email }),
            });
            setState(r.ok ? 'done' : 'error');
            if (r.ok) setEmail('');
          } catch {
            setState('error');
          }
        }}
        className="flex flex-col sm:flex-row gap-2 max-w-md"
      >
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email address"
          className="flex-1 px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant focus:border-primary focus:ring-0 rounded-sm text-body-md text-on-surface placeholder:text-on-surface-variant"
        />
        <button
          type="submit"
          disabled={state === 'busy'}
          className="px-6 py-2.5 bg-primary text-on-primary rounded-sm border border-primary hover:bg-charcoal hover:border-charcoal transition-colors disabled:opacity-60"
        >
          <span className="text-label-lg uppercase tracking-wider">Subscribe</span>
        </button>
      </form>
      {state === 'done' && <p className="text-body-sm text-success">Thank you for joining @lenses_shama.</p>}
      {state === 'error' && <p className="text-body-sm text-error">Please enter a valid email and try again.</p>}
    </>
  );
}
