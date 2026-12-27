import React, { useState, useEffect, useRef } from 'react';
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
import { scrollToElement, getLenis } from '../../hooks/useSmoothScroll';
import { User, UserRole } from '../../types';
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

/** Colour emoji font stack, so food emojis render in colour on every OS. */
const EMOJI = "font-['Segoe_UI_Emoji','Apple_Color_Emoji','Noto_Color_Emoji',sans-serif] leading-none";

/** Fresh-produce colour line (tomato, turmeric, leaf, mint, water, navy). */
const PRODUCE_STRIPE = 'linear-gradient(90deg, #E4572E 0%, #F2B705 20%, #75B72B 42%, #16A34A 60%, #0C5A91 80%, #012B53 100%)';

/** Food-safety messages for the moving strip above the header. */
const TICKER_ITEMS: { emoji: string; lead: string; rest: string }[] = [
  { emoji: '🍽️', lead: 'Professional Food Safety Audits', rest: 'for every business' },
  { emoji: '🥗', lead: 'IIT, IIM & NIFTEM professionals', rest: 'guide your compliance' },
  { emoji: '👩‍🍳', lead: 'Certified trainers', rest: 'for students & food industry professionals' },
  { emoji: '🍅', lead: 'FSSAI, HACCP & GMP', rest: 'audit and compliance support' },
  { emoji: '🧀', lead: 'ISO 22000, FSSC 22000 & BRCGS', rest: 'implementation support' },
  { emoji: '🥬', lead: 'GHP, PRP & food hygiene', rest: 'assessments for food businesses' },
  { emoji: '🥛', lead: 'Dairy · Spices · Bakery · Packaging', rest: 'serving every food sector' },
  { emoji: '🌾', lead: 'IFS Food, SQF & global standards', rest: 'support' },
  { emoji: '🌿', lead: 'Halal, Kosher & Organic', rest: 'certification readiness' },
  { emoji: '🍞', lead: 'Internal, supplier & third-party audits', rest: 'for food industries' },
  { emoji: '🍎', lead: 'Practical food safety training', rest: 'for students & graduates' },
  { emoji: '🥭', lead: 'Affordable audit & compliance', rest: 'solutions for food businesses' }
];

const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super admin',
  ADMIN: 'Admin',
  OPERATIONS_MANAGER: 'Operations',
  SALES: 'Sales',
  CONTENT_MANAGER: 'Content team',
  TRAINER: 'Trainer',
  AUDITOR_CONSULTANT: 'Consultant',
  CLIENT_ADMIN: 'Company admin',
  CLIENT_STAFF: 'Company staff',
  PARTICIPANT: 'Learner'
};

const roleLabelOf = (user: User) => ROLE_LABELS[user.role] || 'Member';
const firstNameOf = (user: User) => (user.name || user.email).split(/[\s@]/)[0];
const workspaceHintOf = (user: User) =>
  user.role === 'PARTICIPANT' ? 'Courses, bookings & certificates' : 'Open your dashboard';

/** Initials avatar with a fresh-produce ring and an "online" dot. */
const Avatar: React.FC<{ user: User; size?: 'sm' | 'lg' }> = ({ user, size = 'sm' }) => (
  <span
    className="relative inline-flex shrink-0 rounded-full p-[2px]"
    style={{ background: 'conic-gradient(from 210deg, #75B72B, #F2B705, #E4572E, #0C5A91, #75B72B)' }}
  >
    <span
      className={`flex items-center justify-center rounded-full bg-[#012B53] font-black text-[#B7E56F] ring-2 ring-white ${
        size === 'lg' ? 'h-12 w-12 text-base' : 'h-8 w-8 text-xs'
      }`}
    >
      {initialsOf(user)}
    </span>
    <span
      className={`absolute bottom-0 right-0 rounded-full bg-emerald-500 ring-2 ring-white ${size === 'lg' ? 'h-3.5 w-3.5' : 'h-2.5 w-2.5'}`}
      aria-hidden="true"
    />
  </span>
);

