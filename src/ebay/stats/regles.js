// ════════════════════════════════════════════════════════════════════════════
// eBAY · STATISTIQUES — LES RÈGLES (22 déc. 2026, lot ebay-stats ; étude : docs/etudes/stats-ebay.md)
// ════════════════════════════════════════════════════════════════════════════
// Module PUR (aucune lecture, aucune écriture). Il ASSEMBLE des chiffres dont chaque notion a déjà SON propriétaire
// (CLAUDE.md §5 « une règle par notion ») — rien n'est recalculé autrement :
//   · ce qu'une commande a rapporté : les lignes eBay de `ventesDeclarables` (App.jsx) — `ca` (prix de vente, port
//     retiré, AVANT frais : décision du 18 déc.), `eur` (l'argent reçu, `montantRecuEbay`), `frais` (frais eBay lus),
//     datées à la COMMANDE (15 déc.) ; ce qu'elle écarte (remboursement partiel, frais pas lus, autre devise) est
//     COMPTÉ et NOMMÉ (`ecartees`), jamais additionné ;
//   · la sponsorisation d'une commande : `ebay_versements.commandes[n°].autresFrais` (frais de pub posés À PART de la
//     vente, Finances API — la règle de src/ebay/chiffres.js et api/_lib/ebay-pub.js) ; un remboursement lu là
//     (`rembourse`) sort la commande du bénéfice ;
//   · le prix d'achat : `achatDe(itemId, sku)` = le N° de l'annonce (SKU `VRM-{n°}`) ⇒ la fiche (App.jsx
//     `achatPubEbay`) — jamais deviné, jamais par le titre (§2.5, §5) ;
//   · le stock qui dort, la rotation, le taux de vente : src/statsVentes.js (`stockQuiDort`, `rotationStock`,
//     `tauxVenteMois`) ; le délai avant la vente : `delaisPar` ; l'heure de Paris : src/ebay/commandesCompte.js.
// CE QUI EST NEUF ICI (et seulement ici) : le BÉNÉFICE VRAI par commande (reçu − pub de CETTE commande − achat), la
// période et sa précédente, les taux du trafic (formules écrites ci-dessous), les regroupements, la carte heure × jour,
// le ROAS (ventes ÷ frais de pub, la définition d'eBay), les acheteurs nouveaux / revenus (par IDENTIFIANT seulement),
// le taux d'acceptation des offres, le CSV.
// Trois états partout : `undefined` en cours · `null` pas su · valeur. Un total partiel le DIT (`k` sur `n`).
// Exécuté par scripts/audit-ebay-stats.cjs (jeu inventé recalculé à la main, `--mutation`).
// ════════════════════════════════════════════════════════════════════════════
import { stockQuiDort, rotationStock, tauxVenteMois, delaisPar, margesPar, minuitLocal } from '../../statsVentes.js';
import { heureJourParis } from '../commandesCompte.js';
import { jourParis } from '../../dateParis.js';   // (22 déc. soir) le jour du CSV à l'heure de Paris (audit-dates-paris)
import { sansFormule } from '../../celluleCsv.js';   // (29 déc., revue) aucune cellule d'export n'est une formule

const J = 86400000;
const str = (v) => String(v == null ? '' : v).trim();
const cts = (x) => (x == null || x === '' || !Number.isFinite(Number(x)) ? null : Math.round(Number(x) * 100));
const eur = (c) => (c == null ? null : c / 100);
const ID_ANNONCE = /^\d{6,19}$/;
export const PERIODES_STATS = Object.freeze([7, 30, 90, 365]);
// Moins de MIN_TAUX cas ⇒ pas de taux, pas de moyenne : « pas assez » (jamais une tendance sur 2 ventes).
export const MIN_TAUX = 5;

// ── LA PÉRIODE ───────────────────────────────────────────────────────────────
// `jours` derniers jours, aujourd'hui compris, de minuit local à minuit local ; la précédente a la même longueur.
export function bornes(jours, maintenant = Date.now()) {
  const j = PERIODES_STATS.includes(Number(jours)) ? Number(jours) : 30;
  const a = minuitLocal(maintenant, 1), de = minuitLocal(maintenant, 1 - j);
  return { jours: j, de, a, dePrec: minuitLocal(de, -j), aPrec: de };
}
const dans = (ts, de, a) => Number.isFinite(ts) && ts >= de && ts < a;

