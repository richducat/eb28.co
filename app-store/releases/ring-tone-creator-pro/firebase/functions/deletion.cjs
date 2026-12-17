function deletionService({deleteIdentity, deleteProfile, now, deny}) {
  async function deleteAccount(auth) {
    const time = auth?.token?.auth_time;
    const age = now() - time;
    if (!auth?.uid || !Number.isInteger(time) || age < -30 || age > 300) {
      throw deny();
    }
    // Auth deletion also schedules the retryable cleanup trigger. Never reset
    // export credits on a still-active account if identity deletion fails.
    await deleteIdentity(auth.uid);
    try {
      await deleteProfile(auth.uid);
      return {deleted: true, cleanupPending: false};
    } catch {
      return {deleted: true, cleanupPending: true};
    }
  }
  return {deleteAccount, cleanupDeletedUser: user => deleteProfile(user.uid)};
}
module.exports = deletionService;
