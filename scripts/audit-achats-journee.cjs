#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES ACHATS DE MA JOURNÉE + LE REMBOURSEMENT RETIRÉ DU COÛT (16 déc. 2026, lots achats-journee et litiges-cout).
//  Julien : « achat de la journée, de la semaine, du mois, avec l'évolution, le panier moyen des achats, pour pouvoir comparer
//  avec les ventes » ; « quand on fait un litige et qu'on a une indemnisation, tu l'impactes sur le prix d'achat : j'ai acheté 20 €,
//  j'ai eu 5 € d'indemnité ». EXÉCUTE les vraies règles sur des achats INVENTÉS (aucune donnée réelle) :
//    A1 les fenêtres : 7 jours, 8 semaines du lundi, 6 mois du 1er, la dernière = la période en cours ;
//    A2 une fenêtre compte par LA règle de « Dépensé » (`achatsComptes`) : annulé écarté, autre devise écartée, un achat sans prix
//       jamais 0 (« au moins », nommé), aucun achat = 0, achats sans aucun prix = null, avant la publication = null ;
//    A3 panier moyen = dépensé ÷ achats AU PRIX LU ; part du CA et écart de panier contre les ventes de la MÊME période ;
//       ventes en lecture ⇒ la case attend (undefined), ventes pas sues ⇒ null ;
//    A4 trois états : publication en lecture ⇒ undefined partout, absente ⇒ null ;
//    A5 l'écran : la forme des indicateurs (cases, bâtons), la période du haut, ventes et achats dans les bâtons, « N sans prix »
//       qui ouvre Achats, monté au téléphone ET à l'ordinateur, aucune règle à lui ;
//    B1 remboursement partiel LU sur un prix posé depuis le reçu ⇒ déjà retiré, le calcul montré (20 − 5 = 15) ;
//    B2 prix TAPÉ ⇒ jamais touché (`coutFicheNet` le rend tel quel) ; le calcul est PROPOSÉ ; appliqué par SON toucher ⇒ la trace
//       se relit (« appliqué »), plus jamais proposé ; un prix retapé depuis ⇒ la trace ne vaut plus ;
//    B3 aucune preuve (pas de n°, n° d'un autre achat, montant pas lu, « en attente ») ⇒ rien ; division de lot ⇒ rien ;
//    B4 la ligne de la vente compte le coût NET (`entreeAchatNet`, la règle du bénéfice publié) ; le geste écrit SUR LA VENTE.
//  `node scripts/audit-achats-journee.cjs [--racine <arbre>]` · `--prouve` : chaque mutation doit rougir.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const iR = process.argv.indexOf('--racine');
const RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); } };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const imp = (f) => import(pathToFileURL(path.join(RACINE, f)).href + '?v=' + Math.random());
const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

