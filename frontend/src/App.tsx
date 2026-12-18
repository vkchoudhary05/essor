import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { EnquiryModal } from './components/common/EnquiryModal';
import { FoodSafetyAiAdvisor } from './components/common/FoodSafetyAiAdvisor';

// Main marketing pages load with the app shell; everything else is split into its own
// chunk so public visitors don't download the admin panel, portals, or the PDF library.
import { HomePage } from './components/pages/HomePage';
import { AboutPage } from './components/pages/AboutPage';
import { ServicesPage } from './components/pages/ServicesPage';
import { ServiceDetailPage } from './components/pages/ServiceDetailPage';
import { TrainingPage } from './components/pages/TrainingPage';
import { ContactPage } from './components/pages/ContactPage';
import { LoginPage, ADMIN_PANEL_ROLES, getDefaultRouteForRole } from './components/pages/LoginPage';
import { getStandardBySlug } from './data/standardsData';

// Secondary public pages
const DigitalCompliancePage = lazy(() => import('./components/pages/DigitalCompliancePage').then((m) => ({ default: m.DigitalCompliancePage })));
const ProcessPage = lazy(() => import('./components/pages/ProcessPage').then((m) => ({ default: m.ProcessPage })));
const TeamPage = lazy(() => import('./components/pages/TeamPage').then((m) => ({ default: m.TeamPage })));
const LegalPage = lazy(() => import('./components/pages/LegalPage').then((m) => ({ default: m.LegalPage })));
const CertificateVerifyPage = lazy(() => import('./components/pages/CertificateVerifyPage').then((m) => ({ default: m.CertificateVerifyPage })));
const StandardDetailPage = lazy(() => import('./components/pages/StandardDetailPage').then((m) => ({ default: m.StandardDetailPage })));
const StandardsDirectoryPage = lazy(() => import('./components/pages/StandardsDirectoryPage').then((m) => ({ default: m.StandardsDirectoryPage })));
const SearchResultsPage = lazy(() => import('./components/pages/SearchResultsPage').then((m) => ({ default: m.SearchResultsPage })));

// Portals
const ClientPortal = lazy(() => import('./components/portals/ClientPortal').then((m) => ({ default: m.ClientPortal })));
const ConsultantPortal = lazy(() => import('./components/portals/ConsultantPortal').then((m) => ({ default: m.ConsultantPortal })));
const TrainerPortal = lazy(() => import('./components/portals/TrainerPortal').then((m) => ({ default: m.TrainerPortal })));
const ParticipantPortal = lazy(() => import('./components/portals/ParticipantPortal').then((m) => ({ default: m.ParticipantPortal })));

// Admin Pages
const AdminLayout = lazy(() => import('./components/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })));
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));
const AdminOrganizations = lazy(() => import('./components/admin/AdminOrganizations').then((m) => ({ default: m.AdminOrganizations })));
const AdminVisits = lazy(() => import('./components/admin/AdminVisits').then((m) => ({ default: m.AdminVisits })));
const AdminTrainingDesk = lazy(() => import('./components/admin/AdminTrainingDesk').then((m) => ({ default: m.AdminTrainingDesk })));
const AdminSessions = lazy(() => import('./components/admin/AdminSessions').then((m) => ({ default: m.AdminSessions })));
const AdminCertificates = lazy(() => import('./components/admin/AdminCertificates').then((m) => ({ default: m.AdminCertificates })));
const AdminCAPA = lazy(() => import('./components/admin/AdminCAPA').then((m) => ({ default: m.AdminCAPA })));
const AdminEnquiries = lazy(() => import('./components/admin/AdminEnquiries').then((m) => ({ default: m.AdminEnquiries })));
const AdminServices = lazy(() => import('./components/admin/AdminServices').then((m) => ({ default: m.AdminServices })));
const AdminTraining = lazy(() => import('./components/admin/AdminTraining').then((m) => ({ default: m.AdminTraining })));
const AdminContent = lazy(() => import('./components/admin/AdminContent').then((m) => ({ default: m.AdminContent })));
const AdminAuditLogs = lazy(() => import('./components/admin/AdminAuditLogs').then((m) => ({ default: m.AdminAuditLogs })));
const InstantCertificateModal = lazy(() => import('./components/admin/InstantCertificateModal').then((m) => ({ default: m.InstantCertificateModal })));
const AdminApiDocs = lazy(() => import('./components/admin/AdminApiDocs').then((m) => ({ default: m.AdminApiDocs })));

