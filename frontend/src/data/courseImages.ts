import type { TrainingCourse } from '../types';

import hygieneAuditImg from '../assets/images/training_hygiene_gowning_1798219878227.jpg';
import gmpActionImg from '../assets/images/training_gmp_ghp_floor_1798219878599.jpg';
import fssaiProduceImg from '../assets/images/training_fssai_compliance_1798219879071.jpg';
import allergenControlImg from '../assets/images/course_allergen_control_1798219615601.jpg';
import pestManagementImg from '../assets/images/course_pest_management_1798219616212.jpg';
import foodDefenseImg from '../assets/images/course_food_defense_1798219617409.jpg';
import haccpExpertsImg from '../assets/images/Food Safety Audit Experts.png';
import riskLabImg from '../assets/images/training_risk_assessment_1798219880516.jpg';
import labellingPackagingImg from '../assets/images/course_labelling_packaging_1798219618351.jpg';
import capaWorkshopImg from '../assets/images/course_capa_workshop_1798219618729.jpg';
import haccpAuditorsImg from '../assets/images/Food Safety Auditors Inspect Fresh Produce.png';
import traceabilityRecallImg from '../assets/images/course_traceability_recall_1798219619716.jpg';
import isoFacilityImg from '../assets/images/training_iso_22000_audit_1798219881554.jpg';
import fsscFacilityImg from '../assets/images/training_fssc_22000_auditor_1798219880280.jpg';
import brcgsReadinessImg from '../assets/images/audit_readiness_inspection_1791962115904.jpg';
import haccpInspectorsImg from '../assets/images/Food Safety Inspectors in Action.png';
import haccpLeadTrainerImg from '../assets/images/certified_food_training_auditor_1791965812713.jpg';
import packagingFallbackImg from '../assets/images/packaging_line_audit_1792395423537.jpg';
import teamOpsFallbackImg from '../assets/images/team_consulting_operations_1791962117427.jpg';

const COURSE_IMAGE_BY_ID: Record<string, string> = {
  'crs-1': hygieneAuditImg,
  'crs-2': gmpActionImg,
  'crs-3': fssaiProduceImg,
  'crs-4': allergenControlImg,
  'crs-5': pestManagementImg,
  'crs-6': foodDefenseImg,
  'crs-7': haccpExpertsImg,
  'crs-8': riskLabImg,
  'crs-9': labellingPackagingImg,
  'crs-10': capaWorkshopImg,
  'crs-11': haccpAuditorsImg,
  'crs-12': traceabilityRecallImg,
  'crs-13': isoFacilityImg,
  'crs-14': fsscFacilityImg,
  'crs-15': brcgsReadinessImg,
  'crs-16': haccpInspectorsImg,
  'crs-17': haccpLeadTrainerImg,
};

const COURSE_IMAGE_BY_SLUG: Record<string, string> = {
  'food-safety-hygiene-fundamentals': hygieneAuditImg,
  'gmp-ghp-mastery': gmpActionImg,
  'fssai-laws-and-regulations': fssaiProduceImg,
  'allergen-management': allergenControlImg,
  'pest-control-management': pestManagementImg,
  'food-defense-and-food-fraud': foodDefenseImg,
  'haccp-level-1': haccpExpertsImg,
  'food-safety-risk-assessment': riskLabImg,
  'labelling-and-packaging-compliance': labellingPackagingImg,
  'root-cause-analysis-and-capa': capaWorkshopImg,
  'haccp-level-2': haccpAuditorsImg,
  'traceability-and-product-recall': traceabilityRecallImg,
  'iso-22000-awareness-internal-auditor': isoFacilityImg,
  'fssc-22000-internal-auditor': fsscFacilityImg,
  'brcgs-internal-auditor': brcgsReadinessImg,
  'haccp-internal-auditor': haccpInspectorsImg,
  'haccp-level-3': haccpLeadTrainerImg,
};

const KEYWORD_IMAGES: Array<{ pattern: RegExp; image: string }> = [
  { pattern: /allergen|gluten|celiac|elisa/i, image: allergenControlImg },
  { pattern: /pest|ipm|rodent|insect/i, image: pestManagementImg },
  { pattern: /defense|defence|fraud|vaccp|taccp|adulterat/i, image: foodDefenseImg },
  { pattern: /label|packag|nutrition|migration/i, image: labellingPackagingImg },
  { pattern: /root\s*cause|capa|5[\s-]*why|fishbone|corrective/i, image: capaWorkshopImg },
  { pattern: /traceab|recall|lot\s*cod|mass\s*balance/i, image: traceabilityRecallImg },
  { pattern: /brc/i, image: brcgsReadinessImg },
  { pattern: /fssc/i, image: fsscFacilityImg },
  { pattern: /iso\s*22000/i, image: isoFacilityImg },
  { pattern: /fssai|fostac|foscos|schedule\s*4|law|regulat/i, image: fssaiProduceImg },
  { pattern: /gmp|ghp|sanit/i, image: gmpActionImg },
  { pattern: /risk|lab|micro|testing/i, image: riskLabImg },
  { pattern: /haccp.*level\s*3|level\s*3.*haccp/i, image: haccpLeadTrainerImg },
  { pattern: /haccp.*auditor|auditor.*haccp/i, image: haccpInspectorsImg },
  { pattern: /haccp.*level\s*2|level\s*2.*haccp/i, image: haccpAuditorsImg },
  { pattern: /haccp/i, image: haccpExpertsImg },
  { pattern: /hygiene|handler|fundamental/i, image: hygieneAuditImg },
  { pattern: /team|leader|management/i, image: teamOpsFallbackImg },
];

export function getCourseImage(
  course: Pick<TrainingCourse, 'id' | 'slug' | 'title' | 'category'>
): string {
  if (course.id && COURSE_IMAGE_BY_ID[course.id]) {
    return COURSE_IMAGE_BY_ID[course.id];
  }
  if (course.slug && COURSE_IMAGE_BY_SLUG[course.slug]) {
    return COURSE_IMAGE_BY_SLUG[course.slug];
  }
  const text = `${course.title || ''} ${course.slug || ''}`;
  for (const entry of KEYWORD_IMAGES) {
    if (entry.pattern.test(text)) return entry.image;
  }
  const cat = (course.category || '').toLowerCase();
  if (cat.includes('auditor')) return brcgsReadinessImg;
  if (cat.includes('advanced')) return haccpLeadTrainerImg;
  if (cat.includes('professional')) return riskLabImg;
  if (cat.includes('elementary')) return hygieneAuditImg;
  return packagingFallbackImg;
}
