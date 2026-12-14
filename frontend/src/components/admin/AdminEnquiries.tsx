import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  CheckCircle,
  X,
  FileSpreadsheet,
  Mail,
  Send,
  RefreshCw,
  AlertTriangle
} from 'lucide-react';
import { Enquiry, EnquiryStatus, AdminUser, EmailLogEntry } from '../../types';
import { BackendApiService } from '../../services/api';

interface AdminEnquiriesProps {
  enquiries: Enquiry[];
  currentUser: AdminUser;
  onRefresh: () => void;
  selectedEnquiryId?: string;
}

export const AdminEnquiries: React.FC<AdminEnquiriesProps> = ({
  enquiries,
  onRefresh,
  selectedEnquiryId
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'BUSINESS' | 'STUDENT_TRAINING'>('ALL');
  const [activeEnquiry, setActiveEnquiry] = useState<Enquiry | null>(null);
  const [showEmailLogs, setShowEmailLogs] = useState(false);
  const [emailLogs, setEmailLogs] = useState<EmailLogEntry[]>([]);
  const [smtpStatus, setSmtpStatus] = useState<{ configured: boolean; host: string | null; port: number } | null>(null);
  const [retryingEmailId, setRetryingEmailId] = useState<string | null>(null);
  const [retryingAll, setRetryingAll] = useState(false);

  const [noteText, setNoteText] = useState('');
  const [statusReason, setStatusReason] = useState('');
  const [assigneeEmail, setAssigneeEmail] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const refreshedOnOpen = useRef(false);

  useEffect(() => {
    if (refreshedOnOpen.current) return;
    refreshedOnOpen.current = true;
    onRefresh();
    BackendApiService.getEmailLogs()
      .then(setEmailLogs)
      .catch(() => setEmailLogs([]));
    BackendApiService.getSmtpStatus()
      .then(setSmtpStatus)
      .catch(() => setSmtpStatus(null));
  }, [onRefresh]);

  useEffect(() => {
    if (selectedEnquiryId) {
      const found = enquiries.find(e => e.id === selectedEnquiryId);
      if (found) setActiveEnquiry(found);
    }
  }, [selectedEnquiryId, enquiries]);

  const filteredEnquiries = useMemo(() => {
    return enquiries.filter(e => {
      const matchesSearch =
        e.referenceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (e.serviceTitle && e.serviceTitle.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesStatus = statusFilter === 'ALL' || e.status === statusFilter;
      const eqCategory = e.category || 'BUSINESS';
      const matchesCategory = categoryFilter === 'ALL' || eqCategory === categoryFilter;
      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [enquiries, searchTerm, statusFilter, categoryFilter]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleStatusChange = async (newStatus: EnquiryStatus) => {
    if (!activeEnquiry) return;
    try {
      const updated = await BackendApiService.updateEnquiryStatus(
        activeEnquiry.id,
        newStatus,
        undefined,
        statusReason || undefined
      );
      setActiveEnquiry({ ...updated });
      setStatusReason('');
      onRefresh();
      showToast(`Status updated to ${newStatus}`);
    } catch (e: any) {
      showToast(e?.message || 'Failed to update status');
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEnquiry || !noteText.trim()) return;
    try {
      const updated = await BackendApiService.addEnquiryNote(activeEnquiry.id, noteText.trim());
      setActiveEnquiry({ ...updated });
      setNoteText('');
      onRefresh();
      showToast('Internal note recorded in audit log');
    } catch (e: any) {
      showToast(e?.message || 'Failed to add note');
    }
  };

  const handleAssign = async () => {
    if (!activeEnquiry || !assigneeEmail.trim()) return;
    try {
      const updated = await BackendApiService.assignEnquiry(activeEnquiry.id, assigneeEmail.trim());
      setActiveEnquiry({ ...updated });
      setAssigneeEmail('');
      onRefresh();
      showToast(`Assigned to ${assigneeEmail}`);
    } catch (e: any) {
      showToast(e?.message || 'Failed to assign enquiry');
    }
  };

  const handleExportCSV = async () => {
    try {
      await BackendApiService.exportEnquiriesCsv();
      showToast('Enquiry records exported to CSV');
    } catch (e: any) {
      showToast(e?.message || 'Failed to export CSV');
    }
  };

  const refreshEmailLogs = async () => {
    const nextOpen = !showEmailLogs;
    setShowEmailLogs(nextOpen);
    if (nextOpen) {
      try {
        const [logs, status] = await Promise.all([
          BackendApiService.getEmailLogs(),
          BackendApiService.getSmtpStatus().catch(() => null)
        ]);
        setEmailLogs(logs);
        if (status) setSmtpStatus(status);
      } catch {
        setEmailLogs([]);
      }
    }
  };

  const handleRetryEmail = async (id: string) => {
    setRetryingEmailId(id);
    try {
      const updated = await BackendApiService.retryEmailLog(id);
      setEmailLogs((prev) => prev.map((l) => (l.id === id ? updated : l)));
      onRefresh();
      showToast(`Email sent to ${updated.toAddress}`);
    } catch (e: any) {
      const logs = await BackendApiService.getEmailLogs().catch(() => null);
      if (logs) setEmailLogs(logs);
      showToast(e?.message || 'Unable to send queued email');
    } finally {
      setRetryingEmailId(null);
    }
  };

  const handleRetryAllQueued = async () => {
    setRetryingAll(true);
    try {
      const res = await BackendApiService.retryQueuedEmails();
      const logs = await BackendApiService.getEmailLogs();
      setEmailLogs(logs);
      onRefresh();
      showToast(`Attempted ${res.attempted}: ${res.sent} sent, ${res.failed} failed`);
    } catch (e: any) {
      showToast(e?.message || 'Unable to resend queued emails');
    } finally {
      setRetryingAll(false);
    }
  };

  const queuedOrFailedCount = emailLogs.filter(
    (l) => l.status === 'QUEUED_NO_SMTP' || l.status === 'FAILED'
  ).length;

  const statusOptions: EnquiryStatus[] = [
    'NEW',
    'CONTACTED',
    'QUALIFIED',
    'PROPOSAL_SENT',
    'CONVERTED',
    'CLOSED',
    'SPAM'
  ];

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-lg bg-[#142B3A] text-white text-xs font-semibold shadow-lg border border-[#234257] flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-[#F5E4B5]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#142B3A] tracking-tight">
            Lead &amp; Enquiry Workflow
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            All inbound website leads, student training registrations, and audit requests routed to business@ &amp; training@.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={refreshEmailLogs}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#012B53] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors shadow-xs cursor-pointer"
          >
            <Mail className="w-4 h-4 text-emerald-700" />
            <span>{showEmailLogs ? 'Hide Email Logs' : `Email Dispatch Log (${emailLogs.length})`}</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-neutral-700 bg-white hover:bg-neutral-50 border border-neutral-300 rounded-lg transition-colors shadow-xs cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#547565]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Outbound Email Logs Drawer */}
      {showEmailLogs && (
        <div className="bg-white rounded-xl border border-emerald-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3 bg-emerald-50 border-b border-emerald-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-950">
              <Send className="w-4 h-4 text-emerald-700" />
              <span>Automated Outbound Email Dispatch Log</span>
              {smtpStatus && (
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  smtpStatus.configured ? 'bg-emerald-200 text-emerald-900' : 'bg-amber-200 text-amber-900'
                }`}>
                  {smtpStatus.configured ? `SMTP Active (${smtpStatus.host}:${smtpStatus.port})` : 'SMTP Not Configured'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              {queuedOrFailedCount > 0 && (
                <button
                  onClick={handleRetryAllQueued}
                  disabled={retryingAll}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-[#012B53] hover:bg-[#0C5A91] disabled:opacity-50 text-white text-[11px] font-bold cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${retryingAll ? 'animate-spin' : ''}`} />
                  <span>{retryingAll ? 'Sending...' : `Resend Queued (${queuedOrFailedCount})`}</span>
                </button>
              )}
              <button onClick={() => setShowEmailLogs(false)} className="text-xs font-semibold text-neutral-500 hover:text-neutral-900 cursor-pointer">
                Close
              </button>
            </div>
          </div>

          {smtpStatus && !smtpStatus.configured && (
            <div className="px-5 py-3 bg-amber-50 border-b border-amber-200 flex items-start gap-2.5 text-xs text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <strong>Server SMTP mail delivery is not configured yet.</strong> Bookings and enquiries are safely saved, and confirmation emails remain queued below until{' '}
                <code className="font-mono bg-amber-100 px-1 rounded">SMTP_HOST</code>,{' '}
                <code className="font-mono bg-amber-100 px-1 rounded">SMTP_PORT</code>,{' '}
                <code className="font-mono bg-amber-100 px-1 rounded">SMTP_USER</code>, and{' '}
                <code className="font-mono bg-amber-100 px-1 rounded">SMTP_PASS</code>{' '}
                are added in server Secrets / <code className="font-mono bg-amber-100 px-1 rounded">.env</code>. Once configured, click <strong>Resend Queued</strong> to deliver them.
              </div>
            </div>
          )}

          <div className="overflow-x-auto max-h-72 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 text-[10px] uppercase text-neutral-500 border-b">
                <tr>
                  <th className="px-4 py-2.5">Ref</th>
                  <th className="px-4 py-2.5">Channel</th>
                  <th className="px-4 py-2.5">From Mailbox</th>
                  <th className="px-4 py-2.5">Recipient</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Timestamp</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {emailLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-neutral-500">
                      No outbound emails dispatched yet.
                    </td>
                  </tr>
                ) : (
                  emailLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-neutral-50">
                      <td className="px-4 py-2.5 font-mono font-bold text-[#142B3A]">{log.referenceNumber || '-'}</td>
                      <td className="px-4 py-2.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          log.category === 'STUDENT_TRAINING'
                            ? 'bg-indigo-100 text-indigo-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}>
                          {log.category}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px]">{log.fromAddress}</td>
                      <td className="px-4 py-2.5">{log.toAddress}</td>
                      <td className="px-4 py-2.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          log.status === 'SENT'
                            ? 'bg-emerald-100 text-emerald-800'
                            : log.status === 'QUEUED_NO_SMTP'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}>
                          {log.status}
                        </span>
                        {log.error && (
                          <div className="text-[10px] text-neutral-500 mt-0.5 max-w-[220px] truncate" title={log.error}>
                            {log.error}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-neutral-500">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {(log.status === 'QUEUED_NO_SMTP' || log.status === 'FAILED') && (
                          <button
                            onClick={() => handleRetryEmail(log.id)}
                            disabled={retryingEmailId === log.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-neutral-100 hover:bg-neutral-200 text-[#012B53] font-semibold text-[11px] cursor-pointer disabled:opacity-50"
                          >
                            <RefreshCw className={`w-3 h-3 ${retryingEmailId === log.id ? 'animate-spin' : ''}`} />
                            <span>Resend</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Filter Row */}
      <div className="p-4 rounded-xl bg-white border border-neutral-200 shadow-xs flex flex-col gap-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search by reference, company, contact name, or email..."
              className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-[#547565]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg text-xs">
            {(['ALL', 'BUSINESS', 'STUDENT_TRAINING'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 font-semibold rounded-md transition-colors cursor-pointer ${
                  categoryFilter === cat ? 'bg-white text-[#142B3A] shadow-xs' : 'text-neutral-600'
                }`}
              >
                {cat === 'ALL' ? 'All Mailboxes' : cat === 'BUSINESS' ? 'Business / Audit' : 'Student / Training'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-neutral-100 rounded-lg">
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              statusFilter === 'ALL' ? 'bg-white text-[#142B3A] shadow-xs' : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            All ({enquiries.length})
          </button>
          {statusOptions.map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                statusFilter === st ? 'bg-white text-[#142B3A] shadow-xs' : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className={`${activeEnquiry ? 'lg:col-span-5' : 'lg:col-span-12'} bg-white rounded-xl border border-neutral-200 shadow-xs overflow-hidden`}>
          <div className="px-4 py-3 bg-[#F8F8F5] border-b border-neutral-200 text-xs font-semibold text-neutral-600 flex items-center justify-between">
            <span>Inbound Records ({filteredEnquiries.length})</span>
            <span className="text-[11px] text-neutral-400">Live Backend Repository</span>
          </div>

          <div className="divide-y divide-neutral-100 max-h-[750px] overflow-y-auto">
            {filteredEnquiries.map(enq => {
              const isSelected = activeEnquiry?.id === enq.id;
              return (
                <div
                  key={enq.id}
                  onClick={() => setActiveEnquiry(enq)}
                  className={`p-4 transition-colors cursor-pointer hover:bg-neutral-50 ${
                    isSelected ? 'bg-neutral-50/90 border-l-4 border-l-[#142B3A]' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <span className="font-mono font-bold text-xs text-[#142B3A]">
                      {enq.referenceNumber}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded uppercase ${
                        enq.category === 'STUDENT_TRAINING'
                          ? 'bg-indigo-100 text-indigo-800'
                          : 'bg-sky-100 text-sky-800'
                      }`}>
                        {enq.category === 'STUDENT_TRAINING' ? 'TRAINING' : 'BUSINESS'}
                      </span>
                      <span className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase tracking-wider ${
                        enq.status === 'NEW' ? 'bg-amber-100 text-amber-800' :
                        enq.status === 'QUALIFIED' ? 'bg-blue-100 text-blue-800' :
                        enq.status === 'PROPOSAL_SENT' ? 'bg-purple-100 text-purple-800' :
                        enq.status === 'CONVERTED' ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-100 text-neutral-700'
                      }`}>
                        {enq.status}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-sm font-bold text-neutral-900 mt-1">
                    {enq.companyName}
                  </h3>
                  <div className="text-xs text-neutral-500">
                    {enq.name} · {enq.email}
                  </div>

                  <div className="flex items-center justify-between pt-2 mt-2 text-[11px] text-neutral-400 border-t border-neutral-100">
                    <span className="truncate max-w-[180px]">
                      {enq.serviceTitle || 'General Consulting'}
                    </span>
                    <span className="font-mono">
                      {new Date(enq.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              );
            })}

            {filteredEnquiries.length === 0 && (
              <div className="p-8 text-center text-xs text-neutral-500">
                No matching enquiries found.
              </div>
            )}
          </div>
        </div>

        {/* Detail Column */}
        {activeEnquiry && (
          <div className="lg:col-span-7 bg-white rounded-xl border border-neutral-200 shadow-md p-6 space-y-6">
            <div className="flex items-start justify-between pb-4 border-b border-neutral-200">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-base font-extrabold text-[#142B3A]">
                    {activeEnquiry.referenceNumber}
                  </span>
                  <span className="text-xs text-neutral-400">· Source: {activeEnquiry.sourcePage}</span>
                  {activeEnquiry.emailStatus && (
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      activeEnquiry.emailStatus === 'SENT'
                        ? 'bg-emerald-100 text-emerald-800'
                        : activeEnquiry.emailStatus === 'QUEUED_NO_SMTP'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}>
                      Mail {activeEnquiry.emailStatus} ({activeEnquiry.emailFrom})
                    </span>
                  )}
                </div>
                <h2 className="text-xl font-bold text-neutral-900 mt-1">
                  {activeEnquiry.companyName}
                </h2>
              </div>

              <button
                onClick={() => setActiveEnquiry(null)}
                className="p-1 text-neutral-400 hover:text-neutral-700 rounded-md"
                aria-label="Close detail view"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-lg bg-neutral-50 border border-neutral-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-700">
                  Update Lifecycle Status
                </span>
                <span className="text-xs text-neutral-500">
                  Current: <strong className="text-neutral-900">{activeEnquiry.status}</strong>
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {statusOptions.map(st => (
                  <button
                    key={st}
                    onClick={() => handleStatusChange(st)}
                    disabled={activeEnquiry.status === st}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      activeEnquiry.status === st
                        ? 'bg-[#142B3A] text-white shadow-xs cursor-default'
                        : 'bg-white hover:bg-neutral-200 text-neutral-700 border border-neutral-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={statusReason}
                onChange={e => setStatusReason(e.target.value)}
                placeholder="Optional transition reason (e.g. Scoping call completed)..."
                className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 bg-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-neutral-400 uppercase font-semibold text-[10px] block">Primary Contact</span>
                <span className="font-semibold text-neutral-900">{activeEnquiry.name}</span>
              </div>
              <div>
                <span className="text-neutral-400 uppercase font-semibold text-[10px] block">Email</span>
                <a href={`mailto:${activeEnquiry.email}`} className="text-[#547565] underline">{activeEnquiry.email}</a>
              </div>
              <div>
                <span className="text-neutral-400 uppercase font-semibold text-[10px] block">Phone</span>
                <span className="text-neutral-800">{activeEnquiry.phone || 'Not provided'}</span>
              </div>
              <div>
                <span className="text-neutral-400 uppercase font-semibold text-[10px] block">Preferred Channel</span>
                <span className="font-medium text-neutral-800">{activeEnquiry.preferredContactMethod}</span>
              </div>
              <div>
                <span className="text-neutral-400 uppercase font-semibold text-[10px] block">Service Interest</span>
                <span className="font-medium text-neutral-800">{activeEnquiry.serviceTitle || 'General'}</span>
              </div>
              <div>
                <span className="text-neutral-400 uppercase font-semibold text-[10px] block">Target Standard</span>
                <span className="font-medium text-neutral-800">{activeEnquiry.auditStandard || 'Not specified'}</span>
              </div>
            </div>

            <div>
              <span className="text-neutral-400 uppercase font-semibold text-[10px] block mb-1">
                Client Stated Requirements:
              </span>
              <div className="p-3.5 rounded-lg bg-neutral-50 border border-neutral-200 text-xs text-neutral-800 leading-relaxed whitespace-pre-wrap">
                {activeEnquiry.message || 'No additional details provided.'}
              </div>
            </div>

            <div className="pt-2 border-t border-neutral-100 flex items-center justify-between gap-4 text-xs">
              <div>
                <span className="text-neutral-400 block text-[10px] font-semibold uppercase">Lead Assignee</span>
                <span className="font-semibold text-neutral-800">
                  {activeEnquiry.assignedTo || 'Unassigned'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="email"
                  value={assigneeEmail}
                  onChange={e => setAssigneeEmail(e.target.value)}
                  placeholder="assignee@essorcompliance.com"
                  className="px-2.5 py-1 text-xs border border-neutral-300 rounded"
                />
                <button
                  onClick={handleAssign}
                  className="px-3 py-1 bg-[#142B3A] text-white rounded font-semibold text-xs cursor-pointer"
                >
                  Assign
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-neutral-100 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-700">
                Internal Staff Notes ({activeEnquiry.notes.length})
              </h3>

              <div className="space-y-2 max-h-48 overflow-y-auto">
                {activeEnquiry.notes.map(note => (
                  <div key={note.id} className="p-3 rounded-lg bg-neutral-50 border border-neutral-100 text-xs space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-neutral-400">
                      <span className="font-semibold text-neutral-700">{note.authorName}</span>
                      <span className="font-mono">{new Date(note.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-neutral-800">{note.note}</p>
                  </div>
                ))}
                {activeEnquiry.notes.length === 0 && (
                  <p className="text-xs text-neutral-400 italic">No notes added yet.</p>
                )}
              </div>

              <form onSubmit={handleAddNote} className="flex gap-2 pt-1">
                <input
                  type="text"
                  required
                  value={noteText}
                  onChange={e => setNoteText(e.target.value)}
                  placeholder="Add confidential consultant note..."
                  className="flex-1 px-3 py-1.5 text-xs rounded border border-neutral-300"
                />
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-[#547565] hover:bg-[#435e51] rounded cursor-pointer"
                >
                  Post Note
                </button>
              </form>
            </div>

            <div className="pt-4 border-t border-neutral-100 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-700">
                Status History Audit Trail
              </h3>
              <div className="space-y-1.5 max-h-36 overflow-y-auto text-[11px] text-neutral-500 font-mono">
                {activeEnquiry.statusHistory.map(hist => (
                  <div key={hist.id} className="p-2 rounded bg-neutral-50 border border-neutral-100">
                    <span className="font-bold text-[#142B3A]">{hist.previousStatus} → {hist.newStatus}</span>
                    <span className="text-neutral-400"> by {hist.changedByName} on {new Date(hist.createdAt).toLocaleString()}</span>
                    {hist.reason && <div className="text-neutral-600 mt-0.5">"{hist.reason}"</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
