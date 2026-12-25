import React, { useEffect, useState } from 'react';
import { Award, Check, CheckCircle, Copy, Download, Loader2, ShieldCheck, X, Zap } from 'lucide-react';
import { Certificate, TrainingCourse } from '../../types';
import { BackendApiService } from '../../services/api';
import { PDFGeneratorService, getCertificateFileName } from '../../services/pdfGenerator';

interface InstantCertificateModalProps {
  onClose: () => void;
  /** Called after a certificate is issued, so the list behind the modal can reload. */
  onIssued: (certificate: Certificate) => void;
  onNavigateToVerify?: (certNumber: string) => void;
}

const OTHER_COURSE = '__other__';
/** Local date as YYYY-MM-DD (not UTC, so it is right in India after midnight). */
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => ymd(new Date());
/** Training is completed 3 days before the certificate date (the verify page shows it the same way). */
const COMPLETION_DAYS_BEFORE = 3;
const daysBefore = (value: string, days: number) => {
  const [y, m, d] = value.split('-').map(Number);
  return ymd(new Date(y, m - 1, d - days));
};
const niceDate = (value: string) => {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
};

/**
 * Instant certificate: the admin types a name and picks a course; the certificate is issued
 * on the server (real ECS-CERT number, QR-verifiable) and the PDF downloads straight away.
 */
