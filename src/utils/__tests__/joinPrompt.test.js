import { describe, it, expect } from 'vitest';
import { joinPrompt } from '../joinPrompt';

describe('joinPrompt', () => {
  it('separates phrases that have no closing mark', () => {
    expect(joinPrompt(['elegant S-curve', 'One arm draped over surface.', 'soft light']))
      .toBe('elegant S-curve. One arm draped over surface. soft light.');
  });
  it('keeps marks that are already there and skips blanks', () => {
    expect(joinPrompt(['wow!', '', '  ', null, 'a, b,'])).toBe('wow! a, b,');
  });
  it('gives nothing for nothing', () => {
    expect(joinPrompt([])).toBe('');
  });
});
