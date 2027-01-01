import { describe, it, expect } from 'vitest';
import categories from '../data/categories';
import { readPose, matchesTitle, TABLES } from './pose';

const choose = (picks) => (menu) => picks[menu] && categories[menu].find((o) => o.title === picks[menu]);

describe('the wooden figure', () => {
  it('has a pose for every body option by its own title', () => {
    for (const menu of Object.keys(TABLES)) {
      const missing = categories[menu].filter((o) => !matchesTitle(menu, o.title)).map((o) => o.title);
      expect(missing, menu).toEqual([]);
    }
  });

  it('moves for every body option', () => {
    const still = JSON.stringify(readPose(() => undefined));
    // These are what the figure does when nothing is picked.
    const resting = ['Arms Sides Relaxed', 'Hands Sides Completely Relaxed', 'Neutral Forward-Facing Position', 'Upright Composed Posture', 'Average Healthy (18-22% Body Fat)'];
    for (const menu of Object.keys(TABLES)) {
      for (const option of categories[menu]) {
        const pose = readPose((m) => (m === menu ? option : undefined));
        for (const [key, value] of Object.entries(pose.move)) expect(Number.isFinite(value), `${option.title} ${key}`).toBe(true);
        if (!resting.includes(option.title)) expect(JSON.stringify(pose), option.title).not.toBe(still);
      }
    }
  });

  it('shows the newer choice when Arms and Hands disagree', () => {
    const picks = choose({ Arms: 'Both Hands Hips', Hands: 'Hand Brushing Hair Natural Grace' });
    expect(readPose(picks, ['Hands', 'Arms']).does).toBe('hips');
    expect(readPose(picks, ['Arms', 'Hands']).does).toBe('hair');
  });

  it('reads options people wrote themselves from their words', () => {
    expect(readPose((m) => (m === 'Hands' ? { title: 'Mine', prompt: 'both hands on hips, grinning' } : undefined)).does).toBe('hips');
    expect(readPose((m) => (m === 'BodyPose' ? { title: 'Zzz', prompt: 'zzz' } : undefined)).does).toBe('sides');
  });

  it('stays faceless until a face is picked', () => {
    expect(readPose(() => undefined).eyes).toBe(null);
    expect(readPose(choose({ FacialExpression: 'Genuine Laugh Unguarded Joy' })).mouth).toBe('laugh');
  });
});
