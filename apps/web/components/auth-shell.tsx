'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Eye, EyeOff, LockKeyhole, ShieldCheck, ShoppingBag, Store } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Brand } from './brand';
import { Input } from './ui/input';

export function AuthShell({ mode, children }: { mode: 'login' | 'buyer' | 'seller'; children: ReactNode }) {
  const login = mode === 'login';
  const seller = mode === 'seller';
  return (
    <main className="tn-auth-shell">
      <section className="tn-auth-art" aria-label="TradeNest marketplace introduction">
        <Image src="/tradenest-editorial.png" alt="" fill priority sizes="(max-width: 820px) 100vw, 53vw" className="tn-auth-art-image" />
        <div className="tn-auth-art-shade" />
        <div className="tn-auth-art-top"><Brand /><span><ShieldCheck size={15} aria-hidden="true" /> SHOP WITH CONFIDENCE</span></div>
        <div className="tn-auth-art-copy">
          <p className="tn-auth-eyebrow">A marketplace that gets it</p>
          <p className="tn-auth-editorial">Good things.<br /><em>Good people.</em><br />Protected shopping.</p>
          <p className="tn-auth-intro">Discover thoughtful finds from independent sellers, with payment protection built into the order journey.</p>
        </div>
        <div className="tn-auth-art-foot">Curated finds. Protected transactions.</div>
      </section>
      <section className="tn-auth-panel">
        <div className="tn-auth-mobile-brand"><Brand /></div>
        <div className="tn-auth-form-wrap">
          <p className="tn-auth-kicker">{login ? 'WELCOME BACK' : 'YOUR NEXT CHAPTER'}</p>
          <h1>{login ? 'Sign in to TradeNest' : seller ? 'Start your seller journey.' : 'Make room for good things.'}</h1>
          <p className="tn-auth-description">{login ? 'Your next favorite thing is just around the corner.' : seller ? 'Create your seller account, then give your shop a home.' : 'Create an account and discover a better way to shop.'}</p>
          <nav className="tn-auth-switch" aria-label="Account access">
            <Link href="/auth/login" aria-current={login ? 'page' : undefined}>Sign in</Link>
            <Link href={seller ? '/auth/register/seller' : '/auth/register'} aria-current={!login ? 'page' : undefined}>Create account</Link>
          </nav>
          {!login && <nav className="tn-auth-role" aria-label="Account type">
            <p>I&apos;m here to</p>
            <div>
              <Link href="/auth/register" aria-current={!seller ? 'page' : undefined}><ShoppingBag size={17} aria-hidden="true" /> Shop</Link>
              <Link href="/auth/register/seller" aria-current={seller ? 'page' : undefined}><Store size={17} aria-hidden="true" /> Sell</Link>
            </div>
          </nav>}
          {children}
          <div className="tn-auth-bottom"><span><ShieldCheck size={15} aria-hidden="true" /> TradeNest payment protection</span><span><LockKeyhole size={14} aria-hidden="true" /> Secure sign-in</span></div>
        </div>
        <footer className="tn-auth-footer"><span>TradeNest Marketplace</span><Link href="/explore">Browse marketplace <ArrowRight size={14} aria-hidden="true" /></Link></footer>
      </section>
    </main>
  );
}

export function AuthPassword({ value, onChange, registration = false }: { value: string; onChange: (value: string) => void; registration?: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="tn-auth-field">
      <label htmlFor="tn-auth-password">Password</label>
      <div className="tn-auth-input-wrap">
        <LockKeyhole size={16} className="tn-auth-input-icon" aria-hidden="true" />
        <Input id="tn-auth-password" type={visible ? 'text' : 'password'} value={value} onChange={(event) => onChange(event.target.value)} autoComplete={registration ? 'new-password' : 'current-password'} placeholder={registration ? 'At least 8 characters' : 'Enter your password'} minLength={registration ? 8 : undefined} required />
        <button type="button" className="tn-auth-password-toggle" aria-label={visible ? 'Hide characters' : 'Show characters'} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}</button>
      </div>
    </div>
  );
}
