/**
 * Per-programme certificate wording. The PDF layout is shared; the title line,
 * narrative, description and seal change with the training programme so that a
 * HACCP Level 3 learner, an internal auditor and an awareness-course participant
 * each receive the certificate that matches what they actually completed.
 *
 * Wording rule: ESSOR certifies training it delivered and assessed. A certificate must never read
 * like an externally recognised qualification (no "qualified auditor", "competence assured",
 * "certificate of competence"), so employers and certified sites are not misled.
 */

export type CertificateTier = 'PARTICIPATION' | 'COMPLETION' | 'ACHIEVEMENT' | 'COMPETENCE';

export interface CertificateContent {
  tier: CertificateTier;
  /** Second title line under "CERTIFICATE". */
  subtitle: string;
  /** Sentence between learner name and course title. */
  narrative: string;
  /** Programme-specific description printed under the course title. */
  description: string;
  /** Short qualification label printed beside the certificate number. */
  levelLabel: string;
  /** Text around the gold seal (top arc / bottom arc). */
  sealTop: string;
  sealBottom: string;
  /** Accent colour (RGB) used for the course title and ornaments. */
  accent: [number, number, number];
  /** Course name as printed on the certificate (a formal name for some programmes). */
  displayTitle: string;
}

const GOLD: [number, number, number] = [166, 124, 46];
const DEEP_GOLD: [number, number, number] = [140, 98, 24];
const GREEN: [number, number, number] = [46, 107, 31];

const TIER_BASE: Record<CertificateTier, Omit<CertificateContent, 'description' | 'levelLabel' | 'displayTitle'>> = {
  PARTICIPATION: {
    tier: 'PARTICIPATION',
    subtitle: 'OF TRAINING & PARTICIPATION',
    narrative: 'has successfully completed the training program on',
    sealTop: 'VERIFIED TRAINING',
    sealBottom: 'QUALITY ASSURANCE',
    accent: GOLD
  },
  COMPLETION: {
    tier: 'COMPLETION',
    subtitle: 'OF TRAINING & COMPLETION',
    narrative: 'has successfully completed the professional training program on',
    sealTop: 'VERIFIED TRAINING',
    sealBottom: 'PROFESSIONAL SKILLS',
    accent: GOLD
  },
  ACHIEVEMENT: {
    tier: 'ACHIEVEMENT',
    subtitle: 'OF ACHIEVEMENT',
    narrative: 'has successfully completed and passed the assessment for',
    sealTop: 'VERIFIED TRAINING',
    sealBottom: 'ASSESSMENT COMPLETED',
    accent: DEEP_GOLD
  },
  COMPETENCE: {
    tier: 'COMPETENCE',
    subtitle: 'OF TRAINING AND ASSESSMENT',
    narrative: 'has completed the training and passed the assessment for',
    sealTop: 'INTERNAL AUDITOR',
    sealBottom: 'TRAINING COMPLETED',
    accent: GREEN
  }
};

interface ProgrammeRule {
  match: RegExp;
  tier: CertificateTier;
  levelLabel: string;
  description: string;
  /** Formal course name for the certificate, built from the booked course title. */
  formalTitle?: (courseTitle: string) => string;
}

/** "Issue 9" from a title such as "BRCGS: Issue 9 Internal Auditor Training" (Issue 9 if none given). */
const brcgsIssue = (title: string) => title.match(/issue\s*(\d+)/i)?.[1] || '9';

