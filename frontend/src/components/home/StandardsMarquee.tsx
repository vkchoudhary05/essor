import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { AUDIT_STANDARDS, AuditStandard } from '../../data/standardsData';
import { groupCoursesByStandard } from '../../data/courseStandards';
import { INITIAL_COURSES } from '../../data/initialData';
import { TrainingCourse } from '../../types';
import { CertificationBadge } from './CertificationBadge';
import { StandardDetailModal } from './StandardDetailModal';
import {
  Award,
  ShieldCheck,
  ArrowRight,
  BadgeCheck,
  Briefcase,
  ClipboardCheck,
  Headset,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Pause,
  Play
} from 'lucide-react';

const BUSINESS = {
  eyebrow: 'Audit & certification support',
  headingLead: 'Get audit-ready with',
  headingAccent: 'certified, experienced auditors',
  intro: 'From your first gap analysis to the final certification audit, ESSOR lead auditors prepare your site for all 17 GFSI, ISO, hygiene, statutory and dietary schemes, with documentation, team training and corrective-action support in one place.',
  footer: 'Not sure which scheme you need? Our auditors can guide you.',
  cta: 'Talk to an auditor',
  enquiryLabel: 'Enquire',
};

const TRUST_POINTS = [
  { Icon: BadgeCheck, title: 'Certified auditors', text: 'IRCA & Exemplar Global certified lead auditors across GFSI, ISO, FSSAI & EIA', path: '/team' },
  { Icon: Briefcase, title: 'Experienced audit team', text: 'Practical, on-site food industry & export inspection know-how' },
  { Icon: ClipboardCheck, title: 'Mock audits and gap analysis', text: 'Find and fix issues before audit day' },
  { Icon: Headset, title: 'End-to-end support', text: 'Documents, training and corrective actions' },
];

const AUDIT_JOURNEY = ['Gap analysis', 'Documentation', 'Team training', 'Mock audit', 'Certification audit', 'CAPA closure'];

/* Latest scheme version notes as of December 2026 */
const VERSION_NOTES: { match: RegExp; note: string }[] = [
  { match: /FSSC/i, note: 'V7 published May 2026 (upgrades May 2027–Apr 2028)' },
  { match: /ISO\s*(22000|9001|14001|45001)/i, note: 'Current edition + Amendment 1:2024 (Climate Action)' },
  { match: /BRCGS.*Food/i, note: 'Issue 9 active; Issue 10 technical prep' },
  { match: /\bSQF\b/i, note: 'Edition 10 audits start 1 Jan 2027' },
  { match: /\bIFS\b.*Food/i, note: 'Version 8 (Doctrine V5 — Apr 2026)' },
  { match: /\bEIA\b/i, note: 'EIC / IDP export unit approval & health certificates' },
  { match: /\bFSSAI\b/i, note: 'FoSCoS Schedule 4, Hygiene Rating & FoSTaC' },
  { match: /HACCP/i, note: 'Codex Alimentarius CXC 1-1969 (Rev. 2023)' },
  { match: /USDA.*ORGANIC/i, note: 'USDA NOP SOE & India NPOP compliance' },
];

const getVersionNote = (std: AuditStandard) =>
  VERSION_NOTES.find((v) => v.match.test(`${std.code} ${std.name}`))?.note;

type Category = 'ALL' | 'GFSI' | 'ISO' | 'HYGIENE' | 'SPECIALIZED';

const CATEGORIES: { key: Category; label: string }[] = [
  { key: 'ALL', label: 'All schemes' },
  { key: 'GFSI', label: 'GFSI benchmarked' },
  { key: 'ISO', label: 'ISO' },
  { key: 'HYGIENE', label: 'Hygiene and statutory' },
  { key: 'SPECIALIZED', label: 'Specialised and dietary' },
];

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E7D25]';
const CARD_STEP_PX = 310;

interface StandardsMarqueeProps {
  courses?: TrainingCourse[];
  onNavigate?: (path: string) => void;
  onOpenEnquiry?: (standardName?: string) => void;
}

