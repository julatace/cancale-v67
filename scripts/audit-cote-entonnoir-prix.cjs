// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — COTE MULTI-SITES, ENTONNOIR TOUS SITES, PRIX eBAY AJUSTÉ AILLEURS (28 nov. 2026, lot cote-entonnoir-prix)
//  Récit : docs/passation/2026-11-28-cote-entonnoir-prix.md. Lecture seule, AUCUNE donnée réelle (tout est fabriqué ici).
//  Exécute les VRAIS modules : src/sneakers/{ventesSites,cote,entonnoir,stockage}.js, src/ebay/automatismes.js,
//  src/prixPartout.js `appliquerPrix`, src/articles/modele.js `PARITE`.
//   C  la cote prend Leboncoin et Vestiaire PAR IDENTITÉ : vente prouvée seulement (`isSeller === true`), annulée
//      écartée, prix pas lu / pas datée / autre devise écartés ET comptés, prix de vente Vestiaire = `sellerPrice` (pas
//      le versé) ; le N° vient de la règle d'identité injectée, JAMAIS du titre ; 50 articles de la même référence ⇒
//      aucune vente reliée à un N° ; couverture par site (pas lu ⇒ `null`, jamais 0) ; `parSite` de la cote.
//   E  l'entonnoir sur les quatre sites : ce qu'un site ne fournit pas (vues Vestiaire) ⇒ `null` (« — ») même si une
//      valeur traîne ; ventes d'un site pas lues ⇒ `null` ; vente par IDENTITÉ `site:id` (le même id sur un autre site
//      ne compte pas) ; taux `null` sur couverture partielle ; `FOURNIT` = `PARITE` (une vérité).
//   P  prix eBay ajusté : +x % sur eBay SEUL (Leboncoin garde son prix dans `appliquerPrix`), jamais sous la base (un
//      plancher respecté le reste), réglage hors des choix ⇒ 0 % ; la règle du plancher n'est pas touchée ; « Prix
//      partout » et « Publier sur… » passent par `prixEbayAjuste` sur eBay seulement.
//   R  les refus du 28 nov. écrits dans CLAUDE.md §3 et rien d'implémenté (Depop, Grailed, Wallapop, Wethenew, StockX,
//      hausse automatique sur favoris).
//  `--mutation` : chaque règle affaiblie dans une copie ⇒ l'audit doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const imp = (f) => import(pathToFileURL(f).href + '?t=' + Date.now() + Math.random());

