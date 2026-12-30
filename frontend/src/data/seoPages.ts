import type { AuditStandard } from './standardsData';
import type { TrainingCourse } from '../types';
import type { Guide } from './guides';
import type { ServiceArea } from './locations';

/**
 * Search titles and descriptions for every public page. Used in the browser (App.tsx sets them
 * when the page changes) and at build time (vite.config.ts writes a ready-made HTML file per
 * page, so search engines and link previews see the right title and text without running JS).
 */
export const SITE_URL = 'https://www.essorcompliance.com';

export type PageSeo = { title: string; description: string; keywords?: string };

export const INDIA_SEO: Record<string, PageSeo> = {
  '/': {
    title: 'Food Safety Consultants in India | FSSC 22000, ISO 22000, BRCGS, HACCP | ESSOR',
    description: 'Food safety consultants in India for FSSC 22000, ISO 22000, BRCGS, HACCP, GMP and FSSAI: gap assessments, documentation, internal and mock audits, certification support and training.',
    keywords: 'food safety consultant India, food safety consultancy, FSSC 22000 consultant India, ISO 22000 consultant India, BRCGS consultant India, HACCP certification India, FSSAI consultant, food safety audit India, food safety training India, internal auditor training'
  },
  '/services': {
    title: 'Food Safety Audit & Certification Consulting Services in India | ESSOR',
    description: 'Food safety audit and certification consulting across India: gap audits, internal audits, supplier audits, mock audits, documentation and CAPA for FSSC 22000, ISO 22000, BRCGS, HACCP and FSSAI.',
    keywords: 'food safety audit services India, food safety certification consultant, gap audit food factory, internal food safety audit, supplier audit food industry, mock audit, FSSC 22000 consulting India, HACCP plan validation, GMP audit food plant'
  },
  '/training': {
    title: 'Food Safety Training Courses in India | HACCP, ISO 22000, FSSC 22000, BRCGS | ESSOR',
    description: 'Food safety training courses in India: HACCP Level 1–3, ISO 22000, FSSC 22000 and BRCGS internal auditor, GMP, allergen, FSSAI and more. Online and on-site, for professionals and students.',
    keywords: 'food safety training India, food safety course, HACCP training India, HACCP level 2 course, HACCP level 3 course, ISO 22000 internal auditor training, FSSC 22000 internal auditor course, BRCGS internal auditor training, food safety course for students, online food safety course India'
  },
  '/guides': {
    title: 'Food Safety Guides: FSSC 22000, HACCP, FSSAI & Audit Preparation | ESSOR',
    description: 'Free plain-language guides for food businesses in India: FSSC 22000 certification steps, the 7 HACCP principles, FSSAI licence types, choosing a certification and audit checklists.',
    keywords: 'food safety guide, FSSC 22000 process, HACCP principles, FSSAI licence types, food safety audit checklist, ISO 22000 vs FSSC 22000, food safety internal auditor'
  },
  '/food-safety-courses-for-students': {
    title: 'Food Safety Courses for Students in India | HACCP & Internal Auditor | ESSOR',
    description: 'Food safety, HACCP and internal auditor courses for food technology, microbiology, dairy and hotel management students in India. Online and on campus, with a verifiable certificate.',
    keywords: 'food safety course for students, HACCP course for students India, food technology courses certificate, internal auditor course for freshers, QA course food industry, food safety certification for students, online food safety course India, HACCP certification for freshers'
  },
  '/food-safety-gap-assessment': {
    title: 'Food Safety Gap Assessment Consultants | FSSC 22000, BRCGS, HACCP | ESSOR',
    description: 'FSSC 22000, ISO 22000, BRCGS, HACCP and FSSAI gap assessment and audit readiness in India: a clear gap report, prioritised action plan and support to pass your certification audit.',
    keywords: 'food safety gap assessment consultant, FSSC 22000 gap assessment, ISO 22000 gap assessment, BRCGS gap assessment, HACCP gap analysis services, HACCP gap assessment, food safety audit preparation services, ISO 22000 audit readiness assessment, pre-assessment audit'
  },
  '/areas-we-serve': {
    title: 'Food Safety Consultants Across India: Delhi, Mumbai, Bengaluru & More | ESSOR',
    description: 'ESSOR food safety consultants serve Delhi, Gurugram, Noida, Chandigarh, Mumbai, Pune, Bengaluru, Hyderabad, Chennai, Ahmedabad, Kolkata, Lucknow, Jaipur, Indore, Dehradun, Haridwar and more.',
    keywords: 'food safety consultant near me, food safety consultant Delhi, food safety consultant Gurugram, food safety consultant Mumbai, food safety consultant Bengaluru, food safety consultant Hyderabad, food safety consultant Chennai, food safety consultant Chandigarh, FSSC 22000 consultant India'
  },
  '/our-process': {
    title: 'How We Get You Certified: Food Safety Audit Readiness Process | ESSOR',
    description: 'ESSOR’s step-by-step route to food safety certification in India: gap assessment, documentation, training, internal and mock audits, and support through the certification audit.',
    keywords: 'audit readiness process, food safety gap assessment, mock audit food plant, CAPA closure food safety, certification roadmap'
  },
  '/digital-compliance': {
    title: 'Food Safety CAPA Software & Digital Compliance Tools | ESSOR',
    description: 'Digital food safety compliance for food manufacturers in India: CAPA tracking, hygiene audit checklists, records, traceability and recall readiness, and compliance monitoring.',
    keywords: 'CAPA software food, food safety software India, digital CAPA tracker, product recall management, food compliance system India, digital hygiene checklist, food safety records software'
  },
  '/verify-certificate': {
    title: 'Verify an ESSOR Training Certificate Online | ESSOR India',
    description: 'Check that an ESSOR food safety training certificate is genuine. Enter the certificate number or scan the QR code on the certificate.',
    keywords: 'verify food safety certificate, ESSOR certificate verification, training certificate check'
  },
  '/about': {
    title: 'About ESSOR Compliance Solutions | Food Safety Consultants in India',
    description: 'ESSOR Compliance Solutions is a food safety consulting and training company helping food businesses across India prepare for certification, pass audits and train their teams.',
    keywords: 'about ESSOR compliance, food safety consulting company India, food safety auditors India, food safety specialists'
  },
  '/team': {
    title: 'Our Food Safety Consultants & Trainers | ESSOR Compliance Solutions',
    description: 'Meet the ESSOR team of food safety consultants, auditors and trainers who help food businesses across India get certified and stay audit-ready.',
    keywords: 'food safety consultants team, food safety auditors India, food safety trainers India, ESSOR team'
  },
  '/contact': {
    title: 'Contact a Food Safety Consultant in India | ESSOR Compliance Solutions',
    description: 'Talk to ESSOR about a gap assessment, certification support, internal audits or food safety training, anywhere in India. Call, WhatsApp or email us.',
    keywords: 'contact food safety consultant India, book food safety audit, food safety consultant near me, FSSC 22000 consultant contact'
  },
  '/legal': {
    title: 'Legal, Privacy Policy & Terms of Service | ESSOR Compliance Solutions',
    description: 'Privacy policy, data protection, terms of service and consulting disclosures for ESSOR Compliance Solutions, India.',
    keywords: 'ESSOR privacy policy, terms of service food consulting'
  },
  '/standards': {
    title: 'Food Safety Certifications We Support in India | FSSC 22000, BRCGS, ISO 22000 | ESSOR',
    description: 'Every food safety certification ESSOR supports in India: FSSC 22000, ISO 22000, BRCGS, HACCP, GMP, SQF, FSSAI, EIA / EIC export, Halal, Kosher and US FDA FSMA, with requirements and steps.',
    keywords: 'food safety certification India, FSSC 22000 India, ISO 22000 certification, BRCGS certification India, HACCP certification, EIA export approval, EIC unit approval, GFSI schemes India, Halal certification consultant, US FDA FSMA consultant'
  },
  '/search': {
    title: 'Search Food Safety Standards, Courses & Guidance | ESSOR India',
    description: 'Search ESSOR food safety certifications (FSSC 22000, ISO 22000, BRCGS, EIA, FSSAI), training courses and compliance guidance.',
    keywords: 'food safety search, FSSC 22000 India, food safety courses, food safety standards'
  }
};

