/**
 * Build step: writes one ready-made HTML file per public page into dist/seo/, and dist/sitemap.xml.
 *
 * The site is a single-page app, so without this every address returns the same index.html with
 * the home page's title. Google can run JavaScript, but slowly and not always; link previews
 * (WhatsApp, LinkedIn) and other search engines never do. Each file here is dist/index.html with
 * that page's own title, description, canonical link, social tags, structured data and readable
 * text. The app then starts as usual and replaces the text inside #root.
 *
 * public/.htaccess sends /training to seo/training.html, /standards/haccp to
 * seo/standards__haccp.html, /training/haccp-level-3 to seo/training__haccp-level-3.html and / to
 * seo/home.html. Every other address still gets index.html.
 *
 * Course pages use the live course list from the API. If the API cannot be reached during the
 * build, course pages are skipped (the app still shows them) rather than built from stale data.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import {
  INDIA_SEO,
  SITE_URL,
  standardSeo,
  courseSeo,
  guideSeo,
  areaSeo,
  courseDisplayTitle,
  courseModeLabel,
  type PageSeo,
} from './src/data/seoPages';
import { AUDIT_STANDARDS, getStandardFaqs, type AuditStandard } from './src/data/standardsData';
import { GUIDES, type Guide } from './src/data/guides';
import { SERVICE_AREAS, type ServiceArea } from './src/data/locations';
import { GAP_ASSESSMENT } from './src/data/gapAssessment';
import { STUDENTS } from './src/data/students';
import type { TrainingCourse } from './src/types';

const COURSES_API = process.env.SEO_COURSES_API || 'https://api.essorcompliance.com/api/v1/courses';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** JSON for a <script> tag: "</" must never appear inside it. */
const jsonForScript = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

const ORG_ID = `${SITE_URL}/#organization`;
const ORG_REF = { '@type': 'Organization', '@id': ORG_ID, name: 'ESSOR Compliance Solutions', url: `${SITE_URL}/` };

const PAGE_LABELS: Record<string, string> = {
  '/': 'Home',
  '/services': 'Food Safety Audit Services',
  '/standards': 'Certifications & Standards',
  '/training': 'Food Safety Training Courses',
  '/guides': 'Food Safety Guides',
  '/areas-we-serve': 'Areas We Serve',
  '/food-safety-gap-assessment': 'Gap Assessment',
  '/food-safety-courses-for-students': 'Courses for Students',
  '/our-process': 'Our Process',
  '/digital-compliance': 'Digital Compliance',
  '/verify-certificate': 'Verify a Certificate',
  '/about': 'About ESSOR',
  '/team': 'Our Team',
  '/contact': 'Contact',
  '/legal': 'Legal',
};

/** Pages worth a ready-made file (search results are per-query, so /search is left to the app). */
const STATIC_ROUTES = Object.keys(INDIA_SEO).filter((p) => p !== '/search');

type Page = {
  route: string;
  file: string;
  seo: PageSeo;
  h1: string;
  body: string;
  breadcrumb: { name: string; path: string }[];
  extraSchema: Record<string, unknown>[];
  /** For sitemap.xml (YYYY-MM-DD). */
  lastmod: string;
};

const list = (items: string[]) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;

function navHtml(): string {
  const links = Object.entries(PAGE_LABELS)
    .map(([p, label]) => `<a href="${p}">${esc(label)}</a>`)
    .join(' · ');
  return `<nav aria-label="Main">${links}</nav>`;
}

function standardsListHtml(): string {
  const items = AUDIT_STANDARDS.map(
    (s) => `<li><a href="/standards/${s.slug}">${esc(s.name)}</a> – ${esc(s.tagline)}</li>`
  ).join('');
  return `<h2>Certifications we help you achieve across India</h2><ul>${items}</ul>`;
}

function coursesListHtml(courses: TrainingCourse[]): string {
  if (!courses.length) return '';
  const items = courses
    .map((c) => `<li><a href="/training/${c.slug}">${esc(courseDisplayTitle(c))}</a> – ${esc(c.duration || 'Flexible')}. ${esc(c.summary)}</li>`)
    .join('');
  return `<h2>Food safety training courses</h2><ul>${items}</ul>`;
}

