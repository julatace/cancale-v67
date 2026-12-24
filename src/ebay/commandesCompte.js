// ── src/ebay/commandesCompte.js — l'heure de Paris d'un instant, et les commandes d'UN compte eBay ─────────────────────
// (23 déc., ebay-innov) Ce qui restait d'usage dans l'ancien src/ebay/meilleureHeure.js, retiré sur la décision de Julien
// (« aucune suggestion où / quand ça se vend ») : les heures de vente comptées et « Programmer à la meilleure heure » ne
// reviennent pas (`scripts/audit-sans-meilleure-heure-ebay.cjs`). Rien n'est écrit, rien n'est appelé.
const PARIS = 'Europe/Paris';
let _fmt = null;
// L'heure (0–23) et le jour (0 = dimanche … 6 = samedi) d'un instant, à Paris.
export function heureJourParis(ms) {
  if (!Number.isFinite(ms)) return null;
  if (!_fmt) _fmt = new Intl.DateTimeFormat('en-US', { timeZone: PARIS, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const o = {};
  for (const p of _fmt.formatToParts(new Date(ms))) o[p.type] = p.value;
  const y = +o.year, mo = +o.month, d = +o.day;
  return { heure: (+o.hour) % 24, minute: +o.minute, jour: new Date(Date.UTC(y, mo - 1, d)).getUTCDay(), date: `${o.year}-${o.month}-${o.day}` };
}

// Les commandes d'UN compte eBay (marquées `_compte` par l'app ; le principal peut n'en porter aucune).
export function commandesDuCompte(commandes, compte) {
  if (!Array.isArray(commandes)) return null;
  const ref = compte || 'principal';
  return commandes.filter((o) => o && ((o._compte || 'principal') === ref));
}
