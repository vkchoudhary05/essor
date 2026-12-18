import React, { useState, useEffect } from 'react';
import { X, AlertCircle, ShieldCheck, ClipboardCheck, PhoneCall, Sparkles, Clock3, Lock } from 'lucide-react';
import {
  ContactMethodSwitch,
  ENQ_FIELD,
  ENQ_HINT,
  ENQ_LABEL,
  EnquirySuccess,
  isTrainingNeed,
  NeedChips,
  PrivacyConsent,
  Req,
  RequiredProgress,
  SubmitEnquiryButton
} from './EnquiryFormParts';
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
  const [need, setNeed] = useState('');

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
      const isTraining = matchedService?.category === 'TRAINING' || sourcePage.includes('training') || isTrainingNeed(need);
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
        enquiryType: need || undefined,
        message: [need && `Need: ${need}`, formData.message.trim()].filter(Boolean).join('\n'),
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

  // Field styles shared with the Contact page form.
  const fieldClass = ENQ_FIELD;
  const labelClass = ENQ_LABEL;
  const hintClass = ENQ_HINT;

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
            <div className="flex-1 overflow-y-auto p-6 sm:p-10">
              <EnquirySuccess reference={submittedRef} from={submittedFrom} actionLabel="Back to website" onAction={onClose} />
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
              {/* Progress: the three required fields */}
              <div className="shrink-0 px-5 sm:px-7 pt-3">
                <RequiredProgress done={completedEssentials} total={3} />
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

                <NeedChips value={need} onChange={setNeed} />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="enq-name" className={labelClass}>
                      Full name <Req />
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
                      Work email <Req />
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
                      Company / plant name <Req />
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

                <ContactMethodSwitch
                  name="enquiryReplyMethod"
                  value={formData.preferredContactMethod}
                  onChange={(value) => setFormData({ ...formData, preferredContactMethod: value })}
                />

                <PrivacyConsent
                  checked={formData.privacyAcknowledged}
                  onChange={(checked) => setFormData({ ...formData, privacyAcknowledged: checked })}
                />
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
                  <SubmitEnquiryButton busy={isSubmitting} className="flex-1 sm:flex-none" />
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
