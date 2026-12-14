import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  X,
  ShieldCheck,
  Award,
  GraduationCap,
  Layers,
  Sparkles,
  ExternalLink,
  ArrowRight,
  Loader2
} from 'lucide-react';
import { AUDIT_STANDARDS } from '../../data/standardsData';
import { CertificationBadge } from '../home/CertificationBadge';
import { ServiceItem, TrainingCourse } from '../../types';
import { BackendApiService } from '../../services/api';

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

interface UniversalSearchBarProps {
  services?: ServiceItem[];
  courses?: TrainingCourse[];
  onNavigate: (path: string) => void;
  initialQuery?: string;
  variant?: 'hero' | 'page';
  onSubmitQuery?: (query: string) => void;
}

export function triggerFoodSafetyAiQuery(query: string) {
  window.dispatchEvent(new CustomEvent('essor:ask-ai', { detail: { query } }));
}

export const UniversalSearchBar: React.FC<UniversalSearchBarProps> = ({
  services = [],
  courses = [],
  onNavigate,
  initialQuery = '',
  variant = 'hero',
  onSubmitQuery
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [certMatches, setCertMatches] = useState<CertificateMatch[]>([]);
  const [certLoading, setCertLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Debounced live certificate lookup against backend
  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2 || variant === 'page') {
      setCertMatches([]);
      setCertLoading(false);
      return;
    }

    let cancelled = false;
    setCertLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await BackendApiService.searchCertificates(clean);
        if (!cancelled) {
          setCertMatches(res.results || []);
        }
      } catch {
        if (!cancelled) setCertMatches([]);
      } finally {
        if (!cancelled) setCertLoading(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, variant]);

  const trimmed = query.trim();
  const normalized = trimmed.toLowerCase();

  const standardMatches = useMemo(() => {
    if (!normalized) return [];
    return AUDIT_STANDARDS.filter((s) =>
      [s.code, s.name, s.categoryLabel, s.edition, s.tagline, ...s.targetIndustries, ...s.keyClauses]
        .some((text) => text.toLowerCase().includes(normalized))
    ).slice(0, 5);
  }, [normalized]);

  const courseMatches = useMemo(() => {
    if (!normalized) return [];
    return courses
      .filter((c) =>
        [c.title, c.category, c.summary, c.targetAudience, ...c.keyTopics]
          .some((text) => text.toLowerCase().includes(normalized))
      )
      .slice(0, 4);
  }, [normalized, courses]);

  const serviceMatches = useMemo(() => {
    if (!normalized) return [];
    return services
      .filter((s) =>
        [s.title, s.shortDescription, ...(s.applicableStandards || [])]
          .some((text) => text.toLowerCase().includes(normalized))
      )
      .slice(0, 4);
  }, [normalized, services]);

  const looksLikeCertCode = /^(ecs|cert|fostac)[-\w]*\d+/i.test(trimmed) || /\bcert(ificate)?\b/i.test(trimmed);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmed) return;
    setOpen(false);
    if (onSubmitQuery) {
      onSubmitQuery(trimmed);
    } else {
      onNavigate(`/search?q=${encodeURIComponent(trimmed)}`);
    }
  };

  const googleSearchUrl = `https://www.google.com/search?q=${encodeURIComponent(trimmed || 'ESSOR Compliance Solutions food safety')}`;
  const googleSiteUrl = `https://www.google.com/search?q=${encodeURIComponent(`site:essorcompliance.com ${trimmed}`.trim())}`;

  const showDropdown = variant === 'hero' && open && trimmed.length >= 2;

  return (
    <div ref={containerRef} className="relative w-full">
      <form
        onSubmit={handleSubmit}
        role="search"
        aria-label="Search certificates, food safety schemes, training, or ask a question"
        className="flex flex-col sm:flex-row items-stretch gap-2 rounded-2xl border border-[#0C5A91]/20 bg-white/95 p-1.5 shadow-lg shadow-[#012B53]/10 backdrop-blur-md focus-within:border-[#0C5A91] focus-within:ring-4 focus-within:ring-[#0C5A91]/15"
      >
        <div className="relative flex flex-1 items-center">
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#0C5A91]" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            placeholder="Search certificate ID, training certificate, EIA, FSSC 22000, or any food query..."
            aria-label="Search certificates, standards, training, or food safety queries"
            className="min-h-11 w-full rounded-xl bg-transparent pl-10 pr-9 text-sm font-medium text-[#012B53] placeholder:text-neutral-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCertMatches([]);
              }}
              aria-label="Clear search"
              className="absolute right-2 rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="submit"
            disabled={!trimmed}
            className="min-h-11 flex-1 sm:flex-initial px-5 rounded-xl bg-[#012B53] hover:bg-[#0C5A91] text-white text-sm font-bold whitespace-nowrap transition-colors disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-1.5"
          >
            <Search className="h-4 w-4" />
            <span>Search</span>
          </button>
          <a
            href={googleSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Search this query on Google"
            className="min-h-11 px-3.5 rounded-xl border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-[#012B53] text-xs font-bold whitespace-nowrap transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <span>Google</span>
            <ExternalLink className="h-3.5 w-3.5 text-[#0C5A91]" />
          </a>
        </div>
      </form>

      {/* Quick sample prompts below input */}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-[11px] font-medium text-neutral-600">
        <span className="font-bold text-[#012B53]">Quick search:</span>
        {[
          { label: 'Verify ECS-CERT-2026-0089', action: () => onNavigate('/verify-certificate?cert=ECS-CERT-2026-0089') },
          { label: 'EIA Certificate', action: () => onNavigate('/standards/eia') },
          { label: 'FSSC 22000 V7', action: () => onNavigate('/standards/fssc-22000') },
          { label: 'FoSTaC Training', action: () => onNavigate('/training') },
          { label: 'Ask Food Safety AI', action: () => triggerFoodSafetyAiQuery(trimmed || 'What are the mandatory FSSAI and EIA requirements for food businesses?') }
        ].map((item, idx) => (
          <React.Fragment key={item.label}>
            {idx > 0 && <span aria-hidden="true" className="text-neutral-300">·</span>}
            <button
              type="button"
              onClick={item.action}
              className="hover:text-[#0C5A91] hover:underline font-semibold cursor-pointer text-left"
            >
              {item.label}
            </button>
          </React.Fragment>
        ))}
      </div>

      {/* Live Unified Results Popover */}
      {showDropdown && (
        <div
          role="region"
          aria-label="Live search results"
          className="absolute left-0 right-0 top-[calc(100%-1.25rem)] z-50 mt-2 max-h-[72vh] overflow-y-auto rounded-2xl border border-[#0C5A91]/20 bg-white shadow-2xl shadow-[#012B53]/20 divide-y divide-neutral-100"
        >
          {/* 1. Certificate Verification Matches */}
          <div className="p-3 sm:p-4">
            <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-[#3E7D25] mb-2">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" />
                Training Certificate Verification
              </span>
              {certLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0C5A91]" />}
            </div>

            {certMatches.length > 0 ? (
              <div className="space-y-1.5">
                {certMatches.map((cert) => (
                  <button
                    key={cert.id}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onNavigate(`/verify-certificate?cert=${encodeURIComponent(cert.certificateNumber)}`);
                    }}
                    className="w-full flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 hover:bg-emerald-100/70 px-3 py-2 text-left transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[#012B53] truncate">
                        {cert.certificateNumber} · {cert.participantName}
                      </p>
                      <p className="text-[11px] text-neutral-600 truncate">
                        {cert.courseTitle} · {cert.organizationName}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] font-bold text-[#3E7D25] flex items-center gap-1">
                      Verify <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onNavigate(
                    looksLikeCertCode
                      ? `/verify-certificate?cert=${encodeURIComponent(trimmed)}`
                      : '/verify-certificate'
                  );
                }}
                className="w-full flex items-center justify-between rounded-xl border border-neutral-200 hover:border-[#3E7D25] bg-neutral-50/70 px-3 py-2 text-left text-xs font-semibold text-[#012B53] transition-colors cursor-pointer"
              >
                <span>
                  {looksLikeCertCode
                    ? `Check certificate ID "${trimmed}" in Verification Registry`
                    : 'Open Training Certificate Verification Registry'}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#3E7D25]" />
              </button>
            )}
          </div>

          {/* 2. 17 Certification Schemes Matches */}
          {standardMatches.length > 0 && (
            <div className="p-3 sm:p-4">
              <p className="text-xs font-black uppercase tracking-wider text-[#0C5A91] mb-2 flex items-center gap-1.5">
                <Award className="h-4 w-4" />
                Audit &amp; Certification Schemes
              </p>
              <div className="space-y-1.5">
                {standardMatches.map((std) => (
                  <button
                    key={std.id}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onNavigate(`/standards/${std.slug}`);
                    }}
                    className="w-full flex items-center gap-3 rounded-xl border border-neutral-200 hover:border-[#0C5A91] hover:bg-[#F5F9FD] px-3 py-2 text-left transition-colors cursor-pointer"
                  >
                    <CertificationBadge badgeType={std.badgeType} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-black text-[#012B53] truncate">{std.name}</p>
                      <p className="text-[11px] text-neutral-600 truncate">{std.edition}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#0C5A91] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 3. Training Courses Matches */}
          {courseMatches.length > 0 && (
            <div className="p-3 sm:p-4">
              <p className="text-xs font-black uppercase tracking-wider text-[#012B53] mb-2 flex items-center gap-1.5">
                <GraduationCap className="h-4 w-4 text-[#3E7D25]" />
                Training Courses
              </p>
              <div className="space-y-1.5">
                {courseMatches.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onNavigate('/training');
                    }}
                    className="w-full flex items-center justify-between gap-2 rounded-xl border border-neutral-200 hover:border-[#3E7D25] hover:bg-emerald-50/50 px-3 py-2 text-left transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#012B53] truncate">{c.title}</p>
                      <p className="text-[11px] text-neutral-600 truncate">{c.category} · {c.duration}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#3E7D25] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 4. Services Matches */}
          {serviceMatches.length > 0 && (
            <div className="p-3 sm:p-4">
              <p className="text-xs font-black uppercase tracking-wider text-[#012B53] mb-2 flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-[#0C5A91]" />
                Audit &amp; Compliance Services
              </p>
              <div className="space-y-1.5">
                {serviceMatches.map((srv) => (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onNavigate(`/services/${srv.slug}`);
                    }}
                    className="w-full flex items-center justify-between gap-2 rounded-xl border border-neutral-200 hover:border-[#0C5A91] hover:bg-[#F5F9FD] px-3 py-2 text-left transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#012B53] truncate">{srv.title}</p>
                      <p className="text-[11px] text-neutral-600 truncate">{srv.shortDescription}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#0C5A91] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 5. Ask AI & Search on Google for any food query */}
          <div className="p-3 sm:p-4 bg-[#F8FAFC] space-y-2">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                triggerFoodSafetyAiQuery(trimmed);
              }}
              className="w-full flex items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-[#012B53] via-[#0C5A91] to-[#3E7D25] px-3.5 py-2.5 text-left text-white shadow-sm hover:brightness-105 cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="h-4 w-4 text-[#A4D65E] shrink-0" />
                <span className="text-xs font-bold truncate">
                  Ask Dr. Priya (Food Safety AI): &ldquo;{trimmed}&rdquo;
                </span>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <a
                href={googleSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between gap-2 rounded-xl border border-neutral-300 bg-white hover:bg-neutral-50 px-3 py-2 text-xs font-bold text-[#012B53]"
              >
                <span className="truncate">Search Google: &ldquo;{trimmed}&rdquo;</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#0C5A91] shrink-0" />
              </a>

              <a
                href={googleSiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between gap-2 rounded-xl border border-neutral-300 bg-white hover:bg-neutral-50 px-3 py-2 text-xs font-bold text-[#012B53]"
              >
                <span className="truncate">Search ESSOR on Google</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#3E7D25] shrink-0" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
