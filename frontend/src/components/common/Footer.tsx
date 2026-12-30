import React from 'react';
import { Logo } from './Logo';
import { Mail, Phone, MapPin, ShieldCheck, ArrowUpRight, MessageCircle, CheckCircle2, Search } from 'lucide-react';
import { CMSContent, TrainingCourse } from '../../types';
import { InternalLink } from './InternalLink';
import { courseDisplayTitle } from '../../data/seoPages';
import { SERVICE_AREAS } from '../../data/locations';

interface FooterProps {
  cms: CMSContent;
  onNavigate: (path: string) => void;
  onOpenEnquiry: (service?: string) => void;
  /** Published courses, for the "Popular courses" links. */
  courses?: TrainingCourse[];
}

const SERVICES: { label: string; path: string }[] = [
  { label: 'Food Safety Certifications', path: '/services/audit-readiness' },
  { label: 'Gap Assessment', path: '/food-safety-gap-assessment' },
  { label: 'Audits & Gap Assessments', path: '/services/managed-support' },
  { label: 'Training Courses', path: '/training' },
  { label: 'Courses for Students', path: '/food-safety-courses-for-students' },
  { label: 'Food Safety Guides', path: '/guides' },
  { label: 'Areas We Serve', path: '/areas-we-serve' },
  { label: '8-Step Roadmap', path: '/our-process' },
  { label: 'Digital Compliance & CAPA', path: '/digital-compliance' },
  { label: 'Verify a Certificate', path: '/verify-certificate' }
];

const SCHEMES: { name: string; slug: string }[] = [
  { name: 'FSSC 22000', slug: 'fssc-22000' },
  { name: 'ISO 22000', slug: 'iso-22000' },
  { name: 'BRCGS', slug: 'brcgs' },
  { name: 'HACCP', slug: 'haccp' },
  { name: 'GMP & GHP', slug: 'gmp-ghp' },
  { name: 'SQF', slug: 'sqf' },
  { name: 'US FDA FSMA', slug: 'us-fda-fsma' },
  { name: 'Halal', slug: 'halal' },
  { name: 'Kosher', slug: 'kosher' },
  { name: 'FSSAI & FoSTaC', slug: 'fssai' },
  { name: 'EIA / EIC Export', slug: 'eia' }
];

const PROMISES = ['Hassle free', 'Fast turnaround', 'Well documented', 'Guaranteed results', 'Affordable pricing'];

const WHATSAPP_URL =
  'https://wa.me/916395843850?text=Hi%20ESSOR%20Team%2C%20I%20would%20like%20to%20consult%20regarding%20Food%20Safety%20%26%20Audit%20Services.';

const headingClass = 'text-xs font-black tracking-[0.18em] uppercase !text-[#A4D65E] mb-3';
const linkClass = 'text-[13px] text-white/85 hover:text-[#A4D65E] transition-colors text-left cursor-pointer leading-snug';

