import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Headset,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
  X
} from 'lucide-react';
import { BackendApiService, getApiUrl } from '../../services/api';
import { getLenis } from '../../hooks/useSmoothScroll';
import { AdvisorMark } from './AdvisorMark';
import {
  FAQ_CATEGORIES,
  FOOD_SAFETY_FAQS,
  LEAD_INTERESTS,
  type FaqCategory,
  type FoodSafetyFaq,
  type LeadInterest
} from '../../data/foodSafetyFaqs';

interface ChatMessage {
  id: string;
  sender: 'user' | 'advisor';
  text: string;
  timestamp: string;
  topic?: string;
  link?: { label: string; path: string };
}

type AdvisorTab = 'CHAT' | 'FAQ' | 'EXPERT';
type LeadRole = 'BUSINESS' | 'STUDENT' | 'CONSULTANT';

const LEAD_ROLES: Array<{ id: LeadRole; label: string }> = [
  { id: 'BUSINESS', label: 'Food business' },
  { id: 'STUDENT', label: 'Student / learner' },
  { id: 'CONSULTANT', label: 'QA professional' }
];

const POPULAR_FAQ_IDS = ['fssai-type', 'haccp-principles', 'cert-time', 'training-start'];
const HELPLINE = '+91 6395843850';
const WHATSAPP_URL = 'https://wa.me/916395843850';

const nowTime = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const WELCOME: ChatMessage = {
  id: 'welcome',
  sender: 'advisor',
  text: `### Hi, I'm the ESSOR Compliance Assistant
I answer questions on **FSSAI**, **HACCP**, **ISO 22000 / FSSC 22000**, hygiene and training.

Pick a popular question below or type your own. For advice on your own site, an ESSOR expert can call you back free of charge.`,
  timestamp: 'Now'
};

interface FoodSafetyAiAdvisorProps {
  onOpenEnquiry?: (service?: string) => void;
  onNavigate?: (path: string) => void;
}

