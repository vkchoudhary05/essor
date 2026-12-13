import React, { useEffect, useState } from 'react';
import { getStandardBySlug, getRelatedStandards, getStandardFaqs } from '../../data/standardsData';
import { CertificationBadge } from '../home/CertificationBadge';
import { STANDARD_LOCAL_IMAGES, DEFAULT_STANDARD_VISUAL, AUDIT_CHECKPOINT_IMAGES } from '../../assets/standardImageAssets';
import { ShieldCheck, CheckCircle2, ChevronRight, ChevronDown, MessageCircle, Clock, ArrowRight, CheckSquare, Square } from 'lucide-react';

interface StandardDetailPageProps {
  slug: string;
  onNavigate: (path: string) => void;
  onOpenEnquiry: (standardName?: string) => void;
}

type Tab = 'OVERVIEW' | 'CHECKLIST' | 'DOCS' | 'ROADMAP' | 'FAQ';
const TABS: [Tab, string][] = [['OVERVIEW', 'Overview'], ['CHECKLIST', 'Self-check'], ['DOCS', 'Documents'], ['ROADMAP', 'Roadmap'], ['FAQ', 'FAQs']];

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const BLUE_BUTTON = `min-h-12 px-5 rounded-xl bg-[#012B53] hover:bg-[#0C5A91] text-white text-sm font-bold inline-flex items-center justify-center gap-2 ${FOCUS}`;
const WRAP = 'mx-auto max-w-6xl px-3 sm:px-6 lg:px-8';
const CARD = 'rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6';
const H2 = 'text-lg font-black text-[#012B53] sm:text-xl';

