import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AUDIT_STANDARDS, AuditStandard } from '../../data/standardsData';
import { TrainingCourse } from '../../types';
import { CertificationBadge } from './CertificationBadge';
import { StandardDetailModal } from './StandardDetailModal';
import { ArrowRight, Check, ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Home page standards band: navy background, heading and button on the left,
 * a row of white standard cards on the right (stacked on phones).
 * The row scrolls by swipe, trackpad, mouse drag or the arrows, and on its own
 * moves right to left one card at a time, pausing while someone is using it.
 * Each card says what that certificate gets the business and opens its own page.
 */

// What each certificate gets the business, in plain words.
const BENEFIT: Record<string, string> = {
  'FSSAI FoSTaC': 'Sell legally anywhere in India',
  HACCP: 'Stop hazards before they reach plates',
  'ISO 22000': 'A food safety system buyers trust',
  'FSSC 22000': 'Supply global food brands',
  BRCGS: 'Get listed with UK & EU retailers',
  'GMP / GHP': 'Pass every hygiene inspection',
  'EIA / EIC': 'Export with approved health certificates',
  'US FDA FSMA': 'Ship your food to the USA',
  SQF: 'Sell to North American retailers',
  'IFS Food': 'Supply European retail chains',
  HALAL: 'Open Halal markets at home and abroad',
  KOSHER: 'Reach Kosher buyers worldwide',
  'ISO 9001': 'Consistent quality, happier customers',
  'USDA ORGANIC': 'Sell certified organic produce',
  'ISO 14001': 'Cut waste and meet ESG demands',
  'ISO 45001': 'Keep your plant team safe',
  'NON GMO VERIFIED': 'Prove your food is non-GMO',
};

// Most-asked first.
const ORDER = ['FSSAI FoSTaC', 'HACCP', 'ISO 22000', 'FSSC 22000', 'BRCGS', 'GMP / GHP', 'EIA / EIC', 'US FDA FSMA'];
/** Short version of POINTS for phones: a 3-step strip instead of a tall list. */
const STEPS: [string, string][] = [
  ['Find', 'the gaps'],
  ['Train', 'your team'],
  ['Pass', 'the audit']
];

const POINTS = ['We find the gaps and fix them', 'We train your team', 'We stay with you through the audit'];
const STEP_MS = 2600; // how long each position is held
const IDLE_RESUME_MS = 5000; // auto-move starts again this long after someone stops using the row

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B7E56F]';

interface StandardsMarqueeProps {
  courses?: TrainingCourse[];
  onNavigate?: (path: string) => void;
  onOpenEnquiry?: (standardName?: string) => void;
}

