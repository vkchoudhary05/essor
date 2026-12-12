import React from 'react';
import { ArrowRight, Target, Eye, Compass, CheckCircle2, Phone, Mail, MapPin, ChevronRight, MessageCircle } from 'lucide-react';
import { CMSContent } from '../../types';
import { TEAM_CAPABILITIES } from '../../data/initialData';
import { Logo } from '../common/Logo';
import teamImage from '../../assets/images/team_consulting_operations_1791962117427.jpg';
import produceImage from '../../assets/images/fresh_produce_inspection_1792395403170.jpg';
import auditImage from '../../assets/images/audit_readiness_inspection_1791962115904.jpg';

interface AboutPageProps {
  cms: CMSContent;
  onNavigate: (path: string) => void;
  onOpenEnquiry: () => void;
}

const PROMISES = ['Simple and hassle-free', 'Quick turnaround', 'Well documented', 'Results-focused', 'Customer satisfaction first', 'Affordable pricing'];

const WORK = [
  { image: produceImage, title: 'Raw material checks', text: 'Freshness, hygiene grading and pesticide residue checks.' },
  { image: auditImage, title: 'Factory floor audits', text: 'Sanitation, CCP monitoring, equipment and calibration records.' },
  { image: teamImage, title: 'Documentation and CAPA', text: 'Root-cause analysis, audit closure and team coaching.' },
];

const REASONS = [
  ['Clear pricing', 'Plans suited to the size of your facility.'],
  ['Approachable auditors', 'Practical advice on the floor, in plain language.'],
  ['Better performance', 'Help to reduce food waste, recalls and customer penalties.'],
  ['Wider markets', 'Prepare for export and retail vendor approvals.'],
];

const GRADIENT = 'linear-gradient(120deg, #012B53 0%, #0F4C5C 50%, #2E6B1F 100%)';
/* Keep only what your trainers can show proof of */
const TRAINERS = [
  ['NIFTEM', 'Food technology background'],
  ['IIT', 'Technical background'],
  ['IIM', 'Management background'],
  ['Certified', 'Qualified food safety trainers'],
];

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const WRAP = 'mx-auto max-w-6xl px-3 sm:px-6 lg:px-8';
const CARD = 'rounded-2xl border border-neutral-200 bg-white';
const CONTACT = `flex min-h-11 items-center gap-3 hover:text-[#012B53] hover:underline ${FOCUS}`;

