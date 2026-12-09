// ════════════════════════════════════════════════════════════════════════════
// LA MISE EN LIGNE À LA BONNE HEURE (9 déc., lot ebay-heure-delai) — règles PURES.
// Julien veut « le meilleur outil eBay » : mettre une annonce en ligne quand SES acheteurs eBay achètent.
//
//   · `heuresDeVente(commandes)` : SES commandes eBay rangées (`ebay_orders*`, la synchro) comptées
//     par heure et par jour de la semaine, à l'HEURE DE PARIS, par n° de commande (une commande relue
//     deux fois compte une fois, §5). Ce sont des FAITS avec leurs nombres : rien n'est lissé, estimé
//     ni complété.
//   · Moins de `VENTES_MIN` (20) ventes : `assez:false` ⇒ l'écran le dit et ne propose RIEN.
//   · Une meilleure heure (ou un meilleur jour) n'existe que si elle est SEULE en tête : deux heures
//     à égalité ⇒ `null` (« aucune heure ne se détache ») — jamais un départage inventé.
//   · `prochaineMeilleureHeure(analyse, maintenant)` : le prochain instant (UTC) à cette heure de
//     Paris, le meilleur jour s'il en a un, au moins 20 min plus tard (eBay en exige 15) — l'heure
//     qu'on enverrait à eBay (`ScheduleTime`). Rien ⇒ `null`.
// Une vente = une commande eBay ni annulée (`cancelState: CANCELED`) ni jamais payée ; sa date est
// `creationDate` (le moment où l'acheteur a acheté). Une date illisible n'entre nulle part (elle
// est comptée à part, `sansDate`).
// Rien n'est écrit, rien n'est appelé. La programmation reste SON choix (éteinte par défaut).
// ════════════════════════════════════════════════════════════════════════════

export const VENTES_MIN = 20;
export const PROG_MIN_MS = 20 * 60 * 1000;
const PARIS = 'Europe/Paris';
const PAYEE = new Set(['PAID', 'PARTIALLY_REFUNDED', 'FULLY_REFUNDED']);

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

export function estVenteEbay(o) {
  if (!o || typeof o !== 'object' || !o.orderId) return false;
  if (String((o.cancelStatus && o.cancelStatus.cancelState) || '').toUpperCase() === 'CANCELED') return false;
  return PAYEE.has(String(o.orderPaymentStatus || '').toUpperCase());
}

// La seule case en tête, sinon null (égalité ⇒ pas de « meilleure »).
function seuleEnTete(compte) {
  let max = 0, idx = -1, egal = false;
  compte.forEach((n, i) => { if (n > max) { max = n; idx = i; egal = false; } else if (n === max && n > 0) egal = true; });
  return idx < 0 || egal ? null : { i: idx, n: max };
}
// Les cases les plus remplies, dans l'ordre (à nombre égal : l'ordre de la case), sans les vides.
function enTete(compte, k) {
  return compte.map((n, i) => ({ i, n })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n || a.i - b.i).slice(0, k);
}

// `commandes` : un tableau (sinon `null` = « pas su », jamais une analyse vide).
export function heuresDeVente(commandes) {
  if (!Array.isArray(commandes)) return null;
  const parHeure = Array(24).fill(0), parJour = Array(7).fill(0), vus = new Set();
  let n = 0, sansDate = 0;
  for (const o of commandes) {
    if (!estVenteEbay(o)) continue;
    const cle = (o._compte || 'principal') + ':' + String(o.orderId);
    if (vus.has(cle)) continue; vus.add(cle);
    const p = heureJourParis(Date.parse(String(o.creationDate || '')));
    if (!p) { sansDate++; continue; }
    parHeure[p.heure]++; parJour[p.jour]++; n++;
  }
  const assez = n >= VENTES_MIN;
  const h = assez ? seuleEnTete(parHeure) : null, j = assez ? seuleEnTete(parJour) : null;
  return {
    n, sansDate, assez, min: VENTES_MIN, parHeure, parJour,
    heures: enTete(parHeure, 3).map((x) => ({ heure: x.i, n: x.n })),
    jours: enTete(parJour, 3).map((x) => ({ jour: x.i, n: x.n })),
    meilleureHeure: h ? { heure: h.i, n: h.n } : null,
    meilleurJour: j ? { jour: j.i, n: j.n } : null,
  };
}

// « 2026-12-15 » + 20 h (Paris) → instant UTC ; l'heure qui n'existe pas (changement d'heure) ⇒ null.
function parisVersUtc(date, heure) {
  const [y, mo, d] = date.split('-').map(Number);
  const base = Date.UTC(y, mo - 1, d, heure, 0);
  for (const dec of [1, 2]) { const t = base - dec * 3600000; const p = heureJourParis(t); if (p && p.date === date && p.heure === heure && p.minute === 0) return t; }
  return null;
}
const jourSuivant = (date) => { const [y, mo, d] = date.split('-').map(Number); const t = new Date(Date.UTC(y, mo - 1, d + 1)); return t.toISOString().slice(0, 10); };

export function prochaineMeilleureHeure(analyse, maintenant = Date.now()) {
  if (!analyse || !analyse.assez || !analyse.meilleureHeure) return null;
  const heure = analyse.meilleureHeure.heure, jour = analyse.meilleurJour ? analyse.meilleurJour.jour : null;
  const auj = heureJourParis(maintenant);
  if (!auj) return null;
  let date = auj.date;
  for (let i = 0; i < 9; i++, date = jourSuivant(date)) {
    const t = parisVersUtc(date, heure);
    if (t == null || t < maintenant + PROG_MIN_MS) continue;
    if (jour != null && heureJourParis(t).jour !== jour) continue;
    return { ms: t, iso: new Date(t).toISOString(), heure, jour: heureJourParis(t).jour };
  }
  return null;
}

// Les commandes d'UN compte eBay (marquées `_compte` par l'app ; le principal peut n'en porter aucune).
export function commandesDuCompte(commandes, compte) {
  if (!Array.isArray(commandes)) return null;
  const ref = compte || 'principal';
  return commandes.filter((o) => o && ((o._compte || 'principal') === ref));
}