export const StandardsMarquee: React.FC<StandardsMarqueeProps> = ({ onNavigate, onOpenEnquiry }) => {
  const [selected, setSelected] = useState<AuditStandard | null>(null);
  const [hovered, setHovered] = useState(false);
  const [idle, setIdle] = useState(true);
  const [onScreen, setOnScreen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const scrollerRef = useRef<HTMLUListElement>(null);
  const idleTimer = useRef<number | undefined>(undefined);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);

  const standards = useMemo(() => {
    const rank = (s: AuditStandard) => {
      const i = ORDER.indexOf(s.code);
      return i === -1 ? ORDER.length : i;
    };
    return [...AUDIT_STANDARDS].sort((a, b) => rank(a) - rank(b));
  }, []);

  /** Width of one card plus the gap, i.e. the distance of one move. */
  const stepPx = () => {
    const el = scrollerRef.current;
    if (!el || el.children.length < 2) return 0;
    return (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft;
  };

  const step = useCallback((dir: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    const atStart = el.scrollLeft <= 4;
    if (dir === 1 && atEnd) el.scrollTo({ left: 0, behavior: 'smooth' });
    else if (dir === -1 && atStart) el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
    else el.scrollBy({ left: dir * stepPx(), behavior: 'smooth' });
  }, []);

  /** Someone is using the row: stop auto-moving, start again after they stop. */
  const markBusy = useCallback(() => {
    setIdle(false);
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setIdle(true), IDLE_RESUME_MS);
  }, []);
  useEffect(() => () => window.clearTimeout(idleTimer.current), []);

  // Move only while the row is on screen.
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setOnScreen(true);
      return;
    }
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!onScreen || hovered || !idle) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => step(1), STEP_MS);
    return () => window.clearInterval(id);
  }, [onScreen, hovered, idle, step]);

  // Mouse drag to scroll (touch and trackpads scroll natively).
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || !scrollerRef.current) return;
    drag.current = { x: e.clientX, left: scrollerRef.current.scrollLeft, moved: false };
    markBusy();
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = scrollerRef.current;
    if (!d || !el) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true;
      setDragging(true);
    }
    if (d.moved) el.scrollLeft = d.left - dx;
  };
  const endDrag = () => {
    if (!drag.current) return;
    const moved = drag.current.moved;
    drag.current = null;
    if (!moved) return;
    setDragging(false);
    const s = stepPx();
    const el = scrollerRef.current;
    if (el && s > 0) el.scrollTo({ left: Math.round(el.scrollLeft / s) * s, behavior: 'smooth' });
    // Swallow the click that ends a drag so it does not open a card.
    const swallow = (ev: MouseEvent) => {
      ev.stopPropagation();
      ev.preventDefault();
    };
    window.addEventListener('click', swallow, { capture: true, once: true });
    window.setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 50);
  };

  const openStandard = (std: AuditStandard) => {
    if (onNavigate) onNavigate(`/standards/${std.slug}`);
    else setSelected(std);
  };

  const arrowClass = `inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20 ${FOCUS}`;

  return (
    <section
      className="relative w-full overflow-hidden py-10 sm:py-16"
      style={{ background: 'linear-gradient(135deg, #012542 0%, #012B53 45%, #0C5A91 100%)' }}
      aria-labelledby="standards-heading"
    >
      <style>{`
        .std-scroller{scrollbar-width:none;-webkit-overflow-scrolling:touch}
        .std-scroller::-webkit-scrollbar{display:none}
        @media (min-width:1024px){.std-scroller{-webkit-mask-image:linear-gradient(90deg,#000 82%,transparent);mask-image:linear-gradient(90deg,#000 82%,transparent)}}
        @keyframes std-pop{0%,100%{transform:translateY(0) rotate(0)}40%{transform:translateY(-4px) rotate(-6deg)}70%{transform:translateY(-1px) rotate(3deg)}}
        .std-card:hover .std-badge{animation:std-pop .8s ease-out}
        @keyframes std-nudge{0%,100%{transform:translateX(0)}50%{transform:translateX(4px)}}
        .std-nudge{animation:std-nudge 1.4s ease-in-out infinite}
        @media (prefers-reduced-motion:reduce){.std-card .std-badge,.std-nudge{animation:none!important}}
      `}</style>

      {/* Background detail: faint dot grid and a green glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{ backgroundImage: 'radial-gradient(#FFFFFF 1px, transparent 1px)', backgroundSize: '22px 22px' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(117,183,43,0.28), transparent 70%)' }}
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:gap-10 lg:px-8">
        {/* Left: heading, promise, actions (centred on phones) */}
        <div className="text-center lg:text-left">
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.16em] text-[#B7E56F]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#B7E56F]" aria-hidden="true" />
            Certification support
          </span>
          <h2 id="standards-heading" className="text-[1.75rem] font-black leading-[1.1] tracking-tight text-white sm:text-4xl">
            The certificates that{' '}
            <span className="block bg-gradient-to-r from-[#B7E56F] to-[#75B72B] bg-clip-text text-transparent sm:inline">open doors.</span>
          </h2>
          <p className="mx-auto mt-2.5 max-w-[19rem] text-[15px] leading-snug [text-wrap:balance] sm:max-w-md sm:text-base lg:mx-0" style={{ color: 'rgba(255,255,255,0.82)' }}>
            FSSAI, HACCP, ISO, BRCGS and more, to sell in India and abroad.
          </p>
          {/* Phones and tablets: three steps side by side */}
          <ol className="mt-5 grid grid-cols-3 gap-2 text-left lg:hidden" aria-label="How we help">
            {STEPS.map(([verb, rest], i) => (
              <li key={verb} className="rounded-2xl border border-white/12 bg-white/[0.07] px-2.5 py-3 backdrop-blur-sm">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#B7E56F] text-xs font-black text-[#012B53]">{i + 1}</span>
                <span className="mt-2 block text-[15px] font-black leading-tight text-white">{verb}</span>
                <span className="block text-[13px] font-medium leading-tight" style={{ color: 'rgba(255,255,255,0.72)' }}>{rest}</span>
              </li>
            ))}
          </ol>
          <ul className="mt-5 hidden space-y-2.5 lg:block">
            {POINTS.map((p) => (
              <li key={p} className="flex items-center gap-2.5 text-sm font-semibold" style={{ color: '#FFFFFF' }}>
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#75B72B]">
                  <Check className="h-3 w-3 text-[#012B53]" strokeWidth={3.5} aria-hidden="true" />
                </span>
                {p}
              </li>
            ))}
          </ul>
          <div className="mt-6 hidden items-center gap-3 lg:flex">
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('/standards')}
                className={`group inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-black shadow-lg transition-transform hover:-translate-y-0.5 ${FOCUS}`}
                style={{ background: '#B7E56F', color: '#012B53' }}
              >
                See all standards
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </button>
            )}
            <button type="button" onClick={() => { markBusy(); step(-1); }} aria-label="Previous standards" className={arrowClass}>
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => { markBusy(); step(1); }} aria-label="Next standards" className={arrowClass}>
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Right: the moving row of standards */}
        <div className="min-w-0">
          <ul
            ref={scrollerRef}
            className={`std-scroller -mx-4 flex gap-3 overflow-x-auto px-4 py-3 sm:gap-4 lg:mx-0 lg:px-0 ${
              dragging ? 'cursor-grabbing select-none' : 'cursor-grab snap-x snap-mandatory'
            }`}
            style={{ scrollPaddingLeft: 16 }}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => {
              setHovered(false);
              endDrag();
            }}
            onFocus={markBusy}
            onWheel={markBusy}
            onTouchStart={markBusy}
            onKeyDown={markBusy}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            aria-label="Standards we certify. Scroll sideways for more"
          >
            {standards.map((std) => (
              <li key={std.id} className="w-[44%] shrink-0 snap-start sm:w-[30%] lg:w-[calc((100%-2rem)/3)]">
                <button
                  type="button"
                  onClick={() => openStandard(std)}
                  draggable={false}
                  className={`std-card group flex h-full w-full flex-col items-center rounded-2xl bg-white px-3 pb-4 pt-5 text-center shadow-[0_12px_30px_-12px_rgba(0,0,0,0.45)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_22px_40px_-14px_rgba(0,0,0,0.55)] sm:px-4 sm:pt-6 ${FOCUS}`}
                  aria-label={`${std.name}: ${BENEFIT[std.code] || std.tagline}. Open the guide`}
                >
                  <span className="std-badge">
                    <CertificationBadge badgeType={std.badgeType} size="lg" />
                  </span>
                  <span className="mt-3 flex items-center gap-1.5">
                    <span className="text-[15px] font-black leading-tight text-[#012B53] sm:text-base">{std.code}</span>
                  </span>
                  <span className="mt-1 line-clamp-2 min-h-[2.5rem] text-[13px] leading-snug sm:text-sm" style={{ color: '#64748B' }}>
                    {BENEFIT[std.code] || std.tagline}
                  </span>
                  <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#F1F8EA] px-3 py-1 text-xs font-bold text-[#1F5A12] transition-colors group-hover:bg-[#012B53] group-hover:text-white">
                    {std.gfsiBenchmarked ? 'GFSI · Explore' : 'Explore'}
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {/* Phones and tablets: the button sits under the row, on the right */}
          {onNavigate && (
            <div className="mt-3 flex items-center justify-between lg:hidden">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.7)' }}>
                Swipe to explore
                <ArrowRight className="std-nudge h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <button
                type="button"
                onClick={() => onNavigate('/standards')}
                className={`group inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[13px] font-black shadow-lg sm:text-sm ${FOCUS}`}
                style={{ background: '#B7E56F', color: '#012B53' }}
              >
                See all standards
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>

      <StandardDetailModal
        standard={selected}
        allStandards={AUDIT_STANDARDS}
        isOpen={!!selected}
        onClose={() => setSelected(null)}
        onSelectStandard={setSelected}
        onOpenEnquiry={(name) => onOpenEnquiry?.(name)}
        onNavigateToDetail={(slug) => {
          setSelected(null);
          onNavigate?.(`/standards/${slug}`);
        }}
      />
    </section>
  );
};
