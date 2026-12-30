import React from 'react';
import { ArrowRight, BookOpen, CheckCircle2, ChevronRight, Clock3, MessageCircle } from 'lucide-react';
import { GUIDES, getGuideBySlug } from '../../data/guides';
import { AUDIT_STANDARDS } from '../../data/standardsData';
import { InternalLink } from '../common/InternalLink';

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const WRAP = 'mx-auto max-w-6xl px-3 sm:px-6 lg:px-8';
const CARD = 'rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6';

const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

interface PageProps {
  onNavigate: (path: string) => void;
  onOpenEnquiry: (topic?: string) => void;
}

const Breadcrumb: React.FC<{ onNavigate: (p: string) => void; current: string; withGuides?: boolean }> = ({ onNavigate, current, withGuides }) => (
  <nav aria-label="Breadcrumb" className="border-b border-neutral-200 bg-white">
    <div className={`${WRAP} flex items-center gap-2 overflow-x-auto whitespace-nowrap py-3 text-sm text-neutral-500`}>
      <InternalLink to="/" onNavigate={onNavigate} className={FOCUS}>Home</InternalLink>
      <ChevronRight className="h-4 w-4 shrink-0" />
      {withGuides && (
        <>
          <InternalLink to="/guides" onNavigate={onNavigate} className={FOCUS}>Food safety guides</InternalLink>
          <ChevronRight className="h-4 w-4 shrink-0" />
        </>
      )}
      <span aria-current="page" className="truncate font-bold text-neutral-900">{current}</span>
    </div>
  </nav>
);

const HelpBox: React.FC<PageProps & { topic: string }> = ({ onNavigate, onOpenEnquiry, topic }) => (
  <section className="rounded-2xl p-5 sm:p-7" style={{ background: '#012B53' }}>
    <h2 className="text-lg font-black sm:text-xl" style={{ color: '#FFFFFF' }}>Need help with {topic}?</h2>
    <p className="mt-2 max-w-2xl text-sm" style={{ color: '#E6F4EC' }}>
      ESSOR works with food businesses across India, on site and online: gap assessments, documentation, internal and mock audits, and training for your team.
    </p>
    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
      <button type="button" onClick={() => onOpenEnquiry(topic)} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-bold ${FOCUS}`} style={{ background: '#B7E56F', color: '#012B53' }}>
        Talk to a consultant <ArrowRight className="h-4 w-4" />
      </button>
      <InternalLink to="/training" onNavigate={onNavigate} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/50 px-5 text-sm font-bold ${FOCUS}`} style={{ color: '#FFFFFF' }}>
        See training courses
      </InternalLink>
    </div>
  </section>
);

/** /guides: the list of articles. */
export const GuidesPage: React.FC<PageProps> = ({ onNavigate, onOpenEnquiry }) => (
  <div className="min-h-screen bg-[#FAFBF9] pb-12 text-neutral-900">
    <Breadcrumb onNavigate={onNavigate} current="Food safety guides" />
    <div className={`${WRAP} pt-6 sm:pt-10`}>
      <p className="flex items-center gap-2 text-sm font-bold text-[#2E6B1F]"><BookOpen className="h-4 w-4" aria-hidden="true" />Free guides</p>
      <h1 className="mt-1 text-2xl font-black tracking-tight text-[#012B53] sm:text-4xl">Food Safety Guides for Indian Food Businesses</h1>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-600 sm:text-base">
        Plain-language answers to the questions food manufacturers, exporters, QA teams and students ask most: certification steps, HACCP, FSSAI licences and how to prepare for an audit.
      </p>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GUIDES.map((g) => (
          <li key={g.slug} className="flex">
            <InternalLink to={`/guides/${g.slug}`} onNavigate={onNavigate} className={`group flex w-full flex-col ${CARD} transition-shadow hover:shadow-md ${FOCUS}`}>
              <span className="flex items-center gap-1 text-xs font-bold text-neutral-500"><Clock3 className="h-3.5 w-3.5" aria-hidden="true" />{g.readMinutes} min read</span>
              <h2 className="mt-2 text-base font-black leading-snug text-[#012B53] group-hover:text-[#0C5A91]">{g.title}</h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-neutral-600">{g.summary}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#2E6B1F]">Read the guide <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
            </InternalLink>
          </li>
        ))}
      </ul>

      <div className="mt-8">
        <HelpBox onNavigate={onNavigate} onOpenEnquiry={onOpenEnquiry} topic="food safety certification" />
      </div>
    </div>
  </div>
);