function guidesListHtml(): string {
  const items = GUIDES.map((g) => `<li><a href="/guides/${g.slug}">${esc(g.title)}</a> – ${esc(g.summary)}</li>`).join('');
  return `<h2>Food safety guides</h2><ul>${items}</ul>`;
}

const CONTACT_HTML =
  '<h2>Talk to a food safety consultant</h2>' +
  '<p>ESSOR Compliance Solutions works with food manufacturers, processors, exporters, hotels and ' +
  'restaurants across India, on site and online, including ' +
  SERVICE_AREAS.map((a) => `<a href="/food-safety-consultant/${a.slug}">${a.name}</a>`).join(', ') +
  '. Call ' +
  '<a href="tel:+916395843850">+91 63958 43850</a>, email ' +
  '<a href="mailto:business@essorcompliance.com">business@essorcompliance.com</a> or ' +
  '<a href="/contact">send an enquiry</a>.</p>';

/** ISO 8601 duration for "2 Days", "1 Day", "0.5 Day", "6 hours"; undefined if unclear. */
function isoDuration(text = ''): string | undefined {
  const days = text.match(/(\d+(?:\.\d+)?)\s*days?/i);
  if (days) {
    const n = Number(days[1]);
    return Number.isInteger(n) ? `P${n}D` : `PT${Math.round(n * 8)}H`;
  }
  const hours = text.match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)/i);
  return hours ? `PT${Math.round(Number(hours[1]))}H` : undefined;
}

const day = (iso?: string) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10) : undefined);

