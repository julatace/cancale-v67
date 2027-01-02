// api/_lib/ebay-vente-direct.js
// ════════════════════════════════════════════════════════════════════════════
//  VENTE eBAY VUE EN SECONDES ⇒ LA PAIRE QUITTE LES AUTRES SITES (9 déc. 2026, lot ebay-instantane)
// ════════════════════════════════════════════════════════════════════════════
// Julien veut « le meilleur outil pour eBay ». Le défaut d'eBay : une vente eBay laisse la paire EN LIGNE sur Vinted
// et Leboncoin tant que l'app n'a pas été rouverte (l'app publie `vinted_masquer_ailleurs` / `vrm_retirer_partout`
// dans `main`, l'extension agit) ⇒ double vente possible pendant des heures.
//
// Ici, appelé par la notification SIGNÉE d'eBay (`ebay-temps-reel.js`, vente : FixedPriceTransaction /
// AuctionCheckoutComplete), le serveur :
//   1. RELIT LA COMMANDE CHEZ eBAY (Fulfillment `getOrder`, avec le jeton de CE compte eBay) — jamais le corps seul :
//      même n° de commande, l'annonce de la notification dans ses lignes, PAYÉE, ni annulée ni remboursée
//      (`etatCommandeEbay`, la règle de l'app) ; sinon rien (« Vendue se PROUVE », CLAUDE.md §5) ;
//   2. trouve la PAIRE par IDENTITÉ seulement (§5) : la ligne de commande relue ⇒ son annonce eBay (n° d'annonce, SKU
//      `VRM-{n°}` traduit par 013, lien posé à la main — `numeroAnnonceEbay`, la même règle que l'app et que l'alerte
//      « double vente ») ⇒ le N° ; puis les annonces EN LIGNE de ce N° sur Vinted (sa fiche par identifiant
//      d'annonce, `annoncesVintedParNumero`) et sur Leboncoin (`annoncesLbcParNumero`). Jamais un titre ;
//   3. range ce qu'il y a à retirer dans SA ligne `ebay_tokens_vendu_direct` (préfixe gardé en base, migration 014 §6 :
//      seul le serveur l'écrit, le navigateur la lit) : depuis le 11 déc. (eBay sans extension) c'est l'APP qui la lit et la
//      JOINT à ses listes (src/ebay/venduDirect.js, audit-ebay-vendu-direct) ; l'extension agit par le chemin EXISTANT : `masquerAilleursTick` (Vinted : MASQUÉE, réversible) et
//      `retirerPartoutTick` (Leboncoin : mise en pause s'il l'a allumé ; Vestiaire : « à retirer toi-même »). Mêmes
//      gardes (compte de l'onglet, plafonds, captcha, geste appris) — rien de neuf n'est cliqué.
// Rejouable : la ligne est indexée par (commande, annonce) ; une deuxième livraison n'ajoute rien.
// 48 h au plus : au-delà, l'app a republié sa liste (elle relit eBay à l'ouverture) — sa liste fait foi.
//
// Ce que la fabrique rend (la notification décide de sa réponse) :
//   { ok:true, ... }                    rangé (ou rien à retirer, ou pas une vente prouvée : rien ne bouge)
//   { ok:false, rejouer:true, raison }  « pas su » (eBay, jeton ou base muets, écriture ratée) ⇒ 503, eBay renvoie
// ⚠️ NON MESURÉ : aucune vraie notification n'a encore été reçue (le direct attend EBAY_DEV_ID). La forme de `getOrder`
// est celle que VRM lit déjà (`ebay_orders`, mêmes champs : orderId, orderPaymentStatus, cancelStatus, lineItems[]).
// ════════════════════════════════════════════════════════════════════════════
import { etatCommandeEbay } from './ebay-etat-commande.js';
import { numDeSku, numeroAnnonceEbay, annoncesVintedParNumero, annoncesLbcParNumero } from './double-vente.js';
import { cleNum } from './numerotation.js';
import { unSeulArticle } from './famille-republication.js';
import { enLigneDesLignes } from './enligne-regle.js';
import { identiteParLien, liensDesBrouillons, Q_BROUILLONS_EBAY } from '../../src/ebay/liensEbayVinted.js';   // (1er janv. 2027) un article SANS N°

