import assert from 'node:assert/strict';
import { test } from 'node:test';
import { baseCatalog } from '../src/catalog/base-data.js';
import { publicCatalogListing } from '../src/catalog/public.js';
import { createInMemoryCatalogClient } from '../src/db/in-memory-catalog.js';
import { locales, localeDirection, type Locale } from '../src/model/locales.js';
import { webHttp } from '../src/web/http.js';
import { publicScreens, seoKeywords } from '../src/web/seo-text.js';
import { defaultGoogleTagId } from '../src/web/shell.js';
import { withBrowserPage } from './browser.js';
import { withHttp } from './http.js';

const newLocales: readonly Locale[] = ['it', 'sv', 'pl', 'tr', 'ar'];
const expectedOgLocales: Record<Locale, string> = {
  en: 'en_US', fr: 'fr_FR', es: 'es_ES', pt: 'pt_PT', de: 'de_DE',
  it: 'it_IT', sv: 'sv_SE', pl: 'pl_PL', tr: 'tr_TR', ar: 'ar_AR',
};

function createTestWeb(options?: { googleTagId?: string }) {
  const client = createInMemoryCatalogClient();
  return webHttp({
    googleTagId: options?.googleTagId,
    async withClient<T>(work: (db: typeof client) => Promise<T>) {
      return work(client);
    },
  });
}

test('all ten locales expose complete SEO metadata, unique titles/descriptions, hreflang, og:locale, and clean sitemap', async () => {
  const origin = 'https://www.color-kitchen.com';
  const web = createTestWeb({ googleTagId: defaultGoogleTagId });

  const sitemapRes = await web(new Request(origin + '/sitemap.xml'));
  assert.equal(sitemapRes.status, 200);
  const sitemapXml = await sitemapRes.text();
  const urls = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url!);
  assert.equal(new Set(urls).size, urls.length, 'Sitemap URLs must be unique');
  assert.equal(urls.length, (publicScreens.length + baseCatalog.length + 11) * locales.length);
  assert(urls.every(url => url.startsWith(origin + '/') && !url.includes('?')));

  const sampleCatalogPaths = [
    '/palettes/forest-study',
    '/colors/gray',
    '/gradients/forest-to-gold',
    '/fonts/source-sans-3',
    '/palettes/moods/pastel',
    '/gradients/types/radial',
  ];

  for (const locale of locales) {
    const seenTitles = new Set<string>();
    const seenDescriptions = new Set<string>();
    const expectedDir = localeDirection(locale);
    const expectedKeywords = seoKeywords(locale);

    for (const path of [...publicScreens.map(screen => screen ? '/' + screen : ''), ...sampleCatalogPaths]) {
      const url = origin + '/' + locale + path;
      assert(urls.includes(url), `Missing ${url} from sitemap`);
      const res = await web(new Request(url));
      assert.equal(res.status, 200, `Expected 200 for ${url}`);
      assert.equal(res.headers.get('content-language'), locale);
      assert.equal(res.headers.get('strict-transport-security'), 'max-age=31536000; includeSubDomains');
      assert.equal(res.headers.get('x-robots-tag'), null, `Unexpected noindex on ${url}`);

      const html = await res.text();
      assert.ok(html.includes(`<html lang="${locale}" dir="${expectedDir}">`), `Wrong html lang/dir on ${url}`);
      assert.ok(html.includes(`<link rel="canonical" href="${url}">`), `Missing canonical on ${url}`);
      const keywordsMeta = /<meta name="keywords" itemprop="keywords" content="([^"]+)">/.exec(html)?.[1];
      assert.ok(keywordsMeta && keywordsMeta.includes(expectedKeywords), `Missing global keywords on ${url}`);
      assert.ok(html.includes(`<meta property="og:locale" content="${expectedOgLocales[locale]}">`), `Missing og:locale on ${url}`);

      const altOgCount = html.match(/<meta property="og:locale:alternate" content="[^"]+">/g)?.length ?? 0;
      assert.equal(altOgCount, locales.length - 1, `Expected ${locales.length - 1} og:locale:alternate tags on ${url}`);

      for (const altLocale of [...locales, 'x-default']) {
        const altHref = origin + '/' + (altLocale === 'x-default' ? 'en' : altLocale) + path;
        assert.ok(html.includes(`<link rel="alternate" hreflang="${altLocale}" href="${altHref}">`), `Missing hreflang=${altLocale} on ${url}`);
      }

      const title = /<title>([^<]+)<\/title>/.exec(html)?.[1];
      const description = /<meta name="description" content="([^"]+)">/.exec(html)?.[1];
      assert(title && !seenTitles.has(title), `Duplicate or missing title on ${url}: ${title}`);
      assert(description && !seenDescriptions.has(description), `Duplicate or missing description on ${url}`);
      seenTitles.add(title);
      seenDescriptions.add(description);

      const jsonLd = JSON.parse(/<script type="application\/ld\+json">([^<]+)<\/script>/.exec(html)![1]!);
      assert.equal(jsonLd['@graph'][0].inLanguage, locale, `Wrong JSON-LD inLanguage on ${url}`);
      assert.equal(html.match(/googletagmanager\.com\/gtm\.js\?id=GTM-NC6J92RS/g)?.length, 1);
    }
  }
});

