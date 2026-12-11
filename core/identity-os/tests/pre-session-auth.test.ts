import assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { preSessionAuth } from '../auth-gate/pre-session-auth';

function runTests() {
  const tmpFile = path.join(os.tmpdir(), `alpha-auth-test-${Date.now()}.json`);
  preSessionAuth.setStoragePathForTests(tmpFile);

  try {
    // 1. Estado inicial sin cuentas
    const s0 = preSessionAuth.getStatus();
    assert.strictEqual(s0.initialized, false);
    assert.strictEqual(s0.isAuthenticated, false);

    // 2. Emitir token único en bootstrap
    const issued = preSessionAuth.issueActivationToken({ plan: 'pro', allowBootstrap: true });
    assert.ok(issued.token.startsWith('ALPHA-'));

    // 3. Activar cuenta y recibir 12 palabras
    const act = preSessionAuth.activateWithToken({
      username: 'AlbertoTest',
      email: 'alberto@test.local',
      password: 'Password123!',
      activationToken: issued.token
    });
    assert.strictEqual(act.success, true);
    assert.strictEqual(act.recoveryWords.length, 12);
    assert.strictEqual(preSessionAuth.getStatus().isAuthenticated, true);

    // 4. Reutilizar el mismo token debe fallar
    assert.throws(() => {
      preSessionAuth.activateWithToken({
        username: 'OtroUser',
        email: 'otro@test.local',
        password: 'Password123!',
        activationToken: issued.token
      });
    }, /ya fue utilizado/);

    // 5. Logout y login con credenciales
    preSessionAuth.logout();
    assert.strictEqual(preSessionAuth.getStatus().isAuthenticated, false);

    assert.throws(() => {
      preSessionAuth.loginWithCredentials({ identifier: 'alberto@test.local', password: 'WrongPassword' });
    }, /incorrectos/);

    const loginOk = preSessionAuth.loginWithCredentials({
      identifier: 'AlbertoTest',
      password: 'Password123!'
    });
    assert.strictEqual(loginOk.success, true);

    // 6. Bloqueo anti-robo con las 12 palabras
    const locked = preSessionAuth.revokeAndLockWithSeed({
      identifier: 'alberto@test.local',
      recoveryWords: act.recoveryWords
    });
    assert.strictEqual(locked.success, true);
    assert.strictEqual(preSessionAuth.getStatus().isAuthenticated, false);

    assert.throws(() => {
      preSessionAuth.loginWithCredentials({ identifier: 'alberto@test.local', password: 'Password123!' });
    }, /bloqueada/);

    // 7. Recuperación y desbloqueo con las 12 palabras
    const rec = preSessionAuth.recoverWithSeedPhrase({
      identifier: 'alberto@test.local',
      recoveryWords: act.recoveryWords.join(' '),
      newPassword: 'NewPassword456!'
    });
    assert.strictEqual(rec.success, true);
    assert.strictEqual(preSessionAuth.getStatus().isAuthenticated, true);

    preSessionAuth.logout();
    const loginNew = preSessionAuth.loginWithCredentials({
      identifier: 'alberto@test.local',
      password: 'NewPassword456!'
    });
    assert.strictEqual(loginNew.success, true);

    console.log('ALL PRE-SESSION AUTH GATE TESTS PASSED');
  } finally {
    if (fs.existsSync(tmpFile)) {
      fs.unlinkSync(tmpFile);
    }
  }
}

runTests();
