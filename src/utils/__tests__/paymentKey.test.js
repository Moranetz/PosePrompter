import { describe, it, expect } from 'vitest';
import { paymentKey } from '../../../server/paymentKey.js';

const id = 'c0a8f2de-1111-4222-8333-444455556666';

describe('paymentKey', () => {
  it('is the same when one checkout is retried', () => {
    expect(paymentKey('u1', '50', id)).toBe(paymentKey('u1', '50', id));
  });
  it('differs between checkouts, buyers and packages', () => {
    const keys = [paymentKey('u1', '50', id), paymentKey('u1', '50', 'another-checkout'), paymentKey('u2', '50', id), paymentKey('u1', '100', id)];
    expect(new Set(keys).size).toBe(4);
  });
  it('gives a new key when the checkout ID is missing or malformed', () => {
    for (const bad of [undefined, null, '', 'short', 'x'.repeat(500), { a: 1 }, 'has spaces in it']) {
      expect(paymentKey('u1', '50', bad)).not.toBe(paymentKey('u1', '50', bad));
    }
  });
});
