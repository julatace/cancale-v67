// ════════════════════════════════════════════════════════════════════════════
//  LE COMPARATIF DES OFFRES (23 déc. 2026, Julien : « un détail énorme… après, tu fais un comparatif »)
// ════════════════════════════════════════════════════════════════════════════
//  Les quatre offres côte à côte, lignes groupées par thème (src/abonnement/catalogueOffres.js : chaque case vient de la
//  règle du serveur, `droitsDuPlan`). Même composant sur /tarifs et dans Paramètres → Compte et abonnement → Abonnement.
//    · Ordinateur : libellé à gauche, quatre colonnes ; l'en-tête des offres reste collé en haut pendant la lecture.
//    · Téléphone : aucune colonne de libellé — le libellé prend toute la largeur, les quatre cases sont DESSOUS, alignées
//      sous l'en-tête collant (nom court + prix) : les quatre offres restent visibles, aucun défilement de côté.
//  Une ligne se touche (44 px) : son détail (une phrase) se déplie dessous. Coche = compris ; tiret = pas dans l'offre.
//  Pro (19,99 €) : « Notre choix », ou « Le plus utilisé » quand le serveur le mesure (mentionPro.js). La TVA : une fois, dans le coin.
//  24,99 € « Bientôt » tant que le serveur n'a pas ouvert eBay aux clients (`illimiteOuvertAuxClients`).
//  Couleurs (23 déc. soir) : celles de SON app, offresDetail.css (noir profond, cartes anthracite, le blanc pour accent).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { MentionTva } from './MentionTva.jsx';   // (24 déc.) la mention TVA
import { tr, langueCourante, ajouterTextes } from '../i18n/index.js';
import { illimiteOuvertAuxClients, PRIX_EXTENSION_CENTIMES, PRIX_PRO_CENTIMES, PRIX_ILLIMITE_CENTIMES } from '../../api/_lib/plan-regle.js';
import { OFFRES_VENDUES, GROUPES_OFFRES, lignesDuGroupe, valeurOffre, formeValeur, texteValeur, BOTS_PROUVES } from './catalogueOffres.js';
import fr from '../i18n/langues/fr/offresDetail.js';
import en from '../i18n/langues/en/offresDetail.js';
import es from '../i18n/langues/es/offresDetail.js';
import it from '../i18n/langues/it/offresDetail.js';
import de from '../i18n/langues/de/offresDetail.js';
import { useEtatOffres } from './mentionPro.js';
import cfr from '../i18n/langues/fr/cartesOffres.js';
import cen from '../i18n/langues/en/cartesOffres.js';
import ces from '../i18n/langues/es/cartesOffres.js';
import cit from '../i18n/langues/it/cartesOffres.js';
import cde from '../i18n/langues/de/cartesOffres.js';
import './offresDetail.css';

// /tarifs ne charge pas le dictionnaire de l'app : les textes viennent avec le composant (comme tarifs.js).
ajouterTextes({ fr, en, es, it, de });
ajouterTextes({ fr: cfr, en: cen, es: ces, it: cit, de: cde });

export const OFFRE_RECOMMANDEE_CMP = 'pro';
export const PRIX_OFFRES = { gratuit: 0, extension: PRIX_EXTENSION_CENTIMES, pro: PRIX_PRO_CENTIMES, illimite: PRIX_ILLIMITE_CENTIMES };
const montant = (c) => {
  const entier = c % 100 === 0;
  try { return new Intl.NumberFormat(langueCourante() === 'en' ? 'en-IE' : langueCourante(), { style: 'currency', currency: 'EUR', minimumFractionDigits: entier ? 0 : 2, maximumFractionDigits: entier ? 0 : 2 }).format(c / 100); } catch (_) { return `${(c / 100).toFixed(entier ? 0 : 2)} €`; }
};
const nomCourt = (c) => (c === 'illimite' ? tr('offres.nomCourt.illimite') : tr('offres.nom.' + c));

const Coche = () => <svg className="oc-coche" width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8.5 3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const Tiret = () => <svg className="oc-tiret" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8h8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>;
const Chevron = () => <svg className="oc-chev" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;

function Case({ ligne, offre, etat }) {
  const v = valeurOffre(ligne, offre, etat);
  const forme = formeValeur(v);
  const t = texteValeur(v);
  const etiquette = t ? tr(t[0], t[1]) : tr(v ? 'od.oui' : 'od.non');
  return (
    <span role="cell" className="oc-case" data-oc-offre={offre} data-valeur={forme} data-reco={offre === OFFRE_RECOMMANDEE_CMP ? '' : undefined}>
      {t ? <span className="oc-texte">{etiquette}</span> : v ? <Coche/> : <Tiret/>}
      {t ? null : <span className="oc-sr">{nomCourt(offre)} : {etiquette}</span>}
    </span>
  );
}

