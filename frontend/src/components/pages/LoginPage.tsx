import React, { useEffect, useState } from 'react';
import { Logo } from '../common/Logo';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  ChevronLeft,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { User, UserRole } from '../../types';
import { BackendApiService } from '../../services/api';
import { BOOKING_EMAIL_KEY } from '../common/TrainingBookingModal';
import { ForgotPasswordPanel } from '../common/ForgotPasswordPanel';
import { ADMIN_PANEL_ROLES, getDefaultRouteForRole } from '../../utils/portalRoutes';

type PortalTab = 'STUDENT' | 'COMPANY' | 'ADMIN';
type AuthMode = 'LOGIN' | 'REGISTER';

interface LoginPageProps {
  currentUser: User;
  onLoginSuccess: (user: User) => void | Promise<void>;
  onNavigate: (path: string) => void;
  requestedPath?: string;
}

const PORTAL_INFO: Record<
  PortalTab,
  {
    label: string;
    title: string;
    subtitle: string;
    highlights: string[];
    icon: React.ReactNode;
  }
> = {
  STUDENT: {
    label: 'Student',
    title: 'Student & Learner Portal',
    subtitle: 'Access your enrolled training batches, booking receipts, and downloadable food safety certificates.',
    highlights: [
      'View booked courses and batch schedules',
      'Download official QR-verified certificates',
      'Track attendance and assessment results',
    ],
    icon: <GraduationCap className="h-5 w-5 text-[#A4D65E]" />,
  },
  COMPANY: {
    label: 'Company',
    title: 'Company Compliance Portal',
    subtitle: 'Manage facility audits, corrective action evidence, and plant-wide compliance documentation.',
    highlights: [
      'Review site inspection findings and audit scores',
      'Submit CAPA closure evidence for auditor review',
      'Download staff training certificates and SOP records',
    ],
    icon: <Building2 className="h-5 w-5 text-[#A4D65E]" />,
  },
  ADMIN: {
    label: 'Admin',
    title: 'Admin & Operations Console',
    subtitle: 'Central workspace for administrators, lead auditors, and certified trainers.',
    highlights: [
      'Manage client organizations, visits, and CAPA approvals',
      'Track inbound enquiries and outbound confirmation emails',
      'Issue and verify accredited training certificates',
    ],
    icon: <ShieldCheck className="h-5 w-5 text-[#A4D65E]" />,
  },
};

function getInitialTab(requestedPath?: string): PortalTab {
  if (!requestedPath) return 'STUDENT';
  if (requestedPath.startsWith('/admin') || requestedPath === '/consultant' || requestedPath === '/trainer') {
    return 'ADMIN';
  }
  if (requestedPath === '/client') return 'COMPANY';
  return 'STUDENT';
}

export { ADMIN_PANEL_ROLES, getDefaultRouteForRole };

const inputClass =
  'w-full min-h-12 rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0C5A91] focus:ring-4 focus:ring-blue-100';

