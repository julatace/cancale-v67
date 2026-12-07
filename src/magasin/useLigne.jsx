// ════════════════════════════════════════════════════════════════════════════
//  S'ABONNER À UNE LIGNE DU MAGASIN (30 nov., lot S1a)
// ════════════════════════════════════════════════════════════════════════════
//  `useLigne(id)` : l'entrée du magasin pour CETTE ligne (src/magasin/magasin.js), sur `useSyncExternalStore` — le
//  composant ne se re-rend que quand CETTE ligne change (pas `vrm:save`, pas `vrm:ext` : un abonnement par clé).
//  L'identité de l'entrée ne change pas quand une relecture rend le même contenu : rien ne bouge à l'écran.
//
//  `ReluIlYa` : la mention discrète d'une valeur de l'appareil PAS encore relue (« relu il y a 2 h ») — décision de
//  Julien du 30 nov. Rien quand la valeur vient du serveur.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { magasinApp } from './magasin.js';
import { tr } from '../i18n/index.js';

export function useLigne(id, magasin = magasinApp()) {
  const abonner = React.useCallback((f) => magasin.ecouter(id, f), [magasin, id]);
  const lire = React.useCallback(() => magasin.lire(id), [magasin, id]);
  return React.useSyncExternalStore(abonner, lire, lire);
}

// « relu il y a … » d'après l'heure de la dernière confirmation par le serveur ; null si inconnue.
export function texteReluIlYa(lu, maintenant = Date.now()) {
  const t = Number(lu);
  if (!Number.isFinite(t)) return null;
  const min = Math.max(1, Math.round((maintenant - t) / 60000));
  if (min < 60) return tr('magasin.reluMin', { n: min });
  const h = Math.round(min / 60);
  if (h < 48) return tr('magasin.reluH', { n: h });
  return tr('magasin.reluJ', { n: Math.round(h / 24) });
}

export function ReluIlYa({ entree, style }) {
  if (!entree || entree.source !== 'appareil') return null;
  const t = texteReluIlYa(entree.lu);
  if (!t) return null;
  return <span data-magasin-appareil="" data-magasin-lu={String(entree.lu)} style={{ fontSize: 12, opacity: 0.7, ...(style || {}) }}>{t}</span>;
}
