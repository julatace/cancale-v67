#!/usr/bin/env node
// AUDIT · LE MÊME CHIFFRE PARTOUT (27 déc. 2026, dernier passage avant l'ouverture). Données INVENTÉES, VRAIES fonctions du dépôt.
//   1  « En ligne » : toutes les annonces « à confirmer » ⇒ « — », jamais 0 ; un vrai 0 reste 0.
//   2  Achats : la bande de chiffres lit le partage des onglets (« En livraison », « Arrivés »).
//   3  Aujourd'hui applique `venduesParMail` au nombre « En ligne », comme Annonces et Stock.
//   4  Argent : une période lue sans vente dit « 0,00 € », pas un grand « — ».
//   5  Annonces : tout « à confirmer » ⇒ l'écran le dit, jamais « En ligne 0 · Aucune annonce en ligne ».
//   node scripts/audit-chiffres-partout.cjs [--mutation]
'use strict';
process.env.TZ = 'Europe/Paris';
const fs = require('fs'), path = require('path'), os = require('os'), { pathToFileURL } = require('url');
const DEPOT = path.join(__dirname, '..');
async function controles(R) {
  const res = [], ok = (n, c, v) => res.push([n, !!c, v]);
  const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8'), imp = (f) => import(pathToFileURL(path.join(R, f)).href);
  try {
    const C = await imp('src/design/carteChiffres.js');
    const ann = { _acc: { vinted_user_id: '7' } }, val = (live, compte) => C.valeurChiffre('enligne', { s: 'toutes' }, { live }, { site: 'toutes', compte: compte ? { uid: compte } : null }, {}, Date.now());
    const v1 = val({ online: 0, annAConfirmer: [ann], annEnLigne: { 7: 0 }, sitesRelies: {} }), v2 = val({ online: 0, annAConfirmer: [], annEnLigne: { 7: 0 }, sitesRelies: {} }), v3 = val({ online: 12, annAConfirmer: [ann], annEnLigne: { 7: 0, 8: 12 }, sitesRelies: {} });
    ok('1 · tout est à confirmer ⇒ « — »', v1.valeur === null, v1.valeur);
    ok('1 · rien en ligne, prouvé ⇒ 0', v2.valeur === 0, v2.valeur);
    ok('1 · 12 en ligne ailleurs ⇒ 12 ; le compte pas relu ⇒ « — »', v3.valeur === 12 && val({ online: 12, annAConfirmer: [ann], annEnLigne: { 7: 0 } }, '7').valeur === null, v3.valeur);
    const app = lire('src/App.jsx'), cb = lire('src/ecrans/Comptabilite.jsx'), v3a = lire('src/natif/ecrans/AchatsV3.jsx'), g = lire('src/graphes/Graphes.jsx');
    ok('2 · l’onglet publie, la bande lit', /publierPartageAchats\(\{ route: nRouteP, arrives: nArrivesP, retirer: nRetirerP \}\)/.test(v3a) && /pOnglets\.retirer != null \? \{ retirer: \{/.test(cb) && /<PartageDesOnglets>\{\(partage, pOnglets\) => <CarteStatsApp page="achats"/.test(cb) && /enroute: partage\('route', \{/.test(cb) && /recus: partage\('arrives', \{/.test(cb) && /const p = usePartageAchats\(\);/.test(cb));
    ok('3 · Aujourd’hui retire les annonces vendues par e-mail', /for\(const id of venduesParMail\(\{ ventes:mailsEL, annonces:annEL,[^\n]*\)\.keys\(\)\) soldIds\.add\(id\)/.test(app));
    const m = /const aucune = (\(id, x\) => .*);/.exec(g), f = m && new Function('passu', 'mC', 'nV', 'tr', 'return ' + m[1])(() => ({ etat: 'passu' }), (c) => c + ' c', (n) => n + ' vente', (k) => k);
    ok('4 · lu, sans vente sur la période ⇒ 0 ; partiel ou jamais rien vendu ⇒ « — »', !!f && f('cumul', { V: [1] }).val === '0 c' && f('cumul', { V: [1], partiel: true }).val === undefined && f('cumul', { V: [] }).val === undefined && /if \(!C\.total\.n\) return aucune\('cumul', x\)/.test(g));
    const an = lire('src/natif/ecrans/Annonces.jsx'), M = await imp('src/articles/modele.js'), ar = (...L) => ({ annonces: L.map(([site, etat]) => ({ site, etat, pseudo: '' })) });
    const n = M.compterArticles([ar(['vinted', 'aconfirmer']), ar(['vinted', 'aconfirmer']), ar(['vinted', 'aconfirmer'], ['ebay', 'enligne']), ar(['vinted', 'brouillon'])]);
    ok('5 · 2 à confirmer en tout (celle en ligne ailleurs n’y est pas), 3 sur Vinted, 0 sur eBay', n.tous.aconfirmer === 2 && n.vinted.aconfirmer === 3 && n.ebay.aconfirmer === 0 && n.tous.enligne === 1, JSON.stringify(n.tous));
    ok('5 · le téléphone et l’ordinateur le disent avant « Aucune annonce »', (an.match(/: videARelire && !videAction \? videARelire/g) || []).length === 2 && /k === 0 && nARelire \? '—'/.test(an) && /comptes\[filtre\.site\]\.aconfirmer\) \|\| 0;/.test(an));
    ok('6 · « Ton compte est pro » (→ Factures) : seulement si l’offre ouvre Argent', (app.match(/\{facturesIci && nuagePret/g) || []).length === 2 && /const facturesIci = calculsCoque === true && porteEcranApp\(porteeCoque, 'compta'\) !== 'ferme'/.test(app));
    const rc = /const retourDuCompte = (\(\{ tx = ''[\s\S]*?\n  \});/.exec(cb), fait = (comptes) => rc && new Function('choixAchatsSC', 'achatsParTxR', 'compteAchatVu', 'accounts', 'accNameOf', 'return ' + rc[1])({ comptes }, new Map([['1', { _acc: { vinted_user_id: '7' } }]]), (o) => comptes.includes(String(o._acc.vinted_user_id)), [{ vinted_user_id: '7', login: 'a' }, { vinted_user_id: '8', login: 'b' }], (x) => x.login);
    ok('7 · Retours suit le compte : son achat, son nom ; pas su ⇒ hors d’un compte choisi, là sous « Tous »', !!rc && fait(['7'])({ tx: '1' }) && !fait(['8'])({ tx: '1' }) && fait(['8'])({ nom: 'b' }) && !fait(['8'])({}) && fait([])({}));
    ok('7 · le nombre de l’onglet et les cartes passent par la même règle', /litigesDuCompte\(lu\)/.test(cb) && /cartes: v \? cartesDuCompte\(retoursAchatVus\.cartes\) : \[\], perimes: v \? cartesDuCompte\(/.test(cb) && (/retours: retoursTous\.length/.test(fs.readFileSync(path.join(__dirname, '..', 'src/natif/ecrans/AchatsV3.jsx'), 'utf8')) || (/const retoursR = partagerRetours\(retoursTous\)/.test(fs.readFileSync(path.join(__dirname, '..', 'src/natif/ecrans/AchatsV3.jsx'), 'utf8')) && /retours: retoursR\.ouverts\.length/.test(fs.readFileSync(path.join(__dirname, '..', 'src/natif/ecrans/AchatsV3.jsx'), 'utf8'))))   /* (30 déc.) le remboursé part dans Annulé : l'onglet compte les litiges OUVERTS de la même liste */ && /<RetoursAchatBloc r=\{retoursAchatVus\} filtrer=\{cartesDuCompte\}/.test(cb));
  } catch (e) { ok('le contrôle s’exécute', false, String(e && e.stack).slice(0, 300)); }
  return res;
}
(async () => {
  let ko = 0;
  for (const [n, c, v] of await controles(DEPOT)) { if (!c) ko++; console.log(c ? 'OK   ' : 'ROUGE', n, c ? '' : '— ' + v); }
  if (process.argv.includes('--mutation')) for (const [f, a, b] of [['src/articles/modele.js', "x.etat === 'aconfirmer') && !L.some", "x.etat === 'aconfirmer') && !!L.some"], ['src/design/carteChiffres.js', "(L.online > 0 || !doute(''))", 'true'], ['src/ecrans/Comptabilite.jsx', "enroute: partage('route', {", 'enroute: (() => ({}))({'], ['src/App.jsx', 'soldIds.add(id); } }catch', 'void id; } }catch'], ['src/graphes/Graphes.jsx', "return aucune('cumul', x)", "return passu('cumul', x)"]]) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'chiffres-')); for (const x of ['src', 'api']) fs.cpSync(path.join(DEPOT, x), path.join(d, x), { recursive: true }); fs.copyFileSync(path.join(DEPOT, 'package.json'), path.join(d, 'package.json')); fs.symlinkSync(path.join(DEPOT, 'node_modules'), path.join(d, 'node_modules'));
    const s = fs.readFileSync(path.join(d, f), 'utf8'), vu = s.includes(a); fs.writeFileSync(path.join(d, f), s.replace(a, b));
    const r = vu && (await controles(d)).some((x) => !x[1]); if (!r) ko++; console.log(r ? 'OK   ' : 'ROUGE', 'mutation', a.slice(0, 50)); fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(ko ? `${ko} rouge(s)` : 'tout est vert'); process.exit(ko ? 1 : 0);
})();