export const InstantCertificateModal: React.FC<InstantCertificateModalProps> = ({ onClose, onIssued, onNavigateToVerify }) => {
  const [courses, setCourses] = useState<TrainingCourse[]>([]);
  const [name, setName] = useState('');
  const [courseId, setCourseId] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [certDate, setCertDate] = useState(today());
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ certificate: Certificate; alreadyIssued: boolean; emailStatus?: string } | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  /** Private download link for the learner (works without an account), e.g. to send on WhatsApp. */
  const downloadLink = (c: Certificate) =>
    `${window.location.origin}/verify-certificate?cert=${encodeURIComponent(c.certificateNumber)}&key=${encodeURIComponent(c.verificationToken)}`;
  const copyLink = async (c: Certificate) => {
    try {
      await navigator.clipboard.writeText(downloadLink(c));
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2500);
    } catch {
      window.prompt('Copy this download link for the learner:', downloadLink(c));
    }
  };

  useEffect(() => {
    BackendApiService.getCourses()
      .then((list) => setCourses([...list].sort((a, b) => a.title.localeCompare(b.title))))
      .catch(() => setCourses([]));
  }, []);

  const download = async (certificate: Certificate) => {
    const pdf = await PDFGeneratorService.generateCertificatePDF(certificate);
    pdf.save(getCertificateFileName(certificate));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) return setError("Enter the learner's full name.");
    if (!courseId) return setError('Pick a course.');
    if (courseId === OTHER_COURSE && customTitle.trim().length < 3) return setError('Type the training name.');
    setBusy(true);
    try {
      const res = await BackendApiService.issueInstantCertificate({
        participantName: name.trim(),
        participantEmail: email.trim() || undefined,
        organizationName: company.trim() || undefined,
        courseId: courseId === OTHER_COURSE ? undefined : courseId,
        courseTitle: courseId === OTHER_COURSE ? customTitle.trim() : undefined,
        issueDate: certDate || undefined,
        completionDate: certDate ? daysBefore(certDate, COMPLETION_DAYS_BEFORE) : undefined
      });
      setResult(res);
      onIssued(res.certificate);
      try {
        await download(res.certificate);
      } catch {
        setError('The certificate was issued, but the PDF could not be created here. Use the Download button.');
      }
    } catch (err: any) {
      setError(err?.message || 'Could not issue the certificate. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const startAnother = () => {
    setResult(null);
    setLinkCopied(false);
    setName('');
    setEmail('');
    setCompany('');
    setError('');
  };

  const field = 'w-full px-3 py-2.5 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40';
  const mailNote = (status?: string) =>
    !status ? '' : status === 'SENT' ? 'A copy was emailed to the learner.' : 'The email could not be sent now; it is queued in the lead pipeline.';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-white rounded-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto border border-neutral-200 shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Instant certificate"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
          <div className="flex items-center gap-2">
            <span className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#ECFDF5' }}>
              <Zap className="w-5 h-5 text-emerald-600" />
            </span>
            <div>
              <h3 className="text-base font-bold text-[#142B3A]">Instant certificate</h3>
              <p className="text-[11px] text-neutral-500">Name + course → certificate PDF in one click</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-neutral-400 hover:text-neutral-700" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        {result ? (
          <div className="p-6 space-y-4 text-sm">
            <div className="flex items-start gap-3 p-4 rounded-xl border border-emerald-200" style={{ background: '#ECFDF5' }}>
              <CheckCircle className="w-6 h-6 text-emerald-600 shrink-0" />
              <div>
                <div className="font-bold text-emerald-900">
                  {result.alreadyIssued ? 'Already issued earlier' : 'Certificate issued'}
                </div>
                <div className="font-mono font-bold text-[#142B3A] mt-1">{result.certificate.certificateNumber}</div>
                <div className="text-xs text-neutral-600 mt-1">
                  {result.certificate.participantName} · {result.certificate.courseTitle}
                </div>
                {result.alreadyIssued && (
                  <div className="text-xs text-neutral-600 mt-1">This learner already had a certificate for this course, so no new one was made.</div>
                )}
                {mailNote(result.emailStatus) && <div className="text-xs text-neutral-600 mt-1">{mailNote(result.emailStatus)}</div>}
              </div>
            </div>
            <p className="text-xs text-neutral-600">
              The learner can download this certificate without an account: {result.certificate.participantEmail
                ? 'the email has a private download link.'
                : 'send them the download link (e.g. on WhatsApp).'}
            </p>
            {error && <p className="text-xs text-rose-600">{error}</p>}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => download(result.certificate).catch(() => setError('Could not create the PDF.'))}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-white text-xs font-bold rounded-lg"
                style={{ background: '#142B3A' }}
              >
                <Download className="w-4 h-4" /> Download PDF again
              </button>
              {result.certificate.verificationToken && result.certificate.verificationToken.length >= 20 && (
                <button
                  onClick={() => copyLink(result.certificate)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-white text-xs font-bold rounded-lg"
                  style={{ background: 'linear-gradient(90deg,#047857,#059669)' }}
                >
                  {linkCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {linkCopied ? 'Link copied' : 'Copy download link for learner'}
                </button>
              )}
              {onNavigateToVerify && (
                <button
                  onClick={() => onNavigateToVerify(result.certificate.certificateNumber)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-neutral-100 text-neutral-700 text-xs font-bold rounded-lg hover:bg-neutral-200"
                >
                  <ShieldCheck className="w-4 h-4" /> Open verify page
                </button>
              )}
              <button
                onClick={startAnother}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-neutral-300 text-neutral-700 text-xs font-bold rounded-lg hover:bg-neutral-50"
              >
                <Award className="w-4 h-4" /> Issue another
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="p-6 space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-neutral-700 mb-1">Learner's full name *</label>
              <input className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder="As it should appear on the certificate" maxLength={120} autoFocus />
            </div>
            <div>
              <label className="block font-semibold text-neutral-700 mb-1">Course *</label>
              <select className={field} value={courseId} onChange={(e) => setCourseId(e.target.value)}>
                <option value="">Select a course…</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
                <option value={OTHER_COURSE}>Other training (type the name)</option>
              </select>
            </div>
            {courseId === OTHER_COURSE && (
              <div>
                <label className="block font-semibold text-neutral-700 mb-1">Training name *</label>
                <input className={field} value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} placeholder="e.g. In-house Food Hygiene Workshop" maxLength={200} />
              </div>
            )}
            <div>
              <label htmlFor="instant-cert-date" className="block font-semibold text-neutral-700 mb-1">Certificate date (issue date)</label>
              <input id="instant-cert-date" type="date" className={field} value={certDate} min="2015-01-01" max={today()} onChange={(e) => setCertDate(e.target.value)} />
              {certDate && (
                <p className="mt-1 text-xs text-neutral-500">
                  Completion date will show as <strong className="text-neutral-700">{niceDate(daysBefore(certDate, COMPLETION_DAYS_BEFORE))}</strong>.
                  {certDate < today() && (
                    <span className="ml-1 inline-flex rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-800">Back-dated</span>
                  )}
                </p>
              )}
            </div>
            <details className="rounded-lg border border-neutral-200 p-3">
              <summary className="cursor-pointer font-semibold text-neutral-700">Optional: email and company</summary>
              <div className="mt-3 space-y-3">
                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">Learner's email</label>
                  <input type="email" className={field} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="If given, the certificate is emailed too" maxLength={254} />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">Company / organisation</label>
                  <input className={field} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Printed under the name" maxLength={160} />
                </div>
              </div>
            </details>
            {error && <p className="text-xs text-rose-600 font-semibold">{error}</p>}
            <div className="pt-2 flex justify-end gap-3 border-t border-neutral-200">
              <button type="button" onClick={onClose} className="px-4 py-2.5 border rounded-lg font-semibold text-neutral-600 hover:bg-neutral-50">
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-white font-bold rounded-lg disabled:opacity-60"
                style={{ background: 'linear-gradient(90deg,#047857,#059669)' }}
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                {busy ? 'Issuing…' : 'Generate certificate'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
