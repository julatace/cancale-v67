#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT · ARGENT › ANALYSES (23 déc. 2026, lot argent-analyses)
// ═══════════════════════════════════════════════════════════════════════════
// Calcule chaque analyse (src/argent/analyses.js) sur un JEU DE DÉMONSTRATION INVENTÉ dont chaque valeur attendue est
// écrite ICI, calculée à la main (le détail du calcul en commentaire) — jamais recopiée d'une exécution. Puis :
//   · M (mutations, `--mutation` ou toujours) : chaque règle est réaffaiblie dans une COPIE du module (le pays hors eBay,
//     le panier sous MIN_CAS, la soustraction des seuils d'âge, les ventes sans prix d'achat dans le bénéfice, la période,
//     la rotation sur une autre plateforme) : l'audit doit ROUGIR sur chacune ;
//   · C (code) : l'écran ne calcule rien (aucune somme ni division dans AnalysesArgent.jsx), il est monté dans le Résumé
//     d'Argent, ses textes passent par tr() (5 langues), aucun « encaissé », aucun « paire ».
// Aucune donnée réelle, aucune lecture ni écriture en base.
// Lancer : TZ=Europe/Paris node scripts/audit-argent-analyses.cjs
// ═══════════════════════════════════════════════════════════════════════════
process.env.TZ = process.env.TZ || 'Europe/Paris';
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const SRC = path.join(R, 'src', 'argent', 'analyses.js');

let rouges = 0, verts = 0;
const dit = (ok, quoi, vu) => { if (ok) { verts += 1; console.log('✅ ' + quoi); } else { rouges += 1; console.log('❌ ' + quoi + (vu !== undefined ? ' — vu : ' + JSON.stringify(vu) : '')); } };
const egal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ── LE JEU DE DÉMONSTRATION (inventé) ───────────────────────────────────────
// « Maintenant » : mercredi 23 décembre 2026, 12 h. Lundis de décembre : 7, 14, 21.
const t = (m, j, h = 12, mi = 0) => new Date(2026, m, j, h, mi).getTime();
const J = 86400000;
const NOW = t(11, 23, 12);
const L = (id, plateforme, compte, marque, taille, eur, achat, ts, delaiJ) => ({ plateforme, compte, id: String(id), ts, eur, achat, frais: null, titre: `${marque} ${taille} n°${id}`, marque, taille, numero: String(id), enLigne: delaiJ == null ? null : ts - delaiJ * J });
const LIGNES = [
  L(1, 'Vinted', 'a', 'Nike', '42', 50, 20, t(11, 7, 20, 30), 10),     // lundi
  L(2, 'Vinted', 'a', 'Nike', '42', 70, 30, t(11, 14, 21), 4),         // lundi
  L(3, 'Vinted', 'b', 'Adidas', '43', 40, null, t(11, 15, 10), 30),    // mardi
  L(4, 'Vinted', 'b', 'Adidas', '44', 60, 25, t(11, 21, 19), 20),      // lundi
  L(5, 'eBay', 'e1', 'Nike', '42', 120, 60, t(11, 19, 15), null),      // samedi
  L(6, 'eBay', 'e1', 'Asics', '41', 80, null, t(11, 20, 9), null),     // dimanche
  L(7, 'Leboncoin', 'l', 'Nike', '42', 30, 10, t(11, 18, 0), 2),       // vendredi, minuit pile (pas d'heure)
  L(8, 'Vinted', 'a', 'Nike', '43', 90, 40, t(11, 21, 22), 6),         // lundi
  L(9, 'Vinted', 'a', 'Nike', '42', 55, 20, t(10, 10, 14), 8),         // novembre
  L(10, 'Vinted', 'a', 'Adidas', '42', 45, null, t(10, 12, 14), null), // novembre
  L(11, 'Vinted', 'b', 'Nike', '43', 65, 30, t(10, 20, 14), null),     // novembre (hors des 30 derniers jours)
  L(12, 'Vinted', 'a', 'Nike', '42', 100, 50, new Date(2025, 5, 1, 12).getTime(), null),   // 2025
];
// Le VENDU (ventesFaites) : les ventes Vinted de décembre et du 20 novembre, et les deux ventes eBay avec LEUR commande.
const VENDU = [
  ...LIGNES.filter((l) => l.plateforme === 'Vinted' && (l.ts >= t(11, 1, 0) || l.id === '11')).map((l) => ({ plateforme: 'Vinted', ts: l.ts, eur: l.eur, tx: 'v' + l.id })),
  { plateforme: 'eBay', ts: t(11, 19, 15), eur: 120, tx: 'ebay:O1' },
  { plateforme: 'eBay', ts: t(11, 20, 9), eur: 80, tx: 'ebay:O2' },
];
const EBAY = [
  { orderId: 'O1', fulfillmentStartInstructions: [{ shippingStep: { shipTo: { contactAddress: { countryCode: 'DE', city: 'Berlin', postalCode: '10115' } } } }] },
  { orderId: 'O2', fulfillmentStartInstructions: [] },
];
const VALEUR = { centimes: 54000, n: 12, nPrix: 9, nSans: 3, partiel: false };
const STOCK = { dort: { total: 20, datesConnues: 18, seuils: { 30: { n: 10, valeur: 500 }, 60: { n: 6, valeur: 300 }, 90: { n: 2, valeur: 120 } } } };
const TXN = {
  1: { sys: 'false', op: '45', oc: 'EUR', ic: '1', ip: '50', icur: 'EUR' },   // offre, remise 5 € = 10 %
  2: { sys: 'false', op: '70', oc: 'EUR', ic: '1', ip: '80', icur: 'EUR' },   // offre, remise 10 € = 12,5 %
  3: { sys: 'true', op: '40', oc: 'EUR', ic: '1', ip: '40', icur: 'EUR' },    // prix affiché
  4: { sys: 'false', op: '60', oc: 'EUR', ic: '1', ip: '75', icur: 'EUR' },   // offre, remise 15 € = 20 %
  8: { sys: 'false', op: '90', oc: 'EUR', ic: '1', ip: '90', icur: 'EUR' },   // même prix : pas une offre
};