/** /guides/<slug>: one article. */
export const GuideDetailPage: React.FC<PageProps & { slug: string }> = ({ slug, onNavigate, onOpenEnquiry }) => {
  const guide = getGuideBySlug(slug);

  if (!guide) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-lg font-black text-[#012B53] sm:text-xl">Guide not found</h1>
        <InternalLink to="/guides" onNavigate={onNavigate} className={`inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#012B53] px-5 text-sm font-bold text-white ${FOCUS}`}>
          See all guides <ArrowRight className="h-4 w-4" />
        </InternalLink>
      </div>
    );
  }

  const standards = guide.relatedStandards
    .map((s) => AUDIT_STANDARDS.find((std) => std.slug === s))
    .filter((s): s is (typeof AUDIT_STANDARDS)[number] => !!s);
  const more = GUIDES.filter((g) => g.slug !== guide.slug).slice(0, 4);
  const topic = standards[0]?.code || 'food safety compliance';
  const whatsapp = `https://wa.me/916395843850?text=${encodeURIComponent(`Hello ESSOR, I read your guide "${guide.title}" and would like some help.`)}`;

  return (
    <div className="min-h-screen bg-[#FAFBF9] pb-12 text-neutral-900">
      <Breadcrumb onNavigate={onNavigate} current={guide.title} withGuides />
      <div className={`${WRAP} grid gap-6 pt-6 sm:pt-10 lg:grid-cols-[1fr_300px]`}>
        <article className="min-w-0">
          <header>
            <h1 className="text-2xl font-black leading-tight tracking-tight text-[#012B53] sm:text-4xl">{guide.title}</h1>
            <p className="mt-3 text-sm text-neutral-500">
              By ESSOR Compliance Solutions · Updated <time dateTime={guide.updated}>{formatDate(guide.updated)}</time> · {guide.readMinutes} min read
            </p>
            <p className="mt-4 text-base leading-relaxed text-neutral-700">{guide.description}</p>
          </header>

          <div className="mt-6 space-y-7">
            {guide.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-xl font-black text-[#012B53]">{section.heading}</h2>
                {section.paragraphs.map((p) => (
                  <p key={p} className="mt-3 text-[15px] leading-relaxed text-neutral-700">{p}</p>
                ))}
                {section.bullets && (
                  <ul className="mt-3 space-y-2">
                    {section.bullets.map((b) => (
                      <li key={b} className="flex gap-2 text-[15px] leading-relaxed text-neutral-700">
                        <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#3E7D25]" aria-hidden="true" />{b}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          {guide.faqs.length > 0 && (
            <section className="mt-8" aria-labelledby="faq-title">
              <h2 id="faq-title" className="text-xl font-black text-[#012B53]">Frequently asked questions</h2>
              <div className="mt-3 space-y-3">
                {guide.faqs.map((f) => (
                  <div key={f.question} className={CARD}>
                    <h3 className="text-base font-black text-[#012B53]">{f.question}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-neutral-700">{f.answer}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="mt-8">
            <HelpBox onNavigate={onNavigate} onOpenEnquiry={onOpenEnquiry} topic={topic} />
          </div>
        </article>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          {standards.length > 0 && (
            <section className={CARD} aria-labelledby="g-std-title">
              <h2 id="g-std-title" className="text-base font-black text-[#012B53]">Certifications in this guide</h2>
              <ul className="mt-3 space-y-2">
                {standards.map((s) => (
                  <li key={s.slug}>
                    <InternalLink to={`/standards/${s.slug}`} onNavigate={onNavigate} className={`flex items-center justify-between gap-2 rounded-xl bg-[#EAF4FB] px-3 py-2.5 text-sm font-bold text-[#0C5A91] hover:bg-[#dcecf8] ${FOCUS}`}>
                      {s.code} certification <ChevronRight className="h-4 w-4 shrink-0" />
                    </InternalLink>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {guide.relatedCourses && guide.relatedCourses.length > 0 && (
            <section className={CARD} aria-labelledby="g-courses-title">
              <h2 id="g-courses-title" className="text-base font-black text-[#012B53]">Related training</h2>
              <ul className="mt-3 space-y-2">
                {guide.relatedCourses.map((c) => (
                  <li key={c.slug}>
                    <InternalLink to={`/training/${c.slug}`} onNavigate={onNavigate} className={`flex items-center justify-between gap-2 rounded-xl bg-[#EEF8E6] px-3 py-2.5 text-sm font-bold text-[#2E6B1F] hover:bg-[#e2f2d6] ${FOCUS}`}>
                      {c.title} <ChevronRight className="h-4 w-4 shrink-0" />
                    </InternalLink>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className={CARD} aria-labelledby="g-more-title">
            <h2 id="g-more-title" className="text-base font-black text-[#012B53]">More guides</h2>
            <ul className="mt-3 space-y-2.5">
              {more.map((g) => (
                <li key={g.slug}>
                  <InternalLink to={`/guides/${g.slug}`} onNavigate={onNavigate} className={`text-sm font-semibold leading-snug text-[#012B53] hover:text-[#0C5A91] hover:underline ${FOCUS}`}>
                    {g.title}
                  </InternalLink>
                </li>
              ))}
            </ul>
          </section>
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold ${FOCUS}`} style={{ background: '#25D366', color: '#FFFFFF' }}>
            <MessageCircle className="h-4 w-4" /> Ask us on WhatsApp
          </a>
        </aside>
      </div>
    </div>
  );
};
