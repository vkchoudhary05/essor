import React from 'react';
import { ArrowRight, Building2, CheckCircle2, ChevronRight, Factory, MapPin, MessageCircle, Phone } from 'lucide-react';
import { SERVICE_AREAS, getServiceArea } from '../../data/locations';
import { AUDIT_STANDARDS } from '../../data/standardsData';
import { TrainingCourse } from '../../types';
import { courseDisplayTitle } from '../../data/seoPages';
import { getCoursePricing } from '../common/TrainingBookingModal';
import { InternalLink } from '../common/InternalLink';

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const WRAP = 'mx-auto max-w-6xl px-3 sm:px-6 lg:px-8';
const CARD = 'rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6';
const H2 = 'text-lg font-black text-[#012B53] sm:text-xl';

interface PageProps {
  onNavigate: (path: string) => void;
  onOpenEnquiry: (topic?: string) => void;
}

const areaPath = (slug: string) => `/food-safety-consultant/${slug}`;

const Crumbs: React.FC<{ onNavigate: (p: string) => void; current: string; withList?: boolean }> = ({ onNavigate, current, withList }) => (
  <nav aria-label="Breadcrumb" className="border-b border-neutral-200 bg-white">
    <div className={`${WRAP} flex items-center gap-2 overflow-x-auto whitespace-nowrap py-3 text-sm text-neutral-500`}>
      <InternalLink to="/" onNavigate={onNavigate} className={FOCUS}>Home</InternalLink>
      <ChevronRight className="h-4 w-4 shrink-0" />
      {withList && (
        <>
          <InternalLink to="/areas-we-serve" onNavigate={onNavigate} className={FOCUS}>Areas we serve</InternalLink>
          <ChevronRight className="h-4 w-4 shrink-0" />
        </>
      )}
      <span aria-current="page" className="font-bold text-neutral-900">{current}</span>
    </div>
  </nav>
);

