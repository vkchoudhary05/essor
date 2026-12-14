import React, { useState } from 'react';
import { Mail, Phone, MapPin, CheckCircle, AlertCircle, ArrowRight, Loader2, Clock, MessageCircle, ChevronRight } from 'lucide-react';
import { CMSContent, ServiceItem } from '../../types';
import { BackendApiService } from '../../services/api';
import { Logo } from '../common/Logo';
import kitchenImage from '../../assets/images/kitchen_hygiene_audit_1792394924443.jpg';
import auditImage from '../../assets/images/audit_readiness_inspection_1791962115904.jpg';

interface ContactPageProps {
  cms: CMSContent;
  services: ServiceItem[];
  onOpenEnquiryModal: () => void;
  onNavigate: (path: string) => void;
}

const EMPTY_FORM = {
  name: '', email: '', phone: '', companyName: '', industry: '', serviceId: '', auditStandard: '',
  preferredContactMethod: 'EMAIL' as 'EMAIL' | 'PHONE' | 'EITHER',
  message: '', privacyAcknowledged: false,
};

const TEXT_FIELDS = [
  { key: 'name', label: 'Full name *', type: 'text', auto: 'name', placeholder: 'e.g. Rajesh Kumar', required: true },
  { key: 'email', label: 'Email *', type: 'email', auto: 'email', placeholder: 'e.g. rajesh@company.com', required: true },
  { key: 'phone', label: 'Phone or WhatsApp', type: 'tel', auto: 'tel', placeholder: 'e.g. +91 98765 43210', required: false },
  { key: 'companyName', label: 'Company or college *', type: 'text', auto: 'organization', placeholder: 'e.g. Himalayan Agro Foods', required: true },
  { key: 'industry', label: 'Industry', type: 'text', auto: 'off', placeholder: 'e.g. Bakery, dairy, packaging', required: false },
  { key: 'auditStandard', label: 'Target standard', type: 'text', auto: 'off', placeholder: 'e.g. FSSC 22000, HACCP, GMP', required: false },
] as const;

const NEEDS = ['Audit preparation', 'Hygiene check', 'Team training', 'Student course'];

const WHATSAPP_URL = 'https://wa.me/916395843850?text=Hi%20ESSOR%20Team%2C%20I%20would%20like%20to%20consult%20regarding%20Food%20Safety%20%26%20Audit%20Services.';
const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const INPUT = 'mt-1 min-h-11 w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-base font-normal focus:border-[#0C5A91] focus:outline-none focus:ring-4 focus:ring-blue-100';
const LABEL = 'block text-sm font-bold text-neutral-700';
const LINK = `flex min-h-11 items-center gap-3 hover:underline ${FOCUS}`;
const WRAP = 'mx-auto max-w-6xl px-3 sm:px-6 lg:px-8';