// ── LES VALEURS ATTENDUES, CALCULÉES À LA MAIN ──────────────────────────────
function juger(M, etiquette = '') {
  const e = (q) => (etiquette ? `[${etiquette}] ` : '') + q;
  const base = { lignes: LIGNES, vendu: VENDU, valeurStock: VALEUR, stockPub: STOCK, txn: TXN, ebay: EBAY, maintenant: NOW, nomPays: (cc) => cc };
  const D = M.analysesArgent({ ...base, periode: 'mois' });
  // Période « Ce mois » : les ventes 1 à 8.
  dit(D.etat === 'lu' && D.n === 8, e('décembre : 8 ventes finalisées'), [D.etat, D.n]);
  // CA 50+70+40+60+120+80+30+90 = 540 ; panier 540 / 8 = 67,50 €.
  dit(D.ca && D.ca.valeur === 540, e('vendu de la période : 540 €'), D.ca);
  dit(D.panier.valeur === 67.5 && D.panier.k === 8, e('panier moyen : 67,50 € sur 8 ventes'), [D.panier.valeur, D.panier.k]);
  // Par site : Vinted 50+70+40+60+90 = 310 sur 5 ⇒ 62 € ; eBay (2) et Leboncoin (1) sous 3 ventes ⇒ « pas assez » (null).
  const ps = Object.fromEntries(D.panier.sites.map((g) => [g.k, g.panier]));
  dit(egal(ps, { Vinted: 62, eBay: null, Leboncoin: null }), e('panier par site : Vinted 62 €, eBay et Leboncoin « pas assez »'), ps);
  // Par compte : Vinted|a = 50+70+90 = 210 sur 3 ⇒ 70 € ; les autres sous 3 ventes.
  const pc = Object.fromEntries(D.panier.comptes.map((g) => [g.k, g.panier]));
  dit(pc['Vinted|a'] === 70 && pc['Vinted|b'] === null && pc['eBay|e1'] === null, e('panier par compte : a = 70 €, b « pas assez »'), pc);
  // Par mois : novembre = 55+45+65 = 165 sur 3 ⇒ 55 € ; décembre = 67,50 € ; octobre (aucune vente) ⇒ null.
  const pm = D.panier.mois;
  dit(pm.length === 12 && pm[11].valeur === 67.5 && pm[10].valeur === 55 && pm[9].valeur === null, e('panier par mois : nov. 55 €, déc. 67,50 €, oct. —'), pm.slice(9).map((m) => m.valeur));
  // Bénéfice : reliées 1 (30), 2 (40), 4 (35), 5 (60), 7 (20), 8 (50) ⇒ 6 sur 8, brut 235 €, sur 420 € vendus ⇒ marge 56,0 % ;
  // par vente 235 / 6 = 39,17 € ; 2 prix d'achat à saisir (3 et 6).
  const B = D.benefice;
  dit(B.brut === 235 && B.k === 6 && B.n === 8, e('bénéfice brut 235 € sur 6 ventes reliées (sur 8)'), [B.brut, B.k, B.n]);
  dit(B.marge === 56 && B.parVente === 39.17, e('marge 56 %, 39,17 € par article'), [B.marge, B.parVente]);
  dit(B.aRelier === 2, e('2 prix d’achat à saisir'), B.aRelier);
  // Par marque : Nike 30+40+60+20+50 = 200 €, Adidas 35 € ; Asics (aucune vente reliée) n'y est pas.
  dit(egal(B.marques.map((g) => [g.k, g.brut]), [['Nike', 200], ['Adidas', 35]]), e('bénéfice par marque : Nike 200 €, Adidas 35 €, pas Asics'), B.marques.map((g) => [g.k, g.brut]));
  dit(B.articles[0] && B.articles[0].numero === '5' && B.articles[0].brut === 60, e('l’article qui rapporte le plus : n°5, +60 €'), B.articles[0]);
  // Stock : 540 € au prix d'achat connu, 12 articles dont 9 au prix connu ; âges : < 30 j = 18 − 10 = 8, 30–60 = 10 − 6 = 4,
  // 60–90 = 6 − 2 = 4, ≥ 90 = 2 ; 2 sans date (20 − 18).
  const S = D.stock;
  dit(S.valeur.centimes === 54000 && S.valeur.n === 12 && S.valeur.nSans === 3, e('stock : 540 €, 12 articles, 3 sans prix'), S.valeur);
  dit(egal(S.ages.tranches.map((x) => x.n), [8, 4, 4, 2]) && S.ages.sansDate === 2, e('âge du stock : 8 · 4 · 4 · 2, 2 sans date'), S.ages);
  // Rotation : délais datés 10, 4, 30, 20, 2, 6 ⇒ médiane (6 + 10) / 2 = 8 j, moyenne 72 / 6 = 12 j, k = 6 sur 8.
  const Ro = D.rotation;
  dit(Ro.mediane === 8 && Ro.moyenne === 12 && Ro.k === 6 && Ro.n === 8, e('délai médian 8 j (moyenne 12 j) sur 6 ventes datées'), [Ro.mediane, Ro.moyenne, Ro.k, Ro.n]);
  // Vinted des 30 derniers jours (depuis le 24 nov.) : 5 ventes ; du mois : 5 ; 20 annonces en ligne ⇒ 20 ÷ (5/30) = 120 j ; taux
  // 5 ÷ (5 + 20) = 20 %.
  dit(Ro.joursStock === 120 && Ro.tauxVente === 20, e('stock écoulé en 120 j, taux de vente 20 %'), [Ro.joursStock, Ro.tauxVente]);
  // Par marque : Nike (10, 4, 2, 6 ⇒ 5 j) seule à 3 ventes datées ⇒ un groupe, rien à comparer.
  dit(Ro.groupes.length === 1 && Ro.groupes[0].k === 'Nike' && Ro.groupes[0].mediane === 5 && Ro.vite.length === 0, e('rotation par marque : Nike 5 j, seule (aucun classement)'), Ro.groupes);
  // Par prix : 30–60 € (1 : 10 j, 3 : 30 j, 7 : 2 j ⇒ 10 j) ; 60–100 € (2 : 4, 4 : 20, 8 : 6 ⇒ 6 j) ⇒ part vite 60–100, lentement 30–60.
  const Dp = M.analysesArgent({ ...base, periode: 'mois', axeRotation: 'prix' }).rotation;
  dit(Dp.vite.length === 1 && /60/.test(Dp.vite[0].k) && Dp.vite[0].mediane === 6 && Dp.lent[0] && /30/.test(Dp.lent[0].k) && Dp.lent[0].mediane === 10, e('rotation par prix : 60–100 € part vite (6 j), 30–60 € lentement (10 j)'), [Dp.vite, Dp.lent]);
  // Offres (Vinted, 1 2 3 4 8 lues) : 3 par offre sur 5 ⇒ 60 % ; remises 10, 12,5, 20 % ⇒ médiane 12,5 % ; tranches 0 · 2 · 1 · 0.
  const O = D.offres;
  dit(O && O.taux === 60 && O.remiseMediane === 12.5 && O.lues === 5, e('offres : 60 % des ventes Vinted, remise médiane 12,5 %'), O && [O.taux, O.remiseMediane, O.lues]);
  dit(O && egal(O.tranches.map((x) => x.n), [0, 2, 1, 0]), e('remises par tranche : 0 · 2 · 1 · 0'), O && O.tranches);
  // (23 déc., décision de Julien) AUCUNE suggestion « quand ça se vend le mieux » : les analyses ne portent ni jour ni heure.
  dit(!('quand' in D) && !D.meilleurJour && !D.meilleureHeure, e('aucun « meilleur jour / meilleure heure » calculé'), Object.keys(D));
  // Où : Vinted 310 / 540 = 57,4 %, eBay 200 / 540 = 37 %, Leboncoin 30 / 540 = 5,6 %.
  dit(egal(D.sites.map((g) => [g.k, g.part]), [['Vinted', 57.4], ['eBay', 37], ['Leboncoin', 5.6]]), e('part du vendu : Vinted 57,4 %, eBay 37 %, Leboncoin 5,6 %'), D.sites.map((g) => [g.k, g.part]));
  // Pays — eBay SEULEMENT : O1 en Allemagne (120 €), O2 sans adresse (80 €) ⇒ DE 60 %, inconnu 40 % ; aucune vente Vinted.
  const P = D.paysEbay;
  dit(P && P.etat === 'lu' && P.n === 2 && egal(P.parts.map((p) => [p.k, p.pct]), [['DE', 60], ['?', 40]]), e('pays eBay : Allemagne 60 %, inconnu 40 %, 2 ventes (jamais Vinted)'), P && [P.n, P.parts.map((p) => [p.k, p.pct])]);
  // Période « Cette année » : ventes 1 à 11 (la 12 est de 2025) ; « Tout » : 12.
  const An = M.analysesArgent({ ...base, periode: 'annee' }), Tt = M.analysesArgent({ ...base, periode: 'tout' });
  dit(An.n === 11 && Tt.n === 12, e('cette année : 11 ventes ; tout : 12'), [An.n, Tt.n]);
  // (29 déc., revue argent n° 5) « Tout » nomme SA première vente lue (le relevé ne remonte qu'à janvier de l'année d'avant) ; une autre période : rien.
  { const t0 = Math.min(...base.lignes.map((l) => Number(Array.isArray(l) ? l[3] : l.ts)).filter(Number.isFinite)); dit(Tt.depuis === t0 && An.depuis === null, e('« Tout » dit depuis quand (la première vente lue), « Cette année » non'), [Tt.depuis, t0, An.depuis]); }
  // Trois états : relevé en lecture ⇒ 'encours' ; pas su ⇒ 'passu' (jamais 0) ; stock pas publié ⇒ null (« — »).
  const Enc = M.analysesArgent({ ...base, lignes: undefined }), Ps = M.analysesArgent({ ...base, lignes: null, valeurStock: null, stockPub: null });
  dit(Enc.etat === 'encours' && Ps.etat === 'passu' && Ps.stock.valeur === null && Ps.stock.ages === null && Ps.panier === undefined, e('en lecture / pas su : jamais un chiffre inventé'), [Enc.etat, Ps.etat, Ps.stock]);
  // Aucune vente sur la période ⇒ 0 vente, panier null (jamais 0 €), bénéfice null.
  const Vide = M.analysesArgent({ ...base, lignes: [] , periode: 'mois' });
  dit(Vide.n === 0 && Vide.panier.valeur === null && Vide.benefice.brut === null, e('0 vente : panier et bénéfice « — »'), [Vide.n, Vide.panier.valeur, Vide.benefice.brut]);
  // Une publication d'âge incohérente (seuil 60 > seuil 30) ⇒ « pas su », jamais une barre négative.
  const Inc = M.analysesArgent({ ...base, stockPub: { dort: { total: 5, datesConnues: 5, seuils: { 30: { n: 1 }, 60: { n: 3 }, 90: { n: 0 } } } } });
  dit(Inc.stock.ages === null, e('âge incohérent ⇒ « pas su »'), Inc.stock.ages);
  return rouges;
}

