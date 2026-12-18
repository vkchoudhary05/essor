import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  Loader2,
  Mail,
  RefreshCw,
  Search,
  Send,
  Users,
  Video,
  Wallet
} from 'lucide-react';
import { BackendApiService } from '../../services/api';
import { PDFGeneratorService, getCertificateFileName } from '../../services/pdfGenerator';
import { AdminTrainingBooking, Certificate, LiveClassInfo, TrainingCourse } from '../../types';

interface AdminTrainingDeskProps {
  courses: TrainingCourse[];
}

type StatusFilter = 'PAID' | 'RESERVED' | 'ALL';

const EMPTY_CLASS: LiveClassInfo = { joinUrl: '', meetingId: '', passcode: '', classTime: '', notes: '' };

const STATUS_STYLE: Record<AdminTrainingBooking['status'], { label: string; className: string }> = {
  PAID: { label: 'Paid', className: 'bg-emerald-100 text-emerald-800' },
  RESERVED: { label: 'Reserved · unpaid', className: 'bg-amber-100 text-amber-800' },
  PENDING_PAYMENT: { label: 'Payment pending', className: 'bg-slate-100 text-slate-700' },
  PAYMENT_FAILED: { label: 'Payment failed', className: 'bg-red-100 text-red-700' }
};

/**
 * Simple online-training desk: paid students per course, the course's Zoom class,
 * and one-click (or bulk) certificate issuing.
 */
