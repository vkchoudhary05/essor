/**
 * Areas ESSOR targets, one page each (/food-safety-consultant/<slug>), so that searches such as
 * "food safety consultant Sonipat" or "FSSC 22000 consultant Indore" find a page written for that
 * place. Each page must say something specific about the area's food industry: copy-paste city
 * pages are treated as spam by Google. Only name industrial areas and facts that are well known.
 */
export type ServiceArea = {
  slug: string;
  /** Main name as people search it. */
  name: string;
  /** Other spellings people type (Sonepat / Sonipat). */
  altNames?: string[];
  /** Name used in the search title when people spell it two ways. */
  titleName?: string;
  state: string;
  kind: 'City' | 'State' | 'Region';
  intro: string[];
  /** Food businesses typical of the area. */
  industries: string[];
  /** Well-known industrial areas and towns covered. */
  places: string[];
  /** What businesses here most often need from ESSOR. */
  needs: string[];
  /** Certification pages most relevant here (/standards/<slug>). */
  standards: string[];
  faqs: { question: string; answer: string }[];
  /** Nearby area pages (slugs). */
  nearby: string[];
};

const CONSULT_FAQ = (place: string) => ({
  question: `Do you visit food factories in ${place}?`,
  answer: `Yes. ESSOR consultants carry out gap assessments, internal audits, mock audits and training on site in ${place}, and support documentation and follow-up online between visits.`,
});

