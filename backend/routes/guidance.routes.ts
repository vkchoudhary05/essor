import { Router, Request, Response } from 'express';
import { createHmac, randomUUID, timingSafeEqual } from 'crypto';
import { db } from '../config/database';

export const guidanceRouter = Router();
const validEmail = (email: unknown) => typeof email === 'string' && /^\S+@\S+\.\S+$/.test(email);
const escape = (value: unknown) => typeof value === 'string' ? value.trim().slice(0, 4000) : '';

guidanceRouter.post('/student', async (req: Request, res: Response) => {
  const { name, email, phone, collegeOrCompany, careerGoal, courseInterest, message, preferredContactMethod = 'EMAIL' } = req.body;
  if (!escape(name) || !validEmail(email) || !escape(phone) || !escape(message)) return res.status(400).json({ error: 'Name, valid email, phone, and guidance requirement are required.' });
  const id = `sg-${randomUUID()}`; const referenceNumber = `ESSG-${new Date().getFullYear()}-${id.slice(-6).toUpperCase()}`;
  await db.execute('INSERT INTO student_guidance_requests (id, reference_number, name, email, phone, college_or_company, career_goal, course_interest, message, preferred_contact_method) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [id, referenceNumber, escape(name), email.trim().toLowerCase(), escape(phone), escape(collegeOrCompany) || null, escape(careerGoal) || null, escape(courseInterest) || null, escape(message), preferredContactMethod]);
  res.status(201).json({ referenceNumber, status: 'NEW', message: 'Your free student guidance request is registered.' });
});

// Free discovery consultation for a company before a proposal or audit is scoped.
guidanceRouter.post('/audit-request', async (req: Request, res: Response) => {
  const { contactName, companyName, email, phone, industry, facilityLocation, facilitySize, requestedService, targetStandard, currentCertificationStatus, preferredAuditDate, message } = req.body;
  if (!escape(contactName) || !escape(companyName) || !validEmail(email) || !escape(phone) || !escape(message)) return res.status(400).json({ error: 'Contact name, company, valid email, phone, and requirement are required.' });
  const id = `ar-${randomUUID()}`; const referenceNumber = `ESAR-${new Date().getFullYear()}-${id.slice(-6).toUpperCase()}`;
  await db.execute('INSERT INTO audit_requests (id, reference_number, contact_name, company_name, email, phone, industry, facility_location, facility_size, requested_service, target_standard, current_certification_status, preferred_audit_date, message) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [id, referenceNumber, escape(contactName), escape(companyName), email.trim().toLowerCase(), escape(phone), escape(industry) || null, escape(facilityLocation) || null, escape(facilitySize) || null, escape(requestedService) || null, escape(targetStandard) || null, escape(currentCertificationStatus) || null, preferredAuditDate || null, escape(message)]);
  res.status(201).json({ referenceNumber, status: 'NEW', message: 'Your free consultation request has been received.' });
});

guidanceRouter.post('/company/order', async (req: Request, res: Response) => {
  const { contactName, companyName, email, phone, industry, facilityLocation, targetStandard, message } = req.body;
  if (!escape(contactName) || !escape(companyName) || !validEmail(email) || !escape(phone) || !escape(message)) return res.status(400).json({ error: 'Contact name, company, valid email, phone, and requirement are required.' });
  const keyId = process.env.RAZORPAY_KEY_ID; const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return res.status(503).json({ error: 'Company guidance payment is not configured yet. Please contact ESSOR directly.' });
  const id = `cg-${randomUUID()}`; const referenceNumber = `ESCG-${new Date().getFullYear()}-${id.slice(-6).toUpperCase()}`;
  const orderResponse = await fetch('https://api.razorpay.com/v1/orders', { method: 'POST', headers: { Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ amount: 99900, currency: 'INR', receipt: referenceNumber, notes: { guidanceRequestId: id, referenceNumber } }) });
  if (!orderResponse.ok) return res.status(502).json({ error: 'Unable to create a secure Razorpay order.' });
  const order = await orderResponse.json() as { id: string; amount: number; currency: string };
  await db.getConnection().then(async connection => { try { await connection.beginTransaction(); await connection.execute('INSERT INTO company_guidance_requests (id, reference_number, contact_name, company_name, email, phone, industry, facility_location, target_standard, message) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [id, referenceNumber, escape(contactName), escape(companyName), email.trim().toLowerCase(), escape(phone), escape(industry) || null, escape(facilityLocation) || null, escape(targetStandard) || null, escape(message)]); await connection.execute('INSERT INTO company_guidance_payments (id, guidance_request_id, provider_order_id, amount_paise) VALUES (?, ?, ?, ?)', [`cgp-${randomUUID()}`, id, order.id, order.amount]); await connection.commit(); } catch (error) { await connection.rollback(); throw error; } finally { connection.release(); } });
  res.status(201).json({ referenceNumber, razorpayKeyId: keyId, orderId: order.id, amount: order.amount, currency: order.currency, name: 'ESSOR Compliance Solutions', description: 'Company Guidance Consultation' });
});

guidanceRouter.post('/company/verify-payment', async (req: Request, res: Response) => {
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body; const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !orderId || !paymentId || !signature) return res.status(400).json({ error: 'Invalid payment verification request.' });
  const expected = createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  if (expected.length !== signature.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) return res.status(400).json({ error: 'Payment signature verification failed.' });
  const [payments] = await db.execute<any[]>('SELECT guidance_request_id FROM company_guidance_payments WHERE provider_order_id = ?', [orderId]); if (!payments[0]) return res.status(404).json({ error: 'Payment order not found.' });
  await db.execute('UPDATE company_guidance_payments SET provider_payment_id = ?, status = \'PAID\' WHERE provider_order_id = ?', [paymentId, orderId]); await db.execute('UPDATE company_guidance_requests SET payment_status = \'PAID\', consultation_status = \'CONSULTATION_PENDING\' WHERE id = ?', [payments[0].guidance_request_id]);
  res.json({ success: true, message: 'Payment verified. Your company guidance consultation is booked.' });
});
