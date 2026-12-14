import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  ShieldCheck,
  Award,
  GraduationCap,
  Layers,
  Sparkles,
  ExternalLink,
  ArrowRight,
  Loader2,
  CheckCircle
} from 'lucide-react';
import { AUDIT_STANDARDS } from '../../data/standardsData';
import { CertificationBadge } from '../home/CertificationBadge';
import { UniversalSearchBar, triggerFoodSafetyAiQuery } from '../common/UniversalSearchBar';
import { BackendApiService, getApiUrl } from '../../services/api';
import { ServiceItem, TrainingCourse } from '../../types';

interface CertificateMatch {
  id: string;
  certificateNumber: string;
  participantName: string;
  organizationName: string;
  courseTitle: string;
  issueDate: string;
  durationHours: number;
  status: string;
}

interface SearchResultsPageProps {
  initialQuery: string;
  services: ServiceItem[];
  courses: TrainingCourse[];
  onNavigate: (path: string) => void;
  onOpenEnquiry: (service?: string) => void;
}

export const SearchResultsPage: React.FC<SearchResultsPageProps> = ({
  initialQuery,
  services,
  courses,
  onNavigate,
  onOpenEnquiry
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [certMatches, setCertMatches] = useState<CertificateMatch[]>([]);
  const [certLoading, setCertLoading] = useState(false);
  const [aiAnswer, setAiAnswer] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  const trimmed = query.trim();
  const normalized = trimmed.toLowerCase();

  // Fetch matching certificates & AI guidance whenever query changes
  useEffect(() => {
    if (!trimmed) {
      setCertMatches([]);
      setAiAnswer('');
      return;
    }

    let cancelled = false;
    setCertLoading(true);
    setAiLoading(true);

    BackendApiService.searchCertificates(trimmed)
      .then((res) => {
        if (!cancelled) setCertMatches(res.results || []);
      })
      .catch(() => {
        if (!cancelled) setCertMatches([]);
      })
      .finally(() => {
        if (!cancelled) setCertLoading(false);
      });

    fetch(getApiUrl('/api/ai/query'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: trimmed, intent: 'question' })
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled) setAiAnswer(data?.answer || '');
      })
      .catch(() => {
        if (!cancelled) setAiAnswer('');
      })
      .finally(() => {
        if (!cancelled) setAiLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [trimmed]);

  const standardMatches = useMemo(() => {
    if (!normalized) return AUDIT_STANDARDS;
    return AUDIT_STANDARDS.filter((s) =>
      [s.code, s.name, s.categoryLabel, s.edition, s.tagline, s.shortDescription, ...s.targetIndustries, ...s.keyClauses]
        .some((t) => t.toLowerCase().includes(normalized))
    );
  }, [normalized]);

  const courseMatches = useMemo(() => {
    if (!normalized) return courses;
    return courses.filter((c) =>
      [c.title, c.category, c.summary, c.targetAudience, ...c.keyTopics]
        .some((t) => t.toLowerCase().includes(normalized))
    );
  }, [normalized, courses]);

  const serviceMatches = useMemo(() => {
    if (!normalized) return services;
    return services.filter((s) =>
      [s.title, s.shortDescription, s.fullDescription, ...(s.applicableStandards || [])]
        .some((t) => t.toLowerCase().includes(normalized))
    );
  }, [normalized, services]);

  const handleSearch = (nextQuery: string) => {
    setQuery(nextQuery);
    const nextUrl = `/search?q=${encodeURIComponent(nextQuery)}`;
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.pushState(null, '', nextUrl);
    }
  };

  const googleSearchUrl = `https://www.google.com/search?q=${encodeURIComponent(trimmed || 'ESSOR Compliance Solutions food safety')}`;
  const googleSiteUrl = `https://www.google.com/search?q=${encodeURIComponent(`site:essorcompliance.com ${trimmed}`.trim())}`;

  return (
    <div className="min-h-screen bg-[#FAFBF9] pb-14 text-[#012B53]">
      <nav aria-label="Breadcrumb" className="border-b border-neutral-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 flex items-center gap-2 py-3 text-sm text-neutral-500">
          <button type="button" onClick={() => onNavigate('/')} className="hover:text-[#012B53] cursor-pointer">Home</button>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          <span aria-current="page" className="font-bold text-neutral-900">Search</span>
        </div>
      </nav>

      <header className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-6">
        <div className="rounded-2xl bg-[#012B53] p-5 sm:p-8 text-white">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Search certificates, standards, training &amp; food safety guidance
          </h1>
          <p className="mt-1.5 text-sm text-emerald-100 max-w-2xl">
            Look up training certificates by ID or participant name, explore all 17 certification schemes, browse courses, or search Google.
          </p>
          <div className="mt-5">
            <UniversalSearchBar
              services={services}
              courses={courses}
              onNavigate={onNavigate}
              initialQuery={query}
              variant="page"
              onSubmitQuery={handleSearch}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
        {trimmed && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-white p-4">
            <p className="text-sm text-neutral-700">
              Showing results for <strong className="text-[#012B53]">&ldquo;{trimmed}&rdquo;</strong>
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={googleSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#012B53] hover:bg-[#0C5A91] px-4 py-2 text-xs font-bold text-white"
              >
                <span>Search Google for &ldquo;{trimmed}&rdquo;</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href={googleSiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-neutral-50 hover:bg-neutral-100 px-4 py-2 text-xs font-bold text-[#012B53]"
              >
                <span>Search ESSOR on Google</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        )}

        {/* 1. Training Certificate Verification Results */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-lg font-black text-[#012B53] flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#3E7D25]" />
              Training Certificate Registry
            </h2>
            <button
              type="button"
              onClick={() => onNavigate(trimmed ? `/verify-certificate?cert=${encodeURIComponent(trimmed)}` : '/verify-certificate')}
              className="text-xs font-bold text-[#0C5A91] hover:underline cursor-pointer"
            >
              Open full certificate verifier →
            </button>
          </div>

          {certLoading ? (
            <div className="flex items-center gap-2 text-sm text-neutral-600 py-3">
              <Loader2 className="h-4 w-4 animate-spin text-[#0C5A91]" />
              <span>Checking certificate records...</span>
            </div>
          ) : certMatches.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {certMatches.map((cert) => (
                <div
                  key={cert.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-black text-[#3E7D25]">
                      <CheckCircle className="h-4 w-4 shrink-0" />
                      <span>{cert.certificateNumber}</span>
                    </div>
                    <p className="mt-1 text-sm font-black text-[#012B53] truncate">{cert.participantName}</p>
                    <p className="text-xs text-neutral-600 truncate">{cert.courseTitle}</p>
                    <p className="text-[11px] text-neutral-500 truncate">{cert.organizationName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/verify-certificate?cert=${encodeURIComponent(cert.certificateNumber)}`)}
                    className="shrink-0 rounded-xl bg-[#012B53] hover:bg-[#0C5A91] px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    Verify &amp; PDF
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-neutral-600">
              {trimmed
                ? `No public training certificate matched "${trimmed}". Try a certificate number like ECS-CERT-2026-0089 or participant name.`
                : 'Enter a certificate number (e.g. ECS-CERT-2026-0089) or participant name above to verify.'}
            </p>
          )}
        </section>

        {/* 2. Food Safety AI Answer for Food-Related Queries */}
        {trimmed && (
          <section className="rounded-2xl border border-emerald-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-lg font-black text-[#012B53] flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#3E7D25]" />
                Food Safety Advisory Guidance
              </h2>
              <button
                type="button"
                onClick={() => triggerFoodSafetyAiQuery(trimmed)}
                className="text-xs font-bold text-[#3E7D25] hover:underline cursor-pointer"
              >
                Continue chat with Dr. Priya →
              </button>
            </div>
            {aiLoading ? (
              <div className="flex items-center gap-2 text-sm text-neutral-600 py-2">
                <Loader2 className="h-4 w-4 animate-spin text-[#3E7D25]" />
                <span>Looking up compliance guidance...</span>
              </div>
            ) : aiAnswer ? (
              <div className="text-sm text-neutral-700 whitespace-pre-line leading-relaxed">
                {aiAnswer}
              </div>
            ) : (
              <p className="text-sm text-neutral-600">
                Ask Dr. Priya or request a consultation with our lead auditors for tailored guidance on &ldquo;{trimmed}&rdquo;.
              </p>
            )}
          </section>
        )}

        {/* 3. Matching Certification Schemes (from all 17) */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-5">
          <h2 className="text-lg font-black text-[#012B53] flex items-center gap-2 mb-3">
            <Award className="h-5 w-5 text-[#0C5A91]" />
            Certification Schemes ({standardMatches.length})
          </h2>
          {standardMatches.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {standardMatches.map((std) => (
                <div
                  key={std.id}
                  onClick={() => onNavigate(`/standards/${std.slug}`)}
                  className="flex items-start gap-3 rounded-xl border border-neutral-200 hover:border-[#0C5A91] p-3.5 cursor-pointer transition-colors"
                >
                  <CertificationBadge badgeType={std.badgeType} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-black text-[#0C5A91]">{std.code}</p>
                    <p className="text-sm font-black text-[#012B53] leading-snug">{std.name}</p>
                    <p className="mt-1 text-xs text-neutral-600 line-clamp-2">{std.edition}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-neutral-400 shrink-0 mt-1" />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-neutral-600">No certification scheme matched &ldquo;{trimmed}&rdquo;.</p>
          )}
        </section>

        {/* 4. Matching Training Courses & Services */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h2 className="text-lg font-black text-[#012B53] flex items-center gap-2 mb-3">
              <GraduationCap className="h-5 w-5 text-[#3E7D25]" />
              Training Courses ({courseMatches.length})
            </h2>
            {courseMatches.length > 0 ? (
              <div className="space-y-2.5">
                {courseMatches.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onNavigate('/training')}
                    className="w-full flex items-center justify-between gap-2 rounded-xl border border-neutral-200 hover:border-[#3E7D25] p-3 text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#012B53] truncate">{c.title}</p>
                      <p className="text-xs text-neutral-600 truncate">{c.category} · {c.duration}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#3E7D25] shrink-0" />
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-neutral-600">No training course matched &ldquo;{trimmed}&rdquo;.</p>
            )}
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h2 className="text-lg font-black text-[#012B53] flex items-center gap-2 mb-3">
              <Layers className="h-5 w-5 text-[#0C5A91]" />
              Audit &amp; Consulting Services ({serviceMatches.length})
            </h2>
            {serviceMatches.length > 0 ? (
              <div className="space-y-2.5">
                {serviceMatches.map((srv) => (
                  <div
                    key={srv.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 p-3"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate(`/services/${srv.slug}`)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <p className="text-sm font-bold text-[#012B53] truncate">{srv.title}</p>
                      <p className="text-xs text-neutral-600 truncate">{srv.shortDescription}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenEnquiry(srv.title)}
                      className="shrink-0 rounded-lg border border-[#0C5A91]/30 px-3 py-1.5 text-xs font-bold text-[#0C5A91] hover:bg-[#EAF4FB] cursor-pointer"
                    >
                      Enquire
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-neutral-600">No service matched &ldquo;{trimmed}&rdquo;.</p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};