function staticPage(route: string, courses: TrainingCourse[], buildDay: string): Page {
  const seo = INDIA_SEO[route];
  const label = PAGE_LABELS[route] || seo.title.split('|')[0].trim();
  const isHome = route === '/';
  const h1 = isHome ? 'Food Safety Consultants in India' : seo.title.split('|')[0].trim();
  let body = `<p>${esc(seo.description)}</p>`;
  const extraSchema: Record<string, unknown>[] = [];

  if (route === '/training') {
    body += coursesListHtml(courses) + standardsListHtml();
    if (courses.length) {
      extraSchema.push({
        '@type': 'ItemList',
        '@id': `${SITE_URL}/training#courses`,
        name: 'Food safety training courses',
        itemListElement: courses.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/training/${c.slug}`, name: courseDisplayTitle(c) })),
      });
    }
  } else if (route === STUDENTS.route) {
    const S = STUDENTS;
    const used = new Set<string>();
    const steps = S.path
      .map((p) => {
        const items = courses.filter((c) => !used.has(c.slug) && p.match.test(`${c.title} ${c.slug}`));
        items.forEach((c) => used.add(c.slug));
        const links = items.map((c) => `<li><a href="/training/${c.slug}">${esc(courseDisplayTitle(c))}</a></li>`).join('');
        return `<li><strong>${esc(p.step)}: ${esc(p.title)}.</strong> ${esc(p.text)}${links ? `<ul>${links}</ul>` : ''}</li>`;
      })
      .join('');
    body =
      `<p>${esc(S.lead)}</p><h2>Who these courses are for</h2>${list(S.who)}` +
      `<h2>Why food safety training helps your career</h2>${S.why.map((p) => `<p>${esc(p)}</p>`).join('')}` +
      `<h2>Your learning path</h2><ol>${steps}</ol>` +
      `<h2>Roles these skills are used in</h2>${list(S.roles)}` +
      `<h2>A certificate you can prove</h2><p>Every ESSOR certificate has a unique number and QR code. <a href="/verify-certificate">Verify a certificate</a>.</p>` +
      `<h2>For colleges</h2>${list(S.college)}` +
      `<h2>Questions from students</h2>${S.faqs.map((f) => `<h3>${esc(f.question)}</h3><p>${esc(f.answer)}</p>`).join('')}` +
      `<p>Read next: <a href="/guides/how-to-become-food-safety-internal-auditor">How to become a food safety internal auditor</a> · <a href="/guides/haccp-7-principles-explained">The 7 principles of HACCP</a></p>`;
    extraSchema.push({
      '@type': 'FAQPage',
      '@id': `${SITE_URL}${route}#faq`,
      mainEntity: S.faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
    });
    if (courses.length) {
      extraSchema.push({
        '@type': 'ItemList',
        '@id': `${SITE_URL}${route}#courses`,
        name: 'Food safety courses for students',
        itemListElement: courses.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/training/${c.slug}`, name: courseDisplayTitle(c) })),
      });
    }
  } else if (route === GAP_ASSESSMENT.route) {
    const G = GAP_ASSESSMENT;
    body =
      `<p>${esc(G.lead)}</p><h2>What is a food safety gap assessment?</h2>${G.what.map((p) => `<p>${esc(p)}</p>`).join('')}` +
      `<h2>Gap assessments we carry out</h2>${G.standards.map((s) => `<h3><a href="/standards/${s.slug}">${esc(s.name)}</a></h3><p>${esc(s.text)}</p>`).join('')}` +
      `<h2>What you get</h2>${list(G.deliverables)}` +
      `<h2>How it works</h2><ol>${G.steps.map((s) => `<li><strong>${esc(s.title)}.</strong> ${esc(s.text)}</li>`).join('')}</ol>` +
      `<h2>Gap assessment questions</h2>${G.faqs.map((f) => `<h3>${esc(f.question)}</h3><p>${esc(f.answer)}</p>`).join('')}`;
    extraSchema.push(
      {
        '@type': 'Service',
        '@id': `${SITE_URL}${route}#service`,
        name: 'Food safety gap assessment',
        serviceType: 'Gap assessment and audit readiness for FSSC 22000, ISO 22000, BRCGS, HACCP and FSSAI',
        description: G.lead,
        provider: ORG_REF,
        areaServed: { '@type': 'Country', name: 'India' },
        url: `${SITE_URL}${route}`,
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_URL}${route}#faq`,
        mainEntity: G.faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
      }
    );
  } else if (route === '/areas-we-serve') {
    body += `<h2>Food safety consultants by area</h2><ul>${SERVICE_AREAS.map((a) => `<li><a href="/food-safety-consultant/${a.slug}">Food safety consultant in ${esc(a.name)}</a> (${esc(a.state)}) – ${esc(a.places.join(', '))}</li>`).join('')}</ul>`;
  } else if (route === '/guides') {
    body += guidesListHtml();
    extraSchema.push({
      '@type': 'ItemList',
      '@id': `${SITE_URL}/guides#guides`,
      name: 'Food safety guides',
      itemListElement: GUIDES.map((g, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/guides/${g.slug}`, name: g.title })),
    });
  } else {
    body += standardsListHtml();
    if (isHome) body += coursesListHtml(courses) + guidesListHtml();
  }
  body += CONTACT_HTML;

  return {
    route,
    file: isHome ? 'home.html' : `${route.slice(1)}.html`,
    seo,
    h1,
    body,
    breadcrumb: isHome ? [{ name: 'Home', path: '/' }] : [{ name: 'Home', path: '/' }, { name: label, path: route }],
    extraSchema,
    lastmod: buildDay,
  };
}

function standardPage(std: AuditStandard, courses: TrainingCourse[], buildDay: string): Page {
  const seo = standardSeo(std);
  const faqs = getStandardFaqs(std);
  const route = `/standards/${std.slug}`;
  const roadmap = std.essorRoadmap
    .map((r) => `<li><strong>${esc(r.phase)}:</strong> ${esc(r.action)} <em>Deliverable: ${esc(r.deliverable)}</em></li>`)
    .join('');
  const faqHtml = faqs.map((f) => `<h3>${esc(f.question)}</h3><p>${esc(f.answer)}</p>`).join('');
  const relatedGuides = GUIDES.filter((g) => g.relatedStandards.includes(std.slug));
  const codeWords = std.code.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 || /\d/.test(w));
  const relatedCourses = courses.filter((c) => {
    const text = `${c.title} ${c.slug}`.toLowerCase();
    return codeWords.length > 0 && codeWords.every((w) => text.includes(w));
  });

  const body = [
    `<p><strong>${esc(std.tagline)}</strong></p>`,
    `<p>${esc(std.shortDescription)}</p>`,
    `<p>${esc(std.fullOverview)}</p>`,
    `<h2>Who needs ${esc(std.code)} certification in India</h2>${list(std.targetIndustries)}`,
    std.keyClauses.length ? `<h2>${esc(std.code)} key requirements</h2>${list(std.keyClauses)}` : '',
    std.mandatoryDocumentation.length ? `<h2>Documents you will need for ${esc(std.code)}</h2>${list(std.mandatoryDocumentation)}` : '',
    roadmap ? `<h2>How ESSOR gets you ready for ${esc(std.code)}</h2><ol>${roadmap}</ol>` : '',
    std.typicalTimeline ? `<p><strong>Typical timeline:</strong> ${esc(std.typicalTimeline)}</p>` : '',
    relatedCourses.length
      ? `<h2>${esc(std.code)} training</h2><ul>${relatedCourses.map((c) => `<li><a href="/training/${c.slug}">${esc(courseDisplayTitle(c))}</a></li>`).join('')}</ul>`
      : '',
    relatedGuides.length
      ? `<h2>Guides</h2><ul>${relatedGuides.map((g) => `<li><a href="/guides/${g.slug}">${esc(g.title)}</a></li>`).join('')}</ul>`
      : '',
    faqHtml ? `<h2>${esc(std.code)} questions</h2>${faqHtml}` : '',
    `<p><a href="/food-safety-gap-assessment">${esc(std.code)} gap assessment: what it covers and how to book</a></p>`,
    CONTACT_HTML,
    `<p><a href="/standards">See all certifications</a></p>`,
  ].join('');

  const extraSchema: Record<string, unknown>[] = [
    {
      '@type': 'Service',
      '@id': `${SITE_URL}${route}#service`,
      name: `${std.code} certification consulting`,
      serviceType: `${std.code} audit readiness and certification support`,
      description: std.shortDescription,
      provider: ORG_REF,
      areaServed: { '@type': 'Country', name: 'India' },
      url: `${SITE_URL}${route}`,
    },
  ];
  if (faqs.length) {
    extraSchema.push({
      '@type': 'FAQPage',
      '@id': `${SITE_URL}${route}#faq`,
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: { '@type': 'Answer', text: f.answer },
      })),
    });
  }

  return {
    route,
    file: `standards__${std.slug}.html`,
    seo,
    h1: `${std.code} Certification Consultants in India`,
    body,
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'Certifications & Standards', path: '/standards' },
      { name: std.name, path: route },
    ],
    extraSchema,
    lastmod: buildDay,
  };
}

