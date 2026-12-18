import en from '@/messages/en.json';
import hi from '@/messages/hi.json';
import mr from '@/messages/mr.json';
import ta from '@/messages/ta.json';
import te from '@/messages/te.json';
import bn from '@/messages/bn.json';
import kn from '@/messages/kn.json';
import ml from '@/messages/ml.json';
import gu from '@/messages/gu.json';
import pa from '@/messages/pa.json';

export type Messages = typeof en;

/** Supported languages. English is the default. */
export const LANGS = [
  { code: 'en', native: 'English', english: 'English', intl: 'en-IN', script: 'latn' },
  { code: 'hi', native: 'हिन्दी', english: 'Hindi', intl: 'hi-IN', script: 'deva' },
  { code: 'mr', native: 'मराठी', english: 'Marathi', intl: 'mr-IN', script: 'deva' },
  { code: 'ta', native: 'தமிழ்', english: 'Tamil', intl: 'ta-IN', script: 'taml' },
  { code: 'te', native: 'తెలుగు', english: 'Telugu', intl: 'te-IN', script: 'telu' },
  { code: 'bn', native: 'বাংলা', english: 'Bengali', intl: 'bn-IN', script: 'beng' },
  { code: 'kn', native: 'ಕನ್ನಡ', english: 'Kannada', intl: 'kn-IN', script: 'knda' },
  { code: 'ml', native: 'മലയാളം', english: 'Malayalam', intl: 'ml-IN', script: 'mlym' },
  { code: 'gu', native: 'ગુજરાતી', english: 'Gujarati', intl: 'gu-IN', script: 'gujr' },
  { code: 'pa', native: 'ਪੰਜਾਬੀ', english: 'Punjabi', intl: 'pa-IN', script: 'guru' },
] as const;

export type Lang = (typeof LANGS)[number]['code'];
export const DEFAULT_LANG: Lang = 'en';
export const LANG_CODES = LANGS.map((l) => l.code) as Lang[];

const DICTS: Record<Lang, Messages> = { en, hi, mr, ta, te, bn, kn, ml, gu, pa };

export function isLang(x: string | undefined | null): x is Lang {
  return !!x && (LANG_CODES as string[]).includes(x);
}

/** The whole message file for one language, for copy that is a list rather than a string. */
export function messages(lang: Lang): Messages {
  return DICTS[lang] ?? DICTS.en;
}

export function langInfo(lang: Lang) {
  return LANGS.find((l) => l.code === lang)!;
}

/** Returns a translator bound to one language: t('reg.fee'), t('reg.count', { n: 3 }). */
export function getT(lang: Lang) {
  const dict = DICTS[lang] ?? DICTS.en;
  return function t(key: string, vars?: Record<string, string | number>): string {
    const pick = (d: unknown) =>
      key.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), d);
    let s = pick(dict) ?? pick(DICTS.en);
    if (typeof s !== 'string') return key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = (s as string).replaceAll(`{${k}}`, String(v));
    return s as string;
  };
}
export type T = ReturnType<typeof getT>;
