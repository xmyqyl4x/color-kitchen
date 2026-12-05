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

      const tokensIdx = html.indexOf('<link rel="stylesheet" href="/assets/tokens.css">');
      const baseIdx = html.indexOf('<link rel="stylesheet" href="/assets/base.css">');
      const kitchenIdx = html.indexOf('<link rel="stylesheet" href="/assets/kitchen.css">');
      assert.ok(tokensIdx > 0 && baseIdx > tokensIdx && kitchenIdx > baseIdx, `Wrong Refract stylesheet order on ${url}`);
      assert.ok(html.includes('<link rel="icon" href="/favicon.ico" sizes="32x32">'), `Missing ICO favicon link on ${url}`);
      assert.ok(html.includes('<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">'), `Missing SVG favicon link on ${url}`);
      assert.ok(html.includes('<link rel="icon" href="/assets/favicon-32x32.png" type="image/png" sizes="32x32">'), `Missing PNG favicon link on ${url}`);
      assert.ok(html.includes('<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png" sizes="180x180">'), `Missing Apple touch icon link on ${url}`);
      assert.ok(html.includes('<meta name="theme-color" content="#faf9f5">'), `Missing theme-color meta on ${url}`);
      assert.doesNotMatch(html, /fonts\.googleapis\.com|fonts\.gstatic\.com/i, `Unexpected external font link on ${url}`);
    }
  }

  // Verify all favicon routes serve valid assets on both GET and HEAD without redirects
  for (const [assetPath, expectedType, magicHex] of [
    ['/favicon.ico', 'image/x-icon', '00000100'],
    ['/assets/favicon-32x32.png', 'image/png', '89504e47'],
    ['/assets/apple-touch-icon.png', 'image/png', '89504e47'],
    ['/apple-touch-icon.png', 'image/png', '89504e47'],
  ] as const) {
    const getRes = await web(new Request(origin + assetPath));
    assert.equal(getRes.status, 200, `Expected 200 for ${assetPath}`);
    assert.equal(getRes.headers.get('content-type'), expectedType);
    const bytes = Buffer.from(await getRes.arrayBuffer());
    assert.equal(bytes.subarray(0, 4).toString('hex'), magicHex, `Invalid binary header for ${assetPath}`);
    const headRes = await web(new Request(origin + assetPath, { method: 'HEAD' }));
    assert.equal(headRes.status, 200, `Expected 200 HEAD for ${assetPath}`);
  }
  const svgRes = await web(new Request(origin + '/assets/favicon.svg'));
  assert.equal(svgRes.status, 200);
  assert.equal(svgRes.headers.get('content-type'), 'image/svg+xml; charset=utf-8');
  assert.match(await svgRes.text(), /^<svg[^>]*viewBox="0 0 64 64"/);
  assert.equal((await web(new Request(origin + '/assets/favicon.svg', { method: 'HEAD' }))).status, 200);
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

