import type { AuditStandard } from './standardsData';

/**
 * Search titles and descriptions for every public page. Used in the browser (App.tsx sets them
 * when the page changes) and at build time (vite.config.ts writes a ready-made HTML file per
 * page, so search engines and link previews see the right title and text without running JS).
 */
export const SITE_URL = 'https://www.essorcompliance.com';

export type PageSeo = { title: string; description: string; keywords?: string };

export const INDIA_SEO: Record<string, PageSeo> = {
  '/': {
    title: 'Food Safety Audit & Compliance Consultants in India | ESSOR',
    description: 'Food safety audit and compliance consultants in India. Get FSSC 22000, ISO 22000, BRCGS, HACCP, GMP and FSSAI gap assessments, internal audits, audit readiness and training.',
    keywords: 'food safety audit India, food safety consultant India, food safety audit services, food safety gap assessment, internal food safety audit, supplier audit food industry, FSSC 22000 audit readiness, ISO 22000 audit consultant, BRCGS audit preparation, FSSAI consultant'
  },
  '/services': {
    title: 'Food Safety Audit Services in India | Gap, Internal & Supplier Audits | ESSOR',
    description: 'Food safety audit services in India for gap audits, internal audits, supplier audits and certification readiness. Expert FSSAI, HACCP, ISO 22000, FSSC 22000 and BRCGS support.',
    keywords: 'food safety audit services India, gap audit food factory, internal food safety audit, supplier audit food industry, FSSC 22000 consulting India, ISO 22000 audit support, HACCP plan validation, GMP inspection food plant'
  },
  '/training': {
    title: 'Food Safety Academy & FoSTaC Certification Courses in India | ESSOR',
    description: 'Job-oriented food safety certification courses for industry professionals, plant supervisors, and students. FoSTaC, HACCP, GMP, and ISO 22000 training.',
    keywords: 'food safety training India, FoSTaC course, HACCP training certification, ISO 22000 lead auditor training, student food hygiene course'
  },
  '/our-process': {
    title: '4-Phase Food Safety Audit Readiness Methodology | ESSOR India',
    description: 'Explore ESSOR’s proven 4-phase audit readiness roadmap: Diagnostic Gap Assessment, Documentation Overhaul, Shopfloor Mock Audits, and CB Certification Support.',
    keywords: 'audit readiness roadmap, food safety gap assessment, mock audit food plant, CAPA closure food safety'
  },
  '/digital-compliance': {
    title: 'Digital Food Safety Tools & Digital Compliance System | ESSOR',
    description: 'Cloud-based food safety management, digital CAPA tracking, hygiene audit checklists, and real-time compliance monitoring for food manufacturing facilities.',
    keywords: 'digital food safety software, digital CAPA tracker, food compliance system India, digital hygiene checklist'
  },
  '/verify-certificate': {
    title: 'Verify Food Safety Training Certificate Online | ESSOR India',
    description: 'Verify official ESSOR food safety training certificates issued to industry professionals, QA personnel, and students across India with instant verification.',
    keywords: 'verify food safety certificate, ESSOR certificate verification, FoSTaC certificate check India'
  },
  '/about': {
    title: 'About ESSOR Compliance Solutions | Expert Food Safety Auditors in India',
    description: 'Learn about ESSOR Compliance Solutions, our veteran food safety lead auditors, factory-floor philosophy, and track record across hundreds of food facilities.',
    keywords: 'about ESSOR compliance, food safety consulting team India, lead food auditors India, food safety specialists'
  },
  '/contact': {
    title: 'Contact Food Safety Lead Auditors & Consultants | ESSOR India',
    description: 'Connect with ESSOR Compliance Solutions for immediate gap assessments, on-site audit readiness, and customized corporate food safety training across India.',
    keywords: 'contact food safety consultant India, book food safety audit, food safety consultant near me India'
  },
  '/legal': {
    title: 'Legal, Privacy Policy & Terms of Service | ESSOR Compliance Solutions',
    description: 'Read the official privacy policy, data protection standards, terms of service, and consulting disclosures for ESSOR Compliance Solutions India.',
    keywords: 'ESSOR privacy policy, terms of service food consulting'
  },
  '/standards': {
    title: 'Food Safety Audit Standards & Certification Directory India | ESSOR',
    description: 'Explore all 17 supported food safety audit schemes: FSSC 22000, ISO 22000, BRCGS, HACCP, GMP, SQF, FSSAI, EIA / EIC, Halal, Kosher, and US FDA FSMA with full audit roadmaps.',
    keywords: 'food safety audit standards, FSSC 22000 India, ISO 22000, BRCGS certification, EIA export certificate, EIC unit approval, GFSI benchmarked schemes India, food compliance certification'
  },
  '/search': {
    title: 'Search Certificates, Food Safety Standards & Guidance | ESSOR India',
    description: 'Search ESSOR training certificates, all 17 food safety audit schemes (FSSC 22000, ISO 22000, BRCGS, EIA, FSSAI), training courses, and food safety compliance guidance.',
    keywords: 'search ESSOR certificate, verify training certificate, EIA certificate search, FSSC 22000 India, food safety search'
  }
};

/** Title and description for one certification page (/standards/<slug>). */
export function standardSeo(std: AuditStandard): PageSeo {
  return {
    title: `${std.name} Certification & Audit Consulting India | ESSOR`,
    description: `${std.shortDescription} ESSOR provides complete gap assessment, HACCP/PRP documentation overhaul, and mock audit simulations for ${std.code} in India.`,
    keywords: `${std.code}, ${std.name}, food safety audit India, ${std.categoryLabel}, certification consultant India, ${std.targetIndustries.slice(0, 3).join(', ')}`
  };
}
