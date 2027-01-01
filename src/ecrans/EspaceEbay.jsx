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
import { tr, monnaie, nombre } from '../i18n/index.js';
import { Glyphe, Attente, Capsule, Feuille, Bouton } from '../natif/index.js';
import { pointsReussir, progresReussir } from '../ebay/reussir.js';   // (10 déc.) « Pour bien réussir »
import ConseilEbay from '../ebay/ConseilEbay.jsx';   // (11 déc.) publie les conseils eBay pour le moteur (règles : src/ebay/conseils.js)
import { PlaceRobot } from '../robot/ici.jsx';   // (11 déc. soir) la ligne du robot sous le titre
import { IconeV3, ListeGroupee, LigneListe, EnteteListe, BoutonTexteV3, RangeePilules, Pilule } from '../natif/v3.jsx';
import { Lab, PhotosQuatre, VignetteVenteV4 } from '../natif/v4.jsx';
import { CaseInventaire } from '../natif/Jeu.jsx';
import { LogoSite } from '../natif/LogoSite.jsx';
import { photoCommande } from '../photosArticles.js';
import './espace-site.css';   // (20 déc.) la grille carrée des autres sites (§2.11 : chaque site, les mêmes gestes, le même dessin)
import { Pourquoi } from '../natif/Actions.jsx';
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
  // ⚠️ (29 déc., revue) `sauf` = la feuille « Tous les outils eBay » : TOUS les outils hors des quatre parties, quel que soit le mode.
  // Avant, le mode simple (le défaut) ne gardait que Commandes · Offres · Messages · Argent — tous dans les parties : feuille vide.
  const vues = (sauf ? RUBRIQUES.slice() : rubriquesVisibles(RUBRIQUES, mode)).filter((r) => !sauf || !sauf.includes(r.cle));
  return (
    <>
      {onPublier ? <ListeGroupee attrs={{ 'data-ebe-rubriques': 'publier' }}>
        <LigneListe icone={<Glyphe nom="plus" taille={15}/>} titre={tr('ebe.accueil.pasapas')} fin="chevron" onClick={onPublier} attrsCorps={{ 'data-ebe-publier': '' }}/>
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
// ⚠️ (10 déc., Julien : « montre-moi aussi l'onglet eBay. Il doit être totalement incroyable. Avec tout pour bien réussir dedans. »)
// « POUR BIEN RÉUSSIR » : huit points lus dans SES données eBay (src/ebay/reussir.js), chacun avec SON geste ; un point pas su dit
// « — » et sa raison. L'ordre ne change jamais (rien ne bouge au chargement) ; tout fait ⇒ UNE rangée « Tout est prêt », dépliable.
// Puis « Pour aller plus loin » : la santé de chaque annonce (Analyse) et ce qui part vite (Chiffres).
const GESTE_REUSSIR = { compte: 'relier', politiques: 'relier', annonce: 'publier', conformes: 'sante', envois: 'ventes', offres: 'offres', messages: 'messages', niveau: 'analyse' };
function Anneau({ faits, lus, encours }) {
  const r = 19, C = 2 * Math.PI * r, part = lus ? faits / lus : 0;
  return (
    <span className="ebr-anneau" aria-hidden="true">
      <svg width="48" height="48" viewBox="0 0 48 48"><circle cx="24" cy="24" r={r} className="ebr-anneau-fond"/>
        {encours ? null : <circle cx="24" cy="24" r={r} className="ebr-anneau-trait" strokeDasharray={`${(C * part).toFixed(2)} ${C.toFixed(2)}`} transform="rotate(-90 24 24)"/>}</svg>
      <b>{encours ? '' : faits}</b>
    </span>
  );
}
function Reussir({ points, onGeste }) {
  const pr = progresReussir(points);
  const [ouvert, setOuvert] = React.useState(false);
  const valeur = (x) => {
    if (x.etat === 'encours') return <span className="n-v4-os ebr-os" aria-hidden="true"/>;
    if (x.etat === 'passu') return '—';
    if (x.etat === 'fait') return x.cle === 'niveau' ? tr('ebr.niveau.' + x.niveau) : x.cle === 'annonce' ? tr('ebr.v.annonces', { n: x.n }) : tr('ebr.v.fait');
    if (x.cle === 'politiques') return tr('ebr.v.politiques.' + (x.manque[0] || 'retour'));
    if (x.cle === 'niveau') return tr('ebr.niveau.' + x.niveau);
    if (x.cle === 'annonce') return tr('ebr.v.aucune');
    return tr('ebr.v.' + x.cle, { n: x.n == null ? '—' : String(x.n) + (x.auMoins ? '+' : '') });
  };
  const icone = (x) => <span className={'ebr-etat is-' + x.etat} aria-hidden="true">{x.etat === 'fait' ? <IconeV3 nom="coche" taille={14}/> : null}</span>;
  const ligne = (x, attr) => {
    const geste = x.etat === 'afaire' && GESTE_REUSSIR[x.cle] ? () => onGeste(GESTE_REUSSIR[x.cle]) : null;
    const sous = x.etat === 'passu' ? tr('ebr.passu.' + (x.cle === 'niveau' && x.raison === 'pas-evalue' ? 'niveau' : 'lecture')) : null;
    return <LigneListe key={x.cle} icone={icone(x)} titre={tr('ebr.p.' + x.cle)} sous={sous} valeur={valeur(x)} fin={geste ? 'chevron' : null} onClick={geste}
      className={'ebr-ligne is-' + x.etat} attrsCorps={{ [attr]: x.cle, 'data-etat': x.etat, 'data-n': x.n != null ? x.n : undefined }}/>;
  };
  // (10 déc., Julien : « ça peut être encore plus visuel ») L'anneau de progression, puis les TROIS prochains gestes ; les huit points
  // et « Pour aller plus loin » se déplient (« Tout voir »).
  // (11 déc. soir, Julien : « trop de texte », « l'organisation ») Sous les cases, seulement les étapes de DÉPART (relier, politiques,
  // 1re annonce, annonces conformes) : envois, offres et messages sont déjà les cases et la ligne du robot — jamais redits ici.
  const suivants = points.filter((x) => x.etat === 'afaire' && DEPART_REUSSIR.includes(x.cle)).slice(0, 3);
  const sousTitre = pr.encours ? tr('ebr.lecture') : pr.passu.length ? tr('ebr.sousN', { faits: pr.faits, lus: pr.lus, passu: pr.passu.length }) : tr('ebr.sous', { faits: pr.faits, lus: pr.lus });
  return (
    <section className="ebr" data-ebe-reussir={pr.encours ? 'en-cours' : pr.complet ? 'complet' : 'lu'} data-faits={pr.faits} data-lus={pr.lus} data-passu={pr.passu.join(' ') || undefined}>
      <div className="ebr-tete">
        <Anneau faits={pr.faits} lus={pr.lus} encours={pr.encours}/>
        <span className="ebr-tete-textes"><b>{pr.complet ? tr('ebr.pret') : tr('ebr.titre')}</b><small>{sousTitre}</small></span>
        <button type="button" className="sb-lien ebr-tout" aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)} data-ebr-deplier="">{tr(ouvert ? 'ebr.moins' : 'ebr.toutVoir')}</button>
      </div>
      {!ouvert && suivants.length ? <ListeGroupee attrs={{ 'data-ebr-suivants': String(suivants.length) }}>{suivants.map((x) => ligne(x, 'data-ebr-suivant'))}</ListeGroupee> : null}
      <div hidden={!ouvert} data-ebr-tout="">
        <ListeGroupee attrs={{ 'data-ebr-points': '' }}>{points.map((x) => ligne(x, 'data-ebr-point'))}</ListeGroupee>
        <Lab>{tr('ebr.loin')}</Lab>
        <ListeGroupee attrs={{ 'data-ebr-loin': '' }}>
          <LigneListe icone={<IconeV3 nom="stats"/>} titre={tr('ebr.loin.sante')} fin="chevron" onClick={() => onGeste('analyse')} attrsCorps={{ 'data-ebr-loin': 'analyse' }}/>
        </ListeGroupee>
      </div>
    </section>
  );
}

