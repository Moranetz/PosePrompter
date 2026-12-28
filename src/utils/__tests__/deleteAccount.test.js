import { describe, it, expect } from 'vitest';
import { deleteAccount, closedAccountId } from '../../../server/deleteAccount.js';

const setup = () => {
  const data = {
    users: { ab: { gems: 5 }, abc: { gems: 9 } },
    promptSets: Object.fromEntries(Array.from({ length: 700 }, (_, i) => [`s${i}`, { userId: i < 650 ? 'ab' : 'abc' }])),
    packages: { p1: { author: { userId: 'ab' } }, p2: { author: { userId: 'abc' } } },
    transactions: { t1: { userId: 'ab' } },
    closedAccounts: {},
  };
  const files = ['users/ab/generations/1.png', 'users/abc/generations/1.png', 'face-photos/ab/me.jpg', 'face-photos/abc/me.jpg'];
  const accounts = new Set(['ab', 'abc']);
  const get = (o, path) => path.split('.').reduce((v, k) => v?.[k], o);
  const db = {
    collection: (name) => ({
      doc: (id) => ({ name, id, set: async (v) => { (data[name] ??= {})[id] = v; } }),
      where: (field, _, value) => ({ limit: (n) => ({ get: async () => {
        const docs = Object.entries(data[name] ?? {}).filter(([, v]) => get(v, field) === value).slice(0, n).map(([id]) => ({ ref: { name, id } }));
        return { empty: docs.length === 0, docs };
      } }) }),
    }),
    batch: () => { const gone = []; return { delete: (r) => gone.push(r), commit: async () => gone.forEach((r) => delete data[r.name][r.id]) }; },
    recursiveDelete: async (r) => { delete data[r.name][r.id]; },
  };
  const bucket = { deleteFiles: async ({ prefix }) => { for (let i = files.length - 1; i >= 0; i--) if (files[i].startsWith(prefix)) files.splice(i, 1); } };
  const auth = { deleteUser: async (id) => { if (!accounts.delete(id)) throw Object.assign(new Error('none'), { code: 'auth/user-not-found' }); } };
  return { data, files, accounts, db, bucket, auth };
};

describe('deleteAccount', () => {
  it('removes everything of theirs and nothing of anyone else\'s', async () => {
    const s = setup();
    await deleteAccount({ ...s, uid: 'ab', email: 'A@Example.com ', now: 1 });
    expect(Object.keys(s.data.users)).toEqual(['abc']);
    expect(Object.keys(s.data.promptSets)).toHaveLength(50);
    expect(Object.keys(s.data.packages)).toEqual(['p2']);
    expect(s.files).toEqual(['users/abc/generations/1.png', 'face-photos/abc/me.jpg']);
    expect([...s.accounts]).toEqual(['abc']);
    expect(Object.keys(s.data.transactions)).toEqual(['t1']);
    expect(s.data.closedAccounts[closedAccountId('a@example.com')]).toEqual({ closedAt: 1 });
    expect(JSON.stringify(s.data.closedAccounts)).not.toMatch(/example/i);
  });
  it('leaves the sign-in working when something fails partway', async () => {
    const s = setup();
    s.db.recursiveDelete = async () => { throw new Error('offline'); };
    await expect(deleteAccount({ ...s, uid: 'ab', email: null, now: 1 })).rejects.toThrow('offline');
    expect(s.accounts.has('ab')).toBe(true);
  });
  it('can be sent twice, as a dropped connection would', async () => {
    const s = setup();
    await deleteAccount({ ...s, uid: 'ab', now: 1 });
    await deleteAccount({ ...s, uid: 'ab', now: 1 });
    expect([...s.accounts]).toEqual(['abc']);
  });
  it('refuses an empty or strange user ID', async () => {
    for (const uid of ['', undefined, 'a/b']) await expect(deleteAccount({ ...setup(), uid, now: 1 })).rejects.toThrow();
  });
});
