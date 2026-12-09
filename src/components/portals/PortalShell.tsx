import React, { useState } from 'react';
import { Bell, LogOut, Menu, X } from 'lucide-react';
import { EprRateTickerBar, ErrorAlertBanner, LogoMark } from '../ui/DesignSystem';
import { LanguageSelector } from '../ui/LanguageSelector';
import { PWAInstallButton } from '../ui/PWAInstall';
import { useMarketplace } from '../../context/MarketplaceContext';
import { useLanguage } from '../../i18n/LanguageContext';

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface PortalShellProps {
  portalTitle: string;
  userTitle: string;
  userSubtitle: string;
  navItems: SidebarNavItem[];
  activeTab: string;
  onSelectTab: (tab: string) => void;
  onOpenNotifications: () => void;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export const PortalShell: React.FC<PortalShellProps> = ({
  portalTitle,
  userTitle,
  userSubtitle,
  navItems,
  activeTab,
  onSelectTab,
  onOpenNotifications,
  headerAction,
  children,
}) => {
  const { role, notifications, publishedRates, logout, navigatePublic, connectionError, permissionError } = useMarketplace();
  const { t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  const unreadCount = notifications.filter((n) => n.targetRole === role && !n.read).length;

  // Select up to 4 high-frequency portal tabs for thumb-zone mobile bottom navigation
  const preferredBottomIds = [
    'overview',
    'submit-selling-offer',
    'my-selling-offers',
    'submit-requirement',
    'my-requirements',
    'offers-received',
    'my-listings',
    'my-orders',
    'seller-offers-approval',
    'listings-approval',
    'matching-opportunities',
    'orders',
  ];
  const bottomNavItems: SidebarNavItem[] = [];
  for (const id of preferredBottomIds) {
    if (bottomNavItems.length >= 4) break;
    const found = navItems.find((item) => item.id === id);
    if (found && !bottomNavItems.some((b) => b.id === found.id)) {
      bottomNavItems.push(found);
    }
  }
  for (const item of navItems) {
    if (bottomNavItems.length >= 4) break;
    if (!bottomNavItems.some((b) => b.id === item.id)) {
      bottomNavItems.push(item);
    }
  }

  const formatShortTabLabel = (label: string) => {
    if (label === 'Submit Selling Offer') return 'Post Offer';
    if (label === 'My Selling Offers') return 'My Offers';
    if (label === 'Submit Requirement') return 'New Req';
    if (label === 'My Requirements') return 'Requests';
    if (label === 'Offers Received') return 'Offers';
    if (label === 'Matching Opportunities') return 'Matches';
    if (label === 'Seller Offers Approval') return 'Approvals';
    if (label === 'Listings Approval') return 'Approvals';
    return label.split(' ').slice(0, 2).join(' ');
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#10233F] text-white">
      <div className="h-16 px-4 sm:px-5 flex items-center justify-between border-b border-white/10 shrink-0">
        <LogoMark dark onClick={() => navigatePublic('home')} />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded text-[#CBD5E1] hover:text-white cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-white/10">
        <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">{portalTitle}</div>
        <div className="text-xs font-semibold text-white truncate mt-0.5">{userTitle}</div>
        <div className="text-[11px] font-mono text-[#94A3B8] truncate">{userSubtitle}</div>
      </div>

      <nav className="flex-1 overflow-y-auto overscroll-contain px-3 py-3 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                setMobileOpen(false);
              }}
              className={`w-full min-h-[44px] lg:min-h-0 flex items-center justify-between gap-2.5 px-3 py-2 rounded-md text-[13px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-white/15 text-white font-semibold'
                  : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#16A36A] text-white shrink-0">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-2 shrink-0 pb-safe">
        <PWAInstallButton variant="sidebar" />
        <button
          type="button"
          onClick={() => navigatePublic('home')}
          className="w-full min-h-[40px] lg:min-h-0 flex items-center justify-center px-3 py-2 rounded-md text-xs font-medium text-[#CBD5E1] bg-white/5 hover:bg-white/10 cursor-pointer"
        >
          {t('portal.publicHome')}
        </button>
        <button
          type="button"
          onClick={() => void logout()}
          className="w-full min-h-[40px] lg:min-h-0 flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium text-[#FDA4AF] hover:bg-white/10 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{t('portal.signOut')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F7FB]">
      <aside className="hidden lg:block w-[260px] shrink-0 sticky top-0 h-screen">{SidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[280px] max-w-[85vw] h-full shadow-2xl">{SidebarContent}</div>
          <div
            className="flex-1 bg-[#0A172A]/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <EprRateTickerBar rates={publishedRates} />
        <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md">
          <header className="h-14 sm:h-16 border-b border-[#E2E8F0] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-[#E2E8F0] text-[#0A172A] active:bg-[#F1F5F9] shrink-0 cursor-pointer"
                aria-label="Open navigation"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="text-[#64748B] hidden sm:inline whitespace-nowrap">{portalTitle}</span>
                <span className="text-[#CBD5E1] hidden sm:inline">/</span>
                <span className="font-display font-semibold text-[#0A172A] capitalize truncate">
                  {activeTab.replace(/-/g, ' ')}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              <div className="hidden sm:flex items-center">{headerAction}</div>
              <LanguageSelector align="right" />
              <PWAInstallButton variant="portal" />
              <button
                type="button"
                onClick={onOpenNotifications}
                className="relative min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 flex items-center justify-center sm:p-2 rounded-lg border border-[#E2E8F0] text-[#334155] hover:bg-[#F8FAFC] cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 sm:-top-1 sm:-right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#16A36A] text-white font-mono text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>
          </header>
        </div>

        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-[1400px] w-full mx-auto space-y-5 sm:space-y-6">
          {headerAction && <div className="sm:hidden flex justify-end">{headerAction}</div>}
          {connectionError && (
            <ErrorAlertBanner title="Service Connection Notice" message={connectionError} />
          )}
          {permissionError && (
            <ErrorAlertBanner title="Account Sync Notice" message={permissionError} />
          )}
          {children}
        </main>
      </div>

      {/* Mobile Thumb-Zone Bottom Navigation Bar */}
      <nav
        aria-label="Portal quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] pb-safe shadow-[0_-4px_16px_rgba(10,23,42,0.06)]"
      >
        <div className="grid grid-cols-5 h-14 items-center">
          {bottomNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative flex flex-col items-center justify-center h-full px-1 transition-colors cursor-pointer ${
                  active ? 'text-[#10233F]' : 'text-[#64748B]'
                }`}
              >
                <span className="relative">
                  <Icon className={`w-5 h-5 ${active ? 'text-[#16A36A]' : ''}`} />
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 h-4 min-w-[16px] px-1 rounded-full bg-[#16A36A] text-white font-mono text-[9px] font-bold flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                </span>
                <span className={`text-[10px] mt-0.5 truncate max-w-full ${active ? 'font-bold text-[#0A172A]' : 'font-medium'}`}>
                  {formatShortTabLabel(item.label)}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex flex-col items-center justify-center h-full px-1 text-[#64748B] active:text-[#0A172A] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
            <span className="text-[10px] font-medium mt-0.5">{t('portal.menu')}</span>
          </button>
        </div>
      </nav>
    </div>
  );
};
