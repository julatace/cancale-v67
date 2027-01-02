// api/_lib/vente-vinted-ebay.js
// ════════════════════════════════════════════════════════════════════════════
//  VENDU SUR VINTED ⇒ L'ANNONCE eBAY DU MÊME ARTICLE, SANS ATTENDRE QUE VRM SOIT OUVERT (31 déc. 2026, v19-ebay)
// ════════════════════════════════════════════════════════════════════════════
// Julien (31 déc.) : « si c'est vendu sur Vinted et que le même N° est sur eBay, ça doit se retirer d'eBay automatiquement et sans
// erreur, ou alors une notification urgente comme quoi il faut retirer ».
//
// Le trou d'avant : le contrôle du serveur (api/_lib/ebay-encore-serveur.js) ne lisait que la liste PUBLIÉE PAR L'APP
// (`vrm_retirer_partout`), et le retrait immédiat ne partait que d'un E-MAIL de vente. Sans e-mail relié et sans rouvrir VRM, une
// vente captée par l'extension laissait l'annonce eBay achetable jusqu'à la prochaine ouverture (et au-delà de 48 h la liste
// n'était même plus lue). Ici, le serveur lit lui-même les transactions Vinted que l'extension a rangées.
//
// Règles (PURES, exécutées par scripts/audit-retrait-croise.cjs) — rien de neuf sur l'identité (§5) :
//   · la VENTE : une transaction où il est VENDEUR, avec un état de commande qui ne la fait pas revenir (`classifyOrderStatus`) ;
//   · l'ARTICLE : l'annonce vendue ⇒ SA fiche ⇒ son N° ; l'annonce eBay ⇒ son N° (`numeroAnnonceEbay` : lien posé, SKU `VRM-n`
//     traduit par 013). Jamais un titre, jamais une photo ;
//   · SÛR (`items`) : un seul article sous ce N° (une chaîne de republications = un article), une seule annonce eBay, mise en ligne
//     AVANT la vente (date du paiement). Tout le reste ⇒ `pasSurs` : rien d'automatique, une notification avec le geste.
// Lectures projetées (§4.4) ; une lecture ratée ⇒ undefined (« pas su » : rien n'est fait, rien n'est noté).
import { cleNum } from './numerotation.js';
import { classifyOrderStatus } from './ventes-regle.js';
import { numeroAnnonceEbay } from './double-vente.js';
import { unSeulArticle, racineRepublication } from './famille-republication.js';
import { identiteParLien, liensDesBrouillons, Q_BROUILLONS_EBAY } from '../../src/ebay/liensEbayVinted.js';   // (1er janv. 2027) un article SANS N°

export const FENETRE_VENTES_MS = 4 * 24 * 3600000;    // les ventes dont l'état a bougé depuis 4 jours (le passage est horaire)
export const VENTES_MAX = 300;
const ID_EBAY = /^\d{9,19}$/, ID_VINTED = /^\d{4,15}$/;

// Une ligne projetée ⇒ une vente PROUVÉE, ou null. `v` : { id, it, ti, sens, paye, maj }.
export function venteProuvee(v) {
  if (!v || v.sens !== 'seller' || !String(v.ti || '').trim() || !ID_VINTED.test(String(v.it || ''))) return null;
  if (classifyOrderStatus(String(v.ti)) === 'cancelled') return null;
  const m = /^harvest_(\d{1,20})_txn_(\d{3,20})$/.exec(String(v.id || ''));
  if (!m) return null;
  const at = Date.parse(v.paye || '');
  return { uid: m[1], tx: m[2], it: String(v.it), at: Number.isFinite(at) ? at : null };
}

// Le plan. `annonces` : [{ itemId, sku, depuis, title, photo, variantes, compte }] ; rend { items, pasSurs } au format de
// `vrm_retirer_partout` ({ site:'ebay', id, compte, num, venduSur:'Vinted', titre, photo, venteLe, raison? }).
export function planVentesVinted({ ventes, annonces, fiches, mk, liensEbay, brouillons = [] }) {
  const F = fiches && typeof fiches === 'object' ? fiches : {};
  const items = [], pasSurs = [], numerotees = new Set(), parNum = new Map(), porteurs = new Map();
  for (const a of annonces || []) {
    if (!a || !ID_EBAY.test(String(a.itemId || ''))) continue;
    const variantes = Array.isArray(a.variantes) && a.variantes.length ? a.variantes : null;
    for (const x of variantes || [a]) {
      const n = numeroAnnonceEbay(variantes ? { itemId: a.itemId, sku: x && x.sku, depuis: a.depuis } : a, mk, F, variantes ? null : liensEbay);
      if (n) { numerotees.add(String(a.itemId)); if (!parNum.has(n)) parNum.set(n, []); parNum.get(n).push({ a, variante: !!variantes }); }
    }
  }
  // (1er janv. 2027, v25-deux-sens) SANS N° : l'annonce Vinted vendue et l'annonce eBay sont reliées par leurs identifiants (publiée de l'un
  // à l'autre par VRM). Deux annonces eBay pour une annonce Vinted ⇒ `ebayDe` en rend deux ⇒ « à vérifier ».
  const lien = identiteParLien(liensEbay, { brouillons, fiches: F });
  const parLien = (v) => lien.ebayDe(v.it).map((id) => (annonces || []).find((a) => a && String(a.itemId) === id)).filter((a) => a && !numerotees.has(String(a.itemId))).map((a) => ({ a, variante: !!(Array.isArray(a.variantes) && a.variantes.length) }));
  for (const [id, f] of Object.entries(F)) { const n = f && f.numero != null ? cleNum(f.numero) : ''; if (n && parNum.has(n)) { if (!porteurs.has(n)) porteurs.set(n, []); porteurs.get(n).push(id); } }
  const vus = new Set();
  for (const v of ventes || []) {
    const n = F[v.it] && F[v.it].numero != null ? cleNum(F[v.it].numero) : '';
    const parN = n ? parNum.get(n) : null, hits = parN || parLien(v), sans = !parN;
    if (!hits.length) continue;
    const ids = sans ? [v.it] : porteurs.get(n) || [];
    // Une annonce née de l'annonce VENDUE (republiée après) : l'article est peut-être revenu.
    const revenu = ids.some((id) => { if (id === v.it) return false; let p = id; for (let k = 0; k < 40 && F[p]; k++) { const q = String(F[p].recreeDe || F[p].repriseDe || ''); if (!q) return false; if (q === v.it) return true; p = q; } return false; });
    for (const { a, variante } of hits) {
      const debut = Date.parse(a.depuis || '');
      if (Number.isFinite(debut) && v.at != null && debut > v.at) continue;   // mise en ligne APRÈS cette vente : ce n'est pas la même mise en vente
      const raison = !unSeulArticle(ids, F) || !racineRepublication(v.it, F) ? 'numero-double' : revenu ? 'remis-en-vente' : hits.length > 1 ? 'plusieurs-annonces'
        : variante ? 'variante' : v.at == null || !Number.isFinite(debut) ? 'date-pas-sue' : '';
      const e = { site: 'ebay', id: String(a.itemId), compte: String(a.compte || 'principal'), num: sans ? '' : n, ...(sans ? { parLien: v.it } : {}), venduSur: 'Vinted', titre: String(a.title || '').slice(0, 140), photo: a.photo || null,
        ...(v.at != null ? { venteLe: new Date(v.at).toISOString() } : {}), tx: v.tx, ...(raison ? { raison } : {}) };
      if (vus.has(e.id)) continue;
      vus.add(e.id);
      (raison ? pasSurs : items).push(e);
    }
  }
  return { items, pasSurs };
}

