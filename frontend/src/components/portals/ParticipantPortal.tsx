import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BadgeCheck,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock3,
  CreditCard,
  Download,
  GraduationCap,
  Hourglass,
  Loader2,
  LogOut,
  MapPin,
  RefreshCw,
  Save,
  Share2,
  UserRound,
  XCircle,
  Video,
} from 'lucide-react';
import { User, Certificate, TrainingSession, ParticipantEnrollment, StudentBooking } from '../../types';
import { BackendApiService } from '../../services/api';
import { CopyButton } from '../common/CopyButton';
import { PDFGeneratorService, getCertificateFileName, getCertificateVerifyUrl } from '../../services/pdfGenerator';
import { COUNTRY_OPTIONS, EDUCATION_OPTIONS } from '../../data/learnerOptions';

interface ParticipantPortalProps {
  currentUser: User;
  onNavigate: (path: string) => void;
  onLogout?: () => void;
  /** Called after the student saves their profile, so the header shows the new name. */
  onProfileUpdated?: (user: User) => void;
  /** Tab to open, from the URL (?tab=profile). */
  initialTab?: string;
}

type Tab = 'BOOKED' | 'COMPLETED' | 'CERTIFICATES' | 'PROFILE';

const toTab = (value?: string): Tab | undefined => {
  const upper = (value || '').toUpperCase();
  return (['BOOKED', 'COMPLETED', 'CERTIFICATES', 'PROFILE'] as Tab[]).includes(upper as Tab) ? (upper as Tab) : undefined;
};

const PROFILE_FIELDS: Array<keyof User> = ['phone', 'country', 'city', 'educationBackground', 'collegeOrCompany'];

const inputClass =
  'mt-1.5 w-full min-h-12 rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none focus:border-[#0C5A91] focus:ring-4 focus:ring-blue-100';

