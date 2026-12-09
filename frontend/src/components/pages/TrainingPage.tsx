import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, Award, CheckCircle2, ChevronRight, Clock3, GraduationCap, MessageCircle, Search, ShieldCheck, Users, X } from 'lucide-react';
import { motion } from 'motion/react';
import { TrainingCourse } from '../../types';
import { CertificatePreview } from '../common/CertificatePreview';
import { TrainingBookingModal, TRAINING_PRICE_LABEL } from '../common/TrainingBookingModal';
import { GuidanceModal } from '../common/GuidanceModal';
import seminarImage from '../../assets/images/corporate_training_seminar_1792395440966.jpg';
import labImage from '../../assets/images/food_factory_lab_testing_1791965811882.jpg';
import auditImage from '../../assets/images/audit_readiness_inspection_1791962115904.jpg';
import hygieneImage from '../../assets/images/kitchen_hygiene_audit_1792394924443.jpg';
import factoryImage from '../../assets/images/packaging_line_audit_1792395423537.jpg';

interface TrainingPageProps {
  courses: TrainingCourse[];
  onOpenEnquiry: (courseTitle?: string) => void;
  onNavigate: (path: string) => void;
}

export const TrainingPage: React.FC<TrainingPageProps> = ({ courses, onOpenEnquiry: _onOpenEnquiry, onNavigate }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedCourse, setSelectedCourse] = useState<TrainingCourse | null>(null);
  const [bookingCourse, setBookingCourse] = useState<TrainingCourse | null>(null);
  const [guidanceOpen, setGuidanceOpen] = useState(false);
  const catalogueRef = useRef<HTMLElement>(null);

  const categories = useMemo(() => ['ALL', ...Array.from(new Set(courses.map(course => course.category)))], [courses]);
  const filteredCourses = useMemo(() => courses.filter(course => {
    const query = searchTerm.toLowerCase();
    return (selectedCategory === 'ALL' || course.category === selectedCategory) && (!query || course.title.toLowerCase().includes(query) || course.summary.toLowerCase().includes(query) || course.keyTopics.some(topic => topic.toLowerCase().includes(query)));
  }), [courses, searchTerm, selectedCategory]);

  const courseArtwork = (category: string) => {
    if (category.includes('Technical')) return labImage;
    if (category.includes('Audit')) return auditImage;
    if (category.includes('Risk')) return hygieneImage;
    return factoryImage;
  };

  return <div className="min-h-screen bg-[#FAFBF9] pb-20 text-neutral-900">
    <div className="border-b border-neutral-200/80 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6 lg:px-8">
        <nav className="flex items-center gap-2 overflow-x-auto whitespace-nowrap text-xs text-neutral-500">
          <button type="button" onClick={() => onNavigate('/')} className="cursor-pointer transition-colors hover:text-emerald-800">Home</button>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
          <span className="font-extrabold text-neutral-900">Professional Training</span>
        </nav>
      </div>
    </div>

    <header className="border-b border-neutral-200/80 bg-white px-4 pb-8 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-black uppercase tracking-wider text-emerald-800">Professional Training</span>
          <span aria-hidden="true">·</span>
          <span className="font-bold text-neutral-700">Food safety &amp; quality learning</span>
        </div>
        <h1 className="mt-2.5 text-2xl font-black leading-tight tracking-tight text-neutral-900 sm:text-4xl">Food-safety training for confident, capable teams.</h1>
        <p className="mt-2 max-w-4xl text-sm font-medium leading-relaxed text-neutral-700 sm:text-base">Practical learning for QA professionals, production teams, students and aspiring auditors—from HACCP and GMP to FSSAI, BRCGS and internal auditing.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-neutral-100 pt-3 text-xs font-semibold text-neutral-700 sm:gap-4">
          <div className="flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5 text-[#3E7D25]" /><span>Duration: <strong>1–3 focused days</strong></span></div>
          <span className="hidden text-neutral-300 sm:inline">|</span>
          <div className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-[#3E7D25]" /><span>Practical, workplace-led learning</span></div>
          <span className="hidden text-neutral-300 sm:inline">|</span>
          <div className="flex items-center gap-1.5"><Award className="h-3.5 w-3.5 text-[#3E7D25]" /><span>ESSOR completion certificate</span></div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={() => catalogueRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#042A1D] to-[#3E7D25] px-5 py-2.5 text-xs font-black text-white shadow-md transition-all hover:from-[#032016] hover:to-[#2e611c]">Explore training programmes <ArrowRight className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={() => setGuidanceOpen(true)} className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-900 transition-colors hover:bg-emerald-100"><MessageCircle className="h-3.5 w-3.5 text-emerald-700" />Talk to an expert for guidance</button>
        </div>
      </div>
    </header>

    <section className="hidden" aria-hidden="true">
      <div className="absolute inset-0 opacity-40" style={{ backgroundImage: 'radial-gradient(circle at 78% 12%, #1670a8 0, transparent 24rem), radial-gradient(circle at 12% 100%, #4c8e20 0, transparent 22rem)' }} />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="grid overflow-hidden rounded-[1.75rem] border border-white/15 bg-[#012542] shadow-[0_28px_70px_rgba(0,20,39,.34)] lg:grid-cols-[1.14fr_.86fr]">
        <div className="relative overflow-hidden px-6 py-10 text-white sm:px-10 sm:py-14 lg:px-12 lg:py-16">
          <div className="absolute -left-24 -top-24 h-64 w-64 rounded-full bg-[#0C5A91]/40 blur-3xl" />
          <div className="relative"><span className="inline-flex items-center gap-2 border border-[#A4D65E]/30 bg-[#75B72B]/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[.16em] text-[#C8F294]"><GraduationCap className="h-4 w-4" />ESSOR professional training</span><h1 className="mt-6 max-w-2xl text-3xl font-black leading-[1.08] tracking-tight sm:text-4xl lg:text-5xl">Food-safety training built for the work you will actually do.</h1><p className="mt-5 max-w-xl text-sm leading-7 text-blue-100 sm:text-base">Practical courses for QA professionals, production teams, students and future auditors—from HACCP and GMP to FSSAI, BRCGS and internal auditing.</p><div className="mt-8 flex flex-wrap gap-3"><button onClick={() => catalogueRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="inline-flex items-center gap-2 bg-[#75B72B] px-5 py-3 text-xs font-black uppercase tracking-wider text-[#012B53] transition hover:bg-[#A4D65E]">View programmes <ArrowRight className="h-4 w-4" /></button><div className="border border-white/15 px-4 py-3 text-xs font-bold text-blue-100">Professional course fee: <span className="ml-1 text-white">{TRAINING_PRICE_LABEL}</span></div></div></div>
          <div className="relative mt-9 grid max-w-xl grid-cols-3 border-t border-white/15 pt-5">
            <div><p className="text-lg font-black text-white sm:text-xl">01–03</p><p className="mt-1 text-[9px] font-bold uppercase tracking-[.12em] text-blue-200">Days focused</p></div>
            <div className="border-x border-white/15 px-3 sm:px-5"><p className="text-lg font-black text-white sm:text-xl">100%</p><p className="mt-1 text-[9px] font-bold uppercase tracking-[.12em] text-blue-200">Workplace-led</p></div>
            <div className="pl-3 sm:pl-5"><p className="text-lg font-black text-white sm:text-xl">ESSOR</p><p className="mt-1 text-[9px] font-bold uppercase tracking-[.12em] text-blue-200">Certificate</p></div>
          </div>
        </div>
        <div className="relative min-h-[350px] overflow-hidden lg:min-h-full">
          <img src={seminarImage} alt="ESSOR food safety training session" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#012542]/90 via-[#012542]/10 to-transparent" />
          <div className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#012542]/65 px-3 py-1.5 text-[10px] font-black uppercase tracking-[.14em] text-white backdrop-blur-md"><span className="h-2 w-2 rounded-full bg-[#B5DE7A]" />Live learning format</div>
          <div className="absolute inset-x-5 bottom-5 border-l-2 border-[#A4D65E] bg-[#012542]/90 p-4 text-white backdrop-blur-sm"><p className="text-[10px] font-black uppercase tracking-[.14em] text-[#A4D65E]">ESSOR learning standard</p><p className="mt-1 text-sm font-bold">Practical scenarios, course material and a verifiable completion certificate.</p></div>
        </div>
      </div>
      <div className="grid border-x border-b border-white/10 bg-white/[.055] text-white sm:grid-cols-3">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4 sm:border-b-0 sm:border-r"><Clock3 className="h-4 w-4 shrink-0 text-[#B5DE7A]" /><p className="text-xs font-semibold text-blue-100"><strong className="mr-1 text-white">Focused delivery.</strong> Learn without losing the thread.</p></div>
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4 sm:border-b-0 sm:border-r"><Users className="h-4 w-4 shrink-0 text-[#B5DE7A]" /><p className="text-xs font-semibold text-blue-100"><strong className="mr-1 text-white">Role-led learning.</strong> Made for real teams.</p></div>
        <div className="flex items-center gap-3 px-5 py-4"><ShieldCheck className="h-4 w-4 shrink-0 text-[#B5DE7A]" /><p className="text-xs font-semibold text-blue-100"><strong className="mr-1 text-white">Verifiable results.</strong> A credential that travels.</p></div>
      </div>
      </div>
    </section>

    <section className="hidden" aria-hidden="true">
      <div className="grid border border-slate-200 bg-white sm:grid-cols-3"><div className="flex gap-3 border-b border-slate-200 p-5 sm:border-b-0 sm:border-r"><Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-[#3E7D25]" /><div><p className="text-sm font-black">Industry-relevant duration</p><p className="mt-1 text-xs leading-relaxed text-slate-600">Focused one- to three-day courses designed around practical application.</p></div></div><div className="flex gap-3 border-b border-slate-200 p-5 sm:border-b-0 sm:border-r"><Users className="mt-0.5 h-5 w-5 shrink-0 text-[#0C5A91]" /><div><p className="text-sm font-black">Built for professionals</p><p className="mt-1 text-xs leading-relaxed text-slate-600">Relevant for QA, production, hygiene, technical and aspiring audit roles.</p></div></div><div className="flex gap-3 p-5"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#3E7D25]" /><div><p className="text-sm font-black">Secure online registration</p><p className="mt-1 text-xs leading-relaxed text-slate-600">Choose a programme and confirm your learner seat through Razorpay.</p></div></div></div>
    </section>

    <section id="training-catalogue" ref={catalogueRef} className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6"><p className="text-[11px] font-black uppercase tracking-[.16em] text-[#3E7D25]">Course catalogue</p><div className="mt-2 flex flex-col justify-between gap-5 lg:flex-row lg:items-end"><div><h2 className="text-2xl font-black tracking-tight sm:text-3xl">Find the right food-safety programme.</h2><p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">Every programme includes structured learning, practical context, and a direct online registration path.</p></div><label className="relative block w-full lg:w-80"><Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={searchTerm} onChange={event => setSearchTerm(event.target.value)} placeholder="Search by topic or standard" className="w-full border border-slate-300 bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#0C5A91] focus:ring-4 focus:ring-blue-100" /></label></div><div className="mt-5 flex gap-2 overflow-x-auto pb-1">{categories.map(category => <button key={category} onClick={() => setSelectedCategory(category)} className={`shrink-0 border px-3 py-2 text-[11px] font-bold transition ${selectedCategory === category ? 'border-[#012B53] bg-[#012B53] text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-[#0C5A91]'}`}>{category === 'ALL' ? 'All programmes' : category}</button>)}</div></div>

      <p className="pt-5 text-xs font-medium text-slate-500"><span className="font-black text-[#012B53]">{filteredCourses.length}</span> programmes currently available</p>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
        {filteredCourses.map((course, index) => (
          <motion.article
            key={course.id}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.24) }}
            whileHover={{ y: -4 }}
            className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-neutral-200/90 bg-white shadow-sm transition-all duration-200 hover:border-[#3E7D25] hover:shadow-xl"
          >
            {/* Course image and visual tags */}
            <div className="relative h-24 cursor-pointer overflow-hidden bg-neutral-100 xs:h-28 sm:h-36"
              onClick={() => setSelectedCourse(course)}
            >
              <motion.img
                src={courseArtwork(course.category)}
                alt={`${course.title} training`}
                className="h-full w-full object-cover"
                whileHover={{ scale: 1.05 }}
                transition={{ duration: 0.45 }}
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-neutral-950/80 via-neutral-950/20 to-transparent" />

              <div className="absolute left-2 top-2 rounded-lg border border-white/40 bg-white/95 p-1.5 shadow-sm sm:left-3 sm:top-3 sm:p-2">
                <GraduationCap className="h-4 w-4 text-[#3E7D25] sm:h-5 sm:w-5" />
              </div>

              <div className="absolute right-2 top-2 sm:right-3 sm:top-3">
                <span className="rounded-full bg-white/95 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wide text-emerald-900 shadow-sm sm:px-2 sm:text-[9px]">
                  {course.category}
                </span>
              </div>

              <div className="absolute bottom-2 left-2 right-2 flex items-center gap-1 text-white sm:bottom-3 sm:left-3 sm:right-3">
                <Clock3 className="h-3 w-3 shrink-0 text-[#A4D65E] sm:h-3.5 sm:w-3.5" />
                <span className="truncate text-[9px] font-bold sm:text-[10px]">
                  {course.duration || "Flexible duration"}
                </span>
              </div>
            </div>

            {/* Course information */}
            <div
              onClick={() => setSelectedCourse(course)}
              className="flex flex-1 cursor-pointer flex-col justify-between p-2.5 sm:p-4"
            >
              <div>
                <div className="mb-1 flex items-center gap-1.5 text-[8px] font-black uppercase tracking-wider text-[#3E7D25] sm:text-[10px]">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#75B72B]" />
                  Registration Open
                </div>

                <h3 className="mt-1 line-clamp-2 text-xs font-black leading-snug text-neutral-900 transition-colors group-hover:text-emerald-800 sm:text-base">
                  {course.title}
                </h3>

                <p className="mt-1.5 line-clamp-2 text-[10px] leading-snug text-neutral-600 sm:mt-2 sm:text-xs sm:leading-relaxed">
                  {course.summary}
                </p>

                <div className="mt-2 hidden sm:flex flex-wrap gap-1">
                  {course.keyTopics.slice(0, 2).map((topic, i) => (
                    <span
                      key={`${course.id}-topic-${i}`}
                      className="max-w-full truncate rounded-md bg-neutral-100 px-1.5 py-0.5 text-[9px] font-medium text-neutral-600"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-1 border-t border-neutral-100 pt-2 text-[9px] text-neutral-500 sm:mt-4 sm:pt-3 sm:text-[11px]">
                <span className="truncate">
                  Fee: <strong className="font-black text-neutral-900">{TRAINING_PRICE_LABEL}</strong>
                </span>
                <span className="shrink-0 font-black text-[#3E7D25]">Certificate</span>
              </div>
            </div>

            {/* Card actions */}
            <div className="flex items-center gap-1.5 border-t border-neutral-100 bg-neutral-50/70 px-2.5 py-2 sm:gap-2 sm:px-4 sm:py-3">
              <button
                type="button"
                onClick={() => setSelectedCourse(course)}
                className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-white px-2 py-1.5 text-[9px] font-extrabold text-emerald-800 transition-colors hover:bg-emerald-50 sm:rounded-xl sm:py-2 sm:text-xs"
              >
                <span>Details</span>
                <ChevronRight className="h-3 w-3" />
              </button>

              <button
                type="button"
                onClick={() => setBookingCourse(course)}
                className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#042A1D] px-2 py-1.5 text-[9px] font-black text-white shadow-sm transition-colors hover:bg-[#3E7D25] sm:rounded-xl sm:py-2 sm:text-xs"
              >
                <span>Register</span>
                <ArrowRight className="h-3 w-3 text-[#A4D65E]" />
              </button>
            </div>
          </motion.article>
        ))}
      </div>
    </section>

    <section className="border-y border-slate-200 bg-white"><div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[.72fr_1.28fr] lg:px-8"><div className="bg-[#012B53] p-4"><CertificatePreview compact className="w-full" /></div><div><span className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-[.16em] text-[#3E7D25]"><Award className="h-4 w-4" />Verifiable completion credential</span><h2 className="mt-3 text-2xl font-black">Build evidence of your professional learning.</h2><p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600">Eligible learners receive an ESSOR certificate after successful completion. Employers and auditors can verify issued credentials through the public certificate registry.</p><button type="button" onClick={() => onNavigate('/verify-certificate?cert=ECSFSM-LA241116')} className="mt-5 inline-flex items-center gap-2 border border-[#012B53] px-4 py-3 text-xs font-black uppercase tracking-wider text-[#012B53] transition hover:bg-[#012B53] hover:text-white">Verify a sample certificate <ArrowRight className="h-4 w-4" /></button></div></div></section>

    {selectedCourse && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"><div className="max-h-[88vh] w-full max-w-xl overflow-y-auto bg-white p-6 shadow-2xl sm:p-8"><div className="flex items-start justify-between gap-4"><div><span className="text-[10px] font-black uppercase tracking-[.14em] text-[#3E7D25]">{selectedCourse.category}</span><h3 className="mt-2 text-xl font-black text-[#012B53]">{selectedCourse.title}</h3></div><button onClick={() => setSelectedCourse(null)} className="p-1 text-slate-400 hover:text-slate-900"><X className="h-5 w-5" /></button></div><p className="mt-4 text-sm leading-relaxed text-slate-600">{selectedCourse.summary}</p><div className="mt-6 border-y border-slate-100 py-5"><p className="text-[11px] font-black uppercase tracking-[.14em] text-slate-400">Programme coverage</p><ul className="mt-4 space-y-3">{selectedCourse.keyTopics.map(topic => <li key={topic} className="flex gap-2 text-sm leading-relaxed text-slate-700"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3E7D25]" />{topic}</li>)}</ul></div><div className="mt-6 flex items-center justify-between gap-4"><div><span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Course fee</span><span className="text-2xl font-black text-[#012B53]">{TRAINING_PRICE_LABEL}</span></div><button onClick={() => { setBookingCourse(selectedCourse); setSelectedCourse(null); }} className="inline-flex items-center gap-2 bg-[#012B53] px-4 py-3 text-xs font-black uppercase tracking-wider text-white hover:bg-[#0C5A91]">Register now <ArrowRight className="h-4 w-4" /></button></div></div></div>}
    {bookingCourse && <TrainingBookingModal course={bookingCourse} onClose={() => setBookingCourse(null)} />}
    {guidanceOpen && <GuidanceModal kind="student" onClose={() => setGuidanceOpen(false)} />}
  </div>;
};
