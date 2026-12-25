import { Router, Request, Response } from 'express';
import { publicFormLimit } from '../middlewares/rateLimit.middleware';
import { createHmac, randomUUID, timingSafeEqual } from 'crypto';
import { db, isMySqlConnected } from '../config/database';
import { EnquiryService } from '../services/enquiry.service';
import { asyncHandler } from './async-handler';

export const guidanceRouter = Router();
const validEmail = (email: unknown) => typeof email === 'string' && /^\S+@\S+\.\S+$/.test(email.trim());
const escape = (value: unknown) => (typeof value === 'string' ? value.trim().slice(0, 4000) : '');

const inMemoryGuidanceRequests: Record<string, any>[] = [];
const inMemoryAuditRequests: Record<string, any>[] = [];
const inMemoryCompanyOrders: Record<string, { id: string; referenceNumber: string; orderId: string; status: string }> = {};

guidanceRouter.post(
  '/student',
  publicFormLimit,
  asyncHandler(async (req: Request, res: Response) => {
    const {
      name,
      email,
      phone,
      collegeOrCompany,
      careerGoal,
      courseInterest,
      message,
      preferredContactMethod = 'EMAIL'
    } = req.body || {};

    if (!escape(name) || !validEmail(email) || !escape(phone) || !escape(message)) {
      res.status(400).json({ error: 'Name, valid email, phone, and guidance requirement are required.' });
      return;
    }

    const id = `sg-${randomUUID()}`;
    const referenceNumber = `ESSG-${new Date().getFullYear()}-${id.slice(-6).toUpperCase()}`;
    const normalizedEmail = email.trim().toLowerCase();

    if (isMySqlConnected()) {
      await db.execute(
        'INSERT INTO student_guidance_requests (id, reference_number, name, email, phone, college_or_company, career_goal, course_interest, message, preferred_contact_method) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          id,
          referenceNumber,
          escape(name),
          normalizedEmail,
          escape(phone),
          escape(collegeOrCompany) || null,
          escape(careerGoal) || null,
          escape(courseInterest) || null,
          escape(message),
          preferredContactMethod
        ]
      );
    } else {
      inMemoryGuidanceRequests.push({
        id,
        referenceNumber,
        name: escape(name),
        email: normalizedEmail,
        phone: escape(phone),
        collegeOrCompany: escape(collegeOrCompany) || null,
        careerGoal: escape(careerGoal) || null,
        courseInterest: escape(courseInterest) || null,
        message: escape(message),
        preferredContactMethod,
        createdAt: new Date().toISOString()
      });
    }

    const detailedMessage = [
      careerGoal ? `Career Goal: ${escape(careerGoal)}` : '',
      courseInterest ? `Course Interest: ${escape(courseInterest)}` : '',
      escape(message)
    ]
      .filter(Boolean)
      .join('\n');

    const synced = await EnquiryService.createEnquiry({
      referenceNumber,
      name: escape(name),
      email: normalizedEmail,
      phone: escape(phone),
      companyName: escape(collegeOrCompany) || 'Student / Individual Learner',
      industry: 'Education & Career Training',
      serviceTitle: 'Student Guidance & Academy Counselling',
      auditStandard: escape(courseInterest) || 'Food Safety Training',
      category: 'STUDENT_TRAINING',
      preferredContactMethod: preferredContactMethod === 'PHONE' || preferredContactMethod === 'EITHER' ? preferredContactMethod : 'EMAIL',
      message: detailedMessage,
      sourcePage: '/training#student-guidance',
      privacyAcknowledged: true
    });

    res.status(201).json({
      referenceNumber,
      status: 'NEW',
      emailStatus: synced.emailStatus,
      emailFrom: synced.emailFrom,
      message: 'Your free student guidance request is registered.'
    });
  })
);

