import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const generateImage = vi.hoisted(() => vi.fn());
vi.mock('../utils/imageGenerationService', () => ({
  generateImage,
  PROVIDERS: { FLUX: 'flux', SDXL: 'sdxl' },
  CREDIT_COSTS: { flux: 10, sdxl: 8 },
  checkCredits: async () => ({ hasCredits: true, requiredCredits: 10, remainingCredits: 100 }),
  isProviderAvailable: () => true,
}));
vi.mock('../contexts/UserContext', () => ({ useAuth: () => ({ user: { uid: 'u1' } }) }));
vi.mock('./Header', () => ({ default: () => null }));
vi.mock('./RateAppModal', () => ({ default: () => null }));

import AIImageGenerator from './AIImageGenerator';

describe('AIImageGenerator', () => {
  beforeEach(() => {
    const kept = {};
    vi.stubGlobal('localStorage', {
      getItem: (k) => kept[k] ?? null,
      setItem: (k, v) => { kept[k] = String(v); },
      removeItem: (k) => { delete kept[k]; },
    });
    generateImage.mockReset();
    generateImage.mockResolvedValue({ imageUrl: 'https://x/y.png' });
  });

  it('offers only what the server can do', () => {
    render(<AIImageGenerator currentPrompt="a red chair" />);
    expect(document.body.textContent).not.toMatch(/face photo|outfit change|instantid|dall-e|number of outputs/i);
  });

  it('makes one paid request per picture', async () => {
    render(<AIImageGenerator currentPrompt="a red chair" />);
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter', metaKey: true });
    await waitFor(() => expect(generateImage).toHaveBeenCalledTimes(1));
    expect(generateImage.mock.calls[0].slice(0, 2)).toEqual(['flux', 'a red chair']);
    await waitFor(() => expect(document.querySelector('img[src="https://x/y.png"]')).toBeTruthy());
  });
});
