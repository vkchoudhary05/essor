import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Calendar,
  CheckCircle,
  ChevronRight,
  Clock3,
  ExternalLink,
  GraduationCap,
  Layers,
  Loader2,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { AUDIT_STANDARDS } from '../../data/standardsData';
import { CertificationBadge } from '../home/CertificationBadge';
import { FormattedAnswer } from '../common/FormattedAnswer';
import { triggerFoodSafetyAiQuery } from '../common/UniversalSearchBar';
import { TrainingBookingModal, getCoursePricing } from '../common/TrainingBookingModal';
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

type Filter = 'ALL' | 'COURSES' | 'STANDARDS' | 'SERVICES' | 'CERTIFICATES';

const POPULAR = ['HACCP', 'FSSAI', 'ISO 22000', 'FSSC 22000', 'BRCGS', 'Internal auditor', 'GMP', 'Allergen'];
const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const WRAP = 'mx-auto max-w-6xl px-3 sm:px-6 lg:px-8';

/** Every word of the query must appear somewhere in the record ("haccp level 3" finds "HACCP Level 3"). */
const matchesAll = (words: string[], fields: Array<string | undefined>) => {
  const haystack = fields.filter(Boolean).join(' ').toLowerCase();
  return words.every((w) => haystack.includes(w));
};

