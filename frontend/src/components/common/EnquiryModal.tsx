import React, { useState, useEffect } from 'react';
import { X, CheckCircle, AlertCircle, ArrowRight, Loader2, ShieldCheck, ClipboardCheck, PhoneCall, Sparkles, Clock3, Lock } from 'lucide-react';
import { BackendApiService } from '../../services/api';
import { ServiceItem } from '../../types';
import { getLenis } from '../../hooks/useSmoothScroll';

interface EnquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedService?: string;
  sourcePage?: string;
}

export const EnquiryModal: React.FC<EnquiryModalProps> = ({
  isOpen,
  onClose,
  preselectedService,
  sourcePage = '/'
}) => {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    companyName: '',
    industry: '',
    serviceId: '',
    auditStandard: '',
    preferredContactMethod: 'EMAIL' as 'EMAIL' | 'PHONE' | 'EITHER',
    message: '',
    privacyAcknowledged: false
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [submittedFrom, setSubmittedFrom] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      void BackendApiService.getServices()
        .then((loadedServices) => {
          setServices(loadedServices);
          if (preselectedService) {
            const match = loadedServices.find((service) => service.id === preselectedService || service.slug === preselectedService);
            if (match) setFormData((previous) => ({ ...previous, serviceId: match.id }));
          }
        })
        .catch(() => setServices([]));
      setSubmittedRef(null);
      setSubmittedFrom(null);
      setErrorMsg(null);
    }
  }, [isOpen, preselectedService]);

  // The site-wide smooth scroll must pause while this modal owns scrolling.
  useEffect(() => {
    if (!isOpen) return;
    const scrollY = window.scrollY;
    const previousBody = {
      overflow: document.body.style.overflow,
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width
    };
    const previousHtmlOverflow = document.documentElement.style.overflow;

    getLenis()?.stop();
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = '100%';

    return () => {
      document.documentElement.style.overflow = previousHtmlOverflow;
      document.body.style.overflow = previousBody.overflow;
      document.body.style.position = previousBody.position;
      document.body.style.top = previousBody.top;
      document.body.style.width = previousBody.width;
      window.scrollTo(0, scrollY);
      getLenis()?.start();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const completedEssentials = [formData.name, formData.email, formData.companyName].filter(value => value.trim()).length;
  const progressPercent = Math.round((completedEssentials / 3) * 100);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Validation
    if (!formData.name.trim() || !formData.email.trim() || !formData.companyName.trim()) {
      setErrorMsg('Please complete all required fields (Name, Email, and Company Name).');
      return;
    }

    if (!formData.email.includes('@') || !formData.email.includes('.')) {
      setErrorMsg('Please provide a valid business email address.');
      return;
    }

    if (!formData.privacyAcknowledged) {
      setErrorMsg('Please acknowledge the privacy policy to proceed.');
      return;
    }

    setIsSubmitting(true);

    try {
      const matchedService = services.find(s => s.id === formData.serviceId);
      const isTraining = matchedService?.category === 'TRAINING' || sourcePage.includes('training');
      const result = await BackendApiService.createEnquiry({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim() || undefined,
        companyName: formData.companyName.trim(),
        industry: formData.industry.trim() || undefined,
        serviceId: formData.serviceId || undefined,
        serviceTitle: matchedService?.title,
        auditStandard: formData.auditStandard.trim() || undefined,
        category: isTraining ? 'STUDENT_TRAINING' : 'BUSINESS',
        preferredContactMethod: formData.preferredContactMethod,
        message: formData.message.trim(),
        sourcePage,
        privacyAcknowledged: formData.privacyAcknowledged
      });

      setSubmittedRef(result.referenceNumber);
      setSubmittedFrom(result.emailFrom || (isTraining ? 'training@essorcompliance.com' : 'business@essorcompliance.com'));
    } catch (err: any) {
      setErrorMsg(err?.message || 'An error occurred while submitting your enquiry. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const scrollArea = e.currentTarget;
    if (scrollArea.scrollHeight <= scrollArea.clientHeight) return;
    e.preventDefault();
    e.stopPropagation();
    scrollArea.scrollTop += e.deltaY;
  };

  // Shared field styles: readable 14px text, clear border, visible focus ring.
  const fieldClass =
    'w-full min-h-11 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 rounded-xl border border-neutral-300 bg-white shadow-xs transition-colors hover:border-[#0C5A91]/50 focus:outline-none focus:border-[#0C5A91] focus:ring-2 focus:ring-[#0C5A91]/20';
  const labelClass = 'block text-[13px] font-semibold text-neutral-800 mb-1.5';
  const hintClass = 'font-normal text-neutral-500';

  const contactOptions: Array<{ value: 'EMAIL' | 'PHONE' | 'EITHER'; label: string }> = [
    { value: 'EMAIL', label: 'Email' },
    { value: 'PHONE', label: 'Phone' },
    { value: 'EITHER', label: 'Either' }
  ];

  const nextSteps = [
    { Icon: ClipboardCheck, title: 'Share your context', text: 'Plant, products and the standard you are working towards.' },
    { Icon: ShieldCheck, title: 'Get a clear plan', text: 'A lead auditor reviews it and suggests the next steps.' },
    { Icon: PhoneCall, title: 'Talk to an expert', text: 'A free first call at a time that suits you.' }
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#011627]/80 backdrop-blur-sm overflow-hidden animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative bg-white w-full max-w-4xl max-h-[94vh] sm:max-h-[90vh] rounded-3xl shadow-2xl flex overflow-hidden text-neutral-900"
        role="dialog"
        aria-modal="true"
        aria-labelledby="enquiry-modal-title"
        onClick={e => e.stopPropagation()}
      >
        {/* Brand panel (tablet and up). Inline colours keep the text readable on the dark gradient. */}
        <aside
          className="hidden md:flex md:w-[38%] shrink-0 flex-col justify-between p-7 lg:p-8"
          style={{ background: 'linear-gradient(160deg, #012542 0%, #012B53 45%, #0C5A91 80%, #2E6B1F 100%)', color: '#FFFFFF' }}
        >
          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider"
              style={{ background: 'rgba(255,255,255,0.12)', color: '#D9F99D' }}
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" /> Free first consultation
            </span>
            <h3 className="mt-4 text-2xl font-extrabold leading-tight" style={{ color: '#FFFFFF' }}>
              Let's plan your next audit, together
            </h3>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: '#DCEBF7' }}>
              Tell us a little about your facility. A certified lead auditor will reply with a clear next-step plan.
            </p>

            <ol className="mt-7 space-y-5">
              {nextSteps.map(({ Icon, title, text }, i) => (
                <li key={title} className="flex gap-3">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                    style={{ background: 'rgba(255,255,255,0.12)', color: '#B7E56F' }}
                  >
                    <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold" style={{ color: '#FFFFFF' }}>{i + 1}. {title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed" style={{ color: '#C7DCEC' }}>{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-8 space-y-2.5 text-xs" style={{ color: '#DCEBF7' }}>
            <p className="flex items-center gap-2" style={{ color: '#DCEBF7' }}>
              <Clock3 className="w-4 h-4 shrink-0" style={{ color: '#B7E56F' }} aria-hidden="true" />
              Reply within one working day
            </p>
            <p className="flex items-center gap-2" style={{ color: '#DCEBF7' }}>
              <Lock className="w-4 h-4 shrink-0" style={{ color: '#B7E56F' }} aria-hidden="true" />
              Your details stay confidential
            </p>
          </div>
        </aside>

        <div className="flex-1 min-w-0 flex flex-col">
          {/* Header */}
          <div className="shrink-0 flex items-start justify-between gap-3 px-5 pt-5 pb-4 sm:px-7 sm:pt-6 border-b border-neutral-100">
            <div className="min-w-0">
              <h3 id="enquiry-modal-title" className="text-lg sm:text-xl font-extrabold text-[#012B53] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#3E7D25] shrink-0" aria-hidden="true" />
                Discuss your requirements
              </h3>
              <p className="mt-1 text-[13px] leading-relaxed text-neutral-600">
                Takes about a minute. Fields marked <span className="font-bold text-red-600">*</span> are required.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 p-2 -mr-1 rounded-xl text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors cursor-pointer"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {submittedRef ? (
            <div className="flex-1 overflow-y-auto p-6 sm:p-10 text-center">
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle className="w-10 h-10" />
              </div>
              <h4 className="mt-4 text-xl sm:text-2xl font-extrabold text-[#012B53]">
                Thank you, your enquiry is registered
              </h4>
              <p className="mt-2 text-sm text-neutral-600 max-w-md mx-auto leading-relaxed">
                A lead specialist will reply within one working day. A confirmation has been sent from{' '}
                <strong className="text-neutral-900">{submittedFrom}</strong>.
              </p>

              <div className="mt-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 max-w-sm mx-auto">
                <span className="text-[11px] uppercase tracking-wider text-emerald-800 font-bold block">
                  Your reference number
                </span>
                <div className="mt-1 text-2xl font-mono font-black text-[#012B53] select-all">{submittedRef}</div>
                <p className="mt-1 text-xs text-neutral-600">Quote this number when you contact us.</p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="mt-7 min-h-11 px-7 rounded-xl text-sm font-bold text-white bg-[#012B53] hover:bg-[#0C5A91] transition-colors cursor-pointer shadow-sm"
              >
                Back to website
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
              {/* Progress: the three required fields */}
              <div className="shrink-0 px-5 sm:px-7 pt-3">
                <div className="flex items-center justify-between text-[11px] font-semibold text-neutral-600">
                  <span>Required details</span>
                  <span className={completedEssentials === 3 ? 'text-emerald-700' : ''}>{completedEssentials} of 3 done</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-neutral-100">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${progressPercent}%`, background: 'linear-gradient(90deg, #0C5A91, #3E7D25)' }}
                  />
                </div>
              </div>

              {/* Scrollable fields */}
              <div
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 sm:px-7 py-4 space-y-4"
                onWheel={handleFormWheel}
              >
                {errorMsg && (
                  <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="enq-name" className={labelClass}>
                      Full name <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="enq-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Sunil Mehta"
                      className={fieldClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="enq-email" className={labelClass}>
                      Work email <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="enq-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={formData.email}
                      onChange={e => setFormData({ ...formData, email: e.target.value })}
                      placeholder="name@company.com"
                      className={fieldClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="enq-company" className={labelClass}>
                      Company / plant name <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="enq-company"
                      type="text"
                      required
                      autoComplete="organization"
                      value={formData.companyName}
                      onChange={e => setFormData({ ...formData, companyName: e.target.value })}
                      placeholder="e.g. Apex Dairy"
                      className={fieldClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="enq-phone" className={labelClass}>
                      Phone / mobile <span className={hintClass}>(for a call back)</span>
                    </label>
                    <input
                      id="enq-phone"
                      type="tel"
                      autoComplete="tel"
                      value={formData.phone}
                      onChange={e => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+91 98200 00000"
                      className={fieldClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="enq-service" className={labelClass}>
                      Service you need
                    </label>
                    <select
                      id="enq-service"
                      value={formData.serviceId}
                      onChange={e => setFormData({ ...formData, serviceId: e.target.value })}
                      className={`${fieldClass} cursor-pointer`}
                    >
                      <option value="">Select a service…</option>
                      {services.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="enq-standard" className={labelClass}>
                      Target standard <span className={hintClass}>(optional)</span>
                    </label>
                    <input
                      id="enq-standard"
                      type="text"
                      value={formData.auditStandard}
                      onChange={e => setFormData({ ...formData, auditStandard: e.target.value })}
                      placeholder="e.g. FSSAI, ISO 22000, BRCGS"
                      className={fieldClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="enq-message" className={labelClass}>
                    Tell us about your facility <span className={hintClass}>(optional)</span>
                  </label>
                  <textarea
                    id="enq-message"
                    rows={3}
                    value={formData.message}
                    onChange={e => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Products, processing line, upcoming audit date or any gaps you know of…"
                    className={`${fieldClass} resize-none`}
                  />
                </div>

                <fieldset>
                  <legend className={labelClass}>How should we reply?</legend>
                  <div className="grid grid-cols-3 gap-1 rounded-xl bg-neutral-100 p-1">
                    {contactOptions.map(({ value, label }) => {
                      const active = formData.preferredContactMethod === value;
                      return (
                        <label
                          key={value}
                          className={`flex items-center justify-center min-h-10 rounded-lg text-sm font-semibold cursor-pointer transition-all focus-within:ring-2 focus-within:ring-[#0C5A91]/30 ${
                            active ? 'bg-white text-[#012B53] shadow-sm' : 'text-neutral-600 hover:text-neutral-900'
                          }`}
                        >
                          <input
                            type="radio"
                            name="preferredMethod"
                            className="sr-only"
                            checked={active}
                            onChange={() => setFormData({ ...formData, preferredContactMethod: value })}
                          />
                          {label}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <label className="flex items-start gap-3 cursor-pointer rounded-xl border border-neutral-200 bg-neutral-50 p-3">
                  <input
                    type="checkbox"
                    required
                    checked={formData.privacyAcknowledged}
                    onChange={e => setFormData({ ...formData, privacyAcknowledged: e.target.checked })}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#012B53] cursor-pointer"
                  />
                  <span className="text-xs leading-relaxed text-neutral-700">
                    I agree that ESSOR Compliance Solutions may use these details to reply to my enquiry, as described in
                    the privacy policy. ESSOR provides independent food safety consulting and audit preparation.
                    <span className="text-red-600"> *</span>
                  </span>
                </label>
              </div>

              {/* Action footer, always visible */}
              <div className="shrink-0 px-5 py-3.5 sm:px-7 bg-white border-t border-neutral-100 flex items-center justify-between gap-3">
                <span className="hidden sm:flex items-center gap-1.5 text-xs text-neutral-600">
                  <Lock className="h-3.5 w-3.5 text-[#3E7D25]" aria-hidden="true" /> Confidential · no spam
                </span>
                <div className="flex items-center gap-2 ml-auto w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-11 px-4 rounded-xl text-sm font-semibold text-neutral-700 hover:bg-neutral-100 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-11 px-6 rounded-xl text-sm font-bold shadow-md transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer hover:brightness-110"
                    style={{ background: 'linear-gradient(120deg, #012B53 0%, #0C5A91 60%, #2E6B1F 100%)', color: '#FFFFFF' }}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Sending…
                      </>
                    ) : (
                      <>
                        Send enquiry
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