/** Gradient greeting card shared by the desktop dropdown and the mobile menu. */
const ProfileHeader: React.FC<{ user: User }> = ({ user }) => (
  <div
    className="relative overflow-hidden p-4 text-white"
    style={{ background: 'linear-gradient(135deg, #012B53 0%, #0C5A91 55%, #2F8F3A 100%)' }}
  >
    <span aria-hidden="true" className={`pointer-events-none absolute -right-1 -top-1 select-none text-4xl opacity-25 ${EMOJI}`}>🥗</span>
    <span aria-hidden="true" className={`pointer-events-none absolute bottom-1 right-10 select-none text-2xl opacity-20 ${EMOJI}`}>🍎</span>
    <div className="relative flex items-center gap-3">
      <Avatar user={user} size="lg" />
      <div className="min-w-0">
        <p className="truncate text-base font-black text-white">
          Namaste, {firstNameOf(user)} <span aria-hidden="true" className={EMOJI}>🙏</span>
        </p>
        <p className="truncate text-xs text-white/85">{user.email}</p>
        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#B7E56F] px-2 py-0.5 text-xs font-black text-[#012B53]">
          <span aria-hidden="true" className={EMOJI}>🍃</span> {roleLabelOf(user)}
        </span>
      </div>
    </div>
  </div>
);

