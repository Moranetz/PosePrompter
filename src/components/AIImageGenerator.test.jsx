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

  it.each([
    ['is asleep', { status: 503, message: 'HTTP 503: ', data: { message: '' } }],
    ['has no such address', { status: 404, message: 'The page could not be found NOT_FOUND', data: { message: 'The page could not be found NOT_FOUND' } }],
    ['answers with a web page', Object.assign(new Error('x'), { isNoServer: true })],
    ["can't be reached", new TypeError('Load failed')],
  ])('says so when the picture server %s', async (_, failure) => {
    generateImage.mockRejectedValue(failure);
    render(<AIImageGenerator currentPrompt="a red chair" />);
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter', metaKey: true });
    expect(await screen.findByText(/^The picture server isn't answering/)).toBeTruthy();
  });

  it("shows the server's own reason for a refusal", async () => {
    generateImage.mockRejectedValue({ status: 400, message: 'x', data: { error: 'This app only makes images of adults. Please change your prompt.' } });
    render(<AIImageGenerator currentPrompt="a red chair" />);
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter', metaKey: true });
    expect(await screen.findByText(/^This app only makes images of adults/)).toBeTruthy();
  });
});
