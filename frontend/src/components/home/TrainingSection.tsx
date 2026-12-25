import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BadgeCheck, Calendar, Check, ClipboardCheck, Clock3, GraduationCap, ShieldCheck, Timer } from 'lucide-react';
import { TrainingCourse } from '../../types';
import { INITIAL_COURSES } from '../../data/initialData';
import { TrainingBookingModal, getCoursePricing } from '../common/TrainingBookingModal';
import { getCourseImage } from '../../data/courseImages';

interface TrainingSectionProps {
  courses: TrainingCourse[];
  onNavigate: (path: string) => void;
  onOpenEnquiry: (courseTitle?: string) => void;
  /** Opens the sample certificate preview (optional). */
  onOpenCertModal?: () => void;
}

/** How many courses the home page shows; the full list is on /training. */
const HOME_COURSE_LIMIT = 4;

type Level = 'ELEMENTARY' | 'PROFESSIONAL' | 'AUDITOR';

/** Look for each level: card band, accent and icon. Colours are inline so global button rules can't override them. */
const LEVELS: Record<Level, { label: string; short: string; band: string; accent: string; soft: string; Icon: typeof GraduationCap }> = {
  ELEMENTARY: { label: 'Elementary', short: 'Beginner friendly', band: 'linear-gradient(135deg,#2F8F3A 0%,#75B72B 100%)', accent: '#2F8F3A', soft: '#EEF8E6', Icon: GraduationCap },
  PROFESSIONAL: { label: 'Professional', short: 'For working staff', band: 'linear-gradient(135deg,#012B53 0%,#0C5A91 100%)', accent: '#0C5A91', soft: '#EAF4FB', Icon: ShieldCheck },
  AUDITOR: { label: 'Internal Auditor', short: 'Career booster', band: 'linear-gradient(135deg,#7C2D12 0%,#D97706 100%)', accent: '#B45309', soft: '#FEF3E2', Icon: ClipboardCheck }
};

function levelOf(course: TrainingCourse): Level {
  const cat = (course.category || '').toLowerCase();
  if (cat.includes('auditor')) return 'AUDITOR';
  if (cat.includes('professional')) return 'PROFESSIONAL';
  if (cat.includes('elementary')) return 'ELEMENTARY';
  const dur = (course.duration || '').toLowerCase();
  if (dur.includes('0.5')) return 'ELEMENTARY';
  if (dur.includes('2')) return 'AUDITOR';
  return 'PROFESSIONAL';
}

const cleanTitle = (title: string) => title.replace(/^Industry-Oriented\s+/i, '');