export const LoginPage: React.FC<LoginPageProps> = ({
  currentUser,
  onLoginSuccess,
  onNavigate,
  requestedPath,
}) => {
  const [portalTab, setPortalTab] = useState<PortalTab>(() => getInitialTab(requestedPath));
  const [authMode, setAuthMode] = useState<AuthMode>('LOGIN');
  const [showPassword, setShowPassword] = useState(false);

  const [checkingSetup, setCheckingSetup] = useState(true);
  const [requiresSetup, setRequiresSetup] = useState(false);

  // Admin first-time setup state
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [setupToken, setSetupToken] = useState('');

  // A student who just booked a course gets their booking email filled in for them.
  const [bookingEmail] = useState(() => {
    if (getInitialTab(requestedPath) !== 'STUDENT') return '';
    try {
      return localStorage.getItem(BOOKING_EMAIL_KEY) || sessionStorage.getItem(BOOKING_EMAIL_KEY) || '';
    } catch {
      return '';
    }
  });

  // Standard sign-in state
  const [email, setEmail] = useState(bookingEmail);
  const [password, setPassword] = useState('');

  // Self-registration state (Student / Company)
  const [regName, setRegName] = useState('');
  const [regOrgName, setRegOrgName] = useState('');
  const [regEmail, setRegEmail] = useState(bookingEmail);
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    BackendApiService.getSetupStatus()
      .then((status) => {
        if (!active) return;
        setRequiresSetup(status.requiresSetup);
        // The server only shares these during first-run setup; never fall back to a real person's details.
        setAdminEmail(status.defaultAdminEmail || '');
        setAdminName(status.defaultAdminName || '');
      })
      .catch(() => {
        if (active) setRequiresSetup(false);
      })
      .finally(() => {
        if (active) setCheckingSetup(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const switchPortalTab = (next: PortalTab) => {
    setPortalTab(next);
    setAuthMode('LOGIN');
    setErrorMsg(null);
    setShowPassword(false);
    if (next === 'ADMIN' && !requiresSetup && !email && adminEmail) {
      setEmail(adminEmail);
    }
    if (next !== 'ADMIN' && email === adminEmail) {
      setEmail('');
    }
  };

  const routeAfterAuth = (user: User) => {
    if (requestedPath && requestedPath !== '/login') {
      const isAdminPath = requestedPath === '/admin' || requestedPath.startsWith('/admin/');
      if (isAdminPath && ['SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'SALES', 'CONTENT_MANAGER'].includes(user.role)) {
        onNavigate(requestedPath);
        return;
      }
      if (!isAdminPath && ['/client', '/consultant', '/trainer', '/participant'].includes(requestedPath)) {
        onNavigate(requestedPath);
        return;
      }
    }
    onNavigate(getDefaultRouteForRole(user.role));
  };

  const handleFormLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('Please enter your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await BackendApiService.login(email.trim(), password, portalTab);
      await onLoginSuccess(user);
      routeAfterAuth(user);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePortalRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!regName.trim() || !regEmail.trim() || regPassword.length < 8) {
      setErrorMsg('Please enter your name, a valid email, and a password of at least 8 characters.');
      return;
    }
    if (portalTab === 'COMPANY' && regOrgName.trim().length < 2) {
      setErrorMsg('Please enter your company or facility name.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await BackendApiService.registerPortalAccount({
        portalType: portalTab === 'COMPANY' ? 'COMPANY' : 'STUDENT',
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        phone: regPhone.trim() || undefined,
        organizationName: portalTab === 'COMPANY' ? regOrgName.trim() : undefined,
      });
      await onLoginSuccess(user);
      routeAfterAuth(user);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to create account right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetupAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (setupPassword.length < 8) {
      setErrorMsg('Administrator password must be at least 8 characters long.');
      return;
    }
    if (setupPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await BackendApiService.setupAdmin({
        name: adminName.trim(),
        email: adminEmail.trim(),
        password: setupPassword,
        setupToken: setupToken.trim() || undefined,
      });
      await onLoginSuccess(user);
      routeAfterAuth(user);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not initialize administrator account.');
    } finally {
      setSubmitting(false);
    }
  };

  const activePortal = PORTAL_INFO[portalTab];

  return (
    <div className="min-h-screen w-full bg-[#F4F7FA] py-4 sm:py-10">
      <div className="mx-auto max-w-5xl px-3 sm:px-6 lg:px-8 space-y-3 sm:space-y-5">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#012B53] transition-colors cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Back to Website</span>
        </button>

        <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-[#012B53]/5 lg:grid-cols-12">
          {/* Left Panel: Clean Institutional Context */}
          <div className="relative hidden flex-col justify-between overflow-hidden p-9 text-white lg:col-span-5 lg:flex" style={{ background: 'linear-gradient(160deg, #012B53 0%, #0C5A91 70%, #2E6B1F 140%)' }}>
            <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#75B72B]/25 blur-3xl" />
            <div className="relative space-y-6">
              <div className="inline-block rounded-xl bg-white px-3 py-2">
                <Logo size="sm" />
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A4D65E]">
                  {activePortal.icon}
                  <span>ESSOR Portal Access</span>
                </div>
                <h1 className="text-3xl font-black tracking-tight" style={{ color: '#FFFFFF' }}>
                  {activePortal.title}
                </h1>
                <p className="text-sm leading-relaxed" style={{ color: '#DCE8F5' }}>
                  {activePortal.subtitle}
                </p>
              </div>

              <ul className="space-y-3 border-t border-white/15 pt-5">
                {activePortal.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed" style={{ color: '#F1F5F9' }}>
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#A4D65E]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {currentUser.id && BackendApiService.getToken() ? (
              <div className="mt-8 rounded-xl border border-white/20 bg-white/10 p-4">
                <p className="text-xs font-semibold" style={{ color: '#B7E56F' }}>Active Session</p>
                <p className="mt-0.5 truncate text-sm font-bold" style={{ color: '#FFFFFF' }}>{currentUser.name}</p>
                <p className="truncate text-xs" style={{ color: '#DCE8F5' }}>{currentUser.email}</p>
                <button
                  type="button"
                  onClick={() => routeAfterAuth(currentUser)}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#75B72B] px-4 py-2 text-xs font-bold text-[#012B53] hover:bg-[#A4D65E] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Continue to Workspace</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="mt-8 border-t border-white/15 pt-5 text-xs text-slate-300 space-y-1">
                <p className="font-semibold" style={{ color: '#FFFFFF' }}>Need assistance accessing your portal?</p>
                <p style={{ color: '#DCE8F5' }}>Student Desk: training@essorcompliance.com</p>
                <p style={{ color: '#DCE8F5' }}>Corporate Desk: business@essorcompliance.com</p>
              </div>
            )}
          </div>

          {/* Right Panel: Segmented Student / Company / Admin Auth */}
          <div className="p-4 sm:p-8 lg:p-10 lg:col-span-7 flex flex-col justify-between">
            <div className="space-y-5">
              {/* Phones and tablets: a compact brand header instead of the side panel */}
              <div className="-mx-4 -mt-4 mb-1 px-4 pb-5 pt-4 sm:-mx-8 sm:-mt-8 sm:px-8 lg:hidden" style={{ background: 'linear-gradient(135deg, #012B53 0%, #0C5A91 100%)' }}>
                <div className="inline-block rounded-lg bg-white px-2.5 py-1.5">
                  <Logo size="sm" />
                </div>
                <p className="mt-3 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[.16em]" style={{ color: '#A4D65E' }}>
                  {activePortal.icon} {activePortal.label} portal
                </p>
                <p className="mt-1 text-xl font-black" style={{ color: '#FFFFFF' }}>{activePortal.title}</p>
                <p className="mt-1 text-sm" style={{ color: '#CFE3F3' }}>{activePortal.subtitle}</p>
              </div>
              {/* 3-Portal Switcher */}
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-2">Select Portal</p>
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Portal type">
                  {(['STUDENT', 'COMPANY', 'ADMIN'] as PortalTab[]).map((tab) => {
                    const active = portalTab === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => switchPortalTab(tab)}
                        className={`min-h-11 rounded-lg px-2 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#012B53] text-white shadow-sm'
                            : 'text-slate-600 hover:text-[#012B53]'
                        }`}
                      >
                        {PORTAL_INFO[tab].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Header & Sign In / Register Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-xl font-black text-[#012B53]">
                    {portalTab === 'ADMIN'
                      ? requiresSetup
                        ? 'Initialize Primary Admin'
                        : 'Admin & Staff Sign In'
                      : authMode === 'REGISTER'
                        ? `Create ${PORTAL_INFO[portalTab].label} Account`
                        : `${PORTAL_INFO[portalTab].label} Sign In`}
                  </h2>
                  <p className="text-sm text-slate-500 mt-0.5">
                    {portalTab === 'ADMIN'
                      ? requiresSetup
                        ? 'Set a password to claim the primary administrator workspace.'
                        : 'Sign in with your administrator, auditor, or trainer credentials.'
                      : authMode === 'REGISTER'
                        ? portalTab === 'COMPANY'
                          ? 'Create a workspace for your plant or quality assurance team.'
                          : 'Use your course booking email to view seats and certificates.'
                        : 'Enter your registered email and password to continue.'}
                  </p>
                </div>

                {portalTab !== 'ADMIN' && (
                  <div className="grid w-full grid-cols-2 gap-1 rounded-xl border border-slate-200 p-1 sm:w-auto" role="group" aria-label="Sign in or create an account">
                    {(['LOGIN', 'REGISTER'] as AuthMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={authMode === mode}
                        onClick={() => {
                          setErrorMsg(null);
                          setForgotOpen(false);
                          setAuthMode(mode);
                        }}
                        className={`min-h-10 rounded-lg px-3 text-sm font-bold whitespace-nowrap cursor-pointer ${
                          authMode === mode ? 'bg-[#75B72B] text-[#012B53]' : 'text-slate-600 hover:text-[#012B53]'
                        }`}
                      >
                        {mode === 'LOGIN' ? 'Sign in' : portalTab === 'COMPANY' ? 'Register' : 'New account'}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {noticeMsg && !errorMsg && (
                <div role="status" className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{noticeMsg}</span>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {checkingSetup && portalTab === 'ADMIN' ? (
                <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-[#012B53]" />
                  <span>Checking portal setup...</span>
                </div>
              ) : portalTab === 'ADMIN' && requiresSetup ? (
                <form onSubmit={handleSetupAdmin} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Administrator Name</label>
                    <div className="relative">
                      <UserIcon className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        required
                        value={adminName}
                        onChange={(e) => setAdminName(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Primary Admin Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="email"
                        required
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Password (minimum 8 characters)</label>
                    <div className="relative">
                      <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        value={setupPassword}
                        onChange={(e) => setSetupPassword(e.target.value)}
                        placeholder="Create strong password"
                        className={`${inputClass} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Confirm Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Setup Token</label>
                    <div className="relative">
                      <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="password"
                        autoComplete="off"
                        value={setupToken}
                        onChange={(e) => setSetupToken(e.target.value)}
                        placeholder="ADMIN_SETUP_TOKEN from the server settings"
                        className={inputClass}
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Required on the live site. It is the value of ADMIN_SETUP_TOKEN in the server environment.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#012B53] px-5 text-base font-bold text-white transition-colors hover:bg-[#0C5A91] disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    <span>{submitting ? 'Initializing Account...' : 'Initialize Admin Account'}</span>
                  </button>
                </form>
              ) : portalTab !== 'ADMIN' && authMode === 'REGISTER' ? (
                <form onSubmit={handlePortalRegister} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className={portalTab === 'COMPANY' ? '' : 'sm:col-span-2'}>
                      <label className="mb-1.5 block text-sm font-semibold text-slate-700">Full Name *</label>
                      <div className="relative">
                        <UserIcon className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          required
                          autoComplete="name"
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          placeholder="Enter full name"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    {portalTab === 'COMPANY' && (
                      <div>
                        <label className="mb-1.5 block text-sm font-semibold text-slate-700">Company / Plant Name *</label>
                        <div className="relative">
                          <Building2 className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            required
                            value={regOrgName}
                            onChange={(e) => setRegOrgName(e.target.value)}
                            placeholder="Company legal name"
                            className={inputClass}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                        {portalTab === 'COMPANY' ? 'Work Email *' : 'Email Address *'}
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="email"
                          required
                          autoComplete="email"
                          inputMode="email"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="you@example.com"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-slate-700">Mobile Number</label>
                      <div className="relative">
                        <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="tel"
                          autoComplete="tel"
                          inputMode="tel"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="+91 98XXX XXXXX"
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Password (minimum 8 characters) *</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Create a password"
                        className={`${inputClass} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#012B53] px-5 text-base font-bold text-white transition-colors hover:bg-[#0C5A91] disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    <span>
                      {submitting
                        ? 'Creating Account...'
                        : portalTab === 'COMPANY'
                          ? 'Register Company Portal'
                          : 'Create Student Account'}
                    </span>
                  </button>
                </form>
              ) : forgotOpen ? (
                <ForgotPasswordPanel
                  initialEmail={email}
                  onBack={(result) => {
                    setForgotOpen(false);
                    if (result?.changed) {
                      setEmail(result.email);
                      setPassword('');
                      setNoticeMsg('Password changed. Sign in with your new password.');
                    }
                  }}
                />
              ) : (
                <form onSubmit={handleFormLogin} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                      {portalTab === 'COMPANY' ? 'Work Email' : portalTab === 'ADMIN' ? 'Staff / Admin Email' : 'Email Address'}
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        inputMode="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={
                          portalTab === 'COMPANY'
                            ? 'qa@company.com'
                            : portalTab === 'ADMIN'
                              ? 'admin@essorcompliance.com'
                              : 'student@example.com'
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className={`${inputClass} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#012B53] px-5 text-base font-bold text-white transition-colors hover:bg-[#0C5A91] disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    <span>{submitting ? 'Signing In...' : `Sign In to ${PORTAL_INFO[portalTab].label} Portal`}</span>
                  </button>
                  <p className="text-center text-sm text-slate-500">
                    Forgot your password?{' '}
                    <button
                      type="button"
                      onClick={() => { setErrorMsg(null); setNoticeMsg(null); setForgotOpen(true); }}
                      className="inline-flex min-h-10 items-center font-bold text-[#0C5A91] hover:underline cursor-pointer"
                    >
                      Reset it with an email code
                    </button>
                  </p>
                  {portalTab === 'STUDENT' && (
                    <p className="rounded-xl bg-emerald-50 p-3 text-center text-sm text-emerald-900">
                      Booked a course but no account yet?{' '}
                      <button type="button" onClick={() => { setErrorMsg(null); setAuthMode('REGISTER'); }} className="font-bold underline cursor-pointer">
                        Create one with the same email
                      </button>{' '}
                      to see your bookings and certificates.
                    </p>
                  )}
                </form>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5 text-[#3E7D25]" />
                Server-verified session
              </span>
              <button
                type="button"
                onClick={() => onNavigate('/verify-certificate')}
                className="font-semibold text-[#0C5A91] hover:underline cursor-pointer"
              >
                Verify a Certificate
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
