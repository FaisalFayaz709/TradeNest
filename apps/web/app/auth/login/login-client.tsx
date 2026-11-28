'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { FormEvent, useState, useSyncExternalStore } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession } from '@/components/session-provider';
import { Button } from '@/components/ui/button';
import { AuthPassword, AuthShell } from '@/components/auth-shell';
import { Input } from '@/components/ui/input';

// Keep the server-rendered login button disabled until React can intercept the
// submit event. Otherwise an early native form submit may expose a password in
// a GET query string or navigate away before the session request completes.
const subscribeToHydration = () => () => {};
const hydratedSnapshot = () => true;
const serverSnapshot = () => false;

export default function LoginPage() {
  const hydrated = useSyncExternalStore(subscribeToHydration, hydratedSnapshot, serverSnapshot);
  const router = useRouter();
  const params = useSearchParams();
  const { refresh } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(null);
    try {
      const response = await fetch('/api/session/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) });
      const payload = (await response.json()) as { data?: { user?: { role?: string } }; error?: { message?: string } };
      if (!response.ok) throw new Error(payload.error?.message || 'Sign in failed.');
      await refresh();
      const returnTo = params.get('returnTo');
      router.push(returnTo?.startsWith('/') && !returnTo.startsWith('//') ? returnTo : payload.data?.user?.role === 'BUYER' ? '/explore' : payload.data?.user?.role === 'SELLER' ? '/seller' : payload.data?.user?.role === 'ADMIN' ? '/admin' : '/');
      router.refresh();
    } catch (value) { setError(value instanceof Error ? value.message : 'Sign in failed.'); }
    finally { setBusy(false); }
  }

  return (
    <AuthShell mode="login">
      <form method="post" onSubmit={submit} className="tn-auth-form">
        <div className="tn-auth-field">
          <label htmlFor="tn-auth-email">Email address</label>
          <div className="tn-auth-input-wrap"><span className="tn-auth-input-icon" aria-hidden="true">@</span><Input id="tn-auth-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="you@example.com" required /></div>
        </div>
        <AuthPassword value={password} onChange={setPassword} />
        {error ? <p role="alert" className="tn-auth-error">{error}</p> : null}
        <Button type="submit" size="lg" className="tn-auth-submit" disabled={busy || !hydrated}>{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={17} aria-hidden="true" /></Button>
      </form>
      <p className="tn-auth-alternate">New here? <Link href="/auth/register">Buyer account</Link> · <Link href="/auth/register/seller">Seller account</Link></p>
    </AuthShell>
  );
}
