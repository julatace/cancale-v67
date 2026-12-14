// ── LES PAIEMENTS eBAY EN ATTENTE (9 déc. 2026, lot ebay-paiements-fideles) ────────────────────
// Ce que l'argent eBay fait EN CE MOMENT : ce qui est RETENU (montant, raison et date de libération
// telles qu'eBay les écrit), le PROCHAIN versement et sa date, les DERNIERS versements arrivés.
// Règles PURES (aucun appel) : lues par la route (`creerTableauEbay().paiements`, action `paiements`
// de api/ebay.js) et par l'app (src/ebay/PaiementsEbay.jsx) — une seule règle (§5).
// Lois tenues ici :
//   · « pas su » ≠ 0 : une partie pas lue vaut `null` (l'écran dit « — » et « Réessayer ») ;
//   · une AUTRE devise que celle du compte est rangée À PART, jamais convertie ni additionnée ;
//   · la COUVERTURE est nommée : le détail des retenues lu couvre-t-il le montant retenu d'eBay ?
//   · rien n'est deviné : la raison est le texte d'eBay (`transactionMemo`), la date de libération
//     n'est posée que si eBay l'écrit en date complète (AAAA-MM-JJ) ; sinon « — ».
// Aucun acheteur n'est gardé ; rien n'est rangé en base ; rien n'est écrit chez eBay.
// ⚠️ NON MESURÉ : formes de la documentation d'eBay (getSellerFundsSummary, getPayouts,
// getTransactions filtré `transactionStatus:{FUNDS_ON_HOLD}`) ; aucune réponse réelle vue.

const ID = /^[A-Za-z0-9-]{1,64}$/;
const dateIso = (v) => { const s = v && typeof v === 'object' ? (v.value || v.formattedValue || '') : v; const t = typeof s === 'string' ? Date.parse(s) : NaN; return Number.isFinite(t) ? new Date(t).toISOString() : null; };
const montant = (m) => {
  if (!m || typeof m !== 'object') return null;
  const brut = String(m.value ?? '').trim();
  const v = Number(brut.replace(',', '.'));
  const c = String(m.currency || '');
  return brut !== '' && Number.isFinite(v) && /^[A-Z]{3}$/.test(c) ? { v: Math.round(v * 100) / 100, c } : null;
};
const arrondi = (x) => Math.round(x * 100) / 100;

// La date de libération : SEULEMENT une date complète écrite par eBay dans son texte.
export function dateLiberation(memo) {
  const m = /\b(20\d{2})-(\d{2})-(\d{2})\b/.exec(String(memo || ''));
  if (!m) return null;
  const t = Date.parse(`${m[1]}-${m[2]}-${m[3]}T12:00:00Z`);
  return Number.isFinite(t) ? new Date(t).toISOString().slice(0, 10) : null;
}

// getTransactions (FUNDS_ON_HOLD) ⇒ les retenues. Forme illisible ⇒ null (jamais []).
export function retenuesEbay(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.transactions)) return null;
  return d.transactions.map((t) => {
    const memo = String((t && t.transactionMemo) || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    return {
      id: String((t && t.transactionId) || ''),
      orderId: ID.test(String((t && t.orderId) || '')) ? String(t.orderId) : '',
      statut: String((t && t.transactionStatus) || '').toUpperCase(),
      sens: String((t && t.bookingEntry) || '').toUpperCase(),
      montant: montant(t && t.amount),
      date: dateIso(t && t.transactionDate),
      raison: memo,
      liberation: dateLiberation(memo),
    };
  }).filter((t) => ID.test(t.id) && t.statut === 'FUNDS_ON_HOLD');
}

// Le résumé montré. `solde` : soldeEbay() (ou null) ; `versements` : versementsEbay() (ou null) ;
// `retenues` : retenuesEbay() (ou null) ; `complet` : toutes les pages de retenues lues.
export function resumePaiements({ solde = null, versements = null, retenues = null, complet = true } = {}) {
  const devise = (solde && ((solde.total && solde.total.c) || (solde.dispo && solde.dispo.c) || (solde.retenu && solde.retenu.c))) || null;
  const t = (p) => Date.parse((p && p.date) || '') || 0;
  const apart = {};
  const aPart = (c) => apart[c] || (apart[c] = { devise: c, retenu: 0, nRetenues: 0, versements: [] });
  const out = {
    devise,
    retenu: solde ? (solde.retenu || null) : null,
    dispo: solde ? (solde.dispo || null) : null,
    enCours: solde ? (solde.enCours || null) : null,
    retenues: null, couverture: null, prochain: null, derniers: null, apart: [],
  };
  if (Array.isArray(retenues)) {
    const lues = [];
    let sansMontant = 0;
    for (const r of retenues) {
      if (!r.montant) { sansMontant++; continue; }
      if (devise && r.montant.c !== devise) { const a = aPart(r.montant.c); a.retenu = arrondi(a.retenu + r.montant.v); a.nRetenues++; continue; }
      lues.push(r);
    }
    lues.sort((a, b) => String(a.liberation || '9999').localeCompare(String(b.liberation || '9999')) || t(a) - t(b));
    out.retenues = lues;
    const somme = arrondi(lues.reduce((s, r) => s + (r.sens === 'DEBIT' ? -r.montant.v : r.montant.v), 0));
    const total = out.retenu && (!devise || out.retenu.c === devise) ? out.retenu.v : null;
    // Couverture : le détail lu explique-t-il TOUT le montant retenu par eBay ?
    out.couverture = { n: lues.length, somme, total, sansMontant, complet: complet !== false,
      entiere: complet !== false && sansMontant === 0 && total != null && Math.abs(total - somme) < 0.01 };
  }
  if (Array.isArray(versements)) {
    const principaux = [];
    for (const p of versements) {
      if (!p || !p.montant) continue;
      if (devise && p.montant.c !== devise) { aPart(p.montant.c).versements.push(p); continue; }
      principaux.push(p);
    }
    const enRoute = principaux.filter((p) => p.statut === 'INITIATED').sort((a, b) => t(a) - t(b));
    out.prochain = enRoute[0] ? { id: enRoute[0].id, date: enRoute[0].date, montant: enRoute[0].montant, statut: 'INITIATED' } : null;
    out.derniers = principaux.filter((p) => p.statut === 'SUCCEEDED').sort((a, b) => t(b) - t(a)).slice(0, 5);
  }
  out.apart = Object.values(apart).map((a) => ({ devise: a.devise, retenu: a.nRetenues ? a.retenu : null, nRetenues: a.nRetenues, nVersements: a.versements.length, verse: a.versements.filter((p) => p.statut === 'SUCCEEDED').reduce((s, p) => arrondi(s + p.montant.v), 0) }));
  return out;
}
