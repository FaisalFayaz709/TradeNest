'use client';

import { ArrowLeft, ArrowRight, Check, CheckCircle2, LockKeyhole, Package, ShieldCheck, Sparkles, Store, Truck } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { useSession } from '@/components/session-provider';
import { jsonData, TradeNestApiError } from '@/lib/api-client';
import type { SellerProfile } from '@/lib/api-types';
import './seller-onboarding.css';

const steps = [
  { title: 'Shop identity', detail: 'Give your shop a name', heading: 'Give your shop an identity.', intro: 'Choose the name shoppers will see alongside your products.' },
  { title: 'Shop operations', detail: 'Get ready for your first order', heading: 'Set up the essentials.', intro: 'Here is how your catalog, shipping and payments work once your store is open.' },
  { title: 'Review & open', detail: 'One last look before launch', heading: 'Ready to open your shop?', intro: 'Check your store name and account before creating your seller profile.' },
] as const;

function shopInitials(name: string) {
  return name.trim().split(/\s+/).map((word) => word[0] || '').join('').slice(0, 2).toUpperCase() || 'TN';
}

export function SellerOnboarding({ onComplete }: { onComplete: () => void }) {
  const { user } = useSession();
  const [step, setStep] = useState(0);
  const [storeName, setStoreName] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submitting = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const name = storeName.trim();
  const currentStep = steps[step] ?? steps[0];

  function move(next: number) {
    if (submitting.current || !Number.isInteger(next) || next < 0 || next >= steps.length) return;
    setStep(next);
    setError(null);
    if (next < 2) setAccepted(false);
    requestAnimationFrame(() => heading.current?.focus());
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    if (!name || name.length > 200) {
      setError('Enter a shop name between 1 and 200 characters.');
      return;
    }
    if (step < 2) { move(step + 1); return; }
    if (!accepted) return;
    submitting.current = true;
    setBusy(true);
    setError(null);
    try {
      // The current onboarding contract accepts only storeName. The server owns slug and status.
      await jsonData<SellerProfile>('seller/onboard', 'POST', { storeName: name });
      onComplete();
    } catch (value) {
      // A previous request may have completed despite a lost response. Reload the real profile.
      if (value instanceof TradeNestApiError && value.code === 'SELLER_PROFILE_ALREADY_EXISTS') onComplete();
      else setError(value instanceof Error ? value.message : 'Could not onboard seller.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <section className="so-shell" aria-label="Seller onboarding">
      <div className="so-layout">
        <aside className="so-rail">
          <div className="so-rail-top">
            <span className="so-eyebrow"><span /> THE START OF SOMETHING GOOD</span>
            <h2>Make it yours.<br /><em>Make it matter.</em></h2>
            <p>Give your business a home. We&apos;ll help you get ready for your first customer.</p>
            <div className="so-account"><CheckCircle2 size={18} aria-hidden="true" /><div><strong>Account details complete</strong><small>{user?.name}</small></div></div>
            <ol className="so-steps" aria-label="Onboarding progress">
              {steps.map((item, index) => <li key={item.title} className={index === step ? 'current' : index < step ? 'done' : ''} aria-current={index === step ? 'step' : undefined}>
                <span aria-hidden="true">{index < step ? <Check size={15} /> : `0${index + 1}`}</span><div><strong>{item.title}</strong><small>{item.detail}</small></div>
              </li>)}
            </ol>
          </div>
          <div className="so-rail-foot"><ShieldCheck size={22} aria-hidden="true" /><div><strong>Built on trust.</strong><small>Payment protection follows your order through the escrow workflow.</small></div></div>
        </aside>
        <section className="so-main" aria-labelledby="so-step-heading">
          <div className="so-progress"><span>STEP {step + 1} OF {steps.length}</span><div aria-hidden="true">{steps.map((item, index) => <span key={item.title} className={index <= step ? 'filled' : ''} />)}</div></div>
          <h2 id="so-step-heading" ref={heading} tabIndex={-1}>{currentStep.heading}</h2>
          <p className="so-intro">{currentStep.intro}</p>
          <form onSubmit={submit} className="so-form" aria-busy={busy}>
            {step === 0 && <>
              <label className="so-field">Shop name <span>Required</span><input name="storeName" required maxLength={200} value={storeName} placeholder="e.g. Willow & Clay" onChange={(event) => { setStoreName(event.target.value); setAccepted(false); setError(null); }} /><small>You can change your store name later in Settings.</small></label>
              <div className="so-note"><Store size={20} aria-hidden="true" /><div><strong>Your own shop identity</strong><p>TradeNest creates a unique shop identifier when you open your store. You can add products after setup.</p></div></div>
            </>}
            {step === 1 && <>
              <div className="so-note"><Package size={21} aria-hidden="true" /><div><strong>Build your collection</strong><p>Add product details, images, prices and stock from your seller workspace.</p></div></div>
              <div className="so-note"><Truck size={21} aria-hidden="true" /><div><strong>Prepare and ship orders</strong><p>When an eligible paid order arrives, create a shipment with the carrier and tracking information.</p></div></div>
              <div className="so-note gold"><ShieldCheck size={21} aria-hidden="true" /><div><strong>Protected payments</strong><p>Verified payments and escrow releases follow TradeNest&apos;s order and delivery rules.</p></div></div>
              <p className="so-helper">No additional operating details are required to open your shop.</p>
            </>}
            {step === 2 && <>
              <div className="so-review"><div><h3>Shop identity</h3><button type="button" disabled={busy} onClick={() => move(0)}>Edit</button></div><dl><dt>Shop name</dt><dd>{name}</dd><dt>Shop identifier</dt><dd>Assigned when you open</dd></dl></div>
              <div className="so-review"><div><h3>Seller account</h3></div><dl><dt>Name</dt><dd>{user?.name}</dd><dt>Email</dt><dd>{user?.email}</dd></dl></div>
              <div className="so-note"><LockKeyhole size={19} aria-hidden="true" /><div><strong>Your seller workspace</strong><p>Opening your shop creates your seller profile. It does not publish products or initiate any payment.</p></div></div>
              <label className="so-consent"><input type="checkbox" required checked={accepted} disabled={busy} onChange={(event) => setAccepted(event.target.checked)} /><span>I confirm my shop details are correct and I&apos;m ready to open my seller workspace.</span></label>
            </>}
            {error && <p className="so-error" role="alert">{error}</p>}
            <div className="so-actions">
              {step > 0 ? <button className="so-secondary" type="button" disabled={busy} onClick={() => move(step - 1)}><ArrowLeft size={16} aria-hidden="true" /> Back</button> : <span className="so-helper">You can review before saving.</span>}
              <button type="submit" className="so-primary" disabled={busy || (step === 2 && !accepted)}>{busy ? 'Opening your shop…' : step === 2 ? 'Open my shop' : 'Continue'} <ArrowRight size={17} aria-hidden="true" /></button>
            </div>
          </form>
        </section>
        <aside className="so-preview" aria-label="Live shop identity preview">
          <span className="so-kicker"><Sparkles size={14} aria-hidden="true" /> LIVE SHOP PREVIEW</span>
          <div className="so-store-card"><div className="so-cover"><span>INDEPENDENT MAKERS</span><i /><i /><i /></div><div className="so-store-body"><span className="so-shop-mark" aria-hidden="true">{shopInitials(name)}</span><h3>{name || 'Your shop name'}</h3><span className="so-preview-meta"><Store size={13} aria-hidden="true" /> TradeNest seller</span><p>Introduce the products that make your business yours.</p><div className="so-preview-line"><Package size={16} aria-hidden="true" /> Your collection will appear here.</div></div></div>
          <p className="so-preview-caption">An illustrative preview of your shop identity, not a published storefront.</p>
        </aside>
      </div>
      <footer className="so-footer"><span>TradeNest · Seller onboarding</span><span>Your store is created only when you confirm.</span></footer>
    </section>
  );
}
