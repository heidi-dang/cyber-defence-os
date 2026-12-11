import { useEffect, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { Link, Route, Router as WouterRouter, Switch, useLocation } from 'wouter';
import { AlertTriangle, ArrowRight, Activity, Bell, Check, CircleHelp, Clock3, Computer, FileClock, Fingerprint, LayoutDashboard, ListFilter, LockKeyhole, Menu, Monitor, Search, Shield, ShieldAlert, ShieldCheck, UserRound, X } from 'lucide-react';

type Severity = 'Critical' | 'High' | 'Medium' | 'Low';
type IncidentStatus = 'Open' | 'Investigating' | 'Resolved';
type Evidence = { id: string; source: string; eventType: string; timestamp: string; summary: string; sourceRef: string };
type Incident = { id: string; title: string; severity: Severity; status: IncidentStatus; confidence: number; createdAt: string; summary: string; affectedIdentities: string[]; affectedAssets: string[]; evidence: Evidence[]; notes: string[] };
type Asset = { id: string; hostname: string; platform: string; owner: string; protectionStatus: string; risk: string; lastSeen: string };
type Identity = { id: string; name: string; email: string; role: string; risk: string; lastSignIn: string };
type Integration = { id: string; name: string; category: string; sampleStatus: string; lastSync: string; coverageNote: string };
type AuditEntry = { id: string; timestamp: string; actor: string; action: string; target: string; result: string };

const fixtureNotice = 'Synthetic sample data · Fictional organisation · No live connections';
const incidentsFixture: Incident[] = [
  { id: 'INC-2048', title: 'Unusual sign-in from a new location', severity: 'High', status: 'Investigating', confidence: 87, createdAt: '2025-06-18 09:42 AEST', summary: 'A sign-in to a privileged mailbox was recorded from an unfamiliar network location, followed by an inbox rule change. This is a fictional alert for demonstration purposes.', affectedIdentities: ['Evelyn Hart'], affectedAssets: ['FIN-MBP-014'], notes: [], evidence: [
    { id: 'EV-8821', source: 'Microsoft 365 sample', eventType: 'Sign-in', timestamp: '18 Jun · 09:38 AEST', summary: 'Successful sign-in; new source network compared with fictional baseline.', sourceRef: 'SAMPLE-LOGIN-8821' },
    { id: 'EV-8822', source: 'Microsoft 365 sample', eventType: 'Mailbox rule', timestamp: '18 Jun · 09:41 AEST', summary: 'Forwarding rule created for a selected message pattern.', sourceRef: 'SAMPLE-MBX-8822' },
    { id: 'EV-8823', source: 'Analyst correlation', eventType: 'Correlation', timestamp: '18 Jun · 09:42 AEST', summary: 'Sign-in and mailbox change grouped into one sample incident.', sourceRef: 'SAMPLE-CORR-2048' },
  ] },
  { id: 'INC-2047', title: 'Repeated failed authentication attempts', severity: 'Medium', status: 'Open', confidence: 74, createdAt: '2025-06-18 08:16 AEST', summary: 'A fictional user account recorded multiple failed sign-in attempts within a short period. No successful sign-in is associated with this sample event.', affectedIdentities: ['Lachlan Price'], affectedAssets: ['OPS-WIN-022'], notes: [], evidence: [
    { id: 'EV-8811', source: 'Microsoft 365 sample', eventType: 'Authentication', timestamp: '18 Jun · 08:11 AEST', summary: 'Seven failed sign-in attempts across a 4 minute window.', sourceRef: 'SAMPLE-AUTH-8811' },
    { id: 'EV-8812', source: 'Analyst correlation', eventType: 'Correlation', timestamp: '18 Jun · 08:16 AEST', summary: 'Attempts exceed the illustrative sample threshold.', sourceRef: 'SAMPLE-CORR-2047' },
  ] },
  { id: 'INC-2046', title: 'Endpoint protection reporting gap', severity: 'Low', status: 'Open', confidence: 96, createdAt: '2025-06-17 16:05 AEST', summary: 'The sample endpoint has not reported a protection status in the fictional inventory window. No live endpoint has been queried.', affectedIdentities: ['Mia Chen'], affectedAssets: ['STUDIO-MAC-009'], notes: [], evidence: [
    { id: 'EV-8794', source: 'Endpoint sample', eventType: 'Heartbeat', timestamp: '17 Jun · 16:05 AEST', summary: 'Last sample heartbeat is outside the illustrative reporting window.', sourceRef: 'SAMPLE-ENDP-8794' },
  ] },
  { id: 'INC-2045', title: 'Privileged role assignment changed', severity: 'Critical', status: 'Resolved', confidence: 91, createdAt: '2025-06-17 11:22 AEST', summary: 'A fictional directory role was assigned outside the sample change window. Analyst notes record a planned maintenance explanation.', affectedIdentities: ['Noah Bennett'], affectedAssets: ['IDP-TENANT-01'], notes: ['Demo analyst: confirmed planned directory maintenance in the fictional change log.'], evidence: [
    { id: 'EV-8774', source: 'Identity sample', eventType: 'Role change', timestamp: '17 Jun · 11:19 AEST', summary: 'Directory role assignment observed in the sample event stream.', sourceRef: 'SAMPLE-ID-8774' },
    { id: 'EV-8775', source: 'Analyst correlation', eventType: 'Case note', timestamp: '17 Jun · 11:22 AEST', summary: 'Maintenance context recorded; sample case marked resolved.', sourceRef: 'SAMPLE-CORR-2045' },
  ] },
  { id: 'INC-2044', title: 'Suspicious attachment blocked', severity: 'High', status: 'Investigating', confidence: 82, createdAt: '2025-06-16 14:51 AEST', summary: 'A fictional email attachment was blocked in the sample telemetry. This record does not represent a real file or environment.', affectedIdentities: ['Sophie Ward'], affectedAssets: ['SALES-WIN-003'], notes: [], evidence: [
    { id: 'EV-8741', source: 'Endpoint sample', eventType: 'File event', timestamp: '16 Jun · 14:49 AEST', summary: 'Sample attachment marked blocked by the fictional endpoint source.', sourceRef: 'SAMPLE-ENDP-8741' },
  ] },
];
const assets: Asset[] = [
  { id: 'AST-101', hostname: 'FIN-MBP-014', platform: 'macOS 14.5', owner: 'Evelyn Hart', protectionStatus: 'Reporting', risk: 'Elevated', lastSeen: '18 Jun · 09:41 AEST' },
  { id: 'AST-102', hostname: 'OPS-WIN-022', platform: 'Windows 11', owner: 'Lachlan Price', protectionStatus: 'Reporting', risk: 'Moderate', lastSeen: '18 Jun · 08:17 AEST' },
  { id: 'AST-103', hostname: 'STUDIO-MAC-009', platform: 'macOS 13.6', owner: 'Mia Chen', protectionStatus: 'Stale sample', risk: 'Elevated', lastSeen: '17 Jun · 16:05 AEST' },
  { id: 'AST-104', hostname: 'SALES-WIN-003', platform: 'Windows 11', owner: 'Sophie Ward', protectionStatus: 'Reporting', risk: 'Moderate', lastSeen: '18 Jun · 08:52 AEST' },
  { id: 'AST-105', hostname: 'IDP-TENANT-01', platform: 'Cloud identity', owner: 'Noah Bennett', protectionStatus: 'Sample only', risk: 'Low', lastSeen: '18 Jun · 09:30 AEST' },
  { id: 'AST-106', hostname: 'ENG-MBP-018', platform: 'macOS 14.4', owner: 'Ari Patel', protectionStatus: 'Reporting', risk: 'Low', lastSeen: '18 Jun · 09:25 AEST' },
];
const identities: Identity[] = [
  { id: 'ID-301', name: 'Evelyn Hart', email: 'evelyn.hart@wattleandco.example', role: 'Finance lead', risk: 'Elevated', lastSignIn: '18 Jun · 09:38 AEST' },
  { id: 'ID-302', name: 'Lachlan Price', email: 'lachlan.price@wattleandco.example', role: 'Operations', risk: 'Moderate', lastSignIn: '18 Jun · 08:04 AEST' },
  { id: 'ID-303', name: 'Mia Chen', email: 'mia.chen@wattleandco.example', role: 'Design', risk: 'Elevated', lastSignIn: '17 Jun · 15:49 AEST' },
  { id: 'ID-304', name: 'Sophie Ward', email: 'sophie.ward@wattleandco.example', role: 'Sales', risk: 'Moderate', lastSignIn: '18 Jun · 08:51 AEST' },
  { id: 'ID-305', name: 'Noah Bennett', email: 'noah.bennett@wattleandco.example', role: 'IT administrator', risk: 'Low', lastSignIn: '18 Jun · 09:30 AEST' },
  { id: 'ID-306', name: 'Ari Patel', email: 'ari.patel@wattleandco.example', role: 'Engineering', risk: 'Low', lastSignIn: '18 Jun · 09:24 AEST' },
];
const integrations: Integration[] = [
  { id: 'INT-01', name: 'Microsoft 365', category: 'Identity & collaboration', sampleStatus: 'Sample data available', lastSync: '18 Jun 2025 · 09:45 AEST', coverageNote: 'Illustrative sign-in and mailbox event records. No tenant is connected.' },
  { id: 'INT-02', name: 'Endpoint activity', category: 'Device signals', sampleStatus: 'Sample data available', lastSync: '18 Jun 2025 · 09:41 AEST', coverageNote: 'Fictional Windows and macOS endpoint records. No agent or device has reported to this demo.' },
];
const auditEntries: AuditEntry[] = [
  { id: 'AUD-501', timestamp: '18 Jun · 09:42:18 AEST', actor: 'System sample', action: 'Grouped evidence into incident', target: 'INC-2048', result: 'Sample record created' },
  { id: 'AUD-500', timestamp: '18 Jun · 09:41:02 AEST', actor: 'System sample', action: 'Recorded mailbox rule event', target: 'EV-8822', result: 'Sample event' },
  { id: 'AUD-499', timestamp: '18 Jun · 09:38:44 AEST', actor: 'System sample', action: 'Recorded sign-in event', target: 'EV-8821', result: 'Sample event' },
  { id: 'AUD-498', timestamp: '18 Jun · 09:12:09 AEST', actor: 'Demo analyst', action: 'Reviewed incident evidence', target: 'INC-2047', result: 'Review recorded locally' },
  { id: 'AUD-497', timestamp: '18 Jun · 08:16:31 AEST', actor: 'System sample', action: 'Created authentication alert', target: 'INC-2047', result: 'Sample record created' },
  { id: 'AUD-496', timestamp: '17 Jun · 16:05:20 AEST', actor: 'System sample', action: 'Recorded endpoint reporting gap', target: 'INC-2046', result: 'Sample event' },
];
const navItems = [
  { path: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { path: '/incidents', label: 'Incidents', icon: ShieldAlert, count: '05' },
  { path: '/assets', label: 'Assets & identities', icon: Computer },
  { path: '/integrations', label: 'Integrations', icon: Activity },
  { path: '/audit', label: 'Audit trail', icon: FileClock },
];
const pages: Record<string, { title: string; eyebrow: string; sub: string }> = {
  '/dashboard': { title: 'Security overview', eyebrow: 'Operations / Overview', sub: 'A clear view of this fictional environment.' },
  '/incidents': { title: 'Incident queue', eyebrow: 'Operations / Incidents', sub: 'Review sample detections and record demo-only analyst context.' },
  '/assets': { title: 'Assets & identities', eyebrow: 'Inventory / Sample records', sub: 'Fictional endpoints and identities associated with this demo.' },
  '/integrations': { title: 'Integration coverage', eyebrow: 'Configuration / Sample sources', sub: 'Illustrative event sources. Nothing is connected to a customer environment.' },
  '/audit': { title: 'Audit trail', eyebrow: 'Governance / Sample history', sub: 'A read-only timeline of fictional system and analyst events.' },
};

function dateLabel() { return new Intl.DateTimeFormat('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Australia/Sydney' }).format(new Date()); }
function StatusPill({ value }: { value: string }) {
  let cls = 'status-open';
  if (value === 'Investigating') cls = 'status-investigating';
  if (value === 'Resolved' || value === 'Reporting' || value === 'Sample data available') cls = 'status-resolved';
  if (value === 'Stale sample') cls = 'severity-medium';
  return <span className={`inline-flex rounded px-2 py-1 text-[11px] font-semibold ${cls}`}>{value}</span>;
}
function SeverityPill({ value }: { value: string }) { return <span className={`inline-flex rounded px-2 py-1 text-[11px] font-semibold severity-${value.toLowerCase()}`}>{value}</span>; }
function SampleLabel({ children = 'SAMPLE' }: { children?: string }) { return <span className="eyebrow rounded-sm border border-[#d4c5a9] bg-[#f4eddf] px-1.5 py-1 text-[#7b6038]">{children}</span>; }

function AppShell({ children }: { children: ReactNode }) {
  const [path] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  return <div className="app-shell flex bg-[#f5f4ef] text-[#253346]">
    <aside className={`fixed inset-y-0 left-0 z-30 flex w-[248px] flex-col bg-[#1f3042] text-[#e9edf0] transition-transform lg:static lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`} aria-label="Primary navigation">
      <div className="flex h-[74px] items-center gap-3 border-b border-white/10 px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#367b68]"><Shield size={20} strokeWidth={1.8}/></div>
        <div><div className="text-[14px] font-extrabold tracking-tight text-white">Cyber Defence OS</div><div className="mono mt-0.5 text-[9px] tracking-[.1em] text-[#aab8c3]">AU · ANALYST CONSOLE</div></div>
      </div>
      <div className="mx-4 mt-5 rounded-md border border-[#dbb77b]/30 bg-[#b88237]/10 px-3 py-2.5">
        <div className="flex items-center gap-2 text-[11px] font-bold text-[#e6c795]"><AlertTriangle size={13}/> DEMO ENVIRONMENT</div>
        <div className="mt-1.5 text-[10px] leading-relaxed text-[#b9c4cb]">Fictional records only. No live systems connected.</div>
      </div>
      <div className="px-6 pb-2 pt-7 eyebrow text-[#8797a5]">Workspace</div>
      <nav className="space-y-1 px-3">
        {navItems.map(({ path: href, label, icon: Icon, count }) => <Link key={href} href={href} onClick={() => setMobileOpen(false)} aria-current={path === href ? 'page' : undefined} className="nav-link flex h-10 items-center gap-3 rounded-md px-3 text-[12px] font-semibold text-[#c0cbd2]" data-testid={`link-nav-${href.slice(1)}`}><Icon size={16} strokeWidth={1.8}/><span className="flex-1">{label}</span>{count && <span className="mono rounded bg-white/10 px-1.5 py-0.5 text-[9px] text-[#d3dce1]">{count}</span>}</Link>)}
      </nav>
      <div className="mt-auto border-t border-white/10 p-4">
        <div className="flex items-center gap-3 rounded-md px-2 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#3b5161] text-[11px] font-bold text-[#e5edf0]">DA</div>
          <div className="min-w-0 flex-1"><div className="text-[11px] font-bold">Demo analyst</div><div className="mono text-[9px] text-[#9baab5]">LOCAL SESSION</div></div>
          <button disabled title="Help is not connected in this demo" className="cursor-not-allowed rounded p-1 text-[#aab8c3] opacity-60" aria-label="Help unavailable in demo" data-testid="button-help"><CircleHelp size={15}/></button>
        </div>
        <div className="px-2 pt-2 text-[9px] leading-relaxed text-[#82929f]">Demonstration interface · v0.1</div>
      </div>
    </aside>
    {mobileOpen && <button aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-20 bg-[#152333]/50 lg:hidden" data-testid="button-close-navigation"/>}
    <div className="flex min-w-0 flex-1 flex-col">
      <header className="sticky top-0 z-10 flex h-[62px] items-center justify-between border-b border-[#dfe2e1] bg-[#fafaf7]/95 px-4 backdrop-blur sm:px-7">
        <div className="flex items-center gap-3">
          <button className="rounded border border-[#d9dedf] p-2 text-[#35465a] lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation" data-testid="button-open-navigation"><Menu size={17}/></button>
          <span className="eyebrow hidden text-[#78838d] sm:block">{pages[path]?.eyebrow || 'Cyber Defence OS'}</span>
          <span className="hidden text-[#bbc1c2] sm:block">/</span><span className="text-[11px] font-semibold text-[#465565]">Wattle & Co. <span className="font-normal text-[#8a949b]">· Demo workspace</span></span>
        </div>
        <div className="flex items-center gap-3">
          <span className="mono hidden text-[10px] text-[#79858d] md:block">{dateLabel()} · AEST</span>
          <button disabled className="relative rounded border border-[#dfe2e1] p-2 text-[#849099] opacity-60" aria-label="Notifications unavailable in demo" title="Notifications are not connected in this demo"><Bell size={15}/></button>
          <div className="h-7 w-7 rounded-full border border-[#cfd8d7] bg-[#e7efea] text-center text-[10px] font-bold leading-7 text-[#376957]" aria-label="Demo analyst">DA</div>
        </div>
      </header>
      <main className="w-full flex-1 px-4 py-6 sm:px-7 sm:py-8">
        <div className="mx-auto max-w-[1440px]">{children}</div>
      </main>
      <footer className="flex flex-col gap-1 border-t border-[#e0e2df] px-5 py-3 text-[10px] text-[#7f888d] sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <span>Cyber Defence OS · Demonstration environment · All records are synthetic</span><span>No customer connections · No live telemetry · No response execution</span>
      </footer>
    </div>
  </div>;
}

function PageHeading({ path, action }: { path: string; action?: ReactNode }) {
  const page = pages[path];
  return <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
    <div><div className="mb-2 flex items-center gap-2"><SampleLabel/><span className="eyebrow text-[#929b9d]">{page.eyebrow}</span></div><h1 className="text-[26px] font-extrabold tracking-[-.04em] text-[#253346] sm:text-[30px]">{page.title}</h1><p className="mt-1 text-[12px] text-[#74808a]">{page.sub}</p></div>
    {action}
  </div>;
}
function DemoBanner() { return <div className="mb-6 flex items-start gap-3 rounded-md border border-[#e5d5b7] bg-[#f9f3e7] px-4 py-3 text-[#765d34]"><LockKeyhole size={15} className="mt-0.5 shrink-0"/><div className="text-[11px] leading-relaxed"><strong>Demo only.</strong> This console uses synthetic sample records. It is not connected to customer systems; no action here can contain a threat, disable an account, or change a device.</div></div>; }
function SectionTitle({ title, note, right }: { title: string; note?: string; right?: React.ReactNode }) { return <div className="mb-3 flex items-center justify-between gap-3"><div><h2 className="text-[13px] font-bold text-[#314153]">{title}</h2>{note && <p className="mt-0.5 text-[10px] text-[#889198]">{note}</p>}</div>{right}</div>; }

function Dashboard({ incidents }: { incidents: Incident[] }) {
  const open = incidents.filter(i => i.status !== 'Resolved').length;
  const active = incidents.filter(i => i.status === 'Investigating').length;
  const latest = incidents.slice(0, 4);
  return <div className="fade-in"><PageHeading path="/dashboard"/><DemoBanner/>
    <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <MetricCard label="Open incidents" value={String(open).padStart(2, '0')} detail="Across sample records" icon={ShieldAlert} tone="amber"/>
      <MetricCard label="Under investigation" value={String(active).padStart(2, '0')} detail="Analyst status, demo only" icon={Search} tone="blue"/>
      <MetricCard label="Assets in inventory" value="06" detail="Windows, macOS & identity" icon={Monitor} tone="green"/>
      <MetricCard label="Sample sources" value="02" detail="No connected integrations" icon={Activity} tone="slate"/>
    </div>
    <div className="grid gap-5 xl:grid-cols-[1.45fr_1fr]">
      <section className="panel p-4 sm:p-5">
        <SectionTitle title="Priority incidents" note="Recent sample detections for analyst review" right={<Link href="/incidents" className="flex items-center gap-1 text-[10px] font-bold text-[#39735f]" data-testid="link-all-incidents">View incident queue <ArrowRight size={13}/></Link>}/>
        <div className="mt-4 divide-y divide-[#edf0ee]">
          {latest.map(i => <Link key={i.id} href={`/incidents?selected=${i.id}`} className="group flex items-start gap-3 py-3 first:pt-1 last:pb-1" data-testid={`row-priority-${i.id}`}>
            <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[#f1f2ed] text-[#697780]"><ShieldAlert size={14}/></div>
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="mono text-[10px] text-[#77838c]">{i.id}</span><SeverityPill value={i.severity}/><StatusPill value={i.status}/></div><div className="mt-1 text-[12px] font-bold text-[#334355] group-hover:text-[#367b68]">{i.title}</div><div className="mt-1 line-clamp-1 text-[10px] text-[#828d94]">{i.summary}</div></div>
            <span className="mono hidden whitespace-nowrap text-[9px] text-[#9aa2a5] sm:block">{i.createdAt.slice(0, 11)}</span>
          </Link>)}
        </div>
      </section>
      <div className="space-y-5">
        <section className="panel p-4 sm:p-5">
          <SectionTitle title="Coverage snapshot" note="Sample inventory coverage only"/>
          <div className="space-y-4 pt-2">
            <Coverage label="Endpoint records" numerator="4" denominator="5" percent={80} note="Fictional device sample set"/>
            <Coverage label="Identity records" numerator="6" denominator="6" percent={100} note="Illustrative users only"/>
            <Coverage label="Integration sources" numerator="2" denominator="2" percent={100} note="Sample sources, not connected"/>
          </div>
          <div className="mt-4 border-t border-[#edf0ee] pt-3 text-[10px] leading-relaxed text-[#8a9294]">Coverage figures describe this fixed fixture set. They are not measurements of protection or customer risk.</div>
        </section>
        <section className="panel p-4 sm:p-5">
          <SectionTitle title="Recent activity" note="Latest synthetic events"/>
          <div className="mt-2 space-y-4">
            {auditEntries.slice(0, 3).map((e, n) => <div className="flex gap-3" key={e.id} data-testid={`activity-${e.id}`}><div className="flex flex-col items-center"><span className={`mt-1 h-2 w-2 rounded-full ${n === 0 ? 'bg-[#367b68]' : 'bg-[#c3cdca]'}`}/>{n < 2 && <span className="mt-1 h-6 w-px bg-[#e4e8e5]"/>}</div><div className="flex-1"><div className="text-[11px] font-semibold text-[#3a4a5a]">{e.action}</div><div className="mt-0.5 text-[10px] text-[#869096]">{e.target} · {e.actor}</div></div><span className="mono whitespace-nowrap text-[9px] text-[#939c9f]">{e.timestamp.slice(0, 10)}</span></div>)}
          </div>
        </section>
      </div>
    </div>
    <section className="mt-5 rounded-md border border-[#e1e4e1] bg-[#eeefea] px-4 py-3"><div className="flex items-center gap-2 text-[10px] font-bold text-[#56645e]"><Check size={13}/> EVIDENCE-FIRST BY DESIGN</div><p className="mt-1 text-[10px] text-[#77827e]">Each incident links to its underlying sample events. Confidence is a fixture attribute, not a live model score.</p></section>
  </div>;
}
function MetricCard({ label, value, detail, icon: Icon, tone }: { label: string; value: string; detail: string; icon: typeof Shield; tone: string }) {
  const colors: Record<string, string> = { amber: 'bg-[#f6eee1] text-[#956b2c]', blue: 'bg-[#e8eff3] text-[#456b7f]', green: 'bg-[#e6f0e9] text-[#3d7861]', slate: 'bg-[#ecefee] text-[#68777d]' };
  return <div className="panel p-4" data-testid={`metric-${label.toLowerCase().replaceAll(' ', '-')}`}><div className="flex items-center justify-between"><span className="text-[10px] font-semibold text-[#7e898f]">{label}</span><span className={`flex h-7 w-7 items-center justify-center rounded ${colors[tone]}`}><Icon size={14}/></span></div><div className="mt-3 text-[28px] font-extrabold leading-none tracking-[-.04em] text-[#2d3c4e]">{value}</div><div className="mt-2 text-[9px] text-[#8b9499]">{detail}</div></div>;
}
function Coverage({ label, numerator, denominator, percent, note }: { label: string; numerator: string; denominator: string; percent: number; note: string }) { return <div><div className="mb-1.5 flex items-center justify-between"><span className="text-[11px] font-semibold text-[#506071]">{label}</span><span className="mono text-[10px] text-[#56666b]">{numerator}<span className="text-[#9da5a7]"> / {denominator}</span></span></div><div className="h-1.5 overflow-hidden rounded-full bg-[#edf0ed]"><div className="h-full rounded-full bg-[#5b9279]" style={{ width: `${percent}%` }}/></div><div className="mt-1 text-[9px] text-[#9aa1a1]">{note}</div></div>; }

function IncidentsPage({ incidents, setIncidents }: { incidents: Incident[]; setIncidents: Dispatch<SetStateAction<Incident[]>> }) {
  const [query, setQuery] = useState('');
  const [severity, setSeverity] = useState('All severities');
  const [status, setStatus] = useState('All statuses');
  const [selected, setSelected] = useState<string | null>(() => new URLSearchParams(window.location.search).get('selected'));
  const [note, setNote] = useState('');
  const [savedMessage, setSavedMessage] = useState('');
  const filtered = useMemo(() => incidents.filter(i => {
    const q = query.toLowerCase().trim();
    return (!q || [i.id, i.title, i.summary, ...i.affectedIdentities, ...i.affectedAssets].join(' ').toLowerCase().includes(q)) &&
      (severity === 'All severities' || i.severity === severity) && (status === 'All statuses' || i.status === status);
  }), [incidents, query, severity, status]);
  const selectedIncident = incidents.find(i => i.id === selected);
  function updateStatus(id: string, value: IncidentStatus) { setIncidents(prev => prev.map(i => i.id === id ? { ...i, status: value } : i)); setSavedMessage(`Demo status saved locally: ${value}`); }
  function addNote() { if (!selectedIncident || !note.trim()) return; setIncidents(prev => prev.map(i => i.id === selected ? { ...i, notes: [...i.notes, `Demo analyst · ${note.trim()}`] } : i)); setNote(''); setSavedMessage('Demo note saved in this session.'); }
  return <div className="fade-in"><PageHeading path="/incidents"/><DemoBanner/>
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(360px,.92fr)]">
      <section className="panel overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#e8ebe8] p-4 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8d999e]"/><input type="search" placeholder="Search ID, title, identity or asset" value={query} onChange={e => setQuery(e.target.value)} className="h-9 w-full rounded border border-[#dce1de] bg-[#fbfcfa] pl-9 pr-3 text-[11px] outline-none placeholder:text-[#a0a8a9]" aria-label="Search incidents" data-testid="input-search-incidents"/></div>
          <div className="flex gap-2">
            <select aria-label="Filter by severity" value={severity} onChange={e => setSeverity(e.target.value)} className="h-9 rounded border border-[#dce1de] bg-[#fbfcfa] px-2 text-[10px] text-[#53616b]" data-testid="select-filter-severity">{['All severities', 'Critical', 'High', 'Medium', 'Low'].map(x => <option key={x}>{x}</option>)}</select>
            <select aria-label="Filter by status" value={status} onChange={e => setStatus(e.target.value)} className="h-9 rounded border border-[#dce1de] bg-[#fbfcfa] px-2 text-[10px] text-[#53616b]" data-testid="select-filter-status">{['All statuses', 'Open', 'Investigating', 'Resolved'].map(x => <option key={x}>{x}</option>)}</select>
          </div>
        </div>
        <div className="flex items-center justify-between bg-[#f7f8f5] px-4 py-2"><span className="eyebrow text-[#98a0a0]">{filtered.length} matching sample records</span><span className="flex items-center gap-1 text-[9px] text-[#929b9c]"><ListFilter size={11}/> Filters apply locally</span></div>
        <div className="divide-y divide-[#edf0ed]">
          {filtered.map(i => <button key={i.id} onClick={() => { setSelected(i.id); setSavedMessage(''); }} className={`flex w-full items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-[#f7f9f6] ${selected === i.id ? 'bg-[#f1f6f2]' : ''}`} data-testid={`button-select-incident-${i.id}`}>
            <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${i.severity === 'Critical' ? 'bg-[#b84e46]' : i.severity === 'High' ? 'bg-[#c47a3b]' : i.severity === 'Medium' ? 'bg-[#b39b45]' : 'bg-[#579176]'}`}/>
            <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><span className="mono text-[10px] text-[#7b878d]">{i.id}</span><SeverityPill value={i.severity}/><StatusPill value={i.status}/></span><span className="mt-1.5 block text-[12px] font-bold text-[#334254]">{i.title}</span><span className="mt-1 block line-clamp-2 text-[10px] leading-relaxed text-[#7d898f]">{i.summary}</span><span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[9px] text-[#929b9e]"><span>{i.affectedIdentities.join(', ')}</span><span>{i.affectedAssets.join(', ')}</span></span></span>
            <span className="hidden shrink-0 text-right sm:block"><span className="mono block text-[9px] text-[#818d91]">{i.createdAt.slice(0, 11)}</span><span className="mt-2 block text-[9px] text-[#a0a8a9]">{i.evidence.length} evidence items</span></span>
          </button>)}
          {!filtered.length && <div className="px-6 py-14 text-center"><div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#f0f2ee] text-[#84918e]"><Search size={17}/></div><div className="text-[12px] font-bold text-[#52616d]">No matching incidents</div><p className="mt-1 text-[10px] text-[#939d9f]">Try a different search or clear the filters.</p><button onClick={() => { setQuery(''); setSeverity('All severities'); setStatus('All statuses'); }} className="mt-3 text-[10px] font-bold text-[#39735f]" data-testid="button-clear-filters">Clear filters</button></div>}
        </div>
      </section>
      {selectedIncident ? <IncidentDetail incident={selectedIncident} onClose={() => setSelected(null)} note={note} setNote={setNote} addNote={addNote} updateStatus={updateStatus} savedMessage={savedMessage}/> : <div className="panel flex min-h-[390px] flex-col items-center justify-center px-8 text-center"><div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#edf2ee] text-[#4c826c]"><Fingerprint size={21}/></div><h2 className="text-[13px] font-bold text-[#3e4c59]">Select a sample incident</h2><p className="mt-1 max-w-[240px] text-[10px] leading-relaxed text-[#899397]">Review its evidence timeline, affected records and add local analyst context.</p><span className="eyebrow mt-4 text-[#a2aaa8]">NO RESPONSE ACTIONS AVAILABLE</span></div>}
    </div>
  </div>;
}
function IncidentDetail({ incident, onClose, note, setNote, addNote, updateStatus, savedMessage }: { incident: Incident; onClose: () => void; note: string; setNote: (v: string) => void; addNote: () => void; updateStatus: (id: string, value: IncidentStatus) => void; savedMessage: string }) {
  return <section className="panel overflow-hidden" data-testid={`panel-incident-detail-${incident.id}`}>
    <div className="flex items-start justify-between border-b border-[#e8ebe8] p-4"><div><div className="flex flex-wrap items-center gap-2"><span className="mono text-[10px] text-[#74828a]">{incident.id}</span><SampleLabel/></div><h2 className="mt-2 text-[15px] font-extrabold leading-snug text-[#2e3d4d]">{incident.title}</h2><div className="mt-2 flex flex-wrap gap-2"><SeverityPill value={incident.severity}/><StatusPill value={incident.status}/></div></div><button onClick={onClose} aria-label="Close incident details" className="rounded p-1 text-[#869397] hover:bg-[#f1f3f0]" data-testid="button-close-incident"><X size={16}/></button></div>
    <div className="max-h-[calc(100dvh-270px)] overflow-y-auto p-4">
      <div className="grid grid-cols-2 gap-3 rounded bg-[#f7f8f5] p-3"><div><div className="eyebrow text-[#969f9e]">Confidence</div><div className="mono mt-1 text-[12px] font-medium text-[#4b5d66]">{incident.confidence}% <span className="text-[9px] text-[#98a1a0]">sample attribute</span></div></div><div><div className="eyebrow text-[#969f9e]">Created</div><div className="mono mt-1 text-[10px] text-[#56666d]">{incident.createdAt}</div></div></div>
      <div className="mt-4"><SectionTitle title="Summary"/><p className="text-[11px] leading-relaxed text-[#6e7b81]">{incident.summary}</p></div>
      <div className="mt-4 grid grid-cols-2 gap-3"><div><div className="eyebrow mb-1.5 text-[#929b9b]">Affected identities</div>{incident.affectedIdentities.map(x => <div className="mb-1 flex items-center gap-1.5 text-[10px] text-[#566671]" key={x}><UserRound size={12}/>{x}</div>)}</div><div><div className="eyebrow mb-1.5 text-[#929b9b]">Affected assets</div>{incident.affectedAssets.map(x => <div className="mb-1 flex items-center gap-1.5 text-[10px] text-[#566671]" key={x}><Monitor size={12}/>{x}</div>)}</div></div>
      <div className="mt-5"><SectionTitle title="Evidence timeline" note={`${incident.evidence.length} linked synthetic event${incident.evidence.length === 1 ? '' : 's'}`}/><div className="space-y-0 border-l border-[#d9e0dc] pl-4">
        {incident.evidence.map((e, idx) => <div key={e.id} className="relative pb-4 last:pb-1" data-testid={`evidence-${e.id}`}><span className={`absolute -left-[21px] top-1 h-2 w-2 rounded-full border-2 border-white ${idx === 0 ? 'bg-[#42846c]' : 'bg-[#a6b8ae]'}`}/><div className="flex flex-wrap items-center justify-between gap-1"><span className="text-[10px] font-bold text-[#475863]">{e.eventType}</span><span className="mono text-[9px] text-[#899598]">{e.timestamp}</span></div><div className="mt-1 text-[10px] leading-relaxed text-[#7b878c]">{e.summary}</div><div className="mt-1 flex items-center gap-1 text-[9px] text-[#9aa2a2]">{e.source} · <span className="mono">{e.sourceRef}</span></div></div>)}
      </div></div>
      <div className="mt-5 border-t border-[#e8ebe8] pt-4"><div className="flex items-center justify-between"><SectionTitle title="Analyst notes" note="Saved in this browser session only"/><SampleLabel>LOCAL</SampleLabel></div>
        {incident.notes.length ? <div className="mb-3 space-y-2">{incident.notes.map((n, i) => <p key={i} className="rounded border border-[#e7e9e4] bg-[#fafaf7] px-3 py-2 text-[10px] leading-relaxed text-[#68777d]" data-testid={`note-${incident.id}-${i}`}>{n}</p>)}</div> : <p className="mb-3 text-[10px] text-[#9aa2a2]">No analyst notes recorded for this sample incident.</p>}
        <label className="eyebrow mb-1.5 block text-[#929b9b]" htmlFor="analyst-note">Add demo-only note</label><textarea id="analyst-note" value={note} onChange={e => setNote(e.target.value)} placeholder="Record context for this sample incident…" rows={2} className="w-full resize-y rounded border border-[#dce1de] bg-[#fcfcfa] p-2.5 text-[10px] text-[#455560] outline-none placeholder:text-[#a0a8a8]" data-testid="textarea-analyst-note"/>
        <div className="mt-2 flex items-center justify-between gap-3"><span role="status" className="text-[9px] text-[#458069]" data-testid="status-note-saved">{savedMessage}</span><button onClick={addNote} disabled={!note.trim()} className="rounded bg-[#367b68] px-3 py-2 text-[10px] font-bold text-white transition hover:bg-[#2e6b5a] disabled:cursor-not-allowed disabled:opacity-40" data-testid="button-add-analyst-note">Add note</button></div>
      </div>
      <div className="mt-5 rounded border border-[#e1e5e2] p-3"><div className="flex items-center gap-2 text-[10px] font-bold text-[#56656e]"><LockKeyhole size={13}/> Response actions unavailable</div><p className="mt-1 text-[9px] leading-relaxed text-[#8b9699]">Authorization and live integrations are not configured. Containment, account changes and device actions cannot be performed from this demo.</p><div className="mt-2 flex gap-2"><button disabled title="Unavailable: no authorization or live integrations" className="cursor-not-allowed rounded border border-[#e2e4e1] bg-[#f5f5f2] px-2 py-1.5 text-[9px] font-semibold text-[#a0a6a5]" data-testid="button-contain-disabled">Contain device · unavailable</button><button disabled title="Unavailable: no authorization or live integrations" className="cursor-not-allowed rounded border border-[#e2e4e1] bg-[#f5f5f2] px-2 py-1.5 text-[9px] font-semibold text-[#a0a6a5]" data-testid="button-account-disabled">Disable account · unavailable</button></div></div>
      <div className="mt-4"><label htmlFor="incident-status" className="eyebrow mb-1.5 block text-[#929b9b]">Demo analyst status</label><div className="flex gap-2"><select id="incident-status" value={incident.status} onChange={e => updateStatus(incident.id, e.target.value as IncidentStatus)} className="h-9 flex-1 rounded border border-[#dce1de] bg-[#fbfcfa] px-2 text-[10px] text-[#53616b]" data-testid="select-incident-status">{['Open', 'Investigating', 'Resolved'].map(x => <option key={x}>{x}</option>)}</select><span className="flex items-center text-[9px] text-[#929b9e]">Local sample state</span></div></div>
    </div>
  </section>;
}

function InventoryPage() {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'Assets' | 'Identities'>('Assets');
  const q = query.toLowerCase().trim();
  const filteredAssets = assets.filter(a => [a.hostname, a.platform, a.owner, a.id, a.risk].join(' ').toLowerCase().includes(q));
  const filteredIdentities = identities.filter(i => [i.name, i.email, i.role, i.risk].join(' ').toLowerCase().includes(q));
  return <div className="fade-in"><PageHeading path="/assets"/><DemoBanner/>
    <div className="panel overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-[#e7ebe7] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 rounded bg-[#f1f3ef] p-1">{(['Assets', 'Identities'] as const).map(t => <button key={t} onClick={() => setTab(t)} className={`rounded px-3 py-2 text-[10px] font-bold ${tab === t ? 'bg-white text-[#3c6555] shadow-sm' : 'text-[#7d898c]'}`} data-testid={`button-tab-${t.toLowerCase()}`}>{t}<span className="mono ml-2 text-[9px] opacity-60">{t === 'Assets' ? assets.length : identities.length}</span></button>)}</div>
        <div className="relative sm:w-[300px]"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#919da0]"/><input value={query} onChange={e => setQuery(e.target.value)} type="search" placeholder={`Search ${tab.toLowerCase()}…`} aria-label={`Search ${tab.toLowerCase()}`} className="h-9 w-full rounded border border-[#dce1de] bg-[#fcfcfa] pl-9 pr-3 text-[10px] outline-none placeholder:text-[#a0a8a9]" data-testid="input-search-inventory"/></div>
      </div>
      {tab === 'Assets' ? <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left"><thead className="bg-[#f8f9f6]"><tr>{['Asset', 'Platform', 'Owner', 'Sample protection', 'Risk', 'Last seen'].map(x => <th key={x} className="eyebrow px-4 py-3 font-medium text-[#8d9798]">{x}</th>)}</tr></thead><tbody className="divide-y divide-[#edf0ed]">{filteredAssets.map(a => <tr key={a.id} className="hover:bg-[#fafbf8]" data-testid={`row-asset-${a.id}`}><td className="px-4 py-3"><div className="flex items-center gap-2.5"><span className="flex h-8 w-8 items-center justify-center rounded bg-[#edf2ef] text-[#567b69]"><Monitor size={15}/></span><span><span className="block mono text-[10px] font-medium text-[#3e5260]">{a.hostname}</span><span className="mono text-[9px] text-[#a0a8a7]">{a.id}</span></span></div></td><td className="px-4 py-3 text-[10px] text-[#64727a]">{a.platform}</td><td className="px-4 py-3 text-[10px] text-[#566770]">{a.owner}</td><td className="px-4 py-3"><StatusPill value={a.protectionStatus}/></td><td className="px-4 py-3"><RiskTag value={a.risk}/></td><td className="mono px-4 py-3 text-[9px] text-[#879397]">{a.lastSeen}</td></tr>)}</tbody></table></div> :
      <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left"><thead className="bg-[#f8f9f6]"><tr>{['Identity', 'Role', 'Risk', 'Last sign-in'].map(x => <th key={x} className="eyebrow px-4 py-3 font-medium text-[#8d9798]">{x}</th>)}</tr></thead><tbody className="divide-y divide-[#edf0ed]">{filteredIdentities.map(i => <tr key={i.id} className="hover:bg-[#fafbf8]" data-testid={`row-identity-${i.id}`}><td className="px-4 py-3"><div className="flex items-center gap-2.5"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e9f0eb] text-[#4f7564]"><UserRound size={14}/></span><span><span className="block text-[10px] font-bold text-[#445560]">{i.name}</span><span className="text-[9px] text-[#909a9d]">{i.email}</span></span></div></td><td className="px-4 py-3 text-[10px] text-[#64727a]">{i.role}</td><td className="px-4 py-3"><RiskTag value={i.risk}/></td><td className="mono px-4 py-3 text-[9px] text-[#879397]">{i.lastSignIn}</td></tr>)}</tbody></table></div>}
      {((tab === 'Assets' && !filteredAssets.length) || (tab === 'Identities' && !filteredIdentities.length)) && <div className="px-4 py-12 text-center text-[11px] text-[#8a9697]">No sample records match that search.</div>}
      <div className="flex flex-col gap-1 border-t border-[#edf0ed] bg-[#fafbf8] px-4 py-3 text-[9px] text-[#90999b] sm:flex-row sm:justify-between"><span>Inventory records are synthetic and not device or directory queries.</span><span className="mono">{tab === 'Assets' ? filteredAssets.length : filteredIdentities.length} shown</span></div>
    </div>
    <div className="mt-4 grid gap-3 sm:grid-cols-3"><InventoryNote icon={ShieldCheck} title="Sample status" text="Protection status is illustrative fixture data."/><InventoryNote icon={Clock3} title="Last seen" text="Timestamps do not reflect real telemetry."/><InventoryNote icon={LockKeyhole} title="No actions" text="Inventory controls cannot change real assets or accounts."/></div>
  </div>;
}
function RiskTag({ value }: { value: string }) { const klass = value === 'Elevated' ? 'severity-high' : value === 'Moderate' ? 'severity-medium' : 'severity-low'; return <span className={`rounded px-2 py-1 text-[10px] font-semibold ${klass}`}>{value}</span>; }
function InventoryNote({ icon: Icon, title, text }: { icon: typeof Shield; title: string; text: string }) { return <div className="flex gap-3 rounded border border-[#e2e6e1] bg-[#fafbf8] p-3"><Icon size={15} className="mt-0.5 text-[#64816f]"/><div><div className="text-[10px] font-bold text-[#5a686b]">{title}</div><div className="mt-1 text-[9px] leading-relaxed text-[#909a9b]">{text}</div></div></div>; }

function IntegrationsPage() { return <div className="fade-in"><PageHeading path="/integrations"/><DemoBanner/>
  <div className="mb-5 rounded-md border border-[#dce4de] bg-[#f0f4ef] p-4"><div className="flex gap-3"><div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[#e0ebe2] text-[#4f7b64]"><Activity size={16}/></div><div><h2 className="text-[11px] font-bold text-[#3f5d4d]">Sample sources are not integrations</h2><p className="mt-1 max-w-3xl text-[10px] leading-relaxed text-[#73827a]">The records below are fixtures bundled with this demonstration. No Microsoft 365 tenant, endpoint agent, OAuth flow, API credential or customer environment is configured. Do not enter credentials here.</p></div></div></div>
  <div className="grid gap-4 lg:grid-cols-2">{integrations.map((i, idx) => <section className="panel p-5" key={i.id} data-testid={`card-integration-${i.id}`}><div className="flex items-start justify-between"><div className="flex items-center gap-3"><div className={`flex h-10 w-10 items-center justify-center rounded-lg ${idx === 0 ? 'bg-[#e8eef1] text-[#55728a]' : 'bg-[#e8f0eb] text-[#4d7b63]'}`}>{idx === 0 ? <Fingerprint size={19}/> : <Monitor size={19}/>}</div><div><div className="text-[14px] font-extrabold text-[#344656]">{i.name}</div><div className="mt-0.5 text-[10px] text-[#899496]">{i.category}</div></div></div><SampleLabel/></div><div className="mt-5 flex items-center justify-between border-y border-[#edf0ed] py-3"><div><div className="eyebrow text-[#9aa2a2]">Sample source status</div><div className="mt-1"><StatusPill value={i.sampleStatus}/></div></div><div className="text-right"><div className="eyebrow text-[#9aa2a2]">Fixture timestamp</div><div className="mono mt-1 text-[9px] text-[#65757b]">{i.lastSync}</div></div></div><p className="mt-4 text-[10px] leading-relaxed text-[#7d898f]">{i.coverageNote}</p><div className="mt-4 flex items-start gap-2 rounded bg-[#f7f8f5] p-3 text-[9px] leading-relaxed text-[#838e91]"><LockKeyhole size={13} className="mt-0.5 shrink-0 text-[#8a8e84]"/> Connection setup is intentionally absent in this demo. No connect, consent or credential flow is available.</div></section>)}</div>
  <section className="panel mt-5 p-5"><SectionTitle title="What would be needed beyond this demo" note="Informational only — no setup can be initiated here"/><div className="grid gap-3 pt-2 sm:grid-cols-3">{[{n:'01',t:'Authorised tenant',d:'Customer-controlled permission and consent.'},{n:'02',t:'Live source configuration',d:'Verified integration settings and secure credential handling.'},{n:'03',t:'Operational approval',d:'Governance and human approval for any future workflows.'}].map(x=><div key={x.n} className="flex gap-3"><span className="mono text-[10px] text-[#59806d]">{x.n}</span><div><div className="text-[10px] font-bold text-[#59696d]">{x.t}</div><p className="mt-1 text-[9px] text-[#929b9d]">{x.d}</p></div></div>)}</div></section>
</div>; }

function AuditPage() {
  const [query, setQuery] = useState('');
  const filtered = auditEntries.filter(e => [e.actor, e.action, e.target, e.result, e.id].join(' ').toLowerCase().includes(query.toLowerCase().trim()));
  return <div className="fade-in"><PageHeading path="/audit"/><DemoBanner/>
    <div className="panel overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-[#e8ebe8] p-4 sm:flex-row sm:items-center sm:justify-between"><div><div className="text-[12px] font-bold text-[#354657]">Sample event history</div><p className="mt-1 text-[10px] text-[#8a9598]">Read-only fixture records. Analyst actions are not sent to a backend.</p></div><div className="relative sm:w-[270px]"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#919da0]"/><input value={query} onChange={e => setQuery(e.target.value)} type="search" placeholder="Search audit history…" aria-label="Search audit history" className="h-9 w-full rounded border border-[#dce1de] bg-[#fcfcfa] pl-9 pr-3 text-[10px] outline-none" data-testid="input-search-audit"/></div></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left"><thead className="bg-[#f8f9f6]"><tr>{['Timestamp', 'Actor', 'Action', 'Target', 'Result'].map(x=><th key={x} className="eyebrow px-4 py-3 font-medium text-[#8d9798]">{x}</th>)}</tr></thead><tbody className="divide-y divide-[#edf0ed]">{filtered.map(e=><tr key={e.id} className="hover:bg-[#fafbf8]" data-testid={`row-audit-${e.id}`}><td className="mono px-4 py-3 text-[9px] text-[#78868b]">{e.timestamp}</td><td className="px-4 py-3"><span className="flex items-center gap-2 text-[10px] text-[#53636c]"><span className={`h-1.5 w-1.5 rounded-full ${e.actor === 'Demo analyst' ? 'bg-[#c18d47]' : 'bg-[#68947d]'}`}/>{e.actor}</span></td><td className="px-4 py-3 text-[10px] font-semibold text-[#445560]">{e.action}</td><td className="mono px-4 py-3 text-[9px] text-[#63767d]">{e.target}</td><td className="px-4 py-3"><span className="rounded bg-[#eff2ef] px-2 py-1 text-[9px] text-[#71817c]">{e.result}</span></td></tr>)}</tbody></table></div>
      {!filtered.length && <div className="px-4 py-12 text-center text-[11px] text-[#8a9697]">No sample audit events match that search.</div>}
      <div className="flex justify-between border-t border-[#edf0ed] bg-[#fafbf8] px-4 py-3 text-[9px] text-[#929b9d]"><span>Fictional audit history · read-only</span><span className="mono">{filtered.length} entries</span></div>
    </div>
    <div className="mt-4 flex items-start gap-2 rounded border border-[#e0e4e0] bg-[#f0f2ee] p-3 text-[10px] leading-relaxed text-[#77847e]"><LockKeyhole size={14} className="mt-0.5 shrink-0"/> This timeline is a static sample dataset. Any incident status or note edits made in this demo remain in-memory and are not represented as persisted audit events.</div>
  </div>;
}

function NotFound() { return <AppShell><div className="mx-auto max-w-xl py-24 text-center"><SampleLabel/><h1 className="mt-4 text-3xl font-extrabold">Page not found</h1><p className="mt-2 text-sm text-[#829099]">This route is not part of the demo workspace.</p><Link href="/dashboard" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#367b68]">Back to overview <ArrowRight size={15}/></Link></div></AppShell>; }

function Router() {
  const [incidents, setIncidents] = useState(incidentsFixture);
  return <Switch>
    <Route path="/"><HomeRedirect/></Route>
    <Route path="/dashboard"><AppShell><Dashboard incidents={incidents}/></AppShell></Route>
    <Route path="/incidents"><AppShell><IncidentsPage incidents={incidents} setIncidents={setIncidents}/></AppShell></Route>
    <Route path="/assets"><AppShell><InventoryPage/></AppShell></Route>
    <Route path="/integrations"><AppShell><IntegrationsPage/></AppShell></Route>
    <Route path="/audit"><AppShell><AuditPage/></AppShell></Route>
    <Route component={NotFound}/>
  </Switch>;
}
function HomeRedirect() { const [, setLocation] = useLocation(); useEffect(() => { setLocation('/dashboard'); }, [setLocation]); return null; }
function App() { return <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}><Router/></WouterRouter>; }

export default App;
