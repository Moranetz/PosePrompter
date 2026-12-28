import { createHash } from 'node:crypto';

/** Everything filed under a person, and the field that holds their ID. Payments are kept: they are financial records. */
const RECORDS = [
  ['generationHistory', 'userId'],
  ['errorReports', 'userId'],
  ['promptSets', 'userId'],
  ['reviews', 'userId'],
  ['tryonJobs', 'userId'],
  ['packages', 'author.userId'],
];
const FOLDERS = ['avatars', 'package-covers', 'face-photos', 'garments', 'users'];

/** A one-way mark of an email whose account was closed. It exists so signing up again can't collect free credits twice. */
export const closedAccountId = (email) =>
  createHash('sha256').update(String(email).trim().toLowerCase()).digest('hex');

/** Deletes a person's files, records, profile and sign-in. Safe to run again if it stops partway. */
export async function deleteAccount({ db, bucket, auth, uid, email, now }) {
  if (typeof uid !== 'string' || !uid || uid.includes('/')) throw new Error('A user ID is required');

  if (email) await db.collection('closedAccounts').doc(closedAccountId(email)).set({ closedAt: now });

  // The slash matters: without it, "users/ab" would also match "users/abc".
  for (const folder of FOLDERS) await bucket.deleteFiles({ prefix: `${folder}/${uid}/`, force: false });

  for (const [name, field] of RECORDS) {
    for (;;) {
      const found = await db.collection(name).where(field, '==', uid).limit(300).get();
      if (found.empty) break;
      const batch = db.batch();
      found.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  }

  await db.recursiveDelete(db.collection('users').doc(uid));
  // Last, so that a failure above leaves an account that can still sign in and try again.
  // Already gone means an earlier try finished but its answer never arrived.
  await auth.deleteUser(uid).catch((e) => { if (e?.code !== 'auth/user-not-found') throw e; });
}