export const StandardsMarquee: React.FC<StandardsMarqueeProps> = ({ courses, onNavigate, onOpenEnquiry }) => {
  const publishedCourses = useMemo(() => {
    const list = courses && courses.length ? courses : INITIAL_COURSES;
    return list.filter((c) => !c.status || c.status === 'PUBLISHED');
  }, [courses]);
  const courseCountBySlug = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const { standard, courses: mapped } of groupCoursesByStandard(publishedCourses)) counts[standard.slug] = mapped.length;
    return counts;
  }, [publishedCourses]);
  const gfsiCount = AUDIT_STANDARDS.filter((s) => s.gfsiBenchmarked).length;
  const [selected, setSelected] = useState<AuditStandard | null>(null);
  const [category, setCategory] = useState<Category>('ALL');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isUserInteracting, setIsUserInteracting] = useState(false);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const resumeTimerRef = useRef<number | null>(null);

  const standards = useMemo(
    () => AUDIT_STANDARDS.filter((s) => category === 'ALL' || s.category === category),
    [category]
  );

  // Duplicate track so right-to-left auto-scroll wraps seamlessly without jumps, starting with #1 at the left.
  const carouselItems = useMemo(() => {
    const base = standards.length < 5 ? [...standards, ...standards] : standards;
    return [...base, ...base];
  }, [standards]);

  const pauseBrieflyAfterManualControl = useCallback(() => {
    setIsUserInteracting(true);
    if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = window.setTimeout(() => {
      setIsUserInteracting(false);
    }, 3200);
  }, []);

  // Reset scroll to the first scheme cleanly when switching category tabs
  useEffect(() => {
    const el = scrollerRef.current;
    if (el) {
      el.scrollLeft = 0;
    }
    setActiveIndex(0);
  }, [category]);

  // Continuous right-to-left automatic scroll (glides right -> left smoothly via native scrollLeft)
  useEffect(() => {
    if (!isAutoPlaying || isUserInteracting) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let rafId = 0;
    const step = () => {
      const el = scrollerRef.current;
      if (el) {
        const halfWidth = el.scrollWidth / 2;
        if (halfWidth > 0) {
          el.scrollLeft += 0.65;
          if (el.scrollLeft >= halfWidth) {
            el.scrollLeft -= halfWidth;
          }
          const idx = Math.round((el.scrollLeft % halfWidth) / CARD_STEP_PX) % standards.length;
          setActiveIndex((prev) => (prev === idx ? prev : idx));
        }
      }
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isAutoPlaying, isUserInteracting, standards.length]);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
    };
  }, []);

  const handleManualScroll = () => {
    const el = scrollerRef.current;
    if (!el || standards.length === 0) return;
    const halfWidth = el.scrollWidth / 2;
    if (halfWidth > 0) {
      const idx = Math.round((el.scrollLeft % halfWidth) / CARD_STEP_PX) % standards.length;
      setActiveIndex(idx);
    }
  };

  const scrollByDirection = (direction: 'left' | 'right') => {
    const el = scrollerRef.current;
    if (!el) return;
    pauseBrieflyAfterManualControl();
    const halfWidth = el.scrollWidth / 2;
    if (direction === 'left' && el.scrollLeft < CARD_STEP_PX && halfWidth > 0) {
      el.scrollLeft += halfWidth;
    } else if (direction === 'right' && halfWidth > 0 && el.scrollLeft >= halfWidth) {
      el.scrollLeft -= halfWidth;
    }
    el.scrollBy({
      left: direction === 'right' ? CARD_STEP_PX : -CARD_STEP_PX,
      behavior: 'smooth',
    });
  };

  const jumpToIndex = (idx: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    pauseBrieflyAfterManualControl();
    setActiveIndex(idx);
    el.scrollTo({
      left: idx * CARD_STEP_PX,
      behavior: 'smooth',
    });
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
        <header className="mb-6 grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-center">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full border border-[#3E7D25]/25 bg-white px-3 py-1 text-[11px] font-black uppercase tracking-wider text-[#2E6B1F]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {BUSINESS.eyebrow} · {AUDIT_STANDARDS.length} schemes
            </p>
            <h2 id="audit-standards-title" className="mt-3 text-2xl sm:text-3xl lg:text-[2.6rem] lg:leading-[1.1] font-black tracking-tight text-[#012B53]">
              {BUSINESS.headingLead}{' '}
              <span className="bg-gradient-to-r from-[#0C5A91] to-[#3E7D25] bg-clip-text text-transparent">
                {BUSINESS.headingAccent}
              </span>
            </h2>
            <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-neutral-600">{BUSINESS.intro}</p>

            {/* Audit journey: gap analysis to certificate */}
            <ol className="mt-4 flex flex-wrap items-center gap-x-1.5 gap-y-2" aria-label="How we take you from gap analysis to certification">
              {AUDIT_JOURNEY.map((step, i) => (
                <li key={step} className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#0C5A91]/15 px-2.5 py-1 text-xs font-bold text-[#012B53] shadow-2xs">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#0C5A91] text-[9px] font-black text-white">{i + 1}</span>
                    {step}
                  </span>
                  {i < AUDIT_JOURNEY.length - 1 && <ChevronRight className="h-3.5 w-3.5 text-neutral-400" aria-hidden="true" />}
                </li>
              ))}
            </ol>

            <div className="mt-5 flex flex-wrap gap-2">
              {onOpenEnquiry && (
                <button
                  type="button"
                  onClick={() => onOpenEnquiry()}
                  className={`min-h-11 px-5 rounded-xl bg-[#0C5A91] hover:bg-[#012B53] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors ${FOCUS}`}
                >
                  Book a gap analysis <ArrowRight className="w-4 h-4" />
                </button>
              )}
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('/standards')}
                  className={`min-h-11 px-5 rounded-xl border border-[#0C5A91]/25 bg-white text-[#0C5A91] text-sm font-bold inline-flex items-center gap-1.5 hover:bg-[#EAF4FB] transition-colors ${FOCUS}`}
                >
                  View all {AUDIT_STANDARDS.length} schemes
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { value: AUDIT_STANDARDS.length, label: 'Schemes covered', sub: 'GFSI, ISO, hygiene, statutory & dietary' },
              { value: gfsiCount, label: 'GFSI-benchmarked', sub: 'FSSC 22000, BRCGS, SQF, IFS & more' },
              { value: publishedCourses.length, label: 'Training courses', sub: 'Mapped to every standard →', path: '/training' },
              { value: AUDIT_JOURNEY.length, label: 'Step audit roadmap', sub: 'Gap analysis to CAPA closure' },
            ].map(({ value, label, sub, path }) => {
              const body = (
                <>
                  <span className="block text-3xl sm:text-4xl font-black tabular-nums text-[#012B53]">{value}</span>
                  <span className="mt-1 block text-sm font-black text-[#0C5A91]">{label}</span>
                  <span className="mt-0.5 block text-xs text-neutral-500">{sub}</span>
                </>
              );
              const box = 'rounded-2xl border border-[#0C5A91]/15 bg-white p-4 shadow-2xs text-left';
              return path && onNavigate ? (
                <button
                  key={label}
                  type="button"
                  onClick={() => onNavigate(path)}
                  className={`${box} hover:border-[#0C5A91] hover:shadow-md transition-all cursor-pointer ${FOCUS}`}
                >
                  {body}
                </button>
              ) : (
                <div key={label} className={box}>{body}</div>
              );
            })}
          </div>
        </header>

        <ul
          className="mb-6 grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-1 overflow-hidden rounded-2xl p-2"
          style={{ background: 'linear-gradient(120deg, #012B53 0%, #0C5A91 55%, #1373AE 100%)' }}
        >
          {TRUST_POINTS.map(({ Icon, title, text, path }) => (
            <li key={title} className="flex gap-3 p-4">
              <Icon className="w-6 h-6 shrink-0" style={{ color: '#B7E56F' }} aria-hidden="true" />
              <div>
                {path && onNavigate ? (
                  <button
                    type="button"
                    onClick={() => onNavigate(path)}
                    className={`text-left text-sm font-black hover:underline cursor-pointer ${FOCUS}`}
                    style={{ color: '#FFFFFF' }}
                  >
                    {title}
                  </button>
                ) : (
                  <p className="text-sm font-black" style={{ color: '#FFFFFF' }}>{title}</p>
                )}
                <p className="mt-0.5 text-sm" style={{ color: '#E6F4EC' }}>{text}</p>
              </div>
            </li>
          ))}
        </ul>

        {/* Category Filter Tabs */}
        <div className="mb-4 flex gap-2 overflow-x-auto sm:flex-wrap p-1 [scrollbar-width:none]">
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
                {label} <span className={`tabular-nums ${active ? 'text-[#A4D65E]' : 'text-neutral-500'}`}>{count}</span>
              </button>
            );
          })}
        </div>

        {/* Status Bar above Carousel */}
        <div className="mb-2 flex items-center justify-between gap-2 text-xs text-neutral-500">
          <span className="inline-flex items-center gap-2 font-semibold text-[#012B53]">
            <span className="relative flex h-2 w-2">
              <span className={`absolute inline-flex h-full w-full rounded-full bg-[#3E7D25] ${isAutoPlaying ? 'animate-ping opacity-75' : 'opacity-0'}`} />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#3E7D25]" />
            </span>
            <span>{standards.length} schemes · Scroll, swipe, or use arrows</span>
          </span>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('/standards')}
              className="font-bold text-[#0C5A91] hover:underline cursor-pointer"
            >
              Open full directory →
            </button>
          )}
        </div>

        {/* Auto-Scrolling + User-Scrollable Carousel with Edge Arrows */}
        <div
          className="relative group"
          onMouseEnter={() => setIsUserInteracting(true)}
          onMouseLeave={() => setIsUserInteracting(false)}
          onTouchStart={() => setIsUserInteracting(true)}
          onTouchEnd={pauseBrieflyAfterManualControl}
        >
          {/* Left Edge Arrow */}
          <button
            type="button"
            onClick={() => scrollByDirection('left')}
            aria-label="Scroll schemes left"
            className="hidden sm:flex items-center justify-center absolute -left-3 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-white/95 border border-neutral-200 text-[#012B53] shadow-lg hover:bg-[#EAF4FB] hover:border-[#0C5A91] transition-all cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Horizontal Scroll Track */}
          <div
            ref={scrollerRef}
            onScroll={handleManualScroll}
            className="flex gap-4 overflow-x-auto scroll-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {carouselItems.map((std, idx) => {
              const note = getVersionNote(std);
              const isClone = idx >= standards.length;
              return (
                <article
                  key={`${std.id}-${idx}`}
                  aria-hidden={isClone}
                  className="w-[270px] sm:w-[294px] shrink-0 flex flex-col bg-white rounded-2xl border border-neutral-200 hover:border-[#0C5A91] hover:shadow-lg transition-all shadow-2xs"
                >
                  <div onClick={() => openStandard(std)} className="p-4 flex-1 flex flex-col cursor-pointer">
                    <div className="flex items-start justify-between gap-2 mb-2.5">
                      <CertificationBadge badgeType={std.badgeType} size="md" />
                      <div className="text-right text-[11px] text-neutral-500 font-semibold">
                        <span>{std.categoryLabel}</span>
                        {std.gfsiBenchmarked && (
                          <span className="mt-1 flex items-center justify-end gap-1 font-bold text-emerald-800">
                            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" /> GFSI
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-[11px] font-black text-[#0C5A91] break-words">{std.code}</p>
                    <h3 className="mt-0.5 text-sm font-black text-neutral-900 leading-snug line-clamp-1">
                      {std.name}
                    </h3>
                    <p className="mt-1 text-xs text-neutral-600 line-clamp-2">{std.tagline}</p>

                    {note && (
                      <p className="mt-2.5 flex gap-1.5 text-[11px] font-semibold text-amber-900 bg-amber-50 rounded-lg p-2 line-clamp-2">
                        <Award className="w-3.5 h-3.5 shrink-0 mt-px" aria-hidden="true" />
                        <span>{note}</span>
                      </p>
                    )}
                  </div>

                  {onNavigate && (courseCountBySlug[std.slug] || 0) > 0 && (
                    <button
                      type="button"
                      tabIndex={isClone ? -1 : 0}
                      onClick={() => onNavigate(`/training?standard=${encodeURIComponent(std.slug)}`)}
                      className={`mx-3 mb-2 inline-flex items-center justify-between gap-2 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-[#2E6B1F] hover:bg-emerald-100 ${FOCUS}`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                        {courseCountBySlug[std.slug]} training {courseCountBySlug[std.slug] === 1 ? 'course' : 'courses'}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}

                  <div className="px-3 py-2.5 border-t border-neutral-100 flex gap-2">
                    <button
                      type="button"
                      tabIndex={isClone ? -1 : 0}
                      onClick={() => openStandard(std)}
                      className={`flex-1 min-h-9 rounded-xl bg-[#0C5A91] hover:bg-[#012B53] text-white text-xs font-bold transition-colors whitespace-nowrap ${FOCUS}`}
                    >
                      Read guide
                    </button>
                    {onOpenEnquiry && (
                      <button
                        type="button"
                        tabIndex={isClone ? -1 : 0}
                        onClick={() => onOpenEnquiry(std.name)}
                        aria-label={`Enquire about ${std.name}`}
                        className={`min-h-9 px-3 rounded-xl border border-[#0C5A91]/20 text-[#0C5A91] text-xs font-bold hover:bg-[#EAF4FB] whitespace-nowrap ${FOCUS}`}
                      >
                        {BUSINESS.enquiryLabel}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Right Edge Arrow */}
          <button
            type="button"
            onClick={() => scrollByDirection('right')}
            aria-label="Scroll schemes right"
            className="hidden sm:flex items-center justify-center absolute -right-3 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-white/95 border border-neutral-200 text-[#012B53] shadow-lg hover:bg-[#EAF4FB] hover:border-[#0C5A91] transition-all cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Bottom Arrow + Small Indicator Buttons Control Bar */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => scrollByDirection('left')}
            aria-label="Previous scheme"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 bg-white text-[#012B53] hover:bg-[#EAF4FB] hover:border-[#0C5A91] transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex flex-wrap items-center justify-center gap-1.5" role="tablist" aria-label="Scheme carousel slides">
            {standards.map((std, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={std.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Jump to ${std.name}`}
                  title={std.name}
                  onClick={() => jumpToIndex(idx)}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    isActive
                      ? 'w-6 bg-[#0C5A91]'
                      : 'w-2.5 bg-slate-300 hover:bg-slate-400'
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => scrollByDirection('right')}
            aria-label="Next scheme"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 bg-white text-[#012B53] hover:bg-[#EAF4FB] hover:border-[#0C5A91] transition-colors cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsAutoPlaying((p) => !p)}
            aria-label={isAutoPlaying ? 'Pause automatic scrolling' : 'Resume automatic scrolling'}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-neutral-300 bg-white px-2.5 text-[11px] font-bold text-[#012B53] hover:bg-[#EAF4FB] transition-colors cursor-pointer"
          >
            {isAutoPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{isAutoPlaying ? 'Pause' : 'Auto'}</span>
          </button>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#0C5A91]/20 bg-[#EAF4FB] p-5">
          <p className="text-base font-bold text-[#012B53]">{BUSINESS.footer}</p>
          {onOpenEnquiry && (
            <button
              type="button"
              onClick={() => onOpenEnquiry()}
              className={`w-full sm:w-auto shrink-0 min-h-12 px-6 rounded-xl bg-[#0C5A91] hover:bg-[#012B53] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${FOCUS}`}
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
