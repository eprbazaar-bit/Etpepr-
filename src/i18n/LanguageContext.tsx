import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  detectDeviceLanguage,
  getLanguageOption,
  isSupportedLanguageCode,
  LanguageCode,
  LanguageOption,
  SUPPORTED_LANGUAGES,
  translateKey,
  TranslationKey,
} from './languages';

const STORAGE_KEY = 'epr_bazaar_lang_pref';

interface LanguageContextValue {
  language: LanguageCode;
  activeLanguage: LanguageOption;
  isAutoDetected: boolean;
  detectedDeviceLanguage: LanguageOption;
  detectedLocaleTag: string;
  supportedLanguages: readonly LanguageOption[];
  setLanguage: (code: LanguageCode) => void;
  resetToAutoDevice: () => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

function readStoredPreference(): LanguageCode | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (isSupportedLanguageCode(raw)) return raw;
  } catch {
    // Ignore storage access errors in restricted iframes
  }
  return null;
}

function getBrowserDeviceDetection(): { code: LanguageCode; matchedLocale: string } {
  if (typeof navigator === 'undefined') {
    return { code: 'en', matchedLocale: 'en-IN' };
  }
  return detectDeviceLanguage(navigator.languages, navigator.language);
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [deviceDetection, setDeviceDetection] = useState<{ code: LanguageCode; matchedLocale: string }>(() =>
    getBrowserDeviceDetection()
  );
  const [manualLanguage, setManualLanguage] = useState<LanguageCode | null>(() => readStoredPreference());

  const isAutoDetected = manualLanguage === null;
  const language: LanguageCode = manualLanguage ?? deviceDetection.code;
  const activeLanguage = useMemo(() => getLanguageOption(language), [language]);
  const detectedDeviceLanguage = useMemo(
    () => getLanguageOption(deviceDetection.code),
    [deviceDetection.code]
  );

  // Sync <html lang="..."> when active language changes
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = activeLanguage.bcp47;
    }
  }, [activeLanguage.bcp47]);

  // React automatically when user changes OS/browser language while in Auto mode
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleLanguageChange = () => {
      setDeviceDetection(getBrowserDeviceDetection());
    };
    window.addEventListener('languagechange', handleLanguageChange);
    return () => window.removeEventListener('languagechange', handleLanguageChange);
  }, []);

  const setLanguage = useCallback((code: LanguageCode) => {
    setManualLanguage(code);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, code);
      } catch {
        // Ignore storage write errors
      }
    }
  }, []);

  const resetToAutoDevice = useCallback(() => {
    setManualLanguage(null);
    setDeviceDetection(getBrowserDeviceDetection());
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const t = useCallback((key: TranslationKey) => translateKey(language, key), [language]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      activeLanguage,
      isAutoDetected,
      detectedDeviceLanguage,
      detectedLocaleTag: deviceDetection.matchedLocale,
      supportedLanguages: SUPPORTED_LANGUAGES,
      setLanguage,
      resetToAutoDevice,
      t,
    }),
    [
      language,
      activeLanguage,
      isAutoDetected,
      detectedDeviceLanguage,
      deviceDetection.matchedLocale,
      setLanguage,
      resetToAutoDevice,
      t,
    ]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
