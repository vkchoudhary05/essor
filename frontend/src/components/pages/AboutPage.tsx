import React from 'react';
import { ArrowRight, Target, Eye, Compass, Award, ShieldCheck, CheckCircle2, Sparkles, Phone, Mail, MapPin, ChevronRight } from 'lucide-react';
import { CMSContent } from '../../types';
import { TEAM_CAPABILITIES } from '../../data/initialData';
import { Logo } from '../common/Logo';

// Direct imports for reliable Vite bundling
import teamImage from '../../assets/images/team_consulting_operations_1791962117427.jpg';
import produceImage from '../../assets/images/fresh_produce_inspection_1792395403170.jpg';
import auditImage from '../../assets/images/audit_readiness_inspection_1791962115904.jpg';

interface AboutPageProps {
  cms: CMSContent;
  onNavigate: (path: string) => void;
  onOpenEnquiry: () => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ cms, onNavigate, onOpenEnquiry }) => {
  return (
    <div className="min-h-screen w-full bg-[#FAFBF9]">
      <div className="border-b border-neutral-200/80 bg-white"><div className="mx-auto max-w-6xl px-4 py-3 sm:px-6 lg:px-8"><nav className="flex items-center gap-2 text-xs text-neutral-500"><button type="button" onClick={() => onNavigate('/')} className="cursor-pointer hover:text-emerald-800">Home</button><ChevronRight className="h-3.5 w-3.5 text-neutral-400" /><span className="font-extrabold text-neutral-900">About</span></nav></div></div>
      <section className="border-b border-neutral-200/80 bg-white px-4 pb-8 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <div className="mx-auto max-w-6xl text-left">
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500"><span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-black uppercase tracking-wider text-emerald-800">About ESSOR</span><span aria-hidden="true">·</span><span className="font-bold text-neutral-700">Food safety, quality &amp; compliance</span></div>
          <h1 className="mt-2.5 text-2xl font-black leading-tight tracking-tight text-neutral-900 sm:text-4xl">Built around practical, continuous compliance.</h1>
          <p className="mt-2 max-w-4xl text-sm font-medium leading-relaxed text-neutral-700 sm:text-base">ESSOR helps businesses design, implement, improve and maintain effective food-safety systems that meet applicable standards and work on the factory floor.</p>
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-neutral-100 pt-3 text-xs font-semibold text-neutral-700 sm:gap-4"><div className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-[#3E7D25]" /><span>Practical support</span></div><span className="hidden text-neutral-300 sm:inline">|</span><div className="flex items-center gap-1.5"><Award className="h-3.5 w-3.5 text-[#3E7D25]" /><span>Standards-led expertise</span></div><span className="hidden text-neutral-300 sm:inline">|</span><div className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-[#3E7D25]" /><span>Clear, affordable guidance</span></div></div>
          <div className="mt-5"><button onClick={onOpenEnquiry} className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#042A1D] to-[#3E7D25] px-5 py-2.5 text-xs font-black text-white shadow-md">Talk to an expert <ArrowRight className="h-3.5 w-3.5" /></button></div>
          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              'Simple and Hassle free',
              'Quick & fast turn around',
              'Well documented',
              'Guaranteed Results',
              'Total customer Satisfaction',
              'Affordable Price'
            ].map((promise, pIdx) => (
              <div 
                key={pIdx}
                className="flex items-center gap-2 p-3 rounded-xl bg-[#F8FAF9] border border-neutral-200 text-xs font-bold text-neutral-900 shadow-2xs"
              >
                <CheckCircle2 className="w-4 h-4 text-[#3E7D25] shrink-0" />
                <span className="leading-snug">{promise}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Visual Photo Showcase: Real On-Site Operations */}
      <section className="py-12 bg-white border-b border-emerald-900/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl overflow-hidden border border-neutral-200 shadow-md group">
              <div className="h-56 overflow-hidden">
                <img
                  src={produceImage}
                  alt="Fresh produce and raw material inspection"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-4 bg-white text-left">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#3E7D25]">Raw Ingredient Quality</span>
                <h4 className="text-sm font-bold text-neutral-900 mt-0.5">Farm-to-Fork Receiving Checks</h4>
                <p className="text-xs text-neutral-600 mt-1">Pesticide residues, freshness testing, and hygiene grading.</p>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden border border-neutral-200 shadow-md group">
              <div className="h-56 overflow-hidden">
                <img
                  src={auditImage}
                  alt="Food safety auditor in food factory inspecting equipment"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-4 bg-white text-left">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#3E7D25]">Factory Floor Audits</span>
                <h4 className="text-sm font-bold text-neutral-900 mt-0.5">Sanitation &amp; CCP Monitoring</h4>
                <p className="text-xs text-neutral-600 mt-1">Stainless steel machinery inspection and calibration registers.</p>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden border border-neutral-200 shadow-md group">
              <div className="h-56 overflow-hidden">
                <img
                  src={teamImage}
                  alt="ESSOR consulting team conducting technical review"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-4 bg-white text-left">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#3E7D25]">Advisory &amp; Documentation</span>
                <h4 className="text-sm font-bold text-neutral-900 mt-0.5">Technical Defense &amp; CAPA</h4>
                <p className="text-xs text-neutral-600 mt-1">Structured audit closure, root-cause analysis, and team coaching.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Purpose, Vision, Mission Grid */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-left">
          
          {/* OUR PURPOSE */}
          <div className="p-8 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-4 hover:border-[#3E7D25] hover:shadow-lg transition-all group">
            <div className="w-12 h-12 rounded-xl bg-[#012B53] text-white flex items-center justify-center shadow-md">
              <Compass className="w-6 h-6 text-[#A4D65E]" />
            </div>
            <h2 className="text-xl font-bold text-neutral-900 group-hover:text-[#3E7D25] transition-colors">
              Our Purpose
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed font-normal">
              {cms.purpose || 'To protect consumer health and empower food manufacturing enterprises with accessible, practical food safety systems.'}
            </p>
          </div>

          {/* VISION */}
          <div className="p-8 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-4 hover:border-[#3E7D25] hover:shadow-lg transition-all group">
            <div className="w-12 h-12 rounded-xl bg-[#012B53] text-white flex items-center justify-center shadow-md">
              <Eye className="w-6 h-6 text-[#A4D65E]" />
            </div>
            <h2 className="text-xl font-bold text-neutral-900 group-hover:text-[#3E7D25] transition-colors">
              Vision
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed font-normal">
              {cms.vision || 'To be the benchmark partner in food safety management systems, celebrated for integrity, rapid turnaround, and measurable business protection.'}
            </p>
          </div>

          {/* MISSION */}
          <div className="p-8 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-4 hover:border-[#3E7D25] hover:shadow-lg transition-all group">
            <div className="w-12 h-12 rounded-xl bg-[#3E7D25] text-white flex items-center justify-center shadow-md">
              <Target className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-xl font-bold text-neutral-900 group-hover:text-[#3E7D25] transition-colors">
              Mission
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed font-normal">
              {cms.mission || 'We deliver hands-on audit readiness, accredited training, and continuous compliance support that eliminates audit stress and builds enduring market trust.'}
            </p>
          </div>

        </div>
      </section>

      {/* Why Choose Us & Working Philosophy */}
      <section className="py-16 bg-white border-y border-emerald-900/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center text-left">
            
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold uppercase tracking-wider text-[#3E7D25]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#3E7D25]" />
                <span>Why Food Processors Choose ESSOR</span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-neutral-900 tracking-tight leading-tight">
                Moving Beyond the Pre-Audit Panic Cycle
              </h2>
              <p className="text-sm sm:text-base text-neutral-600 leading-relaxed font-normal">
                At ESSOR Compliance Solutions, we put our customers first, delivering practical solutions that go beyond certification readiness to create lasting business value. Our audit-support expertise helps organizations prepare systematically for certification and surveillance audits through comprehensive gap assessments, mock audits, documentation reviews, and corrective action guidance.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#3E7D25] shrink-0 mt-0.5" />
                  <span className="text-sm text-neutral-700"><strong className="text-neutral-900">Highly competitive &amp; transparent pricing:</strong> Affordable plans suited to facility scale.</span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#3E7D25] shrink-0 mt-0.5" />
                  <span className="text-sm text-neutral-700"><strong className="text-neutral-900">Approachable, down-to-earth auditors:</strong> Practical floor-level advice with zero condescension.</span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#3E7D25] shrink-0 mt-0.5" />
                  <span className="text-sm text-neutral-700"><strong className="text-neutral-900">Better operational performance &amp; reduced costs:</strong> Prevent food waste, recalls, and customer penalties.</span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#3E7D25] shrink-0 mt-0.5" />
                  <span className="text-sm text-neutral-700"><strong className="text-neutral-900">Expanded market opportunities:</strong> Unlock export markets and tier-1 retail vendor approvals.</span>
                </div>
              </div>
            </div>

         <div className="lg:col-span-5">
  <div className="rounded-2xl overflow-hidden border border-[#E1E8E0] shadow-xl bg-white text-[#082D55] p-8 space-y-6">
    <div>
      <Logo size="md" theme="light" />
      <p className="text-xs text-[#4C8D2B] font-bold uppercase tracking-wider mt-3">
        Compliance For A Safer Tomorrow
      </p>
    </div>

    <div className="space-y-3 text-xs text-[#42566B]">
      <div className="flex items-start gap-2.5">
        <MapPin className="w-4 h-4 text-[#4C8D2B] shrink-0 mt-0.5" />
        <span>Doon IT Park, Sahastradhara Road, Dehradun, Uttarakhand, India</span>
      </div>

      <div className="flex items-center gap-2.5">
        <Phone className="w-4 h-4 text-[#4C8D2B] shrink-0" />
        <span>+91 6395843850 (Direct / WhatsApp)</span>
      </div>

      <div className="flex items-center gap-2.5">
        <Mail className="w-4 h-4 text-[#4C8D2B] shrink-0" />
        <span>business@essorcompliance.com</span>
      </div>
    </div>

    <button
      type="button"
      onClick={onOpenEnquiry}
      className="w-full py-3 rounded-xl bg-[#082D55] text-white hover:bg-[#124A70] text-xs font-bold uppercase tracking-wider transition-all duration-300 shadow-md hover:shadow-lg hover:-translate-y-0.5 cursor-pointer"
    >
      Schedule Introductory Discussion
    </button>
  </div>
</div>

          </div>
        </div>
      </section>

      {/* Team Capabilities Overview */}
      <section className="py-20 bg-[#F8FAF9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-12 text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold uppercase tracking-wider text-[#3E7D25] mb-3">
              <Sparkles className="w-3.5 h-3.5 text-[#3E7D25]" />
              <span>Multi-Disciplinary Expertise</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-neutral-900 tracking-tight">
              Experience That Strengthens Audit Readiness
            </h2>
            <p className="text-sm sm:text-base text-neutral-600 mt-2 font-normal">
              Our specialists bring deep sector knowledge across dairy, RTE, confectionery, beverages, packaging, and commercial food service.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
            {TEAM_CAPABILITIES.map((member, idx) => (
              <div
                key={idx}
                className="p-6 rounded-2xl border border-neutral-200 bg-white hover:border-[#3E7D25] hover:shadow-lg transition-all space-y-3 group"
              >
                <div className="text-xs font-mono font-bold text-[#3E7D25] flex items-center gap-1.5">
                  <span className="w-6 h-6 rounded-md bg-[#012B53] text-white flex items-center justify-center text-[10px]">
                    0{idx + 1}
                  </span>
                  <span>CAPABILITY PILLAR</span>
                </div>
                <h3 className="text-base font-bold text-neutral-900 group-hover:text-[#3E7D25] transition-colors">
                  {member.group}
                </h3>
                <p className="text-xs font-semibold text-[#3E7D25]">
                  {member.subtitle}
                </p>
                <p className="text-xs text-neutral-600 leading-relaxed font-normal">
                  {member.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
};
