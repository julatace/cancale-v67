// ════════════════════════════════════════════════════════════════════════════
//  AUDIT · ARGENT, LES GRAPHIQUES ET LE BÉNÉFICE EN TÊTE (10 déc. 2026 après-midi, lot argent-benefice)
//    node scripts/audit-argent-graphiques.cjs            · les règles (exécutées) et les sources d'Argent
//    node scripts/audit-argent-graphiques.cjs --mutation · chaque défaut réintroduit DOIT rendre l'audit rouge
//  Julien : « des graphiques dans Argent, hyper simples à comprendre » ; « fais pas le inférieur ou égal ».
//  1. src/argentGraphes.js EXÉCUTÉ : une barre par jour / par mois, la somme des barres = le cumul de la publication sur la
//     période (la règle de `beneficeDesJours` : les mêmes clés de jour), un jour à venir sans barre, le bénéfice en tête
//     (`herosBenefice`) = la notion des rangées d'hier (tout connu ⇒ netFinal ; prix manquants ⇒ netConnu ET le manque nommé ;
//     rien ⇒ « — » et la raison), la marge sur SA base, les annulées comptées à part (pas su ⇒ null, jamais 0).
//  2. Les sources d'Argent : aucun « ≥ » écrit, la ligne de couverture présente (« N prix manquants », « prix connu k/n »), le
//     total ÉCRIT du graphique pris de la règle (`B.ca`) et la somme des barres exposée à côté (`data-arg-graphe-somme`).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const R = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
const MUTATION = process.argv.includes('--mutation');

