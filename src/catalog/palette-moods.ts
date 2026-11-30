import type { Locale } from '../model/locales.js';

export const paletteMoods = {
  earthy: { en: 'Earthy', fr: 'Terreux', es: 'Terroso', pt: 'Terroso', de: 'Erdig', it: 'Terroso', sv: 'Jordnära', pl: 'Ziemisty', tr: 'Toprak', ar: 'ترابي' },
  pastel: { en: 'Pastel', fr: 'Pastel', es: 'Pastel', pt: 'Pastel', de: 'Pastell', it: 'Pastello', sv: 'Pastell', pl: 'Pastelowy', tr: 'Pastel', ar: 'باستيل' },
  bold: { en: 'Bold', fr: 'Audacieux', es: 'Atrevido', pt: 'Ousado', de: 'Kräftig', it: 'Deciso', sv: 'Stark', pl: 'Odważny', tr: 'Cesur', ar: 'جريء' },
  moody: { en: 'Moody', fr: 'Sombre', es: 'Sombrío', pt: 'Sombrio', de: 'Düster', it: 'Intenso', sv: 'Stämningsfull', pl: 'Nastrojowy', tr: 'Atmosferik', ar: 'عميق' },
  minimal: { en: 'Minimal', fr: 'Minimaliste', es: 'Minimalista', pt: 'Minimalista', de: 'Minimalistisch', it: 'Minimalista', sv: 'Minimalistisk', pl: 'Minimalistyczny', tr: 'Minimal', ar: 'بسيط' },
  retro: { en: 'Retro', fr: 'Rétro', es: 'Retro', pt: 'Retro', de: 'Retro', it: 'Retrò', sv: 'Retro', pl: 'Retro', tr: 'Retro', ar: 'كلاسيكي' },
  fresh: { en: 'Fresh', fr: 'Frais', es: 'Fresco', pt: 'Fresco', de: 'Frisch', it: 'Fresco', sv: 'Fräsch', pl: 'Świeży', tr: 'Ferah', ar: 'منعش' },
  warm: { en: 'Warm', fr: 'Chaleureux', es: 'Cálido', pt: 'Quente', de: 'Warm', it: 'Caldo', sv: 'Varm', pl: 'Ciepły', tr: 'Sıcak', ar: 'دافئ' },
} as const satisfies Record<string, Record<Locale, string>>;

export type PaletteMood = keyof typeof paletteMoods;
