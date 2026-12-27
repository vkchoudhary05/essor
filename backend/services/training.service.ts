import { createHash, randomUUID, timingSafeEqual } from 'crypto';
import { db, isMySqlConnected } from '../config/database';
import { records } from '../repositories/mysql-record.repository';
import { enquiries } from '../repositories/enquiry.repository';
import { AuditLogService } from './auditLog.service';
import { EnquiryService } from './enquiry.service';
import { EmailService, LiveClassInfo } from './email.service';
import { withKeyedLock } from './keyed-lock';
import { classifyPayuStatus, learnerReason, PayuOutcome, PayuVerification, verifyPayuTransaction } from './payu-verify';
import { officialSignatory, withOfficialSignatory } from './certificateSignatory';
import { certificateDownloadUrl } from './certificate.service';
import { calculateTrainingGst, findIndianState, GstBreakdown, gstPriceLabel, gstRecordNote, isValidGstin, normalizeGstin } from './gst';
import { assertOrganizationAccess, tenantListOptions } from '../middlewares/authorization.middleware';
import { TrainingSession, Certificate, AttendanceStatus, User, Enquiry } from '../types';

export interface StudentOrderRecord {
  registrationId: string;
  registrationNumber: string;
  txnid: string;
  courseId: string;
  courseTitle: string;
  duration?: string;
  trainingDate?: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  collegeOrCompany?: string;
  amountInr: number;
  amountStr: string;
  priceLabel: string;
  status: 'PENDING_PAYMENT' | 'PAID' | 'FAILED' | 'RESERVED';
  payuMihpayId?: string;
  paymentMode?: string;
  emailStatus?: 'SENT' | 'QUEUED_NO_SMTP' | 'FAILED';
  enquiryId?: string;
  createdAt: string;
  /** Last outcome PayU reported for this checkout. */
  lastOutcome?: PayuOutcome;
}

/** What the learner is told about one PayU transaction (no personal details). */
export interface PaymentStatusView {
  state: 'success' | 'cancelled' | 'failed' | 'pending';
  txnid?: string;
  reg?: string;
  course?: string;
  amount?: string;
  mail?: string;
  reason?: string;
}

/** /training?payment=... link the learner lands on after PayU. Email is left out on purpose. */
function paymentResultPath(view: PaymentStatusView): string {
  const params = new URLSearchParams({ payment: view.state });
  for (const k of ['reg', 'txnid', 'course', 'amount', 'mail', 'reason'] as const) {
    if (view[k]) params.set(k, String(view[k]));
  }
  return `/training?${params.toString()}`;
}

const STATUS_CHECK_INTERVAL_MS = 8_000;
const recentStatusChecks = new Map<string, { at: number; view: PaymentStatusView }>();
let reconcilerTimer: ReturnType<typeof setInterval> | undefined;

/** A training booking as the student sees it in their portal. */
export interface StudentBooking {
  id: string;
  registrationNumber: string;
  courseId?: string;
  courseTitle: string;
  trainingDate?: string;
  duration?: string;
  amountLabel?: string;
  paymentMode: 'PAYU' | 'RESERVATION';
  transactionId?: string;
  status: 'PAID' | 'RESERVED' | 'PENDING_PAYMENT' | 'PAYMENT_FAILED';
  emailStatus?: string;
  createdAt: string;
  message: string;
  liveClass?: LiveClassInfo;
}

/** A booking as the admin sees it: the student's contact details and certificate state. */
export interface AdminTrainingBooking extends StudentBooking {
  studentName: string;
  studentEmail: string;
  studentPhone?: string;
  organization?: string;
  certificateNumber?: string;
  certificateId?: string;
}

/** Credit hours printed on certificates, from the course duration ("0.5 Day", "2 Days", ...). */
export function durationToHours(duration?: string): number {
  const match = /([\d.]+)\s*day/i.exec(duration || '');
  if (match) return Math.max(4, Math.round(Number(match[1]) * 8));
  const hours = /([\d.]+)\s*h/i.exec(duration || '');
  return hours ? Math.round(Number(hours[1])) : 8;
}

/**
 * Signatory printed on certificates: always the academy's official signatory (Vivek,
 * Head - Training Academy), never the admin who clicked issue. See certificateSignatory.ts.
 */
function certificateSignatory(_actor: User): { name: string; title: string } {
  return officialSignatory();
}

const LIVE_CLASS_PREFIX = 'live-';

const inMemoryStudentOrders: Record<string, StudentOrderRecord> = {};

/** Pending checkouts older than this are forgotten (PayU sessions expire long before). */
const ORDER_RETENTION_MS = 48 * 60 * 60 * 1000;
const MAX_REMEMBERED_ORDERS = 5000;

/** Keeps an order for callback matching while bounding the map's memory use. */
function rememberOrder(order: StudentOrderRecord): void {
  const cutoff = Date.now() - ORDER_RETENTION_MS;
  for (const [txnid, existing] of Object.entries(inMemoryStudentOrders)) {
    if (new Date(existing.createdAt).getTime() < cutoff) delete inMemoryStudentOrders[txnid];
  }
  const keys = Object.keys(inMemoryStudentOrders);
  if (keys.length >= MAX_REMEMBERED_ORDERS) {
    keys
      .sort((a, b) => inMemoryStudentOrders[a].createdAt.localeCompare(inMemoryStudentOrders[b].createdAt))
      .slice(0, keys.length - MAX_REMEMBERED_ORDERS + 1)
      .forEach((key) => delete inMemoryStudentOrders[key]);
  }
  inMemoryStudentOrders[order.txnid] = order;
}

/** PayU echoes the amount as a decimal string; compare it in paise to avoid formatting issues. */
function toPaise(amount: string | number | undefined): number {
  const value = Number(amount);
  return Number.isFinite(value) ? Math.round(value * 100) : NaN;
}

let loggedTestPrice = false;

/** Returns the browser-reported origin when it is http(s) and on the same host as the request. */
function safeReturnOrigin(returnOrigin: string | undefined, requestOrigin: string | undefined): string | undefined {
  if (!returnOrigin || !requestOrigin) return undefined;
  try {
    const wanted = new URL(returnOrigin);
    const actual = new URL(requestOrigin);
    if (wanted.protocol !== 'https:' && wanted.protocol !== 'http:') return undefined;
    if (wanted.host.toLowerCase() !== actual.host.toLowerCase()) return undefined;
    return wanted.origin;
  } catch {
    return undefined;
  }
}

/** The request's own origin, as https unless it is a local address (proxies may report http). */
export function publicOrigin(origin: string | undefined): string | undefined {
  if (!origin) return undefined;
  try {
    const url = new URL(origin);
    const local = /^(localhost|127\.|\[?::1\]?|0\.0\.0\.0)/.test(url.hostname);
    return `${local ? url.protocol : 'https:'}//${url.host}`;
  } catch {
    return undefined;
  }
}

