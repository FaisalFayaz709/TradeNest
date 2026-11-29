'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, FileText, History, LockKeyhole, MessageSquare, ShieldCheck } from 'lucide-react';
import '@/components/admin/review-tools.css';
import { AdminShell } from '@/components/admin/admin-shell';
import { ErrorNotice } from '@/components/error-notice';
import { LoadingState } from '@/components/loading-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { apiData, apiRequest, idempotencyKey } from '@/lib/api-client';
import type { Dispute } from '@/lib/api-types';

export default function AdminDisputeDetailPage() {
  const { id } = useParams<{ id: string }>();
  // A different dispute gets a separate component and idempotency-key scope.
  return <DisputeDetail key={id} id={id} />;
}

function DisputeDetail({ id }: { id: string }) {
  const [dispute, setDispute] = useState<Dispute | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [refundPending, setRefundPending] = useState(false);
  const busyRef = useRef(false);
  const keys = useRef(new Map<string, string>());

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const result = await apiData<Dispute>(`disputes/${id}`);
        if (active) setDispute(result);
      } catch (value) {
        if (active) setError(value instanceof Error ? value.message : 'Could not load dispute.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [id]);

  async function resolve(resolution: 'REFUND_BUYER' | 'RELEASE_TO_SELLER') {
    if (!id || busyRef.current || dispute?.status !== 'OPEN') return;
    busyRef.current = true;
    setBusy(resolution);
    setError(null);
    const key = keys.current.get(resolution) || idempotencyKey(`admin-dispute-${id}-${resolution.toLowerCase()}`);
    keys.current.set(resolution, key);
    try {
      const outcome = await apiRequest<{ data: Dispute; meta?: { financialOutcome?: string } }>(
        `admin/disputes/${id}/resolve`,
        { method: 'POST', body: JSON.stringify({ resolution }), headers: { 'Idempotency-Key': key } },
      );
      // A successful refund command means QUEUED, not refunded: the provider's
      // confirmed outcome is applied later by the escrow reconciler.
      if (outcome.meta?.financialOutcome === 'PENDING_PROVIDER_CONFIRMATION') setRefundPending(true);
      setDispute(await apiData<Dispute>(`disputes/${id}`));
      keys.current.delete(resolution);
    } catch (value) {
      // Keep the same key after an ambiguous failure, so retries are idempotent.
      setError(value instanceof Error ? value.message : 'Could not resolve dispute.');
    } finally {
      busyRef.current = false;
      setBusy(null);
    }
  }

  return (
    <AdminShell title="Dispute review" description="Review the conversation and evidence before recording an authorized decision." action={<Button asChild variant="outline"><Link href="/admin/disputes"><ArrowLeft size={16}/> Case inbox</Link></Button>}>
      {error ? <ErrorNotice message={error} /> : null}
      {loading ? <LoadingState label="Loading dispute…" /> : !dispute ? (
        <p className="text-sm text-[var(--tradenest-text-secondary)]">Dispute details are not available.</p>
      ) : (
        <div className="tn-review-page">
          <div className="tn-review-hero"><p className="tn-review-kicker"><ShieldCheck size={16}/> FAIR RESOLUTION</p><h2>Listen to both sides.<br/><em>Protect every transaction.</em></h2><p>{dispute.status === 'OPEN' ? 'Normal escrow release is blocked while the dispute is open. Review both sides before resolving the case.' : 'A resolution has been recorded by the backend.'}</p><div className="tn-report-meta"><span>Opened {new Date(dispute.openedAt).toLocaleString()}</span><span>{dispute.status}</span></div></div>
          <nav className="tn-case-nav" aria-label="Case sections"><a href="#case-details"><ShieldCheck size={16}/> Case overview</a><a href="#case-conversation"><MessageSquare size={16}/> Conversation ({dispute.messages.length})</a><a href="#case-evidence"><FileText size={16}/> Evidence ({dispute.evidence.length})</a><a href="#case-history"><History size={16}/> History</a></nav>
          <Card id="case-details" className="tn-review-panel">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="break-words text-xl font-semibold text-[var(--tradenest-navy)]">{dispute.reason}</h2>
                <p className="mt-1 break-all text-xs text-[var(--tradenest-text-secondary)]">Order {dispute.orderId}</p>
              </div>
              <Badge tone={dispute.status === 'OPEN' ? 'warning' : 'success'}>{dispute.status}</Badge>
            </div>
            <dl className="tn-settings-facts"><div><dt>Buyer ID</dt><dd>{dispute.buyerId}</dd></div><div><dt>Seller ID</dt><dd>{dispute.sellerId}</dd></div><div><dt>Case ID</dt><dd>{dispute.id}</dd></div></dl>
            <p className="whitespace-pre-wrap break-words text-sm leading-6">{dispute.description}</p>
            <Link className="tn-review-link" href={`/admin/orders/${dispute.orderId}`}>Inspect linked order <ArrowRight size={16}/></Link>
            <div className="tn-case-lock"><LockKeyhole size={22}/><div><strong>{dispute.status === 'OPEN' ? 'Resolution decision' : 'Resolution recorded'}</strong><p>{dispute.status === 'OPEN' ? 'Review all available evidence before choosing an outcome. Refunds require provider confirmation.' : 'The decision below is read from the current case record.'}</p></div></div>
            {dispute.status === 'OPEN' && refundPending ? (
              <p role="status" className="mt-6 text-sm text-[var(--tradenest-text-secondary)]">
                Refund requested. Awaiting payment provider confirmation; this dispute is not yet resolved.
              </p>
            ) : dispute.status === 'OPEN' ? (
              <div className="mt-6 flex flex-wrap gap-3">
                <Button variant="danger" disabled={busy !== null} onClick={() => void resolve('REFUND_BUYER')}>
                  {busy === 'REFUND_BUYER' ? 'Resolving…' : 'Refund buyer'}
                </Button>
                <Button variant="secondary" disabled={busy !== null} onClick={() => void resolve('RELEASE_TO_SELLER')}>
                  {busy === 'RELEASE_TO_SELLER' ? 'Resolving…' : 'Release to seller'}
                </Button>
              </div>
            ) : (
              <p className="mt-5 text-sm font-medium text-[var(--tradenest-navy)]">Resolution: {dispute.resolution?.replaceAll('_', ' ')}</p>
            )}
          </Card>
          <Card id="case-conversation" className="tn-review-panel"><p className="tn-review-kicker">CASE CONVERSATION</p>
            <h2>Conversation</h2>
            <div className="mt-4 grid gap-3">
              {dispute.messages.length ? dispute.messages.map((message) => (
                <div key={message.id} className="tn-case-message">
                  <p className="break-words text-xs text-[var(--tradenest-text-secondary)]">{message.authorId === dispute.buyerId ? 'Buyer' : message.authorId === dispute.sellerId ? 'Seller' : 'Participant'} · {message.authorId.slice(0, 12)}… · {new Date(message.createdAt).toLocaleString()}</p>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm">{message.body}</p>
                </div>
              )) : <p className="text-sm text-[var(--tradenest-text-secondary)]">No messages.</p>}
            </div>
          </Card>
          <Card id="case-evidence" className="tn-review-panel"><p className="tn-review-kicker">SUPPORTING DOCUMENTS</p>
            <h2>Evidence</h2>
            <div className="mt-4 grid gap-2">
              {dispute.evidence.length ? dispute.evidence.map((evidence) => (
                <a key={evidence.id} href={evidence.url} target="_blank" rel="noreferrer" className="tn-case-file">
                  <FileText size={20}/><span><strong>{evidence.fileName || evidence.objectKey}</strong><small>{new Date(evidence.createdAt).toLocaleString()} · {evidence.mimeType || "Attachment"}</small></span><ArrowRight size={16}/>
                </a>
              )) : <p className="text-sm text-[var(--tradenest-text-secondary)]">No evidence uploaded.</p>}
            </div>
          </Card>
          <Card id="case-history" className="tn-review-panel"><p className="tn-review-kicker">RECORDED ACTIVITY</p><h2>Case history</h2><dl className="tn-settings-facts"><div><dt>Opened</dt><dd>{new Date(dispute.openedAt).toLocaleString()}</dd></div><div><dt>Last updated</dt><dd>{new Date(dispute.updatedAt).toLocaleString()}</dd></div>{dispute.resolvedAt && <div><dt>Resolved</dt><dd>{new Date(dispute.resolvedAt).toLocaleString()}</dd></div>}{dispute.resolvedBy && <div><dt>Resolved by</dt><dd>{dispute.resolvedBy}</dd></div>}</dl><p className="tn-review-muted">Timestamps from the current case record, not a complete audit log.</p></Card>
        </div>
      )}
    </AdminShell>
  );
}
