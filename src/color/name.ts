import type { ColorValue } from '../model/color.js';
import { locales, type Locale } from '../model/locales.js';
import { convertColor, toHex } from './convert.js';
import { blackNamedColorEntry, cssNamedColorEntries, curatedColorEntries, tailwindFamilyLabels, type LocalizedColorEntry } from './name-data.js';
import { parseColor } from './parse.js';

type Lab = readonly [number, number, number];
type IndexedColor = Readonly<{
  keyword?: string;
  hex: string;
  lab: Lab;
  labels: Readonly<Record<Locale, string>>;
}>;

export type ColorDescription = Readonly<{
  name: string;
  label: string;
  hex: string;
  exact: boolean;
  keyword?: string;
}>;

export type NearestCssColor = Readonly<{
  keyword: string;
  name: string;
  hex: string;
  exact: boolean;
}>;

function labCoordinates(color: ColorValue): Lab {
  const [l, c, h] = convertColor(color, 'oklch').color.components;
  const radians = h * Math.PI / 180;
  return [l, c * Math.cos(radians), c * Math.sin(radians)];
}

function squaredDistance(left: Lab, right: Lab) {
  return (left[0] - right[0]) ** 2 + (left[1] - right[1]) ** 2 + (left[2] - right[2]) ** 2;
}

function indexEntry(entry: LocalizedColorEntry): IndexedColor {
  const [keyword, hex, ...names] = entry;
  const labels = Object.fromEntries(locales.map((locale, index) => [locale, names[index]!])) as Record<Locale, string>;
  return {
    keyword: keyword || undefined,
    hex: hex.toUpperCase(),
    lab: labCoordinates(parseColor(hex)),
    labels,
  };
}

let cachedCss: readonly IndexedColor[] | undefined;
let cachedAll: readonly IndexedColor[] | undefined;
let cachedExactByHex: Map<string, IndexedColor> | undefined;
const percentFormatters = new Map<Locale, Intl.NumberFormat>();

function tables() {
  if (!cachedCss || !cachedAll || !cachedExactByHex) {
    const css = [blackNamedColorEntry, ...cssNamedColorEntries].map(indexEntry);
    const curated = curatedColorEntries.map(indexEntry);
    const all = [...css, ...curated];
    const exact = new Map<string, IndexedColor>();
    for (const item of all) {
      if (!exact.has(item.hex)) exact.set(item.hex, item);
    }
    cachedCss = css;
    cachedAll = all;
    cachedExactByHex = exact;
  }
  return { css: cachedCss, all: cachedAll, exact: cachedExactByHex };
}

function formatAlpha(alpha: number, locale: Locale) {
  let formatter = percentFormatters.get(locale);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 });
    percentFormatters.set(locale, formatter);
  }
  return formatter.format(alpha);
}

function findNearest(list: readonly IndexedColor[], target: Lab) {
  let best = list[0]!;
  let bestDistance = squaredDistance(best.lab, target);
  for (let index = 1; index < list.length; index++) {
    const candidate = list[index]!;
    const distance = squaredDistance(candidate.lab, target);
    if (distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
    }
  }
  return { entry: best, distance: bestDistance };
}

export function describeColor(color: ColorValue, locale: Locale): ColorDescription {
  const { all, exact: exactByHex } = tables();
  const opaque: ColorValue = { ...color, alpha: 1 };
  const hex = toHex(opaque).hex.toUpperCase();
  const exactHex = color.space === 'srgb' && color.components.every(channel =>
    Math.abs(Math.round(channel * 255) / 255 - channel) < 1e-12);
  const direct = exactHex ? exactByHex.get(hex) : undefined;
  let match: IndexedColor;
  let exact: boolean;
  if (direct) {
    match = direct;
    exact = color.alpha === 1;
  } else {
    const nearest = findNearest(all, labCoordinates(opaque));
    match = nearest.entry;
    exact = color.alpha === 1 && nearest.distance < 1e-12;
  }
  const name = match.labels[locale];
  const label = color.alpha < 1 ? `${name} (${formatAlpha(color.alpha, locale)})` : name;
  return { name, label, hex: match.hex, exact, keyword: match.keyword };
}

export function colorName(color: ColorValue, locale: Locale) {
  return describeColor(color, locale).label;
}

export function nearestCssNamedColor(color: ColorValue, locale: Locale): NearestCssColor {
  const { css } = tables();
  const opaque: ColorValue = { ...color, alpha: 1 };
  const hex = toHex(opaque).hex.toUpperCase();
  const exactHex = color.space === 'srgb' && color.components.every(channel =>
    Math.abs(Math.round(channel * 255) / 255 - channel) < 1e-12);
  const direct = exactHex ? css.find(entry => entry.hex === hex) : undefined;
  if (direct) {
    return {
      keyword: direct.keyword!,
      name: direct.labels[locale],
      hex: direct.hex,
      exact: color.alpha === 1,
    };
  }
  const nearest = findNearest(css, labCoordinates(opaque));
  return {
    keyword: nearest.entry.keyword!,
    name: nearest.entry.labels[locale],
    hex: nearest.entry.hex,
    exact: color.alpha === 1 && nearest.distance < 1e-12,
  };
}

export function tailwindFamilyName(family: string, locale: Locale) {
  const labels = tailwindFamilyLabels[family.toLowerCase()];
  if (labels) return labels[locale];
  return family ? family[0]!.toUpperCase() + family.slice(1) : family;
}
