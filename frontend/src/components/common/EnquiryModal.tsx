import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ShieldCheck, ClipboardCheck, PhoneCall, Sparkles, Clock3, Lock } from 'lucide-react';
import { BackendApiService } from '../../services/api';
import { ServiceItem } from '../../types';
import { getLenis } from '../../hooks/useSmoothScroll';
import { GuidedEnquiryForm } from './GuidedEnquiryForm';

interface EnquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedService?: string;
  sourcePage?: string;
}

export const EnquiryModal: React.FC<EnquiryModalProps> = ({
  isOpen,
  onClose,
  preselectedService,
  sourcePage = '/'
}) => {
  const [services, setServices] = useState<ServiceItem[]>([]);
  // Visible part of the screen on phones (the on-screen keyboard shrinks it).
  const [viewport, setViewport] = useState<{ height: number; top: number } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setViewport({ height: Math.round(vv.height), top: Math.round(vv.offsetTop) });
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      void BackendApiService.getServices()
        .then((loadedServices) => {
          setServices(loadedServices);
          if (preselectedService) {
            const match = loadedServices.find((service) => service.id === preselectedService || service.slug === preselectedService);
          }
        })
        .catch(() => setServices([]));
    }
  }, [isOpen, preselectedService]);

  // The site-wide smooth scroll must pause while this modal owns scrolling.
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

    return () => {
      document.documentElement.style.overflow = previousHtmlOverflow;
      document.body.style.overflow = previousBody.overflow;
      document.body.style.position = previousBody.position;
      document.body.style.top = previousBody.top;
      document.body.style.width = previousBody.width;
      window.scrollTo(0, scrollY);
      getLenis()?.start();
    };
  }, [isOpen]);

  if (!isOpen) return null;


  const nextSteps = [
    { Icon: ClipboardCheck, title: 'Share your context', text: 'Plant, products and the standard you are working towards.' },
    { Icon: ShieldCheck, title: 'Get a clear plan', text: 'A lead auditor reviews it and suggests the next steps.' },
    { Icon: PhoneCall, title: 'Talk to an expert', text: 'A free first call at a time that suits you.' }
  ];

  // Rendered into <body>; on phones it is a bottom sheet sized to the visible screen.
  // data-lenis-prevent lets touch scrolling through while the site smooth scroll is paused.
  return createPortal(
    <div
      className="fixed inset-x-0 top-0 z-50 flex h-[100dvh] items-end justify-center bg-[#011627]/80 backdrop-blur-sm overflow-hidden animate-in fade-in duration-200 sm:items-center sm:p-4"
      style={viewport ? { height: viewport.height, transform: `translateY(${viewport.top}px)` } : undefined}
      onClick={onClose}
      data-lenis-prevent
    >
      <div
        className="relative bg-white w-full max-w-4xl h-[92%] sm:h-auto sm:max-h-[90%] rounded-t-3xl sm:rounded-3xl shadow-2xl flex overflow-hidden text-neutral-900"
        data-lenis-prevent
        role="dialog"
        aria-modal="true"
        aria-labelledby="enquiry-modal-title"
        onClick={e => e.stopPropagation()}
      >
        {/* Brand panel (tablet and up). Inline colours keep the text readable on the dark gradient. */}
        <aside
          className="hidden md:flex md:w-[38%] shrink-0 flex-col justify-between p-7 lg:p-8"
          style={{ background: 'linear-gradient(160deg, #012542 0%, #012B53 45%, #0C5A91 80%, #2E6B1F 100%)', color: '#FFFFFF' }}
        >
          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider"
              style={{ background: 'rgba(255,255,255,0.12)', color: '#D9F99D' }}
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" /> Free first consultation
            </span>
            <h3 className="mt-4 text-2xl font-extrabold leading-tight" style={{ color: '#FFFFFF' }}>
              Let's plan your next audit, together
            </h3>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: '#DCEBF7' }}>
              Tell us a little about your facility. A certified lead auditor will reply with a clear next-step plan.
            </p>

            <ol className="mt-7 space-y-5">
              {nextSteps.map(({ Icon, title, text }, i) => (
                <li key={title} className="flex gap-3">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                    style={{ background: 'rgba(255,255,255,0.12)', color: '#B7E56F' }}
                  >
                    <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold" style={{ color: '#FFFFFF' }}>{i + 1}. {title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed" style={{ color: '#C7DCEC' }}>{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-8 space-y-2.5 text-xs" style={{ color: '#DCEBF7' }}>
            <p className="flex items-center gap-2" style={{ color: '#DCEBF7' }}>
              <Clock3 className="w-4 h-4 shrink-0" style={{ color: '#B7E56F' }} aria-hidden="true" />
              Reply within one working day
            </p>
            <p className="flex items-center gap-2" style={{ color: '#DCEBF7' }}>
              <Lock className="w-4 h-4 shrink-0" style={{ color: '#B7E56F' }} aria-hidden="true" />
              Your details stay confidential
            </p>
          </div>
        </aside>

        <div className="flex-1 min-w-0 flex flex-col">
          {/* Header */}
          <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-neutral-300 sm:hidden" aria-hidden="true" />
          <div className="shrink-0 flex items-start justify-between gap-3 px-5 pt-2 sm:px-7 sm:pt-6">
            <div className="min-w-0">
              <h3 id="enquiry-modal-title" className="text-base sm:text-lg font-extrabold text-[#012B53] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#3E7D25] shrink-0" aria-hidden="true" />
                Free consultation
              </h3>
              <p className="mt-1 text-[13px] leading-snug text-neutral-600">
                2 quick steps · we reply within one working day
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 flex h-11 w-11 items-center justify-center -mr-2 -mt-1 rounded-xl text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors cursor-pointer"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <GuidedEnquiryForm
            services={services}
            sourcePage={sourcePage}
            preselectedService={preselectedService}
            onCancel={onClose}
            successActionLabel="Back to website"
            onSuccessAction={onClose}
            inSheet
          />
        </div>
      </div>
    </div>,
    document.body
  );
};
