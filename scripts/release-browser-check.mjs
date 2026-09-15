#!/usr/bin/env node
// Read-only full-route browser acceptance on the built Worker or live site.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const [base, mode = 'full', output = '.local-data/release-evidence/browser'] = process.argv.slice(2);
assert(base && ['full', 'coming-soon'].includes(mode), 'Usage: BASE_URL [full|coming-soon] [OUTPUT_DIR]');
const origin = new URL(base).origin;
const exclusive = ['american-rifle-company', 'hardy', 'grayboe', 'international-barrels', 'voere', 'hst-mechanik', 'falcon-optics'];
const associated = ['borden', 'custom-rifle-barrels', 'faxon', 'lone-peak-arms', 'lothar-walther', 'proof-research', 'terminus', 'triggertech', 'warrior'];
const routes = mode === 'full' ? ['/', '/brands', ...exclusive.map(slug => `/brands/${slug}`), '/brands/associated', '/about', '/contact', '/usa', '/news', '/privacy'] : ['/', '/privacy', '/auth/staff'];
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const checks = [];
const links = new Set();
try {
  for (const width of [320, 390, 768, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    for (const path of routes) {
      const errors = [];
      const onError = error => errors.push(error.message);
      page.on('pageerror', onError);
      const response = await page.goto(new URL(path, origin).href, { waitUntil: 'networkidle', timeout: 30000 });
      // Trigger lazy images throughout the page before checking media.
      await page.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += 700) {
          scrollTo(0, y); await new Promise(resolve => setTimeout(resolve, 20));
        }
      });
      await page.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode().catch(() => {}))));
      await page.evaluate(() => scrollTo(0, 0));
      const result = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
        brokenImages: [...document.images].filter(i => !i.complete || i.naturalWidth === 0).map(i => i.getAttribute('src')),
        missingAlt: [...document.images].filter(i => !i.hasAttribute('alt')).map(i => i.getAttribute('src')),
        links: [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')),
        homepagePartners: [...document.querySelectorAll('.home-brand-links a')].map(a => ({ href:a.getAttribute('href'), image:a.querySelector('img')?.getAttribute('src') })),
        ids: [...document.querySelectorAll('[id]')].map(el => el.id),
        comingSoon: /coming\s+soon/i.test(document.querySelector('main')?.innerText || ''),
      }));
      const record = { path, width, status: response?.status(), finalPath: new URL(page.url()).pathname,
        overflow: result.overflow, brokenImages: result.brokenImages, missingAlt: result.missingAlt, errors };
      record.ok = record.status === 200 && record.finalPath === path && !record.overflow && !record.brokenImages.length && !record.missingAlt.length && !errors.length;
      if (mode === 'full' && path === '/') {
        record.exclusiveLinks = result.homepagePartners;
        record.ok &&= JSON.stringify(result.homepagePartners.map(p => p.href)) === JSON.stringify(exclusive.map(slug => `/brands/${slug}`)) && result.homepagePartners.every(p => p.image) && !result.comingSoon;
      }
      if (mode === 'full' && path === '/brands/associated') {
        record.missingAssociatedAnchors = associated.filter(slug => !result.ids.includes(slug));
        record.ok &&= !record.missingAssociatedAnchors.length;
      }
      for (const href of result.links) if (href?.startsWith('/') && !href.startsWith('//') && !href.startsWith('/auth/')) links.add(href);
      await page.screenshot({ path: `${output}/${width}-${path.replace(/[^a-z0-9]/gi, '_') || 'home'}.png`, fullPage: true });
      checks.push(record);
      page.off('pageerror', onError);
    }
    await page.close();
  }
  const request = await browser.newContext();
  for (const href of links) {
    const response = await request.request.get(new URL(href, origin).href, { timeout: 20000 });
    checks.push({ link: href, status: response.status(), ok: response.status() < 400 });
  }
  await request.close();
} catch (error) { checks.push({ ok: false, error: String(error) }); }
finally { await browser.close(); }
const report = { checkedAt: new Date().toISOString(), origin, mode, ok: checks.every(c => c.ok), checks };
await writeFile(`${output}/results.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ok: report.ok, count: checks.length, failures: checks.filter(c => !c.ok), output }, null, 2));
process.exitCode = report.ok ? 0 : 1;
