// ═══════════════════════════════════════════════════════════════════════════
// VUES ET FAVORIS D'UNE ANNONCE LEBONCOIN OU VESTIAIRE — CE QUI A ÉTÉ RELEVÉ, RIEN D'AUTRE
// (4 déc. 2026, lot parite-app — docs/passation/2026-12-04-parite-app.md)
// ═══════════════════════════════════════════════════════════════════════════
// Vinted a sa courbe jour après jour (src/courbeAnnonce.js : un point par lecture du dressing, gardé 120 jours par
// l'extension). MESURÉ le 4 déc. dans l'extension (lecture seule) :
//   · Leboncoin : `lbc_listings.items[id].stats` = { favoris, messages, vues, du, au, jours, at } — UNE lecture, réécrite
//     à chaque passage (`noterStatsAnnonceLbc`) : les vues portent sur la période lue (du … au), les favoris sont un total.
//     Aucun historique n'est gardé ⇒ AUCUNE courbe possible : on dit la dernière lecture et sa période.
//   · Vestiaire : `vc_listings.items[id].favoris` (la ligne lue le `capturedAt`) ; Vestiaire ne donne PAS les vues
//     (`vues: null`, jamais 0) ; aucun historique ⇒ aucune courbe.
// États rendus : 'pas-su' (annonce pas lue) · 'jamais' (rien de relevé) · 'une-lecture' (ses chiffres, sa date) ·
// 'courbe' (deux lectures datées ou plus — n'arrive pas aujourd'hui : rien n'est gardé ; jamais interpolé).
// Module PUR : src/natif/CourbeAutreSite.jsx l'affiche, scripts/audit-parite-app.cjs l'EXÉCUTE.
// ═══════════════════════════════════════════════════════════════════════════
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const entier = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : null);
const jour = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '');
const iso = (v) => (Number.isFinite(Date.parse(String(v || ''))) ? String(v) : '');

export function courbeAutreSite(site, it, { capturedAt = '' } = {}) {
  if (!objet(it)) return { etat: 'pas-su', site };
  if (site === 'leboncoin') {
    const st = objet(it.stats);
    if (!st) return { etat: 'jamais', site };
    const dernier = { vues: entier(st.vues), favoris: entier(st.favoris), messages: entier(st.messages), du: jour(st.du), au: jour(st.au), at: iso(st.at) };
    if (dernier.vues == null && dernier.favoris == null) return { etat: 'jamais', site };
    const pts = [dernier];   // une seule lecture rangée par Leboncoin : `stats` est réécrit à chaque passage
    if (pts.length < 2) return { etat: 'une-lecture', site, ...dernier };
    return { etat: 'courbe', site, points: pts };
  }
  if (site === 'vestiaire') {
    const dernier = { vues: null, favoris: entier(it.favoris), messages: null, du: '', au: '', at: iso(capturedAt) };
    if (dernier.favoris == null) return { etat: 'jamais', site };
    const pts = [dernier];   // `favoris` de la dernière lecture de « Mes articles » : rien d'autre n'est gardé
    if (pts.length < 2) return { etat: 'une-lecture', site, ...dernier };
    return { etat: 'courbe', site, points: pts };
  }
  return { etat: 'pas-su', site };
}
