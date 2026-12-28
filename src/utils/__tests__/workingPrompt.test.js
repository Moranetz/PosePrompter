import { beforeEach, describe, expect, it } from 'vitest';
import { readWorkingPrompt, saveWorkingPrompt } from '../workingPrompt';

describe('the prompt being built', () => {
  beforeEach(() => {
    sessionStorage.clear();
    window.history.replaceState({}, '', '/');
  });

  it('comes back after leaving the page', () => {
    saveWorkingPrompt({ selections: { Pose: 3 }, lockedCategories: { Pose: true } });
    expect(readWorkingPrompt()).toEqual({ selections: { Pose: 3 }, lockedCategories: { Pose: true } });
  });

  it('gives way to a shared link', () => {
    saveWorkingPrompt({ selections: { Pose: 3 } });
    window.history.replaceState({}, '', '/?set=abc');
    expect(readWorkingPrompt()).toEqual({});
  });

  it('starts empty when nothing or rubbish is stored', () => {
    expect(readWorkingPrompt()).toEqual({});
    sessionStorage.setItem('workingPrompt', '{broken');
    expect(readWorkingPrompt()).toEqual({});
  });
});
