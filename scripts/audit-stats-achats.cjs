#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT — STATISTIQUES D'ACHATS (13 déc. 2026, lot stats-achats). Julien : « je veux bien voir combien est-ce que je dépense par
//  jour […] faire des évolutions. Pareil, je dépense combien par marque. […] Des statistiques sur mes achats. »
//  EXÉCUTE la vraie règle (src/achats/statsAchats.js) sur des achats INVENTÉS (aucune donnée réelle) :
//    S1 30 jours : un achat ANNULÉ est écarté et compté à part ; un achat SANS PRIX n'est jamais 0 (total « au moins », nommé) ;
//       une AUTRE DEVISE est écartée et dite, jamais convertie ; total, nombre, moyenne par jour, prix moyen ;
//    S2 par marque (marque absente ⇒ « pas lue », jamais un groupe de marque), par site (Vinted, Leboncoin, eBay), par compte
//       (plusieurs comptes), la marque où il dépense le plus ;
//    S3 la courbe : une case par jour ; un jour sans achat = 0, un jour dont aucun achat n'a de prix = null (« — »), jamais 0 ;
//    S4 l'évolution : +20 % sur deux périodes complètes ; null si des prix manquent, si rien avant, si la période d'avant n'est
//       pas couverte par la publication ;
//    S5 12 mois : 12 cases par mois, bornes justes, l'achat d'il y a 13 mois hors de la période ;
//    S6 « pas su » : publication absente ⇒ null ; un autre compte VRM ⇒ null ; tous les prix inconnus ⇒ total null ; aucun achat
//       ⇒ 0 (un fait) ; une ligne abîmée ignorée ;
//    S7 (15 déc. soir) les périodes de Ma journée : Jour (une case), Semaine (du lundi), Mois (du 1er) ; les cases s'arrêtent à
//       aujourd'hui (l'avenir n'est pas un jour à 0) ; aucune période d'avant ;
//    B  le branchement : Achats publie (la règle de « Dépensé » : `achatAnnule`, `coutAchatNet`), l'écran lit LA règle ;
//    J  (15 déc. soir, Julien : « mets les statistiques d'achat dans Ma journée […] pas du tout raccord ») la section « Achats » est
//       DANS Ma journée (sa place tenue), sur LA période de la page ; PLUS DE FEUILLE À PART : aucune entrée `data-sa-ouvrir`
//       (Achats « ⋯ », Argent, Statistiques), ni onglets Achats/Coefficient, ni pilules de période dans le détail.
//  `node scripts/audit-stats-achats.cjs [--racine <arbre>]` · `--prouve` : chaque mutation doit rougir.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const iR = process.argv.indexOf('--racine');
const RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const imp = (f) => import(pathToFileURL(path.join(RACINE, f)).href + '?v=' + Math.random());

