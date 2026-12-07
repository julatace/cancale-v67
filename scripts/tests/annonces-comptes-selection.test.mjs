// (7 déc.) La liste Annonces du téléphone, divisée par compte :
//  · un article n'est rangé que sous les comptes où son annonce est dans l'état du segment (vendue sur Vinted,
//    en ligne sur Leboncoin ⇒ « En ligne » sous Leboncoin seulement) ;
//  · « Tout cocher » ne coche que ce qui est AFFICHÉ (puce choisie, comptes dépliés), jamais ce qu'il n'a pas vu.
// node --test scripts/tests/annonces-comptes-selection.test.mjs
import { test } from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import * as G from '../../src/natif/ecrans/annoncesComptes.js';
import { ETATS_FILTRE } from '../../src/articles/modele.js';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const art = (cle, annonces) => ({ cle, annonces });
const vendueVinted = art('n12', [{ site: 'vinted', compte: 'v1', etat: 'vendue' }, { site: 'leboncoin', compte: 'l1', etat: 'enligne' }]);
const deuxComptes = art('n13', [{ site: 'vinted', compte: 'v1', etat: 'enligne' }, { site: 'vinted', compte: 'v2', etat: 'enligne' }]);

test('« En ligne » : la paire vendue sur Vinted n’est pas sous ce compte Vinted', () => {
  const g = G.groupesParCompte([vendueVinted, deuxComptes], 'tous', ETATS_FILTRE.enligne);
  const sous = (c) => (g.find((x) => x.cle === c) || { articles: [] }).articles.map((a) => a.cle);
  assert.deepEqual(sous('vinted:v1'), ['n13']);
  assert.deepEqual(sous('leboncoin:l1'), ['n12']);
  assert.deepEqual(sous('vinted:v2'), ['n13']);   // une paire en ligne sur deux comptes reste sous les deux
});
test('sans filtre d’états (tableau de l’ordinateur) : rien ne change', () => {
  const g = G.groupesParCompte([vendueVinted], 'tous');
  assert.deepEqual(g.map((x) => x.cle), ['vinted:v1', 'leboncoin:l1']);
});
test('« Tout cocher » : seulement les comptes dépliés, sans doublon', () => {
  assert.equal(typeof G.articlesAffiches, 'function');
  const g = G.groupesParCompte([vendueVinted, deuxComptes, art('n14', [{ site: 'vinted', compte: 'v2', etat: 'enligne' }])], 'tous', ETATS_FILTRE.enligne);
  assert.deepEqual(G.articlesAffiches(g, new Set(['vinted:v2'])).map((a) => a.cle).sort(), ['n12', 'n13']);
  assert.deepEqual(G.articlesAffiches(g, new Set()).map((a) => a.cle).sort(), ['n12', 'n13', 'n14']);
});
test('l’écran du téléphone passe ces règles', () => {
  const src = fs.readFileSync(path.join(R, 'src/natif/ecrans/Annonces.jsx'), 'utf8');
  assert.match(src, /groupesParCompte\(listeVue, filtre\.site, ETATS_FILTRE\[filtre\.etat\]\)/);
  assert.match(src, /const tousVisibles = \(ordinateur \? liste : articlesAffiches\(groupes, replis\)\)\.filter\(cochable\);/);
  assert.match(src, /const toutCocher = \(\) => \{ const tous = tousVisibles;/);
});
