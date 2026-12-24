// ── api/_lib/ebay-frais-hors-vente.js — LES FRAIS eBAY LIÉS À AUCUNE VENTE, PAR MOIS (24 déc. 2026, lot ebay-europe-24dec, n° 70) ──
// Julien a validé le 24 déc. : « compter dans le bénéfice les frais eBay qui ne sont liés à aucune vente : abonnement
// Boutique, frais d'insertion, publicité ». Sans eux le bénéfice affiché est trop beau : un chiffre faux (§5).
//
// D'OÙ VIENNENT LES CHIFFRES — rien n'est estimé :
//   · Finances API `getTransactions` (déjà lue par l'action `argent`, api/_lib/ebay-tableau.js : 90 jours, 3 pages de 200) ;
//   · un frais HORS VENTE = `transactionType` NON_SALE_CHARGE qui ne nomme AUCUNE commande (ni `orderId`, ni une
//     référence ORDER_ID). Un frais de pub « coût par vente » nomme sa commande : il est celui d'une vente (déjà suivi par
//     le relevé eBay, `autresFrais`), jamais compté deux fois ici ;
//   · un CREDIT (remboursement d'un frais par eBay) se retranche ;
//   · l'euro seulement (§3 International) : une autre devise est COMPTÉE à part (`autreDevise`), jamais convertie.
// LA COUVERTURE (§5 « un total partiel qui se présente comme complet est pire qu'un total absent ») : un mois est
// `couvert` seulement si la lecture est COMPLÈTE (toutes les pages) et que sa fenêtre commence avant le 1er du mois
// (heure de Paris). Le mois le plus ancien de la fenêtre est en général PARTIEL (`couvert:false`) : l'app l'écrit « au
// moins », jamais comme le total. Un mois jamais lu n'existe pas dans la ligne : l'app l'écrit « — ».
// La fusion garde ce qui a été lu avant : un mois couvert n'est remplacé que par une lecture qui le couvre aussi.
// Rangé dans `ebay_versements{suffixe}.horsVenteMois` (des mois, des centimes, des types — jamais un acheteur).

const ID_COMMANDE = /^[A-Za-z0-9-]{1,64}$/;
const MOIS = /^\d{4}-\d{2}$/;
export const MOIS_GARDES = 24;

// Le mois (heure de Paris) d'un instant.
export function moisParis(t) {
  const d = new Date(t);
  if (!Number.isFinite(d.getTime())) return '';
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit' }).formatToParts(d);
  const y = (p.find((x) => x.type === 'year') || {}).value, m = (p.find((x) => x.type === 'month') || {}).value;
  return y && m ? `${y}-${m}` : '';
}
// L'instant du 1er du mois à 00:00, heure de Paris (UTC+1 ou +2).
export function debutMoisParis(ym) {
  if (!MOIS.test(String(ym))) return NaN;
  const [y, m] = ym.split('-').map(Number);
  for (const h of [-1, -2]) { const t = Date.UTC(y, m - 1, 1, 0, 0, 0) + h * 3600000; if (moisParis(t) === ym && moisParis(t - 1) !== ym) return t; }
  return Date.UTC(y, m - 1, 1) - 3600000;
}
const moisSuivant = (ym) => { const [y, m] = ym.split('-').map(Number); return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`; };

const refCommande = (t) => (Array.isArray(t && t.references) ? t.references : [])
  .some((x) => x && String(x.referenceType || '').toUpperCase() === 'ORDER_ID' && ID_COMMANDE.test(String(x.referenceId || '')));
const centimes = (m) => {
  if (!m || typeof m !== 'object') return null;
  const brut = String(m.value ?? '').trim().replace(',', '.');
  if (!/^-?\d{1,9}(\.\d{1,4})?$/.test(brut)) return null;
  const c = String(m.currency || '');
  return /^[A-Z]{3}$/.test(c) ? { c: Math.round(Number(brut) * 100), devise: c } : null;
};

// Les frais hors vente d'une réponse BRUTE de getTransactions (ses `transactions`). null = forme illisible.
export function fraisHorsVenteBruts(transactions) {
  if (!Array.isArray(transactions)) return null;
  const out = [];
  for (const t of transactions) {
    if (!t || typeof t !== 'object') continue;
    if (String(t.transactionType || '').toUpperCase() !== 'NON_SALE_CHARGE') continue;
    if (ID_COMMANDE.test(String(t.orderId || '')) || refCommande(t)) continue;   // nomme une commande : frais d'une vente
    const m = centimes(t.amount);
    const quand = Date.parse(String((t.transactionDate && (t.transactionDate.value || t.transactionDate)) || ''));
    out.push({ type: String(t.feeType || 'AUTRE').toUpperCase().replace(/[^A-Z_]/g, '').slice(0, 40) || 'AUTRE', credit: String(t.bookingEntry || '').toUpperCase() === 'CREDIT', montant: m, quand: Number.isFinite(quand) ? quand : null });
  }
  return out;
}

// Les mois d'UNE lecture : { [ym]: { c, n, types, couvert, sansMontant, autreDevise } }, de `depuis` à `maintenant`.
export function moisDeLecture(frais, { depuis, complet, maintenant = Date.now(), devise = 'EUR' }) {
  if (!Array.isArray(frais)) return null;
  const t0 = Date.parse(String(depuis || ''));
  if (!Number.isFinite(t0)) return null;
  const out = {};
  const dernier = moisParis(maintenant);
  for (let ym = moisParis(t0), i = 0; ym && ym <= dernier && i < 40; ym = moisSuivant(ym), i++) {
    out[ym] = { c: 0, n: 0, types: {}, couvert: complet === true && t0 <= debutMoisParis(ym), sansMontant: 0, autreDevise: 0 };
  }
  for (const f of frais) {
    const ym = f.quand != null ? moisParis(f.quand) : '';
    const m = out[ym];
    if (!m) continue;
    if (!f.montant) { m.sansMontant++; m.couvert = false; continue; }
    if (f.montant.devise !== devise) { m.autreDevise++; continue; }
    const s = f.credit ? -f.montant.c : f.montant.c;
    m.c += s; m.n++;
    m.types[f.type] = (m.types[f.type] || 0) + s;
  }
  return out;
}

// La fusion avec la ligne rangée : un mois couvert n'est remplacé que par un mois couvert ; 24 mois gardés au plus.
export function fusionMois(avant, neufs) {
  const a = avant && typeof avant === 'object' && !Array.isArray(avant) ? avant : {};
  const out = {};
  for (const [ym, m] of Object.entries(a)) if (MOIS.test(ym) && m && typeof m === 'object' && Number.isInteger(m.c)) out[ym] = m;
  for (const [ym, m] of Object.entries(neufs || {})) {
    const v = out[ym];
    if (v && v.couvert === true && m.couvert !== true) continue;
    out[ym] = m;
  }
  const cles = Object.keys(out).sort().slice(-MOIS_GARDES);
  return Object.fromEntries(cles.map((k) => [k, out[k]]));
}