async function auditer(racine) {
  const out = [];
  const dit = (c, m, d = '') => out.push({ ok: !!c, m, d });
  let G;
  try { G = await import('file://' + path.join(racine, 'src', 'argentGraphes.js') + '?t=' + Date.now() + Math.random()); }
  catch (e) { dit(false, 'src/argentGraphes.js se charge', e.message); return out; }
  // ── 1. LES SÉRIES ──
  const jours = { '2026-12-01': [2, 12000], '2026-12-02': [1, 8550], '2026-12-09': [1, 99999999], '2026-11-30': [4, 40000], '2027-01-01': [1, 100] };
  const S = G.serieJours(jours, '2026-12', '2026-12-09');
  dit(S.length === 31 && S[0].cle === '2026-12-01' && S[30].cle === '2026-12-31', 'Mois : une barre par jour (31 en décembre)', S.length);
  dit(G.totalCents(S) === 12000 + 8550 + 99999999 && G.totalVentes(S) === 4, 'Mois : la somme des barres = le cumul des jours du mois (six chiffres compris), rien du mois d’à côté', G.totalCents(S));
  dit(S[8].courant && !S[8].futur && S[9].futur && !S[7].courant, 'Mois : le jour en cours marqué, les jours à venir sans barre', JSON.stringify(S.slice(7, 10)));
  dit(G.serieJours(jours, '2027-02', '2027-02-10').length === 28 && G.serieJours(jours, '2028-02', '2028-02-10').length === 29, 'Mois : février 28 / 29 jours');
  const M = G.serieMois(jours, 2026, '2026-12-09');
  dit(M.length === 12 && M[11].c === 12000 + 8550 + 99999999 && M[10].c === 40000 && M[11].courant && !M[11].futur, 'Année : douze mois, la somme de chaque mois, le mois en cours marqué', JSON.stringify(M.slice(10)));
  dit(G.totalCents(M) === 12000 + 8550 + 99999999 + 40000, 'Année : la somme des barres = le cumul de l’année (2027 exclu)', G.totalCents(M));
  const objet = G.serieJours({ '2026-12-03': { n: 2, ca: 777 } }, '2026-12', '2026-12-09');
  dit(G.totalCents(objet) === 777 && G.totalVentes(objet) === 2, 'une case en objet { n, ca } se lit comme le tableau');
  dit(JSON.stringify(G.etiquettesJours(31)) === '[1,8,15,22,31]' && JSON.stringify(G.etiquettesJours(28)) === '[1,8,15,22,28]' && JSON.stringify(G.etiquettesJours(30)) === '[1,8,15,22,30]', 'l’axe : 1, 8, 15, 22 et le dernier jour, jamais collés', JSON.stringify([G.etiquettesJours(31), G.etiquettesJours(29)]));
  const E = G.echelle(S, null);
  dit(E.min === 0 && E.zero === 0 && Math.abs(E.y(99999999) - 1) < 1e-12, 'l’échelle part de 0 (une barre n’est jamais tronquée)');
  const E2 = G.echelle(M, [null, -5000, 1000]);
  dit(E2.min === -5000 && E2.zero > 0 && E2.zero < 1, 'une courbe sous zéro (perte réelle) abaisse la ligne de base, une seule échelle');
  // ── LE BÉNÉFICE EN TÊTE ──
  const H1 = G.herosBenefice({ n: 3, nCout: 3, ca: 300, caCouvert: 300, netFinal: 90, netConnu: 90, brut: 120 });
  dit(H1.notion === 'benefice' && H1.valeur === 90 && H1.manque === 0 && Math.abs(H1.marge - 0.3) < 1e-12, 'tout connu : le bénéfice, sa marge sur toutes les ventes (30 %)', JSON.stringify(H1));
  const H2 = G.herosBenefice({ n: 5, nCout: 3, ca: 500, caCouvert: 300, netFinal: null, netConnu: 60, brut: 120, raison: 'achats' });
  dit(H2.notion === 'connu' && H2.valeur === 60 && H2.manque === 2 && Math.abs(H2.marge - 0.2) < 1e-12, 'prix manquants : le bénéfice des ventes connues, le MANQUE nommé (2), la marge sur SA base (300, pas 500)', JSON.stringify(H2));
  const H3 = G.herosBenefice({ n: 5, nCout: 3, ca: 500, caCouvert: 300, netFinal: null, netConnu: null, brut: 120 });
  dit(H3.notion === 'brut' && H3.valeur === 120 && H3.manque === 2, 'frais pas lus : le brut, sous SON nom, et le manque');
  const H4 = G.herosBenefice({ n: 2, nCout: 0, ca: 200, caCouvert: 0, netFinal: null, netConnu: null, brut: 0, raison: 'achats' });
  dit(H4.valeur === null && H4.manque === 2 && H4.marge === null, 'aucun prix connu : « — » (jamais 0 €) et le manque', JSON.stringify(H4));
  const H5 = G.herosBenefice({ n: 0, nCout: 0, ca: 0, caCouvert: 0, netFinal: null, netConnu: null, brut: 0, raison: 'rien' });
  dit(H5.valeur === null && H5.raison === 'rien' && H5.manque === 0, '0 vente : « — » et la raison « rien »');
  dit(G.herosBenefice(null).valeur === null && G.herosBenefice(null).raison === 'publication', 'rien de publié : « — », raison « publication »');
  dit(G.margeDe(-20, 100) === -0.2 && G.margeDe(10, 0) === null && G.margeDe(null, 100) === null, 'la marge : une perte reste une perte, une base nulle ou un bénéfice pas su ⇒ pas de marge');
  // ── LES ANNULÉES ──
  const A = G.annuleesPeriode({ '2026-12': [2, 15000, 1], '2026-11': [1, 500, 0] }, ['2026-12']);
  dit(A && A.n === 2 && A.c === 15000 && A.pasLu === 1, 'annulées : comptées par mois, à part, le montant pas lu dit', JSON.stringify(A));
  dit(G.annuleesPeriode(undefined, ['2026-12']) === null, 'annulées : une publication d’avant ⇒ « pas su » (null), jamais 0');
  // ── 2. LES SOURCES D'ARGENT ──
  const lire = (f) => { try { return fs.readFileSync(path.join(racine, f), 'utf8'); } catch (_) { return ''; } };
  const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
  const fichiers = ['src/natif/ecrans/ArgentV4.jsx', 'src/natif/ecrans/ArgentGraphe.jsx', 'src/natif/ecrans/ArgentParSite.jsx'];
  const ge = fichiers.filter((f) => /≥|\\u2265|&ge;/.test(sansCommentaires(lire(f))));
  dit(!ge.length, 'aucun « ≥ » écrit par la vue d’Argent', ge.join(', '));
  // (13 déc., chiffres incohérents n° 21) La même décision vaut pour les tuiles d'Aujourd'hui (« Ce mois », « Bénéfice · semaine ») :
  // le montant, puis le manque NOMMÉ dans le libellé — jamais « ≥ ».
  // (14 déc., intégration) Les tuiles « Ce mois · Bénéfice » sont devenues les indicateurs jour · semaine · mois (stats-journee,
  // src/natif/ecrans/IndicateursJournee.jsx) : la règle se juge sur les deux fichiers.
  const aujP = sansCommentaires(lire('src/natif/ecrans/AujourdhuiV4Plus.jsx')) + '\n' + sansCommentaires(lire('src/natif/ecrans/IndicateursJournee.jsx'));
  dit(aujP.length > 0 && !/≥|\\u2265|&ge;/.test(aujP), 'Aujourd’hui (Ce mois, Bénéfice) : aucun « ≥ » devant un montant');
  // (14 déc., stats-baton) Les cases jour · semaine · mois disent le manque SOUS le montant (`sous` : « en partie lu ») et dans leur
  // titre (k/n) ; la règle (le manque nommé à côté du montant) se juge sur les deux écritures.
  dit(/(partielSans\(M\)|x && x\.auMoins) \? ' · ' \+ tr\('v4ns\.partielCourt'\)/.test(aujP) || /const sous = \(cle, x\) => \(x && \(x\.auMoins \|\| x\.sur\) \? tr\('v4ns\.partielCourt'\)/.test(aujP) && /\{sous\(cle, x\)\}/.test(aujP), 'Aujourd’hui : un mois partiel sans couverture dit son manque dans le libellé');
  const compta = lire('src/ecrans/Compta.jsx');
  const vues = (/const vues = \(\(\) => \{[\s\S]*?\n {2}\}\)\(\);/.exec(compta) || [''])[0];
  dit(vues.length > 0, 'Compta : la vue v4 est fabriquée à un seul endroit (`vues`)');
  dit(!/≥|au moins|journee\.moins|rv\.auMoins/.test(sansCommentaires(vues)), 'Compta : la vue v4 n’écrit ni « ≥ » ni « au moins »', (sansCommentaires(vues).match(/≥|au moins|journee\.moins|rv\.auMoins/) || [''])[0]);
  dit(/herosBenefice\(/.test(vues) && /onPrix: versSaisiePrix/.test(vues), 'Compta : le bénéfice en tête par `herosBenefice`, son manque ouvre la saisie des prix');
  dit(/total: BS \? BS\.ca : null/.test(vues) && /total: BA2 \? BA2\.ca : null/.test(vues), 'Compta : le total écrit du graphique = `B.ca` de la règle (Mois et Année)');
  // (14 déc., argent-recu-encaissement) Les barres « Ventes finalisées en {mois} » : la MÊME publication, au jour du VERSEMENT
  // (`versees` par `joursAuVersement`), jamais au jour de la vente (`pubG.jours`).
  dit(/const pubV = joursAuVersement\(pubG\)/.test(compta) && /serieJours\(pubV\.jours, ymSel, auj\)/.test(vues) && /serieMois\(pubV\.jours, yNow, auj\)/.test(vues) && !/serie(Jours|Mois)\(pubG\.jours/.test(vues), 'Compta : les barres viennent de la MÊME publication, au jour du VERSEMENT (`versees`)');
  dit(/v4ns\.prixConnus/.test(vues) && /v4ns\.fraisPasLus/.test(vues), 'Compta : Achats et Frais partiels disent leur couverture (« prix connu k/n », « N frais pas lus »)');
  const v4 = sansCommentaires(lire('src/natif/ecrans/ArgentV4.jsx'));
  dit(/const manque = lu && H && H\.manque > 0 \? tr\('jour\.prixManquantsN', \{ n: H\.manque \}\)/.test(v4) && /data-arg-couverture=\{manque\}/.test(v4), 'Vue : la ligne courte « N prix manquants » sous le bénéfice (data-arg-couverture)');
  dit(/data-v2-porte="prix"/.test(v4) && /onClick=\{H\.onPrix\}/.test(v4), 'Vue : « N prix manquants » se touche (la porte de la saisie)');
  const gr = sansCommentaires(lire('src/natif/ecrans/ArgentGraphe.jsx'));
  dit(/data-arg-graphe-total=/.test(gr) && /data-arg-graphe-somme=\{String\(somme\)\}/.test(gr) && /const somme = totalCents\(P\)/.test(gr), 'Graphique : le total écrit ET la somme de ses barres exposés côte à côte (le banc les compare)');
  dit(/<table/.test(gr) && /role="img"/.test(gr) && /aria-label=/.test(gr), 'Graphique : une table équivalente et un texte alternatif');
  // (10 déc. soir) par `lazySur` (audit-ouverture : jamais un React.lazy nu) ; jamais importé en statique.
  dit(/lazySur\(\(\) => import\('\.\/ArgentGraphe\.jsx'\)/.test(v4) && !/import [^;]*from '\.\/ArgentGraphe\.jsx'/.test(v4), 'Graphique : chargé à la demande (aucun poids au démarrage)');
  return out;
}

const imprimer = (L) => { for (const x of L) console.log((x.ok ? '  ✅ ' : '  ❌ ') + x.m + (x.d !== '' && x.d != null ? ' — ' + String(x.d).slice(0, 220) : '')); return L.filter((x) => !x.ok).length; };

// Les mutations : chacune réintroduit un défaut dans une COPIE des sources ; l'audit doit devenir rouge.
const MUTANTS = [
  ['« ≥ » réintroduit devant « Ce mois » d’Aujourd’hui (n° 21)', 'src/natif/ecrans/AujourdhuiV4Plus.jsx', ": montant(x.valeur));", ": (x.partiel && !x.couverture ? '≥ ' : '') + montant(x.valeur));"],
  ['« ≥ » réintroduit devant le bénéfice', 'src/natif/ecrans/ArgentV4.jsx', "valeur={!lu ? undefined : hv == null ? null : (hv < 0", "valeur={!lu ? undefined : hv == null ? null : '≥ ' + (hv < 0"],
  ['ligne de couverture retirée sous le bénéfice', 'src/natif/ecrans/ArgentV4.jsx', "const manque = lu && H && H.manque > 0 ? tr('jour.prixManquantsN', { n: H.manque }) : '';", "const manque = '';"],
  ['couverture d’Achats retirée', 'src/ecrans/Compta.jsx', "B.n > 0 && B.nCout > 0 && B.nCout < B.n ? tr('v4ns.prixConnus', { k: B.nCout, n: B.n }) : ''", "''"],
  ['total du graphique ≠ total écrit (le dernier jour oublié)', 'src/argentGraphes.js', 'for (let j = 1; j <= n; j++) {', 'for (let j = 1; j < n; j++) {'],
  ['total écrit pris ailleurs que dans la règle', 'src/ecrans/Compta.jsx', 'total: BS ? BS.ca : null', 'total: BS ? BS.caCouvert : null'],
  ['bénéfice partiel présenté comme complet (manque oublié)', 'src/argentGraphes.js', "if (manque > 0 && B.netConnu != null) return { notion: 'connu', valeur: B.netConnu, raison: '', manque,", "if (manque > 0 && B.netConnu != null) return { notion: 'connu', valeur: B.netConnu, raison: '', manque: 0,"],
  ['marge sur toutes les ventes au lieu de SA base', 'src/argentGraphes.js', 'marge: margeDe(B.netConnu, B.caCouvert)', 'marge: margeDe(B.netConnu, B.ca)'],
  ['annulées pas sues comptées 0', 'src/argentGraphes.js', "if (!annulees || typeof annulees !== 'object') return null;", "if (!annulees || typeof annulees !== 'object') return { n: 0, c: 0, pasLu: 0 };"],
];

(async () => {
  console.log('══ audit-argent-graphiques');
  const L = await auditer(R);
  let ko = imprimer(L);
  if (MUTATION) {
    console.log('\n══ mutations (chacune doit être rouge)');
    for (const [nom, f, avant, apres] of MUTANTS) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'argent-mut-'));
      for (const g of ['src/argentGraphes.js', 'src/natif/ecrans/ArgentV4.jsx', 'src/natif/ecrans/ArgentGraphe.jsx', 'src/natif/ecrans/ArgentParSite.jsx', 'src/ecrans/Compta.jsx', 'src/natif/ecrans/AujourdhuiV4Plus.jsx']) {
        fs.mkdirSync(path.dirname(path.join(tmp, g)), { recursive: true }); fs.copyFileSync(path.join(R, g), path.join(tmp, g));
      }
      fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
      const src = fs.readFileSync(path.join(tmp, f), 'utf8');
      if (!src.includes(avant)) { console.log(`  ❌ mutation « ${nom} » : le texte à muter n'existe plus (à mettre à jour)`); ko++; fs.rmSync(tmp, { recursive: true, force: true }); continue; }
      fs.writeFileSync(path.join(tmp, f), src.replace(avant, apres));
      const rouges = (await auditer(tmp)).filter((x) => !x.ok && !/se charge/.test(x.m));   // rouge pour la RAISON du défaut, pas un chargement raté
      console.log((rouges.length ? '  ✅ ' : '  ❌ ') + `mutation « ${nom} » ⇒ ${rouges.length ? 'rouge : ' + rouges[0].m : 'RESTE VERT'}`);
      if (!rouges.length) ko++;
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
  const n = L.length;
  console.log(ko ? `\n❌ audit-argent-graphiques : ${ko} rouge(s)` : `\n✅ audit-argent-graphiques : ${n} verts${MUTATION ? `, ${MUTANTS.length} mutations rouges` : ''}, 0 rouge`);
  process.exit(ko ? 1 : 0);
})();