function getOfferCycleRemaining(): string {
  const cycleSeconds = 6 * 3600;
  const remaining = cycleSeconds - (Math.floor(Date.now() / 1000) % cycleSeconds);
  const hrs = String(Math.floor(remaining / 3600)).padStart(2, '0');
  const mins = String(Math.floor((remaining % 3600) / 60)).padStart(2, '0');
  const secs = String(remaining % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

const PERKS = ['Live online class', 'QR-verified certificate', 'GST invoice'];

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E7D25]';

export const TrainingSection: React.FC<TrainingSectionProps> = ({ courses, onNavigate, onOpenCertModal }) => {
  const [bookingCourse, setBookingCourse] = useState<TrainingCourse | null>(null);
  const [countdown, setCountdown] = useState<string>(() => getOfferCycleRemaining());
  const [level, setLevel] = useState<Level | 'ALL'>('ALL');

  const orderedCourses = useMemo(
    () => [...(courses && courses.length > 0 ? courses : INITIAL_COURSES)].sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0)),
    [courses]
  );

  useEffect(() => {
    const timer = window.setInterval(() => setCountdown(getOfferCycleRemaining()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Count and lowest price per level, for the level tabs.
  const levelStats = useMemo(() => {
    const stats = {} as Record<Level, { count: number; from: number; fromLabel: string }>;
    for (const course of orderedCourses) {
      const lv = levelOf(course);
      const pricing = getCoursePricing(course);
      const current = stats[lv];
      if (!current) stats[lv] = { count: 1, from: pricing.finalPrice, fromLabel: pricing.finalPriceLabel };
      else {
        current.count += 1;
        if (pricing.finalPrice < current.from) {
          current.from = pricing.finalPrice;
          current.fromLabel = pricing.finalPriceLabel;
        }
      }
    }
    return stats;
  }, [orderedCourses]);

  // "All" takes courses from each level in turn, so the grid shows every level
  // instead of a block of one kind; each level keeps its display order.
  const shown = useMemo(() => {
    if (level !== 'ALL') return orderedCourses.filter((c) => levelOf(c) === level).slice(0, HOME_COURSE_LIMIT);
    const queues = new Map<Level, TrainingCourse[]>();
    for (const course of orderedCourses) {
      const lv = levelOf(course);
      queues.set(lv, [...(queues.get(lv) || []), course]);
    }
    const mixed: TrainingCourse[] = [];
    while (mixed.length < orderedCourses.length) {
      for (const queue of queues.values()) {
        const next = queue.shift();
        if (next) mixed.push(next);
      }
    }
    return mixed.slice(0, HOME_COURSE_LIMIT);
  }, [orderedCourses, level]);
  const maxDiscount = useMemo(() => Math.max(0, ...orderedCourses.map((c) => getCoursePricing(c).discountPercent)), [orderedCourses]);

  return (
    <section
      id="training-section"
      className="relative overflow-hidden border-y border-emerald-900/10 py-10 sm:py-14"
      style={{ background: 'linear-gradient(180deg,#F3F8F1 0%,#FFFFFF 60%)' }}
      aria-labelledby="training-heading"
    >
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header: what this is, in one look */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-[0.16em] text-[#3E7D25]">
              <GraduationCap className="h-4 w-4" aria-hidden="true" /> Training Academy
            </p>
            <h2 id="training-heading" className="mt-2 text-[1.75rem] font-black leading-tight tracking-tight text-[#012B53] sm:text-4xl">
              Food safety courses with a certificate
            </h2>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
              {PERKS.map((perk) => (
                <li key={perk} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600">
                  <Check className="h-4 w-4 text-[#2F8F3A]" strokeWidth={3} aria-hidden="true" /> {perk}
                </li>
              ))}
            </ul>
          </div>
          {maxDiscount > 0 && (
            <p className="inline-flex w-fit items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold text-white shadow-sm sm:text-sm" style={{ background: '#BE123C' }}>
              Up to {maxDiscount}% off
              <span className="inline-flex items-center gap-1 tabular-nums opacity-90">
                <Timer className="h-3.5 w-3.5" aria-hidden="true" /> {countdown}
              </span>
            </p>
          )}
        </div>

        {/* Level filter: simple pills */}
        <div role="tablist" aria-label="Course level" className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
          {(['ALL', 'ELEMENTARY', 'PROFESSIONAL', 'AUDITOR'] as const).map((key) => {
            const active = level === key;
            const info = key === 'ALL' ? undefined : LEVELS[key];
            const stat = key === 'ALL' ? undefined : levelStats[key];
            if (key !== 'ALL' && !stat) return null;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setLevel(key)}
                className={`shrink-0 rounded-full border px-4 py-2 text-sm font-bold transition-colors ${FOCUS}`}
                style={
                  active
                    ? { background: info ? info.accent : '#012B53', borderColor: 'transparent', color: '#FFFFFF' }
                    : { background: '#FFFFFF', borderColor: '#E2E8F0', color: '#012B53' }
                }
              >
                {info ? info.label : 'All'}
                {stat && <span className="ml-1.5 font-semibold" style={{ opacity: active ? 0.9 : 0.6 }}>from {stat.fromLabel}</span>}
              </button>
            );
          })}
        </div>

        {/* Course cards: compact */}
        <div className="-mx-4 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
          {shown.map((course) => {
            const pricing = getCoursePricing(course);
            const lv = LEVELS[levelOf(course)];
            return (
              <article
                key={course.id}
                className="group flex w-[76%] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-lg sm:w-auto"
              >
                <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
                  <img
                    src={getCourseImage(course)}
                    alt={cleanTitle(course.title)}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                  />
                  <span aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(1,43,83,0.04) 40%, rgba(1,43,83,0.6) 100%)' }} />
                  <span className="absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-sm" style={{ background: lv.soft, color: lv.accent }}>
                    {lv.label}
                  </span>
                  {pricing.discountPercent > 0 && (
                    <span className="absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-black text-white shadow-sm" style={{ background: '#BE123C' }}>
                      {pricing.discountPercent}% OFF
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <h3 className="line-clamp-2 min-h-[2.75rem] text-base font-extrabold leading-snug text-[#012B53]">{cleanTitle(course.title)}</h3>

                  <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Clock3 className="h-3.5 w-3.5" style={{ color: lv.accent }} aria-hidden="true" /> {course.duration || '1 Day'}
                    </span>
                    {course.trainingDate && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" style={{ color: lv.accent }} aria-hidden="true" /> {course.trainingDate}
                      </span>
                    )}
                  </p>

                  <div className="mt-auto flex items-end justify-between gap-2 pt-4">
                    <div className="leading-none">
                      {pricing.savings > 0 && <span className="block text-xs font-semibold text-slate-400 line-through">{pricing.originalPriceLabel}</span>}
                      <span className="mt-1 inline-block text-xl font-black text-[#012B53]">{pricing.finalPriceLabel}</span>
                      <span className="ml-1 text-xs font-semibold text-slate-500">+ GST</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBookingCourse(course)}
                      aria-label={`Book ${cleanTitle(course.title)}`}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90 ${FOCUS}`}
                      style={{ background: lv.accent }}
                    >
                      Book <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* One clear next step, plus the certificate links */}
        <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
          <button
            type="button"
            onClick={() => onNavigate('/training')}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white shadow-md sm:w-auto ${FOCUS}`}
            style={{ background: '#012B53' }}
          >
            See all courses &amp; dates <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
              <BadgeCheck className="h-4 w-4 text-[#2F8F3A]" aria-hidden="true" /> Certificate included
            </span>
            {onOpenCertModal && (
              <button type="button" onClick={onOpenCertModal} className={`font-bold text-[#0C5A91] underline-offset-2 hover:underline ${FOCUS}`}>
                See sample
              </button>
            )}
            <button type="button" onClick={() => onNavigate('/verify-certificate')} className={`font-bold text-[#0C5A91] underline-offset-2 hover:underline ${FOCUS}`}>
              Verify
            </button>
          </p>
        </div>
      </div>

      {bookingCourse && <TrainingBookingModal course={bookingCourse} onClose={() => setBookingCourse(null)} onNavigate={onNavigate} />}
    </section>
  );
};
