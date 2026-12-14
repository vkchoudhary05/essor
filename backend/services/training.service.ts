import { createHash, randomUUID, timingSafeEqual } from 'crypto';
import { db, isMySqlConnected } from '../config/database';
import { records } from '../repositories/mysql-record.repository';
import { enquiries } from '../repositories/enquiry.repository';
import { AuditLogService } from './auditLog.service';
import { EnquiryService } from './enquiry.service';
import { EmailService } from './email.service';
import { assertOrganizationAccess } from '../middlewares/authorization.middleware';
import { TrainingSession, Certificate, AttendanceStatus, User } from '../types';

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
}

const inMemoryStudentOrders: Record<string, StudentOrderRecord> = {};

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

    const course = (await records.courses.find(courseId)) as
      | { id: string; title: string; status: string; price?: number; duration?: string; originalPrice?: number; offerLabel?: string; trainingDate?: string }
      | undefined;
    if (!course || course.status !== 'PUBLISHED') {
      throw Object.assign(new Error('This course is not currently available for registration.'), { status: 404 });
    }

    const { feeInr, feePaise, feeLabel } = this.resolveCourseFee(course);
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
        industry: 'Education & Food Safety Training',
        serviceTitle: `Course Booking: ${course.title}`,
        auditStandard: course.title,
        category: 'STUDENT_TRAINING',
        preferredContactMethod: 'EMAIL',
        message: `Seat reserved with 40% batch offer for "${course.title}" (${feeLabel}${course.trainingDate ? `, Batch: ${course.trainingDate}` : ''}).`,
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

      inMemoryStudentOrders[txnid] = {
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
      };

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
        emailStatus: emailResult.status,
        emailFrom: emailResult.fromAddress,
        message:
          emailResult.status === 'SENT'
            ? `Seat & ${feeLabel} batch offer reserved! Confirmation email sent to ${studentEmail} from training@essorcompliance.com.`
            : `Seat & ${feeLabel} batch offer reserved (${registrationNumber})! Your confirmation receipt is logged and ready; add SMTP credentials to deliver live emails.`
      };
    }

    // Mode 2: Real PayU Hosted Checkout with SHA-512 hash
    const productinfo = sanitizePayuField(course.title, 95);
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

    const baseOrigin = (process.env.APP_URL?.trim() || callbackOrigin || 'http://localhost:3000').replace(/\/$/, '');
    const surl = `${baseOrigin}/api/v1/training/payu/success`;
    const furl = `${baseOrigin}/api/v1/training/payu/failure`;

    const createdEnq = await EnquiryService.createEnquiry({
      referenceNumber: registrationNumber,
      name: studentName,
      email: studentEmail,
      phone: studentPhone,
      companyName: input.collegeOrCompany?.trim() || 'Student / Individual Learner',
      industry: 'Education & Food Safety Training',
      serviceTitle: `Course Booking (PayU): ${course.title}`,
      auditStandard: course.title,
      category: 'STUDENT_TRAINING',
      preferredContactMethod: 'EMAIL',
      message: `PayU checkout initiated for "${course.title}" (${feeLabel}, TXN: ${txnid}).`,
      sourcePage: '/training#booking',
      privacyAcknowledged: true,
      skipAutoEmail: true
    });

    inMemoryStudentOrders[txnid] = {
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
    };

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
          'INSERT INTO training_payments (id, registration_id, provider_order_id, amount_paise, currency) VALUES (?, ?, ?, ?, ?)',
          [`tp-${randomUUID()}`, registrationId, txnid, feePaise, 'INR']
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
      priceLabel: feeLabel
    };
  }

  static async handlePayuCallback(body: Record<string, string | undefined>): Promise<{ redirectPath: string }> {
    const payuSalt = process.env.PAYU_MERCHANT_SALT?.trim();
    const txnid = (body.txnid || '').trim();
    const status = (body.status || '').trim().toLowerCase();
    const mihpayid = (body.mihpayid || '').trim();
    const receivedHash = (body.hash || '').trim().toLowerCase();

    if (!payuSalt || !txnid || !receivedHash) {
      return {
        redirectPath: `/training?payment=failed&reason=${encodeURIComponent('Missing PayU verification parameters.')}`
      };
    }

    const order = inMemoryStudentOrders[txnid];
    if (!order && !isMySqlConnected()) {
      return {
        redirectPath: `/training?payment=failed&txnid=${encodeURIComponent(txnid)}&reason=${encodeURIComponent('Payment session expired or unknown transaction ID.')}`
      };
    }

    const key = (body.key || process.env.PAYU_MERCHANT_KEY || '').trim();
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

    const reverseBase = `${payuSalt}|${status}||||||${udf5}|${udf4}|${udf3}|${udf2}|${udf1}|${email}|${firstname}|${productinfo}|${amount}|${txnid}|${key}`;
    const expectedHash = sha512Hex(additionalCharges ? `${additionalCharges}|${reverseBase}` : reverseBase);

    const hashMatches =
      expectedHash.length === receivedHash.length &&
      timingSafeEqual(Buffer.from(expectedHash), Buffer.from(receivedHash));

    if (!hashMatches || status !== 'success') {
      if (order) {
        order.status = 'FAILED';
      }
      if (isMySqlConnected()) {
        await db.execute("UPDATE training_payments SET status = 'FAILED' WHERE provider_order_id = ?", [txnid]).catch(() => undefined);
      }
      const errReason = body.error_Message || body.field9 || (!hashMatches ? 'Payment hash verification failed' : 'Payment was cancelled or declined');
      return {
        redirectPath: `/training?payment=failed&txnid=${encodeURIComponent(txnid)}&reason=${encodeURIComponent(errReason)}`
      };
    }

    const regNumber = order?.registrationNumber || udf1 || `ESTR-${new Date().getFullYear()}-${txnid.slice(-6)}`;
    const courseTitle = order?.courseTitle || productinfo || 'Food Safety Training';
    const studentName = order?.studentName || firstname || 'Learner';
    const studentEmail = order?.studentEmail || email;
    const priceLabel = order?.priceLabel || `₹${Number(amount || 0).toLocaleString('en-IN')}`;

    if (order) {
      order.status = 'PAID';
      order.payuMihpayId = mihpayid;
      order.paymentMode = body.mode;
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
          [regNumber]
        );
        await connection.commit();
      } catch (dbErr) {
        await connection.rollback();
        console.warn('PayU MySQL confirmation update warning:', dbErr);
      } finally {
        connection.release();
      }
    }

    const emailResult = await EmailService.sendTrainingConfirmationEmail({
      enquiryId: order?.enquiryId,
      registrationNumber: regNumber,
      studentName,
      studentEmail,
      studentPhone: order?.studentPhone,
      collegeOrCompany: order?.collegeOrCompany,
      courseTitle,
      duration: order?.duration,
      trainingDate: order?.trainingDate,
      priceLabel,
      paymentMode: 'PAYU',
      paymentStatus: 'PAID',
      transactionId: txnid,
      payuMihpayId: mihpayid
    });

    if (order) {
      order.emailStatus = emailResult.status;
    }

    await EnquiryService.updateBookingMailStatus(
      regNumber,
      emailResult.status,
      emailResult.fromAddress,
      `PayU payment verified (${priceLabel}, TXN: ${txnid}${mihpayid ? `, PayU ID: ${mihpayid}` : ''}). Confirmation email: ${emailResult.status}.`,
      'CONVERTED'
    );

    const qs = new URLSearchParams({
      payment: 'success',
      reg: regNumber,
      txnid,
      course: courseTitle,
      email: studentEmail,
      amount: priceLabel,
      mail: emailResult.status
    });
    return { redirectPath: `/training?${qs.toString()}` };
  }

  static async getStudentBookings(actor: User): Promise<Array<{
    id: string;
    registrationNumber: string;
    courseTitle: string;
    status: string;
    emailStatus?: string;
    createdAt: string;
    message: string;
  }>> {
    const emailLower = actor.email.toLowerCase();
    const allEnquiries = await enquiries.list();
    return allEnquiries
      .filter((e) => e.email.toLowerCase() === emailLower && (e.category === 'STUDENT_TRAINING' || e.referenceNumber.startsWith('ESTR-')))
      .map((e) => ({
        id: e.id,
        registrationNumber: e.referenceNumber,
        courseTitle: e.auditStandard || e.serviceTitle || 'Food Safety Training',
        status: e.status === 'CONVERTED' ? 'PAID' : 'RESERVED',
        emailStatus: e.emailStatus,
        createdAt: e.createdAt,
        message: e.message
      }));
  }

  static async getAllSessions(actor: User): Promise<TrainingSession[]> {
    const list = (await records.sessions.list(actor.organizationId ? { organizationId: actor.organizationId } : {})) as TrainingSession[];
    if (actor.role === 'PARTICIPANT') {
      return list.filter((s) =>
        s.enrollments.some((e) => e.participantEmail.toLowerCase() === actor.email.toLowerCase())
      );
    }
    return list;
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
      const number = `ECS-CERT-${new Date().getFullYear()}-${String((await records.certificates.list()).length + 1).padStart(5, '0')}`;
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
        durationHours: 16,
        gradeScore: enrollment.assessmentScore,
        issueDate: now,
        issuedByName: actor.name,
        issuedByRole: actor.role,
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
}
