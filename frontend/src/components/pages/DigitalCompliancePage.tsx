import React, { useState } from 'react';
import { BarChart3, CheckSquare, Search, AlertCircle, Bell, FolderCheck, ArrowRight, ShieldCheck, CheckCircle2, Lock, Database, ChevronRight } from 'lucide-react';
import previewImage from '../../assets/images/digital_compliance_dashboard_preview_1791962116109.jpg';

interface DigitalCompliancePageProps {
  onOpenEnquiry: (service?: string) => void;
  onNavigate: (path: string) => void;
}

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const BLUE_BUTTON = `min-h-11 px-5 rounded-xl bg-[#012B53] hover:bg-[#0C5A91] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${FOCUS}`;
const WRAP = 'mx-auto max-w-7xl 2xl:max-w-[1536px] px-3 sm:px-6 lg:px-8';
const CARD = 'rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6';

const MODULES = [
  { title: 'Compliance dashboard', text: 'See actions, audits, documents, CAPA and key indicators.', Icon: BarChart3, features: ['Audit countdown', 'Open CAPA ageing', 'Management review agenda', 'Action owners and status'] },
  { title: 'Digital inspections', text: 'Record GMP observations, owners, due dates and evidence.', Icon: CheckSquare, features: ['Mobile shift checklist', 'Photo proof', 'Maintenance tickets', 'Non-conformance log'] },
  { title: 'Knowledge assistant', text: 'Find approved food safety documents and procedures quickly.', Icon: Search, features: ['SOP library', 'Critical limit lookup', 'Version-controlled manuals', 'Verified sources'] },
  { title: 'Complaint workflow', text: 'Track each complaint from intake to closure.', Icon: AlertCircle, features: ['Complaint logging', '5-Whys investigation', 'Batch traceability', 'Closure records'] },
  { title: 'Regulatory awareness', text: 'See relevant changes and the actions to review.', Icon: Bell, features: ['FSSAI gazette updates', 'EU and FDA updates', 'Labelling alerts', 'Impact assessment'] },
  { title: 'Audit document readiness', text: 'Keep checklists, documents and evidence ready.', Icon: FolderCheck, features: ['Master document index', 'Calibration records', 'Pest control logs', 'Auditor document pack'] },
];

const SECURITY = [
  { Icon: Lock, title: 'Separate client data', text: 'Each organisation’s audit findings, HACCP plans and actions are kept apart from other clients.' },
  { Icon: Database, title: 'Complete change history', text: 'Status changes, CAPA approvals and procedure revisions are logged with time, author and previous value.' },
  { Icon: ShieldCheck, title: 'Traceable answers', text: 'The knowledge assistant uses approved procedures and verified statutory sources. People still check the answers.' },
];

const TABS = [
  { key: 'DEMO', label: 'Try demo' },
  { key: 'MODULES', label: 'Modules' },
  { key: 'SECURITY', label: 'Data security' },
] as const;

const DEMO_CHECKS = [
  { id: 1, label: 'Handwash station soap and sanitiser filled', passed: true, note: 'Checked at Shift A start' },
  { id: 2, label: 'Blast freezer temperature within target (≤ -18°C)', passed: true, note: 'Current reading: -19.4°C' },
  { id: 3, label: 'Conveyor 3 foreign material reject system verified', passed: false, note: '1.5 mm stainless test piece failed. Maintenance flagged' },
  { id: 4, label: 'Allergen rework containers sealed and labelled', passed: true, note: 'Yellow allergen tags verified' },
];

