import React from 'react';
import signatureImageUrl, { hasDrawnSignature } from '../../data/certificateSignature';

interface CertificatePreviewProps {
  className?: string;
  compact?: boolean;
  participantName?: string;
  courseTitle?: string;
  certificateNumber?: string;
  issueDateLabel?: string;
  durationMode?: string;
  signatoryName?: string;
  signatoryRole?: string;
}

/** Gold corner ornamental scroll matching the official ECS parchment certificate. */
const CornerFlourish: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
    <path
      d="M8 72C8 36 36 8 72 8M14 58C18 32 32 18 58 14M20 42C24 28 28 24 42 20"
      stroke="#B8892D"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
    <path
      d="M11 11C18 11 22 15 22 22C15 22 11 18 11 11ZM26 11C31 11 35 14 35 19C30 19 26 16 26 11ZM11 26C16 26 19 30 19 35C14 35 11 31 11 26Z"
      fill="#C89B3C"
      fillOpacity="0.88"
    />
  </svg>
);

/** Responsive container-scaled ECS navy-and-gold parchment certificate matching the official template at any size. */
export const CertificatePreview: React.FC<CertificatePreviewProps> = ({
  className = '',
  participantName = 'Swati Kulkarni',
  courseTitle = 'Industry-Oriented Traceability & Product Recall',
  certificateNumber = 'ECS/2026/TR-1022',
  issueDateLabel = '05 November 2026',
  durationMode = '2 Days Virtual Instructor-Led Training (VILT)',
  signatoryName = 'Pranshu',
  signatoryRole = 'Head - Training Academy',
}) => {
  return (
    <div className={`ecs-cert-frame w-full ${className}`}>
      {/* Navy filigree frame texture */}
      <div aria-hidden="true" className="ecs-cert-guilloche pointer-events-none absolute inset-0 opacity-25" />

      {/* Inner Parchment Sheet */}
      <div className="ecs-cert-parchment">
        {/* Double inner gold + navy hairline frames */}
        <div className="pointer-events-none absolute inset-[1.2%] border border-[#C59B43]/75" />
        <div className="pointer-events-none absolute inset-[2%] border border-[#0B2C52]/20" />

        {/* Corner Gold Flourishes */}
        <CornerFlourish className="pointer-events-none absolute left-[2.2%] top-[2.4%] h-[9.5%] w-[6.8%]" />
        <CornerFlourish className="pointer-events-none absolute right-[2.2%] top-[2.4%] h-[9.5%] w-[6.8%] -scale-x-100" />
        <CornerFlourish className="pointer-events-none absolute bottom-[2.4%] left-[2.2%] h-[9.5%] w-[6.8%] -scale-y-100" />
        <CornerFlourish className="pointer-events-none absolute bottom-[2.4%] right-[2.2%] h-[9.5%] w-[6.8%] -scale-x-100 -scale-y-100" />

        <div className="ecs-cert-inner">
          {/* Top Brand Emblem */}
          <div className="flex flex-col items-center">
            <img
              src="/essor-logo.png"
              alt="ECS ESSOR Compliance Solutions"
              className="ecs-cert-logo"
            />
            <div className="ecs-cert-divider-wrap">
              <span className="h-[1px] w-[8cqw] bg-gradient-to-r from-transparent to-[#C59B43]" />
              <svg viewBox="0 0 60 16" className="h-[2.1cqw] w-[6.5cqw]" fill="none" aria-hidden="true">
                <path
                  d="M4 8C12 8 16 2 24 4C27 5 29 7 30 8C31 7 33 5 36 4C44 2 48 8 56 8C48 8 44 14 36 12C33 11 31 9 30 8C29 9 27 11 24 12C16 14 12 8 4 8Z"
                  fill="#C59B43"
                />
                <circle cx="30" cy="8" r="2.2" fill="#9E7322" />
              </svg>
              <span className="h-[1px] w-[8cqw] bg-gradient-to-l from-transparent to-[#C59B43]" />
            </div>
          </div>

          {/* Center Awardee & Course Copy */}
          <div className="flex flex-col items-center">
            <h3 className="ecs-cert-title">CERTIFICATE</h3>
            <p className="ecs-cert-subtitle">OF TRAINING &amp; PARTICIPATION</p>

            <p className="ecs-cert-small mt-[1.3cqw]">This is to proudly certify that</p>
            <p className="ecs-cert-recipient">{participantName}</p>
            <div className="mt-[0.55cqw] h-[0.12cqw] w-[42cqw] bg-[#C59B43]/85" />

            <p className="ecs-cert-small mt-[1cqw]">has successfully completed the training program on</p>
            <p className="ecs-cert-course">{courseTitle}</p>
            <p className="ecs-cert-desc">
              Demonstrating thorough understanding of product tracing systems, batch tracking, mock recall protocols, crisis management, and regulatory compliance conducted by Essor Compliance Solutions.
            </p>
          </div>

          {/* Bottom QR + Gold Seal + Signature + Dehradun Footer */}
          <div className="w-full space-y-[1.2cqw]">
            <div className="ecs-cert-bottom">
              {/* Left: QR + Metadata */}
              <div className="flex items-end gap-[1.3cqw]">
                <div className="shrink-0 text-center">
                  <p className="mb-[0.3cqw] text-[0.92cqw] font-bold tracking-wider text-[#374151] uppercase">
                    SCAN TO VERIFY
                  </p>
                  <div className="border border-[#C59B43] bg-white p-[0.45cqw]">
                    <svg
                      viewBox="0 0 36 36"
                      className="ecs-cert-qr"
                      fill="#0B2C52"
                      aria-label="Verification QR code"
                    >
                      <path d="M2 2h10v10H2V2zm2 2v6h6V4H4zm2 2h2v2H6V6zM24 2h10v10H24V2zm2 2v6h6V4h-6zm2 2h2v2h-2V6zM2 24h10v10H2V24zm2 2v6h6v-6H4zm2 2h2v2H6v-2z" />
                      <path d="M15 2h3v3h-3zm4 2h3v2h-3zM15 7h2v4h-2zm4 2h3v3h-3zM2 15h4v2H2zm6 0h3v3H8zm5 0h4v4h-4zm6 0h3v2h-3zm5 0h3v4h-3zm5 0h3v2h-3zM4 19h3v3H4zm6 0h2v3h-2zm5 2h4v3h-4zm6-1h3v4h-3zm5 1h4v3h-4zM15 26h3v3h-3zm5-1h3v3h-3zm5 0h3v5h-3zm5 2h4v3h-4zM15 31h4v3h-4zm6 0h3v3h-3zm6 1h5v2h-5z" />
                    </svg>
                  </div>
                </div>
                <div className="ecs-cert-meta min-w-0">
                  <p>
                    <span className="font-bold text-[#0B2C52]">Certificate No.:</span>{' '}
                    <span className="font-mono font-semibold">{certificateNumber}</span>
                  </p>
                  <p>
                    <span className="font-bold text-[#0B2C52]">Date of Issue:</span> {issueDateLabel}
                  </p>
                  <p>
                    <span className="font-bold text-[#0B2C52]">Duration / Mode:</span> {durationMode}
                  </p>
                </div>
              </div>

              {/* Center: Scalloped Gold Seal */}
              <div className="flex justify-center">
                <svg
                  viewBox="0 0 100 100"
                  className="ecs-cert-seal drop-shadow-sm"
                  aria-label="Verified Training Quality Assurance Seal"
                >
                  <defs>
                    <radialGradient id="ecsGoldSeal" cx="40%" cy="35%" r="65%">
                      <stop offset="0%" stopColor="#FFF2B2" />
                      <stop offset="45%" stopColor="#E1B857" />
                      <stop offset="100%" stopColor="#A67A22" />
                    </radialGradient>
                  </defs>
                  <polygon
                    fill="url(#ecsGoldSeal)"
                    stroke="#8A6114"
                    strokeWidth="1.2"
                    points="50,3 56,8 63,5 67,11 75,10 77,17 85,18 85,26 92,29 90,37 96,42 92,50 96,58 90,63 92,71 85,74 85,82 77,83 75,90 67,89 63,95 56,92 50,97 44,92 37,95 33,89 25,90 23,83 15,82 15,74 8,71 10,63 4,58 8,50 4,42 10,37 8,29 15,26 15,18 23,17 25,10 33,11 37,5 44,8"
                  />
                  <circle cx="50" cy="50" r="35" fill="none" stroke="#6E4B0A" strokeWidth="1.2" strokeDasharray="2 1.5" />
                  <circle cx="50" cy="50" r="26" fill="none" stroke="#6E4B0A" strokeWidth="0.9" />
                  <path
                    d="M44 34 L48 38 L56 30"
                    fill="none"
                    stroke="#4B3104"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <text x="50" y="49" textAnchor="middle" fill="#3D2602" fontSize="8" fontWeight="900" fontFamily="serif">
                    VERIFIED
                  </text>
                  <text x="50" y="58" textAnchor="middle" fill="#3D2602" fontSize="7.5" fontWeight="800" fontFamily="serif">
                    TRAINING
                  </text>
                  <text x="50" y="70" textAnchor="middle" fill="#5A3A05" fontSize="5.2" fontWeight="700" fontFamily="sans-serif">
                    ESSOR QUALITY
                  </text>
                </svg>
              </div>

              {/* Right: Signature (the real one for its owner, a drawn flourish otherwise) */}
              <div className="flex flex-col items-center text-center">
                {hasDrawnSignature(signatoryName) ? (
                  <img src={signatureImageUrl} alt={`Signature of ${signatoryName}`} className="ecs-cert-sig-img" draggable={false} />
                ) : (
                <svg
                  viewBox="0 0 180 42"
                  className="ecs-cert-sig-svg"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M16 30C12 18 26 6 33 14C37 18 24 29 22 33C29 28 38 19 46 21C50 22 46 29 53 26C59 23 64 16 70 19C73 21 69 27 77 25C88 22 98 11 104 9C109 7 99 27 104 28C110 29 116 20 123 21C128 22 125 27 132 25C138 23 145 19 152 22C157 24 162 21 167 19"
                    stroke="#163F7A"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                )}
                <div className="w-[24cqw] border-t border-neutral-500/75 pt-[0.55cqw]">
                  <p className="ecs-cert-sig-name">{signatoryName}</p>
                  <p className="ecs-cert-sig-role">{signatoryRole}</p>
                  <p className="ecs-cert-sig-org">ESSOR COMPLIANCE SOLUTIONS</p>
                </div>
              </div>
            </div>

            <p className="ecs-cert-footer">
              ESSOR Compliance Solutions | Doon IT Park, Sahastradhara Road, Dehradun, Uttarakhand, India
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
