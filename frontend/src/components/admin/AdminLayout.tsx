import React, { useState } from 'react';
import { Logo } from '../common/Logo';
import {
  LayoutDashboard,
  Inbox,
  Layers,
  GraduationCap,
  FileEdit,
  ShieldCheck,
  ExternalLink,
  Menu,
  X,
  Building2,
  FileCheck,
  AlertTriangle,
  Calendar,
  Award,
  Server,
  LogOut,
  Video,
  Zap,
  BookOpen,
} from 'lucide-react';
import { User, UserRole } from '../../types';
import { adminCan, canOpenAdminSection } from '../../utils/adminAccess';

interface AdminLayoutProps {
  currentUser: User;
  activeSection: 'DASHBOARD' | 'TRAINING_DESK' | 'ORGANIZATIONS' | 'VISITS' | 'CAPA' | 'SESSIONS' | 'CERTIFICATES' | 'ENQUIRIES' | 'BROCHURES' | 'SERVICES' | 'TRAINING' | 'CONTENT' | 'AUDIT_LOGS' | 'API_DOCS';
  onSelectSection: (section: any) => void;
  /** Kept for compatibility; the role-switch dropdown is no longer shown (it signed in as another account). */
  onRoleChange?: (role: UserRole) => void;
  onExitAdmin: () => void;
  onLogout?: () => void;
  /** Opens the Instant certificate form. */
  onInstantCertificate?: () => void;
  unreadCount?: number;
  /** New (not yet handled) brochure requests, shown on the Brochure Downloads tab. */
  brochureNewCount?: number;
  children: React.ReactNode;
}

