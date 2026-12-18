import React, { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import {
  ArrowRight,
  ShieldCheck,
  Phone,
  Microscope,
  Factory,
  Apple,
  GraduationCap
} from 'lucide-react';
import { CMSContent, ServiceItem, TrainingCourse } from '../../types';

import desktopHeroFoodSafetyImage from '../../assets/images/ESSOR_food_safety_hero_1920x900.png';
import mobileHeroFoodSafetyImage from '../../assets/images/Food Safety Inspectors in Action.png';

// services/courses are kept in the props type so parent components that still
// pass them don't break, but the hero no longer uses them (search bar removed).
interface HeroSectionProps {
  cms: CMSContent;
  services?: ServiceItem[];
  courses?: TrainingCourse[];
  onNavigate: (path: string) => void;
  onOpenEnquiry: (initialService?: string) => void;
  onOpenCertModal?: () => void;
}

const WORDS = ['FSSAI-ready.', 'HACCP-ready.', 'Audit-ready.'];

export const HeroSection: React.FC<HeroSectionProps> = ({ onNavigate, onOpenEnquiry }) => {
  const rootRef = useRef<HTMLElement>(null);
  const [wordIdx, setWordIdx] = useState(0);

  // Rotating outcome word in the headline
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setWordIdx((i) => (i + 1) % WORDS.length), 2800);
    return () => clearInterval(id);
  }, []);

  // Entrance: badge, headline lines, then the rest
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .from('.h-badge', { opacity: 0, y: -10, duration: 0.5 })
        .from('.h-line', { yPercent: 110, duration: 0.8, stagger: 0.12 }, '-=0.2')
        .from('.h-fade', { opacity: 0, y: 14, duration: 0.5, stagger: 0.08 }, '-=0.4');
    }, rootRef);
    return () => ctx.revert();
  }, []);

  const ctaClass =
    'inline-flex items-center justify-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold sm:rounded-xl sm:py-3 sm:text-sm active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E7D25] sm:px-6';
  // On phones the text sits below the photo on a plain background, so it needs no panel.
  const textBg = 'inline-block';

  return (
    <section
      ref={rootRef}
      className="relative w-full overflow-x-clip border-b border-[#012B53]/10 bg-[#F4F8F5] pb-6 pt-0 sm:pb-12 sm:pt-2"
    >
      <style>{`
        @keyframes essor-sweep{0%{transform:translateX(-120%)}60%,100%{transform:translateX(320%)}}
        .essor-sheen{position:relative;overflow:hidden}
        .essor-sheen::after{content:"";position:absolute;inset:0;width:40%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.45),transparent);animation:essor-sweep 3.6s ease-in-out infinite}
        @keyframes essor-ring{0%{box-shadow:0 0 0 0 rgba(117,183,43,.55)}70%,100%{box-shadow:0 0 0 12px rgba(117,183,43,0)}}
        @keyframes essor-cap{0%,70%,100%{transform:rotate(0) translateY(0)}78%{transform:rotate(-12deg) translateY(-3px)}86%{transform:rotate(10deg) translateY(-3px)}94%{transform:rotate(-4deg)}}
        @keyframes essor-ring-navy{0%{box-shadow:0 0 0 0 rgba(12,90,145,.5)}70%,100%{box-shadow:0 0 0 12px rgba(12,90,145,0)}}
        @keyframes essor-phone{0%,60%,100%{transform:rotate(0)}66%{transform:rotate(-16deg)}72%{transform:rotate(14deg)}78%{transform:rotate(-12deg)}84%{transform:rotate(10deg)}90%{transform:rotate(-4deg)}}
        .essor-pulse{animation:essor-ring 2.4s ease-out infinite}
        .essor-pulse-navy{animation:essor-ring-navy 2.4s ease-out 1.2s infinite}
        .essor-ring-phone{animation:essor-phone 3.2s ease-in-out infinite;transform-origin:50% 50%}
        .essor-cap{animation:essor-cap 3.2s ease-in-out infinite}
        @keyframes essor-swap{0%{opacity:0;transform:translateY(60%)}100%{opacity:1;transform:none}}
        .essor-swap{display:block;animation:essor-swap .55s cubic-bezier(.2,.8,.2,1)}
        @media (max-width:639px){.essor-hero-photo{-webkit-mask-image:linear-gradient(to bottom,#000 62%,transparent 100%);mask-image:linear-gradient(to bottom,#000 62%,transparent 100%)}}
        /* Phones only: the photo glides slowly left to right and back, zoomed 12% so its edges never show.
           On tablets and desktops the photo stays still. */
        @keyframes essor-pan{from{transform:scale(1.12) translateX(-4.5%)}to{transform:scale(1.12) translateX(4.5%)}}
        @media (max-width:639px){.essor-hero-img{animation:essor-pan 16s ease-in-out infinite alternate;will-change:transform;transform-origin:center}}
        @media (prefers-reduced-motion:reduce){.essor-sheen::after,.essor-swap,.essor-pulse,.essor-pulse-navy,.essor-ring-phone,.essor-cap,.essor-hero-img{animation:none}}
      `}</style>

      {/* Photo: on phones a band of its own above the text, so nothing covers it;
          on larger screens the wide image sits behind the text as before. */}
      <picture className="essor-hero-photo pointer-events-none relative block h-[320px] select-none overflow-hidden sm:absolute sm:inset-0 sm:h-auto">
        <source media="(max-width: 639px)" srcSet={mobileHeroFoodSafetyImage} />
        <img
          src={desktopHeroFoodSafetyImage}
          alt="Food safety professional performing a quality check in a hygienic food production facility"
          className="essor-hero-img h-full w-full object-cover object-[center_32%] sm:object-[right_top]"
        />
      </picture>
      <div className="absolute inset-0 hidden sm:block bg-gradient-to-b sm:from-[#F8FAFC]/68 sm:via-[#F8FAFC]/28 sm:to-[#F8FAFC]/50 md:bg-gradient-to-r md:from-[#F8FAFC]/85 md:via-[#F8FAFC]/25 md:to-transparent" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:min-h-0 sm:content-start sm:py-2 lg:min-h-[calc(100svh-6rem)] lg:pt-2">
          <div className="-mt-5 max-w-3xl space-y-3 text-left sm:mt-0 sm:-translate-y-2 sm:space-y-6">
            {/* Badge */}
            <div className="h-badge inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-emerald-300 bg-white/90 py-1.5 pl-3 pr-3.5 shadow-sm backdrop-blur">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#75B72B] opacity-70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#3E7D25]" />
              </span>
              <ShieldCheck className="hidden h-4 w-4 text-[#3E7D25] sm:block" aria-hidden="true" />
              <span className="text-xs font-extrabold text-neutral-900 sm:text-xs">
                <span className="sm:hidden">Food safety experts</span>
                <span className="hidden sm:inline">Food safety &amp; compliance experts</span>
              </span>
            </div>

            {/* Headline */}
            <h1 className="text-[1.5rem] font-black leading-[1.08] tracking-tight text-[#012B53] sm:text-5xl md:text-6xl">
              <span className="block overflow-hidden pb-1"><span className={`h-line ${textBg}`}>Food safety audit &amp;</span></span>
              <span className="block overflow-hidden pb-1"><span className={`h-line ${textBg}`}>compliance consulting.</span></span>
              <span className="block overflow-hidden pb-2" aria-live="off">
                <span className={`h-line ${textBg}`}>
                  <span
                    key={wordIdx}
                    className="essor-swap bg-gradient-to-r from-[#0C5A91] to-[#3E7D25] bg-clip-text text-transparent"
                  >
                    {WORDS[wordIdx]}
                  </span>
                </span>
              </span>
            </h1>

            <p className="h-fade max-w-xl text-[13px] font-medium leading-relaxed text-neutral-800 sm:text-base sm:text-neutral-900">
              ESSOR helps Indian food businesses with food safety gap assessments, internal and supplier audits, FSSAI licensing, HACCP implementation, ISO 22000 and FSSC 22000 audit readiness, GMP/GHP systems, BRCGS preparation and practical food-safety training.
            </p>

            {/* CTAs */}
            <div className="h-fade flex flex-wrap items-center gap-3 sm:gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('/services')}
                className={`essor-sheen group bg-gradient-to-r from-[#012B53] via-[#0C5A91] to-[#3E7D25] text-white shadow-lg shadow-[#012B53]/25 transition-transform hover:-translate-y-0.5 ${ctaClass}`}
              >
                <span>Explore our services</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
              <button
                type="button"
                onClick={() => onOpenEnquiry()}
                className={`essor-pulse-navy border border-emerald-600/30 bg-white text-[#012B53] shadow-sm transition-colors hover:bg-emerald-50 ${ctaClass}`}
              >
                <Phone className="essor-ring-phone h-4 w-4 text-[#3E7D25]" />
                <span>Book a consultation</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/training')}
                className={`essor-pulse bg-[#3E7D25] text-white shadow-md transition-colors hover:bg-[#256629] ${ctaClass}`}
              >
                <GraduationCap className="essor-cap h-4 w-4" />
                <span>Student? Book training</span>
              </button>
            </div>

            {/* Quick cues */}
            <div className="h-fade hidden flex-wrap items-center gap-2 sm:flex">
              {[
                { Icon: Factory, label: 'Hygienic facilities', color: 'text-[#3E7D25]' },
                { Icon: Microscope, label: 'Quality checks', color: 'text-[#0C5A91]' },
                { Icon: Apple, label: 'Safer food teams', color: 'text-[#3E7D25]' }
              ].map(({ Icon, label, color }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700/15 bg-white/80 px-3 py-1.5 text-xs font-bold text-[#012B53] shadow-sm backdrop-blur"
                >
                  <Icon className={`h-3.5 w-3.5 ${color}`} />
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};