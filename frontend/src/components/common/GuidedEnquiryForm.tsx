import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Check,
  ChevronDown,
  ClipboardCheck,
  GraduationCap,
  Lock,
  Mail,
  MessageSquareText,
  Phone,
  SprayCan,
  User,
  Users
} from 'lucide-react';
import { ServiceItem } from '../../types';
import { BackendApiService } from '../../services/api';
import { ContactMethod, EnquirySuccess, isTrainingNeed, SubmitEnquiryButton } from './EnquiryFormParts';

/**
 * The enquiry form used by the pop-up and the Contact page.
 * Step 1: pick what you need (big tiles, or skip). Step 2: how we reach you.
 * Optional extras (service, standard, industry, message) sit behind one tap.
 * Sends exactly the same data as the earlier forms.
 */

const NEEDS = [
  { value: 'Audit preparation', text: 'FSSAI, ISO, BRCGS, HACCP', Icon: ClipboardCheck, tint: '#EAF4FB', ink: '#0C5A91' },
  { value: 'Hygiene check', text: 'Factory floor & GMP review', Icon: SprayCan, tint: '#EEF8E6', ink: '#2F8F3A' },
  { value: 'Team training', text: 'Train your staff on site or online', Icon: Users, tint: '#FFF4DC', ink: '#B45309' },
  { value: 'Student course', text: 'Certified course for your career', Icon: GraduationCap, tint: '#F3EEFF', ink: '#6D28D9' }
] as const;

const EMPTY = {
  name: '',
  email: '',
  phone: '',
  companyName: '',
  industry: '',
  serviceId: '',
  auditStandard: '',
  preferredContactMethod: 'EMAIL' as ContactMethod,
  message: '',
  privacyAcknowledged: false
};

const INPUT =
  'w-full min-h-12 rounded-xl border border-neutral-300 bg-white pl-11 pr-3.5 text-base text-neutral-900 placeholder:text-neutral-400 transition-colors focus:border-[#0C5A91] focus:outline-none focus:ring-4 focus:ring-[#0C5A91]/15 sm:text-[15px]';
const PLAIN = INPUT.replace('pl-11', 'pl-3.5');
const LABEL = 'mb-1 block text-[13px] font-bold text-neutral-800';

interface GuidedEnquiryFormProps {
  services: ServiceItem[];
  sourcePage: string;
  /** Service id or slug to preselect. */
  preselectedService?: string;
  /** Pop-up: Cancel button in the footer. */
  onCancel?: () => void;
  successActionLabel: string;
  /** Called by the success button. Without it the form resets for a new enquiry. */
  onSuccessAction?: () => void;
  /** Pop-up: the fields scroll inside a fixed-height sheet with the footer pinned. */
  inSheet?: boolean;
}

