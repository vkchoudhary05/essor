import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Award, BadgeCheck, Calendar, Clock3, Flame, Sparkles, BookOpen, Tag, Timer } from 'lucide-react';
import { TrainingCourse } from '../../types';
import { INITIAL_COURSES } from '../../data/initialData';
import { TrainingBookingModal, getCoursePricing } from '../common/TrainingBookingModal';


gsap.registerPlugin(ScrollTrigger);

interface TrainingSectionProps {
  courses: TrainingCourse[];
  onNavigate: (path: string) => void;
  onOpenEnquiry: (courseTitle?: string) => void;
  /** Opens the sample certificate preview (optional). */
  onOpenCertModal?: () => void;
}

/** How many courses the home page shows; the full list is on /training. */
const HOME_COURSE_LIMIT = 8;

const TRACK_OFFER_TIERS = [
  {
    name: 'Elementary Courses',
    meta: '0.5 Day · 7 Programs · ECS',
    dates: '14 Dec – 22 Dec 2026',
    seatsLeft: 'Only 5 seats left',
    original: '₹2,499',
    offer: '40% OFF · Save ₹1,000',
    finalPrice: '₹1,499',
    style: 'border-emerald-200 bg-emerald-50/80'
  },
  {
    name: 'Professional Courses',
    meta: '1 Day · 5 Programs · ECS',
    dates: '23 Dec – 29 Dec 2026',
    seatsLeft: 'Only 4 seats left',
    original: '₹4,999',
    offer: '40% OFF · Save ₹2,000',
    finalPrice: '₹2,999',
    style: 'border-blue-200 bg-blue-50/80'
  },
  {
    name: 'Internal Auditor Courses',
    meta: '2 Days · 4 Programs · ECS',
    dates: '30 Dec 2026 – 08 Jan 2027',
    seatsLeft: 'Only 3 seats left',
    original: '₹7,499',
    offer: '40% OFF · Save ₹3,000',
    finalPrice: '₹4,499',
    style: 'border-amber-200 bg-amber-50/80'
  }
];

