import React, { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle, Clock, IndianRupee, Inbox, Loader2, RefreshCw, Users, Zap } from 'lucide-react';
import { AdminTrainingBooking, Enquiry } from '../../types';
import { BackendApiService } from '../../services/api';

interface TrainingHomeProps {
  enquiries: Enquiry[];
  onNavigateToSection: (section: string) => void;
  onInstantCertificate?: () => void;
  canSeeEnquiries: boolean;
}

/**
 * Training-first home: the numbers the training team needs today and the one job that piles up
 * (paid students still waiting for their certificate), with a one-click Issue button.
 */
export const TrainingHome: React.FC<TrainingHomeProps> = ({ enquiries, onNavigateToSection, onInstantCertificate, canSeeEnquiries }) => {
  const [bookings, setBookings] = useState<AdminTrainingBooking[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [busyRef, setBusyRef] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setLoadError('');
    setRefreshing(true);
    try {
      const res = await BackendApiService.getAdminTrainingBookings();
      setBookings(res.bookings);
    } catch (err: any) {
      setLoadError(err?.message || 'Could not load bookings.');
      setBookings([]);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const stats = useMemo(() => {
    const list = bookings || [];
    const paid = list.filter((b) => b.status === 'PAID');
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    return {
      paid: paid.length,
      paidThisMonth: paid.filter((b) => new Date(b.createdAt) >= monthStart).length,
      waiting: paid.filter((b) => !b.certificateNumber),
      certified: paid.filter((b) => b.certificateNumber).length,
      unpaid: list.filter((b) => b.status !== 'PAID').length
    };
  }, [bookings]);
  const newEnquiries = enquiries.filter((e) => e.status === 'NEW').length;

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 4000);
  };

  const issue = async (booking: AdminTrainingBooking) => {
    if (!window.confirm(`Issue the certificate for ${booking.studentName} (${booking.courseTitle})? They will be emailed a download link.`)) return;
    setBusyRef(booking.registrationNumber);
    try {
      const res = await BackendApiService.issueBookingCertificate(booking.registrationNumber);
      showToast(`Certificate ${res.certificate.certificateNumber} issued to ${booking.studentName}.`);
      await load();
    } catch (err: any) {
      showToast(err?.message || 'Could not issue the certificate.');
    } finally {
      setBusyRef(null);
    }
  };

  const tile = (icon: React.ReactNode, value: React.ReactNode, label: string, sub: string, onClick?: () => void, highlight = false) => (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={`text-left p-4 rounded-xl border shadow-xs transition-colors ${onClick ? 'cursor-pointer hover:border-emerald-400' : 'cursor-default'} ${
        highlight ? 'border-amber-300 bg-amber-50' : 'border-neutral-200 bg-white'
      }`}
    >
      <div className="flex items-center justify-between text-neutral-500">
        <span className="text-[11px] font-bold uppercase tracking-wider">{label}</span>
        {icon}
      </div>
      <div className="mt-1 text-3xl font-extrabold text-[#142B3A] tabular-nums">{bookings === null ? '…' : value}</div>
      <div className="text-[11px] text-neutral-500">{sub}</div>
    </button>
  );

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-lg bg-[#142B3A] text-white text-xs font-semibold shadow-xl flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-300" />
          <span>{toast}</span>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {tile(<Users className="w-4 h-4 text-[#0C5A91]" />, stats.paid, 'Paid students', `${stats.paidThisMonth} this month`, () => onNavigateToSection('TRAINING_DESK'))}
        {tile(<Clock className="w-4 h-4 text-amber-600" />, stats.waiting.length, 'Waiting for certificate', 'Paid, no certificate yet', () => onNavigateToSection('TRAINING_DESK'), stats.waiting.length > 0)}
        {tile(<Award className="w-4 h-4 text-emerald-600" />, stats.certified, 'Certified', 'Certificates issued', () => onNavigateToSection('CERTIFICATES'))}
        {canSeeEnquiries
          ? tile(<Inbox className="w-4 h-4 text-[#0C5A91]" />, newEnquiries, 'New enquiries', `${enquiries.length} in total`, () => onNavigateToSection('ENQUIRIES'))
          : tile(<IndianRupee className="w-4 h-4 text-[#0C5A91]" />, stats.unpaid, 'Not paid yet', 'Reserved / pending', () => onNavigateToSection('TRAINING_DESK'))}
      </div>

      <div className="bg-white rounded-xl border border-neutral-200 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-neutral-100">
          <div>
            <h2 className="text-sm font-extrabold text-[#142B3A]">Students waiting for a certificate</h2>
            <p className="text-[11px] text-neutral-500">Paid students whose certificate is not issued yet. Issue it after the class.</p>
          </div>
          <div className="flex items-center gap-2">
            {onInstantCertificate && (
              <button
                type="button"
                onClick={onInstantCertificate}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white rounded-lg"
                style={{ background: 'linear-gradient(90deg,#047857,#059669)' }}
              >
                <Zap className="w-3.5 h-3.5" /> Instant certificate
              </button>
            )}
            <button
              type="button"
              onClick={load}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-neutral-600 border border-neutral-200 rounded-lg hover:bg-neutral-50 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} /> {refreshing ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>
        </div>
        {bookings === null ? (
          <div className="p-6 text-center text-xs text-neutral-400"><Loader2 className="w-4 h-4 animate-spin inline" /> Loading…</div>
        ) : loadError ? (
          <div className="p-6 text-center text-xs text-rose-600">{loadError}</div>
        ) : stats.waiting.length === 0 ? (
          <div className="p-6 text-center text-xs text-neutral-500">
            <CheckCircle className="w-5 h-5 text-emerald-500 inline mr-1" /> All paid students have their certificate.
          </div>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {stats.waiting.slice(0, 8).map((b) => (
              <li key={b.registrationNumber} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#142B3A]">{b.studentName}</div>
                  <div className="text-[11px] text-neutral-500 truncate">
                    {b.courseTitle}{b.trainingDate ? ` · ${b.trainingDate}` : ''} · {b.studentEmail}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => issue(b)}
                  disabled={busyRef === b.registrationNumber}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white rounded-lg disabled:opacity-60"
                  style={{ background: '#0C5A91' }}
                >
                  {busyRef === b.registrationNumber ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Award className="w-3.5 h-3.5" />}
                  Issue certificate
                </button>
              </li>
            ))}
            {stats.waiting.length > 8 && (
              <li className="px-5 py-3 text-center">
                <button type="button" onClick={() => onNavigateToSection('TRAINING_DESK')} className="text-xs font-bold text-[#0C5A91] hover:underline">
                  See all {stats.waiting.length} in Students &amp; Bookings →
                </button>
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
};