export const FoodSafetyAiAdvisor: React.FC<FoodSafetyAiAdvisorProps> = ({ onNavigate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [tab, setTab] = useState<AdvisorTab>('CHAT');
  const [showBubble, setShowBubble] = useState(false);
  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [inlineLeadDismissed, setInlineLeadDismissed] = useState(false);

  const [faqCategory, setFaqCategory] = useState<FaqCategory>('FSSAI');
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);

  // Lead capture
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadOrg, setLeadOrg] = useState('');
  const [leadRole, setLeadRole] = useState<LeadRole>('BUSINESS');
  const [leadInterest, setLeadInterest] = useState<LeadInterest>(LEAD_INTERESTS[0]);
  const [leadNote, setLeadNote] = useState('');
  const [leadStatus, setLeadStatus] = useState<'IDLE' | 'SAVING' | 'SAVED'>('IDLE');
  const [leadReference, setLeadReference] = useState('');
  const [leadError, setLeadError] = useState('');
  const prefilledRef = useRef(false);

  const [conversationId] = useState(() => {
    const storageKey = 'essor-ai-conversation-id';
    const saved = sessionStorage.getItem(storageKey);
    if (saved) return saved;
    const created = crypto.randomUUID();
    sessionStorage.setItem(storageKey, created);
    return created;
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isLoadingRef = useRef(false);
  const recentQuestionsRef = useRef<string[]>([]);

  // Proactive greeting after a short delay: only on wider screens (on phones it would cover a
  // third of the page; the round button stays) and only once per visit.
  useEffect(() => {
    const GREETED_KEY = 'essor:advisor-greeted';
    try {
      if (sessionStorage.getItem(GREETED_KEY)) return;
    } catch {
      /* storage blocked: still greet */
    }
    if (!window.matchMedia('(min-width: 768px)').matches) return;
    const timer = setTimeout(() => {
      setShowBubble(true);
      try {
        sessionStorage.setItem(GREETED_KEY, '1');
      } catch {
        /* ignore */
      }
    }, 8000);
    return () => clearTimeout(timer);
  }, []);

  // Keep the page fixed while the assistant is open; only the panel scrolls.
  useEffect(() => {
    if (!isOpen) return;
    const scrollY = window.scrollY;
    const previousBody = {
      overflow: document.body.style.overflow,
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width
    };
    const previousHtmlOverflow = document.documentElement.style.overflow;
    getLenis()?.stop();
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = '100%';

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = previousHtmlOverflow;
      document.body.style.overflow = previousBody.overflow;
      document.body.style.position = previousBody.position;
      document.body.style.top = previousBody.top;
      document.body.style.width = previousBody.width;
      window.scrollTo(0, scrollY);
      getLenis()?.start();
    };
  }, [isOpen]);

  useEffect(() => {
    // With only the greeting on screen, keep it at the top so it is read first.
    if (isOpen && tab === 'CHAT' && (messages.length > 1 || isLoading)) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, tab, messages, isLoading, answeredCount]);

  // Prefill the lead form for signed-in users (once).
  const prefillLead = useCallback(() => {
    if (prefilledRef.current || !BackendApiService.getToken()) return;
    prefilledRef.current = true;
    BackendApiService.getMe()
      .then((user) => {
        setLeadName((value) => value || user.name || '');
        setLeadEmail((value) => value || user.email || '');
        setLeadPhone((value) => value || user.phone || '');
        setLeadOrg((value) => value || user.collegeOrCompany || '');
        if (user.role === 'PARTICIPANT') {
          setLeadRole('STUDENT');
          setLeadInterest('Training course for me (student / professional)');
        }
      })
      .catch(() => {
        /* anonymous visitor */
      });
  }, []);

  const openPanel = (nextTab: AdvisorTab = 'CHAT') => {
    setIsOpen(true);
    setTab(nextTab);
    setShowBubble(false);
    if (nextTab === 'EXPERT') prefillLead();
  };

  const rememberQuestion = (question: string) => {
    recentQuestionsRef.current = [...recentQuestionsRef.current, question].slice(-4);
  };

  const pushAnswer = (message: ChatMessage) => {
    setMessages((prev) => [...prev, message]);
    setAnsweredCount((count) => count + 1);
  };

  const askFaq = (faq: FoodSafetyFaq) => {
    if (isLoadingRef.current) return;
    setTab('CHAT');
    rememberQuestion(faq.question);
    setLeadInterest(faq.interest);
    setMessages((prev) => [...prev, { id: `user-${Date.now()}`, sender: 'user', text: faq.question, timestamp: nowTime() }]);
    setIsLoading(true);
    isLoadingRef.current = true;
    window.setTimeout(() => {
      pushAnswer({
        id: `advisor-${Date.now()}`,
        sender: 'advisor',
        text: faq.answer,
        timestamp: nowTime(),
        topic: faq.question,
        link: faq.link
      });
      setIsLoading(false);
      isLoadingRef.current = false;
    }, 450);
  };

  const handleSendQuery = async (queryText?: string) => {
    const text = (queryText ?? inputQuery).trim();
    if (!text || isLoadingRef.current) return;

    setTab('CHAT');
    rememberQuestion(text);
    setMessages((prev) => [...prev, { id: `user-${Date.now()}`, sender: 'user', text, timestamp: nowTime() }]);
    if (queryText === undefined) setInputQuery('');
    setIsLoading(true);
    isLoadingRef.current = true;

    let answer = '';
    try {
      const response = await fetch(getApiUrl('/api/ai/query'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: text,
          conversationId,
          visitorName: leadName.trim() || 'Visitor',
          intent: 'question'
        })
      });
      if (response.ok) {
        const data = await response.json();
        answer = data.answer || '';
      }
    } catch {
      answer = '';
    }

    pushAnswer({
      id: `advisor-${Date.now()}`,
      sender: 'advisor',
      text:
        answer ||
        `I couldn't reach the assistant service just now. You can browse the **FAQs** tab, or ask an ESSOR expert to call you back — it's free.`,
      timestamp: nowTime(),
      topic: text
    });
    setIsLoading(false);
    isLoadingRef.current = false;
  };

  const handleSendQueryRef = useRef(handleSendQuery);
  handleSendQueryRef.current = handleSendQuery;

  // Opened from the search bar / search page with a question
  useEffect(() => {
    const onAskAi = (event: Event) => {
      const q = (event as CustomEvent<{ query?: string }>).detail?.query?.trim();
      setIsOpen(true);
      setTab('CHAT');
      setShowBubble(false);
      if (q) window.setTimeout(() => handleSendQueryRef.current(q), 60);
    };
    window.addEventListener('essor:ask-ai', onAskAi);
    return () => window.removeEventListener('essor:ask-ai', onAskAi);
  }, []);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text.replace(/\*\*|###\s?/g, '')).catch(() => undefined);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const handleReset = () => {
    setMessages([{ ...WELCOME, id: `welcome-${Date.now()}` }]);
    setAnsweredCount(0);
    setInlineLeadDismissed(false);
    recentQuestionsRef.current = [];
  };

  const submitLead = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = leadName.trim();
    const phone = leadPhone.trim();
    const email = leadEmail.trim();
    if (!name || !phone || !email) {
      setLeadError('Please enter your name, phone number and email.');
      return;
    }
    if (!/^[+\d][\d\s-]{7,16}$/.test(phone)) {
      setLeadError('Please enter a valid phone number.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setLeadError('Please enter a valid email address.');
      return;
    }

    setLeadStatus('SAVING');
    setLeadError('');
    const roleLabel = LEAD_ROLES.find((role) => role.id === leadRole)?.label || leadRole;
    const recent = recentQuestionsRef.current;
    const message = [
      `Lead from the ESSOR AI assistant.`,
      `Interest: ${leadInterest}.`,
      `Visitor type: ${roleLabel}.`,
      leadNote.trim() ? `Note: ${leadNote.trim()}` : '',
      recent.length ? `Questions asked: ${recent.join(' | ')}` : ''
    ]
      .filter(Boolean)
      .join(' ')
      .slice(0, 1800);

    try {
      const result = await BackendApiService.createEnquiry({
        name,
        email,
        phone,
        companyName: leadOrg.trim() || (leadRole === 'STUDENT' ? 'Individual learner' : 'Not specified'),
        category: leadRole === 'STUDENT' ? 'STUDENT_TRAINING' : 'BUSINESS',
        enquiryType: 'AI_ASSISTANT_LEAD',
        serviceTitle: leadInterest,
        preferredContactMethod: 'PHONE',
        message,
        sourcePage: '/ai-assistant',
        privacyAcknowledged: true
      });
      setLeadReference(result.referenceNumber || '');
      setLeadStatus('SAVED');
      setMessages((prev) => [
        ...prev,
        {
          id: `advisor-lead-${Date.now()}`,
          sender: 'advisor',
          text: `### Request received
Thank you, **${name}**. An ESSOR expert will call you on **${phone}** within one working day about **${leadInterest}**.${
            result.referenceNumber ? `\n\nYour reference: **${result.referenceNumber}**` : ''
          }`,
          timestamp: nowTime()
        }
      ]);
    } catch (error) {
      setLeadStatus('IDLE');
      setLeadError(
        error instanceof Error && error.message
          ? `${error.message}. You can also call or WhatsApp ${HELPLINE}.`
          : `We couldn't send your request. Please call or WhatsApp ${HELPLINE}.`
      );
    }
  };

  const goTo = (path: string) => {
    setIsOpen(false);
    onNavigate?.(path);
  };

  const showInlineLead = answeredCount >= 2 && leadStatus !== 'SAVED' && !inlineLeadDismissed && !isLoading;
  const popularFaqs = FOOD_SAFETY_FAQS.filter((faq) => POPULAR_FAQ_IDS.includes(faq.id));
  const visibleFaqs = FOOD_SAFETY_FAQS.filter((faq) => faq.category === faqCategory);

  const inputClass =
    'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0C5A91] focus:outline-none focus:ring-2 focus:ring-[#0C5A91]/20';

  return (
    <>
      {/* Launcher */}
      <div className="fixed bottom-4 right-3 z-40 flex flex-col items-end sm:bottom-5 sm:right-6">
        {showBubble && !isOpen && (
          <div className="relative mb-3 w-72 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-2xl shadow-[#012B53]/20 animate-in fade-in slide-in-from-bottom-3 duration-300">
            <button
              type="button"
              onClick={() => setShowBubble(false)}
              className="absolute right-2 top-2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              aria-label="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
            <div className="flex items-center gap-2.5">
              <AdvisorMark className="h-9 w-9 shrink-0" />
              <div>
                <p className="text-sm font-bold" style={{ color: '#012B53' }}>Food safety question?</p>
                <p className="text-xs" style={{ color: '#64748B' }}>Instant answers · free expert call</p>
              </div>
            </div>
            <div className="mt-3 flex flex-col gap-1.5">
              {popularFaqs.slice(0, 2).map((faq) => (
                <button
                  key={faq.id}
                  type="button"
                  onClick={() => {
                    openPanel('CHAT');
                    askFaq(faq);
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-semibold text-[#0C5A91] hover:border-[#0C5A91]/40 hover:bg-[#0C5A91]/5 cursor-pointer"
                >
                  {faq.question}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => openPanel('CHAT')}
          className="group flex items-center gap-2.5 rounded-2xl bg-[#012B53] p-1.5 shadow-xl shadow-[#012B53]/30 ring-1 ring-white/10 transition-all hover:-translate-y-0.5 hover:bg-[#0C5A91] active:scale-95 cursor-pointer sm:pr-4"
          aria-label="Open ESSOR AI assistant"
        >
          <span className="relative">
            <AdvisorMark className="h-11 w-11" />
            <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-[#012B53] bg-[#75B72B]" />
          </span>
          <span className="hidden text-left sm:block">
            <span className="block text-sm font-bold leading-tight" style={{ color: '#FFFFFF' }}>Ask ESSOR AI</span>
            <span className="block text-[11px] leading-tight" style={{ color: '#A4D65E' }}>Food safety answers</span>
          </span>
        </button>
      </div>

      {/* Panel */}
      {isOpen && (
        <aside
          role="dialog"
          aria-label="ESSOR AI assistant"
          className="fixed inset-x-0 bottom-0 z-50 flex h-[92dvh] flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl shadow-[#012B53]/30 animate-in fade-in slide-in-from-bottom-5 duration-300 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:h-[680px] sm:max-h-[90vh] sm:w-[440px] sm:rounded-3xl"
        >
          {/* Header */}
          <div className="shrink-0 bg-[#012B53] px-4 pb-3 pt-4" style={{ background: 'linear-gradient(135deg, #012B53 0%, #0C5A91 100%)' }}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <div className="rounded-2xl bg-white/10 p-1 ring-1 ring-white/20">
                  <AdvisorMark className="h-10 w-10" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-bold" style={{ color: '#FFFFFF' }}>ESSOR Compliance Assistant</p>
                  <p className="flex items-center gap-1.5 text-[11px]" style={{ color: '#CFE3F5' }}>
                    <span className="h-1.5 w-1.5 rounded-full bg-[#75B72B]" />
                    AI · FSSAI, HACCP, ISO &amp; training
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white cursor-pointer"
                  title="New conversation"
                  aria-label="New conversation"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white cursor-pointer"
                  title="Close"
                  aria-label="Close assistant"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-black/20 p-1 text-xs font-semibold">
              {([
                { id: 'CHAT', label: 'Chat', icon: <MessageCircle className="h-3.5 w-3.5" /> },
                { id: 'FAQ', label: 'FAQs', icon: <BookOpen className="h-3.5 w-3.5" /> },
                { id: 'EXPERT', label: 'Talk to expert', icon: <Headset className="h-3.5 w-3.5" /> }
              ] as Array<{ id: AdvisorTab; label: string; icon: React.ReactNode }>).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openPanel(item.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 transition-colors cursor-pointer ${
                    tab === item.id ? 'bg-white text-[#012B53] shadow-sm' : 'text-white/80 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* CHAT */}
          {tab === 'CHAT' && (
            <>
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-slate-50 p-4" data-lenis-prevent>
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                    {msg.sender === 'advisor' && <AdvisorMark className="mt-0.5 h-7 w-7 shrink-0" />}
                    <div className={`max-w-[85%] ${msg.sender === 'user' ? '' : 'space-y-1.5'}`}>
                      <div
                        className={`rounded-2xl px-3.5 py-3 ${
                          msg.sender === 'user'
                            ? 'rounded-tr-md bg-[#012B53]'
                            : 'rounded-tl-md border border-slate-200 bg-white shadow-sm'
                        }`}
                      >
                        {msg.sender === 'user' ? (
                          <p className="whitespace-pre-wrap text-sm" style={{ color: '#FFFFFF' }}>{msg.text}</p>
                        ) : (
                          <FormattedText raw={msg.text} />
                        )}
                        {msg.link && (
                          <button
                            type="button"
                            onClick={() => goTo(msg.link!.path)}
                            className="mt-2.5 inline-flex items-center gap-1 rounded-lg bg-[#75B72B]/15 px-2.5 py-1.5 text-xs font-bold text-[#2E6B1F] hover:bg-[#75B72B]/25 cursor-pointer"
                          >
                            {msg.link.label}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      {msg.sender === 'advisor' && !msg.id.startsWith('welcome') && !msg.id.startsWith('advisor-lead') && (
                        <div className="flex flex-wrap items-center gap-1.5 pl-1">
                          <ActionChip onClick={() => handleCopy(msg.id, msg.text)}>
                            {copiedId === msg.id ? <Check className="h-3 w-3 text-[#3E7D25]" /> : <Copy className="h-3 w-3" />}
                            {copiedId === msg.id ? 'Copied' : 'Copy'}
                          </ActionChip>
                          <ActionChip
                            href={`${WHATSAPP_URL}?text=${encodeURIComponent(`Hi ESSOR team, I have a question about: ${msg.topic || 'food safety compliance'}`)}`}
                          >
                            <MessageSquare className="h-3 w-3 text-[#25D366]" />
                            WhatsApp
                          </ActionChip>
                          <ActionChip onClick={() => openPanel('EXPERT')} strong>
                            <Phone className="h-3 w-3" />
                            Expert call
                          </ActionChip>
                        </div>
                      )}

                      {msg.id.startsWith('welcome') && messages.length === 1 && (
                        <div className="space-y-1.5 pt-1">
                          <p className="pl-1 text-[11px] font-bold uppercase tracking-wider" style={{ color: '#64748B' }}>Popular questions</p>
                          {popularFaqs.map((faq) => (
                            <button
                              key={faq.id}
                              type="button"
                              onClick={() => askFaq(faq)}
                              className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-[13px] font-semibold text-[#012B53] transition-colors hover:border-[#0C5A91]/40 hover:bg-[#0C5A91]/5 cursor-pointer"
                            >
                              <span>{faq.question}</span>
                              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#0C5A91]" />
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setTab('FAQ')}
                            className="pl-1 text-xs font-bold text-[#0C5A91] hover:underline cursor-pointer"
                          >
                            See all {FOOD_SAFETY_FAQS.length} FAQs →
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex items-center gap-2.5">
                    <AdvisorMark className="h-7 w-7 shrink-0" />
                    <div className="flex items-center gap-1 rounded-2xl rounded-tl-md border border-slate-200 bg-white px-4 py-3 shadow-sm">
                      <span className="h-2 w-2 animate-bounce rounded-full bg-[#0C5A91] [animation-delay:-0.3s]" />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-[#0C5A91] [animation-delay:-0.15s]" />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-[#75B72B]" />
                    </div>
                  </div>
                )}

                {showInlineLead && (
                  <div className="rounded-2xl border border-[#75B72B]/40 bg-white p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold" style={{ color: '#012B53' }}>Want this checked for your site?</p>
                        <p className="mt-0.5 text-xs" style={{ color: '#64748B' }}>
                          Leave your number and an ESSOR expert will call you. Free, no obligation.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setInlineLeadDismissed(true)}
                        className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                        aria-label="Dismiss"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <form onSubmit={submitLead} onFocus={prefillLead} className="mt-3 space-y-2">
                      <input className={inputClass} placeholder="Your name *" value={leadName} onChange={(e) => setLeadName(e.target.value)} autoComplete="name" />
                      <div className="grid grid-cols-2 gap-2">
                        <input className={inputClass} type="tel" placeholder="Phone *" value={leadPhone} onChange={(e) => setLeadPhone(e.target.value)} autoComplete="tel" />
                        <input className={inputClass} type="email" placeholder="Email *" value={leadEmail} onChange={(e) => setLeadEmail(e.target.value)} autoComplete="email" />
                      </div>
                      {leadError && <p className="text-xs font-semibold text-red-600">{leadError}</p>}
                      <button
                        type="submit"
                        disabled={leadStatus === 'SAVING'}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#75B72B] px-4 py-2.5 text-sm font-bold text-[#012B53] hover:bg-[#A4D65E] disabled:opacity-60 cursor-pointer"
                      >
                        {leadStatus === 'SAVING' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Phone className="h-4 w-4" />}
                        Request a free call
                      </button>
                    </form>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              <div className="shrink-0 border-t border-slate-200 bg-white p-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendQuery();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputQuery}
                    onChange={(e) => setInputQuery(e.target.value)}
                    placeholder="Ask about FSSAI, HACCP, hygiene…"
                    className="min-h-11 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0C5A91] focus:outline-none focus:ring-2 focus:ring-[#0C5A91]/20"
                  />
                  <button
                    type="submit"
                    disabled={!inputQuery.trim() || isLoading}
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#012B53] text-white hover:bg-[#0C5A91] disabled:opacity-40 cursor-pointer"
                    aria-label="Send"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
                <p className="mt-2 px-1 text-[10.5px]" style={{ color: '#94A3B8' }}>
                  AI answers are general guidance. For decisions on your site, talk to an ESSOR expert.
                </p>
              </div>
            </>
          )}

          {/* FAQ */}
          {tab === 'FAQ' && (
            <div className="flex min-h-0 flex-1 flex-col bg-slate-50">
              <div className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-slate-200 bg-white px-3 py-2.5">
                {FAQ_CATEGORIES.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => {
                      setFaqCategory(category.id);
                      setOpenFaqId(null);
                    }}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      faqCategory === category.id
                        ? 'bg-[#012B53] text-white'
                        : 'border border-slate-200 bg-white text-slate-600 hover:border-[#0C5A91]/40'
                    }`}
                  >
                    {category.label}
                  </button>
                ))}
              </div>
              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-3" data-lenis-prevent>
                {visibleFaqs.map((faq) => {
                  const open = openFaqId === faq.id;
                  return (
                    <div key={faq.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                      <button
                        type="button"
                        onClick={() => setOpenFaqId(open ? null : faq.id)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer"
                        aria-expanded={open}
                      >
                        <span className="text-[13px] font-bold" style={{ color: '#012B53' }}>{faq.question}</span>
                        <ChevronDown className={`h-4 w-4 shrink-0 text-[#0C5A91] transition-transform ${open ? 'rotate-180' : ''}`} />
                      </button>
                      {open && (
                        <div className="border-t border-slate-100 px-4 pb-4 pt-3">
                          <FormattedText raw={faq.answer} />
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setLeadInterest(faq.interest);
                                openPanel('EXPERT');
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#012B53] px-3 py-2 text-xs font-bold text-white hover:bg-[#0C5A91] cursor-pointer"
                            >
                              <Headset className="h-3.5 w-3.5" />
                              Get expert help
                            </button>
                            {faq.link && (
                              <button
                                type="button"
                                onClick={() => goTo(faq.link!.path)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-[#0C5A91] hover:bg-slate-50 cursor-pointer"
                              >
                                {faq.link.label}
                                <ArrowRight className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setTab('CHAT');
                    window.setTimeout(() => inputRef.current?.focus(), 50);
                  }}
                  className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#0C5A91]/40 px-3 py-3 text-xs font-bold text-[#0C5A91] hover:bg-white cursor-pointer"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Didn't find it? Ask the assistant
                </button>
              </div>
            </div>
          )}

          {/* EXPERT (lead capture) */}
          {tab === 'EXPERT' && (
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-slate-50 p-4" data-lenis-prevent>
              {leadStatus === 'SAVED' ? (
                <div className="rounded-2xl border border-[#75B72B]/40 bg-white p-6 text-center">
                  <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#75B72B]/15">
                    <CheckCircle2 className="h-8 w-8 text-[#3E7D25]" />
                  </div>
                  <p className="mt-3 text-lg font-bold" style={{ color: '#012B53' }}>Thank you, {leadName.split(' ')[0]}!</p>
                  <p className="mt-1 text-sm" style={{ color: '#475569' }}>
                    An ESSOR expert will call you on <strong>{leadPhone}</strong> within one working day.
                  </p>
                  {leadReference && (
                    <p className="mt-3 inline-block rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-xs" style={{ color: '#012B53' }}>
                      Reference: {leadReference}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => setTab('CHAT')}
                    className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#012B53] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0C5A91] cursor-pointer"
                  >
                    Back to chat
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-start gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#75B72B]/15">
                      <ShieldCheck className="h-5 w-5 text-[#3E7D25]" />
                    </div>
                    <div>
                      <p className="text-sm font-bold" style={{ color: '#012B53' }}>Free call with a food safety expert</p>
                      <p className="mt-0.5 text-xs leading-relaxed" style={{ color: '#64748B' }}>
                        Audits, FSSAI, HACCP or training — tell us what you need and we'll call you within one working day.
                      </p>
                    </div>
                  </div>

                  <form onSubmit={submitLead} className="mt-3 space-y-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
                    <div>
                      <p className="mb-1.5 text-xs font-bold" style={{ color: '#334155' }}>I am a</p>
                      <div className="grid grid-cols-3 gap-1.5">
                        {LEAD_ROLES.map((role) => (
                          <button
                            key={role.id}
                            type="button"
                            onClick={() => {
                              setLeadRole(role.id);
                              if (role.id === 'STUDENT') setLeadInterest('Training course for me (student / professional)');
                            }}
                            className={`rounded-xl border px-2 py-2 text-xs font-bold transition-colors cursor-pointer ${
                              leadRole === role.id
                                ? 'border-[#012B53] bg-[#012B53] text-white'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-[#0C5A91]/40'
                            }`}
                          >
                            {role.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <LeadField label="Full name *">
                      <input className={inputClass} value={leadName} onChange={(e) => setLeadName(e.target.value)} placeholder="e.g. Rajesh Sharma" autoComplete="name" />
                    </LeadField>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <LeadField label="Phone *">
                        <input className={inputClass} type="tel" value={leadPhone} onChange={(e) => setLeadPhone(e.target.value)} placeholder="+91 98765 43210" autoComplete="tel" />
                      </LeadField>
                      <LeadField label="Email *">
                        <input className={inputClass} type="email" value={leadEmail} onChange={(e) => setLeadEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
                      </LeadField>
                    </div>
                    <LeadField label={leadRole === 'STUDENT' ? 'College / organisation' : 'Company / food unit'}>
                      <input
                        className={inputClass}
                        value={leadOrg}
                        onChange={(e) => setLeadOrg(e.target.value)}
                        placeholder={leadRole === 'STUDENT' ? 'e.g. GB Pant University' : 'e.g. Himalayan Dairy Foods'}
                        autoComplete="organization"
                      />
                    </LeadField>
                    <LeadField label="I need help with">
                      <select className={`${inputClass} cursor-pointer`} value={leadInterest} onChange={(e) => setLeadInterest(e.target.value as LeadInterest)}>
                        {LEAD_INTERESTS.map((interest) => (
                          <option key={interest} value={interest}>
                            {interest}
                          </option>
                        ))}
                      </select>
                    </LeadField>
                    <LeadField label="Anything else? (optional)">
                      <textarea
                        className={`${inputClass} min-h-[72px] resize-none`}
                        value={leadNote}
                        onChange={(e) => setLeadNote(e.target.value)}
                        placeholder="e.g. Dairy plant, BRCGS audit due in March"
                        maxLength={500}
                      />
                    </LeadField>

                    {leadError && <p className="text-xs font-semibold text-red-600">{leadError}</p>}

                    <button
                      type="submit"
                      disabled={leadStatus === 'SAVING'}
                      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#012B53] px-4 text-sm font-bold text-white hover:bg-[#0C5A91] disabled:opacity-60 cursor-pointer"
                    >
                      {leadStatus === 'SAVING' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      {leadStatus === 'SAVING' ? 'Sending…' : 'Request my free call'}
                    </button>
                    <p className="text-center text-[10.5px]" style={{ color: '#94A3B8' }}>
                      We use your details only to contact you about this request.
                    </p>
                  </form>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <a
                      href={`${WHATSAPP_URL}?text=${encodeURIComponent('Hi ESSOR team, I would like to talk to a food safety expert.')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366] px-3 py-2.5 text-xs font-bold text-white"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                    <a
                      href="mailto:business@essorcompliance.com"
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-[#012B53]"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Email us
                    </a>
                  </div>
                </>
              )}
            </div>
          )}
        </aside>
      )}
    </>
  );
};

const LeadField: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <label className="block">
    <span className="mb-1 block text-xs font-bold" style={{ color: '#334155' }}>{label}</span>
    {children}
  </label>
);

const ActionChip: React.FC<{ children: React.ReactNode; onClick?: () => void; href?: string; strong?: boolean }> = ({
  children,
  onClick,
  href,
  strong
}) => {
  const className = `inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
    strong
      ? 'border-[#012B53]/20 bg-[#012B53]/5 text-[#012B53] hover:bg-[#012B53]/10'
      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
  }`;
  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" onClick={onClick} className={className}>
      {children}
    </button>
  );
};

/** Renders the assistant's markdown-lite: ### headings, **bold**, bullets and numbered lists. */
const FormattedText: React.FC<{ raw: string }> = ({ raw }) => {
  const inline = (text: string) =>
    text.split(/(\*\*.*?\*\*)/g).map((part, index) =>
      part.startsWith('**') && part.endsWith('**') ? (
        <strong key={index} className="font-bold" style={{ color: '#012B53' }}>
          {part.slice(2, -2)}
        </strong>
      ) : (
        <React.Fragment key={index}>{part}</React.Fragment>
      )
    );

  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed" style={{ color: '#334155' }}>
      {raw.split('\n').map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={index} className="h-1" />;
        if (trimmed.startsWith('###')) {
          return (
            <p key={index} className="pb-0.5 text-sm font-bold" style={{ color: '#012B53' }}>
              {trimmed.replace(/^###\s*/, '')}
            </p>
          );
        }
        if (/^[•\-*]\s/.test(trimmed)) {
          return (
            <div key={index} className="flex items-start gap-2 pl-0.5">
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#75B72B]" />
              <span className="flex-1">{inline(trimmed.replace(/^[•\-*]\s*/, ''))}</span>
            </div>
          );
        }
        const numbered = trimmed.match(/^(\d+)\.\s*(.*)/);
        if (numbered) {
          return (
            <div key={index} className="flex items-start gap-2 pl-0.5">
              <span className="mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-[#0C5A91]/10 text-[10px] font-bold text-[#0C5A91]">
                {numbered[1]}
              </span>
              <span className="flex-1">{inline(numbered[2])}</span>
            </div>
          );
        }
        return (
          <p key={index} style={{ color: '#334155' }}>
            {inline(trimmed)}
          </p>
        );
      })}
    </div>
  );
};

export default FoodSafetyAiAdvisor;
