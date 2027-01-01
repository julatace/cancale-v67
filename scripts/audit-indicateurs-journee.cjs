// AUDIT « INDICATEURS DE MA JOURNÉE » (13 déc.) — la règle pure src/aujourdhui/indicateurs.js, exécutée.
//   node scripts/audit-indicateurs-journee.cjs
// Julien : « une ligne journée, semaine, mois … le chiffre d'affaires, le panier moyen … les délais de vente, le top marque ».
// Aucune règle neuve : chaque valeur est celle de son propriétaire (statsPeriodes, releveParPeriode, ecoulement) ; deux
// divisions de présentation au mois (CA par jour, ventes par jour). Trois états : undefined lecture · null pas su · valeur.
'use strict';
process.env.TZ = 'Europe/Paris';   // A12 : le changement d'heure de Paris (le conteneur de CI est en UTC)
const path = require('path');
const { pathToFileURL } = require('url');
const fs = require('fs');
const RACINE = path.join(__dirname, '..');
let ko = 0;
const ok = (c, l) => { console.log(`${c ? '✅' : '❌'} ${l}`); if (!c) ko++; };

(async () => {
  const M = await import(pathToFileURL(path.join(RACINE, 'src/aujourdhui/indicateurs.js')).href);
  const { indicateursPeriodes, joursEcoules } = M;
  const S = (v, n, extra = {}) => ({ vendu: v, ventes: n, panier: { valeur: v && n && v.valeur != null && n.valeur && !v.partiel && !n.partiel ? Math.round(v.valeur / n.valeur * 100) / 100 : null }, ...extra });
  const lu = (x, partiel = false) => ({ valeur: x, partiel });
  const pasSu = { valeur: null, partiel: false, note: 'x' };
  const stats = {
    jour: S(lu(97), lu(2), { brut: { valeur: 30, couverture: '1/2' }, ecart: 10 }),
    semaine: S(lu(907, true), lu(30)),
    mois: S(lu(1355), lu(38), { brut: { valeur: 202, couverture: '' } }),
  };
  const parPeriode = {
    jour: { n: 0, vitesse: null, marge: { pct: null, n: 0 }, marques: { top: [] } },
    semaine: { n: 4, vitesse: { mediane: 3.6, nDelai: 3, n: 4 }, marge: { pct: 41.7, nCout: 4, n: 4 }, marques: { top: [{ k: 'Nike', n: 3, ca: 120 }, { k: 'Asics', n: 1, ca: 30 }] } },
    mois: { n: 20, vitesse: { mediane: 9, nDelai: 20, n: 20 }, marge: { pct: 45, nCout: 18, n: 20 }, marques: { top: [{ k: 'New Balance', n: 7, ca: 400 }] } },
  };
  // Le 13 du mois, 15 h : 13 jours écoulés.
  const T = new Date(2026, 11, 13, 15, 0, 0).getTime();
  const I = indicateursPeriodes({ stats, parPeriode, ecoulement: { pct: 30 }, maintenant: T });

  ok(I.jour.ca.valeur === 97 && !I.jour.ca.auMoins && I.jour.ventes.valeur === 2 && I.jour.panier.valeur === 48.5, 'A1 jour : CA, ventes, panier = ceux de statsPeriodes');
  ok(I.semaine.ca.auMoins === true && I.semaine.panier === null, 'A2 vendu partiel ⇒ « au moins » et AUCUN panier (pas une moyenne sur une partie)');
  ok(I.jour.benefice.valeur === 30 && I.jour.benefice.sur && I.jour.benefice.sur.k === 1 && I.jour.benefice.sur.n === 2, 'A3 bénéfice brut et sa couverture k/n');
  ok(I.mois.benefice.valeur === 202 && I.mois.benefice.sur === null, 'A4 bénéfice couvert en entier : pas de k/n');
  ok(I.semaine.delai.valeur === 4 && I.semaine.delai.sur.k === 3 && I.semaine.delai.sur.n === 4, 'A5 délai = médiane du relevé arrondie, couverture « 3/4 »');
  ok(I.semaine.marge.valeur === 42 && I.semaine.marge.sur === null, 'A6 marge du relevé, arrondie ; couverte en entier');
  ok(I.mois.marge.sur && I.mois.marge.sur.k === 18 && I.mois.marge.sur.n === 20, 'A7 marge partielle : « 18/20 »');
  ok(I.semaine.marque.valeur === 'Nike' && I.semaine.marque.n === 3 && I.mois.marque.valeur === 'New Balance', 'A8 top marque = la PREMIÈRE du relevé (marque lue)');
  ok(I.jour.delai === null && I.jour.marge === null && I.jour.marque === null, 'A9 relevé sans vente de la période ⇒ « — » (null), jamais 0');
  ok(joursEcoules({ de: new Date(2026, 11, 1).getTime() }, T) === 13, 'A10 jours écoulés du mois, aujourd\'hui compris (13)');
  ok(I.mois.caJour.valeur === Math.round(1355 / 13 * 100) / 100 && I.mois.ventesJour.valeur === Math.round(38 / 13 * 10) / 10, 'A11 CA / jour et ventes / jour = mois ÷ jours écoulés');
  // Un changement d'heure (fin mars : 23 h dans la journée) ne vole pas un jour.
  const mars = new Date(2026, 2, 31, 0, 30).getTime();
  ok(joursEcoules({ de: new Date(2026, 2, 1).getTime() }, mars) === 31, 'A12 le 31 mars (changement d\'heure) : 31 jours, pas 30');
  ok(I.mois.ecoulement.valeur === 30 && I.jour.ecoulement === undefined, 'A13 écoulement 30 j au mois seulement');
  // Pas su et lecture.
  const P = indicateursPeriodes({ stats: { jour: S(pasSu, pasSu), semaine: null, mois: S(pasSu, lu(3)) }, parPeriode: null, ecoulement: null, maintenant: T });
  ok(P.jour.ca === null && P.jour.ventes === null && P.jour.panier === null, 'A14 pas su ⇒ null (« — »), jamais 0');
  ok(P.mois.caJour === null && P.mois.ventesJour.valeur === Math.round(3 / 13 * 10) / 10, 'A15 CA par jour pas su quand le CA ne l\'est pas');
  ok(P.semaine.delai === null && P.mois.marque === null, 'A16 relevé pas lu (null) ⇒ « — »');
  const L = indicateursPeriodes({ stats: null, parPeriode: undefined, ecoulement: null, maintenant: T, enLecture: true });
  ok(L.jour.ca === undefined && L.mois.caJour === undefined && L.semaine.delai === undefined && L.mois.ecoulement === undefined, 'A17 en lecture ⇒ undefined partout (squelette), jamais « — » trop tôt');
  // (1er janv. 2027, hors-ligne-pareil P6) « pas su » (hors ligne, rien gardé) n'est pas « en lecture » : « — », jamais un bloc gris sans fin.
  const eL = M.indicateursEnLecture;
  const R6 = (f) => f(null) === true && f({ etat: 'encours' }) === true && f({ etat: 'encours' }, { lu: true, stats: {} }) === false && f({ etat: 'passu' }) === false && f({ etat: 'passu' }, { stats: {} }) === false && f({ etat: 'lu' }, { lu: true, stats: {} }) === false && f({ etat: 'lu' }) === true;
  ok(R6(eL), 'B5 pas su ⇒ « — » ; pas encore de chiffres ⇒ en lecture (une seule règle, src/aujourdhui/indicateurs.js)');
  ok(!R6((c, o = {}) => (!!c && c.etat === 'encours' && !o.lu) || !o.stats), 'B5 mutation (la règle d’avant : aucun chiffre = en lecture) : B5 tombe');
  const H = indicateursPeriodes({ stats: null, parPeriode: null, maintenant: T, enLecture: eL({ etat: 'passu' }) });
  ok(['jour', 'semaine', 'mois'].every((p) => ['ca', 'panier', 'benefice'].every((k) => H[p][k] === null)), 'B5 hors ligne sans copie : CA, panier, bénéfice à « — » (null), sur les trois périodes');
  const Z = indicateursPeriodes({ stats: { jour: S(lu(0), lu(0)) }, parPeriode: null, maintenant: T });
  ok(Z.jour.ca.valeur === 0 && Z.jour.ventes.valeur === 0 && Z.jour.panier === null, 'A18 0 LU reste 0 ; panier sans vente : « — »');

  // L'écran : chaque case lit le modèle, « — » pour null, le squelette pour undefined, aucune règle recalculée à l'écran.
  const vue = fs.readFileSync(path.join(RACINE, 'src/natif/ecrans/IndicateursJournee.jsx'), 'utf8');
  ok(/v == null \? '—'/.test(vue) && /v === undefined \? <span className="n-v4-os/.test(vue), 'B1 l\'écran : « — » pour pas su, squelette en lecture');
  ok(!/\/\s*(ventes|n)\.valeur|valeur\s*\/\s*j\b/.test(vue), 'B2 l\'écran ne divise rien (les divisions sont dans le modèle)');
  for (const L2 of ['fr', 'en', 'es', 'it', 'de']) {
    const t = fs.readFileSync(path.join(RACINE, `src/i18n/langues/${L2}/ongletsV3.js`), 'utf8');
    ok(['jour', 'semaine', 'ca', 'ventes', 'panier', 'caJour', 'ventesJour', 'ecoulement', 'benefice', 'delai', 'marge', 'marque', 'j'].every((k) => t.includes(`"v4.ind.${k}"`)), `B3 ${L2} : les 13 libellés`);
  }
  const app = ['src/natif/ecrans/AujourdhuiV4Plus.jsx', 'src/natif/ecrans/Aujourdhui.jsx'].map((f) => fs.readFileSync(path.join(RACINE, f), 'utf8'));
  ok(app.every((t) => /indicateursPeriodes\(/.test(t) && /<IndicateursPeriodes/.test(t)), 'B4 posé au téléphone (AujourdhuiV4Plus) ET à l\'ordinateur (Aujourdhui)');

  // ── C. (14 déc., vérification indépendante des bâtons) LE BÉNÉFICE BRUT : une population (finalisées + en cours), cases ET bâtons.
  // Le propriétaire est simulé avec SA forme (src/design/carteChiffres.js, id 'brut' : valeur/n/nCout des finalisées, `vendus` =
  // finalisées + en cours) ; statsPeriodes, pointFenetre, indicateursPeriodes et seriesBatons sont les VRAIS.
  {
    const Mo = await import(pathToFileURL(path.join(RACINE, 'src/aujourdhui/modele.js')).href);
    const brut = (fin, tout) => ({ valeur: fin.brut, partiel: fin.nCout < fin.n, n: fin.n, nCout: fin.nCout, couverture: fin.nCout < fin.n ? `${fin.nCout} sur ${fin.n}` : '',
      vendus: { n: tout.n, nCout: tout.nCout, enCours: tout.n - fin.n, brut: tout.brut, partiel: tout.nCout < tout.n, net: null } });
    const proprio = (tab) => (id, p) => (tab[p] && tab[p][id]) || { valeur: null };
    // B1 · un compte pas relu (ventes « au moins ») : chaque vente LUE a son prix d'achat (1/1) ⇒ bénéfice quand même « en partie lu », bâton hachuré.
    const s1 = Mo.statsPeriodes({ valeur: proprio({ jour: { vendu: { valeur: 40, partiel: true }, ventes: { valeur: 1, partiel: true }, brut: brut({ n: 0, nCout: 0, brut: 0 }, { n: 1, nCout: 1, brut: 25 }) } }), periodes: ['jour'] });
    const i1 = indicateursPeriodes({ stats: { jour: s1.jour }, parPeriode: null, maintenant: T });
    ok(i1.jour.benefice && i1.jour.benefice.valeur === 25 && !!(i1.jour.benefice.sur || i1.jour.benefice.auMoins), 'C1 (B1) ventes « au moins », 1/1 prix connu ⇒ bénéfice 25 dit « en partie lu »');
    const pt1 = Mo.pointFenetre(proprio({ w: { vendu: { valeur: 40, partiel: true }, ventes: { valeur: 1, partiel: true }, brut: brut({ n: 1, nCout: 1, brut: 25 }, { n: 1, nCout: 1, brut: 25 }) } }), 'w');
    ok(pt1.b === 25 && pt1.bp === true, 'C2 (B1) le bâton d\'une fenêtre aux ventes « au moins » : hachuré (bp)');
    // B2 · le mois contient le jour : jour = 1 vente en cours (+25) ; mois = 2 finalisées (1 sans prix, −5) + la même en cours.
    const s2 = Mo.statsPeriodes({ valeur: proprio({
      jour: { vendu: { valeur: 40 }, ventes: { valeur: 1 }, brut: brut({ n: 0, nCout: 0, brut: 0 }, { n: 1, nCout: 1, brut: 25 }) },
      mois: { vendu: { valeur: 90 }, ventes: { valeur: 3 }, brut: brut({ n: 2, nCout: 1, brut: -5 }, { n: 3, nCout: 2, brut: 20 }) } }), periodes: ['jour', 'mois'] });
    const i2 = indicateursPeriodes({ stats: s2, parPeriode: null, maintenant: T });
    ok(i2.jour.benefice.valeur === 25 && i2.mois.benefice.valeur === 20 && i2.mois.benefice.sur && i2.mois.benefice.sur.k === 2 && i2.mois.benefice.sur.n === 3,
      `C3 (B2) le mois contient le jour (jour 25, mois −5 + 25 = 20, « 2/3 » prix connus sur TOUTES les ventes) — ${JSON.stringify([i2.jour.benefice, i2.mois.benefice])}`);
    // B3 · une semaine passée dont une vente est encore en cours : 20 finalisée + 15 en cours = 35, complet.
    const pt3 = Mo.pointFenetre(proprio({ w: { vendu: { valeur: 50 }, ventes: { valeur: 2 }, brut: brut({ n: 1, nCout: 1, brut: 20 }, { n: 2, nCout: 2, brut: 35 }) } }), 'w');
    ok(pt3.b === 35 && pt3.bp === false, `C4 (B3) semaine passée avec une vente en cours : bénéfice 35, complet — ${JSON.stringify(pt3)}`);
    // La même règle pour la case et le bâton (une seule copie : beneficeBrutFenetre).
    const pt2 = Mo.pointFenetre(proprio({ w: { vendu: { valeur: 90 }, ventes: { valeur: 3 }, brut: brut({ n: 2, nCout: 1, brut: -5 }, { n: 3, nCout: 2, brut: 20 }) } }), 'w');
    ok(pt2.b === s2.mois.brut.valeur && pt2.bp === s2.mois.brut.partiel, 'C5 la case et le bâton d\'une même fenêtre disent le même bénéfice');
    // Ventes pas toutes comptées (rien publié pour une vente faite) ⇒ pas su, jamais 0 ; 0 vente lue ⇒ un vrai 0.
    const pt4 = Mo.pointFenetre(proprio({ w: { vendu: { valeur: 30 }, ventes: { valeur: 1 }, brut: brut({ n: 0, nCout: 0, brut: 0 }, { n: 0, nCout: 0, brut: 0 }) } }), 'w');
    const pt5 = Mo.pointFenetre(proprio({ w: { vendu: { valeur: 0 }, ventes: { valeur: 0 }, brut: brut({ n: 0, nCout: 0, brut: 0 }, { n: 0, nCout: 0, brut: 0 }) } }), 'w');
    ok(pt4.b === null && pt5.b === 0, 'C6 une vente pas comptée ⇒ « — » (null) ; aucune vente ⇒ 0');
    // seriesBatons : squelette tant que ce n'est pas lu ; bénéfice > CA ⇒ hachuré.
    const iL = indicateursPeriodes({ stats: { jour: { vendu: { valeur: null }, ventes: { valeur: null } } }, parPeriode: undefined, maintenant: T, enLecture: true });
    const jours7 = Array.from({ length: 7 }, (_, k) => ({ de: T - (6 - k) * 86400000, v: null, b: null }));
    ok(M.seriesBatons({ ind: iL, courbe: { jours: jours7, passees: { semaine: [], mois: [] } }, enLecture: true }).jour === undefined, 'C7 en lecture : les bâtons en squelette (jamais « 7 barres pas sues »)');
    const iB = indicateursPeriodes({ stats: { jour: { vendu: { valeur: 50 }, ventes: { valeur: 1 }, brut: { valeur: 80, couverture: '' } } }, parPeriode: null, maintenant: T });
    const sB = M.seriesBatons({ ind: iB, courbe: { jours: jours7.map((j) => ({ ...j, v: 10, b: 30 })) } });
    ok(sB.jour[6].bp === true && sB.jour[0].bp === true && sB.jour[6].b === 80, 'C8 bénéfice > CA : coupé à la barre ET dit « en partie lu »');
  }

  console.log(`\n${ko ? '❌' : '✅'} audit-indicateurs-journee : ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌', e); process.exit(1); });
