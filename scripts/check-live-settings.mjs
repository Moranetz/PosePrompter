// Runs before a release. Settings are baked into the build, so a missing one only shows up on the
// live site. Prints names, never values.
import { loadEnv } from 'vite';

const env = loadEnv('production', process.cwd(), 'VITE_');
const missing = (names) => names.filter((name) => !env[name]?.trim());

const needed = missing([
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_API_URL',
]);
if (needed.length) {
  console.error(`Stopped. Nothing was released. Add these to .env.production:\n  ${needed.join('\n  ')}`);
  process.exit(1);
}
if (!/^https:\/\/.+\/api\/?$/.test(env.VITE_API_URL)) {
  console.error('Stopped. Nothing was released. VITE_API_URL has to start with https:// and end with /api.');
  process.exit(1);
}

const off = {
  VITE_STRIPE_PUBLISHABLE_KEY: 'gems are not for sale',
  VITE_POSTHOG_KEY: 'visits are not counted',
};
for (const name of missing(Object.keys(off))) console.log(`${name} is not set, so ${off[name]}.`);
