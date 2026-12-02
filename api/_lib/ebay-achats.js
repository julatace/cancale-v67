// api/_lib/ebay-achats.js
// ────────────────────────────────────────────────────────────────────────────
// SES ACHATS eBAY, RANGÉS (1er déc. 2026, lot tout-compter-2).
// Julien : « je veux que tu comptabilises toutes les ventes, les achats etc ».
// Ses achats eBay n'étaient lus qu'À LA DEMANDE (Achats → eBay, route `achats`,
// Trading `GetMyeBayBuying` → WonList, 60 jours au plus chez eBay) et rangés nulle
// part : ni registre des achats, ni export comptable, ni livre de police, ni
// « Achetés, pas en ligne ». ⇒ ils sont rangés, compte par compte, dans
// `ebay_achats{suffixe}` = { v, achats: [...], capturedAt (ms), lusA (ms), complet }.
//
// Qui écrit (aucune fonction de plus, plafond des 12 tenu) :
//   · la relecture des commandes (`relireCommandesCompte` : l'app à l'ouverture, la
//     veille, le cron du matin) — au plus toutes les `RELIRE_ACHATS_MS` par compte ;
//   · la route `achats` (Achats → eBay) : ce qu'elle vient de lire, rangé aussi.
//
// Règles :
//   · IDENTITÉ = la ligne achetée (`OrderLineItemID`, « ItemID-TransactionID »), jamais le
//     titre ; à défaut `ItemID-TransactionID` lus. Le n° de commande (`orderId`) est GARDÉ à
//     côté mais n'est pas l'identité : eBay le change quand il regroupe des achats d'un même
//     vendeur. Une ligne sans identité n'est pas rangée (mieux vaut un blanc qu'un faux, §5).
//   · FUSION : une ligne déjà rangée n'est jamais retirée (WonList ne rend que 60 jours :
//     un achat plus ancien reste) ; une ligne relue remplace ce qu'on en savait.
//   · PRIX : `TransactionPrice` × `QuantityPurchased` (l'article seul, sans port ni frais),
//     en centimes, avec SA devise. Quantité illisible ⇒ aucun prix (jamais deviné). La
//     conversion n'existe pas : l'app écarte et DIT une autre devise que l'euro.
//   · AUCUNE donnée sur le vendeur n'est rangée (ni pseudo, ni adresse) : un pseudo d'un
//     tiers rangé devrait être effacé à sa notification de suppression de compte eBay
//     (api/_lib/ebay-suppression.js) — on ne range donc rien qu'il faudrait effacer.
//   · « Pas su » (eBay muet, réponse illisible, base injoignable) ⇒ RIEN n'est écrit : la
//     dernière capture reste, jamais une liste vide à sa place.
// ────────────────────────────────────────────────────────────────────────────
import { achatsEbay } from './ebay-apres-vente.js';
import { lireXmlEbay } from './ebay-gestion.js';

export const LIGNE_ACHATS = 'ebay_achats';
export const RELIRE_ACHATS_MS = 3 * 60 * 60 * 1000;
export const PAGES_ACHATS_MAX = 3;
// La même forme d'identité que la feuille « Relier un achat » (src/achatsAutresRelier.js).
const ID = /^[A-Za-z0-9_-]{1,40}$/;
const NUM = /^\d{1,24}$/;
const txt = (v, n = 200) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const dateIso = (v) => { const t = Date.parse(String(v || '')); return Number.isFinite(t) ? new Date(t).toISOString() : null; };

// L'identité d'une ligne achetée, ou '' (pas rangée).
export function identiteAchatEbay(a) {
  if (!a || typeof a !== 'object') return '';
  const l = txt(a.ligne, 60);
  if (ID.test(l)) return l;
  const it = txt(a.itemId, 30), tr = txt(a.transactionId, 30);
  return NUM.test(it) && NUM.test(tr) && ID.test(it + '-' + tr) ? it + '-' + tr : '';
}

// Une ligne lue (`achatsEbay`) ⇒ la ligne rangée, ou null.
export function achatRange(a) {
  const id = identiteAchatEbay(a);
  if (!id) return null;
  const pu = Number(String(a.prix == null ? '' : a.prix).replace(',', '.'));
  const q = /^\d{1,4}$/.test(txt(a.quantite)) ? Number(a.quantite) : null;
  const centimes = Number.isFinite(pu) && pu > 0 && q && q > 0 ? Math.round(pu * 100) * q : null;
  const devise = /^[A-Z]{3}$/.test(txt(a.devise)) ? txt(a.devise) : null;
  const photo = typeof a.photo === 'string' && /^https:\/\/i\.ebayimg\.com\//.test(a.photo) ? a.photo.slice(0, 400) : null;
  return {
    id, orderId: txt(a.orderId, 40) || null, itemId: NUM.test(txt(a.itemId)) ? txt(a.itemId) : null,
    titre: txt(a.titre, 160), centimes, devise, quantite: q, date: dateIso(a.date), payeLe: dateIso(a.payeLe), expedieLe: dateIso(a.expedieLe),
    statut: txt(a.statut, 40), annulation: txt(a.annulation, 40), photo,
  };
}

