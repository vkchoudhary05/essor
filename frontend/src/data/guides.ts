/**
 * Food Safety Guides: plain-language articles that answer what people in India search for before
 * they need a consultant or a course. Each one has its own page (/guides/<slug>), its own search
 * title and description, and a ready-made HTML copy written at build time (seo-prerender.ts).
 *
 * Keep the facts general and stable. No fees, government charges or deadlines: they change, and a
 * wrong number on a compliance site does more harm than no number.
 */
export type GuideSection = {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
};

export type Guide = {
  slug: string;
  title: string;
  /** Search result title (under ~65 characters before the brand). */
  seoTitle: string;
  /** Search result description (about 150–160 characters). */
  description: string;
  keywords: string;
  /** One-line summary shown on the guides list. */
  summary: string;
  published: string;
  updated: string;
  readMinutes: number;
  /** Certification pages this guide links to (/standards/<slug>). */
  relatedStandards: string[];
  sections: GuideSection[];
  faqs: { question: string; answer: string }[];
};

const PUBLISHED = '2026-12-28';

export const GUIDES: Guide[] = [
  {
    slug: 'fssc-22000-certification-process-india',
    title: 'FSSC 22000 Certification in India: Step-by-Step Process',
    seoTitle: 'FSSC 22000 Certification Process in India: Step-by-Step Guide',
    description:
      'How food manufacturers in India get FSSC 22000 certified: gap assessment, PRPs, HACCP, documentation, internal audit and the Stage 1 and Stage 2 certification audits.',
    keywords:
      'FSSC 22000 certification India, FSSC 22000 certification process, how to get FSSC 22000, FSSC 22000 consultant India, FSSC 22000 requirements, GFSI certification India',
    summary: 'What FSSC 22000 asks for, and the order in which food factories usually get ready for it.',
    published: PUBLISHED,
    updated: PUBLISHED,
    readMinutes: 6,
    relatedStandards: ['fssc-22000', 'iso-22000', 'haccp'],
    sections: [
      {
        heading: 'What FSSC 22000 is',
        paragraphs: [
          'FSSC 22000 is a food safety certification scheme recognised by the Global Food Safety Initiative (GFSI). It combines three parts: the ISO 22000 food safety management system standard, a sector-specific prerequisite programme (PRP) standard such as ISO/TS 22002-1 for food manufacturing, and the scheme\'s own additional requirements.',
          'Because it is GFSI-recognised, many large retailers, brand owners and export buyers accept it in place of their own supplier audits. That is the main reason Indian manufacturers choose it.',
        ],
      },
      {
        heading: 'Who usually needs it',
        paragraphs: ['FSSC 22000 is most often asked for by:'],
        bullets: [
          'Food and ingredient manufacturers supplying multinational brands or modern retail',
          'Exporters whose overseas buyers require a GFSI-recognised certificate',
          'Packaging material manufacturers for food (under the packaging PRP standard)',
          'Contract manufacturers and co-packers working for large brands',
        ],
      },
      {
        heading: 'The step-by-step process',
        paragraphs: ['Most sites follow the same order. How long each step takes depends on how much is already in place.'],
        bullets: [
          'Gap assessment: compare the site, records and practices against every requirement and list what is missing.',
          'Prerequisite programmes: fix the basics first (cleaning, pest control, hygiene, maintenance, water, allergen control, supplier approval).',
          'HACCP plan: form a team, describe products, map processes, carry out the hazard analysis and set control measures.',
          'Documentation: food safety policy, objectives, procedures, records and the additional FSSC requirements such as food defence, food fraud mitigation and allergen management.',
          'Training: make sure staff, supervisors and the food safety team understand their part.',
          'Run the system: keep records for a period so the auditor can see the system working, not just written.',
          'Internal audit and management review: audit every clause, close the findings and review results at management level.',
          'Certification audit: an accredited certification body carries out Stage 1 (readiness and documents) and Stage 2 (implementation on the shop floor).',
          'Close non-conformities: submit corrections and corrective actions within the time the certification body gives.',
        ],
      },
      {
        heading: 'Where sites most often struggle',
        paragraphs: [
          'The common problems are records that were filled in after the event, a HACCP plan that does not match what actually happens on the line, weak root cause analysis for corrective actions, and prerequisite programmes that look good on paper but not on the floor. A mock audit before Stage 2 catches most of these.',
        ],
      },
      {
        heading: 'How ESSOR helps',
        paragraphs: [
          'ESSOR carries out the gap assessment, helps write and simplify the documentation, trains your team, runs internal and mock audits and supports you through the certification audit. ESSOR is a consultant and training provider, not a certification body: the certificate itself is issued by an accredited certification body that you choose.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Is FSSC 22000 the same as ISO 22000?',
        answer:
          'No. ISO 22000 is one part of FSSC 22000. FSSC 22000 adds a sector PRP standard and its own additional requirements, and it is GFSI-recognised. ISO 22000 on its own is not.',
      },
      {
        question: 'Can a consultant issue the FSSC 22000 certificate?',
        answer:
          'No. Only a certification body licensed by the scheme owner and accredited for FSSC 22000 can certify a site. A consultant helps you get ready.',
      },
      {
        question: 'How long does it take to get ready?',
        answer:
          'It depends on the starting point. A site with good hygiene practices and an existing HACCP plan needs much less time than one starting from scratch. A gap assessment gives a realistic plan for your site.',
      },
    ],
  },
  {
    slug: 'haccp-7-principles-explained',
    title: 'The 7 Principles of HACCP Explained (with the 12 Steps)',
    seoTitle: 'HACCP 7 Principles and 12 Steps Explained Simply',
    description:
      'The seven HACCP principles and the twelve Codex steps explained in plain words, with examples from food factories, hotels and kitchens in India.',
    keywords:
      'HACCP principles, 7 principles of HACCP, HACCP 12 steps, HACCP plan, critical control point, HACCP training India, HACCP certification India',
    summary: 'Hazard analysis, critical control points, limits, monitoring, corrective action, verification and records.',
    published: PUBLISHED,
    updated: PUBLISHED,
    readMinutes: 5,
    relatedStandards: ['haccp', 'iso-22000', 'fssc-22000'],
    sections: [
      {
        heading: 'What HACCP is',
        paragraphs: [
          'HACCP (Hazard Analysis and Critical Control Point) is a preventive system for food safety. Instead of testing finished food and hoping it is safe, it looks at every step of the process, finds what could make the food unsafe, and controls those points.',
          'The method is described by the Codex Alimentarius Commission in its General Principles of Food Hygiene. It sits at the heart of ISO 22000, FSSC 22000, BRCGS and most other food safety standards.',
        ],
      },
      {
        heading: 'The 7 principles',
        paragraphs: ['These are the seven principles of HACCP:'],
        bullets: [
          'Conduct a hazard analysis and identify control measures: list biological, chemical, physical (and allergen) hazards at each step.',
          'Determine the critical control points (CCPs): the steps where control is essential to prevent or remove a significant hazard, such as cooking or metal detection.',
          'Establish validated critical limits: the measurable value that separates safe from unsafe, for example a minimum core temperature and time.',
          'Establish a monitoring system for each CCP: who checks, what, how and how often.',
          'Establish corrective actions: what to do with the product and the process when a limit is not met.',
          'Validate the plan and establish verification procedures: confirm the plan works and keeps working (calibration, record review, audits, testing).',
          'Establish documentation and record keeping: keep the plan and the records that show it is followed.',
        ],
      },
      {
        heading: 'The 12 steps to build a HACCP plan',
        paragraphs: ['Codex sets out twelve steps. The first five prepare the ground; the last seven apply the principles.'],
        bullets: [
          'Assemble the HACCP team',
          'Describe the product',
          'Identify the intended use and users',
          'Construct a flow diagram',
          'Confirm the flow diagram on site',
          'List hazards, conduct the hazard analysis and consider control measures',
          'Determine the CCPs',
          'Establish validated critical limits',
          'Establish a monitoring system',
          'Establish corrective actions',
          'Validate the plan and establish verification',
          'Establish documentation and record keeping',
        ],
      },
      {
        heading: 'Prerequisite programmes come first',
        paragraphs: [
          'HACCP only works on top of good basic hygiene, known as prerequisite programmes or Good Hygiene Practices: clean premises, pest control, personal hygiene, safe water, cleaning and sanitation, maintenance and supplier control. If these are weak, too many steps become "critical" and the plan becomes unmanageable.',
        ],
      },
      {
        heading: 'Common mistakes',
        paragraphs: [
          'Copying a HACCP plan from another site, choosing CCPs without a clear decision method, critical limits that are not validated, and monitoring records signed without a real check. Training the HACCP team properly avoids most of them.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Is HACCP mandatory in India?',
        answer:
          'FSSAI licensing conditions require food businesses to follow hygiene and sanitary practices, and larger licensed businesses are expected to run a food safety management system based on HACCP principles. The exact requirement depends on your licence category, so check the current FSSAI rules for your business.',
      },
      {
        question: 'What is the difference between a CCP and a PRP?',
        answer:
          'A PRP is a basic hygiene condition that applies across the site, such as pest control. A CCP is a specific step where a specific hazard must be controlled, with a measurable limit, such as a cooking temperature.',
      },
      {
        question: 'Who should attend HACCP training?',
        answer:
          'HACCP team members, QA and production supervisors, and anyone who monitors a CCP. Food handlers need awareness of the CCPs they work at.',
      },
    ],
  },
  {
    slug: 'iso-22000-vs-fssc-22000-vs-brcgs',
    title: 'ISO 22000 vs FSSC 22000 vs BRCGS: Which Certification Do You Need?',
    seoTitle: 'ISO 22000 vs FSSC 22000 vs BRCGS: Which One to Choose',
    description:
      'A plain comparison of ISO 22000, FSSC 22000 and BRCGS Food Safety for Indian food businesses: GFSI recognition, structure, audits and how to choose.',
    keywords:
      'ISO 22000 vs FSSC 22000, FSSC 22000 vs BRCGS, BRCGS certification India, ISO 22000 certification India, which food safety certification, GFSI schemes India',
    summary: 'How the three most requested food safety certifications differ, and how to pick the right one.',
    published: PUBLISHED,
    updated: PUBLISHED,
    readMinutes: 5,
    relatedStandards: ['iso-22000', 'fssc-22000', 'brcgs'],
    sections: [
      {
        heading: 'The short answer',
        paragraphs: [
          'Ask your customers first. The right certification is the one your buyers accept. If a buyer names a scheme, that settles it. If they only say "GFSI-recognised", both FSSC 22000 and BRCGS Food Safety qualify; ISO 22000 on its own does not.',
        ],
      },
      {
        heading: 'ISO 22000',
        paragraphs: [
          'An international standard for food safety management systems. It uses the same high-level structure as ISO 9001 and ISO 14001, so it fits well with other management systems. It is a good first step for businesses that want a structured system, and it is the core of FSSC 22000.',
        ],
      },
      {
        heading: 'FSSC 22000',
        paragraphs: [
          'Built on ISO 22000 plus a sector prerequisite programme standard and extra scheme requirements, and recognised by GFSI. Common with ingredient makers, multinational supply chains and businesses that already run ISO management systems.',
        ],
      },
      {
        heading: 'BRCGS Global Standard for Food Safety',
        paragraphs: [
          'A GFSI-recognised standard that is more prescriptive: it spells out detailed requirements for the site, the factory environment, product control and process control. It is widely requested by UK and European retailers and their suppliers.',
        ],
      },
      {
        heading: 'How to choose',
        paragraphs: ['Use these questions:'],
        bullets: [
          'Which scheme do your current and target customers ask for?',
          'Do you export, and to which markets?',
          'Do you already run ISO 9001 or another ISO system you want to integrate with?',
          'Do you prefer a framework you adapt to your site (ISO style) or detailed set requirements (BRCGS style)?',
        ],
      },
      {
        heading: 'What stays the same',
        paragraphs: [
          'All three rely on HACCP, prerequisite programmes, documented procedures, records, internal audits and management commitment. Work done for one carries over largely to the others, so the effort is not wasted if a customer later asks for a different scheme.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Is ISO 22000 GFSI-recognised?',
        answer: 'Not on its own. FSSC 22000, which includes ISO 22000, is GFSI-recognised.',
      },
      {
        question: 'Can one site hold more than one certification?',
        answer: 'Yes. Some sites hold FSSC 22000 and BRCGS when different customers ask for different schemes. The audits are separate, but much of the system is shared.',
      },
    ],
  },
  {
    slug: 'fssai-license-vs-registration',
    title: 'FSSAI Registration vs State Licence vs Central Licence',
    seoTitle: 'FSSAI Registration vs Licence: Which One Your Business Needs',
    description:
      'Understand FSSAI basic registration, state licence and central licence: who needs which, what decides the category and what food businesses must do after licensing.',
    keywords:
      'FSSAI licence, FSSAI registration, FSSAI state licence, FSSAI central licence, FoSCoS, FSSAI consultant India, FSSAI compliance, food business licence India',
    summary: 'The three FSSAI categories, what decides yours, and the compliance work that comes after.',
    published: PUBLISHED,
    updated: PUBLISHED,
    readMinutes: 5,
    relatedStandards: ['fssai', 'gmp-ghp', 'haccp'],
    sections: [
      {
        heading: 'Every food business needs FSSAI approval',
        paragraphs: [
          'Under the Food Safety and Standards Act, 2006, every food business operator in India must hold either an FSSAI registration or an FSSAI licence before starting operations. Applications are made online through the FSSAI FoSCoS portal.',
        ],
      },
      {
        heading: 'The three categories',
        paragraphs: ['FSSAI places businesses in one of three categories:'],
        bullets: [
          'Basic registration: for petty food businesses and small operators.',
          'State licence: for medium-sized businesses, issued by the state food safety authority.',
          'Central licence: for large businesses and certain activities such as import, and for some operations in more than one state, issued by the central authority.',
        ],
      },
      {
        heading: 'What decides your category',
        paragraphs: [
          'The category depends on annual turnover, production capacity, the type of activity and, in some cases, location (for example premises in more than one state or at ports and airports). The limits are set by FSSAI and are revised from time to time, so always check the current criteria on FoSCoS before you apply.',
        ],
      },
      {
        heading: 'After the licence: ongoing compliance',
        paragraphs: ['Getting the licence is the start. Licensed businesses are expected to:'],
        bullets: [
          'Follow the hygiene and sanitary requirements in Schedule 4 of the licensing regulations',
          'Have trained food safety supervisors (FoSTaC training) as required for their category',
          'Meet labelling, packaging and product standards',
          'Keep records and file returns where applicable',
          'Get ready for FSSAI inspections and, where required, third-party hygiene audits',
          'Renew the licence or registration before it expires',
        ],
      },
      {
        heading: 'How ESSOR helps',
        paragraphs: [
          'ESSOR helps food businesses understand which category applies, prepare for inspections, close gaps against Schedule 4, train staff, and build the records that show compliance day to day.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can I start selling food before my FSSAI approval?',
        answer: 'No. A registration or licence is required before a food business starts operating.',
      },
      {
        question: 'Is FoSTaC training compulsory?',
        answer:
          'FSSAI requires licensed food businesses to have trained and certified food safety supervisors. The number needed depends on the business, so check the current FSSAI direction for your category.',
      },
    ],
  },
  {
    slug: 'how-to-become-food-safety-internal-auditor',
    title: 'How to Become a Food Safety Internal Auditor in India',
    seoTitle: 'How to Become a Food Safety Internal Auditor in India',
    description:
      'What a food safety internal auditor does, the skills and training needed (HACCP, ISO 22000, FSSC 22000, BRCGS), and how students and QA staff in India can start.',
    keywords:
      'food safety internal auditor, internal auditor training India, FSSC 22000 internal auditor course, ISO 22000 internal auditor training, BRCGS internal auditor, food safety career India, HACCP course for students',
    summary: 'The role, the skills, the courses and a realistic path for students and QA professionals.',
    published: PUBLISHED,
    updated: PUBLISHED,
    readMinutes: 5,
    relatedStandards: ['fssc-22000', 'iso-22000', 'brcgs'],
    sections: [
      {
        heading: 'What an internal auditor does',
        paragraphs: [
          'An internal auditor checks whether the site\'s food safety system works as written and meets the standard. They plan audits, interview people, observe the shop floor, check records, write findings and follow up corrective actions. Every certified site needs internal audits, so trained internal auditors are in steady demand.',
        ],
      },
      {
        heading: 'Skills you need',
        paragraphs: ['Good internal auditors combine:'],
        bullets: [
          'Knowledge of HACCP and prerequisite programmes',
          'Knowledge of the standard the site follows (ISO 22000, FSSC 22000, BRCGS or others)',
          'Audit technique: planning, sampling, questioning and gathering evidence',
          'Clear report writing and grading of findings',
          'Root cause analysis and judging whether corrective actions really work',
          'Independence: not auditing your own work',
        ],
      },
      {
        heading: 'A practical path',
        paragraphs: [],
        bullets: [
          'Start with food safety and hygiene fundamentals and HACCP training.',
          'Take an internal auditor course for the standard you work with or want to work with.',
          'Take part in internal audits alongside an experienced auditor.',
          'Lead audits of smaller areas, then whole-site audits.',
          'For a career in certification auditing later, look at lead auditor courses and the requirements of the certification bodies.',
        ],
      },
      {
        heading: 'For students',
        paragraphs: [
          'Food technology, microbiology, dairy, hotel management and related students improve their job prospects in QA and food safety roles with HACCP and internal auditor training. Employers value practical understanding: be ready to explain how a HACCP plan works and what you would look for on a shop-floor walk.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Do I need work experience to attend an internal auditor course?',
        answer:
          'Not always. Many courses accept students and fresh graduates, though experience in a food business makes the training easier to apply.',
      },
      {
        question: 'Is an internal auditor the same as a lead auditor?',
        answer:
          'No. An internal auditor audits their own organisation. A lead auditor course is aimed at people who lead audits of other organisations, such as supplier or certification audits.',
      },
    ],
  },
  {
    slug: 'food-safety-audit-checklist',
    title: 'Food Safety Audit Checklist: How to Prepare for Your Certification Audit',
    seoTitle: 'Food Safety Audit Checklist: Prepare for Your Certification Audit',
    description:
      'A practical food safety audit checklist for Indian food businesses: documents, records, shop-floor checks and team readiness before an FSSC 22000, ISO 22000, BRCGS or FSSAI audit.',
    keywords:
      'food safety audit checklist, audit preparation food factory, FSSC 22000 audit checklist, BRCGS audit preparation, FSSAI inspection checklist, mock audit food safety, gap assessment India',
    summary: 'Documents, records, shop-floor checks and people: what auditors look at and how to get ready.',
    published: PUBLISHED,
    updated: PUBLISHED,
    readMinutes: 6,
    relatedStandards: ['fssc-22000', 'brcgs', 'fssai'],
    sections: [
      {
        heading: 'Documents',
        paragraphs: ['Make sure these are current, approved and match what actually happens:'],
        bullets: [
          'Food safety policy and objectives',
          'Scope of the system, site plan and process flow diagrams',
          'HACCP plan with hazard analysis and the reasoning for each CCP',
          'Prerequisite programmes: cleaning, pest control, maintenance, personal hygiene, water, waste',
          'Allergen management, food defence and food fraud assessments where the standard requires them',
          'Supplier approval, specifications and product recall procedure',
        ],
      },
      {
        heading: 'Records',
        paragraphs: ['Auditors sample records across several months. Check that they are complete, filled in at the time, and signed off:'],
        bullets: [
          'CCP monitoring and verification',
          'Cleaning and sanitation, pest control visits and trend reviews',
          'Calibration of thermometers, scales and metal detectors',
          'Training records for every role',
          'Internal audit reports with closed corrective actions',
          'Management review minutes',
          'Mock recall or traceability test results',
          'Complaint handling and corrective action records',
        ],
      },
      {
        heading: 'On the shop floor',
        paragraphs: ['Walk the site the way an auditor would:'],
        bullets: [
          'Hygiene practices, gowning and hand washing at entry points',
          'Condition of the building, drains, ceilings and equipment',
          'Separation of raw and finished product, and allergen control',
          'Labelling and identification of materials, rework and chemicals',
          'Glass, brittle plastic and foreign body controls',
          'Waste handling and pest control devices',
        ],
      },
      {
        heading: 'People',
        paragraphs: [
          'Auditors talk to operators, not only managers. Staff should be able to explain the hazards at their step, what to do when something goes wrong and where the procedure is. Short refresher sessions before the audit help.',
        ],
      },
      {
        heading: 'Run a mock audit',
        paragraphs: [
          'A full mock audit a few weeks before the certification audit, done by someone independent of the area, is the best way to find gaps while there is still time to fix them. ESSOR runs mock audits against FSSC 22000, ISO 22000, BRCGS, FSSAI and other standards, and helps close the findings.',
        ],
      },
    ],
    faqs: [
      {
        question: 'What is the difference between a gap assessment and a mock audit?',
        answer:
          'A gap assessment comes at the start and lists everything missing against the standard. A mock audit comes near the end and tests whether the finished system would pass a real audit.',
      },
      {
        question: 'What happens if the auditor finds non-conformities?',
        answer:
          'You get a set time to correct them and show the corrective action, with root cause analysis. Major issues can delay certification until they are closed.',
      },
    ],
  },
];

export const getGuideBySlug = (slug: string): Guide | undefined => GUIDES.find((g) => g.slug === slug);
