// ════════════════════════════════════════════════════════════════════════════
// L'ONGLET eBAY (9 déc., lot espace-ebay). Julien veut un onglet eBay dédié : TOUT eBay au même endroit, joignable par la
// barre du bas (l'entrée `ebay`, posée par la barre personnalisable) et depuis Annonces (« ⋯ › Avancé › Espace eBay »).
//
// Cet écran ne refait AUCUNE règle et n'appelle eBay pour rien : il RANGE ce qui existe.
//   · le TABLEAU DU JOUR (src/ebay/EspaceEbay.jsx `TableauEbay`, mode `espace`) : à expédier · offres · messages ·
//     observateurs, « À faire », puis la liste des rubriques ;
//   · chaque RUBRIQUE est l'écran eBay de l'app (`rendre(sec)` = `rendreEbay` d'App.jsx, le même composant, le même
//     sélecteur de compte) : Annonces (prix, observateurs, seuil d'offre, remise en vente), Offres (accepter / contre-offre /
//     refuser à SA main, confirmées, prix mini et achat à côté), Commandes (l'étiquette PRÉPAYÉE d'eBay, §2.8), Argent
//     (reçu = totalDueSeller − totalMarketplaceFee, `montantRecuEbay`), Acheteurs (fiche CRM par identifiant, exclusions),
//     Retours et litiges, Automatismes (le composant de Paramètres, éteints par défaut).
// Les rubriques : src/ebay/espace.js (`RUBRIQUES`). La rubrique ouverte est la sous-section de l'app (`espace:{cle}`) : un lien
// ou un écran eBay qui demande « offres » ouvre la rubrique Offres ici (`subDeSection`), jamais un autre onglet.
// Trois états : `relie` undefined (comptes en lecture) · null (registre illisible : dit, jamais « pas relié ») · false (aucun
// compte eBay relié : le geste pour le relier) · true.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee, Glyphe, Bouton, Attente } from '../natif/index.js';
import { RUBRIQUES, rubriqueDe, subDeSection } from '../ebay/espace.js';
import '../ebay/espace-ebay.css';   // (src/CLAUDE.md) la feuille de l'espace eBay, étendue

// Les sections qui portent déjà leur tête (logo, titre, une ligne : `TeteSite` d'App.jsx) : le titre n'est pas redit.
const AVEC_TETE = new Set(['tableau', 'agent', 'offres', 'argent', 'sante', 'trafic', 'promo', 'messages', 'auto', 'clients']);

function Rubriques({ onOuvrir }) {
  const rangee = (r) => (
    <Rangee key={r.cle} icone={<Glyphe nom={r.icone} taille={22}/>} titre={tr('ebe.r.' + r.cle)} sousTitre={tr('ebe.r.' + r.cle + '.sous')}
      fin="chevron" onClick={() => onOuvrir(r.cle)} attrs={{ 'data-ebe-rubrique': r.cle }}/>
  );
  return (
    <>
      <Groupe titre={tr('ebe.rubriques')} attrs={{ 'data-ebe-rubriques': 'principales' }}>{RUBRIQUES.filter((r) => !r.plus).map(rangee)}</Groupe>
      <Groupe titre={tr('ebe.plus')} attrs={{ 'data-ebe-rubriques': 'plus' }}>{RUBRIQUES.filter((r) => r.plus).map(rangee)}</Groupe>
    </>
  );
}

// `sub` : la sous-section rangée par l'app ; `onSub(sub|null)` la pose. `rendre(sec, { aller, espace })` : la section eBay de
// l'app (elle ajoute au tableau la lecture des observateurs, src/ebay/espace.js `observateursDe`).
export default function EspaceEbay({ sub = null, onSub, rendre, relie, onRelier = null, baseKO = false }) {
  const rub = rubriqueDe(sub);
  const ouvrir = React.useCallback((cle) => { if (onSub) onSub(cle ? 'espace:' + cle : null); }, [onSub]);
  // Un écran eBay qui mène à une section (« Tout voir », « Offres ») : la rubrique de l'onglet ; une section qu'il n'a pas
  // (« compte ») suit le chemin d'avant (`autre`).
  const aller = React.useCallback((sec, autre) => { const s = subDeSection(sec); if (s) { if (onSub) onSub(s); } else if (typeof autre === 'function') autre(sec); }, [onSub]);
  const rubriques = React.useMemo(() => <Rubriques onOuvrir={ouvrir}/>, [ouvrir]);
  const espace = React.useMemo(() => ({ rubriques }), [rubriques]);
  React.useEffect(() => { if (rub) { try { window.scrollTo({ top: 0 }); } catch (_) {} } }, [rub && rub.cle]);   // eslint-disable-line react-hooks/exhaustive-deps

  let corps;
  if (baseKO || relie === null) corps = <Groupe attrs={{ 'data-ebe-etat': baseKO ? 'base-ko' : 'comptes-pas-su' }}><Rangee titre={tr(baseKO ? 'ebe.panne' : 'ebe.comptesPasSu')} sousTitre={tr('ebe.panne.sous')}/></Groupe>;
  else if (relie === undefined) corps = <div data-ebe-etat="en-cours"><Attente forme="rangees" n={4} titre/></div>;
  else if (!relie) corps = (
    <Groupe attrs={{ 'data-ebe-etat': 'pas-relie' }}>
      <Rangee icone={<Glyphe nom="link" taille={22}/>} titre={tr('ebe.relier')} sousTitre={tr('ebe.relier.sous')} fin="chevron" onClick={onRelier || undefined} attrs={{ 'data-ebe-relier': '' }}/>
    </Groupe>
  );
  else if (!rub) corps = rendre ? rendre('tableau', { aller, espace }) : null;
  else corps = (
    <>
      <div className="vrm-ebe-tete">
        <Bouton variante="texte" onClick={() => ouvrir(null)} attrs={{ 'data-ebe-retour': '', 'aria-label': tr('ebe.retourVers') }}>{'‹ ' + tr('ebe.titre')}</Bouton>
        {AVEC_TETE.has(rub.sec) ? null : <h2 className="vrm-ebe-titre">{tr('ebe.r.' + rub.cle)}</h2>}
      </div>
      {rendre ? rendre(rub.sec, { aller }) : null}
    </>
  );
  return <div className="vrm-ebe" data-espace-ebay={rub ? rub.cle : 'jour'} data-ebe-relie={relie === undefined ? 'en-cours' : relie === null ? 'pas-su' : relie ? '1' : '0'}>{corps}</div>;
}
