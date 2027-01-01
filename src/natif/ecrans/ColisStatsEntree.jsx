// ════════════════════════════════════════════════════════════════════════════
//  ACHATS → « ARRIVÉS ET RETIRÉS » : L'ENTRÉE (30 déc. 2026, lot colisstats)
//  Une rangée, sous les cartes de l'onglet « À retirer » d'Achats : elle ouvre la feuille des statistiques des colis (src/natif/ecrans/ColisStats.jsx,
//  chargée à la demande). AUCUN nombre ici : la feuille lit les frises à son ouverture, et un nombre écrit avant elle pourrait différer
//  du sien (le même nombre ne s'écrit jamais deux fois différemment). Un appel d'ailleurs (`vrm:colis-stats`) ouvre la même feuille.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Feuille } from '../Feuille.jsx';
import { lazySur } from '../../chargementSur.js';
import '../colis-stats.css';

const ColisStats = lazySur(() => import('./ColisStats.jsx'));

export const ICONE_BARRES = <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V11M10 20V5M15 20v-7M20 20V8M3 20.5h18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>;

export function ColisStatsEntree({ lignes, colisStats = null }) {
  const [ouvert, setOuvert] = React.useState(false);
  React.useEffect(() => { const f = () => setOuvert(true); window.addEventListener('vrm:colis-stats', f); return () => window.removeEventListener('vrm:colis-stats', f); }, []);
  return (<>
    <button type="button" className="cst-entree" onClick={() => setOuvert(true)} data-cst-entree="" aria-haspopup="dialog">
      <span className="cst-entree-ic" aria-hidden="true">{ICONE_BARRES}</span>
      <span className="cst-entree-t"><b>{tr('cst.entree')}</b><span>{tr('cst.entreeSous')}</span></span>
      <svg className="cst-entree-ch" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </button>
    <Feuille ouverte={ouvert} onFermer={() => setOuvert(false)} titre={tr('cst.titre')} detente="pleine" className="cst-feuille" attrs={{ 'data-cst-feuille': '' }}>
      {ouvert ? <React.Suspense fallback={<div className="cst-place" aria-busy="true"/>}>
        <ColisStats lignes={lignes} emails={colisStats ? colisStats.emails : null} lireFrises={colisStats ? colisStats.lireFrises : null}/>
      </React.Suspense> : null}
    </Feuille>
  </>);
}
