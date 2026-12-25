import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  ChevronDown,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  User,
  X
} from 'lucide-react';
import { BackendApiService } from '../../services/api';
import { getLenis } from '../../hooks/useSmoothScroll';
import { CopyButton } from './CopyButton';

declare global { interface Window { Razorpay?: any; } }
type Kind = 'student' | 'company' | 'audit';
interface GuidanceModalProps { kind: Kind; onClose: () => void; courseInterest?: string; }

const PHONE_DISPLAY = '+91 63958 43850';
const PHONE_LINK = 'tel:+916395843850';
const WHATSAPP_URL = 'https://wa.me/916395843850?text=Hi%20ESSOR%20Team%2C%20I%20need%20help%20choosing%20a%20food%20safety%20course.';

const INPUT =
  'w-full min-h-12 rounded-xl border border-neutral-300 bg-white pl-11 pr-3.5 text-base text-neutral-900 placeholder:text-neutral-400 transition-colors focus:border-[#0C5A91] focus:outline-none focus:ring-4 focus:ring-[#0C5A91]/15 sm:text-[15px]';
const PLAIN = INPUT.replace('pl-11', 'pl-3.5');
const LABEL = 'mb-1 block text-[13px] font-bold text-neutral-800';

const Star: React.FC = () => <span className="text-red-600"> *</span>;

/**
 * "Need help?" pop-up: student guidance, company guidance (paid) or audit consultation.
 * Phone: bottom sheet with quick WhatsApp / call buttons, then a short call-back form.
 * Tablet and up: brand panel on the left. The requests sent are unchanged.
 */
