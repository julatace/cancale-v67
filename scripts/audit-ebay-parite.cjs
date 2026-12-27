// ════════════════════════════════════════════════════════════════════════════
// AUDIT « eBAY COMME VINTED » (1er déc. 2026, docs/passation/2026-12-01-ebay-parite.md)
//
// Exécute les VRAIES règles (src/ebayParite.js, src/articles/sources.js, src/ebayRelance.js, la règle
// d'argent `montantRecuEbay` d'api/_lib/ventes-regle.js, l'état `etatCommandeEbay`) sur des données
// INVENTÉES, puis vérifie que les écrans les appellent (Annonces, Ventes, fraîcheur).
//
//  A. L'heure de capture eBay : un nombre de millisecondes PROJETÉ EN TEXTE se lit (le défaut mesuré :
//     `Date.parse('1796137010635')` = NaN ⇒ chaque annonce eBay « à confirmer »).
//  B. Les annonces eBay terminées sans vente sont « Retirée », jamais redites si encore en ligne ;
//     les vendues (commande ENGAGÉE seulement, par `legacyItemId`) « Vendue », prix en euros seulement.
//  C. Identité : 50 annonces au MÊME titre ⇒ chacune garde SON n° d'objet et SON N° (SKU), aucune fusion.
//  D. Ventes : « À expédier » (⇒ « À envoyer ») pour une commande à poster, « Expédiée » ensuite ; le
//     montant = `montantRecuEbay` (port retiré, frais retirés) ; frais inconnus / autre devise ⇒ null + raison.
//  E. Gestes : « Terminer » et « Remettre en vente » ne partent qu'après SA confirmation ; refusée ⇒
//     rien n'est envoyé ; « Remettre » seulement si `relanceProposable` le dit (vendue ailleurs ⇒ non).
//  W. Le câblage : Annonces lit `ebay_inactives` et `ebay_orders`, lit l'heure par `tsCapture` ;
//     Ventes passe par `etatVenteEbayLigne` / `argentVenteEbayLigne` ; aucune étiquette achetée (§2.8).
//
// `--prouve` : chaque mutation doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');

