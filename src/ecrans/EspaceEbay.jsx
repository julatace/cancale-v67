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
import { Glyphe, Attente, Capsule } from '../natif/index.js';
import { IconeV3, ListeGroupee, LigneListe, EnteteListe, BoutonTexteV3, RangeePilules, Pilule } from '../natif/v3.jsx';
import { Lab } from '../natif/v4.jsx';
import '../natif/v4.css';
import { RUBRIQUES, rubriqueDe, subDeSection } from '../ebay/espace.js';
// (9 déc., lot ebay-accompagnement) le mode simple / expert, les bulles de la première fois, l'assistant « premier article »
import { CLE_ACCOMPAGNEMENT, SUB_PUBLIER, reglagesLus, rubriquesVisibles, aideAMontrer, marquerVue, revoirAide, avecMode } from '../ebay/accompagnement.js';
import { BullesAide, AssistantPremierArticle } from '../ebay/Accompagnement.jsx';
import '../ebay/espace-ebay.css';   // (src/CLAUDE.md) la feuille de l'espace eBay, étendue

const icone = (r) => (r.v3 ? <IconeV3 nom={r.v3}/> : <Glyphe nom={r.icone} taille={15}/>);

// (9 déc., lot ebay-accompagnement) `mode` : 'simple' (défaut : à expédier, offres, messages, argent, et « Publier un article »
// en tête) ou 'expert' (la liste v4 de l'onglet : Annonces, Commandes, Argent, Acheteurs, Retours, Automatismes — offres et
// messages sont des cases, santé, trafic et promotion des liens des écrans eBay). En bas, le réglage du mode et « Revoir l'aide ».
function Rubriques({ onOuvrir, mode = 'simple', onMode = null, onPublier = null, onRevoir = null, sauf = null }) {
  const ligne = (r) => (
    <LigneListe key={r.cle} icone={icone(r)} titre={tr('ebe.r.' + r.cle)} fin="chevron" onClick={() => onOuvrir(r.cle)} attrsCorps={{ 'data-ebe-rubrique': r.cle }}/>
  );
  const vues = rubriquesVisibles(RUBRIQUES, mode).filter((r) => !sauf || !sauf.includes(r.cle));
  return (
    <>
      {onPublier ? <ListeGroupee attrs={{ 'data-ebe-rubriques': 'publier' }}>
        <LigneListe icone={<Glyphe nom="plus" taille={15}/>} titre={tr('eba.entree')} fin="chevron" onClick={onPublier} attrsCorps={{ 'data-ebe-publier': '' }}/>
      </ListeGroupee> : null}
      {vues.length ? <ListeGroupee attrs={{ 'data-ebe-rubriques': 'principales', 'data-ebe-mode-vu': mode }}>{vues.filter((r) => mode !== 'expert' || r.liste || sauf).map(ligne)}</ListeGroupee> : null}
      {onMode ? <ListeGroupee titre={tr('eba.affichage')} attrs={{ 'data-ebe-rubriques': 'reglages' }}>
        <div className="eba-mode" data-ebe-mode={mode}>
          <Capsule libelle={tr('eba.mode')} valeur={mode} onChange={onMode} options={[{ cle: 'simple', libelle: tr('eba.mode.simple'), attrs: { 'data-ebe-mode-choix': 'simple' } }, { cle: 'expert', libelle: tr('eba.mode.expert'), attrs: { 'data-ebe-mode-choix': 'expert' } }]}/>
        </div>
        {onRevoir ? <LigneListe icone={<Glyphe nom="help" taille={15}/>} titre={tr('eba.revoir')} fin="chevron" onClick={onRevoir} attrsCorps={{ 'data-ebe-revoir': '' }}/> : null}
      </ListeGroupee> : null}
    </>
  );
}

// ⚠️ (10 déc., Julien : « un onglet eBay dédié », « VRM eBay parfaitement autonome », « ventes annulées, en cours, litige, retour.
// Du coup, retour va avec litige ») L'ACCUEIL DE L'ONGLET : les quatre cases (En ligne · À envoyer · Offres et messages · Versé ce
// mois), puis QUATRE PARTIES (Annonces · Ventes · Messages · Chiffres) et, dans chacune, ses pilules :
//   Annonces : En ligne · Brouillons · Terminées (à recréer) — l'écran Annonces eBay de l'app, `partie` ;
//   Ventes   : En cours · Terminées · Annulées · Retours et litiges — src/ebay/ventesEtats.js, chaque commande dans UNE case ;
//   Messages : Offres · Messages ; Chiffres : Le mois (relevé, frais, reçu) · Par commande (reçu = totalDueSeller − totalMarketplaceFee).
// Le reste (Acheteurs, Automatismes, Santé, Trafic, Promotion, Publier, le mode) : sous « Plus ». Chaque choix est gardé pour la
// session (sessionStorage) et lu À LA PREMIÈRE IMAGE : rien ne saute après l'affichage.
export const PARTIES = Object.freeze(['annonces', 'ventes', 'echanges', 'chiffres']);
const SOUS = Object.freeze({ annonces: ['enligne', 'brouillons', 'terminees'], echanges: ['offres', 'messages'], chiffres: ['mois', 'commandes'] });
// Les rubriques que les parties portent déjà : pas redites sous « Plus ».
const DANS_PARTIES = Object.freeze(['annonces', 'commandes', 'offres', 'messages', 'argent', 'retours']);
function useChoixSession(cle, defaut, valides) {
  const lire = () => { try { const v = window.sessionStorage.getItem(cle); return v && valides.includes(v) ? v : defaut; } catch (_) { return defaut; } };
  const [v, setV] = React.useState(lire);
  const poser = React.useCallback((x) => { if (!valides.includes(x)) return; setV(x); try { window.sessionStorage.setItem(cle, x); } catch (_) {} }, [cle, valides]);
  return [v, poser];
}
// Une section de l'app demandée par un écran eBay (« Tout voir », « Offres ») ⇒ la partie et sa pilule, quand une partie la porte.
const PARTIE_DE_SECTION = Object.freeze({ annonces: ['annonces', 'enligne'], ventes: ['ventes', null], commandes: ['ventes', null], offres: ['echanges', 'offres'], messages: ['echanges', 'messages'], chiffres: ['chiffres', 'mois'], argent: ['chiffres', 'commandes'] });

