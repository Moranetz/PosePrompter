import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../contexts/UserContext';
import { resetUserAccountData } from '../firestoreService';
import AuthModal from './AuthModal';
import CreditBalance from './CreditBalance';
import DeleteAccount from './DeleteAccount';

const Header = () => {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [isRestarting, setIsRestarting] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const userMenuRef = useRef(null);
  const { user, signOut } = useAuth();

  const handleRestartAccount = async (onComplete) => {
    if (!user || !user.uid || isRestarting) return;

    const confirmed = window.confirm(
      'Restart your account?\n\nThis will clear your favorites, customizations, and local cache, then sign you out so you can start fresh.'
    );
    if (!confirmed) return;

    setIsRestarting(true);

    try {
      // Clear user data stored in Firestore (favorites, custom options, etc.)
      await resetUserAccountData(user.uid);

      // Clear local/browser storage used by the app
      try {
        localStorage.clear();
      } catch (e) {
        console.warn('Could not clear localStorage during account restart:', e);
      }

      try {
        sessionStorage.clear();
      } catch (e) {
        console.warn('Could not clear sessionStorage during account restart:', e);
      }

      // Best-effort IndexedDB cleanup (Firebase may use it for persistence)
      try {
        if ('indexedDB' in window && indexedDB.databases) {
          indexedDB.databases().then((databases) => {
            databases.forEach((db) => {
              if (db.name) {
                indexedDB.deleteDatabase(db.name);
              }
            });
          });
        }
      } catch (e) {
        console.warn('Could not clear IndexedDB during account restart:', e);
      }

      // Sign out and optionally close menus
      await signOut();
      if (typeof onComplete === 'function') {
        onComplete();
      }

      // Force a clean reload so all state is reset
      window.location.reload();
    } catch (error) {
      console.error('Error restarting account:', error);
      alert('Something went wrong while restarting your account. Please try again.');
      setIsRestarting(false);
    }
  };

  // Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    };

    if (userMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [userMenuOpen]);

  return (
    <>
      <header className="pp-header">
        <a href="#">Pose Prompter</a>
        <nav aria-label="Account" ref={userMenuRef}>
          {user ? (
            <>
              <CreditBalance />
              <button aria-expanded={userMenuOpen} onClick={() => setUserMenuOpen(!userMenuOpen)}>Account</button>
              {userMenuOpen && (
                <div className="pp-account">
                  <p>{user.email}</p>
                  <button onClick={() => { window.location.hash = '#error-reports'; }}>Error reports</button>
                  <button onClick={signOut}>Sign out</button>
                  <button disabled={isRestarting} title="Clears favorites and what's saved in this browser. Keeps your gems." onClick={() => handleRestartAccount(() => setUserMenuOpen(false))}>
                    {isRestarting ? 'Starting over' : 'Start over, keep gems'}
                  </button>
                  <DeleteAccount />
                </div>
              )}
            </>
          ) : (
            <button onClick={() => setShowAuthModal(true)}>Sign in</button>
          )}
        </nav>
      </header>

      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} onAuthSuccess={() => setShowAuthModal(false)} />
    </>
  );
};

export default Header;
