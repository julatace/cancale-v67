#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// UN PLURIEL S'ACCORDE À SON NOMBRE — node scripts/audit-pluriels-croises.cjs
// ═══════════════════════════════════════════════════════════════════════════
// (20 nov., chasse-bugs-2) `tr()` choisit la forme (« one » / « other ») sur `{n}` SEUL (src/i18n/index.js). Une clé
// qui porte un AUTRE nombre suivi d'un mot qui change entre ses formes l'accorde au mauvais nombre : mesuré sur
// Aujourd'hui, « 2 colis · 1 points » (`v2.retirer.resume`, `{p} point(s)` réglé par `{n}`). Règle : dans une clé
// à pluriels, seul le mot qui suit `{n}` peut changer d'une forme à l'autre après un nombre ; un autre nombre a
// sa propre clé. Lit les cinq langues.
'use strict';
// Vérifiées à la main (20 nov.) : l'appelant passe `n` ÉGAL à l'autre nombre, ou l'autre champ n'est pas un nombre.
const VERIFIEES = new Set([
  'v2.obj.detail',        // src/natif/ecrans/Aujourdhui.jsx : { j: o.jours, n: o.jours }
  'v2.st.jours',          // { n: mediane, j: nombre(mediane) }
  'fd.etat.enVenteDepuis', // src/ficheProduit.js : { j: j.n, n: j.n }
  'etag.descendus', 'etag.descendusCrans',   // {liste} : des N°, le verbe s'accorde à leur nombre {n}
  // (intégration 21 nov., journee-stats) vérifiées à la main : { n: x.n, k: nombre(x.n) } (StatsTransporteurs.jsx:80),
  // { n: Se.jours, j: nombre(Se.jours) } (StatsPilotage.jsx:63) — `n` est le MÊME nombre, écrit groupé.
  'v2.pt.nColis', 'v2.ps.jours',
  // (11 déc., intégration train B) {plus} n'est pas un nombre : « + » quand le compte est « au moins » (src/ebay/conseils.js:59,
  // { n: of.n, plus: of.auMoins ? '+' : '' }) — le mot s'accorde bien à {n}.
  'econ.offres', 'econ.j.offres',
  // (12 déc., argent-ecrans) vérifiée à la main : { n: nAuPlus, v: nombre(nAuPlus) } (src/natif/ecrans/StatsApercu.jsx:117) — `n` est le MÊME nombre.
  'sg.benef.auPlus',
  // (14 déc., intégration fix-reglages) vérifiée à la main : « {n} sur {total} activée(s) » (src/ecrans/Reglages.jsx, { n, total }) — le
  // participe s'accorde aux {n} activées (« 1 sur 5 activée », « 2 sur 5 activées »), pas au {total}.
  'l13.np.nSur',
  // (31 déc., réunion) vérifiées à la main : « {n} sur {total} faite(s) » s'accorde aux {n} faites (src/ebay/AutomatismesEbay.jsx) ;
  // « {n} {site} sale(s) » : {site} est un NOM (« eBay »), pas un nombre (src/ecrans/Comptabilite.jsx).
  'eauto.masse.fait', 'crv2.recap.ventesSite',
  // (16 déc., stats-achats) vérifiée à la main : { n: r.n, x: nombre(r.n, { maximumFractionDigits: 1 }) } (src/natif/ecrans/StatsAchats.jsx,
  // le rythme) — `x` est le MÊME nombre, écrit avec sa décimale (« 0,4 achat », « 2,8 achats »).
  'sa.nAchatsDec',
  // (29 déc., revue automatisations) vérifiées à la main : `nb` est le MÊME nombre que `n`, écrit dans la langue —
  // { n: prevues, nb: nombre(prevues) } (src/automatisations/FeuilleGuide.jsx), { n: reste, nb: nombre(reste) } (src/automatisations/
  // ReglagesReponses.jsx) .
  'ac.f.baisse.auMoins', 'rac.mem.autres',
  // (21 déc., argent-stats) vérifiées à la main : { n: X, v: nombre(X) } partout (src/natif/ecrans/StatsApercu.jsx : bulles et parts des
  // achats, « N sans prix », « N sans pays », la période des Montants « 12 dernières semaines ») — `v` est le MÊME nombre, écrit groupé.
  'st2.achatsN', 'st2.achats.noteSans', 'st2.sansPays', 'st2.periode.mois', 'st2.periode.semaine', 'st2.periode.jour',
  // (17 déc., train #2226 — automatismes-clairs × traductions) vérifiées à la main : chaque appel passe { n: Number(x) || 0, nb: nombre(x) }
  // (src/automatisations/EcranAutomatismes.jsx:157-159, FeuilleGuide.jsx:20, 38, 40, 78, 82) — `nb` est le MÊME nombre, écrit à la locale.
  'ac.e.mini', 'ac.e.plancher', 'ac.e.refus', 'ac.f.baisse.prevues', 'ac.f.baisse.maintenant', 'ac.f.offres.acceptent', 'ac.f.refus.n',
  'ac.f.effet.mini', 'ac.f.effet.plancher', 'ac.f.effet.refus', 'ac.f.effet.liste',
  // (22 déc., train ext 11 — automatismes-perso) vérifiée à la main : les deux appels passent { n: x, nb: nombre(x) } du MÊME x
  // (src/automatisations/ReglagesRegle.jsx:46 et :60).
  'acr.partira.autres',
  // (24 déc., train 7) vérifiée à la main : « {n} sur {total} programmée(s) » (src/ecrans/Ebay.jsx, { n, total }) — le participe
  // s'accorde aux {n} programmées, comme l13.np.nSur.
  'ebl.prog.bilan',
  // (29 déc., v18 — graphiques et Déclarer) vérifiées à la main : { n: X, v: nombre(X) } du MÊME X (src/natif/ecrans/DeclarerGuide.jsx:104
  // et :120, src/ecrans/Compta.jsx:5050 avec nombreLoc) — `v` est le MÊME nombre, écrit groupé à la locale.
  'dg.t.nAchats', 'dg.t.enLecture', 'dg.e1.enLecture',
]);
const VERIFIEES_PREFIXE = /^nc\.lib\./;   // {site} : un nom de site (« Vinted sale(s) »), pas un nombre
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const D = path.join(R, 'src', 'i18n', 'langues');
let rouges = [];
for (const l of fs.readdirSync(D)) {
  const dir = path.join(D, l); if (!fs.statSync(dir).isDirectory()) continue;
  for (const f of fs.readdirSync(dir).filter((x) => /\.js$/.test(x))) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    // Les entrées à pluriels : "cle": { "one": "…", "other": "…" }
    for (const m of src.matchAll(/"([^"]+)":\s*\{((?:\s*"(?:zero|one|two|few|many|other)":\s*"(?:[^"\\]|\\.)*",?)+)\s*\}/g)) {
      const formes = {}; for (const x of m[2].matchAll(/"(zero|one|two|few|many|other)":\s*"((?:[^"\\]|\\.)*)"/g)) formes[x[1]] = x[2];
      if (!formes.one || !formes.other) continue;
      const apres = (t) => { const o = {}; for (const x of t.matchAll(/\{(\w+)\}\s*([^\s{}·,.;:!?()]+)/g)) if (!(x[1] in o)) o[x[1]] = x[2]; return o; };
      const a = apres(formes.one), b = apres(formes.other);
      for (const k of Object.keys(b)) if (k !== 'n' && a[k] != null && a[k] !== b[k] && !VERIFIEES.has(m[1]) && !VERIFIEES_PREFIXE.test(m[1])) rouges.push(`${l}/${f} ${m[1]} : « {${k}} ${a[k]} » / « {${k}} ${b[k]} » réglé par {n}`);
    }
  }
}
// Seconde règle, ciblée : les lignes d'état d'une fiche et la prévision (le nombre de jours peut valoir 0 ou 1).
const CIBLEES = ['fd.etat.enVenteSitesDepuis', 'fd.etat.enVenteSansPrixDepuis', 'fd.etat.enVenteSansPrixSitesDepuis', 'v2.st.prev.jours'];
for (const l of fs.readdirSync(D)) {
  const dir = path.join(D, l); if (!fs.statSync(dir).isDirectory()) continue;
  const tout = fs.readdirSync(dir).filter((x) => /\.js$/.test(x)).map((x) => fs.readFileSync(path.join(dir, x), 'utf8')).join('\n');
  for (const k of CIBLEES) { const m = new RegExp('"' + k.replace(/\./g, '\\.') + '":\\s*"').exec(tout); if (m) rouges.push(`${l} ${k} : une chaîne sans pluriel pour un nombre de jours qui peut valoir 1`); }
}
// Troisième règle (12 déc., lot messages) : les favoris comptés dans Messages → Favoris. Mesuré : « Envoyer à 1 favoris ? »
// (la confirmation d'un envoi à une seule personne), « 1 messages » (ses modèles), « 0 sur 1 favoris », « 0/1 envoyés ».
// Chaque clé a ses formes, et l'appelant règle la forme sur le nombre QUI PORTE LE MOT (le total) : `n` = ce total.
const CIBLEES_FAVORIS = ['fp.compteur', 'fp.confirmer.envoyer', 'fp.confirmer.relancer', 'fp.tt.favorisSur', 'fpm.compteur'];
for (const l of fs.readdirSync(D)) {
  const dir = path.join(D, l); if (!fs.statSync(dir).isDirectory()) continue;
  const tout = fs.readdirSync(dir).filter((x) => /\.js$/.test(x)).map((x) => fs.readFileSync(path.join(dir, x), 'utf8')).join('\n');
  for (const k of CIBLEES_FAVORIS) { if (new RegExp('"' + k.replace(/\./g, '\\.') + '":\\s*"').test(tout)) rouges.push(`${l} ${k} : une chaîne sans pluriel pour un nombre de favoris ou de messages qui peut valoir 1`); }
}
{
  const lireSrc = (f) => fs.readFileSync(path.join(R, f), 'utf8');
  const pf = lireSrc('src/favorisPilote/PiloteFavoris.jsx'), tb = lireSrc('src/favorisPilote/FavorisTableau.jsx');
  const appels = [...pf.matchAll(/tr\('fp\.compteur',\s*\{([^}]*)\}/g)].map((m) => m[1]);
  if (!appels.length || appels.some((a) => !/\bn:\s*p\.total\b/.test(a))) rouges.push(`PiloteFavoris.jsx fp.compteur : la forme doit suivre le TOTAL (n: p.total) — ${JSON.stringify(appels)}`);
  const sur = /tr\('fp\.tt\.favorisSur',\s*\{([^}]*)\}/.exec(tb);
  if (!sur || !/\bn:\s*total\b/.test(sur[1])) rouges.push(`FavorisTableau.jsx fp.tt.favorisSur : la forme doit suivre le TOTAL (n: total) — ${sur ? sur[1] : 'appel introuvable'}`);
}
for (const r of rouges) console.log('❌ ' + r);
console.log(rouges.length ? `❌ audit-pluriels-croises : ${rouges.length} clé(s) accordent un nombre au pluriel d'un autre` : '✅ audit-pluriels-croises : chaque nombre a son pluriel');
process.exit(rouges.length ? 1 : 0);
