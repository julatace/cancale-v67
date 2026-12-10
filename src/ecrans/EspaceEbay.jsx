// ════════════════════════════════════════════════════════════════════════════
// L'ONGLET eBAY (9 déc., lot espace-ebay). Julien veut un onglet eBay dédié : TOUT eBay au même endroit, joignable par la
// barre du bas (l'entrée `ebay`, posée par la barre personnalisable) et depuis Annonces (« ⋯ › Avancé › Espace eBay »).
// (9 déc., soir — Julien : « assez brouillon », « exactement comme le Stock ») DESSIN v4 (src/natif/v4.jsx, v3.jsx) : le grand
// titre « eBay » de la coque, QUATRE cases (à expédier · offres · messages · observateurs, chacune ouvre sa page), UNE liste
// (icône + un mot + ›) — aucun logo, aucune phrase, aucun sous-titre.
//
// Cet écran ne refait AUCUNE règle et n'appelle eBay pour rien : il RANGE ce qui existe.
//   · les CASES : src/ebay/EspaceEbay.jsx `TableauEbay` (mode `espace`), mêmes chiffres que la bande du Tableau ;
//   · chaque RUBRIQUE est l'écran eBay de l'app (`rendre(sec)` = `rendreEbay` d'App.jsx, le même composant, le même
//     sélecteur de compte) : Annonces, Offres (accepter / contre-offre / refuser à SA main, confirmées, prix mini et achat à
//     côté), Commandes (l'étiquette PRÉPAYÉE d'eBay, §2.8), Argent (reçu = totalDueSeller − totalMarketplaceFee,
//     `montantRecuEbay`), Acheteurs, Retours (et litiges), Automatismes (le composant de Paramètres, éteints par défaut).
// Les rubriques : src/ebay/espace.js (`RUBRIQUES`). La rubrique ouverte est la sous-section de l'app (`espace:{cle}`) : un lien
// ou un écran eBay qui demande « offres » ouvre la rubrique Offres ici (`subDeSection`), jamais un autre onglet.
// Trois états : `relie` undefined (comptes en lecture) · null (registre illisible : dit, jamais « pas relié ») · false (aucun
// compte eBay relié : le geste pour le relier) · true.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { Glyphe, Attente } from '../natif/index.js';
import { IconeV3, ListeGroupee, LigneListe, EnteteListe, BoutonTexteV3 } from '../natif/v3.jsx';
import '../natif/v4.css';
import { RUBRIQUES, rubriqueDe, subDeSection } from '../ebay/espace.js';
import '../ebay/espace-ebay.css';   // (src/CLAUDE.md) la feuille de l'espace eBay, étendue

const icone = (r) => (r.v3 ? <IconeV3 nom={r.v3}/> : <Glyphe nom={r.icone} taille={15}/>);

function Rubriques({ onOuvrir }) {
  return (
    <ListeGroupee attrs={{ 'data-ebe-rubriques': 'principales' }}>
      {RUBRIQUES.filter((r) => r.liste).map((r) => (
        <LigneListe key={r.cle} icone={icone(r)} titre={tr('ebe.r.' + r.cle)} fin="chevron" onClick={() => onOuvrir(r.cle)} attrsCorps={{ 'data-ebe-rubrique': r.cle }}/>
      ))}
    </ListeGroupee>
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
  if (baseKO || relie === null) corps = (
    <ListeGroupee attrs={{ 'data-ebe-etat': baseKO ? 'base-ko' : 'comptes-pas-su' }}>
      <LigneListe titre={tr(baseKO ? 'ebe.panne' : 'ebe.comptesPasSu')} valeur="—"/>
    </ListeGroupee>
  );
  else if (relie === undefined) corps = <div data-ebe-etat="en-cours"><Attente forme="rangees" n={4} titre/></div>;
  else if (!relie) corps = (
    <ListeGroupee attrs={{ 'data-ebe-etat': 'pas-relie' }}>
      <LigneListe icone={<IconeV3 nom="lien"/>} titre={tr('ebe.relier')} fin="chevron" onClick={onRelier || undefined} attrsCorps={{ 'data-ebe-relier': '' }}/>
    </ListeGroupee>
  );
  else if (!rub) corps = rendre ? rendre('tableau', { aller, espace }) : null;
  else corps = (
    <>
      <div className="vrm-ebe-tete">
        <BoutonTexteV3 className="n-v3-lien" onClick={() => ouvrir(null)} attrs={{ 'data-ebe-retour': '', 'aria-label': tr('ebe.retourVers') }}>{'‹ ' + tr('ebe.titre')}</BoutonTexteV3>
        <EnteteListe fort titre={tr('ebe.r.' + rub.cle)}/>
      </div>
      {rendre ? rendre(rub.sec, { aller }) : null}
    </>
  );
  return <div className={rub ? "vrm-ebe" : "vrm-ebe n-v4-col"} data-espace-ebay={rub ? rub.cle : 'jour'} data-ebe-relie={relie === undefined ? 'en-cours' : relie === null ? 'pas-su' : relie ? '1' : '0'}>{corps}</div>;
}
