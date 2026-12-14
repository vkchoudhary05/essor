import React, { useState, useEffect } from 'react';
import { Search, CheckCircle, AlertCircle, Download, Loader2, ChevronRight } from 'lucide-react';
import { BackendApiService } from '../../services/api';
import { PDFGeneratorService } from '../../services/pdfGenerator';
import { Certificate } from '../../types';
import trainingImage from '../../assets/images/corporate_training_seminar_1792395440966.jpg';

interface CertificateVerifyPageProps {
  initialCertNumber?: string;
  onNavigate: (path: string) => void;
}

const SAMPLE = 'ECS/2026/TR-1022';
const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const BLUE_BUTTON = `min-h-12 px-5 rounded-xl bg-[#012B53] hover:bg-[#0C5A91] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 ${FOCUS}`;
const WRAP = 'mx-auto max-w-3xl px-3 sm:px-6';

const formatDate = (date: string | Date) =>
  new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

export const CertificateVerifyPage: React.FC<CertificateVerifyPageProps> = ({ initialCertNumber = '', onNavigate }) => {
  const [query, setQuery] = useState(initialCertNumber);
  const [cert, setCert] = useState<Certificate | null>(null);
  const [searched, setSearched] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(false);

  const search = async (value: string) => {
    const number = value.trim();
    if (!number || verifying) return;

    setQuery(number);
    setSearched(true);
    setVerifying(true);
    setCert(null);
    setDownloadError(false);

    try {
      const response = await BackendApiService.verifyCertificate(number);
      setCert(response.certificate || null);
    } catch {
      setCert(null);
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    if (initialCertNumber) search(initialCertNumber);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCertNumber]);

  const download = async () => {
    if (!cert) return;
    setDownloading(true);
    setDownloadError(false);
    try {
      const pdf = await PDFGeneratorService.generateCertificatePDF(cert);
      pdf.save(`${cert.certificateNumber}_Certificate.pdf`);
    } catch (error) {
      console.error('Failed to generate PDF', error);
      setDownloadError(true);
    } finally {
      setDownloading(false);
    }
  };

  // A record can exist but no longer be valid
  const notValid = !!cert && /revok|expir|suspend|cancel|invalid|inactive/i.test(String(cert.status));

  const details: [string, string | undefined][] = cert
    ? [
        ['Participant name', cert.participantName],
        ['Organisation', cert.organizationName],
        ['Certificate number', cert.certificateNumber],
        ['Course', cert.courseTitle],
        ['Completion date', formatDate(cert.completionDate)],
        ['Issue date', formatDate(cert.issueDate)],
        ['Training hours', String(cert.durationHours)],
        ['Assessment result', cert.gradeScore ? `${cert.gradeScore}%` : undefined],
        ['Authorised signatory', cert.issuedByName],
        ['Signatory role', `${cert.issuedByRole}, ESSOR Compliance Solutions`],
      ]
    : [];

  return (
    <main className="min-h-screen bg-[#FAFBF9] pb-12 text-[#012B53]">
      <nav aria-label="Breadcrumb" className="border-b border-neutral-200 bg-white">
        <div className={`${WRAP} flex items-center gap-2 py-3 text-sm text-neutral-500`}>
          <button type="button" onClick={() => onNavigate('/')} className={`hover:text-[#012B53] ${FOCUS}`}>Home</button>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          <span aria-current="page" className="font-bold text-neutral-900">Verify certificate</span>
        </div>
      </nav>

      <div className={`${WRAP} space-y-4 pt-3 sm:pt-5`}>
        <header className="relative overflow-hidden rounded-2xl" style={{ background: '#012B53' }}>
          <img src={trainingImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(100deg, rgba(1,43,83,0.96) 0%, rgba(1,43,83,0.86) 55%, rgba(46,107,31,0.7) 100%)' }} />
          <div className="relative px-4 py-5 sm:px-7 sm:py-8">
            {/* Inline colours stop global CSS from hiding text on the photo */}
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl" style={{ color: '#FFFFFF' }}>Verify an ESSOR certificate</h1>
            <p className="mt-1.5 text-sm sm:text-base" style={{ color: '#E6F4EC' }}>
              Enter the certificate number to check a training record.
            </p>
          </div>
        </header>

        <section className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6">
          <form onSubmit={(e) => { e.preventDefault(); search(query); }}>
            <label htmlFor="certificate-number" className="text-sm font-bold">Certificate number</label>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row">
              <input
                id="certificate-number"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Printed on your certificate"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                className="min-h-12 min-w-0 rounded-xl border border-neutral-300 bg-white px-4 text-base outline-none focus:border-[#4C8E20] focus:ring-4 focus:ring-[#72C638]/20 sm:flex-1"
              />
              <button type="submit" disabled={!query.trim() || verifying} className={BLUE_BUTTON}>
                {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                {verifying ? 'Checking…' : 'Verify'}
              </button>
            </div>
          </form>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
            <button type="button" onClick={() => search(SAMPLE)} className={`min-h-11 text-sm text-neutral-600 ${FOCUS}`}>
              Try a sample: <span className="font-bold text-[#2E6B1F] underline">{SAMPLE}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : '/search')}
              className={`min-h-11 text-sm font-semibold text-[#0C5A91] hover:underline cursor-pointer ${FOCUS}`}
            >
              Search by participant name or topic →
            </button>
          </div>
        </section>

        <section aria-live="polite">
          {searched && !verifying && cert && (
            <div className={`overflow-hidden rounded-2xl border-2 bg-white ${notValid ? 'border-red-300' : 'border-[#4C8E20]'}`}>
              <div className={`flex items-center gap-3 p-4 sm:px-6 ${notValid ? 'bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-900'}`}>
                {notValid ? <AlertCircle className="h-8 w-8 shrink-0" /> : <CheckCircle className="h-8 w-8 shrink-0" />}
                <div>
                  <h2 className="text-lg font-black">{notValid ? 'Certificate not valid' : 'Certificate found'}</h2>
                  <p className="text-sm">Status: <strong>{cert.status}</strong></p>
                </div>
              </div>
              <dl className="grid gap-4 p-4 sm:grid-cols-2 sm:p-6">
                {details.filter(([, value]) => value).map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-xs text-neutral-500">{label}</dt>
                    <dd className="mt-0.5 break-words text-sm font-bold sm:text-base">{value}</dd>
                  </div>
                ))}
              </dl>
              {!notValid && (
                <div className="border-t border-neutral-100 p-4 sm:px-6">
                  <button type="button" onClick={download} disabled={downloading} className={`${BLUE_BUTTON} w-full sm:w-auto`}>
                    {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                    {downloading ? 'Preparing PDF…' : 'Download certificate PDF'}
                  </button>
                  {downloadError && <p role="alert" className="mt-2 text-sm text-red-700">Could not create the PDF. Please try again.</p>}
                </div>
              )}
            </div>
          )}

          {searched && !verifying && !cert && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
              <AlertCircle className="mx-auto h-8 w-8 text-amber-600" />
              <h2 className="mt-2 text-lg font-black">Certificate not found</h2>
              <p className="mt-1 text-sm text-neutral-700">Check the number and try again, or contact us for help.</p>
              <a href="mailto:training@essorcompliance.com" className={`inline-flex min-h-11 items-center break-all text-sm font-bold underline ${FOCUS}`}>
                training@essorcompliance.com
              </a>
            </div>
          )}
        </section>
      </div>
    </main>
  );
};