// (20 déc., refonte) UNE CASE DE LA GRILLE — le dessin des cases des autres sites (src/ecrans/EspaceSite.jsx `CaseRubrique`, classes
// `vrm-esc-*`) : l'icône en haut, le gros chiffre, le libellé et son unité, une petite ligne utile. `n` : undefined on lit · null pas su
// (« — ») · un nombre · 'voir' (rien à compter : la case mène à sa partie) · 'etat' (un mot : les automatismes).
function SignalNeuf({ poser }) {
  React.useEffect(() => { poser(true); return () => poser(false); }, [poser]);
  return null;
}
function CaseEbay({ c, onClick }) {
  const etat = c.n === undefined ? 'lecture' : c.n === null ? 'passu' : c.n === 'voir' ? 'sans' : c.n === 'etat' ? 'mot' : 'lu';
  const texte = c.texte != null ? String(c.texte) : etat === 'lu' ? nombre(Number(c.n)) + (c.plus ? '+' : '') : etat === 'passu' ? '—' : '';
  const libelle = tr(c.libelle || 'ebe.g.' + c.cle);
  const unite = c.unite ? tr(c.unite, { n: Number.isFinite(Number(c.n)) ? Number(c.n) : 2 }) : '';
  const info = c.info || (etat === 'passu' ? tr('ebe.g.passu') : '');
  const lu = etat === 'lecture' ? tr('esc.lecture') : etat === 'passu' ? tr('esc.passu') : texte;
  return (
    <button type="button" className="vrm-esc-case vrm-ebe-case" onClick={onClick} aria-label={[libelle, lu, unite, info].filter(Boolean).join(', ')}
      data-ebe-partie-choix={c.partie ? c.partie[0] : undefined} data-ebe-case={c.cle} data-esc-etat={etat} data-esc-n={etat === 'lu' ? String(c.n) : ''}
      data-esc-action={c.action ? '' : undefined} data-ebe-auto-etat={c.etat || undefined} {...(c.attrs || {})}>
      <span className="vrm-esc-ic" aria-hidden="true"><IconeV3 nom={c.icone} taille={16}/></span>
      <span className={'vrm-esc-n' + (texte.length > 5 ? ' vrm-esc-n-long' : '')} data-esc-chiffre="" aria-hidden="true">
        {etat === 'lecture' ? <span className="vrm-esc-attente"/> : etat === 'sans' ? <span className="vrm-esc-voir">{tr('esc.voir')}</span>
          : etat === 'mot' ? <span className={'vrm-ebe-mot is-' + c.etat}>{c.etat === 'allumes' ? <i className="vrm-ebe-diode" aria-hidden="true"/> : null}{texte}</span> : texte}
      </span>
      <span className="vrm-esc-pied" aria-hidden="true">
        <span className="vrm-esc-libelle">{libelle}</span>
        <span className="vrm-esc-unite">{unite || '\u00a0'}</span>
        <span className="vrm-esc-info">{info || '\u00a0'}</span>
      </span>
    </button>
  );
}

// LES DERNIÈRES VENTES eBay (la bande des autres sites) : les commandes que l'app a DÉJÀ lues, celles qui sont des ventes (`garder` :
// payée, pas annulée — la règle de l'app), les plus récentes d'abord ; sous la photo, l'argent REÇU (`recuDe` = `montantRecuEbay` :
// totalDueSeller − totalMarketplaceFee, le port payé par l'acheteur n'y est pas, §2.8). Montant pas su ⇒ « — », jamais 0.
// La photo vient de la commande elle-même (`photoCommande`, par identité), sinon la silhouette.
export function dernieresVentesEbay(commandes, garder, recuDe, max = 4) {
  if (!Array.isArray(commandes) || typeof garder !== 'function') return [];
  const t = (o) => Date.parse((o && o.creationDate) || '') || 0;
  return commandes.filter((o) => o && o.orderId && garder(o)).sort((a, b) => t(b) - t(a)).slice(0, max).map((o) => {
    const l0 = (Array.isArray(o.lineItems) && o.lineItems[0]) || {};
    let r = null; try { r = typeof recuDe === 'function' ? recuDe(o) : null; } catch (_) { r = null; }
    return { cle: String(o.orderId), o, site: 'ebay', titre: l0.title || '', photo: photoCommande(o) || '', prix: r && Number.isFinite(r.eur) ? monnaie(r.eur, r.devise || 'EUR') : '—' };   // (29 déc., revue) dans la devise du compte
  });
}

