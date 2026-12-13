import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { AUDIT_STANDARDS, AuditStandard } from '../../data/standardsData';
import { CertificationBadge } from './CertificationBadge';
import { StandardDetailModal } from './StandardDetailModal';
import { Award, ShieldCheck, ArrowRight, ChevronLeft, ChevronRight, BadgeCheck, Briefcase, ClipboardCheck, Headset } from 'lucide-react';

/* ---- EDIT: your business wording ---- */
const BUSINESS = {
  heading: 'Get audit-ready with certified, experienced auditors',
  intro: 'Essor Compliance Solutions offers expert audit and certification support, from your first gap analysis to the final audit, across GFSI, ISO, hygiene, statutory and dietary schemes.',
  footer: 'Not sure which scheme you need? Our auditors can guide you.',
  cta: 'Talk to an auditor',
  enquiryLabel: 'Enquire',
};

/* ---- EDIT: keep only the points that are true for your team ---- */
const TRUST_POINTS = [
  { Icon: BadgeCheck, title: 'Certified auditors', text: 'Guidance from qualified lead auditors' },
  { Icon: Briefcase, title: 'Experienced audit team', text: 'Practical, on-site food industry know-how' },
  { Icon: ClipboardCheck, title: 'Mock audits and gap analysis', text: 'Find and fix issues before audit day' },
  { Icon: Headset, title: 'End-to-end support', text: 'Documents, training and corrective actions' },
];

/* ---- Scheme version notes, checked December 2026. Review every few months. ---- */
const VERSION_NOTES: { match: RegExp; note: string }[] = [
  { match: /FSSC/i, note: 'V7 audits required from 1 May 2027' },
  { match: /ISO\s*22000/i, note: '2018 edition + Amendment 1:2024' },
  { match: /BRCGS.*Food/i, note: 'Issue 9 current; Issue 10 planned 2027' },
  { match: /\bSQF\b/i, note: 'Edition 10 audits expected from 2 Jan 2027' },
  { match: /\bIFS\b.*Food/i, note: 'Version 8 current' },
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

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E7D25]';

interface StandardsMarqueeProps {
  onNavigate?: (path: string) => void;
  onOpenEnquiry?: (standardName?: string) => void;
}

