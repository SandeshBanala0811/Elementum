import type { LanguageCode } from '../data/types';
import { en } from './en';
import { hi } from './hi';
import { te } from './te';
import type { TranslationBundle } from './types';

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en,
  hi,
  te,
};

export const AVAILABLE_LANGUAGES: Array<{ code: LanguageCode; label: string }> = [
  { code: 'en', label: 'EN' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'te', label: 'తెలుగు' },
];

export function useTranslations(lang: LanguageCode): TranslationBundle {
  return TRANSLATIONS[lang] ?? en;
}
