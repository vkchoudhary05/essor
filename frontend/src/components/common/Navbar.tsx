import React, { useState, useEffect } from 'react';
import { Logo } from './Logo';
import { 
  ShieldCheck, 
  Lock,
  ChevronRight, 
  Sparkles,
  Phone,
  Mail,
  Layers,
  GraduationCap,
  Compass,
  Cpu,
  PhoneCall,
  X,
  Award,
  ArrowUp,
  MapPin,
  Search
} from 'lucide-react';
import { ChevronDown, LayoutDashboard, LogOut, UserRound } from 'lucide-react';
import { scrollToElement } from '../../hooks/useSmoothScroll';
import { User } from '../../types';
import { getDefaultRouteForRole, getWorkspaceLabel } from '../../utils/portalRoutes';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  onOpenEnquiry: (initialService?: string) => void;
  /** The signed-in user, or null/undefined when signed out. */
  currentUser?: User | null;
  onLogout?: () => void;
}

const initialsOf = (user: User) =>
  (user.name || user.email || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

/** Where "My profile" opens: students have a profile tab in their portal. */
const profilePathFor = (user: User) =>
  user.role === 'PARTICIPANT' ? '/participant?tab=profile' : getDefaultRouteForRole(user.role);

/** Avatar button + dropdown that replaces "Portal Login" once someone is signed in. */
const ProfileMenu: React.FC<{ user: User; onNavigate: (path: string) => void; onLogout?: () => void }> = ({ user, onNavigate, onLogout }) => {
  const [open, setOpen] = useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const go = (path: string) => {
    setOpen(false);
    onNavigate(path);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-full border border-[#0C5A91]/20 bg-white py-1 pl-1 pr-3 text-[13px] font-bold text-[#012B53] shadow-xs hover:bg-[#EAF4FB] cursor-pointer"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-black" style={{ background: '#012B53', color: '#B7E56F' }}>
          {initialsOf(user)}
        </span>
        <span className="max-w-[9rem] truncate">{(user.name || user.email).split(' ')[0]}</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 bg-[#F4F7FA] p-4">
            <p className="truncate text-sm font-black text-[#012B53]">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <div className="p-1.5">
            <button type="button" role="menuitem" onClick={() => go(getDefaultRouteForRole(user.role))} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-[#012B53] hover:bg-[#EAF4FB] cursor-pointer">
              <LayoutDashboard className="h-4 w-4 text-[#0C5A91]" /> {getWorkspaceLabel(user.role)}
            </button>
            <button type="button" role="menuitem" onClick={() => go(profilePathFor(user))} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-[#012B53] hover:bg-[#EAF4FB] cursor-pointer">
              <UserRound className="h-4 w-4 text-[#0C5A91]" /> My profile
            </button>
            {onLogout && (
              <button type="button" role="menuitem" onClick={() => { setOpen(false); onLogout(); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-red-700 hover:bg-red-50 cursor-pointer">
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const Navbar: React.FC<NavbarProps> = ({
  currentPath,
  onNavigate,
  onOpenEnquiry,
  currentUser,
  onLogout
}) => {
  const signedIn = !!currentUser?.id;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showBackToTop, setShowBackToTop] = useState(false);

  // Smooth scroll progress & sticky state
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      setScrolled(scrollY > 20);
      setShowBackToTop(scrollY > 400);

      const winHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      if (winHeight > 0) {
        setScrollProgress(Math.min(100, Math.max(0, (scrollY / winHeight) * 100)));
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Lock body scroll cleanly when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const navLinks = [
    { label: 'Services', path: '/services', icon: Layers },
    { label: 'Audit Standards', path: '/standards', icon: Award },
    { label: 'Training', path: '/training', icon: GraduationCap },
    { label: 'Digital Tools', path: '/digital-compliance', icon: Cpu },
    { label: 'Our Process', path: '/our-process', icon: Compass },
    { label: 'About', path: '/about', icon: Award },
    { label: 'Contact', path: '/contact', icon: PhoneCall },
    { label: 'Verify Certificate', path: '/verify-certificate', icon: ShieldCheck, badge: 'Live' }
  ];

  const handleLinkClick = (path: string) => {
    setMobileMenuOpen(false);
    if (path.startsWith('/#')) {
      const targetId = path.replace('/#', '');
      onNavigate('/');
      setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return;
    }
    onNavigate(path);
  };

  const scrollToTop = () => {
    scrollToElement('body', 0);
  };

  return (
    <>
      {/* ========================================================================= */}
      {/* 0. SMOOTH SCROLL PROGRESS INDICATOR BAR                                   */}
      {/* ========================================================================= */}
      <div 
        className="fixed top-0 left-0 right-0 h-[2.5px] z-50 pointer-events-none transition-all duration-75"
        style={{
          width: `${scrollProgress}%`,
          background: 'linear-gradient(90deg, #012B53 0%, #0C5A91 40%, #16A34A 80%, #A4D65E 100%)',
          boxShadow: '0 0 10px rgba(34, 197, 94, 0.45)'
        }}
        aria-hidden="true"
      />

      {/* ========================================================================= */}
      {/* ========================================================================= */}
      {/* 1. TOP MICRO-UTILITY STRIP (Smooth Right-to-Left Ticker Tape)             */}
      {/* ========================================================================= */}
      <div 
        className="relative z-40 overflow-hidden border-b border-[#75B72B]/30 bg-[#012542] py-2 text-[11px] text-emerald-50 select-none"
        role="region"
        aria-label="ESSOR compliance services announcement"
      >
        <div className="overflow-hidden" aria-label="Affordable audit and training updates">

<div className="animate-nav-ticker flex w-max items-center whitespace-nowrap py-0.6 text-[11px] font-bold text-emerald-50 sm:text-xs">
  <span className="pr-7"><strong className="font-black text-white">Professional Food Safety Audits</strong> for Every Business</span><span className="pr-7">🌾</span>
  <span className="pr-7">Expert Guidance from <strong className="font-black text-white">Qualified Professionals from IIT, IIM &amp; NIFTEM</strong></span><span className="pr-7">🎓</span>
  <span className="pr-7"><strong className="font-black text-white">Certified Trainers</strong> for Students &amp; Food Industry Professionals</span><span className="pr-7">🏆</span>
  <span className="pr-7"><strong className="font-black text-white">FSSAI, HACCP &amp; GMP</strong> Audit and Compliance Support</span><span className="pr-7">📋</span>
  <span className="pr-7"><strong className="font-black text-white">ISO 22000, FSSC 22000 &amp; BRCGS</strong> Implementation Support</span><span className="pr-7">🛡️</span>
  <span className="pr-7"><strong className="font-black text-white">GHP, GHP &amp; PRP Assessments</strong> for Food Businesses</span><span className="pr-7">🔍</span>
  <span className="pr-7"><strong className="font-black text-white">IFS Food, SQF &amp; Global Food Safety Standards</strong> Support</span><span className="pr-7">🌍</span>
  <span className="pr-7"><strong className="font-black text-white">Halal, Kosher &amp; Organic Certification</strong> Readiness Support</span><span className="pr-7">✅</span>
  <span className="pr-7"><strong className="font-black text-white">Internal, Supplier &amp; Third-Party Audits</strong> for Food Industries</span><span className="pr-7">🏭</span>
  <span className="pr-7"><strong className="font-black text-white">Practical Food Safety Training</strong> for Students &amp; Graduates</span><span className="pr-7">📚</span>
  <span className="pr-7"><strong className="font-black text-white">Affordable Audit &amp; Compliance Solutions</strong> for Food Businesses</span><span className="pr-7">💼</span>
  <span className="pr-7"><strong className="font-black text-white">Professional Food Safety Audits</strong> for Every Business</span><span className="pr-7">🌾</span>
  <span className="pr-7">Expert Guidance from <strong className="font-black text-white">Qualified Professionals from IIT, IIM &amp; NIFTEM</strong></span><span className="pr-7">🎓</span>
  <span className="pr-7"><strong className="font-black text-white">Certified Trainers</strong> for Students &amp; Food Industry Professionals</span><span className="pr-7">🏆</span>
  <span className="pr-7"><strong className="font-black text-white">FSSAI, HACCP &amp; GMP</strong> Audit and Compliance Support</span><span className="pr-7">📋</span>
  <span className="pr-7"><strong className="font-black text-white">ISO 22000, FSSC 22000 &amp; BRCGS</strong> Implementation Support</span><span className="pr-7">🛡️</span>
  <span className="pr-7"><strong className="font-black text-white">GHP, PRP &amp; Food Hygiene Assessments</strong> for Food Businesses</span><span className="pr-7">🔍</span>
  <span className="pr-7"><strong className="font-black text-white">IFS Food, SQF &amp; Global Food Safety Standards</strong> Support</span><span className="pr-7">🌍</span>
  <span className="pr-7"><strong className="font-black text-white">Halal, Kosher &amp; Organic Certification</strong> Readiness Support</span><span className="pr-7">✅</span>
  <span className="pr-7"><strong className="font-black text-white">Internal, Supplier &amp; Third-Party Audits</strong> for Food Industries</span><span className="pr-7">🏭</span>
  <span className="pr-7"><strong className="font-black text-white">Practical Food Safety Training</strong> for Students &amp; Graduates</span><span className="pr-7">📚</span>
  <span className="pr-7"><strong className="font-black text-white">Affordable Audit &amp; Compliance Solutions</strong> for Food Businesses</span><span className="pr-7">💼</span>
</div>

        </div>

        <div className="hidden max-w-[1440px] mx-auto px-2 sm:px-4 lg:px-8 flex items-center justify-between gap-2 sm:gap-3">
          
          {/* Static industry context */}
          <div className="hidden md:flex shrink-0 items-center gap-1.5 bg-white/10 px-2.5 py-1 rounded-full border border-white/15 shadow-xs z-10">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] sm:text-[11px] font-bold text-white tracking-wide whitespace-nowrap">
              FOOD BUSINESS COMPLIANCE
            </span>
          </div>

          {/* Marquee Viewport with Edge Fade Gradients */}
          <div className="relative flex-1 overflow-hidden min-w-0">
            {/* Left fade vignette */}
            <div className="absolute left-0 top-0 bottom-0 w-6 sm:w-12 bg-gradient-to-r from-[#012542] to-transparent z-10 pointer-events-none" />
            {/* Right fade vignette */}
            <div className="absolute right-0 top-0 bottom-0 w-6 sm:w-12 bg-gradient-to-l from-[#012542] to-transparent z-10 pointer-events-none" />

            {/* Seamless Infinite Moving Track (Right to Left) */}
            <div className="animate-nav-ticker flex items-center py-0.5 whitespace-nowrap">
              {/* Copy 1 */}
              <div className="flex items-center gap-6 sm:gap-8 shrink-0 pr-6 sm:pr-8">
                {/* Contact Phone */}
                <a
                  href="tel:+916395843850"
                  className="inline-flex items-center gap-2 text-white hover:text-emerald-300 transition-colors group/item cursor-pointer"
                  title="Call or WhatsApp: +91 63958 43850"
                >
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-emerald-500/25 text-emerald-300 border border-emerald-500/40">
                    Speak to an Expert
                  </span>
                  <Phone className="w-3.5 h-3.5 text-emerald-400 group-hover/item:scale-110 transition-transform shrink-0" />
                  <span className="font-bold text-white tracking-wide underline decoration-emerald-500/40 underline-offset-2">
                    +91 63958 43850
                  </span>
                </a>

                <span className="text-emerald-700/80">â—†</span>

                {/* Business Email */}
                <a
                  href="mailto:business@essorcompliance.com"
                  className="inline-flex items-center gap-2 text-white hover:text-emerald-300 transition-colors group/item cursor-pointer"
                  title="Business & Advisory: business@essorcompliance.com"
                >
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-white/15 text-white border border-white/30">
                    Audit &amp; Compliance
                  </span>
                  <Mail className="w-3.5 h-3.5 text-white group-hover/item:scale-110 transition-transform shrink-0" />
                  <span className="font-semibold text-white group-hover/item:underline underline-offset-2">
                    business@essorcompliance.com
                  </span>
                </a>

                <span className="text-emerald-700/80">â—†</span>

                {/* Training Email */}
                <a
                  href="mailto:training@essorcompliance.com"
                  className="inline-flex items-center gap-2 text-white hover:text-emerald-300 transition-colors group/item cursor-pointer"
                  title="Training Programs: training@essorcompliance.com"
                >
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-emerald-500/25 text-emerald-300 border border-emerald-500/40">
                    Team Training
                  </span>
                  <GraduationCap className="w-3.5 h-3.5 text-emerald-300 group-hover/item:scale-110 transition-transform shrink-0" />
                  <span className="font-semibold text-emerald-100 group-hover/item:text-white underline decoration-emerald-500/40 underline-offset-2">
                    training@essorcompliance.com
                  </span>
                </a>

                <span className="text-emerald-700/80">â—†</span>

                {/* Corporate Address */}
                <span className="inline-flex items-center gap-2 text-emerald-100">
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-emerald-900/70 text-emerald-200 border border-emerald-700/50">
                    Serving Food Businesses
                  </span>
                  <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="font-normal text-emerald-200/90">
                    Manufacturers · Dairy · Spices · Bakery · Packaging
                  </span>
                </span>

                <span className="text-emerald-700/80">â—†</span>

                {/* Standards text */}
                <span className="inline-flex items-center gap-2 text-emerald-100">
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-emerald-500/25 text-emerald-300 border border-emerald-500/40">
                    Food Safety Standards
                  </span>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="font-bold text-white">FSSAI, ISO 22000 & BRCGS Readiness</span>
                  <span className="text-emerald-300/80">Â· ISO 22000 Â· FSSC 22000 Â· HACCP Â· US FDA FSMA</span>
                </span>

                <span className="text-emerald-700/80">â—†</span>

                {/* Deliverables summary text */}
                <span className="inline-flex items-center gap-2 text-emerald-100">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="font-medium text-emerald-100">
                    Gap Assessment Â· Mock Audits Â· HACCP Systems & Team Training
                  </span>
                </span>

                <span className="text-emerald-700/80">â—†</span>

                {/* Consultation prompt text */}
                <span className="inline-flex items-center gap-2 text-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="font-semibold text-white">48-Hour Preliminary Readiness Assessment</span>
                  <span className="text-emerald-300/80">for Food Processors, Packagers & Exporters</span>
                </span>
              </div>

              {/* Copy 2 (Seamless Infinite Loop) */}
              <div className="flex items-center gap-6 sm:gap-8 shrink-0 pr-6 sm:pr-8" aria-hidden="true">
                {/* Contact Phone */}
                <a
                  href="tel:+916395843850"
                  tabIndex={-1}
                  className="inline-flex items-center gap-2 text-white hover:text-emerald-300 transition-colors group/item cursor-pointer"
                  title="Call or WhatsApp: +91 63958 43850"
                >
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-emerald-500/25 text-emerald-300 border border-emerald-500/40">
                    Call / WhatsApp
                  </span>
                  <Phone className="w-3.5 h-3.5 text-emerald-400 group-hover/item:scale-110 transition-transform shrink-0" />
                  <span className="font-bold text-white tracking-wide underline decoration-emerald-500/40 underline-offset-2">
                    +91 63958 43850
                  </span>
                </a>

                <span className="text-emerald-700/80">â—†</span>

                {/* Business Email */}
                <a
                  href="mailto:business@essorcompliance.com"
                  tabIndex={-1}
                  className="inline-flex items-center gap-2 text-white hover:text-emerald-300 transition-colors group/item cursor-pointer"
                  title="Business & Advisory: business@essorcompliance.com"
                >
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-white/15 text-white border border-white/30">
                    Business Inquiries
                  </span>
                  <Mail className="w-3.5 h-3.5 text-white group-hover/item:scale-110 transition-transform shrink-0" />
                  <span className="font-semibold text-white group-hover/item:underline underline-offset-2">
                    business@essorcompliance.com
                  </span>
                </a>

                <span className="text-emerald-700/80">â—†</span>

                {/* Training Email */}
                <a
                  href="mailto:training@essorcompliance.com"
                  tabIndex={-1}
                  className="inline-flex items-center gap-2 text-white hover:text-emerald-300 transition-colors group/item cursor-pointer"
                  title="Training Programs: training@essorcompliance.com"
                >
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-emerald-500/25 text-emerald-300 border border-emerald-500/40">
                    Training Academy
                  </span>
                  <GraduationCap className="w-3.5 h-3.5 text-emerald-300 group-hover/item:scale-110 transition-transform shrink-0" />
                  <span className="font-semibold text-emerald-100 group-hover/item:text-white underline decoration-emerald-500/40 underline-offset-2">
                    training@essorcompliance.com
                  </span>
                </a>

                <span className="text-emerald-700/80">â—†</span>

                {/* Corporate Address */}
                <span className="inline-flex items-center gap-2 text-emerald-100">
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-emerald-900/70 text-emerald-200 border border-emerald-700/50">
                    Serving Food Businesses
                  </span>
                  <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="font-normal text-emerald-200/90">
                    Manufacturers · Dairy · Spices · Bakery · Packaging
                  </span>
                </span>

                <span className="text-emerald-700/80">â—†</span>

                {/* Standards text */}
                <span className="inline-flex items-center gap-2 text-emerald-100">
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-emerald-500/25 text-emerald-300 border border-emerald-500/40">
                    Food Safety Standards
                  </span>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="font-bold text-white">FSSAI, ISO 22000 & BRCGS Readiness</span>
                  <span className="text-emerald-300/80">Â· ISO 22000 Â· FSSC 22000 Â· HACCP Â· US FDA FSMA</span>
                </span>

                <span className="text-emerald-700/80">â—†</span>

                {/* Deliverables summary text */}
                <span className="inline-flex items-center gap-2 text-emerald-100">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="font-medium text-emerald-100">
                    Gap Assessment Â· Mock Audits Â· HACCP Systems & Team Training
                  </span>
                </span>

                <span className="text-emerald-700/80">â—†</span>

                {/* Consultation prompt text */}
                <span className="inline-flex items-center gap-2 text-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="font-semibold text-white">48-Hour Preliminary Readiness Assessment</span>
                  <span className="text-emerald-300/80">for Food Processors, Packagers & Exporters</span>
                </span>
              </div>
            </div>
          </div>

          {/* Static business-focused contact action */}
          <div className="shrink-0 z-10 flex items-center">
            <button
              onClick={() => onOpenEnquiry('Audit & Certification Readiness')}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-[#75B72B] hover:bg-[#A4D65E] text-[#012542] border border-[#B5DE7A] text-[10px] sm:text-[11px] font-bold transition-all cursor-pointer shadow-xs active:scale-95"
              title="Request a plant-readiness consultation"
            >
              <PhoneCall className="w-3 h-3" />
              <span className="hidden sm:inline">Business</span>
              <span>Consultation</span>
            </button>
          </div>

        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. MAIN FLOATING / STICKY GLASS HEADER                                    */}
      {/* ========================================================================= */}
      <header 
        className={`sticky top-0 z-40 w-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          scrolled 
            ? 'bg-white/95 backdrop-blur-xl border-b border-emerald-900/10 shadow-[0_10px_30px_rgba(1,43,83,0.08)] py-2.5' 
            : 'bg-white/88 backdrop-blur-xl border-b border-emerald-900/8 py-3.5'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-1 sm:px-2 lg:px-3">
          <div className="relative flex items-center justify-between gap-1.5 xl:gap-2 2xl:gap-3">
            
            {/* Brand Logo */}
            <div 
              onClick={() => handleLinkClick('/')}
              className="cursor-pointer shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-xl p-1 -ml-1 transition-transform duration-300 active:scale-95"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && handleLinkClick('/')}
              aria-label="ESSOR Compliance Solutions Home"
            >
              <Logo size="md" />
            </div>

            {/* Primary navigation sits beside the logo; only this menu adopts navy after scrolling. */}
            <nav 
              className={`relative mx-0 hidden w-fit items-center gap-1 rounded-xl border p-1.5 text-[12px] xl:flex xl:flex-none xl:justify-start xl:text-[13px] 2xl:mx-2 2xl:p-1.5 2xl:text-[14px] font-semibold transition-all duration-300 ${
                scrolled
                  ? 'border-[#012B53] bg-[#012B53] shadow-[0_10px_24px_rgba(1,43,83,0.20)]'
                  : 'border-emerald-900/10 bg-white/95 shadow-[0_10px_24px_rgba(1,43,83,0.10)]'
              }`}
              aria-label="Primary Navigation"
            >
              {navLinks.map((link) => {
                const isActive = currentPath === link.path || (link.path !== '/' && currentPath.startsWith(link.path));
                const isVerify = link.path === '/verify-certificate';
                const Icon = link.icon;
                
                return (
                  <button
                    key={link.path}
                    onClick={() => handleLinkClick(link.path)}
                    className={`relative flex items-center gap-1 px-2.5 py-2 rounded-lg whitespace-nowrap transition-all duration-300 cursor-pointer 2xl:gap-1.5 2xl:px-3 2xl:py-2.5 ${
                      isActive
                        ? 'bg-[#0C5A91] text-white shadow-sm'
                        : scrolled
                        ? 'text-white hover:bg-[#0C5A91] hover:text-white'
                        : 'text-neutral-700 hover:bg-[#0C5A91] hover:text-white'
                    }`}
                  >
                    <Icon className={`hidden h-4 w-4 2xl:block ${isActive ? 'text-white' : scrolled ? 'text-emerald-300' : 'text-[#0C5A91]'}`} aria-hidden="true" />
                    {isVerify && (
                      <span className="relative hidden h-2 w-2 2xl:flex">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                      </span>
                    )}
                    <span>{link.label}</span>
                    {link.badge && !isActive && (
                      <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-300 text-[#012B53]">
                        {link.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Desktop Quick Action Buttons */}
            <div className="hidden xl:flex items-center gap-2 shrink-0 ml-1">
              <button
                type="button"
                onClick={() => handleLinkClick('/search')}
                className="inline-flex items-center justify-center rounded-full border border-[#0C5A91]/20 bg-white p-2.5 text-[#012B53] hover:bg-[#EAF4FB] hover:text-[#0C5A91] transition-colors shadow-xs cursor-pointer"
                aria-label="Search certificates, standards, and food safety queries"
                title="Search certificates, standards & food queries"
              >
                <Search className="w-4 h-4" />
              </button>
              {/* Signed in: profile menu. Signed out: portal login. */}
              {signedIn && currentUser ? (
                <ProfileMenu user={currentUser} onNavigate={handleLinkClick} onLogout={onLogout} />
              ) : (
              <button
                onClick={() => handleLinkClick('/login')}
                className="group relative inline-flex items-center gap-2 whitespace-nowrap px-4 py-2.5 text-[13px] font-bold text-white rounded-full bg-gradient-to-r from-[#012B53] via-[#0C5A91] to-[#4C8E20] hover:from-[#0C5A91] hover:via-[#012B53] hover:to-[#3E7D25] active:scale-95 transition-all duration-300 shadow-md shadow-emerald-900/20 ring-1 ring-emerald-400/30 cursor-pointer 2xl:gap-2.5 2xl:px-5 2xl:py-3 2xl:text-sm"
                title="Access the ESSOR client and team portal"
              >
                <Lock className="w-4 h-4" />
                <span>Portal Login</span>
              </button>
              )}
            </div>

            {/* Mobile Search + Animated Hamburger Button */}
            <div className="flex items-center gap-2 xl:hidden">
              <button
                type="button"
                onClick={() => handleLinkClick('/search')}
                className="inline-flex items-center justify-center p-2.5 rounded-xl bg-white hover:bg-[#EAF4FB] text-[#012B53] border border-[#012B53]/20 shadow-xs transition-colors cursor-pointer"
                aria-label="Search certificates and food safety queries"
                title="Search"
              >
                <Search className="w-5 h-5" />
              </button>
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="relative inline-flex items-center justify-center p-2.5 rounded-xl bg-[#012B53] hover:bg-[#0C5A91] text-white border border-[#012B53] shadow-md shadow-[#012B53]/20 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#75B72B] cursor-pointer"
                aria-label={mobileMenuOpen ? 'Close Navigation Menu' : 'Open Navigation Menu'}
                aria-expanded={mobileMenuOpen}
              >
                <div className="w-5 h-4 flex flex-col justify-between">
                  <span 
                    className={`h-0.5 w-full bg-white rounded-full transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] origin-center ${
                      mobileMenuOpen ? 'rotate-45 translate-y-[7px]' : ''
                    }`} 
                  />
                  <span 
                    className={`h-0.5 w-full bg-white rounded-full transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      mobileMenuOpen ? 'opacity-0 scale-x-0' : 'opacity-100 scale-x-100'
                    }`} 
                  />
                  <span 
                    className={`h-0.5 w-full bg-white rounded-full transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] origin-center ${
                      mobileMenuOpen ? '-rotate-45 -translate-y-[7px]' : ''
                    }`} 
                  />
                </div>
              </button>
            </div>

          </div>
        </div>
      </header>

      {/* ========================================================================= */}
      {/* 3. TRENDING MOBILE DRAWER: SILKY SMOOTH OPENING ANIMATION                 */}
      {/* ========================================================================= */}
      {/* Backdrop with Progressive Blur */}
      <div 
        className={`fixed inset-0 z-50 bg-black/60 backdrop-blur-sm transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] xl:hidden ${
          mobileMenuOpen ? 'opacity-100 pointer-events-auto visible' : 'opacity-0 pointer-events-none invisible'
        }`}
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden="true"
      />

      {/* Sliding Sheet Container with Spring Easing */}
      <div 
        className={`fixed top-0 right-0 bottom-0 z-50 w-full max-w-sm bg-[#FAF9F5] shadow-2xl transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] xl:hidden flex flex-col will-change-transform ${
          mobileMenuOpen 
            ? 'translate-x-0 opacity-100 pointer-events-auto' 
            : 'translate-x-full opacity-0 pointer-events-none'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation Menu"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between p-5 border-b border-neutral-200 bg-white">
          <div onClick={() => handleLinkClick('/')} className="cursor-pointer">
            <Logo size="sm" />
          </div>
          
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="p-2 rounded-full text-neutral-500 hover:text-black hover:bg-neutral-100 transition-colors cursor-pointer active:scale-90"
            aria-label="Close Navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Accredited Trust Banner in Drawer */}
        <div className="bg-[#012B53] px-5 py-2.5 flex items-center justify-between text-xs text-neutral-300 border-b border-emerald-700/40">
          <span className="flex items-center gap-1.5 text-emerald-300 font-semibold text-[11px]">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>Accredited GFSI Practice</span>
          </span>
          <span className="text-[10px] text-emerald-300/80">Ver. 2026</span>
        </div>

        {/* Scrollable Navigation Links List with Staggered Slide In */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 px-3 py-1">
            Navigation
          </div>

          {navLinks.map((link, idx) => {
            const isActive = currentPath === link.path || (link.path !== '/' && currentPath.startsWith(link.path));
            const Icon = link.icon;
            const isVerify = link.path === '/verify-certificate';

            return (
              <button
                key={link.path}
                onClick={() => handleLinkClick(link.path)}
                style={{
                  transitionDelay: mobileMenuOpen ? `${idx * 40 + 80}ms` : '0ms'
                }}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-semibold transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer transform ${
                  mobileMenuOpen ? 'translate-x-0 opacity-100' : 'translate-x-6 opacity-0'
                } ${
                  isActive
                    ? 'bg-[#0C5A91] text-white shadow-xs'
                    : isVerify
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 hover:bg-emerald-100'
                    : 'text-neutral-800 hover:bg-[#EAF4FB] hover:text-[#0C5A91] hover:shadow-xs'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-1.5 rounded-lg ${
                    isActive 
                      ? 'bg-emerald-900/60 text-emerald-300' 
                      : isVerify 
                      ? 'bg-white text-emerald-700' 
                      : 'bg-neutral-100 text-neutral-600'
                  }`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span>{link.label}</span>
                </div>

                <div className="flex items-center gap-2">
                  {link.badge && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                      {link.badge}
                    </span>
                  )}
                  <ChevronRight className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-neutral-400'}`} />
                </div>
              </button>
            );
          })}

        </div>

        {/* Drawer Footer Actions */}
        <div 
          style={{
            transitionDelay: mobileMenuOpen ? '420ms' : '0ms'
          }}
          className={`p-4 border-t border-neutral-200 bg-white space-y-2.5 transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] transform ${
            mobileMenuOpen ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
          }`}
        >
          {/* Portal access: profile card when signed in */}
          {signedIn && currentUser ? (
            <div className="rounded-2xl border border-slate-200 bg-[#F4F7FA] p-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-black" style={{ background: '#012B53', color: '#B7E56F' }}>
                  {initialsOf(currentUser)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-black text-[#012B53]">{currentUser.name}</p>
                  <p className="truncate text-xs text-slate-500">{currentUser.email}</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => handleLinkClick(getDefaultRouteForRole(currentUser.role))} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[#012B53] px-3 text-xs font-bold text-white cursor-pointer">
                  <LayoutDashboard className="h-4 w-4" /> {getWorkspaceLabel(currentUser.role)}
                </button>
                <button type="button" onClick={() => handleLinkClick(profilePathFor(currentUser))} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-[#012B53] cursor-pointer">
                  <UserRound className="h-4 w-4" /> My profile
                </button>
              </div>
              {onLogout && (
                <button type="button" onClick={() => { setMobileMenuOpen(false); onLogout(); }} className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-bold text-red-700 hover:bg-red-50 cursor-pointer">
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              )}
            </div>
          ) : (
          <button
            onClick={() => handleLinkClick('/login')}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-xs font-bold uppercase tracking-wider text-white bg-gradient-to-r from-[#012B53] via-[#0C5A91] to-[#4C8E20] hover:from-[#0C5A91] hover:via-[#012B53] hover:to-[#3E7D25] shadow-md shadow-emerald-950/20 active:scale-95 transition-all cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            <span>Portal Login</span>
          </button>
          )}

          {/* Direct Phone & Email Assistance for Mobile */}
          <div className="space-y-1.5 pt-1">
            <a
              href="tel:+916395843850"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-emerald-950 bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-300 transition-colors shadow-2xs"
            >
              <Phone className="w-3.5 h-3.5 text-emerald-700" />
              <span>Call / WhatsApp: +91 63958 43850</span>
            </a>

            <div className="grid grid-cols-1 gap-1.5 pt-1">
              <a
                href="mailto:business@essorcompliance.com"
                className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-neutral-700 bg-neutral-50 hover:bg-emerald-50 border border-neutral-200 transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span className="font-semibold text-emerald-900">Business:</span>
                </span>
                <span className="text-[11px] text-neutral-600">business@essorcompliance.com</span>
              </a>

              <a
                href="mailto:training@essorcompliance.com"
                className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-neutral-700 bg-neutral-50 hover:bg-emerald-50 border border-neutral-200 transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#012B53] shrink-0" />
                  <span className="font-bold text-neutral-900">Training:</span>
                </span>
                <span className="text-[11px] text-neutral-600">training@essorcompliance.com</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. SMOOTH BACK TO TOP FLOATING BUTTON                                     */}
      {/* ========================================================================= */}
      <button
        onClick={scrollToTop}
        className={`fixed bottom-6 right-6 z-40 p-3 rounded-full bg-[#012B53] text-emerald-300 border border-emerald-500/40 shadow-xl transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer hover:bg-[#012542] hover:scale-110 active:scale-90 ${
          showBackToTop ? 'translate-y-0 opacity-100 pointer-events-auto' : 'translate-y-8 opacity-0 pointer-events-none'
        }`}
        aria-label="Scroll back to top"
        title="Scroll to top"
      >
        <ArrowUp className="w-5 h-5" />
      </button>
    </>
  );
};
