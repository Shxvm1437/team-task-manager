const admin = require('firebase-admin');

// Skip Firebase init in dev bypass mode
if (process.env.DEV_BYPASS_AUTH === 'true') {
  console.log('🔓 DEV_BYPASS_AUTH enabled — Firebase auth skipped');
} else if (!admin.apps.length) {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;

  if (!projectId || !privateKey || !clientEmail) {
    console.warn('⚠️  Firebase env vars missing. Auth routes will fail until set.');
    console.warn('   Required: FIREBASE_PROJECT_ID, FIREBASE_PRIVATE_KEY, FIREBASE_CLIENT_EMAIL');
  } else {
    try {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          privateKey: privateKey.replace(/\\n/g, '\n'),
          clientEmail,
        }),
      });
      console.log('✅ Firebase Admin initialized');
    } catch (err) {
      console.error('❌ Firebase init error:', err.message);
      console.error('   Check FIREBASE_PRIVATE_KEY format in Railway variables');
    }
  }
}

module.exports = admin;
