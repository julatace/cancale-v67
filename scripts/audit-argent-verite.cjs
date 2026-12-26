#!/usr/bin/env node
// ── audit-argent-verite (21 déc. 2026, lot porte-entete-argent) ─────────────────────────────────────────────────────────────
// Julien : « regarde si les données sont vraiment bien, bien faites ». Les chiffres d'Argent contre CLAUDE.md §5 « Les chiffres »,
// sur des ventes INVENTÉES (aucune donnée réelle, le dépôt est public) :
//   R1  « Par marque » : la somme des parts = le total VENDU de la période (`venduPeriode`, la tuile), au centime ;
//   R2  la marque vient du champ CAPTÉ (Vinted, transaction ⇒ annonce ⇒ brand), jamais du titre ; sans ⇒ « Marque inconnue » ;
//   R3  6 marques au plus, puis « Autres » (rien ne se perd), puis l'inconnue ;
//   R4  bénéfice : vente − achat sur les seules ventes au prix d'achat CONNU (par identité), la couverture « N sur M » rendue ;
//   R5  « Ventes par pays » : la règle de la carte (pays lu, adresse eBay), sans ⇒ « Pays inconnu » ; somme = le total vendu ;
//       et les bulles de la carte (`lieuxVentes`) portent les mêmes montants que l'anneau ;
//   R6  la période d'Argent : une vente hors des bornes n'entre nulle part ; un compte écarté (retiré par la coque) non plus ;
//   R7  eBay : reçu = totalDueSeller − frais, autre devise ⇒ écartée et dite (copie serveur de la règle de l'app) ;
//   R8  le code d'Argent : jamais « encaissé » à l'écran, URSSAF 12,4 % par défaut, régime jamais deviné, le centre d'un anneau
//       n'écrit jamais un montant (le total est déjà en haut d'Argent), la carte suit la période d'Argent.
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const iR = process.argv.indexOf('--racine');
const RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); } };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1').replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, '');
const imp = (f) => import(pathToFileURL(path.join(RACINE, f)).href + '?v=' + Math.random());

