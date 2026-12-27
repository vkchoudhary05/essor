import {
  User,
  UserRole,
  Organization,
  CompanyVisit,
  TrainingSession,
  Certificate,
  CorrectiveAction,
  Enquiry,
  EnquiryCategory,
  EnquiryStatus,
  EmailLogEntry,
  ComplianceDocument,
  ServiceItem,
  TrainingCourse,
  CMSContent,
  AuditLog,
  AttendanceStatus,
  StudentBooking,
  AdminTrainingBooking,
  LiveClassInfo
} from '../types';

const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string) || '';
export const API_ROOT_URL = RAW_BASE_URL.replace(/\/$/, '');
export const API_BASE = API_ROOT_URL ? `${API_ROOT_URL}/api/v1` : '/api/v1';

// The JWT is kept in localStorage so the login survives a reload, a new tab and the round
// trip to PayU / UPI apps (which can come back in a different tab). Tokens still expire
// server-side (8 hours by default) and are revoked on logout; logging out in one tab signs
// out every tab of this site.
const TOKEN_STORAGE_KEY = 'essor-session';

function readStoredToken(): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const saved = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (saved) return saved;
    // One-time move from the older per-tab storage.
    const legacy = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(TOKEN_STORAGE_KEY) : null;
    if (legacy) {
      localStorage.setItem(TOKEN_STORAGE_KEY, legacy);
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
    return legacy;
  } catch {
    return null;
  }
}

let accessToken: string | null = readStoredToken();

function storeToken(token: string | null): void {
  accessToken = token;
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
    if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    /* storage blocked: the session then lasts until the next reload */
  }
}

// Keep tabs in step: a login or logout in another tab applies here too.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== TOKEN_STORAGE_KEY || event.newValue === accessToken) return;
    accessToken = event.newValue;
    window.dispatchEvent(new Event('essor:auth-changed'));
  });
}

export function getApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return API_ROOT_URL ? `${API_ROOT_URL}${cleanPath}` : cleanPath;
}

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  // Remember which token this request carried, so a late 401 cannot sign out a newer login.
  const sentToken = accessToken;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(sentToken ? { Authorization: `Bearer ${sentToken}` } : {}),
      ...(options?.headers || {})
    }
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const contentType = res.headers.get('content-type') || '';
  const rawText = await res.text();
  const trimmed = rawText.trim();
  const looksLikeHtml =
    contentType.includes('text/html') ||
    trimmed.startsWith('<!doctype') ||
    trimmed.startsWith('<!DOCTYPE') ||
    trimmed.startsWith('<html');

  if (!res.ok) {
    let message = res.statusText || 'Request failed';
    if (!looksLikeHtml && trimmed) {
      try {
        const body = JSON.parse(trimmed);
        message = body?.error || body?.message || message;
      } catch {
        message = trimmed.slice(0, 220);
      }
    } else if (looksLikeHtml) {
      message = 'Service temporarily unavailable. Please try again in a moment.';
    }
    // An expired or revoked token: forget it so the app falls back to signed-out.
    // Only when the rejected token is still the current one: a request sent while signed out
    // (or with an older token) that finishes after a fresh login must not log the user out.
    if (res.status === 401 && sentToken && sentToken === accessToken && !url.includes('/auth/login')) {
      storeToken(null);
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('essor:auth-changed'));
    }
    throw Object.assign(new Error(message), { status: res.status });
  }

  if (looksLikeHtml) {
    throw new Error('Booking API is unavailable in static preview mode. Please submit via Contact / Enquiry or email training@essorcompliance.com.');
  }

  if (!trimmed) {
    return undefined as T;
  }

  try {
    return JSON.parse(trimmed) as T;
  } catch {
    throw new Error('Unexpected server response format. Please try again.');
  }
}

export class BackendApiService {
  static getToken(): string | null {
    return accessToken;
  }

  static setToken(token: string | null): void {
    storeToken(token);
  }

  static clearToken(): void {
    storeToken(null);
  }

