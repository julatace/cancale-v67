// ════════════════════════════════════════════════════════════════════════════
// AUDIT — « PARTAGER MON MOIS » (17 déc., choix de Julien)
// Exécute la VRAIE règle (src/partageMois.js) sur une vue d'Argent INVENTÉE, dans la FORME que bâtit src/ecrans/Compta.jsx
// (`ArgentMoisV2` : { mode, cle, periode, heros, vendu, R: { ca, n, nCout, parSite }, graphe: { points } }) :
//   M1 les nombres viennent de leur propriétaire : vendu = `V.vendu`, sinon `V.R.ca` ; ventes = `V.vendu.n`, sinon `V.R.n` ;
//      bénéfice = `V.heros.valeur` (jamais recalculé) ; « pas su » ⇒ null (jamais 0) ;
//   M2 la couverture du bénéfice : les prix connus (`nCout`/`n`) DESSOUS, seulement quand il en manque ; jamais « ≥ » ni « au moins » ;
//   M3 « Pourcentages » : AUCUN montant dans les nombres de l'image (vendu, bénéfice, sites) ;
//   M4 les parts : seulement si CHAQUE site est lu (un total incomplet ⇒ aucune part), dans l'ordre FIXE des sites, somme = 100 % ;
//   M5 aucune donnée personnelle : seules des clés de nombres sortent (aucun titre, pseudo, acheteur, compte) ;
//   M6 la courbe : les jours passés seulement ; aucun jour ⇒ aucune courbe.
//   B  branchement : la feuille et l'image chargées À LA DEMANDE ; l'image n'a ni fetch ni clé ; partage puis téléchargement.
// `--prouve` : chaque mutation de la règle doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = process.env.PM_RACINE || path.join(__dirname, '..');
const SRC = path.join(R, 'src', 'partageMois.js');

const MUTATIONS = {
  vendu_recalcule: (s) => s.replace("const venduEur = VD ? num(VD.valeur) : R ? num(R.ca) : null;", "const venduEur = R ? num(R.ca) : VD ? num(VD.valeur) : null;"),
  benef_zero: (s) => s.replace("const benefEur = H ? num(H.valeur) : null;", "const benefEur = H ? (num(H.valeur) || 0) : null;"),
  couverture_toujours: (s) => s.replace("connus: connus && connus.k < connus.n ? connus : null", "connus: connus"),
  pourcents_fuite: (s) => s.replace("vendu: { c: pourcents ? null : c(venduEur)", "vendu: { c: c(venduEur)"),
  sites_fuite: (s) => s.replace("return { site, part: Number(x.ca) / total, c: pourcents ? null : c(Number(x.ca)), n: num(x.n) };", "return { site, part: Number(x.ca) / total, c: c(Number(x.ca)), n: num(x.n) };"),
  parts_incompletes: (s) => s.replace("const tous = L.length > 0 && L.every((x) => num(x.ca) != null);", "const tous = L.length > 0;"),
  ordre_rang: (s) => s.replace(".sort((a, b) => (ORDRE.indexOf(a.site) + 1 || 9) - (ORDRE.indexOf(b.site) + 1 || 9))", ".sort((a, b) => b.part - a.part)"),
  jour_futur: (s) => s.replace("p.futur ? null : ", ""),
  fuite_titres: (s) => s.replace("benefice, sites, jours:", "benefice, sites, titres: (V.R && V.R.titres) || [], jours:"),
};
async function charger(src) {
  const f = path.join(path.dirname(SRC), `.pm-audit-${process.pid}-${Math.random().toString(36).slice(2)}.js`);
  fs.writeFileSync(f, src);
  try { return await import(pathToFileURL(f).href); } finally { try { fs.unlinkSync(f); } catch (_) {} }
}
const jours = (vals, aujIdx) => vals.map((c, i) => ({ cle: '2026-12-' + String(i + 1).padStart(2, '0'), j: i + 1, c, n: c ? 1 : 0, futur: i > aujIdx, courant: i === aujIdx }));
const vue = (o = {}) => ({ mode: 'mois', cle: '2026-12', periode: 'décembre', heros: { valeur: 412.5, marge: 0.31, manque: 3, notion: 'net' },
  vendu: { valeur: 1830, n: 14, partiel: false, couverture: '' },
  R: { ca: 1500, n: 11, nCout: 8, parSite: [{ site: 'eBay', ca: 300, n: 2 }, { site: 'Vinted', ca: 1000, n: 8 }, { site: 'Leboncoin', ca: 200, n: 1 }], titres: ['Nike Air Max 1 de jean.dupont'] },
  graphe: { points: jours([0, 12000, 0, 30000, 5000, 0, 9000, 99999], 6), total: 1500, n: 11 }, ...o });

