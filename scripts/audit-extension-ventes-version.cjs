#!/usr/bin/env node
// audit-extension-ventes-version (11 déc., urgence ventes — Julien : « que ça ne puisse plus jamais se reproduire »)
// Vinted a retiré `/api/v2/my_orders` (404 depuis le 23 nov.) : une extension plus ancienne que `VERSION_MIN_VENTES` ne range
// plus aucune vente. Mesuré : le compte principal, vu par un seul navigateur en 5.476, figé au 21 nov. sans que rien le dise.
//   V1  le seuil est UN : `VERSION_MIN_VENTES` (api/_lib/garde-capture.js) = `EXT_CAPACITES.ventesescrow` (src/App.jsx) ;
//       la fonction qui le porte (`hoteApiCommandes`) existe dans le vrai background.js et le manifeste l'atteint ;
//   V2  un compte vu en dernier par un navigateur sous le seuil, liste des ventes figée ⇒ UNE panne « extension trop ancienne
//       (5.476) », même si ce navigateur dort depuis (aucun appareil actif sur ce compte), avec le geste de mise à jour ;
//   V3  rien de faux : navigateur à jour ⇒ rien ; liste des ventes relue depuis (autre navigateur) ⇒ rien ; jamais vu ⇒ rien ;
//       compte écarté ⇒ rien ; Leboncoin ⇒ rien ;
//   V4  une notification par compte et par version (`decisionPannes`) : la 2e fois, rien ; une autre version ⇒ une autre ;
//   M   MUTATION : seuil à 0.0.0 ⇒ rouge.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { pathToFileURL } = require('url');
const racine = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(racine, f), 'utf8');

async function charger(mutation) {
  if (!mutation) return import(pathToFileURL(path.join(racine, 'api/_lib/garde-capture.js')).href);
  const src = lire('api/_lib/garde-capture.js')
    .replace("export const VERSION_MIN_VENTES = '5.583.0';", "export const VERSION_MIN_VENTES = '0.0.0';")
    .replace(/from '(\.\.?\/[^']+)'/g, (_, r) => `from '${pathToFileURL(path.join(racine, 'api/_lib', r)).href}'`);
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'evv-')), 'g.mjs'); fs.writeFileSync(f, src);
  return import(pathToFileURL(f).href);
}

