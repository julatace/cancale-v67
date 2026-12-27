// ── src/stockV2/ReglesMeuble.jsx — LES RÈGLES D'UN MEUBLE, SOUS SON DESSIN (27 déc. 2026) ────────────────────────────────────────
// Julien : « qu'on puisse appliquer les règles qu'il y avait d'habitude ». Elles existaient encore, cachées à cinq touchers de l'écran
// (⋯ → Mes meubles → un meuble → Modifier le meuble). Ici : une touche par règle, SA valeur écrite dessus ; un toucher ouvre le réglage
// du meuble à cette règle (`Personnaliser`, src/stockV2/StockV2.jsx). Rien n'est écrit sans « Enregistrer ».
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { reglesDuMeuble } from './meubleVue.js';
import './meuble-vu.css';

export function ReglesMeuble({ m, regler }) {
  if (!m || !regler) return null;
  const g = reglesDuMeuble(m);
  const L = [
    ['cases', tr(g.portant ? 'mv.regle.crochets' : 'mv.regle.cases'), tr('mv.regle.dims', { c: nombre(g.cols), r: nombre(g.rows) })],
    ['max', tr('mv.regle.max'), g.max == null ? tr('mv.regle.variable') : nombre(g.max)],
    ...(g.portant || g.rows < 2 ? [] : [['planches', tr('mv.regle.planches'), g.planches === 'toutes' || g.planches === 'aucune' ? tr('mv.regle.' + g.planches) : nombre(g.planches)]]),
    ...(g.portant ? [] : [['empiles', tr('mv.regle.empiles'), g.piles === 'non' || g.piles === 'oui' ? tr('mv.regle.' + g.piles) : tr('mv.regle.colonnes', { n: nombre(g.piles) })]]),
    ['couleurs', tr('mv.regle.couleurs'), ''],
  ];
  return (
    <div className="mv-regles" role="group" aria-label={tr('mv.regles')} data-mv-regles={String(m.id)}>
      {L.map(([k, nom, v]) => <button key={k} type="button" className="mv-regle" onClick={() => regler(String(m.id), k)} data-mv-regle={k} data-mv-valeur={v || undefined}>
        <span>{nom}</span>{v ? <b>{v}</b> : <i aria-hidden="true">›</i>}</button>)}
    </div>);
}