test('browser E2E: Refract theme, self-hosted Funnel fonts, SEO DOM integrity, and 1440px/320px layout across all ten locales', async () => {
  const web = createTestWeb();
  await withHttp(web, origin => withBrowserPage(async page => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const failedRequests: string[] = [];
    const externalFontRequests: string[] = [];

    page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
    page.on('pageerror', error => pageErrors.push(error.message));
    page.on('response', res => {
      if (res.status() >= 400) failedRequests.push(`${res.status()} ${res.url()}`);
      if (/fonts\.(googleapis|gstatic)\.com/i.test(res.url())) externalFontRequests.push(res.url());
    });

    const routePerLocale: Record<Locale, string> = {
      en: '/en/palette-studio',
      fr: '/fr/palettes',
      es: '/es/gradient-studio',
      pt: '/pt/colors/yellowgreen',
      de: '/de/colors/lime',
      it: '/it/palettes',
      sv: '/sv/colors',
      pl: '/pl/gradients',
      tr: '/tr/fonts',
      ar: '/ar/palette-studio',
    };

    for (const locale of locales) {
      const expectedDir = localeDirection(locale);

      // Desktop 1440x900 home check
      await page.setViewportSize({ width: 1440, height: 900 });
      const homeRes = await page.goto(`${origin}/${locale}`);
      assert.equal(homeRes?.status(), 200, `Expected 200 for /${locale}`);

      const desktopState = await page.evaluate(async () => {
        await document.fonts.ready;
        const rootStyle = getComputedStyle(document.documentElement);
        const bodyStyle = getComputedStyle(document.body);
        const h1 = document.querySelector('h1');
        const h1Style = h1 ? getComputedStyle(h1) : null;
        const loadedFonts = [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family);
        const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '';
        const ogLocale = document.querySelector('meta[property="og:locale"]')?.getAttribute('content') ?? '';
        const hreflangCount = document.querySelectorAll('link[rel="alternate"][hreflang]').length;
        const hasJsonLd = Boolean(document.querySelector('script[type="application/ld+json"]')?.textContent);
        return {
          lang: document.documentElement.lang,
          dir: document.documentElement.dir,
          paper: rootStyle.getPropertyValue('--color-paper').trim(),
          accent: rootStyle.getPropertyValue('--color-accent').trim(),
          displayFont: rootStyle.getPropertyValue('--font-display').trim(),
          bodyFont: bodyStyle.fontFamily,
          h1Font: h1Style?.fontFamily ?? '',
          loadedFonts,
          canonical,
          ogLocale,
          hreflangCount,
          hasJsonLd,
          overflow: document.documentElement.scrollWidth > window.innerWidth,
        };
      });

      assert.equal(desktopState.lang, locale, `Wrong html[lang] on /${locale}`);
      assert.equal(desktopState.dir, expectedDir, `Wrong html[dir] on /${locale}`);
      assert.match(desktopState.paper, /oklch/i, `Expected Refract OKLCH --color-paper token on /${locale}`);
      assert.match(desktopState.accent, /oklch/i, `Expected Refract OKLCH --color-accent token on /${locale}`);
      assert.match(desktopState.displayFont, /Funnel Display/, `Expected Funnel Display token on /${locale}`);
      assert.match(desktopState.bodyFont, /Funnel Sans/, `Expected Funnel Sans body font on /${locale}`);
      assert.ok(
        desktopState.loadedFonts.some(f => f.includes('Funnel Sans')),
        `Expected self-hosted Funnel Sans to load on /${locale}, got: ${desktopState.loadedFonts.join(', ')}`
      );
      if (locale !== 'ar') {
        assert.ok(
          desktopState.loadedFonts.some(f => f.includes('Funnel Display')),
          `Expected self-hosted Funnel Display to load on /${locale}, got: ${desktopState.loadedFonts.join(', ')}`
        );
      }
      assert.equal(desktopState.canonical, `${origin}/${locale}`, `Unexpected canonical on /${locale}`);
      assert.equal(desktopState.ogLocale, expectedOgLocales[locale], `Unexpected og:locale on /${locale}`);
      assert.equal(desktopState.hreflangCount, locales.length + 1, `Unexpected hreflang count on /${locale}`);
      assert.equal(desktopState.hasJsonLd, true, `Missing JSON-LD on /${locale}`);
      assert.equal(desktopState.overflow, false, `Desktop 1440px overflow on /${locale}`);

      // Mobile 320x844 check on home and a key localized sub-route
      await page.setViewportSize({ width: 320, height: 844 });
      const homeMobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      assert.equal(homeMobileOverflow, false, `Mobile 320px overflow on /${locale}`);

      const subPath = routePerLocale[locale];
      const subRes = await page.goto(origin + subPath);
      assert.equal(subRes?.status(), 200, `Expected 200 for ${subPath}`);
      const subMobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      assert.equal(subMobileOverflow, false, `Mobile 320px overflow on ${subPath}`);
    }

    assert.deepEqual(externalFontRequests, [], `Unexpected external font CDN requests: ${externalFontRequests.join('; ')}`);
    assert.deepEqual(failedRequests, [], `Unexpected failed HTTP requests: ${failedRequests.join('; ')}`);
    assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('; ')}`);
    assert.deepEqual(consoleErrors, [], `Unexpected console errors: ${consoleErrors.join('; ')}`);
  }));
});

test('browser E2E: localized color names appear consistently across tools and update live in EN, DE, FR, and AR (RTL)', async () => {
  const web = createTestWeb();
  await withHttp(web, origin => withBrowserPage(async page => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
    page.on('pageerror', error => pageErrors.push(error.message));

    await page.setViewportSize({ width: 1440, height: 900 });

    // Home hero study shows localized color names alongside HEX codes
    for (const [locale, expectedName] of [
      ['en', 'Deep Pine'],
      ['de', 'Tiefes Kieferngrün'],
      ['fr', 'Pin profond'],
      ['ar', 'صنوبري داكن'],
    ] as const) {
      await page.goto(`${origin}/${locale}`);
      assert.equal(await page.locator('.study-colors [data-study-hex="#213C35"] .study-name').textContent(), expectedName);
    }

    // Palette Studio shows localized swatch names and updates live when edited
    await page.goto(origin + '/de/palette-studio');
    await page.locator('[data-swatch-id="swatch-1"] [data-swatch-name]').waitFor();
    assert.equal(await page.locator('[data-swatch-id="swatch-1"] [data-swatch-name]').textContent(), 'Tiefes Kieferngrün');
    const firstInput = page.locator('[data-control="swatch-1:value"]');
    await firstInput.fill('#00FF00');
    await firstInput.blur();
    assert.equal(await page.locator('[data-swatch-id="swatch-1"] [data-swatch-name]').textContent(), 'Limettengrün');

    // Color Inspector uses localized name on hero tile and full 140-color CSS lookup
    await page.goto(origin + '/de/color-inspector');
    await page.locator('#inspector-value').fill('#6495ED');
    await page.locator('#inspector-value').press('Enter');
    assert.equal(await page.locator('#color-result > .color-tile .color-tile-title').textContent(), 'Kornblumenblau');
    assert.match(await page.locator('.color-values').textContent() ?? '', /Kornblumenblau.*cornflowerblue/);
    assert.equal(await page.locator('.color-input:has(#inspector-value) .color-input-name').textContent(), 'Kornblumenblau');

    // Arabic RTL Color Inspector & Palette Detail preserve localized Arabic names and LTR codes
    await page.goto(origin + '/ar/color-inspector');
    await page.locator('#inspector-value').fill('#000000');
    await page.locator('#inspector-value').press('Enter');
    assert.equal(await page.locator('#color-result > .color-tile .color-tile-title').textContent(), 'أسود');
    assert.equal(await page.locator('.color-input:has(#inspector-value) .color-input-name').textContent(), 'أسود');

    await page.goto(origin + '/ar/palettes/forest-study');
    await page.locator('.palette-codes .color-token .color-name').first().waitFor();
    assert.equal(await page.locator('.palette-codes .color-token .color-name').first().textContent(), 'صنوبري داكن');
    assert.equal(await page.locator('.palette-codes [data-palette-code]').first().textContent(), '#213C35');

    // Gradient Studio stop legends include localized color names
    await page.goto(origin + '/fr/gradient-studio');
    await page.locator('[data-stop] legend').first().waitFor();
    assert.match(await page.locator('[data-stop] legend').first().textContent() ?? '', /Pin profond/);

    // Tailwind Studio localizes family labels and displays descriptive shade name without altering token slug
    await page.goto(origin + '/de/tailwind');
    await page.locator('[data-family="sky"]').waitFor();
    assert.equal(await page.locator('[data-family="sky"] .tw-family-name').textContent(), 'Himmelblau');
    await page.locator('[data-family="sky"]').click();
    assert.equal(await page.locator('#tw-title').textContent(), 'Himmelblau');
    assert.equal(await page.locator('#tw-shade-title').textContent(), 'sky-500');
    assert.ok((await page.locator('#tw-shade-name').textContent() ?? '').trim().length > 0);

    // Zero 320px horizontal overflow on color-rich screens in German and Arabic
    await page.setViewportSize({ width: 320, height: 844 });
    for (const path of ['/de/color-inspector', '/de/contrast', '/de/tailwind', '/ar/color-inspector', '/ar/gradient-studio']) {
      const res = await page.goto(origin + path);
      assert.equal(res?.status(), 200);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false, `320px overflow on ${path}`);
    }

    assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('; ')}`);
    assert.deepEqual(consoleErrors, [], `Unexpected console errors: ${consoleErrors.join('; ')}`);
  }));
});


