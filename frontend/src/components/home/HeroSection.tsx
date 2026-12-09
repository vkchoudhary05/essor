import React, { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { 
  ArrowRight, 
  ShieldCheck, 
  Phone, 
  CheckCircle2, 
  Send,
  MessageCircle,
  Award,
  Maximize2,
  Microscope,
  Factory,
  Apple,
  Boxes,
  GraduationCap
} from 'lucide-react';
import { CMSContent } from '../../types';
import { BackendApiService } from '../../services/api';

// Realistic Visual Assets directly imported for Vite Live bundling
import { CertificatePreview } from '../common/CertificatePreview';
import freshProduceImage from '../../assets/images/fresh_produce_inspection_1792395403170.jpg';
import desktopHeroFoodSafetyImage from '../../assets/images/ESSOR_food_safety_hero_1920x900.png';
import mobileHeroFoodSafetyImage from '../../assets/images/Food Safety Inspectors in Action.png';
import packagingLineImage from '../../assets/images/packaging_line_audit_1792395423537.jpg';
import corporateSeminarImage from '../../assets/images/corporate_training_seminar_1792395440966.jpg';
import auditInspectionImage from '../../assets/images/audit_readiness_inspection_1791962115904.jpg';
import labTestingImage from '../../assets/images/food_factory_lab_testing_1791965811882.jpg';

interface HeroSectionProps {
  cms: CMSContent;
  onNavigate: (path: string) => void;
  onOpenEnquiry: (initialService?: string) => void;
  onOpenCertModal?: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onNavigate,
  onOpenEnquiry,
  onOpenCertModal
}) => {
  // Visual tab state
  const [activeVisualTab, setActiveVisualTab] = useState<'CERTIFICATE' | 'PRODUCE' | 'PACKAGING' | 'AUDIT' | 'LAB' | 'TRAINING'>('CERTIFICATE');

  // Callback Form State
  const [showCallbackForm, setShowCallbackForm] = useState(false);
  const [cbName, setCbName] = useState('');
  const [cbPhone, setCbPhone] = useState('');
  const [cbService, setCbService] = useState('FSSAI & Regulatory Licensing');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // GSAP Animation Refs
  const trustBadgeRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const ctaGroupRef = useRef<HTMLDivElement>(null);
  const visualCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      if (trustBadgeRef.current) {
        tl.fromTo(
          trustBadgeRef.current,
          { opacity: 0, y: -12 },
          { opacity: 1, y: 0, duration: 0.5 }
        );
      }

      if (titleRef.current) {
        tl.fromTo(
          titleRef.current,
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, duration: 0.7 },
          '-=0.3'
        );
      }

      if (ctaGroupRef.current) {
        tl.fromTo(
          ctaGroupRef.current,
          { opacity: 0, y: 15 },
          { opacity: 1, y: 0, duration: 0.5 },
          '-=0.2'
        );
      }

      if (visualCardRef.current) {
        tl.fromTo(
          visualCardRef.current,
          { opacity: 0, y: 20, scale: 0.98 },
          { opacity: 1, y: 0, scale: 1, duration: 0.7 },
          '-=0.5'
        );
      }

    });

    return () => ctx.revert();
  }, []);

  const handleQuickCallback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cbName.trim() || !cbPhone.trim()) {
      setSubmitError('Please enter your name and phone number.');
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
      setSubmitError('Unable to submit request. Please call +91 6395843850 directly.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="relative w-full overflow-hidden border-b border-[#012B53]/10 bg-[#F4F8F5] pb-4 pt-4pus sm:pb-24 sm:pt-10">
      {/* A portrait food-inspection image keeps people and product checks clear on phones. */}
      <picture className="pointer-events-none absolute inset-0 block select-none">
        <source media="(max-width: 639px)" srcSet={mobileHeroFoodSafetyImage} />
        <img
          src={desktopHeroFoodSafetyImage}
          alt="Food safety professional performing a quality check in a hygienic food production facility"
          className="h-full w-full -translate-y-8 object-contain object-top sm:translate-y-0"
        />
      </picture>
      {/* A mobile-first light overlay makes the text readable without hiding the food-safety scene. */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#F8FAFC]/5 via-[#F8FAFC]/20 to-[#F8FAFC]/92 sm:bg-gradient-to-b sm:from-[#F8FAFC]/68 sm:via-[#F8FAFC]/28 sm:to-[#F8FAFC]/38 md:bg-gradient-to-r md:from-[#F8FAFC]/82 md:via-[#F8FAFC]/24 md:to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-b from-white/7 via-transparent to-[#F8FAFC]/10" />
      
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Responsive hero container: natural height on mobile without forced zoom stretch */}
        <div className="grid min-h-[670px] grid-cols-1 content-end items-end py-0 sm:min-h-0 sm:content-center sm:items-center sm:py-8 lg:min-h-[calc(100svh-3rem)] lg:content-start lg:items-start lg:pt-8">
          
          {/* Left Column: Direct, Simple, Understandable Headline & Actions */}
          <div className="relative -translate-y-16 max-w-3xl space-y-2.5 pb-6 text-left sm:translate-y-0 sm:pb-0 sm:space-y-6">
            
            {/* Brochure Tagline Badge */}
            <div 
              ref={trustBadgeRef}
              className="hidden items-center gap-2 rounded-full border border-emerald-300 bg-white px-3 py-1 shadow-xs sm:inline-flex sm:px-3.5 sm:py-1.5"
            >
              <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-[#75B72B]" aria-hidden="true" />
              <span className="text-[9.5px] sm:text-[11px] font-black uppercase tracking-wider text-neutral-900">
                FOOD SAFETY &amp; COMPLIANCE EXPERTS
              </span>
            </div>

            {/* Clear, High-Contrast Main Headline */}
            <h1 
              ref={titleRef}
              className="text-2xl sm:text-4xl md:text-5xl font-black text-neutral-900 tracking-tight leading-[1.15]"
            >
              <span className="block">Building safer food</span>
              <span className="block">systems through</span>
              <span className="block bg-gradient-to-r from-[#012B53] via-[#0C5A91] to-[#3E7D25] bg-clip-text text-transparent">
                expert compliance.
              </span>
            </h1>

            {/* Action Buttons */}
            <div 
              ref={ctaGroupRef}
              className="flex flex-col items-start gap-2 pt-1 sm:gap-2.5 sm:pt-2"
            >
              <button
                type="button"
                onClick={() => onNavigate('/services')}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/20 px-4 py-2 text-[11px] font-bold tracking-wide text-white bg-gradient-to-r from-[#012B53] via-[#012B53] to-[#3E7D25] shadow-sm transition-all hover:opacity-95 active:scale-[0.98] cursor-pointer sm:gap-2 sm:rounded-xl sm:px-5 sm:py-3 sm:text-sm sm:shadow-md"
              >
                <span>Explore Our Services</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onOpenEnquiry()}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-emerald-600/30 bg-white/95 px-4 py-2 text-[11px] font-bold text-[#012B53] shadow-sm transition-all hover:bg-emerald-50 active:scale-[0.98] cursor-pointer sm:gap-2 sm:rounded-xl sm:px-5 sm:py-3 sm:text-sm sm:shadow-xs"
              >
                <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#3E7D25]" />
                <span>Book a Consultation</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/training')}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/20 bg-[#3E7D25] px-4 py-2 text-[11px] font-bold text-white shadow-sm transition-all hover:bg-[#256629] active:scale-[0.98] cursor-pointer sm:gap-2 sm:rounded-xl sm:px-5 sm:py-3 sm:text-sm sm:shadow-md"
              >
                <GraduationCap className="w-4 h-4" />
                <span>Student? Book Training</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1" aria-label="Food safety standards supported">
              {['FSSAI', 'HACCP', 'ISO 22000', 'BRCGS'].map((standard) => (
                <span key={standard} className="rounded-full border border-emerald-700/20 bg-white/85 px-3 py-1 text-[10px] font-black tracking-wide text-[#012B53] shadow-xs">
                  {standard}
                </span>
              ))}
            </div>

            {/* Small visual cues reinforce the food-safety purpose without adding more sales copy. */}
            <div className="flex flex-wrap items-center gap-2 pt-1.5 sm:pt-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700/15 bg-white/80 px-3 py-1.5 text-[10px] font-bold text-[#012B53] shadow-xs">
                <Factory className="h-3.5 w-3.5 text-[#3E7D25]" />
                Hygienic facilities
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700/15 bg-white/80 px-3 py-1.5 text-[10px] font-bold text-[#012B53] shadow-xs">
                <Microscope className="h-3.5 w-3.5 text-[#0C5A91]" />
                Quality checks
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700/15 bg-white/80 px-3 py-1.5 text-[10px] font-bold text-[#012B53] shadow-xs">
                <Apple className="h-3.5 w-3.5 text-[#3E7D25]" />
                Safer food teams
              </span>
            </div>

          </div>

          {/* Detailed service choices live in the dedicated Services section below the hero. */}
          <div ref={visualCardRef} className="hidden">

            {/* Simple service overview replaces the certificate preview for a faster, less cluttered first impression. */}
            <div className="overflow-hidden rounded-2xl border border-emerald-900/15 bg-white shadow-xl">
              <div className="relative h-48 sm:h-56">
                <img
                  src={auditInspectionImage}
                  alt="Food safety professional reviewing hygiene standards on a production floor"
                  className="h-full w-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#012B53]/95 via-[#012B53]/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <span className="text-[10px] font-black uppercase tracking-[0.16em] text-emerald-200">How we help</span>
                  <h2 className="mt-1 text-xl font-black leading-tight">Clear support for safer food operations.</h2>
                </div>
              </div>

              <div className="grid divide-y divide-emerald-900/10">
                <button
                  type="button"
                  onClick={() => onNavigate('/services/audit-readiness')}
                  className="group flex items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-emerald-50 cursor-pointer"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-[#3E7D25]"><ShieldCheck className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-neutral-900">Audit readiness</span><span className="block text-xs text-neutral-600">Identify gaps and prepare with confidence.</span></span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#3E7D25] transition-transform group-hover:translate-x-0.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenEnquiry('Plant Hygiene & Food Safety')}
                  className="group flex items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-emerald-50 cursor-pointer"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-[#012B53]"><Factory className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-neutral-900">Plant hygiene</span><span className="block text-xs text-neutral-600">Practical on-site systems that work.</span></span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#3E7D25] transition-transform group-hover:translate-x-0.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/training')}
                  className="group flex items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-emerald-50 cursor-pointer"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700"><GraduationCap className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-neutral-900">Team training</span><span className="block text-xs text-neutral-600">Build capability across every shift.</span></span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#3E7D25] transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
            
            {/* Visual Card with Tabs */}
            <div className="hidden">
              
              {/* Tab Selector Header (Scrollable tabs so users see every aspect of the business) */}
              <div className="p-2 bg-[#012B53] text-white flex items-center gap-1 overflow-x-auto text-xs font-bold no-scrollbar">
                <button
                  type="button"
                  onClick={() => setActiveVisualTab('CERTIFICATE')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                    activeVisualTab === 'CERTIFICATE' 
                      ? 'bg-[#3E7D25] text-white font-extrabold shadow-xs' 
                      : 'text-neutral-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>Certificate Sample</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveVisualTab('PRODUCE')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                    activeVisualTab === 'PRODUCE' 
                      ? 'bg-[#3E7D25] text-white font-extrabold shadow-xs' 
                      : 'text-neutral-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Apple className="w-3.5 h-3.5" />
                  <span>Produce Quality</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveVisualTab('PACKAGING')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                    activeVisualTab === 'PACKAGING' 
                      ? 'bg-[#3E7D25] text-white font-extrabold shadow-xs' 
                      : 'text-neutral-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Boxes className="w-3.5 h-3.5" />
                  <span>Packaging Line</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveVisualTab('AUDIT')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                    activeVisualTab === 'AUDIT' 
                      ? 'bg-[#3E7D25] text-white font-extrabold shadow-xs' 
                      : 'text-neutral-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Factory className="w-3.5 h-3.5" />
                  <span>Plant Floor</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveVisualTab('LAB')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                    activeVisualTab === 'LAB' 
                      ? 'bg-[#3E7D25] text-white font-extrabold shadow-xs' 
                      : 'text-neutral-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Microscope className="w-3.5 h-3.5" />
                  <span>Microbiology Lab</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveVisualTab('TRAINING')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                    activeVisualTab === 'TRAINING' 
                      ? 'bg-[#3E7D25] text-white font-extrabold shadow-xs' 
                      : 'text-neutral-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Training Class</span>
                </button>
              </div>

              {/* Tab 1: Certificate Sample Preview */}
              {activeVisualTab === 'CERTIFICATE' && (
                <div className="relative group bg-neutral-900 cursor-pointer" onClick={() => onOpenCertModal?.()}>
                  <CertificatePreview compact className="h-72 sm:h-80 transition-transform duration-500 group-hover:scale-[1.02]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-4">
                    <div className="flex items-center justify-between text-white">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-amber-400 text-black">
                            Sample Credential
                          </span>
                          <span className="text-xs font-mono font-bold text-amber-200">
                            ECSFSM-LA241116
                          </span>
                        </div>
                        <p className="text-xs text-white/90 mt-1 font-semibold">
                          Aarav Sharma · Lead Food Safety Auditor (ISO 22000)
                        </p>
                      </div>
                      <span className="px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 backdrop-blur-xs text-xs font-bold text-white flex items-center gap-1.5 border border-white/30">
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Fresh Produce Quality Inspection */}
              {activeVisualTab === 'PRODUCE' && (
                <div className="relative group bg-neutral-900">
                  <img
                    src={freshProduceImage}
                    alt="Fresh produce harvest and vegetable quality safety inspection"
                    className="w-full h-72 sm:h-80 object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-4">
                    <div className="flex items-center justify-between text-white">
                      <div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-emerald-500 text-white">
                          Harvest &amp; Produce Quality
                        </span>
                        <p className="text-xs text-white/90 mt-1 font-semibold">
                          Raw material inspection, pesticide residues, and freshness sorting
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('/services/audit-readiness')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow-xs cursor-pointer"
                      >
                        Explore Audit
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Packaging & Processing Line */}
              {activeVisualTab === 'PACKAGING' && (
                <div className="relative group bg-neutral-900">
                  <img
                    src={packagingLineImage}
                    alt="Automated packaging conveyor line food safety audit"
                    className="w-full h-72 sm:h-80 object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-4">
                    <div className="flex items-center justify-between text-white">
                      <div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-emerald-600 text-white">
                          Packaging Line Audit
                        </span>
                        <p className="text-xs text-white/90 mt-1 font-semibold">
                          Automated conveyors, seal integrity, and foreign body control
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('/services/managed-support')}
                        className="px-3 py-1.5 rounded-lg bg-[#3E7D25] hover:bg-[#256629] text-xs font-bold text-white shadow-xs cursor-pointer"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 4: On-Site Plant Floor Audit */}
              {activeVisualTab === 'AUDIT' && (
                <div className="relative group bg-neutral-900">
                  <img
                    src={auditInspectionImage}
                    alt="ESSOR Auditor inspecting stainless steel food equipment"
                    className="w-full h-72 sm:h-80 object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-4">
                    <div className="flex items-center justify-between text-white">
                      <div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-emerald-500 text-white">
                          On-Site Factory Hygiene
                        </span>
                        <p className="text-xs text-white/90 mt-1 font-semibold">
                          Sanitation verification, machinery inspection, and physical PRP gap closure
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('/services/audit-readiness')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow-xs cursor-pointer"
                      >
                        Explore
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 5: Microbial Lab Verification */}
              {activeVisualTab === 'LAB' && (
                <div className="relative group bg-neutral-900">
                  <img
                    src={labTestingImage}
                    alt="Microbiology laboratory test for food pathogens"
                    className="w-full h-72 sm:h-80 object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-4">
                    <div className="flex items-center justify-between text-white">
                      <div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-teal-500 text-white">
                          Microbiology Testing
                        </span>
                        <p className="text-xs text-white/90 mt-1 font-semibold">
                          Pathogen swab screening, shelf-life studies, and water potability testing
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenEnquiry('Microbiology Testing')}
                        className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-xs font-bold text-white shadow-xs cursor-pointer"
                      >
                        Book Lab Test
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 6: Corporate Training Seminar */}
              {activeVisualTab === 'TRAINING' && (
                <div className="relative group bg-neutral-900">
                  <img
                    src={corporateSeminarImage}
                    alt="Corporate Food Safety Training Workshop"
                    className="w-full h-72 sm:h-80 object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-4">
                    <div className="flex items-center justify-between text-white">
                      <div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-purple-500 text-white">
                          Workforce Training
                        </span>
                        <p className="text-xs text-white/90 mt-1 font-semibold">
                          HACCP &amp; ISO 22000 interactive workshops with verifiable certifications
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('/training')}
                        className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-xs cursor-pointer"
                      >
                        Browse Courses
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Visual Card Footer: Verification Link */}
              <div className="p-3 bg-neutral-50 border-t border-neutral-200 flex items-center justify-between text-xs">
                <span className="text-neutral-700 font-medium">
                  Official Registry ID: <strong className="text-neutral-900 font-bold">ECSFSM-LA241116</strong>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('/verify-certificate?cert=ECSFSM-LA241116')}
                  className="text-[#3E7D25] hover:text-neutral-900 font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Test Live QR Verification</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

            </div>

            {/* Quick Callback Drawer Trigger */}
            <div className="p-3.5 rounded-xl bg-white border border-emerald-900/10 shadow-xs flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-neutral-900 block">Need an immediate audit consultation?</span>
                <span className="text-[11px] text-neutral-600">Our food safety specialists respond within 24 hours.</span>
              </div>
              <button
                type="button"
                onClick={() => setShowCallbackForm(!showCallbackForm)}
                className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-[#3E7D25] hover:text-white text-xs font-bold text-[#3E7D25] border border-emerald-300 transition-all cursor-pointer shrink-0"
              >
                {showCallbackForm ? 'Close Form' : 'Request Callback'}
              </button>
            </div>

            {/* Quick Callback Inline Form */}
            {showCallbackForm && (
              <form onSubmit={handleQuickCallback} className="p-4 rounded-xl bg-white border-2 border-[#3E7D25] shadow-md space-y-3">
                <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider">
                  Request 15-Minute Audit Callback
                </h4>
                
                {submitSuccess ? (
                  <div className="p-3 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-medium flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Callback requested! Our lead specialist will call you shortly.</span>
                  </div>
                ) : (
                  <>
                    {submitError && (
                      <p className="text-xs text-red-600">{submitError}</p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Your Name *"
                        value={cbName}
                        onChange={(e) => setCbName(e.target.value)}
                        required
                        className="px-3 py-2 text-xs rounded-lg border border-neutral-300 focus:outline-none focus:ring-1 focus:ring-[#3E7D25]"
                      />
                      <input
                        type="tel"
                        placeholder="Phone Number *"
                        value={cbPhone}
                        onChange={(e) => setCbPhone(e.target.value)}
                        required
                        className="px-3 py-2 text-xs rounded-lg border border-neutral-300 focus:outline-none focus:ring-1 focus:ring-[#3E7D25]"
                      />
                    </div>
                    <select
                      value={cbService}
                      onChange={(e) => setCbService(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 focus:outline-none focus:ring-1 focus:ring-[#3E7D25] bg-white"
                    >
                      <option value="FSSAI & Regulatory Licensing">FSSAI &amp; Regulatory Licensing</option>
                      <option value="ISO 22000 / FSSC 22000 Readiness">ISO 22000 / FSSC 22000 Readiness</option>
                      <option value="BRCGS Food Safety Issue 9">BRCGS Food Safety Issue 9</option>
                      <option value="HACCP & GMP Plant Audit">HACCP &amp; GMP Plant Audit</option>
                      <option value="Microbiology Lab Swab Testing">Microbiology Lab Swab Testing</option>
                      <option value="Workforce Certified Training">Workforce Certified Training</option>
                    </select>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-2.5 rounded-lg bg-[#3E7D25] hover:bg-[#256629] text-white text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isSubmitting ? 'Sending...' : 'Confirm Callback Request'}</span>
                    </button>
                  </>
                )}
              </form>
            )}

          </div>

        </div>

      </div>
    </section>
  );
};