/** One row in the profile dropdown: tinted icon tile, title and a short hint. */
const ProfileMenuItem: React.FC<{
  icon: React.ElementType;
  title: string;
  hint: string;
  tint: string;
  tone?: 'default' | 'danger';
  onClick: () => void;
}> = ({ icon: Icon, title, hint, tint, tone = 'default', onClick }) => (
  <button
    type="button"
    role="menuitem"
    onClick={onClick}
    className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left cursor-pointer transition-colors ${
      tone === 'danger' ? 'hover:bg-red-50' : 'hover:bg-[#F1F8EA]'
    }`}
  >
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ background: tint }}>
      <Icon className={`h-4 w-4 ${tone === 'danger' ? 'text-red-600' : 'text-[#0C5A91]'}`} aria-hidden="true" />
    </span>
    <span className="min-w-0">
      <span className={`block text-sm font-bold ${tone === 'danger' ? 'text-red-700' : 'text-[#012B53]'}`}>{title}</span>
      <span className="block truncate text-xs text-slate-500">{hint}</span>
    </span>
  </button>
);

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
        className={`inline-flex items-center gap-2.5 rounded-full border py-1 pl-1 pr-3 text-left shadow-xs transition-all cursor-pointer ${
          open
            ? 'border-[#75B72B] bg-[#F1F8EA] ring-2 ring-[#75B72B]/25'
            : 'border-emerald-200 bg-gradient-to-r from-[#F3FAEC] to-white hover:border-[#75B72B]'
        }`}
      >
        <Avatar user={user} />
        <span className="leading-tight">
          <span className="block max-w-[8rem] truncate text-[13px] font-black text-[#012B53]">{firstNameOf(user)}</span>
          <span className="block text-xs font-semibold text-emerald-700">{roleLabelOf(user)}</span>
        </span>
        <ChevronDown className={`h-4 w-4 text-[#012B53] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-[#012B53]/15">
          <ProfileHeader user={user} />
          <div className="h-[3px]" style={{ background: PRODUCE_STRIPE }} aria-hidden="true" />
          <div className="space-y-0.5 p-2">
            <ProfileMenuItem icon={LayoutDashboard} title={getWorkspaceLabel(user.role)} hint={workspaceHintOf(user)} tint="#EAF4FB" onClick={() => go(getDefaultRouteForRole(user.role))} />
            <ProfileMenuItem icon={UserRound} title="My profile" hint="Your details and settings" tint="#EAF7E4" onClick={() => go(profilePathFor(user))} />
            <ProfileMenuItem icon={ShieldCheck} title="Verify a certificate" hint="Check any ESSOR certificate" tint="#FFF4DC" onClick={() => go('/verify-certificate')} />
          </div>
          {onLogout && (
            <div className="border-t border-slate-100 p-2">
              <ProfileMenuItem icon={LogOut} title="Sign out" hint="End this session on this device" tint="#FDECEC" tone="danger" onClick={() => { setOpen(false); onLogout(); }} />
            </div>
          )}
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

  /** Set when a menu link is tapped, so closing the menu does not scroll the new page back down. */
  const leavingForPageRef = useRef(false);

  // While the phone menu is open: close the keyboard (a focused search box would leave the screen
  // shifted on iPhones), pause the smooth scroll and pin the page behind, as the pop-ups do.
  useEffect(() => {
    if (!mobileMenuOpen) return;
    leavingForPageRef.current = false;
    const active = document.activeElement as HTMLElement | null;
    if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) active.blur();
    const scrollY = window.scrollY;
    const previous = {
      html: document.documentElement.style.overflow,
      overflow: document.body.style.overflow,
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width
    };
    getLenis()?.stop();
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = '100%';
    return () => {
      document.documentElement.style.overflow = previous.html;
      document.body.style.overflow = previous.overflow;
      document.body.style.position = previous.position;
      document.body.style.top = previous.top;
      document.body.style.width = previous.width;
      // Back where the visitor was, unless they picked a page (that one opens at the top).
      window.scrollTo(0, leavingForPageRef.current ? 0 : scrollY);
      getLenis()?.start();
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

  const navLinks: { label: string; path: string; icon: React.ElementType; emoji: string; hint: string; tint: string; badge?: string }[] = [
    { label: 'Services', path: '/services', icon: Layers, emoji: '🔬', hint: 'Audits & consulting', tint: '#EAF4FB' },
    { label: 'Audit Standards', path: '/standards', icon: Award, emoji: '📜', hint: 'FSSAI, ISO, BRCGS & more', tint: '#FFF4DC' },
    { label: 'Training', path: '/training', icon: GraduationCap, emoji: '🎓', hint: 'Courses & certificates', tint: '#EAF7E4' },
    { label: 'Digital Tools', path: '/digital-compliance', icon: Cpu, emoji: '📱', hint: 'Smart compliance tools', tint: '#F1ECFB' },
    { label: 'Our Process', path: '/our-process', icon: Compass, emoji: '🧭', hint: 'How we get you audit-ready', tint: '#E6F6F3' },
    { label: 'About', path: '/about', icon: Award, emoji: '🌱', hint: 'Our team & story', tint: '#EEF7E2' },
    { label: 'Contact', path: '/contact', icon: PhoneCall, emoji: '📞', hint: 'Call, email or visit', tint: '#FDECE8' },
    { label: 'Verify Certificate', path: '/verify-certificate', icon: ShieldCheck, emoji: '✅', hint: 'Check a certificate', tint: '#EAF7E4', badge: 'Live' }
  ];

  const handleLinkClick = (path: string) => {
    leavingForPageRef.current = true;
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
        className="relative z-40 overflow-hidden text-xs text-emerald-50 select-none"
        style={{ background: 'linear-gradient(90deg, #0B3B2E 0%, #012B53 50%, #0B3B2E 100%)' }}
        role="region"
        aria-label="ESSOR compliance services announcement"
      >
        <div className="flex items-stretch">
          <div className="relative min-w-0 flex-1 overflow-hidden" aria-label="Affordable audit and training updates">
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-[#0B3B2E] to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-[#0B3B2E] to-transparent" />
            <div className="animate-nav-ticker flex w-max items-center whitespace-nowrap py-1.5">
              {[0, 1].map((copy) => (
                <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1 ? true : undefined}>
                  {TICKER_ITEMS.map((item) => (
                    <span key={item.lead} className="inline-flex items-center">
                      <span aria-hidden="true" className={`mr-2 text-[15px] ${EMOJI}`}>{item.emoji}</span>
                      <span className="text-[12.5px] tracking-[0.01em] [text-shadow:0_1px_2px_rgba(0,0,0,0.35)]">
                        <strong className="font-black text-white">{item.lead}</strong>{' '}
                        <span className="font-bold text-[#C5EB8E]">{item.rest}</span>
                      </span>
                      <span aria-hidden="true" className="mx-5 h-1.5 w-1.5 rotate-45 rounded-[1px] bg-[#A4D65E]" />
                    </span>
                  ))}
                </div>
              ))}
            </div>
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
                  : 'border-emerald-200/70 bg-gradient-to-r from-[#F3FAEC] via-white to-[#EEF6FC] shadow-[0_10px_24px_rgba(1,43,83,0.10)]'
              }`}
              aria-label="Primary Navigation"
            >
              {navLinks.map((link) => {
                const isActive = currentPath === link.path || (link.path !== '/' && currentPath.startsWith(link.path));
                const isVerify = link.path === '/verify-certificate';
                return (
                  <button
                    key={link.path}
                    onClick={() => handleLinkClick(link.path)}
                    className={`relative flex items-center gap-1 px-2.5 py-2 rounded-lg whitespace-nowrap transition-all duration-300 cursor-pointer 2xl:gap-1.5 2xl:px-3 2xl:py-2.5 ${
                      isActive
                        ? 'bg-gradient-to-r from-[#0C5A91] to-[#2F8F3A] text-white shadow-sm'
                        : scrolled
                        ? 'text-white hover:bg-white/10 hover:text-[#B7E56F]'
                        : 'text-neutral-700 hover:bg-[#E6F4DA] hover:text-[#1F5A12]'
                    }`}
                  >
                    <span className={`hidden text-base 2xl:inline ${EMOJI}`} aria-hidden="true">{link.emoji}</span>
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
                aria-label="Search courses, standards and food safety questions"
                title="Search courses, standards & food safety questions"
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
            {/* One clean pill: search icon, a thin divider, then the menu button. */}
            <div className="flex items-center gap-1 rounded-full border border-[#012B53]/10 bg-white p-1 shadow-[0_4px_14px_rgba(1,43,83,0.08)] xl:hidden">
              <button
                type="button"
                onClick={() => handleLinkClick('/search')}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#012B53] transition-colors hover:bg-[#EAF4FB] active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#75B72B]"
                aria-label="Search courses and food safety questions"
                title="Search"
              >
                <Search className="h-[18px] w-[18px]" />
              </button>
              <span className="h-5 w-px bg-[#012B53]/10" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="relative inline-flex h-10 items-center gap-2 rounded-full pl-3.5 pr-4 text-[13px] font-bold text-white shadow-sm transition-all duration-300 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#75B72B]"
                style={{ background: 'linear-gradient(135deg, #012B53 0%, #0C5A91 100%)', color: '#FFFFFF' }}
                aria-label={mobileMenuOpen ? 'Close Navigation Menu' : 'Open Navigation Menu'}
                aria-expanded={mobileMenuOpen}
              >
                {/* Two-line icon (short lower line) that turns into an X when open */}
                <span className="relative block h-3 w-[18px]" aria-hidden="true">
                  <span
                    className={`absolute left-0 h-0.5 w-full rounded-full bg-white transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      mobileMenuOpen ? 'top-[5px] rotate-45' : 'top-0'
                    }`}
                  />
                  <span
                    className={`absolute left-0 h-0.5 rounded-full transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      mobileMenuOpen ? 'top-[5px] w-full -rotate-45 bg-white' : 'top-[10px] w-3/5 bg-[#B7E56F]'
                    }`}
                  />
                </span>
                <span>{mobileMenuOpen ? 'Close' : 'Menu'}</span>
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
        className={`fixed inset-y-0 right-0 z-50 h-[100dvh] w-full sm:max-w-sm bg-[#F6FAF1] sm:shadow-2xl transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] xl:hidden flex flex-col will-change-transform ${
          mobileMenuOpen
            ? 'translate-x-0 opacity-100 pointer-events-auto'
            : 'translate-x-full opacity-0 pointer-events-none'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation Menu"
        data-lenis-prevent
      >
        {/* Drawer Header */}
        <div className="relative flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3">
          <div onClick={() => handleLinkClick('/')} className="cursor-pointer">
            <Logo size="sm" />
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#F1F8EA] text-[#012B53] hover:bg-[#E2F1D3] transition-colors cursor-pointer active:scale-90"
            aria-label="Close Navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-4 [-webkit-overflow-scrolling:touch]" data-lenis-prevent>
          {/* Profile card (signed in) or welcome card (signed out) */}
          <div
            style={{ transitionDelay: mobileMenuOpen ? '60ms' : '0ms' }}
            className={`overflow-hidden rounded-2xl shadow-lg shadow-[#012B53]/15 transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              mobileMenuOpen ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
            }`}
          >
            {signedIn && currentUser ? (
              <>
                <ProfileHeader user={currentUser} />
                <div className="grid grid-cols-2 gap-2 bg-white p-2.5">
                  <button
                    type="button"
                    onClick={() => handleLinkClick(getDefaultRouteForRole(currentUser.role))}
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[#012B53] px-2 text-xs font-bold text-white cursor-pointer active:scale-95"
                  >
                    <LayoutDashboard className="h-4 w-4 text-[#B7E56F]" /> {getWorkspaceLabel(currentUser.role)}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick(profilePathFor(currentUser))}
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-[#F1F8EA] px-2 text-xs font-bold text-[#012B53] cursor-pointer active:scale-95"
                  >
                    <UserRound className="h-4 w-4 text-emerald-700" /> My profile
                  </button>
                </div>
              </>
            ) : (
              <div
                className="relative overflow-hidden p-4 text-white"
                style={{ background: 'linear-gradient(135deg, #012B53 0%, #0C5A91 55%, #2F8F3A 100%)' }}
              >
                <span aria-hidden="true" className={`pointer-events-none absolute -right-1 -top-1 select-none text-5xl opacity-25 ${EMOJI}`}>🥗</span>
                <p className="relative text-base font-black text-white">
                  Welcome to ESSOR <span aria-hidden="true" className={EMOJI}>🍃</span>
                </p>
                <p className="relative mt-0.5 text-xs text-white/85">Sign in to see your courses, bookings and certificates.</p>
                <button
                  onClick={() => handleLinkClick('/login')}
                  className="relative mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-black hover:brightness-95 active:scale-95 transition-all cursor-pointer"
                  style={{ background: '#B7E56F', color: '#012B53' }}
                >
                  <Lock className="w-4 h-4" />
                  <span>Portal Login</span>
                </button>
              </div>
            )}
          </div>

          {/* Navigation tiles */}
          <p className="mt-5 mb-2 px-1 text-xs font-black uppercase tracking-wider text-emerald-800/70">Explore</p>
          <div className="grid grid-cols-2 gap-2.5">
            {navLinks.map((link, idx) => {
              const isActive = currentPath === link.path || (link.path !== '/' && currentPath.startsWith(link.path));
              return (
                <button
                  key={link.path}
                  onClick={() => handleLinkClick(link.path)}
                  style={{ transitionDelay: mobileMenuOpen ? `${idx * 35 + 100}ms` : '0ms' }}
                  className={`relative flex min-h-[84px] flex-col items-start gap-1.5 rounded-2xl border p-3 text-left transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer active:scale-95 ${
                    mobileMenuOpen ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
                  } ${
                    isActive
                      ? 'border-[#0C5A91] bg-[#012B53] text-white shadow-md'
                      : 'border-white bg-white text-[#012B53] shadow-xs hover:border-[#75B72B]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg ${EMOJI}`}
                    style={{ background: isActive ? 'rgba(255,255,255,0.14)' : link.tint }}
                  >
                    {link.emoji}
                  </span>
                  <span className="text-sm font-black leading-tight">{link.label}</span>
                  <span className={`text-xs leading-snug ${isActive ? 'text-white/75' : 'text-slate-500'}`}>{link.hint}</span>
                  {link.badge && (
                    <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      {link.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Talk to us */}
          <p className="mt-5 mb-2 px-1 text-xs font-black uppercase tracking-wider text-emerald-800/70">Talk to us</p>
          <div className="space-y-2">
            <a
              href="tel:+916395843850"
              className="flex min-h-12 items-center gap-3 rounded-2xl border border-emerald-200 bg-white px-3 shadow-xs hover:border-[#75B72B]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF7E4]">
                <Phone className="h-4 w-4 text-emerald-700" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-black text-[#012B53]">+91 63958 43850</span>
                <span className="block text-xs text-slate-500">Call or WhatsApp</span>
              </span>
            </a>
            <div className="grid grid-cols-2 gap-2">
              <a
                href="mailto:business@essorcompliance.com"
                className="flex min-h-12 items-center gap-2 rounded-2xl border border-white bg-white px-3 py-2 shadow-xs hover:border-[#75B72B]"
                title="business@essorcompliance.com"
              >
                <Mail className="h-4 w-4 shrink-0 text-[#0C5A91]" />
                <span className="min-w-0">
                  <span className="block text-xs font-black text-[#012B53]">Business</span>
                  <span className="block truncate text-xs text-slate-500">business@essorcompliance.com</span>
                </span>
              </a>
              <a
                href="mailto:training@essorcompliance.com"
                className="flex min-h-12 items-center gap-2 rounded-2xl border border-white bg-white px-3 py-2 shadow-xs hover:border-[#75B72B]"
                title="training@essorcompliance.com"
              >
                <GraduationCap className="h-4 w-4 shrink-0 text-emerald-700" />
                <span className="min-w-0">
                  <span className="block text-xs font-black text-[#012B53]">Training</span>
                  <span className="block truncate text-xs text-slate-500">training@essorcompliance.com</span>
                </span>
              </a>
            </div>
          </div>

          {signedIn && onLogout && (
            <button
              type="button"
              onClick={() => { setMobileMenuOpen(false); onLogout(); }}
              className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-red-100 bg-white text-sm font-bold text-red-700 hover:bg-red-50 cursor-pointer"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          )}
        </div>

        {/* Sticky enquiry action */}
        <div className="border-t border-emerald-100 bg-white p-3">
          <button
            type="button"
            onClick={() => { setMobileMenuOpen(false); onOpenEnquiry(); }}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-black text-white shadow-md shadow-emerald-900/20 active:scale-95 transition-transform cursor-pointer"
            style={{ background: 'linear-gradient(90deg, #012B53 0%, #0C5A91 50%, #2F8F3A 100%)' }}
          >
            <span aria-hidden="true" className={EMOJI}>🍃</span> Get a free consultation
            <ChevronRight className="h-4 w-4" />
          </button>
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