// ── LE GROS JEU : 2 000 ventes, sommes au centime ───────────────────────────
function volume(M) {
  const big = [];
  for (let i = 0; i < 2000; i += 1) big.push(L(1000 + i, ['Vinted', 'eBay', 'Leboncoin'][i % 3], 'c' + (i % 7), ['Nike', 'Adidas', 'Asics', 'New Balance'][i % 4], String(38 + (i % 8)), 20 + (i % 90), i % 5 ? 10 + (i % 40) : null, NOW - (i % 300) * J - 3600000, i % 6 ? (i % 45) + 1 : null));
  const t0 = Date.now();
  const D = M.analysesArgent({ lignes: big, vendu: [], valeurStock: VALEUR, stockPub: STOCK, txn: null, ebay: [], periode: 'tout', maintenant: NOW });
  const ms = Date.now() - t0;
  const somme = big.reduce((s, l) => s + Math.round(l.eur * 100), 0) / 100;
  dit(D.n === 2000 && Math.abs(D.ca.valeur - somme) < 0.005, '2 000 ventes : le vendu = la somme au centime', [D.n, D.ca.valeur, somme]);
  const parts = D.sites.reduce((s, g) => s + g.part, 0);
  dit(Math.abs(parts - 100) <= 0.2, '2 000 ventes : les parts par site font 100 %', parts);
  dit(ms < 1500, `2 000 ventes analysées en ${ms} ms (< 1,5 s)`, ms);
}