// (31 déc., v19-ebay — Julien : « vendu sur eBay ⇒ retiré de Vinted, ou alors une notification urgente ») LA LIGNE QUE L'EXTENSION LIT :
// les annonces Vinted des ventes eBay relues. `ebay_tokens_vendu_direct` est cachée au navigateur (migration 058) : VRM fermé, rien
// n'arrivait à l'extension. Aucun jeton ici, seulement SES annonces Vinted (id, compte, N°, commande, heure).
export const LIGNE_VENDU_EBAY = 'vrm_vendu_ebay';

export const LIGNE_VENDU_DIRECT = 'ebay_tokens_vendu_direct';
export const GARDE_MS = 48 * 3600 * 1000;
export const ITEMS_MAX = 300;
const ID_COMMANDE = /^[A-Za-z0-9_-]{1,64}$/;
const ID_EBAY = /^\d{9,19}$/;
const ID_VINTED = /^\d{4,15}$/;
const ID_LBC = /^[\w-]{3,40}$/;
const NUM_OK = /^([A-Z]{1,3})?\d{1,6}$/;
const KINDS_VENDUE = new Set(['pending', 'partial', 'shipped']);   // payée, pas annulée (etatCommandeEbay)
const txt = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n);

// ── 1. LA COMMANDE RELUE PROUVE-T-ELLE LA VENTE ? (pur) ─────────────────────
// `order` : la réponse de getOrder ; `orderId`, `itemId` : ce que la notification a dit.
// Rend { ok:true, lignes:[{ itemId, sku }] } · { ok:false, raison }.
export function commandeProuvee(order, { orderId, itemId = '' } = {}) {
  if (!order || typeof order !== 'object' || !Array.isArray(order.lineItems)) return { ok: false, raison: 'forme' };
  if (String(order.orderId || '') !== String(orderId || '')) return { ok: false, raison: 'autre-commande' };
  const kind = etatCommandeEbay(order).kind;
  if (!KINDS_VENDUE.has(kind)) return { ok: false, raison: kind === 'cancelled' || kind === 'refunded' ? 'annulee' : 'pas-payee' };
  const lignes = order.lineItems.filter((l) => l && ID_EBAY.test(String(l.legacyItemId || '')))
    .map((l) => ({ itemId: String(l.legacyItemId), sku: txt(l.sku, 40) }));
  if (!lignes.length) return { ok: false, raison: 'sans-annonce' };
  if (itemId && !lignes.some((l) => l.itemId === String(itemId))) return { ok: false, raison: 'autre-annonce' };
  return { ok: true, lignes };
}

// ── 2. CE QU'IL FAUT RETIRER, PAR IDENTITÉ (pur) ────────────────────────────
// `annonces` : Map itemId → l'annonce rangée (`ebay_listings{suffixe}`, pour `depuis`) ;
// `vinted`, `lbc` : Map N° → [{ id, uid? }] (null = pas su : ce site ne dit rien).
export function aRetirer({ lignes, annonces, mk, fiches, liensEbay, vinted, lbc, brouillons = [], vintedParId = null }) {
  const lien = identiteParLien(liensEbay, { brouillons, fiches });
  const numeros = [], masquer = [], retirer = [], sautes = [], pasSurs = [];
  for (const l of lignes || []) {
    const a = { ...((annonces && annonces.get(l.itemId)) || {}), itemId: l.itemId, sku: l.sku };
    const n = numeroAnnonceEbay(a, mk, fiches, liensEbay);
    if (!n || !NUM_OK.test(cleNum(n))) {
      // (1er janv. 2027, v25-deux-sens) SANS N° : l'annonce Vinted reliée à CETTE annonce eBay par identifiants, en ligne, et seule.
      const c = numDeSku(l.sku) ? '' : lien.deEbay(l.itemId);
      if (c) {
        const enV = [...(vintedParId || new Map())].filter(([id]) => lien.deVinted(id) === c);
        if (enV.length === 1 && ID_VINTED.test(enV[0][0]) && /^\d{1,20}$/.test(String(enV[0][1]))) { if (!masquer.some((x) => x.id === enV[0][0])) masquer.push({ id: enV[0][0], uid: String(enV[0][1]), num: '' }); continue; }
      }
      sautes.push({ itemId: l.itemId, raison: 'numero-pas-sur' });
      // (1er janv. 2027) La référence nomme un N°, mais la date de publication n'est pas sue : rien n'est retiré, et c'est DIT (« à vérifier »).
      const d = a.depuis ? '' : cleNum(numDeSku(l.sku) || '');
      if (d && NUM_OK.test(d)) { if (!numeros.includes(d)) numeros.push(d); if (!pasSurs.includes(d)) pasSurs.push(d); }
      continue;
    }
    const k = cleNum(n);
    if (!numeros.includes(k)) numeros.push(k);
    // Deux annonces Vinted en ligne sous ce N° : une seule si l'une est la republication de l'autre ; sinon on ne sait pas laquelle est partie.
    const enV = (vinted && vinted.get(k)) || [];
    if (enV.length > 1 && !unSeulArticle(enV.map((v) => v.id), fiches)) { pasSurs.push(k); }
    else for (const v of enV) {
      if (v && ID_VINTED.test(String(v.id)) && /^\d{1,20}$/.test(String(v.uid || '')) && !masquer.some((x) => x.id === String(v.id)))
        masquer.push({ id: String(v.id), uid: String(v.uid), num: k });
    }
    for (const b of (lbc && lbc.get(k)) || []) {
      if (b && ID_LBC.test(String(b.id)) && !retirer.some((x) => x.id === String(b.id))) retirer.push({ site: 'leboncoin', id: String(b.id), num: k });
    }
  }
  return { numeros, masquer, retirer, sautes, pasSurs, vintedPasSu: vinted == null, lbcPasSu: lbc == null };
}

