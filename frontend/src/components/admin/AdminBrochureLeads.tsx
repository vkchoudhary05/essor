import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Download, FileSpreadsheet, Mail, Phone, RefreshCw, Search, ExternalLink, CheckCircle2, Clock } from 'lucide-react';
import { Enquiry } from '../../types';
import {
  isBrochureLead,
  brochureSource,
  brochureOpenedAt,
  brochureRepeatCount,
  brochurePhone,
  brochureCompany,
  brochureIsStudent,
} from '../../utils/brochureLeads';

interface AdminBrochureLeadsProps {
  enquiries: Enquiry[];
  onRefresh: () => Promise<void> | void;
  /** Opens the lead in Enquiries (status, notes, assign). */
  onOpenEnquiry: (id: string) => void;
}

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const csvCell = (v: string) => {
  // Leading = + - @ would run as a formula in Excel.
  const safe = /^[=+\-@]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
};

export const AdminBrochureLeads: React.FC<AdminBrochureLeadsProps> = ({ enquiries, onRefresh, onOpenEnquiry }) => {
  const [search, setSearch] = useState('');
  const [range, setRange] = useState<'ALL' | 'TODAY' | 'WEEK' | 'MONTH'>('ALL');
  const [refreshing, setRefreshing] = useState(false);
  const refreshedOnOpen = useRef(false);

  const refresh = async () => {
    setRefreshing(true);
    try { await onRefresh(); } finally { setRefreshing(false); }
  };

  useEffect(() => {
    if (refreshedOnOpen.current) return;
    refreshedOnOpen.current = true;
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const leads = useMemo(
    () => enquiries.filter(isBrochureLead).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [enquiries]
  );

  const startOf = (r: typeof range) => {
    const now = new Date();
    if (r === 'TODAY') return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    if (r === 'WEEK') return now.getTime() - 7 * 86_400_000;
    if (r === 'MONTH') return now.getTime() - 30 * 86_400_000;
    return 0;
  };

  const stats = useMemo(() => {
    const today = startOf('TODAY');
    const week = startOf('WEEK');
    return {
      total: leads.length,
      today: leads.filter((l) => new Date(l.createdAt).getTime() >= today).length,
      week: leads.filter((l) => new Date(l.createdAt).getTime() >= week).length,
      opened: leads.filter((l) => brochureOpenedAt(l)).length,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leads]);

  const shown = useMemo(() => {
    const from = startOf(range);
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (new Date(l.createdAt).getTime() < from) return false;
      if (!q) return true;
      return [l.name, l.email, brochurePhone(l), brochureCompany(l), l.referenceNumber].some((v) => v.toLowerCase().includes(q));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leads, range, search]);

  const exportCsv = () => {
    const header = ['Date', 'Name', 'Email', 'Phone', 'Type', 'Company / College', 'Asked from', 'PDF opened', 'Asked again', 'Status', 'Reference'];
    const rows = shown.map((l) => [
      fmt(l.createdAt),
      l.name,
      l.email,
      brochurePhone(l),
      brochureIsStudent(l) ? 'Student' : 'Business',
      brochureCompany(l),
      brochureSource(l),
      brochureOpenedAt(l) ? fmt(brochureOpenedAt(l)!) : 'No',
      String(brochureRepeatCount(l)),
      l.status,
      l.referenceNumber,
    ]);
    const csv = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `brochure-downloads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const statCard = (label: string, value: number, hint: string) => (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
      <div className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">{label}</div>
      <div className="mt-1 text-2xl font-black text-[#012B53]">{value}</div>
      <div className="text-[11px] text-neutral-400">{hint}</div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-[#142B3A]">
            <BookOpen className="h-6 w-6 text-emerald-600" /> Brochure Downloads
          </h1>
          <p className="mt-0.5 text-xs text-neutral-500">
            Everyone who asked for the company brochure on the website. The brochure is emailed to them; follow up while they are interested.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={refresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-bold text-[#012B53] hover:bg-neutral-50 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button
            onClick={exportCsv}
            disabled={!shown.length}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#012B53] px-3 py-2 text-xs font-bold text-white hover:bg-[#0C5A91] disabled:opacity-50 cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {statCard('Total', stats.total, 'all time')}
        {statCard('Today', stats.today, 'since midnight')}
        {statCard('Last 7 days', stats.week, 'new requests')}
        {statCard('Opened the PDF', stats.opened, stats.total ? `${Math.round((stats.opened / stats.total) * 100)}% of requests` : 'clicked the email link')}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, company or college"
            className="w-full rounded-xl border border-neutral-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-400"
          />
        </div>
        <div className="flex gap-1 rounded-xl border border-neutral-200 bg-white p-1">
          {([['ALL', 'All'], ['TODAY', 'Today'], ['WEEK', '7 days'], ['MONTH', '30 days']] as const).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setRange(id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${range === id ? 'bg-[#012B53] text-white' : 'text-neutral-600 hover:bg-neutral-50'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center text-sm text-neutral-500">
          {leads.length === 0 ? 'No brochure requests yet. They appear here as soon as someone asks on the home page.' : 'No requests match this search.'}
        </div>
      ) : (
        <div className="space-y-2">
          {shown.map((l) => {
            const opened = brochureOpenedAt(l);
            const repeats = brochureRepeatCount(l);
            const phone = brochurePhone(l);
            const company = brochureCompany(l);
            return (
              <div key={l.id} className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#012B53]">{l.name}</span>
                    {company && <span className="text-xs text-neutral-500">· {brochureIsStudent(l) ? 'College: ' : ''}{company}</span>}
                    {brochureIsStudent(l)
                      ? <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-800">Student</span>
                      : <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">Business</span>}
                    {l.status === 'NEW' && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">NEW</span>}
                    <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-800">{brochureSource(l)}</span>
                    {repeats > 0 && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">Asked again ×{repeats}</span>}
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-600">
                    <a href={`mailto:${l.email}`} className="inline-flex items-center gap-1 hover:text-[#0C5A91] break-all"><Mail className="h-3.5 w-3.5" />{l.email}</a>
                    {phone && <a href={`tel:${phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1 hover:text-[#0C5A91]"><Phone className="h-3.5 w-3.5" />{phone}</a>}
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-neutral-500">
                    <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />Asked {fmt(l.createdAt)}</span>
                    {opened
                      ? <span className="inline-flex items-center gap-1 font-semibold text-emerald-700"><CheckCircle2 className="h-3 w-3" />Opened the PDF {fmt(opened)}</span>
                      : <span className="inline-flex items-center gap-1"><Download className="h-3 w-3" />PDF not opened yet</span>}
                    <span>{l.referenceNumber}</span>
                  </div>
                </div>
                <button
                  onClick={() => onOpenEnquiry(l.id)}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#012B53]/20 px-3 py-2 text-xs font-bold text-[#012B53] hover:bg-emerald-50 cursor-pointer"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Open lead
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
