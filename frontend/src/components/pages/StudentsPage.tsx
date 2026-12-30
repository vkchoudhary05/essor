import React from 'react';
import { ArrowRight, Briefcase, CheckCircle2, ChevronRight, GraduationCap, MessageCircle, School, ShieldCheck } from 'lucide-react';
import { STUDENTS as S } from '../../data/students';
import { TrainingCourse } from '../../types';
import { courseDisplayTitle } from '../../data/seoPages';
import { getCoursePricing } from '../common/TrainingBookingModal';
import { InternalLink } from '../common/InternalLink';

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const WRAP = 'mx-auto max-w-6xl px-3 sm:px-6 lg:px-8';
const CARD = 'rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6';
const H2 = 'text-lg font-black text-[#012B53] sm:text-xl';

interface Props {
  courses: TrainingCourse[];
  onNavigate: (path: string) => void;
  onOpenEnquiry: (topic?: string) => void;
}

/** Puts each published course under the first learning step it matches. */
export function coursesByStep(courses: TrainingCourse[]): TrainingCourse[][] {
  const used = new Set<string>();
  const live = courses.filter((c) => c.status === 'PUBLISHED').sort((a, b) => a.displayOrder - b.displayOrder);
  return S.path.map((p) =>
    live.filter((c) => {
      if (used.has(c.id) || !p.match.test(`${c.title} ${c.slug}`)) return false;
      used.add(c.id);
      return true;
    })
  );
}

const WHATSAPP = `https://wa.me/916395843850?text=${encodeURIComponent('Hello ESSOR, I am a student and would like to know about your food safety courses.')}`;

