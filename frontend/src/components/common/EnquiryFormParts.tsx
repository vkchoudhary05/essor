import React from 'react';
import { ArrowRight, CheckCircle, ClipboardCheck, GraduationCap, Loader2, SprayCan, Users } from 'lucide-react';
import { CopyButton } from './CopyButton';

/**
 * Shared building blocks for the two enquiry forms (the pop-up and the Contact page),
 * so both look and behave the same.
 */

/** 16px text on phones stops iPhones zooming into a field. */
export const ENQ_FIELD =
  'w-full min-h-11 px-3.5 py-2.5 text-base sm:text-sm text-neutral-900 placeholder:text-neutral-400 rounded-xl border border-neutral-300 bg-white shadow-xs transition-colors hover:border-[#0C5A91]/50 focus:outline-none focus:border-[#0C5A91] focus:ring-2 focus:ring-[#0C5A91]/20';
export const ENQ_LABEL = 'block text-[13px] font-semibold text-neutral-800 mb-1';
export const ENQ_HINT = 'font-normal text-neutral-500';
export const ENQ_GRADIENT = 'linear-gradient(120deg, #012B53 0%, #0C5A91 60%, #2E6B1F 100%)';

export const ENQUIRY_NEEDS = [
  { value: 'Audit preparation', Icon: ClipboardCheck },
  { value: 'Hygiene check', Icon: SprayCan },
  { value: 'Team training', Icon: Users },
  { value: 'Student course', Icon: GraduationCap }
] as const;

export const isTrainingNeed = (need: string) => need === 'Team training' || need === 'Student course';

export const Req: React.FC = () => <span className="text-red-600"> *</span>;

/** "What do you need?" chips. Click again to clear. */
export const NeedChips: React.FC<{ value: string; onChange: (value: string) => void }> = ({ value, onChange }) => (
  <fieldset>
    <legend className={ENQ_LABEL}>
      What do you need? <span className={ENQ_HINT}>(optional)</span>
    </legend>
    <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-0.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
      {ENQUIRY_NEEDS.map(({ value: need, Icon }) => {
        const active = value === need;
        return (
          <button
            key={need}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(active ? '' : need)}
            className={`inline-flex shrink-0 min-h-10 items-center gap-1.5 rounded-full border px-3.5 whitespace-nowrap text-[13px] font-semibold sm:text-sm transition-all cursor-pointer ${
              active
                ? 'border-[#0C5A91] bg-[#EAF4FB] text-[#012B53] ring-2 ring-[#0C5A91]/20'
                : 'border-neutral-300 bg-white text-neutral-700 hover:border-[#0C5A91]/50'
            }`}
          >
            <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#0C5A91]' : 'text-[#3E7D25]'}`} aria-hidden="true" />
            {need}
          </button>
        );
      })}
    </div>
  </fieldset>
);

/** Thin progress bar for the required fields. */
export const RequiredProgress: React.FC<{ done: number; total: number }> = ({ done, total }) => (
  <div className="flex items-center gap-3" aria-label={`Required details: ${done} of ${total} done`}>
    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-100">
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{ width: `${Math.round((done / total) * 100)}%`, background: 'linear-gradient(90deg, #0C5A91, #3E7D25)' }}
      />
    </div>
    <span className={`shrink-0 text-xs font-semibold ${done === total ? 'text-emerald-700' : 'text-neutral-500'}`}>
      {done}/{total} required
    </span>
  </div>
);


export type ContactMethod = 'EMAIL' | 'PHONE' | 'EITHER';

/** Email / Phone / Either segmented switch. */
export const ContactMethodSwitch: React.FC<{ value: ContactMethod; onChange: (value: ContactMethod) => void; name: string }> = ({
  value,
  onChange,
  name
}) => (
  <fieldset>
    <legend className={ENQ_LABEL}>How should we reply?</legend>
    <div className="grid grid-cols-3 gap-1 rounded-xl bg-neutral-100 p-1">
      {(['EMAIL', 'PHONE', 'EITHER'] as const).map((option) => {
        const active = value === option;
        return (
          <label
            key={option}
            className={`flex items-center justify-center min-h-10 rounded-lg text-sm font-semibold cursor-pointer transition-all focus-within:ring-2 focus-within:ring-[#0C5A91]/30 ${
              active ? 'bg-white text-[#012B53] shadow-sm' : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <input type="radio" name={name} className="sr-only" checked={active} onChange={() => onChange(option)} />
            {option === 'EMAIL' ? 'Email' : option === 'PHONE' ? 'Phone' : 'Either'}
          </label>
        );
      })}
    </div>
  </fieldset>
);

export const PrivacyConsent: React.FC<{ checked: boolean; onChange: (checked: boolean) => void }> = ({ checked, onChange }) => (
  <label className="flex items-start gap-3 cursor-pointer rounded-xl bg-neutral-50 p-3">
    <input
      type="checkbox"
      required
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[#012B53] cursor-pointer"
    />
    <span className="text-xs leading-snug text-neutral-600">
      I agree that ESSOR Compliance Solutions may use these details to reply to my enquiry, as described in the privacy policy.
      ESSOR provides independent food safety consulting and audit preparation.
      <Req />
    </span>
  </label>
);

export const SubmitEnquiryButton: React.FC<{ busy: boolean; className?: string }> = ({ busy, className = '' }) => (
  <button
    type="submit"
    disabled={busy}
    className={`inline-flex items-center justify-center gap-2 min-h-11 px-6 rounded-xl text-sm font-bold shadow-md transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer hover:brightness-110 ${className}`}
    style={{ background: ENQ_GRADIENT, color: '#FFFFFF' }}
  >
    {busy ? (
      <>
        <Loader2 className="w-4 h-4 animate-spin" /> Sending…
      </>
    ) : (
      <>
        Send enquiry <ArrowRight className="w-4 h-4" />
      </>
    )}
  </button>
);

/** Thank-you card with the reference number. */
export const EnquirySuccess: React.FC<{ reference: string; from?: string | null; actionLabel: string; onAction: () => void }> = ({
  reference,
  from,
  actionLabel,
  onAction
}) => (
  <div role="status" className="text-center">
    <div className="w-16 h-16 mx-auto rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
      <CheckCircle className="w-10 h-10" />
    </div>
    <h3 className="mt-4 text-xl sm:text-2xl font-extrabold text-[#012B53]">Thank you, your enquiry is registered</h3>
    <p className="mt-2 text-sm text-neutral-600 max-w-md mx-auto leading-relaxed">
      A lead specialist will reply within one working day.
      {from && (
        <>
          {' '}A confirmation has been sent from{' '}
          <strong className="text-neutral-900 break-all">{/<([^>]+)>/.exec(from)?.[1] || from}</strong>.
        </>
      )}
    </p>
    <div className="mt-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 max-w-sm mx-auto">
      <span className="text-[11px] uppercase tracking-wider text-emerald-800 font-bold block">Your reference number</span>
      <div className="mt-2 flex items-center justify-center gap-2">
        <span className="text-2xl font-mono font-black text-[#012B53] select-all break-all">{reference}</span>
        <CopyButton text={reference} label="Copy reference number" />
      </div>
      <p className="mt-2 text-xs text-neutral-600">Quote this number when you contact us.</p>
    </div>
    <button
      type="button"
      onClick={onAction}
      className="mt-7 min-h-11 px-7 rounded-xl text-sm font-bold text-white bg-[#012B53] hover:bg-[#0C5A91] transition-colors cursor-pointer shadow-sm"
    >
      {actionLabel}
    </button>
  </div>
);
