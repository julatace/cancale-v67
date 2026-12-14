#!/usr/bin/env node
// ══════════════════════════════════════════════════════════════════════════════
// AUDIT · « VENTES FINALISÉES EN DÉCEMBRE » = FINALISÉES (VERSÉES) EN DÉCEMBRE (14 déc.)
// ══════════════════════════════════════════════════════════════════════════════
// Julien : « l'argent reçu en décembre est pas bon » — « c'est à chaque fois qu'une vente est finalisée en
// décembre, pas que la vente est faite » — « au moment de l'encaissement ».
// Mesuré (lecture seule, sa base, 14 déc.) : Argent → Décembre écrivait « Ventes finalisées en décembre :
// 40 €, 1 vente » (la seule vente VENDUE en décembre et déjà finalisée) à côté de « Reçu en décembre :
// 889,70 € » (18 ventes VERSÉES en décembre) ; le bénéfice du héros portait sur cette seule vente.
// Ce que l'audit EXÉCUTE (données inventées, aucune donnée réelle) :
//   E1 `joursBenefice` (src/ventesJours.js) range une vente vendue en novembre, versée en décembre, dans
//      `versees` de DÉCEMBRE ; `jours` (jour de la vente) ne change pas.
//   E2 une finalisée SANS date de versement n'est dans aucun jour de `versees` (comptée dans `versesADater`).
//   E3 les autres sites : `tsVers` (eBay au versement, Vestiaire au versement, Vestiaire sans versement ⇒ à dater).
//   E4 le bilan du mois serveur (api/_lib/bilan-mois.js `beneficeDuMois`) lit `versees` ; sans `versees` ⇒ « pas su »,
//      jamais le jour de la vente.
//   E5 l'app : `beneficeDe` / `beneficeDuMoisPub` passent par `joursAuVersement` ; le graphique d'Argent lit `pubV`.
//   E6 la carte « Ventes finalisées » lit `versees`.
// Rouge sur le code d'avant (pas de `versees`, pas de `joursAuVersement`). `--mutation=jourvente` : `versees`
// rangée au jour de la vente ⇒ E1 rouge.
'use strict';
const fs = require('fs');
const path = require('path');
const R = path.resolve(__dirname, '..');
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let verts = 0, rouges = 0;
const dit = (ok, quoi, det = '') => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi + (det ? ' — ' + det : '')); } };
const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