function coursePage(course: TrainingCourse, buildDay: string): Page {
  const seo = courseSeo(course);
  const name = courseDisplayTitle(course);
  const route = `/training/${course.slug}`;
  const url = `${SITE_URL}${route}`;
  const mode = courseModeLabel(course);
  const workload = isoDuration(course.duration);
  const price = course.price ?? course.originalPrice;

  const body = [
    `<p><strong>${esc(course.category)}</strong> · ${esc(course.duration || 'Flexible')} · ${esc(mode)}</p>`,
    `<p>${esc(course.summary)}</p>`,
    course.keyTopics.length ? `<h2>What you will learn</h2>${list(course.keyTopics)}` : '',
    course.targetAudience ? `<h2>Who should attend</h2><p>${esc(course.targetAudience)}</p>` : '',
    `<h2>Course format</h2><ul>` +
      `<li>Duration: ${esc(course.duration || 'Flexible')}</li>` +
      `<li>Next batch: ${esc(course.trainingDate || 'Upcoming batch, ask us for dates')}</li>` +
      (course.deliveryModes.length ? `<li>How it is run: ${esc(course.deliveryModes.join(', '))}</li>` : '') +
      (typeof price === 'number' ? `<li>Fee: ₹${price.toLocaleString('en-IN')} + 18% GST</li>` : '') +
      `<li>Certificate: ESSOR certificate after training and assessment, verifiable online</li></ul>`,
    CONTACT_HTML,
    `<p><a href="/training">See all training courses</a></p>`,
  ].join('');

  const courseNode: Record<string, unknown> = {
    '@type': 'Course',
    '@id': `${url}#course`,
    name,
    description: course.summary,
    url,
    inLanguage: 'en-IN',
    provider: ORG_REF,
    educationalCredentialAwarded: 'ESSOR certificate of training',
    hasCourseInstance: [
      {
        '@type': 'CourseInstance',
        courseMode: mode === 'Online & On-site' ? 'Blended' : mode === 'Online' ? 'Online' : 'Onsite',
        ...(workload ? { courseWorkload: workload } : {}),
      },
    ],
  };
  if (course.keyTopics.length) courseNode.teaches = course.keyTopics;
  if (course.targetAudience) courseNode.audience = { '@type': 'Audience', audienceType: course.targetAudience };
  if (typeof price === 'number') {
    courseNode.offers = [{ '@type': 'Offer', category: 'Paid', price, priceCurrency: 'INR', url }];
  }

  return {
    route,
    file: `training__${course.slug}.html`,
    seo,
    h1: name,
    body,
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'Food Safety Training Courses', path: '/training' },
      { name, path: route },
    ],
    extraSchema: [courseNode],
    lastmod: day(course.updatedAt) || buildDay,
  };
}

