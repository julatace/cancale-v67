// (7 déc., lot connexion) Mot de passe oublié AVEC la double vérification : GoTrue refuse
// `PUT /user {password}` d'une session aal1 (401 `insufficient_aal`, internal/api/user.go).
// Avant : la page envoyait le PUT avec le jeton du lien (aal1) et disait « Essaie-en un autre,
// plus long » ⇒ la personne tournait en rond. Maintenant : le code de son appareil d'abord
// (challenge + verify ⇒ jeton aal2), et ce refus-là n'est jamais dit « mot de passe refusé ».
//   node --test scripts/tests/recuperation-mfa.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../../public/recuperation.js';

test('un compte avec un appareil TOTP vérifié demande le code avant le mot de passe', () => {
  assert.equal(typeof R.facteursTotp, 'function', 'aucune étape de code dans la page');
  assert.deepEqual(R.facteursTotp({ id: 'u', factors: [
    { id: 'f1', factor_type: 'totp', status: 'verified' },
    { id: 'f2', factor_type: 'totp', status: 'unverified' },
    { id: 'f3', factor_type: 'phone', status: 'verified' },
  ] }), ['f1']);
  for (const u of [{ id: 'u' }, { id: 'u', factors: null }, { id: 'u', factors: [] }, null]) assert.deepEqual(R.facteursTotp(u), []);
});

test('le code juste rend un jeton aal2 ; le PUT partira avec lui, jamais avec le jeton du lien', async () => {
  assert.equal(typeof R.jetonDoubleVerification, 'function', 'aucune étape de code dans la page');
  const vus = [];
  const appel = async (path, body, method, token) => {
    vus.push({ path, body, token });
    if (path === 'factors/f1/challenge') return { ok: true, status: 200, json: { id: 'ch1' } };
    if (path === 'factors/f1/verify') return body.code === '123456' ? { ok: true, status: 200, json: { access_token: 'aal2' } } : { ok: false, status: 422, json: { error_code: 'mfa_verification_failed' } };
    return { ok: false, status: 500, json: {} };
  };
  const ok = await R.jetonDoubleVerification({ appel, jeton: 'aal1', ids: ['f1'], code: '123 456' });
  assert.deepEqual(ok, { ok: true, jeton: 'aal2' });
  assert.ok(vus.every(v => v.token === 'aal1'));
  assert.deepEqual(vus[1].body, { challenge_id: 'ch1', code: '123456' });
  const faux = await R.jetonDoubleVerification({ appel, jeton: 'aal1', ids: ['f1'], code: '000000' });
  assert.equal(faux.ok, false); assert.equal(faux.genre, 'faux');
  assert.equal((await R.jetonDoubleVerification({ appel, jeton: 'aal1', ids: ['f1'], code: '12' })).genre, 'faux');
});

test('deux appareils : le code du second passe (on ne défie pas que le premier)', async () => {
  const appel = async (path) => {
    if (path.endsWith('/challenge')) return { ok: true, status: 200, json: { id: 'c-' + path.split('/')[1] } };
    if (path === 'factors/f2/verify') return { ok: true, status: 200, json: { access_token: 'aal2' } };
    return { ok: false, status: 422, json: {} };
  };
  assert.deepEqual(await R.jetonDoubleVerification({ appel, jeton: 't', ids: ['f1', 'f2'], code: '654321' }), { ok: true, jeton: 'aal2' });
});

test('panne et quota ne sont pas « code faux »', async () => {
  const quota = async () => ({ ok: false, status: 429, json: {} });
  const panne = async () => ({ ok: false, status: 503, json: {} });
  assert.equal((await R.jetonDoubleVerification({ appel: quota, jeton: 't', ids: ['f1'], code: '123456' })).genre, 'quota');
  assert.equal((await R.jetonDoubleVerification({ appel: panne, jeton: 't', ids: ['f1'], code: '123456' })).genre, 'panne');
});

test('le refus « insufficient_aal » n’est jamais dit « mot de passe refusé, essaie-en un autre »', () => {
  const r = { ok: false, status: 401, json: { code: 401, error_code: 'insufficient_aal', msg: 'AAL2 session is required to update email or password when MFA is enabled.' } };
  const t = R.erreurRecuperation(r, 'enregistrement');
  assert.doesNotMatch(t, /Essaie-en un autre/);
  assert.match(t, /double vérification/);
});
