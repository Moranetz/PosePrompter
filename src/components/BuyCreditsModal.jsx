/**
 * BuyCreditsModal - Modal for purchasing credits with Stripe
 * 
 * Displays credit packages and handles Stripe payment form submission.
 */

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PaymentElement,
  useStripe,
  useElements,
  Elements,
} from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { X, Gem, Loader2, Check, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/UserContext';
import { getUserProfile } from '../firestoreService';
import apiClient from '../api/client';
import { getErrorMessage } from '../utils/errorHandler';
import Confetti from './Animations/Confetti';
import { TOUCH_TARGETS, SPACING, TYPOGRAPHY, PATTERNS } from '../config/uxDesignSystem';

// Load Stripe for nested Elements
// Without a key Stripe throws and takes the page down, so leave payments off instead.
const stripePromise = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY ? loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY) : null;

// Credit packages configuration (must match server)
const CREDIT_PACKAGES = [
  { id: '50', credits: 50, price: 6, label: 'Perfect for trying it out' },
  { id: '100', credits: 100, price: 12, label: 'Build your first gallery' },
  { id: '200', credits: 200, price: 24, label: 'Room for a few projects', popular: true },
  { id: '420', credits: 420, price: 48, label: 'Never run out mid-project', bonus: { total: 400, bonus: 20 } },
  { id: '1100', credits: 1100, price: 120, label: 'A hundred extra gems', bonus: { total: 1000, bonus: 100 } },
  { id: '2300', credits: 2300, price: 240, label: 'For serious creators', bonus: { total: 2000, bonus: 300 } },
];

// API calls now use centralized apiClient

