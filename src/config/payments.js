/**
 * Gems can only be bought when the site was built with a Stripe key.
 * Without one, every way to pay stays hidden and the rest of the app works as usual.
 */
import { loadStripe } from '@stripe/stripe-js/pure';

const stripeKey = () => import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;

export const canBuyGems = () => Boolean(stripeKey());

/** Stripe throws on an empty key, so it isn't loaded at all without one. */
export const openStripe = () => (canBuyGems() ? loadStripe(stripeKey()) : null);
