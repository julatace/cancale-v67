// ── src/ebay/fraisHorsVente.js — LES FRAIS eBAY LIÉS À AUCUNE VENTE, DANS LE BÉNÉFICE (24 déc. 2026, lot ebay-europe-24dec, n° 70) ──
// Julien a validé le 24 déc. : « compter dans le bénéfice les frais eBay qui ne sont liés à aucune vente : abonnement
// Boutique, frais d'insertion, publicité ». Lus par la Finances API (côté serveur : api/_lib/ebay-frais-hors-vente.js,
// rangés par mois dans `ebay_versements{suffixe}.horsVenteMois`, relus au plus toutes les 12 h sans geste).
//
// LA RÈGLE (une seule, §11 — `comptaChargesMois` / `comptaChargesAnnee` d'App.jsx la consomment, donc le bénéfice, le
// récap et l'export comptable) :
//   · un mois LU et COUVERT sur tous ses comptes eBay ⇒ le total (euros), `couvert:true` ;
//   · un mois lu en partie (le plus ancien de la fenêtre de 90 jours, ou un compte pas encore lu) ⇒ ce qui est lu,
//     `couvert:false` : l'écran dit « au moins » ;
//   · un mois jamais lu, alors qu'il a un compte eBay ⇒ `euros:null` : l'écran dit « — », jamais 0, et rien n'est retiré ;
//   · aucun compte eBay (ou rien encore relu) ⇒ `etat:'aucun'` : rien n'est dit, rien n'est retiré.
//   · L'euro seulement : un frais dans une autre devise n'est jamais converti (`autreDevise` compté, dit).
const CLE = 'vrm_ebay_frais_hv';
let _etat = null;   // null = rien de lu · { comptes: n, lus: [{ mois:{...} } | null] }
const ecoutes = new Set();
const notifier = () => { [...ecoutes].forEach((f) => { try { f(); } catch (_) { /* rien */ } }); };
try { const v = JSON.parse((typeof localStorage !== 'undefined' && localStorage.getItem(CLE)) || 'null'); if (v && typeof v === 'object' && Array.isArray(v.lus)) _etat = v; } catch (_) { _etat = null; }

// Pose l'état (exporté pour l'audit) : `lignes` = [{ ligne }] de chaque compte actif (ligne : objet · null · undefined).
export function poserFraisHorsVente(lignes) {
  if (!Array.isArray(lignes)) return;
  _etat = { comptes: lignes.length, lus: lignes.map((l) => (l && l.ligne && typeof l.ligne === 'object' && l.ligne.m && typeof l.ligne.m === 'object' ? { mois: l.ligne.m } : null)), at: Date.now() };
  try { localStorage.setItem(CLE, JSON.stringify(_etat)); } catch (_) { /* rien */ }
  notifier();
}
// Le chargement (après la session) : `lireParCompte(base, select)` = `lireEbayParCompte` d'App.jsx.
export async function chargerFraisHorsVenteEbay(lireParCompte) {
  try {
    const r = await lireParCompte('ebay_versements', 'm:data->horsVenteMois');
    if (r && Array.isArray(r.lignes)) poserFraisHorsVente(r.lignes);
  } catch (_) { /* pas su : l'état d'avant reste */ }
}
export const ecouterFraisHorsVente = (f) => { ecoutes.add(f); return () => ecoutes.delete(f); };

// Le mois `ym` : { etat: 'aucun'|'pas-lu'|'lu', euros: number|null, couvert, types, autreDevise }.
export function fraisEbayDuMois(ym, etat = _etat) {
  if (!etat || !Number(etat.comptes)) return { etat: 'aucun', euros: null, couvert: false, types: {}, autreDevise: 0 };
  let c = 0, lu = 0, couverts = 0, autreDevise = 0;
  const types = {};
  for (const l of etat.lus || []) {
    const m = l && l.mois ? l.mois[ym] : null;
    if (!m || !Number.isInteger(m.c)) continue;
    lu++; c += m.c; if (m.couvert === true) couverts++;
    autreDevise += Number(m.autreDevise) || 0;
    for (const [k, v] of Object.entries(m.types || {})) if (Number.isFinite(v)) types[k] = (types[k] || 0) + v;
  }
  if (!lu) return { etat: 'pas-lu', euros: null, couvert: false, types: {}, autreDevise: 0 };
  return { etat: 'lu', euros: Math.round(c) / 100, couvert: couverts === Number(etat.comptes), types: Object.fromEntries(Object.entries(types).map(([k, v]) => [k, v / 100])), autreDevise };
}
// Une période de mois : la somme de ce qui est lu, couvert seulement si chaque mois l'est. euros null si aucun mois lu.
export function fraisEbayDesMois(yms, etat = _etat) {
  const L = (yms || []).map((ym) => fraisEbayDuMois(ym, etat));
  if (!L.length || L.every((x) => x.etat === 'aucun')) return { etat: 'aucun', euros: null, couvert: false, moisLus: 0, mois: L.length };
  const lus = L.filter((x) => x.etat === 'lu');
  if (!lus.length) return { etat: 'pas-lu', euros: null, couvert: false, moisLus: 0, mois: L.length };
  return { etat: 'lu', euros: Math.round(lus.reduce((s, x) => s + x.euros * 100, 0)) / 100, couvert: lus.length === L.length && lus.every((x) => x.couvert), moisLus: lus.length, mois: L.length };
}
// Ce qui est RETIRÉ du bénéfice pour un mois : le montant lu (au moins), jamais un montant inventé ; pas lu ⇒ 0 retiré
// (et l'écran le dit « — »).
export const fraisEbayARetirer = (ym, etat = _etat) => { const f = fraisEbayDuMois(ym, etat); return f.etat === 'lu' ? f.euros : 0; };
