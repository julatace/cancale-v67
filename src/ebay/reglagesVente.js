// ── src/ebay/reglagesVente.js — LES RÈGLES PURES DES RÉGLAGES DE VENTE eBAY (9 déc. 2026, lot ebay-reglages-vente) ──
// La même source pour l'app (src/ebay/ReglagesVenteEbay.jsx) et la route (api/_lib/ebay-reglages-vente.js) : les choix
// qu'eBay accepte, et l'heure de fin PROPOSÉE d'une enchère (le soir, 20 h, heure de l'appareil) — jamais forcée : il la
// change dans le champ. Aucune lecture, aucun appel.
export const DUREES = Object.freeze([1, 3, 5, 7, 10]);          // jours (ListingDuration Days_N d'une enchère)
export const RETOURS = Object.freeze(['aucun', '14', '30']);     // les trois règles de retour en un toucher
export const PAYEURS = Object.freeze(['Buyer', 'Seller']);
export const APPLIQUER_PAR_APPEL = 10;                           // annonces révisées par appel (l'app enchaîne)
export const HEURE_SOIR = 20;                                    // l'heure de fin proposée (le soir)
export const MARGE_DEBUT_MS = 20 * 60000;                        // un début programmé : au moins 15 min (eBay), 20 proposées

// La fin proposée (ms) : dans `duree` jours, à 20 h ; si le début qu'elle suppose (fin − durée) est trop proche, le
// lendemain. Rend un instant, l'app le montre dans un champ qu'il peut changer.
export function finProposee(duree, maintenant = Date.now()) {
  const d = DUREES.includes(Number(duree)) ? Number(duree) : 7;
  const f = new Date(maintenant + d * 864e5);
  f.setHours(HEURE_SOIR, 0, 0, 0);
  let t = f.getTime();
  while (t - d * 864e5 < maintenant + MARGE_DEBUT_MS) t += 864e5;
  return t;
}
// Un instant ⇒ la valeur d'un champ `datetime-local` (heure de l'appareil) : « AAAA-MM-JJTHH:MM ».
export function enLocal(t) {
  const d = new Date(t); if (!Number.isFinite(d.getTime())) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
