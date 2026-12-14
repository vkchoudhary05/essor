
import React, { useEffect, useState } from 'react';

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  GraduationCap,
  Loader2,
  LockKeyhole,
  Mail,
  Phone,
  ShieldCheck,
  Timer,
  UserRound,
  X,
} from 'lucide-react';

import { AnimatePresence, motion } from 'motion/react';

import { TrainingCourse } from '../../types';
import { BackendApiService } from '../../services/api';
import { getLenis } from '../../hooks/useSmoothScroll';

// Fallback course price label.
export const TRAINING_PRICE_LABEL = '₹2,999';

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

// Common design for all input fields.
const fieldClass =
  'mt-2 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0C5A91] focus:ring-4 focus:ring-blue-100';

export const TrainingBookingModal: React.FC<{
  course: TrainingCourse;
  onClose: () => void;
}> = ({ course, onClose }) => {
  const pricing = getCoursePricing(course);

  // Controls which screen is visible.
  const [step, setStep] = useState<1 | 2>(1);
  const [holdSeconds, setHoldSeconds] = useState(15 * 60);

  useEffect(() => {
    const id = window.setInterval(() => {
      setHoldSeconds((prev) => (prev > 1 ? prev - 1 : 15 * 60));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const holdLabel = `${String(Math.floor(holdSeconds / 60)).padStart(2, '0')}:${String(holdSeconds % 60).padStart(2, '0')}`;

  // Stores the student's information.
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    collegeOrCompany: '',
  });

  // Shows whether booking/payment is processing.
  const [busy, setBusy] = useState(false);

  // Stores structured booking confirmation or inline error message.
  const [bookingSuccess, setBookingSuccess] = useState<{
    registrationNumber: string;
    courseTitle: string;
    priceLabel: string;
    message: string;
    emailStatus?: 'SENT' | 'QUEUED_NO_SMTP' | 'FAILED';
  } | null>(null);
  const [errorNotice, setErrorNotice] = useState('');

  // Updates one form field without changing the others.
  const set = (key: keyof typeof form, value: string) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  // Stops background scrolling while the modal is open.
  useEffect(() => {
    const scrollY = window.scrollY;

    // Save the current page styles.
    const previousBody = {
      overflow: document.body.style.overflow,
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width,
    };

    const previousHtmlOverflow =
      document.documentElement.style.overflow;

    // Stop smooth scrolling.
    getLenis()?.stop();

    // Lock the background page.
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = '100%';

    // Restore scrolling when the modal closes.
    return () => {
      document.documentElement.style.overflow =
        previousHtmlOverflow;

      document.body.style.overflow =
        previousBody.overflow;

      document.body.style.position =
        previousBody.position;

      document.body.style.top =
        previousBody.top;

      document.body.style.width =
        previousBody.width;

      // Return to the previous scroll position.
      window.scrollTo(0, scrollY);

      // Start smooth scrolling again.
      getLenis()?.start();
    };
  }, []);

  // Handles PayU hosted payment redirect or instant reservation + mail confirmation.
  const pay = async () => {
    setErrorNotice('');
    setBusy(true);

    try {
      const order =
        await BackendApiService.createStudentTrainingOrder({
          courseId: course.id,
          studentName: form.name,
          studentEmail: form.email,
          studentPhone: form.phone,
          collegeOrCompany:
            form.collegeOrCompany || undefined,
        });

      // When PayU gateway credentials are configured, submit a standard PayU POST checkout form.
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
        return;
      }

      // Instant seat reservation + confirmation mail flow when PayU keys are not yet configured.
      const mailQueued = order.emailStatus !== 'SENT';
      setBookingSuccess({
        registrationNumber: order.registrationNumber,
        courseTitle: order.courseTitle,
        priceLabel: order.priceLabel,
        emailStatus: order.emailStatus,
        message:
          order.message ||
          (mailQueued
            ? `Seat & ${order.priceLabel} batch offer reserved (${order.registrationNumber}). Your registration is saved; email delivery is queued because SMTP mail settings are not yet configured on the server.`
            : `Seat & ${order.priceLabel} batch offer reserved! Confirmation email sent to ${form.email}.`),
      });
    } catch (error: any) {
      setErrorNotice(
        error?.message ||
        'Unable to confirm booking right now. Please try again or email training@essorcompliance.com.'
      );
      setBusy(false);
      return;
    }

    setBusy(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      {/* Main booking popup */}
      <motion.div
        initial={{
          opacity: 0,
          y: 36,
          scale: 0.98,
        }}
        animate={{
          opacity: 1,
          y: 0,
          scale: 1,
        }}
        transition={{
          duration: 0.3,
          ease: 'easeOut',
        }}
        className="max-h-[92dvh] w-full max-w-2xl touch-pan-y overflow-y-auto overscroll-contain rounded-t-[1.5rem] bg-[#f8fafc] shadow-2xl sm:max-h-[90vh] sm:rounded-[1.5rem]"
        data-lenis-prevent
        data-training-booking-modal
        role="dialog"
        aria-modal="true"
        aria-labelledby="training-booking-title"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Modal header */}
        <header className="sticky top-0 z-10 relative overflow-hidden bg-[#012B53] px-5 pb-6 pt-5 text-white shadow-[0_5px_18px_rgba(1,43,83,.2)] sm:px-8 sm:pb-7">

          {/* Background decoration */}
          <div className="absolute -right-10 -top-16 h-44 w-44 rounded-full bg-[#75B72B]/25 blur-3xl" />

          <div className="relative flex items-start justify-between gap-4">

            {/* Course title and icon */}
            <div className="flex gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
                <GraduationCap className="h-5 w-5 text-[#A4D65E]" />
              </div>

              <div>
                <p
                  style={{ color: "#92b04c" }}
                  className="text-[12px] font-black uppercase tracking-[.16em]"
                >
                  Course reservation
                </p>

                <h2
                  id="training-booking-title"
                  style={{ color: "#ffffff" }}
                  className="mt-1 text-base font-black leading-snug sm:text-lg"
                >
                  {course.title}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-bold text-emerald-100">
                  {course.accreditation && (
                    <span className="rounded-md bg-white/15 px-2 py-0.5 text-white">
                      Accreditation: {course.accreditation}
                    </span>
                  )}
                  {course.duration && (
                    <span className="rounded-md bg-white/15 px-2 py-0.5 text-white">
                      Duration: {course.duration}
                    </span>
                  )}
                  {course.trainingDate && (
                    <span className="rounded-md bg-[#75B72B]/25 px-2 py-0.5 text-[#D8F5A2]">
                      Batch: {course.trainingDate}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Close button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-xl p-2 text-blue-100 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Booking progress */}
          <div className="relative mt-6 flex items-center gap-2">

            {/* Step 1 */}
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-black ${step === 1
                  ? 'bg-[#75B72B] text-[#012B53]'
                  : 'bg-white text-[#012B53]'
                }`}
            >
              {step === 2 ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                '1'
              )}
            </div>

            <span className="text-[11px] font-bold text-white">
              Learner details
            </span>

            <div className="h-px flex-1 bg-white/25" />

            {/* Step 2 */}
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-black ${step === 2
                  ? 'bg-[#75B72B] text-[#012B53]'
                  : 'bg-white/15 text-blue-100'
                }`}
            >
              2
            </div>

            <span className="text-[11px] font-bold text-blue-100">
              Review &amp; pay
            </span>
          </div>
        </header>

        {/* Hurry Offer Price Lock Ribbon */}
        <div className="bg-amber-50 border-b border-amber-200 px-5 py-2 text-[11px] font-bold text-amber-950 flex flex-wrap items-center justify-between gap-2 sm:px-8">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-600 animate-ping" />
            Hurry! {pricing.offerLabel} reserved for this session
          </span>
          <span className="inline-flex items-center gap-1 font-mono font-black text-rose-700 tabular-nums">
            <Timer className="h-3.5 w-3.5" />
            Lock expires in {holdLabel}
          </span>
        </div>

        {/* Confirmation card when booking succeeds */}
        {bookingSuccess ? (
          <div className="m-5 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-6 text-slate-900 sm:m-8">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <span className="inline-block rounded-md bg-emerald-600/15 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-emerald-800">
                  Booking Confirmed
                </span>
                <h3 className="mt-1.5 text-lg font-black text-[#012B53]">
                  {bookingSuccess.courseTitle}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-emerald-950">
                  {bookingSuccess.message}
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-3 rounded-xl border border-emerald-200 bg-white p-4 text-xs sm:grid-cols-3">
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Registration ID
                </span>
                <span className="mt-0.5 block font-mono text-sm font-black text-[#012B53]">
                  {bookingSuccess.registrationNumber}
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Locked Offer Fee
                </span>
                <span className="mt-0.5 block text-sm font-black text-emerald-700">
                  {bookingSuccess.priceLabel}
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Mail Desk Status
                </span>
                <span className={`mt-0.5 block truncate font-bold ${
                  bookingSuccess.emailStatus === 'SENT' ? 'text-emerald-700' : 'text-amber-700'
                }`}>
                  {bookingSuccess.emailStatus === 'SENT'
                    ? `Confirmation sent to ${form.email}`
                    : bookingSuccess.emailStatus === 'FAILED'
                    ? 'Email delivery failed (saved for retry)'
                    : 'Email queued (SMTP not configured)'}
                </span>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#012B53]">
                Confirmation Mail Flow (training@essorcompliance.com)
              </p>
              <ol className="mt-2.5 space-y-1.5 text-xs text-slate-600">
                <li className={`flex items-center gap-2 font-semibold ${
                  bookingSuccess.emailStatus === 'SENT' ? 'text-emerald-800' : 'text-amber-800'
                }`}>
                  <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${
                    bookingSuccess.emailStatus === 'SENT' ? 'text-emerald-600' : 'text-amber-600'
                  }`} />
                  {bookingSuccess.emailStatus === 'SENT'
                    ? `1. Registration receipt & seat ID dispatched to ${form.email}`
                    : `1. Seat ID recorded for ${form.email} (email queued until SMTP is configured on server)`}
                </li>
                <li className="pl-5">2. Live joining link &amp; training manual sent 24 hours before batch start</li>
                <li className="pl-5">3. QR-verifiable ESSOR certificate issued upon batch completion</li>
              </ol>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-[#012B53] px-5 py-3 text-xs font-black uppercase tracking-wider text-white transition hover:bg-[#0C5A91]"
            >
              Done
            </button>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{
                opacity: 0,
                x: step === 1 ? -14 : 14,
              }}
              animate={{
                opacity: 1,
                x: 0,
              }}
              exit={{
                opacity: 0,
                x: step === 1 ? 14 : -14,
              }}
              transition={{
                duration: 0.2,
              }}
              className="p-5 sm:p-8"
            >
              {/* STEP 1: Student details */}
              {step === 1 ? (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    setStep(2);
                  }}
                >
                  <h3 className="text-xl font-black text-slate-900">
                    Tell us who is attending.
                  </h3>

                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    These details will be used for your registration and course communication.
                  </p>

                  <div className="mt-7 grid gap-4 sm:grid-cols-2">

                    {/* Full name */}
                    <label className="text-xs font-bold text-slate-700 sm:col-span-2">
                      <span className="flex items-center gap-1.5">
                        <UserRound className="h-3.5 w-3.5 text-[#0C5A91]" />
                        Full name *
                      </span>

                      <input
                        required
                        autoFocus
                        value={form.name}
                        onChange={(event) =>
                          set('name', event.target.value)
                        }
                        placeholder="Enter your full name"
                        className={fieldClass}
                      />
                    </label>

                    {/* Email */}
                    <label className="text-xs font-bold text-slate-700">
                      <span className="flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-[#0C5A91]" />
                        Email address *
                      </span>

                      <input
                        required
                        type="email"
                        value={form.email}
                        onChange={(event) =>
                          set('email', event.target.value)
                        }
                        placeholder="you@example.com"
                        className={fieldClass}
                      />
                    </label>

                    {/* Phone */}
                    <label className="text-xs font-bold text-slate-700">
                      <span className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-[#0C5A91]" />
                        Mobile number *
                      </span>

                      <input
                        required
                        type="tel"
                        value={form.phone}
                        onChange={(event) =>
                          set('phone', event.target.value)
                        }
                        placeholder="+91 98XXX XXXXX"
                        className={fieldClass}
                      />
                    </label>

                    {/* College or company */}
                    <label className="text-xs font-bold text-slate-700 sm:col-span-2">
                      College / current company

                      <span className="font-normal text-slate-400">
                        {' '}(optional)
                      </span>

                      <input
                        value={form.collegeOrCompany}
                        onChange={(event) =>
                          set(
                            'collegeOrCompany',
                            event.target.value
                          )
                        }
                        placeholder="Your college, company or organisation"
                        className={fieldClass}
                      />
                    </label>
                  </div>

                  {/* Privacy message */}
                  <div className="mt-6 flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50 p-3 text-[11px] leading-relaxed text-slate-600">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#0C5A91]" />

                    Your details are used only for course registration, joining instructions and certificate records.
                  </div>

                  {/* Anchor + Offer + Final price summary on Step 1 */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-[#2E6B1F]">
                        Special Batch Fee
                      </span>
                      <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
                        {pricing.savings > 0 && (
                          <span className="text-sm font-bold text-slate-400 line-through">
                            {pricing.originalPriceLabel}
                          </span>
                        )}
                        <span className="text-xl font-black text-[#012B53]">
                          {pricing.finalPriceLabel}
                        </span>
                        {pricing.savings > 0 && (
                          <span className="rounded-full bg-[#3E7D25] px-2.5 py-0.5 text-[10px] font-black text-white">
                            {pricing.offerLabel}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-600">
                      Includes ECS Certificate
                    </span>
                  </div>

                  {/* Continue button */}
                  <button
                    type="submit"
                    className="offer-sweep mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#012B53] px-4 py-3.5 text-xs font-black uppercase tracking-wider text-white transition hover:bg-[#0C5A91]"
                  >
                    Lock 40% Off &amp; Review Order

                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                /* STEP 2: Order review and payment */
                <div>
                  <div className="flex items-start justify-between gap-4">

                    <div>
                      <h3 className="text-xl font-black text-slate-900">
                        Review your reservation.
                      </h3>

                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        Check the details below, then complete payment securely.
                      </p>
                    </div>

                    {/* Edit details button */}
                    <button
                      type="button"
                      onClick={() => {
                        setErrorNotice('');
                        setStep(1);
                      }}
                      className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#0C5A91] hover:text-[#012B53]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Edit
                    </button>
                  </div>

                  {/* Student and course information */}
                  <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">

                    {/* Course */}
                    <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
                      <p className="text-[10px] font-black uppercase tracking-[.14em] text-slate-400">
                        Course selected
                      </p>

                      <p className="mt-1 text-sm font-black text-[#012B53]">
                        {course.title}
                      </p>
                    </div>

                    {/* Student details */}
                    <div className="grid gap-3 p-4 text-xs sm:grid-cols-2">

                      <div>
                        <span className="block text-slate-400">
                          Learner
                        </span>

                        <span className="font-bold text-slate-800">
                          {form.name}
                        </span>
                      </div>

                      <div>
                        <span className="block text-slate-400">
                          Contact
                        </span>

                        <span className="font-bold text-slate-800">
                          {form.email}
                          <br />
                          {form.phone}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Price Breakdown: Standard Price -> Offer Discount -> Final Payable */}
                  <div className="mt-5 overflow-hidden rounded-2xl border border-[#012B53]/15 bg-white">
                    <div className="space-y-2 border-b border-slate-100 px-5 py-3.5 text-xs">
                      <div className="flex items-center justify-between text-slate-500">
                        <span>Standard Course Fee ({course.duration || 'Standard'})</span>
                        <span className={pricing.savings > 0 ? 'font-bold line-through' : 'font-bold text-slate-800'}>
                          {pricing.originalPriceLabel}
                        </span>
                      </div>
                      {pricing.savings > 0 && (
                        <div className="flex items-center justify-between font-bold text-[#2E6B1F]">
                          <span>Special Batch Offer ({pricing.offerLabel})</span>
                          <span>− {pricing.savingsLabel}</span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between bg-[#012B53] p-5 text-white">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-[.14em] text-[#A4D65E]">
                          Final offer price payable
                        </span>

                        <div className="mt-1 flex items-baseline gap-2.5">
                          <p className="text-3xl font-black">
                            {pricing.finalPriceLabel}
                          </p>
                          {pricing.savings > 0 && (
                            <span className="text-sm font-bold text-slate-300 line-through">
                              {pricing.originalPriceLabel}
                            </span>
                          )}
                        </div>
                      </div>

                      <CreditCard className="h-8 w-8 text-[#A4D65E]" />
                    </div>
                  </div>

                  {/* Inline error alert */}
                  {errorNotice && (
                    <div
                      role="alert"
                      className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs leading-relaxed text-red-800"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                      <span>{errorNotice}</span>
                    </div>
                  )}

                  {/* Payment / Booking button */}
                  <button
                    disabled={busy}
                    onClick={pay}
                    className="offer-sweep mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#75B72B] px-4 py-3.5 text-xs font-black uppercase tracking-wider text-[#012B53] shadow-lg shadow-emerald-950/15 transition hover:bg-[#A4D65E] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {busy ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />

                        Confirming your booking…
                      </>
                    ) : (
                      <>
                        Complete Booking &amp; Lock {pricing.finalPriceLabel}

                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>

                  {/* Payment security message */}
                  <p className="mt-4 flex items-start justify-center gap-2 text-center text-[10px] leading-relaxed text-slate-500">
                    <LockKeyhole className="h-3.5 w-3.5 shrink-0 text-[#3E7D25]" />

                    Secured by PayU Checkout (UPI, Cards, NetBanking). ESSOR does not receive or store your card, bank or UPI details.
                  </p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </motion.div>
    </motion.div>
  );
};
