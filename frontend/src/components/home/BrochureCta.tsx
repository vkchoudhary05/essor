import React, { useEffect, useState } from 'react';
import { AlertCircle, BadgeCheck, Building2, CheckCircle2, ClipboardCheck, Download, FileText, GraduationCap, Loader2, Mail, Send, X } from 'lucide-react';
import { BackendApiService } from '../../services/api';
import logoImg from '../../assets/images/ECS Compliance Solutions Logo-web.png';

/** Set once a visitor has asked for the brochure (pop-up or home page): the pop-up stops for good. */
const BROCHURE_GOT_KEY = 'essor-brochure-got';
/**
 * True once the pop-up has appeared since the site was opened (or refreshed). It lives only in
 * memory, so every new arrival on the website shows it again, but moving between pages inside
 * the site does not bring it back each time the home page opens.
 */
let shownSinceSiteOpened = false;

const storage = {
  get: (s: Storage, k: string) => { try { return s.getItem(k); } catch { return null; } },
  set: (s: Storage, k: string, v: string) => { try { s.setItem(k, v); } catch { /* private mode */ } },
};

/**
 * Email field + "Send". The brochure link goes to the inbox (nothing is downloaded here and
 * nothing covers the page). Used in the home page band and in the small bottom card.
 */
const BrochureEmailForm: React.FC<{ source: string; tone: 'dark' | 'light'; onSent?: (emailed: boolean) => void; stacked?: boolean; autoFocus?: boolean; buttonLabel?: string; fancy?: boolean }> = ({ source, tone, onSent, stacked, autoFocus, buttonLabel = 'Email me the brochure', fancy }) => {
  const [email, setEmail] = useState('');
  const [visitorType, setVisitorType] = useState<'BUSINESS' | 'STUDENT'>('BUSINESS');
  const [org, setOrg] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState<{ to: string; fallbackUrl?: string } | null>(null);
  const dark = tone === 'dark';
  const isStudent = visitorType === 'STUDENT';
  const inputClass = 'w-full min-h-12 rounded-xl border border-neutral-300 bg-white pl-11 pr-3 text-base text-neutral-900 placeholder:text-neutral-400 focus:border-[#0C5A91] focus:outline-none focus:ring-4 focus:ring-[#0C5A91]/20';

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      setError('Please enter a valid email address.');
      return;
    }
    const orgName = org.trim();
    if (orgName.length < 2) {
      setError(isStudent ? 'Please enter your college name.' : 'Please enter your company name.');
      return;
    }
    setBusy(true);
    try {
      // Pressing Send with the notice shown below is the visitor's consent to the email.
      const result = await BackendApiService.requestBrochure({
        email: value,
        visitorType,
        ...(isStudent ? { college: orgName } : { company: orgName }),
        consent: true,
        source
      });
      setSent({ to: value, fallbackUrl: result.emailed ? undefined : result.downloadUrl });
      storage.set(localStorage, BROCHURE_GOT_KEY, '1');
      onSent?.(result.emailed);
    } catch (err: any) {
      setError(err?.message || 'We could not send the brochure. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div role="status" className={`flex items-start gap-2.5 rounded-xl p-3 text-left text-[13px] leading-snug ${dark ? 'bg-white/10' : 'bg-emerald-50'}`} style={{ color: dark ? '#FFFFFF' : '#065F46' }}>
        <CheckCircle2 className="mt-px h-5 w-5 shrink-0" style={{ color: dark ? '#A4D65E' : '#059669' }} />
        {sent.fallbackUrl ? (
          <span>
            Our email could not go out just now, so here is your copy:{' '}
            <a href={sent.fallbackUrl} rel="noopener" className="inline-flex items-center gap-1 font-black underline">
              <Download className="h-3.5 w-3.5" /> Download brochure
            </a>
          </span>
        ) : (
          <span>
            <strong>Sent!</strong> The brochure is on its way to <strong className="break-all">{sent.to}</strong>. Not there in a few minutes? Check your spam folder.
          </span>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="w-full">
      {/* Business or student: decides whether we ask for a company or a college */}
      <div role="radiogroup" aria-label="I am a" className="mb-2 flex items-center gap-2">
        <span className="text-[12px] font-bold" style={{ color: dark ? '#DCEBF7' : '#475569' }}>I am a</span>
        {([['BUSINESS', 'Business', Building2], ['STUDENT', 'Student', GraduationCap]] as const).map(([value, label, Icon]) => {
          const active = visitorType === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => { setVisitorType(value); setError(''); }}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] font-black transition-colors ${active ? 'border-[#75B72B] bg-[#75B72B] text-[#012B53]' : dark ? 'border-white/30 bg-white/10 text-white hover:bg-white/20' : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50'}`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          );
        })}
      </div>
      <div className={`flex flex-col gap-2 ${stacked ? '' : 'lg:flex-row'}`}>
        <label htmlFor={`brochure-email-${source}`} className="sr-only">Your email</label>
        <span className="relative block min-w-0 flex-1">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-neutral-400" aria-hidden="true" />
          <input
            id={`brochure-email-${source}`}
            type="email"
            inputMode="email"
            autoComplete="email"
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email address"
            autoFocus={autoFocus}
            className={inputClass}
          />
        </span>
        <label htmlFor={`brochure-org-${source}`} className="sr-only">{isStudent ? 'College name' : 'Company name'}</label>
        <span className="relative block min-w-0 flex-1">
          {isStudent
            ? <GraduationCap className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-neutral-400" aria-hidden="true" />
            : <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-neutral-400" aria-hidden="true" />}
          <input
            id={`brochure-org-${source}`}
            type="text"
            autoComplete={isStudent ? 'off' : 'organization'}
            maxLength={120}
            value={org}
            onChange={(e) => setOrg(e.target.value)}
            placeholder={isStudent ? 'Your college name' : 'Your company name'}
            className={inputClass}
          />
        </span>
        <button
          type="submit"
          disabled={busy}
          className={`inline-flex min-h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 text-[15px] font-black disabled:opacity-70 ${fancy ? 'ebp-cta min-h-[52px] shadow-lg shadow-lime-600/30' : ''}`}
          style={{ background: '#75B72B', color: '#012B53' }}
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {busy ? 'Sending…' : buttonLabel}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 flex items-center gap-1.5 text-[13px] font-bold" style={{ color: dark ? '#FECACA' : '#B91C1C' }}>
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </p>
      )}
      <p className="mt-2 text-[11px] leading-snug" style={{ color: dark ? '#BFD6EA' : '#64748B' }}>
        We will email you the brochure and may follow up about ESSOR services. No spam; opt out any time.
      </p>
    </form>
  );
};

