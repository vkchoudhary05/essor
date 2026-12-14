import React, { useState, useEffect } from 'react';
import { AUDIT_STANDARDS, AuditStandard } from '../../data/standardsData';
import { CertificationBadge } from '../home/CertificationBadge';
import { STANDARD_LOCAL_IMAGES, DEFAULT_STANDARD_VISUAL } from '../../assets/standardImageAssets';
import auditImg from '../../assets/images/audit_readiness_inspection_1791962115904.jpg';
import { ShieldCheck, ChevronRight, ArrowRight, BadgeCheck, MessageCircle } from 'lucide-react';

/* Scheme version notes, updated December 2026. */
const VERSION_NOTES: { match: RegExp; note: string }[] = [
  { match: /FSSC/i, note: 'V7 published May 2026 (upgrades May 2027–Apr 2028)' },
  { match: /ISO\s*(22000|9001|14001|45001)/i, note: 'Current edition + Amendment 1:2024 (Climate Action)' },
  { match: /BRCGS.*Food/i, note: 'Issue 9 active; Issue 10 technical prep' },
  { match: /\bSQF\b/i, note: 'Edition 10 audits begin 1 Jan 2027' },
  { match: /\bIFS\b.*Food/i, note: 'Version 8 (Doctrine V5 — Apr 2026)' },
  { match: /\bEIA\b/i, note: 'EIC / IDP export unit approval & health certificates' },
  { match: /\bFSSAI\b/i, note: 'FoSCoS Schedule 4, Hygiene Rating & FoSTaC' },
  { match: /HACCP/i, note: 'Codex Alimentarius CXC 1-1969 (Rev. 2023)' },
  { match: /USDA.*ORGANIC/i, note: 'USDA NOP SOE & India NPOP traceability' },
];

const getVersionNote = (std: AuditStandard) =>
  VERSION_NOTES.find((v) => v.match.test(`${std.code} ${std.name}`))?.note;

type Category = 'ALL' | 'GFSI' | 'ISO' | 'HYGIENE' | 'SPECIALIZED';

const CATEGORIES: { key: Category; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'GFSI', label: 'GFSI benchmarked' },
  { key: 'ISO', label: 'ISO' },
  { key: 'HYGIENE', label: 'Hygiene and statutory' },
  { key: 'SPECIALIZED', label: 'Specialised and dietary' },
];

const BRAND_GRADIENT = 'linear-gradient(120deg, #012B53 0%, #0F4C5C 50%, #2E6B1F 100%)';
const WHATSAPP_URL =
  'https://wa.me/916395843850?text=Hello%20ESSOR%20Team%2C%20I%20would%20like%20guidance%20on%20which%20food%20safety%20certification%20standard%20is%20required%20for%20my%20business.';

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const BLUE_BUTTON = `rounded-xl bg-[#012B53] hover:bg-[#0C5A91] text-white font-bold transition-colors ${FOCUS}`;

interface StandardsDirectoryPageProps {
  onNavigate: (path: string) => void;
  onOpenEnquiry: (standardName?: string) => void;
}

