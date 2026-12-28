// Runs the real server with a pretend database and image service: npm test (in server/)
import { test, before, after, mock } from 'node:test';
import assert from 'node:assert/strict';

const world = { gems: 100, runs: 0 };

const firebaseAdmin = (() => {
  const doc = { get: async () => ({ exists: true, data: () => ({ gems: world.gems }) }) };
  const db = {
    collection: () => ({ doc: () => doc, add: async () => ({ id: 'h1' }) }),
    runTransaction: (fn) => fn({ get: () => doc.get(), update: (_r, d) => { world.gems = d.gems; }, set() {} }),
    settings() {},
  };
  const firestore = Object.assign(() => db, { FieldValue: { serverTimestamp: () => 0, increment: (n) => n } });
  const file = { save: async () => {}, makePublic: async () => {}, getSignedUrl: async () => ['http://x/y.png'] };
  return {
      initializeApp() {}, credential: { cert: () => ({}) }, firestore,
      auth: () => ({ verifyIdToken: async () => ({ uid: 'u1' }) }),
      storage: () => ({ bucket: () => ({ name: 'b', file: () => file }) }),
  };
})();
class Replicate {
  async run() { world.runs += 1; return 'data:image/png;base64,iVBORw0KGgo='; }
}
mock.module('firebase-admin', { defaultExport: firebaseAdmin });
mock.module('replicate', { defaultExport: Replicate });

const PORT = 38917;
const ask = async (body) => {
  const r = await fetch(`http://127.0.0.1:${PORT}/api/generate-image`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer t' },
    body: JSON.stringify(body),
  });
  return { status: r.status, body: await r.json() };
};

before(async () => {
  process.env.PORT = String(PORT);
  process.env.FIREBASE_PROJECT_ID = 'p';
  process.env.FIREBASE_PRIVATE_KEY = 'k';
  process.env.REPLICATE_API_TOKEN = 'r';
  await import('../server.js');
  await new Promise((r) => setTimeout(r, 200));
});

test('charges for the one picture it makes, whatever num_outputs says', async () => {
  world.gems = 100;
  const r = await ask({ provider: 'flux', prompt: 'a red chair', options: { num_outputs: 4 } });
  assert.equal(r.status, 200);
  assert.equal(world.gems, 90);
});

test('refuses a photo of a person without charging or calling the image service', async () => {
  world.gems = 100;
  const before = world.runs;
  const r = await ask({ provider: 'flux', prompt: 'me on a beach', facePhotoUrl: 'https://x/me.jpg' });
  assert.equal(r.status, 400);
  assert.equal(world.gems, 100);
  assert.equal(world.runs, before);
});

test('refuses models it no longer has', async () => {
  for (const provider of ['instantid', 'dalle3', 'tryon']) {
    assert.equal((await ask({ provider, prompt: 'x' })).status, 400);
  }
});

after(() => setTimeout(() => process.exit(), 100));