/** /areas-we-serve: every area with its own page. */
export const AreasPage: React.FC<PageProps> = ({ onNavigate, onOpenEnquiry }) => {
  const byState = SERVICE_AREAS.reduce<Record<string, typeof SERVICE_AREAS>>((acc, a) => {
    (acc[a.state] = acc[a.state] || []).push(a);
    return acc;
  }, {});
  return (
    <div className="min-h-screen bg-[#FAFBF9] pb-12 text-neutral-900">
      <Crumbs onNavigate={onNavigate} current="Areas we serve" />
      <div className={`${WRAP} pt-6 sm:pt-10`}>
        <p className="flex items-center gap-2 text-sm font-bold text-[#2E6B1F]"><MapPin className="h-4 w-4" aria-hidden="true" />On site and online</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-[#012B53] sm:text-4xl">Food Safety Consultants Near You</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-600 sm:text-base">
          ESSOR works with food manufacturers, exporters, brands, hotels and kitchens in India's main food business cities and industrial belts, with certification support, audits and training at your site and online.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(byState).map(([state, areas]) => (
            <section key={state} className={CARD} aria-label={state}>
              <h2 className="text-base font-black text-[#012B53]">{state}</h2>
              <ul className="mt-3 space-y-2">
                {areas.map((a) => (
                  <li key={a.slug}>
                    <InternalLink to={areaPath(a.slug)} onNavigate={onNavigate} className={`flex items-center justify-between gap-2 rounded-xl bg-[#EAF4FB] px-3 py-2.5 text-sm font-bold text-[#0C5A91] hover:bg-[#dcecf8] ${FOCUS}`}>
                      <span>Food safety consultant in {a.name}</span>
                      <ChevronRight className="h-4 w-4 shrink-0" />
                    </InternalLink>
                    {a.altNames && a.altNames.length > 0 && (
                      <p className="mt-1 px-1 text-xs text-neutral-500">Also covering {a.altNames.join(', ')}</p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className="mt-6 text-sm text-neutral-600">
          Somewhere else in India?{' '}
          <button type="button" onClick={() => onOpenEnquiry('Food safety consulting')} className={`font-bold text-[#0C5A91] underline ${FOCUS}`}>Tell us where you are</button>. We work across the country.
        </p>
      </div>
    </div>
  );
};

/** /food-safety-consultant/<slug>: one area. */
export const AreaDetailPage: React.FC<PageProps & { slug: string; courses: TrainingCourse[] }> = ({ slug, courses, onNavigate, onOpenEnquiry }) => {
  const area = getServiceArea(slug);
  if (!area) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className={H2}>Area not found</h1>
        <InternalLink to="/areas-we-serve" onNavigate={onNavigate} className={`inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#012B53] px-5 text-sm font-bold text-white ${FOCUS}`}>
          See all areas we serve <ArrowRight className="h-4 w-4" />
        </InternalLink>
      </div>
    );
  }

  const standards = area.standards
    .map((s) => AUDIT_STANDARDS.find((std) => std.slug === s))
    .filter((s): s is (typeof AUDIT_STANDARDS)[number] => !!s);
  const nearby = area.nearby.map(getServiceArea).filter((a): a is NonNullable<typeof a> => !!a);
  const topCourses = courses
    .filter((c) => c.status === 'PUBLISHED' && /auditor|haccp|fssc|brc|iso/i.test(c.title))
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .slice(0, 5);
  const whatsapp = `https://wa.me/916395843850?text=${encodeURIComponent(`Hello ESSOR, we are a food business in ${area.name} and would like help with food safety certification.`)}`;

  return (
    <div className="min-h-screen bg-[#FAFBF9] pb-12 text-neutral-900">
      <Crumbs onNavigate={onNavigate} current={area.name} withList />

      <header className={`${WRAP} pt-3 sm:pt-5`}>
        <div className="rounded-2xl px-4 py-6 sm:px-8 sm:py-9" style={{ background: 'linear-gradient(100deg, #012B53 0%, #0C4A7A 60%, #2E6B1F 100%)' }}>
          <p className="flex items-center gap-1.5 text-sm font-bold" style={{ color: '#B7E56F' }}>
            <MapPin className="h-4 w-4" aria-hidden="true" />{area.name}{area.state !== area.name ? `, ${area.state}` : ''}
          </p>
          <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-4xl" style={{ color: '#FFFFFF' }}>Food Safety Consultant in {area.name}</h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed sm:text-base" style={{ color: '#E6F4EC' }}>{area.intro[0]}</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <button type="button" onClick={() => onOpenEnquiry(`Food safety consulting in ${area.name}`)} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-bold ${FOCUS}`} style={{ background: '#B7E56F', color: '#012B53' }}>
              Book a free assessment <ArrowRight className="h-4 w-4" />
            </button>
            <a href="tel:+916395843850" className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/50 px-5 text-sm font-bold ${FOCUS}`} style={{ color: '#FFFFFF' }}>
              <Phone className="h-4 w-4" /> +91 63958 43850
            </a>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/50 px-5 text-sm font-bold ${FOCUS}`} style={{ color: '#FFFFFF' }}>
              <MessageCircle className="h-4 w-4" /> WhatsApp
            </a>
          </div>
        </div>
      </header>

      <div className={`${WRAP} mt-5 grid gap-5 lg:grid-cols-[1fr_320px]`}>
        <div className="space-y-5">
          <section className={CARD} aria-labelledby="area-about">
            <h2 id="area-about" className={H2}>Food safety support for {area.name} food businesses</h2>
            {area.intro.slice(1).map((p) => <p key={p} className="mt-3 text-[15px] leading-relaxed text-neutral-700">{p}</p>)}
            <h3 className="mt-5 flex items-center gap-2 text-base font-black text-[#012B53]"><CheckCircle2 className="h-4 w-4 text-[#3E7D25]" aria-hidden="true" />What businesses here ask us for</h3>
            <ul className="mt-2 space-y-2">
              {area.needs.map((n) => (
                <li key={n} className="flex gap-2 text-[15px] text-neutral-700"><span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#3E7D25]" />{n}</li>
              ))}
            </ul>
          </section>

          <div className="grid gap-5 sm:grid-cols-2">
            <section className={CARD} aria-labelledby="area-ind">
              <h2 id="area-ind" className="flex items-center gap-2 text-base font-black text-[#012B53]"><Factory className="h-4 w-4" aria-hidden="true" />Industries we work with</h2>
              <ul className="mt-3 space-y-1.5 text-sm text-neutral-700">{area.industries.map((i) => <li key={i}>{i}</li>)}</ul>
            </section>
            <section className={CARD} aria-labelledby="area-places">
              <h2 id="area-places" className="flex items-center gap-2 text-base font-black text-[#012B53]"><Building2 className="h-4 w-4" aria-hidden="true" />Areas covered</h2>
              <ul className="mt-3 space-y-1.5 text-sm text-neutral-700">{area.places.map((i) => <li key={i}>{i}</li>)}</ul>
            </section>
          </div>

          <section aria-labelledby="area-faq">
            <h2 id="area-faq" className={H2}>Questions from {area.name}</h2>
            <div className="mt-3 space-y-3">
              {area.faqs.map((f) => (
                <div key={f.question} className={CARD}>
                  <h3 className="text-base font-black text-[#012B53]">{f.question}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-neutral-700">{f.answer}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-5">
          <section className={CARD} aria-labelledby="area-std">
            <h2 id="area-std" className="text-base font-black text-[#012B53]">Certifications in {area.name}</h2>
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
          {topCourses.length > 0 && (
            <section className={CARD} aria-labelledby="area-courses">
              <h2 id="area-courses" className="text-base font-black text-[#012B53]">Training for your team</h2>
              <ul className="mt-3 space-y-2.5">
                {topCourses.map((c) => (
                  <li key={c.id}>
                    <InternalLink to={`/training/${c.slug}`} onNavigate={onNavigate} className={`block text-sm font-semibold leading-snug text-[#012B53] hover:text-[#0C5A91] hover:underline ${FOCUS}`}>
                      {courseDisplayTitle(c)}
                      <span className="block text-xs font-normal text-neutral-500">{c.duration || 'Flexible'} · {getCoursePricing(c).finalPriceLabel} · online or on site</span>
                    </InternalLink>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {nearby.length > 0 && (
            <section className={CARD} aria-labelledby="area-near">
              <h2 id="area-near" className="text-base font-black text-[#012B53]">Nearby</h2>
              <ul className="mt-3 space-y-2">
                {nearby.map((a) => (
                  <li key={a.slug}>
                    <InternalLink to={areaPath(a.slug)} onNavigate={onNavigate} className={`text-sm font-semibold text-[#0C5A91] hover:underline ${FOCUS}`}>
                      Food safety consultant in {a.name}
                    </InternalLink>
                  </li>
                ))}
              </ul>
              <InternalLink to="/areas-we-serve" onNavigate={onNavigate} className={`mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#2E6B1F] hover:underline ${FOCUS}`}>
                All areas <ArrowRight className="h-4 w-4" />
              </InternalLink>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
};
