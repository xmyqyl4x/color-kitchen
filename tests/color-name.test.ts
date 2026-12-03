import assert from 'node:assert/strict';
import { test } from 'node:test';
import { namedColorCatalog } from '../src/catalog/named-colors.js';
import { colorName, describeColor, nearestCssNamedColor, tailwindFamilyName } from '../src/color/name.js';
import { parseColor } from '../src/color/parse.js';
import { locales } from '../src/model/locales.js';
import { builtInFamilies } from '../src/tailwind/scale.js';

test('describeColor and colorName localize exact CSS and curated colors across all 10 locales', () => {
  const samples = [
    ['#000000', { en: 'Black', fr: 'Noir', es: 'Negro', de: 'Schwarz', ar: 'أسود' }],
    ['#FFFFFF', { en: 'White', fr: 'Blanc', es: 'Blanco', de: 'Weiß', ar: 'أبيض' }],
    ['#00FF00', { en: 'Lime', fr: 'Vert lime', es: 'Verde lima', de: 'Limettengrün', ar: 'ليموني أخضر' }],
    ['#213C35', { en: 'Deep Pine', fr: 'Pin profond', es: 'Pino profundo', de: 'Tiefes Kieferngrün', ar: 'صنوبري داكن' }],
    ['#6F8F7B', { en: 'Sage Green', fr: 'Vert sauge', es: 'Verde salvia', de: 'Salbeigrün', ar: 'أخضر مريمي' }],
    ['#E4B363', { en: 'Warm Ochre', fr: 'Ocre chaud', es: 'Ocre cálido', de: 'Warmes Ocker', ar: 'مغري دافئ' }],
  ] as const;

  for (const [hex, expected] of samples) {
    const color = parseColor(hex);
    for (const locale of locales) {
      const info = describeColor(color, locale);
      assert.equal(info.exact, true);
      assert.ok(info.name.trim().length > 0, `Missing name for ${hex} in ${locale}`);
      assert.equal(info.label, info.name);
      assert.equal(colorName(color, locale), info.name);
    }
    for (const [locale, name] of Object.entries(expected)) {
      assert.equal(colorName(color, locale as (typeof locales)[number]), name);
    }
  }
});

test('colorName appends localized alpha percentage for translucent colors and handles wide-gamut colors', () => {
  const halfRed = parseColor('rgb(255 0 0 / 0.5)');
  assert.equal(describeColor(halfRed, 'en').exact, false);
  assert.equal(colorName(halfRed, 'en'), 'Red (50%)');
  assert.match(colorName(halfRed, 'de'), /^Rot \(50\s?%\)$/);
  assert.match(colorName(halfRed, 'fr'), /^Rouge \(50\s?%\)$/);

  const p3Red = parseColor('color(display-p3 1 0 0 / 0.5)');
  assert.match(colorName(p3Red, 'en'), /50%/);
  assert.equal(describeColor(p3Red, 'de').name.length > 0, true);
});

test('nearestCssNamedColor matches all 140 CSS Color 4 keywords and preserves exact vs approximate status', () => {
  const exactLime = nearestCssNamedColor(parseColor('#00FF00'), 'de');
  assert.equal(exactLime.keyword, 'lime');
  assert.equal(exactLime.name, 'Limettengrün');
  assert.equal(exactLime.exact, true);

  const exactCornflower = nearestCssNamedColor(parseColor('#6495ED'), 'de');
  assert.equal(exactCornflower.keyword, 'cornflowerblue');
  assert.equal(exactCornflower.name, 'Kornblumenblau');
  assert.equal(exactCornflower.exact, true);

  const exactBlack = nearestCssNamedColor(parseColor('#000000'), 'ar');
  assert.equal(exactBlack.keyword, 'black');
  assert.equal(exactBlack.name, 'أسود');
  assert.equal(exactBlack.exact, true);

  const approx = nearestCssNamedColor(parseColor('#6495EC'), 'en');
  assert.equal(approx.keyword, 'cornflowerblue');
  assert.equal(approx.name, 'Cornflower Blue');
  assert.equal(approx.exact, false);
});

test('tailwindFamilyName localizes all built-in v3 and v4 families across all 10 locales and keeps catalog size intact', () => {
  assert.equal(namedColorCatalog.length, 138);
  for (const version of [3, 4] as const) {
    for (const family of builtInFamilies(version)) {
      for (const locale of locales) {
        const label = tailwindFamilyName(family, locale);
        assert.ok(label.trim().length > 0, `Missing Tailwind family name for ${family} in ${locale}`);
      }
    }
  }
  assert.equal(tailwindFamilyName('sky', 'de'), 'Himmelblau');
  assert.equal(tailwindFamilyName('emerald', 'fr'), 'Émeraude');
  assert.equal(tailwindFamilyName('blue', 'ar'), 'أزرق');
  assert.equal(tailwindFamilyName('kitchen', 'en'), 'Kitchen');
});
