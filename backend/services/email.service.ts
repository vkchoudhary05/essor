import nodemailer from 'nodemailer';
import { randomUUID } from 'crypto';
import { ServerStore } from '../store';
import { isMySqlConnected } from '../config/database';
import { records } from '../repositories/mysql-record.repository';
import { enquiries } from '../repositories/enquiry.repository';
import { EmailLogEntry, EnquiryCategory } from '../types';
import {
  adminAlertEmail,
  brandedEmail,
  certificateCard,
  codeBlock,
  detailCard,
  detailRows,
  emailButton,
  emailButtons,
  EmailAction,
  feeRows,
  siteUrl,
  stepsList,
  whatsappLink
} from './emailTemplates';

/** Admin inbox that also gets every new enquiry, every paid booking and every instant certificate. */
const DEFAULT_ADMIN_ALERT_EMAIL = 'admin@essor.essorcompliance.com';

/**
 * Addresses for team alerts: ADMIN_ALERT_EMAIL (comma-separated) or the default above.
 * Addresses already receiving the mail (e.g. the desk mailbox) are left out so nobody gets it twice.
 */
export function adminAlertRecipients(...alreadyTo: Array<string | undefined>): string[] {
  const raw = process.env.ADMIN_ALERT_EMAIL?.trim() || DEFAULT_ADMIN_ALERT_EMAIL;
  const skip = new Set(alreadyTo.filter(Boolean).map((a) => String(a).trim().toLowerCase()));
  return [...new Set(raw.split(',').map((a) => a.trim().toLowerCase()).filter((a) => /^\S+@\S+\.\S+$/.test(a)))].filter(
    (a) => !skip.has(a)
  );
}