// La ligne rangée `d` + les lignes lues ⇒ la nouvelle donnée. Toujours un objet (la date
// de lecture avance même sans nouvel achat : « lu il y a N min » dit vrai).
export function fusionAchatsEbay(d, lus, at = Date.now(), complet = true) {
  const avant = d && typeof d === 'object' && Array.isArray(d.achats) ? d.achats : [];
  const par = new Map();
  for (const a of avant) if (a && typeof a === 'object' && ID.test(String(a.id || ''))) par.set(String(a.id), a);
  for (const x of (Array.isArray(lus) ? lus : [])) {
    const r = achatRange(x);
    if (!r) continue;
    const ancien = par.get(r.id);
    // Relue : ce qu'eBay rend maintenant gagne, sans effacer ce qu'il ne rend plus (photo, suivi).
    par.set(r.id, ancien ? { ...ancien, ...Object.fromEntries(Object.entries(r).filter(([, v]) => v != null && v !== '')) } : r);
  }
  const achats = [...par.values()].sort((a, b) => (Date.parse(b.date || '') || 0) - (Date.parse(a.date || '') || 0));
  return { v: 1, achats, capturedAt: at, lusA: at, complet: complet === true };
}

// Les pages de WonList lues l'une après l'autre. `{ ok, achats, complet, status, reason }`.
// La 1re page ratée ⇒ ok:false (rien ne sera écrit) ; une suivante ratée ⇒ ce qui est lu, `complet` faux.
export async function lireAchatsEbay(token, { appel, pagesMax = PAGES_ACHATS_MAX } = {}) {
  const achats = [];
  let complet = false, status = 0;
  for (let p = 1; p <= pagesMax; p++) {
    const r = await appel(token, 'GetMyeBayBuying', `<WonList><Include>true</Include><DurationInDays>60</DurationInDays><Pagination><EntriesPerPage>100</EntriesPerPage><PageNumber>${p}</PageNumber></Pagination></WonList>`);
    const root = r && r.ok ? lireXmlEbay(r.xml, 'GetMyeBayBuying') : null;
    const l = root && ['Success', 'Warning'].includes(txt(root.Ack)) ? achatsEbay(root) : null;
    if (!l) {
      if (p === 1) return { ok: false, achats: [], complet: false, status: (r && r.status) || 0, reason: !r || !r.ok ? ((r && (r.status === 401 || r.status === 403)) ? 'refuse-ebay' : 'ebay') : 'illisible' };
      break;
    }
    status = r.status;
    achats.push(...l);
    const pages = Number(txt(root.WonList && root.WonList.PaginationResult && root.WonList.PaginationResult.TotalNumberOfPages));
    if (!(Number.isInteger(pages) && pages > p)) { complet = Number.isInteger(pages) || !root.WonList || l.length < 100; break; }
  }
  return { ok: true, achats, complet, status };
}

// Lire (si l'heure est venue, ou `force`) et ranger les achats d'UN compte.
// deps : { appel (Trading), lireProjection(id, owner, select), modifierDonnee(id, owner, f) }.
// Rend { ok, range, reason?, lus? } — `range === true` seulement si la base a CONFIRMÉ.
export async function relireAchatsCompte({ owner, suffixe = '', token, force = false, maintenant = Date.now(), deja = null }, deps) {
  const id = LIGNE_ACHATS + (suffixe || '');
  if (!force) {
    const p = await deps.lireProjection(id, owner, 'lusA:data->>lusA');
    if (p === undefined) return { ok: false, range: false, reason: 'base' };
    const lusA = p && Number(p.lusA);
    if (Number.isFinite(lusA) && lusA > 0 && maintenant - lusA < RELIRE_ACHATS_MS) return { ok: true, range: false, reason: 'recent' };
  }
  const lu = deja && Array.isArray(deja.achats) ? { ok: true, achats: deja.achats, complet: deja.complet === true } : await lireAchatsEbay(token, { appel: deps.appel });
  if (!lu.ok) return { ok: false, range: false, reason: lu.reason || 'ebay' };
  const w = await deps.modifierDonnee(id, owner, (d) => fusionAchatsEbay(d, lu.achats, maintenant, lu.complet));
  return { ok: w === true, range: w === true, lus: lu.achats.length, reason: w === true ? undefined : (w === null ? 'base' : 'ecriture') };
}
