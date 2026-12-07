// (7 déc.) Une annonce Leboncoin EN PAUSE reste chez lui : Annonces la range « En pause » (segment « En ligne »,
// contrôle des doublons de N°), jamais « Retirée ». node --test scripts/tests/annonces-lbc-pause.test.mjs
import { test } from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import * as S from '../../src/articles/sources.js';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const etat = (ad, o = {}) => S.etatLbcHorsVente(ad, o);
test('une pause posée par VRM (pauseAt) ou lue chez Leboncoin (status paused) ⇒ « pause »', () => {
  assert.equal(typeof S.etatLbcHorsVente, 'function');
  assert.equal(etat({ id: 1, status: 'active', pauseAt: '2026-12-01T10:00:00Z' }, { sortie: 'pause' }), 'pause');
  assert.equal(etat({ id: 1, status: 'paused' }), 'pause');
  assert.equal(etat({ id: 1, status: { code: 'paused' } }), 'pause');
});
test('vendue, supprimée, expirée, plus vue ⇒ jamais « pause »', () => {
  assert.equal(etat({ id: 1, status: 'paused' }, { vendue: true }), 'vendue');
  assert.equal(etat({ id: 1, status: 'deleted' }), 'retiree');
  assert.equal(etat({ id: 1, status: 'expired', pauseAt: '2026-12-01T10:00:00Z' }, { sortie: 'pause' }), 'retiree');
  assert.equal(etat({ id: 1, status: 'active' }, { sortie: 'plusvue' }), 'retiree');
});
test('l’écran Annonces passe par cette règle pour Leboncoin', () => {
  const src = fs.readFileSync(path.join(R, 'src/ecrans/AnnoncesEgalite.jsx'), 'utf8');
  assert.match(src, /if \(!annonceLbcEnVente\(ad, vendues\)\) return etatLbcHorsVente\(ad, \{ vendue: vendues\.has\(String\(ad\.id\)\), sortie: lbcSortieDe\(ad\) \}\);/);
  const app = fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8');
  assert.match(app, /^export \{[^}\n]*[ ,]lbcSortieDe,/m);
});