// Free discovery consultation for a company before a proposal or audit is scoped.
guidanceRouter.post(
  '/audit-request',
  publicFormLimit,
  asyncHandler(async (req: Request, res: Response) => {
    const {
      contactName,
      companyName,
      email,
      phone,
      industry,
      facilityLocation,
      facilitySize,
      requestedService,
      targetStandard,
      currentCertificationStatus,
      preferredAuditDate,
      message
    } = req.body || {};

    if (!escape(contactName) || !escape(companyName) || !validEmail(email) || !escape(phone) || !escape(message)) {
      res.status(400).json({ error: 'Contact name, company, valid email, phone, and requirement are required.' });
      return;
    }

    const id = `ar-${randomUUID()}`;
    const referenceNumber = `ESAR-${new Date().getFullYear()}-${id.slice(-6).toUpperCase()}`;
    const normalizedEmail = email.trim().toLowerCase();

    if (isMySqlConnected()) {
      await db.execute(
        'INSERT INTO audit_requests (id, reference_number, contact_name, company_name, email, phone, industry, facility_location, facility_size, requested_service, target_standard, current_certification_status, preferred_audit_date, message) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          id,
          referenceNumber,
          escape(contactName),
          escape(companyName),
          normalizedEmail,
          escape(phone),
          escape(industry) || null,
          escape(facilityLocation) || null,
          escape(facilitySize) || null,
          escape(requestedService) || null,
          escape(targetStandard) || null,
          escape(currentCertificationStatus) || null,
          preferredAuditDate || null,
          escape(message)
        ]
      );
    } else {
      inMemoryAuditRequests.push({
        id,
        referenceNumber,
        contactName: escape(contactName),
        companyName: escape(companyName),
        email: normalizedEmail,
        phone: escape(phone),
        industry: escape(industry) || null,
        facilityLocation: escape(facilityLocation) || null,
        facilitySize: escape(facilitySize) || null,
        requestedService: escape(requestedService) || null,
        targetStandard: escape(targetStandard) || null,
        currentCertificationStatus: escape(currentCertificationStatus) || null,
        preferredAuditDate: preferredAuditDate || null,
        message: escape(message),
        createdAt: new Date().toISOString()
      });
    }

    const detailedMessage = [
      facilityLocation ? `Facility Location: ${escape(facilityLocation)}` : '',
      facilitySize ? `Facility Size: ${escape(facilitySize)}` : '',
      currentCertificationStatus ? `Current Certification: ${escape(currentCertificationStatus)}` : '',
      preferredAuditDate ? `Preferred Date: ${preferredAuditDate}` : '',
      escape(message)
    ]
      .filter(Boolean)
      .join('\n');

    const synced = await EnquiryService.createEnquiry({
      referenceNumber,
      name: escape(contactName),
      email: normalizedEmail,
      phone: escape(phone),
      companyName: escape(companyName),
      industry: escape(industry) || 'Food & Beverage Processing',
      serviceTitle: escape(requestedService) || 'Audit Readiness & Discovery Consultation',
      auditStandard: escape(targetStandard) || 'FSSAI / ISO 22000 / FSSC 22000',
      category: 'BUSINESS',
      preferredContactMethod: 'EMAIL',
      message: detailedMessage,
      sourcePage: '/services#audit-consultation',
      privacyAcknowledged: true
    });

    res.status(201).json({
      referenceNumber,
      status: 'NEW',
      emailStatus: synced.emailStatus,
      emailFrom: synced.emailFrom,
      message: 'Your free consultation request has been received.'
    });
  })
);

