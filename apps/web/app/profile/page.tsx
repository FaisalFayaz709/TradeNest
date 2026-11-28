'use client';

import { Bell, ChevronRight, CreditCard, KeyRound, MapPin, Plus, Save, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BuyerGate } from '@/components/buyer-gate';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import Link from 'next/link';
import { useSession } from '@/components/session-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { apiData, jsonData } from '@/lib/api-client';
import type { Address, UserProfile } from '@/lib/api-types';

export default function ProfilePage() {
  return <main className="tn-market-page tn-bag-page tn-account-page"><header className="tn-bag-heading tn-payments-heading"><div><p className="tn-market-kicker">Account preferences</p><h1>Settings</h1><p>Keep your personal details and shopping essentials up to date.</p></div><span className="tn-account-protection"><ShieldCheck aria-hidden="true" className="size-4" /> Account security</span></header><BuyerGate><ProfileContent /></BuyerGate></main>;
}
type AccountSection = 'profile' | 'addresses' | 'security';

type AddressDraft = { id?: string; label: string; recipient: string; line1: string; line2: string; city: string; region: string; postalCode: string; country: string; phone: string };
const emptyAddress: AddressDraft = { label: '', recipient: '', line1: '', line2: '', city: '', region: '', postalCode: '', country: 'PK', phone: '' };