async function main() {
  let M, R;
  try { M = await imp('src/achats/statsAchats.js'); } catch (e) { dit(false, 'src/achats/statsAchats.js se charge', e.message); return; }
  try { R = await imp('src/coutAchatNet.js'); } catch (e) { dit(false, 'src/coutAchatNet.js se charge', e.message); return; }
  const { indicateursAchats, fenetresAchats, achatsFenetre, ligneStatsAchat, depuisPublication } = M;
  dit(typeof indicateursAchats === 'function' && typeof fenetresAchats === 'function', 'A0 la règle des achats par période existe (statsAchats.js)');
  if (typeof indicateursAchats !== 'function') return;
  // Mercredi 16 déc. 2026, 15 h (heure locale).
  const MAINT = new Date(2026, 11, 16, 15, 0, 0).getTime();
  const il = (j, h = 11) => { const d = new Date(MAINT); d.setDate(d.getDate() - j); d.setHours(h, 0, 0, 0); return d.getTime(); };
  // ── A1 fenêtres ──
  const Fj = fenetresAchats('jour', MAINT), Fs = fenetresAchats('semaine', MAINT), Fm = fenetresAchats('mois', MAINT);
  dit(Fj.length === 7 && Fs.length === 8 && Fm.length === 6, 'A1 7 jours, 8 semaines, 6 mois', [Fj.length, Fs.length, Fm.length]);
  dit(new Date(Fs[7].de).getDay() === 1 && new Date(Fs[7].de).getDate() === 14 && new Date(Fm[5].de).getDate() === 1 && new Date(Fm[0].de).getMonth() === 6
    && new Date(Fj[6].de).getDate() === 16, 'A1 semaine du lundi 14, mois du 1er (juillet → décembre), aujourd’hui en dernier');
  // ── A2 une fenêtre ──
  const L = [
    ligneStatsAchat({ t: il(0), site: 'vinted', eur: 20 }),
    ligneStatsAchat({ t: il(0, 9), site: 'vestiaire' }),                      // sans prix
    ligneStatsAchat({ t: il(0, 10), site: 'vinted', eur: 99, annule: true }), // annulé
    ligneStatsAchat({ t: il(0, 12), site: 'ebay', eur: 50, devise: 'GBP' }),  // autre devise
    ligneStatsAchat({ t: il(1), site: 'vinted', eur: 30 }),
    ligneStatsAchat({ t: il(1, 14), site: 'leboncoin', eur: 10 }),
    ligneStatsAchat({ t: il(2), site: 'hors' }),                              // un jour dont AUCUN achat n'a de prix
    ligneStatsAchat({ t: il(40), site: 'vinted', eur: 40 }),
  ];
  const pub = { L, depuis: depuisPublication(MAINT) };
  const auj = achatsFenetre(pub, Fj[6].de, Fj[6].a);
  dit(auj && auj.n === 2 && auj.total === 20 && auj.auMoins === true && auj.sansPrix === 1 && auj.annules === 1 && auj.autreDevise === 1, 'A2 aujourd’hui : annulé et autre devise écartés, sans prix nommé, « au moins » 20 €', auj);
  const hier = achatsFenetre(pub, Fj[5].de, Fj[5].a), av = achatsFenetre(pub, Fj[4].de, Fj[4].a), vide = achatsFenetre(pub, Fj[3].de, Fj[3].a);
  dit(hier && hier.total === 40 && hier.panier === 20 && !hier.auMoins, 'A2 hier : 40 € pour 2 achats, panier 20 €', hier);
  dit(av && av.total === null && av.n === 1 && vide && vide.total === 0 && vide.n === 0, 'A2 un jour sans aucun prix lu = null (jamais 0) ; un jour sans achat = 0', [av, vide]);
  dit(achatsFenetre({ L, depuis: MAINT - 864e5 }, Fj[0].de, Fj[0].a) === null, 'A2 une fenêtre plus ancienne que la publication n’est pas sue');
  // ── A3 indicateurs + comparaison ──
  const ind = { jour: { ca: { valeur: 100, auMoins: false }, panier: { valeur: 50 } }, semaine: { ca: { valeur: 0 }, panier: null }, mois: { ca: undefined, panier: undefined } };
  const I = indicateursAchats(pub, { ind, maintenant: MAINT });
  dit(I.jour.depense && I.jour.depense.valeur === 20 && I.jour.depense.sansPrix === 1 && I.jour.achats.valeur === 2 && I.jour.panier.valeur === 20 && I.jour.panier.partiel, 'A3 jour : dépensé 20 € « au moins », 2 achats, panier 20 € (prix lus seulement)', I.jour);
  dit(I.jour.partCa && I.jour.partCa.valeur === 20 && I.jour.partCa.partiel && I.jour.ecartPanier && I.jour.ecartPanier.valeur === 30, 'A3 part du CA 20 % (en partie lu), écart de panier +30 €', [I.jour.partCa, I.jour.ecartPanier]);
  dit(I.semaine.depense && I.semaine.depense.valeur === 60 && I.semaine.partCa === null && I.semaine.ecartPanier === null, 'A3 semaine : 60 € ; CA à 0 ou panier pas su ⇒ « — », jamais une division inventée', I.semaine);
  dit(I.mois.partCa === undefined && I.mois.ecartPanier === undefined, 'A3 ventes en lecture ⇒ la case attend');
  dit(I.mois.serie.length === 6 && I.mois.serie[5].courant && I.mois.serie[5].v === 60 && I.mois.serie[4].v === 40 && I.jour.serie[4].v === null && I.jour.serie[3].v === 0, 'A3 bâtons : décembre 60 €, novembre 40 € ; jour sans prix null, jour vide 0', I.mois.serie.map((x) => x.v));
  // ── A4 trois états ──
  const U = indicateursAchats(undefined, { ind, maintenant: MAINT }), N = indicateursAchats(null, { ind, maintenant: MAINT });
  dit(U.jour.depense === undefined && U.jour.serie === undefined && N.jour.depense === null && N.jour.serie.every((x) => x.v === null), 'A4 en lecture ⇒ undefined ; publication absente ⇒ null partout (jamais 0)');
  // ── A5 l'écran ──
  const sec = sansCom(lire('src/natif/ecrans/AchatsJournee.jsx')), jou = sansCom(lire('src/natif/ecrans/Aujourdhui.jsx'));
  dit(/indicateursAchats\(P, \{ ind/.test(sec) && !/achatsComptes|\.reduce\(|statsAchats\(/.test(sec), 'A5 l’écran lit LA règle (aucun calcul à lui)');
  dit(/n-v4-ind-bloc/.test(sec) && /n-v4-ind-batons/.test(sec) && /n-v4-ind-c/.test(sec) && !/<Segmente|sb-btn-plein/.test(sec)
    // (16 déc., camembert par marque) le seul choix à elle est « Nombre · Montant » de Par marque — jamais une période
    && (sec.match(/role="radiogroup"/g) || []).length === 1 && /<Choix valeurs=\{\[\['achats'/.test(sec) && /<Choix valeurs=\{\[\['n'/.test(sec) && !/<Choix valeurs=\{\[\['(jour|semaine|mois)'/.test(sec), 'A5 les cases et les bâtons des indicateurs ; aucun sélecteur de période à elle');
  // A7 (16 déc., revue) l'anneau des VENTES et le détail dessous : UNE source (les lignes de Statistiques, marque LUE de l'annonce
  // par identité), UNE fenêtre, UNE clé de marque ⇒ pour chaque marque, le nombre de l'anneau = les « vendues » du tableau, prix pas
  // lu compris (« New Balance » = « newbalance », une marque sans aucun prix lu reste une part ET une rangée, la non renseignée aussi).
  {
    const DM = await imp('src/achats/detailMarques.js'); const S = await imp('src/achats/statsAchats.js');
    const t0 = Date.now(), J = 864e5;
    const v = (m, eur, achat) => ({ plateforme: 'Vinted', ts: t0 - 3600e3, eur, achat, frais: null, marqueLue: m, enLigne: null });
    const L = [v('Nike', 100, 50), v('Nike', null, null), v('New Balance', 90, 40), v('newbalance', 80, null), v('Asics', null, null), v('', 70, null), v('', null, null), v('Vans', 60, 20)];
    const R = typeof S.partsMarquesReleve === 'function' ? S.partsMarquesReleve(L, t0 - J, t0 + 1, 'n') : null;
    const D = DM.detailMarques({ ventes: L, pub: null, de: t0 - J, a: t0 + 1 });
    const anneau = R ? Object.fromEntries(R.parts.filter((g) => g.k !== S.MARQUE_AUTRES).map((g) => [g.k, g.v])) : null;
    const table = D ? Object.fromEntries(D.lignes.map((l) => [l.k, l.ventes])) : null;
    dit(!!anneau && !!table && JSON.stringify(Object.keys(anneau).sort()) === JSON.stringify(Object.keys(table).sort()) && Object.keys(anneau).every((k) => anneau[k] === table[k])
      && anneau.newbalance === 2 && anneau.nike === 2 && anneau.asics === 1 && anneau[S.MARQUE_INCONNUE] === 2 && R.total === D.n,
      'A7 anneau des ventes = tableau : mêmes marques, même nombre par marque (prix pas lu compris), même total', JSON.stringify([anneau, table, R && R.total, D && D.n]));
    const nk = D && D.lignes.find((l) => l.k === 'nike'), as = D && D.lignes.find((l) => l.k === 'asics');
    dit(!!nk && nk.venteMoy === 100 && !!as && as.venteMoy === null && as.ventes === 1, 'A7 un prix pas lu ne fait jamais une vente à 0 € dans la moyenne ; aucune ⇒ « — »', JSON.stringify([nk, as]));
    dit(/partsMarquesReleve\(src, F\.de, F\.a, mesure\)/.test(sec) && /const src = qui === 'ventes' \? lignesV : pub;/.test(sec) && !/marquesVentes|vrm_ventes_marques/.test(sec), 'A7 l’anneau des ventes lit les MÊMES lignes que le tableau (lignes de Statistiques)');
  }
  // A9 (16 déc., revue) le même nombre dit le même % : 3 Adidas et 3 Nike sur 9 ⇒ 33 % et 33 % (jamais 34/33).
  {
    const S = await imp('src/achats/statsAchats.js');
    const rows = [...Array(3)].map(() => ({ marque: 'Adidas', cent: 1 })).concat([...Array(3)].map(() => ({ marque: 'Nike', cent: 1 })), [{ marque: '', cent: 1 }, { marque: '', cent: 1 }, { marque: 'Salomon', cent: 1 }]);
    const R = S.repartirMarques(rows, 'n');
    const p = Object.fromEntries(R.parts.map((g) => [g.k, g.pct]));
    const memes = R.parts.every((x) => R.parts.every((y) => x.v !== y.v || x.pct === y.pct));
    dit(memes && p.adidas === 33 && p.nike === 33 && p[S.MARQUE_INCONNUE] === 22 && p.salomon === 11, 'A9 le même nombre dit le même % (3 et 3 sur 9 ⇒ 33 et 33)', JSON.stringify(p));
  }
  // A8 (16 déc., « fais plus qualitatif ») LE DÉTAIL PAR MARQUE : les ventes de Statistiques (marque LUE par identité, achat RELIÉ),
  // la marge et l'achat moyen sur les ventes reliées seulement (jamais 0), le délai sur les ventes datées, la marque non renseignée à
  // part, le nombre d'achats par le CHAMP marque ; la phrase seulement quand deux marques sont comparables.
  {
    const DM = await imp('src/achats/detailMarques.js'); const S = await imp('src/achats/statsAchats.js');
    const t0 = Date.now(), J = 864e5;
    const v = (m, eur, achat, j) => ({ plateforme: 'Vinted', ts: t0 - 3600e3, eur, achat, frais: null, marqueLue: m, enLigne: j == null ? null : t0 - 3600e3 - j * J });
    const ventes = [v('Nike', 100, 50, 10), v('nike', 120, 60, 10), v('Nike', 110, 40, 10), v('Jordan', 150, 100, 5), v('Jordan', 150, 100, 5), v('Jordan', 150, 100, null), v('Adidas', 80, null, null), v('', 70, 30, null)];
    const pub = { depuis: 0, L: [S.ligneStatsAchat({ t: t0 - 7200e3, site: 'vinted', eur: 40, marque: 'Nike', marqueLue: true }), S.ligneStatsAchat({ t: t0 - 7200e3, site: 'vinted', eur: 40, marque: 'Nike', marqueLue: true }), S.ligneStatsAchat({ t: t0 - 7200e3, site: 'vinted', eur: 40, marque: 'Jordan', marqueLue: false })] };
    const D = DM.detailMarques({ ventes, pub, de: t0 - J, a: t0 + 1 });
    const L = D && Object.fromEntries(D.lignes.map((l) => [l.k || '?', l]));
    const n = L && L.nike, j = L && L.jordan, ad = L && L.adidas, sans = D && D.lignes[D.lignes.length - 1];
    dit(!!D && D.n === 8 && D.nCout === 7 && n && n.ventes === 3 && n.achats === 2 && n.achatMoy === 50 && n.venteMoy === 110 && n.brutPaire === 60 && n.coef === 2.2 && n.jours === 10
      && j && j.achats === 0 && j.coef === 1.5 && j.jours === 5 && j.nDelai === 2 && ad && ad.achatMoy === null && ad.brutPaire === null && ad.coef === null && ad.jours === null && ad.venteMoy === 80
      && sans && sans.nom === '' && sans.ventes === 1 && sans.achatMoy === 30 && sans.achats === 1 && JSON.stringify(S.partsMarques(pub, t0 - J, t0 + 1, 'n').parts.map((g) => [g.k, g.v])) === JSON.stringify([['nike', 2], ['∅', 1]]), 'A8 détail : marge et achat moyen sur les ventes RELIÉES, « — » sans elles, délai daté, non renseignée à part', D);
    dit(D && D.phrase && D.phrase.type === 'marge' && D.phrase.k === 'nike' && D.phrase.coef === 2.2, 'A8 la phrase : la meilleure marge, seulement entre marques assez reliées', D && D.phrase);
    const D2 = DM.detailMarques({ ventes: ventes.filter((l) => l.marqueLue !== 'Jordan'), pub, de: t0 - J, a: t0 + 1 });
    dit(D2 && D2.phrase === null && DM.detailMarques({ ventes: null, pub, de: 0, a: t0 }) === null, 'A8 une seule marque comparable ⇒ aucune phrase ; relevé pas lu ⇒ null (« — »), jamais un tableau vide', D2 && D2.phrase);
    dit(/detailMarques\(\{ ventes: lignesV, pub, de: F\.de, a: F\.a \}\)/.test(sec) && /lignesReleve\(rel\.l, x, outils\.dateMiseEnLigneMs\)/.test(sec) && !/extractBrand/.test(sec), 'A8 l’écran lit LA règle sur les lignes de Statistiques (jamais le titre)');
  }
  dit(/partsMarques\(src, F\.de, F\.a, mesure\)/.test(sec) && /<Donut /.test(sec) && /MARQUE_INCONNUE/.test(sec), 'A6 Par marque : LA règle (`partsMarques`) dans l’anneau partagé, la marque non renseignée nommée');
  dit(/closest\('\[data-v4-ind-p\]'\)/.test(sec) && /CLE_PERIODE_JOURNEE/.test(sec), 'A5 la période est celle du sélecteur du haut');
  dit(/proche\(Number\(y\.de\), b\.de\)/.test(sec) && /n-aj-v/.test(sec) && /n-aj-a/.test(sec), 'A5 deux barres par période : les ventes (le bâton du haut, même début) et les achats');
  dit(/onClick=\{sp > 0( \|\| seul > 0)? \? ouvrirAchats : ouvrirDetail\}/.test(sec) && /onNav\('achats'\)/.test(sec) && !/onNav\('cat_achats'\)/.test(sec) && /aj\.sansPrix/.test(sec), 'A5 « N sans prix › » ouvre la liste d’Achats (jamais `cat_achats`, le panneau « À retirer », 29 déc.)');
  dit(/<AchatsJournee ind=\{indA\} series=\{seriesBatons\(\{ ind: indA/.test(jou) && /<AchatsJournee ind=\{indA\}[^>]*\bcote\/>/.test(jou), 'A5 montée au téléphone et à l’ordinateur, avec les ventes du haut');
  // ── B le remboursement ──
  const { rembFiche, coutFicheNet, entreeAchatNet, texteRembPose, lireRembPose, publierRemboursements } = R;
  dit(typeof rembFiche === 'function' && typeof entreeAchatNet === 'function', 'B0 la règle du remboursement d’une fiche existe (coutAchatNet.js)');
  if (typeof rembFiche !== 'function') return;
  const pubR = new Map([['11111111111', { etat: 'partiel', montant: 5, reste: 15 }], ['22222222222', { etat: 'rembourse', montant: 20, reste: 0 }],
    ['33333333333', { etat: 'attente', montant: null }], ['44444444444', { etat: 'partiel', montant: null }], ['55555555555', { etat: 'attente', montant: 5 }]]);
  publierRemboursements([{ transaction_id: '11111111111', _rembPartiel: { montant: 5, reste: 15 } }, { transaction_id: '22222222222', _rembourse: { montant: 20, raison: 'email' } }, { transaction_id: '33333333333', _rembAttente: 'litige' }]);
  const recu = { buyPrice: '20', buyPriceSource: 'recu', buyPriceRecuTx: '11111111111', buyFromId: '11111111111' };
  const r1 = rembFiche(recu, 20, pubR);
  dit(r1 && r1.etat === 'applique' && r1.auto && r1.avant === 20 && r1.montant === 5 && r1.net === 15 && coutFicheNet(recu, 20) === 15, 'B1 reçu + 5 € remboursés : déjà retiré, « 20 − 5 = 15 »', r1);
  const tape = { buyPrice: '20', buyFromId: '11111111111' };
  const r2 = rembFiche(tape, 20, pubR);
  dit(coutFicheNet(tape, 20) === 20 && r2 && r2.etat === 'propose' && r2.net === 15 && r2.montant === 5, 'B2 prix TAPÉ : jamais touché, le calcul est proposé', r2);
  const trace = texteRembPose('11111111111', 5, 20);
  dit(trace === '11111111111:500:2000' && JSON.stringify(lireRembPose(trace)) === JSON.stringify({ tx: '11111111111', montant: 5, avant: 20 }), 'B2 la trace se relit (centimes)');
  const applique = { buyPrice: '15,00', buyFromId: '11111111111', buyPriceRemb: trace };
  const r3 = rembFiche(applique, 15, pubR);
  dit(r3 && r3.etat === 'applique' && !r3.auto && r3.net === 15 && coutFicheNet(applique, 15) === 15, 'B2 appliqué par SON toucher : dit, plus jamais proposé, jamais retiré deux fois', r3);
  dit(rembFiche({ ...applique, buyPrice: '18' }, 18, pubR) === null, 'B2 un prix retapé depuis : la trace ne vaut plus');
  const rTotal = rembFiche({ buyPrice: '20', buyFromId: '22222222222' }, 20, pubR);
  dit(rTotal && rTotal.etat === 'propose' && rTotal.net === 0, 'B2 remboursement total lu sur un prix tapé : proposé à 0 €', rTotal);
  dit(rembFiche({ buyPrice: '20' }, 20, pubR) === null && rembFiche({ buyPrice: '20', buyFromId: '99999999999' }, 20, pubR) === null
    && rembFiche({ buyPrice: '20', buyFromId: '33333333333' }, 20, pubR) === null && rembFiche({ buyPrice: '20', buyFromId: '44444444444' }, 20, pubR) === null && rembFiche({ buyPrice: '20', buyFromId: '55555555555' }, 20, pubR) === null,
  'B3 sans n°, n° d’un autre achat, remboursement en attente, montant pas lu ⇒ rien');
  dit(rembFiche({ buyPrice: '10', buyPriceSource: 'division', buyFromId: '11111111111' }, 10, pubR) === null, 'B3 division de lot : déjà comptée, rien');
  const cent = (v) => Math.round(parseFloat(String(v).replace(',', '.')) * 100);
  const eNet = entreeAchatNet(recu, cent);
  dit(eNet && eNet.buyPrice === '15,00' && entreeAchatNet(tape, cent) === tape, 'B4 la ligne compte le coût NET (reçu) ; un prix tapé reste le sien', eNet);
  const compta = sansCom(lire('src/ecrans/Comptabilite.jsx')), fiche = lire('src/fichePaire.js');
  dit((compta.match(/beneficeLigneVente\([^)]*entreeAchatNet\(e, centimes\)/g) || []).length >= 4, 'B4 les lignes de Ventes et le détail comptent le coût net (le bénéfice publié, une règle)');
  dit(/<RembAchatVente r=\{rembFiche\(e,/.test(compta) && /onAppliquer=\{\(r\) => setSaleOverride\(o\.transaction_id, \{ buyPrice: r\.net/.test(compta) && /buyPriceRemb: texteRembPose\(r\.tx, r\.montant, r\.avant\)/.test(compta), 'B4 le détail montre le calcul ; le geste écrit SUR LA VENTE, avec sa trace');
  dit(/m\.buyPriceRemb = ov\.buyPriceRemb/.test(fiche), 'B4 la trace suit le prix posé sur la vente');
}

function prouver() {
  const MUT = [
    ['src/achats/statsAchats.js', 'if (Number.isFinite(depuis) && de < depuis) return null;', ''],
    ['src/achats/statsAchats.js', 'const ent = parts.map((g) => (total ? Math.round((g.v * 100) / total) : 0));', 'const ent = parts.map((g, i) => (total ? Math.round((g.v * 100) / total) + (i === 0 ? 1 : 0) : 0));'],
    ['src/achats/statsAchats.js', "total: S.nPrix ? S.cent / 100 : (S.n ? null : 0), auMoins", 'total: S.cent / 100, auMoins'],
    ['src/achats/statsAchats.js', 'panier: S.nPrix ? Math.round(S.cent / S.nPrix) / 100 : null', 'panier: S.n ? Math.round(S.cent / S.n) / 100 : null'],
    ['src/achats/statsAchats.js', "if (p === 'semaine') d0.setDate(d0.getDate() - ((d0.getDay() + 6) % 7));", ''],
    ['src/achats/statsAchats.js', '!ca || ca.valeur == null || !(ca.valeur > 0) || !depense ? null', '!ca || !depense ? null'],
    ['src/achats/statsAchats.js', "if (pub === undefined) { out[p]", "if (false) { out[p]"],
    ['src/coutAchatNet.js', "if (e.buyPriceSource === 'division') return null;", ''],
    ['src/coutAchatNet.js', 'if (r.montant == null || !Number.isFinite(m) || m <= 0) return null;', ''],
    ['src/coutAchatNet.js', "if (pose) return cts(pose.avant) - cts(pose.montant) === cts(b) ?", 'if (pose) return true ?'],
    ['src/coutAchatNet.js', "if (!r || (r.etat !== 'partiel' && r.etat !== 'rembourse')) return null;", 'if (!r) return null;'],
    ['src/natif/ecrans/AchatsJournee.jsx', "onClick={sp > 0 ? ouvrirAchats : ouvrirDetail}", 'onClick={ouvrirDetail}'],
    ['src/natif/ecrans/AchatsJournee.jsx', 'proche(Number(y.de), b.de)', 'true'],
    ['src/ecrans/Comptabilite.jsx', "beneficeLigneVente(o.price?.amount, entreeAchatNet(e, centimes), { annulee: st==='cancelled' })", "beneficeLigneVente(o.price?.amount, e, { annulee: st==='cancelled' })"],
    ['src/fichePaire.js', ' m.buyPriceRemb = ov.buyPriceRemb;', ''],
    ['src/achats/detailMarques.js', 'achatMoy: g.nCout ? r2(g.cout / g.nCout) : null', 'achatMoy: g.n ? r2(g.cout / g.n) : 0'],
    ['src/achats/detailMarques.js', 'parCoef.length >= 2 && parCoef[0].coef > parCoef[1].coef', 'parCoef.length >= 1'],
    ['src/achats/detailMarques.js', "const k = (l.marqueLue ? cle(l.marque) : '') || MARQUE_INCONNUE;", 'const k = cle(l.marque) || MARQUE_INCONNUE;'],
    ['src/achats/detailMarques.js', 'ventes: nTous[g.k] || g.n,', 'ventes: g.n,'],
    ['src/achats/detailMarques.js', 'const M = margesPar(V.filter(aPrix), kDe);', 'const M = margesPar(V, kDe);'],
    ['src/achats/statsAchats.js', "const k = l.marque && cleMarqueStats(l.marque) ? cleMarqueStats(l.marque) : MARQUE_INCONNUE;", "const k = l.marque ? l.marque.toLocaleLowerCase('fr') : MARQUE_INCONNUE;"],
    ['src/natif/ecrans/AchatsJournee.jsx', "const src = qui === 'ventes' ? lignesV : pub;", "const src = qui === 'ventes' ? lirePubVentes() : pub;"],
  ];
  let bon = 0;
  for (const [f, a, b] of MUT) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'aj-mut-'));
    const fich = ['src/achats/statsAchats.js', 'src/achats/statsAchatsLigne.js', 'src/achats/detailMarques.js', 'src/statsVentes.js', 'src/coutAchatNet.js', 'src/natif/ecrans/AchatsJournee.jsx', 'src/natif/ecrans/Aujourdhui.jsx', 'src/ecrans/Comptabilite.jsx', 'src/fichePaire.js'];
    for (const g of fich) { fs.mkdirSync(path.dirname(path.join(t, g)), { recursive: true }); fs.copyFileSync(path.join(RACINE, g), path.join(t, g)); }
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