async function audit(src, bavard) {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (bavard) console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : '')); };
  let M; try { M = await charger(src); } catch (e) { dit(false, 'la règle se charge', e.message); return ko || 1; }
  const D = M.donneesPartage(vue(), 'montants');
  dit(D.vendu.c === 183000 && D.n === 14, 'M1 vendu et ventes = `V.vendu` (le vendu du mois, sa règle), jamais refait', [D.vendu.c, D.n]);
  const Dp = M.donneesPartage(vue({ vendu: null }), 'montants');
  dit(Dp.vendu.c === 150000 && Dp.n === 11, 'M1 un mois passé (pas de `V.vendu`) : les ventes finalisées du mois (`V.R`)', [Dp.vendu.c, Dp.n]);
  dit(D.benefice && D.benefice.c === 41250 && D.benefice.marge === 0.31, 'M1 bénéfice = `V.heros` (sa valeur, sa marge)', D.benefice);
  const Dn = M.donneesPartage(vue({ heros: { valeur: null, manque: 11, notion: 'net' } }), 'montants');
  dit(Dn.benefice === null, 'M1 bénéfice pas su ⇒ null (jamais 0)', Dn.benefice);
  dit(M.donneesPartage(undefined) === undefined && M.donneesPartage(vue({ vendu: null, R: null })) === null, 'M1 trois états : en lecture · pas su · valeur');
  dit(D.benefice.connus && D.benefice.connus.k === 8 && D.benefice.connus.n === 11, 'M2 il manque des prix ⇒ « prix d’achat connus 8/11 » sous le bénéfice', D.benefice.connus);
  const Dc = M.donneesPartage(vue({ R: { ...vue().R, nCout: 11 } }), 'montants');
  dit(Dc.benefice.connus === null, 'M2 tous les prix connus ⇒ aucune couverture écrite', Dc.benefice.connus);
  const P = M.donneesPartage(vue(), 'pourcents');
  dit(P.mode === 'pourcents' && P.vendu.c === null && P.benefice.c === null && P.sites.every((s) => s.c === null) && P.benefice.marge === 0.31,
    'M3 « Pourcentages » : aucun montant (vendu, bénéfice, sites) ; la marge et les parts restent', P);
  dit(D.sites.map((s) => s.site).join(',') === 'vinted,leboncoin,ebay' && Math.abs(D.sites.reduce((t, s) => t + s.part, 0) - 1) < 1e-9 && D.sites[0].c === 100000,
    'M4 les parts dans l’ordre FIXE des sites (Vinted, Leboncoin, eBay), somme 100 %', D.sites);
  const Di = M.donneesPartage(vue({ R: { ...vue().R, parSite: [{ site: 'Vinted', ca: 1000, n: 8 }, { site: 'eBay', ca: null, n: 2 }] } }), 'montants');
  dit(Di.sites.length === 0, 'M4 un site pas lu ⇒ aucune part (jamais une part sur un total incomplet)', Di.sites);
  const cles = JSON.stringify(D);
  dit(!/dupont|Nike|titre|pseudo|acheteur|compte/i.test(cles) && Object.keys(D).sort().join(',') === 'benefice,cle,jours,mode,n,periode,sites,surRecu,vendu', 'M5 aucune donnée personnelle : des nombres seulement', Object.keys(D));
  dit(D.jours.length === 8 && D.jours[7] === null && D.jours[3] === 30000, 'M6 la courbe : les jours passés seulement (un jour à venir n’a pas de barre)', D.jours);
  const Dr = M.donneesPartage(vue({ vendu: { ...vue().vendu, valeur: 141 }, R: { ...vue().R, ca: 1284 } }), 'montants'), De = M.donneesPartage(vue({ vendu: { ...vue().vendu, valeur: 1284 }, R: { ...vue().R, ca: 1284 } }), 'montants');
  dit(Dr.surRecu === true && De.surRecu === false, 'M7 (1er janv. 2027) 141 € vendus, 1 284 € reçus : l’image dit que bénéfice et sites portent sur l’argent REÇU ; mêmes montants ⇒ rien à dire', [Dr.surRecu, De.surRecu]);
  dit(M.donneesPartage(vue({ graphe: { points: jours([0, 0, 0], 2) } })).jours.length === 0, 'M6 aucun jour vendu ⇒ aucune courbe');
  return ko;
}
function branchement(bavard) {
  let ko = 0;
  const dit = (c, m) => { if (!c) ko++; if (bavard) console.log((c ? '✅ ' : '❌ ') + m); };
  const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8').replace(/\/\/[^\n]*/g, ''); } catch (_) { return ''; } };
  const I = lire('src/natif/partageMoisImage.js'), F = lire('src/natif/ecrans/PartagerMois.jsx'), A = lire('src/natif/ecrans/ArgentV4.jsx');
  dit(I && !/fetch\(|XMLHttpRequest|apiKey|Authorization|supabase/i.test(I), 'B1 l’image se dessine dans le navigateur : aucune requête, aucune clé');
  dit(/navigator\.share/.test(I) && /navigator\.canShare/.test(I) && /a\.download = nom/.test(I), 'B2 partage du fichier (Web Share API), sinon téléchargement');
  dit(/donneesPartage\(V, mode\)/.test(F) && !/fetch\(|withOwner|modifier/.test(F), 'B3 la feuille ne lit que la vue d’Argent (aucune autre source)');
  dit(/lazySur\(\(\) => import\('\.\/PartagerMois\.jsx'\)/.test(A), 'B4 la feuille et l’image sont chargées À LA DEMANDE (budget-vitesse)');
  return ko;
}
(async () => {
  const src = fs.readFileSync(SRC, 'utf8');
  if (process.argv.includes('--prouve')) {
    let tenues = 0;
    for (const [nom, m] of Object.entries(MUTATIONS)) {
      const mut = m(src);
      if (mut === src) { console.log('❌ mutation ' + nom + ' : ne s’applique pas'); process.exitCode = 1; continue; }
      let k; try { k = await audit(mut, false); } catch (e) { k = 1; }
      if (k > 0) { tenues++; console.log('✅ mutation ' + nom + ' ⇒ rouge (' + k + ')'); } else { console.log('❌ mutation ' + nom + ' ⇒ resté VERT'); process.exitCode = 1; }
    }
    console.log(`\n${tenues}/${Object.keys(MUTATIONS).length} mutations rougissent`);
    return;
  }
  const k = (await audit(src, true)) + branchement(true);
  console.log(k ? `\n❌ ${k} contrôle(s) rouge(s)` : '\n✅ audit-partage-mois : tout est vert');
  process.exitCode = k ? 1 : 0;
})();
