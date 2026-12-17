/**
 * Common food-safety questions answered instantly by the AI assistant without a
 * network call. Answers are general guidance; each one offers a route to an
 * ESSOR expert, which is where the lead capture happens.
 */

export type FaqCategory = 'FSSAI' | 'HACCP' | 'HYGIENE' | 'AUDITS' | 'TRAINING';

export interface FoodSafetyFaq {
  id: string;
  category: FaqCategory;
  question: string;
  /** Markdown-lite: ### heading, **bold**, "- " bullets, "1. " numbers. */
  answer: string;
  /** Preset for the "talk to an expert" form. */
  interest: LeadInterest;
  link?: { label: string; path: string };
}

export const LEAD_INTERESTS = [
  'Audit & certification (ISO 22000 / FSSC 22000 / BRCGS)',
  'FSSAI licensing & compliance',
  'HACCP / food safety system implementation',
  'Training course for me (student / professional)',
  'Training for my team (corporate)',
  'Hygiene inspection & GMP review',
  'Export compliance (EIC / US FDA FSMA)'
] as const;

export type LeadInterest = (typeof LEAD_INTERESTS)[number];

export const FAQ_CATEGORIES: Array<{ id: FaqCategory; label: string }> = [
  { id: 'FSSAI', label: 'FSSAI' },
  { id: 'HACCP', label: 'HACCP & ISO' },
  { id: 'HYGIENE', label: 'Hygiene & GMP' },
  { id: 'AUDITS', label: 'Audits' },
  { id: 'TRAINING', label: 'Training' }
];