/** Home page band: "Want to know more about us?" with the email form inline. */
export const BrochureBand: React.FC = () => (
  <section id="brochure" aria-labelledby="brochure-band-title" className="px-4 py-10 sm:px-6 sm:py-14">
    <div
      className="relative mx-auto flex max-w-6xl flex-col gap-5 overflow-hidden rounded-3xl p-5 sm:flex-row sm:items-center sm:gap-8 sm:p-8"
      style={{ background: 'linear-gradient(120deg,#012B53 0%,#0C5A91 65%,#2E6B1F 100%)' }}
    >
      <div aria-hidden="true" className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-[#75B72B]/25 blur-3xl" />
      {/* Brochure cover */}
      <div className="relative mx-auto flex h-32 w-24 shrink-0 rotate-[-4deg] flex-col justify-between rounded-lg bg-white p-2.5 shadow-2xl sm:mx-0 sm:h-40 sm:w-32 sm:p-3" aria-hidden="true">
        <span className="text-[9px] font-black uppercase tracking-wider text-[#012B53]">ESSOR</span>
        <span className="text-[10px] font-black leading-tight text-[#012B53] sm:text-[11px]">Simplifying compliance. Strengthening food safety.</span>
        <span className="h-1.5 w-full rounded-full" style={{ background: 'linear-gradient(90deg,#75B72B,#0C5A91)' }} />
      </div>
      <div className="relative min-w-0 flex-1">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.16em]" style={{ color: '#A4D65E' }}>
          <FileText className="h-3.5 w-3.5" /> Company brochure · free PDF
        </p>
        <h2 id="brochure-band-title" className="mt-1.5 text-xl font-black leading-tight sm:text-3xl" style={{ color: '#FFFFFF' }}>
          Want to know more about us?
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed sm:text-base" style={{ color: '#DCEBF7' }}>
          Our services, the certifications we prepare you for (ISO 22000, FSSC 22000, BRCGS, HACCP and more), audits and training, in one brochure. Enter your email and we will send it to you.
        </p>
        <div className="mt-4 max-w-3xl">
          <BrochureEmailForm source="home-section" tone="dark" />
        </div>
      </div>
    </div>
  </section>
);

