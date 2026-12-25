/**
 * Build step: writes one ready-made HTML file per public page into dist/seo/.
 *
 * The site is a single-page app, so without this every address returns the same index.html with
 * the home page's title. Google can run JavaScript, but slowly and not always; link previews
 * (WhatsApp, LinkedIn) and other search engines never do. Each file here is dist/index.html with
 * that page's own title, description, canonical link, social tags, structured data and readable
 * text. The app then starts as usual and replaces the text inside #root.
 *
 * public/.htaccess sends /training to seo/training.html, /standards/haccp to
 * seo/standards__haccp.html, and / to seo/home.html. Every other address still gets index.html.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { INDIA_SEO, SITE_URL, standardSeo, type PageSeo } from './src/data/seoPages';
import { AUDIT_STANDARDS, getStandardFaqs, type AuditStandard } from './src/data/standardsData';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** JSON for a <script> tag: "</" must never appear inside it. */
const jsonForScript = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

const ORG_ID = `${SITE_URL}/#organization`;

const PAGE_LABELS: Record<string, string> = {
  '/': 'Home',
  '/services': 'Food Safety Audit Services',
  '/standards': 'Certifications & Standards',
  '/training': 'Food Safety Training',
  '/our-process': 'Our Process',
  '/digital-compliance': 'Digital Compliance',
  '/verify-certificate': 'Verify a Certificate',
  '/about': 'About ESSOR',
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
};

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

const CONTACT_HTML =
  '<h2>Talk to a food safety consultant</h2>' +
  '<p>ESSOR Compliance Solutions works with food manufacturers, processors, exporters, hotels and ' +
  'restaurants in every state of India, on site and online. Call <a href="tel:+916395843850">+91 63958 43850</a>, ' +
  'email <a href="mailto:business@essorcompliance.com">business@essorcompliance.com</a> or ' +
  '<a href="/contact">send an enquiry</a>.</p>';

function staticPage(route: string): Page {
  const seo = INDIA_SEO[route];
  const label = PAGE_LABELS[route] || seo.title.split('|')[0].trim();
  const isHome = route === '/';
  return {
    route,
    file: isHome ? 'home.html' : `${route.slice(1)}.html`,
    seo,
    h1: isHome ? 'Food Safety Audit & Compliance Consultants in India' : seo.title.split('|')[0].trim(),
    body: `<p>${esc(seo.description)}</p>${standardsListHtml()}${CONTACT_HTML}`,
    breadcrumb: isHome ? [{ name: 'Home', path: '/' }] : [{ name: 'Home', path: '/' }, { name: label, path: route }],
    extraSchema: [],
  };
}

function standardPage(std: AuditStandard): Page {
  const seo = standardSeo(std);
  const faqs = getStandardFaqs(std);
  const route = `/standards/${std.slug}`;
  const list = (items: string[]) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
  const roadmap = std.essorRoadmap
    .map((r) => `<li><strong>${esc(r.phase)}:</strong> ${esc(r.action)} <em>Deliverable: ${esc(r.deliverable)}</em></li>`)
    .join('');
  const faqHtml = faqs.map((f) => `<h3>${esc(f.question)}</h3><p>${esc(f.answer)}</p>`).join('');

  const body = [
    `<p><strong>${esc(std.tagline)}</strong></p>`,
    `<p>${esc(std.shortDescription)}</p>`,
    `<p>${esc(std.fullOverview)}</p>`,
    `<h2>Who needs ${esc(std.code)} in India</h2>${list(std.targetIndustries)}`,
    std.keyClauses.length ? `<h2>Key requirements</h2>${list(std.keyClauses)}` : '',
    std.mandatoryDocumentation.length ? `<h2>Documents you will need</h2>${list(std.mandatoryDocumentation)}` : '',
    roadmap ? `<h2>How ESSOR gets you ready for ${esc(std.code)}</h2><ol>${roadmap}</ol>` : '',
    std.typicalTimeline ? `<p><strong>Typical timeline:</strong> ${esc(std.typicalTimeline)}</p>` : '',
    faqHtml ? `<h2>${esc(std.code)} questions</h2>${faqHtml}` : '',
    CONTACT_HTML,
    `<p><a href="/standards">See all certifications</a></p>`,
  ].join('');

  const extraSchema: Record<string, unknown>[] = [
    {
      '@type': 'Service',
      '@id': `${SITE_URL}${route}#service`,
      name: `${std.name} certification consulting`,
      serviceType: `${std.code} audit readiness and certification support`,
      description: std.shortDescription,
      provider: { '@id': ORG_ID },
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
    h1: `${std.name} Certification Consulting in India`,
    body,
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'Certifications & Standards', path: '/standards' },
      { name: std.name, path: route },
    ],
    extraSchema,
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

export function renderPage(template: string, page: Page): string {
  const url = page.route === '/' ? `${SITE_URL}/` : `${SITE_URL}${page.route}`;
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

  // Same id as the one App.tsx keeps up to date, so the app updates this tag instead of adding a second.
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
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: page.breadcrumb.map((b, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: b.name,
          item: b.path === '/' ? `${SITE_URL}/` : `${SITE_URL}${b.path}`,
        })),
      },
      ...page.extraSchema,
    ],
  };
  html = html.replace(
    '</head>',
    `  <script type="application/ld+json" id="page-seo-schema">${jsonForScript(pageSchema)}</script>\n  </head>`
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

export function allPages(): Page[] {
  return [...STATIC_ROUTES.map(staticPage), ...AUDIT_STANDARDS.map(standardPage)];
}

export function seoPrerender(): Plugin {
  let outDir = 'dist';
  return {
    name: 'essor-seo-prerender',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const template = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
      const target = path.join(outDir, 'seo');
      fs.mkdirSync(target, { recursive: true });
      const pages = allPages();
      for (const page of pages) {
        fs.writeFileSync(path.join(target, page.file), renderPage(template, page));
      }
      this.info?.(`wrote ${pages.length} search-ready pages to ${path.relative(process.cwd(), target)}`);
    },
  };
}