export const AboutPage: React.FC<AboutPageProps> = ({ cms, onNavigate, onOpenEnquiry }) => {
  // This wording replaces the purpose, vision and mission text from cms
  const beliefs = [
    { Icon: Compass, title: 'Our purpose', text: 'We are committed to helping organizations build robust and audit-ready food-safety systems. Through expert assessment, structured implementation, team capability development, and ongoing compliance support, we enable our clients to meet applicable standards, address gaps effectively, and maintain readiness beyond the audit cycle.' },
    { Icon: Eye, title: 'Our vision', text: 'Build trust through food-safety expertise, create recurring value through managed compliance, and scale delivery through an AI-enabled compliance platform.' },
    { Icon: Target, title: 'Our mission', text: 'Help growing manufacturers and exporters move from audit pressure to disciplined, continuous compliance.' },
  ];

  return (
    <div className="min-h-screen w-full bg-[#FAFBF9] pb-12">
      <nav aria-label="Breadcrumb" className="border-b border-neutral-200 bg-white">
        <div className={`${WRAP} flex items-center gap-2 py-3 text-sm text-neutral-500`}>
          <button type="button" onClick={() => onNavigate('/')} className={`hover:text-[#012B53] ${FOCUS}`}>Home</button>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          <span aria-current="page" className="font-bold text-neutral-900">About</span>
        </div>
      </nav>

      <header className={`${WRAP} pt-3 sm:pt-5`}>
        <div className="relative overflow-hidden rounded-2xl" style={{ background: '#012B53' }}>
          <img src={teamImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(100deg, rgba(1,43,83,0.96) 0%, rgba(1,43,83,0.86) 55%, rgba(46,107,31,0.7) 100%)' }} />
          <div className="relative px-4 py-6 sm:px-7 sm:py-9">
            {/* Inline colours stop global CSS from hiding text on the photo */}
            <p className="text-sm font-bold" style={{ color: '#B7E56F' }}>Compliance for a safer tomorrow</p>
            <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl" style={{ color: '#FFFFFF' }}>About Essor Compliance Solutions</h1>
            <p className="mt-1.5 max-w-xl text-sm sm:text-base" style={{ color: '#E6F4EC' }}>
              We help food businesses build food safety systems that meet standards and work on the factory floor.
            </p>
            <button type="button" onClick={onOpenEnquiry} className={`mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-full px-5 text-sm font-bold hover:brightness-95 ${FOCUS}`} style={{ background: '#B7E56F', color: '#012B53' }}>
              Talk to an auditor <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className={`${WRAP} space-y-10 pt-4`}>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {PROMISES.map((p) => (
            <li key={p} className={`${CARD} flex items-center gap-2 p-3 text-xs font-bold text-neutral-900 sm:text-sm`}>
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#3E7D25]" aria-hidden="true" />{p}
            </li>
          ))}
        </ul>

        <section>
          <h2 className="text-xl font-black text-[#012B53] sm:text-2xl">What we do on site</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {WORK.map((w) => (
              <article key={w.title} className={`${CARD} overflow-hidden`}>
                <img src={w.image} alt={w.title} loading="lazy" className="aspect-[16/9] w-full object-cover sm:aspect-[4/3]" />
                <div className="p-4">
                  <h3 className="text-base font-black text-neutral-900">{w.title}</h3>
                  <p className="mt-1 text-sm text-neutral-600">{w.text}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          {beliefs.map(({ Icon, title, text }, i) => (
            <article key={title} className={`${CARD} overflow-hidden transition-shadow hover:shadow-xl ${i === 0 ? 'lg:col-span-3' : i === 2 ? 'lg:col-span-2' : ''}`}>
              <div className="h-1.5" style={{ background: GRADIENT }} />
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:p-6">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl" style={{ background: GRADIENT }}>
                  <Icon className="h-6 w-6" style={{ color: '#FFFFFF' }} aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-[#012B53]">{title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-700 sm:text-base">{text}</p>
                </div>
              </div>
            </article>
          ))}
        </section>

        <section className="rounded-2xl p-5 sm:p-7" style={{ background: GRADIENT }}>
          <h2 className="text-xl font-black sm:text-2xl" style={{ color: '#FFFFFF' }}>Learn from qualified trainers</h2>
          <p className="mt-1 text-sm" style={{ color: '#E6F4EC' }}>Certified trainers with NIFTEM, IIT and IIM backgrounds.</p>
          <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {TRAINERS.map(([name, field]) => (
              <li key={name} className="rounded-xl bg-white p-4">
                <p className="text-lg font-black text-[#012B53]">{name}</p>
                <p className="mt-0.5 text-sm text-neutral-600">{field}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className={`${CARD} p-5 sm:p-6`}>
            <h2 className="text-xl font-black text-[#012B53] sm:text-2xl">Why food businesses choose us</h2>
            <p className="mt-2 text-sm text-neutral-600">Stay prepared all year instead of rushing before an audit.</p>
            <ul className="mt-4 space-y-3">
              {REASONS.map(([title, text]) => (
                <li key={title} className="flex gap-3 text-sm text-neutral-700">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#3E7D25]" aria-hidden="true" />
                  <span><strong className="text-neutral-900">{title}:</strong> {text}</span>
                </li>
              ))}
            </ul>
          </div>

          <address className={`${CARD} p-5 text-sm not-italic text-neutral-700 sm:p-6`}>
            <Logo size="md" theme="light" />
            <p className="mt-4 flex gap-3">
              <MapPin className="h-5 w-5 shrink-0 text-[#3E7D25]" aria-hidden="true" />
              Doon IT Park, Sahastradhara Road, Dehradun, Uttarakhand, India
            </p>
            <div className="mt-2">
              <a href="tel:+916395843850" className={CONTACT}><Phone className="h-5 w-5 shrink-0 text-[#3E7D25]" /> +91 6395843850</a>
              <a href="https://wa.me/916395843850" target="_blank" rel="noopener noreferrer" className={CONTACT}><MessageCircle className="h-5 w-5 shrink-0 text-[#3E7D25]" /> WhatsApp us</a>
              <a href="mailto:business@essorcompliance.com" className={`${CONTACT} break-all`}><Mail className="h-5 w-5 shrink-0 text-[#3E7D25]" /> business@essorcompliance.com</a>
            </div>
            <button type="button" onClick={onOpenEnquiry} className={`mt-4 min-h-11 w-full rounded-xl bg-[#012B53] text-sm font-bold text-white hover:bg-[#0C5A91] ${FOCUS}`}>
              Schedule a discussion
            </button>
          </address>
        </section>

        <section>
          <h2 className="text-xl font-black text-[#012B53] sm:text-2xl">Our team’s strengths</h2>
          <p className="mt-1 text-sm text-neutral-600">Dairy, ready-to-eat, confectionery, beverages, packaging and food service.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TEAM_CAPABILITIES.map((m) => (
              <article key={m.group} className={`${CARD} border-t-4 border-t-[#4C8E20] p-4`}>
                <h3 className="text-base font-black text-neutral-900">{m.group}</h3>
                <p className="mt-1 text-sm font-bold text-[#2E6B1F]">{m.subtitle}</p>
                <p className="mt-2 text-sm text-neutral-600">{m.detail}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};