function areaPage(area: ServiceArea, buildDay: string): Page {
  const route = `/food-safety-consultant/${area.slug}`;
  const url = `${SITE_URL}${route}`;
  const standards = area.standards
    .map((slug) => AUDIT_STANDARDS.find((s) => s.slug === slug))
    .filter((s): s is AuditStandard => !!s);
  const nearby = area.nearby.map((slug) => SERVICE_AREAS.find((a) => a.slug === slug)).filter((a): a is ServiceArea => !!a);
  const placeType = area.kind === 'City' ? 'City' : area.kind === 'State' ? 'State' : 'Place';
  const body = [
    ...area.intro.map((p) => `<p>${esc(p)}</p>`),
    area.altNames?.length ? `<p>Also covering ${esc(area.altNames.join(', '))}.</p>` : '',
    `<h2>What ${esc(area.name)} food businesses ask us for</h2>${list(area.needs)}`,
    `<h2>Industries we work with in ${esc(area.name)}</h2>${list(area.industries)}`,
    `<h2>Areas covered</h2>${list(area.places)}`,
    `<h2>Certifications we support in ${esc(area.name)}</h2><ul>${standards.map((s) => `<li><a href="/standards/${s.slug}">${esc(s.code)} certification in ${esc(area.name)}</a></li>`).join('')}</ul>`,
    `<h2>Questions from ${esc(area.name)}</h2>${area.faqs.map((f) => `<h3>${esc(f.question)}</h3><p>${esc(f.answer)}</p>`).join('')}`,
    nearby.length ? `<h2>Nearby</h2><ul>${nearby.map((a) => `<li><a href="/food-safety-consultant/${a.slug}">Food safety consultant in ${esc(a.name)}</a></li>`).join('')}</ul>` : '',
    `<p>Call <a href="tel:+916395843850">+91 63958 43850</a>, email <a href="mailto:business@essorcompliance.com">business@essorcompliance.com</a> or <a href="/contact">send an enquiry</a>. <a href="/training">Training courses</a> run online and on site.</p>`,
    `<p><a href="/areas-we-serve">All areas we serve</a></p>`,
  ].join('');

  return {
    route,
    file: `food-safety-consultant__${area.slug}.html`,
    seo: areaSeo(area),
    h1: `Food Safety Consultant in ${area.name}`,
    body,
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'Areas We Serve', path: '/areas-we-serve' },
      { name: area.name, path: route },
    ],
    extraSchema: [
      {
        '@type': 'Service',
        '@id': `${url}#service`,
        name: `Food safety consulting in ${area.name}`,
        serviceType: 'Food safety certification consulting, audits and training',
        description: area.intro[0],
        provider: ORG_REF,
        areaServed: { '@type': placeType, name: area.state === area.name ? `${area.name}, India` : `${area.name}, ${area.state}, India` },
        url,
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: area.faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
      },
    ],
    lastmod: buildDay,
  };
}