async function verifier({ snk = path.join(RACINE, 'src/sneakers'), auto = path.join(RACINE, 'src/ebay/automatismes.js'), prix = path.join(RACINE, 'src/prixPartout.js'), silencieux = false } = {}) {
  const fautes = [];
  const dit = (ok, quoi) => { if (!ok) fautes.push(quoi); else if (!silencieux) console.log('  ✓ ' + quoi); };
  const V = await imp(path.join(snk, 'ventesSites.js')), C = await imp(path.join(snk, 'cote.js')), E = await imp(path.join(snk, 'entonnoir.js')), S = await imp(path.join(snk, 'stockage.js'));
  const A = await imp(auto), P = await imp(prix), M = await imp(path.join(RACINE, 'src/articles/modele.js'));
  const now = Date.parse('2026-11-28T12:00:00Z'), j = (n) => new Date(now - n * 86400000).toISOString();

  // ── C : Leboncoin ──
  const lbc = {
    t1: { txId: 't1', isSeller: true, price: 9500, dateVente: j(10), title: 'Nike Dunk DD1391-100 taille 42,5', itemId: 'a1' },
    t2: { txId: 't2', isSeller: true, price: 10500, dateVente: '', title: 'DD1391-100 taille 42,5', itemId: 'a2' },          // datée à la main (vrm_lbc_dates)
    t3: { txId: 't3', isSeller: false, price: 50000, dateVente: j(3), title: 'DD1391-100 achat', itemId: 'a3' },     // un ACHAT
    t4: { txId: 't4', isSeller: null, price: 50000, dateVente: j(3), title: 'DD1391-100 ?', itemId: 'a4' },          // rôle pas lu
    t5: { txId: 't5', isSeller: true, price: 60000, dateVente: j(4), title: 'DD1391-100 annulée', itemId: 'a5', stepStatus: 'cancelled' },
    t6: { txId: 't6', isSeller: true, price: null, dateVente: j(4), title: 'DD1391-100 sans prix', itemId: 'a6' },
    t7: { txId: 't7', isSeller: true, price: 7000, title: 'DD1391-100 n12 pas datée', itemId: 'a7' },
  };
  const numLbc = (v) => (v.itemId === 'a1' ? '7' : '');
  const L = V.ventesLbcCote(lbc, { numeroDe: numLbc, annulee: (o) => o.stepStatus === 'cancelled', dates: { t2: j(20).slice(0, 10) } });
  dit(L.etat === 'lu' && L.ventes.length === 2 && L.ventes.every((v) => v.site === 'leboncoin'), 'C1 Leboncoin : seules les ventes PROUVÉES (isSeller true), non annulées, à prix et date lus');
  dit(L.ecartees.annulees === 1 && L.ecartees.prix === 1 && L.ecartees.date === 1, 'C2 annulée, prix pas lu, pas datée : écartées ET comptées (jamais 0 €)');
  dit(L.ventes.find((v) => v.itemId === 'a2').venduMs === Date.parse(j(20).slice(0, 10) + 'T12:00:00'), 'C3 une vente datée à la main (vrm_lbc_dates) prend SA date');
  dit(L.ventes.find((v) => v.itemId === 'a1').num === '7' && L.ventes.find((v) => v.itemId === 'a2').num === '' && L.sansNum === 1, 'C4 le N° vient de la règle d’identité injectée, sinon rien');
  const L7 = V.ventesLbcCote({ t7: { ...lbc.t7, dateVente: j(2) } }, { numeroDe: () => '' });
  dit(L7.ventes[0].num === '', 'C5 « n12 » dans un titre ne donne JAMAIS un N°');
  dit(V.ventesLbcCote(null).etat === 'passu' && V.ventesLbcCote(undefined).etat === 'lecture', 'C6 pas lu ⇒ « pas su », jamais une liste vide');
  // ── C : Vestiaire ──
  const vc = [
    { id: 'v1', num: '9', productId: 'p1', titre: 'Jordan 1 555088-134 EU 43', prixVente: { valeur: 180, cle: 'sellerPrice', devise: 'EUR' }, montant: { valeur: 150, cle: 'sellerEarning', devise: 'EUR' }, date: j(30) },
    { id: 'v2', num: '', productId: 'p2', titre: '555088-134 EU 43', prixVente: { valeur: 200, cle: 'sellerPrice', devise: 'GBP' }, date: j(30) },
    { id: 'v3', num: '', productId: 'p3', titre: '555088-134', montant: { valeur: 150, cle: 'sellerEarning', devise: 'EUR' }, date: j(30) },
    { id: 'v4', num: '', productId: 'p4', titre: '555088-134', prixVente: { valeur: 190, cle: 'sellerPrice', devise: 'EUR' }, date: j(30), annulee: true },
  ];
  const W = V.ventesVcCote(vc, { annulee: (v) => !!v.annulee, dateDe: (v) => Date.parse(v.date) });
  dit(W.ventes.length === 1 && W.ventes[0].prixC === 18000 && W.ventes[0].num === '9' && W.ventes[0].itemId === 'p1', 'C7 Vestiaire : le PRIX DE VENTE (sellerPrice), pas le versé ; N° et produit par identité');
  dit(W.ecartees.devise === 1 && W.ecartees.prix === 1 && W.ecartees.annulees === 1, 'C8 autre devise, prix de vente pas lu, annulée : écartées et comptées');
  // ── C : ensemble, couverture par site ──
  const vinted = [{ site: 'vinted', prix: 100, venduMs: now - 5 * 86400000, titre: 'DD1391-100 taille 42,5', num: '', itemId: '111' }];
  const T = V.assemblerVentes({ vinted: V.ventesListeCote('vinted', vinted), ebay: V.ventesListeCote('ebay', null), leboncoin: L, vestiaire: W });
  dit(Array.isArray(T.ventes) && T.ventes.length === 4 && T.sites.ebay.etat === 'passu' && T.sites.ebay.n === null && T.sites.leboncoin.n === 2 && T.sites.vestiaire.n === 1, 'C9 un site pas lu ⇒ « pas lu » (n null), les autres cotent quand même');
  const cv = V.couvertureSites(T.sites);
  dit(cv.find((x) => x.site === 'ebay').n === null && cv.find((x) => x.site === 'leboncoin').ecartees === 2, 'C10 la couverture dite par site : pas lu ≠ 0, écartées comptées');
  dit(V.assemblerVentes({ vinted: V.ventesListeCote('vinted', null) }).ventes === null, 'C11 aucun site lu ⇒ ventes null (« pas su »), jamais []');
  const cote = C.coteVRM(T.ventes, { ref: 'DD1391-100', pointure: '42,5' }, { maintenant: now });
  dit(cote.n === 3 && cote.parSite.vinted === 1 && cote.parSite.leboncoin === 2 && cote.medianeC === 10000, 'C12 la cote mêle Vinted et Leboncoin (médiane 100 €), et dit combien vient de chaque site');
  // 50 articles de la même référence : aucune vente reliée à un N°.
  let etat = {}; for (let i = 1; i <= 50; i++) etat = S.poserFiches(etat, [String(i)], { ref: 'DD1391-100', pointure: 'EU 42,5' });
  const lbc50 = {}; for (let i = 0; i < 50; i++) lbc50['x' + i] = { txId: 'x' + i, isSeller: true, price: 9000 + i, dateVente: j(i + 1), title: `Nike Dunk Panda DD1391-100 taille 42,5 n${i + 1}`, itemId: 'b' + i };
  const vc50 = Array.from({ length: 50 }, (_, i) => ({ id: 'w' + i, num: '', productId: 'q' + i, titre: 'DD1391-100 EU 42,5', prixVente: { valeur: 95, cle: 'sellerPrice', devise: 'EUR' }, date: j(i + 1) }));
  const T50 = V.assemblerVentes({ leboncoin: V.ventesLbcCote(lbc50, { numeroDe: () => '' }), vestiaire: V.ventesVcCote(vc50, { dateDe: (v) => Date.parse(v.date) }) });
  const relies = S.avecFiches(T50.ventes, etat);
  dit(T50.ventes.length === 100 && relies.every((v) => v.num === ''), 'C13 50 articles de la même référence : aucune des 100 ventes Leboncoin/Vestiaire ne reçoit un N°');
  const c50 = C.coteVRM(relies, { ref: 'DD1391-100', pointure: '42,5' }, { maintenant: now });
  dit(c50 && !('num' in c50) && !('nums' in c50) && c50.parSite.leboncoin === 50 && c50.parSite.vestiaire === 50, 'C14 la cote de cette référence les compte (modèle), sans rendre aucun N°');

  // ── E : l'entonnoir ──
  const ann = [
    { site: 'vinted', id: '1', titre: 'DD1391-100', vues: 100, favoris: 10 },
    { site: 'leboncoin', id: '1', titre: 'DD1391-100', vues: 40, favoris: 2 },
    { site: 'ebay', id: '55', titre: 'DD1391-100', vues: 20, favoris: 3 },
    { site: 'vestiaire', id: 'p1', titre: 'DD1391-100', vues: 999, favoris: 4 },          // une valeur qui traîne : Vestiaire ne donne pas les vues
  ];
  const vendus = new Set(['leboncoin:1', 'vestiaire:p1']);
  const en = E.entonnoirSites(ann, vendus, { vinted: true, leboncoin: true, ebay: false, vestiaire: true });
  const d = en.find((x) => x.ref === 'DD1391-100');
  // (24 déc.) eBay ne donne pas non plus de vues dans sa liste (PARITE.vues.ebay = 'non', 22 déc.) : ses 20 sortent de la somme.
  dit(d.parSite.vestiaire.vues === null && d.parSite.vestiaire.vuesFournies === false && d.parSite.ebay.vues === null && d.vues === 140 && d.nVues === 2, 'E1 Vestiaire et eBay ne donnent pas les vues ⇒ « — » (null), hors de la somme (140 sur 2 annonces)');
  dit(d.tauxFavoris === null, 'E2 couverture des vues partielle ⇒ taux « — »');
  dit(d.parSite.ebay.ventes === null && d.ventes === 2 && d.nVentesSu === 3 && d.tauxVente === null, 'E3 ventes eBay pas lues ⇒ « — » pour eBay, le total le dit (2 sur 3 annonces connues), taux « — »');
  dit(d.parSite.vinted.ventes === 0 && d.parSite.leboncoin.ventes === 1, 'E4 la vente Leboncoin de l’annonce « 1 » ne compte PAS pour l’annonce Vinted « 1 » (identité site:id)');
  dit(d.favoris === 19 && d.parSite.ebay.favoris === 3, 'E5 favoris de chaque site (observateurs eBay) sommés');
  const enV = E.entonnoirSites(ann, vendus, { vinted: true, leboncoin: true, ebay: true, vestiaire: true }, { site: 'vinted' });
  dit(enV.length === 1 && enV[0].annonces === 1 && Object.keys(enV[0].parSite).join() === 'vinted' && enV[0].tauxFavoris === 0.1, 'E6 filtre par site : seulement ses annonces, taux calculé sur couverture complète');
  const enX = E.entonnoirSites([{ site: 'vestiaire', id: 'p9', titre: 'DD1391-100', vues: null, favoris: null }], new Set(), {});
  dit(enX[0].vues === null && enX[0].favoris === null && enX[0].ventes === null, 'E7 rien lu ⇒ trois « — », jamais 0');
  const P0 = M.PARITE;
  dit(Object.entries(E.FOURNIT).every(([s, f]) => (P0.vues[s] !== 'non') === f.vues && (P0.favoris[s] !== 'non') === f.favoris), 'E8 ce que chaque site fournit = PARITE de src/articles/modele.js (une seule vérité)');

  // ── P : le prix eBay ajusté ──
  const a8 = A.prixEbayAjuste(100, 8), a0 = A.prixEbayAjuste(100, 7), aX = A.prixEbayAjuste('abc', 8);
  dit(a8 && a8.prix === 108 && a8.base === 100 && a8.pct === 8 && a0.prix === 100 && a0.pct === 0 && aX === null, 'P1 +8 % sur 100 € ⇒ 108 € ; un réglage hors des choix ⇒ 0 % ; prix illisible ⇒ rien');
  let jamaisSous = true;
  for (const b of [1, 9.99, 37.5, 59, 100, 249.9, 999]) for (const k of A.MAJORATION_PCT) { const r = A.prixEbayAjuste(b, k); if (!r || r.prix < b) jamaisSous = false; }
  dit(jamaisSous, 'P2 le prix ajusté n’est JAMAIS sous la base (un plancher que la base respecte reste respecté)');
  const pub = { v: 1, at: now, parNum: { '7': [8000, null] } };
  dit(A.plancherEbay(pub, '7', 0).c === 8000, 'P3 la règle du plancher (prix mini, sinon achat + 10 %) n’est pas touchée');
  const recus = [];
  const env = { ebay: async (s, p) => { recus.push(['ebay', p]); return { etat: 'fait' }; }, leboncoin: async (s, p) => { recus.push(['leboncoin', p]); return { etat: 'fait' }; } };
  const sites = [{ cle: 'ebay:1', site: 'ebay', id: '1', prix: 120, mode: 'app', compte: 'principal' }, { cle: 'lbc:1', site: 'leboncoin', id: '1', prix: 120, mode: 'app', compte: 'x' }];
  await P.appliquerPrix({ sites, coches: new Set(['ebay:1', 'lbc:1']), prix: '100', envoyer: env, ajusteEbay: (s, c) => A.prixEbayAjuste(c, 8).prix });
  dit(recus.length === 2 && recus.find((x) => x[0] === 'ebay')[1] === 108 && recus.find((x) => x[0] === 'leboncoin')[1] === 100, 'P4 « Prix partout » : eBay part à 108 €, Leboncoin garde 100 € (sans changer le prix des autres sites)');
  const recus2 = []; env.ebay = async (s, p) => { recus2.push(p); return { etat: 'fait' }; };
  await P.appliquerPrix({ sites, coches: new Set(['ebay:1']), prix: '100', envoyer: env });
  dit(recus2[0] === 100, 'P5 sans le réglage (ou coupé par lui) : le prix tapé, tel quel');
  return fautes;
}

