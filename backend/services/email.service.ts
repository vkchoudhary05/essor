import nodemailer from 'nodemailer';
import { randomUUID } from 'crypto';
import { ServerStore } from '../store';
import { isMySqlConnected } from '../config/database';
import { records } from '../repositories/mysql-record.repository';
import { enquiries } from '../repositories/enquiry.repository';
import { EmailLogEntry, EnquiryCategory } from '../types';

/** Email log entries returned to the admin screen (and kept in the JSON fallback store). */
const MAX_LISTED_EMAIL_LOGS = 500;

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface SendEnquiryEmailInput {
  enquiryId?: string;
  referenceNumber: string;
  category: EnquiryCategory;
  recipientName: string;
  recipientEmail: string;
  phone?: string;
  organizationOrCollege?: string;
  subjectTopic?: string;
  standardOrCourse?: string;
  message: string;
  sourcePage?: string;
}

/** Online class details (Zoom) that paid students receive. Never shown publicly. */
export interface LiveClassInfo {
  joinUrl: string;
  meetingId?: string;
  passcode?: string;
  /** Free text, e.g. "Mon 14 Dec 2026 · 10:00 AM – 1:00 PM IST". */
  classTime?: string;
  notes?: string;
}

function liveClassHtml(live: LiveClassInfo): string {
  const url = escapeHtml(live.joinUrl);
  return `
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px; padding: 16px; margin: 18px 0;">
            <p style="margin: 0 0 8px; font-size: 13px; font-weight: 700; color: #012B53;">Your online class (Zoom)</p>
            <table cellpadding="4" cellspacing="0" style="font-size: 13px; border-collapse: collapse;">
              ${live.classTime ? `<tr><td style="color: #64748b; padding-right: 12px;">When</td><td><strong>${escapeHtml(live.classTime)}</strong></td></tr>` : ''}
              ${live.meetingId ? `<tr><td style="color: #64748b; padding-right: 12px;">Meeting ID</td><td><strong>${escapeHtml(live.meetingId)}</strong></td></tr>` : ''}
              ${live.passcode ? `<tr><td style="color: #64748b; padding-right: 12px;">Passcode</td><td><strong>${escapeHtml(live.passcode)}</strong></td></tr>` : ''}
            </table>
            <p style="margin: 12px 0 0;">
              <a href="${url}" style="display: inline-block; background: #0C5A91; color: #ffffff; text-decoration: none; font-weight: 700; padding: 10px 18px; border-radius: 8px;">Join Zoom class</a>
            </p>
            <p style="margin: 8px 0 0; font-size: 12px; color: #64748b; word-break: break-all;">Link: ${url}</p>
            ${live.notes ? `<p style="margin: 8px 0 0; font-size: 12px; color: #334155;">${escapeHtml(live.notes)}</p>` : ''}
          </div>`;
}

function liveClassText(live: LiveClassInfo): string {
  return [
    'Your online class (Zoom):',
    live.classTime ? `When: ${live.classTime}` : '',
    `Join link: ${live.joinUrl}`,
    live.meetingId ? `Meeting ID: ${live.meetingId}` : '',
    live.passcode ? `Passcode: ${live.passcode}` : '',
    live.notes || ''
  ]
    .filter(Boolean)
    .join('\n');
}

export interface SendEnquiryEmailResult {
  status: 'SENT' | 'QUEUED_NO_SMTP' | 'FAILED';
  fromAddress: string;
  notifyAddress: string;
  error?: string;
}

