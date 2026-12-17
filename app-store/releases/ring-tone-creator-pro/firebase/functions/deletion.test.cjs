const test = require('node:test');
const assert = require('node:assert/strict');
const service = require('./deletion.cjs');
const user = {uid: 'fixture', token: {auth_time: 999}};
function setup(overrides = {}) {
  const calls = [];
  const api = service({
    deleteIdentity: uid => calls.push('auth ' + uid),
    deleteProfile: uid => calls.push('profile ' + uid),
    now: () => 1000, deny: () => new Error('deny'), ...overrides
  });
  return {calls, ...api};
}
test('reject absent and stale identities before any changes', async () => {
  const s = setup();
  for (const auth of [null, {}, {uid:'fixture',token:{auth_time:1}}]) {
    await assert.rejects(s.deleteAccount(auth), /deny/);
  }
  assert.deepEqual(s.calls, []);
});
test('failed identity removal keeps credits', async () => {
  const s = setup({deleteIdentity(){throw new Error('offline')}});
  await assert.rejects(s.deleteAccount(user), /offline/);
  assert.deepEqual(s.calls, []);
});
test('owner only, identity first', async () => {
  const s = setup();
  assert.deepEqual(await s.deleteAccount(user), {deleted:true,cleanupPending:false});
  assert.deepEqual(s.calls, ['auth fixture','profile fixture']);
});
test('pending cleanup can be retried by the trigger', async () => {
  let calls = 0;
  const s = setup({deleteProfile(){if (++calls === 1) throw new Error('offline')}});
  assert.equal((await s.deleteAccount(user)).cleanupPending, true);
  await s.cleanupDeletedUser(user);
  assert.equal(calls, 2);
});
