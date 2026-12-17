/**
 * GST on training fees (India).
 *
 * Commercial training and coaching is SAC 999293, taxed at 18% GST. The course price stored for a
 * course is the fee before tax; GST is added on top at checkout.
 *
 * Place of supply (IGST Act s.12): a GST-registered recipient's registered state (taken from the
 * GSTIN), otherwise the state the learner gives. Same state as the supplier -> CGST + SGST (half the
 * rate each); a different state -> IGST at the full rate. Tax is rounded to the nearest rupee
 * (CGST Act s.170).
 *
 * Server settings (optional):
 *   GST_RATE_PERCENT    default 18; set 0 if ESSOR is not GST-registered (no GST is then charged)
 *   GST_SUPPLIER_STATE  default Uttarakhand (ESSOR's registered state)
 *   GSTIN               ESSOR's GSTIN, printed on confirmations when set
 */

export const TRAINING_SAC = '999293';

/** State / UT names with their GST state codes (first two digits of a GSTIN). */
export const INDIAN_STATES: ReadonlyArray<{ name: string; code: string }> = [
  { name: 'Andaman and Nicobar Islands', code: '35' },
  { name: 'Andhra Pradesh', code: '37' },
  { name: 'Arunachal Pradesh', code: '12' },
  { name: 'Assam', code: '18' },
  { name: 'Bihar', code: '10' },
  { name: 'Chandigarh', code: '04' },
  { name: 'Chhattisgarh', code: '22' },
  { name: 'Dadra and Nagar Haveli and Daman and Diu', code: '26' },
  { name: 'Delhi', code: '07' },
  { name: 'Goa', code: '30' },
  { name: 'Gujarat', code: '24' },
  { name: 'Haryana', code: '06' },
  { name: 'Himachal Pradesh', code: '02' },
  { name: 'Jammu and Kashmir', code: '01' },
  { name: 'Jharkhand', code: '20' },
  { name: 'Karnataka', code: '29' },
  { name: 'Kerala', code: '32' },
  { name: 'Ladakh', code: '38' },
  { name: 'Lakshadweep', code: '31' },
  { name: 'Madhya Pradesh', code: '23' },
  { name: 'Maharashtra', code: '27' },
  { name: 'Manipur', code: '14' },
  { name: 'Meghalaya', code: '17' },
  { name: 'Mizoram', code: '15' },
  { name: 'Nagaland', code: '13' },
  { name: 'Odisha', code: '21' },
  { name: 'Puducherry', code: '34' },
  { name: 'Punjab', code: '03' },
  { name: 'Rajasthan', code: '08' },
  { name: 'Sikkim', code: '11' },
  { name: 'Tamil Nadu', code: '33' },
  { name: 'Telangana', code: '36' },
  { name: 'Tripura', code: '16' },
  { name: 'Uttar Pradesh', code: '09' },
  { name: 'Uttarakhand', code: '05' },
  { name: 'West Bengal', code: '19' }
];

const GSTIN_PATTERN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export function normalizeGstin(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, '').toUpperCase() : '';
}

export function isValidGstin(value: string): boolean {
  return GSTIN_PATTERN.test(value) && INDIAN_STATES.some((s) => s.code === value.slice(0, 2));
}

/** Finds a state by name (case and spacing ignored). */
export function findIndianState(name: unknown): { name: string; code: string } | undefined {
  if (typeof name !== 'string') return undefined;
  const key = name.trim().toLowerCase().replace(/\s+/g, ' ').replace(/&/g, 'and');
  return INDIAN_STATES.find((s) => s.name.toLowerCase() === key);
}

export interface GstBreakdown {
  /** Fee before tax, in rupees. */
  baseInr: number;
  ratePercent: number;
  type: 'CGST_SGST' | 'IGST' | 'NONE';
  cgstInr: number;
  sgstInr: number;
  igstInr: number;
  gstInr: number;
  totalInr: number;
  /** Place of supply, e.g. "Delhi (07)". */
  placeOfSupply: string;
  recipientGstin?: string;
  supplierGstin?: string;
  sac: string;
}