export const GuidedEnquiryForm: React.FC<GuidedEnquiryFormProps> = ({
  services,
  sourcePage,
  preselectedService,
  onCancel,
  successActionLabel,
  onSuccessAction,
  inSheet = false
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [need, setNeed] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [showMore, setShowMore] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const [emailFrom, setEmailFrom] = useState<string | null>(null);

  useEffect(() => {
    if (!preselectedService || !services.length) return;
    const match = services.find((s) => s.id === preselectedService || s.slug === preselectedService);
    if (match) setForm((f) => ({ ...f, serviceId: match.id }));
  }, [preselectedService, services]);

  const update = <K extends keyof typeof EMPTY>(key: K, value: (typeof EMPTY)[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setError(null);
  };

  const pickNeed = (value: string) => {
    setNeed(value);
    setStep(2);
  };

  const onFieldFocus = (event: React.FocusEvent<HTMLElement>) => {
    const field = event.target;
    if (!inSheet) return;
    if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) return;
    window.setTimeout(() => field.scrollIntoView({ block: 'center', behavior: 'smooth' }), 320);
  };

  const submit = async (e: React.FormEvent) => {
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
      setError('Please tick the box to agree, so we can reply to you.');
      return;
    }

    setSending(true);
    try {
      const matched = services.find((s) => s.id === form.serviceId);
      const training = isTrainingNeed(need) || matched?.category === 'TRAINING' || sourcePage.includes('training');
      const result = await BackendApiService.createEnquiry({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        companyName: form.companyName.trim(),
        industry: form.industry.trim() || undefined,
        serviceId: form.serviceId || undefined,
        serviceTitle: matched?.title,
        auditStandard: form.auditStandard.trim() || undefined,
        category: training ? 'STUDENT_TRAINING' : 'BUSINESS',
        enquiryType: need || undefined,
        preferredContactMethod: form.preferredContactMethod,
        message: [need && `Need: ${need}`, form.message.trim()].filter(Boolean).join('\n'),
        sourcePage,
        privacyAcknowledged: form.privacyAcknowledged
      });
      setReference(result.referenceNumber);
      setEmailFrom(result.emailFrom || (training ? 'training@essorcompliance.com' : 'business@essorcompliance.com'));
    } catch (err: unknown) {
      const message = err instanceof Error && err.message ? err.message : '';
      setError(message || 'We could not send your enquiry. Please try again or call +91 63958 43850.');
    } finally {
      setSending(false);
    }
  };

  if (reference) {
    return (
      <div className={inSheet ? 'min-h-0 flex-1 overflow-y-auto overscroll-contain p-6 [touch-action:pan-y] sm:p-10' : 'p-6 sm:p-10'} data-lenis-prevent>
        <EnquirySuccess
          reference={reference}
          from={emailFrom}
          actionLabel={successActionLabel}
          onAction={() => {
            if (onSuccessAction) onSuccessAction();
            else {
              setForm(EMPTY);
              setNeed('');
              setStep(1);
              setReference(null);
              setEmailFrom(null);
            }
          }}
        />
      </div>
    );
  }

  const chosen = NEEDS.find((n) => n.value === need);
  const requiredDone = [form.name, form.email, form.companyName].filter((v) => v.trim()).length;

  const field = (
    id: string,
    label: React.ReactNode,
    Icon: typeof User,
    props: React.InputHTMLAttributes<HTMLInputElement> & { value: string; onValue: (v: string) => void }
  ) => {
    const { onValue, ...rest } = props;
    return (
      <div>
        <label htmlFor={id} className={LABEL}>
          {label}
        </label>
        <span className="relative block">
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-neutral-400" aria-hidden="true" />
          <input id={id} {...rest} onChange={(e) => onValue(e.target.value)} className={INPUT} />
        </span>
      </div>
    );
  };

  return (
    <form onSubmit={submit} noValidate onFocus={onFieldFocus} className={inSheet ? 'flex min-h-0 flex-1 flex-col' : ''}>
      {/* Steps */}
      <div className="shrink-0 px-5 pt-4 sm:px-7">
        <div className="flex items-center gap-2" aria-label={`Step ${step} of 2`}>
          {[1, 2].map((n) => (
            <span
              key={n}
              className="h-1.5 flex-1 rounded-full transition-colors"
              style={{ background: n <= step ? 'linear-gradient(90deg,#0C5A91,#3E7D25)' : '#E5E7EB' }}
            />
          ))}
        </div>
        <p className="mt-2 text-xs font-bold uppercase tracking-wider text-neutral-500">Step {step} of 2</p>
      </div>

      <div
        className={
          inSheet
            ? 'min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-5 pb-5 pt-2 [-webkit-overflow-scrolling:touch] [touch-action:pan-y] sm:px-7'
            : 'px-5 pb-5 pt-2 sm:px-7'
        }
        data-lenis-prevent
      >
        {step === 1 ? (
          <>
            <h4 className="text-xl font-black leading-tight text-[#012B53]">What can we help you with?</h4>
            <p className="mt-1 text-sm text-neutral-600">Tap one to continue.</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {NEEDS.map(({ value, text, Icon, tint, ink }) => {
                const active = need === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => pickNeed(value)}
                    aria-pressed={active}
                    className="group relative flex min-h-[132px] flex-col items-start rounded-2xl border-2 p-3.5 text-left transition-all active:scale-[0.98] cursor-pointer"
                    style={{ borderColor: active ? ink : '#E5E7EB', background: active ? tint : '#FFFFFF' }}
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl" style={{ background: tint }}>
                      <Icon className="h-6 w-6" style={{ color: ink }} aria-hidden="true" />
                    </span>
                    <span className="mt-3 text-[15px] font-black leading-tight text-[#012B53]">{value}</span>
                    <span className="mt-0.5 text-xs leading-snug text-neutral-500">{text}</span>
                    {active && (
                      <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full" style={{ background: ink }}>
                        <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} aria-hidden="true" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => pickNeed('')}
              className="mt-4 w-full rounded-xl py-3 text-sm font-bold text-[#0C5A91] hover:bg-[#EAF4FB] cursor-pointer"
            >
              Something else? Skip this step →
            </button>
          </>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-xl font-black leading-tight text-[#012B53]">How can we reach you?</h4>
                <p className="mt-1 text-sm text-neutral-600">An expert replies within one working day.</p>
              </div>
            </div>

            {/* Chosen need, with a way back */}
            <button
              type="button"
              onClick={() => setStep(1)}
              className="flex w-full items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-2.5 text-left cursor-pointer hover:border-[#0C5A91]/40"
            >
              {chosen ? (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ background: chosen.tint }}>
                  <chosen.Icon className="h-5 w-5" style={{ color: chosen.ink }} aria-hidden="true" />
                </span>
              ) : (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white">
                  <MessageSquareText className="h-5 w-5 text-neutral-500" aria-hidden="true" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-neutral-500">You need</span>
                <span className="block truncate text-sm font-bold text-[#012B53]">{chosen ? chosen.value : 'General enquiry'}</span>
              </span>
              <span className="text-xs font-bold text-[#0C5A91]">Change</span>
            </button>

            {error && (
              <p role="alert" className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {error}
              </p>
            )}

            <div className="grid gap-3.5 sm:grid-cols-2">
              {field('enq-name', <>Your name <Star /></>, User, {
                type: 'text', autoComplete: 'name', placeholder: 'e.g. Rajesh Kumar', value: form.name, onValue: (v) => update('name', v), required: true
              })}
              {field('enq-phone', <>Phone or WhatsApp</>, Phone, {
                type: 'tel', autoComplete: 'tel', inputMode: 'tel', placeholder: '+91 98765 43210', value: form.phone, onValue: (v) => update('phone', v)
              })}
              {field('enq-email', <>Email <Star /></>, Mail, {
                type: 'email', autoComplete: 'email', inputMode: 'email', placeholder: 'name@company.com', value: form.email, onValue: (v) => update('email', v), required: true
              })}
              {field('enq-company', <>Company or college <Star /></>, Building2, {
                type: 'text', autoComplete: 'organization', placeholder: 'e.g. Himalayan Agro Foods', value: form.companyName, onValue: (v) => update('companyName', v), required: true
              })}
            </div>

            {/* Reply method */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-bold text-neutral-800">Reply by</span>
              {(['EMAIL', 'PHONE', 'EITHER'] as const).map((option) => {
                const active = form.preferredContactMethod === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    onClick={() => update('preferredContactMethod', option)}
                    className="min-h-9 rounded-full border px-3.5 text-sm font-semibold transition-colors cursor-pointer"
                    style={active ? { background: '#012B53', borderColor: '#012B53', color: '#FFFFFF' } : { background: '#FFFFFF', borderColor: '#D1D5DB', color: '#374151' }}
                  >
                    {option === 'EMAIL' ? 'Email' : option === 'PHONE' ? 'Phone' : 'Either'}
                  </button>
                );
              })}
            </div>

            {/* Optional extras */}
            <div>
              <button
                type="button"
                aria-expanded={showMore}
                onClick={() => setShowMore((v) => !v)}
                className="flex w-full items-center justify-between gap-2 py-1 text-sm font-bold text-[#0C5A91] cursor-pointer"
              >
                {showMore ? 'Hide extra details' : '+ Add details (service, standard, message)'}
                <ChevronDown className={`h-4 w-4 transition-transform ${showMore ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
              {showMore && (
                <div className="mt-3 space-y-3.5">
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="enq-service" className={LABEL}>Service</label>
                      <select id="enq-service" value={form.serviceId} onChange={(e) => update('serviceId', e.target.value)} className={`${PLAIN} cursor-pointer`}>
                        <option value="">Select a service…</option>
                        {services.map((s) => (
                          <option key={s.id} value={s.id}>{s.title}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="enq-standard" className={LABEL}>Target standard</label>
                      <input id="enq-standard" type="text" value={form.auditStandard} onChange={(e) => update('auditStandard', e.target.value)} placeholder="e.g. FSSAI, ISO 22000" className={PLAIN} />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="enq-industry" className={LABEL}>Industry</label>
                      <input id="enq-industry" type="text" value={form.industry} onChange={(e) => update('industry', e.target.value)} placeholder="e.g. Bakery, dairy, packaging" className={PLAIN} />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="enq-message" className={LABEL}>Message</label>
                    <textarea
                      id="enq-message"
                      rows={3}
                      value={form.message}
                      onChange={(e) => update('message', e.target.value)}
                      placeholder="Products, audit date or anything we should know…"
                      className={`${PLAIN} min-h-[96px] resize-none py-3`}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Consent */}
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                required
                checked={form.privacyAcknowledged}
                onChange={(e) => update('privacyAcknowledged', e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded accent-[#012B53]"
              />
              <span className="text-xs leading-snug text-neutral-600">
                I agree that ESSOR Compliance Solutions may use these details to reply to my enquiry, as described in the privacy policy.
                ESSOR provides independent food safety consulting and audit preparation.
                <Star />
              </span>
            </label>
          </div>
        )}
      </div>

      {/* Footer */}
      {step === 2 && (
        <div className={`${inSheet ? 'shrink-0 border-t border-neutral-100 bg-white' : ''} px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-7`}>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              aria-label="Back to step 1"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-neutral-300 text-neutral-700 hover:bg-neutral-50 cursor-pointer"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <SubmitEnquiryButton busy={sending} className="min-h-12 flex-1 text-[15px]" />
          </div>
          <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-neutral-500">
            <Lock className="h-3.5 w-3.5 text-[#3E7D25]" aria-hidden="true" />
            {requiredDone < 3 ? `${3 - requiredDone} required field${3 - requiredDone === 1 ? '' : 's'} left · confidential` : 'Ready to send · confidential'}
          </p>
        </div>
      )}
      {step === 1 && onCancel && (
        <div className={`${inSheet ? 'shrink-0 border-t border-neutral-100 bg-white' : ''} px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-7`}>
          <button type="button" onClick={onCancel} className="min-h-11 w-full rounded-xl text-sm font-semibold text-neutral-600 hover:bg-neutral-100 cursor-pointer">
            Cancel
          </button>
        </div>
      )}
    </form>
  );
};

const Star: React.FC = () => <span className="text-red-600"> *</span>;
