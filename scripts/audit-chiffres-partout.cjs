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
    ok('2 · l’onglet publie, la bande lit', /publierPartageAchats\(\{ route: nRouteP, arrives: nArrivesP \}\)/.test(v3a) && /<PartageDesOnglets>\{\(partage\) => <CarteStatsApp page="achats"/.test(cb) && /enroute: partage\('route', \{/.test(cb) && /recus: partage\('arrives', \{/.test(cb) && /const p = usePartageAchats\(\);/.test(cb));
    ok('3 · Aujourd’hui retire les annonces vendues par e-mail', /for\(const id of venduesParMail\(\{ ventes:mailsEL, annonces:annEL,[^\n]*\)\.keys\(\)\) soldIds\.add\(id\)/.test(app));
    const m = /const aucune = (\(id, x\) => .*);/.exec(g), f = m && new Function('passu', 'mC', 'nV', 'return ' + m[1])(() => ({ etat: 'passu' }), (c) => c + ' c', (n) => n + ' vente');
    ok('4 · lu, sans vente sur la période ⇒ 0 ; partiel ou jamais rien vendu ⇒ « — »', !!f && f('cumul', { V: [1] }).val === '0 c' && f('cumul', { V: [1], partiel: true }).val === undefined && f('cumul', { V: [] }).val === undefined && /if \(!C\.total\.n\) return aucune\('cumul', x\)/.test(g));
    const an = lire('src/natif/ecrans/Annonces.jsx'), M = await imp('src/articles/modele.js'), mm = /const nARelire = React\.useMemo\((\(\) => \([\s\S]*?\)), \[articles, liste,/.exec(an);
    const compte = (articles, liste = [], site = 'tous') => mm && new Function('filtre', 'recherche', 'articles', 'liste', 'ETATS_FILTRE', 'return (' + mm[1] + ')()')({ etat: 'enligne', site }, '', articles, liste, M.ETATS_FILTRE), ar = (...L) => ({ annonces: L.map(([site, etat]) => ({ site, etat })) });
    ok('5 · 2 à confirmer (celle en ligne ailleurs n’y est pas) ; une liste montrée ⇒ 0', compte([ar(['vinted', 'aconfirmer']), ar(['vinted', 'aconfirmer']), ar(['vinted', 'aconfirmer'], ['ebay', 'enligne']), ar(['vinted', 'brouillon'])]) === 2 && compte([ar(['vinted', 'aconfirmer'])], [1]) === 0);
    ok('5 · le téléphone et l’ordinateur le disent avant « Aucune annonce »', (an.match(/: videARelire && !videAction \? videARelire/g) || []).length === 2 && /k === 0 && nARelire \? '—'/.test(an));
  } catch (e) { ok('le contrôle s’exécute', false, String(e && e.stack).slice(0, 300)); }
  return res;
}
(async () => {
  let ko = 0;
  for (const [n, c, v] of await controles(DEPOT)) { if (!c) ko++; console.log(c ? 'OK   ' : 'ROUGE', n, c ? '' : '— ' + v); }
  if (process.argv.includes('--mutation')) for (const [f, a, b] of [['src/natif/ecrans/Annonces.jsx', "x.etat === 'aconfirmer') && !L.some", "x.etat === 'aconfirmer') && !!L.some"], ['src/design/carteChiffres.js', "(L.online > 0 || !doute(''))", 'true'], ['src/ecrans/Comptabilite.jsx', "enroute: partage('route', {", 'enroute: (() => ({}))({'], ['src/App.jsx', 'soldIds.add(id); } }catch', 'void id; } }catch'], ['src/graphes/Graphes.jsx', "return aucune('cumul', x)", "return passu('cumul', x)"]]) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'chiffres-')); for (const x of ['src', 'api']) fs.cpSync(path.join(DEPOT, x), path.join(d, x), { recursive: true }); fs.copyFileSync(path.join(DEPOT, 'package.json'), path.join(d, 'package.json')); fs.symlinkSync(path.join(DEPOT, 'node_modules'), path.join(d, 'node_modules'));
    const s = fs.readFileSync(path.join(d, f), 'utf8'), vu = s.includes(a); fs.writeFileSync(path.join(d, f), s.replace(a, b));
    const r = vu && (await controles(d)).some((x) => !x[1]); if (!r) ko++; console.log(r ? 'OK   ' : 'ROUGE', 'mutation', a.slice(0, 50)); fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(ko ? `${ko} rouge(s)` : 'tout est vert'); process.exit(ko ? 1 : 0);
})();
