#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « AIDER À AMÉLIORER VRM » : ce qui sort de l'appareil, et RIEN d'autre (18 déc. 2026)
// ════════════════════════════════════════════════════════════════════════════
// EXÉCUTE la vraie collecte (src/usage/collecte.js) dans un faux navigateur (horloge, stockage,
// écouteurs, sendBeacon observés) ; données inventées.
//   C1 une minute active, un écran, une étape, un bouton touché ⇒ le lot les compte ; le corps envoyé
//      n'a que des clés FERMÉES et aucun texte de la page (titre, prix, pseudo, e-mail glissés dans les
//      boutons, les étapes, l'écran : jamais dans le corps) ;
//   C2 lot BORNÉ : 5 000 touchers et 5 000 étapes ⇒ un corps ≤ 6 000 octets, chaque nombre borné ;
//   C3 un envoi toutes les 5 minutes au plus (deux minutes de suite : un seul envoi) ;
//   C4 interrupteur COUPÉ : rien compté, rien envoyé, le lot en attente effacé ;
//   C5 sans session : rien ne part ; robot (`navigator.webdriver`) : la collecte ne démarre pas ;
//   C6 la liste des boutons est à jour (scripts/usage-boutons.cjs) ;
//   C7 le serveur : node --test scripts/tests/usage-pilotage.test.mjs (jeton, pseudonyme, propriétaire
//      seul en lecture — 403 sinon, rien lu —, conversion favoris → vente par identité).
'use strict';
const path = require('path');
const { spawnSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const ok = [], ko = [];
const verif = (nom, c, d) => (c ? ok : ko).push(c ? nom : `${nom}  → ${d === undefined ? '' : JSON.stringify(d).slice(0, 400)}`);
const SECRETS = ['Nike Air Max secret', '89,00 €', 'vendeuse_secrete', 'a@exemple.test', '4815162342'];

function fauxNavigateur({ choix = null, webdriver = false } = {}) {
  const stock = new Map();
  if (choix) stock.set('vrm_usage_aide', JSON.stringify(choix));
  const ls = { getItem: (k) => (stock.has(k) ? stock.get(k) : null), setItem: (k, v) => stock.set(k, String(v)), removeItem: (k) => stock.delete(k) };
  const ecW = {}, ecD = {};
  const on = (t) => (t, f) => { (t[0] === 'w' ? ecW : ecD); };
  const envois = [];
  global.localStorage = ls;
  global.window = { innerWidth: 390, matchMedia: () => ({ matches: true }), addEventListener: (t, f) => ((ecW[t] = ecW[t] || []).push(f)), __vrmUsageQ: [] };
  global.document = { visibilityState: 'visible', addEventListener: (t, f) => ((ecD[t] = ecD[t] || []).push(f)) };
  Object.defineProperty(global, 'navigator', { value: { maxTouchPoints: 5, onLine: true, webdriver, sendBeacon: (url, blob) => { envois.push({ url, blob }); return true; } }, configurable: true, writable: true });
  global.Blob = class { constructor(p) { this.texte = p.join(''); } };
  void on;
  return { stock, ecW, ecD, envois };
}
// Un élément de page : attributs posés par le code + un TEXTE (qui ne doit jamais sortir).
const element = (attrs, texte, parent = null) => ({ attributes: Object.entries(attrs).map(([name, value]) => ({ name, value })), getAttribute: (k) => (k in attrs ? attrs[k] : null), textContent: texte, innerText: texte, parentNode: parent });

(async () => {
  const C = await import(path.join(RACINE, 'src/usage/collecte.js'));
  const R = await import(path.join(RACINE, 'src/usage/regle.js'));
  const N = await import(path.join(RACINE, 'src/usage/noter.js'));
  const T0 = Date.parse('2026-12-18T08:30:00Z');   // 9 h 30 à Paris
  let t = T0;

  // ── C1 ──
  let nav = fauxNavigateur();
  const ctl = C.demarrerUsage({ jeton: () => 'a.b.c', extVersion: () => '', langue: () => 'fr', maintenant: () => t, minuterie: false });
  verif('C1 la collecte démarre (session, pas un robot)', !!ctl);
  N.noterEcranUsage('ventes'); N.noterEcranUsage('ventes'); N.noterEcranUsage('Nike Air Max secret');
  N.noterUsage('fav-lance'); N.noterUsage('a@exemple.test');
  const ligne = element({}, SECRETS.join(' '));
  const bouton = element({ 'data-n-action': 'imprimer', 'aria-label': SECRETS[0] }, SECRETS.join(' '), ligne);
  const icone = element({}, SECRETS[1], bouton);
  for (const f of nav.ecD.click || []) { f({ target: icone }); f({ target: element({ 'data-n-action': 'pas-dans-la-liste' }, SECRETS[2]) }); f({ target: element({ 'data-reglage-pilotage-usage': '' }, SECRETS[3]) }); }
  for (const f of nav.ecW.error || []) f({ message: SECRETS[4] });
  ctl.viderFile();
  t += 61000; ctl.minute();
  const lot = JSON.parse(nav.stock.get('vrm_usage_lot') || 'null');
  verif('C1 le lot compte l’écran une fois, l’étape, le bouton, la minute (heure de Paris), la session, l’erreur',
    lot && lot.f && lot.f.ventes === 1 && Object.keys(lot.f).length === 1 && lot.e && lot.e['fav-lance'] === 1 && Object.keys(lot.e).length === 1
      && lot.b && lot.b['action:imprimer'] === 1 && lot.m && lot.m['9'] >= 1 && lot.s === 1 && lot.r === 1, lot);
  t += 5 * 60000;
  ctl.envoyer(false);
  verif('C1 un envoi, par sendBeacon, vers /api/compte?mode=usage', nav.envois.length === 1 && nav.envois[0].url === R.ROUTE_USAGE, nav.envois.map((e) => e.url));
  const corps = nav.envois[0] ? nav.envois[0].blob.texte : '';
  const obj = corps ? JSON.parse(corps) : {};
  const permises = ['v', 'j', 'm', 's', 'f', 'b', 'e', 'a', 'l', 'x', 'r', 'jeton'];
  verif('C1 le corps n’a que des clés fermées', Object.keys(obj).every((k) => permises.includes(k)), Object.keys(obj));
  verif('C1 aucun texte de la page dans le corps (titre, prix, pseudo, e-mail, numéro)', SECRETS.every((s) => !corps.includes(s)), corps);
  verif('C1 au téléphone, la version d’extension ne part pas ; la langue et l’appareil oui', !('x' in obj) && obj.l === 'fr' && obj.a === 'telephone', obj);
  verif('C1 le lot envoyé est effacé de l’appareil', !nav.stock.has('vrm_usage_lot'));

  // ── C2 ──
  for (let k = 0; k < 5000; k++) { for (const f of nav.ecD.click || []) f({ target: bouton }); N.noterUsage('fav-lance'); N.noterUsage('repub-lance'); if (k % 200 === 0) ctl.viderFile(); }
  ctl.viderFile();
  t += 5 * 60000 + 1000; ctl.envoyer(false);
  const c2 = nav.envois[1] ? nav.envois[1].blob.texte : '';
  const o2 = c2 ? JSON.parse(c2) : {};
  verif('C2 5 000 touchers ⇒ un corps borné (≤ 6 000 octets), chaque nombre plafonné', c2.length > 0 && c2.length <= R.OCTETS_MAX && o2.b['action:imprimer'] === 200 && o2.e['repub-lance'] === 100, { taille: c2.length, b: o2.b, e: o2.e });
  const pire = R.normaliserUsage({ j: '2026-12-18', b: Object.fromEntries(R.BOUTONS_USAGE.map((k) => [k, 99999])), f: Object.fromEntries(R.ECRANS.map((k) => [k, 99999])), e: Object.fromEntries(R.ETAPES.map((k) => [k, 99999])), m: Object.fromEntries(Array.from({ length: 24 }, (_, h) => [h, 99999])), s: 9e9, r: 9e9, x: '5.646.0', a: 'ordinateur', l: 'fr' });
  verif('C2 même le PIRE lot (toutes les clés au maximum) tient dans la borne', JSON.stringify({ ...pire, jeton: 'x'.repeat(1200) }).length <= R.OCTETS_MAX, JSON.stringify(pire).length);

  // ── C3 ──
  const avant = nav.envois.length;
  N.noterUsage('fav-lance'); ctl.viderFile(); t += 60000; ctl.envoyer(false); t += 60000; ctl.envoyer(false);
  verif('C3 deux minutes plus tard : aucun nouvel envoi (5 minutes au plus)', nav.envois.length === avant, nav.envois.length - avant);
  C.arreterUsage();

  // ── C4 ──
  nav = fauxNavigateur({ choix: { on: false, at: 'x' } });
  nav.stock.set('vrm_usage_lot', JSON.stringify({ v: 1, j: '2026-12-18', s: 3 }));
  const c4 = C.demarrerUsage({ jeton: () => 'a.b.c', maintenant: () => t, minuterie: false });
  N.noterEcranUsage('compta'); N.noterUsage('scan-lu');
  for (const f of nav.ecD.click || []) f({ target: bouton });
  c4.viderFile(); t += 61000; c4.minute(); t += 10 * 60000; c4.envoyer(false); c4.envoyer(true);
  for (const f of nav.ecW.pagehide || []) f();
  verif('C4 coupé : rien compté, rien envoyé, le lot en attente effacé', nav.envois.length === 0 && !nav.stock.has('vrm_usage_lot'), { envois: nav.envois.length, lot: nav.stock.get('vrm_usage_lot') });
  C.arreterUsage();
  verif('C4 un choix illisible vaut « coupé » (on ne mesure pas ce qu’on ne sait pas permis)', (() => { fauxNavigateur(); global.localStorage.setItem('vrm_usage_aide', '{cassé'); return C.usageAutorise() === false; })());

  // ── C5 ──
  nav = fauxNavigateur();
  const c5 = C.demarrerUsage({ jeton: () => '', maintenant: () => t, minuterie: false });
  N.noterUsage('fav-lance'); c5.viderFile(); t += 61000; c5.minute(); t += 10 * 60000; c5.envoyer(false);
  verif('C5 sans session : rien ne part', nav.envois.length === 0, nav.envois.length);
  C.arreterUsage();
  fauxNavigateur({ webdriver: true });
  verif('C5 un robot (contrôle de prod) : la collecte ne démarre pas', C.demarrerUsage({ jeton: () => 'a.b.c', minuterie: false }) === null);
  C.arreterUsage();

  // ── C6 ──
  const b = spawnSync(process.execPath, [path.join(__dirname, 'usage-boutons.cjs')], { encoding: 'utf8' });
  verif('C6 la liste fermée des boutons est à jour', b.status === 0, (b.stdout + b.stderr).trim());

  // ── C7 ──
  const s = spawnSync(process.execPath, ['--test', path.join(__dirname, 'tests', 'usage-pilotage.test.mjs')], { encoding: 'utf8', timeout: 120000 });
  verif('C7 le serveur (node --test scripts/tests/usage-pilotage.test.mjs)', s.status === 0, (s.stdout || '').split('\n').filter((l) => /^not ok|# fail/.test(l)).join(' | '));

  for (const x of ok) console.log('OK  ' + x);
  for (const x of ko) console.log('KO  ' + x);
  console.log(`\n${ok.length} OK, ${ko.length} KO`);
  process.exit(ko.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