// ── LES LIGNES ───────────────────────────────────────────────────────────────
// decl : ce que `ventesDeclarables({ ebay })` rend ({ lignes, ecartees }) ; commandes : les commandes eBay brutes
// (pour les articles, le pays, l'acheteur, l'offre) ; finances : `{ n°: { autresFrais, rembourse } }` fusionnées de
// tous les comptes (null = pas lues) ; achatDe(itemId, sku) ; marqueDe(itemId, sku) ; categorieDe(itemId).
// Une commande ⇒ { id, compte, site, ts, ca, recu, frais, pub, rembourse, achat, achatManque, benefice, articles,
//   pays, acheteur, offre, viaPub }. `pub` null = versements pas lus (le bénéfice n'est alors PAS sûr).
export function lignesStats({ decl, commandes, finances = null, achatDe = null, marqueDe = null, categorieDe = null } = {}) {
  if (decl === undefined || commandes === undefined) return undefined;
  if (!decl || !Array.isArray(decl.lignes) || !Array.isArray(commandes)) return null;
  const parId = new Map();
  for (const o of commandes) if (o && str(o.orderId)) parId.set(str(o.orderId), o);
  const out = [];
  for (const l of decl.lignes) {
    if (!l || l.plateforme !== 'eBay' || !str(l.id).startsWith('ebay:')) continue;
    const id = str(l.id).slice(5);
    const o = parId.get(id) || null;
    const ts = Number.isFinite(l.tsVente) ? l.tsVente : l.ts;
    const f = finances && typeof finances === 'object' ? finances[id] : undefined;
    const pubC = finances == null || !f ? null : (cts(f.autresFrais) ?? 0);   // (29 déc., revue eBay) commande que Finances n'a pas vue : pub PAS SUE (règle `pubDe` de chiffres.js)
    const rembourse = !!(f && f.rembourse) || /REFUND/i.test(str(o && o.orderPaymentStatus));
    const articles = [];
    let achatC = 0, achatManque = 0, offre = null, viaPub = null;
    for (const li of (o && Array.isArray(o.lineItems) ? o.lineItems : [])) {
      const itemId = str(li && (li.legacyItemId || li.itemId)); const sku = str(li && li.sku);
      const q = Number.isInteger(li && li.quantity) && li.quantity > 0 ? li.quantity : 1;
      const m = li && li.lineItemCost; const pC = m && m.currency === 'EUR' ? cts(m.value) : null;
      const a = typeof achatDe === 'function' ? achatDe(itemId, sku) : null;
      if (a == null || !Number.isFinite(Number(a))) achatManque++; else achatC += Math.round(Number(a) * 100) * q;
      const p = li && li.properties;
      if (p && typeof p.fromBestOffer === 'boolean') offre = offre || p.fromBestOffer;
      if (p && typeof p.soldViaAdCampaign === 'boolean') viaPub = viaPub || p.soldViaAdCampaign;
      articles.push({ itemId: ID_ANNONCE.test(itemId) ? itemId : '', sku, titre: str(li && li.title).slice(0, 120), q, prix: eur(pC),
        marque: typeof marqueDe === 'function' ? str(marqueDe(itemId, sku)) : '', categorie: typeof categorieDe === 'function' ? str(categorieDe(itemId)) : '' });
    }
    if (!articles.length) achatManque = 1;   // aucun article lu : l'achat n'est pas su
    const recuC = cts(l.eur), caC = cts(l.ca), fraisC = cts(l.frais);
    // LE BÉNÉFICE VRAI : reçu (frais eBay déduits) − pub de CETTE commande − prix d'achat. Remboursée ⇒ aucun bénéfice dit.
    const benefC = rembourse || recuC == null || pubC == null || achatManque ? null : recuC - pubC - achatC;
    const ship = o && Array.isArray(o.fulfillmentStartInstructions) && o.fulfillmentStartInstructions[0];
    const pays = str(ship && ship.shippingStep && ship.shippingStep.shipTo && ship.shippingStep.shipTo.contactAddress && ship.shippingStep.shipTo.contactAddress.countryCode).toUpperCase();
    out.push({
      id, compte: str(o && o._compte) || 'principal', site: str(o && Array.isArray(o.lineItems) && o.lineItems[0] && o.lineItems[0].purchaseMarketplaceId) || '',
      ts, ca: eur(caC), recu: eur(recuC), frais: eur(fraisC), pub: eur(pubC), rembourse, achat: achatManque ? null : eur(achatC), achatManque,
      benefice: eur(benefC), articles, pays: /^[A-Z]{2}$/.test(pays) ? pays : '', acheteur: str(o && o.buyer && o.buyer.username).slice(0, 64), offre, viaPub,
    });
  }
  out.sort((x, y) => x.ts - y.ts);
  return out;
}

