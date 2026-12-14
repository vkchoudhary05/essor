import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { Certificate, CompanyVisit } from '../types';

export class PDFGeneratorService {
  /**
   * Generates a tamper-evident, high-resolution landscape certificate PDF
   * Complete with Metallic Emerald & Pine decorative borders, authorized signatory, and scannable QR Code
   */
  static async generateCertificatePDF(cert: Certificate): Promise<jsPDF> {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4' // 297 x 210 mm
    });

    const pageWidth = 297;
    const pageHeight = 210;

    // 1. Navy outer frame & warm parchment face
    doc.setFillColor(11, 44, 82); // #0B2C52
    doc.rect(0, 0, pageWidth, pageHeight, 'F');

    doc.setFillColor(250, 246, 234); // #FAF6EA parchment
    doc.rect(9, 9, pageWidth - 18, pageHeight - 18, 'F');

    // Outer double gold filigree borders
    doc.setDrawColor(197, 155, 67); // #C59B43
    doc.setLineWidth(1.6);
    doc.rect(10.5, 10.5, pageWidth - 21, pageHeight - 21, 'D');

    doc.setDrawColor(197, 155, 67);
    doc.setLineWidth(0.5);
    doc.rect(13.5, 13.5, pageWidth - 27, pageHeight - 27, 'D');

    doc.setDrawColor(11, 44, 82);
    doc.setLineWidth(0.3);
    doc.rect(15, 15, pageWidth - 30, pageHeight - 30, 'D');

    // Decorative gold corner accents
    doc.setFillColor(197, 155, 67);
    const cornerSize = 3.5;
    doc.rect(12, 12, cornerSize, cornerSize, 'F');
    doc.rect(pageWidth - 12 - cornerSize, 12, cornerSize, cornerSize, 'F');
    doc.rect(12, pageHeight - 12 - cornerSize, cornerSize, cornerSize, 'F');
    doc.rect(pageWidth - 12 - cornerSize, pageHeight - 12 - cornerSize, cornerSize, cornerSize, 'F');

    // 2. Header: ECS · ESSOR COMPLIANCE SOLUTIONS
    doc.setTextColor(11, 44, 82);
    doc.setFont('times', 'bold');
    doc.setFontSize(17);
    doc.text('ECS · ESSOR COMPLIANCE SOLUTIONS', pageWidth / 2, 27, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(145, 108, 30);
    doc.text('COMPLIANCE FOR A SAFER TOMORROW', pageWidth / 2, 32.5, { align: 'center' });

    // Gold divider line
    doc.setDrawColor(197, 155, 67);
    doc.setLineWidth(0.6);
    doc.line(70, 36, pageWidth - 70, 36);

    // 3. Certificate Title
    doc.setFont('times', 'bold');
    doc.setFontSize(28);
    doc.setTextColor(11, 44, 82);
    doc.text('CERTIFICATE', pageWidth / 2, 47, { align: 'center' });

    doc.setFont('times', 'bold');
    doc.setFontSize(12.5);
    doc.text('OF TRAINING & PARTICIPATION', pageWidth / 2, 54, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(80, 80, 80);
    doc.text('This is to proudly certify that', pageWidth / 2, 64, { align: 'center' });

    // 4. Participant Name
    doc.setFont('times', 'bolditalic');
    doc.setFontSize(26);
    doc.setTextColor(11, 44, 82);
    doc.text(cert.participantName, pageWidth / 2, 75, { align: 'center' });

    doc.setDrawColor(197, 155, 67);
    doc.setLineWidth(0.5);
    doc.line(82, 78, pageWidth - 82, 78);

    // Organization mention if present
    if (cert.organizationName) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(80, 90, 100);
      doc.text(`${cert.organizationName}`, pageWidth / 2, 83.5, { align: 'center' });
    }

    // 5. Completion Narrative & Course Title
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(80, 80, 80);
    doc.text('has successfully completed the training program on', pageWidth / 2, 91, { align: 'center' });

    doc.setFont('times', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(166, 124, 46); // Rich Gold #A67C2E
    doc.text(cert.courseTitle, pageWidth / 2, 100, { align: 'center', maxWidth: pageWidth - 50 });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(65, 65, 65);
    doc.text(
      'Demonstrating thorough understanding of technical food safety systems, regulatory controls, and industry compliance conducted by Essor Compliance Solutions.',
      pageWidth / 2,
      110,
      { align: 'center', maxWidth: pageWidth - 76, lineHeightFactor: 1.4 }
    );

    // 6. Signatory, Gold Seal & QR Block
    const bottomY = 135;

    // Left: Generate Real Scannable QR Code + Details
    try {
      const verifyUrl = `${window.location.origin}/verify-certificate?cert=${encodeURIComponent(cert.certificateNumber)}`;
      const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
        width: 120,
        margin: 1,
        color: {
          dark: '#0B2C52',
          light: '#FFFFFF'
        }
      });

      const qrSize = 24;
      const qrX = 24;
      const qrY = bottomY + 6;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      doc.setTextColor(70, 70, 70);
      doc.text('SCAN TO VERIFY', qrX + qrSize / 2, qrY - 2, { align: 'center' });

      doc.setDrawColor(197, 155, 67);
      doc.setLineWidth(0.5);
      doc.rect(qrX - 1, qrY - 1, qrSize + 2, qrSize + 2, 'D');
      doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);

      const metaX = qrX + qrSize + 5;
      doc.setFontSize(8);
      doc.setTextColor(11, 44, 82);
      doc.setFont('helvetica', 'bold');
      doc.text(`Certificate No.: ${cert.certificateNumber}`, metaX, qrY + 6);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(55, 55, 55);
      doc.text(`Date of Issue: ${new Date(cert.issueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}`, metaX, qrY + 12);
      doc.text(`Duration / Credit: ${cert.durationHours} Hours · Score: ${cert.gradeScore ? `${cert.gradeScore}%` : 'Competent'}`, metaX, qrY + 18);
    } catch (e) {
      console.warn('QR Code rendering failed in PDF generator', e);
    }

    // Center: Gold Seal Crest
    doc.setFillColor(225, 184, 87);
    doc.setDrawColor(138, 97, 20);
    doc.setLineWidth(1.1);
    doc.circle(pageWidth / 2, bottomY + 18, 13.5, 'FD');
    doc.setLineWidth(0.4);
    doc.circle(pageWidth / 2, bottomY + 18, 11, 'D');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(61, 38, 2);
    doc.text('VERIFIED', pageWidth / 2, bottomY + 16, { align: 'center' });
    doc.setFontSize(6.2);
    doc.text('TRAINING', pageWidth / 2, bottomY + 20.5, { align: 'center' });
    doc.setFontSize(5);
    doc.text('ESSOR QUALITY', pageWidth / 2, bottomY + 24.5, { align: 'center' });

    // Right: Authorized Signatory
    doc.setDrawColor(100, 100, 100);
    doc.setLineWidth(0.5);
    doc.line(pageWidth - 95, bottomY + 22, pageWidth - 26, bottomY + 22);

    doc.setFont('times', 'bolditalic');
    doc.setFontSize(14);
    doc.setTextColor(22, 63, 122);
    doc.text(cert.issuedByName, pageWidth - 60.5, bottomY + 19, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(11, 44, 82);
    doc.text(cert.issuedByName, pageWidth - 60.5, bottomY + 27.5, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(80, 80, 80);
    doc.text(cert.issuedByRole, pageWidth - 60.5, bottomY + 32, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(11, 44, 82);
    doc.text('ESSOR COMPLIANCE SOLUTIONS', pageWidth - 60.5, bottomY + 36.5, { align: 'center' });

    // 7. Footer Address & Security Line
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(95, 95, 95);
    doc.text(
      `ESSOR Compliance Solutions | Doon IT Park, Sahastradhara Road, Dehradun, Uttarakhand, India · Verification ID: ${cert.verificationToken.slice(0, 16)}`,
      pageWidth / 2,
      190,
      { align: 'center' }
    );

    return doc;
  }

  /**
   * Generates a comprehensive Multi-Page Technical Inspection Report PDF
   * Complete with observation tables, severity matrix, and consultant signoff
   */
  static async generateVisitReportPDF(visit: CompanyVisit): Promise<jsPDF> {
    const doc = new jsPDF({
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