function getOfferCycleRemaining(): string {
  const cycleSeconds = 6 * 3600;
  const remaining = cycleSeconds - (Math.floor(Date.now() / 1000) % cycleSeconds);
  const hrs = String(Math.floor(remaining / 3600)).padStart(2, '0');
  const mins = String(Math.floor((remaining % 3600) / 60)).padStart(2, '0');
  const secs = String(remaining % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

export const TrainingSection: React.FC<TrainingSectionProps> = ({
  courses,
  onNavigate,
  onOpenEnquiry,
  onOpenCertModal
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [bookingCourse, setBookingCourse] = useState<TrainingCourse | null>(null);
  const [countdown, setCountdown] = useState<string>(() => getOfferCycleRemaining());

  const orderedCourses = [...(courses && courses.length > 0 ? courses : INITIAL_COURSES)].sort(
    (a, b) => (a.displayOrder || 0) - (b.displayOrder || 0)
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(getOfferCycleRemaining());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (headerRef.current) {
        gsap.fromTo(
          headerRef.current,
          { opacity: 0, y: 24 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            ease: 'power2.out',
            immediateRender: false,
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 85%',
              once: true
            }
          }
        );
      }

      if (gridRef.current) {
        const cards = Array.from(gridRef.current.children);
        gsap.fromTo(
          cards,
          { opacity: 0, y: 25 },
          {
            opacity: 1,
            y: 0,
            duration: 0.6,
            stagger: 0.08,
            ease: 'power2.out',
            immediateRender: false,
            scrollTrigger: {
              trigger: gridRef.current,
              start: 'top 88%',
              once: true
            }
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [courses]);

  return (
    <section 
      id="training-section"
      ref={sectionRef} 
      className="py-10 sm:py-14 lg:py-16 bg-[#F8FAF9] border-y border-emerald-900/10 relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div ref={headerRef} className="flex flex-col md:flex-row md:items-end justify-between mb-6 gap-4 text-left">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold uppercase tracking-wider text-[#3E7D25] mb-3">
              <Sparkles className="w-3.5 h-3.5 text-[#3E7D25]" />
              <span>Training &amp; Capability Academy</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-neutral-900 tracking-tight leading-tight">
              Build Food Safety Skills for Teams &amp; Students
            </h2>
            <p className="text-base text-neutral-600 mt-2 font-normal max-w-2xl">
              Practical, job-oriented learning for plant teams, students, graduates, and early-career food professionals—delivered through class presentations, mock audits, floor exercises, role play, and examinations.
            </p>
          </div>

          <button
            onClick={() => onNavigate('/training')}
            className="inline-flex items-center gap-2 px-6 py-3 text-xs font-bold uppercase tracking-wider text-white bg-gradient-to-r from-[#012B53] via-[#0C5A91] to-[#4C8E20] hover:from-[#0C5A91] hover:via-[#012B53] hover:to-[#3E7D25] active:scale-[0.98] rounded-xl transition-all shadow-md shrink-0 cursor-pointer group"
          >
            <span>View Full Academy Schedule</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
          </button>
        </div>

        {/* Slim proof strip: QR-verifiable certificates (replaces the large photo banners to keep the home page short) */}
        <div className="mb-8 rounded-2xl border border-emerald-900/10 bg-white p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 text-left shadow-sm">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#3E7D25]">
              <Award className="w-6 h-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm sm:text-base font-extrabold text-[#012B53]">Every course ends with a QR-verifiable certificate</p>
              <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">Mock audits, floor exercises and an exam. Employers can check any certificate online in seconds.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            {onOpenCertModal && (
              <button
                type="button"
                onClick={onOpenCertModal}
                className="min-h-10 px-4 rounded-xl border border-neutral-200 text-xs font-bold text-[#012B53] hover:bg-neutral-50 cursor-pointer"
              >
                See a sample
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('/verify-certificate')}
              className="min-h-10 px-4 rounded-xl bg-[#3E7D25] hover:bg-[#256629] text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BadgeCheck className="w-4 h-4" aria-hidden="true" /> Verify a certificate
            </button>
          </div>
        </div>

        {/* 16 ECS Accredited Training Programs & Special Batch Offer Pricing */}
        <div className="text-left">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
            <h3 className="text-lg font-bold text-neutral-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#3E7D25]" />
              <span>{orderedCourses.length} ECS-Accredited Courses &amp; Batch Offers</span>
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <span className="animate-offer-beat inline-flex items-center gap-1.5 text-xs font-black text-white bg-rose-600 px-3 py-1 rounded-full shadow-sm">
                <Flame className="w-3.5 h-3.5" />
                <span>HURRY · 40% BATCH OFFER</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#012B53] bg-amber-100 border border-amber-300 px-3 py-1 rounded-full tabular-nums">
                <Timer className="w-3.5 h-3.5 text-amber-800" />
                <span>Offer ends in {countdown}</span>
              </span>
            </div>
          </div>

          {/* 3-Tier Anchor Pricing Overview with Offer Sweep Animation */}
          <div className="-mx-4 px-4 md:mx-0 md:px-0 flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-px-4 md:scroll-px-0 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:grid md:grid-cols-3 md:overflow-visible md:scroll-px-0 mb-5">
            {TRACK_OFFER_TIERS.map((tier) => (
              <div
                key={tier.name}
                onClick={() => onNavigate('/training')}
                className={`offer-sweep w-[78%] shrink-0 snap-start md:w-auto rounded-xl border p-4 cursor-pointer hover:-translate-y-0.5 hover:shadow-lg transition-all ${tier.style}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-[#012B53]">{tier.name}</div>
                    <div className="text-xs font-semibold text-neutral-600 mt-0.5">{tier.meta}</div>
                    <div className="text-xs font-medium text-neutral-500 mt-0.5">{tier.dates}</div>
                  </div>
                  <span className="animate-offer-beat shrink-0 px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-xs font-extrabold uppercase tracking-wide">
                    {tier.offer}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center gap-1.5 text-xs font-bold text-rose-700">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-500 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-600" />
                  </span>
                  <span>{tier.seatsLeft} · Hurry booking open</span>
                </div>
                <div className="mt-2.5 pt-2.5 border-t border-black/10 flex items-baseline gap-2.5">
                  <span className="text-xs font-semibold text-neutral-400 line-through">{tier.original}</span>
                  <span className="text-xs font-bold text-emerald-700">Limited Offer</span>
                  <span className="ml-auto text-xl font-black text-[#012B53]">{tier.finalPrice}<span className="ml-1 text-xs font-semibold text-neutral-500">+ GST</span></span>
                </div>
              </div>
            ))}
          </div>

          <div ref={gridRef} className="-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-px-4 sm:scroll-px-0 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible">
            {orderedCourses.slice(0, HOME_COURSE_LIMIT).map((course, mIdx) => {
              const pricing = getCoursePricing(course);
              return (
                <div
                  key={course.id}
                  onClick={() => setBookingCourse(course)}
                  className="offer-sweep w-[72%] shrink-0 snap-start sm:w-auto p-3.5 rounded-xl bg-white border border-neutral-200 hover:border-[#0C5A91] hover:-translate-y-1 hover:shadow-lg transition-all duration-300 cursor-pointer flex flex-col justify-between text-left group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5">
                        <span className="w-6 h-6 rounded-lg bg-emerald-50 text-[#3E7D25] text-xs font-mono font-bold flex items-center justify-center shrink-0 group-hover:bg-[#0C5A91] group-hover:text-white transition-colors">
                          {course.displayOrder || mIdx + 1}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#012B53]/10 text-[#012B53] text-xs font-extrabold uppercase tracking-wider">
                          {course.accreditation || 'ECS'}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-neutral-600">
                        <Clock3 className="w-3 h-3 text-[#3E7D25]" />
                        {course.duration || '1 Day'}
                      </span>
                    </div>

                    <h4 className="text-xs font-extrabold text-neutral-900 group-hover:text-[#0C5A91] transition-colors leading-snug">
                      {course.title}
                    </h4>

                    {course.trainingDate && (
                      <div className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-neutral-500">
                        <Calendar className="w-3 h-3 text-[#0C5A91] shrink-0" />
                        <span>{course.trainingDate}</span>
                      </div>
                    )}
                  </div>

                  {/* Anchor price -> Offer -> Final Price + Hurry Reserve CTA */}
                  <div className="mt-3 pt-2.5 border-t border-neutral-100 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-baseline gap-1.5 flex-wrap">
                        <span className="text-xs text-neutral-400 line-through font-semibold">
                          {pricing.originalPriceLabel}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 text-xs font-extrabold">
                          <Tag className="w-2.5 h-2.5 inline mr-0.5" />
                          {pricing.discountPercent}% OFF
                        </span>
                      </div>
                      <span className="text-base font-black text-[#012B53] group-hover:text-[#0C5A91] transition-colors">
                        {pricing.finalPriceLabel}
                        <span className="ml-1 text-xs font-semibold text-neutral-500">+ GST</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="inline-flex items-center gap-1 text-rose-600">
                        <span className="h-1.5 w-1.5 rounded-full bg-rose-600 animate-ping" />
                        Seats filling fast
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#0C5A91] group-hover:translate-x-0.5 transition-transform">
                        Book Now <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {orderedCourses.length > HOME_COURSE_LIMIT && (
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={() => onNavigate('/training')}
                className="inline-flex items-center gap-2 min-h-11 px-6 rounded-xl border border-[#012B53]/20 bg-white text-sm font-bold text-[#012B53] hover:bg-[#EAF4FB] cursor-pointer group"
              >
                View all {orderedCourses.length} courses &amp; dates
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          )}
        </div>

      </div>

      {bookingCourse && (
        <TrainingBookingModal course={bookingCourse} onClose={() => setBookingCourse(null)} onNavigate={onNavigate} />
      )}
    </section>
  );
};