/**
 * The brochure pop-up appears 10 seconds after the home page opens, every time someone comes to
 * the website (new visit, refresh or new tab), until the visitor asks for the brochure (from the
 * pop-up or the home page section); after that it never comes back on that device. It waits while another pop-up is open or the visitor is typing.
 */
export const BrochurePrompt: React.FC<{ delayMs?: number }> = ({ delayMs = 10000 }) => {
  const [visible, setVisible] = useState(false);
  // Testing: add ?brochure-popup to the address to see the pop-up again.
  const [forced] = useState(() => new URLSearchParams(window.location.search).has('brochure-popup'));
  const [sent, setSent] = useState(false);
  // Close by itself only when the email went out; a fallback download link must stay on screen.
  const [autoClose, setAutoClose] = useState(false);
  const handleSent = (emailed: boolean) => { setSent(true); setAutoClose(emailed); };

  useEffect(() => {
    if (!forced && (storage.get(localStorage, BROCHURE_GOT_KEY) || shownSinceSiteOpened)) return;

    let timer: number;
    const tryShow = (attempt: number) => {
      // Only pop-ups actually on screen count (some menus stay in the page, hidden).
      const dialogOpen = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"], [aria-modal="true"]')).some((el) => {
        const box = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && style.display !== 'none' && Number(style.opacity) > 0;
      });
      const typing = document.activeElement instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);
      if (dialogOpen || typing) {
        if (attempt < 6) timer = window.setTimeout(() => tryShow(attempt + 1), 5000);
        return;
      }
      shownSinceSiteOpened = true;
      setVisible(true);
    };
    timer = window.setTimeout(() => tryShow(0), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs, forced]);

  // Close by itself a few seconds after a successful send.
  useEffect(() => {
    if (!autoClose) return;
    const id = window.setTimeout(() => setVisible(false), 6000);
    return () => window.clearTimeout(id);
  }, [autoClose]);

  if (!visible) return null;
  return <BrochureWelcomePopup sent={sent} onSent={handleSent} onClose={() => setVisible(false)} />;
};

/** Standards that rotate in the headline ("Facing a ___ audit?"). */
const ROTATING = ['FSSAI', 'HACCP', 'ISO 22000', 'FSSC 22000', 'BRCGS'];

const HOOKS = [
  { Icon: ClipboardCheck, title: 'Know what auditors check', text: 'The gaps that fail most plants, and how to close them' },
  { Icon: BadgeCheck, title: '14+ certifications explained', text: 'ISO 22000, FSSC 22000, BRCGS, HACCP, IFS, SQF, Halal, Kosher' },
  { Icon: GraduationCap, title: 'Audits and team training', text: 'Built around your plant, products and people' },
];

