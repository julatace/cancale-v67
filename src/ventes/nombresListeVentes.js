// ── src/ventes/nombresListeVentes.js — LES NOMBRES DE « TOUTES » ET « ANNULÉES » DU SEGMENTÉ DE VENTES (5 déc.) ─────────────
// Julien : « On voit En route, Toutes, mais pas Annulées. » Le segmenté de Ventes (src/natif/ecrans/Ventes.jsx, au téléphone
// src/ventes/VentesVerre.jsx) dit combien chaque segment montre. « Toutes » et « Annulées » sont la liste de VentesToutes
// (src/App.jsx) : c'est ELLE qui sait (ses lignes, la règle des annulées src/ventesAnnulees.js, la barre Plateformes · Comptes) ;
// elle PUBLIE ici ses deux nombres, le segmenté les lit. Rien n'est relu, rien n'est écrit en base.
// `null` = pas su (une lecture en cours ou ratée) : le segment ne montre aucun nombre — jamais 0 inventé.
import React from 'react';

// (10 déc. après-midi, quatre cases) + `cours`, `terminees`, `retours` (src/ventes/quatreCases.js — la somme des quatre = `toutes`)
// et `autres` : les ventes « En cours » qui ne sont ni à envoyer ni en route (« Payée », état pas su…), dites sous En cours.
// (11 déc., ventes-vide — §5 « Les chiffres ») + `manque` : les sites dont les ventes ne sont pas toutes lues (lecture en cours, pas
// su, comptes pas lus — les états que la liste dit déjà, `visibles`) : les nombres sont alors un PLANCHER (« au moins »), le manque
// NOMMÉ ; et `provisoire` : pendant qu'un site est encore en lecture, les nombres de ce qui EST lu (les champs ci-dessus restent
// `null` = « en cours », comme avant) — l'écran peut les dire « au moins » au lieu de « — » quand des ventes sont connues.
let courant = { toutes: null, annulees: null, cours: null, terminees: null, retours: null, litiges: null, autres: null, barre: null, manque: [], provisoire: null };
const abonnes = new Set();
const prevenir = () => { for (const f of [...abonnes]) { try { f(); } catch (_) { /* un abonné qui casse n'arrête pas les autres */ } } };
const nb = (v) => (Number.isFinite(v) && v >= 0 ? v : null);

export function publierNombresListeVentes(x) {
  // (5 déc.) + les entrées de la barre Plateformes · Comptes de la liste (`barre` : { sites, comptes, tousComptes, total }) : la
  // barre est posée tout en haut de l'écran par src/natif/ecrans/Ventes.jsx, au-dessus du segmenté — la liste lui dit ses entrées.
  const barre = x && x.barre ? x.barre : null;
  const sig = (b) => (b ? JSON.stringify([b.total, (b.sites || []).map((o) => o.cle + ':' + o.n), (b.comptes || []).map((o) => o.cle + ':' + o.n + ':' + o.libelle), (b.tousComptes || []).map((o) => o.cle)]) : '');
  const autres = x && Array.isArray(x.autres) ? x.autres : null;
  const sigA = (l) => (l ? l.map((o) => o.cle + ':' + o.etat).join('|') : '');
  const manque = x && Array.isArray(x.manque) ? x.manque.map(String) : [];
  const p = x && x.provisoire;
  const provisoire = p && nb(p.toutes) != null ? { toutes: nb(p.toutes), annulees: nb(p.annulees), cours: nb(p.cours), terminees: nb(p.terminees), retours: nb(p.retours), litiges: nb(p.litiges), autres: Array.isArray(p.autres) ? p.autres : null } : null;
  const sigP = (q) => (q ? [q.toutes, q.annulees, q.cours, q.terminees, q.retours, q.litiges, sigA(q.autres)].join('|') : '');
  const n = { toutes: nb(x && x.toutes), annulees: nb(x && x.annulees), cours: nb(x && x.cours), terminees: nb(x && x.terminees), retours: nb(x && x.retours), litiges: nb(x && x.litiges), autres, barre, manque, provisoire };
  if (['toutes', 'annulees', 'cours', 'terminees', 'retours', 'litiges'].every((k) => n[k] === courant[k]) && sigA(autres) === sigA(courant.autres) && sig(barre) === sig(courant.barre)
    && manque.join(',') === (courant.manque || []).join(',') && sigP(provisoire) === sigP(courant.provisoire)) return;
  courant = n; setTimeout(prevenir, 0);   // publié pendant un rendu : prévenu APRÈS (jamais un setState dans un autre rendu)
}
export const nombresListeVentes = () => courant;
export function useNombresListeVentes() {
  return React.useSyncExternalStore((f) => { abonnes.add(f); return () => abonnes.delete(f); }, () => courant, () => courant);
}
