// ════════════════════════════════════════════════════════════════════════════
//  CE QUI A MENÉ À L'ÉCRAN DES OFFRES (26 déc. 2026) — la ligne du haut et l'emplacement du tuto, À CÔTÉ des offres
// ════════════════════════════════════════════════════════════════════════════
//  Présent SEULEMENT avec un sujet (`ouvrirOffres('pro', { tuto: 'stock' })` ou `?tuto=stock`, ouvrirOffres.js). L'hôte `[data-tuto=<sujet>]` est vide : qui sait
//  le remplir l'apprend par `vrm:tuto-offres` (detail { sujet, el }) et `vrm:tuto-offres-fin`. Vide ⇒ il ne prend aucune place.
//  Le même contrat que le panneau de l'extension (vrm-badge.js, <offres-ouvrir-regle>).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';

export const SUJETS_DITS = Object.freeze(['stock']);
export default function SujetOffre({ sujet, children }) {
  const hote = React.useRef(null);
  React.useEffect(() => {
    if (!sujet) return undefined;
    const el = hote.current, dire = (n) => { try { window.dispatchEvent(new CustomEvent(n, { detail: { sujet, el } })); } catch (_) {} };
    dire('vrm:tuto-offres');
    return () => dire('vrm:tuto-offres-fin');
  }, [sujet]);
  if (!sujet) return children;
  return (<>
    {SUJETS_DITS.includes(sujet) ? <h2 className="vf-sujet" data-offres-sujet={sujet}>{tr('co.sujet.' + sujet)}</h2> : null}
    <div className="vf-deux"><div className="vf-tuto" data-tuto={sujet} ref={hote}/><div className="vf-deux-o">{children}</div></div>
  </>);
}
