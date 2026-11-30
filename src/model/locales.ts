export const locales = ['en', 'fr', 'es', 'pt', 'de', 'it', 'sv', 'pl', 'tr', 'ar'] as const;
export type Locale = typeof locales[number];

export function isLocale(value: unknown): value is Locale {
  return locales.some(locale => locale === value);
}

export function localeDirection(locale: Locale): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}
