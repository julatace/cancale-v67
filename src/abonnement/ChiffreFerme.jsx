// ═══════════════════════════════════════════════════════════════════════════
// UN CHIFFRE HORS OFFRE — le faux gabarit (23 déc. 2026, lot achats-sans-kops ; règle : ./calculsOffre.js)
// ═══════════════════════════════════════════════════════════════════════════
// Rend une FORME de nombre floutée (jamais le vrai : ce composant ne le reçoit pas), `inert`, `aria-hidden`, non
// sélectionnable, et l'étiquette « Inclus dans {offre} » ; un toucher ouvre l'écran des offres sur cette offre.
// `EcranCalculsFerme` : un écran entier de calculs (Argent, Statistiques, Ma semaine, la compta) — ses vrais composants
// ne sont pas montés ; à leur place, des cartes au faux gabarit et la proposition de l'offre.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { OFFRE_CIBLE_CALCULS, gabaritDe, calculsDansOffreApp } from './calculsOffre.js';
import { abonnementPublie, suivreAbonnement } from './etatAbonnement.js';
import { ouvrirOffres } from './ouvrirOffres.js';
import { cleNomOffre } from './offresInclus.js';
import { tr } from '../i18n/index.js';

// L'état « sommes ouvertes ? » suivi en direct (réponse du serveur partagée). Vrai seulement sur un « oui » lu.
export function useCalculsOuverts() {
  const [x, setX] = React.useState(() => abonnementPublie());
  React.useEffect(() => suivreAbonnement(setX), []);
  return calculsDansOffreApp(x).etat === 'oui';
}

const STYLE_GABARIT = { filter: 'blur(6px)', userSelect: 'none', WebkitUserSelect: 'none', pointerEvents: 'none', opacity: 0.7, display: 'inline-block' };

export function ChiffreFerme({ type = 'eur', cible = OFFRE_CIBLE_CALCULS, etiquette = true, attrs = null, className = '' }) {
  const nom = tr(cleNomOffre(cible));
  return (
    <button type="button" className={'vrm-chiffre-ferme' + (className ? ' ' + className : '')} data-calcul-ferme={type} data-proposer-cible={cible}
      aria-label={tr('calculs.inclus', { offre: nom })} title={tr('calculs.inclus', { offre: nom })}
      onClick={(e) => { e.stopPropagation(); ouvrirOffres(cible); }} {...(attrs || {})}
      style={{ background: 'none', border: 0, padding: 0, margin: 0, font: 'inherit', color: 'inherit', cursor: 'pointer', display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2, minHeight: 44, justifyContent: 'center' }}>
      <span aria-hidden="true" inert="" data-calcul-gabarit="" style={STYLE_GABARIT}>{gabaritDe(type)}</span>
      {etiquette ? <small data-calcul-etiquette="" style={{ fontSize: 11, opacity: 0.8, whiteSpace: 'nowrap' }}>{tr('calculs.inclusCourt', { offre: nom })}</small> : null}
    </button>
  );
}

// Un écran de calculs fermé : 4 cases au gabarit, la phrase, un bouton plein vers l'offre.
export function EcranCalculsFerme({ ecran = 'compta', titre = '' }) {
  const nom = tr(cleNomOffre(OFFRE_CIBLE_CALCULS));
  return (
    <section className="vrm-calculs-ferme n-page" data-calculs-ferme={ecran} style={{ padding: '24px 16px', maxWidth: 720, margin: '0 auto' }}>
      {titre ? <h1 style={{ fontSize: 28, margin: '0 0 6px' }}>{titre}</h1> : null}
      <p style={{ margin: '0 0 18px', opacity: 0.85 }}>{tr('calculs.ecran.phrase')}</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 20 }}>
        {['eur', 'eur', 'n', 'pct'].map((t, i) => (
          <div key={i} className="n-groupe" style={{ padding: 14, borderRadius: 14, background: 'var(--n-carte, rgba(127,127,127,.12))' }}>
            <ChiffreFerme type={t} etiquette={false}/>
          </div>
        ))}
      </div>
      <button type="button" className="sb-btn-plein" data-calculs-ferme-offre={OFFRE_CIBLE_CALCULS} onClick={() => ouvrirOffres(OFFRE_CIBLE_CALCULS)} style={{ minHeight: 44 }}>
        {tr('calculs.ecran.bouton', { offre: nom })}
      </button>
    </section>
  );
}

// La forme seule (dans une case déjà touchable : jamais un bouton dans un bouton).
export function GabaritChiffre({ type = 'eur' }) {
  return <span className="vrm-gabarit-chiffre" data-calcul-ferme={type}><span aria-hidden="true" inert="" data-calcul-gabarit="" style={STYLE_GABARIT}>{gabaritDe(type)}</span></span>;
}