export const ContactPage: React.FC<ContactPageProps> = ({ services, onNavigate }) => {
  const [form, setForm] = useState(EMPTY_FORM);
  const [need, setNeed] = useState('');
  const [sending, setSending] = useState(false);
  const [reference, setReference] = useState<string | null>(null);
  const [emailFrom, setEmailFrom] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const update = (key: keyof typeof EMPTY_FORM, value: string | boolean) => setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.name.trim() || !form.email.trim() || !form.companyName.trim()) {
      setError('Please fill in your name, email and company or college.');
      return;
    }
    if (!form.email.includes('@') || !form.email.includes('.')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!form.privacyAcknowledged) {
      setError('Please tick the acknowledgement box to continue.');
      return;
    }

    setSending(true);
    try {
      const matched = services.find((s) => s.id === form.serviceId);
      const isTrainingNeed = need === 'Student course' || need === 'Team training' || matched?.category === 'TRAINING';
      const result = await BackendApiService.createEnquiry({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        companyName: form.companyName.trim(),
        industry: form.industry.trim() || undefined,
        serviceId: form.serviceId || undefined,
        serviceTitle: matched?.title,
        auditStandard: form.auditStandard.trim() || undefined,
        category: isTrainingNeed ? 'STUDENT_TRAINING' : 'BUSINESS',
        enquiryType: need || undefined,
        preferredContactMethod: form.preferredContactMethod,
        message: [need && `Need: ${need}`, form.message.trim()].filter(Boolean).join('\n'),
        sourcePage: '/contact',
        privacyAcknowledged: form.privacyAcknowledged,
      });
      setReference(result.referenceNumber);
      setEmailFrom(result.emailFrom || (isTrainingNeed ? 'training@essorcompliance.com' : 'business@essorcompliance.com'));
    } catch {
      setError('We could not send your request. Please call +91 6395843850.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#FAFBF9] pb-12">
      <nav aria-label="Breadcrumb" className="border-b border-neutral-200 bg-white">
        <div className={`${WRAP} flex items-center gap-2 py-3 text-sm text-neutral-500`}>
          <button type="button" onClick={() => onNavigate('/')} className={`hover:text-[#012B53] ${FOCUS}`}>Home</button>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          <span aria-current="page" className="font-bold text-neutral-900">Contact</span>
        </div>
      </nav>

      <header className={`${WRAP} pt-3 sm:pt-5`}>
        <div className="relative overflow-hidden rounded-2xl" style={{ background: '#012B53' }}>
          <img src={auditImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(100deg, rgba(1,43,83,0.97) 0%, rgba(1,43,83,0.88) 55%, rgba(12,90,145,0.76) 100%)' }} />
          <div className="relative px-4 py-5 sm:px-7 sm:py-8">
            {/* Inline colours stop global CSS from hiding text on the photo */}
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl" style={{ color: '#FFFFFF' }}>Let’s get you audit-ready</h1>
            <p className="mt-1.5 max-w-xl text-sm sm:text-base" style={{ color: '#EAF4FB' }}>
              Share a few details—our specialist will return a clear next-step plan within one working day.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#0C5A91] px-5 text-sm font-bold text-white hover:bg-[#1373AE] ${FOCUS}`}>
                <MessageCircle className="h-4 w-4" /> WhatsApp us
              </a>
              <a href="tel:+916395843850" className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/50 px-5 text-sm font-bold ${FOCUS}`} style={{ color: '#FFFFFF' }}>
                <Phone className="h-4 w-4" /> Call now
              </a>
            </div>
          </div>
        </div>
      </header>

      <main className={`${WRAP} grid items-start gap-4 pt-4 lg:grid-cols-[1.45fr_1fr]`}>
        <section className="overflow-hidden rounded-2xl border border-[#0C5A91]/20 bg-white shadow-[0_12px_32px_rgba(1,43,83,0.08)]">
          <div className="border-b border-[#0C5A91]/15 bg-[#F5F9FD] p-4 sm:p-7 sm:pb-5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#0C5A91]/20 bg-white px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#0C5A91]">
              <CheckCircle className="h-3.5 w-3.5" /> Enquiry form
            </div>
            <h2 className="mt-3 text-xl font-black text-[#012B53]">Send your requirement</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-neutral-600">Share a few details—our specialist will return a clear next-step plan within one working day.</p>
          </div>

          {reference ? (
            <div role="status" className="m-4 rounded-xl border border-[#0C5A91]/20 bg-[#EAF4FB] p-6 text-center sm:m-7">
              <CheckCircle className="mx-auto h-10 w-10 text-[#3E7D25]" />
              <h3 className="mt-3 text-lg font-black">Requirement received</h3>
              <p className="mt-2 text-sm text-neutral-700">Your reference ID: <strong className="break-all">{reference}</strong></p>
              {emailFrom && (
                <p className="mt-1 text-xs text-neutral-600">Acknowledgement routed via <strong>{emailFrom}</strong></p>
              )}
              <button type="button" onClick={() => { setForm(EMPTY_FORM); setNeed(''); setReference(null); setEmailFrom(null); }} className={`mt-3 min-h-11 text-sm font-bold text-[#012B53] underline ${FOCUS}`}>
                Send another requirement
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 p-4 sm:p-7">
              <fieldset>
                <legend className={LABEL}>What do you need?</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {NEEDS.map((n) => (
                    <button key={n} type="button" aria-pressed={need === n} onClick={() => setNeed(need === n ? '' : n)} className={`min-h-11 rounded-full border px-4 text-sm font-bold ${FOCUS} ${need === n ? 'border-[#012B53] bg-[#012B53] text-white' : 'border-neutral-300 text-neutral-700'}`}>
                      {n}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-2">
                {TEXT_FIELDS.map((f) => (
                  <label key={f.key} className={LABEL}>
                    {f.label}
                    <input type={f.type} required={f.required} autoComplete={f.auto} placeholder={f.placeholder} value={form[f.key]} onChange={(e) => update(f.key, e.target.value)} className={INPUT} />
                  </label>
                ))}
                <label className={LABEL}>
                  Service
                  <select value={form.serviceId} onChange={(e) => update('serviceId', e.target.value)} className={INPUT}>
                    <option value="">Select a service</option>
                    {services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                  </select>
                </label>
                <label className={LABEL}>
                  Reply to me by
                  <select value={form.preferredContactMethod} onChange={(e) => update('preferredContactMethod', e.target.value)} className={INPUT}>
                    <option value="EMAIL">Email</option>
                    <option value="PHONE">Phone</option>
                    <option value="EITHER">Either</option>
                  </select>
                </label>
              </div>

              <label className={LABEL}>
                Message
                <textarea rows={3} value={form.message} onChange={(e) => update('message', e.target.value)} placeholder="Plant location, audit date or customer requirements" className={INPUT} />
              </label>

              <label className="flex items-start gap-3 text-sm text-neutral-600">
                <input type="checkbox" required checked={form.privacyAcknowledged} onChange={(e) => update('privacyAcknowledged', e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#012B53]" />
                I acknowledge that ESSOR Compliance Solutions provides independent food safety consulting and audit preparation support, and may use these details to reply to me.
              </label>

              {error && (
                <p role="alert" className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}
                </p>
              )}

              <button type="submit" disabled={sending} className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#012B53] text-sm font-bold text-white hover:bg-[#0C5A91] disabled:opacity-50 ${FOCUS}`}>
                {sending ? <><Loader2 className="h-4 w-4 animate-spin" /> Sending…</> : <>Send requirement <ArrowRight className="h-4 w-4" /></>}
              </button>
            </form>
          )}
        </section>

        <aside className="space-y-4">
          <address className="rounded-2xl border border-neutral-200 bg-white p-5 text-sm not-italic text-neutral-700">
            <Logo size="md" theme="light" />
            <p className="mt-4 flex gap-3"><MapPin className="h-5 w-5 shrink-0 text-[#3E7D25]" />Doon IT Park, Sahastradhara Road, Dehradun, Uttarakhand, India</p>
            <div className="mt-2">
              <a href="tel:+916395843850" className={LINK}><Phone className="h-5 w-5 shrink-0 text-[#3E7D25]" />+91 63958 43850</a>
              <a href="mailto:business@essorcompliance.com" className={`${LINK} break-all`}><Mail className="h-5 w-5 shrink-0 text-[#3E7D25]" />business@essorcompliance.com</a>
              <a href="mailto:training@essorcompliance.com" className={`${LINK} break-all`}><Mail className="h-5 w-5 shrink-0 text-[#3E7D25]" />training@essorcompliance.com</a>
            </div>
            <p className="mt-2 flex gap-3 border-t border-neutral-100 pt-3">
              <Clock className="h-5 w-5 shrink-0 text-[#3E7D25]" />
              <span>Monday to Friday, 09:00 to 18:00 IST<strong className="block text-[#2E6B1F]">24/7 on call for pre-audit emergencies</strong></span>
            </p>
          </address>

          <figure className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
            <img src={kitchenImage} alt="Food processing hygiene check" loading="lazy" className="aspect-[16/9] w-full object-cover" />
            <figcaption className="p-4 text-sm font-bold text-[#012B53]">On-site plant and facility visits across India</figcaption>
          </figure>
        </aside>
      </main>
    </div>
  );
};
