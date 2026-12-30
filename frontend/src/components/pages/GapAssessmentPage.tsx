import React from 'react';
import { ArrowRight, CheckCircle2, ChevronRight, ClipboardCheck, MessageCircle, Phone } from 'lucide-react';
import { GAP_ASSESSMENT as G } from '../../data/gapAssessment';
import { SERVICE_AREAS } from '../../data/locations';
import { InternalLink } from '../common/InternalLink';

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const WRAP = 'mx-auto max-w-6xl px-3 sm:px-6 lg:px-8';
const CARD = 'rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6';
const H2 = 'text-lg font-black text-[#012B53] sm:text-xl';

interface Props {
  onNavigate: (path: string) => void;
  onOpenEnquiry: (topic?: string) => void;
}

const WHATSAPP = `https://wa.me/916395843850?text=${encodeURIComponent('Hello ESSOR, we would like a food safety gap assessment for our site.')}`;

/** /food-safety-gap-assessment */
export const GapAssessmentPage: React.FC<Props> = ({ onNavigate, onOpenEnquiry }) => (
  <div className="min-h-screen bg-[#FAFBF9] pb-12 text-neutral-900">
    <nav aria-label="Breadcrumb" className="border-b border-neutral-200 bg-white">
      <div className={`${WRAP} flex items-center gap-2 overflow-x-auto whitespace-nowrap py-3 text-sm text-neutral-500`}>
        <InternalLink to="/" onNavigate={onNavigate} className={FOCUS}>Home</InternalLink>
        <ChevronRight className="h-4 w-4 shrink-0" />
        <InternalLink to="/services" onNavigate={onNavigate} className={FOCUS}>Services</InternalLink>
        <ChevronRight className="h-4 w-4 shrink-0" />
        <span aria-current="page" className="font-bold text-neutral-900">Gap assessment</span>
      </div>
    </nav>

    <header className={`${WRAP} pt-3 sm:pt-5`}>
      <div className="rounded-2xl px-4 py-6 sm:px-8 sm:py-9" style={{ background: 'linear-gradient(100deg, #012B53 0%, #0C4A7A 60%, #2E6B1F 100%)' }}>
        <p className="flex items-center gap-1.5 text-sm font-bold" style={{ color: '#B7E56F' }}>
          <ClipboardCheck className="h-4 w-4" aria-hidden="true" />FSSC 22000 · ISO 22000 · BRCGS · HACCP · FSSAI
        </p>
        <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-4xl" style={{ color: '#FFFFFF' }}>{G.h1}</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed sm:text-base" style={{ color: '#E6F4EC' }}>{G.lead}</p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button type="button" onClick={() => onOpenEnquiry('Food safety gap assessment')} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-bold ${FOCUS}`} style={{ background: '#B7E56F', color: '#012B53' }}>
            Book a gap assessment <ArrowRight className="h-4 w-4" />
          </button>
          <a href="tel:+916395843850" className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/50 px-5 text-sm font-bold ${FOCUS}`} style={{ color: '#FFFFFF' }}>
            <Phone className="h-4 w-4" /> +91 63958 43850
          </a>
          <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/50 px-5 text-sm font-bold ${FOCUS}`} style={{ color: '#FFFFFF' }}>
            <MessageCircle className="h-4 w-4" /> WhatsApp
          </a>
        </div>
      </div>
    </header>

    <div className={`${WRAP} mt-5 space-y-5`}>
      <section className={CARD} aria-labelledby="ga-what">
        <h2 id="ga-what" className={H2}>What is a food safety gap assessment?</h2>
        {G.what.map((p) => <p key={p} className="mt-3 text-[15px] leading-relaxed text-neutral-700">{p}</p>)}
      </section>

      <section aria-labelledby="ga-std">
        <h2 id="ga-std" className={H2}>Gap assessments we carry out</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {G.standards.map((s) => (
            <InternalLink key={s.slug} to={`/standards/${s.slug}`} onNavigate={onNavigate} className={`group flex flex-col ${CARD} transition-shadow hover:shadow-md ${FOCUS}`}>
              <h3 className="text-base font-black text-[#012B53] group-hover:text-[#0C5A91]">{s.name}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-neutral-600">{s.text}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#2E6B1F]">About this standard <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
            </InternalLink>
          ))}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={CARD} aria-labelledby="ga-get">
          <h2 id="ga-get" className={H2}>What you get</h2>
          <ul className="mt-3 space-y-2">
            {G.deliverables.map((d) => (
              <li key={d} className="flex gap-2 text-[15px] text-neutral-700"><CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#3E7D25]" aria-hidden="true" />{d}</li>
            ))}
          </ul>
        </section>
        <section className={CARD} aria-labelledby="ga-how">
          <h2 id="ga-how" className={H2}>How it works</h2>
          <ol className="mt-3 space-y-3">
            {G.steps.map((s, i) => (
              <li key={s.title} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#012B53] text-xs font-black text-white">{i + 1}</span>
                <span className="text-[15px] text-neutral-700"><strong className="text-[#012B53]">{s.title}.</strong> {s.text}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section aria-labelledby="ga-faq">
        <h2 id="ga-faq" className={H2}>Gap assessment questions</h2>
        <div className="mt-3 space-y-3">
          {G.faqs.map((f) => (
            <div key={f.question} className={CARD}>
              <h3 className="text-base font-black text-[#012B53]">{f.question}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-neutral-700">{f.answer}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={CARD} aria-labelledby="ga-areas">
        <h2 id="ga-areas" className="text-base font-black text-[#012B53]">On site in India's main food business cities</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {SERVICE_AREAS.map((a) => (
            <InternalLink key={a.slug} to={`/food-safety-consultant/${a.slug}`} onNavigate={onNavigate} className={`rounded-full bg-[#EAF4FB] px-3 py-1.5 text-xs font-bold text-[#0C5A91] hover:bg-[#dcecf8] ${FOCUS}`}>
              {a.name}
            </InternalLink>
          ))}
        </div>
      </section>
    </div>
  </div>
);