// ── LES MUTATIONS : chaque règle réaffaiblie ⇒ rouge ────────────────────────
const MUTATIONS = [
  ['pays hors eBay', "vendu.filter((l) => l && l.plateforme === 'eBay')", 'vendu.filter((l) => l)'],
  ['panier d’un site sans MIN_CAS (moyenne sur une ou deux ventes)', 'panier: g.panier, ca: g.ca, part: g.part }));\n  return', 'panier: g.ca != null && g.n ? Math.round(g.ca / g.n * 100) / 100 : null, ca: g.ca, part: g.part }));\n  return'],
  ['âges non soustraits (seuils cumulés pris tels quels)', "{ k: 'de30a60', n: s(30) - s(60) }", "{ k: 'de30a60', n: s(30) }"],
  ['à saisir mal compté', 'aRelier: B.n - B.k', 'aRelier: B.k'],
  ['période ignorée', 'const A = filtrer(tous, { de: b.de, a: b.a });', 'const A = tous;'],
  ['rotation sur toutes les plateformes', "vint30 = vendu.filter((l) => l && l.plateforme === 'Vinted' && l.ts >= de30).length;", 'vint30 = vendu.filter((l) => l && l.ts >= de30).length;'],
  ['marques sans vente reliée gardées', '.filter((g) => g.nCout > 0 && g.brut != null)', '.filter((g) => true)'],
  ['classement sur un seul groupe', 'vite: groupes.length >= 2 ? groupes.slice(0, Math.min(3, groupes.length - 1)) : []', 'vite: groupes.slice(0, 3)'],
];


