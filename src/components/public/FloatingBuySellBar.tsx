import React from 'react';
import { ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import { PublicPage, UserRole } from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';

interface FloatingBuySellBarProps {
  role: UserRole;
  publicPage: PublicPage;
  onBuyClick: () => void;
  onSellClick: () => void;
}

export const FloatingBuySellBar: React.FC<FloatingBuySellBarProps> = ({
  role,
  publicPage,
  onBuyClick,
  onSellClick,
}) => {
  const { t } = useLanguage();

  const buyLabel =
    role === 'buyer'
      ? t('floating.buyerDesk')
      : publicPage === 'buy-credits'
      ? t('floating.startBuying')
      : t('floating.buyCredits');

  const sellLabel =
    role === 'seller'
      ? t('floating.sellerDesk')
      : publicPage === 'sell-credits'
      ? t('floating.startSelling')
      : t('floating.sellCredits');

  return (
    <aside
      aria-label="Quick Buy and Sell EPR Credits"
      className="fixed bottom-0 inset-x-0 sm:bottom-5 sm:right-5 sm:left-auto z-30"
    >
      {/* Mobile Thumb-Zone Dock */}
      <div className="sm:hidden bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] px-3 py-2 pb-safe shadow-[0_-6px_20px_-8px_rgba(10,23,42,0.14)]">
        <div className="grid grid-cols-2 gap-2.5 max-w-lg mx-auto">
          <button
            type="button"
            onClick={onBuyClick}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-[#10233F] hover:bg-[#1E3A8A] active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10233F] cursor-pointer"
          >
            <ArrowDownToLine className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{buyLabel}</span>
          </button>
          <button
            type="button"
            onClick={onSellClick}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-[#16A36A] hover:bg-[#15803D] active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A36A] cursor-pointer"
          >
            <ArrowUpFromLine className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{sellLabel}</span>
          </button>
        </div>
      </div>

      {/* Desktop / Tablet Floating Action Bar */}
      <div className="hidden sm:flex items-center gap-1.5 bg-white/95 backdrop-blur-md border border-[#CBD5E1] rounded-xl p-1.5 shadow-[0_12px_30px_-8px_rgba(10,23,42,0.22)]">
        <button
          type="button"
          onClick={onBuyClick}
          className="h-11 px-4 rounded-lg bg-[#10233F] hover:bg-[#1E3A8A] active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10233F] cursor-pointer"
        >
          <ArrowDownToLine className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{buyLabel}</span>
        </button>
        <button
          type="button"
          onClick={onSellClick}
          className="h-11 px-4 rounded-lg bg-[#16A36A] hover:bg-[#15803D] active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A36A] cursor-pointer"
        >
          <ArrowUpFromLine className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{sellLabel}</span>
        </button>
      </div>
    </aside>
  );
};
