const admin = require('firebase-admin');

const {
  FIREBASE_PROJECT_ID,
  FIREBASE_PRIVATE_KEY,
  FIREBASE_CLIENT_EMAIL,
} = process.env;

const firebaseConfigured =
  Boolean(FIREBASE_PROJECT_ID) &&
  Boolean(FIREBASE_PRIVATE_KEY) &&
  Boolean(FIREBASE_CLIENT_EMAIL);

if (firebaseConfigured) {
  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: FIREBASE_PROJECT_ID,
        privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        clientEmail: FIREBASE_CLIENT_EMAIL,
      }),
    });
  }
} else {
  console.warn(
    '⚠️  Firebase credentials not configured ' +
    '(FIREBASE_PROJECT_ID, FIREBASE_PRIVATE_KEY, FIREBASE_CLIENT_EMAIL). ' +
    'Firebase will be disabled until credentials are provided.'
  );
}

// Export the admin SDK when configured, or null so callers can guard
module.exports = firebaseConfigured ? admin : null;
