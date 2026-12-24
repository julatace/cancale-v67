// ═══════════════════════════════════════════════════════════════════════════
// UN CHIFFRE HORS OFFRE — le faux gabarit (23 déc. 2026, lot achats-sans-kops ; règle : ./calculsOffre.js)
// ═══════════════════════════════════════════════════════════════════════════
// Rend une FORME de nombre floutée (jamais le vrai : ce composant ne le reçoit pas), `inert`, `aria-hidden`, non
// sélectionnable, et l'étiquette « Inclus dans {offre} » ; un toucher ouvre l'écran des offres sur cette offre.
// `EcranCalculsFerme` : un écran entier de calculs (Argent, Statistiques, Ma semaine, la compta) — ses vrais composants
// ne sont pas montés ; à leur place, des cartes au faux gabarit et la proposition de l'offre.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { texteMentionTva } from './MentionTva.jsx';   // (24 déc.) la mention TVA
import { OFFRE_CIBLE_CALCULS, gabaritDe, calculsDansOffreApp } from './calculsOffre.js';
import { abonnementPublie, suivreAbonnement } from './etatAbonnement.js';
import { ouvrirOffres } from './ouvrirOffres.js';
import { cleNomOffre, PRIX_OFFRES_CENTIMES } from './offresInclus.js';
import { Bouton } from '../natif/Bouton.jsx';
import { tr, monnaie } from '../i18n/index.js';

// L'état « sommes ouvertes ? » suivi en direct (réponse du serveur partagée). Vrai seulement sur un « oui » lu.
export function useCalculsOuverts() {
  const [x, setX] = React.useState(() => abonnementPublie());
  React.useEffect(() => suivreAbonnement(setX), []);
  return calculsDansOffreApp(x).etat === 'oui';
}
// (23 déc., train 7) Trois états pour la COQUE : true ouvert · false fermé (lu) · undefined pas encore su. « Pas su » ne vaut pas
// « non » (CLAUDE.md §5) : un abonné Tout VRM voyait l'écran fermé (« Inclus dans … ») le temps de lire son abonnement.
export function useCalculsEtat() {
  const [x, setX] = React.useState(() => abonnementPublie());
  React.useEffect(() => suivreAbonnement(setX), []);
  const e = calculsDansOffreApp(x).etat;
  return e === 'oui' ? true : e === 'non' ? false : undefined;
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

// Un écran de calculs fermé : 4 cases au gabarit, la phrase, UN bouton plein vers l'offre, avec SON prix.
// (23 déc., offres-v3) Le titre de l'écran est déjà dit par la tête de la coque (« Argent » s'écrivait deux fois à 390 px) : il
// n'est plus qu'un nom pour le lecteur d'écran. Le bouton était un petit carré sans prix : un vrai bouton large, « Voir Tout VRM ·
// 19,99 € par mois », le montant LU de la règle du serveur (api/_lib/plan-regle.js par offresInclus.js), jamais écrit ici.
export function EcranCalculsFerme({ ecran = 'compta', titre = '' }) {
  const nom = tr(cleNomOffre(OFFRE_CIBLE_CALCULS));
  const c = PRIX_OFFRES_CENTIMES[OFFRE_CIBLE_CALCULS];
  const prix = Number.isFinite(c) && c > 0 ? monnaie(c / 100) : null;
  return (
    <section className="vrm-calculs-ferme n-page" data-calculs-ferme={ecran} aria-label={titre || undefined} style={{ padding: '20px 16px 28px', maxWidth: 720, margin: '0 auto' }}>
      <p style={{ margin: '0 0 16px', font: '500 15px/21px var(--n-police, inherit)', color: 'var(--n-v3-gris, inherit)' }}>{tr('calculs.ecran.phrase')}</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 20 }}>
        {['eur-1', 'eur-2', 'n', 'pct'].map((cle) => { const t = cle.split('-')[0]; return (
          <div key={cle} className="n-groupe" style={{ padding: '14px 16px', borderRadius: 16, background: 'var(--n-v3-surface, var(--n-carte, rgba(127,127,127,.12)))', boxShadow: 'inset 0 0 0 1px var(--n-v3-trait, transparent)' }}>
            <ChiffreFerme type={t} etiquette={false}/>
          </div>
        ); })}
      </div>
      <Bouton variante="plein" large onClick={() => ouvrirOffres(OFFRE_CIBLE_CALCULS)} attrs={{ 'data-calculs-ferme-offre': OFFRE_CIBLE_CALCULS, 'data-calculs-ferme-prix': c != null ? String(c) : '' }}>
        {prix ? tr('calculs.ecran.boutonPrix', { offre: nom, prix }) + ' ' + texteMentionTva() : tr('calculs.ecran.bouton', { offre: nom })}
      </Bouton>
    </section>
  );
}

// La forme seule (dans une case déjà touchable : jamais un bouton dans un bouton).
export function GabaritChiffre({ type = 'eur' }) {
  return <span className="vrm-gabarit-chiffre" data-calcul-ferme={type}><span aria-hidden="true" inert="" data-calcul-gabarit="" style={STYLE_GABARIT}>{gabaritDe(type)}</span></span>;
}
