// ════════════════════════════════════════════════════════════════════════════
//  HORS LIGNE, DIT SANS BANDEAU (9 déc., Julien : « hors ligne propre »)
//  Les dernières infos connues restent affichées (copies, instantanés, cache) ; l'état « hors ligne » est un PETIT POINT
//  GRIS sur la cloche (au téléphone v4 : la bulle Messages d'Aujourd'hui, qui porte les alertes) et UNE ligne « Hors ligne »
//  en tête de la feuille de la cloche / des alertes. Aucun bandeau. La panne de NOTRE base (`BaseInjoignable`, §5) n'est pas
//  ce cas : elle reste dite une fois par la coque, jamais « tout est à jour ».
//  Hors ligne = le navigateur se sait coupé (`navigator.onLine === false`) OU la porte hors ligne de l'app est posée
//  (src/porteHorsLigne.js : la session ouverte sans réseau).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { horsLigneActif, suivreHorsLigne } from './porteHorsLigne.js';

export function horsLigneMaintenant() {
  try { if (horsLigneActif()) return true; } catch (_) {}
  try { return typeof navigator !== 'undefined' && navigator.onLine === false; } catch (_) { return false; }
}
function abonner(f) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('online', f); window.addEventListener('offline', f);
  const off = suivreHorsLigne(f);
  return () => { window.removeEventListener('online', f); window.removeEventListener('offline', f); try { off(); } catch (_) {} };
}
export function useHorsLigneEtat() {
  return React.useSyncExternalStore(abonner, horsLigneMaintenant, () => false);
}