// (23 déc., lot ebay-bases) Relier et les règles de vente sont les étapes 1 et 2 de « Bien démarrer » (src/ebay/Demarrage.jsx) : plus
// redites ici (les huit points dépliés les gardent).
const DEPART_REUSSIR = Object.freeze(['annonce', 'conformes']);
export const PARTIES = Object.freeze(['annonces', 'ventes', 'echanges', 'chiffres']);
// (11 déc. nuit, Julien : « l'onglet eBay est nul et incompréhensible ») L'ACCUEIL d'abord : en 3 secondes ce qui est en ligne, ce
// qu'il y a à faire, comment publier — les cases, UN bouton plein « Publier un article », puis des rangées (Annonces · Ventes ·
// Offres et messages · Chiffres · Réglages). Une partie touchée s'ouvre seule, avec « ‹ eBay » pour revenir.
const VUES = Object.freeze(['accueil'].concat(PARTIES));
const ICONE_PARTIE = Object.freeze({ annonces: 'etiquette', ventes: 'camion', echanges: 'message', chiffres: 'stats' });
const SOUS = Object.freeze({ annonces: ['enligne', 'brouillons', 'terminees'], echanges: ['offres', 'messages', 'interesses'], chiffres: ['mois', 'commandes'] });
// Les rubriques que les parties portent déjà : pas redites sous « Plus ».
// (12 déc.) Ce qu'eBay apporte ici, dit à un vendeur pas encore relié : les quatre parties de l'onglet, dans leur ordre.
const APPORTS = Object.freeze(['annonces', 'ventes', 'echanges', 'chiffres']);
const DANS_PARTIES = Object.freeze(['annonces', 'commandes', 'offres', 'messages', 'argent', 'retours']);
function useChoixSession(cle, defaut, valides) {
  const lire = () => { try { const v = window.sessionStorage.getItem(cle); return v && valides.includes(v) ? v : defaut; } catch (_) { return defaut; } };
  const [v, setV] = React.useState(lire);
  const poser = React.useCallback((x) => { if (!valides.includes(x)) return; setV(x); try { window.sessionStorage.setItem(cle, x); } catch (_) {} }, [cle, valides]);
  return [v, poser];
}
// Une section de l'app demandée par un écran eBay (« Tout voir », « Offres ») ⇒ la partie et sa pilule, quand une partie la porte.
const FILTRES_VENTES = Object.freeze(['envoyer', 'mois']);
const PARTIE_DE_SECTION = Object.freeze({ annonces: ['annonces', 'enligne'], ventes: ['ventes', null], commandes: ['ventes', null], offres: ['echanges', 'offres'], messages: ['echanges', 'messages'], interesses: ['echanges', 'interesses'],   /* (29 déc., revue) « Proposer aux observateurs » mène au geste voisin */
  chiffres: ['chiffres', 'mois'], argent: ['chiffres', 'commandes'] });

// `sub` : la sous-section rangée par l'app ; `onSub(sub|null)` la pose. `rendre(sec, { aller, espace })` : la section eBay de
// l'app (elle ajoute au tableau la lecture des observateurs, src/ebay/espace.js `observateursDe`).
// (9 déc., lot ebay-accompagnement) `load` / `save` : SES réglages synchronisés (clé `vrm_ebay_accompagnement`, SYNC_KEYS d'App.jsx) ;
// `onCloudReady` : les bulles attendent le nuage (un autre appareil qui les a fermées ne les remontre pas) ; `publication` :
// { appel, comptes, compte, defauts, typeCompte, corpsCompte } pour l'assistant (la route eBay de l'app, jamais une autre).
import IdentiteSite, { directionIdentite } from './IdentiteSite.jsx';
import { DemarrageEbay, FraicheurEbay, useEtatEbayDemarrage } from '../ebay/Demarrage.jsx';   // (23 déc., lot ebay-bases) 3 étapes, « eBay à jour »
import BandeEbay from '../ebay/BandeEbay.jsx';   // (24 déc., propositions 27 et 29) UNE bande de chiffres en haut de l'onglet