function guidePage(guide: Guide, courses: TrainingCourse[]): Page {
  const route = `/guides/${guide.slug}`;
  const url = `${SITE_URL}${route}`;
  const sections = guide.sections
    .map((s) =>
      `<h2>${esc(s.heading)}</h2>` +
      s.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('') +
      (s.bullets ? list(s.bullets) : '')
    )
    .join('');
  const faqHtml = guide.faqs.map((f) => `<h3>${esc(f.question)}</h3><p>${esc(f.answer)}</p>`).join('');
  const related = guide.relatedStandards
    .map((slug) => AUDIT_STANDARDS.find((s) => s.slug === slug))
    .filter((s): s is AuditStandard => !!s)
    .map((s) => `<li><a href="/standards/${s.slug}">${esc(s.code)} certification</a></li>`)
    .join('');

  const extraSchema: Record<string, unknown>[] = [
    {
      '@type': 'Article',
      '@id': `${url}#article`,
      headline: guide.title,
      description: guide.description,
      datePublished: guide.published,
      dateModified: guide.updated,
      inLanguage: 'en-IN',
      author: ORG_REF,
      publisher: { ...ORG_REF, logo: { '@type': 'ImageObject', url: `${SITE_URL}/essor-logo.png` } },
      image: `${SITE_URL}/essor-logo.png`,
      mainEntityOfPage: { '@id': `${url}#webpage` },
      keywords: guide.keywords,
    },
  ];
  if (guide.faqs.length) {
    extraSchema.push({
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      mainEntity: guide.faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
    });
  }

  return {
    route,
    file: `guides__${guide.slug}.html`,
    seo: guideSeo(guide),
    h1: guide.title,
    body:
      `<p>By ESSOR Compliance Solutions · Updated ${esc(guide.updated)}</p><p>${esc(guide.description)}</p>` +
      sections +
      (faqHtml ? `<h2>Frequently asked questions</h2>${faqHtml}` : '') +
      (related ? `<h2>Related certifications</h2><ul>${related}</ul>` : '') +
      (() => {
        // Only link courses that are live (when the course list could be read).
        const live = new Set(courses.map((c) => c.slug));
        const items = (guide.relatedCourses || []).filter((c) => !courses.length || live.has(c.slug));
        return items.length ? `<h2>Related training</h2><ul>${items.map((c) => `<li><a href="/training/${c.slug}">${esc(c.title)}</a></li>`).join('')}</ul>` : '';
      })() +
      CONTACT_HTML +
      `<p><a href="/guides">More food safety guides</a></p>`,
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'Food Safety Guides', path: '/guides' },
      { name: guide.title, path: route },
    ],
    extraSchema,
    lastmod: guide.updated,
  };
}

/** Replaces the content="" (or href="") of the first tag that matches, and fails loudly if none. */
function setTag(html: string, tagPattern: RegExp, attr: 'content' | 'href', value: string): string {
  let found = false;
  const out = html.replace(tagPattern, (tag) => {
    found = true;
    return tag.replace(new RegExp(`${attr}="[^"]*"`), `${attr}="${esc(value)}"`);
  });
  if (!found) throw new Error(`seo-prerender: tag not found in index.html: ${tagPattern}`);
  return out;
}

const pageUrl = (route: string) => (route === '/' ? `${SITE_URL}/` : `${SITE_URL}${route}`);

export function renderPage(template: string, page: Page): string {
  const url = pageUrl(page.route);
  let html = template;

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(page.seo.title)}</title>`);
  html = setTag(html, /<meta name="description"[^>]*>/, 'content', page.seo.description);
  if (page.seo.keywords) html = setTag(html, /<meta name="keywords"[^>]*>/, 'content', page.seo.keywords);
  html = setTag(html, /<link rel="canonical"[^>]*>/, 'href', url);
  html = setTag(html, /<meta property="og:url"[^>]*>/, 'content', url);
  html = setTag(html, /<meta property="og:title"[^>]*>/, 'content', page.seo.title);
  html = setTag(html, /<meta property="og:description"[^>]*>/, 'content', page.seo.description);
  html = setTag(html, /<meta name="twitter:title"[^>]*>/, 'content', page.seo.title);
  html = setTag(html, /<meta name="twitter:description"[^>]*>/, 'content', page.seo.description);
  if (page.route.startsWith('/guides/')) {
    html = setTag(html, /<meta property="og:type"[^>]*>/, 'content', 'article');
  }

  // The home page's FAQ belongs to the home page only: drop it from the shared graph elsewhere.
  if (page.route !== '/') {
    html = html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/, (whole, json: string) => {
      try {
        const data = JSON.parse(json);
        if (Array.isArray(data['@graph'])) {
          data['@graph'] = data['@graph'].filter((n: { '@type'?: string }) => n['@type'] !== 'FAQPage');
        }
        return `<script type="application/ld+json">${jsonForScript(data)}</script>`;
      } catch {
        return whole;
      }
    });
  }

  // Same id as the one App.tsx keeps up to date. data-route tells the app this data belongs to the
  // address that was opened, so it keeps it instead of swapping in a shorter version.
  const pageSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: page.seo.title,
        description: page.seo.description,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@id': ORG_ID },
        breadcrumb: { '@id': `${url}#breadcrumb` },
        ...(page.lastmod ? { dateModified: page.lastmod } : {}),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: page.breadcrumb.map((b, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: b.name,
          item: pageUrl(b.path),
        })),
      },
      ...page.extraSchema,
    ],
  };
  html = html.replace(
    '</head>',
    `  <script type="application/ld+json" id="page-seo-schema" data-route="${esc(page.route)}">${jsonForScript(pageSchema)}</script>\n  </head>`
  );

  // Readable text for crawlers and link previews. Invisible to visitors (it would flash for a
  // split second before the app starts); React replaces it on load. Without JavaScript it shows.
  const content =
    `<style>.essor-prerender{opacity:0}</style><noscript><style>.essor-prerender{opacity:1}</style></noscript><div class="essor-prerender" style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:system-ui,sans-serif;line-height:1.6;color:#0F241C">` +
    `${navHtml()}<main><h1>${esc(page.h1)}</h1>${page.body}</main></div>`;
  const rootTag = /<div id="root"([^>]*)><\/div>/;
  if (!rootTag.test(html)) throw new Error('seo-prerender: <div id="root"></div> not found in index.html');
  html = html.replace(rootTag, `<div id="root"$1>${content}</div>`);

  return html;
}

