import { readFile } from 'node:fs/promises';
import { bundledFontFiles } from '../catalog/bundled-fonts.js';
import { publicCatalogDetail } from '../catalog/public.js';
import { slugPattern } from '../catalog/repository.js';
import type { CatalogHttpDependencies } from '../http/public-catalog.js';
import { resolveLocale } from '../i18n/resolve.js';
import { isLocale, locales } from '../model/locales.js';
import { approvedAdFrame, approvedGoogleTagId, homeScreen, html, pathFor, renderShell } from './shell.js';
import { screenRoutes, screenTitle, webText, type Screen } from './strings.js';
import { paletteStudio } from './studio.js';
import { collectionScreen } from './collection.js';
import { imageToolsScreen } from './image-tools.js';
import { colorToolsScreen } from './color-tools.js';
import { previewToolsScreen } from './preview-tools.js';
import { tailwindStudio } from './tailwind-studio.js';
import { discoveryKinds, discoveryPage } from './discovery.js';
import { discoveryTopic } from './discovery-topics.js';
import { seoHttp } from './seo-http.js';
import { gradientToolsScreen } from './gradient-tools.js';
import { fontToolsPage } from './font-tools.js';
import { guideScreen } from './guide.js';
import { publishedPolicy, trustScreen } from './trust.js';
import type { VerifyIdentity } from '../http/identity.js';
import { adminPortal } from './admin.js';

const knownScreens = new Set<string>(screenRoutes);
const fileRoutes: Record<string, [string, string]> = {
  '/assets/tokens.css': ['../../../src/web/tokens.css', 'text/css; charset=utf-8'],
  '/assets/base.css': ['../../../src/web/base.css', 'text/css; charset=utf-8'],
  '/assets/kitchen.css': ['../../../src/web/kitchen.css', 'text/css; charset=utf-8'],
  '/favicon.ico': ['../../../catalog/favicon.ico', 'image/x-icon'],
  '/apple-touch-icon.png': ['../../../catalog/apple-touch-icon.png', 'image/png'],
  '/assets/favicon.svg': ['../../../catalog/favicon.svg', 'image/svg+xml; charset=utf-8'],
  '/assets/favicon-32x32.png': ['../../../catalog/favicon-32x32.png', 'image/png'],
  '/assets/apple-touch-icon.png': ['../../../catalog/apple-touch-icon.png', 'image/png'],
  '/assets/social-card.png': ['../../../catalog/social-card.png', 'image/png'],
  '/assets/funnel-display-latin.woff2': ['../../../catalog/fonts/FunnelDisplay-Latin.woff2', 'font/woff2'],
  '/assets/funnel-display-latin-ext.woff2': ['../../../catalog/fonts/FunnelDisplay-LatinExt.woff2', 'font/woff2'],
  '/assets/funnel-sans-latin.woff2': ['../../../catalog/fonts/FunnelSans-Latin.woff2', 'font/woff2'],
  '/assets/funnel-sans-latin-ext.woff2': ['../../../catalog/fonts/FunnelSans-LatinExt.woff2', 'font/woff2'],
  '/assets/source-sans.woff2': ['../../../catalog/fonts/SourceSans3-Regular.woff2', 'font/woff2'],
  '/assets/source-sans-license.txt': ['../../../catalog/fonts/SourceSans3-OFL.txt', 'text/plain; charset=utf-8'],
  '/vendor/pdf-lib.js': ['../../../node_modules/pdf-lib/dist/pdf-lib.esm.min.js', 'text/javascript; charset=utf-8'],
};
const clientModule = /^\/src\/(?:(?:browser|color|export|gradient|image|media|model|palette|preview|tailwind|typography|workspace)\/[a-z0-9-]+|i18n\/(?:messages|admin-errors)|guide\/(?:local|response)|operations\/consent|web\/(?:draft|shell-client|strings|studio-client|studio-text|ui|collection-client|collection-text|color-controls|export-drawer|image-tools-client|image-tools-text|color-tools-client|color-tools-text|preview-tools-client|preview-tools-text|tailwind-studio-client|tailwind-studio-text|discovery-client|discovery-text|gradient-preview|gradient-tools-client|gradient-tools-text|font-tools-client|font-tools-text|guide-client|guide-text|trust-client|trust-text|ad-client|admin-client|admin-text))\.js$/;

