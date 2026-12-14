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
  AttendanceStatus
} from '../types';

const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string) || '';
export const API_ROOT_URL = RAW_BASE_URL.replace(/\/$/, '');
export const API_BASE = API_ROOT_URL ? `${API_ROOT_URL}/api/v1` : '/api/v1';

// Keep JWT bearer token strictly in JavaScript memory (never localStorage or sessionStorage).
let accessToken: string | null = null;

export function getApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return API_ROOT_URL ? `${API_ROOT_URL}${cleanPath}` : cleanPath;
}

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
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
    throw new Error(message);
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
    accessToken = token;
  }

  static clearToken(): void {
    accessToken = null;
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

  static async setupAdmin(payload: { name?: string; email?: string; password: string }): Promise<User> {
    const result = await fetchJSON<{ user: User; token: string }>(`${API_BASE}/auth/setup-admin`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    accessToken = result.token;
    return result.user;
  }

  static async login(email: string, password: string): Promise<User> {
    const result = await fetchJSON<{ user: User; token: string }>(`${API_BASE}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    accessToken = result.token;
    return result.user;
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
    accessToken = result.token;
    return result.user;
  }

  static async logout(): Promise<void> {
    try {
      if (accessToken) {
        await fetchJSON<void>(`${API_BASE}/auth/logout`, { method: 'POST' });
      }
    } finally {
      accessToken = null;
    }
  }

  static async getMe(): Promise<User> {
    return fetchJSON(`${API_BASE}/auth/me`);
  }

  static async switchRole(role: UserRole): Promise<User> {
    const result = await fetchJSON<{ user: User; token: string }>(`${API_BASE}/auth/switch-role`, {
      method: 'POST',
      body: JSON.stringify({ role })
    });
    if (result.token) {
      accessToken = result.token;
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
      body: JSON.stringify(payload)
    });
  }

  static async getMyTrainingBookings(): Promise<Array<{
    id: string;
    registrationNumber: string;
    courseTitle: string;
    status: string;
    emailStatus?: string;
    createdAt: string;
    message: string;
  }>> {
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