// Les filtres : compte, site eBay (marché), catégorie. Une valeur vide ⇒ tout.
export function filtrer(lignes, { compte = '', site = '', categorie = '' } = {}) {
  if (!Array.isArray(lignes)) return lignes;
  return lignes.filter((l) => (!compte || l.compte === compte) && (!site || l.site === site) && (!categorie || l.articles.some((a) => a.categorie === categorie)));
}

// ── LA VUE D'ENSEMBLE ────────────────────────────────────────────────────────
// { n, ca, recu, frais, pub: {v, k}, benefice: {v, k, n}, panier, rembourses, ecartees } sur [de, a).
// `panier` = ca ÷ commandes (seulement si n ≥ 1). `benefice.k` = commandes au bénéfice sûr ; partiel ⇒ « au moins » NON :
// on dit « sur k commandes » (un bénéfice ne se somme pas en « au moins » : un manque peut être une perte).
export function resume(lignes, de, a, ecartees = []) {
  if (lignes === undefined) return undefined;
  if (!Array.isArray(lignes)) return null;
  let n = 0, ca = 0, recu = 0, frais = 0, pub = 0, kPub = 0, ben = 0, kBen = 0, remb = 0;
  for (const l of lignes) {
    if (!dans(l.ts, de, a)) continue;
    n++; ca += cts(l.ca) || 0; recu += cts(l.recu) || 0; frais += cts(l.frais) || 0;
    if (l.pub != null) { pub += cts(l.pub); kPub++; }
    if (l.rembourse) remb++;
    if (l.benefice != null) { ben += cts(l.benefice); kBen++; }
  }
  const ec = (Array.isArray(ecartees) ? ecartees : []).filter((e) => e && e.plateforme === 'eBay' && (e.ts == null || dans(e.ts, de, a)));
  return {
    n, ca: eur(ca), recu: eur(recu), frais: eur(frais),
    pub: { v: kPub ? eur(pub) : null, k: kPub },
    benefice: { v: kBen ? eur(ben) : null, k: kBen, n },
    panier: n ? Math.round(ca / n) / 100 : null,
    rembourses: remb,
    ecartees: ec.length, raisons: [...new Set(ec.map((e) => str(e.raison)).filter(Boolean))].slice(0, 4),
  };
}
// La variation en % d'une valeur sur la précédente : null si l'une manque ou si la précédente est 0 (pas de % infini).
export const variation = (v, ref) => (v == null || ref == null || !(Math.abs(ref) > 0) ? null : Math.round(((v - ref) / Math.abs(ref)) * 1000) / 10);

// ── LES SÉRIES ───────────────────────────────────────────────────────────────
// pas : 'jour' | 'semaine' | 'mois' ; champ : 'ca' | 'n' | 'benefice'. Chaque case : { de, v } (v null = aucune vente lue
// dont la valeur est sûre — pour 'benefice' seulement ; 'ca' et 'n' valent 0 un jour sans vente, c'est un fait).
export function serie(lignes, de, a, pas = 'jour', champ = 'ca') {
  if (!Array.isArray(lignes)) return null;
  const cases = [];
  for (let t = de; t < a;) {
    const d = new Date(t);
    const suiv = pas === 'mois' ? new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime() : pas === 'semaine' ? minuitLocal(t, 7) : minuitLocal(t, 1);
    cases.push({ de: t, a: Math.min(suiv, a), v: 0, k: 0 });
    t = suiv;
  }
  for (const l of lignes) {
    const c = cases.find((x) => dans(l.ts, x.de, x.a)); if (!c) continue;
    if (champ === 'n') { c.v++; continue; }
    const x = champ === 'benefice' ? l.benefice : l.ca;
    if (x == null) continue;
    c.v = Math.round((c.v * 100 + cts(x))) / 100; c.k++;
  }
  return cases.map((c) => ({ de: c.de, v: champ === 'benefice' && !c.k ? null : c.v }));
}

