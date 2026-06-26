import { translations, TranslationLanguage } from './translations';

export type TranslationKey = string;

export function translate(language: TranslationLanguage, key: TranslationKey): string {
  const parts = key.split('.');
  let current: unknown = translations[language];

  for (const part of parts) {
    if (!current || typeof current !== 'object' || !(part in current)) {
      return key;
    }

    current = (current as Record<string, unknown>)[part];
  }

  return typeof current === 'string' ? current : key;
}

export { translations };
export type { TranslationLanguage };
