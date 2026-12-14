// L'Administration, lot 3 (7 déc. 2026) : le résumé des comptes (src/admin/resumeComptes.js), fonction PURE.
// Données INVENTÉES. Lancer : node --test scripts/tests/admin-resume.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { resumeComptes, filtrerComptes, comparerVersions, derniereActivite } from '../../src/admin/resumeComptes.js';

const M = Date.parse('2026-12-07T10:00:00Z');
const il = (j) => new Date(M - j * 864e5).toISOString();
const base = (o) => ({ confirme: true, vinted: 1, lbc: 0, ebay: 0, vc: 0, extension: false, derniereVisite: '', connecte: null, pseudos: [], ...o });
const L = [
  base({ id: 'p', proprietaire: true, email: 'proprio@exemple.test', cree: il(200), connecte: il(0) }),
  base({ id: 'a', email: 'anne@exemple.test', cree: il(0.1), connecte: il(0.05), extension: { version: '5.562.0', vu: il(0.01) } }),
  base({ id: 'b', email: 'bruno@exemple.test', cree: il(10), derniereVisite: '2026-12-03', extension: { version: '5.470.0', vu: il(4) }, pseudos: ['Éloïse_vend'] }),
  base({ id: 'c', email: 'chloe@exemple.test', cree: il(40), vinted: 0, confirme: false }),
  base({ id: 'd', email: 'dan@exemple.test', cree: il(60), connecte: il(20), extension: { version: '5.470.0', vu: il(20) }, lbc: 2 }),
];

test('totaux, nouveaux, actifs : le propriétaire ne compte pas', () => {
  const r = resumeComptes(L, { maintenant: M, attendue: '5.562.0' });
  assert.equal(r.total, 4); assert.equal(r.confirmes, 3);
  assert.deepEqual(r.nouveaux, { jour: 1, j7: 1, j30: 2 });
  assert.deepEqual(r.actifs, { jour: 1, j7: 2, j30: 3 }, 'connexion, visite ou extension');
  assert.equal(r.jamaisConnectes, 2);
});

test('rétention : parmi les comptes assez anciens, la part active', () => {
  const r = resumeComptes(L, { maintenant: M });
  assert.deepEqual(r.retention.j7, { taux: 1 / 3, sur: 3 }, 'b actif sur 7 j ; c et d non');
  assert.deepEqual(r.retention.j30, { taux: 1 / 2, sur: 2 }, 'd actif il y a 20 j ; c jamais');
  assert.equal(resumeComptes([L[1]], { maintenant: M }).retention.j7, null, 'aucun compte assez ancien ⇒ null, jamais 0 %');
});

test('extension : versions, en retard par rapport à la version servie, sans extension, sans compte relié', () => {
  const r = resumeComptes(L, { maintenant: M, attendue: '5.562.0' });
  assert.deepEqual(r.extension.versions.map((v) => [v.version, v.n, v.retard]), [['5.470.0', 2, true], ['5.562.0', 1, false]]);
  assert.equal(r.extension.enRetard, 2); assert.equal(r.extension.vus24h, 1);
  assert.equal(r.sansExtension, 1); assert.equal(r.sansCompte, 1);
  assert.deepEqual(r.relies, { vinted: 3, lbc: 2, ebay: 0, vc: 0 });
  assert.equal(resumeComptes(L, { maintenant: M }).extension.enRetard, null, 'version servie pas lue ⇒ null');
});

test('pas su ⇒ null, jamais 0', () => {
  const r = resumeComptes([...L, base({ id: 'e', cree: il(1), vinted: null, extension: null })], { maintenant: M, attendue: '5.562.0' });
  assert.equal(r.sansCompte, null); assert.equal(r.relies.vinted, null);
  assert.equal(r.sansExtension, null); assert.equal(r.extension.versions, null);
  assert.equal(resumeComptes(null), null);
});

test('recherche (e-mail ou pseudo, sans accents) et tri', () => {
  assert.deepEqual(filtrerComptes(L, { q: 'eloise' }).map((c) => c.id), ['b']);
  assert.deepEqual(filtrerComptes(L, { q: 'CHLOE@' }).map((c) => c.id), ['c']);
  assert.equal(filtrerComptes(L, { q: '' }).length, 5);
  assert.deepEqual(filtrerComptes(L, { tri: 'activite' }).slice(0, 2).map((c) => c.id), ['p', 'a']);
  assert.equal(filtrerComptes(L, { tri: 'comptes' })[0].id, 'd');
});

test('comparer deux versions', () => {
  assert.ok(comparerVersions('5.470.0', '5.562.0') < 0);
  assert.equal(comparerVersions('5.562.0', '5.562'), 0);
  assert.ok(comparerVersions('5.1000.0', '5.562.0') > 0, 'numérique, pas alphabétique');
  assert.equal(comparerVersions('?', '5.562.0'), null);
  assert.equal(derniereActivite({}), null);
});
