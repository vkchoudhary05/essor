import { createHash } from 'crypto';

/**
 * PayU payment outcome as ESSOR treats it.
 * - success:   money captured, booking confirmed
 * - cancelled: the learner backed out (closed the page, pressed cancel); no money taken
 * - failed:    bank/card/UPI declined or the attempt broke off; no money taken
 * - pending:   the bank has not answered yet; PayU settles it later
 * - unknown:   PayU has no record of the transaction (or could not be asked)
 */
export type PayuOutcome = 'success' | 'cancelled' | 'failed' | 'pending' | 'unknown';

export interface PayuVerification {
  outcome: PayuOutcome;
  /** PayU's raw status fields, kept for the booking notes. */
  status?: string;
  unmappedStatus?: string;
  amount?: string;
  mihpayid?: string;
  mode?: string;
  reason?: string;
}

const PENDING_UNMAPPED = new Set(['pending', 'in progress', 'initiated', 'auth', 'authorized', 'authorised']);
const CANCEL_UNMAPPED = new Set(['usercancelled', 'user_cancelled', 'cancelled', 'canceled']);

/** Maps PayU's status + unmappedstatus (from a callback or verify_payment) to one outcome. */
export function classifyPayuStatus(status?: string, unmappedStatus?: string, errorText?: string): PayuOutcome {
  const s = (status || '').trim().toLowerCase();
  const u = (unmappedStatus || '').trim().toLowerCase();
  if (s === 'success' && (u === '' || u === 'captured' || u === 'success')) return 'success';
  if (s === 'success' && PENDING_UNMAPPED.has(u)) return 'pending';
  if (s === 'success') return 'success';
  if (s === 'pending' || PENDING_UNMAPPED.has(u)) return 'pending';
  if (CANCEL_UNMAPPED.has(u) || /cancel/i.test(errorText || '')) return 'cancelled';
  if (s === 'failure' || s === 'failed' || u === 'failed' || u === 'bounced' || u === 'dropped') return 'failed';
  if (s === 'not found' || s === '') return 'unknown';
  return 'failed';
}

/** Words a learner understands, never PayU's internal codes. */
export function learnerReason(outcome: PayuOutcome, unmappedStatus?: string, bankText?: string): string {
  const u = (unmappedStatus || '').toLowerCase();
  switch (outcome) {
    case 'cancelled':
      return 'You cancelled the payment, so no money was taken.';
    case 'pending':
      return 'Your bank has not confirmed the payment yet. We will confirm your seat by email as soon as it does.';
    case 'failed': {
      if (u === 'dropped') return 'The payment page was closed before the payment finished, so no money was taken.';
      if (u === 'bounced') return 'The payment could not reach your bank, so no money was taken.';
      const bank = (bankText || '').replace(/[\r\n<>]+/g, ' ').trim().slice(0, 140);
      return bank && !/^(e\d+|na|null|undefined)$/i.test(bank)
        ? `Your bank declined the payment (${bank}). No money was taken.`
        : 'Your bank declined the payment, so no money was taken.';
    }
    case 'unknown':
      return 'We could not find this payment at PayU. If money left your account, email training@essorcompliance.com with the reference below.';
    default:
      return '';
  }
}

function verifyUrl(): string {
  const override = process.env.PAYU_VERIFY_URL?.trim();
  if (override) return override;
  const mode = (process.env.PAYU_MODE?.trim() || 'test').toLowerCase();
  return mode === 'live' || mode === 'prod' || mode === 'production'
    ? 'https://info.payu.in/merchant/postservice.php?form=2'
    : 'https://test.payu.in/merchant/postservice.php?form=2';
}

/**
 * Asks PayU itself what happened to a transaction (verify_payment API).
 * The browser's callback can be faked, lost (tab closed) or say "failed" when the bank
 * later captures the money; this answer comes from PayU server-to-server.
 * Returns null when PayU is not configured or could not be reached.
 */
export async function verifyPayuTransaction(txnid: string): Promise<PayuVerification | null> {
  const key = process.env.PAYU_MERCHANT_KEY?.trim();
  const salt = process.env.PAYU_MERCHANT_SALT?.trim();
  if (!key || !salt || !txnid) return null;
  if ((process.env.PAYU_VERIFY_DISABLED || '').trim().toLowerCase() === 'true') return null;

  const command = 'verify_payment';
  const hash = createHash('sha512').update(`${key}|${command}|${txnid}|${salt}`).digest('hex');
  try {
    const res = await fetch(verifyUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams({ key, command, var1: txnid, hash }).toString(),
      signal: AbortSignal.timeout(10_000)
    });
    if (!res.ok) {
      console.warn(`[PayU] verify_payment HTTP ${res.status} for ${txnid}`);
      return null;
    }
    const data = (await res.json().catch(() => null)) as
      | { status?: number | string; msg?: string; transaction_details?: Record<string, Record<string, string>> }
      | null;
    if (!data || typeof data !== 'object') return null;
    const details = data.transaction_details?.[txnid];
    if (!details) {
      // Only an explicit "not found" counts: status 0 alone can also mean a wrong key or hash,
      // and treating that as "no payment" would cancel bookings that were really paid.
      return /not\s*found|no record/i.test(data.msg || '') ? { outcome: 'unknown' } : null;
    }
    const bankText = details.error_Message || details.field9 || '';
    const outcome = classifyPayuStatus(details.status, details.unmappedstatus, bankText);
    return {
      outcome,
      status: details.status,
      unmappedStatus: details.unmappedstatus,
      amount: details.amt || details.transaction_amount || details.amount,
      mihpayid: details.mihpayid,
      mode: details.mode,
      reason: bankText
    };
  } catch (err: any) {
    console.warn(`[PayU] verify_payment unreachable for ${txnid}: ${err?.name || err}`);
    return null;
  }
}