async function main() {
  let M;
  try { M = await imp('src/achats/statsAchats.js'); } catch (e) { dit(false, 'le module src/achats/statsAchats.js se charge', e.message); return; }
  const { statsAchats, ligneStatsAchat, lirePubStatsAchats, bornesPeriode, depuisPublication, CLE_STATS_ACHATS } = M;
  // « Maintenant » fixe : le 13 déc. 2026 à 15 h (heure locale) ; un achat « il y a k jours » à 11 h.
  const MAINT = new Date(2026, 11, 13, 15, 0, 0).getTime();
  const ilYa = (k, h = 11) => { const d = new Date(2026, 11, 13, h, 0, 0); d.setDate(d.getDate() - k); return d.getTime(); };
  const L = (o) => ligneStatsAchat(o);
  const DEPUIS = depuisPublication(MAINT);

  // ── S1 · S2 · S3 : 30 jours ──
  const lignes = [
    L({ t: ilYa(0), site: 'vinted', compte: 'alice', eur: 100, marque: 'Nike' }),
    L({ t: ilYa(3), site: 'vinted', compte: 'alice', eur: 50, marque: 'Nike' }),
    L({ t: ilYa(10), site: 'leboncoin', compte: 'bob', eur: 40, marque: 'Adidas' }),
    L({ t: ilYa(5), site: 'vinted', compte: 'alice', eur: null, marque: '' }),                 // sans prix, sans marque
    L({ t: ilYa(2), site: 'vinted', compte: 'alice', eur: 200, marque: 'Nike', annule: true }), // annulé
    L({ t: ilYa(1), site: 'ebay', compte: 'carl', eur: 80, devise: 'USD', marque: 'Nike' }),   // autre devise
    L({ t: ilYa(20), site: 'ebay', compte: 'carl', eur: 30, marque: '' }),                     // sans marque
    L({ t: ilYa(40), site: 'vinted', compte: 'alice', eur: 999, marque: 'Nike' }),             // hors des 30 jours
  ];
  dit(lignes.every(Boolean), 'chaque achat inventé a la forme publiée', lignes);
  const pub = { v: 1, owner: 'moi', depuis: DEPUIS, L: [...lignes, ['abime'], [ilYa(1), 'inconnu', '', 100, 'EUR', '', 0]] };
  const S = statsAchats(pub, { periode: 'j30', maintenant: MAINT });
  dit(S && S.n === 5, 'S1 30 jours : 5 achats comptés (annulé, autre devise et hors période écartés)', S && S.n);
  dit(S && S.annules === 1, 'S1 l’achat annulé est écarté et compté à part', S && S.annules);
  dit(S && S.autreDevise === 1, 'S1 l’achat en dollars est écarté et dit, jamais converti', S && S.autreDevise);
  dit(S && S.sansPrix === 1 && S.nPrix === 4, 'S1 l’achat sans prix est NOMMÉ (1 sans prix, 4 au prix lu)', S && [S.sansPrix, S.nPrix]);
  dit(S && S.total === 220 && S.auMoins === true, 'S1 total = 220 € « au moins » (le prix inconnu ne compte pas pour 0)', S && [S.total, S.auMoins]);
  dit(S && S.parJour === 7.33, 'S1 dépense moyenne par jour = 220 / 30', S && S.parJour);
  dit(S && S.moyenAchat === 55, 'S1 prix moyen d’un achat = 220 / 4 achats au prix lu', S && S.moyenAchat);
  dit(S && S.abimees === 2, 'S1 les lignes abîmées sont ignorées (comptées à part)', S && S.abimees);
  const pm = S ? Object.fromEntries(S.parMarque.map((g) => [g.k, g])) : {};
  dit(S && pm.nike && pm.nike.eur === 150 && pm.nike.n === 2 && pm.adidas && pm.adidas.eur === 40, 'S2 par marque : Nike 150 € (2), Adidas 40 €', S && S.parMarque);
  dit(S && !S.parMarque.some((g) => g.k === '') && S.sansMarque && S.sansMarque.n === 2 && S.sansMarque.eur === 30, 'S2 marque absente ⇒ « pas lue » (2 achats, 30 €), jamais un groupe de marque', S && S.sansMarque);
  dit(S && S.topMarque && S.topMarque.k === 'nike' && S.topMarque.nom === 'Nike', 'S2 la marque où il dépense le plus : Nike', S && S.topMarque);
  const ps = S ? Object.fromEntries(S.parSite.map((g) => [g.k, g])) : {};
  dit(S && ps.vinted && ps.vinted.eur === 150 && ps.vinted.n === 3 && ps.vinted.sansPrix === 1 && ps.leboncoin.eur === 40 && ps.ebay.eur === 30, 'S2 par site : Vinted 150 € (3 dont 1 sans prix), Leboncoin 40 €, eBay 30 €', S && S.parSite);
  dit(S && Array.isArray(S.parCompte) && S.parCompte.length === 3 && S.parCompte[0].compte === 'alice', 'S2 par compte : trois comptes, alice en tête', S && S.parCompte);
  const un = statsAchats({ depuis: DEPUIS, L: [L({ t: ilYa(1), site: 'vinted', compte: 'alice', eur: 10 }), L({ t: ilYa(2), site: 'vinted', compte: 'alice', eur: 12 })] }, { periode: 'j30', maintenant: MAINT });
  dit(un && un.parCompte === null, 'S2 un seul compte ⇒ pas de « Par compte »', un && un.parCompte);
  const serie = S ? S.serie : [];
  const jour = (k) => serie[serie.length - 1 - k];
  dit(serie.length === 30 && jour(0) && jour(0).v === 100, 'S3 la courbe : 30 cases, aujourd’hui = 100 €', serie.length + ' · ' + JSON.stringify(jour(0)));
  dit(jour(5) && jour(5).v === null, 'S3 un jour dont aucun achat n’a de prix ⇒ null (« — »), jamais 0', jour(5));
  dit(jour(2) && jour(2).v === 0 && jour(1) && jour(1).v === 0 && jour(4) && jour(4).v === 0, 'S3 un jour sans achat compté (annulé, autre devise, aucun) = 0', [jour(1), jour(2), jour(4)]);
  dit(serie.reduce((s, c) => s + (c.v || 0), 0) === 220, 'S3 la somme de la courbe = le total', serie.reduce((s, c) => s + (c.v || 0), 0));

  // ── S4 : l'évolution ──
  const ev = { depuis: DEPUIS, L: [L({ t: ilYa(1), site: 'vinted', eur: 70 }), L({ t: ilYa(3), site: 'vinted', eur: 50 }), L({ t: ilYa(8), site: 'vinted', eur: 100 }), L({ t: ilYa(15), site: 'vinted', eur: 500 })] };
  const E = statsAchats(ev, { periode: 'j7', maintenant: MAINT });
  dit(E && E.total === 120 && E.totalAvant === 100 && E.evolution === 20, 'S4 7 jours : 120 € contre 100 € avant ⇒ +20 %', E && [E.total, E.totalAvant, E.evolution]);
  const E2 = statsAchats({ ...ev, L: [...ev.L, L({ t: ilYa(9), site: 'vinted', eur: null })] }, { periode: 'j7', maintenant: MAINT });
  dit(E2 && E2.evolution === null && E2.raisonEvolution === 'prixManquants', 'S4 un prix manque dans la période d’avant ⇒ pas d’évolution, dit', E2 && [E2.evolution, E2.raisonEvolution]);
  const E3 = statsAchats({ depuis: DEPUIS, L: ev.L.slice(0, 2) }, { periode: 'j7', maintenant: MAINT });
  dit(E3 && E3.evolution === null && E3.raisonEvolution === 'rienAvant', 'S4 rien avant ⇒ pas d’évolution (jamais « +∞ % »)', E3 && [E3.evolution, E3.raisonEvolution]);
  const E4 = statsAchats({ ...ev, depuis: ilYa(10, 0) }, { periode: 'j7', maintenant: MAINT });
  dit(E4 && E4.evolution === null && E4.raisonEvolution === 'avantPasLu', 'S4 période d’avant pas couverte par la publication ⇒ pas d’évolution', E4 && [E4.evolution, E4.raisonEvolution]);
  const E5 = statsAchats({ ...ev, L: [L({ t: ilYa(1), site: 'vinted', eur: 60 }), L({ t: ilYa(8), site: 'vinted', eur: 100 })] }, { periode: 'j7', maintenant: MAINT });
  dit(E5 && E5.evolution === -40, 'S4 une baisse se dit −40 %', E5 && E5.evolution);

  // ── S5 : 12 mois ──
  const B = bornesPeriode('m12', MAINT);
  dit(B.cases.length === 12 && B.cases[0].cle === '2026-01' && B.cases[11].cle === '2026-12', 'S5 12 mois : janvier à décembre 2026, une case par mois', B.cases.map((c) => c.cle).join(','));
  const Y = statsAchats({ depuis: DEPUIS, L: [...lignes, L({ t: new Date(2025, 10, 20).getTime(), site: 'vinted', eur: 77, marque: 'Puma' })] }, { periode: 'm12', maintenant: MAINT });
  dit(Y && Y.total === 1219 && Y.serie.length === 12 && Y.serie[10].v === 1029 && Y.serie[11].v === 190, 'S5 12 mois : 1 219 € au moins, novembre 1 029 €, décembre 190 €', Y && [Y.total, Y.serie.map((c) => c.v)]);
  dit(Y && !Y.parMarque.some((g) => g.k === 'puma') && Y.totalAvant === 77, 'S5 l’achat d’il y a 13 mois est hors de la période, dans celle d’avant', Y && [Y.parMarque.map((g) => g.k), Y.totalAvant]);

  // ── S6 : « pas su » ──
  dit(statsAchats(null, { maintenant: MAINT }) === null && statsAchats({}, { maintenant: MAINT }) === null, 'S6 publication absente ⇒ null (« pas su », jamais une page de zéros)');
  const tous = statsAchats({ depuis: DEPUIS, L: [L({ t: ilYa(1), site: 'vinted', eur: null }), L({ t: ilYa(2), site: 'leboncoin', eur: null })] }, { periode: 'j30', maintenant: MAINT });
  dit(tous && tous.total === null && tous.parJour === null && tous.moyenAchat === null && tous.n === 2, 'S6 tous les prix inconnus ⇒ total, moyenne et par jour « — », jamais 0', tous && [tous.total, tous.parJour, tous.moyenAchat]);
  const rien = statsAchats({ depuis: DEPUIS, L: [] }, { periode: 'j30', maintenant: MAINT });
  dit(rien && rien.total === 0 && rien.n === 0 && rien.topMarque === null, 'S6 aucun achat (lu) ⇒ 0 € (un fait)', rien && [rien.total, rien.n]);
  const st = (v) => ({ getItem: (k) => (k === CLE_STATS_ACHATS ? JSON.stringify(v) : null) });
  dit(lirePubStatsAchats('moi', st(pub)) && lirePubStatsAchats('autre', st(pub)) === null && lirePubStatsAchats('', st(pub)) === null, 'S6 la publication d’un AUTRE compte VRM n’est jamais lue');
  dit(ligneStatsAchat({ t: ilYa(1), site: 'ailleurs', eur: 1 }) === null && ligneStatsAchat({ t: ilYa(1), site: 'vinted', eur: -4 })[3] === null && ligneStatsAchat({ t: 'x', site: 'vinted', eur: 1 }) === null, 'S6 site inconnu, date illisible refusés ; prix négatif ⇒ pas su');

  // ── S8 (21 déc., Julien : « l'argent dépensé, peut-être pas forcément vrai ») un coût connu par le prix de l'ARTICLE SEUL
  //    (ni reçu ni saisie : protection et port pas lus) est un MINIMUM : « au moins », compté et nommé ; un reçu, jamais.
  {
    const { achatsFenetre, indicateursAchats } = M;
    const seul = L({ t: ilYa(0), site: 'vinted', eur: 40, articleSeul: true }), recu = L({ t: ilYa(0), site: 'vinted', eur: 50 });
    dit(seul && seul[8] === 1 && recu && recu[8] === 0 && L({ t: ilYa(0), site: 'vinted', eur: null, articleSeul: true })[8] === 0, 'S8 la ligne porte « article seul » ([8] = 1) seulement avec un prix', [seul, recu]);
    const d0 = new Date(MAINT); d0.setHours(0, 0, 0, 0);
    const F = achatsFenetre && achatsFenetre({ depuis: DEPUIS, L: [seul, recu] }, d0.getTime(), d0.getTime() + 864e5);
    dit(F && F.total === 90 && F.auMoins === true && F.articleSeul === 1, 'S8 un coût « article seul » ⇒ « au moins 90 € », 1 nommé', F);
    const F2 = achatsFenetre && achatsFenetre({ depuis: DEPUIS, L: [recu] }, d0.getTime(), d0.getTime() + 864e5);
    dit(F2 && F2.total === 50 && F2.auMoins === false && F2.articleSeul === 0, 'S8 que des reçus ⇒ total complet', F2);
    const I = indicateursAchats && indicateursAchats({ depuis: DEPUIS, L: [seul, recu] }, { maintenant: MAINT });
    dit(I && I.jour.depense && I.jour.depense.articleSeul === 1 && I.jour.depense.auMoins === true, 'S8 la case « Dépensé » de Ma journée le reçoit', I && I.jour.depense);
    const src = lire('src/ecrans/Comptabilite.jsx');
    dit(/articleSeul: dev === 'EUR' && sourceCoutLu\(o\) === 'article'/.test(src), 'S8 Achats publie l’origine du coût (montantAchat.source)');
    dit(/exclus\('vestiaire', a\)/.test(src), 'S8 un compte Vestiaire écarté n’entre pas dans « Dépensé »');
  }

  // ── S7 : les périodes de Ma journée ──
  {
    const jr = bornesPeriode('jour', MAINT), se = bornesPeriode('semaine', MAINT), mo = bornesPeriode('mois', MAINT);
    const d0 = new Date(MAINT); d0.setHours(0, 0, 0, 0);
    const lundi = new Date(d0); lundi.setDate(lundi.getDate() - ((lundi.getDay() + 6) % 7));
    const premier = new Date(d0); premier.setDate(1);
    const nJoursMois = Math.round((d0.getTime() - premier.getTime()) / 864e5) + 1;
    dit(jr.de === d0.getTime() && jr.cases.length === 1 && jr.avant === null, 'S7 Jour : aujourd’hui, une case, aucune période d’avant', [jr.de, jr.cases.length]);
    dit(se.de === lundi.getTime() && new Date(se.de).getDay() === 1 && se.cases.length === Math.round((d0 - lundi) / 864e5) + 1, 'S7 Semaine : du lundi à aujourd’hui (jamais les jours à venir)', [new Date(se.de).getDay(), se.cases.length]);
    dit(mo.de === premier.getTime() && mo.cases.length === nJoursMois && mo.cases[mo.cases.length - 1].de === d0.getTime() && mo.avant === null, 'S7 Mois : du 1er à aujourd’hui', [mo.cases.length, nJoursMois]);
  }

  // ── B : le branchement ──
  const compta = lire('src/ecrans/Comptabilite.jsx');
  const i = compta.indexOf('save(CLE_STATS_ACHATS');
  const bloc = i > 0 ? compta.slice(Math.max(0, i - 6000), i + 200) : '';
  dit(/annule: achatAnnule\(o\)/.test(bloc) && /coutAchatLu\(o\)/.test(bloc), 'B Achats publie la règle de « Dépensé » (annulé par `achatAnnule`, coût du registre par `coutAchatLu`, chiffres-alignes A8)');
  dit(/annule: !!lbcAnnulee\(o\)/.test(bloc) && /EBAY_ANNULE\.test/.test(bloc) && /owner, depuis, L/.test(bloc), 'B Leboncoin et eBay : leurs annulations ; la publication porte SON compte VRM et SA couverture');
  const ecran = lire('src/natif/ecrans/StatsAchats.jsx');
  dit(/statsAchats\(P, \{ periode/.test(ecran) && /usePubStatsAchats\(owner\)/.test(ecran) && /lirePubStatsAchats\(owner\)/.test(lire('src/achats/usePubStatsAchats.js')), 'B l’écran lit LA règle sur LA publication (aucun calcul à lui)');
  const app = lire('src/App.jsx'), argent = lire('src/natif/ecrans/ArgentV4.jsx'), stats = lire('src/ecrans/Stats.jsx');
  const journee = lire('src/natif/ecrans/Aujourdhui.jsx'), section = lire('src/natif/ecrans/AchatsJournee.jsx'), place = lire('src/natif/ecrans/AchatsJourneePlace.jsx');
  const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  // ── J : dans Ma journée, et nulle part ailleurs ──
  dit(/lazySur\(\(\) => import\('\.\/AchatsJournee\.jsx'\)/.test(journee) && /<React\.Suspense fallback=\{<PlaceAchats\/>\}><AchatsJournee ind=\{indA\}/.test(sansCom(journee)) && /<React\.Suspense fallback=\{<PlaceAchats cote\/>\}><AchatsJournee ind=\{indA\}[^>]*\bcote\/>/.test(sansCom(journee)), 'J Ma journée monte la section « Achats » (téléphone et ordinateur), sa place tenue pendant le chargement');
  dit(/CLE_PERIODE_JOURNEE = 'vrm_v4_ind_periode'/.test(place) && /\[data-v4-ind-p\]/.test(section) && /detail: \{ periode \}/.test(section), 'J la section suit LA période de Ma journée (Jour · Semaine · Mois) et l’ouvre dans le détail');
  dit(/n-v4-ind-bloc/.test(section) && /n-v4-ind-batons/.test(section) && /<Lab>/.test(section) && !/<Segmente|BoutonBlanc|n-v4-plein|sb-btn-plein/.test(sansCom(section)), 'J la forme des indicateurs du haut : leurs cases et leurs bâtons, aucun bouton plein, aucun sélecteur à elle');
  dit(/window\.addEventListener\(EVT_OUVRIR_STATS_ACHATS/.test(app) && /<StatsAchatsFeuille [\s\S]{0,400}?periode=\{statsAchatsOuverte\}/.test(app), 'J le détail est la feuille montée par l’app, sur la période demandée');
  const ecranSans = sansCom(ecran);
  const entrees = ['src/App.jsx', 'src/natif/ecrans/ArgentV4.jsx', 'src/ecrans/Stats.jsx', 'src/natif/ecrans/StatsAchats.jsx'].filter((f) => /data-sa-ouvrir(-coef)?['"=]/.test(sansCom(lire(f))));
  dit(!entrees.length, 'J PLUS DE FEUILLE À PART : aucune entrée « Statistiques d’achats » (Achats « ⋯ », Argent, Statistiques)', entrees);
  dit(!/VUES_SA|data-sa-vues|data-sa-pilules|data-sa-periode=|PERIODES_ACHATS\.map/.test(ecranSans), 'J le détail n’a ni onglets Achats/Coefficient ni pilules de période');
}

function prouver() {
  const MUT = [
    ['src/achats/statsAchats.js', 'const vivants = per.filter((l) => !l.annule);', 'const vivants = per;'],
    ['src/achats/statsAchats.js', 'const total = S.nPrix ? S.cent / 100 : (S.n ? null : 0);', 'const total = S.cent / 100;'],
    ['src/achats/statsAchats.js', 'comptes: vivants.filter((l) => !autreDeviseDe(l)),', 'comptes: vivants,'],
    ['src/achats/statsAchats.js', "  else if (S.sansPrix || A.sansPrix) raisonEvolution = 'prixManquants';\n", ''],
    ['src/achats/statsAchats.js', 'v: !s.n ? 0 : s.nPrix ? s.cent / 100 : null,', 'v: s.cent / 100,'],
    ['src/achats/statsAchats.js', "const parMarque = parMarqueTout.filter((g) => g.k !== '');", 'const parMarque = parMarqueTout;'],
    ['src/achats/statsAchats.js', 'if (!Number.isFinite(depuis) || depuis > B.avant.de)', 'if (!Number.isFinite(depuis))'],
    ['src/achats/statsAchats.js', 'v.owner === owner ? v : null', 'v'],
    ['src/achats/statsAchats.js', 'const parCompte = comptesDistincts.size > 1 ?', 'const parCompte = true ?'],
    ['src/achats/statsAchats.js', "for (let k = 11; k >= 0; k--) {", "for (let k = 12; k >= 0; k--) {"],
    ['src/ecrans/Comptabilite.jsx', 'annule: achatAnnule(o),\n', 'annule: false,\n'],
    // (15 déc. soir) Ma journée et la feuille à part
    ['src/achats/statsAchats.js', 'c.getTime() < finCases;', 'c.getTime() < fin.getTime();'],
    ['src/achats/statsAchats.js', "if (p === 'semaine') d.setDate(d.getDate() - ((d.getDay() + 6) % 7));", ''],
    ['src/natif/ecrans/Aujourdhui.jsx', '<AchatsJournee ind={indA} series={seriesBatons({ ind: indA, courbe, enLecture: encA })} onNav={onNav}/>', 'null'],
    ['src/natif/ecrans/Aujourdhui.jsx', '<React.Suspense fallback={<PlaceAchats/>}>', '<React.Suspense fallback={null}>'],
    ['src/natif/ecrans/AchatsJournee.jsx', "e.target.closest('[data-v4-ind-p]')", 'null'],
    ['src/natif/ecrans/ArgentV4.jsx', "<LigneListe titre={tr('stats.boostRentable')}", "<LigneListe titre={tr('sa.titre')} attrs={{ 'data-sa-ouvrir': 'argent' }}/><LigneListe titre={tr('stats.boostRentable')}"],
    ['src/natif/ecrans/StatsAchats.jsx', "  const coef = <VueCoefficient", "  const pilules = <Segmente options={PERIODES_ACHATS.map((k) => ({ cle: k }))}/>;\n  const coef = <VueCoefficient"],
  ];
  let bon = 0;
  for (const [f, a, b] of MUT) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'sa-mut-'));
    for (const d of ['src/achats', 'src/natif/ecrans', 'src/ecrans']) fs.mkdirSync(path.join(t, d), { recursive: true });
    for (const g of ['src/achats/statsAchats.js', 'src/achats/statsAchatsLigne.js', 'src/natif/ecrans/StatsAchats.jsx', 'src/natif/ecrans/ArgentV4.jsx', 'src/ecrans/Comptabilite.jsx', 'src/ecrans/Stats.jsx', 'src/App.jsx', 'src/natif/ecrans/Aujourdhui.jsx', 'src/natif/ecrans/AchatsJournee.jsx', 'src/natif/ecrans/AchatsJourneePlace.jsx']) fs.copyFileSync(path.join(RACINE, g), path.join(t, g));
    fs.writeFileSync(path.join(t, 'package.json'), JSON.stringify({ type: 'module' }));
    const p = path.join(t, f), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(a)) { console.log('❌ mutation introuvable : ' + a.slice(0, 80)); fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, s.replace(a, b));
    const r = spawnSync(process.execPath, [__filename, '--racine', t], { encoding: 'utf8' });
    const rouge = r.status !== 0;
    console.log((rouge ? '✅ rougit : ' : '❌ reste vert : ') + f + ' · ' + a.slice(0, 70));
    if (rouge) bon++;
    fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(bon === MUT.length ? `\n✅ ${bon}/${MUT.length} mutations rougissent` : `\n❌ ${bon}/${MUT.length} mutations rougissent`);
  process.exit(bon === MUT.length ? 0 : 1);
}

if (process.argv.includes('--prouve')) prouver();
else main().then(() => { console.log(ko ? `\n❌ ${ko} rouge(s), ${ok} vert(s)` : `\n✅ ${ok} vert(s)`); process.exit(ko ? 1 : 0); }).catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
