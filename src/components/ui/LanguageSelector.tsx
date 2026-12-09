import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Globe, RotateCcw, Search, Smartphone } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface LanguageSelectorProps {
  dark?: boolean;
  align?: 'left' | 'right';
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  dark = false,
  align = 'left',
}) => {
  const {
    language,
    activeLanguage,
    isAutoDetected,
    detectedDeviceLanguage,
    supportedLanguages,
    setLanguage,
    resetToAutoDevice,
    t,
  } = useLanguage();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    const focusTimer = window.setTimeout(() => searchInputRef.current?.focus(), 40);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  const filteredLanguages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return supportedLanguages;
    return supportedLanguages.filter(
      (item) =>
        item.englishName.toLowerCase().includes(q) ||
        item.nativeName.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.regionHint.toLowerCase().includes(q)
    );
  }, [query, supportedLanguages]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setQuery('');
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t('lang.selectTitle')} (23). ${t('lang.active')}: ${activeLanguage.englishName}${
          isAutoDetected ? ` (${t('lang.deviceAuto')})` : ''
        }`}
        title={`${activeLanguage.nativeName} (${activeLanguage.englishName}) · ${
          isAutoDetected ? t('lang.deviceAuto') : t('lang.saved')
        }`}
        className={`group inline-flex items-center gap-1.5 h-9 sm:h-9 px-2 sm:px-2.5 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
          dark
            ? open
              ? 'bg-white/15 border-[#4ADE80] text-white'
              : 'bg-white/5 border-white/15 text-white hover:bg-white/10 hover:border-white/30'
            : open
            ? 'bg-[#F0FDF4] border-[#16A36A] text-[#0A172A] shadow-xs'
            : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0A172A] hover:bg-white hover:border-[#94A3B8]'
        }`}
      >
        <span className="relative inline-flex items-center justify-center shrink-0">
          <Globe
            className={`w-3.5 h-3.5 ${dark ? 'text-[#4ADE80]' : 'text-[#16A36A]'}`}
            aria-hidden="true"
          />
          <span
            className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-[#16A36A] ring-1 ring-white"
            aria-hidden="true"
          />
        </span>

        <span className="font-semibold tracking-tight leading-none max-w-[68px] sm:max-w-none truncate">
          <span className="sm:hidden">{activeLanguage.shortBadge}</span>
          <span className="hidden sm:inline">{activeLanguage.nativeName}</span>
        </span>

        <span
          className={`hidden md:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold leading-none ${
            isAutoDetected
              ? dark
                ? 'bg-[#16A36A]/25 text-[#86EFAC]'
                : 'bg-[#DCFCE7] text-[#15803D]'
              : dark
              ? 'bg-white/10 text-[#CBD5E1]'
              : 'bg-[#E2E8F0] text-[#334155]'
          }`}
        >
          {isAutoDetected ? t('lang.autoShort') : activeLanguage.code.toUpperCase()}
        </span>

        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
            dark ? 'text-[#94A3B8]' : 'text-[#64748B]'
          } ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t('lang.selectTitle')}
          className={`absolute top-full mt-2 z-50 w-[min(370px,calc(100vw-1.5rem))] sm:w-[410px] rounded-xl bg-white border border-[#CBD5E1] shadow-[0_20px_45px_-12px_rgba(10,23,42,0.28)] overflow-hidden text-[#0A172A] ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {/* Header with active indicator & device auto-detect control */}
          <div className="px-3.5 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-[#16A36A] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#0A172A] leading-tight">
                    {t('lang.selectTitle')} <span className="font-mono text-[#64748B] font-semibold">(23)</span>
                  </div>
                  <div className="text-[11px] text-[#475569] truncate mt-0.5">
                    {t('lang.active')}: <span className="font-semibold text-[#0A172A]">{activeLanguage.nativeName}</span>{' '}
                    ({activeLanguage.englishName})
                  </div>
                </div>
              </div>

              {isAutoDetected ? (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#DCFCE7] text-[#15803D] text-[10px] font-semibold shrink-0">
                  <Smartphone className="w-3 h-3 shrink-0" />
                  {t('lang.deviceAuto')}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    resetToAutoDevice();
                    setOpen(false);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F0FDF4] hover:border-[#16A36A] text-[#0A172A] text-[10px] font-semibold shrink-0 transition-colors cursor-pointer"
                  title={`${t('lang.deviceAuto')}: ${detectedDeviceLanguage.englishName}`}
                >
                  <RotateCcw className="w-3 h-3 text-[#16A36A] shrink-0" />
                  {t('lang.autoShort')} ({detectedDeviceLanguage.shortBadge})
                </button>
              )}
            </div>

            {/* Search 23 languages */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('lang.searchPlaceholder')}
                className="w-full h-8 pl-8 pr-3 text-xs bg-white border border-[#CBD5E1] rounded-lg text-[#0A172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#16A36A]"
              />
            </div>
          </div>

          {/* 23 Languages Grid */}
          <div
            role="listbox"
            aria-label={t('lang.selectTitle')}
            className="max-h-[300px] overflow-y-auto overscroll-contain p-2 grid grid-cols-2 gap-1.5"
          >
            {filteredLanguages.length === 0 ? (
              <div className="col-span-2 py-6 text-center text-xs text-[#64748B]">
                {t('lang.noMatch')} &ldquo;{query}&rdquo;
              </div>
            ) : (
              filteredLanguages.map((item) => {
                const selected = item.code === language;
                return (
                  <button
                    key={item.code}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      setLanguage(item.code);
                      setOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-lg border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                      selected
                        ? 'bg-[#F0FDF4] border-[#16A36A] text-[#0A172A]'
                        : 'bg-white border-transparent hover:bg-[#F8FAFC] hover:border-[#E2E8F0] text-[#334155]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#0A172A] truncate leading-snug">
                        {item.nativeName}
                      </div>
                      <div className="text-[10px] text-[#64748B] truncate leading-tight">
                        {item.englishName}
                      </div>
                    </div>
                    {selected ? (
                      <span className="w-4 h-4 rounded-full bg-[#16A36A] text-white flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    ) : (
                      <span className="font-mono text-[10px] uppercase text-[#94A3B8] shrink-0">
                        {item.code}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Footer info */}
          <div className="px-3.5 py-2 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between gap-2 text-[10px] text-[#64748B]">
            <span>{t('lang.footerLabel')}</span>
            <span className="font-mono text-[#15803D] font-semibold">
              {isAutoDetected ? t('lang.autoSelected') : t('lang.saved')}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