export function gstSettings(): { ratePercent: number; supplierState: { name: string; code: string }; supplierGstin?: string } {
  const configured = Number(process.env.GST_RATE_PERCENT);
  const ratePercent =
    process.env.GST_RATE_PERCENT !== undefined && process.env.GST_RATE_PERCENT.trim() !== '' && Number.isFinite(configured) && configured >= 0 && configured <= 28
      ? configured
      : 18;
  const supplierState = findIndianState(process.env.GST_SUPPLIER_STATE) || { name: 'Uttarakhand', code: '05' };
  const supplierGstin = normalizeGstin(process.env.GSTIN) || undefined;
  return { ratePercent, supplierState, supplierGstin };
}

/**
 * Works out GST on a fee. `state` is the learner's state (required for India unless a GSTIN is
 * given); learners outside India are charged IGST.
 */
export function calculateTrainingGst(baseInr: number, place: { state?: string; country?: string; gstin?: string }): GstBreakdown {
  const { ratePercent, supplierState, supplierGstin } = gstSettings();
  const recipientGstin = place.gstin && isValidGstin(place.gstin) ? place.gstin : undefined;
  const recipientState = recipientGstin
    ? INDIAN_STATES.find((s) => s.code === recipientGstin.slice(0, 2))
    : findIndianState(place.state);
  const inIndia = !place.country || place.country.trim().toLowerCase() === 'india';

  const placeOfSupply = recipientState
    ? `${recipientState.name} (${recipientState.code})`
    : inIndia
      ? `${supplierState.name} (${supplierState.code})`
      : `Outside India (${place.country?.trim()})`;

  const base = Math.round(baseInr * 100) / 100;
  const empty = { cgstInr: 0, sgstInr: 0, igstInr: 0 };
  if (ratePercent <= 0) {
    return { baseInr: base, ratePercent: 0, type: 'NONE', ...empty, gstInr: 0, totalInr: base, placeOfSupply, recipientGstin, supplierGstin, sac: TRAINING_SAC };
  }

  const intraState = (recipientState?.code ?? (inIndia ? supplierState.code : '')) === supplierState.code;
  if (intraState) {
    const half = Math.round((base * ratePercent) / 200);
    return {
      baseInr: base, ratePercent, type: 'CGST_SGST', cgstInr: half, sgstInr: half, igstInr: 0,
      gstInr: half * 2, totalInr: base + half * 2, placeOfSupply, recipientGstin, supplierGstin, sac: TRAINING_SAC
    };
  }
  const igst = Math.round((base * ratePercent) / 100);
  return {
    baseInr: base, ratePercent, type: 'IGST', cgstInr: 0, sgstInr: 0, igstInr: igst,
    gstInr: igst, totalInr: base + igst, placeOfSupply, recipientGstin, supplierGstin, sac: TRAINING_SAC
  };
}

const rupees = (value: number) => `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

/** "₹9,439 (₹7,999 + IGST 18% ₹1,440)" – the total comes first: bookings read it back from here. */
export function gstPriceLabel(g: GstBreakdown): string {
  if (g.type === 'NONE') return rupees(g.totalInr);
  const tax =
    g.type === 'CGST_SGST'
      ? `CGST ${g.ratePercent / 2}% ${rupees(g.cgstInr)} + SGST ${g.ratePercent / 2}% ${rupees(g.sgstInr)}`
      : `IGST ${g.ratePercent}% ${rupees(g.igstInr)}`;
  return `${rupees(g.totalInr)} (${rupees(g.baseInr)} + ${tax})`;
}

/** One line for records and emails: SAC, place of supply and GSTINs. */
export function gstRecordNote(g: GstBreakdown): string {
  return [
    `GST: SAC ${g.sac}`,
    `place of supply ${g.placeOfSupply}`,
    g.recipientGstin && `customer GSTIN ${g.recipientGstin}`,
    g.supplierGstin && `ESSOR GSTIN ${g.supplierGstin}`
  ]
    .filter(Boolean)
    .join(', ');
}