// ── N : CONSTAT, JAMAIS CONSEIL (23 déc., décision de Julien : « aucune suggestion où / quand ça se vend le mieux ») ──
// La rotation, ce qui est parti vite ou lentement, les sites et les pays eBay se DISENT (passé, chiffres) ; aucune phrase
// ne pousse à agir (« publie plutôt… », « mets en vente sur… », « le meilleur moment… »), dans aucune langue.
const CONSEIL = /publie[rz]? plut|mets? en vente|vends? plut|tu devrais|essaie de|privil[ée]gie|conseil|meilleur (jour|moment|heure|site)|le mieux|post (on|more)|you should|try (to|listing)|best (day|time|site)|publica (m[aá]s|en)|deber[ií]as|mejor (d[ií]a|momento|hora)|pubblica (di pi|su)|dovresti|miglior[e]? (giorno|momento|ora)|solltest|besser (auf|am)|beste[rn]? (tag|zeit|uhrzeit)/i;
const conseilsDans = (texte) => { const v = []; for (const m of texte.matchAll(/"(argan\.[^"]+)":\s*("(?:[^"\\]|\\.)*"|\{[^}]*\})/g)) if (CONSEIL.test(m[2])) v.push(m[1]); return v; };

(async () => {
  const M = await import(pathToFileURL(SRC).href);
  console.log('── Le jeu de démonstration (valeurs calculées à la main)');
  juger(M);
  console.log('── 2 000 ventes');
  volume(M);
  const vraiRouges = rouges;
  console.log('── Mutations (chacune doit rougir)');
  const code = fs.readFileSync(SRC, 'utf8');
  for (const [nom, avant, apres] of MUTATIONS) {
    if (!code.includes(avant)) { rouges += 1; console.log(`❌ mutation « ${nom} » : le texte à muter a disparu (mets l’audit à jour)`); continue; }
    const f = path.join(R, 'src', 'argent', `.analyses-mutant-${process.pid}.js`);
    fs.writeFileSync(f, code.replace(avant, apres));
    const avantR = rouges, avantV = verts;
    const log = console.log; console.log = () => {};
    try { juger(await import(pathToFileURL(f).href + '?m=' + Math.random()), nom); } catch (_) { rouges += 1; }
    console.log = log;
    const tue = rouges > avantR;
    rouges = avantR; verts = avantV;
    fs.unlinkSync(f);
    dit(tue, `mutation « ${nom} » : l’audit rougit`);
  }
  console.log('── Le code de l’écran');
  const sans = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|[^:'"`])\/\/.*$/, '$1')).join('\n');
  const ecran = sans(fs.readFileSync(path.join(R, 'src', 'argent', 'AnalysesArgent.jsx'), 'utf8'));
  const compta = sans(fs.readFileSync(path.join(R, 'src', 'ecrans', 'Compta.jsx'), 'utf8'));
  dit(!/\.reduce\(\s*\(s, [a-z]\) => s \+ [a-z]\.(eur|ca|achat|brut)/.test(ecran) && !/\/\s*(n|k|nCout)\b/.test(ecran.replace(/\/\*[\s\S]*?\*\//g, '')), 'C1 l’écran ne somme ni ne divise aucun montant (tout vient de analyses.js)');
  dit(/import\('\.\.\/argent\/AnalysesArgent\.jsx'\)/.test(compta) && /<AnalysesArgentLazy liveStats=\{liveStats\} ebayCommandes=\{ebayCommandes\}/.test(compta), 'C2 la section est montée dans le Résumé d’Argent');
  const fr = require('fs').readFileSync(path.join(R, 'src', 'i18n', 'langues', 'fr', 'argentAnalyses.js'), 'utf8');
  const cles = [...ecran.matchAll(/tr\('(argan\.[a-zA-Z0-9.]+)'/g)].map((m) => m[1]).filter((c) => !c.endsWith('.'));   // une clé composée (« argan.stock. » + tranche) se juge en C4
  const manquantes = cles.filter((c) => !fr.includes(`"${c}"`));
  dit(cles.length > 40 && !manquantes.length, `C3 ${cles.length} textes par tr(), tous dans fr/argentAnalyses.js`, manquantes);
  const langues = ['en', 'es', 'it', 'de'].filter((l) => { const s = fs.readFileSync(path.join(R, 'src', 'i18n', 'langues', l, 'argentAnalyses.js'), 'utf8'); return [...fr.matchAll(/^  "([^"]+)":/gm)].every((m) => s.includes(`"${m[1]}":`)); });
  dit(langues.length === 4, 'C4 les mêmes clés en anglais, espagnol, italien, allemand', langues);
  dit(!/encaiss/i.test(fr) && !/\bpaires?\b/i.test(fr), 'C5 ni « encaissé » ni « paire » dans les textes');
  const textesNus = [...ecran.matchAll(/>\s*([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ' ]{3,})\s*</g)].map((m) => m[1]);
  dit(!textesNus.length, 'C6 aucun texte visible écrit en dur dans le JSX', textesNus);
  dit(/'eBay'/.test(sans(code).split('paysEbay')[1] || ''), 'C7 la répartition par pays ne lit que les ventes eBay');
  console.log('── Constat, jamais conseil');
  const toutesLangues = ['fr', 'en', 'es', 'it', 'de'].map((l) => fs.readFileSync(path.join(R, 'src', 'i18n', 'langues', l, 'argentAnalyses.js'), 'utf8'));
  const vus = toutesLangues.flatMap(conseilsDans);
  dit(!vus.length, 'N1 aucune phrase de conseil (« publie plutôt », « meilleur moment »…) dans les 5 langues', vus);
  dit(!/data-argan-jour|argan\.quand|argan\.moment|quandJeVends|<CarteQuand/.test(ecran) && !/quandJeVends/.test(sans(code)), 'N2 aucune carte « quand je vends le mieux » (ni jour, ni heure, ni moment)');
  const mutant = fr.replace('"argan.ou.ligne": "du vendu sur {site}"', '"argan.ou.ligne": "du vendu sur {site} : publie plutôt là"');
  dit(mutant !== fr && conseilsDans(mutant).includes('argan.ou.ligne'), 'N3 mutation : une phrase de conseil réintroduite ⇒ rouge');
  const mutant2 = toutesLangues[1].replace(/"argan\.rot\.vite": "[^"]*"/, '"argan.rot.vite": "Best day to post"');
  dit(conseilsDans(mutant2).includes('argan.rot.vite'), 'N4 mutation : un conseil en anglais ⇒ rouge');
  console.log(`\n${rouges ? '❌' : '✅'} audit-argent-analyses : ${verts} verts, ${rouges} rouge(s)` + (vraiRouges ? ' (dont le jeu de démonstration)' : ''));
  process.exit(rouges ? 1 : 0);
})();