guidanceRouter.post(
  '/company/order',
  publicFormLimit,
  asyncHandler(async (req: Request, res: Response) => {
    const { contactName, companyName, email, phone, industry, facilityLocation, targetStandard, message } = req.body || {};
    if (!escape(contactName) || !escape(companyName) || !validEmail(email) || !escape(phone) || !escape(message)) {
      res.status(400).json({ error: 'Contact name, company, valid email, phone, and requirement are required.' });
      return;
    }
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      res.status(503).json({ error: 'Company guidance payment is not configured yet. Please contact ESSOR directly.' });
      return;
    }

    const id = `cg-${randomUUID()}`;
    const referenceNumber = `ESCG-${new Date().getFullYear()}-${id.slice(-6).toUpperCase()}`;
    const normalizedEmail = email.trim().toLowerCase();
    const orderResponse = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        amount: 99900,
        currency: 'INR',
        receipt: referenceNumber,
        notes: { guidanceRequestId: id, referenceNumber }
      })
    });
    if (!orderResponse.ok) {
      res.status(502).json({ error: 'Unable to create a secure Razorpay order.' });
      return;
    }
    const order = (await orderResponse.json()) as { id: string; amount: number; currency: string };

    if (isMySqlConnected()) {
      const connection = await db.getConnection();
      try {
        await connection.beginTransaction();
        await connection.execute(
          'INSERT INTO company_guidance_requests (id, reference_number, contact_name, company_name, email, phone, industry, facility_location, target_standard, message) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [
            id,
            referenceNumber,
            escape(contactName),
            escape(companyName),
            normalizedEmail,
            escape(phone),
            escape(industry) || null,
            escape(facilityLocation) || null,
            escape(targetStandard) || null,
            escape(message)
          ]
        );
        await connection.execute(
          'INSERT INTO company_guidance_payments (id, guidance_request_id, provider_order_id, amount_paise) VALUES (?, ?, ?, ?)',
          [`cgp-${randomUUID()}`, id, order.id, order.amount]
        );
        await connection.commit();
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    } else {
      inMemoryCompanyOrders[order.id] = { id, referenceNumber, orderId: order.id, status: 'PENDING' };
    }

    await EnquiryService.createEnquiry({
      referenceNumber,
      name: escape(contactName),
      email: normalizedEmail,
      phone: escape(phone),
      companyName: escape(companyName),
      industry: escape(industry) || 'Food & Beverage Processing',
      serviceTitle: 'Company Guidance Consultation (₹999)',
      auditStandard: escape(targetStandard) || 'FSSC 22000 / BRCGS / FSSAI',
      category: 'BUSINESS',
      preferredContactMethod: 'EMAIL',
      message: [facilityLocation ? `Facility Location: ${escape(facilityLocation)}` : '', escape(message)]
        .filter(Boolean)
        .join('\n'),
      sourcePage: '/services#company-guidance',
      privacyAcknowledged: true
    });

    res.status(201).json({
      referenceNumber,
      razorpayKeyId: keyId,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      name: 'ESSOR Compliance Solutions',
      description: 'Company Guidance Consultation'
    });
  })
);

guidanceRouter.post(
  '/company/verify-payment',
  publicFormLimit,
  asyncHandler(async (req: Request, res: Response) => {
    const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body || {};
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret || !orderId || !paymentId || !signature) {
      res.status(400).json({ error: 'Invalid payment verification request.' });
      return;
    }
    const expected = createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
    if (expected.length !== signature.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) {
      res.status(400).json({ error: 'Payment signature verification failed.' });
      return;
    }

    if (isMySqlConnected()) {
      const [payments] = await db.execute<any[]>(
        'SELECT guidance_request_id FROM company_guidance_payments WHERE provider_order_id = ?',
        [orderId]
      );
      if (!payments[0]) {
        res.status(404).json({ error: 'Payment order not found.' });
        return;
      }
      await db.execute(
        "UPDATE company_guidance_payments SET provider_payment_id = ?, status = 'PAID' WHERE provider_order_id = ?",
        [paymentId, orderId]
      );
      await db.execute(
        "UPDATE company_guidance_requests SET payment_status = 'PAID', consultation_status = 'CONSULTATION_PENDING' WHERE id = ?",
        [payments[0].guidance_request_id]
      );
    } else if (!inMemoryCompanyOrders[orderId]) {
      res.status(404).json({ error: 'Payment order not found.' });
      return;
    } else {
      inMemoryCompanyOrders[orderId].status = 'PAID';
    }

    res.json({ success: true, message: 'Payment verified. Your company guidance consultation is booked.' });
  })
);
