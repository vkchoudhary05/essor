import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ArrowRight, Award, BookOpen, Calendar, CheckCircle2, ChevronRight, Clock3, GraduationCap, LayoutGrid, Loader2, Mail, MessageCircle, Search, ShieldCheck, Table2, Timer, X } from 'lucide-react';
import { BackendApiService } from '../../services/api';
import { CopyButton } from '../common/CopyButton';
import { motion } from 'motion/react';
import { TrainingCourse } from '../../types';
import { AUDIT_STANDARDS } from '../../data/standardsData';
import { getCourseStandardSlugs, groupCoursesByStandard } from '../../data/courseStandards';
import { CertificationBadge } from '../home/CertificationBadge';
import { CertificatePreview } from '../common/CertificatePreview';
import { TrainingBookingModal, getCoursePricing } from '../common/TrainingBookingModal';
import { GuidanceModal } from '../common/GuidanceModal';
import { getCourseImage } from '../../data/courseImages';
import { InternalLink } from '../common/InternalLink';
import seminarImage from '../../assets/images/corporate_training_seminar_1792395440966.jpg';

interface TrainingPageProps {
  courses: TrainingCourse[];
  onOpenEnquiry: (courseTitle?: string) => void;
  onNavigate: (path: string) => void;
}

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const BLUE_BUTTON = `min-h-11 rounded-xl bg-[#012B53] hover:bg-[#0C5A91] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${FOCUS}`;
const WRAP = 'mx-auto max-w-7xl 2xl:max-w-[1536px] px-3 sm:px-6 lg:px-8';

/** Colour per course level, for the card tag, price box and button. */
const levelLook = (category = '') => {
  const c = category.toLowerCase();
  if (c.includes('auditor')) return { label: 'Internal Auditor', ink: '#B45309', soft: '#FEF3E2' };
  if (c.includes('advanced')) return { label: 'Advanced', ink: '#6D28D9', soft: '#F3EEFF' };
  if (c.includes('professional')) return { label: 'Professional', ink: '#0C5A91', soft: '#EAF4FB' };
  return { label: 'Elementary', ink: '#2F8F3A', soft: '#EEF8E6' };
};

const TIER_OFFERS = [
  {
    name: 'Elementary Training Courses',
    duration: '0.5 Day · 7 Programs',
    seats: 'Only 5 seats left',
    original: '₹2,499',
    offer: '40% OFF · Save ₹1,000',
    finalPrice: '₹1,499',
    dates: '14 Dec – 22 Dec 2026',
    accent: 'border-emerald-200 bg-emerald-50/70'
  },
  {
    name: 'Professional Training Courses',
    duration: '1 Day · 5 Programs',
    seats: 'Only 4 seats left',
    original: '₹4,999',
    offer: '40% OFF · Save ₹2,000',
    finalPrice: '₹2,999',
    dates: '23 Dec – 29 Dec 2026',
    accent: 'border-blue-200 bg-blue-50/70'
  },
  {
    name: 'Internal Auditor Training Courses',
    duration: '2 Days · 4 Programs',
    seats: 'Only 3 seats left',
    original: '₹7,499',
    offer: '40% OFF · Save ₹3,000',
    finalPrice: '₹4,499',
    dates: '30 Dec 2026 – 08 Jan 2027',
    accent: 'border-amber-200 bg-amber-50/70'
  },
  {
    name: 'Advanced Training Courses',
    duration: '3 Days · HACCP Level 3',
    seats: 'New batch · limited seats',
    original: '₹13,299',
    offer: '40% OFF · Save ₹5,300',
    finalPrice: '₹7,999',
    dates: '11 Jan – 13 Jan 2027',
    accent: 'border-violet-200 bg-violet-50/70'
  }
];

const STANDARD_GROUP_LABEL: Record<string, string> = {
  GFSI: 'GFSI',
  ISO: 'ISO',
  HYGIENE: 'Hygiene & statutory',
  SPECIALIZED: 'Specialised & dietary',
};