// ── LES REGROUPEMENTS ────────────────────────────────────────────────────────
// axe : 'categorie' | 'marque' | 'pays' | 'article'. Une commande à plusieurs articles compte UNE fois par groupe nommé.
// Une valeur absente va dans '' (dit « pas lu »), jamais devinée.
export function parAxe(lignes, axe, de, a) {
  if (!Array.isArray(lignes)) return null;
  const g = new Map();
  for (const l of lignes) {
    if (!dans(l.ts, de, a)) continue;
    const cles = axe === 'pays' ? [l.pays] : axe === 'article' ? l.articles.map((x) => x.itemId || x.titre) : l.articles.map((x) => x[axe]);
    for (const k of new Set(cles.length ? cles : [''])) {
      const e = g.get(k) || { cle: k, n: 0, ca: 0, ben: 0, kBen: 0, titre: '' };
      e.n++; e.ca += cts(l.ca) || 0;
      if (l.benefice != null) { e.ben += cts(l.benefice); e.kBen++; }
      if (axe === 'article' && !e.titre) e.titre = (l.articles.find((x) => (x.itemId || x.titre) === k) || {}).titre || '';
      g.set(k, e);
    }
  }
  return [...g.values()].map((e) => ({ cle: e.cle, titre: e.titre, n: e.n, ca: eur(e.ca), benefice: e.kBen ? eur(e.ben) : null, kBen: e.kBen }))
    .sort((x, y) => (x.cle === '') - (y.cle === '') || y.ca - x.ca || y.n - x.n || String(x.cle).localeCompare(String(y.cle)));
}

// La carte heure × jour (heure de Paris) : grille[jour 0=lundi..6][heure 0..23] = commandes.
export function grilleHeures(lignes, de, a) {
  if (!Array.isArray(lignes)) return null;
  const grille = Array.from({ length: 7 }, () => Array(24).fill(0));
  let n = 0;
  for (const l of lignes) {
    if (!dans(l.ts, de, a)) continue;
    const p = heureJourParis(l.ts); if (!p) continue;
    grille[(p.jour + 6) % 7][p.heure]++; n++;
  }
  return { grille, n, max: Math.max(0, ...grille.flat()) };
}

// Le délai avant la vente (jours, médiane) : de la mise en ligne LUE chez eBay (`debuts[itemId]`, src/ebay/chiffres.js
// `debutsEbay`) à la commande — la règle `delaisPar`. Sous MIN_TAUX délais connus ⇒ mediane null.
export function delaiAvantVente(lignes, debuts, de, a) {
  if (!Array.isArray(lignes)) return null;
  if (!debuts) return null;
  const ls = [];
  for (const l of lignes) {
    if (!dans(l.ts, de, a)) continue;
    const it = l.articles.find((x) => x.itemId);
    const d = it && Number.isFinite(debuts[it.itemId]) ? debuts[it.itemId] : null;
    ls.push({ ts: l.ts, enLigne: d });
  }
  const r = delaisPar(ls, () => '');
  return { n: r.n, nDelai: r.nDelai || 0, mediane: (r.nDelai || 0) >= MIN_TAUX ? r.mediane : null };
}