export const StandardsMarquee: React.FC<StandardsMarqueeProps> = ({ onNavigate, onOpenEnquiry }) => {
  const [selected, setSelected] = useState<AuditStandard | null>(null);
  const [category, setCategory] = useState<Category>('ALL');
  const [edges, setEdges] = useState({ left: false, right: false });
  const [dragging, setDragging] = useState(false);

  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, moved: false, x: 0, scroll: 0 });

  const standards = useMemo(
    () => AUDIT_STANDARDS.filter((s) => category === 'ALL' || s.category === category),
    [category]
  );

  const updateEdges = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setEdges({
      left: el.scrollLeft > 10,
      right: el.scrollLeft < el.scrollWidth - el.clientWidth - 10,
    });
  }, []);

  useEffect(() => {
    trackRef.current?.scrollTo({ left: 0 });
    updateEdges();
    window.addEventListener('resize', updateEdges);
    return () => window.removeEventListener('resize', updateEdges);
  }, [standards, updateEdges]);

  const scrollByPage = (dir: 1 | -1) => {
    const el = trackRef.current;
    el?.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: 'smooth' });
  };

  /* Mouse drag only. Touch screens use native swiping. */
  const onPointerDown = (e: React.PointerEvent) => {
    drag.current.moved = false;
    if (e.pointerType !== 'mouse' || e.button !== 0 || !trackRef.current) return;
    drag.current = { active: true, moved: false, x: e.clientX, scroll: trackRef.current.scrollLeft };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.active || !trackRef.current) return;
    const walk = e.clientX - d.x;
    if (Math.abs(walk) > 5 && !d.moved) {
      d.moved = true;
      setDragging(true);
    }
    if (d.moved) trackRef.current.scrollLeft = d.scroll - walk;
  };

  const endDrag = () => {
    drag.current.active = false;
    setDragging(false);
  };

  const openStandard = (std: AuditStandard) => {
    if (onNavigate) onNavigate(`/standards/${std.slug}`);
    else setSelected(std);
  };

  return (
    <section
      id="audit-standards"
      aria-labelledby="audit-standards-title"
      className="py-10 sm:py-14 lg:py-20 bg-[#F5F9FD] border-b border-[#0C5A91]/10 overflow-hidden"
    >
      <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div className="max-w-2xl">
            <h2 id="audit-standards-title" className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-[#012B53]">
              {BUSINESS.heading}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-neutral-600">{BUSINESS.intro}</p>
          </div>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('/standards')}
              className={`self-start md:self-auto shrink-0 min-h-11 flex items-center gap-1.5 text-sm font-bold text-[#0C5A91] hover:text-[#012B53] hover:underline ${FOCUS}`}
            >
              View all {AUDIT_STANDARDS.length} schemes <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </header>

        <ul
          className="mb-6 grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-1 overflow-hidden rounded-2xl p-2"
          style={{ background: 'linear-gradient(120deg, #012B53 0%, #0C5A91 55%, #1373AE 100%)' }}
        >
          {TRUST_POINTS.map(({ Icon, title, text }) => (
            <li key={title} className="flex gap-3 p-4">
              <Icon className="w-6 h-6 shrink-0" style={{ color: '#B7E56F' }} aria-hidden="true" />
              <div>
                <p className="text-sm font-black" style={{ color: '#FFFFFF' }}>{title}</p>
                <p className="mt-0.5 text-sm" style={{ color: '#E6F4EC' }}>{text}</p>
              </div>
            </li>
          ))}
        </ul>

        {/* Filters: scroll on phones, wrap on larger screens */}
        <div className="mb-5 flex gap-2 overflow-x-auto sm:flex-wrap p-1 [scrollbar-width:none]">
          {CATEGORIES.map(({ key, label }) => {
            const active = category === key;
            const count = key === 'ALL' ? AUDIT_STANDARDS.length : AUDIT_STANDARDS.filter((s) => s.category === key).length;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(key)}
                className={`shrink-0 min-h-11 px-4 rounded-xl text-sm font-bold whitespace-nowrap border transition-colors ${FOCUS} ${
                  active ? 'bg-[#0C5A91] border-[#0C5A91] text-white shadow-sm' : 'bg-white border-[#0C5A91]/15 text-neutral-700 hover:border-[#0C5A91]/40 hover:bg-[#EAF4FB]'
                }`}
              >
                {label} <span className={active ? 'text-[#A4D65E]' : 'text-neutral-500'}>{count}</span>
              </button>
            );
          })}
        </div>

        <div
          ref={trackRef}
          onScroll={updateEdges}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerLeave={endDrag}
          onClickCapture={(e) => {
            if (drag.current.moved) {
              e.stopPropagation();
              drag.current.moved = false;
            }
          }}
          className={`flex gap-3 sm:gap-4 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
            dragging ? 'cursor-grabbing select-none' : 'snap-x snap-mandatory md:cursor-grab'
          }`}
        >
          {standards.map((std) => {
            const note = getVersionNote(std);
            return (
              <article
                key={std.id}
                className="shrink-0 snap-start w-[82%] max-w-[320px] sm:max-w-none sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-3rem)/4)] flex flex-col bg-white rounded-2xl border border-neutral-200 hover:border-[#0C5A91] transition-colors"
              >
                <div onClick={() => openStandard(std)} className="p-4 flex-1 flex flex-col cursor-pointer">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <CertificationBadge badgeType={std.badgeType} size="md" />
                    {std.gfsiBenchmarked && (
                      <span className="flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-full px-2 py-1">
                        <ShieldCheck className="w-3.5 h-3.5" /> GFSI
                      </span>
                    )}
                  </div>

                  <p className="text-xs font-black text-[#0C5A91] break-words">{std.code}</p>
                  <h3 className="mt-0.5 text-base font-black text-neutral-900 leading-snug">
                    <button type="button" className={`text-left ${FOCUS}`}>{std.name}</button>
                  </h3>
                  <p className="mt-1.5 text-sm text-neutral-600 line-clamp-3">{std.tagline}</p>

                  {note && (
                    <p className="mt-3 flex gap-1.5 text-xs font-semibold text-amber-900 bg-amber-50 rounded-lg p-2">
                      <Award className="w-3.5 h-3.5 shrink-0 mt-px" /> {note}
                    </p>
                  )}

                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {std.targetIndustries.slice(0, 2).map((ind) => (
                      <li key={ind} className="text-xs px-2 py-1 rounded-md bg-neutral-100 text-neutral-600">{ind}</li>
                    ))}
                  </ul>

                  <p className="mt-auto pt-3 text-xs text-neutral-500">
                    Typical preparation: <strong className="text-neutral-900">{std.typicalTimeline}</strong>
                  </p>
                </div>

                <div className="p-3 border-t border-neutral-100 flex gap-2">
                  <button
                    type="button"
                    onClick={() => openStandard(std)}
                    className={`flex-1 min-h-11 rounded-xl bg-[#0C5A91] hover:bg-[#012B53] text-white text-sm font-bold transition-colors ${FOCUS}`}
                  >
                    Read guide
                  </button>
                  {onOpenEnquiry && (
                    <button
                      type="button"
                      onClick={() => onOpenEnquiry(std.name)}
                      aria-label={`Enquire about ${std.name}`}
                      className={`min-h-11 px-4 rounded-xl border border-[#0C5A91]/20 text-[#0C5A91] text-sm font-bold hover:bg-[#EAF4FB] ${FOCUS}`}
                    >
                      {BUSINESS.enquiryLabel}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-4 flex justify-end">
          <div className="flex gap-2">
            {([[-1, ChevronLeft, edges.left, 'Previous schemes'], [1, ChevronRight, edges.right, 'Next schemes']] as const).map(
              ([dir, Icon, enabled, label]) => (
                <button
                  key={label}
                  type="button"
                  aria-label={label}
                  disabled={!enabled}
                  onClick={() => scrollByPage(dir)}
                  className={`w-11 h-11 rounded-full border border-neutral-300 bg-white flex items-center justify-center disabled:opacity-35 ${FOCUS}`}
                >
                  <Icon className="w-5 h-5" />
                </button>
              )
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#0C5A91]/20 bg-[#EAF4FB] p-5">
          <p className="text-base font-bold text-[#012B53]">{BUSINESS.footer}</p>
          {onOpenEnquiry && (
            <button
              type="button"
              onClick={() => onOpenEnquiry()}
              className={`w-full sm:w-auto shrink-0 min-h-12 px-6 rounded-xl bg-[#0C5A91] hover:bg-[#012B53] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors ${FOCUS}`}
            >
              {BUSINESS.cta} <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <StandardDetailModal
        standard={selected}
        allStandards={AUDIT_STANDARDS}
        isOpen={!!selected}
        onClose={() => setSelected(null)}
        onSelectStandard={setSelected}
        onOpenEnquiry={(name) => onOpenEnquiry?.(name)}
        onNavigateToDetail={(slug) => {
          setSelected(null);
          onNavigate?.(`/standards/${slug}`);
        }}
      />
    </section>
  );
};