export const AdminTrainingDesk: React.FC<AdminTrainingDeskProps> = ({ courses }) => {
  const [bookings, setBookings] = useState<AdminTrainingBooking[]>([]);
  const [liveClasses, setLiveClasses] = useState<Record<string, LiveClassInfo>>({});
  const [certificates, setCertificates] = useState<Record<string, Certificate>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [courseFilter, setCourseFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('PAID');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busyRef, setBusyRef] = useState<string | null>(null);
  const [bulkProgress, setBulkProgress] = useState<{ done: number; total: number } | null>(null);

  const [classForm, setClassForm] = useState<LiveClassInfo>(EMPTY_CLASS);
  const [savingClass, setSavingClass] = useState(false);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 4500);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [desk, certs] = await Promise.all([
        BackendApiService.getAdminTrainingBookings(),
        BackendApiService.getCertificates().catch(() => [] as Certificate[])
      ]);
      setBookings(desk.bookings);
      setLiveClasses(desk.liveClasses);
      setCertificates(Object.fromEntries(certs.map((c) => [c.id, c])));
    } catch (err: any) {
      setError(err?.message || 'Could not load bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Load the selected course's Zoom class into the form
  useEffect(() => {
    setClassForm(courseFilter !== 'ALL' && liveClasses[courseFilter] ? { ...EMPTY_CLASS, ...liveClasses[courseFilter] } : EMPTY_CLASS);
  }, [courseFilter, liveClasses]);

  const bookedCourseIds = useMemo(() => new Set(bookings.map((b) => b.courseId).filter(Boolean) as string[]), [bookings]);
  const courseOptions = useMemo(
    () =>
      [...courses]
        .sort((a, b) => Number(bookedCourseIds.has(b.id)) - Number(bookedCourseIds.has(a.id)) || a.displayOrder - b.displayOrder),
    [courses, bookedCourseIds]
  );

  const visible = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return bookings.filter((b) => {
      if (courseFilter !== 'ALL' && b.courseId !== courseFilter) return false;
      if (statusFilter === 'PAID' && b.status !== 'PAID') return false;
      if (statusFilter === 'RESERVED' && b.status !== 'RESERVED') return false;
      if (!words.length) return true;
      const haystack = `${b.studentName} ${b.studentEmail} ${b.studentPhone || ''} ${b.registrationNumber} ${b.courseTitle}`.toLowerCase();
      return words.every((w) => haystack.includes(w));
    });
  }, [bookings, courseFilter, statusFilter, query]);

  const eligible = visible.filter((b) => b.status === 'PAID' && !b.certificateNumber);
  const selectedEligible = eligible.filter((b) => selected.has(b.registrationNumber));
  const stats = useMemo(() => {
    const scope = courseFilter === 'ALL' ? bookings : bookings.filter((b) => b.courseId === courseFilter);
    return {
      paid: scope.filter((b) => b.status === 'PAID').length,
      reserved: scope.filter((b) => b.status === 'RESERVED').length,
      certified: scope.filter((b) => b.certificateNumber).length
    };
  }, [bookings, courseFilter]);

  const toggle = (ref: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(ref)) next.delete(ref);
      else next.add(ref);
      return next;
    });

  const allEligibleSelected = eligible.length > 0 && eligible.every((b) => selected.has(b.registrationNumber));
  const toggleAll = () =>
    setSelected(allEligibleSelected ? new Set() : new Set(eligible.map((b) => b.registrationNumber)));

  const mailNote = (status?: string) =>
    status === 'SENT' ? 'Email sent to student.' : status === 'QUEUED_NO_SMTP' ? 'Email queued (SMTP not set up yet).' : status === 'FAILED' ? 'Email could not be sent.' : '';

  const issueOne = async (booking: AdminTrainingBooking) => {
    setBusyRef(booking.registrationNumber);
    try {
      const result = await BackendApiService.issueBookingCertificate(booking.registrationNumber);
      showToast(
        result.alreadyIssued
          ? `${booking.studentName} already has certificate ${result.certificate.certificateNumber}.`
          : `Certificate ${result.certificate.certificateNumber} issued to ${booking.studentName}. ${mailNote(result.emailStatus)}`
      );
      await load();
    } catch (err: any) {
      showToast(err?.message || 'Could not issue the certificate.');
    } finally {
      setBusyRef(null);
    }
  };

  const issueSelected = async () => {
    const list = selectedEligible;
    if (!list.length) return;
    if (!window.confirm(`Issue certificates to ${list.length} student${list.length === 1 ? '' : 's'}? Each student will be emailed.`)) return;
    setBulkProgress({ done: 0, total: list.length });
    let ok = 0;
    for (const booking of list) {
      try {
        await BackendApiService.issueBookingCertificate(booking.registrationNumber);
        ok += 1;
      } catch {
        /* reported in the summary */
      }
      setBulkProgress({ done: ok, total: list.length });
    }
    setBulkProgress(null);
    setSelected(new Set());
    showToast(`${ok} of ${list.length} certificates issued.`);
    await load();
  };

  const markPaid = async (booking: AdminTrainingBooking) => {
    if (!window.confirm(`Confirm that ${booking.studentName} has paid ${booking.amountLabel || 'the fee'} (cash / bank transfer / UPI)?`)) return;
    setBusyRef(booking.registrationNumber);
    try {
      await BackendApiService.markTrainingBookingPaid(booking.registrationNumber);
      showToast(`${booking.studentName} marked as paid. Confirmation email sent.`);
      await load();
    } catch (err: any) {
      showToast(err?.message || 'Could not update the booking.');
    } finally {
      setBusyRef(null);
    }
  };

  const download = async (certificateId?: string) => {
    const cert = certificateId ? certificates[certificateId] : undefined;
    if (!cert) return showToast('Certificate not found. Refresh and try again.');
    try {
      const pdf = await PDFGeneratorService.generateCertificatePDF(cert);
      pdf.save(getCertificateFileName(cert));
    } catch (err: any) {
      showToast(err?.message ? `Could not create the PDF: ${err.message}` : 'Could not create the PDF. Please try again.');
    }
  };

  const saveClass = async (notify: boolean) => {
    if (courseFilter === 'ALL') return;
    const paidCount = bookings.filter((b) => b.courseId === courseFilter && b.status === 'PAID').length;
    if (notify && !window.confirm(`Save and email the Zoom details to ${paidCount} paid student${paidCount === 1 ? '' : 's'}?`)) return;
    setSavingClass(true);
    try {
      const result = await BackendApiService.saveCourseLiveClass(courseFilter, { ...classForm, notify });
      setLiveClasses((prev) => ({ ...prev, [courseFilter]: result.liveClass }));
      showToast(
        notify
          ? `Zoom class saved. Sent: ${result.emailed}${result.queued ? `, queued (no SMTP): ${result.queued}` : ''}${result.failed ? `, failed: ${result.failed}` : ''}.`
          : 'Zoom class saved. New paid students will get it automatically.'
      );
    } catch (err: any) {
      showToast(err?.message || 'Could not save the Zoom class.');
    } finally {
      setSavingClass(false);
    }
  };

  const selectedCourse = courses.find((c) => c.id === courseFilter);
  const input = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0C5A91] focus:outline-none focus:ring-2 focus:ring-[#0C5A91]/20';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-[#012B53]">Students &amp; Bookings</h1>
          <p className="text-sm text-slate-500">Paid students, Zoom class links and certificates in one place.</p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-[#012B53] hover:bg-slate-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* How it works */}
      <ol className="grid gap-2 sm:grid-cols-3">
        {[
          ['1', 'Student pays', 'Confirmation email goes out from the training mailbox automatically.'],
          ['2', 'Add the Zoom link', 'Pick the course below, paste the Zoom details and email paid students.'],
          ['3', 'Issue certificates', 'After the class, tick the students and press “Issue certificates”.']
        ].map(([n, title, text]) => (
          <li key={n} className="flex gap-3 rounded-xl border border-slate-200 bg-white p-3">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#012B53] text-xs font-black text-white">{n}</span>
            <span>
              <span className="block text-sm font-bold text-[#012B53]">{title}</span>
              <span className="block text-xs text-slate-500">{text}</span>
            </span>
          </li>
        ))}
      </ol>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-[1.4fr_auto_1fr]">
        <label className="block text-xs font-bold text-slate-600">
          Course
          <select className={`${input} mt-1`} value={courseFilter} onChange={(e) => { setCourseFilter(e.target.value); setSelected(new Set()); }}>
            <option value="ALL">All courses</option>
            {courseOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
                {c.trainingDate ? ` · ${c.trainingDate}` : ''}
                {bookedCourseIds.has(c.id) ? ` (${bookings.filter((b) => b.courseId === c.id && b.status === 'PAID').length} paid)` : ''}
              </option>
            ))}
          </select>
        </label>
        <div className="text-xs font-bold text-slate-600">
          Show
          <div className="mt-1 flex rounded-lg border border-slate-300 bg-slate-50 p-0.5">
            {(['PAID', 'RESERVED', 'ALL'] as StatusFilter[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`rounded-md px-3 py-1.5 text-xs font-bold ${statusFilter === s ? 'bg-[#012B53] text-white' : 'text-slate-600'}`}
              >
                {s === 'PAID' ? `Paid (${stats.paid})` : s === 'RESERVED' ? `Unpaid (${stats.reserved})` : 'All'}
              </button>
            ))}
          </div>
        </div>
        <label className="block text-xs font-bold text-slate-600">
          Search
          <span className="relative mt-1 block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input className={`${input} pl-9`} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, email, phone or ESTR-…" />
          </span>
        </label>
      </div>

      {/* Zoom class for the selected course */}
      {courseFilter === 'ALL' ? (
        <div className="flex items-center gap-3 rounded-2xl border border-dashed border-[#0C5A91]/40 bg-blue-50/50 p-4 text-sm text-[#0C5A91]">
          <Video className="h-5 w-5 shrink-0" /> Choose a course above to add or change its Zoom class link.
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm font-black text-[#012B53]">
              <Video className="h-4 w-4 text-[#0C5A91]" /> Zoom class · {selectedCourse?.title}
            </p>
            {liveClasses[courseFilter] ? (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">Link saved</span>
            ) : (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">No link yet</span>
            )}
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <label className="block text-xs font-bold text-slate-600 md:col-span-2">
              Zoom join link *
              <input className={`${input} mt-1`} value={classForm.joinUrl} onChange={(e) => setClassForm({ ...classForm, joinUrl: e.target.value })} placeholder="https://us06web.zoom.us/j/..." />
            </label>
            <label className="block text-xs font-bold text-slate-600">
              Meeting ID
              <input className={`${input} mt-1`} value={classForm.meetingId || ''} onChange={(e) => setClassForm({ ...classForm, meetingId: e.target.value })} placeholder="812 3456 7890" />
            </label>
            <label className="block text-xs font-bold text-slate-600">
              Passcode
              <input className={`${input} mt-1`} value={classForm.passcode || ''} onChange={(e) => setClassForm({ ...classForm, passcode: e.target.value })} placeholder="ESSOR1" />
            </label>
            <label className="block text-xs font-bold text-slate-600">
              Date &amp; time
              <input className={`${input} mt-1`} value={classForm.classTime || ''} onChange={(e) => setClassForm({ ...classForm, classTime: e.target.value })} placeholder={selectedCourse?.trainingDate ? `${selectedCourse.trainingDate} · 10:00 AM – 1:00 PM IST` : 'Mon 14 Dec · 10:00 AM IST'} />
            </label>
            <label className="block text-xs font-bold text-slate-600">
              Note for students (optional)
              <input className={`${input} mt-1`} value={classForm.notes || ''} onChange={(e) => setClassForm({ ...classForm, notes: e.target.value })} placeholder="Keep a notebook ready; camera on during the assessment." />
            </label>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={savingClass || !classForm.joinUrl.trim()}
              onClick={() => saveClass(false)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-[#012B53] hover:bg-slate-50 disabled:opacity-50"
            >
              Save link
            </button>
            <button
              type="button"
              disabled={savingClass || !classForm.joinUrl.trim()}
              onClick={() => saveClass(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#012B53] px-4 py-2 text-sm font-bold text-white hover:bg-[#0C5A91] disabled:opacity-50"
            >
              {savingClass ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Save &amp; email {stats.paid} paid student{stats.paid === 1 ? '' : 's'}
            </button>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            The link is shown only to paid students (in their portal and emails), never on the public website.
          </p>
        </div>
      )}

      {/* Bulk bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#012B53] px-4 py-3">
        <p className="flex items-center gap-4 text-sm font-semibold" style={{ color: '#FFFFFF' }}>
          <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4" /> {stats.paid} paid</span>
          <span className="inline-flex items-center gap-1.5"><Award className="h-4 w-4" /> {stats.certified} certified</span>
          <span className="inline-flex items-center gap-1.5"><Wallet className="h-4 w-4" /> {stats.reserved} unpaid</span>
        </p>
        <button
          type="button"
          disabled={!selectedEligible.length || !!bulkProgress}
          onClick={issueSelected}
          className="inline-flex items-center gap-2 rounded-lg bg-[#75B72B] px-4 py-2 text-sm font-black text-[#012B53] hover:bg-[#A4D65E] disabled:opacity-50"
        >
          {bulkProgress ? <Loader2 className="h-4 w-4 animate-spin" /> : <Award className="h-4 w-4" />}
          {bulkProgress ? `Issuing ${bulkProgress.done}/${bulkProgress.total}…` : `Issue certificates (${selectedEligible.length})`}
        </button>
      </div>

      {error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {/* Student list */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <p className="flex items-center gap-2 p-6 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading bookings…</p>
        ) : visible.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No bookings match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-slate-50 text-left text-[11px] font-black uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-10 px-3 py-3">
                    <input type="checkbox" aria-label="Select all eligible" checked={allEligibleSelected} onChange={toggleAll} disabled={!eligible.length} />
                  </th>
                  <th className="px-3 py-3">Student</th>
                  <th className="px-3 py-3">Course</th>
                  <th className="px-3 py-3">Payment</th>
                  <th className="px-3 py-3">Certificate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((b) => {
                  const canIssue = b.status === 'PAID' && !b.certificateNumber;
                  const busy = busyRef === b.registrationNumber;
                  return (
                    <tr key={b.id} className="align-top hover:bg-slate-50/60">
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          aria-label={`Select ${b.studentName}`}
                          disabled={!canIssue}
                          checked={selected.has(b.registrationNumber)}
                          onChange={() => toggle(b.registrationNumber)}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-bold text-[#012B53]">{b.studentName}</p>
                        <p className="text-xs text-slate-500">{b.studentEmail}</p>
                        {b.studentPhone && <p className="text-xs text-slate-500">{b.studentPhone}</p>}
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-semibold text-slate-800">{b.courseTitle}</p>
                        <p className="text-xs text-slate-500">
                          {[b.trainingDate, b.duration].filter(Boolean).join(' · ')}
                        </p>
                        <p className="font-mono text-[11px] text-slate-400">{b.registrationNumber}</p>
                      </td>
                      <td className="px-3 py-3">
                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLE[b.status].className}`}>
                          {STATUS_STYLE[b.status].label}
                        </span>
                        <p className="mt-1 text-xs text-slate-600">{b.amountLabel}</p>
                        {b.status === 'RESERVED' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => markPaid(b)}
                            className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-[11px] font-bold text-[#012B53] hover:bg-white disabled:opacity-50"
                          >
                            <Wallet className="h-3 w-3" /> Mark as paid
                          </button>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        {b.certificateNumber ? (
                          <div>
                            <p className="flex items-center gap-1 text-xs font-bold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" /> {b.certificateNumber}
                            </p>
                            <button
                              type="button"
                              onClick={() => download(b.certificateId)}
                              className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-[11px] font-bold text-[#012B53] hover:bg-white"
                            >
                              <Download className="h-3 w-3" /> PDF
                            </button>
                          </div>
                        ) : canIssue ? (
                          <button
                            type="button"
                            disabled={busy || !!bulkProgress}
                            onClick={() => issueOne(b)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#012B53] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0C5A91] disabled:opacity-50"
                          >
                            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Award className="h-3.5 w-3.5" />}
                            Issue certificate
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">After payment</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="flex items-center gap-1.5 text-xs text-slate-500">
        <Mail className="h-3.5 w-3.5" /> Students are emailed from the training mailbox when they pay, when you send the Zoom link and when their certificate is issued.
      </p>

      {toast && (
        <div role="status" className="fixed bottom-5 left-1/2 z-50 max-w-md -translate-x-1/2 rounded-xl bg-[#012B53] px-4 py-3 text-sm font-semibold shadow-2xl" style={{ color: '#FFFFFF' }}>
          {toast}
        </div>
      )}
    </div>
  );
};

export default AdminTrainingDesk;
