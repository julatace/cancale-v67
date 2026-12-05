// ── src/ventes/nombresListeVentes.js — LES NOMBRES DE « TOUTES » ET « ANNULÉES » DU SEGMENTÉ DE VENTES (5 déc.) ─────────────
// Julien : « On voit En route, Toutes, mais pas Annulées. » Le segmenté de Ventes (src/natif/ecrans/Ventes.jsx, au téléphone
// src/ventes/VentesVerre.jsx) dit combien chaque segment montre. « Toutes » et « Annulées » sont la liste de VentesToutes
// (src/App.jsx) : c'est ELLE qui sait (ses lignes, la règle des annulées src/ventesAnnulees.js, la barre Plateformes · Comptes) ;
// elle PUBLIE ici ses deux nombres, le segmenté les lit. Rien n'est relu, rien n'est écrit en base.
// `null` = pas su (une lecture en cours ou ratée) : le segment ne montre aucun nombre — jamais 0 inventé.
import React from 'react';

let courant = { toutes: null, annulees: null };
const abonnes = new Set();
const prevenir = () => { for (const f of [...abonnes]) { try { f(); } catch (_) { /* un abonné qui casse n'arrête pas les autres */ } } };
const nb = (v) => (Number.isFinite(v) && v >= 0 ? v : null);

export function publierNombresListeVentes(x) {
  const n = { toutes: nb(x && x.toutes), annulees: nb(x && x.annulees) };
  if (n.toutes === courant.toutes && n.annulees === courant.annulees) return;
  courant = n; setTimeout(prevenir, 0);   // publié pendant un rendu : prévenu APRÈS (jamais un setState dans un autre rendu)
}
export const nombresListeVentes = () => courant;
export function useNombresListeVentes() {
  return React.useSyncExternalStore((f) => { abonnes.add(f); return () => abonnes.delete(f); }, () => courant, () => courant);
}
