import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

const loadStripe = vi.hoisted(() => vi.fn(async () => null));
const person = vi.hoisted(() => ({ user: null }));
vi.mock('@stripe/stripe-js', () => ({ loadStripe }));
vi.mock('@stripe/stripe-js/pure', () => ({ loadStripe }));
vi.mock('../contexts/UserContext', () => ({ useAuth: () => person }));
vi.mock('../firestoreService', () => ({ getUserProfile: async () => ({ gems: 12 }), resetUserAccountData: async () => {} }));
vi.mock('./AuthModal', () => ({ default: () => null }));
vi.mock('./RateAppModal', () => ({ default: () => null }));
vi.mock('../api/client', () => ({ default: { get: async () => ({ data: {} }) }, IMAGE_TIMEOUT: 1 }));
vi.mock('../utils/imageGenerationService', () => ({
  PROVIDERS: { FLUX: 'flux', SDXL: 'sdxl' },
  CREDIT_COSTS: { flux: 10, sdxl: 8 },
  isProviderAvailable: () => true,
}));

// The key is read when the files load, so each test loads them again.
const load = async (name) => (await import(`./${name}.jsx`)).default;

beforeEach(() => {
  vi.resetModules();
  loadStripe.mockClear();
  person.user = null;
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} });
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('with no payment key', () => {
  beforeEach(() => vi.stubEnv('VITE_STRIPE_PUBLISHABLE_KEY', ''));

  it('shows the app without loading Stripe or complaining', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const StripeProvider = await load('StripeProvider');
    render(<StripeProvider><p>the studio</p></StripeProvider>);
    expect(screen.getByText('the studio')).toBeInTheDocument();
    expect(loadStripe).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('offers nothing to buy on the prices page', async () => {
    const PricingPage = await load('PricingPage');
    render(<PricingPage />);
    expect(screen.queryByRole('button', { name: 'Get gems' })).toBeNull();
    expect(document.body.textContent).toMatch(/aren't on sale right now/);
    expect(document.body.textContent).toMatch(/copying prompts is free/);
  });

  it('shows the balance, but not as a way to buy', async () => {
    person.user = { uid: 'u1' };
    const CreditBalance = await load('CreditBalance');
    render(<CreditBalance />);
    expect(await screen.findByText('12 gems')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it("doesn't ask a new visitor to sign up for pictures they can't get", async () => {
    const AIImageGenerator = await load('AIImageGenerator');
    render(<AIImageGenerator />);
    expect(document.body.textContent).toMatch(/Your prompt is free/);
    expect(document.body.textContent).not.toMatch(/Sign In Required/);
  });
});

describe('with a payment key', () => {
  beforeEach(() => vi.stubEnv('VITE_STRIPE_PUBLISHABLE_KEY', 'pk_test_pretend'));

  it('still loads Stripe and sells all six packs', async () => {
    const PricingPage = await load('PricingPage');
    render(<PricingPage />);
    await waitFor(() => expect(loadStripe).toHaveBeenCalledWith('pk_test_pretend'));
    expect(screen.getAllByRole('button', { name: 'Get gems' })).toHaveLength(6);
  });

  it('keeps the balance as the way to buy', async () => {
    person.user = { uid: 'u1' };
    const CreditBalance = await load('CreditBalance');
    render(<CreditBalance />);
    expect(await screen.findByRole('button', { name: 'Get gems. You have 12.' })).toBeInTheDocument();
  });

  it('keeps the sign-in message for pictures', async () => {
    const AIImageGenerator = await load('AIImageGenerator');
    render(<AIImageGenerator />);
    expect(screen.getByText('Sign In Required')).toBeInTheDocument();
  });
});