export function classifyEnquiryCategory(hints: {
  category?: string;
  enquiryType?: string;
  sourcePage?: string;
  serviceTitle?: string;
  auditStandard?: string;
  message?: string;
}): EnquiryCategory {
  const explicit = (hints.category || hints.enquiryType || '').toUpperCase();
  if (explicit === 'STUDENT_TRAINING' || explicit === 'STUDENT' || explicit === 'TRAINING') {
    return 'STUDENT_TRAINING';
  }
  if (explicit === 'BUSINESS' || explicit === 'AUDIT' || explicit === 'COMPANY') {
    return 'BUSINESS';
  }

  const combined = [
    hints.sourcePage,
    hints.serviceTitle,
    hints.auditStandard,
    hints.message
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (
    combined.includes('/training') ||
    combined.includes('student course') ||
    combined.includes('student guidance') ||
    combined.includes('student registration') ||
    combined.includes('fostac') ||
    combined.includes('training & capability') ||
    combined.includes('college') ||
    combined.includes('career guidance')
  ) {
    return 'STUDENT_TRAINING';
  }

  return 'BUSINESS';
}

export class EmailService {
  private static resolveFromHeader(displayName: string, mailbox: string, user?: string, explicitFrom?: string): string {
    if (explicitFrom?.trim()) return explicitFrom.trim();
    if (user && user.includes('@')) {
      const userDomain = user.split('@')[1]?.toLowerCase();
      const mailboxDomain = mailbox.split('@')[1]?.toLowerCase();
      if (userDomain && mailboxDomain && userDomain !== mailboxDomain) {
        return `${displayName} <${user}>`;
      }
    }
    return `${displayName} <${mailbox}>`;
  }

  private static getMailboxConfig(category: EnquiryCategory) {
    const cms = ServerStore.getState().cms;
    const host = process.env.SMTP_HOST?.trim();
    const port = Number(process.env.SMTP_PORT || 587);
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;

    if (category === 'STUDENT_TRAINING') {
      const mailbox = process.env.TRAINING_NOTIFY_EMAIL?.trim() || cms.trainingEmail || 'training@essorcompliance.com';
      const user = process.env.SMTP_TRAINING_USER?.trim() || process.env.SMTP_USER?.trim();
      const pass = process.env.SMTP_TRAINING_PASS?.trim() || process.env.SMTP_PASS?.trim();
      const from = this.resolveFromHeader('ESSOR Compliance Academy', mailbox, user, process.env.SMTP_TRAINING_FROM);
      return { host, port, secure, user, pass, from, notifyAddress: mailbox };
    }

    const mailbox = process.env.BUSINESS_NOTIFY_EMAIL?.trim() || cms.businessEmail || 'business@essorcompliance.com';
    const user = process.env.SMTP_BUSINESS_USER?.trim() || process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_BUSINESS_PASS?.trim() || process.env.SMTP_PASS?.trim();
    const from = this.resolveFromHeader('ESSOR Business Desk', mailbox, user, process.env.SMTP_BUSINESS_FROM);
    return { host, port, secure, user, pass, from, notifyAddress: mailbox };
  }

  static getSmtpStatus() {
    const host = process.env.SMTP_HOST?.trim();
    const user = process.env.SMTP_TRAINING_USER?.trim() || process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_TRAINING_PASS?.trim() || process.env.SMTP_PASS?.trim();
    return {
      configured: Boolean(host && user && pass),
      host: host || null,
      port: Number(process.env.SMTP_PORT || 587)
    };
  }

  static async getEmailLogs(): Promise<EmailLogEntry[]> {
    const logs = (await records.emailLogs.list()) as EmailLogEntry[];
    return logs
      .slice(0, MAX_LISTED_EMAIL_LOGS)
      .map(({ htmlBody: _h, textBody: _t, ...rest }) => ({ ...rest }));
  }

  /**
   * Stores an email log entry (MySQL when connected, otherwise the JSON store).
   * Logging must never break the request that sent the email, so failures are only reported.
   */
  private static async appendLog(entry: EmailLogEntry): Promise<void> {
    try {
      await records.emailLogs.save(entry, { email: entry.toAddress, status: entry.status });
      if (!isMySqlConnected()) {
        const state = ServerStore.getState();
        if (state.emailLogs.length > MAX_LISTED_EMAIL_LOGS) {
          state.emailLogs.length = MAX_LISTED_EMAIL_LOGS;
          ServerStore.saveState();
        }
      }
    } catch (error) {
      console.error('[EmailService] Could not store email log entry:', error);
    }
  }

  static async sendEnquiryEmails(input: SendEnquiryEmailInput): Promise<SendEnquiryEmailResult> {
    const cfg = this.getMailboxConfig(input.category);
    const isTraining = input.category === 'STUDENT_TRAINING';

    const customerSubject = isTraining
      ? `ESSOR Training Desk | Registration & Enquiry Received (${input.referenceNumber})`
      : `ESSOR Business Desk | Consultation Enquiry Received (${input.referenceNumber})`;

    const internalSubject = isTraining
      ? `[Student / Training Lead] ${input.referenceNumber} - ${input.recipientName}`
      : `[Business Enquiry] ${input.referenceNumber} - ${input.organizationOrCollege || input.recipientName}`;

    const safeName = escapeHtml(input.recipientName);
    const safeRef = escapeHtml(input.referenceNumber);
    const safeOrg = escapeHtml(input.organizationOrCollege || 'Not specified');
    const safeTopic = escapeHtml(input.subjectTopic || (isTraining ? 'Food Safety Training & Certification' : 'Audit & Compliance Consulting'));
    const safeStandard = escapeHtml(input.standardOrCourse || 'General');
    const safeMessage = escapeHtml(input.message).replace(/\n/g, '<br/>');
    const safeEmail = escapeHtml(input.recipientEmail);
    const safePhone = escapeHtml(input.phone || 'Not provided');
    const safeMailbox = escapeHtml(cfg.notifyAddress);

    const customerHtml = `
      <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 640px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background: #012B53; color: #ffffff; padding: 20px 24px;">
          <h2 style="margin: 0; font-size: 18px;">ESSOR Compliance Solutions</h2>
          <p style="margin: 4px 0 0; font-size: 12px; color: #a4d65e;">
            ${isTraining ? 'Capability Academy & Student Training Desk' : 'Corporate Food Safety & Audit Advisory Desk'}
          </p>
        </div>
        <div style="padding: 24px; font-size: 14px; line-height: 1.6;">
          <p>Dear ${safeName},</p>
          <p>Thank you for contacting ESSOR Compliance Solutions. Your ${isTraining ? 'training enquiry' : 'business consultation enquiry'} has been recorded with our team.</p>
          <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px 16px; margin: 16px 0;">
            <div><strong>Reference Number:</strong> ${safeRef}</div>
            <div><strong>Desk:</strong> ${isTraining ? 'Training & Student Support' : 'Business & Audit Advisory'} (${safeMailbox})</div>
            <div><strong>Organisation / College:</strong> ${safeOrg}</div>
            <div><strong>Program / Service:</strong> ${safeTopic}</div>
            <div><strong>Standard / Course:</strong> ${safeStandard}</div>
          </div>
          <p><strong>Submitted details:</strong><br/>${safeMessage}</p>
          <p>A specialist from our ${isTraining ? 'training academy' : 'audit consulting team'} will respond shortly. You can reply directly to this email (<a href="mailto:${safeMailbox}">${safeMailbox}</a>) with your reference number.</p>
          <p style="margin-top: 24px; font-size: 12px; color: #64748b;">
            Warm regards,<br/>
            <strong>ESSOR Compliance Solutions</strong><br/>
            IT Park, Sahastradhara Road, Dehradun, Uttarakhand | +91 63958 43850
          </p>
        </div>
      </div>
    `;

    const internalHtml = `
      <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 640px;">
        <h3>New ${isTraining ? 'Student / Training' : 'Business / Audit'} Submission: ${safeRef}</h3>
        <table cellpadding="6" cellspacing="0" border="1" style="border-collapse: collapse; border-color: #cbd5e1; font-size: 13px;">
          <tr><td><strong>Name</strong></td><td>${safeName}</td></tr>
          <tr><td><strong>Email</strong></td><td>${safeEmail}</td></tr>
          <tr><td><strong>Phone</strong></td><td>${safePhone}</td></tr>
          <tr><td><strong>Company / College</strong></td><td>${safeOrg}</td></tr>
          <tr><td><strong>Service / Program</strong></td><td>${safeTopic}</td></tr>
          <tr><td><strong>Standard / Course</strong></td><td>${safeStandard}</td></tr>
          <tr><td><strong>Source Page</strong></td><td>${escapeHtml(input.sourcePage || '/')}</td></tr>
          <tr><td><strong>Message</strong></td><td>${safeMessage}</td></tr>
        </table>
      </div>
    `;

    const customerText = `Dear ${input.recipientName},\n\nThank you for contacting ESSOR Compliance Solutions.\nReference Number: ${input.referenceNumber}\nProgram/Service: ${input.subjectTopic || ''}\n\nRegards,\nESSOR Compliance Solutions (${cfg.notifyAddress})`;

    if (!cfg.host || !cfg.user || !cfg.pass) {
      await this.appendLog({
        id: `mail-${randomUUID()}`,
        enquiryId: input.enquiryId,
        referenceNumber: input.referenceNumber,
        category: input.category,
        fromAddress: cfg.from,
        toAddress: input.recipientEmail,
        notifyAddress: cfg.notifyAddress,
        subject: customerSubject,
        textBody: customerText,
        htmlBody: customerHtml,
        status: 'QUEUED_NO_SMTP',
        error: 'SMTP credentials not configured in environment (.env)',
        createdAt: new Date().toISOString()
      });
      return {
        status: 'QUEUED_NO_SMTP',
        fromAddress: cfg.from,
        notifyAddress: cfg.notifyAddress
      };
    }

    try {
      const transporter = nodemailer.createTransport({
        host: cfg.host,
        port: cfg.port,
        secure: cfg.secure,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        auth: {
          user: cfg.user,
          pass: cfg.pass
        }
      });

      const customerInfo = await transporter.sendMail({
        from: cfg.from,
        to: input.recipientEmail,
        replyTo: cfg.notifyAddress,
        subject: customerSubject,
        html: customerHtml,
        text: `Dear ${input.recipientName},\n\nThank you for contacting ESSOR Compliance Solutions.\nReference Number: ${input.referenceNumber}\nProgram/Service: ${input.subjectTopic || ''}\n\nRegards,\nESSOR Compliance Solutions (${cfg.notifyAddress})`
      });

      // Notify the respective internal mailbox (training@ or business@)
      await transporter.sendMail({
        from: cfg.from,
        to: cfg.notifyAddress,
        replyTo: input.recipientEmail,
        subject: internalSubject,
        html: internalHtml,
        text: `New lead ${input.referenceNumber} from ${input.recipientName} (${input.recipientEmail}, ${input.phone || 'N/A'}).\nCompany/College: ${input.organizationOrCollege || 'N/A'}\nMessage:\n${input.message}`
      });

      await this.appendLog({
        id: `mail-${randomUUID()}`,
        enquiryId: input.enquiryId,
        referenceNumber: input.referenceNumber,
        category: input.category,
        fromAddress: cfg.from,
        toAddress: input.recipientEmail,
        notifyAddress: cfg.notifyAddress,
        subject: customerSubject,
        textBody: customerText,
        htmlBody: customerHtml,
        status: 'SENT',
        messageId: customerInfo.messageId,
        createdAt: new Date().toISOString()
      });

      return {
        status: 'SENT',
        fromAddress: cfg.from,
        notifyAddress: cfg.notifyAddress
      };
    } catch (error: any) {
      const message = error?.message || 'SMTP delivery failed';
      console.error('[EmailService] Failed to send email:', message);
      await this.appendLog({
        id: `mail-${randomUUID()}`,
        enquiryId: input.enquiryId,
        referenceNumber: input.referenceNumber,
        category: input.category,
        fromAddress: cfg.from,
        toAddress: input.recipientEmail,
        notifyAddress: cfg.notifyAddress,
        subject: customerSubject,
        textBody: customerText,
        htmlBody: customerHtml,
        status: 'FAILED',
        error: message,
        createdAt: new Date().toISOString()
      });
      return {
        status: 'FAILED',
        fromAddress: cfg.from,
        notifyAddress: cfg.notifyAddress,
        error: message
      };
    }
  }

  static async sendTrainingConfirmationEmail(input: {
    enquiryId?: string;
    registrationNumber: string;
    studentName: string;
    studentEmail: string;
    studentPhone?: string;
    collegeOrCompany?: string;
    courseTitle: string;
    duration?: string;
    trainingDate?: string;
    priceLabel: string;
    paymentMode: 'PAYU' | 'DIRECT_RESERVATION';
    paymentStatus: 'PAID' | 'RESERVED';
    transactionId?: string;
    payuMihpayId?: string;
    /** Included for paid bookings when the admin has set the course's Zoom class. */
    liveClass?: LiveClassInfo;
  }): Promise<SendEnquiryEmailResult> {
    const cfg = this.getMailboxConfig('STUDENT_TRAINING');
    const isPaid = input.paymentStatus === 'PAID';
    const viaPayu = input.paymentMode === 'PAYU';
    const live = isPaid && input.liveClass?.joinUrl ? input.liveClass : undefined;

    const customerSubject = isPaid
      ? `ESSOR Academy | Payment & Seat Confirmed (${input.registrationNumber}) — ${input.courseTitle}`
      : `ESSOR Academy | Training Seat Reserved (${input.registrationNumber}) — ${input.courseTitle}`;

    const internalSubject = isPaid
      ? `[PayU Paid Booking] ${input.registrationNumber} — ${input.studentName} (${input.priceLabel})`
      : `[Training Seat Reserved] ${input.registrationNumber} — ${input.studentName} (${input.priceLabel})`;

    const safeName = escapeHtml(input.studentName);
    const safeEmail = escapeHtml(input.studentEmail);
    const safePhone = escapeHtml(input.studentPhone || 'Not provided');
    const safeOrg = escapeHtml(input.collegeOrCompany || 'Individual / Student Learner');
    const safeReg = escapeHtml(input.registrationNumber);
    const safeCourse = escapeHtml(input.courseTitle);
    const safeDuration = escapeHtml(input.duration || 'Scheduled Program');
    const safeBatch = escapeHtml(input.trainingDate || 'Next Live Batch');
    const safePrice = escapeHtml(input.priceLabel);
    const safeMailbox = escapeHtml(cfg.notifyAddress);
    const safeTxn = escapeHtml(input.transactionId || 'Pending Payment Link');
    const safeMih = escapeHtml(input.payuMihpayId || '');

    const customerHtml = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; max-width: 640px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; background: #ffffff;">
        <div style="background: #012B53; color: #ffffff; padding: 24px;">
          <p style="margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #a4d65e;">
            ESSOR Capability Academy · ${isPaid ? 'Payment Verified' : 'Seat Reserved'}
          </p>
          <h2 style="margin: 6px 0 0; font-size: 20px;">Training Registration Confirmation</h2>
        </div>

        <div style="padding: 24px; font-size: 14px; line-height: 1.6;">
          <p style="margin-top: 0;">Dear ${safeName},</p>
          <p>
            ${
              isPaid
                ? `Your payment of <strong>${safePrice}</strong>${viaPayu ? ' via <strong>PayU</strong>' : ''} has been ${viaPayu ? 'verified' : 'received'} and your seat is confirmed for <strong>${safeCourse}</strong>.`
                : `Your seat and special batch fee of <strong>${safePrice}</strong> have been reserved for <strong>${safeCourse}</strong>.`
            }
          </p>

          <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 16px; margin: 18px 0;">
            <table cellpadding="5" cellspacing="0" width="100%" style="font-size: 13px; border-collapse: collapse;">
              <tr><td style="color: #64748b; width: 42%;">Registration Number</td><td><strong style="color: #012B53;">${safeReg}</strong></td></tr>
              <tr><td style="color: #64748b;">Course Title</td><td><strong>${safeCourse}</strong></td></tr>
              <tr><td style="color: #64748b;">Duration &amp; Batch</td><td>${safeDuration} · ${safeBatch}</td></tr>
              <tr><td style="color: #64748b;">Fee ${isPaid ? 'Paid' : 'Locked'}</td><td><strong style="color: #166534;">${safePrice}</strong> (${isPaid ? (viaPayu ? 'Paid via PayU' : 'Paid') : 'Offer Reserved'})</td></tr>
              ${isPaid && viaPayu ? `<tr><td style="color: #64748b;">PayU Transaction ID</td><td><code>${safeTxn}</code>${safeMih ? ` / PayU Ref: <code>${safeMih}</code>` : ''}</td></tr>` : ''}
              <tr><td style="color: #64748b;">Organisation / College</td><td>${safeOrg}</td></tr>
            </table>
          </div>

          ${live ? liveClassHtml(live) : ''}

          <h3 style="font-size: 14px; color: #012B53; margin: 20px 0 10px;">What happens next</h3>
          <ol style="margin: 0; padding-left: 18px; color: #334155; font-size: 13px;">
            <li style="margin-bottom: 8px;"><strong>Step 1 (Completed):</strong> Registration receipt &amp; seat ID (<code>${safeReg}</code>) sent to <strong>${safeEmail}</strong>.</li>
            <li style="margin-bottom: 8px;"><strong>Step 2 (Before the class):</strong> ${
              live
                ? 'Your Zoom link is above and in your Student Portal. Join 10 minutes early.'
                : `Your Zoom joining link will be emailed from <strong>${safeMailbox}</strong> before the class and will also appear in your Student Portal.`
            }</li>
            <li style="margin-bottom: 8px;"><strong>Step 3 (Training Day):</strong> Live online training on Zoom with certified food safety trainers.</li>
            <li><strong>Step 4 (After Completion):</strong> Official QR-verifiable ESSOR certificate issued &amp; accessible in your Student Portal.</li>
          </ol>

          <p style="margin-top: 20px; font-size: 13px; color: #475569;">
            You can view your registration and download certificates anytime by signing into the <strong>Student Portal</strong> with <strong>${safeEmail}</strong>.
          </p>

          <p style="margin-top: 22px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
            Training Coordinator Desk: <a href="mailto:${safeMailbox}" style="color: #012B53;">${safeMailbox}</a> · +91 63958 43850<br/>
            ESSOR Compliance Solutions · IT Park, Sahastradhara Road, Dehradun, Uttarakhand
          </p>
        </div>
      </div>
    `;

    const internalHtml = `
      <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 640px;">
        <h3>${isPaid ? 'Confirmed PayU Training Booking' : 'New Training Seat Reservation'}: ${safeReg}</h3>
        <table cellpadding="6" cellspacing="0" border="1" style="border-collapse: collapse; border-color: #cbd5e1; font-size: 13px;">
          <tr><td><strong>Student Name</strong></td><td>${safeName}</td></tr>
          <tr><td><strong>Email</strong></td><td>${safeEmail}</td></tr>
          <tr><td><strong>Phone</strong></td><td>${safePhone}</td></tr>
          <tr><td><strong>College / Company</strong></td><td>${safeOrg}</td></tr>
          <tr><td><strong>Course</strong></td><td>${safeCourse}</td></tr>
          <tr><td><strong>Batch</strong></td><td>${safeBatch} (${safeDuration})</td></tr>
          <tr><td><strong>Fee</strong></td><td>${safePrice} · ${isPaid ? `PAID (PayU TXN: ${safeTxn})` : 'RESERVED'}</td></tr>
        </table>
      </div>
    `;

    const studentText = `Dear ${input.studentName},\n\nRegistration Confirmed: ${input.registrationNumber}\nCourse: ${input.courseTitle} (${input.trainingDate || 'Next Live Batch'})\nFee: ${input.priceLabel} (${isPaid ? (viaPayu ? `Paid via PayU · TXN: ${input.transactionId}` : 'Paid') : 'Seat Reserved'})\n\n${live ? `${liveClassText(live)}\n\n` : ''}Next Steps:\n1. Your seat is registered under ${input.registrationNumber}.\n2. ${live ? 'Join the Zoom class with the link above (also in your Student Portal).' : `Your Zoom joining link will be emailed from ${cfg.notifyAddress} before the class.`}\n3. Complete the training to receive your QR-verifiable ESSOR certificate.\n\nESSOR Compliance Academy (${cfg.notifyAddress})`;

    if (!cfg.host || !cfg.user || !cfg.pass) {
      await this.appendLog({
        id: `mail-${randomUUID()}`,
        enquiryId: input.enquiryId,
        referenceNumber: input.registrationNumber,
        category: 'STUDENT_TRAINING',
        fromAddress: cfg.from,
        toAddress: input.studentEmail,
        notifyAddress: cfg.notifyAddress,
        subject: customerSubject,
        textBody: studentText,
        htmlBody: customerHtml,
        status: 'QUEUED_NO_SMTP',
        error: 'SMTP credentials not configured in environment (.env)',
        createdAt: new Date().toISOString()
      });
      return {
        status: 'QUEUED_NO_SMTP',
        fromAddress: cfg.from,
        notifyAddress: cfg.notifyAddress
      };
    }

    try {
      const transporter = nodemailer.createTransport({
        host: cfg.host,
        port: cfg.port,
        secure: cfg.secure,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        auth: {
          user: cfg.user,
          pass: cfg.pass
        }
      });

      const studentInfo = await transporter.sendMail({
        from: cfg.from,
        to: input.studentEmail,
        replyTo: cfg.notifyAddress,
        subject: customerSubject,
        html: customerHtml,
        text: studentText
      });

      await transporter.sendMail({
        from: cfg.from,
        to: cfg.notifyAddress,
        replyTo: input.studentEmail,
        subject: internalSubject,
        html: internalHtml,
        text: `${isPaid ? 'Paid via PayU' : 'Reserved'} — ${input.registrationNumber}\nStudent: ${input.studentName} (${input.studentEmail}, ${input.studentPhone || 'N/A'})\nCourse: ${input.courseTitle} — ${input.priceLabel}`
      });

      await this.appendLog({
        id: `mail-${randomUUID()}`,
        enquiryId: input.enquiryId,
        referenceNumber: input.registrationNumber,
        category: 'STUDENT_TRAINING',
        fromAddress: cfg.from,
        toAddress: input.studentEmail,
        notifyAddress: cfg.notifyAddress,
        subject: customerSubject,
        textBody: studentText,
        htmlBody: customerHtml,
        status: 'SENT',
        messageId: studentInfo.messageId,
        createdAt: new Date().toISOString()
      });

      return {
        status: 'SENT',
        fromAddress: cfg.from,
        notifyAddress: cfg.notifyAddress
      };
    } catch (error: any) {
      const message = error?.message || 'SMTP delivery failed';
      console.error('[EmailService] Failed to send training confirmation email:', message);
      await this.appendLog({
        id: `mail-${randomUUID()}`,
        enquiryId: input.enquiryId,
        referenceNumber: input.registrationNumber,
        category: 'STUDENT_TRAINING',
        fromAddress: cfg.from,
        toAddress: input.studentEmail,
        notifyAddress: cfg.notifyAddress,
        subject: customerSubject,
        textBody: studentText,
        htmlBody: customerHtml,
        status: 'FAILED',
        error: message,
        createdAt: new Date().toISOString()
      });
      return {
        status: 'FAILED',
        fromAddress: cfg.from,
        notifyAddress: cfg.notifyAddress,
        error: message
      };
    }
  }

  /**
   * Sends one email to a student from the training mailbox and records it in the email log.
   * Without SMTP settings the message is logged as QUEUED_NO_SMTP so it can be retried later.
   */
  private static async deliverStudentMail(mail: {
    to: string;
    subject: string;
    html: string;
    text: string;
    referenceNumber: string;
    enquiryId?: string;
  }): Promise<SendEnquiryEmailResult> {
    const cfg = this.getMailboxConfig('STUDENT_TRAINING');
    const base = {
      id: `mail-${randomUUID()}`,
      enquiryId: mail.enquiryId,
      referenceNumber: mail.referenceNumber,
      category: 'STUDENT_TRAINING' as EnquiryCategory,
      fromAddress: cfg.from,
      toAddress: mail.to,
      notifyAddress: cfg.notifyAddress,
      subject: mail.subject,
      textBody: mail.text,
      htmlBody: mail.html,
      createdAt: new Date().toISOString()
    };

    if (!cfg.host || !cfg.user || !cfg.pass) {
      await this.appendLog({ ...base, status: 'QUEUED_NO_SMTP', error: 'SMTP credentials not configured in environment (.env)' });
      return { status: 'QUEUED_NO_SMTP', fromAddress: cfg.from, notifyAddress: cfg.notifyAddress };
    }

    try {
      const transporter = nodemailer.createTransport({
        host: cfg.host,
        port: cfg.port,
        secure: cfg.secure,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        auth: { user: cfg.user, pass: cfg.pass }
      });
      const info = await transporter.sendMail({
        from: cfg.from,
        to: mail.to,
        replyTo: cfg.notifyAddress,
        subject: mail.subject,
        html: mail.html,
        text: mail.text
      });
      await this.appendLog({ ...base, status: 'SENT', messageId: info.messageId });
      return { status: 'SENT', fromAddress: cfg.from, notifyAddress: cfg.notifyAddress };
    } catch (error: any) {
      const message = error?.message || 'SMTP delivery failed';
      console.error('[EmailService] Failed to send student email:', message);
      await this.appendLog({ ...base, status: 'FAILED', error: message });
      return { status: 'FAILED', fromAddress: cfg.from, notifyAddress: cfg.notifyAddress, error: message };
    }
  }

  private static studentMailShell(title: string, kicker: string, body: string): string {
    const mailbox = escapeHtml(this.getMailboxConfig('STUDENT_TRAINING').notifyAddress);
    return `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; max-width: 640px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; background: #ffffff;">
        <div style="background: #012B53; color: #ffffff; padding: 24px;">
          <p style="margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #a4d65e;">${kicker}</p>
          <h2 style="margin: 6px 0 0; font-size: 20px;">${title}</h2>
        </div>
        <div style="padding: 24px; font-size: 14px; line-height: 1.6;">
          ${body}
          <p style="margin-top: 22px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
            Training Coordinator Desk: <a href="mailto:${mailbox}" style="color: #012B53;">${mailbox}</a> · +91 63958 43850<br/>
            ESSOR Compliance Solutions · Doon IT Park, Sahastradhara Road, Dehradun, Uttarakhand
          </p>
        </div>
      </div>`;
  }

  /** Zoom class details for a paid student (sent when the admin saves or updates the class). */
  static async sendLiveClassEmail(input: {
    studentName: string;
    studentEmail: string;
    registrationNumber: string;
    courseTitle: string;
    enquiryId?: string;
    liveClass: LiveClassInfo;
  }): Promise<SendEnquiryEmailResult> {
    const subject = `ESSOR Academy | Your Zoom class link — ${input.courseTitle}`;
    const html = this.studentMailShell(
      'Your online class details',
      'ESSOR Compliance Academy · Live on Zoom',
      `<p style="margin-top: 0;">Dear ${escapeHtml(input.studentName)},</p>
       <p>Here are the joining details for <strong>${escapeHtml(input.courseTitle)}</strong> (registration <code>${escapeHtml(input.registrationNumber)}</code>).</p>
       ${liveClassHtml(input.liveClass)}
       <p style="font-size: 13px; color: #475569;">Please join 10 minutes early with your full name as the display name, so we can mark your attendance. The link is also in your Student Portal under My Trainings.</p>`
    );
    const text = `Dear ${input.studentName},\n\nJoining details for ${input.courseTitle} (${input.registrationNumber}):\n\n${liveClassText(input.liveClass)}\n\nPlease join 10 minutes early with your full name as the display name.\n\nESSOR Compliance Academy`;
    return this.deliverStudentMail({ to: input.studentEmail, subject, html, text, referenceNumber: input.registrationNumber, enquiryId: input.enquiryId });
  }

  /** Tells a student their certificate is ready, with the public verification link. */
  static async sendCertificateIssuedEmail(input: {
    studentName: string;
    studentEmail: string;
    courseTitle: string;
    certificateNumber: string;
    verifyUrl: string;
    portalUrl: string;
    referenceNumber?: string;
  }): Promise<SendEnquiryEmailResult> {
    const subject = `ESSOR Academy | Your certificate is ready — ${input.courseTitle}`;
    const verify = escapeHtml(input.verifyUrl);
    const portal = escapeHtml(input.portalUrl);
    const html = this.studentMailShell(
      'Congratulations! Your certificate is ready',
      'ESSOR Compliance Academy · Certificate issued',
      `<p style="margin-top: 0;">Dear ${escapeHtml(input.studentName)},</p>
       <p>Congratulations on completing <strong>${escapeHtml(input.courseTitle)}</strong>. Your ESSOR certificate has been issued.</p>
       <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 16px; margin: 18px 0;">
         <p style="margin: 0; font-size: 13px; color: #64748b;">Certificate number</p>
         <p style="margin: 2px 0 0; font-size: 18px; font-weight: 700; color: #012B53;">${escapeHtml(input.certificateNumber)}</p>
       </div>
       <p>
         <a href="${portal}" style="display: inline-block; background: #012B53; color: #ffffff; text-decoration: none; font-weight: 700; padding: 10px 18px; border-radius: 8px; margin-right: 8px;">Download certificate</a>
         <a href="${verify}" style="display: inline-block; background: #75B72B; color: #012B53; text-decoration: none; font-weight: 700; padding: 10px 18px; border-radius: 8px;">Verify online</a>
       </p>
       <p style="font-size: 13px; color: #475569;">Employers can verify your certificate by scanning its QR code or visiting the verification link. Sign in to your Student Portal with ${escapeHtml(input.studentEmail)} to download the PDF.</p>`
    );
    const text = `Dear ${input.studentName},\n\nCongratulations on completing ${input.courseTitle}. Your ESSOR certificate has been issued.\n\nCertificate number: ${input.certificateNumber}\nDownload: ${input.portalUrl}\nVerify: ${input.verifyUrl}\n\nESSOR Compliance Academy`;
    return this.deliverStudentMail({
      to: input.studentEmail,
      subject,
      html,
      text,
      referenceNumber: input.referenceNumber || input.certificateNumber
    });
  }

  static async retryEmailLog(id: string): Promise<EmailLogEntry> {
    const entry = (await records.emailLogs.find(id)) as EmailLogEntry | undefined;
    if (!entry) {
      throw Object.assign(new Error('Email log entry not found.'), { status: 404 });
    }
    const cfg = this.getMailboxConfig(entry.category);
    if (!cfg.host || !cfg.user || !cfg.pass) {
      throw Object.assign(
        new Error('SMTP credentials are not configured yet (set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS in Secrets or .env).'),
        { status: 503 }
      );
    }

    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      auth: {
        user: cfg.user,
        pass: cfg.pass
      }
    });

    const fallbackText = `Reference: ${entry.referenceNumber || '-'}\nSubject: ${entry.subject}\n\nESSOR Compliance Solutions (${cfg.notifyAddress})`;
    let info;
    try {
      info = await transporter.sendMail({
        from: cfg.from,
        to: entry.toAddress,
        replyTo: cfg.notifyAddress,
        subject: entry.subject,
        text: entry.textBody || fallbackText,
        html: entry.htmlBody || undefined
      });
    } catch (error: any) {
      const msg = error?.message || 'SMTP delivery failed';
      entry.fromAddress = cfg.from;
      entry.status = 'FAILED';
      entry.error = msg;
      await this.appendLog(entry);
      throw Object.assign(new Error(msg), { status: 502 });
    }

    entry.fromAddress = cfg.from;
    entry.status = 'SENT';
    entry.error = undefined;
    entry.messageId = info.messageId;
    await this.appendLog(entry);

    // Reflect the delivery on the enquiry (works in MySQL and JSON mode alike).
    const enq =
      (entry.enquiryId ? await enquiries.find(entry.enquiryId) : undefined) ||
      (entry.referenceNumber ? await enquiries.findByReference(entry.referenceNumber) : undefined);
    if (enq) {
      enq.emailStatus = 'SENT';
      enq.emailFrom = cfg.from;
      enq.updatedAt = new Date().toISOString();
      await enquiries.save(enq);
    }

    const { htmlBody: _h, textBody: _t, ...sanitized } = entry;
    return sanitized;
  }

  static async retryQueuedEmails(): Promise<{ attempted: number; sent: number; failed: number }> {
    const [queued, failedLogs] = await Promise.all([
      records.emailLogs.list({ status: 'QUEUED_NO_SMTP' }),
      records.emailLogs.list({ status: 'FAILED' })
    ]);
    const targets = [...queued, ...failedLogs] as EmailLogEntry[];
    let sent = 0;
    let failed = 0;
    for (const entry of targets) {
      try {
        await this.retryEmailLog(entry.id);
        sent += 1;
      } catch (err: any) {
        if (err?.status === 503) {
          throw err;
        }
        failed += 1;
      }
    }
    return { attempted: targets.length, sent, failed };
  }
}