const POPUP_CSS = `
@keyframes ebp-fade{from{opacity:0}to{opacity:1}}
@keyframes ebp-pop{from{opacity:0;transform:translateY(40px) scale(.97)}to{opacity:1;transform:none}}
@keyframes ebp-up{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes ebp-float{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-8px) rotate(-3deg)}}
@keyframes ebp-word{0%{opacity:0;transform:translateY(60%)}12%,88%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-60%)}}
@keyframes ebp-shine{0%{transform:translateX(-120%) skewX(-20deg)}55%,100%{transform:translateX(320%) skewX(-20deg)}}
@keyframes ebp-pulse{0%{box-shadow:0 0 0 0 rgba(117,183,43,.6)}70%{box-shadow:0 0 0 12px rgba(117,183,43,0)}100%{box-shadow:0 0 0 0 rgba(117,183,43,0)}}
@keyframes ebp-twinkle{0%,100%{opacity:.2;transform:scale(.6)}50%{opacity:1;transform:scale(1)}}
.ebp-overlay{animation:ebp-fade .3s ease-out both}
.ebp-card{animation:ebp-pop .5s cubic-bezier(.2,.9,.3,1.1) both}
.ebp-up{animation:ebp-up .5s ease-out both}
.ebp-float{animation:ebp-float 4s ease-in-out infinite}
.ebp-word{display:inline-block;animation:ebp-word 2.2s ease-in-out both}
.ebp-free{animation:ebp-pulse 2s ease-out infinite}
.ebp-twinkle{animation:ebp-twinkle 2.4s ease-in-out infinite}
.ebp-cta{position:relative;overflow:hidden}
.ebp-cta::after{content:"";position:absolute;inset:0 auto 0 0;width:35%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);animation:ebp-shine 2.8s ease-in-out infinite;pointer-events:none}
@media (prefers-reduced-motion:reduce){.ebp-overlay,.ebp-card,.ebp-up,.ebp-float,.ebp-word,.ebp-free,.ebp-twinkle,.ebp-cta::after{animation:none!important}}
`;

/** The headline word that changes every 2.2 s. */
const RotatingWord: React.FC = () => {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % ROTATING.length), 2200);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span className="relative inline-block overflow-hidden align-bottom" style={{ color: '#A4D65E' }}>
      <span key={index} className="ebp-word whitespace-nowrap">{ROTATING[index]}</span>
    </span>
  );
};

/**
 * Brochure pop-up (10 s after the home page opens): ESSOR logo, a FREE badge, a rotating hook,
 * three reasons and one email field. Phone: a bottom sheet that scrolls inside itself.
 * It does not lock the page, and closes with X, Esc or a tap outside.
 */