// ── 3. LA LIGNE RANGÉE (pure, rejouable) ────────────────────────────────────
// { v:1, maj, masquer:[{ id, uid, num, site:'eBay', o, at }], retirer:[{ site, id, num, venduSur:'eBay', o, at }] }
// Rend la ligne neuve, ou undefined (rien de neuf : la même commande déjà rangée pour ces annonces).
export function venduDirectApres(d, { orderId, masquer = [], retirer = [], maintenant = Date.now() }) {
  const base = d && typeof d === 'object' ? d : {};
  const frais = (e) => e && typeof e === 'object' && Number(e.at) > 0 && maintenant - Number(e.at) < GARDE_MS;
  const m0 = (Array.isArray(base.masquer) ? base.masquer : []).filter(frais);
  const r0 = (Array.isArray(base.retirer) ? base.retirer : []).filter(frais);
  const cle = (e) => String(e.site || '') + ':' + String(e.id) + '|' + String(e.o);
  const deja = new Set([...m0.map((e) => cle({ ...e, site: 'vinted' })), ...r0.map(cle)]);
  const mN = masquer.map((e) => ({ id: e.id, uid: e.uid, num: e.num, site: 'eBay', o: orderId, at: maintenant })).filter((e) => !deja.has(cle({ ...e, site: 'vinted' })));
  const rN = retirer.map((e) => ({ site: e.site, id: e.id, num: e.num, venduSur: 'eBay', o: orderId, at: maintenant })).filter((e) => !deja.has(cle(e)));
  const expire = m0.length !== (Array.isArray(base.masquer) ? base.masquer.length : 0) || r0.length !== (Array.isArray(base.retirer) ? base.retirer.length : 0);
  if (!mN.length && !rN.length && !expire) return undefined;
  const { rev: _r, ...reste } = base;
  return { ...reste, v: 1, maj: maintenant, masquer: [...mN, ...m0].slice(0, ITEMS_MAX), retirer: [...rN, ...r0].slice(0, ITEMS_MAX) };
}

