import React from 'react';
import { MarketplaceProvider, useMarketplace } from './context/MarketplaceContext';
import { PublicWebsite } from './components/public/PublicWebsite';
import { AuthScreens } from './components/auth/AuthScreens';
import { BuyerPortal } from './components/portals/BuyerPortal';
import { SellerPortal } from './components/portals/SellerPortal';
import { FacilitatorPortal } from './components/portals/FacilitatorPortal';
import { AdminPortal } from './components/portals/AdminPortal';
import { ToastContainer, WebLoader } from './components/ui/DesignSystem';
import { OfflineIndicator } from './components/ui/PWAInstall';
import { LanguageProvider } from './i18n/LanguageContext';

const AppRouter: React.FC = () => {
  const {
    role,
    publicPage,
    selectedPublicOfferId,
    viewingPublicOfferWhileSignedIn,
    authLoading,
    toasts,
    dismissToast,
  } = useMarketplace();

  const authPages = new Set([
    'login',
    'login-error',
    'access-denied',
    'profile-completion',
    'password-reset',
  ]);

  if (authLoading) {
    return <WebLoader label="Loading EPR Bazaar..." />;
  }

  const showSharedOfferView =
    publicPage === 'offer-details' &&
    Boolean(selectedPublicOfferId) &&
    (role === 'public' || viewingPublicOfferWhileSignedIn);

  return (
    <>
      {showSharedOfferView ? (
        <PublicWebsite />
      ) : role === 'buyer' ? (
        <BuyerPortal />
      ) : role === 'seller' ? (
        <SellerPortal />
      ) : role === 'facilitator' ? (
        <FacilitatorPortal />
      ) : role === 'admin' ? (
        <AdminPortal />
      ) : authPages.has(publicPage) ? (
        <PublicWebsite>
          <AuthScreens />
        </PublicWebsite>
      ) : (
        <PublicWebsite />
      )}
      <OfflineIndicator />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
};

export default function App() {
  return (
    <LanguageProvider>
      <MarketplaceProvider>
        <AppRouter />
      </MarketplaceProvider>
    </LanguageProvider>
  );
}