// ── LE STOCK ─────────────────────────────────────────────────────────────────
// annonces : les annonces eBay EN LIGNE lues (`ebay_listings` : { itemId, price, currency, qty, depuis, sku }).
// Rend { enLigne, ruptures, dort (stockQuiDort), joursStock (rotationStock, jours), tauxVente (tauxVenteMois, %), vendues }.
// `joursStock` = annonces en ligne ÷ ventes par jour de la période — UN REPÈRE (la règle `rotationStock` sur 30 j) ;
// sous MIN_TAUX ventes ⇒ null. Taux de vente = vendues ÷ (vendues + en ligne) — la formule de src/statsVentes.js.
export function stock(annonces, lignes, { de, a, maintenant = Date.now(), achatDe = null } = {}) {
  if (annonces === undefined || lignes === undefined) return undefined;
  if (!Array.isArray(annonces) || !Array.isArray(lignes)) return null;
  const actives = annonces.filter((x) => x && ID_ANNONCE.test(str(x.itemId)));
  const ruptures = actives.filter((x) => /^\d+$/.test(str(x.qty)) && Number(x.qty) === 0);
  const enVente = actives.filter((x) => !ruptures.includes(x));
  const dort = stockQuiDort(enVente.map((x) => {
    const t = Date.parse(str(x.depuis));
    const p = x.currency && x.currency !== 'EUR' ? null : cts(x.price);
    const ach = typeof achatDe === 'function' ? achatDe(str(x.itemId), str(x.sku)) : null;
    return { age: Number.isFinite(t) ? Math.floor((maintenant - t) / J) : null, prix: eur(p), achat: ach == null ? null : Number(ach) };
  }));
  const vendues = lignes.filter((l) => dans(l.ts, de, a)).length;
  const jours = Math.max(1, Math.round((a - de) / J));
  const ventes30 = vendues >= MIN_TAUX ? (vendues / jours) * 30 : null;
  return {
    enLigne: enVente.length, ruptures: ruptures.map((x) => ({ itemId: str(x.itemId), titre: str(x.title).slice(0, 120) })),
    dort, joursStock: rotationStock(enVente.length, ventes30),
    tauxVente: tauxVenteMois(vendues, enVente.length), vendues,
  };
}

// ── LES ACHETEURS (par IDENTIFIANT eBay seulement : aucun segment, aucune offre — §3) ─────────
// Un acheteur de la période est « revenu » s'il a une commande AVANT sa première commande de la période (dans tout
// l'historique lu) ; sinon « nouveau ». Sans identifiant lu ⇒ compté à part (`sansId`), jamais deviné.
export function acheteurs(lignes, de, a) {
  if (!Array.isArray(lignes)) return null;
  const premiere = new Map();
  for (const l of lignes) if (l.acheteur && (!premiere.has(l.acheteur) || l.ts < premiere.get(l.acheteur))) premiere.set(l.acheteur, l.ts);
  const vus = new Set(); let nouveaux = 0, revenus = 0, sansId = 0, plusieurs = 0;
  const nb = new Map();
  for (const l of lignes) {
    if (!dans(l.ts, de, a)) continue;
    if (!l.acheteur) { sansId++; continue; }
    nb.set(l.acheteur, (nb.get(l.acheteur) || 0) + 1);
    if (vus.has(l.acheteur)) continue; vus.add(l.acheteur);
    if (premiere.get(l.acheteur) < de) revenus++; else nouveaux++;
  }
  for (const v of nb.values()) if (v > 1) plusieurs++;
  return { total: vus.size, nouveaux, revenus, plusieurs, sansId };
}

// ── LE TRAFIC ────────────────────────────────────────────────────────────────
// Les formules (celles de Seller Hub, écrites UNE fois) :
//   taux de clic = vues venues de la recherche ÷ impressions dans la recherche ;
//   conversion   = ventes ÷ vues de l'annonce.
// Un compte « pas su » (null) dans une ligne rend le total `partiel` ; un taux sur un dénominateur nul ou inconnu ⇒ null.
const CH_TRAFIC = ['impressions', 'impressionsRecherche', 'impressionsBoutique', 'vues', 'vuesRecherche', 'vuesBoutique', 'vuesDirect', 'vuesHorsEbay', 'vuesAutres', 'ventes'];
export const tauxClic = (t) => (t && t.impressionsRecherche > 0 && t.vuesRecherche != null ? Math.round((t.vuesRecherche / t.impressionsRecherche) * 10000) / 100 : null);
export const conversion = (t) => (t && t.vues > 0 && t.ventes != null ? Math.round((t.ventes / t.vues) * 10000) / 100 : null);
export function totalTrafic(rapport) {
  if (rapport === undefined) return undefined;
  if (!rapport || rapport.ko || !Array.isArray(rapport.lignes)) return null;
  const t = Object.fromEntries(CH_TRAFIC.map((k) => [k, 0])); t.partiel = false; t.n = rapport.lignes.length;
  for (const l of rapport.lignes) for (const k of CH_TRAFIC) { if (l[k] == null) t.partiel = true; else t[k] += l[k]; }
  return { ...t, tauxClic: tauxClic(t), conversion: conversion(t) };
}
// La source du trafic : la part de chaque source dans les vues (eBay la donne par compte de vues).
export function sourcesTrafic(t) {
  if (!t) return null;
  const s = [['recherche', t.vuesRecherche], ['boutique', t.vuesBoutique], ['direct', t.vuesDirect], ['horsEbay', t.vuesHorsEbay], ['autres', t.vuesAutres]];
  const tot = s.reduce((x, [, v]) => x + (v || 0), 0);
  if (!(tot > 0)) return null;
  return s.map(([cle, v]) => ({ cle, v, part: Math.round(((v || 0) / tot) * 1000) / 10 }));
}
// Par annonce, avec ses taux ; les annonces « vues mais jamais vendues » (≥ 1 vue, 0 vente) d'abord comptées.
export function annoncesTrafic(rapport) {
  if (!rapport || rapport.ko || !Array.isArray(rapport.lignes)) return null;
  const l = rapport.lignes.map((x) => ({ ...x, itemId: x.cle, tauxClic: tauxClic(x), conversion: conversion(x) }));
  return { lignes: l, sansVente: l.filter((x) => x.vues > 0 && x.ventes === 0).length, jamaisVues: l.filter((x) => x.impressions === 0).length };
}

