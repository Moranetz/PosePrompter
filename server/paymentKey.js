import { randomUUID } from 'node:crypto';
/**
 * The key Stripe uses to spot a repeated request. The page makes one checkoutId per checkout and sends
 * it again on a retry, so a retry gets the same payment back instead of starting a second one.
 * Pages loaded before this change don't send one, so they get a new key each time, as before.
 */
function paymentKey(userId, creditPackage, checkoutId) {
  const id = typeof checkoutId === 'string' && /^[\w-]{8,64}$/.test(checkoutId) ? checkoutId : randomUUID();
  return `${userId}-${creditPackage}-${id}`;
}

export { paymentKey };
