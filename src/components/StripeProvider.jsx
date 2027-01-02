/**
 * StripeProvider - Wraps the app with Stripe context
 * 
 * This component loads Stripe with the publishable key and provides
 * Stripe Elements context to child components.
 */

import React from 'react';
import { Elements } from '@stripe/react-stripe-js';
import { canBuyGems, openStripe } from '../config/payments.js';

const stripePromise = openStripe();

/**
 * StripeProvider Component
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children - Child components that need Stripe context
 */
const StripeProvider = ({ children }) => {
  if (!canBuyGems()) return children;

  // Elements wrapper - doesn't need clientSecret or mode at this level
  // The actual clientSecret will be provided in nested Elements in BuyCreditsModal
  // We just provide the Stripe instance and appearance settings
  return (
    <Elements
      stripe={stripePromise}
      options={{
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
      {children}
    </Elements>
  );
};

export default StripeProvider;