// ── L'ARGENT ─────────────────────────────────────────────────────────────────
// La sponsorisation d'après `pubrapport` (api/_lib/ebay-pub.js : frais RÉELS par annonce, commandes attribuées) :
// coût = Σ pub ; ventes générées = Σ `ca` des commandes attribuées que VRM a lues (par n° de commande) ;
// ROAS = ventes générées ÷ coût (la définition d'eBay : 5 = 5 € de ventes pour 1 € de pub). Coût nul ⇒ ROAS null.
export function sponsorisation(rapport, lignes) {
  if (rapport === undefined || lignes === undefined) return undefined;
  if (!rapport || rapport.ok === false || !Array.isArray(rapport.annonces) || !Array.isArray(lignes)) return null;
  const parId = new Map(lignes.map((l) => [l.id, l]));
  let cout = 0, ventes = 0, nCmd = 0, nLues = 0; const vues = new Set();
  for (const a of rapport.annonces) {
    cout += cts(a.pub) || 0;
    for (const id of (Array.isArray(a.commandes) ? a.commandes : [])) {
      if (vues.has(id)) continue; vues.add(id); nCmd++;
      const l = parId.get(String(id)); if (l && l.ca != null) { ventes += cts(l.ca); nLues++; }
    }
  }
  return { cout: eur(cout), ventes: eur(ventes), commandes: nCmd, lues: nLues, partiel: nLues < nCmd, roas: cout > 0 && nLues ? Math.round((ventes / cout) * 100) / 100 : null };
}
// Les frais hors vente lus (`ebay_versements.horsVente`, par devise et par type) : l'euro seulement, une autre devise comptée à part.
export function fraisHorsVente(hors) {
  if (hors === undefined) return undefined;
  if (!hors || typeof hors !== 'object') return null;
  const e = hors.EUR || null;
  return { total: e ? e.total : 0, types: e ? Object.entries(e.types || {}).map(([type, v]) => ({ type, v })).sort((x, y) => y.v - x.v) : [], autres: Object.keys(hors).filter((c) => c !== 'EUR') };
}

// ── LE SERVICE ───────────────────────────────────────────────────────────────
// Retours (lus chez eBay, `retours`) : taux = retours ouverts sur des commandes de la période ÷ commandes de la période ;
// motifs comptés. Un retour dont la commande n'est pas dans les lignes lues est compté à part (`horsPeriode`).
export function retoursStats(retours, lignes, de, a) {
  if (retours === undefined || lignes === undefined) return undefined;
  if (!Array.isArray(retours) || !Array.isArray(lignes)) return null;
  const periode = new Set(lignes.filter((l) => dans(l.ts, de, a)).map((l) => l.id));
  const motifs = new Map(); let n = 0, horsPeriode = 0;
  for (const r of retours) {
    if (!r || !str(r.orderId)) continue;
    if (!periode.has(str(r.orderId))) { horsPeriode++; continue; }
    n++; const m = str(r.motif) || ''; motifs.set(m, (motifs.get(m) || 0) + 1);
  }
  const cmd = periode.size;
  return { n, commandes: cmd, taux: cmd >= MIN_TAUX ? Math.round((n / cmd) * 1000) / 10 : null, motifs: [...motifs.entries()].map(([motif, k]) => ({ motif, n: k })).sort((x, y) => y.n - x.n), horsPeriode };
}