export const GuidanceModal: React.FC<GuidanceModalProps> = ({ kind, onClose, courseInterest = '' }) => {
  const company = kind === 'company';
  const audit = kind === 'audit';
  const companyForm = company || audit;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [showMore, setShowMore] = useState(false);
  const [viewport, setViewport] = useState<{ height: number; top: number } | null>(null);
  const [form, setForm] = useState({ name: '', companyName: '', email: '', phone: '', collegeOrCompany: '', careerGoal: '', courseInterest, industry: '', facilityLocation: '', targetStandard: '', requirement: '' });
  useEffect(() => setForm(previous => ({ ...previous, courseInterest })), [courseInterest]);
  // Reference number from the success message, for the Copy button.
  const sentRef = /Reference: (\S+)/.exec(message)?.[1];
  const set = (key: keyof typeof form, value: string) => setForm(previous => ({ ...previous, [key]: value }));

  // Lock the page behind, pause smooth scroll, close on Escape.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const scrollY = window.scrollY;
    const previous = { overflow: document.body.style.overflow, position: document.body.style.position, top: document.body.style.top, width: document.body.style.width };
    const previousHtml = document.documentElement.style.overflow;
    getLenis()?.stop();
    document.documentElement.style.overflow = 'hidden';
    Object.assign(document.body.style, { overflow: 'hidden', position: 'fixed', top: `-${scrollY}px`, width: '100%' });
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') closeRef.current(); };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = previousHtml;
      Object.assign(document.body.style, previous);
      window.scrollTo(0, scrollY);
      getLenis()?.start();
    };
  }, []);

  // Keep the sheet inside the visible screen when the phone keyboard opens.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setViewport({ height: Math.round(vv.height), top: Math.round(vv.offsetTop) });
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => { vv.removeEventListener('resize', update); vv.removeEventListener('scroll', update); };
  }, []);

  const onFieldFocus = (event: React.FocusEvent<HTMLElement>) => {
    const field = event.target;
    if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return;
    window.setTimeout(() => field.scrollIntoView({ block: 'center', behavior: 'smooth' }), 320);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setMessage(''); setBusy(true);
    try {
      if (audit) {
        const result = await BackendApiService.requestAuditConsultation({ contactName: form.name, companyName: form.companyName, email: form.email, phone: form.phone, industry: form.industry, facilityLocation: form.facilityLocation, targetStandard: form.targetStandard, requestedService: 'Audit readiness / consultation', message: form.requirement });
        setMessage(`${result.message} Reference: ${result.referenceNumber}`); return;
      }
      if (!company) {
        const result = await BackendApiService.requestStudentGuidance({ name: form.name, email: form.email, phone: form.phone, collegeOrCompany: form.collegeOrCompany, careerGoal: form.careerGoal, courseInterest: form.courseInterest, message: form.requirement, preferredContactMethod: 'EMAIL' });
        setMessage(`${result.message} Reference: ${result.referenceNumber}`); return;
      }
      const order = await BackendApiService.createCompanyGuidanceOrder({ contactName: form.name, companyName: form.companyName, email: form.email, phone: form.phone, industry: form.industry, facilityLocation: form.facilityLocation, targetStandard: form.targetStandard, message: form.requirement });
      if (!window.Razorpay) {
        const script = document.createElement('script'); script.src = 'https://checkout.razorpay.com/v1/checkout.js'; document.body.appendChild(script);
        await new Promise<void>((resolve, reject) => { script.onload = () => resolve(); script.onerror = () => reject(new Error('Unable to load secure payment checkout.')); });
      }
      new window.Razorpay({ key: order.razorpayKeyId, amount: order.amount, currency: order.currency, name: order.name, description: order.description, order_id: order.orderId, prefill: { name: form.name, email: form.email, contact: form.phone }, handler: async (payment: any) => { const verified = await BackendApiService.verifyCompanyGuidancePayment(payment); setMessage(`${verified.message} Reference: ${order.referenceNumber}`); } }).open();
    } catch (error: any) { setMessage(error?.message || 'We could not submit your request. Please try again.'); } finally { setBusy(false); }
  };

  const title = company ? 'Book a company guidance call' : audit ? 'Plan your audit readiness' : 'Not sure which course to pick?';
  const eyebrow = company ? '₹999 fixed-fee consultation' : audit ? 'Free discovery consultation' : 'Free course guidance';
  const intro = company
    ? 'Tell us about your facility and get practical direction from an ESSOR food-safety specialist.'
    : audit
      ? 'Share your target certification and facility. We will suggest a practical readiness route.'
      : 'Talk to our training team. We help you choose the right course for your goal, free.';
  const Icon = companyForm ? BriefcaseBusiness : GraduationCap;
  const benefits = ['A clear reference number', company ? 'Secure Razorpay checkout' : 'A specialist calls you back', companyForm ? 'Built for food businesses across India' : 'For students and working professionals'];
  const submitLabel = company ? 'Continue to secure payment · ₹999' : audit ? 'Request free consultation' : 'Get a call back';
  const success = message.includes('Reference:');

  const iconField = (id: string, label: React.ReactNode, FieldIcon: typeof User, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={id} className={LABEL}>{label}</label>
      <span className="relative block">
        <FieldIcon className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-neutral-400" aria-hidden="true" />
        <input id={id} {...props} className={INPUT} />
      </span>
    </div>
  );

  return createPortal(
    <div
      className="fixed inset-x-0 top-0 z-[70] flex h-[100dvh] items-end justify-center bg-slate-950/75 backdrop-blur-sm sm:items-center sm:p-4"
      style={viewport ? { height: viewport.height, transform: `translateY(${viewport.top}px)` } : undefined}
      onClick={onClose}
      data-lenis-prevent
    >
      <div
        className="flex h-[92%] w-full max-w-4xl overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:h-auto sm:max-h-[90%] sm:rounded-3xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="guidance-title"
        onClick={event => event.stopPropagation()}
        data-lenis-prevent
      >
        {/* Brand panel (tablet and up) */}
        <aside className="relative hidden w-[38%] shrink-0 overflow-hidden p-8 md:flex md:flex-col" style={{ background: 'linear-gradient(160deg,#012542 0%,#012B53 50%,#0C5A91 85%,#2E6B1F 100%)', color: '#FFFFFF' }}>
          <div aria-hidden="true" className="absolute -right-16 -top-12 h-48 w-48 rounded-full bg-[#75B72B]/25 blur-2xl" />
          <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20"><Icon className="h-5 w-5 text-[#A4D65E]" /></span>
          <p className="relative mt-6 text-[11px] font-black uppercase tracking-[0.16em]" style={{ color: '#A4D65E' }}>{eyebrow}</p>
          <h2 className="relative mt-2 text-2xl font-black leading-tight" style={{ color: '#FFFFFF' }}>{title}</h2>
          <p className="relative mt-3 text-sm leading-relaxed" style={{ color: '#DCEBF7' }}>{intro}</p>
          <ul className="relative mt-auto space-y-3 pt-8 text-xs" style={{ color: '#DCEBF7' }}>
            {benefits.map(item => <li key={item} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-[#A4D65E]" />{item}</li>)}
          </ul>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Header */}
          <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-neutral-300 sm:hidden" aria-hidden="true" />
          <div className="flex shrink-0 items-start justify-between gap-3 px-5 pt-3 sm:px-7 sm:pt-6">
            <div className="min-w-0">
              <p className="text-[11px] font-black uppercase tracking-[0.14em] text-[#3E7D25] md:hidden">{eyebrow}</p>
              <h2 id="guidance-title" className="text-xl font-black leading-tight text-[#012B53] md:hidden">{title}</h2>
              <h3 className="hidden text-lg font-black text-[#012B53] md:block">A few details to begin</h3>
              <p className="mt-1 text-[13px] leading-snug text-neutral-600 md:hidden">{intro}</p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900">
              <X className="h-5 w-5" />
            </button>
          </div>

          {message && success ? (
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-6 text-center [touch-action:pan-y] sm:p-10" data-lenis-prevent>
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 className="h-9 w-9" /></span>
              <h3 className="mt-4 text-xl font-black text-[#012B53]">Request received</h3>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-neutral-600">{message.replace(/\s*Reference: \S+/, '')}</p>
              {sentRef && (
                <div className="mx-auto mt-5 max-w-xs rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-emerald-800">Your reference number</span>
                  <div className="mt-2 flex items-center justify-center gap-2">
                    <span className="break-all font-mono text-xl font-black text-[#012B53]">{sentRef}</span>
                    <CopyButton text={sentRef} label="Copy reference number" />
                  </div>
                </div>
              )}
              <button type="button" onClick={onClose} className="mt-6 min-h-11 rounded-xl bg-[#012B53] px-7 text-sm font-bold text-white hover:bg-[#0C5A91]">Done</button>
            </div>
          ) : (
            <form onSubmit={submit} onFocus={onFieldFocus} className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden overscroll-contain px-5 pb-5 pt-4 [-webkit-overflow-scrolling:touch] [touch-action:pan-y] sm:px-7" data-lenis-prevent>
                {/* Instant help */}
                {!company && (
                  <>
                    <div className="grid grid-cols-2 gap-2.5">
                      <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="flex min-h-14 items-center justify-center gap-2 rounded-2xl text-sm font-black shadow-sm active:scale-[0.98]" style={{ background: '#25D366', color: '#FFFFFF' }}>
                        <MessageCircle className="h-5 w-5" aria-hidden="true" /> WhatsApp
                      </a>
                      <a href={PHONE_LINK} className="flex min-h-14 flex-col items-center justify-center rounded-2xl border-2 border-[#012B53] text-[#012B53] active:scale-[0.98]">
                        <span className="inline-flex items-center gap-1.5 text-sm font-black"><Phone className="h-4 w-4" aria-hidden="true" /> Call us</span>
                        <span className="text-[11px] font-semibold text-neutral-500">{PHONE_DISPLAY}</span>
                      </a>
                    </div>
                    <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-neutral-400">
                      <span className="h-px flex-1 bg-neutral-200" /> or get a call back <span className="h-px flex-1 bg-neutral-200" />
                    </div>
                  </>
                )}

                {message && !success && (
                  <p role="alert" className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{message}
                  </p>
                )}

                <div className="grid gap-3.5 sm:grid-cols-2">
                  {iconField('g-name', <>Your name <Star /></>, User, { required: true, autoComplete: 'name', value: form.name, onChange: e => set('name', e.target.value), placeholder: 'e.g. Priya Sharma' })}
                  {iconField('g-phone', <>Mobile number <Star /></>, Phone, { required: true, type: 'tel', inputMode: 'tel', autoComplete: 'tel', value: form.phone, onChange: e => set('phone', e.target.value), placeholder: '+91 98XXX XXXXX' })}
                  <div className="sm:col-span-2">
                    {iconField('g-email', <>Email <Star /></>, Mail, { required: true, type: 'email', inputMode: 'email', autoComplete: 'email', value: form.email, onChange: e => set('email', e.target.value), placeholder: companyForm ? 'name@company.com' : 'you@example.com' })}
                  </div>
                  {companyForm && (
                    <div className="sm:col-span-2">
                      {iconField('g-company', <>Company / facility name <Star /></>, Building2, { required: true, autoComplete: 'organization', value: form.companyName, onChange: e => set('companyName', e.target.value), placeholder: 'Your business or plant' })}
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="g-need" className={LABEL}>{companyForm ? 'What do you need help with?' : 'What would you like help with?'} <Star /></label>
                  <textarea id="g-need" required rows={3} value={form.requirement} onChange={e => set('requirement', e.target.value)} placeholder={companyForm ? 'Your requirement, upcoming audit or team-training need' : 'e.g. I am a B.Tech food student and want to become a QA auditor'} className={`${PLAIN} min-h-[96px] resize-none py-3`} />
                </div>

                {/* Optional extras */}
                <div>
                  <button type="button" aria-expanded={showMore} onClick={() => setShowMore(v => !v)} className="flex w-full items-center justify-between gap-2 py-1 text-sm font-bold text-[#0C5A91]">
                    {showMore ? 'Hide extra details' : companyForm ? '+ Add details (industry, location, standard)' : '+ Add details (college, career goal, course)'}
                    <ChevronDown className={`h-4 w-4 transition-transform ${showMore ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </button>
                  {showMore && (
                    <div className="mt-3 grid gap-3.5 sm:grid-cols-2">
                      {companyForm ? (
                        <>
                          <div><label htmlFor="g-industry" className={LABEL}>Industry / products</label><input id="g-industry" value={form.industry} onChange={e => set('industry', e.target.value)} placeholder="Dairy, bakery, spices…" className={PLAIN} /></div>
                          <div><label htmlFor="g-location" className={LABEL}>Facility location</label><input id="g-location" value={form.facilityLocation} onChange={e => set('facilityLocation', e.target.value)} placeholder="City, state" className={PLAIN} /></div>
                          <div className="sm:col-span-2"><label htmlFor="g-standard" className={LABEL}>Target standard</label><input id="g-standard" value={form.targetStandard} onChange={e => set('targetStandard', e.target.value)} placeholder="FSSAI, FSSC 22000, ISO 22000…" className={PLAIN} /></div>
                        </>
                      ) : (
                        <>
                          <div><label htmlFor="g-college" className={LABEL}>College / current company</label><input id="g-college" value={form.collegeOrCompany} onChange={e => set('collegeOrCompany', e.target.value)} placeholder="Where you are now" className={PLAIN} /></div>
                          <div><label htmlFor="g-goal" className={LABEL}>Career goal</label><input id="g-goal" value={form.careerGoal} onChange={e => set('careerGoal', e.target.value)} placeholder="QA, auditor, food technologist…" className={PLAIN} /></div>
                          <div className="sm:col-span-2"><label htmlFor="g-course" className={LABEL}>Course you are interested in</label><input id="g-course" value={form.courseInterest} onChange={e => set('courseInterest', e.target.value)} placeholder="e.g. HACCP Level 1" className={PLAIN} /></div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Footer, always visible */}
              <div className="shrink-0 border-t border-neutral-100 bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-7">
                <button type="submit" disabled={busy} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-[15px] font-black shadow-md transition active:scale-[0.98] disabled:opacity-60" style={{ background: 'linear-gradient(120deg,#012B53 0%,#0C5A91 60%,#2E6B1F 100%)', color: '#FFFFFF' }}>
                  {busy ? <><Loader2 className="h-4 w-4 animate-spin" />Please wait…</> : <>{submitLabel}<ArrowRight className="h-4 w-4" /></>}
                </button>
                <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-neutral-500">
                  <Lock className="h-3.5 w-3.5 text-[#3E7D25]" aria-hidden="true" /> Used only to reply to this request
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