test('locale negotiation, canonical redirects, and noindex hygiene work across all new locales', async () => {
  const origin = 'https://www.color-kitchen.com';
  const web = createTestWeb();

  for (const [accept, expected] of [
    ['it-CH,it;q=0.9,en;q=0.5', '/it'],
    ['sv-FI,sv;q=0.8', '/sv'],
    ['ja;q=0.9, pl-PL;q=0.7, en;q=0.5', '/pl'],
    ['tr-TR,tr;q=0.9', '/tr'],
    ['ko;q=0.8, ar-EG;q=0.6', '/ar'],
    ['ja-JP,zh-CN;q=0.8', '/en'],
  ] as const) {
    const res = await web(new Request(origin + '/', { headers: { 'Accept-Language': accept } }));
    assert.equal(res.status, 302);
    assert.equal(res.headers.get('location'), expected);
  }

  for (const locale of newLocales) {
    const cookieRes = await web(new Request(origin + '/', {
      headers: { Cookie: `ck_locale=${locale}`, 'Accept-Language': 'en-US,en;q=0.9' },
    }));
    assert.equal(cookieRes.status, 302);
    assert.equal(cookieRes.headers.get('location'), '/' + locale);

    const slashRes = await web(new Request(`${origin}/${locale}/palettes/moods/pastel/?utm_source=e2e`));
    assert.equal(slashRes.status, 308);
    assert.equal(slashRes.headers.get('location'), `/${locale}/palettes/moods/pastel?utm_source=e2e`);

    const aliasRes = await web(new Request(`${origin}/${locale}/colors/grey`));
    assert.equal(aliasRes.status, 308);
    assert.equal(aliasRes.headers.get('location'), `/${locale}/colors/gray`);

    const filteredRes = await web(new Request(`${origin}/${locale}/palettes?mood=pastel`));
    assert.equal(filteredRes.status, 200);
    assert.equal(filteredRes.headers.get('x-robots-tag'), 'noindex');
    const filteredHtml = await filteredRes.text();
    assert.ok(!filteredHtml.includes('rel="canonical"'));
    assert.ok(!filteredHtml.includes('rel="alternate"'));
  }

  const invalidCookieRes = await web(new Request(origin + '/', {
    headers: { Cookie: 'ck_locale=xx', 'Accept-Language': 'tr-TR,tr;q=0.9' },
  }));
  assert.equal(invalidCookieRes.status, 302);
  assert.equal(invalidCookieRes.headers.get('location'), '/tr');
});