// `sub` : la sous-section rangée par l'app ; `onSub(sub|null)` la pose. `rendre(sec, { aller, espace })` : la section eBay de
// l'app (elle ajoute au tableau la lecture des observateurs, src/ebay/espace.js `observateursDe`).
// (9 déc., lot ebay-accompagnement) `load` / `save` : SES réglages synchronisés (clé `vrm_ebay_accompagnement`, SYNC_KEYS d'App.jsx) ;
// `onCloudReady` : les bulles attendent le nuage (un autre appareil qui les a fermées ne les remontre pas) ; `publication` :
// { appel, comptes, compte, defauts, typeCompte, corpsCompte } pour l'assistant (la route eBay de l'app, jamais une autre).
export default function EspaceEbay({ sub = null, onSub, rendre, relie, onRelier = null, baseKO = false, load = null, save = null, onCloudReady = null, publication = null }) {
  const rub = rubriqueDe(sub);
  const publier = String(sub || '') === SUB_PUBLIER && !!publication;
  const [reglages, setReglages] = React.useState(() => { try { return reglagesLus(load ? load(CLE_ACCOMPAGNEMENT, {}) : {}); } catch (_) { return reglagesLus({}); } });
  const [pret, setPret] = React.useState(!onCloudReady);
  React.useEffect(() => {
    if (!onCloudReady) return undefined;
    return onCloudReady(() => { try { setReglages(reglagesLus(load ? load(CLE_ACCOMPAGNEMENT, {}) : {})); } catch (_) {} setPret(true); });
  }, [onCloudReady, load]);
  const ecrire = React.useCallback((v) => { const r = reglagesLus(v); setReglages(r); try { if (save) save(CLE_ACCOMPAGNEMENT, r); } catch (_) {} }, [save]);
  const mode = reglages.mode;
  const ouvrir = React.useCallback((cle) => { if (onSub) onSub(cle ? 'espace:' + cle : null); }, [onSub]);
  // Un écran eBay qui mène à une section (« Tout voir », « Offres ») : la rubrique de l'onglet ; une section qu'il n'a pas
  // (« compte ») suit le chemin d'avant (`autre`).
  const [partie, setPartie] = useChoixSession('vrm_ebe_partie', 'ventes', PARTIES);
  const [sousAnn, setSousAnn] = useChoixSession('vrm_ebe_annonces', 'enligne', SOUS.annonces);
  const [sousEch, setSousEch] = useChoixSession('vrm_ebe_echanges', 'offres', SOUS.echanges);
  const [sousCh, setSousCh] = useChoixSession('vrm_ebe_chiffres', 'mois', SOUS.chiffres);
  const posers = { annonces: setSousAnn, echanges: setSousEch, chiffres: setSousCh };
  const refParties = React.useRef(null);
  const montrerPartie = React.useCallback((p, sous) => {
    setPartie(p); if (sous && posers[p]) posers[p](sous);
    if (onSub && sub) onSub(null);
    try { const el = refParties.current; if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' }); } catch (_) {}
  }, [setPartie, onSub, sub]);   // eslint-disable-line react-hooks/exhaustive-deps
  const aller = React.useCallback((sec, autre) => {
    const pd = PARTIE_DE_SECTION[String(sec || '')];
    if (pd) { montrerPartie(pd[0], pd[1]); return; }
    const s = subDeSection(sec); if (s) { if (onSub) onSub(s); } else if (typeof autre === 'function') autre(sec);
  }, [onSub, montrerPartie]);
  const onPublier = React.useMemo(() => (publication && onSub ? () => onSub(SUB_PUBLIER) : null), [publication, onSub]);
  const onMode = React.useCallback((m) => ecrire(avecMode(reglages, m)), [ecrire, reglages]);
  const onRevoir = React.useCallback(() => { ecrire(revoirAide(reglages)); if (onSub) onSub(null); try { window.scrollTo({ top: 0 }); } catch (_) {} }, [ecrire, reglages, onSub]);
  const rubriques = React.useMemo(() => <Rubriques onOuvrir={ouvrir} mode={mode} onMode={save ? onMode : null} onPublier={onPublier} onRevoir={save ? onRevoir : null} sauf={DANS_PARTIES}/>, [ouvrir, mode, onMode, onPublier, onRevoir, save]);
  // Les cases ouvrent LEUR partie (pas une autre page) ; la liste « Plus » vient après les parties.
  const espace = React.useMemo(() => ({ rubriques: null, mode, onCase: (k) => montrerPartie(k) }), [mode, montrerPartie]);
  React.useEffect(() => { if (rub || publier) { try { window.scrollTo({ top: 0 }); } catch (_) {} } }, [rub && rub.cle, publier]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Les bulles de CET écran (la première fois seulement), posées une fois l'écran dessiné (leurs cibles existent alors).
  const ecran = publier ? 'publier' : rub ? rub.cle : 'jour';
  const aides = relie === true && !baseKO ? aideAMontrer(reglages, ecran, pret) : [];
  const [bullesPretes, setBullesPretes] = React.useState(false);
  React.useEffect(() => { setBullesPretes(false); if (!aides.length) return undefined; const t = setTimeout(() => setBullesPretes(true), 900); return () => clearTimeout(t); }, [ecran, aides.length]);   // eslint-disable-line react-hooks/exhaustive-deps
  const bulles = aides.length && bullesPretes ? <BullesAide key={ecran} aides={aides} onFini={() => ecrire(marquerVue(reglages, ecran))}/> : null;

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
  else if (publier) corps = (
    <>
      <div className="vrm-ebe-tete">
        <BoutonTexteV3 className="n-v3-lien" onClick={() => ouvrir(null)} attrs={{ 'data-ebe-retour': '', 'aria-label': tr('ebe.retourVers') }}>{'‹ ' + tr('ebe.titre')}</BoutonTexteV3>
        <EnteteListe fort titre={tr('eba.titre')}/>
      </div>
      <AssistantPremierArticle {...publication} onAnnonces={() => ouvrir('annonces')}/>
    </>
  );
  else if (!rub) {
    const pil = (cle, valeur, poser, cles, attr) => (
      <RangeePilules defile libelle={tr('ebe.' + cle + '.libelle')} attrs={{ [attr]: valeur }}>
        {cles.map((k) => <Pilule key={k} actif={k === valeur} onClick={() => poser(k)} attrs={{ [attr + '-choix']: k }}>{tr('ebe.' + cle + '.' + k)}</Pilule>)}
      </RangeePilules>
    );
    const o = { aller, sansSelecteur: true };
    const contenu = !rendre ? null
      : partie === 'annonces' ? <>{pil('a', sousAnn, setSousAnn, SOUS.annonces, 'data-ebe-annonces')}{rendre('annonces', { ...o, partie: sousAnn })}</>
      : partie === 'ventes' ? rendre('ventes', { ...o, parEtat: true, retours: rendre('retours', o) })
      : partie === 'echanges' ? <>{pil('m', sousEch, setSousEch, SOUS.echanges, 'data-ebe-echanges')}{rendre(sousEch, o)}</>
      : <>{pil('c', sousCh, setSousCh, SOUS.chiffres, 'data-ebe-chiffres')}{rendre(sousCh === 'mois' ? 'chiffres' : 'argent', o)}</>;
    corps = (
      <>
        {rendre ? rendre('tableau', { aller, espace }) : null}
        <div ref={refParties} className="vrm-ebe-parties" data-ebe-parties={partie}>
          <Capsule libelle={tr('ebe.s.libelle')} valeur={partie} onChange={(k) => montrerPartie(k)}
            options={PARTIES.map((k) => ({ cle: k, libelle: tr('ebe.s.' + k), attrs: { 'data-ebe-partie-choix': k } }))}/>
        </div>
        <div className="vrm-ebe-partie" data-ebe-partie={partie} data-ebe-corps={partie}>{contenu}</div>
        <div className="vrm-ebe-plus" data-ebt-rubriques=""><Lab>{tr('ebe.plus')}</Lab>{rubriques}</div>
      </>
    );
  }
  else corps = (
    <>
      <div className="vrm-ebe-tete">
        <BoutonTexteV3 className="n-v3-lien" onClick={() => ouvrir(null)} attrs={{ 'data-ebe-retour': '', 'aria-label': tr('ebe.retourVers') }}>{'‹ ' + tr('ebe.titre')}</BoutonTexteV3>
        <EnteteListe fort titre={tr('ebe.r.' + rub.cle)}/>
      </div>
      <div data-ebe-corps={rub.cle}>{rendre ? rendre(rub.sec, { aller }) : null}</div>
    </>
  );
  return <div className={rub || publier ? "vrm-ebe" : "vrm-ebe n-v4-col"} data-espace-ebay={publier ? 'publier' : rub ? rub.cle : 'jour'} data-ebe-mode-actif={mode} data-ebe-relie={relie === undefined ? 'en-cours' : relie === null ? 'pas-su' : relie ? '1' : '0'}>{corps}{bulles}</div>;
}
