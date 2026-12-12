import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, ClipboardList, FileCheck2, SearchCheck, Award } from 'lucide-react';
import packagingImage from '../../assets/images/packaging_line_audit_1792395423537.jpg';

const STEPS = [
  { short: 'Gap review', title: 'Facility and document gap review', Icon: ClipboardList, desc: 'A lead auditor inspects your plant and documents against your target standard, such as FSSAI, ISO 22000, HACCP or BRCGS.', outcome: 'A prioritised list of physical and documentation actions.' },
  { short: 'SOPs and training', title: 'SOPs and staff training', Icon: FileCheck2, desc: 'We draft simple procedures and coach supervisors and line operators on hygiene habits and CCP records.', outcome: 'Usable manuals and a trained, confident floor team.' },
  { short: 'Mock audit', title: 'Mock audit and traceability drill', Icon: SearchCheck, desc: 'We rehearse the audit with your team, including mock recalls, cleaning logs, temperature records and critical limits.', outcome: 'Problems found and addressed before the official audit.' },
  { short: 'Audit support', title: 'Official audit support and closure', Icon: Award, desc: 'We support your team during the FSSAI or certification body audit and help you close any findings.', outcome: 'A clear plan to close findings. The certification body makes the decision.' },
];

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const GRADIENT = 'linear-gradient(120deg, #012B53 0%, #0F4C5C 50%, #2E6B1F 100%)';

interface ProcessSectionProps {
  onNavigate: (path: string) => void;
}

export const ProcessSection: React.FC<ProcessSectionProps> = ({ onNavigate }) => {
  const [index, setIndex] = useState(0);
  const step = STEPS[index];
  const StepIcon = step.Icon;

  return (
    <section id="process-section" aria-labelledby="process-title" className="border-y border-emerald-900/10 bg-[#FAFBF9] py-10 sm:py-14 lg:py-20">
      <div className="mx-auto max-w-6xl px-3 sm:px-6 lg:px-8">
        <h2 id="process-title" className="text-2xl font-black tracking-tight text-[#012B53] sm:text-3xl lg:text-4xl">
          Get audit-ready in 4 steps
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-neutral-600 sm:text-base">
          We work with you on the factory floor. Tap a step to see what happens.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <button
              key={s.short}
              type="button"
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
              className={`flex min-h-14 items-center gap-2.5 rounded-xl border px-3 text-left text-sm font-bold ${FOCUS} ${
                i === index ? 'border-[#012B53] bg-[#012B53] text-white' : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#4C8E20]'
              }`}
            >
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs ${i <= index ? 'bg-[#B7E56F] text-[#012B53]' : 'bg-neutral-100'}`}>{i + 1}</span>
              {s.short}
            </button>
          ))}
        </div>

        <div aria-live="polite" className="mt-3 flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-4 sm:flex-row sm:p-7">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl" style={{ background: GRADIENT }}>
            <StepIcon className="h-7 w-7" style={{ color: '#FFFFFF' }} aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-lg font-black text-[#012B53] sm:text-xl">{step.title}</h3>
            <p className="mt-2 max-w-2xl text-sm text-neutral-600 sm:text-base">{step.desc}</p>
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />You get: {step.outcome}
            </p>
          </div>
        </div>

        <div className="mt-6 grid overflow-hidden rounded-2xl md:grid-cols-[1.6fr_1fr]" style={{ background: GRADIENT }}>
          <div className="p-5 sm:p-8">
            <h3 className="text-lg font-black sm:text-xl" style={{ color: '#FFFFFF' }}>Facing an FSSAI, ISO 22000 or supplier audit?</h3>
            <p className="mt-2 max-w-xl text-sm" style={{ color: '#E6F4EC' }}>
              Start with a preliminary gap inspection so you know what to fix before the audit team arrives.
            </p>
            <button type="button" onClick={() => onNavigate('/our-process')} className={`mt-4 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full px-5 text-sm font-bold sm:w-auto ${FOCUS}`} style={{ background: '#B7E56F', color: '#012B53' }}>
              See the full process <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <img src={packagingImage} alt="Food packaging line audit" loading="lazy" className="h-44 w-full object-cover md:h-full" />
        </div>
      </div>
    </section>
  );
};