import React, { lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import { UserProvider, useAuth } from './contexts/UserContext.jsx';
import { logger } from './utils/logger.js';
import PricingPage from './components/PricingPage.jsx';
import FacePhotosPage from './components/FacePhotosPage.jsx';
import AIImageGenerator from './components/AIImageGenerator.jsx';
import TermsOfService from './components/TermsOfService.jsx';
import PrivacyPolicy from './components/PrivacyPolicy.jsx';
import ErrorReports from './components/ErrorReports.jsx';
import ToastProvider from './components/Toast/ToastContainer.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import StripeProvider from './components/StripeProvider.jsx';

// Lazy load the main component for better initial load performance
const PhotoElementRandomizer = lazy(() => import('./PhotoElementRandomizer'));

const Loading = ({ slow }) => (
  <div className="app-loading" role="status">
    <p>{slow ? 'This is taking longer than it should.' : 'Opening the studio'}</p>
    {slow && <button onClick={() => window.location.reload()}>Reload</button>}
  </div>
);

// Inner component that uses the auth context
const AppContent = () => {
  const { user, loading, isLoggedIn, authError, printDebugReport } = useAuth();
  const [loadingTooLong, setLoadingTooLong] = React.useState(false);
  const [currentRoute, setCurrentRoute] = React.useState(() => window.location.hash);
  const [, forceUpdate] = React.useReducer(x => x + 1, 0);

  // Handle hash-based routing with polling as fallback
  React.useEffect(() => {
    let lastHash = window.location.hash;
    
    const handleHashChange = () => {
      const newHash = window.location.hash;
      logger.log('[App.jsx] Hash changed to:', newHash);
      lastHash = newHash;
      setCurrentRoute(newHash);
      forceUpdate(); // Force re-render
    };
    
    // Set initial route
    const initialHash = window.location.hash;
    logger.log('[App.jsx] Initial hash:', initialHash);
    setCurrentRoute(initialHash);
    
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handleHashChange);
    
    // Poll for hash changes as fallback (in case hashchange doesn't fire)
    const pollInterval = setInterval(() => {
      const currentHash = window.location.hash;
      if (currentHash !== lastHash) {
        logger.log('[App.jsx] Hash detected via polling:', currentHash);
        lastHash = currentHash;
        setCurrentRoute(currentHash);
        forceUpdate();
      }
    }, 100);
    
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handleHashChange);
      clearInterval(pollInterval);
    };
  }, []);

  // Always read hash directly in render as fallback
  const actualRoute = window.location.hash || currentRoute;

  // Debug logging for auth state
  React.useEffect(() => {
    logger.log('[AppContent] ===== AUTH STATE IN APP =====');
    logger.log('[AppContent] loading:', loading);
    logger.log('[AppContent] user:', user ? `exists (uid: ${user?.uid})` : 'null');
    logger.log('[AppContent] isLoggedIn:', isLoggedIn);
    logger.log('[AppContent] authError:', authError);
  }, [user, loading, isLoggedIn, authError]);

  // CRITICAL: Show warning if loading takes too long
  React.useEffect(() => {
    if (loading) {
      let isMounted = true;
      const timer = setTimeout(() => {
        if (isMounted) {
          setLoadingTooLong(true);
          logger.warn('[AppContent] Loading has taken more than 5 seconds');
          if (printDebugReport && typeof printDebugReport === 'function') {
            try {
              printDebugReport();
            } catch (error) {
              logger.error('[AppContent] Error in printDebugReport:', error);
            }
          }
        }
      }, 5000);
      return () => {
        isMounted = false;
        clearTimeout(timer);
      };
    } else {
      setLoadingTooLong(false);
      return undefined; // Explicit cleanup
    }
  }, [loading]); // Removed printDebugReport from deps to prevent unnecessary re-runs

  // CRITICAL FIX: Show loading spinner ONLY during initial auth check
  if (loading) {
    return (
      <ErrorBoundary>
        <Loading slow={loadingTooLong} />
      </ErrorBoundary>
    );
  }


  // Show pricing page if route is #pricing
  if (actualRoute === '#pricing') {
    return <PricingPage />;
  }

  // Show face photos page if route is #face-photos
  if (actualRoute === '#face-photos') {
    return <FacePhotosPage />;
  }


  // Show AI image generator page if route is #ai-image-generator
  if (actualRoute === '#ai-image-generator') {
    logger.log('[App.jsx] Rendering AIImageGenerator component, actualRoute:', actualRoute);
    return <AIImageGenerator />;
  }

  // Show terms of service page if route is #terms
  if (actualRoute === '#terms') {
    return <TermsOfService />;
  }

  // Show privacy policy page if route is #privacy
  if (actualRoute === '#privacy') {
    return <PrivacyPolicy />;
  }

  // Show error reports page if route is #error-reports
  if (actualRoute === '#error-reports') {
    return <ErrorReports />;
  }

  // Show main app directly - no landing page gate
  // Users can try the product immediately, auth only required for saving/premium features
  return (
    <motion.div
      className="app-shell"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      style={{ position: 'relative' }}
    >
      <Suspense
        fallback={<Loading />}
      >
        <ErrorBoundary>
          <PhotoElementRandomizer />
        </ErrorBoundary>
      </Suspense>
    </motion.div>
  );
};

// Wrapper component (debug panel removed for production)
const AppWithDebug = () => {
  return <AppContent />;
};

// Main App component wrapped with UserProvider, ToastProvider, StripeProvider, and ErrorBoundary
const App = () => {
  // Check if Firebase is configured
  const firebaseConfigured = import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID;
  
  if (!firebaseConfigured) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #fff1dc 0%, #fff1dc 100%)',
        color: '#3c0616',
        padding: '20px',
        textAlign: 'center'
      }}>
        <div style={{ maxWidth: '600px' }}>
          <h1 style={{ fontSize: '24px', marginBottom: '16px', color: '#8a4200' }}>Add your Firebase settings first</h1>
          <p style={{ fontSize: '16px', marginBottom: '24px', opacity: 0.9 }}>
            Pose Prompter needs them to start. Put them in <code style={{ background: 'rgba(60, 6, 22, 0.09)', padding: '2px 6px', borderRadius: '4px' }}>.env.local</code> file.
          </p>
          <div style={{ background: 'rgba(60, 6, 22, 0.045)', padding: '20px', borderRadius: '8px', textAlign: 'left', fontSize: '14px' }}>
            <p style={{ marginBottom: '12px' }}>Required environment variables:</p>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>• VITE_FIREBASE_API_KEY</li>
              <li style={{ marginBottom: '8px' }}>• VITE_FIREBASE_AUTH_DOMAIN</li>
              <li style={{ marginBottom: '8px' }}>• VITE_FIREBASE_PROJECT_ID</li>
              <li style={{ marginBottom: '8px' }}>• VITE_FIREBASE_STORAGE_BUCKET</li>
              <li style={{ marginBottom: '8px' }}>• VITE_FIREBASE_MESSAGING_SENDER_ID</li>
              <li style={{ marginBottom: '8px' }}>• VITE_FIREBASE_APP_ID</li>
            </ul>
            <p style={{ marginTop: '16px', fontSize: '14px', opacity: 0.7 }}>
              After adding these variables, restart the dev server.
            </p>
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <ErrorBoundary>
      <UserProvider>
        <StripeProvider>
          <ToastProvider>
            <AppWithDebug />
          </ToastProvider>
        </StripeProvider>
      </UserProvider>
    </ErrorBoundary>
  );
};

export default App;