const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  OPERATIONS_MANAGER: 'Operations',
  TRAINER: 'Trainer',
  AUDITOR_CONSULTANT: 'Auditor',
  CLIENT_ADMIN: 'Client Admin',
  CLIENT_STAFF: 'Client Staff',
  PARTICIPANT: 'Student',
  SALES: 'Sales',
  CONTENT_MANAGER: 'Content'
};

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  currentUser,
  activeSection,
  onSelectSection,
  onExitAdmin,
  onLogout,
  onInstantCertificate,
  unreadCount = 0,
  brochureNewCount = 0,
  children
}) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Training first: the everyday jobs are always on top. Consulting, website and system tools
  // sit under "More tools" (folded). Each role only sees what it can actually use.
  type NavItem = { id: string; label: string; icon: React.ElementType; badge?: number; hint?: string };
  const allowed = (items: NavItem[]) => items.filter((item) => canOpenAdminSection(currentUser.role, item.id));
  const mainItems = allowed([
    { id: 'DASHBOARD', label: 'Home', icon: LayoutDashboard },
    { id: 'TRAINING_DESK', label: 'Students & Bookings', icon: Video, hint: 'Paid students, class link' },
    { id: 'CERTIFICATES', label: 'Certificates', icon: Award, hint: 'Find, download, revoke' },
    { id: 'TRAINING', label: 'Courses & Prices', icon: GraduationCap, hint: 'Price, offer, date' },
    { id: 'ENQUIRIES', label: 'Enquiries', icon: Inbox, badge: unreadCount, hint: 'Website enquiries' },
    { id: 'BROCHURES', label: 'Brochure Downloads', icon: BookOpen, badge: brochureNewCount, hint: 'Who asked for the brochure' }
  ]);
  const moreItems = allowed([
    { id: 'SESSIONS', label: 'Corporate Batches', icon: Calendar },
    { id: 'ORGANIZATIONS', label: 'Clients & Sites', icon: Building2 },
    { id: 'VISITS', label: 'Audit Visits', icon: FileCheck },
    { id: 'CAPA', label: 'Corrective Actions', icon: AlertTriangle },
    { id: 'SERVICES', label: 'Services', icon: Layers },
    { id: 'CONTENT', label: 'Website Text & Contact', icon: FileEdit },
    { id: 'AUDIT_LOGS', label: 'Activity Log', icon: ShieldCheck },
    { id: 'API_DOCS', label: 'Developer API', icon: Server }
  ]);
  const activeInMore = moreItems.some((item) => item.id === activeSection);
  const [moreOpen, setMoreOpen] = useState(() => {
    try { return localStorage.getItem('essor-admin-more-open') === '1'; } catch { return false; }
  });
  const showMore = moreOpen || activeInMore;
  const toggleMore = () => {
    const next = !showMore;
    setMoreOpen(next);
    try { localStorage.setItem('essor-admin-more-open', next ? '1' : '0'); } catch { /* private mode */ }
  };

  const showInstant = !!onInstantCertificate && adminCan.issueCertificates(currentUser.role);

  const navButton = (item: NavItem, onPicked?: () => void, small = false) => {
    const Icon = item.icon;
    const isActive = activeSection === item.id;
    return (
      <button
        key={item.id}
        onClick={() => {
          onSelectSection(item.id);
          onPicked?.();
        }}
        className={`w-full flex items-center justify-between px-3 ${small ? 'py-2' : 'py-2.5'} text-xs font-bold rounded-xl transition-all cursor-pointer text-left ${
          isActive
            ? 'bg-gradient-to-r from-[#012B53] to-[#0C5A91] text-white shadow-md shadow-emerald-950/20'
            : small
              ? 'text-neutral-500 hover:bg-emerald-50/60 hover:text-[#012B53]'
              : 'text-neutral-700 hover:bg-emerald-50/60 hover:text-[#012B53]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Icon className="w-4 h-4 shrink-0" />
          <span className="min-w-0">
            <span className="block">{item.label}</span>
            {item.hint && !small && (
              <span className={`block text-[10px] font-medium ${isActive ? 'text-white/70' : 'text-neutral-400'}`}>{item.hint}</span>
            )}
          </span>
        </div>
        {item.badge !== undefined && item.badge > 0 && (
          <span className="min-w-5 h-5 px-1 rounded-full bg-emerald-500 text-[#012542] text-[10px] flex items-center justify-center font-black">
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  const renderNav = (onPicked?: () => void) => (
    <>
      <div className="space-y-0.5">{mainItems.map((item) => navButton(item, onPicked))}</div>
      {moreItems.length > 0 && (
        <div className="pt-2 mt-2 border-t border-neutral-100">
          <button
            onClick={toggleMore}
            aria-expanded={showMore}
            className="w-full flex items-center justify-between px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-neutral-400 hover:text-[#012B53] cursor-pointer"
          >
            <span>More tools</span>
            <span aria-hidden="true">{showMore ? '−' : '+'}</span>
          </button>
          {showMore && <div className="space-y-0.5">{moreItems.map((item) => navButton(item, onPicked, true))}</div>}
        </div>
      )}
    </>
  );

  const instantButton = (onPicked?: () => void) =>
    showInstant ? (
      <button
        onClick={() => {
          onInstantCertificate?.();
          onPicked?.();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-3 text-xs font-bold text-white rounded-xl shadow-md cursor-pointer"
        style={{ background: 'linear-gradient(90deg,#047857,#059669)' }}
      >
        <Zap className="w-4 h-4 shrink-0" />
        <span>Instant certificate</span>
      </button>
    ) : null;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">

      {/* Top Admin Bar */}
      <header className="bg-gradient-to-r from-[#012542] via-[#012B53] to-[#013C63] text-white border-b border-emerald-500/30 sticky top-0 z-30 shadow-lg shadow-black/20">
        <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">

          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="md:hidden p-2 text-neutral-300 hover:text-white cursor-pointer"
              aria-label="Open admin menu"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <div className="flex items-center gap-3">
              <Logo size="sm" theme="dark" />
              <span className="hidden sm:inline-block text-xs font-bold uppercase tracking-wider text-emerald-300 pl-3 border-l border-emerald-700/50">
                Admin Panel
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Active user badge */}
            <div className="flex items-center gap-2 pl-3 border-l border-emerald-700/40">
              <div className="text-right hidden md:block">
                <div className="text-xs font-bold text-white leading-tight">{currentUser.name}</div>
                <div className="text-[10px] text-emerald-300/80 font-mono">{currentUser.email}</div>
              </div>
              <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-lg border bg-emerald-900 text-emerald-100 border-emerald-500/50">
                {ROLE_LABELS[currentUser.role] || currentUser.role}
              </span>
            </div>

            {/* Exit to Public Website */}
            <button
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider border border-emerald-500/40 rounded-xl transition-all cursor-pointer"
              style={{ background: 'rgba(255,255,255,0.10)', color: '#D1FAE5' }}
              title="Return to Public Website"
            >
              <span className="hidden sm:inline">Website</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>

            {onLogout && (
              <button
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-rose-200 hover:text-white bg-rose-950/40 hover:bg-rose-900/60 border border-rose-500/30 rounded-xl transition-all cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Admin Body */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 gap-8">

        {/* Desktop Sidebar Navigation */}
        <aside className="w-64 shrink-0 hidden md:block space-y-4">
          {instantButton()}
          <div className="bg-white rounded-2xl border border-emerald-900/10 p-3 shadow-xs space-y-1">
            {renderNav()}
          </div>
        </aside>

        {/* Mobile Navigation Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-40 md:hidden bg-black/60 p-4" onClick={() => setMobileNavOpen(false)}>
            <div
              className="bg-white rounded-2xl p-4 space-y-2 max-w-xs max-h-full overflow-y-auto shadow-2xl border border-emerald-900/15"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                <span className="text-xs font-bold uppercase tracking-wider text-[#012B53]">Admin Menu</span>
                <button onClick={() => setMobileNavOpen(false)} className="p-1 text-neutral-500 cursor-pointer" aria-label="Close menu">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {instantButton(() => setMobileNavOpen(false))}
              {renderNav(() => setMobileNavOpen(false))}
            </div>
          </div>
        )}

        {/* Content Area */}
        <main className="flex-1 min-w-0">
          {children}
        </main>
      </div>

    </div>
  );
};
