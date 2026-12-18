import React, { useEffect, useState } from 'react';
import { ArrowRight, BriefcaseBusiness, CheckCircle2, GraduationCap, Loader2, ShieldCheck, X } from 'lucide-react';
import { BackendApiService } from '../../services/api';
import { CopyButton } from './CopyButton';

declare global { interface Window { Razorpay?: any; } }
type Kind = 'student' | 'company' | 'audit';
interface GuidanceModalProps { kind: Kind; onClose: () => void; courseInterest?: string; }

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#3E7D25] focus:ring-4 focus:ring-emerald-100';

export const GuidanceModal: React.FC<GuidanceModalProps> = ({ kind, onClose, courseInterest = '' }) => {
  const company = kind === 'company';
  const audit = kind === 'audit';
  const companyForm = company || audit;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({ name: '', companyName: '', email: '', phone: '', collegeOrCompany: '', careerGoal: '', courseInterest, industry: '', facilityLocation: '', targetStandard: '', requirement: '' });
  useEffect(() => setForm(previous => ({ ...previous, courseInterest })), [courseInterest]);
  // Reference number from the success message, for the Copy button.
  const sentRef = /Reference: (\S+)/.exec(message)?.[1];
  const set = (key: keyof typeof form, value: string) => setForm(previous => ({ ...previous, [key]: value }));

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

  const title = company ? 'Book a company guidance call' : audit ? 'Plan your audit readiness' : 'Start your food-safety career path';
  const eyebrow = company ? '₹999 fixed-fee consultation' : audit ? 'Free discovery consultation' : 'Free student guidance';
  const Icon = companyForm ? BriefcaseBusiness : GraduationCap;
  const benefits = ['A clear acknowledgement reference', company ? 'Secure Razorpay checkout' : 'A specialist-led next step', companyForm ? 'Built for food businesses across India' : 'Built for students and early-career professionals'];

  return <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm" onClick={onClose}>
    <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl md:grid-cols-[.82fr_1.18fr]" role="dialog" aria-modal="true" aria-labelledby="guidance-title" onClick={event => event.stopPropagation()}>
      <aside className="relative overflow-hidden bg-[#012B53] p-6 text-white sm:p-8">
        <div className="absolute -right-16 -top-12 h-48 w-48 rounded-full bg-[#75B72B]/25 blur-2xl" />
        <div className="relative flex h-full flex-col"><div className="mb-7 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20"><Icon className="h-5 w-5 text-[#A4D65E]" /></div><p className="text-[11px] font-black uppercase tracking-[0.16em] text-[#A4D65E]">{eyebrow}</p><h2 id="guidance-title" className="mt-2 text-2xl font-black leading-tight">{title}</h2><p className="mt-3 text-sm leading-relaxed text-blue-100">{company ? 'Tell us about your facility and get focused, practical direction from an ESSOR food-safety specialist.' : audit ? 'Share your target certification and facility context. We will help you identify a practical readiness route.' : 'Share your goal and preferred course. Our team will help you choose the right first learning step.'}</p><div className="mt-auto space-y-3 pt-8 text-xs text-blue-100">{benefits.map(item => <div key={item} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-[#A4D65E]" />{item}</div>)}</div></div>
      </aside>
      <form onSubmit={submit} className="max-h-[88vh] overflow-y-auto p-5 sm:p-8"><div className="mb-5 flex items-start justify-between gap-4"><div><h3 className="text-lg font-bold text-slate-900">A few details to begin</h3><p className="mt-1 text-xs leading-relaxed text-slate-500">Fields marked with * are needed to route your request.</p></div><button type="button" onClick={onClose} aria-label="Close" className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-800"><X className="h-5 w-5" /></button></div>{message ? <div className={`rounded-2xl border p-4 text-sm leading-relaxed ${message.includes('Reference:') ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-red-200 bg-red-50 text-red-800'}`}><CheckCircle2 className="mb-1 h-5 w-5" />{message}{sentRef && <div className="mt-3 flex flex-wrap items-center gap-2"><span className="font-mono text-base font-black text-[#012B53]">{sentRef}</span><CopyButton text={sentRef} label="Copy reference number" /></div>}</div> : <div className="space-y-3.5">
        <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold text-slate-700">Full name *<input required value={form.name} onChange={e => set('name', e.target.value)} placeholder="Your name" className={`${inputClass} mt-1.5`} /></label><label className="text-xs font-bold text-slate-700">Mobile number *<input required type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+91 98XXX XXXXX" className={`${inputClass} mt-1.5`} /></label></div>
        <label className="block text-xs font-bold text-slate-700">Email address *<input required type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder={companyForm ? 'name@company.com' : 'you@example.com'} className={`${inputClass} mt-1.5`} /></label>
        {companyForm ? <><label className="block text-xs font-bold text-slate-700">Company / facility name *<input required value={form.companyName} onChange={e => set('companyName', e.target.value)} placeholder="Your business or plant" className={`${inputClass} mt-1.5`} /></label><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold text-slate-700">Industry / product category<input value={form.industry} onChange={e => set('industry', e.target.value)} placeholder="Dairy, bakery, spices..." className={`${inputClass} mt-1.5`} /></label><label className="text-xs font-bold text-slate-700">Facility location<input value={form.facilityLocation} onChange={e => set('facilityLocation', e.target.value)} placeholder="City, state" className={`${inputClass} mt-1.5`} /></label></div><label className="block text-xs font-bold text-slate-700">Target standard<input value={form.targetStandard} onChange={e => set('targetStandard', e.target.value)} placeholder="FSSAI, FSSC 22000, ISO 22000..." className={`${inputClass} mt-1.5`} /></label></> : <><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold text-slate-700">College / current company<input value={form.collegeOrCompany} onChange={e => set('collegeOrCompany', e.target.value)} placeholder="Where you are now" className={`${inputClass} mt-1.5`} /></label><label className="text-xs font-bold text-slate-700">Career goal<input value={form.careerGoal} onChange={e => set('careerGoal', e.target.value)} placeholder="QA, auditor, food technologist..." className={`${inputClass} mt-1.5`} /></label></div><label className="block text-xs font-bold text-slate-700">Course you are interested in<input value={form.courseInterest} onChange={e => set('courseInterest', e.target.value)} placeholder="Choose a course or tell us your interest" className={`${inputClass} mt-1.5`} /></label></>}
        <label className="block text-xs font-bold text-slate-700">{companyForm ? 'What do you need help with?' : 'What would you like guidance on?'} *<textarea required rows={3} value={form.requirement} onChange={e => set('requirement', e.target.value)} placeholder={companyForm ? 'Describe your requirement, upcoming audit, or team-training need.' : 'Tell us a little about your learning goal.'} className={`${inputClass} mt-1.5 resize-none`} /></label><div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500"><ShieldCheck className="h-4 w-4 shrink-0 text-[#3E7D25]" />Your information is used only to respond to this request.</div><button disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#012B53] to-[#0C5A91] px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-950/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60">{busy ? <><Loader2 className="h-4 w-4 animate-spin" />Please wait…</> : <>{company ? 'Continue to secure payment · ₹999' : audit ? 'Request my free consultation' : 'Request student guidance'}<ArrowRight className="h-4 w-4" /></>}</button>
      </div>}</form>
    </div>
  </div>;
};
