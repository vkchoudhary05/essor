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
  /** Replaces the usual search title. */
  seoTitle?: string;
  extraKeywords?: string[];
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
    seoTitle: 'Food Safety & ISO Certification Consultant in Dehradun | ESSOR',
    extraKeywords: ['ISO certification in Dehradun', 'ISO consultant Dehradun', 'ISO 9001 certification Dehradun', 'ISO 14001 Dehradun', 'ISO 45001 Dehradun', 'ISO 22000 certification Dehradun'],
    state: 'Uttarakhand',
    kind: 'City',
    intro: [
      'Dehradun is ESSOR\'s home base. The Selaqui industrial area and the city\'s growing hospitality trade are home to bakeries, beverage makers, packaged food units, hotels and restaurants.',
      'From our office at Doon IT Park, ESSOR works with Dehradun businesses on food safety and ISO certification (ISO 22000, FSSC 22000, ISO 9001, ISO 14001 and ISO 45001), FSSAI compliance, hygiene audits and training.',
    ],
    industries: ['Bakery and confectionery', 'Beverages and packaged drinking water', 'Packaged and processed foods', 'Hotels, resorts and restaurants', 'Catering and institutional kitchens'],
    places: ['Selaqui', 'Dehradun city', 'Doiwala', 'Vikasnagar', 'Rishikesh', 'Mussoorie'],
    needs: ['ISO 22000, FSSC 22000 and HACCP certification', 'ISO 9001, ISO 14001 and ISO 45001 certification for manufacturers and service companies', 'FSSAI licence compliance and hygiene rating readiness for hotels and restaurants', 'Food safety and hygiene training for kitchen and production staff', 'Internal audits and supplier audits'],
    standards: ['iso-22000', 'fssc-22000', 'haccp', 'fssai', 'iso-9001', 'iso-14001', 'iso-45001'],
    faqs: [
      CONSULT_FAQ('Dehradun and Selaqui'),
      {
        question: 'Do you help with ISO certification in Dehradun?',
        answer: 'Yes. Along with food safety standards, ESSOR helps Dehradun organisations prepare for ISO 9001 (quality), ISO 14001 (environment) and ISO 45001 (health and safety): gap assessment, documentation, internal audit and support through the certification audit by an accredited certification body.',
      },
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
    nearby: ['delhi', 'gurugram', 'noida', 'sonipat'],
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
    nearby: ['chandigarh', 'panipat', 'delhi-ncr'],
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
    nearby: ['mumbai', 'pune', 'madhya-pradesh'],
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
    nearby: ['mumbai', 'maharashtra'],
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
  {
    slug: 'delhi',
    name: 'Delhi',
    altNames: ['New Delhi', 'Narela', 'Bawana', 'Okhla'],
    state: 'Delhi',
    kind: 'City',
    intro: [
      'Delhi is one of India\'s biggest food markets and trading centres. Its industrial areas at Narela, Bawana and Okhla host food processors, bakeries and packaging units, and the city is a hub for food importers, distributors, caterers, restaurants and cloud kitchens. Azadpur Mandi is one of the largest fruit and vegetable wholesale markets in Asia.',
      'ESSOR helps Delhi food businesses with FSSC 22000, ISO 22000, BRCGS and HACCP certification, FSSAI compliance, hygiene audits for kitchens and caterers, and staff training.',
    ],
    industries: ['Food importers and distributors', 'Catering, central kitchens and cloud kitchens', 'Restaurants and hotels', 'Bakery, sweets and confectionery', 'Packaged and processed foods'],
    places: ['Narela', 'Bawana', 'Okhla', 'Mayapuri', 'Wazirpur', 'Central and South Delhi'],
    needs: ['FSSAI central and state licence compliance, including for importers', 'ISO 22000 and HACCP for caterers and central kitchens', 'Hygiene audits and staff training for restaurants and cloud kitchens', 'FSSC 22000 or BRCGS for manufacturers supplying brands'],
    standards: ['fssai', 'iso-22000', 'haccp', 'fssc-22000'],
    faqs: [
      CONSULT_FAQ('Delhi (Narela, Bawana, Okhla and across the city)'),
      {
        question: 'We run a cloud kitchen in Delhi. Do we need HACCP?',
        answer: 'Every food business needs an FSSAI licence or registration and must follow its hygiene requirements. HACCP and ISO 22000 go further and are often asked for by aggregators, corporate clients and larger customers. ESSOR can assess where you stand.',
      },
    ],
    nearby: ['gurugram', 'noida', 'delhi-ncr', 'sonipat'],
  },
  {
    slug: 'gurugram',
    name: 'Gurugram',
    altNames: ['Gurgaon', 'Manesar'],
    titleName: 'Gurugram (Gurgaon)',
    state: 'Haryana',
    kind: 'City',
    intro: [
      'Gurugram is home to the head offices of many food, beverage and restaurant brands, along with hotels, corporate caterers and central kitchens. Manufacturing and warehousing in Manesar and along the Delhi–Jaipur highway supply the whole NCR.',
      'ESSOR supports Gurugram brands and their manufacturing sites with certification, supplier audits, kitchen hygiene audits and team training.',
    ],
    industries: ['Food and beverage brand head offices', 'Hotels, corporate catering and central kitchens', 'Quick-service restaurant chains', 'Food manufacturing and warehousing', 'Food importers and e-commerce'],
    places: ['Gurugram city', 'Manesar and IMT Manesar', 'Sohna', 'Udyog Vihar'],
    needs: ['Supplier and co-manufacturer audits for brand owners', 'FSSC 22000, ISO 22000 and BRCGS certification for manufacturing sites', 'HACCP and hygiene audits for central kitchens and restaurant chains', 'Food safety training for QA and operations teams'],
    standards: ['fssc-22000', 'iso-22000', 'brcgs', 'haccp'],
    faqs: [
      CONSULT_FAQ('Gurugram and Manesar'),
      {
        question: 'Can you audit our suppliers and co-manufacturers?',
        answer: 'Yes. ESSOR carries out second-party supplier audits against your requirements or a standard such as FSSC 22000, BRCGS or FSSAI Schedule 4, and reports findings and corrective actions.',
      },
    ],
    nearby: ['delhi', 'noida', 'delhi-ncr'],
  },
  {
    slug: 'noida',
    name: 'Noida',
    altNames: ['Greater Noida', 'Ghaziabad'],
    state: 'Uttar Pradesh',
    kind: 'City',
    intro: [
      'Noida and Greater Noida have grown into a major manufacturing base on Delhi\'s eastern side. Food processors, dairies, confectionery makers, packaging manufacturers and exporters operate from their industrial sectors, with Ghaziabad close by.',
      'ESSOR helps Noida and Greater Noida food businesses get certified, pass customer and FSSAI audits and train their teams.',
    ],
    industries: ['Packaged and processed foods', 'Dairy and confectionery', 'Food packaging material', 'Export processing', 'Catering and central kitchens'],
    places: ['Noida', 'Greater Noida', 'Ghaziabad', 'Sahibabad'],
    needs: ['FSSC 22000 or BRCGS for brand owners and export buyers', 'BRCGS Packaging or FSSC 22000 for packaging manufacturers', 'FSSAI compliance and inspections', 'Internal auditor and HACCP training'],
    standards: ['fssc-22000', 'brcgs', 'haccp', 'fssai'],
    faqs: [CONSULT_FAQ('Noida, Greater Noida and Ghaziabad')],
    nearby: ['delhi', 'gurugram', 'delhi-ncr'],
  },
  {
    slug: 'chandigarh',
    name: 'Chandigarh',
    altNames: ['Mohali', 'Panchkula', 'Zirakpur', 'Baddi'],
    titleName: 'Chandigarh, Mohali & Panchkula',
    state: 'Chandigarh Tricity',
    kind: 'City',
    intro: [
      'The Chandigarh tricity of Chandigarh, Mohali and Panchkula, with the Zirakpur and Derabassi belt and the Baddi industrial area nearby, is a growing base for dairy, bakery, beverage and FMCG manufacturing, along with a busy hotel and restaurant trade.',
      'ESSOR works with tricity and Baddi food businesses on certification, audits, FSSAI compliance and training, on site and online.',
    ],
    industries: ['Dairy and milk products', 'Bakery and confectionery', 'Beverages', 'FMCG and contract manufacturing', 'Hotels, restaurants and catering'],
    places: ['Chandigarh', 'Mohali', 'Panchkula', 'Zirakpur and Derabassi', 'Baddi (Himachal Pradesh)'],
    needs: ['FSSC 22000 and ISO 22000 certification', 'HACCP for dairy and beverage lines', 'Hygiene audits for hotels and restaurants', 'FSSAI compliance and staff training'],
    standards: ['fssc-22000', 'iso-22000', 'haccp', 'fssai'],
    faqs: [CONSULT_FAQ('Chandigarh, Mohali, Panchkula, Zirakpur and Baddi')],
    nearby: ['punjab', 'panipat', 'dehradun'],
  },
  {
    slug: 'lucknow',
    name: 'Lucknow',
    altNames: ['Kanpur', 'Unnao'],
    state: 'Uttar Pradesh',
    kind: 'City',
    intro: [
      'Uttar Pradesh is India\'s largest milk-producing state, and Lucknow, Kanpur and Unnao are at the centre of its dairy, flour, sweets, bakery and packaged food industry, alongside a large hotel and catering trade.',
      'ESSOR helps Lucknow and Kanpur food businesses get certified, meet FSSAI requirements and train their teams.',
    ],
    industries: ['Dairy and milk products', 'Flour and grain processing', 'Sweets, bakery and namkeen', 'Packaged foods', 'Hotels and catering'],
    places: ['Lucknow', 'Kanpur', 'Unnao', 'Barabanki'],
    needs: ['ISO 22000 and FSSC 22000 for dairies and processors', 'HACCP for sweets and bakery production', 'FSSAI licence compliance and inspection readiness', 'Food safety and hygiene training'],
    standards: ['iso-22000', 'fssc-22000', 'haccp', 'fssai'],
    faqs: [CONSULT_FAQ('Lucknow, Kanpur and Unnao')],
    nearby: ['noida', 'delhi-ncr'],
  },
  {
    slug: 'jaipur',
    name: 'Jaipur',
    altNames: ['Sitapura', 'Vishwakarma Industrial Area'],
    state: 'Rajasthan',
    kind: 'City',
    intro: [
      'Rajasthan is one of India\'s leading producers of seed spices such as cumin and coriander, and Jaipur is its main food business centre. Industrial areas such as Sitapura and the Vishwakarma Industrial Area host spice, namkeen, edible oil, dairy and bakery units.',
      'ESSOR helps Jaipur food businesses with certification, export readiness, FSSAI compliance and training.',
    ],
    industries: ['Spices and masalas', 'Namkeen and snacks', 'Edible oil', 'Dairy', 'Bakery and sweets'],
    places: ['Sitapura', 'Vishwakarma Industrial Area (VKI)', 'Jaipur city'],
    needs: ['BRCGS, FSSC 22000 and export requirements for spice exporters', 'Contaminant and foreign matter control', 'Labelling and FSSAI compliance', 'HACCP and internal auditor training'],
    standards: ['brcgs', 'fssc-22000', 'haccp', 'us-fda-fsma'],
    faqs: [CONSULT_FAQ('Jaipur (Sitapura, VKI and the city)')],
    nearby: ['delhi-ncr', 'gurugram'],
  },
  {
    slug: 'mumbai',
    name: 'Mumbai',
    altNames: ['Thane', 'Navi Mumbai', 'Bhiwandi'],
    state: 'Maharashtra',
    kind: 'City',
    intro: [
      'Mumbai, Thane and Navi Mumbai form one of India\'s biggest food business regions: head offices of national food brands, the country\'s busiest container port for food imports and exports, large warehousing in Bhiwandi and manufacturing in the MIDC areas of Thane and Navi Mumbai.',
      'ESSOR supports Mumbai region food manufacturers, exporters, importers and brands with certification, audits and training.',
    ],
    industries: ['Food brand head offices', 'Food import and export', 'Spices, ready-to-eat and frozen foods', 'Bakery, confectionery and beverages', 'Warehousing and distribution', 'Hotels and catering'],
    places: ['Mumbai', 'Thane', 'Navi Mumbai (TTC and Taloja MIDC)', 'Bhiwandi', 'Vasai–Virar'],
    needs: ['BRCGS and FSSC 22000 for export and retail buyers', 'US FDA FSMA and export market requirements', 'Storage and distribution certification for warehouses', 'Supplier audits and team training'],
    standards: ['brcgs', 'fssc-22000', 'us-fda-fsma', 'eia'],
    faqs: [CONSULT_FAQ('Mumbai, Thane and Navi Mumbai')],
    nearby: ['pune', 'maharashtra'],
  },
  {
    slug: 'bengaluru',
    name: 'Bengaluru',
    altNames: ['Bangalore', 'Peenya', 'Bommasandra'],
    titleName: 'Bengaluru (Bangalore)',
    state: 'Karnataka',
    kind: 'City',
    intro: [
      'Bengaluru combines established food manufacturing in areas such as Peenya, Bommasandra and Doddaballapur with India\'s busiest food startup scene. Karnataka is also India\'s largest coffee-producing state.',
      'ESSOR helps Bengaluru food manufacturers, startups and brands build food safety systems that pass certification and customer audits, and trains their teams.',
    ],
    industries: ['Food and beverage startups', 'Bakery, snacks and ready-to-eat foods', 'Coffee, tea and beverages', 'Dairy', 'Cloud kitchens and catering'],
    places: ['Peenya', 'Bommasandra', 'Doddaballapur', 'Hosur Road', 'Whitefield'],
    needs: ['Building a food safety system from scratch for startups', 'FSSC 22000 or ISO 22000 for retail and modern trade', 'Co-manufacturer audits for brands without their own factories', 'FSSAI licensing, labelling and team training'],
    standards: ['fssc-22000', 'iso-22000', 'haccp', 'fssai'],
    faqs: [
      CONSULT_FAQ('Bengaluru (Peenya, Bommasandra, Doddaballapur and across the city)'),
      {
        question: 'We are a food startup using a co-manufacturer. What do we need?',
        answer: 'You remain responsible for your product. ESSOR can audit your co-manufacturer, review labels and specifications, and help you set up the supplier approval and complaint handling a brand owner needs.',
      },
    ],
    nearby: ['chennai', 'hyderabad'],
  },
  {
    slug: 'hyderabad',
    name: 'Hyderabad',
    altNames: ['Secunderabad', 'Medchal', 'Patancheru'],
    state: 'Telangana',
    kind: 'City',
    intro: [
      'Hyderabad and its industrial belts such as Medchal and Patancheru host poultry, dairy, rice, spice, bakery and ready-to-eat manufacturers, alongside a large hotel and catering trade.',
      'ESSOR supports Hyderabad food businesses with certification, audit readiness, FSSAI compliance and training.',
    ],
    industries: ['Poultry and meat processing', 'Dairy', 'Rice, spices and ready-to-eat foods', 'Bakery and confectionery', 'Hotels and catering'],
    places: ['Hyderabad', 'Secunderabad', 'Medchal', 'Patancheru', 'Shamshabad'],
    needs: ['FSSC 22000, ISO 22000 and BRCGS certification', 'HACCP for meat, poultry and dairy processing', 'Halal requirements for meat and export', 'FSSAI compliance and team training'],
    standards: ['fssc-22000', 'iso-22000', 'haccp', 'halal'],
    faqs: [CONSULT_FAQ('Hyderabad, Medchal and Patancheru')],
    nearby: ['bengaluru', 'chennai'],
  },
  {
    slug: 'chennai',
    name: 'Chennai',
    altNames: ['Ambattur', 'Sriperumbudur'],
    state: 'Tamil Nadu',
    kind: 'City',
    intro: [
      'Chennai is a major port and manufacturing centre for South India. Food processors, seafood and spice exporters, dairies and ready-to-eat makers operate from Ambattur, Guindy, Sriperumbudur and the surrounding belts.',
      'ESSOR helps Chennai food businesses meet export, retail and FSSAI requirements through certification, audits and training.',
    ],
    industries: ['Seafood processing and export', 'Spices and ready-to-eat foods', 'Dairy', 'Bakery and snacks', 'Hotels and catering'],
    places: ['Ambattur', 'Guindy', 'Sriperumbudur', 'Chennai port area'],
    needs: ['BRCGS and FSSC 22000 for export buyers', 'Export approvals (EIA / EIC) and US FDA requirements', 'HACCP for seafood and ready-to-eat lines', 'FSSAI compliance and team training'],
    standards: ['brcgs', 'fssc-22000', 'eia', 'us-fda-fsma'],
    faqs: [CONSULT_FAQ('Chennai, Ambattur, Guindy and Sriperumbudur')],
    nearby: ['bengaluru', 'hyderabad'],
  },
  {
    slug: 'ahmedabad',
    name: 'Ahmedabad',
    altNames: ['Sanand', 'Changodar', 'Anand'],
    state: 'Gujarat',
    kind: 'City',
    intro: [
      'Ahmedabad is the commercial centre of Gujarat\'s food industry, with snack and namkeen makers, spice and edible oil processors and exporters in Sanand, Changodar and the GIDC estates, and India\'s best-known dairy belt around Anand nearby.',
      'ESSOR supports Ahmedabad and Gujarat food businesses with certification, export readiness, audits and training.',
    ],
    industries: ['Snacks and namkeen', 'Dairy', 'Spices and edible oil', 'Ready-to-eat and frozen foods', 'Export processing'],
    places: ['Ahmedabad', 'Sanand', 'Changodar', 'Naroda and Vatva GIDC', 'Anand'],
    needs: ['FSSC 22000 and BRCGS for retail and export', 'US FDA FSMA and export market requirements', 'HACCP and allergen control for snack lines', 'FSSAI compliance and training'],
    standards: ['fssc-22000', 'brcgs', 'us-fda-fsma', 'haccp'],
    faqs: [CONSULT_FAQ('Ahmedabad, Sanand, Changodar and across Gujarat')],
    nearby: ['mumbai', 'jaipur'],
  },
  {
    slug: 'kolkata',
    name: 'Kolkata',
    altNames: ['Howrah', 'Dankuni'],
    state: 'West Bengal',
    kind: 'City',
    intro: [
      'Kolkata has long been a centre of India\'s tea trade and is East India\'s main food business hub, with sweets, bakery, rice, frozen seafood and packaged food manufacturers in and around Howrah and Dankuni.',
      'ESSOR helps Kolkata food businesses with certification, export readiness, FSSAI compliance and training, on site and online.',
    ],
    industries: ['Tea', 'Sweets and bakery', 'Rice and grain processing', 'Frozen seafood export', 'Packaged foods'],
    places: ['Kolkata', 'Howrah', 'Dankuni'],
    needs: ['FSSC 22000 and ISO 22000 certification', 'Export requirements for seafood and tea', 'HACCP for sweets and bakery production', 'FSSAI compliance and training'],
    standards: ['fssc-22000', 'iso-22000', 'haccp', 'eia'],
    faqs: [CONSULT_FAQ('Kolkata, Howrah and Dankuni')],
    nearby: ['lucknow'],
  },
];

export const getServiceArea = (slug: string) => SERVICE_AREAS.find((a) => a.slug === slug);