/** /food-safety-courses-for-students */
export const StudentsPage: React.FC<Props> = ({ courses, onNavigate, onOpenEnquiry }) => {
  const byStep = coursesByStep(courses);
  return (
    <div className="min-h-screen bg-[#FAFBF9] pb-12 text-neutral-900">
      <nav aria-label="Breadcrumb" className="border-b border-neutral-200 bg-white">
        <div className={`${WRAP} flex items-center gap-2 overflow-x-auto whitespace-nowrap py-3 text-sm text-neutral-500`}>
          <InternalLink to="/" onNavigate={onNavigate} className={FOCUS}>Home</InternalLink>
          <ChevronRight className="h-4 w-4 shrink-0" />
          <InternalLink to="/training" onNavigate={onNavigate} className={FOCUS}>Training</InternalLink>
          <ChevronRight className="h-4 w-4 shrink-0" />
          <span aria-current="page" className="font-bold text-neutral-900">For students</span>
        </div>
      </nav>

      <header className={`${WRAP} pt-3 sm:pt-5`}>
        <div className="rounded-2xl px-4 py-6 sm:px-8 sm:py-9" style={{ background: 'linear-gradient(100deg, #012B53 0%, #0C4A7A 60%, #2E6B1F 100%)' }}>
          <p className="flex items-center gap-1.5 text-sm font-bold" style={{ color: '#B7E56F' }}>
            <GraduationCap className="h-4 w-4" aria-hidden="true" />Students & freshers
          </p>
          <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-4xl" style={{ color: '#FFFFFF' }}>{S.h1}</h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed sm:text-base" style={{ color: '#E6F4EC' }}>{S.lead}</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <InternalLink to="/training" onNavigate={onNavigate} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-bold ${FOCUS}`} style={{ background: '#B7E56F', color: '#012B53' }}>
              See courses and dates <ArrowRight className="h-4 w-4" />
            </InternalLink>
            <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/50 px-5 text-sm font-bold ${FOCUS}`} style={{ color: '#FFFFFF' }}>
              <MessageCircle className="h-4 w-4" /> Ask on WhatsApp
            </a>
          </div>
        </div>
      </header>

      <div className={`${WRAP} mt-5 space-y-5`}>
        <div className="grid gap-5 lg:grid-cols-2">
          <section className={CARD} aria-labelledby="st-who">
            <h2 id="st-who" className={H2}>Who these courses are for</h2>
            <ul className="mt-3 space-y-2">
              {S.who.map((w) => (
                <li key={w} className="flex gap-2 text-[15px] text-neutral-700"><CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#3E7D25]" aria-hidden="true" />{w}</li>
              ))}
            </ul>
          </section>
          <section className={CARD} aria-labelledby="st-why">
            <h2 id="st-why" className={H2}>Why food safety training helps your career</h2>
            {S.why.map((p) => <p key={p} className="mt-3 text-[15px] leading-relaxed text-neutral-700">{p}</p>)}
          </section>
        </div>

        <section aria-labelledby="st-path">
          <h2 id="st-path" className={H2}>Your learning path</h2>
          <ol className="mt-3 grid gap-4 sm:grid-cols-2">
            {S.path.map((p, i) => (
              <li key={p.title} className={CARD}>
                <p className="text-xs font-black uppercase tracking-wider text-[#2E6B1F]">Step {i + 1} · {p.step}</p>
                <h3 className="mt-1 text-base font-black text-[#012B53]">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">{p.text}</p>
                {byStep[i].length > 0 && (
                  <ul className="mt-3 space-y-1.5">
                    {byStep[i].map((c) => (
                      <li key={c.id}>
                        <InternalLink to={`/training/${c.slug}`} onNavigate={onNavigate} className={`flex items-center justify-between gap-2 rounded-xl bg-[#EAF4FB] px-3 py-2 text-sm font-bold text-[#0C5A91] hover:bg-[#dcecf8] ${FOCUS}`}>
                          <span>{courseDisplayTitle(c)}</span>
                          <span className="shrink-0 text-xs font-semibold text-neutral-500">{getCoursePricing(c).finalPriceLabel}</span>
                        </InternalLink>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </section>

        <div className="grid gap-5 lg:grid-cols-3">
          <section className={CARD} aria-labelledby="st-roles">
            <h2 id="st-roles" className="flex items-center gap-2 text-base font-black text-[#012B53]"><Briefcase className="h-4 w-4" aria-hidden="true" />Roles these skills are used in</h2>
            <ul className="mt-3 space-y-1.5 text-sm text-neutral-700">{S.roles.map((r) => <li key={r}>{r}</li>)}</ul>
          </section>
          <section className={CARD} aria-labelledby="st-cert">
            <h2 id="st-cert" className="flex items-center gap-2 text-base font-black text-[#012B53]"><ShieldCheck className="h-4 w-4" aria-hidden="true" />A certificate you can prove</h2>
            <p className="mt-3 text-sm leading-relaxed text-neutral-700">Every ESSOR certificate has a unique number and QR code. Employers can check it in seconds.</p>
            <InternalLink to="/verify-certificate" onNavigate={onNavigate} className={`mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#2E6B1F] hover:underline ${FOCUS}`}>
              Verify a certificate <ArrowRight className="h-4 w-4" />
            </InternalLink>
          </section>
          <section className={CARD} aria-labelledby="st-college">
            <h2 id="st-college" className="flex items-center gap-2 text-base font-black text-[#012B53]"><School className="h-4 w-4" aria-hidden="true" />For colleges</h2>
            <ul className="mt-3 space-y-1.5 text-sm text-neutral-700">{S.college.map((c) => <li key={c}>{c}</li>)}</ul>
            <button type="button" onClick={() => onOpenEnquiry('College batch training')} className={`mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#0C5A91] underline ${FOCUS}`}>
              Ask about college training
            </button>
          </section>
        </div>

        <section aria-labelledby="st-faq">
          <h2 id="st-faq" className={H2}>Questions from students</h2>
          <div className="mt-3 space-y-3">
            {S.faqs.map((f) => (
              <div key={f.question} className={CARD}>
                <h3 className="text-base font-black text-[#012B53]">{f.question}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-neutral-700">{f.answer}</p>
              </div>
            ))}
          </div>
        </section>

        <p className="text-sm text-neutral-600">
          Read next:{' '}
          <InternalLink to="/guides/how-to-become-food-safety-internal-auditor" onNavigate={onNavigate} className={`font-bold text-[#0C5A91] underline ${FOCUS}`}>How to become a food safety internal auditor</InternalLink>
          {' · '}
          <InternalLink to="/guides/haccp-7-principles-explained" onNavigate={onNavigate} className={`font-bold text-[#0C5A91] underline ${FOCUS}`}>The 7 principles of HACCP</InternalLink>
        </p>
      </div>
    </div>
  );
};