async function charger(racine, mut) {
  // Copie des modules dans un dossier temporaire (une mutation s'applique sur la copie, jamais sur le dépôt).
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ebpar-'));
  const copier = (rel) => { const d = path.join(tmp, rel); fs.mkdirSync(path.dirname(d), { recursive: true }); let s = fs.readFileSync(path.join(racine, rel), 'utf8'); if (mut && mut.fichier === rel) { if (!s.includes(mut.de)) throw new Error('mutation introuvable : ' + mut.nom); s = s.replace(mut.de, mut.vers); } fs.writeFileSync(d, s); };
  for (const f of ['src/ebayParite.js', 'src/ebayPariteVentes.js', 'src/articles/sources.js', 'src/ebayRelance.js', 'api/_lib/ventes-regle.js', 'api/_lib/ebay-etat-commande.js']) {
    if (!fs.existsSync(path.join(racine, f))) throw new Error('absent : ' + f);
    copier(f);
  }
  // les dépendances des modules copiés
  const deps = (rel) => { const s = fs.readFileSync(path.join(tmp, rel), 'utf8'); return [...s.matchAll(/from\s+'(\.[^']+)'/g)].map((m) => path.normalize(path.join(path.dirname(rel), m[1]))); };
  const vus = new Set(); const file = ['src/ebayParite.js', 'src/ebayPariteVentes.js', 'src/articles/sources.js', 'src/ebayRelance.js', 'api/_lib/ventes-regle.js', 'api/_lib/ebay-etat-commande.js'];
  while (file.length) { const f = file.shift(); if (vus.has(f)) continue; vus.add(f); if (!fs.existsSync(path.join(tmp, f))) copier(f); for (const d of deps(f)) if (!vus.has(d)) file.push(d); }
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const imp = (f) => import(pathToFileURL(path.join(tmp, f)).href);
  return { P: await imp('src/ebayParite.js'), S: await imp('src/articles/sources.js'), RL: await imp('src/ebayRelance.js'), V: await imp('api/_lib/ventes-regle.js'), E: await imp('api/_lib/ebay-etat-commande.js'), tmp };
}

async function controles(racine, mut) {
  const rouges = [], ok = (c, m) => { if (!c) rouges.push(m); };
  let M;
  try { M = await charger(racine, mut); } catch (e) { return ['chargement : ' + e.message]; }
  const { P, S, RL, V, E } = M;
  // ── A ──
  ok(P.tsCapture('1796137010635') === 1796137010635, 'A1 capturedAt en texte (ms) pas lu');
  ok(P.tsCapture(1796137010635) === 1796137010635, 'A2 capturedAt nombre pas lu');
  ok(P.tsCapture('2026-12-01T10:00:00Z') === Date.parse('2026-12-01T10:00:00Z'), 'A3 heure ISO pas lue');
  ok(Number.isNaN(P.tsCapture(null)) && Number.isNaN(P.tsCapture('')) && Number.isNaN(P.tsCapture('n/a')), 'A4 « pas su » doit rester NaN');
  // une annonce lue il y a 1 min, heure projetée en texte : « en ligne » (le chemin d'Annonces)
  const maint = Date.now(), cap = String(maint - 60000);
  const frais = (t) => Number.isFinite(t) && maint - t >= 0 && maint - t < 86400000;
  const a1 = S.annoncesEbay([{ itemId: '111', title: 'X', sku: 'VRM-12', price: '80.0', currency: 'EUR', fin: new Date(maint + 20 * 86400000).toISOString(), qty: 1, vendus: 0, _compte: 'principal', frais: frais(P.tsCapture(cap)) }], { numeroDe: () => '12' });
  ok(a1[0] && a1[0].etat === 'enligne', 'A5 annonce eBay lue il y a 1 min : doit être « en ligne » (était « à confirmer »)');
  // ── B ──
  const enLigne = [{ itemId: '1', _compte: 'principal' }];
  const ina = P.inactivesEnAnnonces([{ itemId: '1', _compte: 'principal' }, { itemId: '2', _compte: 'principal', title: 'T', price: '50.0', fin: '2026-11-20T00:00:00Z', sku: 'VRM-7', relanceeEn: null }, { itemId: '2', _compte: 'principal' }, null, { title: 'sans id' }], enLigne);
  ok(ina.length === 1 && ina[0].itemId === '2' && ina[0]._etat === 'retiree', 'B1 terminée sans vente ⇒ « retirée », une fois, pas si encore en ligne');
  const sB = S.annoncesEbay(ina.map((x) => ({ ...x, frais: true })), { numeroDe: (x) => (/^VRM-(\d+)$/.exec(x.sku) || [])[1] || '' });
  ok(sB[0] && sB[0].etat === 'retiree' && sB[0].inactive === true && sB[0].numero === '7', 'B2 la source garde « retirée », `inactive`, et le N° du SKU');
  const sansFin = S.annoncesEbay([{ ...ina[0], fin: null, frais: true }], {});
  ok(sansFin[0] && sansFin[0].etat === 'retiree', 'B3 une terminée sans date de fin reste « retirée » (jamais « en ligne »)');
  const engagee = V.commandeEbayEngagee;
  const cmd = (id, o = {}) => ({ orderId: 'O' + id, creationDate: '2026-11-30T10:00:00Z', orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED', _compte: 'principal', lineItems: [{ legacyItemId: String(id), title: 'Même titre', sku: 'VRM-' + id, lineItemCost: { value: '90.00', currency: 'EUR' } }], ...o });
  const vend = P.venduesEnAnnonces([cmd(5), cmd(6, { cancelStatus: { cancelState: 'CANCELED' } }), cmd(7, { orderPaymentStatus: 'FULLY_REFUNDED' }), cmd(1), cmd(8, { lineItems: [{ legacyItemId: '8', lineItemCost: { value: '30.00', currency: 'GBP' } }] })], { engagee, enLigne });
  ok(vend.map((x) => x.itemId).join(',') === '5,8', 'B4 vendue = commande ENGAGÉE seulement, jamais une annonce encore en ligne (' + vend.map((x) => x.itemId).join(',') + ')');
  ok(vend[0] && vend[0].price === '90.00' && vend[1] && vend[1].price === null, 'B5 prix en euros seulement (GBP ⇒ « — », jamais converti)');
  ok(P.venduesEnAnnonces([cmd(5)], { engagee: null }).length === 0, 'B6 sans règle d’engagement : aucune vente tirée');
  const sV = S.annoncesEbay(vend.map((x) => ({ ...x, frais: true })), {});
  ok(sV[0] && sV[0].etat === 'vendue', 'B7 la source garde « vendue »');
  // ── C : 50 annonces au même titre ──
  const cinquante = Array.from({ length: 50 }, (_, i) => cmd(100 + i));
  const v50 = P.venduesEnAnnonces(cinquante, { engagee });
  ok(v50.length === 50 && new Set(v50.map((x) => x.itemId)).size === 50 && v50.every((x, i) => x.sku === 'VRM-' + (100 + i)), 'C1 50 ventes au même titre : chacune SON n° d’objet et SON SKU');
  const i50 = P.inactivesEnAnnonces(Array.from({ length: 50 }, (_, i) => ({ itemId: String(300 + i), title: 'Même titre', _compte: 'principal' })), []);
  ok(i50.length === 50, 'C2 50 terminées au même titre : aucune fusion par le titre');
  // ── D : Ventes ──
  const et = (c) => P.etatVenteEbayLigne(c, { etat: E.etatCommandeEbay, engagee });
  ok(et(cmd(1)) === 'À expédier', 'D1 commande payée à poster ⇒ « À expédier » (était « Payée »)');
  ok(et(cmd(1, { orderFulfillmentStatus: 'FULFILLED' })) === 'Expédiée', 'D2 commande expédiée ⇒ « Expédiée »');
  ok(et(cmd(1, { cancelStatus: { cancelState: 'CANCELED' } })) === 'Annulée', 'D3 annulée ⇒ « Annulée »');
  ok(et(cmd(1, { orderPaymentStatus: 'FULLY_REFUNDED' })) === 'Remboursée', 'D4 remboursée ⇒ « Remboursée »');
  const recu = V.montantRecuEbay;
  const avecArgent = cmd(1, { pricingSummary: { priceSubtotal: { value: '100.00', currency: 'EUR' }, deliveryCost: { value: '8.00', currency: 'EUR' } }, paymentSummary: { totalDueSeller: { value: '108.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '13.00', currency: 'EUR' } });
  const g1 = P.argentVenteEbayLigne(avecArgent, { recu });
  ok(g1.prix === 87 && g1.vendu === 100 && g1.raison === '', 'D5 montant = reçu − frais, port retiré (§2.8) : ' + JSON.stringify(g1));
  const g2 = P.argentVenteEbayLigne(cmd(1, { pricingSummary: { priceSubtotal: { value: '100.00', currency: 'EUR' } }, paymentSummary: { totalDueSeller: { value: '100.00', currency: 'EUR' } } }), { recu });
  ok(g2.prix === null && g2.raison === 'frais' && g2.vendu === 100, 'D6 frais inconnus ⇒ « — » et la raison, jamais le prix brut : ' + JSON.stringify(g2));
  const g3 = P.argentVenteEbayLigne(cmd(1, { paymentSummary: { totalDueSeller: { value: '50', currency: 'GBP' } }, totalMarketplaceFee: { value: '5', currency: 'GBP' } }), { recu });
  ok(g3.prix === null && g3.raison === 'devise' && g3.autreDevise === 'GBP', 'D7 autre devise ⇒ écartée et dite');
  { const gb = cmd(1, { paymentSummary: { totalDueSeller: { value: '50', currency: 'GBP' } }, totalMarketplaceFee: { value: '5', currency: 'GBP' } });
    const g4 = P.argentVenteEbayLigne(gb, { recu, devise: 'GBP' }), g5 = P.argentVenteEbayLigne(avecArgent, { recu, devise: 'GBP' });
    ok(g4.prix === 45 && g4.devise === 'GBP' && g4.raison === '', 'D7b (27 déc.) compte eBay en livres : SON montant en livres (50 − 5)');
    ok(g5.prix === null && g5.raison === 'devise', 'D7c compte en livres, commande en euros ⇒ écartée et dite'); }
  // ── E : gestes ──
  const envois = [];
  const appel = async (c) => { envois.push(c.action); if (c.action === 'relanceverif') return { code: 200, j: { ok: true, prix: 80, frais: { total: 0.35 } } }; return { code: 200, j: { ok: true } }; };
  const D = (oui) => ({ appel, confirmer: async () => oui, corps: (c) => (c && c !== 'principal' ? { compte: c } : {}), t: (k) => k, euros: (n) => n + ' €' });
  const x = { site: 'ebay', id: '111', compte: 'principal', titre: 'X', prix: 80 };
  envois.length = 0; let r = await P.terminerSurEbay(x, D(false));
  ok(r.etat === 'annule' && envois.length === 0, 'E1 « Terminer » refusé ⇒ rien n’est envoyé');
  envois.length = 0; r = await P.terminerSurEbay(x, D(true));
  ok(r.etat === 'ok' && envois.join() === 'terminerannonce', 'E2 « Terminer » confirmé ⇒ UNE route terminerannonce');
  envois.length = 0; r = await P.remettreSurEbay(x, '12', D(false));
  ok(r.etat === 'annule' && envois.join() === 'relanceverif', 'E3 « Remettre » refusé ⇒ seulement la vérification à blanc');
  envois.length = 0; r = await P.remettreSurEbay(x, '', D(true));
  ok(r.etat === 'rien' && envois.length === 0, 'E4 « Remettre » sans N° (identité) ⇒ rien');
  envois.length = 0; r = await P.remettreSurEbay(x, '12', D(true));
  ok(r.etat === 'ok' && envois.join() === 'relanceverif,relancer', 'E5 « Remettre » confirmé ⇒ vérif puis relancer');
  const art = (annonces, numero = '12') => ({ numero, annonces });
  const ret = { site: 'ebay', id: '2', etat: 'retiree', inactive: true, prix: 50, compte: 'principal' };
  const rp = (a, o = {}) => P.relanceDansAnnonces(a, { relanceProposable: RL.relanceProposable, sortie: false, ancienne: false, ...o }).propose;
  ok(rp(art([ret])) === true, 'E6 terminée, N° connu, prix lu ⇒ « Remettre » proposé');
  ok(rp(art([ret, { site: 'vinted', id: '9', etat: 'vendue' }])) === false, 'E7 vendue sur Vinted ⇒ jamais « Remettre »');
  ok(rp(art([ret], '')) === false, 'E8 sans N° ⇒ jamais « Remettre »');
  ok(rp(art([ret, { site: 'ebay', id: '3', etat: 'enligne' }])) === false, 'E9 déjà en ligne sur eBay ⇒ non');
  ok(rp(art([ret]), { sortie: true }) === false && rp(art([ret]), { sortie: null }) === false, 'E10 sortie du stock / pas su ⇒ non');
  ok(rp(art([ret]), { ancienne: true }) === false, 'E11 lecture ancienne ⇒ non');
  ok(rp(art([{ ...ret, relancee: true }])) === false, 'E12 déjà remise ⇒ non');
  try { fs.rmSync(M.tmp, { recursive: true, force: true }); } catch (_) {}
  // ── W : le câblage ──
  const lire = (f) => { try { let s = fs.readFileSync(path.join(racine, f), 'utf8'); if (mut && mut.fichier === f && s.includes(mut.de)) s = s.replace(mut.de, mut.vers); return s.replace(/\/\/.*$/gm, ''); } catch (_) { return ''; } };
  const ae = lire('src/ecrans/AnnoncesEgalite.jsx') + '\n' + lire('src/ebayAnnonces.js'), app = lire('src/App.jsx');
  // (5 déc., fin-1649) Ventes · Toutes vit dans src/ecrans/VentesToutes.jsx (découpé d'App.jsx sur main).
  const vt = lire('src/ecrans/VentesToutes.jsx');
  ok(/lireEbayTous\('ebay_inactives'/.test(ae) && /m\.lireEbaySup\(/.test(ae) && /extrasEbay\(eb\.items, ebSup/.test(ae), 'W1 Annonces lit ebay_inactives');
  ok(/import\('\.\.\/ebayPariteVentes\.js'\)/.test(vt) && !/from '\.\/ebayParite(Ventes)?\.js'/.test(app) && !/from '\.\.\/ebayParite(Ventes)?\.js'/.test(vt), 'W9 le démarrage (App.jsx) n’emporte AUCUNE règle eBay neuve : chargée à la demande');
  ok(/lireEbayTous\('ebay_orders'/.test(ae) && /venduesEnAnnonces\(cmd\.items/.test(ae), 'W2 Annonces lit les ventes eBay');
  ok(/Number\(c\) \|\| Date\.parse\(String\(c\)\)/.test(ae) && !/Date\.parse\(ligne\.capturedAt\)/.test(ae), 'W3 Annonces lit l’heure eBay par tsCapture (plus de Date.parse)');
  ok(/cle: 'terminerEbay'/.test(ae) && /cle: 'remettreEbay'/.test(ae) && /_EB\.actionsEbay\(/.test(ae) && /_EB\.gesteEbay\(k, choisis\[0\]/.test(ae), 'W4 les gestes eBay sont dans Annonces');
  ok(/EPV\.etatVenteEbayLigne\(c,/.test(vt) && /EPV\.argentVenteEbayLigne\(c, \{ recu: montantRecuEbay, devise: marcheEbayDeRef\(c\._compte\)\.devise \}\)/.test(vt) && /prix: null, devise: 'EUR', vendu: null/.test(vt), 'W5 Ventes : état et argent eBay par les règles (avant leur arrivée : « — », jamais le brut)');
  ok(!/prix: st && st\.value != null \? euro\(st\.value\)/.test(app + vt) && /etatVenteEbayLigne/.test(vt), 'W6 Ventes ne montre plus le prix brut eBay comme montant');
  ok(!/lu: ligne && ligne\.capturedAt \? Date\.parse\(ligne\.capturedAt\)/.test(app) && /Number\(ligne\.capturedAt\) \|\| Date\.parse/.test(app), 'W7 fraîcheur eBay : millisecondes lues d’abord');
  // (5 déc., fin-1649) Les DEUX autres lectures d'`ebay_listings` de main (numérotage des annonces des sites, étagères du Stock)
  // avaient le même `Date.parse` : chaque annonce eBay y était « pas fraîche ».
  ok(!/ligne && ligne\.capturedAt \? Date\.parse\(ligne\.capturedAt\) : NaN/.test(app) && !/Date\.parse\(\(ligne && ligne\.capturedAt\) \|\| ''\)/.test(app), 'W7b numérotage, étagères, « déjà en ligne sur eBay » : l’heure eBay lue en millisecondes d’abord');
  const pe = lire('src/ebayParite.js');
  ok(!/freeShipping|FREE_SHIPPING|acheterEtiquette|createShippingLabel|shipping_label/i.test(pe), 'W8 §2.8 : aucune étiquette, aucune livraison gratuite');
  // (22 déc., ebay-niveau) « À envoyer » et « En route » : le montant de « Toutes » (le reçu), jamais `priceSubtotal` ;
  // la fiche « Vendu » = les articles, « Pour toi » = le reçu. Le rendu : banc ebay-parite V3.
  const cpt = lire('src/ecrans/Comptabilite.jsx'), vn = lire('src/natif/ecrans/Ventes.jsx');
  ok(/const prixVenteEbay = \(o\) => argentEbayColis\(o\)\.recu;/.test(cpt) && /argentVenteEbayLigne\(o, \{ recu: montantRecuEbay, devise: dv \}\)/.test(cpt)
    && !/const prixVenteEbay = [^\n]*priceSubtotal/.test(cpt), 'W10 À envoyer / En route : le reçu eBay (la règle de « Toutes »), jamais le prix brut');
  ok(/return \{ vendu: m\.vendu, pourToi: m\.recu,/.test(cpt) && /pourToi: x\.site === 'vinted' \|\| \(x\.site === 'ebay' && !!prix\)/.test(cpt)
    && /const pourToi = \(d\.pourToi \|\| \(route && r\.pourToi \? r\.prix : ''\)\) \|\| '';/.test(vn), 'W11 la fiche eBay : « Vendu » = articles, « Pour toi » = reçu, aussi sur « En route »');
  return rouges;
}

const MUTATIONS = [
  { nom: 'À envoyer au prix brut', fichier: 'src/ecrans/Comptabilite.jsx', de: 'const prixVenteEbay = (o) => argentEbayColis(o).recu;', vers: "const prixVenteEbay = (o) => { const v = o && o.pricingSummary && o.pricingSummary.priceSubtotal; return v ? montant(Number(v.value)) : ''; };" },
  { nom: 'fiche : le reçu deux fois', fichier: 'src/ecrans/Comptabilite.jsx', de: 'return { vendu: m.vendu, pourToi: m.recu,', vers: 'return { vendu: m.recu, pourToi: m.recu,' },
  { nom: 'tsCapture par Date.parse', fichier: 'src/ebayPariteVentes.js', de: "if (/^\\d{9,}$/.test(s)) { const n = Number(s); return n > 0 ? n : NaN; }", vers: '' },
  { nom: 'inactives redites', fichier: 'src/ebayParite.js', de: '    if (vus.has(k)) continue;\n    vus.add(k);\n    out.push({ ...x, _etat', vers: '    out.push({ ...x, _etat' },
  { nom: 'vendue sans engagement', fichier: 'src/ebayParite.js', de: "if (typeof engagee !== 'function' || !engagee(c)) continue;", vers: '' },
  { nom: 'source ignore _etat', fichier: 'src/articles/sources.js', de: "etat: x._etat === 'retiree' || x._etat === 'vendue' ? x._etat : vendu", vers: 'etat: vendu' },
  { nom: 'Payée partout', fichier: 'src/ebayPariteVentes.js', de: "if (ok && e.peutExpedier) return 'À expédier';", vers: '' },
  { nom: 'prix brut si frais inconnus', fichier: 'src/ebayPariteVentes.js', de: "return { prix: null, devise: 'EUR', vendu, deviseVendu, raison:", vers: "return { prix: vendu, devise: 'EUR', vendu, deviseVendu, raison:" },
  { nom: 'terminer sans confirmation', fichier: 'src/ebayParite.js', de: "  if (!oui) return { etat: 'annule' };\n  const r = await appel({ action: 'terminerannonce'", vers: "  const r = await appel({ action: 'terminerannonce'" },
  { nom: 'remettre vendue ailleurs', fichier: 'src/ebayParite.js', de: "const vendue = a.annonces.some((x) => x && x.etat === 'vendue');", vers: 'const vendue = false;' },
  { nom: 'déjà en ligne eBay par Date.parse', fichier: 'src/App.jsx', de: "const t = c0 ? (Number(c0) || Date.parse(c0)) : NaN;", vers: "const t = Date.parse((ligne && ligne.capturedAt) || '');" },
  { nom: 'étagères eBay par Date.parse', fichier: 'src/App.jsx', de: "[compte && compte.ref, ligne && ligne.capturedAt ? (Number(ligne.capturedAt) || Date.parse(ligne.capturedAt)) : NaN]", vers: "[compte && compte.ref, ligne && ligne.capturedAt ? Date.parse(ligne.capturedAt) : NaN]" },
  { nom: 'Annonces sans terminées', fichier: 'src/ebayAnnonces.js', de: "lireEbayTous('ebay_inactives',", vers: "lireEbayTous('ebay_rien'," },
];

(async () => {
  const prouve = process.argv.includes('--prouve');
  const rouges = await controles(R, null);
  if (rouges.length) { console.log('ROUGE (' + rouges.length + ')\n  - ' + rouges.join('\n  - ')); process.exitCode = 1; }
  else console.log('audit-ebay-parite : vert (A, B, C, D, E, W)');
  if (prouve) {
    let tenues = 0;
    for (const m of MUTATIONS) { const r = await controles(R, m); console.log((r.length ? 'mutation rouge  ' : 'MUTATION VERTE ') + m.nom + (r.length ? ' (' + r[0] + ')' : '')); if (r.length) tenues++; }
    if (tenues !== MUTATIONS.length) process.exitCode = 1;
    console.log(tenues + '/' + MUTATIONS.length + ' mutations rouges');
  }
})();
