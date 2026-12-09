import { EN_TRANSLATIONS } from './translations/en.ts';
import type { TranslationDictionary, TranslationKey } from './translations/en.ts';
import { TRANSLATIONS_HI_BN_MR } from './translations/hiBnMr.ts';
import { TRANSLATIONS_TE_TA_GU } from './translations/teTaGu.ts';
import { TRANSLATIONS_UR_KN_OR } from './translations/urKnOr.ts';
import { TRANSLATIONS_ML_PA_AS } from './translations/mlPaAs.ts';
import { TRANSLATIONS_MAI_SAT_KS } from './translations/maiSatKs.ts';
import { TRANSLATIONS_NE_KOK_SD } from './translations/neKokSd.ts';
import { TRANSLATIONS_DOI_MNI } from './translations/doiMni.ts';
import { TRANSLATIONS_BRX_SA } from './translations/brxSa.ts';

export type { TranslationDictionary, TranslationKey };

export type LanguageCode =
  | 'en'
  | 'hi'
  | 'bn'
  | 'mr'
  | 'te'
  | 'ta'
  | 'gu'
  | 'ur'
  | 'kn'
  | 'or'
  | 'ml'
  | 'pa'
  | 'as'
  | 'mai'
  | 'sat'
  | 'ks'
  | 'ne'
  | 'kok'
  | 'sd'
  | 'doi'
  | 'mni'
  | 'brx'
  | 'sa';

export interface LanguageOption {
  code: LanguageCode;
  bcp47: string;
  englishName: string;
  nativeName: string;
  shortBadge: string;
  regionHint: string;
  aliases: string[];
  rtl?: boolean;
}

export const SUPPORTED_LANGUAGES: readonly LanguageOption[] = [
  {
    code: 'en',
    bcp47: 'en-IN',
    englishName: 'English',
    nativeName: 'English',
    shortBadge: 'EN',
    regionHint: 'Pan-India',
    aliases: ['en', 'en-in', 'en-us', 'en-gb'],
  },
  {
    code: 'hi',
    bcp47: 'hi-IN',
    englishName: 'Hindi',
    nativeName: 'हिन्दी',
    shortBadge: 'हिं',
    regionHint: 'North & Central India',
    aliases: ['hi', 'hi-in', 'hin'],
  },
  {
    code: 'bn',
    bcp47: 'bn-IN',
    englishName: 'Bengali',
    nativeName: 'বাংলা',
    shortBadge: 'বাং',
    regionHint: 'West Bengal & Tripura',
    aliases: ['bn', 'bn-in', 'bn-bd', 'ben'],
  },
  {
    code: 'mr',
    bcp47: 'mr-IN',
    englishName: 'Marathi',
    nativeName: 'मराठी',
    shortBadge: 'मरा',
    regionHint: 'Maharashtra & Goa',
    aliases: ['mr', 'mr-in', 'mar'],
  },
  {
    code: 'te',
    bcp47: 'te-IN',
    englishName: 'Telugu',
    nativeName: 'తెలుగు',
    shortBadge: 'తె',
    regionHint: 'Andhra Pradesh & Telangana',
    aliases: ['te', 'te-in', 'tel'],
  },
  {
    code: 'ta',
    bcp47: 'ta-IN',
    englishName: 'Tamil',
    nativeName: 'தமிழ்',
    shortBadge: 'தமி',
    regionHint: 'Tamil Nadu & Puducherry',
    aliases: ['ta', 'ta-in', 'tam'],
  },
  {
    code: 'gu',
    bcp47: 'gu-IN',
    englishName: 'Gujarati',
    nativeName: 'ગુજરાતી',
    shortBadge: 'ગુ',
    regionHint: 'Gujarat',
    aliases: ['gu', 'gu-in', 'guj'],
  },
  {
    code: 'ur',
    bcp47: 'ur-IN',
    englishName: 'Urdu',
    nativeName: 'اردو',
    shortBadge: 'اردو',
    regionHint: 'Pan-India',
    aliases: ['ur', 'ur-in', 'urd'],
    rtl: true,
  },
  {
    code: 'kn',
    bcp47: 'kn-IN',
    englishName: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    shortBadge: 'ಕ',
    regionHint: 'Karnataka',
    aliases: ['kn', 'kn-in', 'kan'],
  },
  {
    code: 'or',
    bcp47: 'or-IN',
    englishName: 'Odia',
    nativeName: 'ଓଡ଼ିଆ',
    shortBadge: 'ଓଡ଼ି',
    regionHint: 'Odisha',
    aliases: ['or', 'or-in', 'ori', 'ory'],
  },
  {
    code: 'ml',
    bcp47: 'ml-IN',
    englishName: 'Malayalam',
    nativeName: 'മലയാളം',
    shortBadge: 'മല',
    regionHint: 'Kerala',
    aliases: ['ml', 'ml-in', 'mal'],
  },
  {
    code: 'pa',
    bcp47: 'pa-IN',
    englishName: 'Punjabi',
    nativeName: 'ਪੰਜਾਬੀ',
    shortBadge: 'ਪੰ',
    regionHint: 'Punjab & Chandigarh',
    aliases: ['pa', 'pa-in', 'pa-guru', 'pa-guru-in', 'pan'],
  },
  {
    code: 'as',
    bcp47: 'as-IN',
    englishName: 'Assamese',
    nativeName: 'অসমীয়া',
    shortBadge: 'অস',
    regionHint: 'Assam',
    aliases: ['as', 'as-in', 'asm'],
  },
  {
    code: 'mai',
    bcp47: 'mai-IN',
    englishName: 'Maithili',
    nativeName: 'मैथिली',
    shortBadge: 'मै',
    regionHint: 'Bihar & Jharkhand',
    aliases: ['mai', 'mai-in'],
  },
  {
    code: 'sat',
    bcp47: 'sat-IN',
    englishName: 'Santali',
    nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ',
    shortBadge: 'ᱥᱟ',
    regionHint: 'Jharkhand, Odisha & WB',
    aliases: ['sat', 'sat-in', 'sat-olck', 'sat-olck-in'],
  },
  {
    code: 'ks',
    bcp47: 'ks-IN',
    englishName: 'Kashmiri',
    nativeName: 'کٲشُر',
    shortBadge: 'کٲ',
    regionHint: 'Jammu & Kashmir',
    aliases: ['ks', 'ks-in', 'ks-arab', 'ks-deva', 'kas'],
    rtl: true,
  },
  {
    code: 'ne',
    bcp47: 'ne-IN',
    englishName: 'Nepali',
    nativeName: 'नेपाली',
    shortBadge: 'ने',
    regionHint: 'Sikkim & North Bengal',
    aliases: ['ne', 'ne-in', 'ne-np', 'nep'],
  },
  {
    code: 'kok',
    bcp47: 'kok-IN',
    englishName: 'Konkani',
    nativeName: 'कोंकणी',
    shortBadge: 'कों',
    regionHint: 'Goa & Coastal Karnataka',
    aliases: ['kok', 'kok-in', 'gom', 'gom-in'],
  },
  {
    code: 'sd',
    bcp47: 'sd-IN',
    englishName: 'Sindhi',
    nativeName: 'سنڌي',
    shortBadge: 'سن',
    regionHint: 'Gujarat, Rajasthan & MH',
    aliases: ['sd', 'sd-in', 'sd-deva', 'snd'],
    rtl: true,
  },
  {
    code: 'doi',
    bcp47: 'doi-IN',
    englishName: 'Dogri',
    nativeName: 'डोगरी',
    shortBadge: 'डो',
    regionHint: 'Jammu, HP & Punjab',
    aliases: ['doi', 'doi-in'],
  },
  {
    code: 'mni',
    bcp47: 'mni-IN',
    englishName: 'Manipuri',
    nativeName: 'মৈতৈলোন্',
    shortBadge: 'মৈ',
    regionHint: 'Manipur',
    aliases: ['mni', 'mni-in', 'mni-mtei', 'mni-beng'],
  },
  {
    code: 'brx',
    bcp47: 'brx-IN',
    englishName: 'Bodo',
    nativeName: "बर'",
    shortBadge: 'बर',
    regionHint: 'Assam',
    aliases: ['brx', 'brx-in'],
  },
  {
    code: 'sa',
    bcp47: 'sa-IN',
    englishName: 'Sanskrit',
    nativeName: 'संस्कृतम्',
    shortBadge: 'सं',
    regionHint: 'India',
    aliases: ['sa', 'sa-in', 'san'],
  },
] as const;

