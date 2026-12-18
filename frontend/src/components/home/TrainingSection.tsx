import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Calendar,
  ClipboardCheck,
  Clock3,
  CreditCard,
  GraduationCap,
  MonitorPlay,
  ShieldCheck,
  Sparkles,
  Timer
} from 'lucide-react';
import { TrainingCourse } from '../../types';
import { INITIAL_COURSES } from '../../data/initialData';
import { TrainingBookingModal, getCoursePricing } from '../common/TrainingBookingModal';

interface TrainingSectionProps {
  courses: TrainingCourse[];
  onNavigate: (path: string) => void;
  onOpenEnquiry: (courseTitle?: string) => void;
  /** Opens the sample certificate preview (optional). */
  onOpenCertModal?: () => void;
}

/** How many courses the home page shows; the full list is on /training. */
const HOME_COURSE_LIMIT = 8;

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

const BENEFITS = [
  { Icon: MonitorPlay, title: 'Live online classes', text: 'Join from anywhere on Zoom' },
  { Icon: ClipboardCheck, title: 'Real practice', text: 'Mock audits, floor exercises, exam' },
  { Icon: Award, title: 'QR-verified certificate', text: 'Employers check it in seconds' },
  { Icon: CreditCard, title: 'Secure payment', text: 'Pay online via PayU, GST invoice' }
];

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
      className="relative overflow-hidden border-y border-emerald-900/10 py-12 sm:py-16"
      style={{ background: 'linear-gradient(180deg,#F3F8F1 0%,#FFFFFF 55%,#F7FAFC 100%)' }}
      aria-labelledby="training-heading"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#A4D65E]/20 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Offer ribbon */}
        {maxDiscount > 0 && (
          <div className="mx-auto mb-7 flex w-fit max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-full px-4 py-2 text-xs font-bold text-white shadow-md sm:text-sm" style={{ background: 'linear-gradient(90deg,#BE123C,#E11D48)' }}>
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Batch offer: up to {maxDiscount}% off every course</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 tabular-nums">
              <Timer className="h-3.5 w-3.5" aria-hidden="true" /> ends in {countdown}
            </span>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col gap-5 text-left md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#3E7D25]">
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" /> ESSOR Training Academy
            </p>
            <h2 id="training-heading" className="mt-3 text-3xl font-black leading-tight tracking-tight text-[#012B53] sm:text-4xl">
              Learn food safety. Get certified.{' '}
              <span className="bg-clip-text text-transparent" style={{ backgroundImage: 'linear-gradient(90deg,#0C5A91,#3E7D25)' }}>
                Get hired.
              </span>
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Short, practical courses taught by food safety auditors, for students, freshers and plant teams.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/training')}
            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white shadow-md ${FOCUS}`}
            style={{ background: 'linear-gradient(90deg,#012B53 0%,#0C5A91 60%,#3E7D25 100%)' }}
          >
            All {orderedCourses.length} courses &amp; dates <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Why learn with us */}
        <ul className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {BENEFITS.map(({ Icon, title, text }) => (
            <li key={title} className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white/80 p-3 shadow-sm sm:p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50">
                <Icon className="h-5 w-5 text-[#3E7D25]" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-extrabold text-[#012B53]">{title}</span>
                <span className="block text-xs leading-snug text-slate-500">{text}</span>
              </span>
            </li>
          ))}
        </ul>

        {/* Level tabs */}
        <div className="mt-9 flex items-center justify-between gap-3">
          <h3 className="text-lg font-extrabold text-[#012B53]">Pick your level</h3>
        </div>
        <div role="tablist" aria-label="Course level" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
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
                className={`shrink-0 rounded-2xl border px-4 py-2.5 text-left transition-all ${FOCUS}`}
                style={
                  active
                    ? { background: info ? info.accent : '#012B53', borderColor: 'transparent', color: '#FFFFFF' }
                    : { background: '#FFFFFF', borderColor: '#E2E8F0', color: '#012B53' }
                }
              >
                <span className="block text-sm font-extrabold">{info ? info.label : 'All courses'}</span>
                <span className="block text-[11px] font-semibold" style={{ opacity: active ? 0.9 : 0.6 }}>
                  {stat ? `${stat.count} courses · from ${stat.fromLabel}` : `${orderedCourses.length} courses`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Course cards */}
        <div className="-mx-4 mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-3 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
          {shown.map((course) => {
            const pricing = getCoursePricing(course);
            const lv = LEVELS[levelOf(course)];
            const LevelIcon = lv.Icon;
            return (
              <article
                key={course.id}
                className="group flex w-[80%] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sm:w-auto"
              >
                {/* Level band */}
                <div className="relative h-24 overflow-hidden p-4" style={{ background: lv.band }}>
                  <LevelIcon className="absolute -bottom-3 -right-2 h-24 w-24 text-white/15" aria-hidden="true" />
                  <div className="relative flex items-start justify-between gap-2">
                    <span className="rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">{lv.label}</span>
                    {pricing.discountPercent > 0 && (
                      <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-black" style={{ color: '#BE123C' }}>
                        {pricing.discountPercent}% OFF
                      </span>
                    )}
                  </div>
                  <p className="relative mt-3 inline-flex items-center gap-1 text-xs font-semibold text-white/90">
                    <Clock3 className="h-3.5 w-3.5" aria-hidden="true" /> {course.duration || '1 Day'} · {lv.short}
                  </p>
                </div>

                {/* Body */}
                <div className="flex flex-1 flex-col p-4">
                  <h4 className="line-clamp-2 min-h-[2.75rem] text-base font-extrabold leading-snug text-[#012B53]">{cleanTitle(course.title)}</h4>
                  <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                    {course.trainingDate && (
                      <li className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 shrink-0" style={{ color: lv.accent }} aria-hidden="true" /> Next batch: <strong className="text-slate-800">{course.trainingDate}</strong>
                      </li>
                    )}
                    <li className="flex items-center gap-1.5">
                      <MonitorPlay className="h-3.5 w-3.5 shrink-0" style={{ color: lv.accent }} aria-hidden="true" /> Live online class
                    </li>
                    <li className="flex items-center gap-1.5">
                      <BadgeCheck className="h-3.5 w-3.5 shrink-0" style={{ color: lv.accent }} aria-hidden="true" /> Certificate included
                    </li>
                  </ul>

                  <div className="mt-auto pt-4">
                    <div className="flex items-end justify-between gap-2 rounded-xl px-3 py-2.5" style={{ background: lv.soft }}>
                      <div>
                        {pricing.savings > 0 && <span className="block text-xs font-semibold text-slate-400 line-through">{pricing.originalPriceLabel}</span>}
                        <span className="text-2xl font-black text-[#012B53]">{pricing.finalPriceLabel}</span>
                        <span className="ml-1 text-[11px] font-semibold text-slate-500">+ GST</span>
                      </div>
                      {pricing.savings > 0 && (
                        <span className="text-right text-[11px] font-extrabold" style={{ color: '#2F8F3A' }}>
                          You save
                          <br />
                          {pricing.savingsLabel}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setBookingCourse(course)}
                      aria-label={`Book ${cleanTitle(course.title)}`}
                      className={`mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl py-3 text-sm font-bold text-white transition-opacity hover:opacity-90 ${FOCUS}`}
                      style={{ background: lv.band }}
                    >
                      Book now <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Certificate proof + see all */}
        <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl border border-emerald-900/10 bg-white p-4 text-center shadow-sm sm:flex-row sm:justify-between sm:p-5 sm:text-left">
          <div className="flex items-center gap-3">
            <span className="hidden h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 sm:grid">
              <Award className="h-6 w-6 text-[#3E7D25]" aria-hidden="true" />
            </span>
            <p className="text-sm text-slate-600">
              <strong className="text-[#012B53]">Every course ends with a QR-verifiable certificate.</strong> Download it as a PDF and share it with employers.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap justify-center gap-2">
            {onOpenCertModal && (
              <button type="button" onClick={onOpenCertModal} className={`min-h-10 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-[#012B53] hover:bg-slate-50 ${FOCUS}`}>
                See a sample certificate
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('/verify-certificate')}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white ${FOCUS}`}
              style={{ background: '#2F8F3A' }}
            >
              <BadgeCheck className="h-4 w-4" aria-hidden="true" /> Verify a certificate
            </button>
          </div>
        </div>
      </div>

      {bookingCourse && <TrainingBookingModal course={bookingCourse} onClose={() => setBookingCourse(null)} onNavigate={onNavigate} />}
    </section>
  );
};
