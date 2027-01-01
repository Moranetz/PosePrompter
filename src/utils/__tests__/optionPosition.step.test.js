import { describe, it, expect } from 'vitest';
import { stepPosition } from '../optionPosition';

const all = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

describe('stepPosition', () => {
  it('starts at the first option going forward and the last going back', () => {
    expect(stepPosition(all, all, undefined, 1)).toBe(0);
    expect(stepPosition(all, all, undefined, -1)).toBe(2);
  });
  it('follows the order shown and wraps around', () => {
    const shown = [all[2], all[0]];
    expect(stepPosition(all, shown, 2, 1)).toBe(0);
    expect(stepPosition(all, shown, 0, 1)).toBe(2);
  });
  it('has nowhere to go in an empty list', () => expect(stepPosition(all, [], 1, 1)).toBe(-1));
});