/** Order matters: the first rule whose pattern matches the course title wins. */
const PROGRAMME_RULES: ProgrammeRule[] = [
  {
    match: /haccp\s*level\s*3|level\s*iii/i,
    tier: 'ACHIEVEMENT',
    levelLabel: 'Advanced (Level 3)',
    description:
      'covering advanced hazard analysis, CCP validation and verification, HACCP plan design and team leadership, in line with Codex Alimentarius principles.'
  },
  {
    match: /haccp\s*level\s*2|level\s*ii\b/i,
    tier: 'ACHIEVEMENT',
    levelLabel: 'Intermediate (Level 2)',
    description:
      'covering the seven HACCP principles, hazard identification, critical control point monitoring and corrective actions in food operations.'
  },
  {
    match: /haccp\s*level\s*1|level\s*i\b/i,
    tier: 'PARTICIPATION',
    levelLabel: 'Foundation (Level 1)',
    description:
      'covering food safety hazards, HACCP awareness, personal hygiene and the food handler\'s role in a HACCP-based food safety system.'
  },
  {
    match: /internal\s*auditor.*fssc|fssc.*internal\s*auditor/i,
    tier: 'COMPETENCE',
    levelLabel: 'Internal Auditor Training',
    description:
      'covering the planning, conduct, reporting and follow-up of internal audits of an FSSC 22000 food safety management system, in line with ISO 19011 guidance.'
  },
  {
    match: /internal\s*auditor.*brc|brc.*internal\s*auditor/i,
    tier: 'COMPETENCE',
    levelLabel: 'Internal Auditor Training',
    formalTitle: (t) => `Internal Auditor Training – BRCGS Global Standard Food Safety Issue ${brcgsIssue(t)}`,
    description:
      'covering the planning, conduct and reporting of internal audits against the BRCGS Global Standard for Food Safety, including evidence review and CAPA follow-up.'
  },
  {
    match: /haccp.*internal\s*auditor|internal\s*auditor.*haccp/i,
    tier: 'COMPETENCE',
    levelLabel: 'Internal Auditor Training',
    description:
      'covering the auditing of HACCP plans, prerequisite programmes and CCP records, raising non-conformities and verifying corrective actions.'
  },
  {
    match: /iso\s*22000/i,
    tier: 'COMPETENCE',
    levelLabel: 'Awareness & Internal Auditor Training',
    description:
      'covering ISO 22000:2018 requirements and the competence to plan and conduct internal audits of a food safety management system per ISO 19011.'
  },
  {
    match: /internal\s*auditor/i,
    tier: 'COMPETENCE',
    levelLabel: 'Internal Auditor Training',
    description:
      'covering the planning, conduct, reporting and follow-up of internal audits of food safety management systems, in line with ISO 19011 guidance.'
  },
  {
    match: /root\s*cause|capa/i,
    tier: 'COMPLETION',
    levelLabel: 'Intermediate',
    description:
      'covering 5-Whys, fishbone analysis, failure mode thinking and effective corrective and preventive action to close audit non-conformities.'
  },
  {
    match: /traceab|recall/i,
    tier: 'COMPLETION',
    levelLabel: 'Intermediate',
    description:
      'covering one-up one-down traceability, mass balance exercises, mock recalls and product withdrawal procedures for food businesses.'
  },
  {
    match: /label|packag/i,
    tier: 'COMPLETION',
    levelLabel: 'Intermediate',
    description:
      'covering FSSAI labelling and display regulations, allergen and nutrition declarations, claims and food-contact packaging compliance.'
  },
  {
    match: /risk\s*assessment/i,
    tier: 'COMPLETION',
    levelLabel: 'Intermediate',
    description:
      'covering risk matrices, supplier and raw-material risk scoring, change-management risk evaluation and food safety risk registers.'
  },
  {
    match: /defen[cs]e|fraud|vaccp|taccp/i,
    tier: 'PARTICIPATION',
    levelLabel: 'Awareness',
    description:
      'covering TACCP and VACCP vulnerability assessment, food defense plans and food fraud mitigation as required by GFSI-benchmarked schemes.'
  },
  {
    match: /pest/i,
    tier: 'PARTICIPATION',
    levelLabel: 'Awareness',
    description:
      'covering integrated pest management, proofing, monitoring devices, trend analysis and contractor oversight in food premises.'
  },
  {
    match: /allergen/i,
    tier: 'PARTICIPATION',
    levelLabel: 'Awareness',
    description:
      'covering allergen identification, segregation, cleaning validation, cross-contact control and precautionary allergen labelling.'
  },
  {
    match: /fssai|laws?\b|regulat/i,
    tier: 'PARTICIPATION',
    levelLabel: 'Awareness',
    description:
      'covering the Food Safety and Standards Act 2006, FSSAI licensing and registration, Schedule 4 hygiene requirements and inspection readiness.'
  },
  {
    match: /gmp|ghp/i,
    tier: 'PARTICIPATION',
    levelLabel: 'Awareness',
    description:
      'demonstrating practical understanding of Good Manufacturing and Hygiene Practices, food safety controls and compliance requirements in the food industry.'
  },
  {
    match: /hygiene|fundamental/i,
    tier: 'PARTICIPATION',
    levelLabel: 'Foundation',
    description:
      'covering food safety hazards, personal hygiene, cross-contamination control, time and temperature control and sanitation basics.'
  }
];

const DEFAULT_DESCRIPTION =
  'demonstrating a thorough understanding of food safety systems, regulatory controls and industry compliance practices.';

export function getCertificateContent(courseTitle: string): CertificateContent {
  const title = courseTitle || '';
  const rule = PROGRAMME_RULES.find((candidate) => candidate.match.test(title));
  const tier = rule?.tier ?? 'PARTICIPATION';
  return {
    ...TIER_BASE[tier],
    levelLabel: rule?.levelLabel ?? 'Professional Training',
    description: rule?.description ?? DEFAULT_DESCRIPTION,
    displayTitle: rule?.formalTitle ? rule.formalTitle(title) : title
  };
}

/** "2 Days (16 Hours)" style label from the certificate's credit hours. */
export function formatCertificateDuration(durationHours: number): string {
  const hours = Number.isFinite(durationHours) && durationHours > 0 ? durationHours : 0;
  if (!hours) return 'Instructor-Led Training';
  if (hours <= 4) return `Half Day (${hours} Hours)`;
  const days = Math.round(hours / 8);
  if (days >= 1 && Math.abs(days * 8 - hours) <= 1) {
    return `${days} ${days === 1 ? 'Day' : 'Days'} (${hours} Hours)`;
  }
  return `${hours} Hours`;
}