function formatOfferCountdown(): string {
  const cycle = 6 * 3600;
  const rem = cycle - (Math.floor(Date.now() / 1000) % cycle);
  const h = String(Math.floor(rem / 3600)).padStart(2, '0');
  const m = String(Math.floor((rem % 3600) / 60)).padStart(2, '0');
  const s = String(rem % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export const TrainingPage: React.FC<TrainingPageProps> = ({ courses, onNavigate }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState('ALL');
  // Deep link from the home page standards cards: /training?standard=haccp
  const [standardFilter, setStandardFilter] = useState<string | null>(() => {
    const slug = new URLSearchParams(window.location.search).get('standard');
    return slug && AUDIT_STANDARDS.some((s) => s.slug === slug) ? slug : null;
  });
  const [viewMode, setViewMode] = useState<'CARDS' | 'SCHEDULE'>('CARDS');
  const [selected, setSelected] = useState<TrainingCourse | null>(null);
  const [booking, setBooking] = useState<TrainingCourse | null>(null);
  const [guidanceOpen, setGuidanceOpen] = useState(false);
  const [countdown, setCountdown] = useState<string>(() => formatOfferCountdown());
  const [paymentBanner, setPaymentBanner] = useState<{
    status: 'success' | 'failed' | 'cancelled' | 'pending';
    reg?: string;
    txnid?: string;
    course?: string;
    email?: string;
    amount?: string;
    mail?: string;
    reason?: string;
    /** Pending only: stopped re-checking after a few minutes. */
    gaveUp?: boolean;
  } | null>(null);
  const catalogueRef = useRef<HTMLElement>(null);
  const isSignedIn = !!BackendApiService.getToken();

  useEffect(() => {
    const id = window.setInterval(() => setCountdown(formatOfferCountdown()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!standardFilter) return;
    // Wait for the router's scroll-to-top to finish before jumping to the filtered list.
    const id = window.setTimeout(() => catalogueRef.current?.scrollIntoView({ behavior: 'smooth' }), 350);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const payment = params.get('payment');
    if (payment === 'success' || payment === 'failed' || payment === 'cancelled' || payment === 'pending') {
      setPaymentBanner({
        status: payment,
        reg: params.get('reg') || undefined,
        txnid: params.get('txnid') || undefined,
        course: params.get('course') || undefined,
        email: params.get('email') || undefined,
        amount: params.get('amount') || undefined,
        mail: params.get('mail') || undefined,
        reason: params.get('reason') || undefined
      });
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  // While the bank has not answered, keep asking the server (which asks PayU) every 10 s
  // for up to 5 minutes, then tell the learner we will email them; never ask them to pay twice.
  const pendingTxnid = paymentBanner?.status === 'pending' && !paymentBanner.gaveUp ? paymentBanner.txnid : undefined;
  useEffect(() => {
    if (!pendingTxnid) return;
    let cancelled = false;
    let tries = 0;
    let timer: number | undefined;
    const check = async () => {
      tries += 1;
      try {
        const result = await BackendApiService.getPayuPaymentStatus(pendingTxnid);
        if (cancelled) return;
        if (result.state !== 'pending') {
          setPaymentBanner((prev) => ({ ...(prev || {}), ...result, status: result.state, gaveUp: false }));
          return;
        }
      } catch {
        // Network blip or unknown reference: keep the pending message and try again.
      }
      if (cancelled) return;
      if (tries >= 30) {
        setPaymentBanner((prev) => (prev ? { ...prev, gaveUp: true } : prev));
        return;
      }
      timer = window.setTimeout(check, 10_000);
    };
    timer = window.setTimeout(check, 2_000);
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [pendingTxnid]);

  const orderedCourses = useMemo(
    () => [...courses].sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0)),
    [courses]
  );

  const categories = useMemo(
    () => ['ALL', ...Array.from(new Set(orderedCourses.map((c) => c.category)))],
    [orderedCourses]
  );
  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orderedCourses.filter(
      (c) =>
        (category === 'ALL' || c.category === category) &&
        (!standardFilter || getCourseStandardSlugs(c).includes(standardFilter)) &&
        (!q ||
          [c.title, c.category, c.summary, c.trainingDate || '', c.duration || '', ...c.keyTopics].some((text) =>
            text.toLowerCase().includes(q)
          ))
    );
  }, [orderedCourses, searchTerm, category, standardFilter]);

  const standardGroups = useMemo(() => groupCoursesByStandard(orderedCourses), [orderedCourses]);
  const activeStandard = standardFilter ? AUDIT_STANDARDS.find((s) => s.slug === standardFilter) : undefined;
  const standardCode = (slug: string) => AUDIT_STANDARDS.find((s) => s.slug === slug)?.code || slug;

  const showStandardCourses = (slug: string) => {
    setStandardFilter(slug);
    setCategory('ALL');
    setSearchTerm('');
    catalogueRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FAFBF9] pb-12 text-neutral-900">
      <nav aria-label="Breadcrumb" className="border-b border-neutral-200 bg-white">
        <div className={`${WRAP} flex items-center gap-2 py-3 text-sm text-neutral-500`}>
          <button type="button" onClick={() => onNavigate('/')} className={`hover:text-[#012B53] ${FOCUS}`}>Home</button>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          <span aria-current="page" className="font-bold text-neutral-900">Training</span>
        </div>
      </nav>

      {paymentBanner && (
        <section className={`${WRAP} pt-4`}>
          {paymentBanner.status === 'success' ? (
            <div className="rounded-2xl border-2 border-emerald-500 bg-white p-4 text-slate-900 shadow-md sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-black uppercase tracking-wider text-emerald-700">
                      Payment successful · Seat booked
                    </p>
                    <h2 className="mt-0.5 text-lg font-black text-[#012B53] sm:text-xl">
                      {paymentBanner.course || 'Food Safety Training Program'}
                    </h2>
                    <dl className="mt-2 grid gap-x-5 gap-y-1 text-sm sm:grid-cols-3">
                      <div>
                        <dt className="text-xs text-slate-500">Registration ID</dt>
                        <dd className="flex flex-wrap items-center gap-2 font-mono font-black break-all">
                          {paymentBanner.reg}
                          {paymentBanner.reg && <CopyButton text={paymentBanner.reg} label="Copy registration ID" />}
                        </dd>
                      </div>
                      {paymentBanner.amount && <div><dt className="text-xs text-slate-500">Amount paid</dt><dd className="font-black">{paymentBanner.amount}</dd></div>}
                      {paymentBanner.txnid && (
                        <div>
                          <dt className="text-xs text-slate-500">PayU transaction</dt>
                          <dd className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold break-all">
                            {paymentBanner.txnid}
                            <CopyButton text={paymentBanner.txnid} label="Copy PayU transaction ID" />
                          </dd>
                        </div>
                      )}
                    </dl>
                    <p className="mt-2 inline-flex items-start gap-1.5 text-xs text-emerald-900">
                      <Mail className="mt-px h-3.5 w-3.5 shrink-0 text-emerald-700" />
                      {paymentBanner.mail === 'SENT'
                        ? 'A confirmation email is on its way from training@essorcompliance.com.'
                        : 'Your booking is saved. Our training desk will send your joining details.'}
                    </p>
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <button type="button" onClick={() => onNavigate(isSignedIn ? '/participant' : '/login')} className={`${BLUE_BUTTON} px-5`}>
                        {isSignedIn ? 'View in My Trainings' : 'Sign in / create account to track it'} <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                    {!isSignedIn && (
                      <p className="mt-1.5 text-[11px] text-slate-500">Use the same email you booked with; your booking and certificate will appear there.</p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPaymentBanner(null)}
                  aria-label="Dismiss payment confirmation"
                  className="rounded-lg p-1.5 text-emerald-900 hover:bg-emerald-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : paymentBanner.status === 'pending' ? (
            <div role="status" aria-live="polite" className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sky-950 shadow-xs sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  {paymentBanner.gaveUp
                    ? <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" />
                    : <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-sky-700" />}
                  <div className="min-w-0">
                    <p className="text-base font-black">
                      {paymentBanner.gaveUp ? 'Waiting for your bank' : 'Confirming your payment…'}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed">
                      {paymentBanner.gaveUp
                        ? 'Your bank is taking longer than usual. We will email your booking confirmation as soon as it confirms. If it fails, any money taken is returned by your bank automatically.'
                        : paymentBanner.reason || 'Your bank has not confirmed the payment yet. This usually takes under a minute.'}
                    </p>
                    <p className="mt-1.5 text-sm font-bold">Please do not pay again for this booking.</p>
                    {paymentBanner.txnid && (
                      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        <span>Reference:</span>
                        <span className="font-mono font-bold break-all">{paymentBanner.txnid}</span>
                        <CopyButton text={paymentBanner.txnid} label="Copy payment reference" />
                      </p>
                    )}
                    {paymentBanner.gaveUp && paymentBanner.txnid && (
                      <button
                        type="button"
                        onClick={() => setPaymentBanner((prev) => (prev ? { ...prev, gaveUp: false } : prev))}
                        className={`mt-3 ${BLUE_BUTTON} px-5`}
                      >
                        Check again <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPaymentBanner(null)}
                  aria-label="Dismiss payment status"
                  className="rounded-lg p-1.5 text-sky-900 hover:bg-sky-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : paymentBanner.status === 'cancelled' ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-950 shadow-xs sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                  <div className="min-w-0">
                    <p className="text-base font-black">Payment cancelled · Seat not booked</p>
                    <p className="mt-1 text-sm leading-relaxed">
                      {paymentBanner.reason || 'You cancelled the payment, so no money was taken.'} Your seat is not booked yet; you can try again any time.
                    </p>
                    {paymentBanner.txnid && (
                      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        <span>Reference:</span>
                        <span className="font-mono font-bold break-all">{paymentBanner.txnid}</span>
                        <CopyButton text={paymentBanner.txnid} label="Copy payment reference" />
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => catalogueRef.current?.scrollIntoView({ behavior: 'smooth' })}
                      className={`mt-3 ${BLUE_BUTTON} px-5`}
                    >
                      Book again <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPaymentBanner(null)}
                  aria-label="Dismiss payment cancelled message"
                  className="rounded-lg p-1.5 text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900 shadow-xs">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                  <div>
                    <p className="text-base font-black">Payment not completed · Seat not booked</p>
                    <p className="mt-1 text-sm leading-relaxed">
                      {paymentBanner.reason || 'Your payment was declined, so no money was taken.'}{' '}
                      If money did leave your account, your bank returns it automatically (usually within 5–7 working days). Questions? Email training@essorcompliance.com with the reference below.
                    </p>
                    {paymentBanner.txnid && (
                      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-red-800">Reference:</span>
                        <span className="font-mono font-bold break-all">{paymentBanner.txnid}</span>
                        <CopyButton text={paymentBanner.txnid} label="Copy payment reference" />
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => catalogueRef.current?.scrollIntoView({ behavior: 'smooth' })}
                      className={`mt-3 ${BLUE_BUTTON} px-5`}
                    >
                      Try booking again <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPaymentBanner(null)}
                  aria-label="Dismiss payment error"
                  className="rounded-lg p-1.5 text-red-800 hover:bg-red-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      <header className={`${WRAP} pt-3 sm:pt-5`}>
        <div className="relative overflow-hidden rounded-2xl" style={{ background: '#012B53' }}>
          <img src={seminarImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(100deg, rgba(1,43,83,0.96) 0%, rgba(1,43,83,0.86) 55%, rgba(46,107,31,0.7) 100%)' }} />

          <div className="relative flex flex-col justify-between gap-5 px-4 py-5 sm:px-7 sm:py-7 lg:flex-row lg:items-center">
            <div>
              {/* Inline colours stop global CSS from hiding text on the photo */}
              <h1 className="text-2xl font-black tracking-tight sm:text-4xl" style={{ color: '#FFFFFF' }}>
                Food safety courses with a certificate
              </h1>
              <p className="mt-1.5 max-w-xl text-sm sm:text-base" style={{ color: '#E6F4EC' }}>
                HACCP, GMP, FSSAI, ISO 22000 and more, taught by certified auditors. Book online in 2 minutes.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                <button
                  type="button"
                  onClick={() => catalogueRef.current?.scrollIntoView({ behavior: 'smooth' })}
                  className={`col-span-2 inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl px-6 text-base font-black hover:brightness-95 sm:col-span-1 ${FOCUS}`}
                  style={{ background: '#B7E56F', color: '#012B53' }}
                >
                  Book a course <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(isSignedIn ? '/participant' : '/login')}
                  className={`inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-white/50 px-4 text-sm font-bold hover:bg-white/10 ${FOCUS}`}
                  style={{ color: '#FFFFFF' }}
                >
                  <GraduationCap className="h-4 w-4" /> My trainings
                </button>
                <button
                  type="button"
                  onClick={() => setGuidanceOpen(true)}
                  className={`inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-white/50 px-4 text-sm font-bold hover:bg-white/10 ${FOCUS}`}
                  style={{ color: '#FFFFFF' }}
                >
                  <MessageCircle className="h-4 w-4" /> Need help?
                </button>
              </div>
              <p className="mt-3 text-sm" style={{ color: '#E6F4EC' }}>
                Student or fresher?{' '}
                <InternalLink to="/food-safety-courses-for-students" onNavigate={onNavigate} className={`font-bold underline ${FOCUS}`} style={{ color: '#B7E56F' }}>
                  See the learning path for students
                </InternalLink>
              </p>
            </div>

            <ol className="grid shrink-0 grid-cols-3 gap-2 rounded-xl bg-white p-3 shadow-lg lg:w-80 lg:grid-cols-1 lg:gap-2.5 lg:p-4" aria-label="How booking works">
              {['Choose a course', 'Pay securely online', 'Attend & get certified'].map((step, i) => (
                <li key={step} className="flex flex-col items-center gap-1.5 text-center text-xs font-bold sm:text-sm lg:flex-row lg:text-left" style={{ color: '#012B53' }}>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs" style={{ background: '#2E6B1F', color: '#FFFFFF' }}>{i + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </header>

      <section ref={catalogueRef} id="training-catalogue" className={`${WRAP} scroll-mt-24 pb-12 pt-5`}>
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-black text-[#012B53] sm:text-2xl">Find your course</h2>
            <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tabular-nums" style={{ background: '#BE123C', color: '#FFFFFF' }}>
              <Timer className="h-3.5 w-3.5" aria-hidden="true" /> 40% off · ends in {countdown}
            </span>
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setViewMode('CARDS')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  viewMode === 'CARDS' ? 'bg-[#012B53] text-white' : 'text-slate-600 hover:text-[#012B53]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('SCHEDULE')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  viewMode === 'SCHEDULE' ? 'bg-[#012B53] text-white' : 'text-slate-600 hover:text-[#012B53]'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                <span>Batch Calendar</span>
              </button>
            </div>
          </div>

          <label className="relative block w-full md:w-80">
            <span className="sr-only">Search courses</span>
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            {/* text-base stops iPhones zooming in on focus */}
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by topic, date or standard"
              className="min-h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-base outline-none focus:border-[#0C5A91] focus:ring-4 focus:ring-blue-100"
            />
          </label>
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto p-1 [scrollbar-width:none] sm:flex-wrap">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => { setCategory(c); if (c === 'ALL') setStandardFilter(null); }}
              className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-bold ${FOCUS} ${
                category === c ? 'border-[#012B53] bg-[#012B53] text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-[#0C5A91]'
              }`}
            >
              {c === 'ALL' ? 'All courses' : c.replace(/\s+Training Courses$/i, '')}
              {TIER_OFFERS.find((t) => t.name === c) && (
                <span className="ml-1.5 font-semibold opacity-70">from {TIER_OFFERS.find((t) => t.name === c)?.finalPrice}</span>
              )}
            </button>
          ))}
        </div>

        {activeStandard && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm">
            <ShieldCheck className="h-4 w-4 text-[#2E6B1F]" aria-hidden="true" />
            <span className="text-emerald-950">
              Showing courses for <strong>{activeStandard.code}</strong>
            </span>
            <button
              type="button"
              onClick={() => setStandardFilter(null)}
              className={`ml-auto inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-bold text-[#012B53] hover:bg-emerald-100 ${FOCUS}`}
            >
              <X className="h-3.5 w-3.5" /> Show all courses
            </button>
          </div>
        )}

        <p aria-live="polite" className="my-3 text-sm text-slate-500">
          {filtered.length ? `${filtered.length} courses available` : 'No courses match. Try another word or choose All courses.'}
        </p>

        {viewMode === 'SCHEDULE' ? (
          <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#012B53] text-[11px] font-black uppercase tracking-wider text-white">
                  <tr>
                    <th className="px-4 py-3">S. No.</th>
                    <th className="px-4 py-3">Course Title</th>
                    <th className="px-4 py-3">Track</th>
                    <th className="px-4 py-3">Accreditation</th>
                    <th className="px-4 py-3">Duration</th>
                    <th className="px-4 py-3">Training Date</th>
                    <th className="px-4 py-3">Offer Price</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {filtered.map((course, idx) => {
                    const pricing = getCoursePricing(course);
                    return (
                      <tr key={course.id} className="hover:bg-emerald-50/40 transition-colors">
                        <td className="px-4 py-3.5 font-mono font-bold text-slate-500">
                          {course.displayOrder || idx + 1}
                        </td>
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => setSelected(course)}
                            className="text-left font-black text-[#012B53] hover:text-[#0C5A91] hover:underline cursor-pointer"
                          >
                            {course.title}
                          </button>
                        </td>
                        <td className="px-4 py-3.5 text-xs font-semibold text-slate-600">{course.category}</td>
                        <td className="px-4 py-3.5 font-bold text-[#012B53]">{course.accreditation || 'ECS'}</td>
                        <td className="px-4 py-3.5 font-bold uppercase text-slate-700">{course.duration || '1 Day'}</td>
                        <td className="px-4 py-3.5 font-semibold text-slate-700 whitespace-nowrap">
                          {course.trainingDate || 'Upcoming Batch'}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex flex-wrap items-baseline gap-1.5">
                            {pricing.savings > 0 && (
                              <span className="text-xs font-semibold text-slate-400 line-through">
                                {pricing.originalPriceLabel}
                              </span>
                            )}
                            <span className="text-sm font-black text-[#012B53]">{pricing.finalPriceLabel}<span className="ml-1 text-[10px] font-semibold text-neutral-500">+ GST</span></span>
                            {pricing.discountPercent > 0 && (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-[#2E6B1F]">
                                {pricing.discountPercent}% OFF
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setBooking(course)}
                            className="rounded-lg bg-[#012B53] hover:bg-[#0C5A91] px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                          >
                            Book Now
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((course, index) => {
              const pricing = getCoursePricing(course);
              return (
                <motion.article
                  key={course.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.24) }}
                  className="group flex min-w-0 flex-col overflow-hidden rounded-3xl border border-neutral-200/80 bg-white shadow-[0_8px_24px_-12px_rgba(1,43,83,0.18)] transition-shadow hover:shadow-[0_18px_40px_-16px_rgba(1,43,83,0.35)]"
                >
                  {(() => {
                    const look = levelLook(course.category);
                    const slugs = getCourseStandardSlugs(course);
                    return (
                      <>
                        {/* Photo with level, offer, duration and date on top */}
                        <button type="button" onClick={() => setSelected(course)} className={`relative block aspect-[16/9] overflow-hidden bg-neutral-100 text-left ${FOCUS}`} aria-label={`Details: ${course.title}`}>
                          <img src={getCourseImage(course)} alt={course.title} loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105" />
                          <span aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(1,43,83,0.05) 35%, rgba(1,43,83,0.85) 100%)' }} />
                          <span className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-black shadow-sm" style={{ background: look.soft, color: look.ink }}>
                            {look.label}
                          </span>
                          {pricing.discountPercent > 0 && (
                            <span className="absolute right-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-black shadow-sm" style={{ background: '#BE123C', color: '#FFFFFF' }}>
                              {pricing.discountPercent}% OFF
                            </span>
                          )}
                          <span className="absolute inset-x-3 bottom-3 flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-xs font-bold backdrop-blur-md" style={{ color: '#FFFFFF' }}>
                              <Clock3 className="h-3.5 w-3.5" aria-hidden="true" /> {course.duration || 'Flexible'}
                            </span>
                            {course.trainingDate && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-xs font-bold backdrop-blur-md" style={{ color: '#FFFFFF' }}>
                                <Calendar className="h-3.5 w-3.5" aria-hidden="true" /> {course.trainingDate}
                              </span>
                            )}
                          </span>
                        </button>

                        <div className="flex flex-1 flex-col p-4">
                          <h3 className="text-[17px] font-black leading-snug text-[#012B53] sm:text-base">
                            <button type="button" onClick={() => setSelected(course)} className={`text-left hover:text-[#0C5A91] ${FOCUS}`}>
                              {course.title.replace(/^Industry-Oriented\s+/i, '')}
                            </button>
                          </h3>
                          <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-neutral-600">{course.summary}</p>
                          {slugs.length > 0 && (
                            <p className="mt-3 flex flex-wrap gap-1.5" aria-label="Relevant standards">
                              {slugs.slice(0, 3).map((slug) => (
                                <span key={slug} className="rounded-full bg-[#EAF4FB] px-2.5 py-0.5 text-[11px] font-bold text-[#0C5A91]">
                                  {standardCode(slug)}
                                </span>
                              ))}
                              {slugs.length > 3 && (
                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-500">+{slugs.length - 3}</span>
                              )}
                            </p>
                          )}

                          {/* Price */}
                          <div className="mt-auto pt-4">
                            <div className="flex items-end justify-between gap-2 rounded-2xl px-3.5 py-3" style={{ background: look.soft }}>
                              <div className="leading-none">
                                {pricing.savings > 0 && (
                                  <span className="block text-xs font-semibold text-neutral-400 line-through">{pricing.originalPriceLabel}</span>
                                )}
                                <span className="mt-1 inline-block text-2xl font-black text-[#012B53]">{pricing.finalPriceLabel}</span>
                                <span className="ml-1 text-xs font-semibold text-neutral-500">+ GST</span>
                              </div>
                              {pricing.savings > 0 && (
                                <span className="text-right text-xs font-black leading-tight" style={{ color: '#2F8F3A' }}>
                                  You save
                                  <br />
                                  {pricing.savingsLabel}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Actions side by side */}
                        <div className="flex gap-2 px-4 pb-4">
                          <button
                            type="button"
                            onClick={() => setSelected(course)}
                            className={`min-h-12 rounded-xl border border-neutral-300 px-4 text-sm font-bold text-[#012B53] hover:bg-neutral-50 ${FOCUS}`}
                          >
                            Details
                          </button>
                          <button
                            type="button"
                            onClick={() => setBooking(course)}
                            className={`inline-flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-xl text-[15px] font-black shadow-md transition-transform active:scale-[0.98] ${FOCUS}`}
                            style={{ background: look.ink, color: '#FFFFFF' }}
                          >
                            Book now <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </>
                    );
                  })()}
                </motion.article>
              );
            })}
          </div>
        )}
      </section>

      {/* Training mapped to all 17 audit standards */}
      <section id="training-by-standard" aria-labelledby="training-by-standard-title" className={`${WRAP} pb-10`}>
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#2E6B1F]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Training by standard
            </p>
            <h2 id="training-by-standard-title" className="mt-1 text-xl font-black text-[#012B53] sm:text-2xl">
              Courses for all {AUDIT_STANDARDS.length} audit standards
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Preparing for a specific scheme? Pick it below to see every ESSOR course that builds the skills its auditors check.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/standards')}
            className={`self-start shrink-0 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#0C5A91] hover:text-[#012B53] hover:underline sm:self-auto ${FOCUS}`}
          >
            About the standards <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <ul className="mt-4 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {standardGroups.map(({ standard, courses: mapped }) => {
            const active = standardFilter === standard.slug;
            return (
              <li key={standard.slug}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => (active ? setStandardFilter(null) : showStandardCourses(standard.slug))}
                  className={`group flex h-full w-full flex-col rounded-2xl border bg-white p-3.5 text-left transition-all hover:-translate-y-0.5 hover:shadow-md ${FOCUS} ${
                    active ? 'border-[#3E7D25] ring-2 ring-[#3E7D25]/30' : 'border-slate-200 hover:border-[#0C5A91]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <CertificationBadge badgeType={standard.badgeType} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        {STANDARD_GROUP_LABEL[standard.category] || standard.categoryLabel}
                        {standard.gfsiBenchmarked && standard.category !== 'GFSI' ? ' · GFSI' : ''}
                      </p>
                      <p className="text-sm font-black leading-tight text-[#012B53]">{standard.code}</p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-600">{standard.name}</p>
                    </div>
                  </div>

                  <ul className="mt-3 space-y-1 border-t border-slate-100 pt-2.5">
                    {mapped.slice(0, 3).map((course) => (
                      <li key={course.id} className="flex items-start gap-1.5 text-xs text-slate-700">
                        <CheckCircle2 className="mt-px h-3.5 w-3.5 shrink-0 text-[#3E7D25]" aria-hidden="true" />
                        <span className="line-clamp-1">{course.title.replace(/^Industry-Oriented\s+/i, '')}</span>
                      </li>
                    ))}
                    {mapped.length > 3 && (
                      <li className="pl-5 text-xs font-semibold text-slate-500">+{mapped.length - 3} more</li>
                    )}
                    {mapped.length === 0 && (
                      <li className="text-xs text-slate-500">Custom in-house training on request</li>
                    )}
                  </ul>

                  <span className="mt-auto flex items-center justify-between gap-2 pt-3 text-xs font-black text-[#0C5A91]">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      {mapped.length} {mapped.length === 1 ? 'course' : 'courses'}
                    </span>
                    <span className="inline-flex items-center gap-1 group-hover:underline">
                      {active ? 'Showing below' : 'View courses'} <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className={`${WRAP} grid items-center gap-6 py-8 lg:grid-cols-[.78fr_1.22fr]`}>
          <div className="min-w-0 rounded-2xl overflow-hidden bg-[#0B2C52] shadow-md"><CertificatePreview compact className="w-full" /></div>
          <div>
            <h2 className="flex items-center gap-2 text-xl font-black text-[#012B53] sm:text-2xl">
              <Award className="h-6 w-6 shrink-0 text-[#3E7D25]" /> A certificate employers can verify
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600">
              Eligible learners receive an official navy-and-gold ESSOR certificate after successful completion. Employers and auditors can verify it anytime in the public certificate registry.
            </p>
            <button type="button" onClick={() => onNavigate(`/verify-certificate?cert=${encodeURIComponent('ECS/2026/TR-1022')}`)} className={`${BLUE_BUTTON} mt-5 w-full px-5 sm:w-auto`}>
              Verify a sample certificate <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Course details: bottom sheet on phones, centred box on larger screens */}
      {selected && (() => {
        const selectedPricing = getCoursePricing(selected);
        return (
          <div onClick={() => setSelected(null)} className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 sm:items-center sm:p-4">
            <div role="dialog" aria-modal="true" aria-label={selected.title} onClick={(e) => e.stopPropagation()} className="max-h-[85dvh] w-full max-w-xl overflow-y-auto rounded-t-2xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-[#2E6B1F]">{selected.category}</p>
                  <h3 className="mt-1 text-xl font-black text-[#012B53]">{selected.title}</h3>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs font-bold text-slate-600">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5">Accreditation: {selected.accreditation || 'ECS'}</span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5">Duration: {selected.duration || '1 Day'}</span>
                    {selected.trainingDate && (
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[#0C5A91]">Date: {selected.trainingDate}</span>
                    )}
                  </div>
                </div>
                <button type="button" aria-label="Close course details" onClick={() => setSelected(null)} className={`flex h-11 w-11 shrink-0 items-center justify-center ${FOCUS}`}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{selected.summary}</p>
              {selected.slug && (
                <InternalLink
                  to={`/training/${selected.slug}`}
                  onNavigate={(path) => { setSelected(null); onNavigate(path); }}
                  className={`mt-2 inline-flex items-center gap-1 text-sm font-bold text-[#0C5A91] hover:underline ${FOCUS}`}
                >
                  Full course page <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </InternalLink>
              )}
              <h4 className="mt-5 text-sm font-black">What you will learn</h4>
              <ul className="mt-3 space-y-2">
                {selected.keyTopics.map((topic) => (
                  <li key={topic} className="flex gap-2 text-sm text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3E7D25]" />{topic}
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                <div>
                  <div className="flex items-center gap-2">
                    {selectedPricing.savings > 0 && (
                      <span className="text-sm font-bold text-slate-400 line-through">
                        {selectedPricing.originalPriceLabel}
                      </span>
                    )}
                    <span className="rounded-full bg-[#3E7D25] px-2.5 py-0.5 text-[10px] font-black text-white">
                      {selectedPricing.offerLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-2xl font-black text-[#012B53]">{selectedPricing.finalPriceLabel}<span className="ml-1 text-xs font-semibold text-neutral-500">+ 18% GST</span></p>
                </div>
                <button type="button" onClick={() => { setBooking(selected); setSelected(null); }} className={`offer-sweep ${BLUE_BUTTON} px-5`}>
                  Book Now <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        );
      })()}
      {booking && <TrainingBookingModal course={booking} onClose={() => setBooking(null)} onNavigate={onNavigate} />}
      {guidanceOpen && <GuidanceModal kind="student" onClose={() => setGuidanceOpen(false)} />}
    </div>
  );
};