(async () => {
  const url = (f) => 'file://' + path.join(R, f);
  let VJ = null, BM = null;
  if (MUT === 'jourvente') {
    const src = lire('src/ventesJours.js').replace('const kv = jourVers(versement(o));', 'const kv = versement(o) ? k : \'\';');
    const tmp = path.join(R, 'src', '.ventesJours-mutation.mjs');
    fs.writeFileSync(tmp, src);
    try { VJ = await import('file://' + tmp + '?m=' + Date.now()); } finally { fs.unlinkSync(tmp); }
  } else {
    try { VJ = await import(url('src/ventesJours.js')); } catch (e) { VJ = null; }
  }
  try { BM = await import(url('api/_lib/bilan-mois.js')); } catch (e) { BM = null; }
  let BR = null; try { BR = await import(url('api/_lib/benefice-regle.js')); } catch (_) { BR = null; }
  // La forme PUBLIÉE (un jour = un tableau dans l'ordre de BENEF_CHAMPS) ; le cumul minimal d'une vente (prix, achat).
  const vide = () => BR.beneficeVide();
  const ajouter = (c, eur, achat) => { const v = Math.round(eur * 100); c.n += 1; c.ca += v; if (achat != null) { c.nCout += 1; c.cout += Math.round(achat * 100); c.caCouvert += v; } return c; };
  const enTableau = (c) => BR.BENEF_CHAMPS.map((k) => c[k] || 0);
  const VERS = { 1: '2026-12-03T10:00:00Z', 2: '2026-12-10T10:00:00Z', 3: '' , 4: '2026-11-28T10:00:00Z' };
  const vinted = [
    { transaction_id: 1, date: '2026-11-20T10:00:00Z', st: 'completed', eur: 50, achat: 20 },   // vendue nov., versée déc.
    { transaction_id: 2, date: '2026-12-05T10:00:00Z', st: 'completed', eur: 40, achat: null }, // vendue déc., versée déc.
    { transaction_id: 3, date: '2026-11-25T10:00:00Z', st: 'completed', eur: 30, achat: 10 },   // finalisée, versement pas lu
    { transaction_id: 4, date: '2026-11-15T10:00:00Z', st: 'completed', eur: 25, achat: 5 },    // vendue et versée en nov.
    { transaction_id: 5, date: '2026-12-08T10:00:00Z', st: 'pending', eur: 70, achat: 30 },     // en cours
  ];
  const autres = [
    { id: 'ebay:A', plateforme: 'eBay', ts: Date.parse('2026-11-29T10:00:00Z'), tsVers: Date.parse('2026-12-02T12:00:00Z'), eur: 60, achat: 25, frais: 0 },
    { id: 'vestiaire:B', plateforme: 'Vestiaire', ts: Date.parse('2026-11-10T10:00:00Z'), tsVers: NaN, eur: 80, achat: 40, frais: 0 },
  ];
  const MAINT = Date.parse('2026-12-14T12:00:00Z');
  const pub = VJ && VJ.joursBenefice ? VJ.joursBenefice({ vinted, autres, autresEnCours: [], horsTotaux: () => false, statut: (o) => o.st, montant: (o) => o.eur,
    achat: (o) => o.achat, frais: () => 0, ajouter, vide, enTableau, compte: () => 'c', versement: (o) => VERS[o.transaction_id] || '', maintenant: MAINT }) : null;
  const somme = (m, ym) => Object.entries((m) || {}).filter(([k]) => k.startsWith(ym)).reduce((t, [, v]) => [t[0] + v[0], t[1] + v[1]], [0, 0]);
  const vDec = pub ? somme(pub.versees, '2026-12') : null, jDec = pub ? somme(pub.jours, '2026-12') : null, vNov = pub ? somme(pub.versees, '2026-11') : null;
  dit(!!(pub && pub.versees), 'E0 la publication porte `versees` (au jour du versement)');
  dit(!!vDec && vDec[0] === 3 && vDec[1] === 15000, 'E1 « finalisées en décembre » = les 3 ventes VERSÉES en décembre (50 + 40 + eBay 60 = 150 €), dont une vendue en novembre', JSON.stringify(vDec));
  dit(!!jDec && jDec[0] === 1 && jDec[1] === 4000, 'E1 `jours` (au jour de la vente) inchangé : décembre = 1 vente, 40 €', JSON.stringify(jDec));
  dit(!!vNov && vNov[0] === 1 && vNov[1] === 2500, 'E1 novembre (versement) : seulement la vente versée en novembre (25 €)', JSON.stringify(vNov));
  dit(!!pub && pub.versesADater === 2, 'E2/E3 finalisées sans date de versement (Vinted n°3, Vestiaire) : dans aucun jour, comptées à part (2)', pub ? String(pub.versesADater) : '');
  dit(!!pub && !Object.keys(pub.versees || {}).some((k) => k === '2026-11-25' || k === '2026-11-10'), 'E2 jamais rangée au jour de la vente faute de versement');
  dit(!!pub && pub.comptesVersees && pub.comptesVersees['2026-12'] && pub.comptesVersees['2026-12']['Vinted|c'] && pub.comptesVersees['2026-12']['Vinted|c'][0] === 2, 'E3 par compte, au versement aussi (Vinted|c : 2 en décembre)');
  // E4 — le bilan serveur
  if (BM && BM.beneficeDuMois && pub) {
    const fin = Date.parse('2026-12-31T23:00:00Z');
    const s = BM.beneficeDuMois({ ...pub, at: fin + 1 }, { ym: '2026-12', fin });
    dit(s.n === 3 && s.nCout === 2 && s.brut === 65, 'E4 bilan du mois (serveur) : décembre = les 3 ventes versées (2 prix connus, bénéfice 30 + 35 = 65 €)', JSON.stringify(s));
    const sans = BM.beneficeDuMois({ jours: pub.jours, at: fin + 1 }, { ym: '2026-12', fin });
    dit(sans.etat === 'pas-su', 'E4 publication sans `versees` ⇒ « pas su », jamais le jour de la vente', JSON.stringify(sans));
  } else dit(false, 'E4 api/_lib/bilan-mois.js se charge');
  // E5/E6 — l'app (lecture du source, commentaires retirés)
  const app = sansCom(lire('src/App.jsx'));
  dit(/const joursAuVersement = \(pub\) =>[\s\S]{0,120}pub\.versees/.test(app), 'E5 `joursAuVersement` lit `versees`');
  dit(/const beneficeDuMoisPub = \([^)]*\) => \{\s*const pub = joursAuVersement\(pubBrut\)/.test(app) && /const beneficeDe = \([^)]*\) => \{ const pub = joursAuVersement\(pubBrut\)/.test(app), 'E5 le bénéfice d’une période (`beneficeDe`, `beneficeDuMoisPub`) est au jour du versement');
  const compta = sansCom(lire('src/ecrans/Compta.jsx'));
  dit(/const pubV = joursAuVersement\(pubG\)/.test(compta) && /serieJours\(pubV\.jours/.test(compta) && !/serieJours\(pubG\.jours/.test(compta), 'E5 Argent : les barres « Ventes finalisées en {mois} » au jour du versement');
  const carte = sansCom(lire('src/design/carteChiffres.js'));
  dit(/if \(id === 'finalisees'\) \{\s*if \(!pub\.versees/.test(carte) && /beneficeDesJours\(pub\.versees/.test(carte), 'E6 la case « Ventes finalisées » compte au versement');
  const vent = sansCom(lire('src/ecrans/Comptabilite.jsx'));
  dit(/versement: versements && typeof versements === 'object' \?/.test(vent) && /if \(versements === undefined\) return;/.test(vent), 'E7 Ventes publie `versees` avec LA carte des dates de versement (en lecture ⇒ rien publié)');
  console.log(`${rouges ? '❌' : '✅'} argent-recu-encaissement : ${verts} vert(s), ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})();
