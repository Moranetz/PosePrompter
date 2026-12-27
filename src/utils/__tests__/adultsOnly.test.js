import { describe, it, expect } from 'vitest';
import { mixesMinorsWithSexual } from '../../../server/adultsOnly.js';

describe('mixesMinorsWithSexual', () => {
  it('refuses children alongside sexual wording, in either order', () => {
    for (const t of ['a teenager in lingerie', 'sheer top, schoolgirl', 'sexy 16 year old', 'childlike, visible garters']) {
      expect(mixesMinorsWithSexual(t)).toBe(true);
    }
  });
  it('allows adult fashion and ordinary words', () => {
    for (const t of ['a sheer babydoll dress', 'lingerie with baby pink ribbon', "sheer veil with baby's breath", 'minor grain, sheer fabric', 'a woman of 30 in a bikini', 'a kid in a raincoat', '', undefined]) {
      expect(mixesMinorsWithSexual(t)).toBe(false);
    }
  });

  it('ships no built-in option that would be refused', async () => {
    const files = import.meta.glob('../../data/categories/*.js', { eager: true, query: '?raw', import: 'default' });
    const prompts = Object.values(files).flatMap((src) => src.match(/prompt:\s*"(?:[^"\\]|\\.)*"/g) || []);
    expect(prompts.length).toBeGreaterThan(500);
    expect(prompts.filter(mixesMinorsWithSexual)).toEqual([]);
  });
});