  /**
   * Health check
   */
  static async checkHealth(): Promise<{ status: string; service: string; version: string; uptimeSeconds: number }> {
    return fetchJSON(`${API_BASE}/health`);
  }

  /**
   * Operational Stats for Dashboard Widgets
   */
  static async getStats(): Promise<{
    totalOrgs: number;
    totalSites: number;
    upcomingVisits: number;
    visitsAwaitingReview: number;
    scheduledSessions: number;
    pendingApprovals: number;
    issuedCerts: number;
    openCapas: number;
    overdueCapas: number;
    newEnquiries: number;
    totalEnquiries: number;
  }> {
    return fetchJSON(`${API_BASE}/stats`);
  }

  /**
   * Auth, First-Run Setup & User Sessions (JWT)
   */
  static async getSetupStatus(): Promise<{
    requiresSetup: boolean;
    defaultAdminEmail: string;
    defaultAdminName: string;
  }> {
    return fetchJSON(`${API_BASE}/auth/setup-status`);
  }

  static async setupAdmin(payload: { name?: string; email?: string; password: string; setupToken?: string }): Promise<User> {
    const result = await fetchJSON<{ user: User; token: string }>(`${API_BASE}/auth/setup-admin`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    storeToken(result.token);
    return result.user;
  }

  /** portal = the login tab used; the server refuses accounts that belong to another tab. */
  static async login(email: string, password: string, portal?: 'STUDENT' | 'COMPANY' | 'ADMIN'): Promise<User> {
    const result = await fetchJSON<{ user: User; token: string }>(`${API_BASE}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({ email, password, ...(portal ? { portal } : {}) })
    });
    storeToken(result.token);
    return result.user;
  }

  /** Forgot password, step 1: emails a 6-digit code (same answer whether or not the account exists). */
  static async requestPasswordReset(email: string): Promise<void> {
    await fetchJSON(`${API_BASE}/auth/forgot-password`, { method: 'POST', body: JSON.stringify({ email }) });
  }

  /** Forgot password, step 2: the emailed code and the new password. */
  static async resetPassword(email: string, code: string, newPassword: string): Promise<void> {
    await fetchJSON(`${API_BASE}/auth/reset-password`, { method: 'POST', body: JSON.stringify({ email, code, newPassword }) });
  }

  static async registerPortalAccount(payload: {
    portalType: 'STUDENT' | 'COMPANY';
    name: string;
    email: string;
    password: string;
    phone?: string;
    organizationName?: string;
  }): Promise<User> {
    const result = await fetchJSON<{ user: User; token: string }>(`${API_BASE}/auth/register`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    storeToken(result.token);
    return result.user;
  }

  static async logout(): Promise<void> {
    try {
      if (accessToken) {
        await fetchJSON<void>(`${API_BASE}/auth/logout`, { method: 'POST' });
      }
    } finally {
      storeToken(null);
    }
  }

  static async getMe(): Promise<User> {
    return fetchJSON(`${API_BASE}/auth/me`);
  }

  /** Updates the signed-in user's own profile (name, phone and learner details only). */
  static async updateMyProfile(payload: Partial<Pick<User,
    'name' | 'phone' | 'educationBackground' | 'country' | 'city' | 'collegeOrCompany' | 'designation'>>): Promise<User> {
    return fetchJSON(`${API_BASE}/auth/me`, { method: 'PATCH', body: JSON.stringify(payload) });
  }

  static async switchRole(role: UserRole): Promise<User> {
    const result = await fetchJSON<{ user: User; token: string }>(`${API_BASE}/auth/switch-role`, {
      method: 'POST',
      body: JSON.stringify({ role })
    });
    if (result.token) {
      storeToken(result.token);
    }
    return result.user;
  }

  static async getUsers(): Promise<User[]> {
    return fetchJSON(`${API_BASE}/auth/users`);
  }

  static async createUser(payload: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    organizationId?: string;
    siteId?: string;
  }): Promise<User> {
    return fetchJSON(`${API_BASE}/auth/users`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  /**
   * Services
   */
  static async getServices(): Promise<ServiceItem[]> {
    return fetchJSON(`${API_BASE}/services`);
  }

  static async saveService(service: ServiceItem, _actor?: User): Promise<ServiceItem> {
    return fetchJSON(`${API_BASE}/services`, {
      method: 'POST',
      body: JSON.stringify(service)
    });
  }

  /**
   * Courses
   */
  static async getCourses(): Promise<TrainingCourse[]> {
    return fetchJSON(`${API_BASE}/courses`);
  }

  static async saveCourse(course: TrainingCourse, _actor?: User): Promise<TrainingCourse> {
    return fetchJSON(`${API_BASE}/courses`, {
      method: 'POST',
      body: JSON.stringify(course)
    });
  }

  static async createStudentTrainingOrder(payload: {
    courseId: string;
    studentName: string;
    studentEmail: string;
    studentPhone: string;
    collegeOrCompany?: string;
    educationBackground?: string;
    country?: string;
    /** Indian state / UT: the GST place of supply. */
    state?: string;
    /** Optional company GSTIN. */
    gstin?: string;
    bookingFor?: 'SELF' | 'COMPANY';
    companyName?: string;
    designation?: string;
  }) {
    return fetchJSON<{
      mode: 'PAYU' | 'DIRECT_RESERVATION';
      registrationNumber: string;
      txnid?: string;
      payuActionUrl?: string;
      payuParams?: Record<string, string>;
      amount: number;
      currency: string;
      courseTitle: string;
      priceLabel: string;
      emailStatus?: 'SENT' | 'QUEUED_NO_SMTP' | 'FAILED';
      emailFrom?: string;
      message?: string;
    }>(`${API_BASE}/training/registrations/order`, {
      method: 'POST',
      // PayU sends the student back to this exact origin, where their login is stored.
      body: JSON.stringify({ ...payload, returnOrigin: typeof window !== 'undefined' ? window.location.origin : undefined })
    });
  }

  /** Current state of a PayU payment; the server re-checks it with PayU. */
  static async getPayuPaymentStatus(txnid: string): Promise<{
    state: 'success' | 'cancelled' | 'failed' | 'pending';
    txnid?: string;
    reg?: string;
    course?: string;
    amount?: string;
    mail?: string;
    reason?: string;
  }> {
    return fetchJSON(`${API_BASE}/training/payu/status/${encodeURIComponent(txnid)}`);
  }

  /** Admin training desk: every booking, plus the Zoom class saved for each course. */
  static async getAdminTrainingBookings(): Promise<{ bookings: AdminTrainingBooking[]; liveClasses: Record<string, LiveClassInfo> }> {
    return fetchJSON(`${API_BASE}/training/admin/bookings`);
  }

  static async saveCourseLiveClass(
    courseId: string,
    payload: LiveClassInfo & { notify?: boolean }
  ): Promise<{ liveClass: LiveClassInfo; emailed: number; queued: number; failed: number }> {
    return fetchJSON(`${API_BASE}/training/admin/courses/${encodeURIComponent(courseId)}/live-class`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  }

  static async markTrainingBookingPaid(reference: string): Promise<AdminTrainingBooking> {
    return fetchJSON(`${API_BASE}/training/admin/bookings/${encodeURIComponent(reference)}/mark-paid`, { method: 'POST' });
  }

  static async issueBookingCertificate(
    reference: string
  ): Promise<{ certificate: Certificate; alreadyIssued: boolean; emailStatus?: string }> {
    return fetchJSON(`${API_BASE}/training/admin/bookings/${encodeURIComponent(reference)}/certificate`, { method: 'POST' });
  }

  /** Instant certificate: issue one straight away from a name and a course. */
  static async issueInstantCertificate(input: {
    participantName: string;
    participantEmail?: string;
    organizationName?: string;
    courseId?: string;
    courseTitle?: string;
    completionDate?: string;
    issueDate?: string;
    durationHours?: number;
    sendEmail?: boolean;
  }): Promise<{ certificate: Certificate; alreadyIssued: boolean; emailStatus?: string }> {
    return fetchJSON(`${API_BASE}/training/admin/certificates/instant`, {
      method: 'POST',
      body: JSON.stringify(input)
    });
  }

  static async getMyTrainingBookings(): Promise<StudentBooking[]> {
    return fetchJSON(`${API_BASE}/training/my-bookings`);
  }

  /**
   * Enquiries Pipeline & Email Dispatch Logs
   */
  static async getEnquiries(): Promise<Enquiry[]> {
    return fetchJSON(`${API_BASE}/enquiries`);
  }

  static async getEmailLogs(): Promise<EmailLogEntry[]> {
    return fetchJSON(`${API_BASE}/enquiries/email-logs`);
  }

  static async getSmtpStatus(): Promise<{ configured: boolean; host: string | null; port: number }> {
    return fetchJSON(`${API_BASE}/enquiries/smtp-status`);
  }

  static async retryEmailLog(id: string): Promise<EmailLogEntry> {
    return fetchJSON(`${API_BASE}/enquiries/email-logs/${id}/retry`, {
      method: 'POST'
    });
  }

  static async retryQueuedEmails(): Promise<{ attempted: number; sent: number; failed: number }> {
    return fetchJSON(`${API_BASE}/enquiries/email-logs/retry-queued`, {
      method: 'POST'
    });
  }

  static async createEnquiry(payload: {
    name: string;
    email: string;
    phone?: string;
    companyName: string;
    industry?: string;
    facilitySize?: string;
    serviceId?: string;
    serviceTitle?: string;
    auditStandard?: string;
    category?: EnquiryCategory;
    enquiryType?: string;
    preferredContactMethod?: 'EMAIL' | 'PHONE' | 'EITHER';
    message: string;
    sourcePage?: string;
    privacyAcknowledged: boolean;
  }): Promise<{
    enquiry: Enquiry;
    referenceNumber: string;
    emailStatus?: 'SENT' | 'QUEUED_NO_SMTP' | 'FAILED';
    emailFrom?: string;
  }> {
    return fetchJSON(`${API_BASE}/enquiries`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  /** Company brochure: emailed to the visitor (the link comes back only if the email failed). */
  static async requestBrochure(payload: { email: string; name?: string; phone?: string; company?: string; college?: string; visitorType?: 'BUSINESS' | 'STUDENT'; consent: boolean; source?: string }) {
    return fetchJSON<{ emailed: boolean; alreadySent?: boolean; downloadUrl?: string; sizeMb: number }>(`${API_BASE}/brochure/request`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  static async requestStudentGuidance(payload: Record<string, string>) {
    return fetchJSON<{ referenceNumber: string; message: string }>(`${API_BASE}/guidance/student`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  static async requestAuditConsultation(payload: Record<string, string>) {
    return fetchJSON<{ referenceNumber: string; message: string }>(`${API_BASE}/guidance/audit-request`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  static async createCompanyGuidanceOrder(payload: Record<string, string>) {
    return fetchJSON<{
      referenceNumber: string;
      razorpayKeyId: string;
      orderId: string;
      amount: number;
      currency: string;
      name: string;
      description: string;
    }>(`${API_BASE}/guidance/company/order`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  static async verifyCompanyGuidancePayment(payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) {
    return fetchJSON<{ success: boolean; message: string }>(`${API_BASE}/guidance/company/verify-payment`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  static async updateEnquiryStatus(
    enquiryId: string,
    status: EnquiryStatus,
    _actor?: User,
    reason?: string
  ): Promise<Enquiry> {
    return fetchJSON<Enquiry>(`${API_BASE}/enquiries/${enquiryId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reason })
    });
  }

  static async addEnquiryNote(enquiryId: string, noteText: string, _actor?: User): Promise<Enquiry> {
    return fetchJSON<Enquiry>(`${API_BASE}/enquiries/${enquiryId}/notes`, {
      method: 'POST',
      body: JSON.stringify({ note: noteText })
    });
  }

  static async assignEnquiry(enquiryId: string, assignedTo: string, _actor?: User): Promise<Enquiry> {
    return fetchJSON<Enquiry>(`${API_BASE}/enquiries/${enquiryId}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ assignedTo })
    });
  }

  static async exportEnquiriesCsv(): Promise<void> {
    const res = await fetch(`${API_BASE}/enquiries/export/csv`, {
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {}
    });
    if (!res.ok) {
      throw new Error('Failed to export enquiries CSV');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `essor_enquiries_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  /**
   * Organizations & Sites
   */
  static async getOrganizations(): Promise<Organization[]> {
    return fetchJSON(`${API_BASE}/organizations`);
  }

  static async saveOrganization(org: Organization, _actor?: User): Promise<Organization> {
    return fetchJSON<Organization>(`${API_BASE}/organizations`, {
      method: 'POST',
      body: JSON.stringify(org)
    });
  }

  /**
   * Visits & Inspections
   */
  static async getVisits(): Promise<CompanyVisit[]> {
    return fetchJSON(`${API_BASE}/visits`);
  }

  static async saveVisit(visit: CompanyVisit, _actor?: User): Promise<CompanyVisit> {
    return fetchJSON<CompanyVisit>(`${API_BASE}/visits`, {
      method: 'POST',
      body: JSON.stringify(visit)
    });
  }

  static async submitVisitInspection(visit: CompanyVisit, _actor?: User): Promise<CompanyVisit> {
    return fetchJSON<CompanyVisit>(`${API_BASE}/visits`, {
      method: 'POST',
      body: JSON.stringify({ ...visit, status: 'SUBMITTED_FOR_REVIEW' })
    });
  }

  static async reviewVisit(
    visitId: string,
    decision: 'APPROVED' | 'REJECTED' | 'REVISE',
    notes: string,
    _actor?: User
  ): Promise<CompanyVisit> {
    return fetchJSON<CompanyVisit>(`${API_BASE}/visits/${visitId}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ decision, notes })
    });
  }

  /**
   * CAPA
   */
  static async getCAPAs(): Promise<CorrectiveAction[]> {
    return fetchJSON(`${API_BASE}/capa`);
  }

  static async saveCAPA(capa: CorrectiveAction, _actor?: User): Promise<CorrectiveAction> {
    return fetchJSON<CorrectiveAction>(`${API_BASE}/capa`, {
      method: 'POST',
      body: JSON.stringify(capa)
    });
  }

  static async submitCAPAEvidence(
    capaId: string,
    filename: string,
    notes: string,
    _actor?: User
  ): Promise<CorrectiveAction> {
    return fetchJSON<CorrectiveAction>(`${API_BASE}/capa/${capaId}/evidence`, {
      method: 'POST',
      body: JSON.stringify({ filename, notes })
    });
  }

  static async reviewCAPA(
    capaId: string,
    decision: 'APPROVED' | 'REJECTED',
    comments: string,
    _actor?: User
  ): Promise<CorrectiveAction> {
    return fetchJSON<CorrectiveAction>(`${API_BASE}/capa/${capaId}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ decision, comments })
    });
  }

  /**
   * Training Sessions & Certificates
   */
  static async getSessions(): Promise<TrainingSession[]> {
    return fetchJSON(`${API_BASE}/training/sessions`);
  }

  static async saveSession(session: TrainingSession, _actor?: User): Promise<TrainingSession> {
    return fetchJSON<TrainingSession>(`${API_BASE}/training/sessions`, {
      method: 'POST',
      body: JSON.stringify(session)
    });
  }

  static async enrollParticipant(
    sessionId: string,
    name: string,
    email: string,
    _actor?: User
  ): Promise<TrainingSession> {
    return fetchJSON<TrainingSession>(`${API_BASE}/training/sessions/${sessionId}/enroll`, {
      method: 'POST',
      body: JSON.stringify({ participantName: name, participantEmail: email })
    });
  }

  static async recordAttendance(
    sessionId: string,
    enrollmentId: string,
    status: AttendanceStatus,
    _actor?: User
  ): Promise<TrainingSession> {
    return fetchJSON<TrainingSession>(
      `${API_BASE}/training/sessions/${sessionId}/enrollments/${enrollmentId}/attendance`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status })
      }
    );
  }

  static async recordAssessment(
    sessionId: string,
    enrollmentId: string,
    score: number,
    remarks: string,
    _actor?: User
  ): Promise<TrainingSession> {
    return fetchJSON<TrainingSession>(
      `${API_BASE}/training/sessions/${sessionId}/enrollments/${enrollmentId}/assessment`,
      {
        method: 'PATCH',
        body: JSON.stringify({ score, remarks })
      }
    );
  }

  static async approveCompletionAndIssueCertificate(
    sessionId: string,
    enrollmentId: string,
    _actor?: User
  ): Promise<{ session: TrainingSession; certificate: Certificate }> {
    return fetchJSON<{ session: TrainingSession; certificate: Certificate }>(
      `${API_BASE}/training/sessions/${sessionId}/enrollments/${enrollmentId}/approve-issue`,
      {
        method: 'POST'
      }
    );
  }

  static async getCertificates(): Promise<Certificate[]> {
    return fetchJSON(`${API_BASE}/certificates`);
  }

  static async searchCertificates(query: string): Promise<{
    query: string;
    results: Array<{
      id: string;
      certificateNumber: string;
      participantName: string;
      organizationName: string;
      courseTitle: string;
      issueDate: string;
      durationHours: number;
      status: string;
    }>;
  }> {
    return fetchJSON(`${API_BASE}/certificates/search?q=${encodeURIComponent(query)}`);
  }

  static async verifyCertificate(certNumber: string): Promise<{ valid: boolean; certificate: Certificate }> {
    return fetchJSON(`${API_BASE}/certificates/verify?cert=${encodeURIComponent(certNumber)}`);
  }

  /** Private link from the certificate email: downloads without signing in. */
  static async getCertificateWithKey(certNumber: string, key: string): Promise<Certificate> {
    const result = await fetchJSON<{ certificate: Certificate }>(`${API_BASE}/certificates/download`, {
      method: 'POST',
      body: JSON.stringify({ cert: certNumber, key })
    });
    return result.certificate;
  }

  static async revokeCertificate(certId: string, reason: string, _actor?: User): Promise<Certificate> {
    return fetchJSON<Certificate>(`${API_BASE}/certificates/${certId}/revoke`, {
      method: 'PATCH',
      body: JSON.stringify({ reason })
    });
  }

  /**
   * Compliance Documents
   */
  static async getDocuments(): Promise<ComplianceDocument[]> {
    return fetchJSON(`${API_BASE}/documents`);
  }

  static async saveDocument(doc: Partial<ComplianceDocument>): Promise<ComplianceDocument> {
    return fetchJSON(`${API_BASE}/documents`, {
      method: 'POST',
      body: JSON.stringify(doc)
    });
  }

  /**
   * CMS & Audit Logs
   */
  static async getCMSContent(): Promise<CMSContent> {
    return fetchJSON(`${API_BASE}/cms`);
  }

  /** Live Google rating and latest reviews (empty until the server has a Places API key). */
  static async getGoogleReviews(): Promise<GoogleReviewsPayload> {
    return fetchJSON(`${API_BASE}/reviews/google`);
  }

  static async saveCMSContent(content: CMSContent, _actor?: User): Promise<CMSContent> {
    return fetchJSON<CMSContent>(`${API_BASE}/cms`, {
      method: 'PUT',
      body: JSON.stringify(content)
    });
  }

  static async getAuditLogs(): Promise<AuditLog[]> {
    return fetchJSON(`${API_BASE}/audit-logs`);
  }
}

export interface GoogleReviewsPayload {
  configured: boolean;
  source?: 'business-profile' | 'places';
  placeName?: string;
  rating?: number;
  totalReviews?: number;
  mapsUrl?: string;
  writeReviewUrl?: string;
  reviews: Array<{
    author: string;
    authorUrl?: string;
    authorPhoto?: string;
    rating: number;
    text: string;
    translated?: boolean;
    relativeTime?: string;
    publishTime?: string;
    googleMapsUri?: string;
    flagUri?: string;
    ownerReply?: string;
  }>;
  fetchedAt?: string;
}