/** The student's own details; saved details fill in future course bookings automatically. */
const ProfileForm: React.FC<{ user: User; onSaved: (user: User) => void }> = ({ user, onSaved }) => {
  const [form, setForm] = useState({
    name: user.name || '',
    phone: user.phone || '',
    country: user.country || 'India',
    city: user.city || '',
    educationBackground: user.educationBackground || '',
    collegeOrCompany: user.collegeOrCompany || '',
    designation: user.designation || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const set = (key: keyof typeof form, value: string) => {
    setSaved(false);
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (form.name.trim().length < 2) return setError('Please enter your full name.');
    setSaving(true);
    try {
      const updated = await BackendApiService.updateMyProfile({
        name: form.name.trim(),
        phone: form.phone.trim(),
        country: form.country,
        city: form.city.trim(),
        educationBackground: form.educationBackground,
        collegeOrCompany: form.collegeOrCompany.trim(),
        designation: form.designation.trim(),
      });
      onSaved(updated);
      setSaved(true);
    } catch (e: any) {
      setError(e?.message || 'Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const field = (label: string, input: React.ReactNode, hint?: string) => (
    <label className="block text-sm font-bold text-slate-700">
      {label}
      {input}
      {hint && <span className="mt-1 block text-xs font-normal text-slate-500">{hint}</span>}
    </label>
  );

  return (
    <form onSubmit={save} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <h2 className="text-lg font-black text-[#012B53]">My profile</h2>
      <p className="mt-0.5 text-sm text-slate-500">These details fill in your course bookings automatically. Your name appears on your certificates.</p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {field('Full name (as on certificate)', <input value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" className={inputClass} />)}
        {field('Email', <input value={user.email} readOnly disabled className={`${inputClass} bg-slate-100 text-slate-500`} />, 'Your sign-in email cannot be changed here.')}
        {field('Mobile number', <input type="tel" inputMode="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" placeholder="98XXX XXXXX" className={inputClass} />)}
        {field('Country', (
          <select value={form.country} onChange={(e) => set('country', e.target.value)} className={inputClass}>
            {COUNTRY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        ))}
        {field('City', <input value={form.city} onChange={(e) => set('city', e.target.value)} autoComplete="address-level2" placeholder="Your city" className={inputClass} />)}
        {field('Education background', (
          <select value={form.educationBackground} onChange={(e) => set('educationBackground', e.target.value)} className={inputClass}>
            <option value="">Select your education</option>
            {EDUCATION_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        ))}
        {field('College / company', <input value={form.collegeOrCompany} onChange={(e) => set('collegeOrCompany', e.target.value)} autoComplete="organization" placeholder="Where you study or work" className={inputClass} />)}
        {field('Job title', <input value={form.designation} onChange={(e) => set('designation', e.target.value)} autoComplete="organization-title" placeholder="Optional, e.g. QA Executive" className={inputClass} />)}
      </div>

      {error && (
        <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </p>
      )}
      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
        <button type="submit" disabled={saving} className={PRIMARY}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {saving ? 'Saving…' : 'Save profile'}
        </button>
        {saved && (
          <span role="status" className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" /> Profile saved
          </span>
        )}
      </div>
    </form>
  );
};

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const PRIMARY = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#012B53] px-4 text-sm font-bold text-white hover:bg-[#0C5A91] disabled:opacity-60 ${FOCUS}`;
const SECONDARY = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-[#012B53] hover:bg-slate-50 ${FOCUS}`;

const formatDate = (value?: string) =>
  value ? new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '';

/**
 * Where a booking stands: payment, then the training, then the certificate, which only the
 * ESSOR training desk can approve (issue). Shown on paid and reserved bookings.
 */
const BookingSteps: React.FC<{ paid: boolean; certified: boolean; trainingDate?: string }> = ({ paid, certified, trainingDate }) => {
  const steps = [
    { label: paid ? 'Payment successful' : 'Pay the course fee', done: paid },
    { label: 'Attend the training', done: certified, hint: !certified && trainingDate ? trainingDate : undefined },
    { label: certified ? 'Certificate approved by ESSOR' : 'Certificate approval by ESSOR', done: certified },
  ];
  const current = steps.findIndex((st) => !st.done);
  return (
    <ol className="mt-3 grid grid-cols-3 gap-1.5" aria-label="Booking progress">
      {steps.map((st, i) => {
        const isCurrent = i === current;
        return (
          <li key={st.label} className={`rounded-xl border p-2 text-[11px] leading-tight ${st.done ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : isCurrent ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-slate-200 bg-slate-50 text-slate-500'}`}>
            <span className="flex items-center gap-1 font-black">
              {st.done ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : isCurrent ? <Hourglass className="h-3.5 w-3.5 shrink-0" /> : <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border border-current text-[9px]">{i + 1}</span>}
              <span>{st.label}</span>
            </span>
            {st.hint && <span className="mt-0.5 block text-[10px] opacity-80">{st.hint}</span>}
            {!st.done && isCurrent && i === 2 && <span className="mt-0.5 block text-[10px] opacity-80">After the training</span>}
          </li>
        );
      })}
    </ol>
  );
};

const BOOKING_STATUS: Record<StudentBooking['status'], { label: string; className: string; Icon: React.ElementType }> = {
  PAID: { label: 'Confirmed · Paid', className: 'bg-emerald-100 text-emerald-800 border-emerald-200', Icon: CheckCircle2 },
  RESERVED: { label: 'Seat reserved', className: 'bg-blue-50 text-[#0C5A91] border-blue-200', Icon: CheckCircle2 },
  PENDING_PAYMENT: { label: 'Payment pending', className: 'bg-amber-50 text-amber-800 border-amber-200', Icon: Hourglass },
  PAYMENT_FAILED: { label: 'Payment failed', className: 'bg-red-50 text-red-700 border-red-200', Icon: XCircle },
};

/** Where a learner is in a session, in plain words. */
function enrollmentProgress(e: ParticipantEnrollment, passMark: number): { label: string; tone: 'done' | 'wait' | 'bad' } {
  if (e.certificateNumber || e.completionStatus === 'APPROVED') return { label: 'Certificate issued', tone: 'done' };
  if (e.completionStatus === 'REJECTED') return { label: 'Not approved – contact the training desk', tone: 'bad' };
  if (e.completionStatus === 'SUBMITTED_FOR_APPROVAL') return { label: 'Passed · certificate being approved', tone: 'wait' };
  if (e.assessmentStatus === 'FAILED' || (typeof e.assessmentScore === 'number' && e.assessmentScore < passMark)) {
    return { label: 'Assessment not passed', tone: 'bad' };
  }
  if (e.completionStatus === 'ASSESSED') return { label: 'Assessment passed', tone: 'wait' };
  return { label: 'Attended · assessment pending', tone: 'wait' };
}

export const ParticipantPortal: React.FC<ParticipantPortalProps> = ({ currentUser, onNavigate, onLogout, onProfileUpdated, initialTab }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>(() => toTab(initialTab) || 'BOOKED');
  // The header's "My profile" link changes ?tab= while this page stays open.
  useEffect(() => {
    const next = toTab(initialTab);
    if (next) setTab(next);
  }, [initialTab]);
  const [profileUser, setProfileUser] = useState<User>(currentUser);
  useEffect(() => setProfileUser(currentUser), [currentUser]);
  const profileComplete = PROFILE_FIELDS.filter((key) => !!profileUser[key]).length;
  const [toast, setToast] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [bookings, setBookings] = useState<StudentBooking[]>([]);
  const [reloadKey, setReloadKey] = useState(0);

  const myEmail = currentUser.email.toLowerCase();
  const firstName = (currentUser.name || 'Learner').split(' ')[0];

  useEffect(() => {
    let mounted = true;
    setIsLoading(true);
    setLoadError(null);
    Promise.all([
      BackendApiService.getCertificates().catch(() => [] as Certificate[]),
      BackendApiService.getSessions().catch(() => [] as TrainingSession[]),
      BackendApiService.getMyTrainingBookings(),
    ])
      .then(([certs, sess, books]) => {
        if (!mounted) return;
        // The server already returns only this student's certificates (by email or account id).
        setCertificates(certs);
        setSessions(sess.filter((s) => s.enrollments.some((e) => e.participantEmail.toLowerCase() === myEmail)));
        setBookings(books);
      })
      .catch((e: any) => {
        if (mounted) setLoadError(e?.message || 'We could not load your trainings. Please try again.');
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [myEmail, reloadKey]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  };

  // Sessions split into upcoming (not finished) and completed (attended or beyond).
  const { upcomingSessions, completed } = useMemo(() => {
    const upcoming: Array<{ session: TrainingSession; enrollment: ParticipantEnrollment }> = [];
    const done: Array<{ session: TrainingSession; enrollment: ParticipantEnrollment }> = [];
    for (const session of sessions) {
      const enrollment = session.enrollments.find((e) => e.participantEmail.toLowerCase() === myEmail);
      if (!enrollment) continue;
      const finished = enrollment.completionStatus !== 'ENROLLED' || session.status === 'COMPLETED';
      (finished ? done : upcoming).push({ session, enrollment });
    }
    upcoming.sort((a, b) => new Date(a.session.startDate).getTime() - new Date(b.session.startDate).getTime());
    done.sort((a, b) => new Date(b.session.endDate || b.session.startDate).getTime() - new Date(a.session.endDate || a.session.startDate).getTime());
    return { upcomingSessions: upcoming, completed: done };
  }, [sessions, myEmail]);

  // Certificates issued outside a session we can see still count as completed courses.
  const certificatesWithoutSession = useMemo(() => {
    const linked = new Set(completed.map(({ enrollment }) => enrollment.certificateNumber).filter(Boolean));
    return certificates.filter((c) => !linked.has(c.certificateNumber));
  }, [certificates, completed]);

  const activeBookings = bookings.filter((b) => b.status !== 'PAYMENT_FAILED');
  // The certificate the training desk issued for a booking (same course), shown right on the booking.
  // Only on a paid booking: an unpaid or failed booking never shows a certificate, even if the
  // student holds one for the same course from another booking (that one is under Certificates).
  const certificateForBooking = (b: StudentBooking): Certificate | undefined =>
    b.status !== 'PAID' ? undefined : certificates.find(
      (c) => c.status === 'ISSUED' &&
        ((!!b.courseId && c.courseId === b.courseId) || c.courseTitle.trim().toLowerCase() === b.courseTitle.trim().toLowerCase())
    );
  const failedBookings = bookings.filter((b) => b.status === 'PAYMENT_FAILED');
  // A failed payment is shown up front, with "try again", unless the student has since booked the
  // same course again (paid, reserved or waiting for the bank). Older ones stay in the history list.
  const sameCourse = (a: StudentBooking, b: StudentBooking) =>
    (!!a.courseId && a.courseId === b.courseId) || a.courseTitle.trim().toLowerCase() === b.courseTitle.trim().toLowerCase();
  const retryBookings = failedBookings.filter(
    (f, i) =>
      !activeBookings.some((b) => sameCourse(b, f) && b.createdAt > f.createdAt) &&
      failedBookings.findIndex((other) => sameCourse(other, f)) === i
  );
  const pastFailedBookings = failedBookings.filter((b) => !retryBookings.includes(b));
  const validCertificates = certificates.filter((c) => c.status === 'ISSUED');
  const completedCount = completed.length + certificatesWithoutSession.length;

  const download = async (cert: Certificate) => {
    setDownloadingId(cert.id);
    try {
      const pdf = await PDFGeneratorService.generateCertificatePDF(cert);
      pdf.save(getCertificateFileName(cert));
      showToast('Certificate downloaded');
    } catch {
      showToast('Could not create the PDF. Please try again.');
    } finally {
      setDownloadingId(null);
    }
  };

  const share = async (cert: Certificate) => {
    const url = getCertificateVerifyUrl(cert.certificateNumber);
    try {
      if (navigator.share) {
        await navigator.share({ title: `${cert.courseTitle} – ESSOR certificate`, url });
      } else {
        await navigator.clipboard.writeText(url);
        showToast('Verification link copied');
      }
    } catch {
      /* The user closed the share sheet. */
    }
  };

  const TABS: { key: Tab; label: string; count: number; Icon: React.ElementType }[] = [
    { key: 'BOOKED', label: 'Booked', count: activeBookings.length + upcomingSessions.length, Icon: BookOpen },
    { key: 'COMPLETED', label: 'Completed', count: completedCount, Icon: CheckCircle2 },
    { key: 'CERTIFICATES', label: 'Certificates', count: validCertificates.length, Icon: Award },
    { key: 'PROFILE', label: 'Profile', count: Math.round((profileComplete / PROFILE_FIELDS.length) * 100), Icon: UserRound },
  ];

  if (isLoading) {
    return (
      <div className="flex min-h-[70vh] w-full items-center justify-center bg-[#F4F7FA] px-4">
        <div className="flex items-center gap-3 text-sm font-semibold text-[#012B53]">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading your trainings…
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#F4F7FA] pb-12">
      {toast && (
        <div role="status" className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-sm items-center gap-2 rounded-xl bg-[#012B53] p-3.5 text-sm font-semibold text-white shadow-2xl sm:inset-x-auto sm:right-6">
          <CheckCircle2 className="h-4 w-4 text-[#A4D65E]" /> {toast}
        </div>
      )}

      {/* Header */}
      <header className="bg-[#012B53]">
        <div className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-lg font-black" style={{ background: '#B7E56F', color: '#012B53' }}>
                {firstName.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-black uppercase tracking-[.16em]" style={{ color: '#A4D65E' }}>Student portal</p>
                <h1 className="truncate text-xl font-black sm:text-2xl" style={{ color: '#FFFFFF' }}>Hi, {firstName}</h1>
                <p className="truncate text-xs" style={{ color: '#CFE3F3' }}>{currentUser.email}</p>
              </div>
            </div>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-white/25 px-3 text-xs font-bold hover:bg-white/10 ${FOCUS}`}
                style={{ color: '#FFFFFF' }}
              >
                <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Sign out</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto -mt-12 max-w-5xl space-y-4 px-4 sm:px-6">
        {/* Summary tiles double as tabs */}
        <nav className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3" role="tablist" aria-label="My trainings">
          {TABS.map(({ key, label, count, Icon }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(key)}
                className={`rounded-2xl border p-3 text-left shadow-sm transition-all sm:p-4 ${FOCUS} ${
                  active ? 'border-[#3E7D25] bg-white ring-2 ring-[#3E7D25]/40' : 'border-slate-200 bg-white hover:border-[#0C5A91]'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-[#3E7D25]' : 'text-slate-400'}`} aria-hidden="true" />
                <span className="mt-1 block text-2xl font-black tabular-nums text-[#012B53] sm:text-3xl">{count}{key === 'PROFILE' ? '%' : ''}</span>
                <span className={`block text-xs font-bold sm:text-sm ${active ? 'text-[#012B53]' : 'text-slate-500'}`}>{label}</span>
              </button>
            );
          })}
        </nav>

        {loadError && (
          <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-start gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {loadError}</span>
            <button type="button" onClick={() => setReloadKey((k) => k + 1)} className={SECONDARY}>
              <RefreshCw className="h-4 w-4" /> Try again
            </button>
          </div>
        )}

        {/* BOOKED */}
        {tab === 'BOOKED' && (
          <section aria-label="Booked trainings" className="space-y-3">
            {upcomingSessions.map(({ session }) => (
              <article key={session.id} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-black uppercase tracking-wider text-[#2E6B1F]">Scheduled batch</p>
                    <h2 className="mt-0.5 text-base font-black text-[#012B53] sm:text-lg">{session.courseTitle}</h2>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Enrolled
                  </span>
                </div>
                <ul className="mt-3 grid gap-1.5 text-sm text-slate-700 sm:grid-cols-2">
                  <li className="flex items-center gap-2"><Calendar className="h-4 w-4 shrink-0 text-[#0C5A91]" /> {formatDate(session.startDate)}{session.endDate && session.endDate !== session.startDate ? ` – ${formatDate(session.endDate)}` : ''}</li>
                  <li className="flex items-center gap-2"><GraduationCap className="h-4 w-4 shrink-0 text-[#0C5A91]" /> Trainer: {session.trainerName}</li>
                  {session.venueOrLink && (
                    <li className="flex items-start gap-2 sm:col-span-2 break-all">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0C5A91]" />
                      {/^https?:\/\//.test(session.venueOrLink) ? (
                        <a href={session.venueOrLink} target="_blank" rel="noopener noreferrer" className="font-bold text-[#0C5A91] underline">Join online session</a>
                      ) : (
                        session.venueOrLink
                      )}
                    </li>
                  )}
                </ul>
              </article>
            ))}

            {retryBookings.map((b) => (
              <article key={b.id} role="alert" className="rounded-2xl border-2 border-red-200 bg-red-50 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] font-bold text-red-800/70">{b.registrationNumber}</p>
                    <h2 className="mt-0.5 text-base font-black text-[#012B53] sm:text-lg">{b.courseTitle}</h2>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-white px-2.5 py-1 text-xs font-bold text-red-700">
                    <XCircle className="h-3.5 w-3.5" /> Payment failed
                  </span>
                </div>
                <p className="mt-3 text-sm font-black text-red-900">Your payment failed. Your seat is not booked.</p>
                <p className="mt-1 text-xs leading-relaxed text-red-900/90">
                  You will not get the class link or a certificate for this booking. Please try booking again.
                  If money left your account, your bank returns it automatically (usually within 5–7 working days).
                  {b.transactionId ? <> Payment reference: <span className="font-mono font-bold">{b.transactionId}</span>.</> : null}
                </p>
                <button type="button" onClick={() => onNavigate('/training')} className={`mt-3 ${PRIMARY}`}>
                  Try booking again <ArrowRight className="h-4 w-4" />
                </button>
              </article>
            ))}

            {activeBookings.map((b) => {
              const bookingCert = certificateForBooking(b);
              const status = bookingCert
                ? { label: 'Certificate issued', className: 'bg-emerald-100 text-emerald-800 border-emerald-200', Icon: BadgeCheck }
                : BOOKING_STATUS[b.status] || BOOKING_STATUS.RESERVED;
              return (
                <article key={b.id} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 font-mono text-[11px] font-bold text-slate-500">{b.registrationNumber}<CopyButton text={b.registrationNumber} label="Copy registration ID" className="!min-h-7 !px-2 !text-[11px]" /></p>
                      <h2 className="mt-0.5 text-base font-black text-[#012B53] sm:text-lg">{b.courseTitle}</h2>
                    </div>
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold ${status.className}`}>
                      <status.Icon className="h-3.5 w-3.5" /> {status.label}
                    </span>
                  </div>
                  <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-700">
                    {b.trainingDate && <li className="flex items-center gap-1.5"><Calendar className="h-4 w-4 text-[#0C5A91]" /> {b.trainingDate}</li>}
                    {b.duration && <li className="flex items-center gap-1.5"><Clock3 className="h-4 w-4 text-[#0C5A91]" /> {b.duration}</li>}
                    {b.amountLabel && <li className="flex items-center gap-1.5"><CreditCard className="h-4 w-4 text-[#0C5A91]" /> {b.amountLabel}{b.status === 'PAID' ? ' paid' : ''}</li>}
                  </ul>
                  <p className="mt-2 text-xs text-slate-500">
                    Booked on {formatDate(b.createdAt)}
                    {b.transactionId ? ` · PayU ref ${b.transactionId}` : ''}
                    {b.status === 'PAID' || b.status === 'RESERVED'
                      ? b.emailStatus === 'SENT' ? ' · Confirmation emailed' : ''
                      : ''}
                  </p>
                  {(b.status === 'PAID' || b.status === 'RESERVED') && (
                    <BookingSteps paid={b.status === 'PAID'} certified={!!bookingCert} trainingDate={b.trainingDate} />
                  )}
                  {b.status === 'PENDING_PAYMENT' && (
                    <div className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                      <strong className="block text-sm">Payment not completed yet · Seat not booked</strong>
                      We have not received a payment confirmation for this booking, so there is no class link or certificate for it. If you closed the payment page, book again. If money was taken, it is confirmed automatically or refunded by your bank.
                      <button type="button" onClick={() => onNavigate('/training')} className={`mt-2 flex ${PRIMARY}`}>
                        Book again <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                  {bookingCert ? (
                    <div className="mt-3 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5">
                      <p className="flex items-center gap-1.5 text-sm font-black text-emerald-900">
                        <BadgeCheck className="h-4 w-4" /> Your certificate is ready
                      </p>
                      <p className="mt-1 text-xs text-emerald-900/80">
                        Certificate no. <span className="font-mono font-bold">{bookingCert.certificateNumber}</span> · issued {formatDate(bookingCert.issueDate)}
                      </p>
                      <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                        <button type="button" onClick={() => download(bookingCert)} disabled={downloadingId === bookingCert.id} className={PRIMARY}>
                          {downloadingId === bookingCert.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Download certificate PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate(`/verify-certificate?cert=${encodeURIComponent(bookingCert.certificateNumber)}`)}
                          className={SECONDARY}
                        >
                          Verify online
                        </button>
                      </div>
                    </div>
                  ) : b.status === 'PAID' && b.liveClass?.joinUrl ? (
                    <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 p-3.5">
                      <p className="flex items-center gap-1.5 text-sm font-black text-[#012B53]">
                        <Video className="h-4 w-4 text-[#0C5A91]" /> Online class on Zoom
                      </p>
                      <ul className="mt-1.5 space-y-0.5 text-xs text-slate-700">
                        {b.liveClass.classTime && <li><strong>When:</strong> {b.liveClass.classTime}</li>}
                        {b.liveClass.meetingId && <li><strong>Meeting ID:</strong> {b.liveClass.meetingId}</li>}
                        {b.liveClass.passcode && <li><strong>Passcode:</strong> {b.liveClass.passcode}</li>}
                        {b.liveClass.notes && <li>{b.liveClass.notes}</li>}
                      </ul>
                      <a
                        href={b.liveClass.joinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2.5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0C5A91] px-4 text-sm font-bold text-white hover:bg-[#012B53]"
                      >
                        <Video className="h-4 w-4" /> Join Zoom class
                      </a>
                      <p className="mt-2 text-[11px] text-slate-500">Join 10 minutes early with your full name as the display name.</p>
                    </div>
                  ) : (b.status === 'PAID' || b.status === 'RESERVED') && (
                    <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                      {b.status === 'PAID'
                        ? 'Your Zoom class link will appear here and be emailed to you before the class.'
                        : 'Your seat is reserved. The Zoom link is shared once the fee is paid.'}{' '}
                      After the training, the ESSOR training desk approves your certificate. It then appears here and under <strong>Certificates</strong>, ready to download.
                    </p>
                  )}
                </article>
              );
            })}

            {activeBookings.length === 0 && upcomingSessions.length === 0 && retryBookings.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <BookOpen className="mx-auto h-10 w-10 text-slate-300" />
                <h2 className="mt-3 text-base font-black text-[#012B53]">No bookings yet</h2>
                <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                  Courses you book with <strong>{currentUser.email}</strong> show up here.
                </p>
                <button type="button" onClick={() => onNavigate('/training')} className={`mt-4 ${PRIMARY}`}>
                  Browse courses <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {pastFailedBookings.length > 0 && (
              <details className="rounded-2xl border border-slate-200 bg-white p-4 text-sm">
                <summary className="cursor-pointer font-bold text-slate-600">
                  Earlier unsuccessful payments ({pastFailedBookings.length})
                </summary>
                <ul className="mt-3 divide-y divide-slate-100">
                  {pastFailedBookings.map((b) => (
                    <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <span className="min-w-0">
                        <span className="block font-bold text-[#012B53]">{b.courseTitle}</span>
                        <span className="text-xs text-slate-500">{formatDate(b.createdAt)}{b.transactionId ? ` · ${b.transactionId}` : ''}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700">
                        <XCircle className="h-3.5 w-3.5" /> Not paid
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
        )}

        {/* COMPLETED */}
        {tab === 'COMPLETED' && (
          <section aria-label="Completed trainings" className="space-y-3">
            {completed.map(({ session, enrollment }) => {
              const progress = enrollmentProgress(enrollment, session.passingAssessmentScore || 70);
              const cert = certificates.find((c) => c.certificateNumber === enrollment.certificateNumber);
              return (
                <article key={session.id} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">{formatDate(session.startDate)} · {session.trainerName}</p>
                      <h2 className="mt-0.5 text-base font-black text-[#012B53] sm:text-lg">{session.courseTitle}</h2>
                    </div>
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold ${
                      progress.tone === 'done' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : progress.tone === 'bad' ? 'border-red-200 bg-red-50 text-red-700' : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}>
                      {progress.tone === 'done' ? <BadgeCheck className="h-3.5 w-3.5" /> : progress.tone === 'bad' ? <XCircle className="h-3.5 w-3.5" /> : <Hourglass className="h-3.5 w-3.5" />}
                      {progress.label}
                    </span>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-sm sm:grid-cols-3">
                    <div><dt className="text-xs text-slate-500">Attendance</dt><dd className="font-bold">{enrollment.attendance === 'PRESENT' ? 'Present' : enrollment.attendance || '—'}</dd></div>
                    <div><dt className="text-xs text-slate-500">Assessment score</dt><dd className="font-bold">{typeof enrollment.assessmentScore === 'number' ? `${enrollment.assessmentScore}%` : 'Pending'}</dd></div>
                    <div><dt className="text-xs text-slate-500">Pass mark</dt><dd className="font-bold">{session.passingAssessmentScore || 70}%</dd></div>
                  </dl>
                  {cert && cert.status === 'ISSUED' && (
                    <button type="button" onClick={() => download(cert)} disabled={downloadingId === cert.id} className={`mt-3 w-full sm:w-auto ${PRIMARY}`}>
                      {downloadingId === cert.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Download certificate
                    </button>
                  )}
                </article>
              );
            })}

            {certificatesWithoutSession.map((cert) => (
              <article key={cert.id} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">Completed {formatDate(cert.completionDate)}</p>
                    <h2 className="mt-0.5 text-base font-black text-[#012B53] sm:text-lg">{cert.courseTitle}</h2>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">
                    <BadgeCheck className="h-3.5 w-3.5" /> Certificate issued
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  {cert.durationHours} training hours{cert.gradeScore ? ` · Score ${cert.gradeScore}%` : ''}
                </p>
              </article>
            ))}

            {completedCount === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-slate-300" />
                <h2 className="mt-3 text-base font-black text-[#012B53]">No completed trainings yet</h2>
                <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                  After you attend a batch and take the assessment, your result and progress show here.
                </p>
              </div>
            )}
          </section>
        )}

        {/* CERTIFICATES */}
        {tab === 'CERTIFICATES' && (
          <section aria-label="My certificates" className="space-y-3">
            {certificates.map((cert) => {
              const valid = cert.status === 'ISSUED';
              return (
                <article key={cert.id} className={`overflow-hidden rounded-2xl border bg-white ${valid ? 'border-slate-200' : 'border-red-200'}`}>
                  <div className="flex items-start gap-3 bg-gradient-to-r from-[#012B53] to-[#0C5A91] p-4 sm:p-5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: '#B7E56F' }}>
                      <Award className="h-6 w-6" style={{ color: '#012B53' }} />
                    </span>
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-bold" style={{ color: '#CFE3F3' }}>{cert.certificateNumber}</p>
                      <h2 className="text-base font-black sm:text-lg" style={{ color: '#FFFFFF' }}>{cert.courseTitle}</h2>
                      <p className="mt-0.5 text-xs" style={{ color: valid ? '#B7E56F' : '#FCA5A5' }}>
                        {valid ? 'Valid · QR-verifiable' : cert.status === 'REISSUED' ? 'Replaced by a newer certificate' : 'Revoked'}
                      </p>
                    </div>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 p-4 text-sm sm:grid-cols-4 sm:p-5">
                    <div><dt className="text-xs text-slate-500">Issued</dt><dd className="font-bold">{formatDate(cert.issueDate)}</dd></div>
                    <div><dt className="text-xs text-slate-500">Completed</dt><dd className="font-bold">{formatDate(cert.completionDate)}</dd></div>
                    <div><dt className="text-xs text-slate-500">Training hours</dt><dd className="font-bold">{cert.durationHours}</dd></div>
                    <div><dt className="text-xs text-slate-500">Score</dt><dd className="font-bold">{cert.gradeScore ? `${cert.gradeScore}%` : '—'}</dd></div>
                  </dl>
                  {valid && (
                    <div className="grid gap-2 border-t border-slate-100 p-4 sm:flex sm:flex-wrap sm:p-5">
                      <button type="button" onClick={() => download(cert)} disabled={downloadingId === cert.id} className={PRIMARY}>
                        {downloadingId === cert.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                        {downloadingId === cert.id ? 'Preparing PDF…' : 'Download PDF'}
                      </button>
                      <button type="button" onClick={() => onNavigate(`/verify-certificate?cert=${encodeURIComponent(cert.certificateNumber)}`)} className={SECONDARY}>
                        <BadgeCheck className="h-4 w-4" /> View verification
                      </button>
                      <button type="button" onClick={() => share(cert)} className={SECONDARY}>
                        <Share2 className="h-4 w-4" /> Share
                      </button>
                    </div>
                  )}
                </article>
              );
            })}

            {certificates.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <Award className="mx-auto h-10 w-10 text-slate-300" />
                <h2 className="mt-3 text-base font-black text-[#012B53]">No certificates yet</h2>
                <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                  Your QR-verifiable certificate appears here after your payment is successful, you complete the training, and the ESSOR training desk approves it.
                </p>
              </div>
            )}
          </section>
        )}

        {tab === 'PROFILE' && (
          <ProfileForm
            user={profileUser}
            onSaved={(updated) => {
              setProfileUser(updated);
              onProfileUpdated?.(updated);
              showToast('Profile saved');
            }}
          />
        )}

        <div className="flex flex-col items-center gap-1 pt-4 text-center text-xs text-slate-500">
          <p>Questions about a booking or certificate?</p>
          <a href="mailto:training@essorcompliance.com" className="font-bold text-[#0C5A91] underline">training@essorcompliance.com</a>
        </div>
      </div>
    </div>
  );
};