// Payment form component that uses PaymentElement (needs clientSecret)
const PaymentForm = ({ selectedPackage, clientSecret, paymentIntentId, onSuccess, onClose, onError, isProcessing, setIsProcessing, oldCredits, onShowConfetti }) => {
  const { user } = useAuth();
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [newCredits, setNewCredits] = useState(null);
  const [creditsDelayed, setCreditsDelayed] = useState(false);
  const timeoutRef = React.useRef(null);

  // Play purchase sound when payment succeeds
  const playPurchaseSound = () => {
    try {
      const audio = new Audio('/cha-ching-money.mp3');
      audio.volume = 0.6; // Set volume to 60% to avoid being too loud
      audio.play().catch(error => {
        // Silently fail if audio can't play (e.g., user hasn't interacted with page yet)
        console.log('Could not play purchase sound:', error);
      });
    } catch (error) {
      console.log('Error loading purchase sound:', error);
    }
  };

  // Cleanup timeout on unmount
  React.useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!stripe || !elements || !user || !clientSecret) {
      return;
    }

    setIsProcessing(true);
    setError(null);
    if (onError) onError(null);

    try {
      // Confirm payment with Stripe
      const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: window.location.origin,
        },
        redirect: 'if_required',
      });

      if (stripeError) {
        throw new Error(stripeError.message);
      }

      // Only proceed if we have a valid payment intent with succeeded status
      if (!paymentIntent) {
        throw new Error('Payment confirmation failed');
      }

      if (paymentIntent.status === 'succeeded') {
        // Play success sound ONLY on successful payment
        playPurchaseSound();
        
        // Show success and confetti immediately
        setSuccess(true);
        
        // Show confetti immediately
        if (onShowConfetti) {
          onShowConfetti();
        }
        
        // The server checks the payment with Stripe and adds the credits once, whichever of this
        // and Stripe's own message gets there first. Only its answer is shown as the balance.
        let creditBalance = null;
        try {
          const { data } = await apiClient.post('/confirm-payment', { paymentIntentId: paymentIntent.id });
          creditBalance = data.creditBalance ?? null;
        } catch (err) {
          console.error('[BuyCreditsModal] Paid, but the credits are not confirmed yet:', err);
        }
        if (creditBalance === null) {
          setCreditsDelayed(true);
        } else {
          setNewCredits(creditBalance);
          window.dispatchEvent(new CustomEvent('creditsUpdated', { detail: { credits: creditBalance } }));
        }
        // The window stays open until they close it.
        if (onSuccess) onSuccess({ creditBalance });
      } else {
        // Payment did not succeed - don't play sound
        throw new Error(`Payment status: ${paymentIntent.status}. Payment was not successful.`);
      }
    } catch (err) {
      console.error('[BuyCreditsModal] Payment error:', err);
      const errorMsg = getErrorMessage(err) || 'Payment failed. Please try again.';
      setError(errorMsg);
      if (onError) onError(errorMsg);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div style={{ marginBottom: SPACING[3] }}>
        <div
          style={{
            background: 'rgba(60, 6, 22, 0.027)',
            border: '1px solid #e0b488',
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '20px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: SPACING.MD,
            }}
          >
            <span style={{ fontSize: '16px', color: '#3c0616' }}>
              Package:
            </span>
            <span style={{ fontSize: TYPOGRAPHY.LG, fontWeight: TYPOGRAPHY.SEMIBOLD, color: '#3c0616' }}>
              {selectedPackage.credits} gems
            </span>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontSize: '16px', color: '#3c0616' }}>
              Total:
            </span>
            <span
              style={{
                fontSize: '24px',
                fontWeight: '700',
                color: '#8a4200',
              }}
            >
              ${selectedPackage.price}
            </span>
          </div>
        </div>

        <PaymentElement />
      </div>

      {error && (
        <div
          style={{
            background: 'rgba(216, 50, 74, 0.22)',
            border: '1px solid #d8324a',
            borderRadius: '8px',
            padding: '12px 16px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <AlertCircle size={20} color="#b3001f" />
          <p
            style={{
              fontSize: '14px',
              color: '#3c0616',
              margin: 0,
              flex: 1,
            }}
          >
            {error}
          </p>
        </div>
      )}

      {success && (
        <div
          style={{
            background: 'rgba(95, 190, 80, 0.22)',
            border: '1px solid #3f9a4a',
            borderRadius: '12px',
            padding: '24px',
            textAlign: 'center',
            marginBottom: '20px',
          }}
        >
          <Check size={48} color="#1d6630" style={{ marginBottom: '16px' }} />
          <h3
            style={{
              fontSize: '20px',
              fontWeight: '600',
              color: '#3c0616',
              margin: 0,
              marginBottom: '8px',
            }}
          >
            Payment Successful!
          </h3>
          {creditsDelayed && (
            <p style={{ fontSize: '14px', color: '#3c0616', margin: 0 }}>
              Your gems are on their way. If they aren't here in a few minutes, write to support and don't pay again.
            </p>
          )}
          {oldCredits !== null && (
            <div
              style={{
                marginTop: '16px',
                padding: '16px',
                background: 'rgba(60, 6, 22, 0.045)',
                borderRadius: '8px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '8px',
                }}
              >
                <span style={{ fontSize: '14px', color: '#3c0616' }}>
                  Previous Balance:
                </span>
                <span style={{ fontSize: '16px', fontWeight: '600', color: '#3c0616' }}>
                  {oldCredits.toLocaleString()} gems
                </span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '8px',
                }}
              >
                <span style={{ fontSize: '14px', color: '#3c0616' }}>
                  {creditsDelayed ? 'Gems bought:' : 'Gems added:'}
                </span>
                <span style={{ fontSize: '16px', fontWeight: '600', color: '#1d6630' }}>
                  +{selectedPackage.credits.toLocaleString()}
                  {selectedPackage.bonus && ` (${selectedPackage.bonus.total} + ${selectedPackage.bonus.bonus} bonus)`}
                </span>
              </div>
              {newCredits !== null && (() => {
                return (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: '12px',
                      borderTop: '1px solid #e0b488',
                    }}
                  >
                    <span style={{ fontSize: '16px', fontWeight: '600', color: '#3c0616' }}>
                      New Balance:
                    </span>
                    <span
                      style={{
                        fontSize: '24px',
                        fontWeight: '700',
                        color: '#8a4200',
                      }}
                    >
                      {newCredits.toLocaleString()} gems
                    </span>
                  </div>
                );
              })()}
            </div>
          )}
          {oldCredits === null && (
            <p
              style={{
                fontSize: '14px',
                color: '#3c0616',
                margin: 0,
                marginTop: '8px',
              }}
            >
              Your gems are in your account.
            </p>
          )}
        </div>
      )}

      <button
        type="submit"
        disabled={!stripe || isProcessing || success}
        style={{
          width: '100%',
          padding: '14px 24px',
          minHeight: '48px',
          background: isProcessing || success
            ? 'rgba(60, 6, 22, 0.09)'
            : 'rgba(255, 74, 156, 1)',
          border: 'none',
          borderRadius: '8px',
          color: '#3c0616',
          fontSize: '16px',
          fontWeight: '600',
          cursor: isProcessing || !stripe || success ? 'not-allowed' : 'pointer',
          transition: 'all 0.2s ease',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          opacity: isProcessing || !stripe || success ? 0.6 : 1,
        }}
        onMouseEnter={(e) => {
          if (!isProcessing && stripe && !success) {
            e.currentTarget.style.background = '#ff5aa5';
          }
        }}
        onMouseLeave={(e) => {
          if (!isProcessing && stripe && !success) {
            e.currentTarget.style.background = 'rgba(255, 74, 156, 1)';
          }
        }}
      >
        {isProcessing ? (
          <>
            <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
            Processing...
          </>
        ) : success ? (
          <>
            <Check size={18} />
            Success!
          </>
        ) : (
          `Pay $${selectedPackage.price}`
        )}
      </button>
    </form>
  );
};

