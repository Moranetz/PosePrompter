import { describe, it, expect, vi, afterEach } from 'vitest';

vi.mock('../config/env.js', () => ({ getApiUrl: () => 'https://server.example/api' }));
vi.mock('../firebase-config.js', () => ({ auth: {} }));
vi.mock('firebase/auth', () => ({ onAuthStateChanged: (auth, tell) => { queueMicrotask(() => tell(null)); return () => {}; } }));
import apiClient from './client.js';

const answer = (status, type, body) => vi.stubGlobal('fetch', vi.fn(async () => new Response(body, { status, headers: { 'content-type': type } })));
afterEach(() => vi.unstubAllGlobals());

describe('what the server says', () => {
  it('treats a web page as no answer, so nothing looks done when it was not', async () => {
    answer(200, 'text/html; charset=utf-8', '<!doctype html><div id="root"></div>');
    await expect(apiClient.post('/delete-account', { confirm: 'DELETE' })).rejects.toThrow(/isn't answering/);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('passes on the reason for a refusal', async () => {
    answer(400, 'application/json', JSON.stringify({ error: 'This app only makes images of adults.' }));
    await expect(apiClient.post('/generate-image', {}, { retry: false })).rejects.toMatchObject({ status: 400, message: 'This app only makes images of adults.' });
  });

  it('still returns a normal answer', async () => {
    answer(200, 'application/json', JSON.stringify({ success: true }));
    expect((await apiClient.post('/delete-account', { confirm: 'DELETE' })).data).toEqual({ success: true });
  });
});