test('target search queries, color spelling variants, hexadecimal codes, and HTML/CSS gradient SEO work across all ten locales', async () => {
  const origin = 'https://www.color-kitchen.com';
  const client = createInMemoryCatalogClient();
  const web = webHttp({
    googleTagId: defaultGoogleTagId,
    async withClient<T>(work: (db: typeof client) => Promise<T>) {
      return work(client);
    },
  });

  const fetchMeta = async (path: string) => {
    const res = await web(new Request(origin + path));
    assert.equal(res.status, 200, `Expected 200 for ${path}`);
    const html = await res.text();
    return {
      html,
      title: (/<title>([^<]+)<\/title>/.exec(html)?.[1] ?? '').toLowerCase(),
      description: (/<meta name="description" content="([^"]+)">/.exec(html)?.[1] ?? '').toLowerCase(),
      keywords: (/<meta name="keywords" itemprop="keywords" content="([^"]+)">/.exec(html)?.[1] ?? '').toLowerCase(),
      jsonLd: JSON.parse(/<script type="application\/ld\+json">([^<]+)<\/script>/.exec(html)![1]!),
    };
  };

  // Every locale supports brand query, varied color spellings, CSS/HTML gradients, hexadecimal color terms, and bare hex 00ff00
  for (const locale of locales) {
    const home = await fetchMeta(`/${locale}`);
    assert.ok(home.keywords.includes('color kitchen'), `Missing color kitchen keyword on /${locale}`);
    assert.ok(home.keywords.includes('colour kitchen'), `Missing colour kitchen keyword on /${locale}`);
    for (const spelling of ['color', 'colour', 'coolor', 'couleur']) {
      assert.ok(home.keywords.includes(spelling), `Missing spelling variant "${spelling}" on /${locale}`);
    }
    assert.ok(home.keywords.includes('css gradient generator'), `Missing css gradient generator keyword on /${locale}`);
    assert.ok(home.keywords.includes('color hexadecimal'), `Missing color hexadecimal keyword on /${locale}`);
    const websiteNode = home.jsonLd['@graph'].find((node: { '@type'?: string }) => node['@type'] === 'WebSite');
    assert.ok(websiteNode, `Missing WebSite JSON-LD on /${locale}`);
    assert.deepEqual(websiteNode.alternateName, ['Colour Kitchen', 'Color-Kitchen']);

    const gradStudio = await fetchMeta(`/${locale}/gradient-studio`);
    assert.ok(gradStudio.title.includes('css') && gradStudio.title.includes('html'), `Gradient studio title must cover CSS & HTML on /${locale}`);
    assert.ok(gradStudio.description.includes('css') && gradStudio.description.includes('html'), `Gradient studio description must cover CSS & HTML on /${locale}`);

    const colorsPage = await fetchMeta(`/${locale}/colors`);
    assert.ok(colorsPage.title.includes('hex') || colorsPage.title.includes('hexadecimal') || colorsPage.title.includes('esadecim') || colorsPage.title.includes('szesnastk') || colorsPage.title.includes('onaltılık') || colorsPage.title.includes('السداسية'),
      `Colors index title must reference hexadecimal/HEX on /${locale}`);

    const lime = await fetchMeta(`/${locale}/colors/lime`);
    assert.ok(lime.title.includes('#00ff00'), `Missing #00FF00 in title on /${locale}/colors/lime`);
    assert.ok(lime.description.includes('00ff00') && lime.description.includes('rgb(0, 255, 0)'), `Missing 00FF00 and RGB in description on /${locale}/colors/lime`);
    assert.ok(lime.keywords.includes('00ff00'), `Missing bare 00ff00 in keywords on /${locale}/colors/lime`);
    assert.ok(lime.html.includes('<code>00FF00</code>'), `Missing bare 00FF00 in visible HTML on /${locale}/colors/lime`);
  }

  // Exact GSC top query checks
  const deLime = await fetchMeta('/de/colors/lime');
  assert.ok(deLime.title.includes('limette') && deLime.title.includes('farbe'), 'DE lime title must match limette farbe');
  assert.ok(deLime.keywords.includes('limette farbe'), 'DE lime keywords must include limette farbe');

  const deCornflower = await fetchMeta('/de/colors/cornflowerblue');
  assert.ok(deCornflower.title.includes('kornblumenblau farbe'), 'DE cornflowerblue title must include kornblumenblau farbe');
  assert.ok(deCornflower.keywords.includes('kornblumenblau farbe'), 'DE cornflowerblue keywords must include kornblumenblau farbe');

  const deNavy = await fetchMeta('/de/colors/navy');
  assert.ok(deNavy.title.includes('marineblau farbe'), 'DE navy title must include marineblau farbe');
  assert.ok(deNavy.keywords.includes('marineblau farbe'), 'DE navy keywords must include marineblau farbe');

  const enGrad = await fetchMeta('/en/gradient-studio');
  assert.ok(enGrad.title.includes('css gradient generator'), 'EN gradient-studio title must include css gradient generator');

  const esGrad = await fetchMeta('/es/gradient-studio');
  assert.ok(esGrad.description.includes('degradados html') && esGrad.keywords.includes('degradado html'), 'ES gradient-studio must cover degradado html');

  const enBlack = await fetchMeta('/en/colors/black');
  assert.ok(enBlack.description.includes('colour') && enBlack.keywords.includes('colour black'), 'EN black page must cover colour black');

  const ptYellowGreen = await fetchMeta('/pt/colors/yellowgreen');
  assert.ok(ptYellowGreen.title.includes('verde amarelado cor') && ptYellowGreen.keywords.includes('verde-amarelado cor'), 'PT yellowgreen must cover verde-amarelado cor');

  const esColors = await fetchMeta('/es/colors');
  assert.ok(esColors.title.includes('color hexadecimal') && esColors.description.includes('color hexadecimal'), 'ES colors page must cover color hexadecimal');

  // On-site color search matches bare hex and localized color-word queries
  for (const [locale, query, expectedSlug] of [
    ['en', '00ff00', 'lime'],
    ['en', 'colour black', 'black'],
    ['de', 'limette farbe', 'lime'],
    ['de', 'kornblumenblau farbe', 'cornflowerblue'],
    ['de', 'marineblau farbe', 'navy'],
    ['pt', 'verde-amarelado cor', 'yellowgreen'],
  ] as const) {
    const listing = await publicCatalogListing(client, {
      kind: 'color', locale, filters: { query }, now: new Date(), measurement: false,
    });
    assert.ok(listing.items.some(({ entry }) => entry.slug === expectedSlug),
      `Expected on-site color search "${query}" in ${locale} to match ${expectedSlug}`);
  }
});

