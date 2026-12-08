// (7 déc., accueil-parfait) La page « nouveau mot de passe » parle les cinq langues de VRM.
// Avant : français seul, alors que l'e-mail de récupération arrivait dans la langue du compte.
import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TEXTES_PAGE, LANGUES_PAGE, langueRecuperation, texte, TEXTES, erreurRecuperation } from '../../public/recuperation.js';

const HTML = fs.readFileSync(new URL('../../public/recuperation.html', import.meta.url), 'utf8');
const JS = fs.readFileSync(new URL('../../public/recuperation.js', import.meta.url), 'utf8');

test('cinq langues, exactement les mêmes clés, aucune vide, aucune restée en français', () => {
  assert.deepEqual(LANGUES_PAGE, ['fr', 'en', 'es', 'it', 'de']);
  const cles = Object.keys(TEXTES_PAGE.fr).sort();
  for (const l of LANGUES_PAGE) {
    assert.deepEqual(Object.keys(TEXTES_PAGE[l]).sort(), cles, l);
    for (const k of cles) assert.ok(String(TEXTES_PAGE[l][k]).trim(), `${l}.${k} vide`);
    if (l !== 'fr') {
      // Une phrase longue identique au français = oubliée (les mots courts comme « VRM » peuvent l'être).
      const oubliees = cles.filter((k) => TEXTES_PAGE[l][k] === TEXTES_PAGE.fr[k] && TEXTES_PAGE.fr[k].length > 12);
      assert.deepEqual(oubliees, [], `${l} : phrases restées en français`);
    }
    // Les variables gardées ({n}, {email}).
    for (const k of cles) for (const v of (TEXTES_PAGE.fr[k].match(/\{[a-z]+\}/g) || [])) assert.ok(TEXTES_PAGE[l][k].includes(v), `${l}.${k} perd ${v}`);
  }
});

test('chaque texte de la page vient du dictionnaire (data-t), chaque clé citée existe', () => {
  const cites = [...HTML.matchAll(/data-t(?:-aria|-placeholder)?="([a-zA-Z_0-9]+)"/g)].map((m) => m[1]);
  assert.ok(cites.length >= 20, 'au moins 20 textes traduits dans la page');
  for (const k of cites) assert.ok(TEXTES_PAGE.fr[k] != null, `clé inconnue ${k}`);
  // Les textes posés par le script : T.<clé> et t('<clé>') existent tous.
  const corps = JS.slice(JS.indexOf("if(typeof document!=='undefined')"));
  const parScript = [...corps.matchAll(/\bT\.([a-zA-Z_0-9]+)/g), ...corps.matchAll(/\bt\('([a-zA-Z_0-9]+)'/g)].map((m) => m[1]);
  assert.ok(parScript.length >= 30);
  for (const k of parScript) assert.ok(TEXTES_PAGE.fr[k] != null, `clé inconnue dans le script : ${k}`);
  // Aucune phrase française écrite en dur dans la partie qui touche la page (hors commentaires).
  const sansCommentaires = corps.replace(/\/\/[^\n]*/g, '');
  const enDur = [...sansCommentaires.matchAll(/(['`])([^'`\n]*[a-zà-ÿ’]{3,}[^'`\n]*\s[^'`\n]*)\1/gi)].map((m) => m[2])
    .filter((x) => /[éèàçù’]|\b(le|la|les|ton|ta|tes|un|une|des)\b/i.test(x));
  assert.deepEqual(enDur, [], 'phrases en dur dans le script de la page');
});

test('la langue : celle du lien de l’e-mail, puis celle de VRM sur l’appareil, puis le navigateur, puis le français', () => {
  const st = (o) => ({ getItem: (k) => (k in o ? o[k] : null) });
  const lien = (l) => `https://vrm.center/recuperation.html#token_hash=abc&type=recovery&l=${l}`;
  assert.equal(langueRecuperation({ lien: lien('de'), stockage: st({ vrm_langue: '"it"' }), nav: { language: 'es-ES' } }), 'de');
  assert.equal(langueRecuperation({ lien: lien('xx'), stockage: st({ vrm_langue: '"it"' }), nav: { language: 'es-ES' } }), 'it');
  assert.equal(langueRecuperation({ lien: lien('<nil>'), stockage: st({ vrm_langue: 'en' }), nav: null }), 'en');
  assert.equal(langueRecuperation({ lien: '', stockage: st({ vrm_langue_detectee: '{"l":"es","at":"x"}' }), nav: { language: 'de' } }), 'es');
  assert.equal(langueRecuperation({ lien: '', stockage: st({}), nav: { languages: ['pt-BR', 'it-IT'] } }), 'it');
  assert.equal(langueRecuperation({ lien: 'https://vrm.center/recuperation.html?l=en', stockage: null, nav: null }), 'en');
  assert.equal(langueRecuperation({ lien: '', stockage: { getItem: () => { throw Error('bloqué'); } }, nav: { language: 'ja' } }), 'fr');
  assert.equal(langueRecuperation(), 'fr');
});

test('les phrases rendues : variables remplies, erreurs dans la langue de la page, TEXTES = le français', () => {
  assert.equal(texte('it', 'renvoyerDans', { n: 42 }), 'Invia di nuovo tra 42 s');
  assert.equal(texte('en', 'envoyeA', { email: 'a@b.c' }), 'We sent an email to a@b.c. Open it on this device.');
  assert.equal(texte('zz', 'expire'), TEXTES_PAGE.fr.expire);
  assert.equal(TEXTES, TEXTES_PAGE.fr);
  const expire = { ok: false, status: 403, json: { error_code: 'otp_expired' } };
  assert.equal(erreurRecuperation(expire), TEXTES_PAGE.fr.expire);
  assert.equal(erreurRecuperation(expire, 'verification', TEXTES_PAGE.de), TEXTES_PAGE.de.expire);
  assert.equal(erreurRecuperation({ ok: false, status: 422, json: { msg: 'weak' } }, 'enregistrement', TEXTES_PAGE.es), TEXTES_PAGE.es.refuse);
  assert.equal(erreurRecuperation({ ok: false, status: 503, json: {} }, 'enregistrement', TEXTES_PAGE.en), TEXTES_PAGE.en.enregistrementPasConfirme);
});
