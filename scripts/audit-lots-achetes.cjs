#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — SUIVI DES LOTS ACHETÉS (17 déc., src/lotsAchetes.js)
//        node scripts/audit-lots-achetes.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// Julien : « Suivi des lots achetés » — « 210 € récupérés sur 300 € ». EXÉCUTE la règle (aucun libellé jugé) :
//   I. un article est dans un lot par IDENTITÉ seulement (`buyFromId`) : 50 articles identiques (titre, marque, taille,
//      photo) ⇒ seul celui relié est dans le lot ; une vente se range sur SON article par identité, jamais par titre ;
//   P. le prix du lot n'est JAMAIS divisé : aucune ligne ne porte de part, l'ajout d'un article ne pose aucun prix ;
//   R. « récupéré » = l'argent REÇU (la sortie de `ventesDeclarables`) ; un montant pas lu ⇒ total PARTIEL + « N ventes sans
//      montant », jamais 0 € ; dates de versement illisibles ⇒ sans montant ; rien lu ⇒ « pas su », jamais « 0 € » ;
//   B. « remboursé » dès que le reçu atteint le prix ; bénéfice seulement tout vendu ET chaque montant connu ;
//   G. l'ajout se fait sur SON toucher (`confirme`), ne déplace jamais un article relié à un autre achat ;
//   C. la coque : la feuille est chargée à la demande, le suivi passe par CES fonctions, la fiche dit « Fait partie du lot ».
// --prouve : chaque mutation DOIT rougir. Sur origin/main (module absent) l'audit est rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const R = path.join(__dirname, '..');
const MUTS = {
  'titre-ressemble': ["          : (str(v.numero) && parNum.get(cleNum(v.numero))) || '';", "          : (str(v.numero) && parNum.get(cleNum(v.numero))) || ((Array.isArray(articles) ? articles : []).find((a) => a && v.titre && str(a.titre) === str(v.titre)) || {}).cle || '';"],
  'lot-par-titre': ["  for (const [k, e] of Object.entries(fiches)) if (estObjet(e) && txDe(e.buyFromId) === t)", "  const tt = (Object.values(fiches).find((e) => estObjet(e) && txDe(e.buyFromId) === t) || {}).title;\n  for (const [k, e] of Object.entries(fiches)) if (estObjet(e) && (txDe(e.buyFromId) === t || (tt && e.title === tt)))"],
  'prix-divise': ["    lignes.push({ cle: str(a.cle), numero: str(a.numero), titre: str(a.titre), photo: str(a.photo), etat,", "    lignes.push({ partC: prix != null ? Math.round(prix / arts.length) : null, cle: str(a.cle), numero: str(a.numero), titre: str(a.titre), photo: str(a.photo), etat,"],
  'sans-montant-zero': ["else if (v.etat === 'attente') attente++; else sansMontant++; }", "else if (v.etat === 'attente') attente++; else {} }"],
  'vendu-sans-vente-oublie': ["      if (!l.length) sansMontant++;\n", "\n"],
  'ensemble-compte-double': ["  for (const v of vs) { if (v.etat === 'recu') { nRecus++; recupereC += v.recuC; }", "  for (const v of vs) { if (v.etat === 'recu') { nRecus += Math.max(1, v.cles.length); recupereC += v.recuC * Math.max(1, v.cles.length); }"],
  'case-ecrasee': ["if (Number.isInteger(k) && k >= 1 && k <= 999 && !prises.has(k)", "if (false && Number.isInteger(k) && k >= 1 && k <= 999 && !prises.has(k)"],
  'photo-ambigue': ["  return [...parFichier.values()].filter((l) => l.length === 1).map((l) => ({ ...l[0], sur: true }));", "  return [...parFichier.values()].map((l) => ({ ...l[0], sur: true }));"],
  'photo-ressemble': ["    if (!k || !fichiers.has(k)) continue;", "    if (!k) continue;"],
  'recherche-pas-recente': ["  }).sort((a, b) => (Date.parse(b.at || '') || 0) - (Date.parse(a.at || '') || 0) || num(b.numero) - num(a.numero));", "  });"],
  'cases-sans-nombre': ["  const total = Math.max(Number.isInteger(nCases) && nCases > 0 ? Math.min(nCases, 999) : 0, maxPrise, arts.length + orphelines.length);", "  const total = Math.max(maxPrise, arts.length + orphelines.length);"],
  'rien-lu-zero': ["  if (!Array.isArray(articles) || !Array.isArray(ventes)) return { etat: 'passu', prixC: prix };", "  if (!Array.isArray(ventes)) ventes = []; if (!Array.isArray(articles)) articles = [];"],
  'rembourse-trop-tot': ["  const rembourse = prix == null || prix <= 0 ? null : recupereC >= prix;", "  const rembourse = prix == null || prix <= 0 ? null : recupereC * 2 >= prix;"],
  'benefice-incomplet': ["  const beneficeC = prix != null && toutVendu && complet && attente === 0 ? recupereC - prix : null;", "  const beneficeC = prix != null && toutVendu && attente === 0 ? recupereC - prix : null;"],
  'benefice-pas-tout-vendu': ["  const beneficeC = prix != null && toutVendu && complet && attente === 0 ? recupereC - prix : null;", "  const beneficeC = prix != null && complet && attente === 0 ? recupereC - prix : null;"],
  'versement-illisible-recu': ["  if (!idx) return { etat: 'sansMontant', recuC: null };", "  if (!idx) return { etat: 'recu', recuC: 0 };"],
  'ajout-sans-clic': ["  if (confirme !== true) return null;\n  const tx = txDe(achat && achat.transaction_id); if (!tx) return null;\n  const x = estObjet(entree)", "  const tx = txDe(achat && achat.transaction_id); if (!tx) return null;\n  const x = estObjet(entree)"],
  'ajout-pose-prix': ["  return { buyFromId: tx, buyFrom: {", "  return { buyPrice: achat && achat.price ? String(achat.price.amount) : '', buyFromId: tx, buyFrom: {"],
  'ajout-deplace': ["  if (txDe(x.buyFromId) && txDe(x.buyFromId) !== tx) return null;", ''],
  'num-ambigu-devine': ["    parNum.set(k, parNum.has(k) ? '' : str(a.cle));", "    parNum.set(k, str(a.cle));"],
};
if (process.argv.includes('--prouve')) {
  let n = 0;
  for (const k of Object.keys(MUTS)) {
    let code = 0; try { execFileSync(process.execPath, [__filename, '--mutation=' + k], { stdio: 'pipe' }); } catch (e) { code = e.status; }
    console.log(`${code === 1 ? '✅' : '❌'} mutation « ${k} » ⇒ ${code === 1 ? 'ROUGE' : 'pas attrapée (' + code + ')'}`); if (code === 1) n++;
  }
  console.log(`${n}/${Object.keys(MUTS).length} mutations attrapées`); process.exit(n === Object.keys(MUTS).length ? 0 : 1);
}
let SRC = path.join(R, 'src');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1];
if (MUT) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'lots-'));
  fs.mkdirSync(path.join(d, 'src'));
  fs.copyFileSync(path.join(R, 'src', 'lotsAchetes.js'), path.join(d, 'src', 'lotsAchetes.js'));
  const f = path.join(d, 'src', 'lotsAchetes.js');
  const [de, vers] = MUTS[MUT]; const s = fs.readFileSync(f, 'utf8');
  if (!s.includes(de)) { console.log('motif introuvable : ' + MUT); process.exit(2); }
  fs.writeFileSync(f, s.replace(de, vers)); SRC = path.join(d, 'src');
  console.log('⚠️  MUTATION « ' + MUT + ' » — doit rougir');
}
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + d)); };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

