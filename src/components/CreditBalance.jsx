/**
 * CreditBalance - Displays user's current credit balance
 * 
 * Shows credits in the header with a button to open the buy credits modal.
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/UserContext';
import { getUserProfile } from '../firestoreService';
import { canBuyGems } from '../config/payments.js';
import BuyCreditsModal from './BuyCreditsModal';

const CreditBalance = () => {
  const { user } = useAuth();
  const [credits, setCredits] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showBuyModal, setShowBuyModal] = useState(false);

  // Fetch user's credit balance
  useEffect(() => {
    const fetchCredits = async () => {
      if (!user?.uid) {
        setCredits(null);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const profile = await getUserProfile(user.uid);
        // Same order the server reads them in.
        setCredits(profile?.gems || profile?.credits || 0);
      } catch (error) {
        console.error('[CreditBalance] Error fetching credits:', error);
        setCredits(0);
      } finally {
        setLoading(false);
      }
    };

    fetchCredits();

    // Refresh credits periodically (every 30 seconds)
    const interval = setInterval(fetchCredits, 30000);
    const onUpdate = (event) => { if (typeof event.detail?.credits === 'number') setCredits(Math.max(0, Math.floor(event.detail.credits))); };
    window.addEventListener('creditsUpdated', onUpdate);

    return () => { clearInterval(interval); window.removeEventListener('creditsUpdated', onUpdate); };
  }, [user]);

  // Handle successful purchase
  const handlePurchaseSuccess = (data) => {
    if (data && data.creditBalance !== undefined) {
      setCredits(data.creditBalance);
    }
  };

  if (!user) {
    return null;
  }

  const balance = loading && credits === null ? 'Gems' : `${credits.toLocaleString()} ${credits === 1 ? 'gem' : 'gems'}`;

  if (!canBuyGems()) return <span>{balance}</span>;

  return (
    <>
      <button onClick={() => setShowBuyModal(true)} aria-label={`Get gems. You have ${credits ?? 0}.`}>
        {balance}
      </button>

      <BuyCreditsModal
        isOpen={showBuyModal}
        onClose={() => setShowBuyModal(false)}
        onSuccess={handlePurchaseSuccess}
      />
    </>
  );
};

export default CreditBalance;

