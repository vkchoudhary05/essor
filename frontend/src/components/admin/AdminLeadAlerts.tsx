import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, X, Mail, ArrowRight } from 'lucide-react';
import { Enquiry } from '../../types';
import { isBrochureLead, brochureSource, brochureCompany, brochureIsStudent } from '../../utils/brochureLeads';

/**
 * Pop-up in the admin panel when someone asks for the company brochure.
 * - While the panel is open: one card per new request (App.tsx re-reads enquiries every 30 s).
 * - On opening the panel: one summary card for requests that came in since the last visit.
 * "Last seen" is kept per browser, so each request pops up once.
 */
const SEEN_KEY = 'essor-admin-brochure-seen-at';
const MAX_CARDS = 3;

type Alert =
  | { kind: 'lead'; id: string; lead: Enquiry }
  | { kind: 'summary'; id: string; count: number };

interface Props {
  enquiries: Enquiry[];
  /** False until the first enquiry list has loaded, so old leads are not mistaken for new ones. */
  loaded: boolean;
  onViewAll: () => void;
  onOpenLead: (id: string) => void;
}

const readSeen = () => {
  try { return localStorage.getItem(SEEN_KEY); } catch { return null; }
};
const writeSeen = (iso: string) => {
  try { localStorage.setItem(SEEN_KEY, iso); } catch { /* private mode */ }
};

export const AdminLeadAlerts: React.FC<Props> = ({ enquiries, loaded, onViewAll, onOpenLead }) => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const known = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!loaded) return;
    const leads = enquiries.filter(isBrochureLead);
    const newest = leads.reduce((max, l) => (l.createdAt > max ? l.createdAt : max), '');

    if (known.current === null) {
      // First list after opening the panel.
      known.current = new Set(leads.map((l) => l.id));
      const seenAt = readSeen();
      if (seenAt) {
        const missed = leads.filter((l) => l.createdAt > seenAt);
        if (missed.length === 1) setAlerts([{ kind: 'lead', id: missed[0].id, lead: missed[0] }]);
        else if (missed.length > 1) setAlerts([{ kind: 'summary', id: 'summary', count: missed.length }]);
      }
      writeSeen(newest || new Date().toISOString());
      return;
    }

    const fresh = leads.filter((l) => !known.current!.has(l.id));
    if (!fresh.length) return;
    fresh.forEach((l) => known.current!.add(l.id));
    if (newest) writeSeen(newest);
    setAlerts((current) => [
      ...fresh.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((lead) => ({ kind: 'lead' as const, id: lead.id, lead })),
      ...current,
    ]);
  }, [enquiries, loaded]);

  // Show it in the browser tab too, for when the panel is in the background.
  useEffect(() => {
    if (!alerts.length) return;
    const original = document.title;
    const count = alerts.reduce((n, a) => n + (a.kind === 'summary' ? a.count : 1), 0);
    document.title = `(${count}) New brochure request · ESSOR Admin`;
    return () => { document.title = original; };
  }, [alerts]);

  if (!alerts.length) return null;
  const dismiss = (id: string) => setAlerts((a) => a.filter((x) => x.id !== id));
  const visible = alerts.slice(0, MAX_CARDS);
  const hidden = alerts.length - visible.length;

  return (
    <div
      className="fixed bottom-4 right-4 left-4 z-[60] flex flex-col items-end gap-2 sm:left-auto sm:w-[360px]"
      role="status"
      aria-live="polite"
    >
      <style>{`
        @keyframes essor-alert-in{from{opacity:0;transform:translateY(16px) scale(.97)}to{opacity:1;transform:none}}
        .essor-alert{animation:essor-alert-in .35s cubic-bezier(.2,.8,.2,1)}
        @media (prefers-reduced-motion:reduce){.essor-alert{animation:none}}
      `}</style>
      {visible.map((a) => (
        <div key={a.id} className="essor-alert w-full overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-2xl shadow-emerald-950/20">
          <div className="h-1 bg-gradient-to-r from-emerald-500 to-[#0C5A91]" />
          <div className="flex gap-3 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100">
              <BookOpen className="h-5 w-5 text-emerald-700" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="text-[11px] font-black uppercase tracking-wide text-emerald-700">
                  {a.kind === 'summary' ? 'Since your last visit' : 'New brochure request'}
                </div>
                <button onClick={() => dismiss(a.id)} aria-label="Close" className="-mr-1 -mt-1 rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </div>
              {a.kind === 'summary' ? (
                <p className="mt-0.5 text-sm font-bold text-[#012B53]">{a.count} people asked for the company brochure</p>
              ) : (
                <>
                  <p className="mt-0.5 truncate text-sm font-bold text-[#012B53]">
                    {a.lead.name}{brochureCompany(a.lead) ? ` · ${brochureCompany(a.lead)}` : ''}
                  </p>
                  <p className="flex items-center gap-1 truncate text-xs text-neutral-600"><Mail className="h-3 w-3 shrink-0" />{a.lead.email}</p>
                  <p className="text-[11px] text-neutral-400">
                    {brochureIsStudent(a.lead) ? 'Student' : 'Business'} · {brochureSource(a.lead)} · {new Date(a.lead.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </>
              )}
              <div className="mt-2 flex gap-2">
                <button
                  onClick={() => { dismiss(a.id); onViewAll(); }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#012B53] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0C5A91] cursor-pointer"
                >
                  View brochure list <ArrowRight className="h-3 w-3" />
                </button>
                {a.kind === 'lead' && (
                  <button
                    onClick={() => { dismiss(a.id); onOpenLead(a.lead.id); }}
                    className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-bold text-[#012B53] hover:bg-neutral-50 cursor-pointer"
                  >
                    Open lead
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}
      {hidden > 0 && (
        <button onClick={() => setAlerts([])} className="rounded-full bg-[#012B53] px-3 py-1 text-[11px] font-bold text-white shadow cursor-pointer">
          +{hidden} more · Close all
        </button>
      )}
    </div>
  );
};
