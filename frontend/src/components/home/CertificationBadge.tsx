import React from 'react';

interface CertificationBadgeProps {
  badgeType: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const CertificationBadge: React.FC<CertificationBadgeProps> = ({
  badgeType,
  size = 'md',
  className = ''
}) => {
  const sizeMap = {
    sm: 'w-11 h-11',
    md: 'w-16 h-16',
    lg: 'w-20 h-20',
    xl: 'w-24 h-24'
  };

  const dimClass = sizeMap[size] || sizeMap.md;

  switch (badgeType) {
    /* 1. FSSC 22000 — Signature teal/forest radiating vortex emblem + bold wordmark */
    case 'fssc':
      return (
        <div className={`relative flex items-center justify-center shrink-0 ${dimClass} ${className}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="4" width="92" height="92" rx="20" fill="#FFFFFF" stroke="#006B54" strokeWidth="2.5" />
            {/* FSSC radiating arc mark */}
            <g transform="translate(50,33)">
              <circle cx="0" cy="0" r="17" fill="#E6F4F1" />
              <path d="M-12 -4 C-8 -13, 6 -15, 13 -6" stroke="#006B54" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M-14 3 C-5 -6, 9 -6, 15 4" stroke="#16A34A" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M-10 10 C-2 3, 8 4, 12 11" stroke="#0F766E" strokeWidth="2.8" strokeLinecap="round" />
              <circle cx="0" cy="0" r="3" fill="#006B54" />
            </g>
            <text x="50" y="64" textAnchor="middle" fill="#004D3D" fontSize="13.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.4">FSSC</text>
            <text x="50" y="74.5" textAnchor="middle" fill="#0F766E" fontSize="8.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.5">22000</text>
            <rect x="14" y="80" width="72" height="12" rx="3" fill="#006B54" />
            <text x="50" y="88.5" textAnchor="middle" fill="#FFFFFF" fontSize="6.4" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.6">V6 / V7 · GFSI</text>
          </svg>
        </div>
      );

    /* 2. ISO 22000 — Official ISO crimson square & meridian globe motif */
    case 'iso22000':
      return (
        <div className={`relative flex items-center justify-center shrink-0 ${dimClass} ${className}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="4" width="92" height="92" rx="20" fill="#FFFFFF" stroke="#D4002A" strokeWidth="2.5" />
            {/* Classic ISO Globe + Crimson Square */}
            <circle cx="50" cy="34" r="19" stroke="#012B53" strokeWidth="1.6" fill="#F8FAFC" />
            <ellipse cx="50" cy="34" rx="9" ry="19" stroke="#012B53" strokeWidth="1.3" />
            <line x1="31" y1="34" x2="69" y2="34" stroke="#012B53" strokeWidth="1.3" />
            <path d="M34 25 Q50 29 66 25" stroke="#012B53" strokeWidth="1.1" />
            <path d="M34 43 Q50 39 66 43" stroke="#012B53" strokeWidth="1.1" />
            <rect x="33" y="26" width="34" height="16" rx="2.5" fill="#D4002A" />
            <text x="50" y="38.5" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="1.2">ISO</text>
            <text x="50" y="66.5" textAnchor="middle" fill="#012B53" fontSize="12.5" fontWeight="900" fontFamily="system-ui, sans-serif">22000</text>
            <text x="50" y="75.5" textAnchor="middle" fill="#334155" fontSize="6.3" fontWeight="800" fontFamily="system-ui, sans-serif">2018 + AMD 1:2024</text>
            <rect x="14" y="80" width="72" height="12" rx="3" fill="#012B53" />
            <text x="50" y="88.5" textAnchor="middle" fill="#FFFFFF" fontSize="6.2" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.5">FOOD SAFETY MS</text>
          </svg>
        </div>
      );

    /* 3. BRCGS — Official deep navy & bright teal/emerald wing emblem */
    case 'brcgs':
      return (
        <div className={`relative flex items-center justify-center shrink-0 ${dimClass} ${className}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="4" width="92" height="92" rx="20" fill="#FFFFFF" stroke="#003057" strokeWidth="2.5" />
            {/* BRCGS ribbon & crest */}
            <path d="M22 25 L50 16 L78 25 L68 38 L50 32 L32 38 Z" fill="#00A88F" />
            <path d="M28 36 L50 28 L72 36 L64 46 L50 41 L36 46 Z" fill="#003057" />
            <text x="50" y="63.5" textAnchor="middle" fill="#003057" fontSize="15" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.8">BRCGS</text>
            <text x="50" y="74" textAnchor="middle" fill="#008571" fontSize="7.4" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.6">FOOD SAFETY</text>
            <rect x="14" y="80" width="72" height="12" rx="3" fill="#003057" />
            <text x="50" y="88.5" textAnchor="middle" fill="#A7F3D0" fontSize="6.4" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.6">ISSUE 9 · GFSI</text>
          </svg>
        </div>
      );

    /* 4. HACCP — Codex Alimentarius royal blue & gold seal */
    case 'haccp':
      return (
        <div className={`relative flex items-center justify-center shrink-0 ${dimClass} ${className}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="4" width="92" height="92" rx="20" fill="#FFFFFF" stroke="#004B87" strokeWidth="2.5" />
            {/* 7-Principle Shield */}
            <path d="M50 13 L73 21 V40 C73 53 50 61 50 61 C50 61 27 53 27 40 V21 L50 13 Z" fill="#004B87" />
            <path d="M50 17 L69 23.5 V39.5 C69 49.5 50 56.5 50 56.5 C50 56.5 31 49.5 31 39.5 V23.5 L50 17 Z" fill="#0369A1" stroke="#FBBF24" strokeWidth="1.2" />
            <circle cx="50" cy="34" r="10" fill="#F59E0B" />
            <path d="M44.5 34 L48.5 38 L56 30" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <text x="50" y="73.5" textAnchor="middle" fill="#004B87" fontSize="13.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.8">HACCP</text>
            <rect x="13" y="80" width="74" height="12" rx="3" fill="#B45309" />
            <text x="50" y="88.5" textAnchor="middle" fill="#FFFFFF" fontSize="6" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.5">CODEX REV. 2023</text>
          </svg>
        </div>
      );

    /* 5. GMP / GHP — Industrial hygiene laurel & check seal */
    case 'gmp':
      return (
        <div className={`relative flex items-center justify-center shrink-0 ${dimClass} ${className}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="4" width="92" height="92" rx="20" fill="#FFFFFF" stroke="#047857" strokeWidth="2.5" />
            <circle cx="50" cy="37" r="22" fill="#ECFDF5" stroke="#059669" strokeWidth="2" />
            <circle cx="50" cy="37" r="17.5" stroke="#10B981" strokeWidth="1" strokeDasharray="3 2" />
            <path d="M41 37.5 L47 43.5 L60 30.5" stroke="#047857" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <text x="50" y="72.5" textAnchor="middle" fill="#064E3B" fontSize="13" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.6">GMP / GHP</text>
            <rect x="13" y="80" width="74" height="12" rx="3" fill="#047857" />
            <text x="50" y="88.5" textAnchor="middle" fill="#FFFFFF" fontSize="6" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.5">HYGIENE PRACTICE</text>
          </svg>
        </div>
      );

    /* 6. SQF — Official SQF blue & bright green curved checkmark badge */
    case 'sqf':
      return (
        <div className={`relative flex items-center justify-center shrink-0 ${dimClass} ${className}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="4" width="92" height="92" rx="20" fill="#FFFFFF" stroke="#003B71" strokeWidth="2.5" />
            {/* SQF swoop shield */}
            <circle cx="50" cy="35" r="21" fill="#003B71" />
            <path d="M35 35 C41 44, 46 47, 50 47 C56 47, 67 27, 73 21" stroke="#6CB33F" strokeWidth="5.5" strokeLinecap="round" />
            <text x="50" y="70" textAnchor="middle" fill="#003B71" fontSize="15.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="1">SQF</text>
            <text x="50" y="77.5" textAnchor="middle" fill="#4D7C0F" fontSize="6.2" fontWeight="800" fontFamily="system-ui, sans-serif">SAFE QUALITY FOOD</text>
            <rect x="13" y="81" width="74" height="11.5" rx="3" fill="#6CB33F" />
            <text x="50" y="89" textAnchor="middle" fill="#052E16" fontSize="6.2" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.5">ED. 9 / ED. 10 · GFSI</text>
          </svg>
        </div>
      );

    /* 7. US FDA FSMA — Official FDA clean blue monogram wordmark */
    case 'usfda':
      return (
        <div className={`relative flex items-center justify-center shrink-0 ${dimClass} ${className}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="4" width="92" height="92" rx="20" fill="#FFFFFF" stroke="#005EA2" strokeWidth="2.5" />
            <rect x="14" y="14" width="72" height="32" rx="6" fill="#005EA2" />
            <text x="50" y="37" textAnchor="middle" fill="#FFFFFF" fontSize="21" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="2">FDA</text>
            <text x="50" y="59" textAnchor="middle" fill="#0F172A" fontSize="11.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.8">FSMA</text>
            <text x="50" y="70" textAnchor="middle" fill="#B91C1C" fontSize="7.4" fontWeight="900" fontFamily="system-ui, sans-serif">PCQI · HARPC · FSVP</text>
            <rect x="14" y="79" width="72" height="12.5" rx="3" fill="#B91C1C" />
            <text x="50" y="88" textAnchor="middle" fill="#FFFFFF" fontSize="6.4" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.6">21 CFR PART 117</text>
          </svg>
        </div>
      );

    /* 8. HALAL — Islamic emerald & gold octagonal star seal */
    case 'halal':
      return (
        <div className={`relative flex items-center justify-center shrink-0 ${dimClass} ${className}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="4" width="92" height="92" rx="20" fill="#FFFFFF" stroke="#006B3C" strokeWidth="2.5" />
            <circle cx="50" cy="39" r="24" fill="#006B3C" stroke="#C59B27" strokeWidth="2.2" />
            <circle cx="50" cy="39" r="20" stroke="#FDE047" strokeWidth="0.9" strokeDasharray="2 2" />
            <text x="50" y="41" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="900" fontFamily="serif">حلال</text>
            <text x="50" y="53" textAnchor="middle" fill="#FEF08A" fontSize="7.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="1">HALAL</text>
            <text x="50" y="74.5" textAnchor="middle" fill="#064E3B" fontSize="8.2" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.6">GSO · JAKIM · MUI</text>
            <rect x="14" y="80" width="72" height="12" rx="3" fill="#006B3C" />
            <text x="50" y="88.5" textAnchor="middle" fill="#FEF08A" fontSize="6.2" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.6">CERTIFIED AUDIT</text>
          </svg>
        </div>
      );

    /* 9. KOSHER — Classic Circle-U / Kashrut navy double-ring emblem */
    case 'kosher':
      return (
        <div className={`relative flex items-center justify-center shrink-0 ${dimClass} ${className}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="4" width="92" height="92" rx="20" fill="#FFFFFF" stroke="#003366" strokeWidth="2.5" />
            <circle cx="50" cy="36" r="21" fill="#F8FAFC" stroke="#003366" strokeWidth="3.2" />
            <text x="50" y="44" textAnchor="middle" fill="#003366" fontSize="22" fontWeight="900" fontFamily="Georgia, serif">U</text>
            <text x="50" y="69" textAnchor="middle" fill="#003366" fontSize="11.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.9">KOSHER</text>
            <text x="50" y="77" textAnchor="middle" fill="#0284C7" fontSize="6.5" fontWeight="800" fontFamily="system-ui, sans-serif">PAREVE · DAIRY</text>
            <rect x="14" y="80.5" width="72" height="11.5" rx="3" fill="#003366" />
            <text x="50" y="88.5" textAnchor="middle" fill="#FFFFFF" fontSize="6" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.6">KASHRUT CERTIFIED</text>
          </svg>
        </div>
      );

    /* 10. FSSAI — Official India tri-color saffron & green wave swoosh + lowercase blue fssai */
    case 'fssai':
      return (
        <div className={`relative flex items-center justify-center shrink-0 ${dimClass} ${className}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="4" width="92" height="92" rx="20" fill="#FFFFFF" stroke="#F37021" strokeWidth="2.5" />
            {/* Iconic FSSAI Tri-Color Twin Swooshes */}
            <path d="M18 32 C34 17, 58 17, 82 28 C64 24, 42 25, 22 36 Z" fill="#F37021" />
            <path d="M22 37 C40 24, 62 24, 80 34 C62 30, 42 32, 26 40 Z" fill="#00843D" />
            {/* Bold FSSAI Wordmark */}
            <text x="50" y="61" textAnchor="middle" fill="#003B73" fontSize="22" fontWeight="900" fontStyle="italic" fontFamily="system-ui, sans-serif" letterSpacing="-0.5">fssai</text>
            <text x="50" y="73.5" textAnchor="middle" fill="#334155" fontSize="6.5" fontWeight="800" fontFamily="system-ui, sans-serif">FoSCoS · SCHEDULE 4</text>
            <rect x="13" y="79.5" width="74" height="12.5" rx="3" fill="#003B73" />
            <text x="50" y="88.5" textAnchor="middle" fill="#FFFFFF" fontSize="6" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.5">FoSTaC · HYGIENE</text>
          </svg>
        </div>
      );

    /* 11. EIA / EIC — Export Inspection Council / Agency (Government of India export seal) */
    case 'eia':
      return (
        <div className={`relative flex items-center justify-center shrink-0 ${dimClass} ${className}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="4" width="92" height="92" rx="20" fill="#FFFFFF" stroke="#002B5C" strokeWidth="2.5" />
            {/* Indian Tricolor Statutory Crest */}
            <rect x="16" y="13" width="68" height="4" rx="1.5" fill="#FF9933" />
            <rect x="16" y="17" width="68" height="4" fill="#F1F5F9" />
            <rect x="16" y="21" width="68" height="4" rx="1.5" fill="#138808" />
            {/* Official EIC/EIA Emblem Shield */}
            <circle cx="50" cy="44" r="16" fill="#002B5C" stroke="#38BDF8" strokeWidth="1.5" />
            <ellipse cx="50" cy="44" rx="7.5" ry="15.5" stroke="#7DD3FC" strokeWidth="0.9" opacity="0.75" />
            <line x1="34" y1="44" x2="66" y2="44" stroke="#7DD3FC" strokeWidth="0.9" opacity="0.75" />
            <text x="50" y="48" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.8">EIA</text>
            <text x="50" y="72.5" textAnchor="middle" fill="#002B5C" fontSize="9" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.5">EIC INDIA</text>
            <rect x="13" y="79" width="74" height="12.5" rx="3" fill="#0369A1" />
            <text x="50" y="88" textAnchor="middle" fill="#FFFFFF" fontSize="5.8" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.4">EXPORT HEALTH CERT</text>
          </svg>
        </div>
      );

    /* 12. ISO 9001 — ISO crimson square + Royal Blue QMS badge */
    case 'iso9001':
      return (
        <div className={`relative flex items-center justify-center shrink-0 ${dimClass} ${className}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="4" width="92" height="92" rx="20" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2.5" />
            <circle cx="50" cy="34" r="19" stroke="#1D4ED8" strokeWidth="1.6" fill="#EFF6FF" />
            <ellipse cx="50" cy="34" rx="9" ry="19" stroke="#1D4ED8" strokeWidth="1.2" />
            <line x1="31" y1="34" x2="69" y2="34" stroke="#1D4ED8" strokeWidth="1.2" />
            <rect x="33" y="26" width="34" height="16" rx="2.5" fill="#D4002A" />
            <text x="50" y="38.5" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="1.2">ISO</text>
            <text x="50" y="66.5" textAnchor="middle" fill="#1E3A8A" fontSize="12.5" fontWeight="900" fontFamily="system-ui, sans-serif">9001</text>
            <text x="50" y="75.5" textAnchor="middle" fill="#334155" fontSize="6.3" fontWeight="800" fontFamily="system-ui, sans-serif">2015 + AMD 1:2024</text>
            <rect x="14" y="80" width="72" height="12" rx="3" fill="#1D4ED8" />
            <text x="50" y="88.5" textAnchor="middle" fill="#FFFFFF" fontSize="6.2" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.5">QUALITY MGMT</text>
          </svg>
        </div>
      );

    /* 13. USDA ORGANIC & NPOP — Official split white/green/brown organic circle seal */
    case 'organic':
      return (
        <div className={`relative flex items-center justify-center shrink-0 ${dimClass} ${className}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="4" width="92" height="92" rx="20" fill="#FFFFFF" stroke="#2E7D32" strokeWidth="2.5" />
            {/* Classic USDA Organic Split Circle */}
            <circle cx="50" cy="40" r="24" fill="#FFFFFF" stroke="#5D4037" strokeWidth="3" />
            <path d="M26 40 A24 24 0 0 0 74 40 Z" fill="#2E7D32" />
            {/* White terraced furrow arcs */}
            <path d="M31 46 Q50 38 69 46" stroke="#FFFFFF" strokeWidth="2" fill="none" />
            <path d="M35 52 Q50 45 65 52" stroke="#FFFFFF" strokeWidth="2" fill="none" />
            <path d="M40 58 Q50 53 60 58" stroke="#FFFFFF" strokeWidth="2" fill="none" />
            <text x="50" y="34" textAnchor="middle" fill="#5D4037" fontSize="11.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.6">USDA</text>
            <text x="50" y="74.5" textAnchor="middle" fill="#1B5E20" fontSize="9" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.6">ORGANIC</text>
            <rect x="14" y="80" width="72" height="12" rx="3" fill="#2E7D32" />
            <text x="50" y="88.5" textAnchor="middle" fill="#FFFFFF" fontSize="6" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.5">NOP SOE · NPOP</text>
          </svg>
        </div>
      );

    /* 14. IFS FOOD — Official crimson red IFS slanted block + deep blue Food */
    case 'ifs':
      return (
        <div className={`relative flex items-center justify-center shrink-0 ${dimClass} ${className}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="4" width="92" height="92" rx="20" fill="#FFFFFF" stroke="#E30613" strokeWidth="2.5" />
            {/* Signature Red IFS Block */}
            <polygon points="24,18 79,18 73,46 18,46" fill="#E30613" />
            <text x="48.5" y="39" textAnchor="middle" fill="#FFFFFF" fontSize="21" fontWeight="900" fontStyle="italic" fontFamily="system-ui, sans-serif" letterSpacing="1.5">IFS</text>
            <text x="50" y="62.5" textAnchor="middle" fill="#002855" fontSize="13.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.6">Food</text>
            <text x="50" y="73.5" textAnchor="middle" fill="#475569" fontSize="6.5" fontWeight="800" fontFamily="system-ui, sans-serif">V8 · DOCTRINE V5</text>
            <rect x="14" y="79.5" width="72" height="12.5" rx="3" fill="#002855" />
            <text x="50" y="88.5" textAnchor="middle" fill="#FFFFFF" fontSize="6.2" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.5">HIGHER LEVEL · GFSI</text>
          </svg>
        </div>
      );

    /* 15. ISO 14001 — ISO crimson + emerald green leaf & globe */
    case 'iso14001':
      return (
        <div className={`relative flex items-center justify-center shrink-0 ${dimClass} ${className}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="4" width="92" height="92" rx="20" fill="#FFFFFF" stroke="#059669" strokeWidth="2.5" />
            <circle cx="50" cy="34" r="19" stroke="#059669" strokeWidth="1.6" fill="#ECFDF5" />
            <ellipse cx="50" cy="34" rx="9" ry="19" stroke="#059669" strokeWidth="1.2" />
            <line x1="31" y1="34" x2="69" y2="34" stroke="#059669" strokeWidth="1.2" />
            <rect x="33" y="26" width="34" height="16" rx="2.5" fill="#D4002A" />
            <text x="50" y="38.5" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="1.2">ISO</text>
            <text x="50" y="66.5" textAnchor="middle" fill="#065F46" fontSize="12.5" fontWeight="900" fontFamily="system-ui, sans-serif">14001</text>
            <text x="50" y="75.5" textAnchor="middle" fill="#334155" fontSize="6.3" fontWeight="800" fontFamily="system-ui, sans-serif">2015 + AMD 1:2024</text>
            <rect x="14" y="80" width="72" height="12" rx="3" fill="#059669" />
            <text x="50" y="88.5" textAnchor="middle" fill="#FFFFFF" fontSize="6" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.5">ENVIRONMENTAL</text>
          </svg>
        </div>
      );

    /* 16. ISO 45001 — ISO crimson + industrial OH&S safety cross & globe */
    case 'iso45001':
      return (
        <div className={`relative flex items-center justify-center shrink-0 ${dimClass} ${className}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="4" width="92" height="92" rx="20" fill="#FFFFFF" stroke="#DC2626" strokeWidth="2.5" />
            <circle cx="50" cy="34" r="19" stroke="#DC2626" strokeWidth="1.6" fill="#FEF2F2" />
            <ellipse cx="50" cy="34" rx="9" ry="19" stroke="#DC2626" strokeWidth="1.2" />
            <line x1="31" y1="34" x2="69" y2="34" stroke="#DC2626" strokeWidth="1.2" />
            <rect x="33" y="26" width="34" height="16" rx="2.5" fill="#D4002A" />
            <text x="50" y="38.5" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="1.2">ISO</text>
            <text x="50" y="66.5" textAnchor="middle" fill="#7F1D1D" fontSize="12.5" fontWeight="900" fontFamily="system-ui, sans-serif">45001</text>
            <text x="50" y="75.5" textAnchor="middle" fill="#334155" fontSize="6.3" fontWeight="800" fontFamily="system-ui, sans-serif">2018 + AMD 1:2024</text>
            <rect x="14" y="80" width="72" height="12" rx="3" fill="#DC2626" />
            <text x="50" y="88.5" textAnchor="middle" fill="#FFFFFF" fontSize="6.2" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.5">OH&amp;S SAFETY</text>
          </svg>
        </div>
      );

    /* 17. NON-GMO PROJECT VERIFIED — Classic butterfly + green leaf & check emblem */
    case 'nongmo':
      return (
        <div className={`relative flex items-center justify-center shrink-0 ${dimClass} ${className}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="4" width="92" height="92" rx="20" fill="#FFFFFF" stroke="#EA580C" strokeWidth="2.5" />
            {/* Orange Butterfly + Green Leaf Blade */}
            <path d="M50 32 C42 18, 28 20, 31 32 C34 40, 44 38, 50 35 Z" fill="#F97316" />
            <path d="M50 32 C58 18, 72 20, 69 32 C66 40, 56 38, 50 35 Z" fill="#FB923C" />
            <path d="M22 46 Q50 36 78 44 Q55 54 22 46 Z" fill="#16A34A" />
            <text x="50" y="65" textAnchor="middle" fill="#1E293B" fontSize="10.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.3">NON-GMO</text>
            <text x="50" y="74.5" textAnchor="middle" fill="#EA580C" fontSize="7.2" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.6">PROJECT</text>
            <rect x="14" y="80" width="72" height="12" rx="3" fill="#16A34A" />
            <text x="50" y="88.5" textAnchor="middle" fill="#FFFFFF" fontSize="6.4" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.8">VERIFIED</text>
          </svg>
        </div>
      );

    default:
      return (
        <div className={`relative flex items-center justify-center shrink-0 ${dimClass} ${className}`}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="4" width="92" height="92" rx="20" fill="#FFFFFF" stroke="#059669" strokeWidth="2.5" />
            <text x="50" y="48" textAnchor="middle" fill="#064E3B" fontSize="13" fontWeight="900" fontFamily="system-ui, sans-serif">CERT</text>
            <text x="50" y="60" textAnchor="middle" fill="#047857" fontSize="7.5" fontWeight="800" fontFamily="system-ui, sans-serif">AUDIT READY</text>
            <rect x="14" y="80" width="72" height="12" rx="3" fill="#059669" />
            <text x="50" y="88.5" textAnchor="middle" fill="#FFFFFF" fontSize="6.4" fontWeight="900" fontFamily="system-ui, sans-serif">COMPLIANT</text>
          </svg>
        </div>
      );
  }
};