export const DigitalCompliancePage: React.FC<DigitalCompliancePageProps> = ({ onOpenEnquiry, onNavigate }) => {
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('DEMO');
  const [checks, setChecks] = useState(DEMO_CHECKS);
  const passed = checks.filter((c) => c.passed).length;
  const open = checks.filter((c) => !c.passed);
  const score = Math.round((passed / checks.length) * 100);
  const [log, setLog] = useState<string[]>([]);
  const toggle = (id: number) => {
    const item = checks.find((c) => c.id === id);
    if (!item) return;
    setChecks((prev) => prev.map((c) => (c.id === id ? { ...c, passed: !c.passed } : c)));
    setLog((prev) => [`${item.passed ? 'Action raised' : 'Fixed and closed'}: ${item.label}`, ...prev].slice(0, 4));
  };

  return (
    <div className="min-h-screen w-full bg-[#FAFBF9] pb-12">
      <nav aria-label="Breadcrumb" className="border-b border-neutral-200 bg-white">
        <div className={`${WRAP} flex items-center gap-2 py-3 text-sm text-neutral-500`}>
          <button type="button" onClick={() => onNavigate('/')} className={`hover:text-[#012B53] ${FOCUS}`}>Home</button>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          <span aria-current="page" className="font-bold text-neutral-900">Digital tools</span>
        </div>
      </nav>

      <header className={`${WRAP} pt-3 sm:pt-5`}>
        <div className="relative overflow-hidden rounded-2xl" style={{ background: '#012B53' }}>
          <img src={previewImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(100deg, rgba(1,43,83,0.96) 0%, rgba(1,43,83,0.88) 55%, rgba(46,107,31,0.72) 100%)' }} />
          <div className="relative px-4 py-5 sm:px-7 sm:py-8">
            {/* Inline colours stop global CSS from hiding text on the photo */}
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl" style={{ color: '#FFFFFF' }}>
              Stay audit-ready every day
            </h1>
            <p className="mt-1.5 max-w-xl text-sm sm:text-base" style={{ color: '#E6F4EC' }}>
              Keep evidence organised, track actions and give your team a clear view of daily food safety work.
            </p>
            <button
              type="button"
              onClick={() => onOpenEnquiry('Digital Compliance Early Access')}
              className={`mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-full px-5 text-sm font-bold hover:brightness-95 ${FOCUS}`}
              style={{ background: '#B7E56F', color: '#012B53' }}
            >
              Talk to an expert <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <div className={`${WRAP} pt-4`}>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-neutral-100 p-1 sm:max-w-md">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              aria-pressed={tab === t.key}
              onClick={() => setTab(t.key)}
              className={`min-h-11 rounded-lg px-1 text-sm font-bold ${FOCUS} ${tab === t.key ? 'bg-[#012B53] text-white' : 'text-neutral-700 hover:text-[#012B53]'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <main className={`${WRAP} pt-5`}>
        {tab === 'MODULES' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {MODULES.map(({ title, text, Icon, features }) => (
              <article key={title} className={`${CARD} hover:border-[#4C8E20] hover:shadow-xl transition-[border-color,box-shadow]`}>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#012B53]">
                  <Icon className="h-5 w-5" style={{ color: '#B7E56F' }} aria-hidden="true" />
                </div>
                <h2 className="mt-3 text-base font-black text-[#012B53]">{title}</h2>
                <p className="mt-1 text-sm text-neutral-600">{text}</p>
                <ul className="mt-3 space-y-1.5 border-t border-neutral-100 pt-3">
                  {features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-neutral-700">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#3E7D25]" aria-hidden="true" />{f}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        )}

        {tab === 'DEMO' && (
          <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr] lg:items-start">
          <div className={CARD}>
            <h2 className="text-lg font-black text-[#012B53]">Daily hygiene and GMP walk (demo)</h2>
            <p className="mt-1 text-sm text-neutral-600">Step 1: tap any check to mark it failed or fixed, then watch what happens.</p>
            <div className="mt-4 space-y-2.5">
              {checks.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={item.passed}
                  onClick={() => toggle(item.id)}
                  className={`flex w-full flex-col items-start gap-2 rounded-xl border p-3 text-left sm:flex-row sm:justify-between ${FOCUS} ${
                    item.passed ? 'border-emerald-200 bg-emerald-50/60' : 'border-rose-200 bg-rose-50'
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-[#012B53]">{item.label}</span>
                    <span className="mt-0.5 block text-xs text-neutral-600">{item.note}</span>
                  </span>
                  <span className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold ${item.passed ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-100 text-rose-900'}`}>
                    {item.passed ? 'Compliant' : 'Action required'}
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-4 flex flex-col gap-3 border-t border-neutral-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p aria-live="polite" className="text-sm text-neutral-700">Passing: <strong>{passed} of {checks.length}</strong></p>
              <button type="button" onClick={() => onOpenEnquiry('Digital Inspection Demo')} className={BLUE_BUTTON}>Request a facility pilot</button>
            </div>
          </div>

          <div className="space-y-4" aria-live="polite">
            <div className={CARD}>
              <h3 className="flex justify-between text-sm font-black text-[#012B53]">
                <span>Line readiness today</span><span>{score}%</span>
              </h3>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-neutral-100">
                <div className="h-full rounded-full bg-[#4C8E20] transition-[width] duration-500" style={{ width: `${score}%` }} />
              </div>
            </div>

            <div className={CARD}>
              <h3 className="text-sm font-black text-[#012B53]">Step 2: fix open actions ({open.length})</h3>
              {open.length === 0 && <p className="mt-2 text-sm text-emerald-800">All actions closed. Records are ready to review.</p>}
              {open.map((item) => (
                <div key={item.id} className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3">
                  <p className="text-sm font-bold text-neutral-900">{item.label}</p>
                  <p className="mt-1 text-xs text-neutral-600">Owner: Shift lead · Due: today</p>
                  <button type="button" onClick={() => toggle(item.id)} className={`${BLUE_BUTTON} mt-2 w-full`}>Mark as fixed</button>
                </div>
              ))}
            </div>

            <div className={CARD}>
              <h3 className="text-sm font-black text-[#012B53]">Step 3: your audit record</h3>
              {log.length === 0 ? (
                <p className="mt-2 text-sm text-neutral-500">Your changes will appear here.</p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {log.map((entry, i) => (
                    <li key={`${entry}-${i}`} className="flex gap-2 text-sm text-neutral-700">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3E7D25]" />{entry}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          </div>
        )}

        {tab === 'SECURITY' && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:gap-5 md:grid-cols-3">
              {SECURITY.map(({ Icon, title, text }) => (
                <article key={title} className={CARD}>
                  <Icon className="h-6 w-6 text-[#3E7D25]" aria-hidden="true" />
                  <h2 className="mt-3 text-base font-black text-[#012B53]">{title}</h2>
                  <p className="mt-1.5 text-sm text-neutral-600">{text}</p>
                </article>
              ))}
            </div>
            <button type="button" onClick={() => onOpenEnquiry('Digital Compliance Enterprise Pilot')} className={`${BLUE_BUTTON} mt-4 w-full sm:w-auto`}>
              Schedule a technical call
            </button>
          </>
        )}

        <p className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-[#012B53] sm:p-5">
          Technology helps your people see and organise compliance work. It does not replace responsible food safety decisions.
        </p>
      </main>
    </div>
  );
};
