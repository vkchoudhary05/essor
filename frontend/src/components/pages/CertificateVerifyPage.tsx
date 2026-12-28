import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import {
  AlertCircle,
  AlertTriangle,
  BadgeCheck,
  Building2,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  Copy,
  Download,
  GraduationCap,
  Hash,
  Loader2,
  Mail,
  Printer,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  XCircle,
} from 'lucide-react';
import { BackendApiService } from '../../services/api';
import { PDFGeneratorService, getCertificateFileName, getCertificateVerifyUrl } from '../../services/pdfGenerator';
import { Certificate } from '../../types';
import { CERTIFICATE_LEAD_AUDITOR } from '../../data/certificateSignature';
import logoImg from '../../assets/images/ECS Compliance Solutions Logo-web.png';

interface CertificateVerifyPageProps {
  initialCertNumber?: string;
  /** Private key from the certificate email link: lets the holder download without signing in. */
  downloadKey?: string;
  onNavigate: (path: string) => void;
}

type Outcome = 'VERIFIED' | 'REVOKED' | 'SUPERSEDED' | 'NOT_FOUND' | 'ERROR' | 'SAMPLE';

const SAMPLE = 'ECS/2026/TR-1022';
const isSampleNumber = (value: string) => value.trim().toUpperCase() === SAMPLE;

/** Demonstration record for the sample number shown on the site. It is never looked up in the registry. */
const SAMPLE_CERTIFICATE: Certificate = {
  id: 'sample', certificateNumber: SAMPLE, verificationToken: '', participantId: '', participantEmail: '',
  participantName: 'Swati Kulkarni (sample)', courseTitle: 'Industry-Oriented Traceability & Product Recall',
  courseId: '', sessionId: '', completionDate: '2026-11-05', issueDate: '2026-11-05', durationHours: 16,
  issuedByName: 'Vivek', issuedByRole: 'Head - Training Academy', status: 'ISSUED',
  verificationCount: 0, createdAt: '2026-11-05', updatedAt: '2026-11-05',
};
const SUPPORT_EMAIL = 'training@essorcompliance.com';
const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const BLUE_BUTTON = `min-h-12 px-5 rounded-xl bg-[#012B53] hover:bg-[#0C5A91] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 ${FOCUS}`;
const GHOST_BUTTON = `min-h-12 px-4 rounded-xl border border-neutral-300 bg-white text-[#012B53] text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-neutral-50 transition-colors ${FOCUS}`;
const WRAP = 'mx-auto max-w-5xl px-3 sm:px-6';
/** Body class that lets the print stylesheet swap the site for the verification report. */
const PRINT_BODY_CLASS = 'has-verify-report';

const formatDate = (date?: string | Date) =>
  date ? new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }) : undefined;

/** Training is completed 3 days before the certificate is issued. */
const completionBeforeIssue = (issueDate?: string | Date) => {
  if (!issueDate) return undefined;
  const d = new Date(issueDate);
  if (Number.isNaN(d.getTime())) return undefined;
  d.setDate(d.getDate() - 3);
  return d;
};

const formatTimestamp = (date: Date) =>
  date.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true, timeZoneName: 'short' });

const makeReportId = (number: string, at: Date) => {
  let hash = 0;
  for (const ch of `${number}|${at.getTime()}`) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return `VR-${at.getFullYear()}${String(at.getMonth() + 1).padStart(2, '0')}${String(at.getDate()).padStart(2, '0')}-${hash.toString(36).toUpperCase().padStart(6, '0').slice(0, 6)}`;
};

interface OutcomeStyle {
  banner: string;
  border: string;
  icon: React.ElementType;
  label: string;
  title: string;
  text: string;
  /** Solid colour used by the print report (gradients do not print reliably). */
  print: string;
  printTint: string;
}

