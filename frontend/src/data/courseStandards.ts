import { TrainingCourse } from '../types';
import { AUDIT_STANDARDS, AuditStandard } from './standardsData';

/**
 * Which of the 17 audit standards each seed course prepares learners for.
 * Keys are course ids from INITIAL_COURSES; values are AUDIT_STANDARDS slugs.
 * Courses added later by an admin are matched by the keywords below instead.
 */
const COURSE_STANDARD_MAP: Record<string, string[]> = {
  'crs-1': ['haccp', 'gmp-ghp', 'fssai'],
  'crs-2': ['gmp-ghp', 'fssai', 'eia'],
  'crs-3': ['fssai', 'eia'],
  'crs-4': ['brcgs', 'fssc-22000', 'sqf', 'ifs-food', 'us-fda-fsma'],
  'crs-5': ['gmp-ghp', 'brcgs', 'fssc-22000', 'sqf', 'ifs-food'],
  'crs-6': ['fssc-22000', 'brcgs', 'ifs-food', 'sqf', 'us-fda-fsma'],
  'crs-7': ['haccp', 'fssai'],
  'crs-8': ['iso-22000', 'fssc-22000', 'haccp', 'us-fda-fsma'],
  'crs-9': ['fssai', 'us-fda-fsma', 'eia', 'halal', 'kosher', 'usda-organic', 'non-gmo-verified'],
  'crs-10': ['iso-9001', 'iso-22000', 'fssc-22000', 'brcgs', 'sqf', 'ifs-food', 'iso-14001', 'iso-45001'],
  'crs-11': ['haccp', 'iso-22000', 'fssc-22000', 'eia'],
  'crs-12': ['fssc-22000', 'brcgs', 'sqf', 'ifs-food', 'us-fda-fsma', 'usda-organic', 'non-gmo-verified', 'halal', 'kosher'],
  'crs-13': ['iso-22000', 'fssc-22000'],
  'crs-14': ['fssc-22000'],
  'crs-15': ['brcgs'],
  'crs-16': ['haccp', 'gmp-ghp'],
  'crs-17': ['haccp', 'iso-22000', 'fssc-22000', 'brcgs', 'sqf', 'ifs-food', 'us-fda-fsma'],
};

const KEYWORDS: Record<string, RegExp> = {
  'fssc-22000': /fssc/i,
  'iso-22000': /iso\s*22000/i,
  brcgs: /brc/i,
  haccp: /haccp/i,
  'gmp-ghp': /\bg[mh]p\b/i,
  sqf: /\bsqf\b/i,
  'us-fda-fsma': /fsma|\bfda\b|pcqi/i,
  halal: /halal/i,
  kosher: /kosher/i,
  fssai: /fssai|fostac/i,
  eia: /\beia\b|\beic\b|export/i,
  'iso-9001': /iso\s*9001/i,
  'usda-organic': /organic|npop/i,
  'ifs-food': /\bifs\b/i,
  'iso-14001': /iso\s*14001/i,
  'iso-45001': /iso\s*45001/i,
  'non-gmo-verified': /non[\s-]*gmo/i,
};

export function getCourseStandardSlugs(course: TrainingCourse): string[] {
  const curated = COURSE_STANDARD_MAP[course.id];
  if (curated) return curated;
  const slugs = new Set<string>();
  const text = `${course.title} ${course.summary}`;
  for (const [slug, pattern] of Object.entries(KEYWORDS)) {
    if (pattern.test(text)) slugs.add(slug);
  }
  return Array.from(slugs);
}

export interface StandardTrainingGroup {
  standard: AuditStandard;
  courses: TrainingCourse[];
}

/** All 17 standards, in directory order, each with the published courses mapped to it. */
export function groupCoursesByStandard(courses: TrainingCourse[]): StandardTrainingGroup[] {
  const bySlug = new Map<string, TrainingCourse[]>();
  for (const course of courses) {
    for (const slug of getCourseStandardSlugs(course)) {
      const list = bySlug.get(slug) || [];
      list.push(course);
      bySlug.set(slug, list);
    }
  }
  return AUDIT_STANDARDS.map((standard) => ({ standard, courses: bySlug.get(standard.slug) || [] }));
}
