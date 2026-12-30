/**
 * Content for /food-safety-courses-for-students: the page for students and freshers who search for
 * food safety, HACCP and internal auditor courses with a certificate. Shared by StudentsPage.tsx and
 * its ready-made HTML (seo-prerender.ts). No job or salary promises.
 */
export const STUDENTS = {
  route: '/food-safety-courses-for-students',
  h1: 'Food Safety Courses for Students in India',
  lead:
    'Job-focused food safety, HACCP and internal auditor courses for food technology, microbiology, biotechnology, dairy, nutrition and hotel management students and freshers. Online and on campus, with a certificate you can verify online.',
  who: [
    'B.Tech / B.Sc / M.Sc Food Technology and Food Science',
    'Microbiology, Biotechnology and Life Sciences',
    'Dairy Technology and Agriculture',
    'Hotel Management, Catering and Nutrition',
    'Freshers looking for QA, QC or food safety roles',
  ],
  why: [
    'Food factories certified to FSSC 22000, ISO 22000 or BRCGS need people who understand HACCP, prerequisite programmes and audits from the first day.',
    'A practical course shows an employer that you know how a food safety system works on the shop floor, not only in theory, and gives you the words to explain it in an interview.',
  ],
  path: [
    { step: 'Start', title: 'Food safety and hygiene basics', text: 'Food Safety & Hygiene Fundamentals, GMP & GHP or HACCP Level 1: hazards, hygiene, cleaning and the basics of HACCP.', match: /fundamental|gmp|level 1|implementation-team/i },
    { step: 'Build', title: 'HACCP in depth', text: 'HACCP Level 2 and Level 3: hazard analysis, CCPs, critical limits, monitoring, verification and building a HACCP plan.', match: /level 2|level 3|food-safety-culture|haccp-level/i },
    { step: 'Specialise', title: 'Internal auditor', text: 'ISO 22000, FSSC 22000 or BRCGS internal auditor training: how audits are planned, carried out and reported.', match: /auditor/i },
    { step: 'Stand out', title: 'Specialist topics', text: 'Allergen management, labelling and packaging, traceability and recall, root cause analysis and CAPA, FSSAI regulations.', match: /allergen|label|trace|capa|root|fssai|pest|defen|risk/i },
  ],
  roles: [
    'Quality assurance (QA) executive',
    'Quality control (QC) executive or analyst',
    'Food safety team member',
    'Internal auditor',
    'Documentation and compliance executive',
    'Supplier quality executive',
  ],
  college: [
    'Batch training for your department, on campus or online',
    'Workshops and guest sessions on HACCP, FSSAI and food safety audits',
    'An ESSOR certificate for each student after training and assessment',
  ],
  faqs: [
    {
      question: 'Can students join ESSOR courses?',
      answer: 'Yes. Students and freshers can join open online batches, and colleges can ask for batch training for their students.',
    },
    {
      question: 'Do I get a certificate?',
      answer:
        'Yes. After the training and assessment you receive an ESSOR certificate with a unique number and QR code, which anyone can check on the ESSOR website.',
    },
    {
      question: 'Which course should I take first?',
      answer:
        'If you are new to food safety, start with the basics or HACCP Level 1, then HACCP Level 2 or 3. If you already know HACCP, an internal auditor course for ISO 22000, FSSC 22000 or BRCGS is the next step.',
    },
    {
      question: 'Will a course get me a job?',
      answer:
        'No course can promise a job. Employers in QA and food safety do value practical knowledge of HACCP, prerequisite programmes and audits, and these courses are built around that.',
    },
  ],
};