export const SERVICE_AREAS: ServiceArea[] = [
  {
    slug: 'sonipat',
    name: 'Sonipat',
    altNames: ['Sonepat', 'Kundli'],
    titleName: 'Sonipat (Sonepat)',
    state: 'Haryana',
    kind: 'City',
    intro: [
      'Sonipat, in Haryana\'s part of the National Capital Region, has become one of North India\'s busiest food manufacturing belts. Units in Kundli, Rai and Barhi supply brands and retailers across Delhi NCR and the rest of the country.',
      'ESSOR helps Sonipat food manufacturers prepare for FSSC 22000, ISO 22000, BRCGS and HACCP certification, pass customer and FSSAI audits, and train their QA and production teams.',
    ],
    industries: ['Bakery, biscuits and confectionery', 'Snacks and namkeen', 'Dairy products', 'Spices and ready-to-eat foods', 'Contract manufacturing for national brands', 'Food packaging material'],
    places: ['Kundli', 'Rai', 'Barhi', 'Sonipat city', 'Gannaur', 'Murthal'],
    needs: ['FSSC 22000 or BRCGS certification demanded by brand owners and modern retail', 'Supplier audits from the brands they manufacture for', 'FSSAI licence compliance and inspection readiness', 'HACCP and internal auditor training for QA teams'],
    standards: ['fssc-22000', 'brcgs', 'haccp', 'fssai'],
    faqs: [
      CONSULT_FAQ('Sonipat (Kundli, Rai and Barhi)'),
      {
        question: 'Our customer has asked for FSSC 22000. Where do we start?',
        answer: 'With a gap assessment of your site against FSSC 22000. It shows what is already in place, what is missing and a realistic plan to the certification audit.',
      },
      {
        question: 'Do you train students in Sonipat?',
        answer: 'Yes. Food technology and related students can join our open HACCP, ISO 22000, FSSC 22000 and BRCGS courses online or ask about batch training for their college.',
      },
    ],
    nearby: ['delhi-ncr', 'panipat'],
  },
  {
    slug: 'panipat',
    name: 'Panipat',
    altNames: ['Samalkha', 'Karnal'],
    state: 'Haryana',
    kind: 'City',
    intro: [
      'Panipat and the nearby Samalkha and Karnal belt sit in the heart of Haryana\'s rice and wheat country. Rice mills, flour mills, dairies and packaged food units here sell across India and abroad.',
      'ESSOR supports Panipat and Karnal food businesses with export-grade certification, FSSAI compliance and practical training for their teams.',
    ],
    industries: ['Rice milling and basmati export', 'Flour and wheat products', 'Dairy', 'Pickles, spices and packaged foods', 'Food packaging'],
    places: ['Panipat', 'Samalkha', 'Karnal', 'Gharaunda'],
    needs: ['BRCGS, FSSC 22000 or other GFSI certification for export buyers', 'Export documentation readiness (EIA / EIC, US FDA requirements)', 'Pest control, foreign matter and traceability systems in mills', 'FSSAI licence compliance'],
    standards: ['brcgs', 'fssc-22000', 'eia', 'us-fda-fsma'],
    faqs: [
      CONSULT_FAQ('Panipat, Samalkha and Karnal'),
      {
        question: 'Which certification do rice exporters usually need?',
        answer: 'It depends on the buyer and the market. Many overseas buyers ask for a GFSI-recognised certificate such as BRCGS or FSSC 22000; some markets also need export registrations. A short discussion of your buyers settles it.',
      },
    ],
    nearby: ['sonipat', 'delhi-ncr', 'punjab'],
  },
  {
    slug: 'dehradun',
    name: 'Dehradun',
    altNames: ['Selaqui'],
    state: 'Uttarakhand',
    kind: 'City',
    intro: [
      'Dehradun is ESSOR\'s home base. The Selaqui industrial area and the city\'s growing hospitality trade are home to bakeries, beverage makers, packaged food units, hotels and restaurants.',
      'From our office at Doon IT Park, ESSOR works with Dehradun food businesses on certification, FSSAI compliance, hygiene audits and training.',
    ],
    industries: ['Bakery and confectionery', 'Beverages and packaged drinking water', 'Packaged and processed foods', 'Hotels, resorts and restaurants', 'Catering and institutional kitchens'],
    places: ['Selaqui', 'Dehradun city', 'Doiwala', 'Vikasnagar', 'Rishikesh', 'Mussoorie'],
    needs: ['ISO 22000, FSSC 22000 and HACCP certification', 'FSSAI licence compliance and hygiene rating readiness for hotels and restaurants', 'Food safety and hygiene training for kitchen and production staff', 'Internal audits and supplier audits'],
    standards: ['iso-22000', 'fssc-22000', 'haccp', 'fssai'],
    faqs: [
      CONSULT_FAQ('Dehradun and Selaqui'),
      {
        question: 'Can we visit your office in Dehradun?',
        answer: 'Yes. ESSOR is at Doon IT Park, Sahastradhara Road, Dehradun. Please call or WhatsApp +91 63958 43850 to fix a time.',
      },
    ],
    nearby: ['haridwar', 'delhi-ncr'],
  },
  {
    slug: 'haridwar',
    name: 'Haridwar',
    altNames: ['SIDCUL', 'Roorkee'],
    state: 'Uttarakhand',
    kind: 'City',
    intro: [
      'Haridwar\'s SIDCUL industrial estate is one of Uttarakhand\'s largest manufacturing hubs, with FMCG, food, beverage and herbal product makers supplying brands across India. Roorkee and Bhagwanpur add many more units nearby.',
      'ESSOR helps Haridwar manufacturers achieve and keep FSSC 22000, BRCGS and ISO 22000 certification, handle customer audits and train their teams.',
    ],
    industries: ['FMCG and packaged foods', 'Herbal, ayurvedic and health foods', 'Beverages and juices', 'Confectionery and snacks', 'Contract manufacturing for brands', 'Food packaging'],
    places: ['SIDCUL Haridwar', 'Bahadrabad', 'Roorkee', 'Bhagwanpur'],
    needs: ['FSSC 22000 or BRCGS for brand owners and retailers', 'Customer and second-party audits', 'Allergen, food fraud and food defence programmes', 'Internal auditor training for QA teams'],
    standards: ['fssc-22000', 'brcgs', 'iso-22000', 'haccp'],
    faqs: [
      CONSULT_FAQ('Haridwar, SIDCUL, Roorkee and Bhagwanpur'),
      {
        question: 'We already have ISO 22000. Can we move to FSSC 22000?',
        answer: 'Yes. ISO 22000 is the core of FSSC 22000, so you add the sector prerequisite programme standard and the scheme\'s additional requirements. A gap assessment shows exactly what is left.',
      },
    ],
    nearby: ['dehradun', 'delhi-ncr'],
  },
  {
    slug: 'delhi-ncr',
    name: 'Delhi NCR',
    altNames: ['Delhi', 'Gurugram', 'Noida', 'Faridabad', 'Ghaziabad'],
    state: 'Delhi NCR',
    kind: 'Region',
    intro: [
      'Delhi NCR is India\'s largest food market and a major manufacturing, import and distribution hub. Factories in Narela, Bawana, Okhla, Noida, Greater Noida, Faridabad, Gurugram, Manesar and Ghaziabad feed brands, retailers, airlines and caterers across the country.',
      'ESSOR works with NCR food manufacturers, importers, central kitchens and hospitality businesses on certification, audits and team training.',
    ],
    industries: ['Packaged and processed foods', 'Central kitchens, catering and cloud kitchens', 'Food importers and distributors', 'Dairy, bakery and confectionery', 'Hotels and restaurants'],
    places: ['Delhi (Narela, Bawana, Okhla)', 'Noida and Greater Noida', 'Gurugram and Manesar', 'Faridabad', 'Ghaziabad'],
    needs: ['FSSC 22000, ISO 22000 and BRCGS certification', 'FSSAI central and state licence compliance', 'Hygiene audits for kitchens and catering', 'Supplier and vendor audits for brands and retailers'],
    standards: ['fssc-22000', 'iso-22000', 'brcgs', 'fssai'],
    faqs: [CONSULT_FAQ('Delhi, Noida, Gurugram, Faridabad and Ghaziabad')],
    nearby: ['sonipat', 'panipat', 'haridwar'],
  },
  {
    slug: 'punjab',
    name: 'Punjab',
    altNames: ['Ludhiana', 'Mohali', 'Amritsar', 'Jalandhar'],
    state: 'Punjab',
    kind: 'State',
    intro: [
      'Punjab\'s food industry is built on its farms: dairy, rice, wheat products, fruit and vegetable processing and a large export trade. Ludhiana, Mohali, Amritsar and Jalandhar are its main manufacturing centres.',
      'ESSOR helps Punjab food processors and exporters get certified, meet buyer and FSSAI requirements and train their teams.',
    ],
    industries: ['Dairy and milk products', 'Rice and wheat products', 'Frozen fruit and vegetables', 'Bakery, snacks and sweets', 'Export processing'],
    places: ['Ludhiana', 'Mohali', 'Amritsar', 'Jalandhar', 'Patiala'],
    needs: ['GFSI certification (FSSC 22000, BRCGS) for export buyers', 'Export approvals and documentation', 'HACCP for dairy and frozen food lines', 'FSSAI compliance'],
    standards: ['fssc-22000', 'brcgs', 'haccp', 'eia'],
    faqs: [CONSULT_FAQ('Ludhiana, Mohali, Amritsar and Jalandhar')],
    nearby: ['panipat', 'delhi-ncr'],
  },
  {
    slug: 'maharashtra',
    name: 'Maharashtra',
    altNames: ['Mumbai', 'Nashik', 'Nagpur', 'Aurangabad'],
    state: 'Maharashtra',
    kind: 'State',
    intro: [
      'Maharashtra is one of India\'s largest food processing states, from Mumbai\'s food brands and ports to Nashik\'s grapes and onions, Nagpur\'s oranges and the dairy and sugar belts of western Maharashtra. MIDC industrial areas across the state host thousands of food units.',
      'ESSOR supports Maharashtra food manufacturers and exporters with certification, audit readiness, export compliance and training.',
    ],
    industries: ['Fruit and vegetable processing and export', 'Dairy and sugar', 'Spices, ready-to-eat and frozen foods', 'Wine and beverages', 'Bakery and snacks'],
    places: ['Mumbai and Thane', 'Pune', 'Nashik', 'Nagpur', 'Chhatrapati Sambhajinagar (Aurangabad)', 'Kolhapur and Satara'],
    needs: ['BRCGS and FSSC 22000 for export and retail buyers', 'US FDA FSMA and export market requirements', 'Traceability and recall systems for fresh produce', 'FSSAI compliance and team training'],
    standards: ['brcgs', 'fssc-22000', 'us-fda-fsma', 'eia'],
    faqs: [
      CONSULT_FAQ('Mumbai, Pune, Nashik, Nagpur and across Maharashtra'),
      {
        question: 'Do you help with exports to the US?',
        answer: 'Yes. ESSOR helps exporters understand and prepare for US FDA FSMA requirements alongside GFSI certification such as BRCGS or FSSC 22000.',
      },
    ],
    nearby: ['pune', 'madhya-pradesh'],
  },
  {
    slug: 'pune',
    name: 'Pune',
    altNames: ['Chakan', 'Ranjangaon', 'Baramati'],
    state: 'Maharashtra',
    kind: 'City',
    intro: [
      'Pune and its industrial belts at Chakan, Ranjangaon and Baramati host food multinationals, dairies, bakeries and snack makers, along with a large base of food technology graduates.',
      'ESSOR works with Pune food manufacturers on FSSC 22000, ISO 22000 and BRCGS certification and audits, and trains both working professionals and students.',
    ],
    industries: ['Dairy', 'Bakery, biscuits and confectionery', 'Snacks and ready-to-eat foods', 'Beverages', 'Ingredients and flavours'],
    places: ['Pune city', 'Chakan', 'Ranjangaon', 'Baramati', 'Talegaon'],
    needs: ['FSSC 22000 and ISO 22000 certification and surveillance audits', 'Internal audits and supplier audits', 'Internal auditor training for QA teams', 'Job-oriented food safety courses for students'],
    standards: ['fssc-22000', 'iso-22000', 'brcgs', 'haccp'],
    faqs: [CONSULT_FAQ('Pune, Chakan, Ranjangaon and Baramati')],
    nearby: ['maharashtra'],
  },
  {
    slug: 'madhya-pradesh',
    name: 'Madhya Pradesh',
    altNames: ['Bhopal', 'Pithampur', 'Dewas', 'Jabalpur', 'Gwalior'],
    state: 'Madhya Pradesh',
    kind: 'State',
    intro: [
      'Madhya Pradesh is India\'s leading soybean state and a major producer of wheat, pulses and spices. Its food industry spans soy processing, flour milling, dairy, namkeen and spices, concentrated around Indore, Pithampur, Dewas, Bhopal, Jabalpur and Gwalior.',
      'ESSOR helps Madhya Pradesh food processors and exporters with certification, buyer audits, FSSAI compliance and training.',
    ],
    industries: ['Soybean processing and soy foods', 'Flour, pulses and grain processing', 'Namkeen and snacks', 'Dairy', 'Spices'],
    places: ['Indore', 'Pithampur', 'Dewas', 'Bhopal', 'Jabalpur', 'Gwalior'],
    needs: ['FSSC 22000 and BRCGS for export and brand customers', 'HACCP and GMP for processing plants', 'Supplier approval and traceability systems', 'FSSAI compliance'],
    standards: ['fssc-22000', 'brcgs', 'haccp', 'gmp-ghp'],
    faqs: [CONSULT_FAQ('Indore, Pithampur, Dewas, Bhopal and across Madhya Pradesh')],
    nearby: ['indore', 'maharashtra'],
  },
  {
    slug: 'indore',
    name: 'Indore',
    altNames: ['Pithampur', 'Sanwer Road'],
    state: 'Madhya Pradesh',
    kind: 'City',
    intro: [
      'Indore is famous across India for its namkeen and snack industry, and is also a centre for soy processing, spices and packaged foods. Units on Sanwer Road and in nearby Pithampur supply markets across the country and abroad.',
      'ESSOR helps Indore food manufacturers get certified, satisfy retail and export buyers, and keep their teams audit-ready.',
    ],
    industries: ['Namkeen and snacks', 'Soy processing', 'Spices and masalas', 'Confectionery and sweets', 'Packaged foods'],
    places: ['Indore city', 'Sanwer Road', 'Pithampur', 'Dewas'],
    needs: ['FSSC 22000 or BRCGS for modern retail and export', 'Frying oil management, allergen and foreign matter control', 'Labelling and packaging compliance', 'FSSAI licence compliance and training'],
    standards: ['fssc-22000', 'brcgs', 'haccp', 'fssai'],
    faqs: [CONSULT_FAQ('Indore, Sanwer Road and Pithampur')],
    nearby: ['madhya-pradesh', 'maharashtra'],
  },
];

export const getServiceArea = (slug: string) => SERVICE_AREAS.find((a) => a.slug === slug);