// Main modal component
const BuyCreditsModal = ({ isOpen, onClose, onSuccess }) => {
  const { user } = useAuth();

  const [selectedPackage, setSelectedPackage] = useState(null);
  const [clientSecret, setClientSecret] = useState(null);
  const [paymentIntentId, setPaymentIntentId] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [oldCredits, setOldCredits] = useState(null);
  const [showConfetti, setShowConfetti] = useState(false);

  // Debug: Log when confetti state changes
  React.useEffect(() => {
    if (showConfetti) {
      console.log('[BuyCreditsModal] Confetti is now showing!', { isOpen, showConfetti });
    }
  }, [showConfetti, isOpen]);

  // Add/remove body class to hide word-button-bar when modal is open
  // Do this immediately and synchronously to prevent any flash
  React.useLayoutEffect(() => {
    if (isOpen) {
      document.body.classList.add('buy-credits-modal-open');
    } else {
      document.body.classList.remove('buy-credits-modal-open');
    }
    return () => {
      // Always remove class on cleanup to prevent WordButtonBar from reappearing
      document.body.classList.remove('buy-credits-modal-open');
    };
  }, [isOpen]);

  // Additional cleanup on unmount to ensure class is always removed
  React.useEffect(() => {
    return () => {
      document.body.classList.remove('buy-credits-modal-open');
    };
  }, []);

  // Reset state when modal opens/closes
  React.useEffect(() => {
    if (!isOpen) {
      setSelectedPackage(null);
      setClientSecret(null);
      setPaymentIntentId(null);
      setError(null);
      setSuccess(false);
      setIsProcessing(false);
      setOldCredits(null);
      setShowConfetti(false);
    }
  }, [isOpen]);

  // Handle package selection
  const handleSelectPackage = async (pkg) => {
    if (!user) {
      setError('Please sign in to purchase credits');
      return;
    }

    setSelectedPackage(pkg);
    setError(null);
    setIsProcessing(true);

    // Get old credit balance before payment
    // CRITICAL: This must be accurate for correct balance calculation
    try {
      if (user?.uid) {
        const profile = await getUserProfile(user.uid);
        const currentCredits = profile?.gems || profile?.credits || 0;
        
        // Validate credits is a number
        if (isNaN(currentCredits)) {
          console.warn('[BuyCreditsModal] Invalid current credits, defaulting to 0');
          setOldCredits(0);
        } else {
          setOldCredits(currentCredits);
          console.log('[BuyCreditsModal] Fetched current credits:', currentCredits);
        }
      }
    } catch (err) {
      console.error('[BuyCreditsModal] Error fetching current credits:', err);
      // Set to 0 if fetch fails to ensure calculation still works
      setOldCredits(0);
    }

    try {
      // Use centralized API client
      const apiClient = (await import('../api/client.js')).default;
      
      // Create payment intent on backend
      const response = await apiClient.post('/create-payment-intent', {
        amount: pkg.price * 100, // Convert to cents
        creditPackage: pkg.id,
        userId: user.uid,
        checkoutId: crypto.randomUUID(), // the same one goes out again if this request is retried
      });

      const data = response.data;
      setClientSecret(data.clientSecret);
      setPaymentIntentId(data.paymentIntentId);
    } catch (err) {
      console.error('[BuyCreditsModal] Error creating payment intent:', err);
      
      // Provide more helpful error messages
      let errorMessage = 'Failed to initialize payment';
      if (err.message === 'Failed to fetch' || err.message.includes('NetworkError')) {
        errorMessage = 'Unable to connect to server. Please check if the backend is running.';
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
      setSelectedPackage(null);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
    {isOpen && (
      <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={(e) => {
          // Only close if clicking the backdrop, not the modal content
          if (e.target === e.currentTarget) {
            onClose();
          }
        }}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(150, 0, 74, 0.72)',
          backdropFilter: 'blur(4px)',
          zIndex: 10002,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
        }}
      >
        {/* Confetti rendered via portal to ensure it covers entire viewport */}
        {showConfetti && typeof document !== 'undefined' && document.body && createPortal(
          <Confetti zIndex={10003} />,
          document.body
        )}
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          style={{
            background: '#fff1dc',
            border: '1px solid #e0b488',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '600px',
            maxHeight: '90vh',
            overflow: 'auto',
            position: 'relative',
            boxShadow: '0 20px 60px rgba(60, 6, 22, 0.23)',
          }}
        >
          {/* Close button */}
          <button
            onClick={onClose}
            style={{
              position: 'absolute',
              top: '16px',
              right: '16px',
              background: 'rgba(60, 6, 22, 0.045)',
              border: 'none',
              borderRadius: '8px',
              width: `${TOUCH_TARGETS.MEDIUM}px`,
              height: `${TOUCH_TARGETS.MEDIUM}px`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#3c0616',
              transition: 'all 0.2s ease',
              zIndex: 1,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(60, 6, 22, 0.09)';
              e.currentTarget.style.color = '#3c0616';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(60, 6, 22, 0.045)';
              e.currentTarget.style.color = '#3c0616';
            }}
          aria-label="Close"
          >
            <X size={18} />
          </button>

          <div style={{ padding: '32px' }}>
            {/* Header */}
            <div style={{ marginBottom: '32px' }}>
              <h2
                style={{
                  fontSize: '28px',
                  fontWeight: '700',
                  color: '#3c0616',
                  margin: 0,
                  marginBottom: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                }}
              >
                <Gem size={28} style={{ color: '#8a4200' }} />
                Get gems
              </h2>
              <p
                style={{
                  fontSize: '14px',
                  color: '#3c0616',
                  margin: 0,
                }}
              >
                One-time purchase. No subscriptions.
              </p>
            </div>

            {/* Error message */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  background: 'rgba(216, 50, 74, 0.22)',
                  border: '1px solid #d8324a',
                  borderRadius: '8px',
                  padding: '12px 16px',
                  marginBottom: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                }}
              >
                <AlertCircle size={20} color="#b3001f" />
                <p
                  style={{
                    fontSize: '14px',
                    color: '#3c0616',
                    margin: 0,
                    flex: 1,
                  }}
                >
                  {error}
                </p>
              </motion.div>
            )}

            {/* Package selection or payment form */}
            {!selectedPackage ? (
              <div>
                <p
                  style={{
                    fontSize: '14px',
                    color: '#3c0616',
                    marginBottom: '20px',
                  }}
                >
                  How many?
                </p>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                    gap: '12px',
                  }}
                >
                  {CREDIT_PACKAGES.map((pkg) => (
                    <button
                      key={pkg.id}
                      onClick={() => handleSelectPackage(pkg)}
                      disabled={isProcessing}
                      style={{
                        position: 'relative',
                        background: pkg.popular
                          ? 'rgba(255, 74, 156, 0.22)'
                          : 'rgba(60, 6, 22, 0.045)',
                        border: pkg.popular
                          ? '2px solid #b00055'
                          : '1px solid #e0b488',
                        borderRadius: '12px',
                        padding: '16px',
                        minHeight: '120px', // Card-specific height
                        cursor: isProcessing ? 'not-allowed' : 'pointer',
                        transition: 'transform 0.1s ease, box-shadow 0.1s ease', // Only animate transform/shadow, colors change instantly
                        opacity: isProcessing ? 0.6 : 1,
                        textAlign: 'left',
                        willChange: 'background-color, border-color, transform', // Hint for GPU acceleration
                        transform: 'translateZ(0)', // Force GPU layer
                      }}
                      onMouseEnter={(e) => {
                        if (!isProcessing) {
                          // Instant color change - no transition on colors
                          e.currentTarget.style.background = 'rgba(60, 6, 22, 0.072)';
                          e.currentTarget.style.borderColor = '#e0b488';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isProcessing) {
                          // Instant color change
                          e.currentTarget.style.background = pkg.popular
                            ? 'rgba(255, 74, 156, 0.22)'
                            : 'rgba(60, 6, 22, 0.045)';
                          e.currentTarget.style.borderColor = pkg.popular
                            ? '#b00055'
                            : '#e0b488';
                        }
                      }}
                    >
                      {pkg.popular && (
                        <span
                          style={{
                            position: 'absolute',
                            top: '10px',
                            right: '10px',
                            padding: '4px 8px',
                            background: 'rgba(255, 178, 45, 0.38)',
                            border: '1px solid #d98a1c',
                            borderRadius: '999px',
                            fontSize: '14px',
                            fontWeight: '600',
                            color: '#8a4200',
                            textTransform: 'uppercase',
                            letterSpacing: '0.06em'
                          }}
                        >
                          Suggested
                        </span>
                      )}
                      <div
                        style={{
                          fontSize: '20px',
                          fontWeight: '700',
                          color: '#3c0616',
                          marginBottom: '4px',
                        }}
                      >
                        {pkg.credits} gems
                      </div>
                      <div
                        style={{
                          fontSize: '18px',
                          fontWeight: '600',
                          color: '#8a4200',
                          marginBottom: '4px',
                        }}
                      >
                        ${pkg.price}
                      </div>
                      {pkg.bonus && (
                        <div
                          style={{
                            fontSize: '14px',
                            color: '#74283f',
                            marginTop: '4px',
                          }}
                        >
                          +{pkg.bonus.bonus} bonus
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ) : clientSecret ? (
              <Elements
                stripe={stripePromise}
                options={{
                  clientSecret: clientSecret,
                  appearance: {
                    theme: 'stripe',
                    variables: {
                      colorPrimary: '#b00055',
                      colorBackground: '#ffffff',
                      colorText: '#3c0616',
                      colorDanger: '#b3001f',
                      fontFamily: 'inherit',
                      spacingUnit: '4px',
                      borderRadius: '8px',
                    },
                  },
                }}
              >
                <PaymentForm
                  selectedPackage={selectedPackage}
                  clientSecret={clientSecret}
                  paymentIntentId={paymentIntentId}
                  onSuccess={onSuccess}
                  onClose={onClose}
                  onError={setError}
                  isProcessing={isProcessing}
                  setIsProcessing={setIsProcessing}
                  oldCredits={oldCredits}
                  onShowConfetti={() => {
                    console.log('[BuyCreditsModal] Setting showConfetti to true');
                    // Use functional update to ensure state is set immediately
                    setShowConfetti(prev => {
                      console.log('[BuyCreditsModal] showConfetti was:', prev, 'setting to true');
                      return true;
                    });
                  }}
                />
              </Elements>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                <Loader2
                  size={32}
                  style={{
                    animation: 'spin 1s linear infinite',
                    color: '#b00055',
                    marginBottom: '16px',
                  }}
                />
                <p style={{ color: '#3c0616', margin: 0 }}>
                  Initializing payment...
                </p>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
      </AnimatePresence>
    )}
    
    </>
  );
};

export default BuyCreditsModal;
