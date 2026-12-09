
import React, { useEffect, useState } from 'react';

import {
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
  UserRound,
  X,
} from 'lucide-react';

import { AnimatePresence, motion } from 'motion/react';

import { TrainingCourse } from '../../types';
import { BackendApiService } from '../../services/api';
import { getLenis } from '../../hooks/useSmoothScroll';

// Razorpay is loaded from its external checkout script.
declare global {
  interface Window {
    Razorpay?: any;
  }
}

// Course price shown on the booking screen.
export const TRAINING_PRICE_LABEL = '₹2,999';

// Common design for all input fields.
const fieldClass =
  'mt-2 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0C5A91] focus:ring-4 focus:ring-blue-100';

export const TrainingBookingModal: React.FC<{
  course: TrainingCourse;
  onClose: () => void;
}> = ({ course, onClose }) => {

  // Controls which screen is visible.
  const [step, setStep] = useState<1 | 2>(1);

  // Stores the student's information.
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    collegeOrCompany: '',
  });

  // Shows whether payment is processing.
  const [busy, setBusy] = useState(false);

  // Stores success or error messages.
  const [notice, setNotice] = useState('');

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

  // Handles the Razorpay payment process.
  const pay = async () => {
    setNotice('');
    setBusy(true);

    try {
      // Ask the backend to create a payment order.
      const order =
        await BackendApiService.createStudentTrainingOrder({
          courseId: course.id,
          studentName: form.name,
          studentEmail: form.email,
          studentPhone: form.phone,
          collegeOrCompany:
            form.collegeOrCompany || undefined,
        });

      // Load Razorpay checkout if it is not already loaded.
      if (!window.Razorpay) {
        const script = document.createElement('script');

        script.src =
          'https://checkout.razorpay.com/v1/checkout.js';

        document.body.appendChild(script);

        await new Promise<void>((resolve, reject) => {
          script.onload = () => resolve();

          script.onerror = () =>
            reject(
              new Error(
                'Unable to open secure payment checkout.'
              )
            );
        });
      }

      // Configure the Razorpay payment window.
      const razorpay = new window.Razorpay({
        key: order.razorpayKeyId,

        amount: order.amount,

        currency: order.currency,

        name: 'ESSOR Capability Academy',

        description:
          `${order.courseTitle} · ${order.priceLabel}`,

        order_id: order.orderId,

        // Automatically fill student information.
        prefill: {
          name: form.name,
          email: form.email,
          contact: form.phone,
        },

        // Razorpay checkout theme.
        theme: {
          color: '#012B53',
        },

        // Runs after Razorpay returns payment details.
        handler: async (payment: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            // Verify the payment on the backend.
            const verified =
              await BackendApiService.verifyStudentTrainingPayment(
                payment
              );

            // Show successful registration.
            setNotice(
              `${verified.message} Registration: ${verified.registrationNumber}`
            );
          } catch (error: any) {
            // Payment may have succeeded even if verification fails.
            setNotice(
              error?.message ||
              'Payment was received, but confirmation could not be completed. Please contact ESSOR with your payment ID.'
            );
          }
        },
      });

      // Open the payment checkout.
      razorpay.open();

    } catch (error: any) {
      // Show an error if order creation or checkout fails.
      setNotice(
        error?.message ||
        'Unable to start secure payment. Please try again.'
      );

    } finally {
      // Stop the loading state.
      setBusy(false);
    }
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
                  style={{ color: "#92b04c" }}
                  className="mt-1 text-base font-white leading-snug sm:text-md"
                >
                  {course.title}
                </h2>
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

        {/* Success or error message */}
        {notice ? (
          <div
            className={`m-5 rounded-2xl border p-5 text-sm leading-relaxed sm:m-8 ${notice.includes('Registration:')
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-800'
              }`}
          >
            <CheckCircle2 className="mb-2 h-6 w-6" />

            {notice}

            <button
              type="button"
              onClick={onClose}
              className="mt-4 block text-xs font-black uppercase tracking-wider underline"
            >
              Close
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

                  {/* Continue button */}
                  <button
                    type="submit"
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#012B53] px-4 py-3.5 text-xs font-black uppercase tracking-wider text-white transition hover:bg-[#0C5A91]"
                  >
                    Continue to order review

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
                      onClick={() => setStep(1)}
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

                  {/* Total price */}
                  <div className="mt-5 flex items-center justify-between rounded-2xl bg-[#012B53] p-5 text-white">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-[.14em] text-[#A4D65E]">
                        Total payable
                      </span>

                      <p className="mt-1 text-3xl font-black">
                        {TRAINING_PRICE_LABEL}
                      </p>
                    </div>

                    <CreditCard className="h-8 w-8 text-[#A4D65E]" />
                  </div>

                  {/* Payment button */}
                  <button
                    disabled={busy}
                    onClick={pay}
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#75B72B] px-4 py-3.5 text-xs font-black uppercase tracking-wider text-[#012B53] shadow-lg shadow-emerald-950/15 transition hover:bg-[#A4D65E] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {busy ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />

                        Opening secure payment…
                      </>
                    ) : (
                      <>
                        Pay securely with Razorpay

                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>

                  {/* Payment security message */}
                  <p className="mt-4 flex items-start justify-center gap-2 text-center text-[10px] leading-relaxed text-slate-500">
                    <LockKeyhole className="h-3.5 w-3.5 shrink-0 text-[#3E7D25]" />

                    ESSOR does not receive or store your card, bank or UPI details.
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