// ── 4. LA FABRIQUE (dépendances injectées : le banc sert un faux eBay et une fausse base) ─────────
//   accessToken(owner, suffixe)  → { ok, token }
//   lireCommande(token, orderId) → { status, ok, data }
//   lireIdentites(owner, suffixe) → undefined (pas su) · { mk, fiches, liensEbay, annonces: Map, vinted: Map|null, lbc: Map|null }
//   modifierDonnee(id, owner, fn) → true · false · null
//   annoncer({ owner, orderId, plan, identites, titre }) → (31 déc.) la ligne de l'extension et la notification urgente ; ne lève jamais
export function creerVenteDirect({ accessToken, lireCommande, lireIdentites, modifierDonnee, annoncer = null, maintenant = () => Date.now() }) {
  async function traiter({ owner, compte, orderId, itemId = '' }) {
    if (!ID_COMMANDE.test(String(orderId || ''))) return { ok: true, rien: 'sans-commande' };
    const suffixe = (compte && compte.suffixe) || '';
    let at;
    try { at = await accessToken(owner, suffixe); } catch (_) { at = null; }
    // Aucun compte relié, ou eBay a refusé la connexion (`reconnecter`) : rejouer n'y changera rien — la vente est dite
    // (« Reconnecte eBay »), l'app relira eBay à sa reconnexion. Une base ou un eBay muet ⇒ rejouer.
    if (at && !at.ok && (at.reason === 'not-connected' || at.reason === 'reconnecter')) return { ok: true, rien: 'jeton' };
    if (!at || !at.ok || !at.token) return { ok: false, rejouer: true, raison: 'jeton' };
    const c = await lireCommande(at.token, String(orderId));
    if (!c || c.status === 0 || c.status >= 500 || c.status === 429) return { ok: false, rejouer: true, raison: 'ebay' };
    if (c.status === 404) return { ok: true, rien: 'introuvable' };
    if (!c.ok) return { ok: false, rejouer: true, raison: 'ebay-' + c.status };
    const p = commandeProuvee(c.data, { orderId, itemId });
    if (!p.ok) return { ok: true, rien: p.raison };
    const id = await lireIdentites(owner, suffixe);
    if (id === undefined) return { ok: false, rejouer: true, raison: 'base' };
    const plan = aRetirer({ lignes: p.lignes, ...id });
    const l0 = (Array.isArray(c.data.lineItems) ? c.data.lineItems : []).find((l) => l && plan.numeros.length) || {};
    const dire = async () => { if (typeof annoncer === 'function' && (plan.numeros.length || plan.masquer.length)) { try { await annoncer({ owner, orderId: String(orderId), plan, identites: id, titre: txt(l0.title, 80) }); } catch (_) { /* la liste, elle, est rangée */ } } };
    if (!plan.masquer.length && !plan.retirer.length) await dire();
    if (!plan.masquer.length && !plan.retirer.length) return { ok: true, rien: plan.numeros.length ? 'pas-ailleurs' : 'numero-pas-sur', numeros: plan.numeros, sautes: plan.sautes };
    const w = await modifierDonnee(LIGNE_VENDU_DIRECT, owner, (d) => venduDirectApres(d, { orderId: String(orderId), masquer: plan.masquer, retirer: plan.retirer, maintenant: maintenant() }));
    if (w !== true) return { ok: false, rejouer: true, raison: 'ecriture' };
    await dire();
    return { ok: true, numeros: plan.numeros, masquer: plan.masquer.length, retirer: plan.retirer.length };
  }
  return { traiter };
}

