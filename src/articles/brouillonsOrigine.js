// ══════════════════════════════════════════════════════════════════════════
//  D'OÙ VIENT CE BROUILLON ? (31 déc. 2026) — Julien : « je vois deux brouillons […] ils ne sont pas du tout sur mon Vinted »
//
//  Mesuré sur la copie locale : les deux brouillons venaient de deux AUTRES comptes, chacun vu dans une lecture COMPLÈTE de son
//  dressing vieille de 7 et 12 jours, vides (ni titre, ni photo, prix 0). La liste ne disait ni le compte, ni la date, et ne lisait
//  pas les brouillons qu'il avait déjà écartés (`vrm_brouillons_ecartes`). Ici, par IDENTIFIANT seulement (jamais un titre) :
//   · `origine` : 'reprendre' (l'identifiant est le `draftId` d'un passage de republication pas fini, lu dans le coffre) ·
//     'vrm' (l'extension a vu VRM l'enregistrer, `parVRM`) · 'vinted' (vu dans le dressing, rien d'autre de prouvé) ;
//   · `vu` : l'heure de la lecture qui l'a montré ; plus de 24 h (la règle de src/brouillonsProposables.js) ⇒ `ancien` et `jours` ;
//     date pas sue ⇒ `ancien` sans nombre ;
//   · il SORT quand sa sortie est prouvée : publié depuis (l'extension l'a vu, après la lecture), ou écarté par lui sans
//     lecture plus récente qui le remontre. Une lecture complète plus récente sans lui le fait déjà sortir (la liste VIENT
//     de la dernière lecture). Une ABSENCE d'information ne fait rien sortir.
//  Module PUR.
// ══════════════════════════════════════════════════════════════════════════
import { BROUILLON_LECTURE_MAX_MS } from '../brouillonsProposables.js';
const JOUR = 86400000;
const fini = (v) => typeof v === 'number' && Number.isFinite(v);
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

// `infos` : { [id]: { uid, etat, vrm, at } } (null = pas su) ; `reprises` : Set des `draftId` (null = pas su).
export function origineBrouillon(x, { infos = null, reprises = null, maintenant = Date.now() } = {}) {
  const id = String((x && x.id) || ''), i = objet(infos)[id];
  const sien = i && String(i.uid || '') === String(x.compte || '');
  const origine = reprises instanceof Set && reprises.has(id) ? 'reprendre' : sien && String(i.vrm) === 'true' ? 'vrm' : 'vinted';
  const vu = x && fini(x.vuLe) ? x.vuLe : null;
  const age = vu == null ? null : Math.max(0, maintenant - vu);
  return { origine, vu, ancien: age == null || age > BROUILLON_LECTURE_MAX_MS, jours: age == null ? null : Math.floor(age / JOUR) };
}
// Prouvé sorti ? (publié depuis la lecture · écarté par lui, pas remontré depuis)
export function brouillonSorti(it, { ecartes = null, infos = null, compte = '' } = {}) {
  const id = String((it && it.id) || ''); if (!id) return false;
  const vu = it && fini(it._vrmBrLu) ? it._vrmBrLu : null;
  const e = Date.parse(objet(ecartes)[id] || '');
  if (Number.isFinite(e) && !(vu != null && vu > e)) return true;
  const i = objet(infos)[id];
  if (i && String(i.uid || '') === String(compte) && i.etat === 'publie') { const at = Date.parse(i.at || ''); return Number.isFinite(at) && (vu == null || at >= vu); }
  return false;
}