/** Cuts text to a search-snippet length at a word boundary. */
export function snippet(text: string, max = 158): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,.;:–-]+$/, '')}…`;
}

/** Title and description for one certification page (/standards/<slug>). */
export function standardSeo(std: AuditStandard): PageSeo {
  const c = std.code;
  return {
    title: `${c} Consultants in India | Gap Assessment, Audit & Certification | ESSOR`,
    description: snippet(`${c} consultants and audit experts across India: gap assessment, documentation, internal and mock audits, certification audit support and training. ${std.shortDescription}`),
    keywords: [
      `${c} certification India`,
      `${c} consultant India`,
      `${c} consultants`,
      `${c} audit consultants`,
      `${c} gap assessment`,
      `${c} compliance consultant`,
      `${c} certification process`,
      `${c} requirements`,
      `${c} audit`,
      `${c} training`,
      std.name,
      std.categoryLabel,
      ...std.targetIndustries.slice(0, 3),
    ].join(', ')
  };
}

/** A course title without marketing prefixes, for headings and search titles. */
export const courseDisplayTitle = (course: Pick<TrainingCourse, 'title'>) =>
  course.title.replace(/^Industry-Oriented\s+/i, '').replace(/\s+/g, ' ').trim();

/** "Online & On-site", "Online" or "On-site", from how the course is run. */
export function courseModeLabel(course: Pick<TrainingCourse, 'deliveryModes'>): string {
  const modes = course.deliveryModes || [];
  const online = modes.includes('Virtual');
  const onsite = modes.some((m) => m !== 'Virtual');
  if (online && onsite) return 'Online & On-site';
  return online ? 'Online' : 'On-site';
}

/** "HACCP Level 3 Training Course in India | Online & On-site | ESSOR", shortened to fit search results. */
function courseTitle(name: string, mode: string): string {
  const base = `${name}${/\btraining$/i.test(name) ? ' Course' : ' Training Course'} in India`;
  const full = `${base} | ${mode} | ESSOR`;
  if (full.length <= 70) return full;
  return `${base} | ESSOR`.length <= 70 ? `${base} | ESSOR` : `${name} Course | ESSOR`;
}

/** Title and description for one course page (/training/<slug>). */
export function courseSeo(course: TrainingCourse): PageSeo {
  const name = courseDisplayTitle(course);
  const duration = course.duration ? ` ${course.duration}.` : '';
  return {
    title: courseTitle(name, courseModeLabel(course)),
    description: snippet(`${name} in India with ESSOR.${duration} ${course.summary} Certificate on completion.`),
    keywords: [
      `${name} course`,
      `${name} India`,
      `${name} online`,
      `${name} certificate`,
      course.category,
      ...course.keyTopics.slice(0, 4),
      'food safety training India',
    ].join(', ')
  };
}

/** Title and description for one guide (/guides/<slug>). */
export function guideSeo(guide: Guide): PageSeo {
  return { title: `${guide.seoTitle} | ESSOR`, description: guide.description, keywords: guide.keywords };
}

/** Title and description for one area page (/food-safety-consultant/<slug>). */
export function areaSeo(area: ServiceArea): PageSeo {
  const n = area.name;
  const titleName = area.titleName || n;
  const alt = area.altNames?.[0];
  const title = area.seoTitle || `Food Safety Consultant in ${titleName} | FSSC 22000, BRCGS, HACCP | ESSOR`;
  return {
    title: title.length <= 72 ? title : `Food Safety Consultant in ${titleName} | ESSOR`,
    description: snippet(
      `Food safety consultants in ${n}${alt && area.kind === 'City' ? ` (${alt})` : ''}, ${area.state === n ? 'India' : area.state}: FSSC 22000, BRCGS, ISO 22000, HACCP and FSSAI certification support, audits and training, on site and online.`
    ),
    keywords: [
      `food safety consultant ${n}`,
      `FSSC 22000 consultant ${n}`,
      `BRCGS consultant ${n}`,
      `HACCP certification ${n}`,
      `ISO 22000 certification ${n}`,
      `FSSAI consultant ${n}`,
      `food safety training ${n}`,
      ...(area.altNames || []).map((a) => `food safety consultant ${a}`),
      ...(area.extraKeywords || []),
    ].join(', '),
  };
}
