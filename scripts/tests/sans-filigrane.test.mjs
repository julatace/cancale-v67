// ════════════════════════════════════════════════════════════════════════════
//  UNE ANNONCE PUBLIÉE SANS LE FILIGRANE VRM (13 déc., lot sans-filigrane) — src/sansFiligrane.js
//  Julien : « VRM le dit et propose un numéro ; la personne dit oui ou non ; elle peut attribuer ; si le 280 est
//  déjà pris, VRM lui dit et lui propose autre chose ».
// ════════════════════════════════════════════════════════════════════════════
import test from 'node:test';
import assert from 'node:assert/strict';
import { verifierNumeroChoisi, decisionSansFiligrane, reponseOui, CLE_SANS_FILIGRANE } from '../../src/sansFiligrane.js';

const cleNum = (v) => { const s = String(v ?? '').toUpperCase().replace(/[\s-]/g, ''); const m = s.match(/^([A-Z]*)0*(\d+)$/); return m ? m[1] + m[2] : s; };
const PRIS = new Set(['280', '281', 'B230']);
const opts = { pris: (k) => PRIS.has(k), reprenable: (k) => !/^B/.test(k), cle: cleNum, suivant: '282', format: /^([A-Z]{1,3})?\d{1,6}$/ };

test('un N° libre est accepté tel quel (« 007 » = « 7 »)', () => {
  assert.deepEqual(verifierNumeroChoisi('290', opts), { ok: true, numero: '290' });
  assert.deepEqual(verifierNumeroChoisi(' 007 ', opts), { ok: true, numero: '7' });
  assert.deepEqual(verifierNumeroChoisi('c12', opts), { ok: true, numero: 'C12' });
});

test('le 280 déjà pris : VRM le dit et propose un autre N° libre', () => {
  assert.deepEqual(verifierNumeroChoisi('280', opts), { ok: false, raison: 'pris', numero: '280', propose: '282' });
  assert.equal(verifierNumeroChoisi('0281', opts).raison, 'pris');
});

test('jamais un N° d’archive, jamais une saisie vide ou fausse', () => {
  assert.equal(verifierNumeroChoisi('B230', opts).raison, 'archive');
  assert.equal(verifierNumeroChoisi('b 12', { ...opts, pris: () => false }).raison, 'archive');
  // « B… » refusé par la règle même, sans compter sur `reprenable` (B12 n'est dans aucune archive lue).
  assert.equal(verifierNumeroChoisi('B12', { cle: (x) => String(x).toUpperCase().replace(/\s+/g, '') }).raison, 'archive');
  assert.equal(verifierNumeroChoisi('', opts).raison, 'vide');
  assert.equal(verifierNumeroChoisi('douze', opts).raison, 'format');
  assert.equal(verifierNumeroChoisi('12.5', opts).raison, 'format');
});

test('la décision : pas lue sans filigrane ⇒ le chemin d’avant ; sans réponse ⇒ on demande', () => {
  assert.deepEqual(decisionSansFiligrane({ sans: false, ...opts }), { action: 'neuf' });
  assert.deepEqual(decisionSansFiligrane({ sans: true, ...opts }), { action: 'demander', refuse: '' });
});

test('SON oui pose le N° s’il est encore libre ; pris entre-temps ⇒ redemandé en le disant', () => {
  assert.deepEqual(decisionSansFiligrane({ sans: true, reponse: reponseOui('290'), ...opts }), { action: 'poser', numero: '290' });
  assert.deepEqual(decisionSansFiligrane({ sans: true, reponse: reponseOui('280'), ...opts }), { action: 'demander', refuse: '280' });
  assert.deepEqual(decisionSansFiligrane({ sans: true, reponse: { choix: 'non', at: 'x' }, ...opts }), { action: 'demander', refuse: '' });
});

test('la réponse rangée, synchronisée', () => {
  assert.equal(CLE_SANS_FILIGRANE, 'vrm_sans_filigrane_reponses');
  const r = reponseOui(' 290 ', '2026-12-13T10:00:00Z');
  assert.deepEqual(r, { choix: 'oui', numero: '290', at: '2026-12-13T10:00:00Z' });
});