async function webFile(request: Request, path: string) {
  const asset = Object.hasOwn(fileRoutes, path) ? fileRoutes[path] : undefined;
  const fontPrefix = '/assets/fonts/';
  const filename = path.startsWith(fontPrefix) ? path.slice(fontPrefix.length) : '';
  const fontType = bundledFontFiles.get(filename);
  const file = asset ?? (fontType ? ['../../../catalog/fonts/' + filename, fontType] :
    clientModule.test(path) ? ['../..' + path, 'text/javascript; charset=utf-8'] : undefined);
  if (!file) return null;
  try {
    const bytes = await readFile(new URL(file[0], import.meta.url));
    return new Response(request.method === 'HEAD' ? null : new Uint8Array(bytes), { headers: {
      'Content-Type': file[1], 'Cache-Control': 'public, max-age=0, must-revalidate', 'X-Content-Type-Options': 'nosniff',
    } });
  } catch { return new Response(null, { status: 404 }); }
}

const savedLocalePattern = new RegExp('(?:^|;\\s*)ck_locale=(' + locales.join('|') + ')(?:;|$)');

function navigationLocale(request: Request) {
  const saved = savedLocalePattern.exec(request.headers.get('cookie') ?? '')?.[1];
  return resolveLocale({ saved, browser: request.headers.get('accept-language') ?? undefined }).locale;
}

