/**
 * Branded HTML email layouts (inline styles and tables only, so they render in Gmail, Outlook and
 * phone mail apps). Every value passed in as text is escaped here.
 */

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const NAVY = '#012B53';
const BLUE = '#0C5A91';
const LEAF = '#75B72B';
const LIME = '#B7E56F';
const PRODUCE_STRIPE = 'linear-gradient(90deg,#E4572E 0%,#F2B705 20%,#75B72B 42%,#16A34A 60%,#0C5A91 80%,#012B53 100%)';

/** Public site address for buttons in emails (APP_URL, without a trailing slash). */
export function siteUrl(): string {
  return (process.env.APP_URL?.trim() || 'https://www.essorcompliance.com').replace(/\/+$/, '');
}

/**
 * The ESSOR Compliance Solutions logo for emails (frontend/public/email-logo.jpg, 600×211).
 * Mail apps need a public https address: EMAIL_LOGO_URL overrides the default.
 */
export function emailLogoUrl(): string {
  return process.env.EMAIL_LOGO_URL?.trim() || 'https://www.essorcompliance.com/email-logo.jpg';
}

/** Logo block: white background, centred. The alt text keeps the name when images are blocked. */
export function emailLogo(widthPx = 240): string {
  const height = Math.round((widthPx * 211) / 600);
  return `<img src="${escapeHtml(emailLogoUrl())}" width="${widthPx}" height="${height}" alt="ESSOR Compliance Solutions" style="display:block;margin:0 auto;width:${widthPx}px;max-width:80%;height:auto;border:0;outline:none;text-decoration:none;font-family:Arial,sans-serif;font-size:20px;font-weight:800;color:${NAVY};" />`;
}

/**
 * Simple layout for internal desk notifications (new enquiry, new booking): logo on top, then the
 * details. Kept plain so the team can scan it quickly.
 */
