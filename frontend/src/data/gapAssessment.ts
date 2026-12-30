/**
 * Content for /food-safety-gap-assessment: the service people search for as "FSSC 22000 gap
 * assessment consultant", "HACCP gap analysis services", "food safety audit preparation" and so on.
 * Shared by the page (GapAssessmentPage.tsx) and its ready-made HTML (seo-prerender.ts).
 * Keep it general and accurate: no prices or day counts, they depend on the site.
 */
export const GAP_ASSESSMENT = {
  route: '/food-safety-gap-assessment',
  h1: 'Food Safety Gap Assessment & Audit Readiness',
  lead:
    'A gap assessment shows exactly where your site stands against FSSC 22000, ISO 22000, BRCGS, HACCP or FSSAI requirements, and what to fix, in what order, before the certification or customer audit.',
  what: [
    'A gap assessment (also called a gap analysis or pre-assessment) is a structured review of your food safety system against every requirement of the standard you want to be certified to. An ESSOR consultant checks your documents, your records and, most importantly, what actually happens on the shop floor.',
    'You get a clear list of what already meets the standard, what is missing or weak, and a practical action plan to close the gaps. It is the fastest way to know how far you are from certification and to avoid surprises in the real audit.',
  ],
  standards: [
    { slug: 'fssc-22000', name: 'FSSC 22000 gap assessment', text: 'ISO 22000, the sector PRP standard (such as ISO/TS 22002-1) and the FSSC additional requirements, including food defence, food fraud and allergen management.' },
    { slug: 'iso-22000', name: 'ISO 22000 gap assessment', text: 'Context, leadership, planning, prerequisite programmes, hazard analysis, the HACCP plan, verification and improvement.' },
    { slug: 'brcgs', name: 'BRCGS gap assessment', text: 'Senior management commitment, the food safety plan, site standards, product and process control, and personnel, against the BRCGS Global Standard for Food Safety.' },
    { slug: 'haccp', name: 'HACCP gap analysis', text: 'Prerequisite programmes, hazard analysis, CCP selection, critical limits, monitoring, corrective actions, validation, verification and records.' },
    { slug: 'fssai', name: 'FSSAI compliance gap assessment', text: 'Licence conditions, Schedule 4 hygiene and sanitary requirements, trained food safety supervisors, labelling and records.' },
    { slug: 'iso-9001', name: 'ISO 9001 / ISO 14001 / ISO 45001 gap assessment', text: 'Quality, environmental and occupational health and safety management system requirements, for sites that want integrated ISO certification.' },
  ],
  deliverables: [
    'A gap report against every clause or requirement, graded by risk',
    'A prioritised action plan with owners and target dates',
    'A list of the procedures and records you still need',
    'A realistic view of how ready you are for the certification audit',
    'A debrief meeting with your management and QA team',
  ],
  steps: [
    { title: 'Agree the scope', text: 'A short call to understand your products, site, customers and the standard you need.' },
    { title: 'Document review', text: 'Your food safety manual, HACCP plan, PRPs, procedures and records are reviewed against the standard.' },
    { title: 'Site visit', text: 'On the shop floor: hygiene, layout, process controls, records at the point of use and interviews with staff.' },
    { title: 'Report and debrief', text: 'You receive the gap report and action plan, and we walk your team through it.' },
    { title: 'Close the gaps (optional)', text: 'ESSOR can help write documents, train your team and run an internal or mock audit before the certification audit.' },
  ],
  faqs: [
    {
      question: 'What is the difference between a gap assessment, an internal audit and a mock audit?',
      answer: 'A gap assessment comes at the start and lists everything missing against the standard. An internal audit checks a running system as part of normal operation. A mock audit comes just before the certification audit and tests whether you would pass.',
    },
    {
      question: 'Do we need a gap assessment before FSSC 22000 or BRCGS certification?',
      answer: 'It is not mandatory, but it is the most reliable way to plan the work and avoid failing the certification audit. Most sites that are new to a standard start with one.',
    },
    {
      question: 'Can the gap assessment be done online?',
      answer: 'The document review can be done online. The shop-floor part is best done on site, because many gaps are only visible there. ESSOR does both.',
    },
    {
      question: 'How long does a gap assessment take?',
      answer: 'It depends on the size of the site, the number of products and processes, and the standard. We confirm the time needed after the scoping call.',
    },
    {
      question: 'What should we prepare?',
      answer: 'Your current food safety or quality manual, HACCP plan, prerequisite programme procedures, recent records, any previous audit reports and a site plan. If you have little in place, that is fine: the assessment will show where to start.',
    },
  ],
};
