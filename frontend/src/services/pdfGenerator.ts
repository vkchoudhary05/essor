import { jsPDF, GState } from 'jspdf';
import QRCode from 'qrcode';
import { Certificate, CompanyVisit } from '../types';
import { formatCertificateDuration, getCertificateContent } from '../data/certificateContent';
import certificateLogoUrl from '../assets/images/ECS Compliance Solutions Logo.png';
import signatureImageUrl, { hasDrawnSignature } from '../data/certificateSignature';

const PUBLIC_SITE_URL = 'https://www.essorcompliance.com';

/**
 * Base URL printed in certificate QR codes. A PDF generated on a developer machine
 * or preview host must still point scanners at the live public registry.
 */
export function getPublicSiteUrl(): string {
  const configured = (import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined)?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  const { hostname, origin } = window.location;
  if (hostname === 'localhost' || hostname.startsWith('127.') || hostname === '0.0.0.0' || hostname.endsWith('.local')) {
    return PUBLIC_SITE_URL;
  }
  return origin;
}

export const getCertificateVerifyUrl = (certificateNumber: string) =>
  `${getPublicSiteUrl()}/verify-certificate?cert=${encodeURIComponent(certificateNumber)}`;

/** Makes a piece of text safe for a file name: letters, digits and single underscores only. */
const fileNamePart = (value: string | undefined, maxLength: number) =>
  (value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, maxLength)
    .replace(/_+$/g, '');

/**
 * Download name for a certificate: "<Participant>_<Course>_Certificate.pdf",
 * e.g. "Rahul_Sharma_HACCP_Level_3_Certificate.pdf". Falls back to the certificate number.
 */
export const getCertificateFileName = (cert: Pick<Certificate, 'participantName' | 'courseTitle' | 'certificateNumber'>) => {
  const parts = [fileNamePart(cert.participantName, 40), fileNamePart(cert.courseTitle, 60)].filter(Boolean);
  if (!parts.length) parts.push(fileNamePart(cert.certificateNumber, 40) || 'ESSOR');
  return `${parts.join('_')}_Certificate.pdf`;
};

