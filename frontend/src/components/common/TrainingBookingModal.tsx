import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock3,
  Eye,
  EyeOff,
  Globe2,
  KeyRound,
  GraduationCap,
  Loader2,
  LockKeyhole,
  Mail,
  MapPin,
  Receipt,
  Phone,
  School,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { createPortal } from 'react-dom';

import { TrainingCourse } from '../../types';
import { BackendApiService } from '../../services/api';
import { getLenis } from '../../hooks/useSmoothScroll';
import { COUNTRY_OPTIONS, EDUCATION_OPTIONS } from '../../data/learnerOptions';
import { CopyButton } from './CopyButton';
import { formatInr, GST_NOTE, GST_RATE_PERCENT, INDIAN_STATES, isValidGstin, normalizeGstin, quoteTrainingGst } from '../../utils/gst';

// Fallback course price label.
export const TRAINING_PRICE_LABEL = '₹2,999';

/** Remembers the email used for the last booking so the student portal sign-up can prefill it. */
export const BOOKING_EMAIL_KEY = 'essor:last-booking-email';

export function getCoursePricing(course?: {
  price?: number;
  originalPrice?: number;
  offerLabel?: string;
  duration?: string;
}): {
  originalPrice: number;
  finalPrice: number;
  savings: number;
  discountPercent: number;
  originalPriceLabel: string;
  finalPriceLabel: string;
  savingsLabel: string;
  offerLabel: string;
} {
  const dur = (course?.duration || '').toLowerCase();
  const defaultTier = dur.includes('0.5')
    ? { original: 2499, final: 1499 }
    : dur.includes('2')
      ? { original: 7499, final: 4499 }
      : { original: 4999, final: 2999 };

  const finalPrice =
    typeof course?.price === 'number' && course.price > 0 ? course.price : defaultTier.final;
  const originalPrice =
    typeof course?.originalPrice === 'number' && course.originalPrice > finalPrice
      ? course.originalPrice
      : Math.max(defaultTier.original, Math.round((finalPrice / 0.6) / 100) * 100 - 1);

  const savings = Math.max(0, originalPrice - finalPrice);
  const discountPercent = originalPrice > 0 ? Math.round((savings / originalPrice) * 100) : 0;

  return {
    originalPrice,
    finalPrice,
    savings,
    discountPercent,
    originalPriceLabel: `₹${originalPrice.toLocaleString('en-IN')}`,
    finalPriceLabel: `₹${finalPrice.toLocaleString('en-IN')}`,
    savingsLabel: `₹${savings.toLocaleString('en-IN')}`,
    offerLabel:
      course?.offerLabel ||
      (discountPercent > 0
        ? `${discountPercent}% OFF · Save ₹${savings.toLocaleString('en-IN')}`
        : 'Special Batch Offer'),
  };
}

// text-base (16px) stops iPhones zooming into the field on focus.
const fieldClass =
  'mt-1.5 w-full min-h-12 rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0C5A91] focus:ring-4 focus:ring-blue-100';

const INCLUDED = [
  { Icon: Users, text: 'Live training by certified auditors' },
  { Icon: BookOpen, text: 'Study material & real workplace examples' },
  { Icon: Award, text: 'QR-verifiable ESSOR certificate' },
];

const isValidPhone = (value: string) => {
  const digits = value.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 13;
};

