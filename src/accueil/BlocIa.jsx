// ── src/accueil/BlocIa.jsx — LES FONCTIONS IA, ET OÙ ELLES MARCHENT (22 déc. 2026, lot accueil-iphone) ─────────────────────
// Julien : mettre en avant l'IA (l'annonce Vinted complète depuis les photos ; les réponses aux acheteurs avec une négociation
// par paliers, dans les Automatismes de l'extension) et dire clairement OÙ : « Sur ordinateur, avec Chrome. Pas sur téléphone. »
// Le détourage et la retouche des photos marchent PARTOUT, téléphone compris : la dernière ligne le dit, pour ne pas laisser
// croire le contraire. Les offres qui les comprennent : `IA_DANS_OFFRE` (src/abonnement/offresInclus.js). Textes : tr()
// (`accueil.ia.*`, 5 langues, src/i18n/langues/*-accueil.js). Aucun style en ligne : accueil.css (`.av-ia`) et tarifs.css.
import React from 'react';
import { tr } from '../i18n/index.js';
import { DETOURAGE_POUR_TOUS } from '../accueil-reglages.js';   // la page ne parle du détourage que s'il vaut `true`

// L'icône ordinateur (un écran et son pied), à côté de la ligne « où » et de la ligne IA des offres.
export const IconeOrdinateur = () => (
  <svg className="av-ia-ordi" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" />
  </svg>
);

export default function BlocIa({ className = '' }) {
  return (
    <div className={['av-ia', className].filter(Boolean).join(' ')} data-ia-public="">
      <h2 className="av-ia-titre">{tr('accueil.ia.titre')}</h2>
      <ul className="av-ia-liste">
        <li data-ia-fonction="annonce">{tr('accueil.ia.annonce')}</li>
        <li data-ia-fonction="reponses">{tr('accueil.ia.reponses')}</li>
      </ul>
      <p className="av-ia-ou" data-ia-ou="ordinateur"><IconeOrdinateur />{tr('accueil.ia.ou')}</p>
      {DETOURAGE_POUR_TOUS ? <p className="av-ia-photos" data-ia-photos="partout">{tr('accueil.ia.photos')}</p> : null}
    </div>
  );
}