export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenEnquiry, courses = [] }) => {
  const popularCourses = courses
    .filter((c) => c.status === 'PUBLISHED' && c.slug)
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .slice(0, 8);
  return (
    <footer className="relative overflow-hidden bg-[#012542] text-white border-t-4 border-[#75B72B]">
      <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#75B72B]/10 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-6 sm:pt-12">
        {/* Brand + actions */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between pb-7 border-b border-white/10">
          <div className="max-w-md space-y-2.5">
            <Logo size="md" theme="dark" showTagline={false} />
            <p className="text-[13px] leading-relaxed !text-white/80">
              Food safety consulting, audit readiness and career-focused training for food businesses and professionals across India, on site and online: Delhi, Gurugram, Noida, Chandigarh, Sonipat, Panipat, Dehradun, Haridwar, Lucknow, Jaipur, Mumbai, Pune, Bengaluru, Hyderabad, Chennai, Ahmedabad, Kolkata and Indore.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onOpenEnquiry('Audit & Certification Readiness')}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-black uppercase tracking-wider shadow-lg transition-transform active:scale-95 cursor-pointer"
              style={{ backgroundColor: '#75B72B', color: '#012542' }}
            >
              Get a free assessment
              <ArrowUpRight className="h-4 w-4" />
            </button>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold shadow-lg transition-transform active:scale-95"
              style={{ backgroundColor: '#25D366', color: '#ffffff' }}
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </a>
          </div>
        </div>

        {/* Links */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 py-8 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <h4 className={headingClass}>Services</h4>
            <ul className="space-y-2">
              {SERVICES.map((item) => (
                <li key={item.path}>
                  <InternalLink to={item.path} onNavigate={onNavigate} className={linkClass}>
                    {item.label}
                  </InternalLink>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3 lg:order-3">
            <h4 className={headingClass}>Contact</h4>
            <ul className="space-y-2.5 text-[13px] text-white/85">
              <li>
                <a href="tel:+916395843850" className="flex items-center gap-2 hover:text-[#A4D65E] transition-colors">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-[#A4D65E]" />
                  +91 6395843850
                </a>
              </li>
              <li>
                <a href="mailto:business@essorcompliance.com" className="flex items-start gap-2 hover:text-[#A4D65E] transition-colors">
                  <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A4D65E]" />
                  <span>business<wbr />@essorcompliance.com</span>
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A4D65E]" />
                <span className="leading-snug">Doon IT Park, Sahastradhara Road, Dehradun, Uttarakhand</span>
              </li>
            </ul>
          </div>

          <div className="col-span-2 lg:col-span-6 lg:order-2">
            <div className="flex items-baseline justify-between gap-3">
              <h4 className={headingClass}>Standards we certify</h4>
              <InternalLink
                to="/standards"
                onNavigate={onNavigate}
                className="text-xs font-bold text-[#A4D65E] hover:underline cursor-pointer whitespace-nowrap"
              >
                View all →
              </InternalLink>
            </div>
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {SCHEMES.map((scheme) => (
                <InternalLink
                  key={scheme.slug}
                  to={`/standards/${scheme.slug}`}
                  onNavigate={onNavigate}
                  className="shrink-0 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/90 transition-colors hover:border-[#A4D65E] hover:text-[#A4D65E] cursor-pointer"
                >
                  {scheme.name}
                </InternalLink>
              ))}
            </div>
            {popularCourses.length > 0 && (
              <>
                <div className="mt-5 flex items-baseline justify-between gap-3">
                  <h4 className={headingClass}>Popular courses</h4>
                  <InternalLink
                    to="/training"
                    onNavigate={onNavigate}
                    className="text-xs font-bold text-[#A4D65E] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    All courses →
                  </InternalLink>
                </div>
                <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {popularCourses.map((course) => (
                    <InternalLink
                      key={course.id}
                      to={`/training/${course.slug}`}
                      onNavigate={onNavigate}
                      className="shrink-0 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/90 transition-colors hover:border-[#A4D65E] hover:text-[#A4D65E] cursor-pointer"
                    >
                      {courseDisplayTitle(course)}
                    </InternalLink>
                  ))}
                </div>
              </>
            )}
            <div className="mt-5 flex items-baseline justify-between gap-3">
              <h4 className={headingClass}>Food safety consultant in</h4>
              <InternalLink
                to="/areas-we-serve"
                onNavigate={onNavigate}
                className="text-xs font-bold text-[#A4D65E] hover:underline cursor-pointer whitespace-nowrap"
              >
                All areas →
              </InternalLink>
            </div>
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {SERVICE_AREAS.map((area) => (
                <InternalLink
                  key={area.slug}
                  to={`/food-safety-consultant/${area.slug}`}
                  onNavigate={onNavigate}
                  className="shrink-0 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/90 transition-colors hover:border-[#A4D65E] hover:text-[#A4D65E] cursor-pointer"
                >
                  {area.name}
                </InternalLink>
              ))}
            </div>
            <ul className="mt-5 hidden flex-wrap gap-x-4 gap-y-2 sm:flex">
              {PROMISES.map((promise) => (
                <li key={promise} className="flex items-center gap-1.5 text-xs text-white/75">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#A4D65E]" />
                  {promise}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 text-xs text-white/70 sm:flex-row sm:items-center sm:justify-between">
          <span style={{ color: 'rgba(255, 255, 255, 0.7)' }}>© {new Date().getFullYear()} ESSOR Compliance Solutions</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <InternalLink to="/about" onNavigate={onNavigate} className="hover:text-[#A4D65E] cursor-pointer">About</InternalLink>
            <InternalLink to="/contact" onNavigate={onNavigate} className="hover:text-[#A4D65E] cursor-pointer">Contact</InternalLink>
            <button type="button" onClick={() => onNavigate('/search')} className="inline-flex items-center gap-1 hover:text-[#A4D65E] cursor-pointer">
              <Search className="h-3 w-3" /> Search
            </button>
            <InternalLink
              to="/verify-certificate"
              onNavigate={onNavigate}
              className="inline-flex items-center gap-1 font-bold text-[#A4D65E] hover:underline cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Verify certificate
            </InternalLink>
          </div>
        </div>
      </div>
    </footer>
  );
};