async function juger(mutation) {
  const G = await charger(mutation);
  let ko = 0; const ok = (c, m) => { if (!c) { ko++; if (!mutation) console.log('  ✗ ' + m); } };
  const H = 3600e3, J = 24 * H, maint = Date.UTC(2026, 11, 11, 18);
  const app = (id, code, at, vus) => ({ id, paquet: 'chromium', nav: 'chrome', systeme: 'mac', nom: 'Chrome · Mac', ver: code, code, at, flux: {}, vus: { vinted: vus, leboncoin: {}, vestiaire: {} } });
  const vieux = app('a1', '5.476.0', maint - 3 * J, { 111: maint - 3 * J });
  const actif = app('a2', '5.598.0', maint - H, { 222: maint - H });
  const c = (id, extra = {}) => ({ plateforme: 'vinted', id, nom: 'compte-' + id, lu: maint - 2 * H, ventesLu: maint - 20 * J, ...extra });
  // V2
  let L = G.pannesCapture({ comptes: [c('111')], appareils: [vieux, actif], attendue: '5.611.0', maintenant: maint }) || [];
  const p = L.find((x) => x.id === '111');
  ok(p && p.preuve === 'version' && /5\.476/.test(p.cause) && /5\.611/.test(p.geste) && /Mes commandes/.test(p.geste), 'V2 : extension trop ancienne pas dite (ou sans version / geste)');
  L = G.pannesCapture({ comptes: [c('111')], appareils: [vieux], maintenant: maint }) || [];
  ok(L.length === 1, 'V2 : navigateur endormi ⇒ la panne disparaît (aucun appareil actif)');
  // V3
  ok(!(G.pannesCapture({ comptes: [c('222')], appareils: [vieux, actif], maintenant: maint }) || []).some((x) => x.preuve === 'version'), 'V3 : navigateur à jour dit trop ancien');
  ok(!(G.pannesCapture({ comptes: [c('111', { ventesLu: maint - H })], appareils: [vieux, actif], maintenant: maint }) || []).some((x) => x.preuve === 'version'), 'V3 : ventes relues depuis, panne quand même');
  ok(!(G.pannesCapture({ comptes: [c('333')], appareils: [vieux, actif], maintenant: maint }) || []).some((x) => x.preuve === 'version'), 'V3 : compte jamais vu dit trop ancien');
  ok(!(G.pannesCapture({ comptes: [c('111', { ecarte: true })], appareils: [vieux, actif], maintenant: maint }) || []).length, 'V3 : compte écarté nommé');
  ok(!(G.pannesCapture({ comptes: [{ plateforme: 'leboncoin', id: '111', nom: 'x', lu: null }], appareils: [vieux, actif], maintenant: maint }) || []).some((x) => x.preuve === 'version'), 'V3 : Leboncoin jugé sur la lecture des ventes Vinted');
  // V4
  L = G.pannesCapture({ comptes: [c('111')], appareils: [vieux, actif], maintenant: maint }) || [];
  const d1 = G.decisionPannes({ liste: L, memo: null, maintenant: maint });
  const d2 = G.decisionPannes({ liste: L, memo: d1.memo, maintenant: maint + H });
  ok(d1.envoyer && !d2.envoyer, 'V4 : la même panne resonne');
  const L2 = G.pannesCapture({ comptes: [c('111')], appareils: [app('a1', '5.480.0', maint - 2 * J, { 111: maint - 2 * J }), actif], maintenant: maint }) || [];
  ok(G.decisionPannes({ liste: L2, memo: d1.memo, maintenant: maint + H }).envoyer, 'V4 : une autre version ne prévient pas');
  return { ko, G };
}

(async () => {
  console.log('V2–V4 — la règle');
  const { ko: k0, G } = await juger(false);
  let ko = k0;
  const ok = (c, m) => { if (!c) { ko++; console.log('  ✗ ' + m); } };
  console.log('V1 — un seul seuil, tenu');
  const APP = lire('src/App.jsx');
  const cap = /const EXT_CAPACITES\s*=\s*\{[^}]*\bventesescrow:\s*'([0-9.]+)'/.exec(APP);
  ok(cap && cap[1] === G.VERSION_MIN_VENTES, `EXT_CAPACITES.ventesescrow (${cap ? cap[1] : 'absente'}) ≠ VERSION_MIN_VENTES (${G.VERSION_MIN_VENTES})`);
  ok(/function\s+hoteApiCommandes\b/.test(lire('vinted-sync-extension/background.js')), 'background.js n\'a plus hoteApiCommandes');
  const man = JSON.parse(lire('vinted-sync-extension/manifest.json'));
  ok(G.comparerVersions(man.version, G.VERSION_MIN_VENTES) >= 0, 'le manifeste est sous le seuil de lecture des ventes');
  ok(/ventesLu: Number\.isFinite\(ventesCap\[uid\]\)/.test(lire('api/ship-reminders.js')), 'la notification ne passe pas la date des ventes (fausse panne possible)');
  ok(/ventesLu: caps\.ventes\[uid\]/.test(lire('src/etatCapture.js')), 'l\'app ne passe pas la date des ventes à pannesCapture');
  console.log('M — mutation');
  const m = await juger(true);
  ok(m.ko > 0, 'mutation (seuil 0.0.0) restée verte : l\'audit ne prouve rien');
  console.log(`  mutation seuil : ${m.ko ? 'rouge (' + m.ko + ')' : '✗ verte'}`);
  console.log(ko ? `\n✗ ${ko} écart(s)` : '\n✓ audit-extension-ventes-version : vert');
  process.exit(ko ? 1 : 0);
})();
