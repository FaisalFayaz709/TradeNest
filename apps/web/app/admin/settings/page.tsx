'use client';

import { useState } from 'react';
import { BrainCircuit, CreditCard, LockKeyhole, Server, ShieldCheck, UserRound } from 'lucide-react';
import { AdminShell } from '@/components/admin/admin-shell';
import { useSession } from '@/components/session-provider';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import '@/components/admin/review-tools.css';

const settings = [
  { id:'authority', title:'Marketplace authority', label:'Marketplace', icon:ShieldCheck, text:'NestJS owns business and financial rules; the Admin UI cannot directly mutate database state.' },
  { id:'finance', title:'Financial truth', label:'Payments & escrow', icon:CreditCard, text:'Payment success comes only from verified provider state. Escrow transitions remain transactional, idempotent, and audited.' },
  { id:'ai', title:'AI boundary', label:'AI & risk', icon:BrainCircuit, text:'The AI service remains internal and advisory. Recommendations, pricing suggestions, and fraud scores cannot silently mutate critical business data.' },
  { id:'deployment', title:'Deployment configuration', label:'Infrastructure', icon:Server, text:'Secrets, metrics access, provider credentials, database URLs, and infrastructure configuration stay in deployment/runtime configuration—not in this browser surface.' },
] as const;
type Section = 'profile' | typeof settings[number]['id'];
export default function AdminSettingsPage(){return <AdminShell title="Settings" description="Workspace preferences, account identity and operational boundaries."><AdminSettings/></AdminShell>;}
function AdminSettings(){
  const {user}=useSession();const [section,setSection]=useState<Section>('profile');
  const active=settings.find(s=>s.id===section);
  return <div className="tn-review-page"><div className="tn-settings-layout"><nav className="tn-settings-nav" aria-label="Settings sections"><button type="button" aria-pressed={section==='profile'} onClick={()=>setSection('profile')}><UserRound size={17}/> Profile</button>{settings.map(s=><button key={s.id} type="button" aria-pressed={section===s.id} onClick={()=>setSection(s.id)}><s.icon size={17}/>{s.label}</button>)}</nav><div className="grid min-w-0 gap-4">
    {section==='profile'&&<Card className="tn-review-panel"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="tn-review-kicker">ACCOUNT IDENTITY</p><h2>Workspace preferences.</h2><p className="tn-review-muted">Your signed-in administrator account.</p></div><span className="tn-settings-avatar" aria-hidden="true">{user?.name.trim().split(/\s+/).slice(0,2).map(s=>s.charAt(0)).join('').toUpperCase()||'A'}</span></div><dl className="tn-settings-facts"><div><dt>Full name</dt><dd>{user?.name??'—'}</dd></div><div><dt>Email address</dt><dd>{user?.email??'—'}</dd></div><div><dt>Role</dt><dd><Badge tone="neutral">{user?.role??'—'}</Badge></dd></div></dl><p className="tn-review-muted">Account identity is shown from the authenticated session. This settings screen does not change account permissions.</p></Card>}
    {active&&<Card className="tn-review-panel"><div className="flex items-center gap-3"><span className="tn-settings-icon"><active.icon size={22}/></span><div><p className="tn-review-kicker">OPERATIONAL POLICY</p><h2>{active.title}</h2></div></div><p className="tn-review-muted">{active.text}</p><Badge tone="neutral" className="w-fit">Read only</Badge></Card>}
    <Card className="tn-review-panel"><div className="flex items-center gap-2"><LockKeyhole size={18}/><strong>Protected configuration</strong></div><p className="tn-review-muted">System settings are managed outside this browser. No mutable system-settings endpoint is available, so this workspace exposes information only.</p></Card>
  </div></div></div>;
}
