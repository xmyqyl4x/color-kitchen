import type { CatalogSeed } from './seed.js';
import type { AtlasColorFamily } from './search.js';
import { cssNamedColorEntries } from '../color/name-data.js';

// CSS Color 4 opaque named colors, grouped by exact sRGB value. Black already has a stable catalog identity.
const sourceUri = 'https://www.w3.org/TR/css-color-4/#named-colors';
const namedColors = cssNamedColorEntries;

const aliases: Partial<Record<string, readonly string[]>> = {
  aqua: ['cyan'], fuchsia: ['magenta'], gray: ['grey'], lightgray: ['lightgrey'], darkgray: ['darkgrey'],
  dimgray: ['dimgrey'], slategray: ['slategrey'], lightslategray: ['lightslategrey'], darkslategray: ['darkslategrey'],
};
const starterColors = ['white', 'gray', 'silver', 'red', 'orange', 'gold', 'yellow', 'green', 'lime', 'teal', 'aqua', 'blue',
  'navy', 'purple', 'violet', 'fuchsia', 'pink', 'brown'];
// Common browsing categories supplement the hue-based groups for named pinks, browns, and near-whites.
const namedFamilies: Partial<Record<AtlasColorFamily, readonly string[]>> = {
  brown: ['brown', 'burlywood', 'chocolate', 'peru', 'rosybrown', 'saddlebrown', 'sandybrown', 'sienna', 'tan'],
  pink: ['deeppink', 'hotpink', 'lavenderblush', 'lightpink', 'mistyrose', 'palevioletred', 'pink'],
  magenta: ['darkmagenta', 'fuchsia', 'mediumvioletred'],
  neutral: ['antiquewhite', 'azure', 'floralwhite', 'gainsboro', 'ghostwhite', 'ivory', 'linen', 'mintcream', 'oldlace', 'seashell', 'snow',
    'white', 'whitesmoke'],
};
const familyByKeyword = new Map(Object.entries(namedFamilies).flatMap(([family, keywords]) =>
  keywords.map(keyword => [keyword, family as AtlasColorFamily] as const)));

export const namedColorCatalog: readonly Extract<CatalogSeed, { kind: 'color' }>[] = namedColors.map(
  ([keyword, hex, en, fr, es, pt, de, it, sv, pl, tr, ar], index) => ({
    itemId: 'd5c285ef-a034-4db9-9320-000000' + hex.slice(1).toLowerCase(),
    kind: 'color', slug: keyword, keyword, hex, sourceUri, aliases: aliases[keyword], family: familyByKeyword.get(keyword), revision: 1,
    featuredRank: starterColors.includes(keyword) ? starterColors.indexOf(keyword) + 1 : starterColors.length + index + 1,
    translations: {
      en: { title: en, summary: `The CSS keyword ${keyword} resolves to ${hex}.` },
      fr: { title: fr, summary: `Le mot-clé CSS ${keyword} correspond à ${hex}.` },
      es: { title: es, summary: `La palabra clave de CSS ${keyword} corresponde a ${hex}.` },
      pt: { title: pt, summary: `A palavra-chave de CSS ${keyword} corresponde a ${hex}.` },
      de: { title: de, summary: `Das CSS-Schlüsselwort ${keyword} steht für ${hex}.` },
      it: { title: it, summary: `La parola chiave CSS ${keyword} corrisponde a ${hex}.` },
      sv: { title: sv, summary: `CSS-nyckelordet ${keyword} motsvarar ${hex}.` },
      pl: { title: pl, summary: `Nazwa koloru CSS ${keyword} odpowiada wartości ${hex}.` },
      tr: { title: tr, summary: `CSS anahtar kelimesi ${keyword}, ${hex} değerine karşılık gelir.` },
      ar: { title: ar, summary: `اسم اللون في CSS هو ${keyword} ويقابل القيمة ${hex}.` },
    },
  }),
);