const OUTCOME_STYLE: Record<Outcome, OutcomeStyle> = {
  VERIFIED: {
    banner: 'bg-gradient-to-r from-emerald-700 to-[#2E6B1F]',
    border: 'border-emerald-600',
    icon: ShieldCheck,
    label: 'VERIFIED',
    title: 'Genuine certificate — authentic and valid',
    text: 'It was issued by ESSOR Compliance Solutions and matches the record in our official certificate registry.',
    print: '#1F7A3A',
    printTint: '#EAF6EE',
  },
  REVOKED: {
    banner: 'bg-gradient-to-r from-red-700 to-red-600',
    border: 'border-red-600',
    icon: XCircle,
    label: 'REVOKED',
    title: 'This certificate has been revoked',
    text: 'The record exists in our registry but is no longer valid. It must not be accepted as proof of training.',
    print: '#B42318',
    printTint: '#FDECEA',
  },
  SUPERSEDED: {
    banner: 'bg-gradient-to-r from-amber-600 to-amber-500',
    border: 'border-amber-500',
    icon: AlertTriangle,
    label: 'SUPERSEDED',
    title: 'This certificate was replaced by a newer one',
    text: 'A corrected certificate has been issued. Ask the holder for the latest certificate number and verify that instead.',
    print: '#B54708',
    printTint: '#FEF4E6',
  },
  NOT_FOUND: {
    banner: 'bg-gradient-to-r from-slate-700 to-slate-600',
    border: 'border-slate-400',
    icon: ShieldAlert,
    label: 'NOT FOUND',
    title: 'No certificate matches this number',
    text: 'Check the number exactly as printed, including slashes and dashes. If it still does not match, the document may not be genuine.',
    print: '#344054',
    printTint: '#F2F4F7',
  },
  SAMPLE: {
    banner: 'bg-gradient-to-r from-[#0C5A91] to-[#012B53]',
    border: 'border-[#0C5A91]',
    icon: BadgeCheck,
    label: 'SAMPLE',
    title: 'Sample certificate — demonstration only',
    text: 'This number shows what a verification result looks like. It is not issued to a real person. Enter the number printed on a real certificate to check it.',
    print: '#0C5A91',
    printTint: '#EAF2F9',
  },
  ERROR: {
    banner: 'bg-gradient-to-r from-slate-700 to-slate-600',
    border: 'border-slate-400',
    icon: AlertCircle,
    label: 'UNAVAILABLE',
    title: 'We could not reach the registry',
    text: 'Please check your connection and try again in a moment.',
    print: '#344054',
    printTint: '#F2F4F7',
  },
};

