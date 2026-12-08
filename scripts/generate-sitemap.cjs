/**
 * Generates public/sitemap.xml with static routes, category listing URLs, and product URLs.
 * Uses VITE_APP_URL and VITE_API_URL from .env when present.
 * Run before build: node scripts/generate-sitemap.cjs
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const envPath = path.join(root, '.env');
const sitemapPath = path.join(root, 'public', 'sitemap.xml');
const robotsPath = path.join(root, 'public', 'robots.txt');
const productCachePath = path.join(root, 'public', 'sitemap-products-cache.json');
const developedProductCachePath = path.join(root, 'public', 'sitemap-developed-products-cache.json');

const FALLBACK_SITE = 'https://inovative-hub.com';
const FALLBACK_API = 'http://127.0.0.1:5000';

function loadEnvFile() {
  const out = {};
  if (!fs.existsSync(envPath)) return out;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

/** Mirrors frontend/src/utils/products.ts STATIC_CATEGORIES slugs */
const CATEGORY_SLUGS = [
  'electronics-components',
  'microcontroller-boards',
  'electronic-modules',
  'displays',
  '3d-printing-service',
  'battery-charger',
  'iot-wireless-boards',
  'sensors',
  'power-supply',
  'mic-speaker',
  'motors-motor-drivers',
  'relays',
  'drone-parts',
  'equipment',
  'engineering-zone',
  'innovation-zone',
  'miscellaneous',
];

/** Core public routes prioritized for Google Sitelinks & indexing. */
const STATIC_ENTRIES = [
  ['/', 'weekly', '1.0'],
  ['/eshop', 'weekly', '0.9'],
  ['/eshop/products', 'weekly', '0.9'],
  ['/product-development', 'weekly', '0.9'],
  ['/workshops', 'weekly', '0.8'],
  ['/project-kits', 'weekly', '0.8'],
  ['/gallery', 'weekly', '0.8'],
  ['/internships', 'weekly', '0.8'],
  ['/tutor-directory', 'weekly', '0.7'],
  ['/about', 'weekly', '0.8'],
  ['/contact', 'weekly', '0.8'],
  ['/faq', 'weekly', '0.8'],
  ['/order-tracking', 'weekly', '0.7'],
  ['/privacy-policy', 'monthly', '0.5'],
  ['/terms-conditions', 'monthly', '0.5'],
];

function escapeXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function urlEl(loc, changefreq, priority, lastmod) {
  const lm = lastmod ? `<lastmod>${escapeXml(lastmod)}</lastmod>` : '';
  return `  <url><loc>${escapeXml(loc)}</loc>${lm}<changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`;
}

function loadCachedIds(cachePath) {
  if (!fs.existsSync(cachePath)) return [];
  try {
    const raw = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
    if (!Array.isArray(raw)) return [];
    return raw.map((x) => String(x || '').trim()).filter(Boolean);
  } catch {
    return [];
  }
}

function saveCachedIds(cachePath, ids) {
  fs.writeFileSync(cachePath, JSON.stringify(Array.from(new Set(ids)), null, 2), 'utf8');
}

async function fetchAllIds(apiBase, endpointPath) {
  const ids = [];
  const limit = 100;
  let skip = 0;
  for (;;) {
    const u = new URL(endpointPath, apiBase);
    u.searchParams.set('skip', String(skip));
    u.searchParams.set('limit', String(limit));
    const res = await fetch(u.href, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`GET ${u.href} → ${res.status}`);
    const json = await res.json();
    const data = Array.isArray(json.data) ? json.data : [];
    for (const row of data) {
      const id = row._id != null ? String(row._id) : row.id != null ? String(row.id) : '';
      if (id) ids.push(id);
    }
    if (data.length < limit) break;
    skip += limit;
  }
  return ids;
}

async function appendDynamicUrls({ api, endpointPath, routePrefix, cachePath, label, pushUrl, lastmod }) {
  try {
    const ids = await fetchAllIds(api, endpointPath);
    saveCachedIds(cachePath, ids);
    for (const id of ids) {
      pushUrl(`${routePrefix}/${encodeURIComponent(id)}`, 'weekly', '0.8', lastmod);
    }
    console.log(`Sitemap: added ${ids.length} ${label} URLs from ${api}`);
  } catch (e) {
    const cachedIds = loadCachedIds(cachePath);
    for (const id of cachedIds) {
      pushUrl(`${routePrefix}/${encodeURIComponent(id)}`, 'weekly', '0.8', lastmod);
    }
    console.warn(`Sitemap: ${label} fetch skipped —`, e.message || e);
    if (cachedIds.length > 0) {
      console.log(`Sitemap: used ${cachedIds.length} cached ${label} URLs`);
    }
  }
}

async function main() {
  const env = loadEnvFile();
  const site = (env.VITE_APP_URL || FALLBACK_SITE).replace(/\/$/, '');
  const api = (env.VITE_API_URL || env.SITEMAP_API_URL || FALLBACK_API).replace(/\/$/, '');
  const lastmod = new Date().toISOString().slice(0, 10);

  const lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'];
  const seen = new Set();
  const pushUrl = (loc, freq, pri, lm) => {
    if (seen.has(loc)) return;
    seen.add(loc);
    lines.push(urlEl(loc, freq, pri, lm));
  };

  for (const [p, freq, pri] of STATIC_ENTRIES) {
    pushUrl(`${site}${p}`, freq, pri, lastmod);
  }

  for (const slug of CATEGORY_SLUGS) {
    const loc = `${site}/eshop/products?category=${encodeURIComponent(slug)}`;
    pushUrl(loc, 'weekly', '0.8', lastmod);
  }

  await appendDynamicUrls({
    api,
    endpointPath: '/api/products',
    routePrefix: `${site}/product`,
    cachePath: productCachePath,
    label: 'product',
    pushUrl,
    lastmod,
  });

  await appendDynamicUrls({
    api,
    endpointPath: '/api/developed-products',
    routePrefix: `${site}/product-development`,
    cachePath: developedProductCachePath,
    label: 'developed product',
    pushUrl,
    lastmod,
  });

  lines.push('</urlset>');
  fs.writeFileSync(sitemapPath, lines.join('\n'), 'utf8');
  console.log('Wrote', sitemapPath, '— site base:', site);

  const robots = `User-agent: *
Allow: /

Disallow: /admin
Disallow: /private
Disallow: /account
Disallow: /cart
Disallow: /checkout
Disallow: /wishlist
Disallow: /login
Disallow: /forgot-password
Disallow: /reset-password
Disallow: /verify-email
Disallow: /order-success
Disallow: /order/

Sitemap: ${site}/sitemap.xml
`;
  fs.writeFileSync(robotsPath, robots, 'utf8');
  console.log('Wrote', robotsPath);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