export function webHttp(dependencies: CatalogHttpDependencies & {
  adFrameUrl?: string; verifyIdentity?: VerifyIdentity; indexing?: boolean; allowEmbedding?: boolean; googleTagId?: string;
}) {
  const discovery = discoveryPage(dependencies);
  const fonts = fontToolsPage(dependencies);
  const adFrame = approvedAdFrame(dependencies.adFrameUrl);
  const googleTagId = approvedGoogleTagId(dependencies.googleTagId);
  const seo = seoHttp(dependencies, dependencies.indexing);

  return async (request: Request) => {
    const url = new URL(request.url);
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    const file = await webFile(request, url.pathname);
    if (file) return file;
    const crawler = await seo(request, url);
    if (crawler) return crawler;
    const route = /^\/([^/]+)?(?:\/([^/]+))?(?:\/([^/]+))?(?:\/([^/]+))?\/?$/.exec(url.pathname);
    const first = route?.[1];
    const locale = isLocale(first) ? first : navigationLocale(request);
    if (route && (!first || (!isLocale(first) && knownScreens.has(first) && !route[3]))) {
      return new Response(null, { status: 302, headers: {
        Location: '/' + locale + (first ? url.pathname : '') + url.search,
        'Cache-Control': 'no-store', Vary: 'Accept-Language, Cookie',
      } });
    }
    const screen = route?.[2] ?? '';
    const topic = route?.[4] ? discoveryTopic(screen, route[3], route[4]) : undefined;
    const entry = topic ? undefined : route?.[3];
    const heading = (value: string) => '<h1>' + html(value) + '</h1>';
    const notice = (key: 'unavailable' | 'unreleased' | 'loadError') => '<p>' + html(webText(locale, key)) + '</p>';
    const missing = () => renderShell(request, { locale, screen: '', title: webText(locale, 'missing'),
      content: heading(webText(locale, 'missing')) + '<p><a href="' + pathFor(locale, '') + '">' +
        html(webText(locale, 'home')) + '</a></p>', status: 404, allowEmbedding: dependencies.allowEmbedding, googleTagId });
    if (!route || !isLocale(first) || !knownScreens.has(screen) || (route[4] && !topic) ||
        (entry && (entry.length > 100 || !slugPattern.test(entry)))) return missing();
    if (url.pathname.endsWith('/')) {
      return new Response(null, { status: 308, headers: { Location: url.pathname.slice(0, -1) + url.search } });
    }
    const namedScreen = screen as Screen;
    if (screen === 'catalog-admin' && !entry) return adminPortal(request, locale, dependencies, { allowEmbedding: dependencies.allowEmbedding, googleTagId });
    const title = screenTitle(locale, namedScreen);
    const base = { locale, screen: namedScreen, title, slug: entry, topic, adFrame, indexing: dependencies.indexing,
      allowEmbedding: dependencies.allowEmbedding, googleTagId };
    if (!screen && !entry) return renderShell(request, { ...base, content: homeScreen(locale), index: true });
    if (screen === 'palette-studio' && !entry) return renderShell(request, { ...base, content: paletteStudio(locale),
      index: true, module: '/src/web/studio-client.js' });
    if (screen === 'collection' && !entry) return renderShell(request, { ...base, content: collectionScreen(locale),
      module: '/src/web/collection-client.js' });
    if ((screen === 'image-to-palette' || screen === 'moodboard') && !entry) return renderShell(request, {
      ...base, content: imageToolsScreen(locale, screen), module: '/src/web/image-tools-client.js', index: true,
    });
    if ((screen === 'contrast' || screen === 'color-inspector') && !entry) return renderShell(request, {
      ...base, content: colorToolsScreen(locale, screen), module: '/src/web/color-tools-client.js', index: true,
    });
    if (screen === 'design-preview' && !entry) return renderShell(request, {
      ...base, content: previewToolsScreen(locale), module: '/src/web/preview-tools-client.js', index: true,
    });
    if (screen === 'tailwind' && !entry) return renderShell(request, {
      ...base, content: tailwindStudio(locale), module: '/src/web/tailwind-studio-client.js', index: true,
    });
    if ((screen === 'gradient-studio' || screen === 'gradient-steps') && !entry) return renderShell(request, {
      ...base, content: gradientToolsScreen(locale, screen), module: '/src/web/gradient-tools-client.js', index: true,
    });
    if (screen === 'color-guide' && !entry) return renderShell(request, {
      ...base, content: guideScreen(locale), module: '/src/web/guide-client.js', index: true,
    });
    if ((screen === 'cookie-preferences' || screen === 'contact' || screen === 'advertise') && !entry) {
      return renderShell(request, { ...base, content: trustScreen(locale, screen),
        module: '/src/web/trust-client.js', index: screen !== 'cookie-preferences' });
    }
    try {
      if (Object.hasOwn(discoveryKinds, screen)) {
        const result = await discovery(request, screen as keyof typeof discoveryKinds, locale, entry, topic);
        if (result instanceof Response) return result;
        return result ? renderShell(request, { ...base, ...result, module: '/src/web/discovery-client.js' }) : missing();
      }
      if (screen === 'fonts' || (screen === 'type-playground' && !entry)) {
        const result = await fonts(request, locale, screen, entry);
        return result ? renderShell(request, { ...base, ...result, module: '/src/web/font-tools-client.js' }) : missing();
      }
      if (entry) return missing();
      if (screen === 'licensing' || screen === 'terms' || screen === 'privacy' || screen === 'cookies') {
        const found = await dependencies.withClient(client => publicCatalogDetail(client, 'policy', screen, locale));
        return renderShell(request, { ...base, ...publishedPolicy(locale, screen, found?.entry) });
      }
    } catch {
      return renderShell(request, { ...base, content: heading(title) + notice('loadError'), status: 503 });
    }
    return renderShell(request, { ...base, content: heading(title) + notice(screen === 'browser-companion' ? 'unreleased' : 'unavailable') });
  };
}