export const TrainingBookingModal: React.FC<{
  course: TrainingCourse;
  onClose: () => void;
  onNavigate?: (path: string) => void;
}> = ({ course, onClose, onNavigate }) => {
  const pricing = getCoursePricing(course);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    collegeOrCompany: '',
    educationBackground: '',
    country: 'India',
    /** Indian state / UT: the GST place of supply. */
    state: '',
    /** Optional GSTIN for a company booking. */
    gstin: '',
    bookingFor: 'SELF' as 'SELF' | 'COMPANY',
    companyName: '',
    designation: '',
  });
  const [signedInAs, setSignedInAs] = useState<string | null>(null);
  // Visitors who are not signed in get a student account as part of booking:
  // NEW = create one with this password, EXISTING = sign in to the account they already have.
  const [accountMode, setAccountMode] = useState<'NEW' | 'EXISTING'>('NEW');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorNotice, setErrorNotice] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState<{
    registrationNumber: string;
    courseTitle: string;
    priceLabel: string;
    emailStatus?: 'SENT' | 'QUEUED_NO_SMTP' | 'FAILED';
  } | null>(null);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((previous) => ({ ...previous, [key]: value }));
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  const go = (path: string) => {
    onClose();
    if (onNavigate) onNavigate(path);
    else window.location.assign(path);
  };

  // A signed-in student books under their own account, so their details are prefilled.
  useEffect(() => {
    if (!BackendApiService.getToken()) return;
    let active = true;
    BackendApiService.getMe()
      .then((user) => {
        if (!active || user.role !== 'PARTICIPANT') return;
        setSignedInAs(user.email);
        // Fill the form from the student's saved profile; anything already typed wins.
        setForm((previous) => ({
          ...previous,
          name: previous.name || user.name || '',
          email: previous.email || user.email || '',
          phone: previous.phone || user.phone || '',
          collegeOrCompany: previous.collegeOrCompany || user.collegeOrCompany || '',
          educationBackground: previous.educationBackground || user.educationBackground || '',
          country: user.country || previous.country,
          designation: previous.designation || user.designation || '',
        }));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // Stops background scrolling while the modal is open.
  useEffect(() => {
    const scrollY = window.scrollY;
    const previousBody = {
      overflow: document.body.style.overflow,
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width,
    };
    const previousHtmlOverflow = document.documentElement.style.overflow;

    getLenis()?.stop();
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = '100%';

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeRef.current();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = previousHtmlOverflow;
      document.body.style.overflow = previousBody.overflow;
      document.body.style.position = previousBody.position;
      document.body.style.top = previousBody.top;
      document.body.style.width = previousBody.width;
      window.scrollTo(0, scrollY);
      getLenis()?.start();
    };
  }, []);

  // Real phones: keep the sheet inside the part of the screen that is visible (the on-screen
  // keyboard shrinks it), and bring the field being typed into view.
  const [viewport, setViewport] = useState<{ height: number; top: number } | null>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setViewport({ height: Math.round(vv.height), top: Math.round(vv.offsetTop) });
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);
  const onFieldFocus = (event: React.FocusEvent<HTMLElement>) => {
    const field = event.target;
    if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) return;
    window.setTimeout(() => field.scrollIntoView({ block: 'center', behavior: 'smooth' }), 320);
  };

  // GST preview (18%, SAC 999293). The server works out the amount actually charged, the same way.
  const gstinValue = normalizeGstin(form.gstin);
  const gstQuote = quoteTrainingGst(pricing.finalPrice, {
    state: form.state,
    country: form.country,
    gstin: form.bookingFor === 'COMPANY' ? gstinValue : '',
  });
  const placeKnown = form.country !== 'India' || Boolean(form.state) || (form.bookingFor === 'COMPANY' && isValidGstin(gstinValue));
  const totalLabel = formatInr(gstQuote.totalInr);

  // Creates the order, then hands over to PayU's secure checkout (or confirms a reservation).
  const pay = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorNotice('');

    if (form.name.trim().length < 2) return setErrorNotice('Please enter your full name.');
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return setErrorNotice('Please enter a valid email address.');
    if (!isValidPhone(form.phone)) return setErrorNotice('Please enter a valid 10-digit mobile number.');
    const forCompany = form.bookingFor === 'COMPANY';
    if (forCompany && form.companyName.trim().length < 2) return setErrorNotice('Please enter your company name.');
    if (forCompany && gstinValue && !isValidGstin(gstinValue)) return setErrorNotice('Please enter a valid 15-character GSTIN, or leave it empty.');
    if (!placeKnown) return setErrorNotice('Please choose your state. It decides the GST on your fee.');
    if (!forCompany && !form.educationBackground) return setErrorNotice('Please choose your education background.');
    if (!signedInAs) {
      if (accountMode === 'NEW' && password.length < 8) {
        return setErrorNotice('Please create a password of at least 8 characters for your student account.');
      }
      if (accountMode === 'EXISTING' && !password) return setErrorNotice('Please enter your account password.');
    }

    setBusy(true);
    try {
      // Instant account: create (or sign in to) the student account before paying, so the
      // booking, payment status and certificate all appear in My Trainings.
      let isSignedIn = Boolean(signedInAs);
      if (!isSignedIn) {
        try {
          const user =
            accountMode === 'NEW'
              ? await BackendApiService.registerPortalAccount({
                  portalType: 'STUDENT',
                  name: form.name.trim(),
                  email: form.email.trim(),
                  password,
                  phone: form.phone.trim(),
                })
              : await BackendApiService.login(form.email.trim(), password, 'STUDENT');
          isSignedIn = true;
          setSignedInAs(user.email);
          window.dispatchEvent(new CustomEvent('essor:auth-changed'));
        } catch (error: any) {
          if (accountMode === 'NEW' && error?.status === 409) {
            setAccountMode('EXISTING');
            setPassword('');
            setErrorNotice('You already have an account with this email. Enter its password to sign in and continue.');
          } else {
            setErrorNotice(error?.message || 'We could not sign you in. Please check your details.');
          }
          setBusy(false);
          return;
        }
      }

      // Keep a signed-in student's profile up to date so the next booking fills itself in.
      if (isSignedIn) {
        await BackendApiService.updateMyProfile({
          name: form.name.trim(),
          phone: form.phone.trim(),
          country: form.country,
          ...(form.educationBackground ? { educationBackground: form.educationBackground } : {}),
          ...(!forCompany && form.collegeOrCompany.trim() ? { collegeOrCompany: form.collegeOrCompany.trim() } : {}),
          ...(forCompany && form.designation.trim() ? { designation: form.designation.trim() } : {}),
        }).catch(() => undefined);
      }

      const order = await BackendApiService.createStudentTrainingOrder({
        courseId: course.id,
        studentName: form.name.trim(),
        studentEmail: form.email.trim(),
        studentPhone: form.phone.trim(),
        collegeOrCompany: forCompany ? undefined : form.collegeOrCompany.trim() || undefined,
        educationBackground: form.educationBackground || undefined,
        country: form.country,
        state: form.country === 'India' && form.state ? form.state : undefined,
        gstin: forCompany && gstinValue ? gstinValue : undefined,
        bookingFor: form.bookingFor,
        companyName: forCompany ? form.companyName.trim() : undefined,
        designation: forCompany ? form.designation.trim() || undefined : undefined,
      });

      try {
        localStorage.setItem(BOOKING_EMAIL_KEY, form.email.trim().toLowerCase());
      } catch {
        /* private mode: prefill is only a convenience */
      }

      if (order.mode === 'PAYU' && order.payuActionUrl && order.payuParams) {
        const payuForm = document.createElement('form');
        payuForm.method = 'POST';
        payuForm.action = order.payuActionUrl;
        payuForm.style.display = 'none';
        Object.entries(order.payuParams).forEach(([key, value]) => {
          const input = document.createElement('input');
          input.type = 'hidden';
          input.name = key;
          input.value = String(value ?? '');
          payuForm.appendChild(input);
        });
        document.body.appendChild(payuForm);
        payuForm.submit();
        return; // The browser is leaving for PayU; keep the button in its busy state.
      }

      setBookingSuccess({
        registrationNumber: order.registrationNumber,
        courseTitle: order.courseTitle,
        priceLabel: order.priceLabel,
        emailStatus: order.emailStatus,
      });
      setBusy(false);
    } catch (error: any) {
      setErrorNotice(error?.message || 'We could not start your booking. Please try again or email training@essorcompliance.com.');
      setBusy(false);
    }
  };

  // Rendered into <body> so no section around the button (overflow, transforms) can clip or trap it.
  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-x-0 top-0 z-[70] flex h-[100dvh] items-end justify-center bg-slate-950/70 backdrop-blur-sm sm:items-center sm:p-4"
      style={viewport ? { height: viewport.height, transform: `translateY(${viewport.top}px)` } : undefined}
      onClick={onClose}
      data-lenis-prevent
    >
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="flex max-h-[94%] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-h-[90%] sm:rounded-3xl"
        data-lenis-prevent
        data-training-booking-modal
        role="dialog"
        aria-modal="true"
        aria-labelledby="training-booking-title"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <header className="relative shrink-0 bg-[#012B53] px-5 pb-5 pt-4 sm:px-6">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/30 sm:hidden" aria-hidden="true" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[.16em]" style={{ color: '#A4D65E' }}>
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                {bookingSuccess ? 'Booking confirmed' : 'Book your seat'}
              </p>
              <h2 id="training-booking-title" className="mt-1 text-lg font-black leading-snug sm:text-xl" style={{ color: '#FFFFFF' }}>
                {course.title}
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold">
                {course.trainingDate && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/15 px-2 py-0.5" style={{ color: '#FFFFFF' }}>
                    <Calendar className="h-3 w-3" /> {course.trainingDate}
                  </span>
                )}
                {course.duration && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/15 px-2 py-0.5" style={{ color: '#FFFFFF' }}>
                    <Clock3 className="h-3 w-3" /> {course.duration}
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-mr-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-white/10"
              style={{ color: '#FFFFFF' }}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {bookingSuccess ? (
          /* Seat reserved (used when online payment is not switched on) */
          <div className="min-h-0 overflow-y-auto overscroll-contain p-5 [-webkit-overflow-scrolling:touch] [touch-action:pan-y] sm:p-6">
            <div className="flex flex-col items-center text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
                <CheckCircle2 className="h-9 w-9 text-emerald-600" />
              </span>
              <h3 className="mt-3 text-xl font-black text-[#012B53]">Your seat is booked!</h3>
              <p className="mt-1 text-sm text-slate-600">
                {bookingSuccess.emailStatus === 'SENT'
                  ? `We have emailed the details to ${form.email}.`
                  : 'Keep your registration ID. Our training desk will contact you with the joining details.'}
              </p>
            </div>

            <dl className="mt-5 divide-y divide-slate-100 rounded-2xl border border-slate-200 text-sm">
              <div className="flex items-center justify-between gap-3 p-3.5">
                <dt className="text-slate-500">Registration ID</dt>
                <dd className="flex flex-wrap items-center justify-end gap-2 font-mono font-black text-[#012B53]">{bookingSuccess.registrationNumber}<CopyButton text={bookingSuccess.registrationNumber} label="Copy registration ID" /></dd>
              </div>
              <div className="flex justify-between gap-3 p-3.5">
                <dt className="text-slate-500">Course fee</dt>
                <dd className="font-black text-[#012B53]">{bookingSuccess.priceLabel}</dd>
              </div>
              {course.trainingDate && (
                <div className="flex justify-between gap-3 p-3.5">
                  <dt className="text-slate-500">Batch</dt>
                  <dd className="font-bold text-right">{course.trainingDate}</dd>
                </div>
              )}
            </dl>

            <div className="mt-5 grid gap-2">
              <button
                type="button"
                onClick={() => go(signedInAs ? '/participant' : '/login')}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#012B53] px-5 text-sm font-black text-white hover:bg-[#0C5A91]"
              >
                {signedInAs ? 'Go to My Trainings' : 'Create student account to track it'} <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-12 w-full rounded-xl border border-slate-300 text-sm font-bold text-[#012B53] hover:bg-slate-50"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={pay} noValidate className="flex min-h-0 flex-1 flex-col" onFocus={onFieldFocus}>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 [-webkit-overflow-scrolling:touch] [touch-action:pan-y] sm:px-6">
              {/* Price */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                <div>
                  <p className="text-[11px] font-black uppercase tracking-wider text-[#2E6B1F]">Course fee</p>
                  <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
                    <span className="text-3xl font-black text-[#012B53]">{pricing.finalPriceLabel}</span>
                    <span className="text-sm font-bold text-slate-600">{GST_NOTE}</span>
                    {pricing.savings > 0 && (
                      <span className="text-sm font-bold text-slate-400 line-through">{pricing.originalPriceLabel}</span>
                    )}
                  </div>
                </div>
                {pricing.savings > 0 && (
                  <span className="rounded-full bg-[#3E7D25] px-3 py-1 text-center text-[11px] font-black leading-tight text-white">
                    {pricing.discountPercent}% OFF
                    <span className="block font-bold opacity-90">Save {pricing.savingsLabel}</span>
                  </span>
                )}
              </div>

              <ul className="mt-3 grid gap-1.5">
                {INCLUDED.map(({ Icon, text }) => (
                  <li key={text} className="flex items-center gap-2 text-sm text-slate-700">
                    <Icon className="h-4 w-4 shrink-0 text-[#3E7D25]" aria-hidden="true" /> {text}
                  </li>
                ))}
              </ul>

              {/* Learner details */}
              <h3 className="mt-6 text-base font-black text-[#012B53]">Your details</h3>
              {signedInAs ? (
                <p className="mt-1 text-xs text-emerald-800">
                  Signed in as <strong>{signedInAs}</strong>. This booking will appear in My Trainings.
                </p>
              ) : (
                <p className="mt-1 text-xs text-slate-500">
                  We'll create your student account as you book, so you can track this booking and download your certificate.
                </p>
              )}

              <div className="mt-3 grid gap-3.5">
                <label className="block text-sm font-bold text-slate-700">
                  Full name (as on certificate)
                  <span className="relative block">
                    <UserRound className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      required
                      autoComplete="name"
                      value={form.name}
                      onChange={(event) => set('name', event.target.value)}
                      placeholder="Your full name"
                      className={fieldClass}
                    />
                  </span>
                </label>

                <label className="block text-sm font-bold text-slate-700">
                  Email
                  <span className="relative block">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      required
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      value={form.email}
                      onChange={(event) => set('email', event.target.value)}
                      placeholder="you@example.com"
                      className={fieldClass}
                    />
                  </span>
                </label>

                {!signedInAs && (
                  <div className="rounded-2xl border border-[#0C5A91]/20 bg-blue-50/60 p-3.5">
                    <label className="block text-sm font-bold text-slate-700">
                      {accountMode === 'NEW' ? 'Create a password' : 'Your account password'}
                      <span className="relative block">
                        <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          required
                          type={showPassword ? 'text' : 'password'}
                          autoComplete={accountMode === 'NEW' ? 'new-password' : 'current-password'}
                          value={password}
                          onChange={(event) => setPassword(event.target.value)}
                          placeholder={accountMode === 'NEW' ? 'At least 8 characters' : 'Enter your password'}
                          className={`${fieldClass} pr-12`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((value) => !value)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-1 top-1/2 mt-[3px] flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:text-[#012B53]"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </span>
                    </label>
                    <p className="mt-2 text-xs text-slate-600">
                      {accountMode === 'NEW'
                        ? 'Your student account is created with this email, so you can sign in later to see bookings and certificates.'
                        : 'Signing in links this booking to your existing student account.'}{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMode(accountMode === 'NEW' ? 'EXISTING' : 'NEW');
                          setPassword('');
                          setErrorNotice('');
                        }}
                        className="font-bold text-[#0C5A91] underline-offset-2 hover:underline"
                      >
                        {accountMode === 'NEW' ? 'Already have an account? Sign in' : 'New here? Create an account'}
                      </button>
                    </p>
                  </div>
                )}

                <label className="block text-sm font-bold text-slate-700">
                  Mobile number
                  <span className="relative block">
                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      required
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={form.phone}
                      onChange={(event) => set('phone', event.target.value)}
                      placeholder="98XXX XXXXX"
                      className={fieldClass}
                    />
                  </span>
                </label>

                <label className="block text-sm font-bold text-slate-700">
                  Country
                  <span className="relative block">
                    <Globe2 className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <select
                      autoComplete="country-name"
                      value={form.country}
                      onChange={(event) => set('country', event.target.value)}
                      className={`${fieldClass} appearance-none`}
                    >
                      {COUNTRY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </span>
                </label>

                {form.country === 'India' && (
                  <label className="block text-sm font-bold text-slate-700">
                    State / union territory
                    <span className="relative block">
                      <MapPin className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <select
                        required
                        autoComplete="address-level1"
                        value={form.state}
                        onChange={(event) => set('state', event.target.value)}
                        className={`${fieldClass} appearance-none ${form.state ? '' : 'text-slate-400'}`}
                      >
                        <option value="" disabled>Select your state</option>
                        {INDIAN_STATES.map((st) => <option key={st.code} value={st.name} className="text-slate-900">{st.name}</option>)}
                      </select>
                    </span>
                    <span className="mt-1 block text-xs font-normal text-slate-500">Used for GST on your fee.</span>
                  </label>
                )}

                {/* Who the booking is for */}
                <fieldset>
                  <legend className="text-sm font-bold text-slate-700">This booking is for</legend>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {([
                      ['SELF', 'Myself', 'Student / individual', UserRound],
                      ['COMPANY', 'My company', 'Staff training', Building2],
                    ] as const).map(([value, title, hint, Icon]) => {
                      const active = form.bookingFor === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => set('bookingFor', value)}
                          className={`flex min-h-14 items-center gap-2.5 rounded-xl border px-3 text-left transition ${
                            active ? 'border-[#0C5A91] bg-blue-50 ring-2 ring-[#0C5A91]/30' : 'border-slate-300 bg-white hover:border-[#0C5A91]'
                          }`}
                        >
                          <Icon className={`h-5 w-5 shrink-0 ${active ? 'text-[#0C5A91]' : 'text-slate-400'}`} />
                          <span>
                            <span className="block text-sm font-black text-[#012B53]">{title}</span>
                            <span className="block text-[11px] text-slate-500">{hint}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {form.bookingFor === 'COMPANY' ? (
                  <>
                    <label className="block text-sm font-bold text-slate-700">
                      Company name
                      <span className="relative block">
                        <Building2 className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          required
                          autoComplete="organization"
                          value={form.companyName}
                          onChange={(event) => set('companyName', event.target.value)}
                          placeholder="Registered company / plant name"
                          className={fieldClass}
                        />
                      </span>
                    </label>
                    <label className="block text-sm font-bold text-slate-700">
                      Your role <span className="font-normal text-slate-400">(optional)</span>
                      <span className="relative block">
                        <Briefcase className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          autoComplete="organization-title"
                          value={form.designation}
                          onChange={(event) => set('designation', event.target.value)}
                          placeholder="e.g. QA Executive, Plant Manager"
                          className={fieldClass}
                        />
                      </span>
                    </label>
                    <label className="block text-sm font-bold text-slate-700">
                      Company GSTIN <span className="font-normal text-slate-400">(optional, for GST input credit)</span>
                      <span className="relative block">
                        <Receipt className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          value={form.gstin}
                          onChange={(event) => set('gstin', event.target.value.toUpperCase())}
                          placeholder="e.g. 05ABCDE1234F1Z5"
                          maxLength={15}
                          spellCheck={false}
                          autoCapitalize="characters"
                          className={`${fieldClass} font-mono tracking-wide`}
                        />
                      </span>
                      {gstinValue && !isValidGstin(gstinValue) && (
                        <span className="mt-1 block text-xs font-semibold text-red-600">A GSTIN has 15 characters, e.g. 05ABCDE1234F1Z5.</span>
                      )}
                    </label>
                  </>
                ) : (
                  <label className="block text-sm font-bold text-slate-700">
                    College / institute <span className="font-normal text-slate-400">(optional)</span>
                    <span className="relative block">
                      <School className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        autoComplete="organization"
                        value={form.collegeOrCompany}
                        onChange={(event) => set('collegeOrCompany', event.target.value)}
                        placeholder="Where you study or studied"
                        className={fieldClass}
                      />
                    </span>
                  </label>
                )}

                <label className="block text-sm font-bold text-slate-700">
                  Education background{form.bookingFor === 'COMPANY' && <span className="font-normal text-slate-400"> (optional)</span>}
                  <span className="relative block">
                    <GraduationCap className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <select
                      required={form.bookingFor === 'SELF'}
                      value={form.educationBackground}
                      onChange={(event) => set('educationBackground', event.target.value)}
                      className={`${fieldClass} appearance-none ${form.educationBackground ? '' : 'text-slate-400'}`}
                    >
                      <option value="" disabled>Select your education</option>
                      {EDUCATION_OPTIONS.map((e) => <option key={e} value={e} className="text-slate-900">{e}</option>)}
                    </select>
                  </span>
                </label>
              </div>

              {/* Fee summary with GST */}
              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
                <p className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#012B53]">
                  <Receipt className="h-3.5 w-3.5 text-[#3E7D25]" aria-hidden="true" /> Fee summary
                </p>
                <dl className="mt-2 space-y-1.5 text-slate-700">
                  <div className="flex justify-between gap-3">
                    <dt>Course fee</dt>
                    <dd className="font-semibold tabular-nums">{formatInr(gstQuote.baseInr)}</dd>
                  </div>
                  {gstQuote.type === 'CGST_SGST' ? (
                    <>
                      <div className="flex justify-between gap-3">
                        <dt>CGST {GST_RATE_PERCENT / 2}%</dt>
                        <dd className="font-semibold tabular-nums">{formatInr(gstQuote.cgstInr)}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt>SGST {GST_RATE_PERCENT / 2}%</dt>
                        <dd className="font-semibold tabular-nums">{formatInr(gstQuote.sgstInr)}</dd>
                      </div>
                    </>
                  ) : (
                    <div className="flex justify-between gap-3">
                      <dt>IGST {GST_RATE_PERCENT}%</dt>
                      <dd className="font-semibold tabular-nums">{formatInr(gstQuote.igstInr)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-3 border-t border-slate-200 pt-2 text-base font-black text-[#012B53]">
                    <dt>Total payable</dt>
                    <dd className="tabular-nums">{totalLabel}</dd>
                  </div>
                </dl>
                <p className="mt-2 text-[11px] leading-snug text-slate-500">
                  {placeKnown
                    ? `GST for ${gstQuote.placeOfSupply}. Training services, SAC 999293.`
                    : 'Choose your state above: same state as ESSOR (Uttarakhand) is CGST + SGST, other states IGST.'}
                </p>
              </div>

              {errorNotice && (
                <div role="alert" className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <span>{errorNotice}</span>
                </div>
              )}
            </div>

            {/* Sticky pay bar: always reachable on small phones */}
            <div className="shrink-0 border-t border-slate-200 bg-white px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:pb-5">
              <button
                type="submit"
                disabled={busy}
                className="offer-sweep inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#75B72B] px-4 text-base font-black text-[#012B53] shadow-lg shadow-emerald-950/15 transition hover:bg-[#A4D65E] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {busy ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" /> Opening secure payment…
                  </>
                ) : (
                  <>
                    Pay {totalLabel} &amp; book seat <ArrowRight className="h-5 w-5" />
                  </>
                )}
              </button>
              <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-500">
                <LockKeyhole className="h-3.5 w-3.5 shrink-0 text-[#3E7D25]" />
                Secure payment by PayU · UPI, cards, net banking
              </p>
            </div>
          </form>
        )}
      </motion.div>
    </motion.div>,
    document.body
  );
};