export default function EspaceEbay({ sub = null, onSub, rendre, relie, onRelier = null, baseKO = false, load = null, save = null, onCloudReady = null, publication = null, lirePolitiques = null, compteNom = '' }) {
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
  const [partie, setPartie] = useChoixSession('vrm_ebe_partie', 'accueil', VUES);
  const [sousAnn, setSousAnn] = useChoixSession('vrm_ebe_annonces', 'enligne', SOUS.annonces);
  const [sousEch, setSousEch] = useChoixSession('vrm_ebe_echanges', 'offres', SOUS.echanges);
  const [sousCh, setSousCh] = useChoixSession('vrm_ebe_chiffres', 'mois', SOUS.chiffres);
  const posers = { annonces: setSousAnn, echanges: setSousEch, chiffres: setSousCh };
  const refParties = React.useRef(null);
  // (11 déc. nuit) « Envoyer cette vente » ouvre CETTE vente dans Ventes (la commande, par SON n° et SON compte — une identité).
  const [venteCible, setVenteCible] = React.useState(null);
  // (29 déc., coutures — « chaque nombre égale sa liste ») « À envoyer » et « Ventes ce mois » ouvrent Ventes filtrée sur LEUR liste
  // (la même règle que le nombre : `colisEbay` · `ventesDuMoisEbayListe`), jamais la pilule retenue d'une autre visite.
  const [filtreVentes, setFiltreVentes] = React.useState(null);
  const montrerPartie = React.useCallback((p, sous) => {
    setVenteCible(null); setFiltreVentes(p === 'ventes' && FILTRES_VENTES.includes(sous) ? sous : null); setPartie(p); if (sous && posers[p]) posers[p](sous);
    if (onSub && sub) onSub(null);
    try { window.scrollTo({ top: 0 }); } catch (_) {}
  }, [setPartie, onSub, sub]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (24 déc., audit train 7 I1) UN seul retour : au téléphone, le rond « ‹ » de la coque ramène d'abord à l'accueil d'eBay
  // (une partie ou une rubrique ouverte), puis au Menu ; le lien « ‹ eBay » ne reste qu'à l'ordinateur (pas de rond là-bas).
  React.useEffect(() => {
    const f = (ev) => {
      // ⚠️ (29 déc., revue) « Publier pas à pas » ouvert : le rond ‹ le ferme (retour à l'accueil eBay), comme toute rubrique —
      // avant, le retour était laissé à la coque (Menu) et l'assistant se rouvrait au retour sur l'onglet.
      if (publier) { ev.preventDefault(); ouvrir(null); return; }
      if (sub && String(sub).startsWith('espace:')) { ev.preventDefault(); ouvrir(null); return; }
      if (partie && partie !== 'accueil') { ev.preventDefault(); montrerPartie('accueil'); }
    };
    window.addEventListener('vrm:v4-retour', f); return () => window.removeEventListener('vrm:v4-retour', f);
  }, [publier, sub, partie, ouvrir, montrerPartie]);
  const onPublier = React.useCallback(() => {
    montrerPartie('annonces', 'brouillons');
    let n = 0;
    // Le formulaire est replié derrière « Vendre sur eBay » (src/ecrans/Ebay.jsx `data-ebay-vendre`) : on le déplie, puis on y va.
    const viser = () => {
      // (1er janv. 2027) Au téléphone le formulaire est une page poussée (`data-ebay-vendre-page`), hors de la partie : il n'était pas
      // reconnu, et l'entrée était retouchée pendant 4 s — « Retour » rouvrait le formulaire.
      if (document.querySelector('[data-ebay-vendre-page] [data-publier-brouillon-id]')) return;
      const el = document.querySelector('[data-ebe-partie="annonces"] [data-publier-brouillon-id]');
      if (el) { try { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (_) {} return; }
      const entree = document.querySelector('[data-ebe-partie="annonces"] [data-ebay-vendre] button');
      if (entree) { try { entree.click(); } catch (_) {} }
      if (++n < 40) setTimeout(viser, 100);
    };
    setTimeout(viser, 0);
  }, [montrerPartie]);
  const ouvrirVente = React.useCallback((c) => {
    montrerPartie('ventes', c && c.orderId ? null : 'envoyer');
    // (29 déc., coutures) Le compte de la vente : `compte` sur un colis (`colisEbay`), `_compte` sur une commande lue (les dernières
    // ventes) — l'un ou l'autre, jamais « principal » deviné pour la vente d'un 2e compte (elle n'était pas trouvée).
    if (c && c.orderId) setVenteCible({ id: String(c.orderId), compte: String(c.compte || c._compte || 'principal'), section: 'ventes' });
  }, [montrerPartie]);
  const aller = React.useCallback((sec, autre) => {
    const pd = PARTIE_DE_SECTION[String(sec || '')];
    if (pd) { montrerPartie(pd[0], pd[1]); return; }
    const s = subDeSection(sec); if (s) { if (onSub) onSub(s); } else if (typeof autre === 'function') autre(sec);
  }, [onSub, montrerPartie]);
  // L'assistant pas à pas (feuille du « ⋯ ») ; « Publier un article » de l'accueil et le robot mènent au FORMULAIRE complet
  // (Annonces · Brouillons) et à SON récapitulatif avant « Publier » (lot ebay-publier, src/ebay/RecapPublierEbay.jsx) :
  // un seul parcours, la même vérification que partout ailleurs.
  const onAssistant = React.useMemo(() => (publication && onSub ? () => onSub(SUB_PUBLIER) : null), [publication, onSub]);
  const onMode = React.useCallback((m) => ecrire(avecMode(reglages, m)), [ecrire, reglages]);
  const onRevoir = React.useCallback(() => { ecrire(revoirAide(reglages)); if (onSub) onSub(null); try { window.scrollTo({ top: 0 }); } catch (_) {} }, [ecrire, reglages, onSub]);
  // (10 déc., revue) « Affichage » (simple / expert) et « Revoir l'aide » vivent dans le « ⋯ » de la tête (sa feuille), plus en bas de liste.
  const [feuille, setFeuille] = React.useState(false);
  const [neufVu, setNeufVu] = React.useState(false);   // (20 déc.) l'accueil d'un vendeur neuf porte LE plein : la tête le cède
  // (10 déc. soir) Une rubrique touchée dans la feuille du « ⋯ » : la feuille se ferme D'ABORD (elle rend son pas d'historique —
  // `history.back()` de FermeAuRetour), puis la page s'ouvre, une fois ce retour passé (sinon le retour annulait la page ouverte :
  // banc espace-ebay L3). Le retour arrive par `popstate` ; s'il n'arrive pas (aucun pas d'historique), au plus tard 300 ms après.
  const apresFeuille = React.useCallback((geste) => {
    let fait = false;
    const go = () => { if (fait) return; fait = true; window.removeEventListener('popstate', surRetour); geste(); };
    const surRetour = () => setTimeout(go, 0);
    window.addEventListener('popstate', surRetour);
    setFeuille(false);
    setTimeout(go, 300);
  }, []);
  const rubriques = React.useMemo(() => <Rubriques onOuvrir={(k) => apresFeuille(() => ouvrir(k))} mode={mode} onPublier={onAssistant ? () => apresFeuille(onAssistant) : null} sauf={DANS_PARTIES}/>, [ouvrir, mode, onAssistant, apresFeuille]);
  React.useEffect(() => {
    const plus = (e) => { if (e && e.detail && e.detail.tab === 'ebay') { e.preventDefault(); setFeuille(true); } };
    const pub = () => { if (onPublier) onPublier(); };
    // (29 déc., revue) « Voir mes brouillons » de l'import, depuis Annonces · En ligne : la pilule passe sur « Brouillons »
    // (la liste des brouillons n'est montée que là) — avant, la feuille se fermait sur En ligne, sans un brouillon visible.
    const brouillons = () => montrerPartie('annonces', 'brouillons');
    window.addEventListener('vrm:v4-plus', plus); window.addEventListener('vrm:ebe-publier', pub); window.addEventListener('vrm:ebe-brouillons', brouillons);
    return () => { window.removeEventListener('vrm:v4-plus', plus); window.removeEventListener('vrm:ebe-publier', pub); window.removeEventListener('vrm:ebe-brouillons', brouillons); };
  }, [onPublier, montrerPartie]);
  // Les politiques de retour et d'expédition, LUES chez eBay (route `parametres`) une fois par session ; « pas su » ⇒ null.
  const [politiques, setPolitiques] = React.useState(() => { try { const v = window.sessionStorage.getItem('vrm_ebe_politiques'); return v ? JSON.parse(v) : undefined; } catch (_) { return undefined; } });
  React.useEffect(() => {
    if (relie !== true || politiques !== undefined || !lirePolitiques) return undefined;
    let vivant = true;
    Promise.resolve().then(() => lirePolitiques()).then((v) => { if (!vivant) return; const r = v === undefined ? null : v; setPolitiques(r); try { if (r) window.sessionStorage.setItem('vrm_ebe_politiques', JSON.stringify(r)); } catch (_) {} }, () => { if (vivant) setPolitiques(null); });
    return () => { vivant = false; };
  }, [relie, politiques, lirePolitiques]);
  // (11 déc. nuit, « 3 gros blocs au plus ») « Pour bien réussir » ne s'affiche sur l'accueil que tant qu'une étape de DÉPART reste à
  // faire (relier, règles de vente, 1re annonce, annonces conformes) ; le reste (envois, offres, messages, niveau) est dans les cases
  // et la ligne du robot.
  const lectureDem = useEtatEbayDemarrage(relie === true && !baseKO);
  const reussir = React.useCallback(({ tableau, aExpedier, enLigne }) => { const pts = pointsReussir({ relie, politiques: lirePolitiques ? politiques : null, enLigne, tableau, aExpedier }); return !pts.some((x) => x.etat === 'afaire' && DEPART_REUSSIR.includes(x.cle)) ? null : (
    <Reussir points={pts}
      onGeste={(g) => {
        if (g === 'relier') { if (onRelier) onRelier(); }
        else if (g === 'publier') { if (onPublier) onPublier(); }
        else if (g === 'ventes') montrerPartie('ventes');
        else if (g === 'offres' || g === 'messages') montrerPartie('echanges', g);
        else if (g === 'vite') montrerPartie('chiffres', 'mois');
        else ouvrir(g);
      }}/>
  ); }, [relie, politiques, lirePolitiques, onRelier, onPublier, montrerPartie, ouvrir]);
  // (11 déc., Julien : « fais un robot qui conseille ») LE conseil du robot : chaque geste mène à SON écran en un toucher.
  const conseil = React.useCallback((d) => (
    <ConseilEbay publier portes donnees={{ ...d, politiques: lirePolitiques ? politiques : null }} onGeste={(g) => {
      const e = g && g.ecran;
      if (e === 'ventes') montrerPartie('ventes');
      else if (e === 'echanges') montrerPartie('echanges', g.cible || 'offres');
      else if (e === 'titres') montrerPartie('annonces', 'enligne');
      else if (e === 'compte') { if (onRelier) onRelier(); }
      else if (e === 'publier') { if (onPublier) onPublier(); }
      else if (e) ouvrir(e);
    }}/>
  ), [politiques, lirePolitiques, montrerPartie, onRelier, onPublier, ouvrir]);
  // Les cases ouvrent LEUR partie (pas une autre page) ; la liste « Plus » vient après les parties.
  // (11 déc. nuit, Julien : « c'est mieux, tu peux faire encore mieux ») L'ACCUEIL, rendu avec les lectures du tableau
  // (src/ebay/EspaceEbay.jsx `espace.accueil`) : le geste du moment (une vente à envoyer), les cases (ce qu'aucune rangée ne dit),
  // « Pour bien réussir » tant que le départ n'est pas fini, UN plein « Publier un article », puis les rangées avec, au bout, ce
  // qui attend. Chaque nombre UNE fois. Un vendeur NEUF (0 en ligne, rien à envoyer) : une phrase, puis le plein.
  const accueil = React.useCallback((r) => {
    const n = Number.isFinite(r.aExpedier) ? r.aExpedier : 0;
    const un = n === 1 && Array.isArray(r.colis) && r.colis.length === 1 ? r.colis[0] : null;
    const neuf = !!(r.enLigne && r.enLigne.n === 0) && n === 0;
    const dir = directionIdentite();
    // (20 déc., Julien : « c'est un peu bizarre, c'est mal foutu ») LA GRILLE DES PARTIES, la même que les autres sites (§2.11,
    // src/ecrans/EspaceSite.jsx) : une case carrée par partie, UN nombre vivant chacune, lu par SON propriétaire (le tableau eBay,
    // les colis de l'app, la lecture des annonces) — jamais recalculé ici. Trois états : undefined on lit · null pas su (« — ») · le nombre.
    const lu = (x) => (x === undefined ? undefined : x && Number.isFinite(x.n) ? x : null);
    const of = lu(r.offres), ms = lu(r.messages);
    const caseDe = (cle) => (Array.isArray(r.cases) ? r.cases.find((c) => c.cle === cle) : undefined);
    const av = caseDe('avenir'), mo = caseDe('mois'), ob = caseDe('observateurs');
    const argent = av || mo;
    const etatAuto = load ? (() => { try { const v = load('vrm_ebay_auto_actif', null); return v === true ? 'allumes' : v === false ? 'eteints' : 'regler'; } catch (_) { return 'regler'; } })() : 'regler';
    const cases = [
      { cle: 'ventes', icone: 'camion', partie: ['ventes'], n: 'voir', unite: 'ebe.g.u.ventes', info: n > 0 ? r.delai || '' : '', action: n > 0 },
      { cle: 'offres', icone: 'euro', partie: ['echanges', 'offres'], n: 'voir', unite: 'ebe.g.u.offres' },
      { cle: 'messages', icone: 'message', partie: ['echanges', 'messages'], n: ms === undefined ? undefined : ms ? ms.n : null, plus: !!(ms && ms.auMoins), unite: 'ebe.g.u.messages' },
      // Annonces : le nombre « en ligne » est dans le bloc d'identité ; la case dit ses OBSERVATEURS (lus), sinon « Voir ».
      // (20 déc., coordinateur) Titrée « Observateurs · sur tes annonces » (pas « 8 Annonces », qui contredisait « 3 en ligne ») ; le nombre
      // EXACT quand toutes les annonces disent le leur, sinon « au moins » DIT en clair (combien d'annonces sur combien) — jamais un « + » muet.
      { cle: 'annonces', icone: 'etiquette', partie: ['annonces', 'enligne'], n: ob ? (ob.valeur === undefined ? undefined : ob.attrs['data-n']) : 'voir', texte: ob && ob.valeur ? ob.valeur : null,
        libelle: ob ? 'ebe.tuile.observateurs' : null, unite: ob ? 'ebe.g.u.surannonces' : 'ebe.g.u.annonces', info: ob && ob.partiel ? tr('ebe.g.obs.partiel', { n: ob.connus, total: ob.total }) : '', attrs: ob ? ob.attrs : null },
      // Chiffres : ce qu'eBay garde pour lui (« À venir », le solde LU), sinon le viré du mois (LU) ; rien de su ⇒ « Voir ».
      // (29 déc., coutures) « À venir » (le solde LU) et « Versé ce mois » (les versements LUS) se retrouvent dans « Par commande » (l'écran
      // Argent : disponible · en cours · versé, la même lecture) — « Le mois » compte les ventes datées au versement, un autre nombre.
      { cle: 'chiffres', icone: 'stats', partie: argent ? ['chiffres', 'commandes'] : ['chiffres', 'mois'], n: argent ? (argent.valeur === undefined ? undefined : argent.attrs['data-n']) : 'voir', texte: argent && argent.valeur ? argent.valeur : null, unite: argent ? (argent.cle === 'avenir' ? 'ebe.g.u.avenir' : 'ebe.g.u.mois') : 'ebe.g.u.chiffres', attrs: argent ? argent.attrs : null },
      // Automatismes (éteints par défaut, Paramètres → eBay) : leur état publié par leur écran (`vrm_ebay_auto_actif`), jamais deviné.
      { cle: 'auto', icone: 'action', rubrique: 'auto', n: 'etat', texte: tr('ebe.g.auto.' + etatAuto), unite: 'ebe.g.u.auto', etat: etatAuto },
    ];
    const ventes = dernieresVentesEbay(r.commandes, r.garder, r.recuDe);
    return (
      <>
        {/* (24 déc., propositions 27 et 29) LA BANDE en haut : En ligne · À envoyer · Offres · Ventes ce mois, chacun ouvre SA partie. Ces
            nombres ne sont plus redits dessous (ni l'enseigne ni les cases) : chaque nombre UNE fois sur l'écran (§7). */}
        <BandeEbay donnees={{ enLigne: r.enLigne, aExpedier: r.aExpedier, offres: of, commandes: r.commandes === undefined ? undefined : r.commandes, garder: r.garder }} onAller={montrerPartie}/>
        {dir ? <IdentiteSite site="ebay" direction={dir} ligne={compteNom || ''} qui={compteNom || ''}/> : null}
        {/* (23 déc., lot ebay-bases) « eBay à jour il y a 2 min » + Actualiser, puis les 3 étapes du départ tant qu'une reste. */}
        <FraicheurEbay lecture={lectureDem}/>
        <DemarrageEbay relie={relie} politiques={lirePolitiques ? politiques : null} onRelier={onRelier} lecture={lectureDem}/>
        {n > 0 ? (
          <ListeGroupee attrs={{ 'data-ebe-geste': 'envoyer' }}>
            {/* (11 déc., choix de Julien) « Imprimer le bordereau » : eBay fournit l'étiquette PRÉPAYÉE (l'acheteur a payé le
                port, §2.8) — VRM n'achète rien, il ouvre la vente pour l'imprimer. */}
            <LigneListe icone={<IconeV3 nom="imprimer"/>} titre={tr(un ? 'ebe.accueil.envoyer' : 'ebe.accueil.envoyerTout')} sous={un ? (un.titre || null) : (r.delai || null)}
              valeur={un && r.delai ? r.delai : null} fin="chevron" onClick={() => ouvrirVente(un)} attrsCorps={{ 'data-ebe-envoyer': un ? un.orderId : 'toutes' }}/>
          </ListeGroupee>
        ) : null}
        {/* Un vendeur NEUF (rien en ligne, rien à envoyer) : une phrase et LE plein « Publier un article » ici, à toutes les largeurs (la
            tête le cède, `SignalNeuf`) ; pas de grille de zéros. */}
        {neuf ? <div className="vrm-ebe-neuf" data-ebe-neuf=""><SignalNeuf poser={setNeufVu}/><p className="vrm-ebe-neuf-titre">{tr('ebe.accueil.neuf.titre')}</p><p className="vrm-ebe-neuf-sous">{tr('ebe.accueil.neuf.sous')}</p></div> : null}
        {neuf && onPublier ? <div className="vrm-ebe-publier vrm-ebe-publier-neuf" data-ebe-publier-plein=""><Bouton variante="plein" onClick={onPublier} attrs={{ 'data-ebe-publier': '' }}><span className="vrm-ebe-publier-plus" aria-hidden="true">+</span>{tr('eba.entree')}</Bouton></div> : null}
        {/* Un vendeur neuf : la phrase EST le départ (« Pour bien réussir » redirait « aucune annonce »). */}
        {neuf ? null : r.reussir}
        {neuf ? null : <div ref={refParties} className="vrm-esc-grille vrm-ebe-grille" data-ebe-parties="accueil" data-ebe-accueil="" role="group" aria-label={tr('ebe.accueil.libelle')}>
          {cases.map((c) => <CaseEbay key={c.cle} c={c} onClick={() => (c.rubrique ? ouvrir(c.rubrique) : montrerPartie(c.partie[0], c.partie[1]))}/>)}
        </div>}
        {ventes.length ? (
          <div className="vrm-esc-ventes vrm-ebe-ventes" data-ebe-dernieres={String(ventes.length)}>
            <Lab>{tr('ebe.g.dernieres')}</Lab>
            <PhotosQuatre pied={ventes.map((v) => v.prix)} attrs={{ 'data-ebe-ventes-photos': '' }}>
              {ventes.map((v, k) => (
                <CaseInventaire key={v.cle} i={k} arrive={false} onClick={() => ouvrirVente(v.o)}
                  attrs={{ className: 'n-inventaire-case n-v4-ph', 'data-ebe-vente': v.cle, 'aria-label': (v.titre || tr('ebe.s.ventes')) + (v.prix ? ' · ' + v.prix : '') }}>
                  <VignetteVenteV4 l={v}/>
                </CaseInventaire>))}
            </PhotosQuatre>
          </div>) : null}
        {/* Publier (le seul plein, à la tête à l'ordinateur ; le « + » de la tête au téléphone) et les outils rares (feuille du « ⋯ »). */}
        <ListeGroupee attrs={{ 'data-ebe-outils': '' }}>
          {/* Vendeur neuf : pas de grille (aucune case vide), mais les quatre parties restent atteignables, sans nombre au bout. */}
          {neuf ? PARTIES.map((k) => <LigneListe key={k} icone={<IconeV3 nom={ICONE_PARTIE[k]}/>} titre={tr(k === 'echanges' ? 'ebe.tuile.echanges' : 'ebe.s.' + k)} fin="chevron" onClick={() => montrerPartie(k)} attrsCorps={{ 'data-ebe-partie-choix': k }}/>) : null}
          {onPublier && !neuf ? <LigneListe icone={<Glyphe nom="plus" taille={15}/>} titre={tr('eba.entree')} fin="chevron" onClick={onPublier} className="vrm-ebe-publier-ligne" attrsCorps={{ 'data-ebe-publier-ligne': '' }}/> : null}
          <LigneListe icone={<IconeV3 nom="points"/>} titre={tr('ebe.g.outils')} fin="chevron" onClick={() => setFeuille(true)} attrsCorps={{ 'data-ebe-reglages': '' }}/>
        </ListeGroupee>
      </>
    );
  }, [onPublier, ouvrirVente, montrerPartie, compteNom, ouvrir, load, lectureDem, relie, politiques, lirePolitiques, onRelier]);
  const espace = React.useMemo(() => ({ rubriques: null, mode, onCase: (k) => montrerPartie(k), reussir, conseil, accueil }), [mode, montrerPartie, reussir, conseil, accueil]);
  // (24 déc., propositions 27 et 29) Dans une partie : la MÊME bande, lue par le même tableau (src/ebay/EspaceEbay.jsx, gardé 3 min par
  // compte : changer de partie ne relit pas eBay) ; rien d'autre de l'accueil au-dessus de la partie.
  const espaceBande = React.useMemo(() => ({ rubriques: null, mode, onCase: (k) => montrerPartie(k),
    accueil: (r) => <BandeEbay actif={partie} actifSous={partie === 'annonces' ? sousAnn : partie === 'echanges' ? sousEch : partie === 'ventes' ? (venteCible ? null : filtreVentes) : null} donnees={{ enLigne: r.enLigne, aExpedier: r.aExpedier, offres: r.offres === undefined ? undefined : r.offres && Number.isFinite(r.offres.n) ? r.offres : null, commandes: r.commandes, garder: r.garder }} onAller={montrerPartie}/> }), [mode, montrerPartie, partie, sousAnn, sousEch, filtreVentes, venteCible]);
  React.useEffect(() => { if (rub || publier) { try { window.scrollTo({ top: 0 }); } catch (_) {} } }, [rub && rub.cle, publier]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Les bulles de CET écran (la première fois seulement), posées une fois l'écran dessiné (leurs cibles existent alors).
  const ecran = publier ? 'publier' : rub ? rub.cle : 'jour';
  const aides = relie === true && !baseKO ? aideAMontrer(reglages, ecran, pret) : [];
  const [bullesPretes, setBullesPretes] = React.useState(false);
  // (17 déc., clavier) Une bulle prend le focus (fenêtre modale) : elle n'arrive JAMAIS pendant que le clavier est posé sur un
  // contrôle hors de l'écran (colonne de navigation, barre du haut, « Aller au contenu ») — sinon l'Entrée que l'utilisateur
  // destinait à « Argent » partait dans la bulle (banc accessibilite-clavier K1). Elle attend que le focus soit libre.
  React.useEffect(() => {
    setBullesPretes(false); if (!aides.length) return undefined;
    // Seul le focus du CLAVIER compte (`:focus-visible`) : un clic de souris sur « eBay » laisse le focus sur le bouton, la bulle vient.
    const focusLibre = () => { const el = document.activeElement; if (!el || el === document.body || el === document.documentElement || (el.closest && el.closest('main'))) return true; try { return !el.matches(':focus-visible'); } catch (_) { return true; } };
    let t = 0; const essayer = () => { if (focusLibre()) setBullesPretes(true); else t = setTimeout(essayer, 900); };
    t = setTimeout(essayer, 900); return () => clearTimeout(t);
  }, [ecran, aides.length]);   // eslint-disable-line react-hooks/exhaustive-deps
  const bulles = aides.length && bullesPretes ? <BullesAide key={ecran} aides={aides} onFini={() => ecrire(marquerVue(reglages, ecran))}/> : null;

  let corps;
  if (baseKO || relie === null) corps = (
    <ListeGroupee attrs={{ 'data-ebe-etat': baseKO ? 'base-ko' : 'comptes-pas-su' }}>
      <LigneListe titre={tr(baseKO ? 'ebe.panne' : 'ebe.comptesPasSu')} valeur="—"/>
    </ListeGroupee>
  );
  else if (relie === undefined) corps = <div data-ebe-etat="en-cours"><Attente forme="rangees" n={4} titre/></div>;
  // (12 déc., lot ebay — « ?tab=ebay n'était que « Relier mon compte eBay » sur une page vide ») PAS RELIÉ : le titre, une phrase,
  // ce qu'eBay apporte ici (quatre rangées, les quatre parties de l'onglet), UN plein « Relier mon compte eBay », et sous « Pourquoi ? »
  // que la connexion se fait chez eBay (VRM ne voit jamais son mot de passe) et se défait dans Paramètres.
  else if (!relie) corps = (
    <div className="vrm-ebe-pas-relie" data-ebe-pas-relie="">
      <header className="vrm-ebe-titre-ordi" data-ebe-titre-ordi=""><h1>{tr('ebe.titre')}</h1></header>
      <div className="vrm-ebe-neuf" data-ebe-pas-relie-tete=""><p className="vrm-ebe-neuf-titre">{tr('ebe.pasrelie.titre')}</p><p className="vrm-ebe-neuf-sous">{tr('ebe.pasrelie.sous')}</p></div>
      <ListeGroupee attrs={{ 'data-ebe-etat': 'pas-relie', 'aria-label': tr('ebe.pasrelie.libelle') }}>
        {APPORTS.map((k) => <LigneListe key={k} icone={<IconeV3 nom={ICONE_PARTIE[k]}/>} titre={tr('ebe.pasrelie.' + k)} attrsCorps={{ 'data-ebe-apport': k }}/>)}
      </ListeGroupee>
      {/* (24 déc., audit qualité) « Relier mon compte eBay » ouvre la connexion d'eBay TOUT DE SUITE (route `authurl`, comme Réglages →
          Connexions) ; avant, il menait à « Comptes et sites » où il fallait encore toucher « Connecter ». Repli : les réglages d'eBay. */}
      <div className="vrm-ebe-publier" data-ebe-relier-zone=""><Bouton variante="plein" onClick={() => import('../mesSites/MesSites.jsx').then((m) => m.relierEbay()).catch(() => { if (onRelier) onRelier(); })} attrs={{ 'data-ebe-relier': '', 'data-ebe-relier-plein': '' }}>{tr('ebe.relier')}</Bouton></div>
      <Pourquoi attrs={{ 'data-ebe-relier-pourquoi': '' }}>{tr('ebe.pasrelie.pourquoi')}</Pourquoi>
    </div>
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
      : partie === 'ventes' ? rendre('ventes', { ...o, parEtat: true, retours: rendre('retours', o), cible: venteCible, onClearCible: () => setVenteCible(null), filtre: venteCible ? null : filtreVentes, onClearFiltre: () => setFiltreVentes(null) })
      : partie === 'echanges' ? <>{pil('m', sousEch, setSousEch, SOUS.echanges, 'data-ebe-echanges')}{sousEch === 'interesses' ? rendre('annonces', { ...o, partie: 'interesses' }) : rendre(sousEch, o)}</>
      : <>{pil('c', sousCh, setSousCh, SOUS.chiffres, 'data-ebe-chiffres')}{rendre(sousCh === 'mois' ? 'chiffres' : 'argent', o)}</>;
    // (20 déc., refonte) LA TÊTE à l'ordinateur : la marque eBay, le grand titre, le compte, le « ⋯ » ; sur l'accueil, à droite, LE plein
    // de l'écran « Publier un article » (un rectangle d'encre au rayon 12, pas une capsule pleine largeur). Au téléphone la coque
    // dessine sa propre tête (« + » = Publier, « ⋯ »).
    const tete = (avecPublier) => <header className="vrm-ebe-titre-ordi" data-ebe-titre-ordi=""><span className="vrm-ebe-marque" aria-hidden="true"><LogoSite site="ebay" taille={22}/></span><h1>{tr('ebe.titre')}</h1>{compteNom ? <span className="vrm-sensible">{compteNom}</span> : null}<button type="button" className="sb-rond vrm-ebe-plus-ordi" aria-label={tr('ebe.reglages')} onClick={() => setFeuille(true)} data-ebe-plus-ordi=""><IconeV3 nom="points" taille={18}/></button>
      {avecPublier && onPublier && !neufVu ? <span className="vrm-ebe-publier" data-ebe-publier-plein=""><Bouton variante="plein" onClick={onPublier} attrs={{ 'data-ebe-publier': '' }}><span className="vrm-ebe-publier-plus" aria-hidden="true">+</span>{tr('eba.entree')}</Bouton></span> : null}</header>;
    corps = partie === 'accueil' ? (
      <>
        {tete(true)}
        {/* (11 déc. soir) La ligne du robot SOUS le titre (src/robot/ici.jsx) : la coque la rend ici, une seule voie. */}
        <PlaceRobot ecran="ebay"/>
        {rendre ? rendre('tableau', { aller, espace }) : null}
      </>
    ) : (
      <>
        {tete(false)}
        <PlaceRobot ecran="ebay"/>
        {rendre ? rendre('tableau', { aller, sansSelecteur: true, bande: true, espace: espaceBande }) : null}
        {/* (20 déc., refonte) UNE rangée de navigation : « ‹ eBay » puis les quatre parties en TUILES (rayon 10, la choisie un peu plus
            claire avec sa diode — jamais une capsule blanche), comme les onglets des grands sites. */}
        <nav ref={refParties} className="vrm-ebe-parties vrm-ebe-nav" data-ebe-parties={partie} aria-label={tr('ebe.s.libelle')}>
          <button type="button" className="sb-lien vrm-ebe-retour" onClick={() => montrerPartie('accueil')} data-ebe-accueil-retour="" aria-label={tr('ebe.retourVers')}>{'‹ ' + tr('ebe.titre')}</button>
          <span className="vrm-ebe-onglets" role="group">
            {PARTIES.map((k) => (
              <button key={k} type="button" className="sb-touche vrm-ebe-onglet" aria-pressed={k === partie ? 'true' : 'false'} aria-current={k === partie ? 'page' : undefined}
                onClick={() => montrerPartie(k)} data-ebe-partie-choix={k}>
                <IconeV3 nom={ICONE_PARTIE[k]} taille={15}/><span>{tr(k === 'echanges' ? 'ebe.tuile.echanges' : 'ebe.s.' + k)}</span>{/* (29 déc., revue) l'onglet ouvre « Offres » d'abord : son nom dit les deux */}
              </button>))}
          </span>
        </nav>
        <div className="vrm-ebe-partie" data-ebe-partie={partie} data-ebe-corps={partie}>{contenu}</div>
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
  return <div className={rub || publier ? "vrm-ebe" : "vrm-ebe n-v4-col"} data-espace-ebay={publier ? 'publier' : rub ? rub.cle : 'jour'} data-ebe-mode-actif={mode} data-ebe-relie={relie === undefined ? 'en-cours' : relie === null ? 'pas-su' : relie ? '1' : '0'}>{corps}{bulles}{feuille ? <Feuille ouverte onFermer={() => setFeuille(false)} titre={tr('ebe.titre')} attrs={{ 'data-ebe-feuille': '' }}>
      {/* (10 déc. fin d'après-midi, coordinateur : « la pile Plus derrière ⋯, pas répétée sous chaque onglet ») Acheteurs,
          Automatismes, Analyse, Santé, Trafic, Promotion : ICI, dans la feuille du « ⋯ », une fois. */}
      <div className="vrm-ebe-plus" data-ebt-rubriques="">{rubriques}</div>
      <ListeGroupee titre={tr('eba.affichage')} attrs={{ 'data-ebe-rubriques': 'reglages' }}>
        <div className="eba-mode" data-ebe-mode={mode}>
          <Capsule libelle={tr('eba.mode')} valeur={mode} onChange={onMode} options={[{ cle: 'simple', libelle: tr('eba.mode.simple'), attrs: { 'data-ebe-mode-choix': 'simple' } }, { cle: 'expert', libelle: tr('eba.mode.expert'), attrs: { 'data-ebe-mode-choix': 'expert' } }]}/>
        </div>
        {save ? <LigneListe icone={<Glyphe nom="help" taille={15}/>} titre={tr('eba.revoir')} fin="chevron" onClick={() => { setFeuille(false); onRevoir(); }} attrsCorps={{ 'data-ebe-revoir': '' }}/> : null}
        <LigneListe icone={<IconeV3 nom="grille"/>} titre={tr('ebe.menu')} fin="chevron" onClick={() => { setFeuille(false); try { window.dispatchEvent(new Event('vrm:v4-menu')); } catch (_) {} }} attrsCorps={{ 'data-ebe-menu': '' }}/>
      </ListeGroupee>
    </Feuille> : null}</div>;
}
