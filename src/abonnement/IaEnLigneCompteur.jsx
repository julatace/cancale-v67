// ════════════════════════════════════════════════════════════════════════════
//  L'IA EN LIGNE DU MOIS — Paramètres → Compte et abonnement → Abonnement (22 déc. 2026, lot ia-en-ligne)
// ════════════════════════════════════════════════════════════════════════════
//  Tout VRM : « Annonces 12/25 », « Réponses 40/500 ». Illimité (24,99 €) : le vrai plafond « 12/2 000 » (23 déc. : jamais « illimitée », il est plafonné) (le plafond de sécurité
//  reste caché, décision de Julien). Pas su ⇒ « — », jamais 0. Hors offre (Gratuit, Extension, essai) : une ligne.
//  Le propriétaire voit en plus la dépense du mois contre le plafond global, l'arrêt et les comptes en usage inhabituel
//  (le serveur ne les envoie qu'à lui). Tout vient de la route (api/ai.js?mode=en-ligne, action « etat ») : aucune
//  règle ici, aucune clé.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { GroupeIos, RangeeIos } from '../composants/Ios.jsx';
import { tr, monnaie } from '../i18n/index.js';
import { etatEnLigne } from '../iaEnLigne.js';
import { iaAuBout, LimiteIa } from './IaHorsOffre.jsx';   // (26 déc.) à la limite : l'offre au-dessus
import { iaOuverte } from './porteIa.js';   // (23 déc., parcours 9,99 €) la porte unique de l'IA (iaPermise)

const euros = (micro) => (Number.isFinite(micro) ? monnaie(micro / 1e6) : '—');
const fraction = (c) => (c && Number.isFinite(c.utilise) && Number.isFinite(c.total) ? `${Math.min(c.utilise, c.total)}/${c.total}` : '—');

export function IaEnLigneCompteur({ entetes }) {
  const [etat, setEtat] = React.useState(undefined);
  React.useEffect(() => {
    let vivant = true;
    etatEnLigne({ entetes }).then((j) => { if (vivant) setEtat(j); });
    return () => { vivant = false; };
  }, [entetes]);
  const adm = etat && etat.administration;
  // (23 déc., parcours 9,99 €) « L'IA de Chrome reste gratuite et sans limite » était dit à TOUS — faux à 9,99 € et au Gratuit
  // (aucune IA, ni celle de Chrome : `iaPermise`). Offre sans IA ⇒ « Ton offre n'a aucune IA, ni celle de Chrome ».
  const chromeOuverte = iaOuverte();
  // (29 déc., revue compte) Pendant la lecture, la place est GARDÉE (le titre et « — ») : rien ne saute sous le doigt à l'arrivée.
  if (etat === undefined) return <GroupeIos titre={tr('iaEnLigne.titre')} pied={tr(chromeOuverte ? 'iaEnLigne.chrome' : 'iaEnLigne.sansIa')} data-ia-en-ligne="lecture"><RangeeIos titre={tr('iaEnLigne.annonces')} valeur="—"/></GroupeIos>;
  return (
    <>
      <GroupeIos titre={tr('iaEnLigne.titre')} pied={tr(chromeOuverte ? 'iaEnLigne.chrome' : etat && etat.offertes ? 'iaEnLigne.offertesPied' : 'iaEnLigne.sansIa')} data-ia-chrome={chromeOuverte ? 'ouverte' : 'fermee'} data-ia-en-ligne={etat == null ? 'pas-su' : (etat.actif ? (etat.illimite ? 'illimite' : 'compte') : 'hors-offre')}>
        {etat == null ? <RangeeIos titre={tr('iaEnLigne.titre')} valeur="—"/> : null}
        {etat && !etat.branche && etat.actif ? <RangeeIos titre={tr('iaEnLigne.pasBranche')}/> : null}
        {/* (24 déc.) 9,99 € : les 10 annonces offertes passent AUSSI par l'IA de Chrome (même compteur) : le compteur se montre même si l'IA en ligne est fermée */}
        {etat && !etat.actif && !etat.offertes ? <RangeeIos titre={tr('iaEnLigne.horsOffre')}/> : null}
        {etat && etat.actif && etat.illimite ? <RangeeIos titre={tr('iaEnLigne.illimite', { a: (etat.annonces && etat.annonces.total) || '—', r: (etat.reponses && etat.reponses.total) || '—' })} data-ia-illimite=""/> : null}
        {etat && !etat.illimite && etat.offertes ? (
          <RangeeIos titre={tr('iaEnLigne.offertes', { n: etat.annonces && Number.isFinite(etat.annonces.total) && Number.isFinite(etat.annonces.utilise) ? Math.max(0, etat.annonces.total - etat.annonces.utilise) : '—' })}
            valeur={fraction(etat.annonces)} data-ia-offertes={etat.annonces ? etat.annonces.utilise : undefined}/>) : null}
        {etat && etat.actif && !etat.illimite && !etat.offertes ? (<>
          <RangeeIos titre={tr('iaEnLigne.annonces')} valeur={fraction(etat.annonces)} data-ia-annonces={etat.annonces ? etat.annonces.utilise : undefined}/>
          <RangeeIos titre={tr('iaEnLigne.reponses')} valeur={fraction(etat.reponses)} data-ia-reponses={etat.reponses ? etat.reponses.utilise : undefined}/>
        </>) : null}
      </GroupeIos>
      {iaAuBout(etat) ? <LimiteIa quoi={iaAuBout(etat)} total={(etat[iaAuBout(etat)] || {}).total}/> : null}
      {adm ? (
        <GroupeIos titre={tr('iaEnLigne.admin.titre')} data-ia-admin={adm.arrete ? 'arrete' : 'ok'}>
          <RangeeIos titre={tr('iaEnLigne.admin.depense', { d: euros(adm.depenseMicro), p: euros(adm.plafondMicro) })}/>
          {adm.arrete ? <RangeeIos titre={tr('iaEnLigne.admin.arrete')} data-ia-arrete=""/> : null}
          {Number.isFinite(adm.comptesUsageInhabituel) && adm.comptesUsageInhabituel > 0
            ? <RangeeIos titre={tr('iaEnLigne.admin.inhabituel', { n: adm.comptesUsageInhabituel })} data-ia-inhabituel={adm.comptesUsageInhabituel}/> : null}
        </GroupeIos>
      ) : null}
    </>
  );
}
