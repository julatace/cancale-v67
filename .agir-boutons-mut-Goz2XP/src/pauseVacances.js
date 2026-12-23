// ═══════════════════════════════════════════════════════════════════════════
// MODE VACANCES — « TOUT EN PAUSE » EN UN TOUCHER (22 déc. 2026, lot bilan-vacances) — LA RÈGLE (pure)
// ═══════════════════════════════════════════════════════════════════════════
// Un interrupteur (Réglages → Mode vacances, en tête) met en pause TOUT ce que VRM fait seul : messages aux favoris,
// offres auto (Vinted, Leboncoin, Vestiaire), baisses de prix, republications et publications programmées, et les
// automatismes eBay du serveur. Réactiver = UN toucher (l'interrupteur, ou « Reprendre » sur la ligne de l'app).
// AUCUN chemin neuf dans l'extension : c'est le « Tout arrêter » qui existe déjà (`vinted_discretion.tout`, lu par
// l'extension dans `toutArreteDepuis` → `compterActionUn` : plus aucun geste automatique, sur aucun compte). On y
// ajoute seulement le MOTIF (`vacances`, posé à la MÊME heure que `tout`) pour que l'app dise « Mode vacances ».
// Les annonces ne sont JAMAIS touchées (ni masquées, ni mises en vacances sur Vinted) : le mode vacances des sites
// reste SON geste (src/vacancesPartout.js). Ses clics à lui partent toujours.
// Le SERVEUR (api/_lib/ebay-automatismes.js, passage horaire) lit la même clé : `pauseServeur`.
// Exécuté par scripts/audit-pause-vacances.cjs.
// ═══════════════════════════════════════════════════════════════════════════
export const CLE_PAUSE = 'vinted_discretion';
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const marque = (v) => { const o = obj(v); return o && Number(o.at) > 0 ? { on: o.on === true, at: Number(o.at) } : null; };

// Le réglage avec le mode vacances posé (ou levé) à SON heure : `tout` ET `vacances`, la même heure. Rien d'autre ne change.
export function avecVacances(brut, on, maintenant = Date.now()) {
  const b = obj(brut) || {};
  const m = { on: on === true, at: maintenant };
  return { ...b, tout: { ...m }, vacances: { ...m } };
}

// L'état lu : { on, vacances, at }. `on` = tout est en pause (quel qu'en soit l'auteur) ; `vacances` = posé par le mode
// vacances (même heure que `tout`). Un « Tout arrêter » posé plus tard, ou une reprise, n'est pas « vacances ».
export function etatPause(brut) {
  const b = obj(brut);
  const t = b ? marque(b.tout) : null, v = b ? marque(b.vacances) : null;
  if (!t || !t.on) return { on: false, vacances: false, at: t ? t.at : 0 };
  return { on: true, vacances: !!(v && v.on && v.at === t.at), at: t.at };
}

// Pour le serveur : le TEXTE de `main->>vinted_discretion` (undefined = lecture ratée, null/'' = jamais posé).
// Rend true (en pause), false (en marche) ou null (pas su : le passage s'abstient — « pas su » ne vaut pas « en marche »).
export function pauseServeur(texte) {
  if (texte === undefined) return null;
  if (texte === null || texte === '') return false;
  let b = null; try { b = JSON.parse(texte); } catch (_) { return null; }
  return etatPause(b).on;
}