export const FOOD_SAFETY_FAQS: FoodSafetyFaq[] = [
  {
    id: 'fssai-type',
    category: 'FSSAI',
    question: 'Do I need FSSAI Registration, a State License or a Central License?',
    answer: `### Which FSSAI licence applies
It mainly depends on annual turnover and the type of business:
- **Basic Registration** – petty food businesses with turnover up to ₹12 lakh.
- **State License** – turnover above ₹12 lakh, up to ₹20 crore.
- **Central License** – turnover above ₹20 crore, and always for importers, exporters, 100% EOUs, e-commerce operators and some multi-state operations.

Some categories (dairy, meat, oil mills, etc.) also have capacity-based criteria, so check your food category on FoSCoS before applying.`,
    interest: 'FSSAI licensing & compliance'
  },
  {
    id: 'fssai-docs',
    category: 'FSSAI',
    question: 'What documents are needed for an FSSAI State License?',
    answer: `### Typical document list (manufacturers)
- Completed **Form B** and photo ID / address proof of the proprietor, partners or directors
- Proof of possession of the premises (rent agreement or ownership)
- Layout plan of the processing area and a list of equipment
- List of food categories to be manufactured
- Water analysis report from a recognised lab (where water is an ingredient)
- Food Safety Management System (FSMS) plan
- Partnership deed / MoA–AoA, and NOC from the municipality where applicable

Requirements vary by business type, so verify the checklist on FoSCoS.`,
    interest: 'FSSAI licensing & compliance'
  },
  {
    id: 'fssai-fostac',
    category: 'FSSAI',
    question: 'What is FoSTaC and who needs a Food Safety Supervisor?',
    answer: `### FoSTaC in short
FoSTaC is FSSAI's Food Safety Training & Certification programme.
- Every licensed or registered food business should have **at least one trained Food Safety Supervisor (FSS)** at each premises.
- FSSAI expects roughly **one FSS for every 25 food handlers** (or part thereof).
- The FSS trains other handlers and keeps hygiene records ready for inspection.`,
    interest: 'Training for my team (corporate)'
  },
  {
    id: 'fssai-validity',
    category: 'FSSAI',
    question: 'How long is an FSSAI licence valid and when should I renew?',
    answer: `### Validity & renewal
- A licence or registration is issued for **1 to 5 years**, as chosen when applying.
- File the renewal on FoSCoS **before the expiry date**; late renewals attract a penalty of ₹100 per day.
- If it lapses completely you must apply afresh and stop operating until it is granted.`,
    interest: 'FSSAI licensing & compliance'
  },
  {
    id: 'haccp-principles',
    category: 'HACCP',
    question: 'What are the 7 principles of HACCP?',
    answer: `### The 7 HACCP principles (Codex)
1. Conduct a hazard analysis
2. Determine the critical control points (CCPs)
3. Establish critical limits for each CCP
4. Establish a monitoring system for each CCP
5. Establish corrective actions for deviations
6. Establish verification procedures
7. Establish documentation and record keeping

Before these come the 5 preliminary steps: form the team, describe the product, identify intended use, draw the flow diagram and verify it on site.`,
    interest: 'HACCP / food safety system implementation',
    link: { label: 'See HACCP courses', path: '/training?standard=haccp' }
  },
  {
    id: 'haccp-vs-iso',
    category: 'HACCP',
    question: 'What is the difference between HACCP, ISO 22000 and FSSC 22000?',
    answer: `### How they fit together
- **HACCP** is a method for identifying and controlling food safety hazards.
- **ISO 22000:2018** is a complete food safety management system: HACCP **plus** prerequisite programmes, management commitment, risk-based thinking and continual improvement.
- **FSSC 22000** = ISO 22000 + sector prerequisite programmes (ISO/TS 22002 series) + extra FSSC requirements. It is **GFSI-recognised**, which many retailers and exporters ask for.`,
    interest: 'Audit & certification (ISO 22000 / FSSC 22000 / BRCGS)'
  },
  {
    id: 'ccp-oprp',
    category: 'HACCP',
    question: 'What is the difference between a CCP and an OPRP?',
    answer: `### CCP vs OPRP
- A **CCP** controls a significant hazard with a **measurable critical limit** (e.g. pasteurisation at 72°C for 15 s). A deviation means the product is potentially unsafe.
- An **OPRP** also controls a significant hazard, but with an **action criterion** that is monitored rather than a strict limit (e.g. sieve integrity checks).
- Both need monitoring, corrections and records under ISO 22000.`,
    interest: 'HACCP / food safety system implementation'
  },
  {
    id: 'temperatures',
    category: 'HYGIENE',
    question: 'What temperatures keep food safe?',
    answer: `### Key temperatures
- **Chilled storage:** 5°C or below
- **Frozen storage:** −18°C or below
- **Cooking:** core temperature of at least 75°C
- **Hot holding:** above 60°C
- **Danger zone:** 5°C – 60°C, where bacteria grow fastest. Keep food out of it and cool cooked food quickly.

Record these checks; inspectors and auditors ask for the logs.`,
    interest: 'Hygiene inspection & GMP review'
  },
  {
    id: 'allergens',
    category: 'HYGIENE',
    question: 'How do we control allergen cross-contact?',
    answer: `### Allergen control basics
- Keep an **allergen matrix** of every raw material and product
- **Segregate** storage and use colour-coded tools and containers
- **Schedule** allergen-containing runs last, then clean and validate the cleaning
- Train staff and check that **labels** declare allergens correctly
- Review supplier specifications whenever a recipe changes`,
    interest: 'Hygiene inspection & GMP review',
    link: { label: 'Allergen Management course', path: '/training' }
  },
  {
    id: 'pest',
    category: 'HYGIENE',
    question: 'How often should pest control be done in a food unit?',
    answer: `### Pest control frequency
There is no single legal frequency; it must be **effective and risk-based**.
- Most food units use an approved contractor with **at least monthly** service visits
- Internal staff check bait stations, fly-killers and proofing between visits
- Keep a site map of devices, service reports and trend analysis
- Act on activity at once: proof entry points and remove harbourage`,
    interest: 'Hygiene inspection & GMP review'
  },
  {
    id: 'cert-time',
    category: 'AUDITS',
    question: 'How long does it take to get ISO 22000 or FSSC 22000 certified?',
    answer: `### Typical timeline: 4–6 months
1. Gap assessment (1–2 weeks)
2. Documentation and prerequisite programmes (4–8 weeks)
3. Implementation and record keeping (about 3 months of records)
4. Internal audit and management review
5. Stage 1 and Stage 2 certification audits by the certification body

A site with good GMP already in place can move faster.`,
    interest: 'Audit & certification (ISO 22000 / FSSC 22000 / BRCGS)'
  },
  {
    id: 'stage-audits',
    category: 'AUDITS',
    question: 'What happens in a Stage 1 and a Stage 2 audit?',
    answer: `### Stage 1 vs Stage 2
- **Stage 1** is a readiness review: documents, scope, HACCP plan, legal compliance and whether you are ready for Stage 2.
- **Stage 2** is the full on-site audit of implementation: records, interviews, process observation and effectiveness.
- Non-conformities raised must be closed with **root cause and CAPA evidence** before the certificate is issued.`,
    interest: 'Audit & certification (ISO 22000 / FSSC 22000 / BRCGS)'
  },
  {
    id: 'mock-audit',
    category: 'AUDITS',
    question: 'Why should we do a mock audit before certification?',
    answer: `### Benefits of a mock audit
- Finds gaps **before** the certification body does
- Gets staff used to auditor questions and record requests
- Tests traceability and mock recall within the required time
- Gives you a prioritised CAPA list, so the real audit finds fewer major non-conformities`,
    interest: 'Audit & certification (ISO 22000 / FSSC 22000 / BRCGS)'
  },
  {
    id: 'training-start',
    category: 'TRAINING',
    question: 'Which food safety course should I take first?',
    answer: `### A simple path
- **New to the field / student:** Food Safety & Hygiene Fundamentals or **HACCP Level 1**
- **Supervisor / QA executive:** **HACCP Level 2**, then GMP / GHP and Allergen Management
- **QA lead / HACCP team leader:** **HACCP Level 3** (3 days)
- **Auditing career:** HACCP, ISO 22000, FSSC 22000 or BRCGS **Internal Auditor**`,
    interest: 'Training course for me (student / professional)',
    link: { label: 'Browse courses', path: '/training' }
  },
  {
    id: 'training-cert',
    category: 'TRAINING',
    question: 'Will I get a certificate, and can employers verify it?',
    answer: `### Yes
- Every learner who completes a course receives an **ESSOR certificate** with a unique number.
- Each certificate has a **QR code**; employers can scan it or enter the number on our verification page to confirm it is genuine.
- Your certificates are also available to download from your student portal.`,
    interest: 'Training course for me (student / professional)',
    link: { label: 'Verify a certificate', path: '/verify-certificate' }
  }
];