export const StandardsDirectoryPage: React.FC<StandardsDirectoryPageProps> = ({ onNavigate, onOpenEnquiry }) => {
  const [category, setCategory] = useState<Category>('ALL');

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  const standards = AUDIT_STANDARDS.filter((s) => category === 'ALL' || s.category === category);

  return (
    <div className="bg-[#FAFBF9] min-h-screen text-neutral-900 pb-12 sm:pb-20">
      <nav aria-label="Breadcrumb" className="bg-white border-b border-neutral-200">
        <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-2 text-sm text-neutral-500">
          <button type="button" onClick={() => onNavigate('/')} className={`hover:text-[#012B53] ${FOCUS}`}>
            Home
          </button>
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
          <span aria-current="page" className="font-bold text-neutral-900">Audit standards</span>
        </div>
      </nav>

      <header className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-5">
        <div className="relative overflow-hidden rounded-2xl" style={{ background: '#012B53' }}>
          <img src={auditImg} alt="" className="absolute inset-0 w-full h-full object-cover" />
          {/* Dark tint keeps the text readable over the photo */}
          <div aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(100deg, rgba(1,43,83,0.96) 0%, rgba(1,43,83,0.86) 55%, rgba(46,107,31,0.7) 100%)' }} />

          <div className="relative px-4 py-5 sm:px-7 sm:py-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight" style={{ color: '#FFFFFF' }}>
                Food safety audit standards &amp; certification support
              </h1>
              <p className="mt-1.5 text-sm sm:text-base" style={{ color: '#E6F4EC' }}>
                Find the right GFSI, ISO, statutory (FSSAI, EIA, US FDA) or dietary scheme. Our IRCA &amp; Exemplar Global certified lead auditors help prepare your facility with gap assessments, implementation and mock audits.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onOpenEnquiry('Comparative Scheme Diagnostic')}
                  className={`min-h-11 px-5 rounded-full text-sm font-bold inline-flex items-center gap-1.5 hover:brightness-95 ${FOCUS}`}
                  style={{ background: '#B7E56F', color: '#012B53' }}
                >
                  Check my readiness <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`min-h-11 px-5 rounded-full border border-white/50 text-sm font-bold inline-flex items-center gap-1.5 hover:bg-white/10 ${FOCUS}`}
                  style={{ color: '#FFFFFF' }}
                >
                  <MessageCircle className="w-4 h-4" /> Chat with an auditor
                </a>
              </div>
            </div>

            {/* The audit journey, shown like a checklist */}
            <ol className="shrink-0 rounded-xl bg-white p-4 space-y-2.5 shadow-lg lg:w-72">
              {['We check your facility', 'We help you fix the gaps', 'You face the audit prepared'].map((step, i) => (
                <li key={step} className="flex items-center gap-2.5 text-sm font-bold" style={{ color: '#012B53' }}>
                  <span className="w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-xs" style={{ background: '#2E6B1F', color: '#FFFFFF' }}>
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </header>

      <main className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-3 sm:px-6 lg:px-8 mt-5">
        <div className="flex gap-2 overflow-x-auto sm:flex-wrap p-1 [scrollbar-width:none]">
          {CATEGORIES.map(({ key, label }) => {
            const active = category === key;
            const count = key === 'ALL' ? AUDIT_STANDARDS.length : AUDIT_STANDARDS.filter((s) => s.category === key).length;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(key)}
                className={`shrink-0 min-h-11 px-4 rounded-xl text-sm font-bold whitespace-nowrap border ${FOCUS} ${
                  active ? 'bg-[#012B53] border-[#012B53] text-white' : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                }`}
              >
                {label} <span className="opacity-70">{count}</span>
              </button>
            );
          })}
        </div>

        <p aria-live="polite" className="my-3 text-sm text-neutral-500">Showing {standards.length} standards</p>

        {/* 2 columns on phones (1 on very narrow screens), up to 4 on desktop */}
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-5">
          {standards.map((std) => {
            const visual = STANDARD_LOCAL_IMAGES[std.slug] || DEFAULT_STANDARD_VISUAL;
            const note = getVersionNote(std);
            const open = () => onNavigate(`/standards/${std.slug}`);
            return (
              <article
                key={std.id}
                className="group min-w-0 flex flex-col overflow-hidden bg-white rounded-2xl border border-neutral-200 hover:border-[#4C8E20] hover:shadow-xl transition-[border-color,box-shadow]"
              >
                <div onClick={open} className="flex-1 flex flex-col cursor-pointer">
                  <div className="relative aspect-[4/3] overflow-hidden bg-neutral-100">
                    <img
                      src={visual.hero}
                      alt={`${std.name}: ${visual.caption}`}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-2 left-2 p-1 bg-white/95 rounded-xl">
                      <CertificationBadge badgeType={std.badgeType} size="sm" />
                    </div>
                    {std.gfsiBenchmarked && (
                      <span className="absolute bottom-2 left-2 flex items-center gap-1 text-xs font-bold text-emerald-900 bg-white/95 rounded-full px-2 py-0.5">
                        <ShieldCheck className="w-3.5 h-3.5" /> GFSI
                      </span>
                    )}
                  </div>

                  <div className="p-3 sm:p-4 flex-1 flex flex-col">
                    <p className="text-xs font-black text-[#2E6B1F] break-words">{std.code}</p>
                    <h2 className="mt-0.5 text-sm sm:text-base font-black leading-snug">
                      <button type="button" className={`text-left ${FOCUS}`}>{std.name}</button>
                    </h2>
                    <p className="mt-1.5 text-xs sm:text-sm text-neutral-600 line-clamp-3">{std.tagline}</p>
                    {note && <p className="mt-2 text-xs font-semibold text-amber-900 bg-amber-50 rounded-lg p-2">{note}</p>}
                    <p className="mt-auto pt-3 text-xs text-neutral-500">
                      Typical preparation: <strong className="text-neutral-900">{std.typicalTimeline}</strong>
                    </p>
                  </div>
                </div>

                <div className="p-2 sm:p-3 border-t border-neutral-100 flex flex-col sm:flex-row gap-2">
                  <button type="button" onClick={open} className={`${BLUE_BUTTON} sm:flex-1 min-h-11 text-sm`}>
                    Read guide
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenEnquiry(std.name)}
                    aria-label={`Enquire about ${std.name}`}
                    className={`min-h-11 px-4 rounded-xl border border-neutral-200 text-sm font-bold text-[#012B53] hover:bg-blue-50 ${FOCUS}`}
                  >
                    Enquire
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div
          className="mt-10 p-5 sm:p-8 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-5"
          style={{ background: BRAND_GRADIENT }}
        >
          <div>
            <h2 className="text-lg sm:text-2xl font-black" style={{ color: '#FFFFFF' }}>
              Unsure which standard your buyers require?
            </h2>
            <p className="mt-2 max-w-xl text-sm" style={{ color: '#E6F4EC' }}>
              Our auditors review your facility, buyer manuals and export destinations, then recommend the right certification.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenEnquiry('Multi-Standard Scheme Diagnostic')}
            className={`w-full md:w-auto shrink-0 min-h-12 px-6 rounded-xl bg-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-emerald-50 ${FOCUS}`}
            style={{ color: '#012B53' }}
          >
            Book facility gap audit <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </main>
    </div>
  );
};
