// ── src/natif/Toast.jsx — le message passager, au-dessus de la barre d'onglets ───────────
// Il dit ce qui VIENT d'être fait et laisse 10 s pour l'annuler. Pas de confirmation avant un geste
// sans risque : on le fait, on le dit, on laisse l'annuler (NATIF.md §4 « pratique, pas pénible »).
// Props :
//   message    la phrase (15/20) — « Marqué envoyé · N° 124 »
//   onAnnuler  ⇒ un bouton « Annuler » (le geste est défait par l'écran)
//   libelleAnnuler  (rare) un autre mot que « Annuler »
//   onFin      appelé quand le toast a fini (10 s, ou après « Annuler ») : l'écran le retire de son état
//   duree      ms (défaut 10 000) ; le compte s'arrête tant que le pointeur ou le focus est dessus
// Un toast à la fois : l'écran rend le dernier (clé = son identité) ; le précédent sort.
// Exemple :
//   {fait ? <Toast key={fait.id} message={`Marqué envoyé · N° ${fait.numero}`} onAnnuler={() => defaire(fait)} onFin={() => setFait(null)}/> : null}
// (3 déc., popups-beaux — Julien : « Île dynamique … applique à tout ») Le message passe par l'ÎLE (src/natif/Ile.jsx, une
// file pour toute l'app) : la pilule noire en haut ; « Annuler » y est un bouton de 44 px. Les mêmes props, le même contrat :
// `onFin` une fois, quand l'île est partie (son temps, un toucher, « Annuler »). Le compte du temps commence quand l'île
// s'OUVRE (une autre peut passer avant). Ce composant ne dessine plus rien sur place.
import React from 'react';
import { tr } from '../i18n/index.js';
import { useDernier } from './outils.js';
import { montrerIle, retirerIle, majIle } from './ile.js';

export function Toast({ message, onAnnuler = null, libelleAnnuler = '', onFin = null, duree = 10000, className = '' }) {
  const refFin = useDernier(onFin);
  const refAnnuler = useDernier(onAnnuler);
  const id = React.useRef(0);
  const texte = typeof message === 'string' || typeof message === 'number' ? String(message) : '';
  React.useEffect(() => {
    const action = onAnnuler ? [{ libelle: libelleAnnuler || tr('natif.annuler'), faire: () => { const f = refAnnuler.current; if (f) f(); }, attrs: { 'data-n-toast-annuler': '' } }] : [];
    if (id.current && majIle(id.current, { t1: texte, actions: action })) return undefined;
    id.current = montrerIle({ t1: texte, icone: 'check', sorte: 'toast', duree, actions: action, attrs: { 'data-n-toast': className || '' },
      onFin: () => { id.current = 0; const f = refFin.current; if (f) f(); } });
    return undefined;
  }, [texte, !!onAnnuler, libelleAnnuler]); // eslint-disable-line react-hooks/exhaustive-deps
  // Le composant retiré par son écran avant la fin : l'île part avec lui (sans rappeler `onFin`, l'écran le sait déjà).
  React.useEffect(() => () => { const i = id.current; id.current = 0; if (i) { refFin.current = null; retirerIle(i, 'demontee'); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default Toast;
