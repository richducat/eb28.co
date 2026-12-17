# Firebase Setup

Ring Tone Creator Pro is wired for scalable email signup with Firebase Auth and Firestore.

1. Create a Firebase project.
2. Add an iOS app with bundle ID `co.eb28.ringtonecreatorpro`.
3. Download `GoogleService-Info.plist`.
4. Use the external RINGTONE_FIREBASE_DIR described in ios/RingToneCreatorPro/BUILD.md. Keep client configuration out of Git.
5. Enable Firebase Auth `Email/Password`.
6. Create the App Review demo user listed in `review-notes.md`.
7. Create Firestore in production mode.
8. Follow the rollout sequence below before changing rules.

The app stores user audio on-device only. Firestore stores account/credit metadata:

- `email`
- `createdAt`
- `updatedAt`
- `freeExportLimit`
- `freeExportsUsed`
- `lastExportAt`
- `subscriptionProductId`
- `subscriptionStatusMirror`
- `appVersion`


## Build 8 migration

Run `npm ci && npm test` in functions. The tests use an in-memory substitute for Firebase. The callable uses the recently authenticated UID exclusively. The Auth deletion trigger retries profile cleanup independently of the app.

Deploy the two functions together before tightening rules. Verify the callable and retry trigger on isolated test accounts. Build 8 still supports the previous deletion sequence when the endpoint returns the missing-function HTML 404. It does not retry ambiguous failures through that sequence.

The candidate rules prevent a direct profile reset from restoring export credits. They also block the profile deletion used by older clients. Keep the existing live rules until migration of those clients is resolved. Do not deploy both services in one unqualified Firebase command.