export function staffEmail(title: string, innerHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background:#f1f5f9;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:20px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;">
        <tr><td style="padding:18px 20px 10px;border-bottom:1px solid #e2e8f0;">${emailLogo(170)}</td></tr>
        <tr><td style="padding:18px 20px 22px;font-size:14px;line-height:1.55;">${innerHtml}</td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

/** A big, tappable button that also works in Outlook. */
export function emailButton(label: string, href: string): string {
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 6px;">
      <tr><td style="border-radius:10px;background:${NAVY};">
        <a href="${escapeHtml(href)}" target="_blank"
           style="display:inline-block;padding:13px 26px;font-family:'Segoe UI',Arial,sans-serif;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:10px;">
          ${escapeHtml(label)} &rarr;
        </a>
      </td></tr>
    </table>`;
}

/** Label/value rows for a details card. Values are HTML (escape them first). */
export function detailRows(rows: Array<[string, string] | false | undefined>): string {
  return rows
    .filter((row): row is [string, string] => Array.isArray(row))
    .map(
      ([label, valueHtml], i) => `
      <tr>
        <td style="padding:10px 14px;font-size:13px;color:#64748b;width:42%;vertical-align:top;${i ? 'border-top:1px solid #e2e8f0;' : ''}">${escapeHtml(label)}</td>
        <td style="padding:10px 14px;font-size:13px;color:#0f172a;vertical-align:top;${i ? 'border-top:1px solid #e2e8f0;' : ''}">${valueHtml}</td>
      </tr>`
    )
    .join('');
}

export function detailCard(title: string, rowsHtml: string): string {
  return `
    <p style="margin:22px 0 8px;font-size:12px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:${BLUE};">${escapeHtml(title)}</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0;border-radius:12px;border-collapse:separate;overflow:hidden;background:#ffffff;">
      ${rowsHtml}
    </table>`;
}

/**
 * The shared ESSOR email layout: brand header with the produce stripe, white content card and a
 * contact footer. `preheader` is the grey preview line inbox lists show after the subject.
 */
export function brandedEmail(opts: {
  preheader: string;
  kicker: string;
  title: string;
  /** Inner HTML for the content card (already escaped). */
  body: string;
  /** Mailbox shown in the footer, e.g. training@essorcompliance.com. */
  mailbox: string;
  /** Small badge in the header, e.g. "Payment verified". */
  badge?: string;
}): string {
  const mailbox = escapeHtml(opts.mailbox);
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(opts.title)}</title></head>
<body style="margin:0;padding:0;background:#eef3ef;">
  <span style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(opts.preheader)}</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3ef;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;">
        <tr><td align="center" style="background:#ffffff;border-radius:16px 16px 0 0;padding:22px 24px 16px;">
          ${emailLogo(240)}
        </td></tr>
        <tr><td style="background:${NAVY};background-image:linear-gradient(135deg,${NAVY} 0%,${BLUE} 60%,#2F8F3A 100%);padding:26px 26px 22px;">
          <p style="margin:0;font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:${LIME};">${escapeHtml(opts.kicker)}</p>
          <h1 style="margin:8px 0 0;font-size:22px;line-height:1.3;font-weight:800;color:#ffffff;">${escapeHtml(opts.title)}</h1>
          ${opts.badge ? `<p style="margin:12px 0 0;"><span style="display:inline-block;background:${LIME};color:${NAVY};font-size:12px;font-weight:800;padding:5px 12px;border-radius:999px;">&#10003; ${escapeHtml(opts.badge)}</span></p>` : ''}
        </td></tr>
        <tr><td style="height:4px;line-height:4px;font-size:0;background:${LEAF};background-image:${PRODUCE_STRIPE};">&nbsp;</td></tr>
        <tr><td style="background:#ffffff;border-radius:0 0 16px 16px;padding:26px;font-size:15px;line-height:1.6;color:#1e293b;">
          ${opts.body}
        </td></tr>
        <tr><td style="padding:18px 8px 0;font-size:12px;line-height:1.6;color:#64748b;text-align:center;">
          Questions? Reply to this email or write to <a href="mailto:${mailbox}" style="color:${BLUE};font-weight:700;">${mailbox}</a> · +91 63958 43850<br/>
          ESSOR Compliance Solutions · Doon IT Park, Sahastradhara Road, Dehradun, Uttarakhand<br/>
          <a href="${escapeHtml(siteUrl())}" style="color:${BLUE};">essorcompliance.com</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

/**
 * Splits a booking fee label such as "₹9,439 (₹7,999 + IGST 18% ₹1,440)" into table rows:
 * course fee, each tax line and the total. Labels without a breakdown come back as one total row.
 */
export function feeRows(priceLabel: string, totalCaption: string): string {
  const match = /^\s*(₹[\d,.]+)\s*\((₹[\d,.]+)\s*\+\s*(.+)\)\s*$/.exec(priceLabel || '');
  if (!match) {
    return detailRows([[totalCaption, `<strong style="font-size:16px;color:#166534;">${escapeHtml(priceLabel || '—')}</strong>`]]);
  }
  const [, total, base, taxes] = match;
  const taxRows = taxes.split(/\s*\+\s*/).map((part): [string, string] => {
    const tax = /^(.*?)\s*(₹[\d,.]+)$/.exec(part);
    return tax ? [tax[1], escapeHtml(tax[2])] : [part, ''];
  });
  return detailRows([
    ['Course fee', escapeHtml(base)],
    ...taxRows,
    [totalCaption, `<strong style="font-size:16px;color:#166534;">${escapeHtml(total)}</strong>`]
  ]);
}

/** Numbered "what happens next" list. Items are HTML (escape them first). */
export function stepsList(items: string[]): string {
  return `
    <p style="margin:24px 0 8px;font-size:12px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:${BLUE};">What happens next</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${items
        .map(
          (item, i) => `
        <tr>
          <td style="width:34px;vertical-align:top;padding:6px 0;">
            <span style="display:inline-block;width:24px;height:24px;line-height:24px;text-align:center;border-radius:999px;background:#eaf7e4;color:#1f5a12;font-size:12px;font-weight:800;">${i + 1}</span>
          </td>
          <td style="vertical-align:top;padding:7px 0;font-size:14px;color:#334155;">${item}</td>
        </tr>`
        )
        .join('')}
    </table>`;
}

export interface EmailAction {
  label: string;
  href: string;
  /** primary = navy, success = green, plain = outlined */
  variant?: 'primary' | 'success' | 'plain';
}

/** Two or three buttons side by side (they wrap on phones). Works in Gmail, Outlook and phone apps. */
export function emailButtons(actions: EmailAction[], align: 'left' | 'center' = 'left'): string {
  // Inline-block links (not table cells) so a row of buttons wraps instead of overflowing on phones.
  const button = (a: EmailAction) => {
    const v = a.variant || 'primary';
    const bg = v === 'primary' ? NAVY : v === 'success' ? '#2F8F3A' : '#ffffff';
    const fg = v === 'plain' ? NAVY : '#ffffff';
    const border = v === 'plain' ? `1px solid #cbd5e1` : `1px solid ${bg}`;
    return `<a href="${escapeHtml(a.href)}" target="_blank"
           style="display:inline-block;margin:0 6px 8px ${align === 'center' ? '6px' : '0'};padding:12px 20px;border-radius:10px;border:${border};background:${bg};font-family:'Segoe UI',Arial,sans-serif;font-size:14px;font-weight:700;color:${fg};text-decoration:none;white-space:nowrap;">${escapeHtml(a.label)}</a>`;
  };
  return `<div style="margin:20px 0 0;text-align:${align};">${actions.map(button).join('')}</div>`;
}

/**
 * A certificate-style card for the learner email: double navy frame, name, course and number,
 * so the email itself feels like receiving the certificate.
 */
export function certificateCard(opts: {
  name: string;
  course: string;
  number: string;
  /** Already formatted, e.g. "18 Dec 2026". */
  date?: string;
  hours?: number;
}): string {
  const meta = [opts.date ? `Completed ${escapeHtml(opts.date)}` : '', opts.hours ? `${opts.hours} hours` : '']
    .filter(Boolean)
    .join(' &nbsp;·&nbsp; ');
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 6px;">
      <tr><td style="border:3px solid ${NAVY};border-radius:14px;padding:5px;background:#ffffff;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr><td align="center" style="border:1px solid ${LEAF};border-radius:10px;padding:22px 18px 20px;background:#fbfdf8;">
            <p style="margin:0;font-size:11px;font-weight:800;letter-spacing:0.22em;text-transform:uppercase;color:${BLUE};">Certificate of completion</p>
            <p style="margin:6px 0 0;font-size:12px;color:#64748b;">This certifies that</p>
            <p style="margin:6px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;font-weight:700;color:${NAVY};">${escapeHtml(opts.name)}</p>
            <p style="margin:8px 0 0;font-size:12px;color:#64748b;">has successfully completed</p>
            <p style="margin:4px 0 0;font-size:16px;line-height:1.4;font-weight:800;color:#1e293b;">${escapeHtml(opts.course)}</p>
            ${meta ? `<p style="margin:8px 0 0;font-size:12px;color:#475569;">${meta}</p>` : ''}
            <p style="margin:14px 0 0;"><span style="display:inline-block;background:#eef6ff;border:1px solid #cfe3f5;border-radius:999px;padding:5px 14px;font-family:Consolas,'Courier New',monospace;font-size:13px;font-weight:700;color:${NAVY};">${escapeHtml(opts.number)}</span></p>
          </td></tr>
        </table>
      </td></tr>
    </table>`;
}

type AlertTone = 'payment' | 'enquiry' | 'certificate' | 'booking';

const ALERT_TONES: Record<AlertTone, { band: string; chipBg: string; chipFg: string; icon: string }> = {
  payment: { band: '#2F8F3A', chipBg: '#dcfce7', chipFg: '#166534', icon: '&#8377;' },
  enquiry: { band: BLUE, chipBg: '#e0f2fe', chipFg: '#075985', icon: '&#9993;' },
  certificate: { band: '#B7791F', chipBg: '#fef3c7', chipFg: '#92400e', icon: '&#9733;' },
  booking: { band: NAVY, chipBg: '#e2e8f0', chipFg: NAVY, icon: '&#9998;' }
};

/**
 * Internal alert for the ESSOR team (new enquiry, payment received, certificate issued).
 * Built to be read in five seconds on a phone: coloured band, one headline, the key figure,
 * a tidy details table and buttons to act straight away.
 */
export function adminAlertEmail(opts: {
  tone: AlertTone;
  /** Small label above the title, e.g. "Payment received". */
  kicker: string;
  title: string;
  /** Big figure under the title, e.g. the amount paid or the reference number. */
  highlight?: { label: string; value: string };
  /** Label + HTML value (escape values first). */
  rows: Array<[string, string] | false | undefined>;
  /** Customer message (escaped HTML). */
  message?: string;
  actions?: EmailAction[];
}): string {
  const tone = ALERT_TONES[opts.tone];
  const when = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(opts.title)}</title></head>
<body style="margin:0;padding:0;background:#eef2f6;">
  <span style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(opts.kicker)}: ${escapeHtml(opts.title)}</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f6;padding:20px 10px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;">
        <tr><td style="background:#ffffff;border-radius:14px 14px 0 0;padding:16px 22px;border-bottom:1px solid #e2e8f0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
            <td style="vertical-align:middle;">${emailLogo(150).replace('margin:0 auto;', 'margin:0;')}</td>
            <td align="right" style="vertical-align:middle;font-size:11px;color:#64748b;white-space:nowrap;">Team alert<br/>${escapeHtml(when)} IST</td>
          </tr></table>
        </td></tr>
        <tr><td style="height:5px;line-height:5px;font-size:0;background:${tone.band};">&nbsp;</td></tr>
        <tr><td style="background:#ffffff;padding:22px 22px 8px;">
          <span style="display:inline-block;background:${tone.chipBg};color:${tone.chipFg};font-size:12px;font-weight:800;padding:5px 12px;border-radius:999px;">${tone.icon}&nbsp; ${escapeHtml(opts.kicker)}</span>
          <h1 style="margin:12px 0 0;font-size:21px;line-height:1.3;font-weight:800;color:${NAVY};">${escapeHtml(opts.title)}</h1>
          ${opts.highlight
            ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:16px 0 0;"><tr><td style="background:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid ${tone.band};border-radius:10px;padding:12px 16px;">
                 <p style="margin:0;font-size:12px;color:#64748b;">${escapeHtml(opts.highlight.label)}</p>
                 <p style="margin:2px 0 0;font-size:24px;font-weight:800;color:${NAVY};">${escapeHtml(opts.highlight.value)}</p>
               </td></tr></table>`
            : ''}
        </td></tr>
        <tr><td style="background:#ffffff;padding:8px 22px 4px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0;border-radius:12px;border-collapse:separate;">
            ${detailRows(opts.rows)}
          </table>
          ${opts.message
            ? `<p style="margin:16px 0 6px;font-size:12px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:${BLUE};">Message</p>
               <p style="margin:0;padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;font-size:14px;line-height:1.55;color:#1e293b;">${opts.message}</p>`
            : ''}
        </td></tr>
        <tr><td style="background:#ffffff;border-radius:0 0 14px 14px;padding:6px 22px 22px;">
          ${opts.actions && opts.actions.length ? emailButtons(opts.actions) : ''}
        </td></tr>
        <tr><td style="padding:14px 8px 0;font-size:11px;line-height:1.6;color:#94a3b8;text-align:center;">
          Automatic alert from the ESSOR website · <a href="${escapeHtml(siteUrl())}/admin" style="color:${BLUE};">Open admin panel</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

/** WhatsApp link for an Indian mobile number typed in any format (returns '' when it is not usable). */
export function whatsappLink(phone?: string): string {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 10) return `https://wa.me/91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `https://wa.me/${digits}`;
  return '';
}

/** The 6-digit code, large and spaced so it is easy to read and copy. */
export function codeBlock(code: string, minutes: number): string {
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;">
      <tr><td align="center" style="background:#f3faec;border:1px dashed ${LEAF};border-radius:14px;padding:20px;">
        <p style="margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#1f5a12;">Your verification code</p>
        <p style="margin:0;font-family:Consolas,'Courier New',monospace;font-size:34px;font-weight:800;letter-spacing:10px;color:${NAVY};">${escapeHtml(code)}</p>
        <p style="margin:8px 0 0;font-size:13px;color:#475569;">Valid for ${minutes} minutes · use it once</p>
      </td></tr>
    </table>`;
}
