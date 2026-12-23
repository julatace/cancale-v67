// ── src/ebay/marqueAffichee.js — LA MARQUE DITE COMME LA MARQUE L'ÉCRIT (23 déc. 2026) ──────────────────────────────────────
// Julien (capture de la fiche) : la puce « Marque » disait « autry », recopiée telle que le vendeur l'a tapée chez eBay.
// AFFICHAGE SEULEMENT : la marque connue du référentiel (src/publier/listes.js `MARQUES_CONNUES`, la même liste que la
// dictée et l'étiquette) est écrite comme la marque l'écrit (« Autry », « New Balance ») ; inconnue ⇒ telle quelle (jamais
// inventée, jamais « corrigée » au hasard). Rien n'est réécrit chez eBay ni dans le texte de l'annonce.
import { MARQUES_CONNUES } from '../publier/listes.js';

const cle = (v) => String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
let index = null;
const indexer = () => { if (index) return index; index = new Map(); for (const m of MARQUES_CONNUES) { const k = cle(m); if (k && !index.has(k)) index.set(k, m); } return index; };

export function marqueAffichee(v) {
  const s = String(v == null ? '' : v).trim();
  if (!s) return s;
  const m = indexer().get(cle(s));
  return m || s;
}