test('browser E2E: Arabic RTL, language switching with cookie & draft persistence, and responsive reflow across new locales', async () => {
  const web = createTestWeb();
  await withHttp(web, origin => withBrowserPage(async page => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
    page.on('pageerror', error => pageErrors.push(error.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(origin + '/en');

    // Switch to Arabic via the language dropdown and verify cookie + RTL + root redirect
    await page.locator('.languages summary').click();
    assert.equal(await page.locator('.languages .menu-panel a').count(), locales.length);
    await page.locator('[data-focus-key="language-ar"]').click();
    await page.waitForURL('**/ar');
    assert.equal(await page.locator('html').getAttribute('lang'), 'ar');
    assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');

    await page.goto(origin + '/');
    await page.waitForURL('**/ar');

    // Arabic RTL Palette Studio: verify LTR HEX isolation, lock swatch, edit name, save, switch to Italian
    await page.goto(origin + '/ar/palette-studio');
    await page.locator('[data-swatch-id]').first().waitFor();
    const firstHexDir = await page.locator('.swatch-fields input').first().evaluate(el => getComputedStyle(el).direction);
    assert.equal(firstHexDir, 'ltr', 'HEX inputs must remain LTR inside Arabic RTL mode');

    await page.locator('#palette-name').fill('لوحة الاختبار');
    await page.locator('#palette-name').blur();
    await page.locator('[data-swatch-id] .swatch-lock').first().click();
    const lockedBefore = await page.locator('.swatch-fields input').first().inputValue();
    await page.locator('#studio-generate').click();
    assert.equal(await page.locator('.swatch-fields input').first().inputValue(), lockedBefore);

    await page.locator('#studio-save').click();
    await page.locator('.languages summary').click();
    await page.locator('[data-focus-key="language-it"]').click();
    await page.waitForURL('**/it/palette-studio');
    assert.equal(await page.locator('html').getAttribute('lang'), 'it');
    assert.equal(await page.locator('html').getAttribute('dir'), 'ltr');
    assert.equal(await page.locator('#palette-name').inputValue(), 'لوحة الاختبار');
    assert.equal(await page.locator('.swatch-fields input').first().inputValue(), lockedBefore);

    // Verify saved palette persists in My Collection (Italian)
    await page.goto(origin + '/it/collection');
    await page.getByText('لوحة الاختبار').waitFor();

    // Interactive Contrast tool in Turkish & local Color Guide in Polish
    await page.goto(origin + '/tr/contrast');
    await page.locator('#contrast-foreground').fill('#112233');
    await page.locator('#contrast-background').fill('#FFFFFF');
    await page.locator('#contrast-background').press('Enter');
    assert.match(await page.locator('#contrast-ratio').textContent() ?? '', /:\s*1/);

    await page.goto(origin + '/pl/color-guide');
    await page.locator('#guide-submit').click();
    await page.locator('#guide-result .guide-chip').first().waitFor();

    // Mobile 320px reflow check across Arabic RTL and all new locales' major pages
    await page.setViewportSize({ width: 320, height: 844 });
    for (const path of [
      '/ar',
      '/ar/palette-studio',
      '/ar/palettes',
      '/ar/palettes/forest-study',
      '/ar/colors',
      '/ar/gradients',
      '/ar/fonts',
      '/it/palettes',
      '/sv/colors',
      '/pl/gradients',
      '/tr/fonts',
    ]) {
      const res = await page.goto(origin + path);
      assert.equal(res?.status(), 200, `Expected 200 on ${path}`);
      const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      assert.equal(hasOverflow, false, `Horizontal overflow detected at 320px on ${path}`);
    }

    assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('; ')}`);
    assert.deepEqual(consoleErrors, [], `Unexpected console errors: ${consoleErrors.join('; ')}`);
  }));
});
