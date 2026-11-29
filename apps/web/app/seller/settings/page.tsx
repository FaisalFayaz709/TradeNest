'use client';

import { KeyRound, Store, UserRound } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { SellerShell } from '@/components/seller/seller-shell';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { apiData, jsonData } from '@/lib/api-client';
import type { SellerProfile, UserProfile } from '@/lib/api-types';

export default function SellerSettingsPage() { return <SellerShell title="Settings" description="Make your shop your own, and keep your account secure."><Settings /></SellerShell>; }
function Settings() {
  const [profile, setProfile] = useState<SellerProfile | null>(null); const [user, setUser] = useState<UserProfile | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null);
  const [section, setSection] = useState<'profile' | 'security'>('profile');
  async function load() { setLoading(true); setError(null); try { const [seller, identity] = await Promise.all([apiData<SellerProfile>('seller/profile'), apiData<UserProfile>('users/me')]); setProfile(seller); setUser(identity); } catch (value) { setError(value instanceof Error ? value.message : 'Could not load settings.'); } finally { setLoading(false); } }
  useEffect(() => {
    let active = true;

    void Promise.all([
      apiData<SellerProfile>('seller/profile'),
      apiData<UserProfile>('users/me'),
    ])
      .then(([seller, identity]) => {
        if (!active) return;
        setProfile(seller);
        setUser(identity);
      })
      .catch((value: unknown) => {
        if (active) setError(value instanceof Error ? value.message : 'Could not load settings.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);
  if (loading) return <LoadingState label="Loading seller settings…" />; if (error && !profile) return <ErrorNotice message={error} />; if (!profile || !user) return null;
  return <div className="tn-studio-tools"><div className="tn-tools-settings"><nav className="tn-tools-settings-nav" aria-label="Settings sections"><button type="button" aria-pressed={section === 'profile'} onClick={() => setSection('profile')}><Store className="size-4" />Store profile</button><button type="button" aria-pressed={section === 'security'} onClick={() => setSection('security')}><KeyRound className="size-4" />Security</button></nav><div className="grid min-w-0 gap-4">{error ? <ErrorNotice message={error} /> : null}<div hidden={section !== 'profile'} className="grid gap-4"><ProfileForm profile={profile} refresh={() => void load()} /><Card className="tn-tools-panel"><div className="flex items-center gap-2"><UserRound className="size-5 text-[var(--tradenest-teal)]" /><h2 className="font-semibold text-[var(--tradenest-navy)]">Account identity</h2><Badge tone={user.status === 'ACTIVE' ? 'success' : 'warning'}>{user.status}</Badge></div><dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2"><div><dt className="text-xs text-[var(--tradenest-text-secondary)]">Name</dt><dd className="mt-1 font-medium">{user.name}</dd></div><div><dt className="text-xs text-[var(--tradenest-text-secondary)]">Email</dt><dd className="mt-1 font-medium">{user.email}</dd></div><div><dt className="text-xs text-[var(--tradenest-text-secondary)]">Role</dt><dd className="mt-1 font-medium">{user.role}</dd></div><div><dt className="text-xs text-[var(--tradenest-text-secondary)]">Store slug</dt><dd className="mt-1 font-medium">{profile.slug}</dd></div></dl><p className="mt-4 text-xs text-[var(--tradenest-text-secondary)]">Your shop identifier stays the same when you update your display name.</p></Card></div><div hidden={section !== 'security'}><PasswordForm /></div></div></div></div>;
}
function ProfileForm({ profile, refresh }: { profile: SellerProfile; refresh: () => void }) { const [storeName, setStoreName] = useState(profile.storeName); const [busy, setBusy] = useState(false); const [message, setMessage] = useState<string | null>(null); const [error, setError] = useState<string | null>(null); async function submit(event: FormEvent) { event.preventDefault(); setBusy(true); setError(null); setMessage(null); try { await jsonData<SellerProfile>('seller/profile', 'PATCH', { storeName }); setMessage('Store name updated.'); refresh(); } catch (value) { setError(value instanceof Error ? value.message : 'Could not update store.'); } finally { setBusy(false); } } return <Card className="tn-tools-panel"><div className="flex items-start justify-between gap-3"><div><p className="tn-tools-kicker">SHOP IDENTITY</p><h2 className="tn-tools-title">Your shop, your way.</h2><p className="tn-seller-muted">Update your store’s display name.</p></div><span className="tn-tools-avatar" aria-hidden="true">{profile.storeName.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase()}</span></div><div className="mt-5 flex items-center gap-2"><Store className="size-5 text-[var(--tradenest-teal)]" /><h2 className="font-semibold text-[var(--tradenest-navy)]">Store profile</h2></div><form onSubmit={submit} className="mt-4 grid gap-3"><label className="grid gap-1.5 text-sm font-medium">Store name<Input value={storeName} onChange={(event) => setStoreName(event.target.value)} maxLength={200} required /></label>{error ? <ErrorNotice message={error} /> : null}{message ? <p className="text-sm text-[var(--tradenest-success)]">{message}</p> : null}<Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save store profile'}</Button></form></Card>; }
function PasswordForm() { const [currentPassword, setCurrentPassword] = useState(''); const [newPassword, setNewPassword] = useState(''); const [busy, setBusy] = useState(false); const [message, setMessage] = useState<string | null>(null); const [error, setError] = useState<string | null>(null); async function submit(event: FormEvent) { event.preventDefault(); setBusy(true); setError(null); setMessage(null); try { await jsonData('auth/change-password', 'POST', { currentPassword, newPassword }); setCurrentPassword(''); setNewPassword(''); setMessage('Password changed. Existing refresh sessions are handled by backend policy.'); } catch (value) { setError(value instanceof Error ? value.message : 'Could not change password.'); } finally { setBusy(false); } } return <Card className="tn-tools-panel"><p className="tn-tools-kicker">ACCOUNT SECURITY</p><h2 className="tn-tools-title">Sign-in &amp; security</h2><p className="tn-seller-muted">Keep your account protected with a strong password.</p><div className="mt-5 flex items-center gap-2"><KeyRound className="size-5 text-[var(--tradenest-teal)]" /><h2 className="font-semibold text-[var(--tradenest-navy)]">Password</h2></div><form onSubmit={submit} className="mt-4 grid gap-3"><label className="grid gap-1.5 text-sm font-medium">Current password<Input type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} placeholder="Current password" autoComplete="current-password" required /></label><label className="grid gap-1.5 text-sm font-medium">New password<Input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="New password" autoComplete="new-password" minLength={8} required /></label>{error ? <ErrorNotice message={error} /> : null}{message ? <p className="text-sm text-[var(--tradenest-success)]">{message}</p> : null}<Button type="submit" variant="outline" disabled={busy}>{busy ? 'Changing…' : 'Change password'}</Button></form></Card>; }
