import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ChevronRight, CheckCircle2, ArrowRight, BadgeCheck } from 'lucide-react';
import { ServiceItem } from '../../types';

// Direct image imports for reliable Vite bundling
import auditImg from '../../assets/images/audit_readiness_inspection_1791962115904.jpg';
import packagingImg from '../../assets/images/packaging_line_audit_1792395423537.jpg';
import labImg from '../../assets/images/food_factory_lab_testing_1791965811882.jpg';
import produceImg from '../../assets/images/fresh_produce_inspection_1792395403170.jpg';
import trainingImg from '../../assets/images/corporate_training_seminar_1792395440966.jpg';
import kitchenImg from '../../assets/images/kitchen_hygiene_audit_1792394924443.jpg';

gsap.registerPlugin(ScrollTrigger);

// Order matches the order of the services list
const SERVICE_IMAGES = [auditImg, packagingImg, trainingImg, labImg, produceImg, kitchenImg];

// Brand gradient from the Essor logo colours
const BRAND_GRADIENT = 'linear-gradient(120deg, #012B53 0%, #0F4C5C 50%, #2E6B1F 100%)';

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E7D25]';

interface ServicesSectionProps {
  services: ServiceItem[];
  onNavigate: (path: string) => void;
  onOpenEnquiry: (service?: string) => void;
}

export const ServicesSection: React.FC<ServicesSectionProps> = ({ services, onNavigate, onOpenEnquiry }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      if (!gridRef.current?.children.length) return;
      gsap.from(gridRef.current.children, {
        opacity: 0,
        y: 25,
        duration: 0.6,
        stagger: 0.08,
        ease: 'power2.out',
        scrollTrigger: { trigger: gridRef.current, start: 'top 90%', once: true },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [services.length]);

  return (
    <section
      ref={sectionRef}
      id="services-section"
      aria-labelledby="services-title"
      className="py-10 sm:py-14 lg:py-20 bg-white border-b border-emerald-900/10 overflow-hidden"
    >
      <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
        <header className="max-w-3xl mb-8">
          <p className="inline-flex items-center gap-1.5 text-sm font-bold text-[#3E7D25] mb-2">
            <BadgeCheck className="w-4 h-4" aria-hidden="true" />
            IRCA &amp; Exemplar Global certified lead auditors
          </p>
          <h2 id="services-title" className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#012B53] tracking-tight leading-tight">
            Hands-on audit and food safety support for your plant
          </h2>
          <p className="text-sm sm:text-base text-neutral-600 mt-3">
            Essor Compliance Solutions supports you with FSSAI licensing, audit readiness, factory floor
            hygiene checks, microbiology testing and staff training. Choose exactly what you need.
          </p>
        </header>

        <div ref={gridRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          {services.map((srv, idx) => (
            <article
              key={srv.id}
              className="group min-w-0 flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white hover:border-[#3E7D25] hover:shadow-xl transition-[border-color,box-shadow] duration-300"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-neutral-100">
                <img
                  src={SERVICE_IMAGES[idx % SERVICE_IMAGES.length]}
                  alt={srv.title}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute top-3 left-3 text-xs font-bold capitalize text-neutral-900 bg-white/95 px-2.5 py-1 rounded-md">
                  {srv.category.replace(/_/g, ' ').toLowerCase()}
                </span>
              </div>
              <div className="h-1" style={{ background: BRAND_GRADIENT }} />

              <div className="p-4 sm:p-5 flex-1 flex flex-col">
                <h3 className="text-lg font-bold text-neutral-900 leading-snug">{srv.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">{srv.shortDescription}</p>

                <ul className="mt-4 pt-4 space-y-2 border-t border-neutral-100">
                  {srv.deliverables.slice(0, 3).map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-neutral-700">
                      <CheckCircle2 className="w-4 h-4 text-[#3E7D25] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/services/${srv.slug}`)}
                    className={`flex-1 min-w-[120px] min-h-11 rounded-xl border border-neutral-200 text-sm font-bold text-neutral-900 hover:bg-neutral-50 inline-flex items-center justify-center gap-1 ${FOCUS}`}
                  >
                    Learn details <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenEnquiry(srv.slug)}
                    className={`flex-1 min-w-[120px] min-h-11 rounded-xl bg-[#012B53] hover:bg-[#2E6B1F] text-white text-sm font-bold transition-colors ${FOCUS}`}
                  >
                    Enquire now
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Inline text colours stop global CSS from hiding text on the gradient */}
        <div
          className="mt-10 p-5 sm:p-8 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-5"
          style={{ background: BRAND_GRADIENT }}
        >
          <div>
            <h3 className="text-lg sm:text-xl font-bold" style={{ color: '#FFFFFF' }}>
              Need a custom compliance assessment for your facility?
            </h3>
            <p className="text-sm mt-2 max-w-2xl" style={{ color: '#E6F4EC' }}>
              Our auditors plan preparation and hygiene visits around your facility size, processing line and
              target standard (ISO 22000, FSSC 22000, BRCGS, HACCP, GMP).
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenEnquiry()}
            className="w-full md:w-auto shrink-0 min-h-12 px-6 rounded-xl bg-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={{ color: '#012B53' }}
          >
            Talk to an auditor <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
};