/** Quick-action buttons for a customer: reply by email, call, WhatsApp. */
function contactActions(email?: string, phone?: string, subject?: string): EmailAction[] {
  const actions: EmailAction[] = [];
  if (email) actions.push({ label: 'Reply by email', href: `mailto:${email}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`, variant: 'primary' });
  const wa = whatsappLink(phone);
  if (wa) actions.push({ label: 'WhatsApp', href: wa, variant: 'success' });
  const digits = String(phone || '').replace(/[^\d+]/g, '');
  if (digits.length >= 10) actions.push({ label: 'Call', href: `tel:${digits}`, variant: 'plain' });
  return actions;
}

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
    // Mail servers (Hostinger included) only let a login send as its own address. When this
    // mailbox has no login of its own (e.g. business mail sent with the training login), send from
    // the login's address; replies still go to `mailbox` through the Reply-To header.
    if (user && user.includes('@') && user.trim().toLowerCase() !== mailbox.trim().toLowerCase()) {
      return `${displayName} <${user.trim()}>`;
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

    const customerHtml = brandedEmail({
      preheader: `We have received your ${isTraining ? 'training enquiry' : 'enquiry'}. Reference ${input.referenceNumber}.`,
      kicker: isTraining ? 'ESSOR Academy · Training desk' : 'ESSOR Business desk',
      title: 'Thank you, we have received your enquiry',
      badge: `Reference ${input.referenceNumber}`,
      mailbox: cfg.notifyAddress,
      body: `
        <p style="margin:0 0 12px;">Dear ${safeName},</p>
        <p style="margin:0;">Thank you for contacting ESSOR Compliance Solutions. Your ${isTraining ? 'training enquiry' : 'business consultation enquiry'} has been recorded, and a specialist from our ${isTraining ? 'training academy' : 'audit consulting team'} will get back to you shortly.</p>
        ${detailCard('Your enquiry', detailRows([
          ['Reference number', `<strong>${safeRef}</strong>`],
          ['Desk', `${isTraining ? 'Training & Student Support' : 'Business & Audit Advisory'}`],
          ['Organisation / College', safeOrg],
          ['Programme / Service', safeTopic],
          ['Standard / Course', safeStandard]
        ]))}
        <p style="margin:18px 0 4px;font-size:13px;color:#64748b;">Your message</p>
        <p style="margin:0;padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;font-size:14px;">${safeMessage}</p>
        <p style="margin:18px 0 0;font-size:13px;color:#475569;">You can simply reply to this email (<a href="mailto:${safeMailbox}" style="color:#0C5A91;font-weight:700;">${safeMailbox}</a>) and quote your reference number.</p>
      `
    });

    const internalHtml = adminAlertEmail({
      tone: 'enquiry',
      kicker: isTraining ? 'New training enquiry' : 'New business enquiry',
      title: `${input.recipientName}${input.organizationOrCollege ? ` · ${input.organizationOrCollege}` : ''}`,
      highlight: { label: 'Interested in', value: input.standardOrCourse || input.subjectTopic || (isTraining ? 'Training' : 'Audit & compliance') },
      rows: [
        ['Reference', `<strong>${safeRef}</strong>`],
        ['Name', safeName],
        ['Email', `<a href="mailto:${safeEmail}" style="color:#0C5A91;">${safeEmail}</a>`],
        ['Phone', safePhone],
        ['Company / college', safeOrg],
        ['Service', safeTopic],
        ['Sent from page', escapeHtml(input.sourcePage || '/')]
      ],
      message: safeMessage,
      actions: [...contactActions(input.recipientEmail, input.phone, `Re: your ESSOR enquiry ${input.referenceNumber}`), { label: 'Open in admin', href: `${siteUrl()}/admin`, variant: 'plain' }]
    });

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

      // Notify the respective internal mailbox (training@ or business@), with the admin inbox copied
      const adminCc = adminAlertRecipients(cfg.notifyAddress);
      await transporter.sendMail({
        from: cfg.from,
        to: cfg.notifyAddress,
        ...(adminCc.length ? { cc: adminCc } : {}),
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

    const hasGstBreakdown = /\(₹[\d,.]+\s*\+/.test(input.priceLabel || '');
    const customerHtml = brandedEmail({
      preheader: `${isPaid ? 'Seat confirmed' : 'Seat reserved'} for ${input.courseTitle} · Registration ${input.registrationNumber}`,
      kicker: 'ESSOR Compliance Academy',
      title: isPaid ? 'Your training seat is confirmed' : 'Your training seat is reserved',
      badge: isPaid ? (viaPayu ? 'Payment verified' : 'Payment received') : 'Seat reserved',
      mailbox: cfg.notifyAddress,
      body: `
        <p style="margin:0 0 12px;">Dear ${safeName},</p>
        <p style="margin:0;">${
          isPaid
            ? `Thank you for registering with ESSOR. Your payment${viaPayu ? ' via PayU' : ''} has been ${viaPayu ? 'verified' : 'received'} and your seat for <strong>${safeCourse}</strong> is confirmed.`
            : `Thank you for registering with ESSOR. Your seat and batch fee for <strong>${safeCourse}</strong> are reserved.`
        }</p>
        ${detailCard(
          'Booking details',
          detailRows([
            ['Registration number', `<strong style="color:#012B53;font-family:Consolas,'Courier New',monospace;font-size:14px;">${safeReg}</strong>`],
            ['Course', `<strong>${safeCourse}</strong>`],
            ['Duration', safeDuration],
            ['Batch', safeBatch],
            ['Learner', `${safeName}<br/><span style="color:#64748b;">${safeEmail}</span>`],
            ['Organisation / college', safeOrg]
          ])
        )}
        ${detailCard(isPaid ? 'Payment summary' : 'Fee summary', feeRows(input.priceLabel, isPaid ? 'Total paid' : 'Total payable'))}
        ${hasGstBreakdown ? '<p style="margin:8px 2px 0;font-size:12px;color:#64748b;">GST charged under SAC 999293 (education and training services).</p>' : ''}
        ${isPaid && viaPayu ? `<p style="margin:6px 2px 0;font-size:12px;color:#64748b;">PayU transaction: <code>${safeTxn}</code>${safeMih ? ` · PayU reference: <code>${safeMih}</code>` : ''}</p>` : ''}
        ${live ? liveClassHtml(live) : ''}
        ${stepsList([
          `Your registration is saved under <strong>${safeReg}</strong>. Keep this email for your records.`,
          live
            ? 'Join the class with the Zoom link above (it is also in your Student Portal). Please join 10 minutes early.'
            : isPaid
              ? `Your Zoom class link will be emailed from <strong>${safeMailbox}</strong> before the class and shown in your Student Portal.`
              : `Our training desk (<strong>${safeMailbox}</strong>) will contact you about payment and your class schedule.`,
          'Attend the live online training with our certified food safety trainers.',
          'After completion, download your QR-verifiable ESSOR certificate from your Student Portal.'
        ])}
        ${emailButton('Open Student Portal', `${siteUrl()}/login`)}
        <p style="margin:6px 0 0;font-size:13px;color:#64748b;">Sign in with <strong>${safeEmail}</strong> to see your booking, class link and certificate. No account yet? Create one with the same email.</p>
      `
    });

    const totalAmount = /^\s*(₹[\d,.]+)/.exec(input.priceLabel || '')?.[1] || input.priceLabel;
    const internalHtml = adminAlertEmail({
      tone: isPaid ? 'payment' : 'booking',
      kicker: isPaid ? (viaPayu ? 'Payment received · PayU' : 'Payment received') : 'Seat reserved · not paid yet',
      title: `${input.studentName} booked ${input.courseTitle}`,
      highlight: { label: isPaid ? 'Amount paid' : 'Amount due', value: totalAmount },
      rows: [
        ['Registration', `<strong>${safeReg}</strong>`],
        ['Student', safeName],
        ['Email', `<a href="mailto:${safeEmail}" style="color:#0C5A91;">${safeEmail}</a>`],
        ['Phone', safePhone],
        ['College / company', safeOrg],
        ['Course', `<strong>${safeCourse}</strong>`],
        ['Batch', `${safeBatch} · ${safeDuration}`],
        ['Fee', safePrice],
        isPaid && viaPayu ? ['PayU transaction', `<code>${safeTxn}</code>${safeMih ? `<br/><span style="color:#64748b;">PayU ref ${safeMih}</span>` : ''}`] : undefined
      ],
      actions: [
        ...contactActions(input.studentEmail, input.studentPhone, `Your ESSOR training ${input.registrationNumber}`),
        { label: 'Open bookings', href: `${siteUrl()}/admin`, variant: 'plain' }
      ]
    });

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

      // Paid bookings are also copied to the admin inbox.
      const paidCc = isPaid ? adminAlertRecipients(cfg.notifyAddress) : [];
      await transporter.sendMail({
        from: cfg.from,
        to: cfg.notifyAddress,
        ...(paidCc.length ? { cc: paidCc } : {}),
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
    /** Which mailbox sends it (default: the training mailbox). */
    category?: EnquiryCategory;
    /** Keep the message body out of the email log (one-time codes must not be readable there). */
    redactLog?: boolean;
    /** Reply-To address (default: the sending desk mailbox). */
    replyTo?: string;
  }): Promise<SendEnquiryEmailResult> {
    const category = mail.category || 'STUDENT_TRAINING';
    const cfg = this.getMailboxConfig(category);
    const redacted = '[Not stored: this email contained a one-time security code.]';
    const base = {
      id: `mail-${randomUUID()}`,
      enquiryId: mail.enquiryId,
      referenceNumber: mail.referenceNumber,
      category,
      fromAddress: cfg.from,
      toAddress: mail.to,
      notifyAddress: cfg.notifyAddress,
      // One-time codes are masked in the log, subject included.
      subject: mail.redactLog ? mail.subject.replace(/\d{4,8}/g, '••••••') : mail.subject,
      textBody: mail.redactLog ? redacted : mail.text,
      htmlBody: mail.redactLog ? `<p>${redacted}</p>` : mail.html,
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
        replyTo: mail.replyTo || cfg.notifyAddress,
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
    // Same branded layout (with the ESSOR logo) as every other student email.
    return brandedEmail({
      preheader: title,
      kicker,
      title,
      body,
      mailbox: this.getMailboxConfig('STUDENT_TRAINING').notifyAddress
    });
  }


  /**
   * One-time code for "Forgot password". Students get it from the training mailbox, company and
   * staff accounts from the business mailbox. The code never goes into the email log.
   */
  static async sendPasswordResetCode(input: {
    to: string;
    name: string;
    code: string;
    minutes: number;
    category: EnquiryCategory;
  }): Promise<SendEnquiryEmailResult> {
    const mailbox = this.getMailboxConfig(input.category).notifyAddress;
    const safeName = escapeHtml(input.name || 'there');
    const safeEmail = escapeHtml(input.to);
    const html = brandedEmail({
      preheader: `Your ESSOR password reset code is ${input.code}. It expires in ${input.minutes} minutes.`,
      kicker: 'Account security',
      title: 'Reset your password',
      mailbox,
      body: `
        <p style="margin:0 0 12px;">Hello ${safeName},</p>
        <p style="margin:0;">We received a request to reset the password for your ESSOR account <strong>${safeEmail}</strong>. Enter this code on the password reset screen:</p>
        ${codeBlock(input.code, input.minutes)}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff8e6;border:1px solid #fde68a;border-radius:12px;">
          <tr><td style="padding:12px 14px;font-size:13px;color:#78350f;">
            <strong>Didn't ask for this?</strong> You can ignore this email; your password stays the same.
            Never share this code. ESSOR staff will never ask you for it.
          </td></tr>
        </table>
      `
    });
    const text =
      `Hello ${input.name || 'there'},\n\nYour ESSOR password reset code is: ${input.code}\n` +
      `It is valid for ${input.minutes} minutes and can be used once.\n\n` +
      `Didn't ask for this? Ignore this email; your password stays the same. Never share this code.\n\n` +
      `ESSOR Compliance Solutions (${mailbox})`;
    return this.deliverStudentMail({
      to: input.to,
      subject: `${input.code} is your ESSOR password reset code`,
      html,
      text,
      referenceNumber: 'PASSWORD-RESET',
      category: input.category,
      redactLog: true
    });
  }

  /** The brochure link for a visitor who filled in the brochure form. */
  static async sendBrochureEmail(input: { to: string; name: string; downloadUrl: string; days: number }): Promise<SendEnquiryEmailResult> {
    const mailbox = this.getMailboxConfig('BUSINESS').notifyAddress;
    const html = brandedEmail({
      preheader: 'Your copy of the ESSOR Compliance Solutions company brochure.',
      kicker: 'Company brochure',
      title: 'Here is your ESSOR brochure',
      mailbox,
      body: `
        <p style="margin:0 0 12px;">Hello ${escapeHtml(input.name || 'there')},</p>
        <p style="margin:0;">Thank you for your interest in ESSOR Compliance Solutions. Our brochure covers our food safety consulting, certification readiness (FSSAI, HACCP, ISO 22000, FSSC 22000, BRCGS and more), audits and training.</p>
        ${emailButton('Download the brochure (PDF)', input.downloadUrl)}
        <p style="margin:0;font-size:13px;color:#64748b;">This link works for ${input.days} days. Want to talk about your plant or certification? Just reply to this email.</p>
      `
    });
    const text =
      `Hello ${input.name || 'there'},\n\nThank you for your interest in ESSOR Compliance Solutions.\n` +
      `Download our company brochure (link valid for ${input.days} days):\n${input.downloadUrl}\n\n` +
      `Want to talk about your plant or certification? Reply to this email.\n\nESSOR Compliance Solutions (${mailbox})`;
    return this.deliverStudentMail({
      to: input.to,
      subject: 'Your ESSOR Compliance Solutions brochure',
      html,
      text,
      referenceNumber: 'BROCHURE',
      category: 'BUSINESS'
    });
  }

  /** Tells the business desk that someone downloaded the brochure (a warm lead). */
  static async sendBrochureLeadNotice(input: { name: string; email: string; phone?: string; company?: string; isStudent?: boolean; source: string; reference: string }): Promise<SendEnquiryEmailResult> {
    const orgLabel = input.isStudent ? 'College' : 'Company';
    const who = input.isStudent ? 'Student' : 'Business';
    const mailbox = this.getMailboxConfig('BUSINESS').notifyAddress;
    const rows = [['Name', input.name], ['Email', input.email], ['Phone', input.phone || '-'], ['Type', who], [orgLabel, input.company || '-'], ['From', input.source], ['Reference', input.reference]]
      .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#64748b;">${escapeHtml(k)}</td><td style="padding:4px 0;font-weight:700;">${escapeHtml(v)}</td></tr>`)
      .join('');
    const html = brandedEmail({
      preheader: `${input.name} downloaded the company brochure.`,
      kicker: 'New lead',
      title: 'Brochure downloaded',
      mailbox,
      body: `<p style="margin:0 0 12px;">Someone downloaded the company brochure from the website. A quick follow-up call works well.</p><table role="presentation" cellpadding="0" cellspacing="0" style="font-size:14px;">${rows}</table>`
    });
    const text = `Brochure downloaded\n\nName: ${input.name}\nEmail: ${input.email}\nPhone: ${input.phone || '-'}\nType: ${who}\n${orgLabel}: ${input.company || '-'}\nFrom: ${input.source}\nReference: ${input.reference}`;
    return this.deliverStudentMail({
      to: mailbox,
      subject: `[Brochure lead] ${input.name}${input.company ? ` · ${input.company}` : ''}${input.isStudent ? ' (student)' : ''}`,
      html,
      text,
      referenceNumber: input.reference,
      category: 'BUSINESS',
      replyTo: input.email
    });
  }

  /** Lets the account owner know the password was changed (so an unexpected change gets noticed). */
  static async sendPasswordChangedEmail(input: { to: string; name: string; category: EnquiryCategory }): Promise<SendEnquiryEmailResult> {
    const mailbox = this.getMailboxConfig(input.category).notifyAddress;
    const when = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
    const html = brandedEmail({
      preheader: 'Your ESSOR account password was just changed.',
      kicker: 'Account security',
      title: 'Your password was changed',
      badge: 'Password updated',
      mailbox,
      body: `
        <p style="margin:0 0 12px;">Hello ${escapeHtml(input.name || 'there')},</p>
        <p style="margin:0;">The password for your ESSOR account <strong>${escapeHtml(input.to)}</strong> was changed on <strong>${escapeHtml(when)} IST</strong>. You have been signed out on other devices.</p>
        <p style="margin:14px 0 0;">If this was you, there is nothing else to do. If it wasn't, reset your password straight away and write to <a href="mailto:${escapeHtml(mailbox)}" style="color:#0C5A91;font-weight:700;">${escapeHtml(mailbox)}</a>.</p>
        ${emailButton('Sign in to ESSOR', `${siteUrl()}/login`)}
      `
    });
    const text =
      `Hello ${input.name || 'there'},\n\nThe password for your ESSOR account ${input.to} was changed on ${when} IST.\n` +
      `If this wasn't you, reset your password at ${siteUrl()}/login and write to ${mailbox}.\n\nESSOR Compliance Solutions`;
    return this.deliverStudentMail({
      to: input.to,
      subject: 'Your ESSOR password was changed',
      html,
      text,
      referenceNumber: 'PASSWORD-CHANGED',
      category: input.category
    });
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
    /** Private link that downloads the PDF without signing in (see CertificateService). */
    downloadUrl?: string;
    referenceNumber?: string;
    /** ISO date the course was completed (shown on the certificate card). */
    completionDate?: string;
    durationHours?: number;
  }): Promise<SendEnquiryEmailResult> {
    const subject = `🎓 Your ESSOR certificate is ready: ${input.courseTitle}`;
    const portal = escapeHtml(input.portalUrl);
    const completed = input.completionDate ? new Date(input.completionDate) : undefined;
    const dateLabel =
      completed && !Number.isNaN(completed.getTime())
        ? completed.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' })
        : undefined;
    const html = brandedEmail({
      preheader: `Certificate ${input.certificateNumber} for ${input.courseTitle}: download your PDF and share the verify link.`,
      kicker: 'ESSOR Compliance Academy · Certificate issued',
      title: `Congratulations, ${input.studentName.split(' ')[0] || input.studentName}!`,
      badge: 'Certificate issued',
      mailbox: this.getMailboxConfig('STUDENT_TRAINING').notifyAddress,
      body: `
        <p style="margin:0 0 4px;">Dear ${escapeHtml(input.studentName)},</p>
        <p style="margin:0;">Well done on completing your training. Your ESSOR certificate is ready to download.</p>
        ${certificateCard({
          name: input.studentName,
          course: input.courseTitle,
          number: input.certificateNumber,
          date: dateLabel,
          hours: input.durationHours
        })}
        ${emailButtons(
          [
            { label: '⬇ Download PDF', href: input.downloadUrl || input.portalUrl, variant: 'primary' },
            { label: '✓ Verify online', href: input.verifyUrl, variant: 'success' }
          ],
          'center'
        )}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0 0;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;">
          <tr><td style="padding:14px 16px;font-size:13px;line-height:1.6;color:#334155;">
            ${input.downloadUrl
              ? `<strong style="color:#012B53;">No account needed.</strong> The download button works without a password. The link is private to you, so keep this email and please don't forward it.<br/>`
              : `Sign in to your Student Portal with <strong>${escapeHtml(input.studentEmail)}</strong> to download the PDF.<br/>`}
            <strong style="color:#012B53;">Show employers:</strong> they can scan the QR code on the certificate or open the verify link to confirm it is genuine.
          </td></tr>
        </table>
        ${input.downloadUrl
          ? `<p style="margin:14px 0 0;font-size:13px;color:#64748b;">Want all your certificates in one place? <a href="${portal}" style="color:#0C5A91;font-weight:700;">Create a free Student Portal account</a> with ${escapeHtml(input.studentEmail)}.</p>`
          : ''}
      `
    });
    const text = `Dear ${input.studentName},\n\nCongratulations on completing ${input.courseTitle}. Your ESSOR certificate has been issued.\n\nCertificate number: ${input.certificateNumber}\nDownload (no sign-in needed): ${input.downloadUrl || input.portalUrl}\nVerify: ${input.verifyUrl}\n\nESSOR Compliance Academy`;
    return this.deliverStudentMail({
      to: input.studentEmail,
      subject,
      html,
      text,
      referenceNumber: input.referenceNumber || input.certificateNumber
    });
  }

  /** Tells the admin inbox that a certificate was issued instantly from the admin panel. */
  static async sendCertificateAdminAlert(input: {
    certificateNumber: string;
    participantName: string;
    participantEmail?: string;
    organizationName?: string;
    courseTitle: string;
    completionDate: string;
    issuedBy: string;
    verifyUrl: string;
    learnerEmailStatus?: string;
  }): Promise<SendEnquiryEmailResult | undefined> {
    const to = adminAlertRecipients();
    if (!to.length) return undefined;
    const completed = new Date(input.completionDate);
    const dateLabel = Number.isNaN(completed.getTime())
      ? '—'
      : completed.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' });
    const emailNote = !input.participantEmail
      ? 'No email given: share the PDF yourself'
      : input.learnerEmailStatus === 'SENT'
        ? `Sent to ${input.participantEmail}`
        : input.learnerEmailStatus
          ? `${input.learnerEmailStatus.replace(/_/g, ' ').toLowerCase()} (${input.participantEmail})`
          : `Not sent (${input.participantEmail})`;
    const html = adminAlertEmail({
      tone: 'certificate',
      kicker: 'Instant certificate issued',
      title: `${input.participantName} · ${input.courseTitle}`,
      highlight: { label: 'Certificate number', value: input.certificateNumber },
      rows: [
        ['Learner', escapeHtml(input.participantName)],
        ['Email', input.participantEmail ? `<a href="mailto:${escapeHtml(input.participantEmail)}" style="color:#0C5A91;">${escapeHtml(input.participantEmail)}</a>` : '—'],
        input.organizationName ? ['Company', escapeHtml(input.organizationName)] : undefined,
        ['Course', `<strong>${escapeHtml(input.courseTitle)}</strong>`],
        ['Completed on', escapeHtml(dateLabel)],
        ['Issued by', escapeHtml(input.issuedBy)],
        ['Learner email', escapeHtml(emailNote)]
      ],
      actions: [
        { label: 'View certificate', href: input.verifyUrl, variant: 'primary' },
        { label: 'All certificates', href: `${siteUrl()}/admin`, variant: 'plain' }
      ]
    });
    const text =
      `Instant certificate issued\n\n${input.certificateNumber}\nLearner: ${input.participantName}${input.participantEmail ? ` (${input.participantEmail})` : ''}\n` +
      `Course: ${input.courseTitle}\nCompleted: ${dateLabel}\nIssued by: ${input.issuedBy}\nLearner email: ${emailNote}\nVerify: ${input.verifyUrl}`;
    return this.deliverStudentMail({
      to: to.join(', '),
      subject: `[Certificate issued] ${input.certificateNumber} · ${input.participantName}`,
      html,
      text,
      referenceNumber: input.certificateNumber,
      replyTo: input.participantEmail || undefined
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