export const StandardDetailPage: React.FC<StandardDetailPageProps> = ({ slug, onNavigate, onOpenEnquiry }) => {
  const standard = getStandardBySlug(slug);
  const [tab, setTab] = useState<Tab>('OVERVIEW');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  useEffect(() => {
    window.scrollTo({ top: 0 });
    setTab('OVERVIEW');
    setChecked({});
    setOpenFaq(0);
  }, [slug]);

  // Structured data for search engines. Hooks must run before any early return.
  useEffect(() => {
    if (!standard) return;
    const site = 'https://www.essorcompliance.com';
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BreadcrumbList',
          itemListElement: [['Home', '/'], ['Standards', '/standards'], [standard.name, `/standards/${standard.slug}`]].map(
            ([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${site}${path}` })
          ),
        },
        {
          '@type': 'Service',
          name: `${standard.name} Audit Readiness Consulting`,
          serviceType: 'Food Safety Compliance Consulting',
          provider: { '@type': 'ProfessionalService', name: 'ESSOR Compliance Solutions' },
          areaServed: { '@type': 'Country', name: 'India' },
          description: standard.fullOverview,
          category: standard.categoryLabel,
        },
        {
          '@type': 'FAQPage',
          mainEntity: getStandardFaqs(standard).map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
        },
      ],
    });
    document.head.appendChild(script);
    return () => script.remove();
  }, [slug]);

  if (!standard) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <h1 className={H2}>Standard not found</h1>
        <button type="button" onClick={() => onNavigate('/standards')} className={`${BLUE_BUTTON} mt-4`}>View all standards</button>
      </div>
    );
  }

  const visual = STANDARD_LOCAL_IMAGES[standard.slug] || DEFAULT_STANDARD_VISUAL;
  const related = getRelatedStandards(standard, 3);
  const faqs = getStandardFaqs(standard);
  const done = Object.values(checked).filter(Boolean).length;
  const total = standard.keyClauses.length;
  const whatsapp = `https://wa.me/916395843850?text=${encodeURIComponent(`Hello ESSOR, I would like help with ${standard.name} (${standard.code}).`)}`;
  const checkpoints = [
    { image: AUDIT_CHECKPOINT_IMAGES.zoning, title: 'Hygiene zoning and drainage', text: 'Raw and finished area separation and cleanable food contact surfaces.' },
    { image: AUDIT_CHECKPOINT_IMAGES.swabTesting, title: 'Swabs and cleaning records', text: 'Environmental testing schedules and allergen cleaning records.' },
    { image: AUDIT_CHECKPOINT_IMAGES.traceability, title: 'Traceability and recall', text: 'Mock recalls linking raw materials to finished packs.' },
  ];

  return (
    <div className="min-h-screen bg-[#FAFBF9] pb-12 text-neutral-900">
      <nav aria-label="Breadcrumb" className="border-b border-neutral-200 bg-white">
        <div className={`${WRAP} flex items-center gap-2 overflow-x-auto whitespace-nowrap py-3 text-sm text-neutral-500`}>
          <button type="button" onClick={() => onNavigate('/')} className={FOCUS}>Home</button>
          <ChevronRight className="h-4 w-4 shrink-0" />
          <button type="button" onClick={() => onNavigate('/standards')} className={FOCUS}>Audit standards</button>
          <ChevronRight className="h-4 w-4 shrink-0" />
          <span aria-current="page" className="font-bold text-neutral-900">{standard.code}</span>
        </div>
      </nav>

      <header className={`${WRAP} pt-3 sm:pt-5`}>
        <div className="relative overflow-hidden rounded-2xl" style={{ background: '#012B53' }}>
          <img src={visual.hero} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(100deg, rgba(1,43,83,0.96) 0%, rgba(1,43,83,0.88) 55%, rgba(46,107,31,0.72) 100%)' }} />
          <div className="relative px-4 py-5 sm:px-7 sm:py-8">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-white p-1.5"><CertificationBadge badgeType={standard.badgeType} size="sm" /></div>
              <p className="text-sm font-bold" style={{ color: '#B7E56F' }}>
                {standard.categoryLabel} · {standard.edition}
              </p>
            </div>
            <h1 className="mt-3 text-2xl font-black tracking-tight sm:text-4xl" style={{ color: '#FFFFFF' }}>{standard.name}</h1>
            <p className="mt-2 max-w-2xl text-sm sm:text-base" style={{ color: '#E6F4EC' }}>{standard.tagline}</p>
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-bold" style={{ color: '#FFFFFF' }}>
              <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" />Typical preparation: {standard.typicalTimeline}</span>
              {standard.gfsiBenchmarked && <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4" />GFSI benchmarked</span>}
            </p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={() => onOpenEnquiry(standard.name)} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-bold ${FOCUS}`} style={{ background: '#B7E56F', color: '#012B53' }}>
                Book a gap assessment <ArrowRight className="h-4 w-4" />
              </button>
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/50 px-5 text-sm font-bold ${FOCUS}`} style={{ color: '#FFFFFF' }}>
                <MessageCircle className="h-4 w-4" /> WhatsApp an auditor
              </a>
            </div>
          </div>
        </div>
      </header>

      <main className={`${WRAP} space-y-4 pt-4`}>
        <div className="flex gap-2 overflow-x-auto p-1 [scrollbar-width:none]">
          {TABS.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)} className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-bold ${FOCUS} ${tab === key ? 'border-[#012B53] bg-[#012B53] text-white' : 'border-neutral-200 bg-white text-neutral-700'}`}>
              {label}
            </button>
          ))}
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-[2fr_1fr]">
          <section className={CARD}>
            {tab === 'OVERVIEW' && (
              <>
                <h2 className={H2}>What is {standard.code}?</h2>
                <p className="mt-2 text-sm leading-relaxed text-neutral-700 sm:text-base">{standard.fullOverview}</p>
                <p className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900"><strong className="block">Why it matters for your business</strong>{standard.commercialValue}</p>
                <h3 className="mt-4 text-sm font-black">Who it is for</h3>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {standard.targetIndustries.map((i) => <li key={i} className="rounded-lg bg-neutral-100 px-3 py-1.5 text-sm">{i}</li>)}
                </ul>
              </>
            )}

            {tab === 'CHECKLIST' && (
              <>
                <h2 className={H2}>How ready are you?</h2>
                <p className="mt-1 text-sm text-neutral-600">Tap what you already have in place. This is a rough guide, not an audit result.</p>
                <p aria-live="polite" className="mt-3 text-sm font-bold">{done} of {total} in place</p>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-neutral-100">
                  <div className="h-full bg-[#4C8E20] transition-[width]" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
                </div>
                <div className="mt-3 space-y-2">
                  {standard.keyClauses.map((clause, i) => (
                    <button key={i} type="button" aria-pressed={!!checked[i]} onClick={() => setChecked((c) => ({ ...c, [i]: !c[i] }))} className={`flex w-full gap-3 rounded-xl border p-3 text-left text-sm font-semibold ${FOCUS} ${checked[i] ? 'border-emerald-300 bg-emerald-50' : 'border-neutral-200'}`}>
                      {checked[i] ? <CheckSquare className="h-5 w-5 shrink-0 text-emerald-600" /> : <Square className="h-5 w-5 shrink-0 text-neutral-400" />}
                      {clause}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => onOpenEnquiry(standard.name)} className={`${BLUE_BUTTON} mt-4 w-full`}>Get an on-site check</button>
              </>
            )}

            {tab === 'DOCS' && (
              <>
                <h2 className={H2}>Documents to keep ready</h2>
                <ul className="mt-3 space-y-2">
                  {standard.mandatoryDocumentation.map((d) => (
                    <li key={d} className="flex gap-2.5 rounded-xl border border-neutral-200 p-3 text-sm"><CheckCircle2 className="h-5 w-5 shrink-0 text-[#3E7D25]" />{d}</li>
                  ))}
                </ul>
                <p className="mt-3 text-sm text-neutral-600">We help you draft, adapt and check these on your shop floor.</p>
              </>
            )}

            {tab === 'ROADMAP' && (
              <>
                <h2 className={H2}>Your preparation roadmap</h2>
                <ol className="mt-3 space-y-3">
                  {standard.essorRoadmap.map((s) => (
                    <li key={s.step} className="flex gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#012B53] text-sm font-black text-white">{s.step}</span>
                      <div className="min-w-0 flex-1 rounded-xl border border-neutral-200 p-3">
                        <h3 className="text-sm font-black">{s.phase}</h3>
                        <p className="mt-1 text-sm text-neutral-600">{s.action}</p>
                        <p className="mt-2 text-sm font-bold text-[#2E6B1F]">You get: {s.deliverable}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </>
            )}

            {tab === 'FAQ' && (
              <>
                <h2 className={H2}>Common questions</h2>
                <div className="mt-3 space-y-2">
                  {faqs.map((f, i) => (
                    <div key={f.question} className="overflow-hidden rounded-xl border border-neutral-200">
                      <button type="button" aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? null : i)} className={`flex min-h-12 w-full items-center justify-between gap-3 p-3 text-left text-sm font-bold ${FOCUS}`}>
                        {f.question}
                        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${openFaq === i ? 'rotate-180' : ''}`} />
                      </button>
                      {openFaq === i && <p className="border-t border-neutral-200 p-3 text-sm text-neutral-600">{f.answer}</p>}
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>

          <aside className={CARD}>
            <h2 className="text-base font-black text-[#012B53]">Related standards</h2>
            <div className="mt-3 space-y-2">
              {related.map((r) => (
                <button key={r.id} type="button" onClick={() => onNavigate(`/standards/${r.slug}`)} className={`flex min-h-12 w-full items-center gap-3 rounded-xl border border-neutral-200 p-2 text-left hover:border-[#4C8E20] ${FOCUS}`}>
                  <CertificationBadge badgeType={r.badgeType} size="sm" />
                  <span className="min-w-0 flex-1 truncate text-sm font-bold">{r.code}</span>
                  <ChevronRight className="h-4 w-4 shrink-0" />
                </button>
              ))}
            </div>
          </aside>
        </div>

        <section>
          <h2 className={H2}>Common floor checks</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {checkpoints.map((c) => (
              <article key={c.title} className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
                <img src={c.image} alt={c.title} loading="lazy" className="aspect-[16/9] w-full object-cover" />
                <div className="p-4">
                  <h3 className="text-sm font-black">{c.title}</h3>
                  <p className="mt-1 text-sm text-neutral-600">{c.text}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};