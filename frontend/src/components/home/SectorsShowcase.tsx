import React, { useState } from 'react';
import { CheckCircle2, ArrowRight, AlertTriangle } from 'lucide-react';
import heroFacilityImage from '../../assets/images/hero_food_safety_facility_1791962115935.jpg';
import produceImage from '../../assets/images/fresh_produce_inspection_1792395403170.jpg';
import packagingImage from '../../assets/images/packaging_line_audit_1792395423537.jpg';
import auditImage from '../../assets/images/audit_readiness_inspection_1791962115904.jpg';
import kitchenImage from '../../assets/images/kitchen_hygiene_audit_1792394924443.jpg';

const SECTORS = [
  {
    id: 'fresh-produce', tab: 'Fresh produce', name: 'Fresh harvest and agricultural produce', image: produceImage,
    description: 'Post-harvest sanitising, residue monitoring, temperature grading, water safety and foreign material control for fruit and vegetable packhouses.',
    hazards: ['Pesticide residues above limits', 'Pathogens in wash water (E. coli, Salmonella)', 'Soil and stone debris', 'Broken cold chain'],
    standards: ['ISO 22000', 'GLOBALG.A.P.', 'FSSAI Schedule 4', 'USDA Organic'],
    check: 'Track wash-water chlorine or peracetic acid levels and test water for microbes.',
  },
  {
    id: 'packaging-materials', tab: 'Packaging', name: 'Food packaging and contact materials', image: packagingImage,
    description: 'Migration testing, unintended substances (NIAS), ink compliance, pest exclusion and taint or odour checks for packaging manufacturers.',
    hazards: ['Solvent migration into food', 'Plastic slivers and foreign bodies', 'Dust and pest entry'],
    standards: ['BRCGS Packaging Materials', 'FSSC 22000 Packaging', 'ISO 22002-4'],
    check: 'Verify overall migration limits and set up pest control zones.',
  },
  {
    id: 'dairy-beverage', tab: 'Dairy and beverage', name: 'Dairy, beverage and liquid processing', image: heroFacilityImage,
    description: 'Clean-in-place (CIP) validation, pasteurisation controls, pathogen barriers and allergen separation for dairy and beverage plants.',
    hazards: ['Under-pasteurisation', 'CIP chemical residues', 'Listeria in wet drains', 'Allergen cross-contact'],
    standards: ['FSSC 22000', 'ISO 22000', 'FSSAI Schedule 4', 'US FDA PMO'],
    check: 'Log temperature and flow continuously and verify CIP chemical concentration.',
  },
  {
    id: 'high-care-rte', tab: 'Ready-to-eat', name: 'Ready-to-eat and cleanrooms', image: auditImage,
    description: 'Positive pressure rooms, air filtration checks, hygiene barriers and environmental pathogen monitoring.',
    hazards: ['Listeria after the kill step', 'Condensation dripping', 'Staff cross-traffic contamination'],
    standards: ['BRCGS Food Safety Issue 9', 'FSSC 22000', 'ISO 22002-1', 'HACCP'],
    check: 'Swab zones 1 to 4 and verify cleaning with rapid ATP tests.',
  },
  {
    id: 'bakery-kitchen', tab: 'Bakery and kitchens', name: 'Bakeries, kitchens and catering', image: kitchenImage,
    description: 'Foreign material prevention, allergen separation, hot holding temperatures, hand hygiene and shelf-life checks.',
    hazards: ['Allergen cross-contact (nuts, gluten, milk)', 'Food held at unsafe temperatures', 'Foreign matter from mixers'],
    standards: ['HACCP', 'GMP / GHP', 'FSSAI Hygiene Rating', 'ISO 22000'],
    check: 'Run validated allergen swab tests and record cooking temperatures.',
  },
];

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C8E20]';
const GRADIENT = 'linear-gradient(120deg, #012B53 0%, #0F4C5C 50%, #2E6B1F 100%)';

interface SectorsShowcaseProps {
  onNavigate: (path: string) => void;
  onOpenEnquiry: (service?: string) => void;
}

export const SectorsShowcase: React.FC<SectorsShowcaseProps> = ({ onNavigate, onOpenEnquiry }) => {
  const [index, setIndex] = useState(0);
  const sector = SECTORS[index];

  return (
    <section id="sectors-showcase" aria-labelledby="sectors-title" className="border-b border-emerald-900/10 bg-white py-10 sm:py-14 lg:py-20">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 2xl:max-w-[1536px]">
        <h2 id="sectors-title" className="text-2xl font-black tracking-tight text-[#012B53] sm:text-3xl lg:text-4xl">
          What do you produce?
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-neutral-600 sm:text-base">
          Every food business has different risks. Pick yours to see what our auditors look at.
        </p>

        <div className="mt-4 flex gap-2 overflow-x-auto p-1 [scrollbar-width:none] sm:flex-wrap">
          {SECTORS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
              className={`min-h-11 shrink-0 whitespace-nowrap rounded-full border px-4 text-sm font-bold ${FOCUS} ${
                i === index ? 'border-[#012B53] bg-[#012B53] text-white' : 'border-neutral-200 text-neutral-700 hover:border-[#4C8E20]'
              }`}
            >
              {s.tab}
            </button>
          ))}
        </div>

        <div aria-live="polite" className="mt-4 grid overflow-hidden rounded-2xl border border-neutral-200 shadow-lg lg:grid-cols-2">
          <div className="relative min-h-[240px] sm:min-h-[320px]">
            <img src={sector.image} alt={sector.name} className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-x-3 bottom-3 rounded-xl p-4" style={{ background: GRADIENT }}>
              <p className="text-xs font-bold" style={{ color: '#B7E56F' }}>What to check</p>
              <p className="mt-1 text-sm font-bold" style={{ color: '#FFFFFF' }}>{sector.check}</p>
            </div>
          </div>

          <div className="bg-[#FAFBF9] p-4 sm:p-7">
            <h3 className="text-xl font-black text-[#012B53]">{sector.name}</h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">{sector.description}</p>

            <h4 className="mt-5 text-sm font-black text-neutral-900">Main risks</h4>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {sector.hazards.map((h) => (
                <li key={h} className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-neutral-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />{h}
                </li>
              ))}
            </ul>

            <h4 className="mt-5 text-sm font-black text-neutral-900">Relevant standards</h4>
            <ul className="mt-2 flex flex-wrap gap-2">
              {sector.standards.map((std) => (
                <li key={std} className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-neutral-800">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#3E7D25]" aria-hidden="true" />{std}
                </li>
              ))}
            </ul>

            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={() => onOpenEnquiry(sector.name)} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#012B53] px-5 text-sm font-bold text-white hover:bg-[#0C5A91] ${FOCUS}`}>
                Request a facility assessment <ArrowRight className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => onNavigate('/services/audit-readiness')} className={`min-h-12 rounded-xl border border-neutral-200 px-5 text-sm font-bold text-[#012B53] hover:bg-blue-50 ${FOCUS}`}>
                Learn about audit prep
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};