function Ligne({ ligne, etat }) {
  const [ouverte, setOuverte] = React.useState(false);
  const id = React.useId();
  return (
    <div role="row" className="oc-ligne" data-ligne-offre={ligne.id} data-ouverte={ouverte ? '' : undefined}>
      <span role="rowheader" className="oc-lib">
        <button type="button" className="oc-lib-b" aria-expanded={ouverte} aria-controls={id} onClick={() => setOuverte((o) => !o)}>
          <span className="oc-lib-t">{tr('od.l.' + ligne.id)}{ligne.noms ? <small className="oc-noms" data-noms-bots="">{BOTS_PROUVES.join(', ')} · {tr('od.botsEssai', { noms: ligne.noms.filter((n) => !BOTS_PROUVES.includes(n)).join(', ') })}</small> : null}</span>
          <Chevron/>
        </button>
        <span id={id} className="oc-detail" hidden={!ouverte}>{tr('od.d.' + ligne.id)}</span>
      </span>
      {OFFRES_VENDUES.map((o) => <Case key={o} ligne={ligne} offre={o} etat={etat}/>)}
    </div>
  );
}

// `bientot(cle)` : l'appelant qui a la réponse du serveur la donne (Paramètres) ; sinon la règle publique.
// `onChoisir(cle)` : l'en-tête d'une offre devient un bouton (Paramètres : amener sa carte) ; absent ⇒ texte.
export default function ComparatifOffres({ bientot = null, onChoisir = null, titre = true, attrs = null, theme = null }) {
  const etat = useEtatOffres(), mention = etat.mention;
  const estBientot = (c) => (typeof bientot === 'function' ? !!bientot(c) : c === 'illimite' && !illimiteOuvertAuxClients());
  const tete = (c) => {
    const reco = c === OFFRE_RECOMMANDEE_CMP; const bt = estBientot(c);
    const dedans = (<>
      {reco ? <span className="oc-reco" data-plus-choisi="">{tr('co.mention.' + mention)}</span> : bt ? <span className="oc-bientot" data-oc-bientot="">{tr('od.bientot')}</span> : <span className="oc-reco oc-reco-vide" aria-hidden="true"/>}
      <b className="oc-nom">{nomCourt(c)}</b>
      <span className="oc-prix" data-oc-prix={PRIX_OFFRES[c]}><b>{montant(PRIX_OFFRES[c])}</b>{c === 'gratuit' ? null : <small>{tr('od.parMois')}</small>}</span>
    </>);
    return (
      <span key={c} role="columnheader" className="oc-col" data-oc-offre={c} data-reco={reco ? '' : undefined} data-bientot={bt ? '' : undefined}>
        {typeof onChoisir === 'function' ? <button type="button" className="oc-col-b" onClick={() => onChoisir(c)} aria-label={tr('od.voirOffre', { nom: tr('offres.nom.' + c) })}>{dedans}</button> : dedans}
      </span>
    );
  };
  return (
    <section className="od oc" data-od-theme={theme || undefined} data-comparatif-offres="" aria-label={tr('od.titre')} {...(attrs || {})}>
      {titre ? <div className="oc-intro"><h2 className="od-titre oc-titre">{tr('od.titre')}</h2><p className="oc-sous">{tr('od.sous')}</p></div> : null}
      <div className="oc-table" role="table" aria-label={tr('od.titre')}>
        <div className="oc-entete" role="rowgroup">
          <div role="row" className="oc-entete-r">
            <span role="columnheader" className="oc-coin"><span className="oc-legende">{tr('od.legende')} <MentionTva/></span></span>
            {OFFRES_VENDUES.map(tete)}
          </div>
        </div>
        {GROUPES_OFFRES.map((g) => (
          <div key={g} role="rowgroup" className="oc-groupe" data-groupe-offre={g}>
            <div role="row" className="oc-g"><span role="rowheader" className="oc-g-t" aria-level={3}>{tr('od.g.' + g)}</span></div>
            {lignesDuGroupe(g).map((l) => <Ligne key={l.id} ligne={l} etat={etat}/>)}
          </div>
        ))}
      </div>
      <p className="oc-note" data-oc-note="">{tr('co.note.ordi')} {tr('co.note.limites')}</p>
    </section>
  );
}