// ── 5. LES LECTURES D'IDENTITÉ D'UN VENDEUR (la vraie base) ─────────────────
// Les MÊMES lignes et projections que l'alerte « double vente » (api/email-inbound.js `lireAnnoncesAilleurs`) :
// jamais `select=data` (§4.4), paginé (§4.5), filtré par CE vendeur (`portee`). Une lecture ratée ⇒ undefined (pas su ⇒
// rien n'est rangé, eBay renvoie). Un site illisible seul ⇒ null pour lui (il ne dit rien), les autres continuent.
const objetJson = (v) => {
  if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { return undefined; } }
  if (v == null) return null;
  return typeof v === 'object' && !Array.isArray(v) ? v : undefined;
};
export function lecteurIdentites({ lirePagine, maintenant = () => Date.now() }) {
  return async (owner, suffixe = '') => {
    const q = (r) => lirePagine(owner, r);
    const [mainL, ebL, vL, vP, vS, lbcL, lbcV, lbcA, dateL, brL] = await Promise.all([
      q('id=eq.main&select=mk:data->vrm_numerotation,fiches:data->vinted_annonce_numeros,liensEbay:data->vrm_ebay_liens,retirees:data->vrm_annonces_retirees,liens:data->vrm_lbc_liens'),
      q(`id=eq.ebay_listings${suffixe}&select=items:data->items`),
      q('id=like.harvest_%25_listings&select=id,cap:data->>capturedAt,uid:data->uid,items:data->payload->items'),
      q('id=like.harvest_%25_enligne&select=id,cap:data->>capturedAt,complet:data->complet,ids:data->ids,items:data->items'),
      q('id=like.harvest_%25_supprimees&select=id,ids:data->ids'),
      q('id=eq.lbc_listings&select=items:data->items,lectures:data->lectures'),
      q('id=eq.lbc_ventes&select=ventes:data->ventes'),
      q('id=eq.lbc_accounts&select=accounts:data->accounts'),
      q(`id=eq.ebay_marques${suffixe}&select=depuis:data->depuis`),   // la date de publication d'une annonce déjà sortie de la liste (vendue)
      q(Q_BROUILLONS_EBAY.replace(/\*/g, '%25')),
    ]);
    if (!mainL || !ebL || !brL) return undefined;
    const m0 = mainL[0] || null;
    const mk = m0 ? objetJson(m0.mk) : null, fiches = m0 ? objetJson(m0.fiches) : null, liensEbay = m0 ? objetJson(m0.liensEbay) : null;
    // Le marqueur 013 ou les fiches illisibles : on ne sait pas si un SKU désigne encore sa paire ⇒ pas su.
    if (mk === undefined || fiches === undefined || liensEbay === undefined || !fiches) return undefined;
    const items = ebL[0] && Array.isArray(ebL[0].items) ? ebL[0].items : [];
    const annonces = new Map(items.filter((a) => a && a.itemId).map((a) => [String(a.itemId), a]));
    for (const [k, t] of Object.entries(objetJson(dateL && dateL[0] && dateL[0].depuis) || {})) { const a = annonces.get(k); if (!a || !a.depuis) annonces.set(k, { ...(a || { itemId: k }), depuis: Number(t) || null }); }
    let vinted = null, vintedParId = null; const vintedAConfirmer = new Map();
    const retirees = m0 ? objetJson(m0.retirees) : null;
    if (vL && vS && retirees !== undefined) {
      const supp = new Map();
      for (const r of vS) { const k = /^harvest_(\d+)_supprimees$/.exec(String((r && r.id) || '')); const ids = objetJson(r && r.ids); if (k && ids) supp.set(k[1], ids); }
      const lignesL = vL.filter((r) => /^harvest_\d+_listings$/.test(String((r && r.id) || ''))).map((r) => ({ ...r, items: typeof r.items === 'string' ? (() => { try { return JSON.parse(r.items); } catch (_) { return null; } })() : r.items }));
      if (lignesL.every((r) => r.items == null || Array.isArray(r.items))) {
        const L1 = lignesL.map((r) => ({ id: r.id, cap: r.cap, data: { uid: r.uid, capturedAt: r.cap, payload: { items: Array.isArray(r.items) ? r.items : [] } } }));
        vintedParId = new Map();
        for (const [uid, res] of enLigneDesLignes(L1, vP ? vP.filter((r) => /^harvest_\d+_enligne$/.test(String((r && r.id) || ''))) : null, supp, maintenant()).parCompte) if (!(retirees || {})[uid]) for (const x of res.enLigne || []) vintedParId.set(String(x.id), String(uid));
        vinted = annoncesVintedParNumero(lignesL, vP ? vP.filter((r) => /^harvest_\d+_enligne$/.test(String((r && r.id) || ''))) : null, supp, fiches, retirees || {}, maintenant(), vintedAConfirmer);
      }
    }
    let lbc = null;
    const liens = m0 ? objetJson(m0.liens) : null;
    if (lbcL && lbcV && lbcA && liens !== undefined) {
      const it = lbcL[0] ? objetJson(lbcL[0].items) : null, ve = lbcV[0] ? objetJson(lbcV[0].ventes) : null;
      const ac = lbcA[0] ? objetJson(lbcA[0].accounts) : null, le = lbcL[0] ? objetJson(lbcL[0].lectures) : null;
      if (it !== undefined && ve !== undefined && ac !== undefined && le !== undefined) lbc = annoncesLbcParNumero(it || {}, ve || {}, liens || {}, mk, ac || {}, le || {}, maintenant());
    }
    return { mk, fiches, liensEbay: liensEbay || {}, annonces, vinted, lbc, vintedAConfirmer, brouillons: liensDesBrouillons(brL), vintedParId };
  };
}