export class PDFGeneratorService {
  /**
   * Landscape A4 certificate: navy guilloche frame, cream face, ECS logo, gold seal,
   * scannable verification QR and authorised signatory. Wording changes with the
   * training programme (see data/certificateContent.ts).
   */
  static async generateCertificatePDF(cert: Certificate): Promise<jsPDF> {
    // compress: without it jsPDF stores images and drawings raw (a 3.6 MB file that many
    // phones and viewers refuse to open); with it the certificate is well under 1 MB.
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
    const W = 297;
    const H = 210;
    const cx = W / 2;
    const content = getCertificateContent(cert.courseTitle);
    const [ar, ag, ab] = content.accent;

    const NAVY: [number, number, number] = [1, 43, 83];
    const GOLD: [number, number, number] = [197, 155, 67];
    const setNavy = () => doc.setTextColor(...NAVY);

    // 1. Navy frame with gold guilloche band, cream face
    doc.setFillColor(...NAVY);
    doc.rect(0, 0, W, H, 'F');
    drawGuillocheBand(doc, 2.2, 2.2, W - 4.4, H - 4.4, 9.6);
    doc.setFillColor(251, 247, 236);
    doc.rect(12, 12, W - 24, H - 24, 'F');
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(1.1);
    doc.rect(13.2, 13.2, W - 26.4, H - 26.4, 'D');
    doc.setLineWidth(0.3);
    doc.rect(15.4, 15.4, W - 30.8, H - 30.8, 'D');

    // Corner flourishes
    drawCornerFlourish(doc, 16.5, 16.5, 1, 1);
    drawCornerFlourish(doc, W - 16.5, 16.5, -1, 1);
    drawCornerFlourish(doc, 16.5, H - 16.5, 1, -1);
    drawCornerFlourish(doc, W - 16.5, H - 16.5, -1, -1);

    // Faint watermark logo
    const logo = await loadLogo();
    if (logo) {
      try {
        doc.setGState(new GState({ opacity: 0.035 }));
        const wmH = 92;
        const wmW = wmH * logo.ratio;
        doc.addImage(logo.dataUrl, 'JPEG', cx - wmW / 2, 62, wmW, wmH, 'ecs-logo');
        doc.setGState(new GState({ opacity: 1 }));
      } catch {
        /* watermark is decorative */
      }
    }

    // 2. Header: logo, company name, tagline
    let y = 21;
    if (logo) {
      const logoH = 16;
      const logoW = Math.min(logoH * logo.ratio, 48);
      doc.addImage(logo.dataUrl, 'JPEG', cx - logoW / 2, y, logoW, logoW / logo.ratio, 'ecs-logo');
      y += logoW / logo.ratio + 6;
    } else {
      y += 8;
    }
    setNavy();
    doc.setFont('times', 'bold');
    doc.setFontSize(16);
    spacedText(doc, 'ESSOR COMPLIANCE SOLUTIONS', cx, y, 0.6);
    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...GOLD);
    const tagline = 'COMPLIANCE FOR A SAFER TOMORROW';
    const tagHalf = spacedText(doc, tagline, cx, y, 0.9) + 4;
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.35);
    doc.line(cx - tagHalf - 22, y - 1.2, cx - tagHalf, y - 1.2);
    doc.line(cx + tagHalf, y - 1.2, cx + tagHalf + 22, y - 1.2);

    // 3. Title
    y += 15;
    setNavy();
    doc.setFont('times', 'bold');
    doc.setFontSize(38);
    spacedText(doc, 'CERTIFICATE', cx, y, 2.4);
    y += 8;
    doc.setFont('times', 'bold');
    doc.setFontSize(12.5);
    doc.setTextColor(ar, ag, ab);
    const subHalf = spacedText(doc, content.subtitle, cx, y, 1.4) + 5;
    drawRuleWithDiamond(doc, cx - subHalf - 30, cx - subHalf, y - 1.5, content.accent);
    drawRuleWithDiamond(doc, cx + subHalf, cx + subHalf + 30, y - 1.5, content.accent);

    // 4. Learner
    y += 10;
    doc.setFont('times', 'italic');
    doc.setFontSize(11.5);
    doc.setTextColor(70, 70, 70);
    doc.text('This is to proudly certify that', cx, y, { align: 'center' });

    y += 14;
    setNavy();
    doc.setFont('times', 'bolditalic');
    let nameSize = 32;
    doc.setFontSize(nameSize);
    while (doc.getTextWidth(cert.participantName) > 180 && nameSize > 18) {
      nameSize -= 1;
      doc.setFontSize(nameSize);
    }
    doc.text(cert.participantName, cx, y, { align: 'center' });
    drawRuleWithDiamond(doc, cx - 75, cx + 75, y + 3.5, GOLD, true);

    if (cert.organizationName) {
      y += 8.5;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(80, 90, 100);
      spacedText(doc, cert.organizationName.toUpperCase(), cx, y, 0.4);
      y += 6;
    } else {
      y += 10.5;
    }

    // 5. Programme
    doc.setFont('times', 'italic');
    doc.setFontSize(11);
    doc.setTextColor(70, 70, 70);
    doc.text(content.narrative, cx, y, { align: 'center' });

    y += 9;
    doc.setFont('times', 'bold');
    let titleSize = 21;
    doc.setFontSize(titleSize);
    while (doc.getTextWidth(cert.courseTitle) > 225 && titleSize > 13) {
      titleSize -= 0.5;
      doc.setFontSize(titleSize);
    }
    doc.setTextColor(ar, ag, ab);
    doc.text(cert.courseTitle, cx, y, { align: 'center' });

    y += 7;
    doc.setFont('times', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(60, 60, 60);
    const desc = doc.splitTextToSize(
      `${content.description.charAt(0).toUpperCase()}${content.description.slice(1)} Conducted by ESSOR Compliance Solutions.`,
      205
    ) as string[];
    doc.text(desc.slice(0, 3), cx, y, { align: 'center', lineHeightFactor: 1.35 });

    // 6. Bottom band: QR + meta | seal | signatory
    const bandTop = 146;

    try {
      const qrDataUrl = await QRCode.toDataURL(getCertificateVerifyUrl(cert.certificateNumber), {
        width: 160,
        margin: 1,
        color: { dark: '#012B53', light: '#FFFFFF' }
      });
      const qrSize = 25;
      const qrX = 27;
      const qrY = bandTop + 7;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(...NAVY);
      spacedText(doc, 'SCAN TO VERIFY', qrX + qrSize / 2, qrY - 2.2, 0.4);
      doc.setDrawColor(...GOLD);
      doc.setLineWidth(0.5);
      doc.rect(qrX - 1.2, qrY - 1.2, qrSize + 2.4, qrSize + 2.4, 'D');
      doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
    } catch (e) {
      console.warn('QR Code rendering failed in PDF generator', e);
    }

    const metaX = 59;
    const metaRows: Array<[string, string]> = [
      ['Certificate No.', cert.certificateNumber],
      ['Date of Issue', formatLongDate(cert.issueDate)],
      ['Duration / Mode', `${formatCertificateDuration(cert.durationHours)} · Instructor-Led`],
      ['Level', cert.gradeScore ? `${content.levelLabel} · Score ${cert.gradeScore}%` : content.levelLabel]
    ];
    let metaY = bandTop + 9;
    metaRows.forEach(([label, value]) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.3);
      doc.setTextColor(...GOLD);
      doc.text(label.toUpperCase(), metaX, metaY, { charSpace: 0.3 });
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      setNavy();
      doc.text(value, metaX, metaY + 3.6, { maxWidth: 62 });
      metaY += 8.2;
    });

    drawSeal(doc, cx, bandTop + 17, content.sealTop, content.sealBottom);

    // Signatory: the real signature image when we have one for this signatory, else a script-style name.
    const sigX = W - 64;
    const signature = hasDrawnSignature(cert.issuedByName) ? await loadSignature() : null;
    if (signature) {
      const sigH = 21; // top stays at the band top, clear of the description above
      const sigW = Math.min(50, sigH * signature.ratio);
      doc.addImage(signature.dataUrl, 'PNG', sigX - sigW / 2, bandTop + 21.6 - sigH, sigW, sigH, 'ecs-signature');
    } else {
      doc.setFont('times', 'bolditalic');
      doc.setFontSize(19);
      doc.setTextColor(22, 52, 110);
      doc.text(cert.issuedByName, sigX, bandTop + 18, { align: 'center', angle: 3 });
    }
    doc.setDrawColor(90, 90, 90);
    doc.setLineWidth(0.4);
    doc.line(sigX - 34, bandTop + 22, sigX + 34, bandTop + 22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    setNavy();
    doc.text(cert.issuedByName, sigX, bandTop + 27.5, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(80, 80, 80);
    doc.text(cert.issuedByRole || 'Head - Training Academy', sigX, bandTop + 32, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    setNavy();
    spacedText(doc, 'ESSOR COMPLIANCE SOLUTIONS', sigX, bandTop + 36.2, 0.3);

    // 7. Footer
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.3);
    doc.line(40, H - 23.5, W - 40, H - 23.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(85, 85, 85);
    doc.text(
      'ESSOR Compliance Solutions  |  Doon IT Park, Sahastradhara Road, Dehradun, Uttarakhand, India',
      cx,
      H - 19.6,
      { align: 'center' }
    );
    doc.setFontSize(6.2);
    doc.setTextColor(120, 120, 120);
    doc.text(
      `Verify at ${getPublicSiteUrl().replace(/^https?:\/\//, '')}/verify-certificate  ·  Verification ID ${cert.verificationToken.slice(0, 16).toUpperCase()}`,
      cx,
      H - 16.6,
      { align: 'center' }
    );

    doc.setProperties({
      title: `${cert.certificateNumber} - ${cert.participantName}`,
      subject: cert.courseTitle,
      author: 'ESSOR Compliance Solutions',
      creator: 'ESSOR Compliance Solutions'
    });

    return doc;
  }

  /**
   * Generates a comprehensive Multi-Page Technical Inspection Report PDF
   * Complete with observation tables, severity matrix, and consultant signoff
   */
  static async generateVisitReportPDF(visit: CompanyVisit): Promise<jsPDF> {
    const doc = new jsPDF({
      compress: true,
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4' // 210 x 297 mm
    });

    const pageWidth = 210;
    const pageHeight = 297;

    // Header banner
    doc.setFillColor(6, 46, 33); // #012B53
    doc.rect(0, 0, pageWidth, 28, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('ESSOR COMPLIANCE SOLUTIONS', 14, 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(167, 243, 208); // Emerald light
    doc.text('TECHNICAL SITE VISIT & AUDIT-READINESS ASSESSMENT REPORT', 14, 19);

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(`REF: ${visit.visitReference}`, pageWidth - 14, 15, { align: 'right' });

    // Meta Block
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(14, 34, pageWidth - 28, 38, 2, 2, 'F');
    doc.setDrawColor(220, 225, 218);
    doc.setLineWidth(0.4);
    doc.roundedRect(14, 34, pageWidth - 28, 38, 2, 2, 'D');

    doc.setTextColor(6, 46, 33);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('ORGANIZATION & VISIT METADATA', 18, 41);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(70, 70, 70);

    doc.text(`Client Organization:`, 18, 48);
    doc.setFont('helvetica', 'bold');
    doc.text(visit.organizationName, 52, 48);

    doc.setFont('helvetica', 'normal');
    doc.text(`Facility Site:`, 18, 54);
    doc.setFont('helvetica', 'bold');
    doc.text(`${visit.siteName} (${visit.siteAddress})`, 52, 54);

    doc.setFont('helvetica', 'normal');
    doc.text(`Lead Consultant:`, 18, 60);
    doc.text(visit.consultantName, 52, 60);

    doc.text(`Visit Type:`, 18, 66);
    doc.text(visit.visitType.replace(/_/g, ' '), 52, 66);

    doc.text(`Inspection Date:`, 120, 48);
    doc.text(new Date(visit.scheduledDate).toLocaleDateString(), 150, 48);

    doc.text(`Status:`, 120, 54);
    doc.text(visit.status, 150, 54);

    doc.text(`Representative:`, 120, 60);
    doc.text(visit.clientRepPresent || 'Client QA Lead', 150, 60);

    doc.text(`Standards Scope:`, 120, 66);
    doc.text(visit.standardsScope.join(', '), 150, 66);

    // Findings Summary Scorecard
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(6, 46, 33);
    doc.text('FINDINGS & RISK CLASSIFICATION SUMMARY', 14, 80);

    const fBoxWidth = (pageWidth - 28 - 9) / 4;
    const fY = 84;

    const cards = [
      { label: 'CRITICAL', count: visit.findingsCount.critical, bg: [254, 226, 226], text: [153, 27, 27] },
      { label: 'MAJOR', count: visit.findingsCount.major, bg: [254, 243, 199], text: [146, 64, 14] },
      { label: 'MINOR', count: visit.findingsCount.minor, bg: [219, 234, 254], text: [30, 64, 175] },
      { label: 'OBSERVATIONS', count: visit.findingsCount.observations, bg: [243, 244, 246], text: [55, 65, 81] }
    ];

    cards.forEach((c, idx) => {
      const x = 14 + idx * (fBoxWidth + 3);
      doc.setFillColor(c.bg[0], c.bg[1], c.bg[2]);
      doc.roundedRect(x, fY, fBoxWidth, 18, 1.5, 1.5, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(c.text[0], c.text[1], c.text[2]);
      doc.text(c.label, x + fBoxWidth / 2, fY + 6, { align: 'center' });

      doc.setFontSize(14);
      doc.text(c.count.toString(), x + fBoxWidth / 2, fY + 14, { align: 'center' });
    });

    // Executive Summary Notes
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(6, 46, 33);
    doc.text('CONSULTANT EXECUTIVE OBSERVATION', 14, 110);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(60, 60, 60);
    const summaryText = visit.consultantSummaryNotes || 
      'The facility demonstrates operational awareness of basic GMP requirements. Critical focus is required on foreign body prevention calibration, temperature log verification during shift changes, and allergen segregation protocols.';
    doc.text(summaryText, 14, 116, { maxWidth: pageWidth - 28, lineHeightFactor: 1.4 });

    // Inspection Checklist Highlights Table
    let currentY = 136;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(6, 46, 33);
    doc.text('INSPECTION CHECKLIST FINDINGS', 14, currentY);

    currentY += 5;
    // Table Header
    doc.setFillColor(6, 46, 33);
    doc.rect(14, currentY, pageWidth - 28, 7, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(7.5);
    doc.text('SECTION / REQUIREMENT', 16, currentY + 4.8);
    doc.text('EVALUATION', 140, currentY + 4.8);
    doc.text('SEVERITY / ACTION', 170, currentY + 4.8);

    currentY += 7;

    visit.checklistResponses.slice(0, 7).forEach((item, idx) => {
      doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
      doc.rect(14, currentY, pageWidth - 28, 12, 'F');
      doc.setDrawColor(235, 235, 235);
      doc.line(14, currentY + 12, pageWidth - 14, currentY + 12);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(6, 46, 33);
      doc.text(item.section, 16, currentY + 4);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(90, 90, 90);
      doc.text(item.question.slice(0, 75) + '...', 16, currentY + 8.5);

      // Status
      doc.setFont('helvetica', 'bold');
      if (item.response === 'COMPLIANT') {
        doc.setTextColor(22, 101, 52);
      } else if (item.response === 'NON_COMPLIANT') {
        doc.setTextColor(185, 28, 28);
      } else {
        doc.setTextColor(100, 100, 100);
      }
      doc.text(item.response, 140, currentY + 6.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(60, 60, 60);
      doc.text(item.severity ? `${item.severity}` : 'None', 170, currentY + 6.5);

      currentY += 12;
    });

    // Signatures & Disclaimer Footer
    const footY = 250;
    doc.setDrawColor(200, 200, 200);
    doc.line(14, footY, pageWidth - 14, footY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(6, 46, 33);
    doc.text('Lead Consultant Signature', 14, footY + 6);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(visit.consultantName, 14, footY + 11);
    doc.text('ESSOR Compliance Solutions', 14, footY + 15);

    doc.setFont('helvetica', 'bold');
    doc.text('Client Representative Acknowledgement', 120, footY + 6);
    doc.setFont('helvetica', 'normal');
    doc.text(visit.clientRepPresent || 'Client QA Lead', 120, footY + 11);
    doc.text('Received & Confirmed on Site', 120, footY + 15);

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(6.5);
    doc.setTextColor(130, 130, 130);
    const disclaimer = 'Confidential technical report prepared for internal client remediation and audit readiness preparation. ESSOR Compliance Solutions is an independent advisory firm and not an accredited certification body.';
    doc.text(disclaimer, pageWidth / 2, 285, { align: 'center', maxWidth: 180 });

    return doc;
  }
}

// ---------------------------------------------------------------------------
// Certificate drawing helpers
// ---------------------------------------------------------------------------

type RGB = [number, number, number];

let logoCache: Promise<{ dataUrl: string; ratio: number } | null> | null = null;

/** Loads the ECS logo once as a PNG data URL (null if it cannot be loaded). */
function loadLogo(): Promise<{ dataUrl: string; ratio: number } | null> {
  if (!logoCache) {
    logoCache = new Promise<{ dataUrl: string; ratio: number } | null>((resolve) => {
      if (typeof Image === 'undefined' || typeof document === 'undefined') return resolve(null);
      const img = new Image();
      img.onload = () => {
        try {
          // The artwork already contains the company name and tagline, which the
          // certificate prints itself, so only the ECS mark is kept.
          const sx = Math.round(img.naturalWidth * 0.19);
          const sy = Math.round(img.naturalHeight * 0.04);
          const sw = Math.round(img.naturalWidth * 0.62);
          const sh = Math.round(img.naturalHeight * 0.71);
          // Scaled to print size and flattened onto the certificate's cream colour as a
          // JPEG: the original PNG is ~2,000 px wide and would add megabytes to the PDF.
          const scale = Math.min(1, 640 / sw);
          const outW = Math.max(1, Math.round(sw * scale));
          const outH = Math.max(1, Math.round(sh * scale));
          const canvas = document.createElement('canvas');
          canvas.width = outW;
          canvas.height = outH;
          const ctx = canvas.getContext('2d');
          if (!ctx || !sw || !sh) return resolve(null);
          ctx.fillStyle = '#FBF7EC';
          ctx.fillRect(0, 0, outW, outH);
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
          resolve({ dataUrl: canvas.toDataURL('image/jpeg', 0.9), ratio: sw / sh });
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = certificateLogoUrl;
    }).then((result) => {
      if (!result) logoCache = null; // allow a retry next time
      return result;
    });
  }
  return logoCache;
}

/** Draws letter-spaced text centred on x (jsPDF ignores charSpace when centring). Returns half the width. */
function spacedText(doc: jsPDF, text: string, x: number, y: number, charSpace: number): number {
  const width = doc.getTextWidth(text) + charSpace * Math.max(text.length - 1, 0);
  doc.text(text, x - width / 2, y, { charSpace });
  return width / 2;
}

function formatLongDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
}

/** Interlaced gold sine waves along each side of the navy frame. */
function drawGuillocheBand(doc: jsPDF, x: number, y: number, w: number, h: number, band: number) {
  doc.setDrawColor(197, 155, 67);
  doc.setLineWidth(0.5);
  doc.rect(x, y, w, h, 'D');
  doc.rect(x + band, y + band, w - band * 2, h - band * 2, 'D');

  const mid = band / 2;
  const amp = band / 2 - 1.1;
  const period = 6;
  const step = 0.75;

  // Each wave is one path (one "m" followed by many "l"), not thousands of separate lines.
  const wave = (length: number, map: (t: number, offset: number) => [number, number], phase: number) => {
    const start = map(0, amp * Math.sin(phase));
    let prev = start;
    const segments: number[][] = [];
    for (let t = step; t <= length + 0.001; t += step) {
      const next = map(t, amp * Math.sin((t / period) * Math.PI * 2 + phase));
      segments.push([+(next[0] - prev[0]).toFixed(3), +(next[1] - prev[1]).toFixed(3)]);
      prev = next;
    }
    doc.lines(segments, start[0], start[1], [1, 1], 'S', false);
  };

  doc.setLineWidth(0.22);
  [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].forEach((phase) => {
    wave(w, (t, o) => [x + t, y + mid + o], phase); // top
    wave(w, (t, o) => [x + t, y + h - mid + o], phase); // bottom
    wave(h, (t, o) => [x + mid + o, y + t], phase); // left
    wave(h, (t, o) => [x + w - mid + o, y + t], phase); // right
  });
}

/** Gold scroll ornament in a corner; sx/sy = +1/-1 for direction into the page. */
function drawCornerFlourish(doc: jsPDF, x: number, y: number, sx: number, sy: number) {
  doc.setDrawColor(197, 155, 67);
  doc.setFillColor(197, 155, 67);
  doc.setLineWidth(0.45);
  // Two L-shaped rules
  doc.line(x, y, x + 22 * sx, y);
  doc.line(x, y, x, y + 22 * sy);
  doc.setLineWidth(0.25);
  doc.line(x + 2.2 * sx, y + 2.2 * sy, x + 15 * sx, y + 2.2 * sy);
  doc.line(x + 2.2 * sx, y + 2.2 * sy, x + 2.2 * sx, y + 15 * sy);
  // Scroll curls (cubic beziers)
  doc.setLineWidth(0.4);
  doc.lines([[3 * sx, 0, 7 * sx, 2 * sy, 7 * sx, 6 * sy]], x + 4 * sx, y + 4 * sy, [1, 1], 'S');
  doc.lines([[0, 3 * sy, 2 * sx, 7 * sy, 6 * sx, 7 * sy]], x + 4 * sx, y + 4 * sy, [1, 1], 'S');
  doc.lines([[-2 * sx, 0, -3 * sx, -2 * sy, -1.5 * sx, -3 * sy]], x + 11 * sx, y + 10 * sy, [1, 1], 'S');
  doc.lines([[0, -2 * sy, -2 * sx, -3 * sy, -3 * sx, -1.5 * sy]], x + 10 * sx, y + 11 * sy, [1, 1], 'S');
  // Diamond at the corner and a dot at each rule end
  diamond(doc, x + 4 * sx, y + 4 * sy, 1.6);
  doc.circle(x + 22 * sx, y, 0.7, 'F');
  doc.circle(x, y + 22 * sy, 0.7, 'F');
}

function diamond(doc: jsPDF, x: number, y: number, r: number) {
  doc.triangle(x - r, y, x, y - r, x + r, y, 'F');
  doc.triangle(x - r, y, x, y + r, x + r, y, 'F');
}

function drawRuleWithDiamond(doc: jsPDF, x1: number, x2: number, y: number, color: RGB, centreDiamond = false) {
  doc.setDrawColor(...color);
  doc.setFillColor(...color);
  doc.setLineWidth(0.4);
  if (centreDiamond) {
    const mid = (x1 + x2) / 2;
    doc.line(x1, y, mid - 3, y);
    doc.line(mid + 3, y, x2, y);
    diamond(doc, mid, y, 1.5);
  } else {
    doc.line(x1, y, x2, y);
    diamond(doc, x1, y, 1);
    diamond(doc, x2, y, 1);
  }
}

/** Writes text along a circle: top arc reads left-to-right outward, bottom arc inward. */
function textOnArc(doc: jsPDF, text: string, cx: number, cy: number, r: number, position: 'top' | 'bottom') {
  const charSpace = 0.35;
  const widths = Array.from(text).map((ch) => doc.getTextWidth(ch) + charSpace);
  const total = widths.reduce((sum, w) => sum + w, 0) - charSpace;
  const totalAngle = total / r; // radians
  let angle = position === 'top' ? Math.PI / 2 + totalAngle / 2 : (3 * Math.PI) / 2 - totalAngle / 2;

  Array.from(text).forEach((ch, index) => {
    const half = (widths[index] - charSpace) / 2 / r;
    const centre = position === 'top' ? angle - half : angle + half;
    const px = cx + r * Math.cos(centre);
    const py = cy - r * Math.sin(centre);
    const rotationDeg = position === 'top' ? (centre * 180) / Math.PI - 90 : (centre * 180) / Math.PI + 90;
    // jsPDF rotates around the text anchor, so shift the anchor back by half a glyph along the tangent.
    const rot = (rotationDeg * Math.PI) / 180;
    const hw = (widths[index] - charSpace) / 2;
    doc.text(ch, px - hw * Math.cos(rot), py + hw * Math.sin(rot), { angle: rotationDeg });
    angle = position === 'top' ? angle - widths[index] / r : angle + widths[index] / r;
  });
}

/** Gold rosette seal with serrated edge and curved lettering. */
function drawSeal(doc: jsPDF, cx: number, cy: number, top: string, bottom: string) {
  // Ribbons
  doc.setFillColor(1, 43, 83);
  doc.triangle(cx - 9, cy + 10, cx - 3, cy + 12, cx - 11, cy + 21, 'F');
  doc.triangle(cx - 3, cy + 12, cx - 11, cy + 21, cx - 7, cy + 18.5, 'F');
  doc.triangle(cx + 9, cy + 10, cx + 3, cy + 12, cx + 11, cy + 21, 'F');
  doc.triangle(cx + 3, cy + 12, cx + 11, cy + 21, cx + 7, cy + 18.5, 'F');

  // Serrated rim
  const spikes = 36;
  const outer = 17.5;
  const inner = 16;
  const points: Array<[number, number]> = [];
  for (let i = 0; i < spikes * 2; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (spikes * 2)) * Math.PI * 2;
    points.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  const rel: number[][] = [];
  for (let i = 1; i < points.length; i += 1) {
    rel.push([points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]]);
  }
  doc.setFillColor(214, 172, 80);
  doc.setDrawColor(140, 98, 24);
  doc.setLineWidth(0.3);
  doc.lines(rel, points[0][0], points[0][1], [1, 1], 'FD', true);

  doc.setFillColor(228, 190, 100);
  doc.setLineWidth(0.6);
  doc.circle(cx, cy, 15, 'FD');
  doc.setLineWidth(0.25);
  doc.circle(cx, cy, 13.8, 'D');
  doc.circle(cx, cy, 9, 'D');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.4);
  doc.setTextColor(74, 48, 6);
  textOnArc(doc, top, cx, cy, 10.2, 'top');
  textOnArc(doc, bottom, cx, cy, 12.6, 'bottom');

  // Centre: star + ESSOR
  doc.setFillColor(140, 98, 24);
  diamond(doc, cx - 11.4, cy, 0.7);
  diamond(doc, cx + 11.4, cy, 0.7);
  doc.setFont('times', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(1, 43, 83);
  doc.text('ESSOR', cx, cy + 0.6, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(3.6);
  doc.setTextColor(74, 48, 6);
  doc.text('COMPLIANCE SOLUTIONS', cx, cy + 3.6, { align: 'center' });
  doc.setFillColor(1, 43, 83);
  diamond(doc, cx, cy - 4.3, 1.1);
}
/** The signatory's handwritten signature as a PNG data URL (transparent background), loaded once. */
let signatureCache: Promise<{ dataUrl: string; ratio: number } | null> | null = null;
function loadSignature(): Promise<{ dataUrl: string; ratio: number } | null> {
  if (!signatureCache) {
    signatureCache = new Promise<{ dataUrl: string; ratio: number } | null>((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx || !img.naturalWidth) return resolve(null);
          ctx.drawImage(img, 0, 0);
          resolve({ dataUrl: canvas.toDataURL('image/png'), ratio: img.naturalWidth / img.naturalHeight });
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = signatureImageUrl;
    }).then((result) => {
      if (!result) signatureCache = null; // allow a retry next time
      return result;
    });
  }
  return signatureCache;
}
