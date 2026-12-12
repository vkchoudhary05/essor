import React, { useState } from 'react';
import { ArrowRight, ArrowLeft, CheckCircle2, ClipboardList, GraduationCap, Wrench, FileSearch, Users2, SearchCheck, BadgeCheck, RefreshCw, ChevronRight } from 'lucide-react';
import { ENGAGEMENT_STAGES } from '../../data/initialData';
import auditImage from '../../assets/images/audit_readiness_inspection_1791962115904.jpg';

interface ProcessPageProps {
  onOpenEnquiry: (service?: string) => void;
  onNavigate: (path: string) => void;
}

const STEPS = [
  { title: 'Gap analysis', Icon: ClipboardList, desc: 'We review your infrastructure, equipment hygiene design and SOPs against the target standard.', result: 'A priority list of gaps and corrective actions.' },
  { title: 'Training', Icon: GraduationCap, desc: 'Workshops for floor workers, supervisors and QA teams on GMP, GHP, CCP monitoring and hygiene habits.', result: 'Trained staff and training records.' },
  { title: 'Implementation', Icon: Wrench, desc: 'We help put cleaning logs, temperature records, allergen segregation and pest control into daily work.', result: 'Daily records that are part of routine work.' },
  { title: 'Internal audit', Icon: FileSearch, desc: 'A full internal audit across processing shifts and storage, similar to the certification audit.', result: 'Internal audit report and root-cause analysis.' },
  { title: 'Management review', Icon: Users2, desc: 'Leadership reviews audit findings, complaints, supplier performance and resources.', result: 'Signed review minutes and an improvement plan.' },
  { title: 'Certification audit', Icon: SearchCheck, desc: 'An independent accredited certification body audits your site. ESSOR supports your team on the day.', result: 'A team that can show its evidence clearly.' },
  { title: 'Certification decision', Icon: BadgeCheck, desc: 'We help you close any non-conformities. The certification body decides whether to issue the certificate.', result: 'Certificate issued once requirements are met.' },
  { title: 'Surveillance', Icon: RefreshCw, desc: 'Monthly check-ins, mock audits and preparation for annual surveillance audits.', result: 'Year-round audit readiness.' },
];

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const BLUE_BUTTON = `min-h-11 px-5 rounded-xl bg-[#012B53] hover:bg-[#0C5A91] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 ${FOCUS}`;
const WRAP = 'mx-auto max-w-6xl px-3 sm:px-6 lg:px-8';

export const ProcessPage: React.FC<ProcessPageProps> = ({ onOpenEnquiry, onNavigate }) => {
  const [tab, setTab] = useState<'STEPS' | 'STAGES'>('STEPS');
  const [index, setIndex] = useState(0);
  const step = STEPS[index];
  const StepIcon = step.Icon;

  return (
    <div className="min-h-screen w-full bg-[#FAFBF9] pb-12">
      <nav aria-label="Breadcrumb" className="border-b border-neutral-200 bg-white">
        <div className={`${WRAP} flex items-center gap-2 py-3 text-sm text-neutral-500`}>
          <button type="button" onClick={() => onNavigate('/')} className={`hover:text-[#012B53] ${FOCUS}`}>Home</button>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          <span aria-current="page" className="font-bold text-neutral-900">Our process</span>
        </div>
      </nav>

      <header className={`${WRAP} pt-3 sm:pt-5`}>
        <div className="relative overflow-hidden rounded-2xl" style={{ background: '#012B53' }}>
          <img src={auditImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(100deg, rgba(1,43,83,0.96) 0%, rgba(1,43,83,0.86) 55%, rgba(46,107,31,0.7) 100%)' }} />
          <div className="relative px-4 py-5 sm:px-7 sm:py-8">
            {/* Inline colours stop global CSS from hiding text on the photo */}
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl" style={{ color: '#FFFFFF' }}>Your path to food safety certification</h1>
            <p className="mt-1.5 max-w-xl text-sm sm:text-base" style={{ color: '#E6F4EC' }}>
              Certified, experienced auditors guide you from the first gap check to surveillance audits.
            </p>
            <button
              type="button"
              onClick={() => onOpenEnquiry('Gap Assessment')}
              className={`mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-full px-5 text-sm font-bold hover:brightness-95 ${FOCUS}`}
              style={{ background: '#B7E56F', color: '#012B53' }}
            >
              Start with a gap analysis <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className={`${WRAP} pt-5`}>
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-neutral-100 p-1 sm:max-w-md">
          {([['STEPS', '8-step journey'], ['STAGES', 'Engagement stages']] as const).map(([key, label]) => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)} className={`min-h-11 rounded-lg text-sm font-bold ${FOCUS} ${tab === key ? 'bg-[#012B53] text-white' : 'text-neutral-700'}`}>
              {label}
            </button>
          ))}
        </div>

        {tab === 'STEPS' ? (
          <div className="mt-4 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6">
            <p className="text-sm text-neutral-600">Tap a number to see what happens at each step.</p>
            <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8">
              {STEPS.map((s, i) => (
                <button
                  key={s.title}
                  type="button"
                  aria-label={`Step ${i + 1}: ${s.title}`}
                  aria-current={i === index ? 'step' : undefined}
                  onClick={() => setIndex(i)}
                  className={`min-h-11 rounded-xl text-base font-black ${FOCUS} ${
                    i === index ? 'bg-[#012B53] text-white' : i < index ? 'bg-emerald-100 text-emerald-900' : 'bg-neutral-100 text-neutral-600'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-neutral-100">
              <div className="h-full bg-[#4C8E20] transition-[width] duration-500" style={{ width: `${((index + 1) / STEPS.length) * 100}%` }} />
            </div>

            <div aria-live="polite" className="mt-5 flex flex-col gap-4 sm:flex-row">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#012B53]">
                <StepIcon className="h-7 w-7" style={{ color: '#B7E56F' }} aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-xl font-black text-[#012B53] sm:text-2xl">Step {index + 1}: {step.title}</h2>
                <p className="mt-2 max-w-2xl text-sm text-neutral-600 sm:text-base">{step.desc}</p>
                <p className="mt-3 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />You get: {step.result}
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-between gap-2 border-t border-neutral-100 pt-4">
              <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)} className={BLUE_BUTTON}>
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
              <button type="button" disabled={index === STEPS.length - 1} onClick={() => setIndex(index + 1)} className={BLUE_BUTTON}>
                Next <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {ENGAGEMENT_STAGES.map((stage) => (
              <article key={stage.step} className="grid gap-4 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6 md:grid-cols-[1.5fr_1fr]">
                <div>
                  <p className="text-sm font-bold text-[#2E6B1F]">Stage {stage.step}: {stage.description}</p>
                  <h2 className="mt-1 text-lg font-black text-[#012B53] sm:text-xl">{stage.title}</h2>
                  <p className="mt-2 text-sm text-neutral-600">{stage.details}</p>
                </div>
                <div className="rounded-xl bg-emerald-50 p-4">
                  <p className="text-sm font-black text-emerald-900">Outcome</p>
                  <p className="mt-1 text-sm text-neutral-800">{stage.outcome}</p>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:p-6">
          <h2 className="text-lg font-black text-[#012B53]">Start with one requirement</h2>
          <p className="mt-1 max-w-2xl text-sm text-neutral-700">
            Begin with a focused gap assessment, then add implementation or surveillance support only if it helps you.
          </p>
          <button type="button" onClick={() => onOpenEnquiry('Audit & Certification Readiness')} className={`${BLUE_BUTTON} mt-4 w-full sm:w-auto`}>
            Talk to an auditor <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </main>
    </div>
  );
};