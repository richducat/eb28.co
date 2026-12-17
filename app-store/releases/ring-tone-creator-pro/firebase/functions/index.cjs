const functions = require('firebase-functions/v1');
const {initializeApp} = require('firebase-admin/app');
const {getAuth} = require('firebase-admin/auth');
const {getFirestore} = require('firebase-admin/firestore');
initializeApp();
const service = require('./deletion.cjs')({
  deleteIdentity: uid => getAuth().deleteUser(uid),
  deleteProfile: uid => getFirestore().collection('users').doc(uid).delete(),
  now: () => Math.floor(Date.now() / 1000),
  deny: () => new functions.https.HttpsError('unauthenticated', 'Sign in again before deleting your account.')
});
exports.deleteRingToneAccount = functions.region('us-central1').https.onCall(
  (_, context) => service.deleteAccount(context.auth)
);
exports.cleanupRingToneAccount = functions.region('us-central1').runWith({failurePolicy: true})
  .auth.user().onDelete(service.cleanupDeletedUser);
