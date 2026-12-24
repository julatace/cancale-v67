// ── src/ventes/numerosVentesPub.js — LE N° D'UNE VENTE VINTED, publié par Ventes (15 déc. 2026, lot ventes-iphone) ─────────
// Julien, captures iPhone de Ventes → « Terminées » et « Annulées » (15 déc.) : les ventes Vestiaire portaient leur N° (121, 120),
// les ventes Vinted AUCUN. Cause : la liste (src/ecrans/VentesToutes.jsx) posait `num: ''` sur chaque vente Vinted — le N° d'une
// vente Vinted ne se lit qu'avec les sources de l'écran Vinted (bordereau de SA transaction, fiche de SON annonce, lien posé à la
// main : `numeroVente`, src/ecrans/Comptabilite.jsx, « une seule lecture pour tous les écrans », 12 déc.).
// Un seul propriétaire (§11), comme la photo (src/ventes/photosVentesPub.js) : Comptabilite calcule la carte « transaction → N° »
// par `numeroVente` (identité seulement, jamais le titre — §5) et la PUBLIE ici ; la liste la lit. Rien n'est écrit en base, aucun
// N° n'est donné ni deviné ici.
// Trois états (§5) : `undefined` rien de publié (la liste attend : aucune plaque) · `null` sources pas lues (pas su : aucune plaque)
// · Map lue (une vente absente de la carte n'a PAS de N° : la plaque « N° ? »).
import React from 'react';

let carte;   // undefined · null · Map
let version = 0;
const abonnes = new Set();
const cle = (tx) => (tx == null || tx === '' ? '' : String(tx));

export function publierNumerosVentes(m) {
  const neuve = m instanceof Map ? m : m === null ? null : undefined;
  if (neuve === carte) return;
  if (neuve instanceof Map && carte instanceof Map && neuve.size === carte.size) {
    let pareil = true; for (const [k, v] of neuve) if (carte.get(k) !== v) { pareil = false; break; }
    if (pareil) return;
  }
  carte = neuve; version++;
  abonnes.forEach((f) => { try { f(); } catch (_) { /* un abonné qui casse n'arrête pas les autres */ } });
}

// Le N° publié de la vente `tx` : une chaîne (le N°), '' (lu : aucun N° par identité), ou null (pas su).
export function numeroVentePublie(tx) {
  if (!(carte instanceof Map)) return null;
  const k = cle(tx); if (!k) return null;
  return carte.get(k) || '';
}

const abonner = (f) => { abonnes.add(f); return () => abonnes.delete(f); };
const lire = () => version;
export function useVersionNumerosVentes() { return React.useSyncExternalStore(abonner, lire, lire); }