export function allPages(courses: TrainingCourse[] = [], buildDay = new Date().toISOString().slice(0, 10)): Page[] {
  return [
    ...STATIC_ROUTES.map((r) => staticPage(r, courses, buildDay)),
    ...AUDIT_STANDARDS.map((s) => standardPage(s, courses, buildDay)),
    ...courses.map((c) => coursePage(c, buildDay)),
    ...GUIDES.map((g) => guidePage(g, courses)),
    ...SERVICE_AREAS.map((a) => areaPage(a, buildDay)),
  ];
}

export function sitemapXml(pages: Page[]): string {
  const urls = pages
    .filter((p) => p.route !== '/legal')
    .map((p) => `  <url>\n    <loc>${esc(pageUrl(p.route))}</loc>\n    <lastmod>${p.lastmod}</lastmod>\n  </url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/** Published courses from the live API, or [] if it cannot be reached (never fails the build). */
async function fetchCourses(warn: (msg: string) => void): Promise<TrainingCourse[]> {
  try {
    const res = await fetch(COURSES_API, { signal: AbortSignal.timeout(15000), headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json: unknown = await res.json();
    const items = Array.isArray(json)
      ? json
      : ((json as { data?: unknown; courses?: unknown }).data ?? (json as { courses?: unknown }).courses);
    if (!Array.isArray(items)) throw new Error('unexpected response shape');
    return (items as TrainingCourse[])
      .filter((c) => c && c.status === 'PUBLISHED' && typeof c.slug === 'string' && /^[a-z0-9-]+$/.test(c.slug) && c.title)
      .map((c) => ({ ...c, keyTopics: Array.isArray(c.keyTopics) ? c.keyTopics : [], deliveryModes: Array.isArray(c.deliveryModes) ? c.deliveryModes : [] }))
      .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
  } catch (err) {
    warn(`course pages skipped: could not read ${COURSES_API} (${(err as Error).message})`);
    return [];
  }
}

export function seoPrerender(): Plugin {
  let outDir = 'dist';
  return {
    name: 'essor-seo-prerender',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      const template = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
      const target = path.join(outDir, 'seo');
      fs.rmSync(target, { recursive: true, force: true });
      fs.mkdirSync(target, { recursive: true });
      const courses = await fetchCourses((msg) => this.warn(msg));
      const pages = allPages(courses);
      for (const page of pages) {
        fs.writeFileSync(path.join(target, page.file), renderPage(template, page));
      }
      fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemapXml(pages));
      this.info?.(
        `wrote ${pages.length} search-ready pages (${courses.length} courses, ${GUIDES.length} guides, ${SERVICE_AREAS.length} areas) to ${path.relative(process.cwd(), target)} and sitemap.xml`
      );
    },
  };
}