/** Shown while a lazily loaded screen downloads. */
const PageLoading: React.FC = () => (
  <div className="flex min-h-[40vh] items-center justify-center" role="status" aria-live="polite">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-[#0C5A91]" />
    <span className="sr-only">Loading…</span>
  </div>
);

// Services & Types
import { BackendApiService } from './services/api';
import { ServiceItem, TrainingCourse, Enquiry, CMSContent, AdminUser, UserRole } from './types';
import { canOpenAdminSection } from './utils/adminAccess';
import { useSmoothScroll, scrollToElement } from './hooks/useSmoothScroll';

const INDIA_SEO: Record<string, { title: string; description: string; keywords?: string }> = {
  '/': {
    title: 'Food Safety Audit & Compliance Consultants in India | ESSOR',
    description: 'Food safety audit and compliance consultants in India. Get FSSC 22000, ISO 22000, BRCGS, HACCP, GMP and FSSAI gap assessments, internal audits, audit readiness and training.',
    keywords: 'food safety audit India, food safety consultant India, food safety audit services, food safety gap assessment, internal food safety audit, supplier audit food industry, FSSC 22000 audit readiness, ISO 22000 audit consultant, BRCGS audit preparation, FSSAI consultant'
  },
  '/services': {
    title: 'Food Safety Audit Services in India | Gap, Internal & Supplier Audits | ESSOR',
    description: 'Food safety audit services in India for gap audits, internal audits, supplier audits and certification readiness. Expert FSSAI, HACCP, ISO 22000, FSSC 22000 and BRCGS support.',
    keywords: 'food safety audit services India, gap audit food factory, internal food safety audit, supplier audit food industry, FSSC 22000 consulting India, ISO 22000 audit support, HACCP plan validation, GMP inspection food plant'
  },
  '/training': {
    title: 'Food Safety Academy & FoSTaC Certification Courses in India | ESSOR',
    description: 'Job-oriented food safety certification courses for industry professionals, plant supervisors, and students. FoSTaC, HACCP, GMP, and ISO 22000 training.',
    keywords: 'food safety training India, FoSTaC course, HACCP training certification, ISO 22000 lead auditor training, student food hygiene course'
  },
  '/our-process': {
    title: '4-Phase Food Safety Audit Readiness Methodology | ESSOR India',
    description: 'Explore ESSOR’s proven 4-phase audit readiness roadmap: Diagnostic Gap Assessment, Documentation Overhaul, Shopfloor Mock Audits, and CB Certification Support.',
    keywords: 'audit readiness roadmap, food safety gap assessment, mock audit food plant, CAPA closure food safety'
  },
  '/digital-compliance': {
    title: 'Digital Food Safety Tools & Digital Compliance System | ESSOR',
    description: 'Cloud-based food safety management, digital CAPA tracking, hygiene audit checklists, and real-time compliance monitoring for food manufacturing facilities.',
    keywords: 'digital food safety software, digital CAPA tracker, food compliance system India, digital hygiene checklist'
  },
  '/verify-certificate': {
    title: 'Verify Food Safety Training Certificate Online | ESSOR India',
    description: 'Verify official ESSOR food safety training certificates issued to industry professionals, QA personnel, and students across India with instant verification.',
    keywords: 'verify food safety certificate, ESSOR certificate verification, FoSTaC certificate check India'
  },
  '/about': {
    title: 'About ESSOR Compliance Solutions | Expert Food Safety Auditors in India',
    description: 'Learn about ESSOR Compliance Solutions, our veteran food safety lead auditors, factory-floor philosophy, and track record across hundreds of food facilities.',
    keywords: 'about ESSOR compliance, food safety consulting team India, lead food auditors Dehradun, food safety specialists'
  },
  '/contact': {
    title: 'Contact Food Safety Lead Auditors & Consultants | ESSOR India',
    description: 'Connect with ESSOR Compliance Solutions for immediate gap assessments, on-site audit readiness, and customized corporate food safety training across India.',
    keywords: 'contact food safety consultant India, book food safety audit, Dehradun food consultant contact'
  },
  '/legal': {
    title: 'Legal, Privacy Policy & Terms of Service | ESSOR Compliance Solutions',
    description: 'Read the official privacy policy, data protection standards, terms of service, and consulting disclosures for ESSOR Compliance Solutions India.',
    keywords: 'ESSOR privacy policy, terms of service food consulting'
  },
  '/standards': {
    title: 'Food Safety Audit Standards & Certification Directory India | ESSOR',
    description: 'Explore all 17 supported food safety audit schemes: FSSC 22000, ISO 22000, BRCGS, HACCP, GMP, SQF, FSSAI, EIA / EIC, Halal, Kosher, and US FDA FSMA with full audit roadmaps.',
    keywords: 'food safety audit standards, FSSC 22000 India, ISO 22000, BRCGS certification, EIA export certificate, EIC unit approval, GFSI benchmarked schemes India, food compliance certification'
  },
  '/search': {
    title: 'Search Certificates, Food Safety Standards & Guidance | ESSOR India',
    description: 'Search ESSOR training certificates, all 17 food safety audit schemes (FSSC 22000, ISO 22000, BRCGS, EIA, FSSAI), training courses, and food safety compliance guidance.',
    keywords: 'search ESSOR certificate, verify training certificate, EIA certificate search, FSSC 22000 India, food safety search'
  }
};

const EMPTY_CMS: CMSContent = { companyName: '', tagline: '', heroHeadline: '', heroSubheadline: '', purpose: '', vision: '', mission: '', contactEmail: '', businessEmail: '', trainingEmail: '', contactPhone: '', officeAddress: '', linkedinUrl: '', disclaimer: '', privacyPolicy: '', termsOfService: '', cookiesPolicy: '' };
const ANONYMOUS_USER: AdminUser = { id: '', name: 'Unauthenticated user', email: '', role: 'PARTICIPANT', isActive: false };

export default function App() {
  useSmoothScroll();

  const [currentPath, setCurrentPath] = useState<string>(window.location.pathname || '/');
  const [currentSearch, setCurrentSearch] = useState<string>(window.location.search || '');
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [courses, setCourses] = useState<TrainingCourse[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [cms, setCms] = useState<CMSContent>(EMPTY_CMS);
  const [currentUser, setCurrentUser] = useState<AdminUser>(ANONYMOUS_USER);

  // Modal State
  const [isEnquiryModalOpen, setIsEnquiryModalOpen] = useState(false);
  const [modalPreselectedService, setModalPreselectedService] = useState<string | undefined>(undefined);

  // Admin Section State
  const [adminSection, setAdminSection] = useState<'DASHBOARD' | 'TRAINING_DESK' | 'ORGANIZATIONS' | 'VISITS' | 'CAPA' | 'SESSIONS' | 'CERTIFICATES' | 'ENQUIRIES' | 'SERVICES' | 'TRAINING' | 'CONTENT' | 'AUDIT_LOGS' | 'API_DOCS'>('DASHBOARD');
  const [instantCertOpen, setInstantCertOpen] = useState(false);
  const [selectedEnquiryId, setSelectedEnquiryId] = useState<string | undefined>(undefined);

  // Synchronize browser history
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname || '/');
      setCurrentSearch(window.location.search || '');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const defaultSeo = INDIA_SEO['/'];
    let seo = INDIA_SEO[currentPath];
    if (!seo) {
      if (currentPath.startsWith('/services/')) {
        const slug = currentPath.replace('/services/', '');
        const matchingSrv = services.find((s) => s.slug === slug || s.id === slug);
        seo = {
          title: matchingSrv ? `${matchingSrv.title} | Food Safety Consulting India | ESSOR` : 'Food Safety Audit & Compliance Service in India | ESSOR',
          description: matchingSrv ? matchingSrv.shortDescription : 'Independent food safety consulting, gap assessment and audit readiness support across India.',
          keywords: matchingSrv ? `${matchingSrv.title}, food safety audit India, ${matchingSrv.applicableStandards?.join(', ') || 'compliance'}` : defaultSeo.keywords
        };
      } else if (currentPath.startsWith('/standards/') || currentPath.startsWith('/certifications/')) {
        const slug = currentPath.replace(/^\/(standards|certifications)\//, '');
        const matchingStd = getStandardBySlug(slug);
        seo = {
          title: matchingStd ? `${matchingStd.name} Certification & Audit Consulting India | ESSOR` : 'Audit Standard & Certification Guide | ESSOR India',
          description: matchingStd ? `${matchingStd.shortDescription} ESSOR provides complete gap assessment, HACCP/PRP documentation overhaul, and mock audit simulations for ${matchingStd.code} in India.` : 'Independent food safety audit readiness and certification consulting in India.',
          keywords: matchingStd ? `${matchingStd.code}, ${matchingStd.name}, food safety audit India, ${matchingStd.categoryLabel}, certification consultant India, ${matchingStd.targetIndustries.slice(0, 3).join(', ')}` : defaultSeo.keywords
        };
      } else {
        seo = defaultSeo;
      }
    }

    if (currentPath === '/search') {
      const qParam = new URLSearchParams(currentSearch).get('q')?.trim();
      if (qParam) {
        seo = {
          ...seo,
          title: `Search: ${qParam} | ESSOR Compliance Solutions`,
        };
      }
    }

    document.title = seo.title;

    const setMeta = (selector: string, attr: string, value: string) => {
      let el = document.querySelector(selector);
      if (!el) {
        el = document.createElement(selector.startsWith('meta') ? 'meta' : 'link');
        if (selector.includes('property="')) {
          const prop = selector.match(/property="([^"]+)"/)?.[1];
          if (prop) el.setAttribute('property', prop);
        } else if (selector.includes('name="')) {
          const name = selector.match(/name="([^"]+)"/)?.[1];
          if (name) el.setAttribute('name', name);
        } else if (selector.includes('rel="')) {
          const rel = selector.match(/rel="([^"]+)"/)?.[1];
          if (rel) el.setAttribute('rel', rel);
        }
        document.head.appendChild(el);
      }
      el.setAttribute(attr, value);
    };

    setMeta('meta[name="description"]', 'content', seo.description);
    if (seo.keywords) setMeta('meta[name="keywords"]', 'content', seo.keywords);
    setMeta('meta[property="og:title"]', 'content', seo.title);
    setMeta('meta[property="og:description"]', 'content', seo.description);
    const canonicalUrl = `https://www.essorcompliance.com${currentPath === '/' ? '' : currentPath}`;
    setMeta('meta[property="og:url"]', 'content', canonicalUrl);
    setMeta('meta[name="twitter:title"]', 'content', seo.title);
    setMeta('meta[name="twitter:description"]', 'content', seo.description);
    setMeta('link[rel="canonical"]', 'href', canonicalUrl);

    // Give every public route a matching structured-data page entity. This is
    // particularly helpful because the marketing site is client-rendered.
    const schemaId = 'page-seo-schema';
    let schema = document.getElementById(schemaId) as HTMLScriptElement | null;
    if (!schema) {
      schema = document.createElement('script');
      schema.id = schemaId;
      schema.type = 'application/ld+json';
      document.head.appendChild(schema);
    }
    schema.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: seo.title,
      description: seo.description,
      inLanguage: 'en-IN',
      isPartOf: { '@id': 'https://www.essorcompliance.com/#website' },
      about: { '@id': 'https://www.essorcompliance.com/#organization' }
    });

    // Keep authenticated workspaces out of search results even if a crawler
    // discovers a direct URL. Public marketing and certificate pages remain indexable.
    const isPrivateRoute = /^(\/admin|\/login|\/client|\/consultant|\/trainer|\/participant)(\/|$)/.test(currentPath);
    setMeta(
      'meta[name="robots"]',
      'content',
      isPrivateRoute
        ? 'noindex, nofollow, noarchive'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    );
  }, [currentPath, currentSearch, services]);

  const navigateTo = (path: string) => {
    scrollToElement('body', 0);
    const parsedUrl = new URL(path, window.location.origin);
    const nextPathname = parsedUrl.pathname || '/';
    const nextSearch = parsedUrl.search || '';
    setCurrentPath(nextPathname);
    setCurrentSearch(nextSearch);
    if (window.location.pathname + window.location.search !== nextPathname + nextSearch) {
      window.history.pushState(null, '', nextPathname + nextSearch);
    }
  };

  const loadData = async () => {
    try {
      const [srv, crs, cmsData] = await Promise.all([
        BackendApiService.getServices(),
        BackendApiService.getCourses(),
        BackendApiService.getCMSContent()
      ]);
      setServices(srv);
      setCourses(crs);
      setCms(cmsData);
    } catch { /* Public pages render an explicit empty/loading state if unavailable. */ }
    if (BackendApiService.getToken()) {
      try {
        const user = await BackendApiService.getMe();
        setCurrentUser(user);
        if (['SUPER_ADMIN', 'ADMIN', 'OPERATIONS_MANAGER', 'SALES', 'CONTENT_MANAGER'].includes(user.role)) {
          const enq = await BackendApiService.getEnquiries().catch(() => []);
          setEnquiries(enq);
        } else {
          setEnquiries([]);
        }
      } catch {
        BackendApiService.clearToken();
        setCurrentUser(ANONYMOUS_USER);
      }
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // The booking form can create or sign in to a student account; pick that session up here.
  useEffect(() => {
    const onAuthChanged = () => {
      if (!BackendApiService.getToken()) {
        setCurrentUser(ANONYMOUS_USER);
        return;
      }
      BackendApiService.getMe()
        .then((user) => setCurrentUser(user))
        .catch(() => setCurrentUser(ANONYMOUS_USER));
    };
    window.addEventListener('essor:auth-changed', onAuthChanged);
    return () => window.removeEventListener('essor:auth-changed', onAuthChanged);
  }, []);

  const isAuthenticated = Boolean(currentUser.id && BackendApiService.getToken());

  const handleLogout = async () => {
    await BackendApiService.logout();
    setCurrentUser(ANONYMOUS_USER);
    setEnquiries([]);
    navigateTo('/login');
  };

  const handleOpenEnquiryModal = (service?: string) => {
    setModalPreselectedService(service);
    setIsEnquiryModalOpen(true);
  };

  const handleRoleChange = async (role: UserRole) => {
    try {
      const switched = await BackendApiService.switchRole(role);
      setCurrentUser(switched);
    } catch { /* Role switching is intentionally unavailable without a server response. */ }
  };

  const unreadEnquiriesCount = enquiries.filter(e => e.status === 'NEW').length;

  // Render Admin View
  if (currentPath === '/admin' || currentPath.startsWith('/admin/')) {
    if (!isAuthenticated) {
      return (
        <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0A1A14]">
          <Navbar currentUser={isAuthenticated ? currentUser : null} onLogout={handleLogout}
            currentPath={currentPath}
            onNavigate={navigateTo}
            onOpenEnquiry={handleOpenEnquiryModal}
          />
          <main className="flex-1">
            <LoginPage
              currentUser={currentUser}
              requestedPath={currentPath}
              onLoginSuccess={async (u) => {
                setCurrentUser(u);
                await loadData();
              }}
              onNavigate={navigateTo}
            />
          </main>
          <Footer
            cms={cms}
            onNavigate={navigateTo}
            onOpenEnquiry={handleOpenEnquiryModal}
          />
        </div>
      );
    }

    // The admin panel is for ESSOR staff. Clients, participants, trainers and auditors have
    // their own portals; the server enforces this too, so this only avoids a broken screen.
    if (!ADMIN_PANEL_ROLES.includes(currentUser.role)) {
      const portalPath = getDefaultRouteForRole(currentUser.role);
      return (
        <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0A1A14]">
          <Navbar currentUser={isAuthenticated ? currentUser : null} onLogout={handleLogout} currentPath={currentPath} onNavigate={navigateTo} onOpenEnquiry={handleOpenEnquiryModal} />
          <main className="flex-1 flex items-center justify-center px-4 py-16">
            <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
              <h1 className="text-xl font-bold text-[#012B53]">This area is for ESSOR staff</h1>
              <p className="mt-3 text-sm text-slate-600">
                You are signed in as {currentUser.name || currentUser.email}. Your account uses a different portal.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  onClick={() => navigateTo(portalPath)}
                  className="px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white bg-gradient-to-r from-[#012B53] via-[#0C5A91] to-[#4C8E20] rounded-xl shadow-md cursor-pointer"
                >
                  Open my portal
                </button>
                <button
                  onClick={handleLogout}
                  className="px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#012B53] border border-slate-300 rounded-xl cursor-pointer"
                >
                  Sign out
                </button>
              </div>
            </div>
          </main>
          <Footer cms={cms} onNavigate={navigateTo} onOpenEnquiry={handleOpenEnquiryModal} />
        </div>
      );
    }

    // A section this role cannot use falls back to the dashboard.
    const shownSection = canOpenAdminSection(currentUser.role, adminSection) ? adminSection : 'DASHBOARD';
    return (
      <Suspense fallback={<PageLoading />}>
      <AdminLayout
        currentUser={currentUser}
        activeSection={shownSection}
        onSelectSection={(sec) => {
          setAdminSection(sec);
          if (sec !== 'ENQUIRIES') setSelectedEnquiryId(undefined);
        }}
        onRoleChange={handleRoleChange}
        onExitAdmin={() => navigateTo('/')}
        onLogout={handleLogout}
        onInstantCertificate={() => setInstantCertOpen(true)}
        unreadCount={unreadEnquiriesCount}
      >
        <Suspense fallback={<PageLoading />}>
        {shownSection === 'DASHBOARD' && (
          <AdminDashboard
            enquiries={enquiries}
            services={services}
            courses={courses}
            onSelectEnquiry={(id) => {
              setSelectedEnquiryId(id);
              setAdminSection('ENQUIRIES');
            }}
            onNavigateToSection={(sec) => setAdminSection(sec)}
            role={currentUser.role}
            onInstantCertificate={() => setInstantCertOpen(true)}
          />
        )}

        {shownSection === 'ORGANIZATIONS' && (
          <AdminOrganizations
            currentUser={currentUser}
            onRefresh={loadData}
          />
        )}

        {shownSection === 'VISITS' && (
          <AdminVisits
            currentUser={currentUser}
            onRefresh={loadData}
          />
        )}

        {shownSection === 'CAPA' && (
          <AdminCAPA
            currentUser={currentUser}
            onRefresh={loadData}
          />
        )}

        {shownSection === 'TRAINING_DESK' && <AdminTrainingDesk courses={courses} />}

        {shownSection === 'SESSIONS' && (
          <AdminSessions
            currentUser={currentUser}
            onRefresh={loadData}
          />
        )}

        {shownSection === 'CERTIFICATES' && (
          <AdminCertificates
            currentUser={currentUser}
            onRefresh={loadData}
            onNavigateToVerify={(certNum) => navigateTo(`/verify-certificate?cert=${encodeURIComponent(certNum)}`)}
          />
        )}

        {shownSection === 'ENQUIRIES' && (
          <AdminEnquiries
            enquiries={enquiries}
            currentUser={currentUser}
            onRefresh={loadData}
            selectedEnquiryId={selectedEnquiryId}
          />
        )}

        {shownSection === 'SERVICES' && (
          <AdminServices
            services={services}
            currentUser={currentUser}
            onRefresh={loadData}
          />
        )}

        {shownSection === 'TRAINING' && (
          <AdminTraining
            courses={courses}
            currentUser={currentUser}
            onRefresh={loadData}
          />
        )}

        {shownSection === 'CONTENT' && (
          <AdminContent
            cms={cms}
            currentUser={currentUser}
            onRefresh={loadData}
          />
        )}

        {shownSection === 'AUDIT_LOGS' && (
          <AdminAuditLogs currentUser={currentUser} />
        )}

        {shownSection === 'API_DOCS' && (
          <AdminApiDocs />
        )}

        {instantCertOpen && (
          <InstantCertificateModal
            onClose={() => setInstantCertOpen(false)}
            onIssued={() => { loadData(); }}
            onNavigateToVerify={(certNum) => {
              setInstantCertOpen(false);
              navigateTo(`/verify-certificate?cert=${encodeURIComponent(certNum)}`);
            }}
          />
        )}
        </Suspense>
      </AdminLayout>
      </Suspense>
    );
  }

  // Determine current public route
  let pageContent = null;

  // Protected portals: sign-in required, and each portal only opens for its own kind of account
  // (ESSOR staff may open any of them). The server enforces the same rules on every API call.
  const loginFor = (path: string) => (
    <LoginPage
      currentUser={currentUser}
      requestedPath={path}
      onLoginSuccess={async (u) => {
        setCurrentUser(u);
        await loadData();
      }}
      onNavigate={navigateTo}
    />
  );
  const protectedPortal = (path: string, allowed: UserRole[], render: () => React.ReactNode) => {
    if (!isAuthenticated) return loginFor(path);
    if (!allowed.includes(currentUser.role) && !ADMIN_PANEL_ROLES.includes(currentUser.role)) {
      const own = getDefaultRouteForRole(currentUser.role);
      return (
        <div className="flex min-h-[60vh] items-center justify-center px-4 py-16">
          <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h1 className="text-xl font-bold text-[#012B53]">This page is not part of your account</h1>
            <p className="mt-3 text-sm text-slate-600">
              You are signed in as {currentUser.name || currentUser.email}. Open your own portal to continue.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                onClick={() => navigateTo(own)}
                className="min-h-11 px-5 text-sm font-bold text-white bg-[#012B53] hover:bg-[#0C5A91] rounded-xl cursor-pointer"
              >
                Open my portal
              </button>
              <button
                onClick={handleLogout}
                className="min-h-11 px-5 text-sm font-bold text-[#012B53] border border-slate-300 rounded-xl cursor-pointer"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      );
    }
    return render();
  };

  if (currentPath === '/') {
    pageContent = (
      <HomePage
        cms={cms}
        services={services}
        courses={courses}
        onNavigate={navigateTo}
        onOpenEnquiry={handleOpenEnquiryModal}
      />
    );
  } else if (currentPath === '/about') {
    pageContent = (
      <AboutPage
        cms={cms}
        onNavigate={navigateTo}
        onOpenEnquiry={() => handleOpenEnquiryModal()}
      />
    );
  } else if (currentPath === '/services') {
    pageContent = (
      <ServicesPage
        services={services}
        onNavigate={navigateTo}
        onOpenEnquiry={handleOpenEnquiryModal}
      />
    );
  } else if (currentPath.startsWith('/services/')) {
    const slug = currentPath.replace('/services/', '');
    const matchedService = services.find(s => s.slug === slug);
    pageContent = (
      <ServiceDetailPage
        slug={slug}
        service={matchedService}
        onNavigate={navigateTo}
        onOpenEnquiry={handleOpenEnquiryModal}
      />
    );
  } else if (currentPath === '/standards' || currentPath === '/certifications') {
    pageContent = (
      <StandardsDirectoryPage
        onNavigate={navigateTo}
        onOpenEnquiry={handleOpenEnquiryModal}
      />
    );
  } else if (currentPath.startsWith('/standards/')) {
    const slug = currentPath.replace('/standards/', '');
    pageContent = (
      <StandardDetailPage
        slug={slug}
        onNavigate={navigateTo}
        onOpenEnquiry={handleOpenEnquiryModal}
      />
    );
  } else if (currentPath.startsWith('/certifications/')) {
    const slug = currentPath.replace('/certifications/', '');
    pageContent = (
      <StandardDetailPage
        slug={slug}
        onNavigate={navigateTo}
        onOpenEnquiry={handleOpenEnquiryModal}
      />
    );
  } else if (currentPath === '/training') {
    pageContent = (
      <TrainingPage
        courses={courses}
        onOpenEnquiry={handleOpenEnquiryModal}
        onNavigate={navigateTo}
      />
    );
  } else if (currentPath === '/digital-compliance') {
    pageContent = (
      <DigitalCompliancePage
        onOpenEnquiry={handleOpenEnquiryModal}
        onNavigate={navigateTo}
      />
    );
  } else if (currentPath === '/our-process') {
    pageContent = (
      <ProcessPage
        onOpenEnquiry={handleOpenEnquiryModal}
        onNavigate={navigateTo}
      />
    );
  } else if (currentPath === '/team') {
    pageContent = (
      <TeamPage
        onOpenEnquiry={() => handleOpenEnquiryModal()}
      />
    );
  } else if (currentPath === '/contact') {
    pageContent = (
      <ContactPage
        cms={cms}
        services={services}
        onOpenEnquiryModal={() => handleOpenEnquiryModal()}
        onNavigate={navigateTo}
      />
    );
  } else if (currentPath === '/privacy-policy') {
    pageContent = (
      <LegalPage
        type="PRIVACY"
        cms={cms}
        onNavigate={navigateTo}
      />
    );
  } else if (currentPath === '/terms') {
    pageContent = (
      <LegalPage
        type="TERMS"
        cms={cms}
        onNavigate={navigateTo}
      />
    );
  } else if (currentPath === '/login') {
    pageContent = (
      <LoginPage
        currentUser={currentUser}
        onLoginSuccess={async (u) => {
          setCurrentUser(u);
          await loadData();
        }}
        onNavigate={navigateTo}
      />
    );
  } else if (currentPath === '/search') {
    const params = new URLSearchParams(currentSearch);
    const initialQuery = params.get('q') || '';
    pageContent = (
      <SearchResultsPage
        initialQuery={initialQuery}
        services={services}
        courses={courses}
        onNavigate={navigateTo}
        onOpenEnquiry={handleOpenEnquiryModal}
      />
    );
  } else if (currentPath === '/verify-certificate' || currentPath.startsWith('/verify')) {
    const params = new URLSearchParams(currentSearch);
    const initialCert = params.get('cert') || params.get('id') || '';
    pageContent = (
      <CertificateVerifyPage
        initialCertNumber={initialCert}
        downloadKey={params.get('key') || undefined}
        onNavigate={navigateTo}
      />
    );
  } else if (currentPath === '/client') {
    pageContent = protectedPortal('/client', ['CLIENT_ADMIN', 'CLIENT_STAFF'], () => (
      <ClientPortal
        currentUser={currentUser}
        onNavigate={navigateTo}
        onLogout={handleLogout}
      />
    ));
  } else if (currentPath === '/consultant') {
    pageContent = protectedPortal('/consultant', ['AUDITOR_CONSULTANT'], () => (
      <ConsultantPortal
        currentUser={currentUser}
        onNavigate={navigateTo}
        onLogout={handleLogout}
      />
    ));
  } else if (currentPath === '/trainer') {
    pageContent = protectedPortal('/trainer', ['TRAINER'], () => (
      <TrainerPortal
        currentUser={currentUser}
        onNavigate={navigateTo}
        onLogout={handleLogout}
      />
    ));
  } else if (currentPath === '/participant') {
    pageContent = protectedPortal('/participant', ['PARTICIPANT'], () => (
      <ParticipantPortal
        currentUser={currentUser}
        onNavigate={navigateTo}
        onLogout={handleLogout}
        onProfileUpdated={(u) => setCurrentUser(u)}
        initialTab={new URLSearchParams(currentSearch).get('tab') || undefined}
      />
    ));
  } else if (currentPath === '/cookies') {
    pageContent = (
      <LegalPage
        type="COOKIES"
        cms={cms}
        onNavigate={navigateTo}
      />
    );
  } else {
    // Fallback 404
    pageContent = (
      <div className="py-28 text-center space-y-4 max-w-md mx-auto px-4">
        <h1 className="text-2xl font-bold text-[#012B53]">Page Not Found</h1>
        <p className="text-xs text-neutral-600">The page you requested does not exist or has been relocated.</p>
        <button
          onClick={() => navigateTo('/')}
          className="px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white bg-gradient-to-r from-[#012B53] via-[#0C5A91] to-[#4C8E20] rounded-xl shadow-md cursor-pointer"
        >
          Return to Home
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0A1A14]">
      {/* Top Navigation */}
      <Navbar currentUser={isAuthenticated ? currentUser : null} onLogout={handleLogout}
        currentPath={currentPath}
        onNavigate={navigateTo}
        onOpenEnquiry={handleOpenEnquiryModal}
      />

      {/* Main Page View */}
      <main className="flex-1">
        <Suspense fallback={<PageLoading />}>{pageContent}</Suspense>
      </main>

      {/* Footer */}
      <Footer
        cms={cms}
        onNavigate={navigateTo}
        onOpenEnquiry={handleOpenEnquiryModal}
      />

      {/* Global Interactive Enquiry Modal */}
      <EnquiryModal
        isOpen={isEnquiryModalOpen}
        onClose={() => {
          setIsEnquiryModalOpen(false);
          loadData();
        }}
        preselectedService={modalPreselectedService}
        sourcePage={currentPath}
      />

      {/* Smart Lady Food Safety AI Advisor in Bottom Left */}
      <FoodSafetyAiAdvisor
        onOpenEnquiry={handleOpenEnquiryModal}
        onNavigate={navigateTo}
      />
    </div>
  );
}
