// ── src/favorisAge.js — PAS DE MESSAGE AUTOMATIQUE À UN FAVORI DE PLUS DE 3 SEMAINES (29 déc. 2026, ext. 5.819 `favoris3sem`) ──
// Julien (29 déc.) : « Les favoris ici remontent beaucoup, je veux pas que l'extension envoie elle-même des messages aux favoris si
// ces derniers ont plus de 3 semaines. » Puis : « Sauf si la personne veut bien dans les paramètres de la programmation. »
//
// RÈGLE PURE, la même pour le serveur (api/_lib/favoris-file.js, à la réservation d'un message AUTOMATIQUE — elle protège aussi
// une extension plus ancienne), l'app (Messages → Favoris : « plus de 3 semaines », jamais coché par « Tout cocher ») et
// l'extension (recopiée dans background.js : le lot proposé seul et le lot à la place du favori automatique).
//   · l'âge se compte en JOURS DE PARIS (la date du favori et celle d'aujourd'hui, heure de Paris) : plus de 21 jours ⇒ trop ancien ;
//   · une date inconnue ou illisible ⇒ « pas su » ⇒ jamais un envoi automatique (pas su ≠ oui), même réglage allumé ;
//   · SON réglage « Écrire aussi aux favoris de plus de 3 semaines » (`anciens: true` dans les réglages du mode automatique,
//     éteint par défaut) lève SEULEMENT la limite d'âge.
// Un favori choisi par SON toucher reste permis (dit « plus de 3 semaines », pas coché d'office).
// Vérifiée par scripts/audit-favoris-3-semaines.cjs (rouge sur le code d'avant, rouge par mutation).
// <favoris-age-regle>
export const FAVORI_AUTO_JOURS_MAX = 21;
const FMT_JOUR_PARIS = (() => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }); } catch (_) { return null; } })();
// Le jour de Paris d'un instant (ms), en nombre de jours depuis 1970 ; illisible ⇒ null.
export function jourParisNum(ms) {
  const t = Number(ms);
  if (!Number.isFinite(t) || t <= 0) return null;
  if (!FMT_JOUR_PARIS) return Math.floor(t / 864e5);
  const p = FMT_JOUR_PARIS.formatToParts(new Date(t));
  const v = (k) => Number((p.find((x) => x.type === k) || {}).value);
  const a = v('year'), m = v('month'), j = v('day');
  return Number.isInteger(a) && Number.isInteger(m) && Number.isInteger(j) ? Math.round(Date.UTC(a, m - 1, j) / 864e5) : null;
}
// L'instant d'un favori : un nombre (ms) ou une date ISO ; sinon null.
export function instantFavori(v) {
  if (v == null || v === '') return null;
  const t = typeof v === 'number' ? v : Date.parse(String(v));
  return Number.isFinite(t) && t > 0 ? t : null;
}
// L'âge en jours de Paris, ou null (pas su).
export function ageFavoriJours(v, maintenant) {
  const a = jourParisNum(instantFavori(v)), b = jourParisNum(maintenant);
  return a == null || b == null ? null : b - a;
}
// true · false · null (date pas sue).
export function favoriTropAncien(v, maintenant) {
  const n = ageFavoriJours(v, maintenant);
  return n == null ? null : n > FAVORI_AUTO_JOURS_MAX;
}
// Un message AUTOMATIQUE peut-il partir vers ce favori ? `anciens` : SON réglage (true seulement s'il l'a allumé).
export function favoriAutoPermis(v, maintenant, anciens = false) {
  const vieux = favoriTropAncien(v, maintenant);
  if (vieux === null) return false;
  return vieux === false || anciens === true;
}
// Les rangées de la liste Favoris, marquées pour l'écran : `ancien` (plus de 3 semaines) ; `dateInconnue` (heure pas lue, jamais devinée).
export function marquerAge(lignes, maintenant = Date.now()) {
  return (Array.isArray(lignes) ? lignes : []).map((l) => { if (!l) return l; const v = favoriTropAncien(l.recu, maintenant); return { ...l, ancien: v === true, dateInconnue: v === null }; });
}
// « Tout cocher » ne prend que les favoris cochables DATÉS de moins de 3 semaines dont l'annonce est sûre ; un plus ancien, un sans
// date ou un « en ligne ? à confirmer » ne se coche que par SON toucher, rangée par rangée.
export function cochablesParDefaut(lignes, maintenant = Date.now()) {
  return (Array.isArray(lignes) ? lignes : []).filter((l) => l && l.cochable === true && l.aConfirmer !== true && favoriAutoPermis(l.recu, maintenant, false));
}
// </favoris-age-regle>
