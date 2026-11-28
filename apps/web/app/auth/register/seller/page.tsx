'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { FormEvent, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/components/session-provider';
import { Button } from '@/components/ui/button';
import { AuthPassword, AuthShell } from '@/components/auth-shell';
import { Input } from '@/components/ui/input';

const subscribeToHydration = () => () => {};
const hydratedSnapshot = () => true;
const serverSnapshot = () => false;

export default function SellerRegisterPage() {
  const hydrated = useSyncExternalStore(subscribeToHydration, hydratedSnapshot, serverSnapshot);
  const router = useRouter();
  const { refresh } = useSession();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(null);
    try {
      const response = await fetch('/api/session/register-seller', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, email, password }) });
      const payload = (await response.json()) as { error?: { message?: string } };
      if (!response.ok) throw new Error(payload.error?.message || 'Seller registration failed.');
      await refresh(); router.push('/seller'); router.refresh();
    } catch (value) { setError(value instanceof Error ? value.message : 'Seller registration failed.'); }
    finally { setBusy(false); }
  }

  return (
    <AuthShell mode="seller">
      <form method="post" onSubmit={submit} className="tn-auth-form">
        <label className="tn-auth-field">Name<Input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" placeholder="e.g. Alex Morgan" maxLength={200} required /></label>
        <div className="tn-auth-field">
          <label htmlFor="tn-auth-email">Email address</label>
          <div className="tn-auth-input-wrap"><span className="tn-auth-input-icon" aria-hidden="true">@</span><Input id="tn-auth-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="you@example.com" required /></div>
        </div>
        <AuthPassword value={password} onChange={setPassword} registration />
        {error ? <p role="alert" className="tn-auth-error">{error}</p> : null}
        <Button type="submit" size="lg" className="tn-auth-submit" disabled={busy || !hydrated}>{busy ? 'Creating seller account…' : 'Create Seller account'} <ArrowRight size={17} aria-hidden="true" /></Button>
      </form>
      <p className="tn-auth-alternate">Already registered? <Link href="/auth/login">Sign in</Link></p>
    </AuthShell>
  );
}