async function main() {
  let R, SV, LV, VR;
  try { R = await imp('src/argentRepartitions.js'); } catch (e) { dit(false, 'src/argentRepartitions.js se charge', e.message); return; }
  try { SV = await imp('src/statsVentes.js'); LV = await imp('src/lieuxVentes.js'); VR = await imp('api/_lib/ventes-regle.js'); } catch (e) { dit(false, 'les règles voisines se chargent', e.message); return; }
  const { repartitionMarques, repartitionPays, CLE_AUTRES, CLE_INCONNUE } = R;
  const MAINT = new Date(2026, 11, 21, 15, 0, 0).getTime();
  const b = SV.bornesPeriode('mois', MAINT);
  const jour = (d, h = 12) => new Date(2026, 11, d, h).getTime();
  // Ventes inventées de décembre (+ une de novembre, hors période). Le titre de la vente 5 dit « Nike » mais sa marque captée est vide.
  const marques = ['Nike', 'Adidas', 'New Balance', 'Asics', 'Puma', 'Salomon', 'Vans', 'Reebok'];
  const lignes = [], items = {}, txn = {};
  marques.forEach((m, i) => {
    const tx = String(1000 + i);
    lignes.push({ plateforme: 'Vinted', ts: jour(2 + i), eur: 100 - i * 7.5, compte: 'alice', uid: '1', tx, titre: 'Paire ' + m });
    txn[tx] = { item: 'it' + i, cc: i % 3 === 0 ? 'FR' : i % 3 === 1 ? 'IT' : 'BE' };
    items['it' + i] = { id: 'it' + i, brand: i === 1 ? ' adidas ' : m };
  });
  lignes.push({ plateforme: 'Vinted', ts: jour(12), eur: 43.21, compte: 'alice', tx: '2000', titre: 'Nike Air Max 90' });   // sans annonce lue
  txn['2000'] = { cc: 'ES' };
  lignes.push({ plateforme: 'Vinted', ts: jour(13), eur: 20, compte: 'alice', tx: '2001' });                 // ni annonce, ni pays
  lignes.push({ plateforme: 'Leboncoin', ts: jour(14), eur: 55, compte: 'lbc1', tx: 'L1' });                 // Leboncoin : ni marque ni pays
  lignes.push({ plateforme: 'eBay', ts: jour(15), eur: 61.5, compte: 'eb', tx: 'E1' });
  lignes.push({ plateforme: 'Vinted', ts: new Date(2026, 10, 28, 12).getTime(), eur: 999, compte: 'alice', tx: '3000' });   // novembre
  items['it3'].brand = 'Asics';
  // Asics a une deuxième vente (pour l'ordre et le compte).
  lignes.push({ plateforme: 'Vinted', ts: jour(16), eur: 12.34, compte: 'alice', tx: '1003b' });
  txn['1003b'] = { item: 'it3', cc: 'FR' };
  const extras = { txn, items };
  const ebay = [{ orderId: 'E1', fulfillmentStartInstructions: [{ shippingStep: { shipTo: { contactAddress: { countryCode: 'DE', city: 'Berlin' } } } }] }];
  const V = SV.venduPeriode(lignes, b);
  const caCts = Math.round(V.eur * 100);

  // R1 · R3
  const M = repartitionMarques({ lignes, extras, releve: null, de: b.de, a: b.a });
  dit(M.etat === 'lu' && M.total === caCts && M.c === caCts, 'R1 somme des parts « Par marque » = le vendu de la période (' + (caCts / 100) + ' €), au centime', [M.total, M.c, caCts]);
  dit(M.n === V.n, 'R1 même nombre de ventes que la tuile « Vendu »', [M.n, V.n]);
  const k = M.parts.map((p) => p.k);
  dit(M.parts.filter((p) => !p.neutre).length === 6 && k.includes(CLE_AUTRES) && k[k.length - 1] === CLE_INCONNUE, 'R3 6 marques, puis « Autres », puis « Marque inconnue »', k);
  const autres = M.parts.find((p) => p.k === CLE_AUTRES);
  dit(autres && autres.membres.length === 2 && autres.n === 2, 'R3 « Autres » garde ses 2 marques (rien ne se perd)', autres);
  dit(M.parts.find((p) => p.k === 'adidas') && M.parts.find((p) => p.k === 'adidas').nom === 'adidas', 'R2 « adidas » lu tel que capté (espaces retirés), rangé sans casse', M.parts.map((p) => p.nom));
  // R2
  const inc = M.parts.find((p) => p.k === CLE_INCONNUE);
  dit(inc && inc.n === 4 && inc.ventes.some((v) => v.tx === '2000'), 'R2 la vente au titre « Nike Air Max 90 » sans annonce lue ⇒ « Marque inconnue », jamais Nike (4 inconnues : sans annonce ×2, Leboncoin, eBay)', inc);
  const nike = M.parts.find((p) => p.k === 'nike');
  dit(nike && nike.n === 1 && nike.v === 10000, 'R2 « Nike » = la seule vente dont l’annonce captée dit Nike (100 €)', nike);
  const asics = M.parts.find((p) => p.k === 'asics');
  dit(asics && asics.n === 2 && asics.v === 7750 + 1234, 'R2 deux ventes de la même annonce captée Asics, sommées', asics);
  dit(M.parts.every((p, i, t) => i === 0 || t[i - 1].neutre || p.neutre || t[i - 1].v >= p.v), 'R3 parts rangées de la plus grosse à la plus petite', M.parts.map((p) => p.v));
  // Pas su / en cours
  dit(repartitionMarques({ lignes: null, extras }).etat === 'passu' && repartitionMarques({ lignes: undefined, extras }).etat === 'encours' && repartitionMarques({ lignes, extras: undefined }).etat === 'encours',
    'R1 ventes pas lues ⇒ « pas su » (jamais 0 €) ; en cours ⇒ en cours');
  const MX = repartitionMarques({ lignes, extras: null, de: b.de, a: b.a });
  dit(MX.etat === 'lu' && MX.parts.length === 1 && MX.parts[0].k === CLE_INCONNUE && MX.total === caCts, 'R2 annonces pas lues ⇒ tout en « Marque inconnue », le total reste le vendu');

  // R4 bénéfice
  const releve = [
    ['Vinted', 'alice', '1000', jour(2), 100, 40, 5, 't'],
    ['Vinted', 'alice', '1002', jour(4), 85, null, 5, 't'],
    ['Vinted', 'alice', '1004', jour(6), 70, 90, 5, 't'],            // à perte
    ['eBay', 'eb', 'ebay:E1', jour(15), 61.5, 30, 0, 't'],
  ];
  const B = repartitionMarques({ lignes, extras, releve, de: b.de, a: b.a, mesure: 'benef' });
  dit(B.nCouvert === 3 && B.n === V.n, 'R4 couverture : 3 ventes au prix d’achat connu sur ' + V.n + ' (le prix vide ne compte pas pour 0)', [B.nCouvert, B.n]);
  dit(B.total === (10000 - 4000) + (7000 - 9000) + (6150 - 3000), 'R4 bénéfice = vente − achat sur les seules ventes couvertes (60 − 20 + 31,50 = 71,50 €)', B.total);
  const puma = B.parts.find((p) => p.k === 'puma');
  dit(puma && puma.v === -2000 && puma.pct == null, 'R4 une marque à perte reste dite (−20 €), sans pourcentage inventé', puma);
  dit(B.c === caCts, 'R4 le vendu de référence ne change pas avec la bascule', [B.c, caCts]);

  // R5 pays
  const P = repartitionPays({ lignes, paysVinted: txn, ebay, de: b.de, a: b.a });
  dit(P.etat === 'lu' && P.total === caCts, 'R5 somme des parts « Ventes par pays » = le vendu de la période', [P.total, caCts]);
  const pi = P.parts.find((p) => p.k === CLE_INCONNUE);
  dit(pi && pi.n === 2, 'R5 « Pays inconnu » : la vente sans pays lu et la vente Leboncoin (jamais devinées)', pi);
  dit(P.parts.some((p) => p.k === 'DE' && p.v === 6150) && P.parts.some((p) => p.k === 'ES' && p.v === 4321), 'R5 eBay : l’adresse de livraison (DE) ; Vinted : le pays lu de l’acheteur (ES)', P.parts.map((p) => [p.k, p.v]));
  const L = LV.lieuxVentes({ lignes, paysVinted: txn, ebay, de: b.de, a: b.a });
  const memes = L.pays.every((x) => { const p = P.parts.find((q) => q.k === x.pays); return p && p.v === x.c && p.n === x.n; });
  dit(L.etat === 'lu' && memes && L.c === P.total && L.sansLieu.n === pi.n, 'R5 les bulles de la carte et l’anneau portent les MÊMES montants par pays', L.pays.map((x) => [x.pays, x.c]));

  // R6 période et comptes écartés
  dit(!M.parts.some((p) => p.ventes.some((v) => v.tx === '3000')) && !P.parts.some((p) => p.ventes.some((v) => v.tx === '3000')), 'R6 la vente de novembre n’entre dans aucune part de décembre');
  const sansAlice = lignes.filter((l) => l.compte !== 'alice');   // la coque retire un compte écarté AVANT (ventesFaites, `cachee`)
  const MA = repartitionMarques({ lignes: sansAlice, extras, de: b.de, a: b.a });
  dit(MA.total === Math.round(SV.venduPeriode(sansAlice, b).eur * 100) && MA.parts.every((p) => p.ventes.every((v) => v.plateforme !== 'Vinted')), 'R6 compte écarté (retiré par la coque) : absent de toutes les parts');
  const stats = sansCom(lire('src/ecrans/Stats.jsx'));
  dit(/function RepartitionsArgentBranche[\s\S]{0,200}liveStats\.venduPasSu \? null : liveStats\.venduLignes/.test(stats), 'R6 l’écran lit LA population de la tuile (`liveStats.venduLignes`, comptes écartés déjà retirés)');
  dit(/bornesPeriode\(periode, Date\.now\(\)\)/.test(stats) && /<RepartitionsArgentBranche[^>]*periode=\{periodeVue\}/.test(stats)
    // (24 déc., stats-retouches) Depuis le 21 déc. (« Statistiques s'ouvre directement sur Ventes | Achats »), le téléphone rend la MÊME
    // page que l'ordinateur (`return pageAvant`) : une seule carte, sur `periodeVue`. S'il revient une page à part, elle suit `fenV4`.
    && (/<RepartitionsArgentBranche[^>]*periode=\{fenV4\}/.test(stats) || /void fenV4;[^\n]*\n\s*return pageAvant;/.test(stats)),
    'R6 la carte et les anneaux suivent le sélecteur d’Argent (`periodeVue` ; téléphone : la même page, ou `fenV4` sur une page à part)');

  // R7 eBay
  const e = (d, f, cur = 'EUR') => ({ paymentSummary: { totalDueSeller: { value: String(d), currency: cur } }, totalMarketplaceFee: { value: String(f), currency: cur } });
  dit(VR.montantRecuEbay(e(80, 10.5)).eur === 69.5, 'R7 eBay : reçu = totalDueSeller − frais (80 − 10,50 = 69,50 €)', VR.montantRecuEbay(e(80, 10.5)));
  const usd = VR.montantRecuEbay(e(80, 10.5, 'USD'));
  dit(usd.eur == null && /devise/.test(usd.raison), 'R7 eBay en dollars : écartée, la raison dite (jamais convertie)', usd);
  dit(VR.montantRecuEbay({ paymentSummary: { totalDueSeller: { value: '80', currency: 'EUR' } } }).eur == null, 'R7 eBay sans frais lus : écartée (« pas su » n’est pas 0)');

  // R8 le code
  const ra = sansCom(lire('src/RepartitionsArgent.jsx')), cv = sansCom(lire('src/CarteVentes.jsx'));
  dit(/centre=\{String\(nMarques\)\}/.test(ra) && /centre=\{String\(nPays\)\}/.test(cv), 'R8 le centre des anneaux dit un nombre de marques / de pays, jamais le total (déjà en haut d’Argent)');
  dit(/bornes=\{bornesCarte\}/.test(ra) && /bornesFixes \? null : <SegmenteBase/.test(cv), 'R8 la carte prend la période d’Argent (plus son propre « 12 mois »)');
  dit(/bornesFixes \? '' : tr\('fc\.nVentes'/.test(cv), 'R8 le nombre de ventes de la période n’est pas réécrit sous la carte (il est en haut)');
  dit(!/title|titre/.test((ra.match(/marqueCaptee[\s\S]{0,40}/) || [''])[0]) && !/\.titre|\.title/.test((lire('src/argentRepartitions.js').match(/export function marqueCaptee[\s\S]*?\n}/) || [''])[0]), 'R8 `marqueCaptee` ne lit jamais le titre');
  const fr = Object.values(await imp('src/i18n/langues/fr/statsAchats.js').then((m) => m.default || {}).catch(() => ({}))).map((v) => (typeof v === 'string' ? v : JSON.stringify(v))).join('\n');
  dit(fr && !/encaiss/i.test(fr), 'R8 aucun texte ajouté ne dit « encaissé »');
  const app = lire('src/App.jsx');
  dit(/12[.,]4/.test((app.match(/const tauxUrssaf\s*=[\s\S]{0,400}/) || [''])[0]) || /TAUX_URSSAF[^\n]{0,80}12\.4/.test(app), 'R8 URSSAF : 12,4 % par défaut');
  const tx = lire('src/i18n/langues/fr/statsAchats.js');
  dit(/"rep\.paysInconnu": "Pays inconnu"/.test(tx) && /"rep\.marqueInconnue": "Marque inconnue"/.test(tx), 'R8 les mots « Pays inconnu » et « Marque inconnue »');
  console.log(`\n${ko ? '❌' : '✅'} audit-argent-verite : ${ok} vert(s), ${ko} rouge(s)`);
  process.exitCode = ko ? 1 : 0;
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
