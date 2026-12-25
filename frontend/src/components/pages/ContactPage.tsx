import React from 'react';
import { Mail, Phone, MapPin, Clock, MessageCircle, ChevronRight, ShieldCheck } from 'lucide-react';
import { GuidedEnquiryForm } from '../common/GuidedEnquiryForm';
import { CMSContent, ServiceItem } from '../../types';
import { Logo } from '../common/Logo';
import kitchenImage from '../../assets/images/kitchen_hygiene_audit_1792394924443.jpg';
import auditImage from '../../assets/images/audit_readiness_inspection_1791962115904.jpg';

interface ContactPageProps {
  cms: CMSContent;
  services: ServiceItem[];
  onOpenEnquiryModal: () => void;
  onNavigate: (path: string) => void;
}

const WHATSAPP_URL = 'https://wa.me/916395843850?text=Hi%20ESSOR%20Team%2C%20I%20would%20like%20to%20consult%20regarding%20Food%20Safety%20%26%20Audit%20Services.';
const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const LINK = `flex min-h-11 items-center gap-3 hover:underline ${FOCUS}`;
const WRAP = 'mx-auto max-w-6xl px-3 sm:px-6 lg:px-8';

export const ContactPage: React.FC<ContactPageProps> = ({ services, onNavigate }) => {
  return (
    <div className="min-h-screen w-full bg-[#FAFBF9] pb-12">
      <nav aria-label="Breadcrumb" className="border-b border-neutral-200 bg-white">
        <div className={`${WRAP} flex items-center gap-2 py-3 text-sm text-neutral-500`}>
          <button type="button" onClick={() => onNavigate('/')} className={`hover:text-[#012B53] ${FOCUS}`}>Home</button>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          <span aria-current="page" className="font-bold text-neutral-900">Contact</span>
        </div>
      </nav>

      <header className={`${WRAP} pt-3 sm:pt-5`}>
        <div className="relative overflow-hidden rounded-2xl" style={{ background: '#012B53' }}>
          <img src={auditImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(100deg, rgba(1,43,83,0.97) 0%, rgba(1,43,83,0.88) 55%, rgba(12,90,145,0.76) 100%)' }} />
          <div className="relative px-4 py-5 sm:px-7 sm:py-8">
            {/* Inline colours stop global CSS from hiding text on the photo */}
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl" style={{ color: '#FFFFFF' }}>Let’s get you audit-ready</h1>
            <p className="mt-1.5 max-w-xl text-sm sm:text-base" style={{ color: '#EAF4FB' }}>
              Share a few details—our specialist will return a clear next-step plan within one working day.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#0C5A91] px-5 text-sm font-bold text-white hover:bg-[#1373AE] ${FOCUS}`}>
                <MessageCircle className="h-4 w-4" /> WhatsApp us
              </a>
              <a href="tel:+916395843850" className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/50 px-5 text-sm font-bold ${FOCUS}`} style={{ color: '#FFFFFF' }}>
                <Phone className="h-4 w-4" /> Call now
              </a>
            </div>
          </div>
        </div>
      </header>

      <main className={`${WRAP} grid items-start gap-4 pt-4 lg:grid-cols-[1.45fr_1fr]`}>
        <section className="overflow-hidden rounded-2xl border border-[#0C5A91]/20 bg-white shadow-[0_12px_32px_rgba(1,43,83,0.08)]">
          <div className="border-b border-neutral-100 px-5 pt-5 pb-4 sm:px-7 sm:pt-6">
            <h2 className="flex items-center gap-2 text-lg sm:text-xl font-extrabold text-[#012B53]">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#3E7D25]" aria-hidden="true" /> Send your enquiry
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-neutral-600">
              2 quick steps · we reply within one working day.
            </p>
          </div>

          <GuidedEnquiryForm services={services} sourcePage="/contact" successActionLabel="Send another enquiry" />
        </section>

        <aside className="space-y-4">
          <address className="rounded-2xl border border-neutral-200 bg-white p-5 text-sm not-italic text-neutral-700">
            <Logo size="md" theme="light" />
            <p className="mt-4 flex gap-3"><MapPin className="h-5 w-5 shrink-0 text-[#3E7D25]" />Doon IT Park, Sahastradhara Road, Dehradun, Uttarakhand, India</p>
            <div className="mt-2">
              <a href="tel:+916395843850" className={LINK}><Phone className="h-5 w-5 shrink-0 text-[#3E7D25]" />+91 63958 43850</a>
              <a href="mailto:business@essorcompliance.com" className={`${LINK} break-all`}><Mail className="h-5 w-5 shrink-0 text-[#3E7D25]" />business@essorcompliance.com</a>
              <a href="mailto:training@essorcompliance.com" className={`${LINK} break-all`}><Mail className="h-5 w-5 shrink-0 text-[#3E7D25]" />training@essorcompliance.com</a>
            </div>
            <p className="mt-2 flex gap-3 border-t border-neutral-100 pt-3">
              <Clock className="h-5 w-5 shrink-0 text-[#3E7D25]" />
              <span>Monday to Friday, 09:00 to 18:00 IST<strong className="block text-[#2E6B1F]">24/7 on call for pre-audit emergencies</strong></span>
            </p>
          </address>

          <figure className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
            <img src={kitchenImage} alt="Food processing hygiene check" loading="lazy" className="aspect-[16/9] w-full object-cover" />
            <figcaption className="p-4 text-sm font-bold text-[#012B53]">On-site plant and facility visits across India</figcaption>
          </figure>
        </aside>
      </main>
    </div>
  );
};
