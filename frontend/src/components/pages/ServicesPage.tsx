import React, { useState } from 'react';
import { ArrowRight, ChevronRight, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { ServiceItem } from '../../types';

// Direct imports for reliable Vite bundling
import auditImg from '../../assets/images/audit_readiness_inspection_1791962115904.jpg';
import packagingImg from '../../assets/images/packaging_line_audit_1792395423537.jpg';
import labImg from '../../assets/images/food_factory_lab_testing_1791965811882.jpg';
import produceImg from '../../assets/images/fresh_produce_inspection_1792395403170.jpg';
import trainingImg from '../../assets/images/corporate_training_seminar_1792395440966.jpg';
import kitchenImg from '../../assets/images/kitchen_hygiene_audit_1792394924443.jpg';

interface ServicesPageProps {
  services: ServiceItem[];
  onNavigate: (path: string) => void;
  onOpenEnquiry: (service?: string) => void;
}

// Order matches the order of the services list
const PHOTOS = [auditImg, packagingImg, trainingImg, labImg, produceImg, kitchenImg];

const AUDITS = [
  { name: 'Gap audit', when: 'You are preparing for a certification for the first time.', desc: 'We compare your current system with the standard and give you a clear roadmap.' },
  { name: 'Internal audit', when: 'An external audit is coming up.', desc: 'We check that your system works and meets requirements, and show where to improve.' },
  { name: 'Process audit', when: 'One production process needs a close look.', desc: 'We review the process from start to end, including CCPs, limits and parameters.' },
  { name: 'Product audit', when: 'You need to confirm a product meets specification.', desc: 'We check products or components against specifications, client and regulatory requirements.' },
  { name: 'Supplier audit', when: 'You want to verify a vendor.', desc: 'We visit the supplier and check quality, environmental, food safety and delivery criteria.' },
];

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const BLUE_BUTTON = `min-h-11 px-5 rounded-xl bg-[#012B53] hover:bg-[#0C5A91] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${FOCUS}`;
const WRAP = 'mx-auto max-w-7xl 2xl:max-w-[1536px] px-3 sm:px-6 lg:px-8';

export const ServicesPage: React.FC<ServicesPageProps> = ({ services, onNavigate, onOpenEnquiry }) => {
  const [auditIndex, setAuditIndex] = useState(0);
  const audit = AUDITS[auditIndex];

  const openDetails = (slug: string) => {
    if (slug === 'training-capability') onNavigate('/training');
    else if (slug === 'digital-compliance') onNavigate('/digital-compliance');
    else onNavigate(`/services/${slug}`);
  };

  return (
    <div className="w-full bg-[#FAFBF9] pb-12">
      <nav aria-label="Breadcrumb" className="border-b border-neutral-200 bg-white">
        <div className={`${WRAP} flex items-center gap-2 py-3 text-sm text-neutral-500`}>
          <button type="button" onClick={() => onNavigate('/')} className={`hover:text-[#012B53] ${FOCUS}`}>Home</button>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          <span aria-current="page" className="font-bold text-neutral-900">Services</span>
        </div>
      </nav>

      <header className={`${WRAP} pt-3 sm:pt-5`}>
        <div className="relative overflow-hidden rounded-2xl" style={{ background: '#012B53' }}>
          <img src={auditImg} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(100deg, rgba(1,43,83,0.96) 0%, rgba(1,43,83,0.86) 55%, rgba(46,107,31,0.7) 100%)' }} />
          <div className="relative px-4 py-5 sm:px-7 sm:py-8">
            {/* Inline colours stop global CSS from hiding text on the photo */}
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl" style={{ color: '#FFFFFF' }}>
              Food safety audit services you can act on
            </h1>
            <p className="mt-1.5 max-w-xl text-sm sm:text-base" style={{ color: '#E6F4EC' }}>
              IRCA &amp; Exemplar Global certified lead auditors help food businesses with gap audits, internal audits, supplier audits, EIA export readiness, certification preparation, factory hygiene and team training.
            </p>
            <button
              type="button"
              onClick={() => onOpenEnquiry()}
              className={`mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-full px-5 text-sm font-bold hover:brightness-95 ${FOCUS}`}
              style={{ background: '#B7E56F', color: '#012B53' }}
            >
              Talk to an auditor <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Practical chooser */}
      <section className={`${WRAP} pt-5`}>
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6">
          <h2 className="text-xl font-black text-[#012B53] sm:text-2xl">Which audit do you need?</h2>
          <p className="mt-1 text-sm text-neutral-600">Tap the situation that sounds like yours.</p>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              {AUDITS.map((a, i) => (
                <button
                  key={a.name}
                  type="button"
                  aria-pressed={auditIndex === i}
                  onClick={() => setAuditIndex(i)}
                  className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm font-bold ${FOCUS} ${
                    auditIndex === i ? 'border-[#012B53] bg-[#012B53] text-white' : 'border-neutral-200 text-neutral-700 hover:border-[#4C8E20]'
                  }`}
                >
                  {a.when}
                  <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              ))}
            </div>
            <div aria-live="polite" className="flex flex-col items-start justify-center rounded-xl border border-emerald-200 bg-emerald-50 p-5">
              <p className="text-sm font-bold text-[#2E6B1F]">We suggest</p>
              <h3 className="mt-1 text-2xl font-black text-[#012B53]">{audit.name}</h3>
              <p className="mt-2 text-sm text-neutral-700 sm:text-base">{audit.desc}</p>
              <button type="button" onClick={() => onOpenEnquiry(audit.name)} className={`${BLUE_BUTTON} mt-4 w-full sm:w-auto`}>
                Ask about this audit <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className={`${WRAP} pt-8`}>
        <h2 className="text-xl font-black text-[#012B53] sm:text-2xl">Our services</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((srv, idx) => (
            <article key={srv.id} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition-[border-color,box-shadow] hover:border-[#4C8E20] hover:shadow-xl">
              <div className="relative aspect-[16/9] bg-neutral-100">
                <img src={PHOTOS[idx % PHOTOS.length]} alt={srv.title} loading="lazy" className="h-full w-full object-cover" />
              </div>
              <div className="flex flex-1 flex-col p-4 sm:p-5">
                <h3 className="text-lg font-black leading-snug text-neutral-900">{srv.title}</h3>
                <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-neutral-600">{srv.fullDescription}</p>
                {!!srv.applicableStandards?.length && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {srv.applicableStandards.map((std) => (
                      <span key={std} className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-bold text-neutral-800">{std}</span>
                    ))}
                  </div>
                )}
                <ul className="mt-4 space-y-2 border-t border-neutral-100 pt-4">
                  {srv.deliverables.slice(0, 4).map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-neutral-700">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3E7D25]" aria-hidden="true" />{item}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex flex-wrap gap-2 pt-5">
                  <button type="button" onClick={() => onOpenEnquiry(srv.slug)} className={`${BLUE_BUTTON} flex-1`}>Request proposal</button>
                  <button type="button" onClick={() => openDetails(srv.slug)} className={`min-h-11 flex-1 rounded-xl border border-neutral-200 px-4 text-sm font-bold text-[#012B53] hover:bg-blue-50 ${FOCUS}`}>Details</button>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-8 flex items-start gap-3 rounded-2xl border border-neutral-200 bg-white p-4 text-sm text-neutral-700">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#3E7D25]" aria-hidden="true" />
          <p>
            <strong className="block text-neutral-900">Our advisory scope and independence</strong>
            ESSOR Compliance Solutions provides gap assessments, implementation coaching, mock audits and managed compliance routines.
            Official third-party certification is awarded only by independent accredited certification bodies.
          </p>
        </div>
      </section>
    </div>
  );
};