const BrochureWelcomePopup: React.FC<{ sent: boolean; onSent: (emailed: boolean) => void; onClose: () => void }> = ({ sent, onSent, onClose }) => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="ebp-overlay fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/60 backdrop-blur-[2px] sm:items-center sm:p-4" onClick={onClose}>
      <style>{POPUP_CSS}</style>
      <div
        role="dialog"
        aria-modal="false"
        aria-labelledby="brochure-welcome-title"
        onClick={(event) => event.stopPropagation()}
        className="ebp-card relative flex max-h-[94dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-[28px] bg-white shadow-[0_30px_80px_-20px_rgba(1,43,83,.55)] sm:rounded-[28px]"
      >
        {/* Logo bar */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-neutral-100 bg-white px-4 py-2.5 sm:px-5">
          <img src={logoImg} alt="ESSOR Compliance Solutions" className="h-9 w-auto object-contain sm:h-10" />
          <div className="flex items-center gap-1.5">
            <span className="ebp-free rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wider" style={{ background: '#75B72B', color: '#012B53' }}>
              100% Free
            </span>
            <button type="button" onClick={onClose} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch]" data-lenis-prevent>
          {/* Hook */}
          <div className="relative overflow-hidden px-5 pb-5 pt-5 sm:px-6" style={{ background: 'linear-gradient(135deg,#012B53 0%,#0C5A91 58%,#2E6B1F 100%)' }}>
            <div aria-hidden="true" className="absolute -right-14 -top-16 h-48 w-48 rounded-full bg-[#75B72B]/30 blur-3xl" />
            <div aria-hidden="true" className="absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-sky-400/20 blur-3xl" />
            {[['12%', '18%', '0s'], ['84%', '62%', '.8s'], ['70%', '14%', '1.6s'], ['30%', '82%', '1.1s']].map(([left, top, delay]) => (
              <span key={left + top} aria-hidden="true" className="ebp-twinkle absolute h-1.5 w-1.5 rounded-full bg-[#A4D65E]" style={{ left, top, animationDelay: delay }} />
            ))}
            <div className="relative flex items-center gap-4">
              {/* Brochure cover with the logo */}
              <div className="ebp-float flex h-[104px] w-[78px] shrink-0 flex-col justify-between rounded-lg bg-white p-2 shadow-2xl ring-1 ring-white/40 sm:h-28 sm:w-[84px]" aria-hidden="true">
                <img src={logoImg} alt="" className="h-6 w-auto object-contain object-left" />
                <span className="text-[8px] font-black leading-tight text-[#012B53]">Simplifying compliance. Strengthening food safety.</span>
                <span className="h-1 w-full rounded-full" style={{ background: 'linear-gradient(90deg,#75B72B,#0C5A91)' }} />
              </div>
              <div className="min-w-0">
                <p className="ebp-up text-[11px] font-black uppercase tracking-[0.16em]" style={{ color: '#A4D65E', animationDelay: '.15s' }}>
                  Free company brochure
                </p>
                <h2 id="brochure-welcome-title" className="ebp-up mt-1 text-[22px] font-black leading-[1.15] sm:text-[26px]" style={{ color: '#FFFFFF', animationDelay: '.25s' }}>
                  Facing a <RotatingWord /> audit?
                </h2>
                <p className="ebp-up mt-1.5 text-[13px] leading-snug sm:text-sm" style={{ color: '#DCEBF7', animationDelay: '.35s' }}>
                  See exactly how ESSOR makes food plants audit-ready, <strong style={{ color: '#FFFFFF' }}>free</strong> in your inbox.
                </p>
              </div>
            </div>
          </div>

          <div className="px-5 pb-[max(1.1rem,env(safe-area-inset-bottom))] pt-4 sm:px-6">
            {!sent && (
              <ul className="mb-4 space-y-2.5">
                {HOOKS.map(({ Icon, title, text }, i) => (
                  <li key={title} className="ebp-up flex items-start gap-3" style={{ animationDelay: `${0.45 + i * 0.12}s` }}>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: '#E8F3DA', color: '#2E6B1F' }}>
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[14px] font-black leading-tight text-[#012B53]">{title}</span>
                      <span className="block text-[12.5px] leading-snug text-neutral-600">{text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <div className="ebp-up" style={{ animationDelay: '.8s' }}>
              <BrochureEmailForm source="first-visit-popup" tone="light" stacked fancy buttonLabel="Send me the FREE brochure" onSent={onSent} />
            </div>
            {!sent && (
              <div className="ebp-up mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11.5px] font-bold text-neutral-600" style={{ animationDelay: '.9s' }}>
                {['Free forever', 'Arrives in 1 minute', 'No spam'].map((item) => (
                  <span key={item} className="inline-flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />{item}</span>
                ))}
              </div>
            )}
            {sent ? (
              <button type="button" onClick={onClose} className="mt-3 min-h-11 w-full rounded-xl border border-neutral-300 text-sm font-bold text-neutral-800 hover:bg-neutral-50">
                Continue browsing
              </button>
            ) : (
              <button type="button" onClick={onClose} className="mt-1.5 min-h-10 w-full text-[13px] font-bold text-neutral-500 hover:text-neutral-800">
                No thanks, I will look around first
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