// La liste de l'app + ce que le serveur a trouvé. L'app a relu cette vente APRÈS son dernier état, liste COMPLÈTE ⇒ SA liste fait foi.
export function joindreListe(liste, plan, { depuisMs = 0, maintenant = Date.now() } = {}) {
  const L = liste && typeof liste === 'object' && Array.isArray(liste.items) ? liste : null;
  if (!plan || !(plan.items.length || plan.pasSurs.length)) return L;
  if (L && L.complet === true && Number(L.at) > depuisMs) return L;
  const dans = new Set([...(L ? L.items : []), ...(L && Array.isArray(L.pasSurs) ? L.pasSurs : [])].filter((e) => e && e.site === 'ebay').map((e) => String(e.id)));
  const neuf = (l) => l.filter((e) => !dans.has(e.id));
  return { ...(L || { v: 1, complet: false }), at: maintenant, items: [...(L ? L.items : []), ...neuf(plan.items)], pasSurs: [...(L && Array.isArray(L.pasSurs) ? L.pasSurs : []), ...neuf(plan.pasSurs)] };
}

// Les ventes récentes d'UN vendeur, puis (seulement s'il y en a de nouvelles) ses fiches et ses annonces eBay rangées.
// `lireProjection(owner, chemin)` ⇒ lignes | undefined. `vues` : { tx: ms } déjà jugées. Rend undefined (pas su) · { plan, tx, depuisMs }.
export async function lireVentesVinted(owner, { lireProjection, mk, vues = {}, maintenant = Date.now() }) {
  const depuis = new Date(maintenant - FENETRE_VENTES_MS).toISOString();
  const T = await lireProjection(owner, `app_data?id=like.harvest_*_txn_*&meta->>status_updated_at=gte.${encodeURIComponent(depuis)}&select=id,it:meta->>item_id,ti:meta->>status_title,maj:meta->>status_updated_at,sens:data->payload->transaction->>user_side,paye:data->payload->transaction->>debit_processed_at&limit=${VENTES_MAX}`);
  if (!Array.isArray(T)) return undefined;
  const ventes = T.map((v) => { const p = venteProuvee(v); return p ? { ...p, maj: Date.parse(v.maj || '') || 0 } : null; }).filter((v) => v && !(Number(vues[v.tx]) > 0));
  if (!ventes.length) return { plan: null, tx: [], depuisMs: 0 };
  const [M, L, B] = await Promise.all([
    lireProjection(owner, 'app_data?id=eq.main&select=fiches:data->vinted_annonce_numeros,liens:data->vrm_ebay_liens'),
    lireProjection(owner, 'app_data?id=like.ebay_listings*&select=id,items:data->items'),
    lireProjection(owner, 'app_data?' + Q_BROUILLONS_EBAY),
  ]);
  if (!Array.isArray(M) || !Array.isArray(L) || !Array.isArray(B)) return undefined;
  const fiches = M[0] && M[0].fiches && typeof M[0].fiches === 'object' ? M[0].fiches : null;
  if (!fiches) return undefined;                                       // sans fiches, aucun N° n'est sûr
  const annonces = L.flatMap((l) => { const s = /^ebay_listings(?:_([a-z0-9]+))?$/.exec(String((l && l.id) || '')); return s && Array.isArray(l.items) ? l.items.map((a) => ({ ...a, compte: s[1] || 'principal' })) : []; });
  const plan = planVentesVinted({ ventes, annonces, fiches, mk, liensEbay: (M[0] && M[0].liens) || {}, brouillons: liensDesBrouillons(B) });
  return { plan, tx: ventes.map((v) => v.tx), depuisMs: Math.max(0, ...ventes.map((v) => v.maj)) };
}
