import { describe, it, expect } from 'vitest';
import { positionInFullList } from '../optionPosition';

const all = ['Golden Hour', 'Blue Hour', { id: 'c1', title: 'Mine' }, 'Even Indoor'];

describe('positionInFullList', () => {
  it('finds a starred option that moved to the front', () => {
    const shown = ['Even Indoor', 'Golden Hour', 'Blue Hour', all[2]];
    expect(shown.map((_, i) => positionInFullList(all, shown, i))).toEqual([3, 0, 1, 2]);
  });
  it('is right after an option is removed', () => {
    const shown = ['Golden Hour', { id: 'c1', title: 'Mine' }, 'Even Indoor'];
    expect(shown.map((_, i) => positionInFullList(all, shown, i))).toEqual([0, 2, 3]);
  });
  it('says so when there is nothing to find', () => {
    expect(positionInFullList(all, ['Gone'], 0)).toBe(-1);
    expect(positionInFullList(all, [], 0)).toBe(-1);
    expect(positionInFullList(undefined, ['Golden Hour'], 0)).toBe(-1);
  });
});