function sanitizePayuField(value: string, maxLen = 100): string {
  return value.replace(/[|\r\n<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function sha512Hex(payload: string): string {
  return createHash('sha512').update(payload).digest('hex').toLowerCase();
}

export class TrainingService {
  private static resolveCourseFee(course: { price?: number; duration?: string }): {
    feeInr: number;
    feePaise: number;
    feeLabel: string;
  } {
    let feeInr = typeof course.price === 'number' && course.price > 0 ? course.price : 2999;
    if (!(typeof course.price === 'number' && course.price > 0)) {
      const dur = (course.duration || '').toLowerCase();
      if (dur.includes('0.5')) feeInr = 1499;
      else if (dur.includes('2')) feeInr = 4499;
      else feeInr = 2999;
    }
    // Payment testing: PAYU_TEST_PRICE_INR=1 in backend/.env charges ₹1 for every course on a
    // development machine. A production server (the live site) ignores it and charges the real
    // course price, unless PAYU_ALLOW_LIVE_TEST_PRICE=true is ALSO set there: a deliberate,
    // temporary opt-in for a live payment test. Delete both variables right after the test.
    const isProductionServer = process.env.NODE_ENV === 'production' || process.argv.includes('--production');
    const liveTestAllowed = (process.env.PAYU_ALLOW_LIVE_TEST_PRICE || '').trim().toLowerCase() === 'true';
    const testPrice = Number(process.env.PAYU_TEST_PRICE_INR);
    if (isProductionServer && liveTestAllowed && Number.isFinite(testPrice) && testPrice > 0) {
      if (!loggedTestPrice) {
        console.warn(`[Training] LIVE TEST PRICE ACTIVE: every course is charged ₹${testPrice} on this production server. Delete PAYU_TEST_PRICE_INR and PAYU_ALLOW_LIVE_TEST_PRICE as soon as the payment test is done.`);
        loggedTestPrice = true;
      }
      feeInr = testPrice;
    } else if (isProductionServer && Number.isFinite(testPrice) && testPrice > 0) {
      if (!loggedTestPrice) {
        console.warn('[Training] PAYU_TEST_PRICE_INR is ignored on this production server: real course prices are charged. Delete the variable.');
        loggedTestPrice = true;
      }
    } else if (Number.isFinite(testPrice) && testPrice > 0) {
      if (!loggedTestPrice) {
        console.warn(`[Training] PAYU_TEST_PRICE_INR is set: every course is charged ₹${testPrice}. Remove it before going live.`);
        loggedTestPrice = true;
      }
      feeInr = testPrice;
    }
    return {
      feeInr,
      feePaise: Math.round(feeInr * 100),
      feeLabel: `₹${feeInr.toLocaleString('en-IN')}`
    };
  }

  static async createStudentRegistrationOrder(
    input: {
      courseId?: string;
      studentName?: string;
      studentEmail?: string;
      studentPhone?: string;
      collegeOrCompany?: string;
      educationBackground?: string;
      country?: string;
      /** Indian state / UT of the learner: the GST place of supply. */
      state?: string;
      /** Optional GSTIN of a company booking (its state then decides the GST). */
      gstin?: string;
      bookingFor?: 'SELF' | 'COMPANY';
      companyName?: string;
      designation?: string;
      /** window.location.origin of the page that started checkout (PayU returns there). */
      returnOrigin?: string;
    },
    callbackOrigin?: string
  ): Promise<{
    mode: 'PAYU' | 'DIRECT_RESERVATION';
    registrationNumber: string;
    txnid?: string;
    payuActionUrl?: string;
    payuParams?: Record<string, string>;
    amount: number;
    currency: string;
    courseTitle: string;
    priceLabel: string;
    gst?: GstBreakdown;
    emailStatus?: 'SENT' | 'QUEUED_NO_SMTP' | 'FAILED';
    emailFrom?: string;
    message?: string;
  }> {
    const courseId = input.courseId?.trim();
    const studentName = input.studentName?.trim();
    const studentEmail = input.studentEmail?.trim().toLowerCase();
    const studentPhone = input.studentPhone?.trim();
    if (!courseId || !studentName || !studentPhone || !studentEmail || !/^\S+@\S+\.\S+$/.test(studentEmail)) {
      throw Object.assign(new Error('Course, name, valid email, and phone number are required.'), { status: 400 });
    }

    // Learner background and who the booking is for (an individual or a company sending staff).
    const clean = (value: unknown, max: number) =>
      typeof value === 'string' ? value.replace(/[\r\n\t|<>]+/g, ' ').trim().slice(0, max) : '';
    const bookingFor = input.bookingFor === 'COMPANY' ? 'COMPANY' : 'SELF';
    const companyName = clean(input.companyName, 160);
    if (bookingFor === 'COMPANY' && companyName.length < 2) {
      throw Object.assign(new Error('Please enter the company name for a company booking.'), { status: 400 });
    }
    const educationBackground = clean(input.educationBackground, 120);
    const country = clean(input.country, 80) || 'India';
    const designation = clean(input.designation, 120);
    const gstin = normalizeGstin(input.gstin);
    if (gstin && !isValidGstin(gstin)) {
      throw Object.assign(new Error('Please enter a valid 15-character GSTIN, or leave it empty.'), { status: 400 });
    }
    // Without a state on record the supplier's state is the place of supply (IGST Act s.12(2)(b)).
    const learnerState = country.toLowerCase() === 'india' ? findIndianState(clean(input.state, 80))?.name : undefined;
    input = {
      ...input,
      collegeOrCompany: bookingFor === 'COMPANY' ? companyName : clean(input.collegeOrCompany, 160) || undefined,
    };
    const learnerNote = [
      bookingFor === 'COMPANY'
        ? `Company booking: ${companyName}${designation ? ` (${designation})` : ''}`
        : 'Individual booking',
      educationBackground && `Education: ${educationBackground}`,
      `Country: ${country}`,
      learnerState && `State: ${learnerState}`,
      gstin && `GSTIN: ${gstin}`,
    ]
      .filter(Boolean)
      .join(' · ');
    const industry = bookingFor === 'COMPANY' ? 'Corporate Food Safety Training' : 'Education & Food Safety Training';

    const course = (await records.courses.find(courseId)) as
      | { id: string; title: string; status: string; price?: number; duration?: string; originalPrice?: number; offerLabel?: string; trainingDate?: string }
      | undefined;
    if (!course || course.status !== 'PUBLISHED') {
      throw Object.assign(new Error('This course is not currently available for registration.'), { status: 404 });
    }

    // The course price is the fee before tax; 18% GST (SAC 999293) is added on top.
    const { feeInr: baseFeeInr } = this.resolveCourseFee(course);
    const gst = calculateTrainingGst(baseFeeInr, { state: learnerState, country, gstin: gstin || undefined });
    const feeInr = gst.totalInr;
    const feePaise = Math.round(feeInr * 100);
    const feeLabel = gstPriceLabel(gst);
    const gstNote = gstRecordNote(gst);
    const registrationId = `reg-${randomUUID()}`;
    const registrationNumber = `ESTR-${new Date().getFullYear()}-${registrationId.slice(-6).toUpperCase()}`;
    const txnid = `PAYU${Date.now()}${registrationId.slice(-4).toUpperCase()}`;
    const amountStr = feeInr.toFixed(2);
    const now = new Date().toISOString();

    const payuKey = process.env.PAYU_MERCHANT_KEY?.trim();
    const payuSalt = process.env.PAYU_MERCHANT_SALT?.trim();
    const payuMode = (process.env.PAYU_MODE?.trim() || 'test').toLowerCase();
    const payuActionUrl =
      process.env.PAYU_BASE_URL?.trim() ||
      (payuMode === 'live' || payuMode === 'prod' || payuMode === 'production'
        ? 'https://secure.payu.in/_payment'
        : 'https://test.payu.in/_payment');

    // Mode 1: Direct Seat Reservation + Immediate Mail Flow when PayU keys are not yet configured in .env
    if (!payuKey || !payuSalt) {
      const createdEnq = await EnquiryService.createEnquiry({
        referenceNumber: registrationNumber,
        name: studentName,
        email: studentEmail,
        phone: studentPhone,
        companyName: input.collegeOrCompany?.trim() || 'Student / Individual Learner',
        industry,
        serviceTitle: `Course Booking: ${course.title}`,
        auditStandard: course.title,
        category: 'STUDENT_TRAINING',
        preferredContactMethod: 'EMAIL',
        message: `Seat reserved with 40% batch offer for "${course.title}" (${feeLabel}${course.trainingDate ? `, Batch: ${course.trainingDate}` : ''}). ${learnerNote}. ${gstNote}.`,
        sourcePage: '/training#booking',
        privacyAcknowledged: true,
        skipAutoEmail: true
      });

      const emailResult = await EmailService.sendTrainingConfirmationEmail({
        enquiryId: createdEnq.enquiry.id,
        registrationNumber,
        studentName,
        studentEmail,
        studentPhone,
        collegeOrCompany: input.collegeOrCompany?.trim(),
        courseTitle: course.title,
        duration: course.duration,
        trainingDate: course.trainingDate,
        priceLabel: feeLabel,
        paymentMode: 'DIRECT_RESERVATION',
        paymentStatus: 'RESERVED'
      });

      await EnquiryService.updateBookingMailStatus(
        registrationNumber,
        emailResult.status,
        emailResult.fromAddress,
        `Instant seat reservation confirmed (${feeLabel}). Booking confirmation mail flow triggered (${emailResult.status}).`
      );

      rememberOrder({
        registrationId,
        registrationNumber,
        txnid,
        courseId,
        courseTitle: course.title,
        duration: course.duration,
        trainingDate: course.trainingDate,
        studentName,
        studentEmail,
        studentPhone,
        collegeOrCompany: input.collegeOrCompany?.trim(),
        amountInr: feeInr,
        amountStr,
        priceLabel: feeLabel,
        status: 'RESERVED',
        emailStatus: emailResult.status,
        enquiryId: createdEnq.enquiry.id,
        createdAt: now
      });

      if (isMySqlConnected()) {
        try {
          await db.execute(
            'INSERT INTO student_registrations (id, registration_number, course_id, student_name, student_email, student_phone, college_or_company) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [
              registrationId,
              registrationNumber,
              courseId,
              studentName.slice(0, 128),
              studentEmail,
              studentPhone.slice(0, 32),
              input.collegeOrCompany?.trim().slice(0, 191) || null
            ]
          );
        } catch (dbErr) {
          console.warn('Direct reservation MySQL insert skipped:', dbErr);
        }
      }

      return {
        mode: 'DIRECT_RESERVATION',
        registrationNumber,
        txnid,
        amount: feePaise,
        currency: 'INR',
        courseTitle: course.title,
        priceLabel: feeLabel,
        gst,
        emailStatus: emailResult.status,
        emailFrom: emailResult.fromAddress,
        message:
          emailResult.status === 'SENT'
            ? `Seat & ${feeLabel} batch offer reserved! Confirmation email sent to ${studentEmail} from training@essorcompliance.com.`
            : `Seat & ${feeLabel} batch offer reserved (${registrationNumber})! Your confirmation receipt is logged and ready; add SMTP credentials to deliver live emails.`
      };
    }

    // Mode 2: Real PayU Hosted Checkout with SHA-512 hash
    const productinfo = sanitizePayuField(`ESSOR Compliance Solutions - ${course.title}`, 100);
    const firstname = sanitizePayuField(studentName, 60);
    const cleanPhone = studentPhone.replace(/[^\d+]/g, '').slice(-15) || '9999999999';
    const udf1 = registrationNumber;
    const udf2 = sanitizePayuField(courseId, 40);
    const udf3 = sanitizePayuField(input.collegeOrCompany?.trim() || '', 80);
    const udf4 = '';
    const udf5 = '';

    // PayU SHA-512 hash sequence:
    // key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||salt
    const hashString = `${payuKey}|${txnid}|${amountStr}|${productinfo}|${firstname}|${studentEmail}|${udf1}|${udf2}|${udf3}|${udf4}|${udf5}||||||${payuSalt}`;
    const hash = sha512Hex(hashString);

    // Send PayU back to the exact origin the student is browsing (localhost vs 127.0.0.1,
    // www vs bare domain): the login lives in that origin's browser storage. It is only
    // trusted when its host matches the host this request arrived on, so it cannot point elsewhere.
    // On the live site the pages (www) and the API (api.) are separate Hostinger apps: PayU must
    // post back to the API host this order was created on, never to the static website.
    const baseOrigin = (
      safeReturnOrigin(input.returnOrigin, callbackOrigin) ||
      process.env.API_PUBLIC_URL?.trim() ||
      publicOrigin(callbackOrigin) ||
      process.env.APP_URL?.trim() ||
      'http://localhost:3000'
    ).replace(/\/$/, '');
    const surl = `${baseOrigin}/api/v1/training/payu/success`;
    const furl = `${baseOrigin}/api/v1/training/payu/failure`;

    const createdEnq = await EnquiryService.createEnquiry({
      referenceNumber: registrationNumber,
      name: studentName,
      email: studentEmail,
      phone: studentPhone,
      companyName: input.collegeOrCompany?.trim() || 'Student / Individual Learner',
      industry,
      serviceTitle: `Course Booking (PayU): ${course.title}`,
      auditStandard: course.title,
      category: 'STUDENT_TRAINING',
      preferredContactMethod: 'EMAIL',
      message: `PayU checkout initiated for "${course.title}" (${feeLabel}, TXN: ${txnid}). ${learnerNote}. ${gstNote}.`,
      sourcePage: '/training#booking',
      privacyAcknowledged: true,
      skipAutoEmail: true
    });

    rememberOrder({
      registrationId,
      registrationNumber,
      txnid,
      courseId,
      courseTitle: course.title,
      duration: course.duration,
      trainingDate: course.trainingDate,
      studentName,
      studentEmail,
      studentPhone,
      collegeOrCompany: input.collegeOrCompany?.trim(),
      amountInr: feeInr,
      amountStr,
      priceLabel: feeLabel,
      status: 'PENDING_PAYMENT',
      enquiryId: createdEnq.enquiry.id,
      createdAt: now
    });

    if (isMySqlConnected()) {
      const connection = await db.getConnection();
      try {
        await connection.beginTransaction();
        await connection.execute(
          'INSERT INTO student_registrations (id, registration_number, course_id, student_name, student_email, student_phone, college_or_company) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [
            registrationId,
            registrationNumber,
            courseId,
            studentName.slice(0, 128),
            studentEmail,
            studentPhone.slice(0, 32),
            input.collegeOrCompany?.trim().slice(0, 191) || null
          ]
        );
        await connection.execute(
          'INSERT INTO training_payments (id, registration_id, provider, provider_order_id, amount_paise, currency) VALUES (?, ?, ?, ?, ?, ?)',
          [`tp-${randomUUID()}`, registrationId, 'PAYU', txnid, feePaise, 'INR']
        );
        await connection.commit();
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    }

    return {
      mode: 'PAYU',
      registrationNumber,
      txnid,
      payuActionUrl,
      payuParams: {
        key: payuKey,
        txnid,
        amount: amountStr,
        productinfo,
        firstname,
        email: studentEmail,
        phone: cleanPhone,
        surl,
        furl,
        hash,
        udf1,
        udf2,
        udf3,
        udf4,
        udf5,
        service_provider: 'payu_paisa'
      },
      amount: feePaise,
      currency: 'INR',
      courseTitle: course.title,
      priceLabel: feeLabel,
      gst
    };
  }

  /**
   * PayU sends the learner's browser back here (surl/furl). The browser's word is never
   * taken alone: PayU's own verify_payment API is asked what really happened, so a faked
   * "success", a "failure" the bank later captured, or a cancelled checkout all end up right.
   */
  static async handlePayuCallback(body: Record<string, string | undefined>): Promise<{ redirectPath: string }> {
    const payuSalt = process.env.PAYU_MERCHANT_SALT?.trim();
    const txnid = (body.txnid || '').trim();
    const status = (body.status || '').trim().toLowerCase();
    const receivedHash = (body.hash || '').trim().toLowerCase();

    if (!txnid || !/^[A-Za-z0-9_-]{6,64}$/.test(txnid)) {
      return {
        redirectPath: paymentResultPath({
          state: 'failed',
          reason: 'We could not read the payment details sent back by PayU. If money left your account, email training@essorcompliance.com.'
        })
      };
    }

    // The merchant key is ours; never trust the one echoed in the request.
    const key = (process.env.PAYU_MERCHANT_KEY || '').trim();
    const amount = (body.amount || '').trim();
    const productinfo = (body.productinfo || '').trim();
    const firstname = (body.firstname || '').trim();
    const email = (body.email || '').trim();
    const udf1 = (body.udf1 || '').trim();
    const udf2 = (body.udf2 || '').trim();
    const udf3 = (body.udf3 || '').trim();
    const udf4 = (body.udf4 || '').trim();
    const udf5 = (body.udf5 || '').trim();
    const additionalCharges = (body.additionalCharges || '').trim();

    let hashMatches = false;
    if (payuSalt && receivedHash) {
      const reverseBase = `${payuSalt}|${status}||||||${udf5}|${udf4}|${udf3}|${udf2}|${udf1}|${email}|${firstname}|${productinfo}|${amount}|${txnid}|${key}`;
      const expectedHash = sha512Hex(additionalCharges ? `${additionalCharges}|${reverseBase}` : reverseBase);
      hashMatches =
        expectedHash.length === receivedHash.length &&
        timingSafeEqual(Buffer.from(expectedHash), Buffer.from(receivedHash));
    }
    if (!hashMatches) {
      console.warn(`[PayU] Callback for ${txnid} failed hash verification; asking PayU directly.`);
    }

    const bankText = body.error_Message || body.field9 || '';
    const fromCallback: PayuVerification = {
      outcome: classifyPayuStatus(status, body.unmappedstatus, bankText),
      status,
      unmappedStatus: body.unmappedstatus,
      amount,
      mihpayid: (body.mihpayid || '').trim(),
      mode: body.mode,
      reason: bankText
    };

    // PayU's server-to-server answer wins; the signed callback is the fallback when PayU
    // cannot be reached. An unsigned callback alone changes nothing (anyone could post one).
    const verified = await verifyPayuTransaction(txnid);
    let truth: PayuVerification | null = null;
    if (verified && verified.outcome !== 'unknown') truth = verified;
    else if (hashMatches) truth = fromCallback;
    else if (verified) truth = verified;

    if (verified && hashMatches && verified.outcome !== fromCallback.outcome && verified.outcome !== 'unknown') {
      console.warn(`[PayU] ${txnid}: browser said ${fromCallback.outcome}, PayU says ${verified.outcome}. Using PayU's answer.`);
    }

    if (!truth) {
      // Unsigned and PayU unreachable: say nothing final; the page keeps checking.
      return {
        redirectPath: paymentResultPath({
          state: 'pending',
          txnid,
          reason: 'We are confirming your payment with PayU. This page will update by itself.'
        })
      };
    }

    const view = await this.applyPayuOutcome(txnid, truth, hashMatches ? { udf1, udf2, productinfo, firstname, email } : {});
    return { redirectPath: paymentResultPath(view) };
  }

  /**
   * Records what PayU says happened to one transaction and returns what the learner sees.
   * Safe to call many times (callback, status checks, background sweep): a confirmed
   * payment is never undone and its confirmation email is sent only once.
   */
  private static async applyPayuOutcome(
    txnid: string,
    truth: PayuVerification,
    signed: { udf1?: string; udf2?: string; productinfo?: string; firstname?: string; email?: string },
    /** Only report the state already on record; change nothing. */
    peek = false
  ): Promise<PaymentStatusView> {
    return withKeyedLock(`payu:${txnid}`, async () => {
      const order = inMemoryStudentOrders[txnid];

      // What we expect, from memory or (after a restart) from the database.
      let expectedPaise = order ? toPaise(order.amountStr) : NaN;
      let dbStatus: string | undefined;
      let dbReg: { registration_number?: string; course_id?: string; student_name?: string; student_email?: string } = {};
      if (isMySqlConnected()) {
        try {
          const [rows] = await db.execute<any[]>(
            `SELECT p.amount_paise, p.status, r.registration_number, r.course_id, r.student_name, r.student_email
               FROM training_payments p LEFT JOIN student_registrations r ON r.id = p.registration_id
              WHERE p.provider_order_id = ? LIMIT 1`,
            [txnid]
          );
          if (rows[0]) {
            expectedPaise = Number(rows[0].amount_paise);
            dbStatus = String(rows[0].status || '');
            dbReg = rows[0];
          }
        } catch (err) {
          console.warn('[PayU] Could not read payment row:', err);
        }
      }

      const regNumber = order?.registrationNumber || dbReg.registration_number || signed.udf1 || undefined;
      const courseId = order?.courseId || dbReg.course_id || signed.udf2;
      let courseTitle = order?.courseTitle;
      if (!courseTitle && courseId) {
        courseTitle = ((await records.courses.find(courseId).catch(() => undefined)) as { title?: string } | undefined)?.title;
      }
      courseTitle = courseTitle || signed.productinfo?.replace(/^ESSOR Compliance Solutions - /, '') || 'Food Safety Training';
      const priceLabel =
        order?.priceLabel ||
        (Number.isFinite(expectedPaise) ? `₹${(expectedPaise / 100).toLocaleString('en-IN')}` : undefined);
      const alreadyPaid = order?.status === 'PAID' || dbStatus === 'PAID';

      const base = { txnid, reg: regNumber, course: courseTitle, amount: priceLabel };

      if (alreadyPaid) {
        // Duplicate or late notice: the booking is confirmed; never undo it or email again.
        return { ...base, state: 'success', mail: order?.emailStatus || 'SENT' };
      }

      if (peek) {
        const recorded = order?.lastOutcome || (dbStatus === 'CANCELLED' || dbStatus === 'ABANDONED' ? 'cancelled' : dbStatus === 'FAILED' ? 'failed' : undefined) || (order?.status === 'FAILED' ? 'failed' : undefined);
        if (recorded === 'cancelled' || recorded === 'failed') return { ...base, state: recorded, reason: learnerReason(recorded) };
        if (!Number.isFinite(expectedPaise)) return { ...base, state: 'failed', reason: 'This payment session has expired. Please book again; no money was taken.' };
        return { ...base, state: 'pending', reason: 'We are still confirming your payment with PayU.' };
      }

      if (!Number.isFinite(expectedPaise)) {
        if (truth.outcome === 'success') {
          console.error(`[PayU] Money captured for ${txnid} but no matching booking was found. Reconcile by hand.`);
          return {
            ...base,
            state: 'pending',
            reason: 'PayU has your payment, but we need to match it to your booking. Our training desk will confirm your seat within one working day.'
          };
        }
        return { ...base, state: 'failed', reason: 'This payment session has expired. Please book again; no money was taken.' };
      }

      const setDbStatus = async (next: string) => {
        if (!isMySqlConnected()) return;
        await db
          .execute("UPDATE training_payments SET status = ? WHERE provider_order_id = ? AND status <> 'PAID'", [next, txnid])
          .catch((err) => console.warn('[PayU] Could not update payment status:', err));
      };

      if (truth.outcome === 'pending') {
        if (dbStatus !== 'PENDING' && order?.lastOutcome !== 'pending' && regNumber) {
          await EnquiryService.addBookingNote(
            regNumber,
            `PayU payment awaiting bank confirmation (TXN: ${txnid}${truth.unmappedStatus ? `, PayU status: ${truth.unmappedStatus}` : ''}). It is re-checked automatically.`
          ).catch(() => undefined);
        }
        if (order) order.lastOutcome = 'pending';
        await setDbStatus('PENDING');
        return { ...base, state: 'pending', reason: learnerReason('pending') };
      }

      if (truth.outcome === 'unknown') {
        // PayU has no record: the learner left before paying. Nothing to record yet.
        return { ...base, state: 'failed', reason: learnerReason('unknown') };
      }

      if (truth.outcome === 'cancelled' || truth.outcome === 'failed') {
        const reason = learnerReason(truth.outcome, truth.unmappedStatus, truth.reason);
        if (order) {
          order.status = 'FAILED';
          order.lastOutcome = truth.outcome;
        }
        await setDbStatus(truth.outcome === 'cancelled' ? 'CANCELLED' : 'FAILED');
        if (regNumber) {
          const staffNote = truth.outcome === 'cancelled'
            ? 'Cancelled by the learner on the PayU page'
            : `Declined${truth.unmappedStatus ? ` (${truth.unmappedStatus})` : ''}${truth.reason ? `: ${truth.reason}` : ''}`;
          await EnquiryService.markBookingPaymentFailed(regNumber, `${staffNote} (TXN: ${txnid})`).catch((err) =>
            console.warn('Could not record failed PayU payment on booking:', err)
          );
        }
        return { ...base, state: truth.outcome, reason };
      }

      // success
      if (toPaise(truth.amount) !== expectedPaise) {
        console.error(`[PayU] Amount mismatch for ${txnid}: received ${truth.amount}, expected ${expectedPaise / 100}`);
        if (regNumber) {
          await EnquiryService.addBookingNote(
            regNumber,
            `PayU reported ₹${truth.amount || '?'} for TXN ${txnid}, but the booked fee is ₹${expectedPaise / 100}. Not confirmed: check in the PayU dashboard.`
          ).catch(() => undefined);
        }
        await setDbStatus('AMOUNT_MISMATCH');
        return {
          ...base,
          state: 'failed',
          reason: 'The paid amount does not match the course fee. Our training desk will contact you; please keep the reference below.'
        };
      }

      const mihpayid = truth.mihpayid || '';
      const studentName = order?.studentName || dbReg.student_name || signed.firstname || 'Learner';
      const studentEmail = order?.studentEmail || dbReg.student_email || signed.email || '';
      const reg = regNumber || `ESTR-${new Date().getFullYear()}-${txnid.slice(-6)}`;

      if (order) {
        order.status = 'PAID';
        order.lastOutcome = 'success';
        order.payuMihpayId = mihpayid;
        order.paymentMode = truth.mode;
      }

      if (isMySqlConnected()) {
        const connection = await db.getConnection();
        try {
          await connection.beginTransaction();
          await connection.execute(
            "UPDATE training_payments SET provider_payment_id = ?, status = 'PAID' WHERE provider_order_id = ?",
            [mihpayid || txnid, txnid]
          );
          await connection.execute(
            "UPDATE student_registrations SET status = 'PAID' WHERE registration_number = ?",
            [reg]
          );
          await connection.commit();
        } catch (dbErr) {
          await connection.rollback();
          console.warn('PayU MySQL confirmation update warning:', dbErr);
        } finally {
          connection.release();
        }
      }

      let mail = 'FAILED';
      if (studentEmail) {
        const emailResult = await EmailService.sendTrainingConfirmationEmail({
          enquiryId: order?.enquiryId,
          registrationNumber: reg,
          studentName,
          studentEmail,
          studentPhone: order?.studentPhone,
          collegeOrCompany: order?.collegeOrCompany,
          courseTitle,
          duration: order?.duration,
          trainingDate: order?.trainingDate,
          priceLabel: priceLabel || '',
          paymentMode: 'PAYU',
          paymentStatus: 'PAID',
          transactionId: txnid,
          payuMihpayId: mihpayid,
          liveClass: await this.getLiveClass(courseId)
        });
        mail = emailResult.status;
        if (order) order.emailStatus = emailResult.status;
        await EnquiryService.updateBookingMailStatus(
          reg,
          emailResult.status,
          emailResult.fromAddress,
          `PayU payment verified (${priceLabel}, TXN: ${txnid}${mihpayid ? `, PayU ID: ${mihpayid}` : ''}). Confirmation email: ${emailResult.status}.`,
          'CONVERTED'
        );
      } else {
        console.error(`[PayU] ${txnid} paid but no learner email is on record; confirm by hand.`);
      }

      return { ...base, reg, state: 'success', mail };
    });
  }

  /**
   * Public status check for one transaction, used by the training page while a payment is
   * pending or when the learner returns without a clear answer. Asks PayU at most every
   * few seconds per transaction and returns no personal details.
   */
  static async getPayuPaymentStatus(txnid: string): Promise<PaymentStatusView> {
    const id = (txnid || '').trim();
    if (!/^PAYU\d{10,16}[A-Z0-9]{4}$/i.test(id)) {
      throw Object.assign(new Error('Unknown payment reference.'), { status: 404 });
    }
    const cached = recentStatusChecks.get(id);
    if (cached && Date.now() - cached.at < STATUS_CHECK_INTERVAL_MS) return cached.view;

    let view: PaymentStatusView;
    const verified = await verifyPayuTransaction(id);
    if (verified) {
      view = await this.applyPayuOutcome(id, verified, {});
    } else {
      // PayU not reachable: report what we already know.
      view = await this.applyPayuOutcome(id, { outcome: 'unknown' }, {}, true);
    }
    if (!view.reg && view.state === 'failed' && /expired/.test(view.reason || '')) {
      throw Object.assign(new Error('Unknown payment reference.'), { status: 404 });
    }
    recentStatusChecks.set(id, { at: Date.now(), view });
    if (recentStatusChecks.size > 2000) {
      const oldest = [...recentStatusChecks.entries()].sort((a, b) => a[1].at - b[1].at).slice(0, 500);
      oldest.forEach(([k]) => recentStatusChecks.delete(k));
    }
    return view;
  }

  /**
   * Background sweep: learners often pay and close the tab before PayU sends them back,
   * or the bank answers minutes later. Every few minutes, unfinished checkouts between
   * 15 minutes and 2 days old are checked with PayU and settled.
   */
  static startPayuReconciler(): void {
    if (reconcilerTimer) return;
    if (!process.env.PAYU_MERCHANT_KEY?.trim() || !process.env.PAYU_MERCHANT_SALT?.trim()) return;
    if ((process.env.PAYU_RECONCILE_DISABLED || '').trim().toLowerCase() === 'true') return;
    const everyMs = Math.max(60_000, Number(process.env.PAYU_RECONCILE_INTERVAL_MS) || 10 * 60_000);
    reconcilerTimer = setInterval(() => {
      this.reconcilePendingPayments().catch((err) => console.warn('[PayU] Reconcile sweep failed:', err));
    }, everyMs);
    reconcilerTimer.unref?.();
  }

  /** One reconcile pass; returns how many transactions were checked. */
  static async reconcilePendingPayments(minAgeMs = 15 * 60_000): Promise<number> {
    const now = Date.now();
    const maxAgeMs = ORDER_RETENTION_MS;
    const abandonAfterMs = 3 * 60 * 60_000;
    const due = new Map<string, number>(); // txnid -> createdAt ms

    for (const order of Object.values(inMemoryStudentOrders)) {
      if (order.status !== 'PENDING_PAYMENT') continue;
      const age = now - new Date(order.createdAt).getTime();
      if (age >= minAgeMs && age <= maxAgeMs) due.set(order.txnid, new Date(order.createdAt).getTime());
    }
    if (isMySqlConnected()) {
      try {
        const [rows] = await db.execute<any[]>(
          `SELECT provider_order_id, created_at FROM training_payments
            WHERE provider = 'PAYU' AND status IN ('CREATED', 'PENDING')
              AND created_at <= ? AND created_at >= ?
            ORDER BY created_at ASC LIMIT 50`,
          [new Date(now - minAgeMs), new Date(now - maxAgeMs)]
        );
        for (const row of rows) due.set(String(row.provider_order_id), new Date(row.created_at).getTime());
      } catch (err) {
        console.warn('[PayU] Could not list pending payments:', err);
      }
    }

    let checked = 0;
    for (const [txnid, createdAt] of [...due.entries()].slice(0, 50)) {
      const verified = await verifyPayuTransaction(txnid);
      if (!verified) continue; // PayU unreachable: try again next sweep
      checked++;
      if (verified.outcome === 'unknown') {
        // Never reached PayU. After a few hours, close the checkout so the learner can rebook.
        if (now - createdAt >= abandonAfterMs) {
          await this.applyPayuOutcome(
            txnid,
            { outcome: 'cancelled', unmappedStatus: 'abandoned', reason: 'Checkout left before payment' },
            {}
          );
          if (isMySqlConnected()) {
            await db
              .execute("UPDATE training_payments SET status = 'ABANDONED' WHERE provider_order_id = ? AND status <> 'PAID'", [txnid])
              .catch(() => undefined);
          }
        }
        continue;
      }
      await this.applyPayuOutcome(txnid, verified, {});
    }
    if (checked) console.log(`[PayU] Reconcile sweep checked ${checked} unfinished payment(s).`);
    return checked;
  }

  static async getStudentBookings(actor: User): Promise<StudentBooking[]> {
    const emailLower = actor.email.toLowerCase();
    const ownEnquiries = await enquiries.listByEmail(emailLower);
    const bookings = await this.mapBookings(ownEnquiries);
    for (const booking of bookings) {
      if (booking.status === 'PAID' && booking.courseId) {
        booking.liveClass = await this.getLiveClass(booking.courseId);
      }
    }
    return bookings;
  }

  /** Turns booking enquiries into StudentBooking rows (newest first). */
  private static async mapBookings(ownEnquiries: Enquiry[]): Promise<StudentBooking[]> {
    const courses = (await records.courses.list()) as Array<{
      id: string; title: string; duration?: string; trainingDate?: string; price?: number; originalPrice?: number;
    }>;
    const courseByTitle = new Map(courses.map((c) => [c.title.toLowerCase(), c]));

    return ownEnquiries
      .filter((e) => e.category === 'STUDENT_TRAINING' || e.referenceNumber.startsWith('ESTR-'))
      .map((e) => {
        const courseTitle = e.auditStandard || (e.serviceTitle || '').replace(/^Course Booking( \(PayU\))?:\s*/, '') || 'Food Safety Training';
        const course = courseByTitle.get(courseTitle.toLowerCase());
        const viaPayu = /\(PayU\)/.test(e.serviceTitle || '') || /PayU checkout initiated/.test(e.message || '');
        let status: StudentBooking['status'];
        if (e.status === 'CONVERTED') status = 'PAID';
        else if (!viaPayu) status = 'RESERVED';
        else if (e.status === 'CLOSED') status = 'PAYMENT_FAILED';
        else status = 'PENDING_PAYMENT';

        const txnMatch = /TXN: (PAYU[\w]+)/.exec(e.message || '');
        // The fee actually booked is recorded in the booking message; fall back to today's price.
        const bookedFee = /\((₹\d{1,3}(?:,\d{2,3})*)/.exec(e.message || '')?.[1];
        const booking: StudentBooking = {
          id: e.id,
          registrationNumber: e.referenceNumber,
          courseId: course?.id,
          courseTitle,
          trainingDate: course?.trainingDate,
          duration: course?.duration,
          amountLabel: bookedFee
            ? `${bookedFee}${/GST: SAC/.test(e.message || '') ? ' incl. GST' : ''}`
            : course?.price ? `₹${course.price.toLocaleString('en-IN')} + GST` : undefined,
          paymentMode: viaPayu ? 'PAYU' : 'RESERVATION',
          transactionId: txnMatch?.[1],
          status,
          emailStatus: e.emailStatus,
          createdAt: e.createdAt,
          message: e.message
        };
        return booking;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  static async getAllSessions(actor: User): Promise<TrainingSession[]> {
    if (actor.role === 'PARTICIPANT') {
      // Participants see only the sessions they are enrolled in, whatever organization ran them.
      const all = (await records.sessions.list()) as TrainingSession[];
      const email = actor.email.toLowerCase();
      return all.filter((s) => (s.enrollments || []).some((e) => e.participantEmail.toLowerCase() === email));
    }
    const scope = tenantListOptions(actor);
    if (!scope) return [];
    return (await records.sessions.list(scope)) as TrainingSession[];
  }

  static async upsertSession(session: TrainingSession, actor: User): Promise<TrainingSession> {
    if (!session.id || !session.sessionCode || !session.courseId || !session.startDate) {
      throw Object.assign(new Error('Session id, code, course, and start date are required'), { status: 400 });
    }
    assertOrganizationAccess(actor, session.organizationId);
    const updated = {
      ...session,
      enrollments: Array.isArray(session.enrollments) ? session.enrollments : [],
      updatedAt: new Date().toISOString()
    };
    await records.sessions.save(updated, { organizationId: updated.organizationId, status: updated.status });
    await AuditLogService.log(actor, 'UPSERT', 'SESSION', updated.id, `Saved session ${updated.sessionCode}`);
    return updated;
  }

  static async enrollParticipant(
    sessionId: string,
    participantName: string,
    participantEmail: string,
    actor: User
  ): Promise<TrainingSession> {
    const target = (await records.sessions.find(sessionId)) as TrainingSession | undefined;
    if (!target) throw Object.assign(new Error('Session not found'), { status: 404 });
    assertOrganizationAccess(actor, target.organizationId);
    if (!participantName?.trim() || !/^\S+@\S+\.\S+$/.test(participantEmail || '')) {
      throw Object.assign(new Error('Participant name and valid email are required'), { status: 400 });
    }
    if (target.enrollments.some((e) => e.participantEmail.toLowerCase() === participantEmail.toLowerCase())) {
      throw Object.assign(new Error('Participant is already enrolled'), { status: 409 });
    }
    if (target.enrollments.length >= target.maxSeats) {
      throw Object.assign(new Error('Session has reached capacity'), { status: 409 });
    }
    const now = new Date().toISOString();
    target.enrollments.push({
      id: `enr-${randomUUID()}`,
      sessionId: target.id,
      participantId: `usr-${randomUUID()}`,
      participantName: participantName.trim(),
      participantEmail: participantEmail.trim().toLowerCase(),
      organizationId: target.organizationId,
      organizationName: target.organizationName,
      attendance: 'PRESENT',
      attendanceMarkedAt: now,
      attendanceMarkedBy: actor.name,
      assessmentStatus: 'PENDING',
      completionStatus: 'ENROLLED',
      enrolledAt: now
    });
    target.updatedAt = now;
    await records.sessions.save(target, { organizationId: target.organizationId, status: target.status });
    await AuditLogService.log(actor, 'ENROL_PARTICIPANT', 'SESSION', target.id, `Enrolled ${participantName}`);
    return target;
  }

  static async recordAttendance(
    sessionId: string,
    enrollmentId: string,
    status: AttendanceStatus,
    actor: User
  ): Promise<TrainingSession> {
    const target = (await records.sessions.find(sessionId)) as TrainingSession | undefined;
    if (!target) throw Object.assign(new Error('Session not found'), { status: 404 });
    assertOrganizationAccess(actor, target.organizationId);
    if (!['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'].includes(status)) {
      throw Object.assign(new Error('Invalid attendance status'), { status: 400 });
    }
    const enrollment = target.enrollments.find((e) => e.id === enrollmentId);
    if (!enrollment) throw Object.assign(new Error('Enrollment not found'), { status: 404 });
    enrollment.attendance = status;
    enrollment.attendanceMarkedAt = new Date().toISOString();
    enrollment.attendanceMarkedBy = actor.name;
    enrollment.completionStatus = 'ATTENDED';
    target.updatedAt = enrollment.attendanceMarkedAt;
    await records.sessions.save(target, { organizationId: target.organizationId, status: target.status });
    await AuditLogService.log(actor, 'RECORD_ATTENDANCE', 'SESSION', target.id, `Recorded attendance for ${enrollment.participantName}`);
    return target;
  }

  static async recordAssessment(
    sessionId: string,
    enrollmentId: string,
    score: number,
    remarks: string | undefined,
    actor: User
  ): Promise<TrainingSession> {
    if (!Number.isFinite(score) || score < 0 || score > 100) {
      throw Object.assign(new Error('Score must be between 0 and 100'), { status: 400 });
    }
    const target = (await records.sessions.find(sessionId)) as TrainingSession | undefined;
    if (!target) throw Object.assign(new Error('Session not found'), { status: 404 });
    assertOrganizationAccess(actor, target.organizationId);
    const enrollment = target.enrollments.find((e) => e.id === enrollmentId);
    if (!enrollment) throw Object.assign(new Error('Enrollment not found'), { status: 404 });
    enrollment.assessmentScore = score;
    enrollment.assessmentRemarks = remarks?.trim();
    enrollment.assessmentStatus = score >= target.passingAssessmentScore ? 'PASSED' : 'FAILED';
    enrollment.completionStatus = score >= target.passingAssessmentScore ? 'SUBMITTED_FOR_APPROVAL' : 'ASSESSED';
    target.updatedAt = new Date().toISOString();
    await records.sessions.save(target, { organizationId: target.organizationId, status: target.status });
    await AuditLogService.log(actor, 'RECORD_ASSESSMENT', 'SESSION', target.id, `Recorded score for ${enrollment.participantName}`);
    return target;
  }

  static async approveAndIssue(
    sessionId: string,
    enrollmentId: string,
    actor: User
  ): Promise<{ session: TrainingSession; certificate: Certificate }> {
    // One issuance at a time: the enrollment is re-read inside the lock (so it cannot be
    // approved twice) and the next certificate number cannot be handed out twice.
    return withKeyedLock('certificate-issue', () => this.approveAndIssueLocked(sessionId, enrollmentId, actor));
  }

  /** Next free ECS-CERT-<year>-NNNNN number for the given year (default: this year). */
  private static async nextCertificateNumber(year = new Date().getFullYear()): Promise<string> {
    const prefix = `ECS-CERT-${year}-`;
    const all = (await records.certificates.list()) as Certificate[];
    const highest = all.reduce((max, c) => {
      if (!c.certificateNumber?.startsWith(prefix)) return max;
      const sequence = Number(c.certificateNumber.slice(prefix.length));
      return Number.isFinite(sequence) ? Math.max(max, sequence) : max;
    }, 0);
    let next = highest + 1;
    // Defensive: skip any number that is somehow taken already.
    while ((await records.certificates.findByField('certificateNumber', `${prefix}${String(next).padStart(5, '0')}`)).length) {
      next += 1;
    }
    return `${prefix}${String(next).padStart(5, '0')}`;
  }

  private static async approveAndIssueLocked(
    sessionId: string,
    enrollmentId: string,
    actor: User
  ): Promise<{ session: TrainingSession; certificate: Certificate }> {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      const session = (await records.sessions.find(sessionId)) as TrainingSession | undefined;
      if (!session) throw Object.assign(new Error('Session not found'), { status: 404 });
      assertOrganizationAccess(actor, session.organizationId);
      const enrollment = session.enrollments.find((e) => e.id === enrollmentId);
      if (!enrollment) throw Object.assign(new Error('Enrollment not found'), { status: 404 });
      if (enrollment.completionStatus === 'APPROVED' || enrollment.assessmentStatus !== 'PASSED') {
        throw Object.assign(new Error('Only a passed, unissued enrollment can be approved'), { status: 409 });
      }
      const number = await this.nextCertificateNumber();
      const now = new Date().toISOString();
      const certificate: Certificate = {
        id: `cert-${randomUUID()}`,
        certificateNumber: number,
        verificationToken: randomUUID(),
        participantId: enrollment.participantId,
        participantName: enrollment.participantName,
        participantEmail: enrollment.participantEmail,
        organizationName: enrollment.organizationName || session.organizationName,
        courseId: session.courseId,
        courseTitle: session.courseTitle,
        sessionId,
        completionDate: now,
        durationHours: durationToHours(((await records.courses.find(session.courseId)) as { duration?: string } | undefined)?.duration),
        gradeScore: enrollment.assessmentScore,
        issueDate: now,
        issuedByName: certificateSignatory(actor).name,
        issuedByRole: certificateSignatory(actor).title,
        status: 'ISSUED',
        verificationCount: 0,
        createdAt: now,
        updatedAt: now
      };
      enrollment.completionStatus = 'APPROVED';
      enrollment.approvedBy = actor.name;
      enrollment.approvedAt = now;
      enrollment.certificateId = certificate.id;
      enrollment.certificateNumber = certificate.certificateNumber;
      session.updatedAt = now;
      await records.certificates.save(certificate, { status: certificate.status }, connection);
      await records.sessions.save(session, { organizationId: session.organizationId, status: session.status }, connection);
      await connection.commit();
      await AuditLogService.log(actor, 'ISSUE_CERTIFICATE', 'CERTIFICATE', certificate.id, `Issued ${certificate.certificateNumber}`);
      return { session, certificate };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  // ---------------------------------------------------------------------------
  // Simple online-training desk: paid bookings, Zoom class per course, certificates
  // ---------------------------------------------------------------------------

  /** The Zoom class saved for a course (stored as a private training-session record). */
  static async getLiveClass(courseId?: string): Promise<LiveClassInfo | undefined> {
    if (!courseId) return undefined;
    const session = (await records.sessions.find(`${LIVE_CLASS_PREFIX}${courseId}`)) as
      | (TrainingSession & { zoomMeetingId?: string; zoomPasscode?: string; classTime?: string; notes?: string })
      | undefined;
    if (!session?.venueOrLink) return undefined;
    return {
      joinUrl: session.venueOrLink,
      meetingId: session.zoomMeetingId,
      passcode: session.zoomPasscode,
      classTime: session.classTime,
      notes: session.notes
    };
  }

  /** All Zoom classes keyed by course id (admin screen). */
  static async listLiveClasses(): Promise<Record<string, LiveClassInfo>> {
    const result: Record<string, LiveClassInfo> = {};
    const all = (await records.sessions.list()) as Array<TrainingSession & Record<string, any>>;
    for (const session of all) {
      if (!session.id?.startsWith(LIVE_CLASS_PREFIX) || !session.venueOrLink) continue;
      result[session.courseId] = {
        joinUrl: session.venueOrLink,
        meetingId: session.zoomMeetingId,
        passcode: session.zoomPasscode,
        classTime: session.classTime,
        notes: session.notes
      };
    }
    return result;
  }

  /**
   * Saves the Zoom class for a course. With notify=true every paid student of that
   * course is emailed the joining details.
   */
  static async saveLiveClass(
    courseId: string,
    input: Partial<LiveClassInfo>,
    notify: boolean,
    actor: User
  ): Promise<{ liveClass: LiveClassInfo; emailed: number; queued: number; failed: number }> {
    const course = (await records.courses.find(courseId)) as { id: string; title: string; category?: string; trainingDate?: string } | undefined;
    if (!course) throw Object.assign(new Error('Course not found'), { status: 404 });
    const joinUrl = String(input.joinUrl || '').trim();
    if (!/^https:\/\/[^\s]+$/i.test(joinUrl)) {
      throw Object.assign(new Error('Please paste the full Zoom link starting with https://'), { status: 400 });
    }
    const clean = (value: unknown, max: number) => String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, max) || undefined;
    const liveClass: LiveClassInfo = {
      joinUrl: joinUrl.slice(0, 500),
      meetingId: clean(input.meetingId, 40),
      passcode: clean(input.passcode, 40),
      classTime: clean(input.classTime, 120),
      notes: clean(input.notes, 300)
    };

    const id = `${LIVE_CLASS_PREFIX}${courseId}`;
    const existing = (await records.sessions.find(id)) as TrainingSession | undefined;
    const now = new Date().toISOString();
    const session = {
      ...(existing || {}),
      id,
      sessionCode: `ZOOM-${courseId.toUpperCase()}`,
      courseId,
      courseTitle: course.title,
      courseCategory: course.category || 'Training',
      trainerId: existing?.trainerId || '',
      trainerName: existing?.trainerName || 'ESSOR Training Academy',
      deliveryType: 'Virtual' as const,
      startDate: existing?.startDate || now,
      endDate: existing?.endDate || now,
      venueOrLink: liveClass.joinUrl,
      zoomMeetingId: liveClass.meetingId,
      zoomPasscode: liveClass.passcode,
      classTime: liveClass.classTime || course.trainingDate,
      notes: liveClass.notes,
      status: 'PUBLISHED' as const,
      maxSeats: existing?.maxSeats || 500,
      enrollments: existing?.enrollments || [],
      attendanceThresholdPercent: existing?.attendanceThresholdPercent || 80,
      passingAssessmentScore: existing?.passingAssessmentScore || 60,
      createdAt: existing?.createdAt || now,
      updatedAt: now
    };
    await records.sessions.save(session, { status: session.status });
    await AuditLogService.log(actor, 'UPSERT', 'SESSION', id, `Saved Zoom class for ${course.title}`);

    let emailed = 0;
    let queued = 0;
    let failed = 0;
    if (notify) {
      const paid = (await this.listBookingsForAdmin()).filter((b) => b.status === 'PAID' && b.courseId === courseId);
      for (const booking of paid) {
        const result = await EmailService.sendLiveClassEmail({
          studentName: booking.studentName,
          studentEmail: booking.studentEmail,
          registrationNumber: booking.registrationNumber,
          courseTitle: booking.courseTitle,
          enquiryId: booking.id,
          liveClass: { ...liveClass, classTime: session.classTime }
        });
        if (result.status === 'SENT') emailed += 1;
        else if (result.status === 'QUEUED_NO_SMTP') queued += 1;
        else failed += 1;
      }
    }
    return { liveClass: { ...liveClass, classTime: session.classTime }, emailed, queued, failed };
  }

  /** Every training booking with student details and certificate state (admin screen). */
  static async listBookingsForAdmin(): Promise<AdminTrainingBooking[]> {
    const all = await enquiries.list();
    const bookingEnquiries = all.filter((e) => e.category === 'STUDENT_TRAINING' && e.referenceNumber?.startsWith('ESTR-'));
    const mapped = await this.mapBookings(bookingEnquiries);
    const byId = new Map(bookingEnquiries.map((e) => [e.id, e]));
    const certificates = (await records.certificates.list()) as Certificate[];
    const certKey = (email: string, courseId?: string, courseTitle?: string) =>
      `${email.toLowerCase()}|${courseId || (courseTitle || '').toLowerCase()}`;
    const certByKey = new Map<string, Certificate>();
    for (const cert of certificates) {
      if (cert.status === 'REVOKED') continue;
      certByKey.set(certKey(cert.participantEmail, cert.courseId), cert);
      certByKey.set(certKey(cert.participantEmail, undefined, cert.courseTitle), cert);
    }
    return mapped.map((booking) => {
      const enquiry = byId.get(booking.id)!;
      // Only a paid booking carries a certificate: a failed or unpaid booking for the same course
      // must never look certified (a certificate is issued by the desk for a paid booking only).
      const cert = booking.status !== 'PAID' ? undefined :
        certByKey.get(certKey(enquiry.email, booking.courseId)) ||
        certByKey.get(certKey(enquiry.email, undefined, booking.courseTitle));
      return {
        ...booking,
        studentName: enquiry.name,
        studentEmail: enquiry.email,
        studentPhone: enquiry.phone,
        organization: enquiry.companyName,
        certificateNumber: cert?.certificateNumber,
        certificateId: cert?.id
      };
    });
  }

  /** Records an offline payment (bank transfer, cash, UPI to account) for a reserved seat. */
  static async markBookingPaid(referenceNumber: string, actor: User): Promise<AdminTrainingBooking> {
    const enquiry = await enquiries.findByReference(referenceNumber);
    if (!enquiry || enquiry.category !== 'STUDENT_TRAINING') throw Object.assign(new Error('Booking not found'), { status: 404 });
    if (enquiry.status !== 'CONVERTED') {
      await EnquiryService.updateStatus(enquiry.id, 'CONVERTED', `Payment received offline (recorded by ${actor.name})`, actor);
      const [booking] = await this.mapBookings([{ ...enquiry, status: 'CONVERTED' }]);
      await EmailService.sendTrainingConfirmationEmail({
        enquiryId: enquiry.id,
        registrationNumber: enquiry.referenceNumber,
        studentName: enquiry.name,
        studentEmail: enquiry.email,
        studentPhone: enquiry.phone,
        collegeOrCompany: enquiry.companyName,
        courseTitle: booking.courseTitle,
        duration: booking.duration,
        trainingDate: booking.trainingDate,
        priceLabel: booking.amountLabel || 'Course fee',
        paymentMode: 'DIRECT_RESERVATION',
        paymentStatus: 'PAID',
        liveClass: await this.getLiveClass(booking.courseId)
      });
    }
    const refreshed = (await this.listBookingsForAdmin()).find((b) => b.registrationNumber === referenceNumber);
    if (!refreshed) throw Object.assign(new Error('Booking not found'), { status: 404 });
    return refreshed;
  }

  /**
   * Issues the certificate for a paid booking in one step (no batch needed). Safe to call
   * twice: a student gets one certificate per course.
   */
  static async issueCertificateForBooking(
    referenceNumber: string,
    actor: User,
    portalBaseUrl: string
  ): Promise<{ certificate: Certificate; alreadyIssued: boolean; emailStatus?: string }> {
    return withKeyedLock('certificate-issue', async () => {
      const booking = (await this.listBookingsForAdmin()).find((b) => b.registrationNumber === referenceNumber);
      if (!booking) throw Object.assign(new Error('Booking not found'), { status: 404 });
      if (booking.status !== 'PAID') {
        throw Object.assign(new Error('Certificates can only be issued for paid bookings. Mark the booking as paid first.'), { status: 409 });
      }
      if (booking.certificateId) {
        const existing = (await records.certificates.find(booking.certificateId)) as Certificate;
        return { certificate: withOfficialSignatory(existing), alreadyIssued: true };
      }

      const users = (await records.users.findByField('email', booking.studentEmail.toLowerCase())) as User[];
      const signatory = certificateSignatory(actor);
      const now = new Date().toISOString();
      const certificate: Certificate = {
        id: `cert-${randomUUID()}`,
        certificateNumber: await this.nextCertificateNumber(),
        verificationToken: randomUUID(),
        participantId: users[0]?.id || `ext-${randomUUID()}`,
        participantName: booking.studentName,
        participantEmail: booking.studentEmail.toLowerCase(),
        organizationName: /individual|student|not specified/i.test(booking.organization || '') ? undefined : booking.organization,
        courseId: booking.courseId || '',
        courseTitle: booking.courseTitle,
        sessionId: `${LIVE_CLASS_PREFIX}${booking.courseId || 'course'}`,
        completionDate: now,
        durationHours: durationToHours(booking.duration),
        issueDate: now,
        issuedByName: signatory.name,
        issuedByRole: signatory.title,
        status: 'ISSUED',
        verificationCount: 0,
        createdAt: now,
        updatedAt: now
      };
      await records.certificates.save(certificate, { status: certificate.status });
      await AuditLogService.log(actor, 'ISSUE_CERTIFICATE', 'CERTIFICATE', certificate.id, `Issued ${certificate.certificateNumber} for booking ${referenceNumber}`);

      const base = portalBaseUrl.replace(/\/+$/, '');
      const mail = await EmailService.sendCertificateIssuedEmail({
        studentName: certificate.participantName,
        studentEmail: certificate.participantEmail,
        courseTitle: certificate.courseTitle,
        certificateNumber: certificate.certificateNumber,
        verifyUrl: `${base}/verify-certificate?cert=${encodeURIComponent(certificate.certificateNumber)}`,
        portalUrl: `${base}/participant?tab=certificates`,
        downloadUrl: certificateDownloadUrl(base, certificate.certificateNumber, certificate.verificationToken),
        referenceNumber,
        completionDate: certificate.completionDate,
        durationHours: certificate.durationHours
      });
      return { certificate, alreadyIssued: false, emailStatus: mail.status };
    });
  }

  /**
   * Instant certificate: an admin types the learner's name and picks the course, and the
   * certificate is issued at once (no booking, payment or batch needed). It gets a normal
   * ECS-CERT number, is verifiable by QR / number, and is emailed only if an email is given.
   */
  static async issueInstantCertificate(
    input: {
      participantName?: string;
      participantEmail?: string;
      organizationName?: string;
      courseId?: string;
      courseTitle?: string;
      completionDate?: string;
      /** Certificate (issue) date; may be in the past. Defaults to now. */
      issueDate?: string;
      durationHours?: number;
      sendEmail?: boolean;
    },
    actor: User,
    portalBaseUrl: string
  ): Promise<{ certificate: Certificate; alreadyIssued: boolean; emailStatus?: string }> {
    const clean = (value: unknown, max: number) =>
      typeof value === 'string' ? value.replace(/[\r\n<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';
    const participantName = clean(input.participantName, 120);
    if (participantName.length < 2) throw Object.assign(new Error("Enter the learner's full name."), { status: 400 });
    const participantEmail = clean(input.participantEmail, 254).toLowerCase();
    if (participantEmail && !/^\S+@\S+\.\S+$/.test(participantEmail)) {
      throw Object.assign(new Error('Enter a valid email address, or leave it empty.'), { status: 400 });
    }

    const courseId = clean(input.courseId, 120);
    const course = courseId
      ? ((await records.courses.find(courseId)) as { id: string; title: string; duration?: string } | undefined)
      : undefined;
    if (courseId && !course) throw Object.assign(new Error('That course was not found. Pick it again from the list.'), { status: 400 });
    const courseTitle = course?.title || clean(input.courseTitle, 200);
    if (courseTitle.length < 3) throw Object.assign(new Error('Pick a course, or type the training name.'), { status: 400 });

    // A plain YYYY-MM-DD from a date picker is read as midday in India, so it never shifts a day.
    const parseDay = (value: string) => new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T06:30:00.000Z` : value);
    let issued = new Date();
    if (input.issueDate) {
      const parsed = parseDay(String(input.issueDate));
      if (Number.isNaN(parsed.getTime())) throw Object.assign(new Error('Enter a valid certificate date.'), { status: 400 });
      if (parsed.getTime() > Date.now() + 36 * 3600_000) {
        throw Object.assign(new Error('The certificate date cannot be in the future.'), { status: 400 });
      }
      if (parsed.getFullYear() < 2015) throw Object.assign(new Error('The certificate date is too far in the past.'), { status: 400 });
      issued = parsed;
    }
    const backDated = issued.getTime() < Date.now() - 36 * 3600_000;

    let completion = new Date(issued.getTime());
    if (input.completionDate) {
      const parsed = parseDay(String(input.completionDate));
      if (Number.isNaN(parsed.getTime())) throw Object.assign(new Error('Enter a valid completion date.'), { status: 400 });
      if (parsed.getTime() > Date.now() + 36 * 3600_000) {
        throw Object.assign(new Error('The completion date cannot be in the future.'), { status: 400 });
      }
      completion = parsed;
    }
    if (completion.getTime() > issued.getTime() + 36 * 3600_000) {
      throw Object.assign(new Error('The completion date cannot be after the certificate date.'), { status: 400 });
    }
    const hoursInput = Number(input.durationHours);
    const durationHours =
      Number.isFinite(hoursInput) && hoursInput > 0 && hoursInput <= 200 ? Math.round(hoursInput) : durationToHours(course?.duration);

    return withKeyedLock('certificate-issue', async () => {
      // One valid certificate per learner per course: issuing twice returns the first one.
      if (participantEmail) {
        const mine = (await records.certificates.findByField('participantEmail', participantEmail, 500)) as Certificate[];
        const existing = mine.find(
          (c) =>
            c.status !== 'REVOKED' &&
            (course ? c.courseId === course.id : c.courseTitle.toLowerCase() === courseTitle.toLowerCase())
        );
        if (existing) return { certificate: withOfficialSignatory(existing), alreadyIssued: true };
      }

      const users = participantEmail ? ((await records.users.findByField('email', participantEmail)) as User[]) : [];
      const signatory = certificateSignatory(actor);
      const now = new Date().toISOString();
      const organizationName = clean(input.organizationName, 160);
      const certificate: Certificate = {
        id: `cert-${randomUUID()}`,
        certificateNumber: await this.nextCertificateNumber(issued.getFullYear()),
        verificationToken: randomUUID(),
        participantId: users[0]?.id || `ext-${randomUUID()}`,
        participantName,
        participantEmail,
        organizationName: organizationName || undefined,
        courseId: course?.id || '',
        courseTitle,
        sessionId: `instant-${randomUUID()}`,
        completionDate: completion.toISOString(),
        durationHours,
        // createdAt keeps the real time it was made; issueDate is the date printed on it.
        issueDate: issued.toISOString(),
        issuedByName: signatory.name,
        issuedByRole: signatory.title,
        status: 'ISSUED',
        verificationCount: 0,
        createdAt: now,
        updatedAt: now
      };
      await records.certificates.save(certificate, { status: certificate.status });
      await AuditLogService.log(
        actor,
        'ISSUE_CERTIFICATE',
        'CERTIFICATE',
        certificate.id,
        `Instant certificate ${certificate.certificateNumber} issued to ${participantName} for "${courseTitle}"` +
          (backDated ? ` (dated ${certificate.issueDate.slice(0, 10)}, created ${now.slice(0, 10)})` : '')
      );

      let emailStatus: string | undefined;
      const base = portalBaseUrl.replace(/\/+$/, '');
      const verifyUrl = `${base}/verify-certificate?cert=${encodeURIComponent(certificate.certificateNumber)}`;
      if (participantEmail && input.sendEmail !== false) {
        const mail = await EmailService.sendCertificateIssuedEmail({
          studentName: participantName,
          studentEmail: participantEmail,
          courseTitle,
          certificateNumber: certificate.certificateNumber,
          verifyUrl,
          portalUrl: `${base}/participant?tab=certificates`,
          downloadUrl: certificateDownloadUrl(base, certificate.certificateNumber, certificate.verificationToken),
          referenceNumber: certificate.certificateNumber,
          completionDate: certificate.completionDate,
          durationHours: certificate.durationHours
        });
        emailStatus = mail.status;
      }
      // Copy for the admin inbox; a mail problem must never undo the certificate.
      try {
        await EmailService.sendCertificateAdminAlert({
          certificateNumber: certificate.certificateNumber,
          participantName,
          participantEmail: participantEmail || undefined,
          organizationName: organizationName || undefined,
          courseTitle,
          completionDate: certificate.completionDate,
          issuedBy: actor.name || actor.email || 'Admin',
          verifyUrl,
          learnerEmailStatus: emailStatus
        });
      } catch (error) {
        console.error('[TrainingService] Admin certificate alert failed:', error);
      }
      return { certificate, alreadyIssued: false, emailStatus };
    });
  }
}