// ── LES OFFRES ───────────────────────────────────────────────────────────────
// Taux d'acceptation = acceptées ÷ offres TRANCHÉES (acceptées + refusées + expirées + contre-offres) ; remise moyenne
// = moyenne des remises connues des offres acceptées. Part des ventes nées d'une offre : commandes dont un article porte
// `fromBestOffer` (lu) ÷ commandes où ce drapeau est lu.
export function offresStats(offres, lignes, de, a) {
  if (offres === undefined) return undefined;
  const o = offres && !offres.ko ? offres : null;
  let taux = null, remise = null, tranchees = 0, kRemise = 0;
  if (o) {
    const p = o.parEtat || {};
    tranchees = (p.Accepted || 0) + (p.Declined || 0) + (p.Expired || 0) + (p.Countered || 0);
    taux = tranchees >= MIN_TAUX ? Math.round(((p.Accepted || 0) / tranchees) * 1000) / 10 : null;
    const rs = (o.remises || []).filter((x) => x != null && Number.isFinite(x));
    kRemise = rs.length;
    remise = kRemise >= 1 ? Math.round((rs.reduce((s, x) => s + x, 0) / kRemise) * 1000) / 10 : null;
  }
  let lus = 0, parOffre = 0;
  for (const l of (Array.isArray(lignes) ? lignes : [])) { if (!dans(l.ts, de, a) || l.offre == null) continue; lus++; if (l.offre) parOffre++; }
  return { lu: !!o, recues: o ? o.n : null, acceptees: o ? (o.parEtat || {}).Accepted || 0 : null, tranchees, taux, remise, kRemise, complet: o ? o.complet !== false : null,
    ventesParOffre: lus >= MIN_TAUX ? Math.round((parOffre / lus) * 1000) / 10 : null, lusOffre: lus };
}

// ── VINTED ET eBAY, LES MÊMES INDICATEURS ───────────────────────────────────
// releve : les lignes du relevé de Ventes (src/lignesReleve.js `lignesDuReleve` — ventes FINALISÉES, toutes plateformes,
// prix d'achat relié par identité, la même règle que Statistiques). Par site : ventes, montant, panier, bénéfice (sur
// les ventes au prix d'achat connu, `margesPar` : vente − achat − frais, `k` sur `n`), délai médian (`delaisPar`).
export function comparerSites(releve, de, a, sites = ['Vinted', 'eBay']) {
  if (releve === undefined) return undefined;
  if (!Array.isArray(releve)) return null;
  return sites.map((site) => {
    const ls = releve.filter((l) => l && l.plateforme === site && dans(l.ts, de, a));
    const m = margesPar(ls, () => site);
    const g = (m && m.groupes[0]) || null;
    const d = delaisPar(ls, () => '');
    return { site, n: ls.length, montant: g ? g.ca : (ls.length ? null : 0), panier: g && g.n ? Math.round((g.ca / g.n) * 100) / 100 : null,
      benefice: g ? g.net : null, kBenefice: g ? g.nCout : 0, delai: (d.nDelai || 0) >= MIN_TAUX ? d.mediane : null, nDelai: d.nDelai || 0 };
  });
}

// ── L'EXPORT CSV ─────────────────────────────────────────────────────────────
// Une ligne par commande de la période ; « pas su » = cellule vide (jamais 0) ; séparateur « ; », virgule décimale.
const cel = (v) => { const s = v == null ? '' : typeof v === 'number' ? String(v).replace('.', ',') : sansFormule(v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
export function csvStats(lignes, de, a, entetes) {
  const h = entetes || ['date', 'commande', 'compte', 'article', 'pays', 'vente', 'recu', 'frais', 'pub', 'achat', 'benefice', 'rembourse'];
  const rows = [h.map(cel).join(';')];
  for (const l of (Array.isArray(lignes) ? lignes : [])) {
    if (!dans(l.ts, de, a)) continue;
    rows.push([jourParis(l.ts), l.id, l.compte, l.articles.map((x) => x.titre).join(' + '), l.pays, l.ca, l.recu, l.frais, l.pub, l.achat, l.benefice, l.rembourse ? 'oui' : ''].map(cel).join(';'));
  }
  return rows.join('\n') + '\n';
}
