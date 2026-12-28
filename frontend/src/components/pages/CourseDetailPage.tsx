import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Calendar, CheckCircle2, ChevronRight, Clock3, GraduationCap, Loader2, MessageCircle, ShieldCheck, Users } from 'lucide-react';
import { TrainingCourse } from '../../types';
import { TrainingBookingModal, getCoursePricing } from '../common/TrainingBookingModal';
import { InternalLink } from '../common/InternalLink';
import { getCourseImage } from '../../data/courseImages';
import { getCourseStandardSlugs } from '../../data/courseStandards';
import { AUDIT_STANDARDS } from '../../data/standardsData';
import { GUIDES } from '../../data/guides';
import { courseDisplayTitle } from '../../data/seoPages';

interface CourseDetailPageProps {
  slug: string;
  courses: TrainingCourse[];
  onNavigate: (path: string) => void;
  onOpenEnquiry: (courseTitle?: string) => void;
}

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const WRAP = 'mx-auto max-w-6xl px-3 sm:px-6 lg:px-8';
const CARD = 'rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6';
const H2 = 'text-lg font-black text-[#012B53] sm:text-xl';

/** One page per training course (/training/<slug>), so each course can be found in search. */
export const CourseDetailPage: React.FC<CourseDetailPageProps> = ({ slug, courses, onNavigate, onOpenEnquiry }) => {
  const [booking, setBooking] = useState(false);
  const course = courses.find((c) => c.slug === slug || c.id === slug);

  useEffect(() => {
    setBooking(false);
  }, [slug]);

  if (!course) {
    // Courses come from the server after the page opens: show a loader until they arrive.
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
        {courses.length === 0 ? (
          <Loader2 className="h-8 w-8 animate-spin text-[#0C5A91]" aria-label="Loading course" />
        ) : (
          <>
            <h1 className={H2}>Course not found</h1>
            <p className="text-sm text-neutral-600">This course may have finished or moved.</p>
            <InternalLink to="/training" onNavigate={onNavigate} className={`inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#012B53] px-5 text-sm font-bold text-white ${FOCUS}`}>
              See all training courses <ArrowRight className="h-4 w-4" />
            </InternalLink>
          </>
        )}
      </div>
    );
  }

  const name = courseDisplayTitle(course);
  const pricing = getCoursePricing(course);
  const standards = getCourseStandardSlugs(course)
    .map((s) => AUDIT_STANDARDS.find((std) => std.slug === s))
    .filter((s): s is (typeof AUDIT_STANDARDS)[number] => !!s);
  const standardSlugs = new Set(standards.map((s) => s.slug));
  const guides = GUIDES.filter((g) => g.relatedStandards.some((s) => standardSlugs.has(s))).slice(0, 3);
  const others = courses
    .filter((c) => c.id !== course.id && c.status === 'PUBLISHED')
    .sort((a, b) => Number(b.category === course.category) - Number(a.category === course.category) || a.displayOrder - b.displayOrder)
    .slice(0, 4);
  const whatsapp = `https://wa.me/916395843850?text=${encodeURIComponent(`Hello ESSOR, I would like to know more about the ${name} course.`)}`;

  return (
    <div className="min-h-screen bg-[#FAFBF9] pb-12 text-neutral-900">
      <nav aria-label="Breadcrumb" className="border-b border-neutral-200 bg-white">
        <div className={`${WRAP} flex items-center gap-2 overflow-x-auto whitespace-nowrap py-3 text-sm text-neutral-500`}>
          <InternalLink to="/" onNavigate={onNavigate} className={FOCUS}>Home</InternalLink>
          <ChevronRight className="h-4 w-4 shrink-0" />
          <InternalLink to="/training" onNavigate={onNavigate} className={FOCUS}>Training courses</InternalLink>
          <ChevronRight className="h-4 w-4 shrink-0" />
          <span aria-current="page" className="font-bold text-neutral-900">{name}</span>
        </div>
      </nav>

      <header className={`${WRAP} pt-3 sm:pt-5`}>
        <div className="grid overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-neutral-200 lg:grid-cols-[1.15fr_1fr]">
          <div className="relative aspect-[16/9] bg-neutral-100 lg:aspect-auto">
            <img src={getCourseImage(course)} alt={`${name} training`} className="absolute inset-0 h-full w-full object-cover object-top" />
          </div>
          <div className="flex flex-col p-4 sm:p-7">
            <p className="text-sm font-bold text-[#2E6B1F]">{course.category}</p>
            <h1 className="mt-1 text-2xl font-black leading-tight tracking-tight text-[#012B53] sm:text-3xl">{name}</h1>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600 sm:text-base">{course.summary}</p>
            <ul className="mt-4 flex flex-wrap gap-2 text-xs font-bold text-slate-700">
              <li className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5"><Clock3 className="h-3.5 w-3.5" aria-hidden="true" />{course.duration || 'Flexible'}</li>
              {course.trainingDate && (
                <li className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1.5 text-[#0C5A91]"><Calendar className="h-3.5 w-3.5" aria-hidden="true" />{course.trainingDate}</li>
              )}
              <li className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 text-[#2E6B1F]"><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />Certificate on completion</li>
            </ul>

            <div className="mt-auto pt-5">
              <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl bg-[#F3F8EE] px-4 py-3">
                <div className="leading-none">
                  {pricing.savings > 0 && <span className="block text-sm font-semibold text-neutral-400 line-through">{pricing.originalPriceLabel}</span>}
                  <span className="mt-1 inline-block text-3xl font-black text-[#012B53]">{pricing.finalPriceLabel}</span>
                  <span className="ml-1 text-xs font-semibold text-neutral-500">+ 18% GST</span>
                </div>
                {pricing.savings > 0 && (
                  <span className="rounded-full bg-[#3E7D25] px-3 py-1 text-xs font-black text-white">You save {pricing.savingsLabel}</span>
                )}
              </div>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <button type="button" onClick={() => setBooking(true)} className={`inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#012B53] px-5 text-[15px] font-black text-white hover:bg-[#0C5A91] ${FOCUS}`}>
                  Book your seat <ArrowRight className="h-4 w-4" />
                </button>
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-neutral-300 px-5 text-sm font-bold text-[#012B53] hover:bg-neutral-50 ${FOCUS}`}>
                  <MessageCircle className="h-4 w-4" /> Ask on WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className={`${WRAP} mt-5 grid gap-5 lg:grid-cols-[1fr_320px]`}>
        <div className="space-y-5">
          <section className={CARD} aria-labelledby="learn-title">
            <h2 id="learn-title" className={H2}>What you will learn</h2>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {course.keyTopics.map((topic) => (
                <li key={topic} className="flex gap-2 text-sm text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3E7D25]" aria-hidden="true" />{topic}
                </li>
              ))}
            </ul>
          </section>

          {course.targetAudience && (
            <section className={CARD} aria-labelledby="audience-title">
              <h2 id="audience-title" className={`${H2} flex items-center gap-2`}><Users className="h-5 w-5" aria-hidden="true" />Who should attend</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">{course.targetAudience}</p>
            </section>
          )}

          <section className={CARD} aria-labelledby="format-title">
            <h2 id="format-title" className={`${H2} flex items-center gap-2`}><GraduationCap className="h-5 w-5" aria-hidden="true" />Course format</h2>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="font-bold text-slate-500">Duration</dt><dd className="text-slate-800">{course.duration || 'Flexible'}</dd></div>
              <div><dt className="font-bold text-slate-500">Next batch</dt><dd className="text-slate-800">{course.trainingDate || 'Upcoming batch, ask us for dates'}</dd></div>
              {course.deliveryModes.length > 0 && (
                <div><dt className="font-bold text-slate-500">How it is run</dt><dd className="text-slate-800">{course.deliveryModes.join(' · ')}</dd></div>
              )}
              <div><dt className="font-bold text-slate-500">Certificate</dt><dd className="text-slate-800">ESSOR certificate after training and assessment, verifiable online</dd></div>
            </dl>
            <p className="mt-4 text-sm text-slate-600">
              Training a whole team or a college batch?{' '}
              <button type="button" onClick={() => onOpenEnquiry(name)} className={`font-bold text-[#0C5A91] underline ${FOCUS}`}>Ask for group training</button>.
            </p>
          </section>
        </div>

        <aside className="space-y-5">
          {standards.length > 0 && (
            <section className={CARD} aria-labelledby="std-title">
              <h2 id="std-title" className="text-base font-black text-[#012B53]">Related certifications</h2>
              <ul className="mt-3 space-y-2">
                {standards.map((s) => (
                  <li key={s.slug}>
                    <InternalLink to={`/standards/${s.slug}`} onNavigate={onNavigate} className={`flex items-center justify-between gap-2 rounded-xl bg-[#EAF4FB] px-3 py-2.5 text-sm font-bold text-[#0C5A91] hover:bg-[#dcecf8] ${FOCUS}`}>
                      {s.code} certification <ChevronRight className="h-4 w-4 shrink-0" />
                    </InternalLink>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {guides.length > 0 && (
            <section className={CARD} aria-labelledby="guides-title">
              <h2 id="guides-title" className="flex items-center gap-2 text-base font-black text-[#012B53]"><BookOpen className="h-4 w-4" aria-hidden="true" />Helpful guides</h2>
              <ul className="mt-3 space-y-2.5">
                {guides.map((g) => (
                  <li key={g.slug}>
                    <InternalLink to={`/guides/${g.slug}`} onNavigate={onNavigate} className={`text-sm font-semibold leading-snug text-[#012B53] hover:text-[#0C5A91] hover:underline ${FOCUS}`}>
                      {g.title}
                    </InternalLink>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {others.length > 0 && (
            <section className={CARD} aria-labelledby="more-title">
              <h2 id="more-title" className="text-base font-black text-[#012B53]">Other courses</h2>
              <ul className="mt-3 space-y-2.5">
                {others.map((c) => (
                  <li key={c.id}>
                    <InternalLink to={`/training/${c.slug}`} onNavigate={onNavigate} className={`block text-sm font-semibold leading-snug text-[#012B53] hover:text-[#0C5A91] hover:underline ${FOCUS}`}>
                      {courseDisplayTitle(c)}
                      <span className="block text-xs font-normal text-neutral-500">{c.duration || 'Flexible'} · {getCoursePricing(c).finalPriceLabel}</span>
                    </InternalLink>
                  </li>
                ))}
              </ul>
              <InternalLink to="/training" onNavigate={onNavigate} className={`mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#2E6B1F] hover:underline ${FOCUS}`}>
                All training courses <ArrowRight className="h-4 w-4" />
              </InternalLink>
            </section>
          )}
        </aside>
      </div>

      {booking && <TrainingBookingModal course={course} onClose={() => setBooking(false)} onNavigate={onNavigate} />}
    </div>
  );
};
