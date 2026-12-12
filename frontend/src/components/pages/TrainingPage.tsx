import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, Award, CheckCircle2, ChevronRight, Clock3, MessageCircle, Search, X } from 'lucide-react';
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

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const BLUE_BUTTON = `min-h-11 rounded-xl bg-[#012B53] hover:bg-[#0C5A91] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${FOCUS}`;
const WRAP = 'mx-auto max-w-7xl 2xl:max-w-[1536px] px-3 sm:px-6 lg:px-8';

const courseArtwork = (category: string) => {
  if (category.includes('Technical')) return labImage;
  if (category.includes('Audit')) return auditImage;
  if (category.includes('Risk')) return hygieneImage;
  return factoryImage;
};

export const TrainingPage: React.FC<TrainingPageProps> = ({ courses, onNavigate }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState('ALL');
  const [selected, setSelected] = useState<TrainingCourse | null>(null);
  const [booking, setBooking] = useState<TrainingCourse | null>(null);
  const [guidanceOpen, setGuidanceOpen] = useState(false);
  const catalogueRef = useRef<HTMLElement>(null);

  const categories = useMemo(() => ['ALL', ...Array.from(new Set(courses.map((c) => c.category)))], [courses]);
  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return courses.filter(
      (c) =>
        (category === 'ALL' || c.category === category) &&
        (!q || [c.title, c.summary, ...c.keyTopics].some((text) => text.toLowerCase().includes(q)))
    );
  }, [courses, searchTerm, category]);

  return (
    <div className="min-h-screen bg-[#FAFBF9] pb-12 text-neutral-900">
      <nav aria-label="Breadcrumb" className="border-b border-neutral-200 bg-white">
        <div className={`${WRAP} flex items-center gap-2 py-3 text-sm text-neutral-500`}>
          <button type="button" onClick={() => onNavigate('/')} className={`hover:text-[#012B53] ${FOCUS}`}>Home</button>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          <span aria-current="page" className="font-bold text-neutral-900">Training</span>
        </div>
      </nav>

      <header className={`${WRAP} pt-3 sm:pt-5`}>
        <div className="relative overflow-hidden rounded-2xl" style={{ background: '#012B53' }}>
          <img src={seminarImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(100deg, rgba(1,43,83,0.96) 0%, rgba(1,43,83,0.86) 55%, rgba(46,107,31,0.7) 100%)' }} />

          <div className="relative flex flex-col justify-between gap-5 px-4 py-5 sm:px-7 sm:py-7 lg:flex-row lg:items-center">
            <div>
              {/* Inline colours stop global CSS from hiding text on the photo */}
              <h1 className="text-2xl font-black tracking-tight sm:text-3xl" style={{ color: '#FFFFFF' }}>
                Food safety training for students and teams
              </h1>
              <p className="mt-1.5 max-w-xl text-sm sm:text-base" style={{ color: '#E6F4EC' }}>
                Start your food safety career or upskill your team, with certified, experienced auditors.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => catalogueRef.current?.scrollIntoView({ behavior: 'smooth' })}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-5 text-sm font-bold hover:brightness-95 ${FOCUS}`}
                  style={{ background: '#B7E56F', color: '#012B53' }}
                >
                  View courses <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setGuidanceOpen(true)}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/50 px-5 text-sm font-bold hover:bg-white/10 ${FOCUS}`}
                  style={{ color: '#FFFFFF' }}
                >
                  <MessageCircle className="h-4 w-4" /> Get guidance
                </button>
              </div>
            </div>

            <ol className="hidden shrink-0 space-y-2.5 rounded-xl bg-white p-4 shadow-lg sm:block lg:w-72">
              {['Choose your course', 'Learn with real workplace examples', 'Earn your ESSOR certificate'].map((step, i) => (
                <li key={step} className="flex items-center gap-2.5 text-sm font-bold" style={{ color: '#012B53' }}>
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs" style={{ background: '#2E6B1F', color: '#FFFFFF' }}>{i + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </header>

      <section className={`${WRAP} pt-4`}>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:p-6">
          <h2 className="text-xl font-black text-[#012B53] sm:text-2xl">Are you a student? Start here</h2>
          <p className="mt-1 text-sm text-slate-600">
            Learn the skills used on real food factory floors, even if you are just starting out.
          </p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-3 sm:gap-3">
            {[
              ['Learn the basics', 'HACCP, GMP and FSSAI explained in simple steps'],
              ['See real practice', 'Workplace examples from audits and hygiene checks'],
              ['Show your skills', 'Add an ESSOR certificate to your resume'],
            ].map(([title, text]) => (
              <li key={title} className="flex gap-2.5 rounded-xl bg-white p-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#3E7D25]" aria-hidden="true" />
                <div>
                  <p className="text-sm font-black text-[#012B53]">{title}</p>
                  <p className="mt-0.5 text-sm text-slate-600">{text}</p>
                </div>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setGuidanceOpen(true)} className={`${BLUE_BUTTON} mt-4 w-full px-5 sm:w-auto`}>
            Get student guidance <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      <section ref={catalogueRef} id="training-catalogue" className={`${WRAP} scroll-mt-24 pb-12 pt-6`}>
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <h2 className="text-xl font-black text-[#012B53] sm:text-2xl">Find your course</h2>
          <label className="relative block w-full md:w-80">
            <span className="sr-only">Search courses</span>
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            {/* text-base stops iPhones zooming in on focus */}
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by topic or standard"
              className="min-h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-base outline-none focus:border-[#0C5A91] focus:ring-4 focus:ring-blue-100"
            />
          </label>
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto p-1 [scrollbar-width:none] sm:flex-wrap">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
              className={`min-h-11 shrink-0 rounded-xl border px-4 text-sm font-bold ${FOCUS} ${
                category === c ? 'border-[#012B53] bg-[#012B53] text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-[#0C5A91]'
              }`}
            >
              {c === 'ALL' ? 'All courses' : c}
            </button>
          ))}
        </div>

        <p aria-live="polite" className="my-3 text-sm text-slate-500">
          {filtered.length ? `${filtered.length} courses available` : 'No courses match. Try another word or choose All courses.'}
        </p>

        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((course, index) => (
            <motion.article
              key={course.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.24) }}
              className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white hover:border-[#4C8E20] hover:shadow-xl"
            >
              <div onClick={() => setSelected(course)} className="flex flex-1 cursor-pointer flex-col">
                <div className="relative aspect-[4/3] overflow-hidden bg-neutral-100">
                  <img src={courseArtwork(course.category)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-xs font-bold text-[#012B53]">
                    <Clock3 className="h-3.5 w-3.5" /> {course.duration || 'Flexible'}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-3 sm:p-4">
                  <p className="text-xs font-bold text-[#2E6B1F]">{course.category}</p>
                  <h3 className="mt-1 text-sm font-black leading-snug sm:text-base">
                    <button type="button" className={`text-left ${FOCUS}`}>{course.title}</button>
                  </h3>
                  <p className="mt-1.5 line-clamp-3 text-xs text-neutral-600 sm:text-sm">{course.summary}</p>
                  <p className="mt-auto pt-3 text-xs text-neutral-500">
                    Fee: <strong className="text-sm text-neutral-900">{TRAINING_PRICE_LABEL}</strong>
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-2 border-t border-neutral-100 p-2 sm:flex-row sm:p-3">
                <button type="button" onClick={() => setBooking(course)} className={`${BLUE_BUTTON} sm:flex-1`}>Register</button>
                <button type="button" onClick={() => setSelected(course)} className={`min-h-11 rounded-xl border border-neutral-200 px-4 text-sm font-bold text-[#012B53] hover:bg-blue-50 ${FOCUS}`}>Details</button>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className={`${WRAP} grid items-center gap-6 py-8 lg:grid-cols-[.72fr_1.28fr]`}>
          <div className="min-w-0 rounded-2xl bg-[#012B53] p-3 sm:p-4"><CertificatePreview compact className="w-full" /></div>
          <div>
            <h2 className="flex items-center gap-2 text-xl font-black text-[#012B53] sm:text-2xl">
              <Award className="h-6 w-6 shrink-0 text-[#3E7D25]" /> A certificate employers can verify
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600">
              Eligible learners receive an ESSOR certificate after successful completion. Employers and auditors can check it in the public certificate registry.
            </p>
            <button type="button" onClick={() => onNavigate('/verify-certificate?cert=ECSFSM-LA241116')} className={`${BLUE_BUTTON} mt-5 w-full px-5 sm:w-auto`}>
              Verify a sample certificate <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Course details: bottom sheet on phones, centred box on larger screens */}
      {selected && (
        <div onClick={() => setSelected(null)} className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 sm:items-center sm:p-4">
          <div role="dialog" aria-modal="true" aria-label={selected.title} onClick={(e) => e.stopPropagation()} className="max-h-[85dvh] w-full max-w-xl overflow-y-auto rounded-t-2xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-[#2E6B1F]">{selected.category}</p>
                <h3 className="mt-1 text-xl font-black text-[#012B53]">{selected.title}</h3>
              </div>
              <button type="button" aria-label="Close course details" onClick={() => setSelected(null)} className={`flex h-11 w-11 shrink-0 items-center justify-center ${FOCUS}`}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{selected.summary}</p>
            <h4 className="mt-5 text-sm font-black">What you will learn</h4>
            <ul className="mt-3 space-y-2">
              {selected.keyTopics.map((topic) => (
                <li key={topic} className="flex gap-2 text-sm text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3E7D25]" />{topic}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
              <p className="text-2xl font-black text-[#012B53]">{TRAINING_PRICE_LABEL}</p>
              <button type="button" onClick={() => { setBooking(selected); setSelected(null); }} className={`${BLUE_BUTTON} px-5`}>
                Register now <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
      {booking && <TrainingBookingModal course={booking} onClose={() => setBooking(null)} />}
      {guidanceOpen && <GuidanceModal kind="student" onClose={() => setGuidanceOpen(false)} />}
    </div>
  );
};