function ProfileContent() {
  const router = useRouter(); const session = useSession();
  const [section, setSection] = useState<AccountSection>('profile');
  const [profile, setProfile] = useState<UserProfile | null>(null); const [addresses, setAddresses] = useState<Address[]>([]); const [name, setName] = useState(''); const [address, setAddress] = useState<AddressDraft>(emptyAddress); const [currentPassword, setCurrentPassword] = useState(''); const [newPassword, setNewPassword] = useState(''); const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [message, setMessage] = useState<string | null>(null); const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => { setLoading(true); setError(null); try { const [nextProfile, nextAddresses] = await Promise.all([apiData<UserProfile>('users/me'), apiData<Address[]>('users/me/addresses')]); setProfile(nextProfile); setName(nextProfile.name); setAddresses(nextAddresses); } catch (value) { setError(value instanceof Error ? value.message : 'Could not load profile.'); } finally { setLoading(false); } }, []);
  useEffect(() => {
    let active = true;

    void Promise.all([
      apiData<UserProfile>('users/me'),
      apiData<Address[]>('users/me/addresses'),
    ])
      .then(([nextProfile, nextAddresses]) => {
        if (!active) return;
        setProfile(nextProfile);
        setName(nextProfile.name);
        setAddresses(nextAddresses);
        setError(null);
      })
      .catch((value: unknown) => {
        if (active) setError(value instanceof Error ? value.message : 'Could not load profile.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);
  async function saveProfile(event: FormEvent) { event.preventDefault(); setBusy(true); setError(null); setMessage(null); try { const updated = await jsonData<UserProfile>('users/me', 'PATCH', { name }); setProfile(updated); setMessage('Profile updated.'); await session.refresh(); } catch (value) { setError(value instanceof Error ? value.message : 'Could not update profile.'); } finally { setBusy(false); } }
  async function saveAddress(event: FormEvent) { event.preventDefault(); setBusy(true); setError(null); setMessage(null); const body = Object.fromEntries(Object.entries(address).filter(([key, value]) => key !== 'id' && String(value).trim() !== '')); try { if (address.id) await jsonData(`users/me/addresses/${address.id}`, 'PATCH', body); else await jsonData('users/me/addresses', 'POST', body); setAddress(emptyAddress); setMessage(address.id ? 'Address updated.' : 'Address added.'); await load(); } catch (value) { setError(value instanceof Error ? value.message : 'Could not save address.'); } finally { setBusy(false); } }
  async function removeAddress(id: string) { if (!confirm('Delete this shipping address?')) return; setBusy(true); try { await jsonData(`users/me/addresses/${id}`, 'DELETE'); await load(); } catch (value) { setError(value instanceof Error ? value.message : 'Could not delete address.'); } finally { setBusy(false); } }
  async function changePassword(event: FormEvent) { event.preventDefault(); setBusy(true); setError(null); setMessage(null); try { await jsonData('auth/change-password', 'POST', { currentPassword, newPassword }); setCurrentPassword(''); setNewPassword(''); setMessage('Password changed. All sessions were revoked; sign in again.'); await fetch('/api/session/logout', { method: 'POST' }); await session.refresh(); router.push('/auth/login'); } catch (value) { setError(value instanceof Error ? value.message : 'Could not change password.'); } finally { setBusy(false); } }
  async function logoutAll() {
    setBusy(true); setError(null);
    try {
      const response = await fetch('/api/session/logout-all', { method: 'POST' });
      if (!response.ok) throw new Error('Could not revoke your sessions. Please retry.');
      await session.refresh(); router.push('/auth/login'); router.refresh();
    } catch (value) { setError(value instanceof Error ? value.message : 'Could not sign out of all sessions.'); }
    finally { setBusy(false); }
  }
  if (loading) return <LoadingState label="Loading profile…" />; if (error && !profile) return <ErrorNotice message={error} />; if (!profile) return null;
  return <div className="tn-account-layout"><nav className="tn-account-nav" aria-label="Account settings">
    {([{ key: 'profile', label: 'Profile', icon: UserRound }, { key: 'addresses', label: 'Addresses', icon: MapPin }] as const).map(({ key, label, icon: Icon }) => <button key={key} type="button" aria-pressed={section === key} className={section === key ? 'is-active' : ''} onClick={() => setSection(key)}><Icon aria-hidden="true" className="size-4" /><span>{label}</span><ChevronRight aria-hidden="true" className="size-4" /></button>)}
    <Link href="/payments"><CreditCard aria-hidden="true" className="size-4" /><span>Payments</span><ChevronRight aria-hidden="true" className="size-4" /></Link>
    <Link href="/notifications"><Bell aria-hidden="true" className="size-4" /><span>Notifications</span><ChevronRight aria-hidden="true" className="size-4" /></Link>
    <button type="button" aria-pressed={section === 'security'} className={section === 'security' ? 'is-active' : ''} onClick={() => setSection('security')}><KeyRound aria-hidden="true" className="size-4" /><span>Security</span><ChevronRight aria-hidden="true" className="size-4" /></button>
  </nav><div className="tn-account-content min-w-0 space-y-4">{(error || message) ? <div role="status">{error ? <ErrorNotice message={error} /> : <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{message}</div>}</div> : null}<Card hidden={section !== 'profile'} className="tn-account-card p-5 sm:p-7"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2>Your account, your way.</h2><p className="mt-1 text-sm text-[var(--tradenest-text-secondary)]">These details are used for your TradeNest account.</p><div className="mt-2"><Badge tone={profile.status === 'ACTIVE' ? 'success' : 'danger'}>{profile.status}</Badge></div></div><span className="tn-account-avatar" aria-hidden="true">{profile.name.trim().split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span></div><form onSubmit={saveProfile} className="mt-5 grid gap-4"><label className="grid gap-1.5 text-sm font-medium">Full name<Input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} maxLength={200} required /></label><label className="grid gap-1.5 text-sm font-medium">Email address<Input type="email" autoComplete="email" value={profile.email} disabled /></label><p className="text-xs leading-5 text-[var(--tradenest-text-secondary)]">Your email is currently read-only.</p><Button type="submit" disabled={busy}><Save className="size-4" />Save changes</Button></form></Card><Card hidden={section !== 'security'} className="tn-account-card p-5 sm:p-7"><div className="flex items-center gap-2"><KeyRound className="size-5 text-[var(--tradenest-gold)]" /><h2 className="text-lg font-semibold text-[var(--tradenest-navy)]">Sign-in &amp; security</h2></div><p className="mt-2 text-sm text-[var(--tradenest-text-secondary)]">Manage your password and active sessions.</p><form onSubmit={changePassword} className="mt-5 grid gap-3"><Input type="password" autoComplete="current-password" aria-label="Current password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} placeholder="Current password" required /><Input type="password" autoComplete="new-password" aria-label="New password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="New password" minLength={8} required /><Button type="submit" variant="outline" disabled={busy}>Change password</Button></form><div className="mt-5 border-t border-[var(--tradenest-border)] pt-5"><Button type="button" variant="ghost" onClick={() => void logoutAll()} disabled={busy}>Sign out of all sessions</Button></div></Card><Card hidden={section !== 'addresses'} className="tn-account-card p-5 sm:p-7"><div className="flex items-center gap-2"><MapPin className="size-5 text-[var(--tradenest-teal)]" /><h2 className="text-lg font-semibold text-[var(--tradenest-navy)]">Saved addresses</h2></div><p className="mt-2 text-sm text-[var(--tradenest-text-secondary)]">Choose where your finds should arrive.</p>{addresses.length === 0 ? <p className="tn-account-empty mt-4">No saved addresses yet. Add your first address below.</p> : null}<div className="mt-5 grid gap-4 md:grid-cols-2">{addresses.map((item) => <div key={item.id} className="tn-account-address p-4"><div className="flex items-start justify-between gap-3"><address className="min-w-0 break-words text-sm not-italic leading-6"><strong className="block">{item.label || item.recipient}</strong><p>{item.recipient}</p><p>{item.line1}</p>{item.line2 ? <p>{item.line2}</p> : null}<p>{item.city}{item.region ? `, ${item.region}` : ''} {item.postalCode || ''}</p><p>{item.country}</p>{item.phone ? <p>{item.phone}</p> : null}</address><div className="flex gap-1"><button type="button" onClick={() => setAddress({ id: item.id, label: item.label || '', recipient: item.recipient, line1: item.line1, line2: item.line2 || '', city: item.city, region: item.region || '', postalCode: item.postalCode || '', country: item.country, phone: item.phone || '' })} className="rounded-lg px-2 py-1 text-xs font-semibold text-[var(--tradenest-blue)] hover:bg-slate-50">Edit</button><button type="button" onClick={() => void removeAddress(item.id)} aria-label={`Delete ${item.label || item.recipient} address`} disabled={busy} className="flex size-8 items-center justify-center rounded-lg text-[var(--tradenest-danger)] hover:bg-red-50"><Trash2 className="size-4" /></button></div></div></div>)}</div><form onSubmit={saveAddress} className="tn-account-address-form mt-6 p-4"><div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[var(--tradenest-navy)]"><Plus className="size-4" />{address.id ? 'Edit address' : 'Add address'}</div><div className="grid gap-3 md:grid-cols-2"><Input aria-label="Address label" value={address.label} onChange={(event) => setAddress((value) => ({ ...value, label: event.target.value }))} placeholder="Label (Home, Office)" /><Input aria-label="Recipient" value={address.recipient} onChange={(event) => setAddress((value) => ({ ...value, recipient: event.target.value }))} placeholder="Recipient" required /><Input aria-label="Address line 1" value={address.line1} onChange={(event) => setAddress((value) => ({ ...value, line1: event.target.value }))} placeholder="Address line 1" required /><Input aria-label="Address line 2" value={address.line2} onChange={(event) => setAddress((value) => ({ ...value, line2: event.target.value }))} placeholder="Address line 2" /><Input aria-label="City" value={address.city} onChange={(event) => setAddress((value) => ({ ...value, city: event.target.value }))} placeholder="City" required /><Input aria-label="Region or state" value={address.region} onChange={(event) => setAddress((value) => ({ ...value, region: event.target.value }))} placeholder="Region / state" /><Input aria-label="Postal code" value={address.postalCode} onChange={(event) => setAddress((value) => ({ ...value, postalCode: event.target.value }))} placeholder="Postal code" /><Input aria-label="Country code" value={address.country} onChange={(event) => setAddress((value) => ({ ...value, country: event.target.value.toUpperCase() }))} placeholder="2-letter country code" minLength={2} maxLength={2} required /><Input aria-label="Phone" value={address.phone} onChange={(event) => setAddress((value) => ({ ...value, phone: event.target.value }))} placeholder="Phone" /></div><div className="mt-4 flex gap-2"><Button type="submit" disabled={busy}>{address.id ? 'Update address' : 'Add address'}</Button>{address.id ? <Button type="button" variant="ghost" onClick={() => setAddress(emptyAddress)}>Cancel edit</Button> : null}</div></form></Card></div></div>;
}