export const SearchResultsPage: React.FC<SearchResultsPageProps> = ({
  initialQuery,
  services,
  courses,
  onNavigate,
  onOpenEnquiry,
}) => {
  const [draft, setDraft] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [certMatches, setCertMatches] = useState<CertificateMatch[]>([]);
  const [certLoading, setCertLoading] = useState(false);
  const [aiAnswer, setAiAnswer] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [booking, setBooking] = useState<TrainingCourse | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(initialQuery);
    setQuery(initialQuery);
  }, [initialQuery]);

  // Put the cursor in the search box as soon as the page opens.
  useEffect(() => {
    window.scrollTo({ top: 0 });
    const id = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 50);
    return () => window.clearTimeout(id);
  }, []);

  // Local results update while typing; certificate and AI lookups wait for a short pause.
  useEffect(() => {
    const id = window.setTimeout(() => setQuery(draft), 350);
    return () => window.clearTimeout(id);
  }, [draft]);

  const submit = (value: string) => {
    const next = value.trim();
    setDraft(next);
    setQuery(next);
    onNavigate(next ? `/search?q=${encodeURIComponent(next)}` : '/search');
  };

  const trimmed = query.trim();
  const liveWords = draft.trim().toLowerCase().split(/\s+/).filter(Boolean);

  useEffect(() => {
    if (trimmed.length < 2) {
      setCertMatches([]);
      setAiAnswer('');
      return;
    }
    let cancelled = false;
    setCertLoading(true);
    setAiLoading(true);

    BackendApiService.searchCertificates(trimmed)
      .then((res) => !cancelled && setCertMatches(res.results || []))
      .catch(() => !cancelled && setCertMatches([]))
      .finally(() => !cancelled && setCertLoading(false));

    fetch(getApiUrl('/api/ai/query'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: trimmed, intent: 'question' }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => !cancelled && setAiAnswer(data?.answer || ''))
      .catch(() => !cancelled && setAiAnswer(''))
      .finally(() => !cancelled && setAiLoading(false));

    return () => {
      cancelled = true;
    };
  }, [trimmed]);

  const hasQuery = liveWords.length > 0;

  const courseMatches = useMemo(
    () =>
      hasQuery
        ? courses.filter((c) => c.status === 'PUBLISHED' && matchesAll(liveWords, [c.title, c.category, c.summary, c.targetAudience, c.duration, ...c.keyTopics]))
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [draft, courses]
  );
  const standardMatches = useMemo(
    () =>
      hasQuery
        ? AUDIT_STANDARDS.filter((s) =>
            matchesAll(liveWords, [s.code, s.name, s.categoryLabel, s.edition, s.tagline, s.shortDescription, ...s.targetIndustries, ...s.keyClauses])
          )
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [draft]
  );
  const serviceMatches = useMemo(
    () =>
      hasQuery
        ? services.filter((s) => matchesAll(liveWords, [s.title, s.shortDescription, s.fullDescription, ...(s.applicableStandards || [])]))
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [draft, services]
  );

  const total = courseMatches.length + standardMatches.length + serviceMatches.length + certMatches.length;
  const FILTERS: { key: Filter; label: string; count: number }[] = [
    { key: 'ALL', label: 'All', count: total },
    { key: 'COURSES', label: 'Courses', count: courseMatches.length },
    { key: 'STANDARDS', label: 'Schemes', count: standardMatches.length },
    { key: 'SERVICES', label: 'Services', count: serviceMatches.length },
    { key: 'CERTIFICATES', label: 'Certificates', count: certMatches.length },
  ];
  const show = (key: Filter) => filter === 'ALL' || filter === key;

  return (
    <div className="min-h-screen bg-[#F4F7FA] pb-14 text-[#012B53]">
      <nav aria-label="Breadcrumb" className="border-b border-neutral-200 bg-white">
        <div className={`${WRAP} flex items-center gap-2 py-3 text-sm text-neutral-500`}>
          <button type="button" onClick={() => onNavigate('/')} className={`hover:text-[#012B53] cursor-pointer ${FOCUS}`}>Home</button>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          <span aria-current="page" className="font-bold text-neutral-900">Search</span>
        </div>
      </nav>

      {/* Search box */}
      <header className="bg-[#012B53]">
        <div className={`${WRAP} py-6 sm:py-10`}>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl" style={{ color: '#FFFFFF' }}>
            What are you looking for?
          </h1>
          <p className="mt-1 text-sm" style={{ color: '#CFE3F3' }}>
            Courses, certification schemes, services, certificate numbers or any food safety question.
          </p>

          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              submit(draft);
            }}
            className="mt-4 flex items-center gap-2 rounded-2xl bg-white p-1.5 shadow-xl"
          >
            <Search className="ml-2.5 h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
            <label htmlFor="site-search" className="sr-only">Search ESSOR</label>
            <input
              ref={inputRef}
              id="site-search"
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Try “HACCP”, “FSSAI licence” or a certificate number"
              className="min-h-12 min-w-0 flex-1 bg-transparent px-1 text-base text-slate-900 outline-none placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden"
            />
            {draft && (
              <button
                type="button"
                onClick={() => {
                  setDraft('');
                  setQuery('');
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 ${FOCUS}`}
              >
                <X className="h-5 w-5" />
              </button>
            )}
            <button
              type="submit"
              className={`inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-xl px-4 text-sm font-black sm:px-6 ${FOCUS}`}
              style={{ background: '#75B72B', color: '#012B53' }}
            >
              <Search className="h-4 w-4 sm:hidden" aria-hidden="true" />
              <span className="hidden sm:inline">Search</span>
              <span className="sr-only sm:hidden">Search</span>
            </button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold" style={{ color: '#A4D65E' }}>Popular:</span>
            {POPULAR.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => submit(term)}
                className={`rounded-full border border-white/25 px-3 py-1.5 text-xs font-bold hover:bg-white/10 ${FOCUS}`}
                style={{ color: '#FFFFFF' }}
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className={`${WRAP} mt-5 space-y-5`}>
        {!hasQuery ? (
          /* Nothing typed yet: shortcuts instead of an endless list */
          <section className="grid gap-3 sm:grid-cols-3">
            {[
              { Icon: GraduationCap, title: 'Book a training course', text: 'HACCP, GMP, FSSAI, ISO 22000 and more', path: '/training' },
              { Icon: Award, title: 'Explore 17 schemes', text: 'GFSI, ISO, hygiene and dietary standards', path: '/standards' },
              { Icon: BadgeCheck, title: 'Verify a certificate', text: 'Check an ESSOR certificate number', path: '/verify-certificate' },
            ].map(({ Icon, title, text, path }) => (
              <button
                key={title}
                type="button"
                onClick={() => onNavigate(path)}
                className={`flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-[#0C5A91] hover:shadow-md ${FOCUS}`}
              >
                <Icon className="mt-0.5 h-6 w-6 shrink-0 text-[#3E7D25]" aria-hidden="true" />
                <span>
                  <span className="block font-black text-[#012B53]">{title}</span>
                  <span className="block text-sm text-slate-600">{text}</span>
                </span>
              </button>
            ))}
          </section>
        ) : (
          <>
            {/* Result filters */}
            <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="tablist" aria-label="Filter results">
              {FILTERS.map(({ key, label, count }) => {
                const active = filter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(key)}
                    className={`min-h-10 shrink-0 rounded-full border px-4 text-sm font-bold whitespace-nowrap ${FOCUS} ${
                      active ? 'border-[#012B53] bg-[#012B53] text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-[#0C5A91]'
                    }`}
                  >
                    {label} <span className={active ? 'text-[#A4D65E]' : 'text-slate-400'}>{count}</span>
                  </button>
                );
              })}
            </div>

            <p aria-live="polite" className="text-sm text-slate-600">
              {total > 0 ? (
                <>{total} result{total === 1 ? '' : 's'} for <strong className="text-[#012B53]">“{draft.trim()}”</strong></>
              ) : certLoading ? (
                'Searching…'
              ) : (
                <>No results for <strong className="text-[#012B53]">“{draft.trim()}”</strong>. Try a shorter word, or one of the popular searches.</>
              )}
            </p>

            {/* Courses */}
            {show('COURSES') && courseMatches.length > 0 && (
              <section aria-labelledby="results-courses">
                <h2 id="results-courses" className="mb-2 flex items-center gap-2 text-base font-black">
                  <GraduationCap className="h-5 w-5 text-[#3E7D25]" /> Training courses
                </h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {courseMatches.map((c) => {
                    const pricing = getCoursePricing(c);
                    return (
                      <article key={c.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4">
                        <p className="text-[11px] font-bold text-[#2E6B1F]">{c.category}</p>
                        <h3 className="mt-0.5 font-black leading-snug">{c.title}</h3>
                        <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
                          {c.trainingDate && <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {c.trainingDate}</span>}
                          {c.duration && <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" /> {c.duration}</span>}
                        </p>
                        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                          <span>
                            <span className="text-lg font-black">{pricing.finalPriceLabel}</span><span className="mr-1 ml-0.5 text-[10px] font-semibold text-neutral-500">+ GST</span>{' '}
                            {pricing.savings > 0 && <span className="text-xs text-slate-400 line-through">{pricing.originalPriceLabel}</span>}
                          </span>
                          <button
                            type="button"
                            onClick={() => setBooking(c)}
                            className={`inline-flex min-h-10 items-center gap-1 rounded-xl bg-[#012B53] px-4 text-sm font-bold text-white hover:bg-[#0C5A91] ${FOCUS}`}
                          >
                            Book <ArrowRight className="h-4 w-4" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Certification schemes */}
            {show('STANDARDS') && standardMatches.length > 0 && (
              <section aria-labelledby="results-standards">
                <h2 id="results-standards" className="mb-2 flex items-center gap-2 text-base font-black">
                  <Award className="h-5 w-5 text-[#0C5A91]" /> Certification schemes
                </h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {standardMatches.map((std) => (
                    <button
                      key={std.id}
                      type="button"
                      onClick={() => onNavigate(`/standards/${std.slug}`)}
                      className={`flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left hover:border-[#0C5A91] ${FOCUS}`}
                    >
                      <CertificationBadge badgeType={std.badgeType} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-black text-[#0C5A91]">{std.code}</span>
                        <span className="block text-sm font-black leading-snug">{std.name}</span>
                        <span className="mt-0.5 block line-clamp-2 text-xs text-slate-600">{std.tagline}</span>
                      </span>
                      <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Services */}
            {show('SERVICES') && serviceMatches.length > 0 && (
              <section aria-labelledby="results-services">
                <h2 id="results-services" className="mb-2 flex items-center gap-2 text-base font-black">
                  <Layers className="h-5 w-5 text-[#0C5A91]" /> Audit &amp; consulting services
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {serviceMatches.map((srv) => (
                    <div key={srv.id} className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3.5">
                      <button type="button" onClick={() => onNavigate(`/services/${srv.slug}`)} className={`min-w-0 flex-1 text-left ${FOCUS}`}>
                        <span className="block truncate text-sm font-black">{srv.title}</span>
                        <span className="block truncate text-xs text-slate-600">{srv.shortDescription}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenEnquiry(srv.title)}
                        className={`min-h-10 shrink-0 rounded-xl border border-[#0C5A91]/30 px-3 text-xs font-bold text-[#0C5A91] hover:bg-[#EAF4FB] ${FOCUS}`}
                      >
                        Enquire
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Certificates */}
            {show('CERTIFICATES') && (certLoading || certMatches.length > 0 || filter === 'CERTIFICATES') && (
              <section aria-labelledby="results-certs">
                <h2 id="results-certs" className="mb-2 flex items-center gap-2 text-base font-black">
                  <ShieldCheck className="h-5 w-5 text-[#3E7D25]" /> Training certificates
                </h2>
                {certLoading ? (
                  <p className="flex items-center gap-2 text-sm text-slate-600">
                    <Loader2 className="h-4 w-4 animate-spin" /> Checking the certificate registry…
                  </p>
                ) : certMatches.length > 0 ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {certMatches.map((cert) => (
                      <div key={cert.id} className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-white p-4">
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 text-xs font-black text-[#3E7D25]">
                            <CheckCircle className="h-4 w-4 shrink-0" /> {cert.certificateNumber}
                          </p>
                          <p className="mt-1 truncate text-sm font-black">{cert.participantName}</p>
                          <p className="truncate text-xs text-slate-600">{cert.courseTitle}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate(`/verify-certificate?cert=${encodeURIComponent(cert.certificateNumber)}`)}
                          className={`min-h-10 shrink-0 rounded-xl bg-[#012B53] px-3.5 text-xs font-bold text-white hover:bg-[#0C5A91] ${FOCUS}`}
                        >
                          Verify
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-600">
                    No certificate matched. Enter the full certificate number, e.g. ECS/2026/TR-1022, or{' '}
                    <button type="button" onClick={() => onNavigate('/verify-certificate')} className="font-bold text-[#0C5A91] underline">open the verifier</button>.
                  </p>
                )}
              </section>
            )}

            {/* Food safety guidance */}
            {filter === 'ALL' && trimmed.length >= 2 && (
              <section className="rounded-2xl border border-emerald-200 bg-white p-4 sm:p-5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-base font-black">
                    <Sparkles className="h-5 w-5 text-[#3E7D25]" /> Food safety guidance
                  </h2>
                  <button type="button" onClick={() => triggerFoodSafetyAiQuery(trimmed)} className="text-sm font-bold text-[#3E7D25] hover:underline">
                    Ask a follow-up →
                  </button>
                </div>
                {aiLoading ? (
                  <p className="flex items-center gap-2 text-sm text-slate-600">
                    <Loader2 className="h-4 w-4 animate-spin" /> Looking up guidance…
                  </p>
                ) : aiAnswer ? (
                  <FormattedAnswer raw={aiAnswer} />
                ) : (
                  <p className="text-sm text-slate-600">
                    Need tailored advice on “{trimmed}”?{' '}
                    <button type="button" onClick={() => onOpenEnquiry()} className="font-bold text-[#0C5A91] underline">Talk to an auditor</button>.
                  </p>
                )}
              </section>
            )}

            {filter === 'ALL' && trimmed && (
              <p className="text-center text-xs text-slate-500">
                Not what you need?{' '}
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent(`site:essorcompliance.com ${trimmed}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-[#0C5A91] underline"
                >
                  Search essorcompliance.com on Google <ExternalLink className="h-3 w-3" />
                </a>
              </p>
            )}
          </>
        )}
      </main>

      {booking && <TrainingBookingModal course={booking} onClose={() => setBooking(null)} onNavigate={onNavigate} />}
    </div>
  );
};