export const UI_TRANSLATIONS: Record<LanguageCode, TranslationDictionary> = {
  en: EN_TRANSLATIONS,
  ...TRANSLATIONS_HI_BN_MR,
  ...TRANSLATIONS_TE_TA_GU,
  ...TRANSLATIONS_UR_KN_OR,
  ...TRANSLATIONS_ML_PA_AS,
  ...TRANSLATIONS_MAI_SAT_KS,
  ...TRANSLATIONS_NE_KOK_SD,
  ...TRANSLATIONS_DOI_MNI,
  ...TRANSLATIONS_BRX_SA,
};

export function getLanguageOption(code: string): LanguageOption {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) || SUPPORTED_LANGUAGES[0];
}

export function isSupportedLanguageCode(code: string | null | undefined): code is LanguageCode {
  if (!code) return false;
  return SUPPORTED_LANGUAGES.some((l) => l.code === code);
}

/**
 * Resolves the best matching supported language from a list of BCP-47 device locales
 * (such as navigator.languages and navigator.language).
 */
export function detectDeviceLanguage(
  browserLanguages?: readonly string[] | null,
  fallbackLanguage?: string | null
): { code: LanguageCode; matchedLocale: string } {
  const candidates: string[] = [];
  if (Array.isArray(browserLanguages)) {
    for (const loc of browserLanguages) {
      if (typeof loc === 'string' && loc.trim()) candidates.push(loc.trim());
    }
  }
  if (typeof fallbackLanguage === 'string' && fallbackLanguage.trim()) {
    candidates.push(fallbackLanguage.trim());
  }

  for (const rawLocale of candidates) {
    const lower = rawLocale.toLowerCase().replace(/_/g, '-');
    const baseSubtag = lower.split('-')[0];

    // 1. Exact alias or bcp47 match
    const exact = SUPPORTED_LANGUAGES.find(
      (lang) =>
        lang.bcp47.toLowerCase() === lower ||
        lang.code.toLowerCase() === lower ||
        lang.aliases.includes(lower)
    );
    if (exact) {
      return { code: exact.code, matchedLocale: rawLocale };
    }

    // 2. Primary language subtag match (e.g. hi-Latn-IN -> hi, pa-Guru-IN -> pa, gom-IN -> kok)
    const bySubtag = SUPPORTED_LANGUAGES.find(
      (lang) => lang.code === baseSubtag || lang.aliases.includes(baseSubtag)
    );
    if (bySubtag) {
      return { code: bySubtag.code, matchedLocale: rawLocale };
    }
  }

  return { code: 'en', matchedLocale: candidates[0] || 'en-IN' };
}

export function translateKey(code: LanguageCode, key: TranslationKey): string {
  return UI_TRANSLATIONS[code]?.[key] || EN_TRANSLATIONS[key];
}
