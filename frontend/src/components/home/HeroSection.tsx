import React, { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import {
  ArrowRight,
  ShieldCheck,
  Phone,
  CheckCircle2,
  Send,
  Microscope,
  Factory,
  Apple,
  GraduationCap,
  X
} from 'lucide-react';
import { CMSContent, ServiceItem, TrainingCourse } from '../../types';
import { BackendApiService } from '../../services/api';
import { UniversalSearchBar } from '../common/UniversalSearchBar';

import desktopHeroFoodSafetyImage from '../../assets/images/ESSOR_food_safety_hero_1920x900.png';
import mobileHeroFoodSafetyImage from '../../assets/images/Food Safety Inspectors in Action.png';

interface HeroSectionProps {
  cms: CMSContent;
  services?: ServiceItem[];
  courses?: TrainingCourse[];
  onNavigate: (path: string) => void;
  onOpenEnquiry: (initialService?: string) => void;
  onOpenCertModal?: () => void;
}

const STANDARDS_ROW_1 = [
  'FSSC 22000 V6 / V7', 'ISO 22000:2018 + Amd 1', 'BRCGS Food Issue 9', 'SQF Ed. 9 & Ed. 10',
  'IFS Food V8 (Doctrine V5)', 'EIA / EIC Export Approval', 'FSSAI Licensing & FoSTaC',
  'US FDA FSMA & PCQI', 'Codex HACCP (Rev. 2023)'
];
const STANDARDS_ROW_2 = [
  'GMP & GHP Hygiene', 'ISO 9001:2015 + Amd 1', 'ISO 14001:2015 + Amd 1', 'ISO 45001:2018 + Amd 1',
  'USDA NOP SOE & India NPOP Organic', 'Halal Certification', 'Kosher Certification',
  'Non-GMO Project Verified', 'Internal & Supplier Audits'
];
const WORDS = ['FSSAI-ready.', 'HACCP-ready.', 'Audit-ready.'];

const Marquee: React.FC<{ items: string[]; reverse?: boolean }> = ({ items, reverse }) => (
  <div className="essor-marquee overflow-hidden">
    <div className={`essor-track ${reverse ? 'essor-track-rev' : ''} flex w-max gap-2`}>
      {[...items, ...items].map((s, i) => (
        <span
          key={`${s}-${i}`}
          aria-hidden={i >= items.length}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-700/15 bg-white/80 px-2.5 py-1 text-[9px] font-bold tracking-wide sm:px-3 sm:py-1.5 sm:text-[11px] text-[#012B53] shadow-sm backdrop-blur-md"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#75B72B]" />
          {s}
        </span>
      ))}
    </div>
  </div>
);

export const HeroSection: React.FC<HeroSectionProps> = ({ services = [], courses = [], onNavigate, onOpenEnquiry }) => {
  const [showCallbackForm, setShowCallbackForm] = useState(false);
  const [cbName, setCbName] = useState('');
  const [cbPhone, setCbPhone] = useState('');
  const [cbService, setCbService] = useState('FSSAI & Regulatory Licensing');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');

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
        .from('.h-fade', { opacity: 0, y: 14, duration: 0.5, stagger: 0.08 }, '-=0.4')
        .from('.h-marquee', { opacity: 0, duration: 0.8 }, '-=0.3');
    }, rootRef);
    return () => ctx.revert();
  }, []);

  const handleQuickCallback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cbName.trim() || !cbPhone.trim()) {
      setSubmitError('Enter your name and phone number.');
      return;
    }
    try {
      setIsSubmitting(true);
      setSubmitError('');
      await BackendApiService.createEnquiry({
        name: cbName.trim(),
        email: `callback-${cbPhone.replace(/\D/g, '')}@essorcompliance.local`,
        phone: cbPhone.trim(),
        companyName: 'Requested Quick Phone Callback',
        industry: 'Food Processing / Manufacturing',
        serviceTitle: cbService,
        message: `Quick Callback requested for ${cbService}. Contact telephone: ${cbPhone}`,
        sourcePage: '/',
        privacyAcknowledged: true
      });
      setSubmitSuccess(true);
      setCbName('');
      setCbPhone('');
      setTimeout(() => {
        setShowCallbackForm(false);
        setSubmitSuccess(false);
      }, 3500);
    } catch {
      setSubmitError('Could not send your request. Call +91 6395843850 directly.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const fieldClass =
    'rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#3E7D25] sm:py-2 sm:text-xs';
  const ctaClass =
    'inline-flex items-center justify-center gap-2 rounded-full px-3.5 py-2 text-[11px] font-bold sm:rounded-xl sm:py-3 sm:text-sm active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E7D25] sm:px-6';
  // Phone-only panel behind text, so it stays readable over the photo
  const textBg =
    'inline-block rounded-lg bg-white/55 px-2 backdrop-blur-sm sm:bg-transparent sm:px-0 sm:backdrop-blur-none';

  return (
    <section
      ref={rootRef}
      className="relative w-full overflow-x-clip border-b border-[#012B53]/10 bg-[#F4F8F5] pb-6 pt-0 sm:pb-12 sm:pt-2"
    >
      <style>{`
        .essor-marquee{-webkit-mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent);mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)}
        .essor-track{animation:essor-scroll 42s linear infinite}
        .essor-track-rev{animation-direction:reverse;animation-duration:50s}
        .essor-marquee:hover .essor-track{animation-play-state:paused}
        @keyframes essor-scroll{to{transform:translateX(-50%)}}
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
        @media (prefers-reduced-motion:reduce){.essor-track,.essor-sheen::after,.essor-swap,.essor-pulse,.essor-pulse-navy,.essor-ring-phone,.essor-cap{animation:none}}
      `}</style>

      {/* Background scene: portrait image on phones, wide image on larger screens */}
      <picture className="pointer-events-none absolute inset-0 block select-none">
        <source media="(max-width: 639px)" srcSet={mobileHeroFoodSafetyImage} />
        <img
          src={desktopHeroFoodSafetyImage}
          alt="Food safety professional performing a quality check in a hygienic food production facility"
          className="h-full w-full -translate-y-8 object-contain object-top sm:translate-y-0"
        />
      </picture>
      <div className="absolute inset-0 bg-gradient-to-b from-[#F8FAFC]/5 via-[#F8FAFC]/15 to-[#F8FAFC]/25 sm:from-[#F8FAFC]/68 sm:via-[#F8FAFC]/28 sm:to-[#F8FAFC]/50 md:bg-gradient-to-r md:from-[#F8FAFC]/85 md:via-[#F8FAFC]/25 md:to-transparent" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid min-h-[500px] grid-cols-1 content-end sm:min-h-0 sm:content-start sm:py-2 lg:min-h-[calc(100svh-6rem)] lg:pt-2">
          <div className="max-w-3xl -translate-y-8 space-y-2 text-left sm:-translate-y-2 sm:space-y-6">
            {/* Badge */}
            <div className="h-badge inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-emerald-300 bg-white/90 py-1.5 pl-3 pr-3.5 shadow-sm backdrop-blur">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#75B72B] opacity-70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#3E7D25]" />
              </span>
              <ShieldCheck className="hidden h-4 w-4 text-[#3E7D25] sm:block" aria-hidden="true" />
              <span className="text-[10px] font-extrabold text-neutral-900 sm:text-[11px]">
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

            <p className="h-fade max-w-xl rounded-xl bg-white/55 px-3 py-2 text-xs font-medium leading-relaxed text-neutral-900 backdrop-blur-sm sm:bg-transparent sm:p-0 sm:text-base sm:backdrop-blur-none">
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
              <p className="w-fit basis-auto rounded-lg bg-white/55 px-2.5 py-1 text-[10px] font-semibold text-[#012B53] sm:w-full sm:bg-transparent sm:p-0 sm:text-xs">
                We train students too, for professional growth.
              </p>
            </div>

            {/* Universal Search Bar: Certificates, Training Certificates, Food Queries & Google */}
            <div className="h-fade relative z-30 w-full max-w-2xl">
              <UniversalSearchBar
                services={services}
                courses={courses}
                onNavigate={onNavigate}
              />
            </div>

            {/* Quick callback */}
            <div className="h-fade w-full max-w-md">
              {!showCallbackForm ? (
                <button
                  type="button"
                  onClick={() => setShowCallbackForm(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-emerald-700/15 bg-white/80 px-3.5 py-2 text-[11px] font-bold text-[#012B53] sm:px-4 sm:text-xs shadow-sm backdrop-blur-md transition-colors hover:bg-white"
                >
                  <Phone className="h-3.5 w-3.5 text-[#3E7D25]" />
                  Request a 15-minute callback
                </button>
              ) : (
                <form
                  onSubmit={handleQuickCallback}
                  className="space-y-3 rounded-2xl border border-white/60 bg-white/90 p-4 shadow-xl backdrop-blur-xl"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-neutral-900">Request a callback</h2>
                    <button
                      type="button"
                      onClick={() => setShowCallbackForm(false)}
                      aria-label="Close callback form"
                      className="rounded-full p-2 text-neutral-500 hover:bg-neutral-100"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {submitSuccess ? (
                    <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-800 sm:text-xs">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span>Callback requested. A specialist will call you shortly.</span>
                    </div>
                  ) : (
                    <>
                      {submitError && <p className="text-sm text-red-600 sm:text-xs">{submitError}</p>}
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          placeholder="Your name"
                          aria-label="Your name"
                          value={cbName}
                          onChange={(e) => setCbName(e.target.value)}
                          required
                          className={fieldClass}
                        />
                        <input
                          type="tel"
                          placeholder="Phone number"
                          aria-label="Phone number"
                          value={cbPhone}
                          onChange={(e) => setCbPhone(e.target.value)}
                          required
                          className={fieldClass}
                        />
                      </div>
                      <select
                        value={cbService}
                        aria-label="Service"
                        onChange={(e) => setCbService(e.target.value)}
                        className={`w-full ${fieldClass}`}
                      >
                        <option value="FSSAI & Regulatory Licensing">FSSAI &amp; Regulatory Licensing</option>
                        <option value="EIA / EIC Export Approval & Health Certificate">EIA / EIC Export Approval &amp; Health Certificate</option>
                        <option value="ISO 22000 / FSSC 22000 Readiness">ISO 22000 / FSSC 22000 Readiness</option>
                        <option value="BRCGS Food Safety Issue 9">BRCGS Food Safety Issue 9</option>
                        <option value="HACCP & GMP Plant Audit">HACCP &amp; GMP Plant Audit</option>
                        <option value="Microbiology Lab Swab Testing">Microbiology Lab Swab Testing</option>
                        <option value="Workforce Certified Training">Workforce Certified Training</option>
                      </select>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#3E7D25] py-3 text-sm font-bold text-white transition-colors hover:bg-[#256629] disabled:opacity-50 sm:py-2.5 sm:text-xs"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{isSubmitting ? 'Sending…' : 'Send callback request'}</span>
                      </button>
                    </>
                  )}
                </form>
              )}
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
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700/15 bg-white/80 px-3 py-1.5 text-[10px] font-bold text-[#012B53] shadow-sm backdrop-blur"
                >
                  <Icon className={`h-3.5 w-3.5 ${color}`} />
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Standards marquee, pauses on hover */}
        <div className="h-marquee mt-1 space-y-6 sm:mt-25" aria-label="Standards and services we cover">
          <Marquee items={STANDARDS_ROW_1} />
          <Marquee items={STANDARDS_ROW_2} reverse />
        </div>
      </div>
    </section>
  );
};
