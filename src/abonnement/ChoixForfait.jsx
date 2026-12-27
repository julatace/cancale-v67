// ════════════════════════════════════════════════════════════════════════════
//  « CHOISIS TON OFFRE » — Paramètres → Compte et abonnement → Abonnement, et l'étape « offre » de l'inscription
// ════════════════════════════════════════════════════════════════════════════
//  (26 déc., Julien : « c'est ça que je veux… en noir avec le bleu ») Les CARTES sont celles de l'accueil et de /tarifs
//  (CartesOffres.jsx) : mêmes prix, mêmes lignes, même choix (toucher une carte n'importe où l'allume). Ici s'ajoutent :
//    · le geste de chaque carte (`geste(cle, choisie)`) donné par l'appelant ;
//    · le PAIEMENT (`payer(cle)` : conditions, prix payé, bouton) d'UNE offre : la choisie, sinon la recommandée, prête dès l'arrivée
//      sans être allumée ; les cartes gardent toutes la même hauteur ;
//    · « Comparer en détail » et trois questions.
//  Les règles de paiement restent dans Reglages.jsx ; rien n'est envoyé d'ici.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import CartesOffres from './CartesOffres.jsx';
import { VersionsSite } from './VersionsSite.jsx';
import { PRIX_OFFRES_CENTIMES, OFFRES_VENDUES, cleNomOffre } from './offresInclus.js';
import { PRIX_ANNUEL_CENTIMES } from '../../api/_lib/plan-regle.js';
import { montantCourt, annuelDe } from './PlansSoloPro.jsx';
import ComparatifOffres from './ComparatifOffres.jsx';
import { tr } from '../i18n/index.js';
import './choixForfait.css';

export const OFFRE_RECOMMANDEE = 'pro';

// ── Sous les cartes : « Comparer en détail » (le tableau s'ouvre en glissant), trois questions (les réassurances et la TVA sont sous les cartes, une fois). ──
function Dessous({ bientot = null }) {
  const [ouvert, setOuvert] = React.useState(false);
  const [faq, setFaq] = React.useState(-1);
  const idTable = React.useId();
  return (
    <div className="vf-dessous" data-forfait-dessous="">
      <button type="button" className="vf-comparer" aria-expanded={ouvert} aria-controls={idTable} onClick={() => setOuvert((v) => !v)} data-forfait-comparer="">
        <span>{tr(ouvert ? 'forfait.comparerMoins' : 'forfait.comparer')}</span>
        <svg className="vf-chevron" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </button>
      {/* (23 déc., Julien : « un détail énorme… un comparatif ») Le comparatif commun, ligne par ligne, chaque case lue dans la
          règle du serveur (catalogueOffres.js). Hors du pli animé : son en-tête des offres reste collé en haut pendant la lecture. */}
      <div id={idTable} data-forfait-table="" hidden={!ouvert}>{ouvert ? <ComparatifOffres bientot={bientot} titre={false}/> : null}</div>
      <div className="vf-faq" data-forfait-faq="">
        <h3 className="vf-faq-titre">{tr('forfait.faq.titre')}</h3>
        {[['forfait.faq.q1', 'forfait.faq.r1'], ['forfait.faq.q2', 'forfait.faq.r2'], ['forfait.faq.q3', 'forfait.faq.r3']].map(([q, r], i) => (
          <div key={q} className="vf-faq-q" data-ouvert={faq === i ? '' : undefined}>
            <button type="button" aria-expanded={faq === i} onClick={() => setFaq((f) => (f === i ? -1 : i))} data-faq={i + 1}>
              <span>{tr(q)}</span><span className="vf-plus" aria-hidden="true"/>
            </button>
            <div className="vf-depli" data-ouvert={faq === i ? '' : undefined} inert={faq === i ? undefined : ''}><div className="vf-depli-in"><p>{tr(r)}</p></div></div>
          </div>))}
      </div>
    </div>);
}

// `x` : la réponse du serveur ; `choix` / `onChoix` : l'offre choisie ('' = aucune : aucune carte allumée) ; `formule`
// ('mensuel' | 'annuel') et `formuleEl` (la bascule, rendue par l'appelant) ; `avant` / `apres` : lignes de l'appelant.
// `actuelle` : l'offre que le SERVEUR montre aujourd'hui (jamais devinée ; null = pas su) — dite par du texte sur sa carte.
// `site` / `onSite` : le site choisi avant de payer (les deux versions de 9,99 € et 19,99 €) ; sans `onSite`, elles sont dites.
export function ChoixForfait({ x, choix, onChoix, formule = 'mensuel', formuleEl = null, geste, payer = null, avant = null, apres = null, actuelle = null, site = '', onSite = null, titre = true, essai = true }) {
  const ouverte = (cle) => cle === 'gratuit' || !!(x && x.offres && x.offres[cle] && x.offres[cle].ouvert);
  const bientot = (cle) => !!(x && x.offres && x.offres[cle] && x.offres[cle].bientot);
  const annuel = formule === 'annuel';
  const marque = (cle) => <>{actuelle === cle ? <p className="vf-actuelle" data-offre-actuelle="">{tr('forfait.actuelle')}</p> : null}</>;
  // (27 déc.) Le paiement est dans la carte de l'offre à payer (CartesOffres le place : dans la carte au téléphone, sous les trois à l'ordinateur).
  const panneau = (cle) => {
    const dedans = payer(cle); if (!dedans) return null;
    const an = annuel && !!annuelDe(x, cle);
    return (
      <div className="vf-payer" data-forfait-payer={cle}>
        <h3 className="vf-payer-t" tabIndex={-1}>{tr(cleNomOffre(cle))} <small>{montantCourt(an ? PRIX_ANNUEL_CENTIMES[cle] : PRIX_OFFRES_CENTIMES[cle])} {tr(an ? 'co.parAn' : 'co.parMois')}</small></h3>
        {dedans}
      </div>);
  };
  return (
    <section className="vf" data-offres-vtools="" data-offres-n={OFFRES_VENDUES.length} data-choix={choix || undefined} aria-label={tr('forfait.offres')}>
      <CartesOffres x={x} choix={choix} onChoix={onChoix} actuelle={actuelle} marque={marque} geste={geste} bientot={bientot} fermee={(c) => !ouverte(c)} titre={titre} essai={essai}
        annuel={annuel} annuelPossible={(c) => !!annuelDe(x, c)} versions={(cle, nom) => <VersionsSite offre={cle} court nom={nom} valeur={site} onChange={typeof onSite === 'function' ? (s) => { onSite(s); if (choix !== cle && onChoix) onChoix(cle); } : null}/>}
        periodeEl={formuleEl ? <div className="vf-formule">{formuleEl}</div> : null} avant={avant}
        payer={typeof payer === 'function' ? panneau : null}/>
      <Dessous bientot={bientot}/>
      {apres}
    </section>
  );
}