export const CertificateVerifyPage: React.FC<CertificateVerifyPageProps> = ({ initialCertNumber = '', downloadKey, onNavigate }) => {
  const [query, setQuery] = useState(initialCertNumber);
  const [checkedNumber, setCheckedNumber] = useState('');
  const [cert, setCert] = useState<Certificate | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [downloading, setDownloading] = useState(false);
  /** The full record, only when the signed-in user is this certificate's holder (enables the PDF download). */
  const [ownCert, setOwnCert] = useState<Certificate | null>(null);
  const [downloadError, setDownloadError] = useState(false);
  /** The private link from the certificate email did not match (wrong, old or revoked). */
  const [keyRejected, setKeyRejected] = useState(false);
  const viaPrivateLink = !!downloadKey && !!ownCert;
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const fromQr = !!initialCertNumber;

  const search = async (value: string) => {
    const number = value.trim();
    if (!number || verifying) return;

    setQuery(number);
    setCheckedNumber(number);
    setVerifying(true);
    setCert(null);
    setOutcome(null);
    setDownloadError(false);
    setCopied(false);
    setOwnCert(null);

    if (isSampleNumber(number)) {
      // The public sample is a demo: show it as such instead of asking the live registry.
      setCert(SAMPLE_CERTIFICATE);
      setOutcome('SAMPLE');
      setCheckedAt(new Date());
      setVerifying(false);
      return;
    }

    try {
      const response = await BackendApiService.verifyCertificate(number);
      const found = response.certificate || null;
      setCert(found);
      if (!found) setOutcome('NOT_FOUND');
      else if (found.status === 'REVOKED') setOutcome('REVOKED');
      else if (found.status === 'REISSUED') setOutcome('SUPERSEDED');
      else setOutcome(response.valid === false ? 'REVOKED' : 'VERIFIED');
    } catch (error) {
      // The API helper throws the server's message; a 404 says "Certificate not found".
      const message = error instanceof Error ? error.message : '';
      setOutcome(/not found/i.test(message) ? 'NOT_FOUND' : 'ERROR');
    } finally {
      setCheckedAt(new Date());
      setVerifying(false);
    }
  };

  useEffect(() => {
    if (initialCertNumber) search(initialCertNumber);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCertNumber]);

  // QR code pointing at this certificate's verification page (shown on screen and in the printout)
  useEffect(() => {
    let cancelled = false;
    setQrDataUrl('');
    if (!cert) return;
    QRCode.toDataURL(getCertificateVerifyUrl(cert.certificateNumber), { margin: 1, width: 240, color: { dark: '#012B53', light: '#FFFFFF' } })
      .then((url) => { if (!cancelled) setQrDataUrl(url); })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [cert]);

  // Public visitors (e.g. a QR scan) only see that the certificate is genuine. The PDF download is
  // offered only when the signed-in user is the holder: their certificate list comes from the
  // server, which returns a student's own certificates only.
  // The certificate email carries a private link (?cert=…&key=…): it unlocks the download for the
  // holder without an account. The key is checked on the server.
  useEffect(() => {
    let cancelled = false;
    setKeyRejected(false);
    if (outcome !== 'VERIFIED' || !cert || !downloadKey) return;
    BackendApiService.getCertificateWithKey(cert.certificateNumber, downloadKey)
      .then((full) => { if (!cancelled) setOwnCert(full); })
      .catch(() => { if (!cancelled) setKeyRejected(true); });
    return () => { cancelled = true; };
  }, [outcome, cert, downloadKey]);

  useEffect(() => {
    let cancelled = false;
    if (outcome !== 'VERIFIED' || !cert || downloadKey || !BackendApiService.getToken()) return;
    BackendApiService.getCertificates()
      .then((mine) => {
        const match = mine.find((c) => c.certificateNumber.toUpperCase() === cert.certificateNumber.toUpperCase());
        if (!cancelled && match) setOwnCert(match);
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [outcome, cert]);

  // While a result is on screen, printing (button or Ctrl+P) outputs the verification report only.
  const hasReport = !verifying && !!outcome && outcome !== 'ERROR' && outcome !== 'SAMPLE';
  useEffect(() => {
    if (!hasReport) return;
    document.body.classList.add(PRINT_BODY_CLASS);
    return () => document.body.classList.remove(PRINT_BODY_CLASS);
  }, [hasReport]);

  const download = async () => {
    if (!ownCert) return;
    setDownloading(true);
    setDownloadError(false);
    try {
      const pdf = await PDFGeneratorService.generateCertificatePDF(ownCert);
      pdf.save(getCertificateFileName(ownCert));
    } catch (error) {
      console.error('Failed to generate PDF', error);
      setDownloadError(true);
    } finally {
      setDownloading(false);
    }
  };

  const copyLink = async () => {
    if (!cert) return;
    try {
      await navigator.clipboard.writeText(getCertificateVerifyUrl(cert.certificateNumber));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const printReport = () => {
    // Make sure the QR image has loaded before the print dialog snapshots the page.
    window.setTimeout(() => window.print(), qrDataUrl || !cert ? 0 : 400);
  };

  const style = outcome ? OUTCOME_STYLE[outcome] : null;
  const StatusIcon = style?.icon ?? ShieldCheck;
  const verificationId = cert?.verificationToken ? cert.verificationToken.slice(0, 12).toUpperCase() : undefined;
  const statusText = outcome === 'SAMPLE' ? 'Sample (demonstration)' : cert ? (cert.status === 'ISSUED' ? 'Active' : cert.status === 'REISSUED' ? 'Superseded' : 'Revoked') : 'No record';
  const signatory = cert?.issuedByName ? `${cert.issuedByName}${cert.issuedByRole ? `, ${cert.issuedByRole}` : ''}` : undefined;

  const details: [string, string | undefined][] = cert
    ? [
        ['Certificate number', cert.certificateNumber],
        ['Programme', cert.courseTitle],
        ['Organisation', cert.organizationName],
        ['Training hours', cert.durationHours ? `${cert.durationHours} hours` : undefined],
        ['Completion date', formatDate(completionBeforeIssue(cert.issueDate) || cert.completionDate)],
        ['Issue date', formatDate(cert.issueDate)],
        ['Assessment result', cert.gradeScore ? `${cert.gradeScore}% · Pass` : undefined],
        ['Trainer', `${CERTIFICATE_LEAD_AUDITOR} (Lead Auditor)`],
        ['Authorised signatory', signatory],
        ['Replaces certificate', cert.reissuedFromCertNumber],
      ]
    : [];

  const keyFacts = cert
    ? [
        { Icon: Hash, label: 'Certificate no.', value: cert.certificateNumber, mono: true },
        { Icon: CalendarDays, label: 'Issued on', value: formatDate(cert.issueDate) },
        { Icon: Clock3, label: 'Training hours', value: cert.durationHours ? `${cert.durationHours} hrs` : undefined },
      ].filter((fact) => fact.value)
    : [];

  return (
    <main className="min-h-screen bg-[#F4F7FA] pb-12 text-[#012B53]">
      <nav aria-label="Breadcrumb" className="border-b border-neutral-200 bg-white">
        <div className={`${WRAP} flex items-center gap-2 py-3 text-sm text-neutral-500`}>
          <button type="button" onClick={() => onNavigate('/')} className={`hover:text-[#012B53] ${FOCUS}`}>Home</button>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          <span aria-current="page" className="font-bold text-neutral-900">Certificate verification</span>
        </div>
      </nav>

      {/* Registry hero */}
      <header className="relative overflow-hidden bg-[#012B53]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: 'repeating-linear-gradient(135deg, #FFFFFF 0 1px, transparent 1px 14px)' }}
        />
        <div className={`${WRAP} relative flex flex-col gap-5 py-7 sm:flex-row sm:items-center sm:justify-between sm:py-9`}>
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl shadow-lg" style={{ background: '#B7E56F' }}>
              <BadgeCheck className="h-8 w-8" style={{ color: '#012B53' }} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.2em]" style={{ color: '#B7E56F' }}>Official certificate registry</p>
              {/* Inline colours stop global CSS from hiding text on the dark header */}
              <h1 className="text-2xl font-black tracking-tight sm:text-3xl" style={{ color: '#FFFFFF' }}>Verify an ESSOR certificate</h1>
              <p className="mt-1 text-sm" style={{ color: '#CFE3F3' }}>
                Instant, live check for employers, auditors and certification bodies.
              </p>
            </div>
          </div>
          <ul className="flex flex-wrap gap-2 text-xs font-bold sm:max-w-[16rem] sm:justify-end">
            {['Live registry', 'QR-linked', 'Tamper check'].map((chip) => (
              <li key={chip} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1" style={{ background: 'rgba(255,255,255,0.1)', color: '#E6F1FA' }}>
                <Check className="h-3.5 w-3.5" style={{ color: '#B7E56F' }} aria-hidden="true" /> {chip}
              </li>
            ))}
          </ul>
        </div>
      </header>

      <div className={`${WRAP} -mt-4 space-y-4 sm:-mt-5`}>
        {/* Lookup form (shown first until a result exists) */}
        {!outcome && !verifying && renderLookupForm()}

        {/* Verification result */}
        <section aria-live="polite" aria-busy={verifying} className="relative">
          {verifying && (
            <div className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
              <Loader2 className="h-6 w-6 animate-spin text-[#0C5A91]" />
              <div>
                <p className="font-black">Checking the registry…</p>
                <p className="break-all text-sm text-neutral-500">Certificate {checkedNumber}</p>
              </div>
            </div>
          )}

          {!verifying && style && outcome && (
            <article className={`overflow-hidden rounded-2xl border-2 bg-white shadow-md ${style.border}`}>
              <div className={`${style.banner} px-4 py-5 sm:px-7`}>
                <div className="flex items-start gap-4">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/15 ring-4 ring-white/25">
                    <StatusIcon className="h-8 w-8" style={{ color: '#FFFFFF' }} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-0.5 text-xs font-black tracking-[0.2em]" style={{ color: '#FFFFFF' }}>
                      {style.label}
                    </p>
                    <h2 className="mt-1.5 text-lg font-black sm:text-2xl" style={{ color: '#FFFFFF' }}>{style.title}</h2>
                    <p className="mt-1 text-sm" style={{ color: 'rgba(255,255,255,0.9)' }}>{style.text}</p>
                  </div>
                </div>
              </div>

              {/* Verification receipt */}
              <div className="grid gap-x-6 gap-y-1 border-b border-neutral-100 bg-neutral-50 px-4 py-3 text-xs text-neutral-600 sm:grid-cols-3 sm:px-7">
                <p>Checked: <strong className="text-neutral-800">{checkedAt ? formatTimestamp(checkedAt) : '-'}</strong></p>
                <p className="break-all">Number checked: <strong className="font-mono text-neutral-800">{checkedNumber}</strong></p>
                <p className="inline-flex items-center gap-1">
                  {fromQr ? <><QrCode className="h-3.5 w-3.5" aria-hidden="true" /> Opened from certificate QR code</> : 'Source: manual lookup'}
                </p>
              </div>

              {cert && (
                <>
                  <div className="grid gap-6 px-4 py-6 sm:px-7 md:grid-cols-[1.5fr_1fr]">
                    <div className="min-w-0">
                      <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-500">
                        <UserRound className="h-3.5 w-3.5" aria-hidden="true" /> Awarded to
                      </p>
                      <p className="mt-0.5 break-words text-2xl font-black sm:text-3xl">{cert.participantName}</p>
                      <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-neutral-600">
                        <GraduationCap className="h-4 w-4 text-[#4C8E20]" aria-hidden="true" /> for successfully completing
                      </p>
                      <p className="mt-0.5 break-words text-lg font-black text-[#0C5A91]">{cert.courseTitle}</p>

                      {keyFacts.length > 0 && (
                        <div className="mt-4 grid gap-2 sm:grid-cols-3">
                          {keyFacts.map(({ Icon, label, value, mono }) => (
                            <div key={label} className="min-w-0 rounded-xl border border-neutral-200 bg-[#F8FAFC] px-3 py-2.5">
                              <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                                <Icon className="h-3 w-3" aria-hidden="true" /> {label}
                              </p>
                              <p className={`mt-0.5 break-all text-sm font-black ${mono ? 'font-mono' : ''}`}>{value}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {outcome === 'REVOKED' && cert.revocationReason && (
                        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                          <strong>Reason for revocation:</strong> {cert.revocationReason}
                        </p>
                      )}

                      <dl className="mt-5 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                        {details.filter(([, value]) => value).map(([label, value]) => (
                          <div key={label} className="min-w-0 border-l-2 border-[#A4D65E] pl-3">
                            <dt className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">{label}</dt>
                            <dd className="mt-0.5 break-words text-sm font-bold">{value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>

                    {/* Issuer block */}
                    <aside className="h-fit rounded-xl border border-neutral-200 bg-[#F8FAFC] p-4">
                      <div className="flex items-start gap-3">
                        {qrDataUrl ? (
                          <img src={qrDataUrl} alt="QR code linking to this verification record" className="h-24 w-24 shrink-0 rounded-lg border border-neutral-200 bg-white p-1" />
                        ) : (
                          <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-white">
                            <QrCode className="h-8 w-8 text-neutral-300" aria-hidden="true" />
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Issued by</p>
                          <p className="mt-1 flex items-center gap-1.5 font-black leading-tight">
                            <Building2 className="h-4 w-4 shrink-0 text-[#0C5A91]" aria-hidden="true" /> ESSOR Compliance Solutions
                          </p>
                          <p className="mt-1 text-[11px] leading-snug text-neutral-500">Scan to re-open this live record.</p>
                        </div>
                      </div>
                      <ul className="mt-4 space-y-2 text-sm">
                        <li className="flex justify-between gap-3">
                          <span className="text-neutral-500">Credential type</span>
                          <span className="text-right font-bold">Training certificate</span>
                        </li>
                        <li className="flex justify-between gap-3">
                          <span className="text-neutral-500">Status</span>
                          <span className={`font-black ${outcome === 'VERIFIED' ? 'text-emerald-700' : outcome === 'REVOKED' ? 'text-red-700' : outcome === 'SAMPLE' ? 'text-[#0C5A91]' : 'text-amber-700'}`}>
                            {statusText}
                          </span>
                        </li>
                        {verificationId && (
                          <li className="flex justify-between gap-3">
                            <span className="text-neutral-500">Verification ID</span>
                            <span className="font-mono text-xs font-bold">{verificationId}</span>
                          </li>
                        )}
                        {typeof cert.verificationCount === 'number' && cert.verificationCount > 0 && (
                          <li className="flex justify-between gap-3">
                            <span className="text-neutral-500">Times verified</span>
                            <span className="font-bold tabular-nums">{cert.verificationCount}</span>
                          </li>
                        )}
                      </ul>
                      <a
                        href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Certificate verification ${cert.certificateNumber}`)}`}
                        className={`mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#0C5A91] hover:underline ${FOCUS}`}
                      >
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" /> Contact the issuer
                      </a>
                    </aside>
                  </div>

                  {outcome !== 'SAMPLE' && (<div className="flex flex-col gap-2 border-t border-neutral-100 bg-neutral-50/60 px-4 py-4 sm:flex-row sm:flex-wrap sm:px-7">
                    {outcome === 'VERIFIED' && ownCert && (
                      <button type="button" onClick={download} disabled={downloading} className={BLUE_BUTTON}>
                        {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                        {downloading ? 'Preparing PDF…' : 'Download certificate PDF'}
                      </button>
                    )}
                    <button type="button" onClick={printReport} className={ownCert ? GHOST_BUTTON : BLUE_BUTTON}>
                      <Printer className="h-4 w-4" /> Print verification report
                    </button>
                    <button type="button" onClick={copyLink} className={GHOST_BUTTON}>
                      {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
                      {copied ? 'Link copied' : 'Copy verification link'}
                    </button>
                    {viaPrivateLink && (
                      <p className="w-full text-xs text-neutral-500">
                        Opened from your certificate email: no sign-in needed. Keep that email to download again any time.
                      </p>
                    )}
                    {keyRejected && (
                      <p role="alert" className="w-full text-xs text-amber-800">
                        This download link is not valid any more. The certificate is still genuine; please use the latest certificate email, or contact ESSOR.
                      </p>
                    )}
                    {outcome === 'VERIFIED' && !ownCert && !downloadKey && (
                      <p className="w-full text-xs text-neutral-500">
                        Certificate holder?{' '}
                        <button type="button" onClick={() => onNavigate('/login')} className={`font-bold text-[#0C5A91] underline ${FOCUS}`}>
                          Sign in
                        </button>{' '}
                        to download your certificate PDF. Anyone else can print this verification report as proof.
                      </p>
                    )}
                    {downloadError && <p role="alert" className="w-full text-sm text-red-700">Could not create the PDF. Please try again.</p>}
                  </div>)}
                </>
              )}

              {!cert && (
                <div className="flex flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                  <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Certificate verification ${checkedNumber}`)}`} className={`inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#0C5A91] underline ${FOCUS}`}>
                    <Mail className="h-4 w-4" /> Report or ask about this certificate: {SUPPORT_EMAIL}
                  </a>
                  {outcome === 'NOT_FOUND' && (
                    <button type="button" onClick={printReport} className={GHOST_BUTTON}>
                      <Printer className="h-4 w-4" /> Print result
                    </button>
                  )}
                </div>
              )}
            </article>
          )}
        </section>

        {(outcome || verifying) && renderLookupForm()}

        {/* How verification works */}
        <section className="grid gap-3 sm:grid-cols-3">
          {[
            { Icon: QrCode, title: 'Scan or enter', text: 'Every ESSOR certificate carries a unique number and a QR code that opens this page.' },
            { Icon: ShieldCheck, title: 'Live registry check', text: 'Results come straight from our certificate registry, not from the document itself.' },
            { Icon: AlertTriangle, title: 'Spot tampering', text: `If the name, course or dates differ from the printed copy, do not accept it. Tell us at ${SUPPORT_EMAIL}.` },
          ].map(({ Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-neutral-200 bg-white p-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF7E3]">
                <Icon className="h-5 w-5 text-[#2E6B1F]" aria-hidden="true" />
              </span>
              <p className="mt-2 text-sm font-black">{title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-neutral-600">{text}</p>
            </div>
          ))}
        </section>
      </div>

      {hasReport && style && outcome && checkedAt &&
        createPortal(
          <VerificationReport
            outcome={outcome}
            style={style}
            cert={cert}
            checkedNumber={checkedNumber}
            checkedAt={checkedAt}
            fromQr={fromQr}
            qrDataUrl={qrDataUrl}
            details={details}
            statusText={statusText}
            verificationId={verificationId}
          />,
          document.body,
        )}
    </main>
  );

  // Plain render function (not a component) so the input keeps focus while typing.
  function renderLookupForm() {
    return (
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-base font-black">{outcome ? 'Verify another certificate' : 'Enter the certificate number'}</h2>
        <p className="mt-0.5 text-sm text-neutral-600">
          Scan the QR code on the certificate, or type the number exactly as it is printed.
        </p>
        <form className="mt-3" onSubmit={(e) => { e.preventDefault(); search(query); }}>
          <label htmlFor="certificate-number" className="sr-only">Certificate number</label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative sm:flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" aria-hidden="true" />
              <input
                id="certificate-number"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. ECS/2026/TR-1022"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                className="min-h-12 w-full min-w-0 rounded-xl border border-neutral-300 bg-white pl-10 pr-4 font-mono text-base outline-none focus:border-[#4C8E20] focus:ring-4 focus:ring-[#72C638]/20"
              />
            </div>
            <button type="submit" disabled={!query.trim() || verifying} className={BLUE_BUTTON}>
              {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              {verifying ? 'Checking…' : 'Verify certificate'}
            </button>
          </div>
        </form>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
          <button type="button" onClick={() => search(SAMPLE)} className={`min-h-11 text-sm text-neutral-600 ${FOCUS}`}>
            Try a sample: <span className="font-mono font-bold text-[#2E6B1F] underline">{SAMPLE}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : '/search')}
            className={`min-h-11 cursor-pointer text-sm font-semibold text-[#0C5A91] hover:underline ${FOCUS}`}
          >
            Search by participant name or topic →
          </button>
        </div>
      </section>
    );
  }
};

interface VerificationReportProps {
  outcome: Outcome;
  style: OutcomeStyle;
  cert: Certificate | null;
  checkedNumber: string;
  checkedAt: Date;
  fromQr: boolean;
  qrDataUrl: string;
  details: [string, string | undefined][];
  statusText: string;
  verificationId?: string;
}

/**
 * Print-only A4 "Certificate Verification Report". It lives outside #root, so the print
 * stylesheet can hide the whole site (navbar, footer, chat launcher) and print just this.
 */
const VerificationReport: React.FC<VerificationReportProps> = ({
  outcome, style, cert, checkedNumber, checkedAt, fromQr, qrDataUrl, details, statusText, verificationId,
}) => {
  const verifyUrl = getCertificateVerifyUrl(cert?.certificateNumber || checkedNumber);
  const reportId = makeReportId(checkedNumber, checkedAt);
  const rows = details.filter(([, value]) => value) as [string, string][];
  const text = { color: '#1D2939' };
  const muted = { color: '#667085' };

  return (
    <div id="verify-print-report" aria-hidden="true">
      {/* Letterhead */}
      <div className="vpr-head">
        <img src={logoImg} alt="" className="vpr-logo" />
        <div style={{ textAlign: 'right' }}>
          <p className="vpr-org" style={{ color: '#012B53' }}>ESSOR Compliance Solutions</p>
          <p style={muted}>Training Academy · Certificate Registry</p>
          <p style={muted}>{SUPPORT_EMAIL} · www.essorcompliance.com</p>
        </div>
      </div>

      <div className="vpr-titlebar">
        <p className="vpr-title" style={{ color: '#012B53' }}>Certificate Verification Report</p>
        <p style={muted}>Report ID <strong style={text}>{reportId}</strong></p>
      </div>

      {/* Result */}
      <div className="vpr-result" style={{ borderColor: style.print, background: style.printTint }}>
        <span className="vpr-stamp" style={{ borderColor: style.print, color: style.print }}>{style.label}</span>
        <div>
          <p className="vpr-result-title" style={{ color: style.print }}>{style.title}</p>
          <p style={text}>{style.text}</p>
        </div>
      </div>

      {cert ? (
        <>
          <div className="vpr-holder">
            <div style={{ flex: 1, minWidth: 0 }}>
              <p className="vpr-label" style={muted}>Certificate holder</p>
              <p className="vpr-name" style={{ color: '#012B53' }}>{cert.participantName}</p>
              <p style={muted}>has successfully completed</p>
              <p className="vpr-course" style={{ color: '#0C5A91' }}>{cert.courseTitle}</p>
            </div>
            {qrDataUrl && (
              <div className="vpr-qr">
                <img src={qrDataUrl} alt="" />
                <p style={muted}>Scan to verify live</p>
              </div>
            )}
          </div>

          <p className="vpr-section" style={{ color: '#012B53' }}>Certificate details</p>
          <table className="vpr-table">
            <tbody>
              {rows.map(([label, value]) => (
                <tr key={label}>
                  <th style={muted}>{label}</th>
                  <td style={text}>{value}</td>
                </tr>
              ))}
              <tr>
                <th style={muted}>Registry status</th>
                <td style={{ color: style.print, fontWeight: 800 }}>{statusText}</td>
              </tr>
              {outcome === 'REVOKED' && cert.revocationReason && (
                <tr>
                  <th style={muted}>Reason for revocation</th>
                  <td style={text}>{cert.revocationReason}</td>
                </tr>
              )}
            </tbody>
          </table>
        </>
      ) : (
        <p className="vpr-note" style={text}>
          The number <strong>{checkedNumber}</strong> does not match any certificate in the ESSOR registry. If a
          document carries this number, treat it as unverified and contact {SUPPORT_EMAIL}.
        </p>
      )}

      <p className="vpr-section" style={{ color: '#012B53' }}>Verification record</p>
      <table className="vpr-table">
        <tbody>
          <tr><th style={muted}>Number checked</th><td style={text}>{checkedNumber}</td></tr>
          <tr><th style={muted}>Checked on</th><td style={text}>{formatTimestamp(checkedAt)}</td></tr>
          <tr><th style={muted}>Method</th><td style={text}>{fromQr ? 'Certificate QR code scan' : 'Manual lookup by certificate number'} (live registry query)</td></tr>
          {verificationId && <tr><th style={muted}>Verification ID</th><td style={text}>{verificationId}</td></tr>}
          <tr><th style={muted}>Verify online</th><td style={{ ...text, wordBreak: 'break-all' }}>{verifyUrl}</td></tr>
        </tbody>
      </table>

      <div className="vpr-foot" style={muted}>
        <p>
          This report reflects the ESSOR certificate registry at the time shown above. A certificate's status can change
          later (for example if it is revoked or reissued), so always confirm the current status at the link or QR code
          above. This report is computer-generated and needs no signature. It confirms the record only and is not itself
          a certificate.
        </p>
        <p style={{ marginTop: 6 }}>
          © {checkedAt.getFullYear()} ESSOR Compliance Solutions · Questions: {SUPPORT_EMAIL}
        </p>
      </div>
    </div>
  );
};
