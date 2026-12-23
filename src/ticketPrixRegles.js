// ═══════════════════════════════════════════════════════════════════════════
// « PHOTO DU TICKET » — LES DEUX GARDES QUE L'ÉCRAN APPELLE LUI-MÊME (22 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Sans aucun import (la saisie en série les appelle sans emporter la lecture du ticket) ; réexportées par
// src/ticketPrixAchat.js, où vit le reste de la règle.
// ─────────────────────────────────────────────────────────────────────────────
const str = (v) => String(v == null ? '' : v);
export const videTk = (v) => v == null || str(v).trim() === '';
const vide = videTk;

// Les articles qu'un ticket peut compléter : un N°, AUCUN prix (fiche ni table par N° : `prixDe(fiche)` = la règle de l'app),
// aucun achat relié. `rows` : [{ key, e (fiche), numero, titre, dateRef }].
export function articlesSansPrix(rows, prixDe) {
  if (!Array.isArray(rows) || typeof prixDe !== 'function') return [];
  const out = [];
  for (const r of rows) {
    const e = r && r.e; if (!e || vide(r.numero)) continue;
    if (!vide(e.buyFromId)) continue;
    if (prixDe(e) != null) continue;
    out.push({ key: str(r.key), numero: str(r.numero).trim(), titre: str(r.titre || e.title).trim(), photo: str(e.photo), dateRef: r.dateRef || e.numberedAt || null });
  }
  return out;
}

// Au moment d'ÉCRIRE, sur la fiche RELUE (comparer-et-échanger) : un prix posé entre-temps, ou un achat relié, gagne.
export function ecritureEncorePermise(w, ficheRelue, prixRelu) {
  if (!w || !ficheRelue || typeof ficheRelue !== 'object') return false;
  if (!vide(ficheRelue.buyFromId)) return false;
  if (!vide(ficheRelue.buyPrice)) return false;
  return prixRelu == null;
}
