/**
 * GST shown on training fees (display only; the server works out the amount actually charged,
 * with the same rules – see backend/services/gst.ts).
 *
 * Commercial training (SAC 999293) carries 18% GST on top of the course fee. A learner in the
 * same state as ESSOR (Uttarakhand) pays CGST 9% + SGST 9%; anyone else pays IGST 18%.
 * A company GSTIN decides the state when one is given. Tax is rounded to the nearest rupee.
 */

export const GST_RATE_PERCENT = 18;
export const GST_SUPPLIER_STATE = 'Uttarakhand';
export const GST_NOTE = `+ ${GST_RATE_PERCENT}% GST`;

/** States and union territories with their GST state codes (first two digits of a GSTIN). */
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

export const normalizeGstin = (value: string) => value.replace(/\s+/g, '').toUpperCase();

export const isValidGstin = (value: string) =>
  GSTIN_PATTERN.test(value) && INDIAN_STATES.some((s) => s.code === value.slice(0, 2));

export interface GstQuote {
  baseInr: number;
  type: 'CGST_SGST' | 'IGST';
  cgstInr: number;
  sgstInr: number;
  igstInr: number;
  gstInr: number;
  totalInr: number;
  placeOfSupply: string;
}

export function quoteTrainingGst(baseInr: number, place: { state?: string; country?: string; gstin?: string }): GstQuote {
  const supplier = INDIAN_STATES.find((s) => s.name === GST_SUPPLIER_STATE)!;
  const gstin = place.gstin && isValidGstin(place.gstin) ? place.gstin : '';
  const recipient = gstin
    ? INDIAN_STATES.find((s) => s.code === gstin.slice(0, 2))
    : INDIAN_STATES.find((s) => s.name === place.state);
  const inIndia = !place.country || place.country === 'India';
  const placeOfSupply = recipient ? recipient.name : inIndia ? supplier.name : 'Outside India';
  const intraState = (recipient?.code ?? (inIndia ? supplier.code : '')) === supplier.code;

  if (intraState) {
    const half = Math.round((baseInr * GST_RATE_PERCENT) / 200);
    return { baseInr, type: 'CGST_SGST', cgstInr: half, sgstInr: half, igstInr: 0, gstInr: half * 2, totalInr: baseInr + half * 2, placeOfSupply };
  }
  const igst = Math.round((baseInr * GST_RATE_PERCENT) / 100);
  return { baseInr, type: 'IGST', cgstInr: 0, sgstInr: 0, igstInr: igst, gstInr: igst, totalInr: baseInr + igst, placeOfSupply };
}

export const formatInr = (value: number) => `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