const REFUS = /Refus[ée]s?[^\n]*28 nov[^\n]*Depop[^\n]*Grailed[^\n]*Wallapop[^\n]*Wethenew[^\n]*(hausse[^\n]*favori|favori[^\n]*hausse)[^\n]*StockX/i;
function verifierFichiers({ silencieux = false } = {}, src = null) {
  const fautes = [];
  const dit = (ok, quoi) => { if (!ok) fautes.push(quoi); else if (!silencieux) console.log('  ✓ ' + quoi); };
  const L = (f) => (src && src[f] != null ? src[f] : lire(f));
  const pp = sansCommentaires(L('src/PrixPartout.jsx')), fe = sansCommentaires(L('src/ecrans/Feuilles.jsx')), ag = sansCommentaires(L('src/ecrans/PublierAgent.jsx'));
  dit(/const cibleDe = [^\n]*s\.site === 'ebay' && ajusteEbay/.test(pp) && /const cible = p == null \? null : cibleDe\(s, p\)/.test(pp) && /const cible = cibleDe\(s, p\)/.test(pp) && /onAppliquer\(\{[^\n]*surEtat, ajusteEbay \}\)/.test(pp), 'P6 « Prix partout » : la rangée, la garde et l’envoi eBay lisent le MÊME prix ajusté, eBay seulement');
  dit(/majorationEbay=\{/.test(fe) && /appliquerPrix\(\{[^\n]*gardeConfirme, ajusteEbay \}\)/.test(fe), 'P7 la feuille donne SON réglage par compte et le passe à l’envoi');
  dit(/preparerBrouillonPartout\(e\.p, \{ prix: prixEbayDe\(/.test(ag) && (ag.match(/prixEbayDe\(/g) || []).length === 2, 'P8 « Publier sur… » : le prix ajusté va au SEUL brouillon eBay (Vinted, Leboncoin, Vestiaire gardent le prix de la fiche)');
  // ── R : les refus du 28 nov.
  dit(REFUS.test(L('CLAUDE.md')), 'R1 CLAUDE.md §3 : refus du 28 nov. écrits (Depop, Grailed, Wallapop, Wethenew ; hausse sur favoris ; StockX)');
  const code = [];
  const parcourir = (d) => { for (const x of fs.readdirSync(path.join(RACINE, d), { withFileTypes: true })) { const p = d + '/' + x.name; if (x.isDirectory()) { if (x.name !== 'i18n' && x.name !== 'node_modules') parcourir(p); } else if (/\.(js|jsx|cjs|mjs)$/.test(x.name)) code.push(p); } };
  parcourir('src'); parcourir('api');
  const vilains = code.filter((f) => { const s = sansCommentaires(L(f)); return /depop\.com|grailed\.com|wallapop\.(com|es)|wethenew\.com|stockx\.com|api\.stockx/i.test(s) || /hausse\w*Favori|favori\w*Hausse|monterPrixFavori/i.test(s); });
  dit(!vilains.length, 'R2 rien d’implémenté : aucune adresse Depop/Grailed/Wallapop/Wethenew/StockX, aucune hausse sur favoris' + (vilains.length ? ' — ' + vilains.join(', ') : ''));
  return fautes;
}

(async () => {
  const mutation = process.argv.includes('--mutation');
  console.log('audit-cote-entonnoir-prix');
  const fautes = (await verifier()).concat(verifierFichiers());
  for (const f of fautes) console.log('  ✗ ' + f);
  if (!mutation) { console.log(fautes.length ? `ROUGE : ${fautes.length} faute(s)` : 'VERT'); process.exit(fautes.length ? 1 : 0); }
  if (fautes.length) { console.log('ROUGE avant les mutations'); process.exit(1); }
  const MUT = [
    ['snk', 'ventesSites.js', "if (!v || typeof v !== 'object' || v.isSeller !== true) continue;", "if (!v || typeof v !== 'object' || v.isSeller === false) continue;", 'vente Leboncoin pas prouvée comptée'],
    ['snk', 'ventesSites.js', "const num = str(typeof numeroDe === 'function' ? numeroDe(v) : '');", "const num = str((typeof numeroDe === 'function' ? numeroDe(v) : '') || (String(v.title || '').match(/\\bn(\\d+)\\b/i) || [])[1]);", 'N° lu dans le titre'],
    ['snk', 'ventesSites.js', 'const pv = objet(v.prixVente);', "const pv = objet(v.montant) && { ...v.montant, cle: 'sellerPrice' };", 'Vestiaire : le versé au lieu du prix de vente'],
    ['snk', 'ventesSites.js', "n: x.etat === 'lu' ? x.ventes.length : null", 'n: x.ventes.length', 'site pas lu dit 0'],
    ['snk', 'ventesSites.js', "if (typeof annulee === 'function' && annulee(v)) { ec.annulees++; continue; }", '', 'annulée comptée'],
    ['snk', 'ventesSites.js', 'return { ventes: unLu ? ventes : null, sites };', 'return { ventes, sites };', 'rien lu ⇒ [] au lieu de pas su'],
    ['snk', 'cote.js', 'for (const v of l) parSite[v.site', 'for (const v of []) parSite[v.site', 'couverture par site perdue'],
    ['snk', 'entonnoir.js', 'vestiaire: Object.freeze({ vues: false', 'vestiaire: Object.freeze({ vues: true', 'vues Vestiaire inventées'],
    ['snk', 'entonnoir.js', 'if (ventesLues) { x.nVentesSu++; if (vendu) x.ventes++; }', '{ x.nVentesSu++; if (vendu) x.ventes++; }', 'ventes pas lues comptées 0'],
    ['snk', 'entonnoir.js', "vendus.has(a.site + ':' + String(a.id))", "[...vendus].some((k) => k.endsWith(':' + String(a.id)))", 'vente reliée par un id d’un autre site'],
    ['snk', 'entonnoir.js', 'vues: x.nVues ? x.vues : null', 'vues: x.vues', 'vues pas lues dites 0'],
    ['auto', '', 'return { prix: prix < b ? Math.round(b * 100) / 100 : prix,', 'return { prix: Math.round(b * (100 - k)) / 100,', 'prix eBay sous la base'],
    ['auto', '', 'const k = dans(MAJORATION_PCT, pct, 0);\n  const prix = prixMajore(b, k);', 'const k = Number(pct) || 0;\n  const prix = prixMajore(b, k);', 'réglage hors des choix accepté'],
    ['prix', '', "s.site === 'ebay' && typeof ajusteEbay === 'function'", "typeof ajusteEbay === 'function'", 'ajustement eBay sur tous les sites'],
  ];
  const MUTF = [
    ['src/PrixPartout.jsx', (s) => s.replace('const cible = p == null ? null : cibleDe(s, p);', "const cible = p == null ? null : (prixDe ? prixDe(s.site, p) : p);"), 'rangée eBay sans le prix ajusté'],
    ['src/ecrans/Feuilles.jsx', (s) => s.replace('gardeConfirme, ajusteEbay });', 'gardeConfirme });'), 'envoi eBay sans le prix ajusté'],
    ['src/ecrans/PublierAgent.jsx', (s) => s.replace('prix: prixEbayDe(l.f.champs.prix.v)', 'prix: l.f.champs.prix.v'), 'brouillon eBay sans le prix ajusté'],
    ['src/ecrans/PublierAgent.jsx', (s) => s.replace('r = await vmrCmd(e.msg, 30000);', 'r = await vmrCmd({ ...e.msg, prix: prixEbayDe(e.msg.prix) }, 30000);'), 'prix ajusté envoyé à un autre site'],
    ['CLAUDE.md', (s) => s.replace(/Depop/g, 'D.'), 'refus du 28 nov. effacé de CLAUDE.md'],
    ['src/sneakers/cote.js', (s) => s + "\nexport const GRAILED = 'https://www.grailed.com/api';\n", 'un site refusé implémenté'],
  ];
  let rate = 0;
  for (const [quoi, f, de, vers, nom] of MUT) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cep-mut-'));
    const opts = {};
    try {
      if (quoi === 'snk') {
        for (const x of fs.readdirSync(path.join(RACINE, 'src/sneakers'))) fs.copyFileSync(path.join(RACINE, 'src/sneakers', x), path.join(tmp, x));
        fs.writeFileSync(path.join(tmp, 'ouvrirPanneau.js'), 'export const lienPanneau = () => "";\n');
        for (const x of fs.readdirSync(tmp)) { const p = path.join(tmp, x); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace("from '../ouvrirPanneau.js'", "from './ouvrirPanneau.js'")); }
        opts.snk = tmp;
      }
      const cible = quoi === 'snk' ? path.join(tmp, f) : path.join(RACINE, quoi === 'auto' ? 'src/ebay' : 'src', '.mut-' + process.pid + (quoi === 'auto' ? '-automatismes.js' : '-prixPartout.js'));
      const source = quoi === 'snk' ? fs.readFileSync(cible, 'utf8') : lire(quoi === 'auto' ? 'src/ebay/automatismes.js' : 'src/prixPartout.js');
      if (!source.includes(de)) { console.log('  ? mutation introuvable : ' + nom); rate++; continue; }
      fs.writeFileSync(cible, source.replace(de, vers));
      if (quoi === 'auto') opts.auto = cible; if (quoi === 'prix') opts.prix = cible;
      let r; try { r = await verifier({ ...opts, silencieux: true }); } catch (e) { r = ['plantage ' + e.message]; }
      console.log((r.length ? '  ✓ ROUGE' : '  ✗ VERT ') + ' sous la mutation : ' + nom);
      if (!r.length) rate++;
      if (quoi !== 'snk') fs.rmSync(cible, { force: true });
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  for (const [f, fn, nom] of MUTF) {
    const r = verifierFichiers({ silencieux: true }, { [f]: fn(lire(f)) });
    console.log((r.length ? '  ✓ ROUGE' : '  ✗ VERT ') + ' sous la mutation : ' + nom);
    if (!r.length) rate++;
  }
  console.log(rate ? `MUTATIONS : ${rate} ne rougissent pas` : 'MUTATIONS : toutes rougissent');
  process.exit(rate ? 1 : 0);
})();