(async () => {
  let L;
  try { L = await import(require('url').pathToFileURL(path.join(SRC, 'lotsAchetes.js')).href); }
  catch (e) { dit(false, 'src/lotsAchetes.js se charge', e.message); console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(1); }
  const cleNum = (n) => String(n == null ? '' : n).toUpperCase().replace(/\s+/g, '').replace(/^([A-Z]*)0+(?=\d)/, '$1');
  const LOT = '7700000001', AUTRE = '7700000002';
  const achat = { transaction_id: LOT, title: 'Lot 3 paires Adidas', price: { amount: '300.00', currency_code: 'EUR' }, status: 'Commande finalisée' };

  console.log('\n── I. Identité : 50 articles identiques, un seul relié');
  {
    const fiches = {};
    for (let i = 1; i <= 50; i++) fiches['90' + String(i).padStart(4, '0')] = { numero: String(i), title: 'Adidas Spezial noir taille 42', brand: 'Adidas', size: '42', photo: 'https://img/a.jpg' };
    fiches['900007'].buyFromId = LOT;
    const arts = L.articlesDuLot(LOT, { fiches, saleOv: {} });
    dit(Array.isArray(arts) && arts.length === 1 && arts[0].cle === 'f:900007', 'I1 50 articles identiques : seul l’article relié par `buyFromId` est dans le lot', JSON.stringify(arts && arts.map((a) => a.cle)));
    dit(L.articlesDuLot(LOT, { fiches: undefined, saleOv: {} }) === null, 'I2 fiches pas lues ⇒ null (pas su), jamais une liste vide');
    // Une vente d'un des 49 autres articles (même titre) arrive par erreur dans la liste : elle ne se range sur AUCUN article du lot.
    const r = L.rattacherVentes([{ id: 'vinted:1', etat: 'recu', recuC: 9000, saleTx: '555', itemId: '900008', numero: '8', titre: 'Adidas Spezial noir taille 42' }], arts, cleNum);
    dit(r.length === 1 && r[0].cle === '', 'I3 une vente au même titre, autre annonce et autre N° : rangée sur AUCUN article (« pas su lequel »)', JSON.stringify(r));
    const r2 = L.rattacherVentes([{ id: 'vinted:2', etat: 'recu', recuC: 9000, itemId: '900007' }], arts, cleNum);
    dit(r2[0].cle === 'f:900007', 'I4 la vente de SON annonce (`item_id`) : rangée sur son article');
    const s = L.suiviLot({ prixC: 30000, articles: arts.map((a) => ({ ...a, etat: 'enLigne' })), ventes: r });
    dit(s.etat === 'lu' && s.n === 2 && s.vendus === 1 && s.enStock === 1 && s.lignes.some((l) => l.cle === '' && l.venteId === 'vinted:1'), 'I5 une vente du lot sans article su : comptée à part (ligne à elle), l’article en ligne reste en stock');
    // Deux articles du lot sous le même N° (doublon) : une vente à ce N° n'est rangée sur aucun des deux.
    const amb = [{ cle: 'f:a', numero: '12' }, { cle: 'f:b', numero: '012' }];
    dit(L.rattacherVentes([{ id: 'ebay:1', etat: 'recu', recuC: 1, numero: '12' }], amb, cleNum)[0].cle === '', 'I6 deux articles du lot au même N° : la vente n’est rangée sur aucun (jamais devinée)');
    dit(L.rattacherVentes([{ id: 'ebay:2', etat: 'recu', recuC: 1, cleFiche: 'f:b', numero: '12' }], amb, cleNum)[0].cle === 'f:b', 'I7 la fiche UNIQUE de son N° désignée par la coque : rangée sur elle');
    dit(L.estLotSuivi({ achatEstLot: false, articles: arts }) === false && L.estLotSuivi({ achatEstLot: true, articles: arts }) === true && L.estLotSuivi({ articles: [{}, {}] }) === true,
      'I8 un lot : la règle d’Achats (titre, transaction, déclaré) ou deux articles reliés au même achat');
  }

  console.log('\n── R. Récupéré = l’argent reçu ; partiel dit ; rien lu ≠ 0');
  const arts3 = [{ cle: 'f:1', numero: '1', titre: 'A', etat: 'vendu' }, { cle: 'f:2', numero: '2', titre: 'B', etat: 'enLigne' }, { cle: 'f:3', numero: '3', titre: 'C', etat: 'pasEnLigne' }];
  {
    const s = L.suiviLot({ prixC: 30000, articles: arts3, ventes: [{ id: 'vinted:1', cle: 'f:1', etat: 'recu', recuC: 21000 }] });
    dit(s.recupereC === 21000 && s.prixC === 30000 && s.vendus === 1 && s.enStock === 1 && s.pasEnLigne === 1 && s.rembourse === false && s.resteC === 9000,
      'R1 « 210 € récupérés sur 300 € » : 1 vendu, 1 en stock, 1 pas en ligne, 90 € à récupérer', JSON.stringify(s));
    const s2 = L.suiviLot({ prixC: 30000, articles: arts3.map((a) => ({ ...a, etat: 'vendu' })), ventes: [{ id: 'vinted:1', cle: 'f:1', etat: 'recu', recuC: 21000 }, { id: 'ebay:9', cle: 'f:2', etat: 'sansMontant' }] });
    dit(s2.recupereC === 21000 && s2.sansMontant === 2 && s2.complet === false && s2.beneficeC === null,
      'R2 une vente au montant pas lu + un vendu sans vente retrouvée : somme connue gardée, « 2 ventes sans montant », pas de bénéfice', JSON.stringify({ r: s2.recupereC, sm: s2.sansMontant, b: s2.beneficeC }));
    dit(L.suiviLot({ prixC: 30000, articles: arts3, ventes: null }).etat === 'passu' && L.suiviLot({ prixC: 30000, articles: null, ventes: [] }).etat === 'passu', 'R3 ventes ou articles pas lus ⇒ « pas su » (jamais « 0 € récupérés »)');
    dit(L.suiviLot({ prixC: 30000, articles: undefined, ventes: [] }).etat === 'encours', 'R4 lecture en cours ⇒ « en cours »');
    const idx = L.indexRecus({ lignes: [{ id: 'vinted:1', eur: 52.4 }], aDater: [{ id: 'vinted:2', eur: 10 }], ecartees: [{ id: 'vinted:3', manque: true }] });
    dit(L.etatArgentVente('vinted:1', idx).recuC === 5240 && L.etatArgentVente('vinted:2', idx).etat === 'recu', 'R5 une ligne datée ET une ligne « à dater » de `ventesDeclarables` : versées, montant compté au centime');
    dit(L.etatArgentVente('vinted:3', idx).etat === 'sansMontant' && L.etatArgentVente('vinted:4', idx, { finalisee: true }).etat === 'sansMontant' && L.etatArgentVente('vinted:5', idx).etat === 'attente',
      'R6 écartée (prix pas lu) ou finalisée sans ligne ⇒ sans montant ; pas finalisée ⇒ pas encore versée');
    dit(L.indexRecus(null) === null && L.etatArgentVente('vinted:1', null).etat === 'sansMontant', 'R7 dates de versement illisibles (`declarables === null`) ⇒ sans montant, jamais « reçu 0 € »');
    const s3 = L.suiviLot({ prixC: 30000, articles: arts3, ventes: [{ id: 'vinted:1', cle: 'f:1', etat: 'attente' }] });
    dit(s3.recupereC === 0 && s3.attente === 1 && s3.vendus === 1 && s3.sansMontant === 0, 'R8 vendu pas encore versé : rien de récupéré, « 1 vente pas encore versée »');
    const s4 = L.suiviLot({ prixC: 30000, articles: arts3, ventes: [{ id: 'vinted:1', cle: 'f:1', etat: 'recu', recuC: 1000 }, { id: 'vinted:1', cle: 'f:1', etat: 'recu', recuC: 1000 }] });
    dit(s4.recupereC === 1000, 'R9 une vente lue deux fois (même identité) : comptée une fois');
  }

  console.log('\n── P. Le prix du lot n’est jamais divisé');
  {
    const s = L.suiviLot({ prixC: 30000, articles: arts3, ventes: [] });
    const parts = new Set([10000, Math.round(30000 / 3)]);
    const fautif = s.lignes.find((l) => Object.entries(l).some(([k, v]) => /part|prix|cout|achat/i.test(k) || (typeof v === 'number' && parts.has(v))));
    dit(!fautif, 'P1 aucune ligne d’article ne porte une part du prix (ni champ « part/prix/coût », ni 300 € / 3)', JSON.stringify(fautif));
    const e = { numero: '4', title: 'D', buyPrice: '' };
    const w = L.ecritureAjoutLot(e, achat, { confirme: true });
    dit(w && w.buyFromId === LOT && w.buyFrom.lot === true && !('buyPrice' in w) && w.buyFrom.price === null, 'P2 « Ajouter au lot » : le lien et `lot: true`, AUCUN prix posé (ni entier ni part)', JSON.stringify(w));
    const w2 = L.ecritureAjoutLot({ numero: '5', buyPrice: '42' }, achat, { confirme: true });
    dit(w2 && !('buyPrice' in w2), 'P3 un prix déjà saisi par lui n’est pas touché');
  }

  console.log('\n── B. Remboursé, bénéfice');
  {
    const tous = arts3.map((a) => ({ ...a, etat: 'vendu' }));
    const v = [{ id: 'a', cle: 'f:1', etat: 'recu', recuC: 15000 }, { id: 'b', cle: 'f:2', etat: 'recu', recuC: 15000 }];
    const s1 = L.suiviLot({ prixC: 30000, articles: arts3, ventes: v });
    dit(s1.rembourse === true && s1.beneficeC === null && s1.resteC === 0, 'B1 300 € reçus sur 300 € avec un article encore à vendre : « remboursé ✓ », pas de bénéfice (pas tout vendu)');
    const s2 = L.suiviLot({ prixC: 30000, articles: tous, ventes: [...v, { id: 'c', cle: 'f:3', etat: 'recu', recuC: 9000 }] });
    dit(s2.toutVendu && s2.complet && s2.beneficeC === 9000, 'B2 tout vendu, chaque montant connu : bénéfice 90 € (390 − 300)', JSON.stringify({ b: s2.beneficeC }));
    const s3 = L.suiviLot({ prixC: 30000, articles: tous, ventes: [...v, { id: 'c', cle: 'f:3', etat: 'sansMontant' }] });
    dit(s3.beneficeC === null && s3.rembourse === true, 'B3 tout vendu mais un montant pas lu : bénéfice « — », remboursé reste vrai (le connu suffit)');
    const s4 = L.suiviLot({ prixC: 30000, articles: arts3, ventes: [{ id: 'a', cle: 'f:1', etat: 'recu', recuC: 16000 }] });
    dit(s4.rembourse === false, 'B4 160 € sur 300 € : pas remboursé');
    dit(L.suiviLot({ prixC: null, articles: arts3, ventes: [] }).rembourse === null, 'B5 prix du lot pas lu ⇒ remboursé « pas su » (null)');
    dit(L.pctRecupere(s4) === 53 && L.pctRecupere(s1) === 100 && L.pctRecupere({ etat: 'passu' }) === null, 'B6 la barre : 53 %, plafonnée à 100 %, « pas su » ⇒ aucune barre');
  }

  console.log('\n── G. L’ajout : SON toucher, jamais un déplacement silencieux');
  {
    dit(L.ecritureAjoutLot({ numero: '4' }, achat, {}) === null, 'G1 sans `confirme: true` ⇒ rien');
    dit(L.ecritureAjoutLot({ numero: '4', buyFromId: AUTRE }, achat, { confirme: true }) === null, 'G2 un article relié à un AUTRE achat n’est pas déplacé (il délie d’abord)');
    dit(!!L.ecritureAjoutLot({ numero: '4', buyFromId: LOT }, achat, { confirme: true }), 'G3 déjà dans CE lot : l’écriture reste la même (idempotente)');
    const l = L.lotDeLArticle({ buyFromId: LOT, buyFrom: { title: 'Lot 3 paires Adidas', lot: true } }, { fiches: { a: { buyFromId: LOT } }, saleOv: {} });
    dit(l && l.tx === LOT && l.n === 1 && l.titre === 'Lot 3 paires Adidas', 'G4 la fiche : « Fait partie du lot … » (lien marqué lot)');
    dit(L.lotDeLArticle({ buyFromId: AUTRE }, { fiches: { a: { buyFromId: AUTRE } }, saleOv: {} }) === null, 'G5 un achat simple (un article, rien de déclaré) : pas de « lot » dans la fiche');
  }

  console.log('\n── K. Les cases (maquette : « un lot de 4 = 4 cases »)');
  {
    const A = [{ cle: 'f:a', numero: '1', lotCase: 3, etat: 'enLigne', afficheC: 9500 }, { cle: 'f:b', numero: '2', etat: 'vendu' }, { cle: 'f:c', numero: '3', etat: 'vendu' }];
    const c = L.casesDesArticles(A);
    dit(c.get('f:a') === 3 && c.get('f:b') === 1 && c.get('f:c') === 2 && L.caseLibre(A) === 4, 'K1 la case posée par lui est gardée (N°1 en case 3) ; les autres prennent les premières libres ; la suivante libre est la 4');
    const s = L.suiviLot({ prixC: 30000, nCases: 4, articles: A, ventes: [{ id: 'vinted:9', cles: ['f:b', 'f:c'], etat: 'recu', recuC: 16000 }] });
    const types = s.tuiles.map((t) => t.type + ':' + t.cases.join('+'));
    dit(types.join(',') === 'ensemble:1+2,article:3,vide:4', 'K2 4 cases : une vente de 2 articles = UNE tuile (cases 1 et 2), l’article en case 3, la case 4 vide', types);
    dit(s.recupereC === 16000 && s.nRecus === 1 && s.vendus === 2, 'K3 la vente groupée compte UNE fois (160 €, une vente), ses deux articles sont vendus', { r: s.recupereC, n: s.nRecus, v: s.vendus });
    dit(s.nCases === 4 && s.remplies === 3, 'K4 « 3 cases sur 4 »', { n: s.nCases, r: s.remplies });
    const s2 = L.suiviLot({ prixC: 30000, nCases: 2, articles: A, ventes: [] });
    dit(s2.nCases === 3 && !s2.tuiles.some((t) => t.type === 'vide'), 'K5 jamais moins de cases que d’articles reliés (2 cases demandées, 3 articles ⇒ 3)');
    const s3 = L.suiviLot({ prixC: 30000, nCases: 4, articles: A.map((a) => ({ ...a, etat: 'vendu' })), ventes: [{ id: 'x', cles: ['f:a', 'f:b', 'f:c'], etat: 'recu', recuC: 40000 }] });
    dit(s3.beneficeC === null && s3.rembourse === true, 'K6 une case encore vide : pas de bénéfice (tout n’est pas vendu), même remboursé');
    const w = L.ecritureAjoutLot({ numero: '48' }, { transaction_id: '7700000001', title: 'Lot' }, { confirme: true, caseK: 4, at: '2026-12-17T10:00:00Z' });
    dit(w && w.buyFrom.lotCase === 4 && w.buyFrom.lieLe && !('buyPrice' in w), '« Relier la case 4 » : la case écrite sur le lien, aucun prix');
    const r = L.rattacherVentes([{ id: 'v:1', clesFiches: ['f:b', 'f:z'], etat: 'recu', recuC: 1 }], A, cleNum);
    dit(r[0].cles.join(',') === 'f:b', 'K7 une vente de plusieurs articles : seuls ceux du lot sont rangés (identité donnée par la coque)', r);
  }

  console.log('\n── S. « Relier la case N » : chercher, le même achat');
  {
    const libres = [{ cle: 'a', numero: '12', titre: 'Nike Air Max 90 blanc', taille: '42', at: '2026-12-01' }, { cle: 'b', numero: '48', titre: 'Nike Air Max 90 blanc', taille: '43', at: '2026-12-15' }, { cle: 'c', numero: '7', titre: 'Adidas Samba', taille: '42', at: '2026-12-10' }];
    dit(L.filtrerLibres(libres, '').map((x) => x.cle).join(',') === 'b,c,a', 'S1 sans recherche : les plus récents d’abord');
    dit(L.filtrerLibres(libres, 'air max 43').map((x) => x.cle).join(',') === 'b' && L.filtrerLibres(libres, 'N° 7').map((x) => x.cle).join(',') === 'c', 'S2 recherche par modèle + taille, ou par N°');
    const ph = [{ cle: 'a', photo: 'https://i/x/f1.jpg?s=1' }, { cle: 'b', photo: 'https://i/x/f2.jpg' }, { cle: 'c', photo: 'https://i/x/f2.jpg?s=9' }, { cle: 'd', photo: 'https://i/x/f3.jpg' }];
    const cp = (u) => String(u).split('?')[0];
    const k = L.candidatsMemeAchat(ph, ['https://i/x/f1.jpg', 'https://i/x/f2.jpg'], cp);
    dit(k.length === 1 && k[0].cle === 'a' && k[0].sur === true, 'S3 « Du même achat » : la photo EXACTE d’un fichier de l’achat ; un fichier porté par deux articles n’en désigne aucun', k);
    dit(L.candidatsMemeAchat(ph, [], cp).length === 0, 'S4 aucune photo d’achat lue : aucun candidat (jamais une ressemblance)');
  }

  console.log('\n── C. La coque');
  {
    const cpt = sansCommentaires(lire('src/ecrans/Comptabilite.jsx'));
    const app = sansCommentaires(lire('src/App.jsx'));
    const fiche = sansCommentaires(lire('src/natif/ecrans/Fiche.jsx'));
    dit(/const LotAchete = aLaDemande\(\(\) => import\('\.\.\/natif\/ecrans\/LotAchete\.jsx'\)\)/.test(cpt) && !/import LotAchete from/.test(cpt), 'C1 la feuille « Suivi du lot » est chargée à la demande');
    dit(/suiviLot\(\{ prixC: p\.prixC, nCases:[^}]*articles, ventes: vs \}\)/.test(cpt) && /rattacherVentes\(/.test(cpt) && /indexRecus\(declarables\)/.test(cpt) && /etatArgentVente\(/.test(cpt),
      'C2 la coque passe par CES fonctions (reçu de `ventesDeclarables`, ventes rangées par identité)');
    dit(/ecritureAjoutLot\(numeros\[f\.cle\], a, \{ confirme: true[^}]*caseK/.test(cpt) && /gesteVrm\(auto \? tr\('lotsuivi\.ajouteAuto'/.test(cpt), 'C3 « Relier la case N » écrit la case par un geste annulable ; le sûr (photo exacte) aussi, et le dit');
    const feuille = sansCommentaires(lire('src/natif/ecrans/LotAchete.jsx'));
    dit(!/[Dd]iviser|lotsuivi\.diviser/.test(feuille) && !/onDiviser/.test(cpt.slice(cpt.indexOf('<LotAchete'), cpt.indexOf('/>;', cpt.indexOf('<LotAchete')))), 'C7 la feuille d’un lot ne propose JAMAIS « Diviser » (un lot n’est jamais divisé)');
    dit(/filtrerLibres\(/.test(feuille) && /data-lot-chercher/.test(feuille), 'C8 « Relier la case N » cherche (N°, modèle, taille), les plus récents d’abord');
    dit(/data-achat-lot-suivi=/.test(cpt) && /setLotSuiviTx\(String\(o\.transaction_id\)\)/.test(cpt), 'C4 la rangée d’un achat en lot porte la pastille qui ouvre la feuille');
    dit(/lotDeLArticle\(lienF\.e/.test(app) && /achatRelie\.lot/.test(fiche), 'C5 la fiche d’un article dit « Fait partie du lot … »');
    dit(!/buyPrice/.test(sansCommentaires(lire('src/natif/ecrans/LotAchete.jsx'))), 'C6 la feuille n’écrit ni ne montre aucun prix d’achat par article');
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
