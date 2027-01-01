// ═══════════════════════════════════════════════════════════════════════════
// BIEN DÉMARRER — LE PARCOURS D'UN NOUVEAU, EN PAGES POUSSÉES (20 nov. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Julien, 20 nov. : « OK » à « un parcours de 5 minutes (installer l'extension, ouvrir Vinted, choisir
// l'étiquetage, premier import), une démo avec des données d'exemple ». Style Paramètres (NATIF.md §1 bis) :
// un grand titre, des groupes blancs, des rangées ; le sommaire liste les étapes et leur état, chaque
// étape est une page poussée (‹ retour), UN plein par page, « Passer cette étape » en texte, « Plus tard »
// en haut à droite — jamais bloquant.
// La règle (étapes, preuves, navigateur d'ici) : ./regle.js. Ici le dessin seul : aucune requête, aucune
// écriture — les gestes remontent à la coque (src/App.jsx `ParcoursNouveauApp`), qui lit et écrit.
// Tout texte passe par tr() (src/i18n/langues/*/demarrage.js, cinq langues).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre, monnaie } from '../i18n/index.js';   // (22 déc.) nombre, monnaie : les chiffres du premier résultat
import { pageExtensionsIci } from '../navigateurExtension.js';   // (23 déc.) la page des extensions de CE navigateur
import { useLangue } from '../i18n/react.js';
import { Groupe, Rangee, Bouton, Pastille, Progression, Tuiles, Tuile } from '../natif/index.js';
import { MarqueSite } from '../plateformes/MarqueSite.jsx';   // (15 déc.) la marque unique
import { plateformeCachee } from '../plateformesVisibles.js';
import BientotLigne from '../natif/BientotLigne.jsx';
import { parmiProposes } from '../sitesProposes.js';   // (27 déc.) un site qui « arrive bientôt » ne se coche pas
import { SITES_PARCOURS, LIENS_EXTENSION, etapesMontrees, etapesPourSites, suivanteMontree, avantOffre, pasInstallation, pasReplies, sommaireVisible, premiersGestes, ecranAPousser } from './regle.js';
import { lancerInvite } from './ecranAccueil.js';   // (24 déc.) VRM sur l'écran d'accueil : l'invite native, dans SON toucher
import { texteChiffre } from '../premierResultat/regle.js';   // (22 déc.) « Ton premier résultat » : « pas su » ⇒ « — »
import { cleNomOffre } from '../abonnement/offresInclus.js';   // (21 déc.) la source des offres
import { ChoixForfait } from '../abonnement/ChoixForfait.jsx';   // (21 déc.) le MÊME composant que Paramètres → Compte et abonnement → Abonnement
import './demarrage.css';
import '../design/debut.css';   // (27 déc.) le style commun des moments du début
// (20 déc., premiers-pas-sites) La bienvenue du robot (les 4 sites) et « comment brancher » sous un site coché.
import { AccueilSites, RobotDit, phraseBrancher } from '../premiersPas/AccueilSites.jsx';
import { useSommes } from '../abonnement/ChiffreFerme.jsx';
import { Cadenas } from '../abonnement/Cadenas.jsx';
import { OFFRE_CIBLE_CALCULS } from '../abonnement/calculsOffre.js';
import IaOrdinateur from './IaOrdinateur.jsx';   // (22 déc.) les fonctions IA dites une fois : ordinateur et Chrome

// Des noms propres, jamais traduits.
const NOM_SITE = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire Collective' };
const DOMAINE = { vinted: 'vinted.fr', leboncoin: 'leboncoin.fr', vestiaire: 'vestiairecollective.com', ebay: 'ebay.fr' };
const LIEN_SITE = { vinted: 'https://www.vinted.fr', leboncoin: 'https://www.leboncoin.fr/compte/part/mes-annonces', vestiaire: 'https://www.vestiairecollective.com/' };
const NOM_NAV = { chrome: 'Chrome', edge: 'Edge', brave: 'Brave', opera: 'Opera', vivaldi: 'Vivaldi', 'orion-iphone': 'Orion', 'orion-mac': 'Orion', 'safari-iphone': 'Safari', 'safari-mac': 'Safari', firefox: 'Firefox', android: '', autre: '' };
// (10 déc.) Les étapes comptées « 1 sur N » : SEULEMENT celles qui servent à CE vendeur (eBay seul : 3, sinon 4) —
// `etapesMontrees` (./regle.js). « Tout est prêt » n'est pas une étape ; le premier import non plus (il se fait seul).

const ouvrir = (url) => { try { window.open(url, '_blank', 'noopener'); } catch (_) {} };
const fait = (x) => !!x && (x.etat === 'fait' || x.etat === 'inutile');

// L'état court d'une étape, à droite de sa rangée (une pastille douce ; ambre = un geste à faire).
function EtatEtape({ x }) {
  const e = x ? x.etat : 'afaire';
  // L'import qui avance dit où il en est (lu), jamais « On regarde… ».
  if (e === 'encours' && x && x.n != null) return <Pastille ton="neutre">{x.N != null ? tr('dm.hist.surN', { n: x.n, N: x.N }) : tr('dm.hist.n', { n: x.n })}</Pastille>;
  const cle = e === 'fait' ? 'dm.etat.fait' : e === 'inutile' ? 'dm.etat.inutile' : e === 'encours' ? 'dm.etat.encours' : e === 'passu' ? 'dm.etat.passu' : 'dm.etat.afaire';
  return <Pastille ton={e === 'afaire' ? 'ambre' : 'neutre'}>{tr(cle)}</Pastille>;
}

// ── Le sommaire : les cinq étapes, leur état, et l'exemple ─────────────────────────────────
// (21 déc., premier lancement) L'étape 1 est « Ton compte » (créé, et où il vend) ; l'étape 2 « Ton offre ».
const CLE_COURT = { plateformes: 'pl.court.compte', offre: 'pl.court.offre' };
const CLE_SOMMAIRE = { plateformes: 'pl.sommaire.compte', offre: 'pl.sommaire.offre' };
const court = (e) => tr(CLE_COURT[e] || 'dm.court.' + e);
function Sommaire({ etats, aFaire, ebaySeul = false, onAller, onExemple }) {
  // (23 déc.) Trois étapes visibles au plus : la courante et les deux suivantes ; les faites en une ligne (`sommaireVisible`).
  const vis = sommaireVisible(aFaire, etats);
  return (
    <>
      <Groupe titre={tr('dm.sommaire.groupe')} attrs={{ 'data-dm-sommaire': '', 'data-dm-visibles': vis.montrees.length, 'data-dm-faites': vis.faites.length }}
        pied={vis.apres ? tr('dm.sommaire.apres', { n: vis.apres }) : ''}>
        {vis.faites.length ? <Rangee titre={tr('dm.sommaire.faites', { n: vis.faites.length })} sousTitre={vis.faites.map(court).join(' · ')} pastille={<Pastille ton="neutre">{tr('dm.etat.fait')}</Pastille>}
          attrs={{ 'data-dm-faites-ligne': vis.faites.join(',') }}/> : null}
        {/* (28 déc., finitions) Numérotées À LA SUITE (1, 2, 3) : une étape faite (rangée « faites » au-dessus) ne laisse plus de trou (1, 3, 4). */}
        {vis.montrees.map((e, i) => (
          <Rangee key={e} titre={court(e)} sousTitre={tr(e === 'comptes' && ebaySeul ? 'dm.sommaire.comptesEbay' : CLE_SOMMAIRE[e] || 'dm.sommaire.' + e)} pastille={<EtatEtape x={etats[e]}/>} fin="chevron"
            icone={<span className="dm-num" aria-hidden="true">{i + 1}</span>}
            onClick={() => onAller(e)} attrs={{ 'data-dm-etape': e, 'data-etat': etats[e] ? etats[e].etat : 'afaire' }}/>
        ))}
      </Groupe>
      {onExemple ? (
        <Groupe titre={tr('dm.exemple.groupe')}>
          <Rangee titre={tr('dm.exemple.titre')} sousTitre={tr('dm.exemple.sous')} sousLignes={2} fin="chevron" onClick={onExemple} attrs={{ 'data-dm-exemple': '' }}/>
        </Groupe>
      ) : null}
    </>
  );
}

// ── 1. Tu vends où ? ───────────────────────────────────────────────────────────────────────
function PagePlateformes({ choix, setChoix, erreur, email = '' }) {
  const basculer = (s) => setChoix((c) => (c.includes(s) ? c.filter((x) => x !== s) : SITES_PARCOURS.filter((x) => x === s || c.includes(x))));
  const offerts = parmiProposes(SITES_PARCOURS, (s) => choix.includes(s)).filter((s) => !plateformeCachee(s));
  const fermes = SITES_PARCOURS.filter((s) => !offerts.includes(s) && !plateformeCachee(s));   // (30 déc., lancement) une plateforme cachée : la seule ligne « Bientôt »
  return (
    <>
      {/* (20 déc., premiers-pas-sites) Le robot dit le geste ; un site coché dit comment le brancher (sous son nom). */}
      <RobotDit texte={tr('pps.plateformes.robot')} attrs={{ 'data-pps-plateformes-robot': '' }}/>
      {/* (21 déc., premier lancement) Le compte VRM est déjà créé (sa session) : on le DIT, puis on passe la main. */}
      <Groupe titre={tr('pl.compte.groupe')} attrs={{ 'data-pl-compte': email ? 'lu' : 'passu' }}>
        <Rangee titre={email || tr('dm.etat.passu')} valeur={email ? tr('pl.compte.cree') : ''} valeurForte={!!email} attrs={{ role: 'status' }}/>
      </Groupe>
      <Groupe titre={tr('dm.plateformes.groupe')} attrs={{ role: 'group', 'aria-label': tr('dm.plateformes.titre') }}>
        {offerts.map((s) => (
          // (10 déc., v4) Un rond à cocher à droite (vide / plein + coche), lisible d'un coup d'œil ; la rangée entière se touche (44 px).
          <Rangee key={s} titre={NOM_SITE[s]} icone={<MarqueSite site={s} taille={24} forme="tuile"/>}
            sousTitre={choix.includes(s) ? phraseBrancher(s) : ''} sousLignes={2}
            fin={<span className="dm-coche" data-dm-coche={choix.includes(s) ? '1' : '0'} aria-hidden="true">{choix.includes(s) ? <svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/></svg> : null}</span>}
            onClick={() => basculer(s)} attrs={{ 'data-pn-site': s, 'aria-pressed': choix.includes(s) ? 'true' : 'false' }}/>
        ))}
      </Groupe>
      {fermes.length ? (
        <Groupe titre={tr('pf.bientot.groupe')} attrs={{ 'data-dm-bientot': fermes.join(',') }}>
          {fermes.map((s) => <Rangee key={s} titre={NOM_SITE[s]} icone={<MarqueSite site={s} taille={24} forme="tuile"/>} valeur={tr('pf.bientot')}/>)}
        </Groupe>
      ) : null}
      <BientotLigne/>
      {erreur ? <p className="dm-erreur" role="alert">{erreur}</p> : null}
    </>
  );
}

// ── (21 déc., premier lancement) 2. L'offre ───────────────────────────────────────────────────────────────
// Gratuit par défaut, sans carte. Ce que VRM VOIT (le serveur) est dit en tête ; une offre payante se paie sur l'écran
// Abonnement (CGV, rétractation), jamais ici : l'étape n'est « faite » que quand le serveur la montre.
// (21 déc., décision de Julien) L'étape « offre » REPREND le composant de Paramètres → Compte et abonnement → Abonnement (ChoixForfait : tuiles,
// une carte par offre, « Recommandé » sur Tout VRM) — un seul dessin, une seule source (offresInclus.js). Ce que le serveur
// montre aujourd'hui est la marque « Ton offre actuelle » sur SA carte (jamais une ligne qui redit le nom) ; serveur muet ⇒
// une ligne « pas pu vérifier », aucune marque, jamais « fait ». Le geste de la page reste le plein du bas (un seul).
function PageOffre({ offre, choix, setChoix, abo }) {
  const actuelle = offre.etat === 'fait' || offre.etat === 'afaire' || offre.etat === 'attente' ? (offre.actuelle || null) : null;
  const geste = (cle, choisie) => {
    return <button type="button" className="co-btn" data-pl-choisir={cle} aria-pressed={choisie} onClick={() => setChoix(cle)}>{tr(choisie ? 'co.choisie' : 'plans20.choisirOffre', { nom: tr(cleNomOffre(cle)) })}</button>;
  };
  const note = offre.etat === 'passu' ? tr('pl.offre.passu')
    : offre.etat === 'attente' && offre.voulue ? tr('pl.offre.attente', { nom: tr(cleNomOffre(offre.voulue)) }) : '';
  return (
    <div className="pl-offre" data-pl-offre-etat={offre.etat} data-pl-offre-actuelle={actuelle || ''}>
      <ChoixForfait x={abo && typeof abo === 'object' ? abo : null} choix={choix} onChoix={setChoix} actuelle={actuelle} geste={geste}
        avant={note ? <p className="vf-note" role="status" data-pl-offre-note={offre.etat} data-pl-offre-attente={offre.etat === 'attente' ? offre.voulue : undefined}>{note}</p> : null}/>
    </div>
  );
}

// ── 2. L'extension ─────────────────────────────────────────────────────────────────────────
// (12 déc., Julien : « Ne fais pas ces tutos pour installer l'extension. Je vais bientôt la mettre dans Google Chrome. »)
// Plus AUCUN pas à pas (ni rangées numérotées, ni images) : LE plein de la page, « Ajouter l'extension » (src/extensionLien.js).
function valeurExtension(ext, aBrancher = false) {
  if (ext.etat === 'fait') return tr('dm.ext.repond');
  if (ext.etat === 'inutile') return tr('dm.etat.inutile');
  if (ext.etat === 'encours') return tr('dm.ext.verif');
  if (ext.etat === 'passu') return tr('dm.etat.passu');
  // (1er janv.) « Pas encore là » au-dessus de « pas encore branchée » : elle EST là.
  if (aBrancher) return tr('dm.ext.aBrancher');
  return tr('dm.ext.absente');
}
// (17 déc., brancher-sites — audit UX S1.1) Les sites COCHÉS qui ne se lisent qu'avec l'extension (Vinted, Leboncoin, Vestiaire),
// nommés un par un : un vendeur Leboncoin sait que SON site en a besoin (eBay reste dans « Sans l'extension, déjà »).
const SITES_AVEC_EXTENSION = ['vinted', 'leboncoin', 'vestiaire'];
function PageExtension({ ext, navExt, inst, pageExt, onBrancher, onDetails, onEbay, onImporter, sites = [] }) {
  const nom = NOM_NAV[inst.nav] || tr('dm.ext.ceNavigateur');
  // (12 déc., premier-contact) Les pas d'installation sont montrés ⇒ ils disent quoi faire : la phrase de la page Extension se
  // tait (mesuré sur iPhone : « Laisse VRM ouvert sur l'ordinateur » au-dessus de « Installe Orion » — deux ordres contraires).
  // (12 déc., décision « pas de tutos ») Sur iPhone, le plein (Orion) dit le geste : la phrase « Laisse VRM ouvert sur
  // l'ordinateur » se tait (elle le contredisait).
  const pasMontres = (inst.mode === 'orion' || inst.mode === 'orion-app') && ext.etat !== 'fait' && ext.etat !== 'inutile' && !(navExt && navExt.geste === 'brancher');
  const phrase = navExt && navExt.cle && !pasMontres ? tr(navExt.cle, navExt.vars || {}) : '';
  const besoin = SITES_AVEC_EXTENSION.filter((x) => (sites || []).includes(x));
  return (
    <>
      <Groupe titre={tr('dm.ext.groupeIci')} attrs={{ 'data-dm-ext-etat': ext.etat, 'data-dm-ext-code': ext.code || '', 'data-dm-nav': inst.nav, 'data-dm-mode': inst.mode }}>
        <Rangee titre={tr('dm.ext.dans', { nav: nom })} sousTitre={phrase} sousLignes={2} valeur={valeurExtension(ext, !!navExt && navExt.geste === 'brancher')} valeurForte={ext.etat === 'fait'}
          ton={ext.etat === 'afaire' ? 'ambre' : 'neutre'} attrs={{ 'data-dm-ext-ligne': '', role: 'status' }}/>
        {navExt && navExt.geste === 'brancher' && onBrancher ? <Rangee titre={tr('dm.ext.brancher')} fin="chevron" onClick={onBrancher} attrs={{ 'data-dm-brancher': '' }}/> : null}
        {onDetails ? <Rangee titre={tr('dm.ext.details')} fin="chevron" onClick={onDetails} attrs={{ 'data-dm-ext-details': '' }}/> : null}
      </Groupe>
      <PasAPas pas={pasInstallation(inst, ext)} nav={nom}/>
      {besoin.length ? (
        <Groupe titre={tr('dm.ext.besoin.groupe')} attrs={{ 'data-dm-ext-besoin': besoin.join(',') }}>
          {besoin.map((x) => <Rangee key={x} titre={NOM_SITE[x]} icone={<MarqueSite site={x} taille={24} forme="tuile"/>}
            valeur={tr(ext.etat === 'fait' ? 'dm.ext.besoin.pret' : 'dm.ext.besoin.val')} valeurForte={ext.etat === 'fait'} attrs={{ 'data-dm-ext-site': x }}/>)}
        </Groupe>
      ) : null}
      {/* (30 déc., Julien : « un pop-up pour voir comment vendre sur eBay, alors que j'ai pas sélectionné eBay ») eBay n'est proposé
          ici QUE s'il l'a coché : un site qu'il n'a pas choisi n'apparaît nulle part dans son démarrage. */}
      {ext.etat !== 'fait' ? <SansExtension onEbay={(sites || []).includes('ebay') ? onEbay : null} onImporter={onImporter}/> : null}
    </>
  );
}

// ── (23 déc., ext-accueil) LE PAS-À-PAS EN IMAGES (zip tant que la fiche de la boutique n'est pas posée ; Orion) ──────────────
// Une phrase par pas, une image schématique (dessinée ici : jamais une capture d'un autre logiciel donnée pour vraie).
// Rien ne se coche ici : l'étape se coche quand le pont VOIT l'extension (preuve en direct, `etatExtensionDirect`).
function PasImage({ cle }) {
  const fen = <><rect x="6" y="8" width="148" height="84" rx="9" className="dm-pi-fond"/><rect x="6" y="8" width="148" height="16" rx="9" className="dm-pi-barre"/>
    <circle cx="16" cy="16" r="2.5" className="dm-pi-point"/><circle cx="24" cy="16" r="2.5" className="dm-pi-point"/><circle cx="32" cy="16" r="2.5" className="dm-pi-point"/></>;
  const vise = (x, y, w, h) => <rect x={x} y={y} width={w} height={h} rx="5" className="dm-pi-vise"/>;
  const tel = <rect x="52" y="6" width="56" height="88" rx="10" className="dm-pi-fond"/>;
  const dessins = {
    telecharger: <>{fen}<path d="M80 36v26m-10-10 10 10 10-10" className="dm-pi-trait"/><rect x="62" y="68" width="36" height="6" rx="3" className="dm-pi-plein"/></>,
    dezipper: <>{fen}<rect x="36" y="38" width="30" height="36" rx="4" className="dm-pi-boite"/><path d="M51 38v36" className="dm-pi-zip"/><path d="M72 56h14m-5-5 5 5-5 5" className="dm-pi-trait"/><path d="M96 44h22l6 6v24H96z" className="dm-pi-dossier"/></>,
    extensions: <>{fen}<rect x="40" y="10" width="80" height="12" rx="6" className="dm-pi-adresse"/>{vise(118, 32, 30, 12)}<rect x="122" y="35" width="22" height="6" rx="3" className="dm-pi-plein"/><rect x="14" y="34" width="60" height="5" rx="2" className="dm-pi-ligne"/></>,
    charger: <>{fen}{vise(12, 30, 52, 14)}<rect x="16" y="34" width="44" height="6" rx="3" className="dm-pi-plein"/><path d="M96 52h22l6 6v20H96z" className="dm-pi-dossier"/><path d="M70 37c14 0 22 6 26 15" className="dm-pi-trait"/></>,
    fichier: <><rect x="52" y="6" width="56" height="88" rx="10" className="dm-pi-fond"/><path d="M68 30h18l6 6v24H68z" className="dm-pi-dossier"/>{vise(60, 68, 40, 12)}</>,
    autoriser: <><rect x="52" y="6" width="56" height="88" rx="10" className="dm-pi-fond"/><rect x="58" y="36" width="44" height="30" rx="6" className="dm-pi-boite"/>{vise(64, 54, 32, 9)}</>,
    revenir: <><rect x="52" y="6" width="56" height="88" rx="10" className="dm-pi-fond"/><path d="M92 50H68m6-6-6 6 6 6" className="dm-pi-trait"/><rect x="64" y="66" width="32" height="6" rx="3" className="dm-pi-plein"/></>,
    appstore: <><rect x="52" y="6" width="56" height="88" rx="10" className="dm-pi-fond"/><rect x="66" y="24" width="28" height="28" rx="7" className="dm-pi-boite"/>{vise(64, 62, 32, 12)}</>,
    // (24 déc., accueil-installation) VRM sur l'écran d'accueil : le geste de CET appareil, dessiné (aucune capture d'iOS,
    // d'Android ou d'un navigateur donnée pour vraie). Le cadre vise LE bouton à toucher.
    partager: <>{tel}<rect x="62" y="30" width="36" height="5" rx="2" className="dm-pi-ligne"/><rect x="62" y="40" width="28" height="5" rx="2" className="dm-pi-ligne"/>
      <rect x="56" y="76" width="48" height="14" rx="5" className="dm-pi-adresse"/><path d="M80 88v-8m-3 3 3-3 3 3M76.5 84H75v5.5h10V84h-1.5" className="dm-pi-trait dm-pi-fin"/>{vise(72, 75, 16, 16)}</>,
    partagerIpad: <><rect x="20" y="8" width="120" height="84" rx="9" className="dm-pi-fond"/><rect x="28" y="15" width="92" height="11" rx="5" className="dm-pi-adresse"/>
      <path d="M130 24.5v-7m-2.6 2.6 2.6-2.6 2.6 2.6M126.8 21.2h-1.3v5h9v-5h-1.3" className="dm-pi-trait dm-pi-fin"/>{vise(122, 12, 16, 17)}
      <rect x="32" y="38" width="60" height="6" rx="3" className="dm-pi-ligne"/><rect x="32" y="50" width="44" height="6" rx="3" className="dm-pi-ligne"/></>,
    surEcran: <>{tel}<rect x="55" y="34" width="50" height="57" rx="8" className="dm-pi-feuille"/><rect x="61" y="42" width="38" height="5" rx="2" className="dm-pi-ligne"/>
      {vise(58, 56, 44, 14)}<rect x="62" y="59.5" width="7" height="7" rx="2" className="dm-pi-boite"/><path d="M65.5 61v4M63.5 63h4" className="dm-pi-trait dm-pi-fin"/><rect x="72" y="61" width="24" height="4" rx="2" className="dm-pi-plein"/>
      <rect x="61" y="76" width="38" height="5" rx="2" className="dm-pi-ligne"/></>,
    ajouter: <>{tel}<rect x="58" y="14" width="14" height="5" rx="2" className="dm-pi-ligne"/><rect x="86" y="13.5" width="16" height="6" rx="3" className="dm-pi-plein"/>{vise(83, 10, 22, 13)}
      <rect x="60" y="30" width="16" height="16" rx="4.5" className="dm-pi-icone"/><path d="M64 35l4 6.5 4-6.5" className="dm-pi-trait dm-pi-sur-icone"/><rect x="80" y="35" width="20" height="5" rx="2" className="dm-pi-ligne"/></>,
    icone: <>{tel}{[0, 1, 2].map((c) => [0, 1, 2].map((l) => (c === 1 && l === 1 ? null : <rect key={c + '-' + l} x={60 + c * 15} y={18 + l * 17} width="10" height="10" rx="3" className="dm-pi-dossier"/>)))}
      <rect x="73" y="33" width="14" height="14" rx="4" className="dm-pi-icone"/><path d="M76.5 37.5l3.5 5.5 3.5-5.5" className="dm-pi-trait dm-pi-sur-icone"/>{vise(70, 30, 20, 20)}</>,
    menuAndroid: <>{tel}<rect x="58" y="13" width="32" height="7" rx="3" className="dm-pi-adresse"/><circle cx="99" cy="13.5" r="1.3" className="dm-pi-plein"/><circle cx="99" cy="16.5" r="1.3" className="dm-pi-plein"/><circle cx="99" cy="19.5" r="1.3" className="dm-pi-plein"/>
      {vise(93, 9, 12, 15)}<rect x="62" y="32" width="36" height="5" rx="2" className="dm-pi-ligne"/><rect x="62" y="42" width="28" height="5" rx="2" className="dm-pi-ligne"/></>,
    installerAndroid: <>{tel}<rect x="68" y="12" width="36" height="58" rx="5" className="dm-pi-feuille"/>{[0, 1, 2].map((k) => <rect key={k} x="73" y={19 + k * 9} width="24" height="4" rx="2" className="dm-pi-ligne"/>)}
      {vise(70, 46, 32, 11)}<rect x="74" y="49.5" width="22" height="4" rx="2" className="dm-pi-plein"/><rect x="73" y="62" width="20" height="4" rx="2" className="dm-pi-ligne"/></>,
    confirmerAndroid: <>{tel}<rect x="56" y="32" width="48" height="34" rx="6" className="dm-pi-feuille"/><rect x="61" y="38" width="10" height="10" rx="3" className="dm-pi-icone"/><rect x="74" y="41" width="24" height="4" rx="2" className="dm-pi-ligne"/>
      <rect x="83" y="56" width="17" height="6" rx="3" className="dm-pi-plein"/>{vise(80, 53, 23, 12)}</>,
    barre: <>{fen}<rect x="40" y="10" width="86" height="12" rx="6" className="dm-pi-adresse"/><rect x="114.5" y="12.8" width="8" height="6" rx="1.2" className="dm-pi-boite dm-pi-fin"/><path d="M118.5 14.2v3.4m-1.6-1.6 1.6 1.6 1.6-1.6" className="dm-pi-trait dm-pi-fin"/>
      {vise(110, 9, 17, 14)}<rect x="14" y="34" width="60" height="5" rx="2" className="dm-pi-ligne"/><rect x="14" y="46" width="44" height="5" rx="2" className="dm-pi-ligne"/></>,
    fenetre: <>{fen}<rect x="40" y="32" width="80" height="48" rx="7" className="dm-pi-feuille"/><rect x="48" y="40" width="13" height="13" rx="3.5" className="dm-pi-icone"/><path d="M51 44l3.5 5 3.5-5" className="dm-pi-trait dm-pi-sur-icone"/>
      <rect x="66" y="43" width="40" height="5" rx="2" className="dm-pi-ligne"/><rect x="92" y="66" width="20" height="7" rx="3.5" className="dm-pi-plein"/>{vise(89, 63, 26, 13)}</>,
    menuFichier: <><rect x="6" y="8" width="148" height="84" rx="9" className="dm-pi-fond"/><rect x="6" y="8" width="148" height="12" rx="6" className="dm-pi-adresse"/>
      <rect x="14" y="12" width="8" height="4" rx="2" className="dm-pi-ligne"/>{vise(25, 9, 22, 10)}<rect x="28" y="12" width="16" height="4" rx="2" className="dm-pi-plein"/><rect x="52" y="12" width="12" height="4" rx="2" className="dm-pi-ligne"/>
      <rect x="26" y="22" width="56" height="44" rx="5" className="dm-pi-feuille"/>{[0, 1].map((k) => <rect key={k} x="31" y={28 + k * 8} width="40" height="4" rx="2" className="dm-pi-ligne"/>)}
      {vise(28, 46, 52, 11)}<rect x="32" y="49.5" width="38" height="4" rx="2" className="dm-pi-plein"/></>,
    dock: <><rect x="6" y="8" width="148" height="84" rx="9" className="dm-pi-fond"/><rect x="34" y="72" width="92" height="16" rx="6" className="dm-pi-feuille"/>
      {[0, 1, 2, 3].map((k) => <rect key={k} x={40 + k * 16} y="75" width="10" height="10" rx="3" className="dm-pi-dossier"/>)}
      <rect x="105" y="74" width="12" height="12" rx="3.5" className="dm-pi-icone"/><path d="M108 78l3 4.5 3-4.5" className="dm-pi-trait dm-pi-sur-icone"/>{vise(102, 71, 18, 18)}</>,
    ouvrirVrm: <><rect x="52" y="6" width="56" height="88" rx="10" className="dm-pi-fond"/><rect x="58" y="12" width="44" height="9" rx="4" className="dm-pi-adresse"/><rect x="62" y="30" width="36" height="5" rx="2" className="dm-pi-ligne"/><rect x="62" y="40" width="28" height="5" rx="2" className="dm-pi-ligne"/></>,
  };
  return <svg className="dm-pi" viewBox="0 0 160 100" role="img" aria-hidden="true" data-dm-pas-image={cle}>{dessins[cle] || fen}</svg>;
}
// (31 déc., revue, constat 1) LE ZIP PRIS : « Ajouter l'extension » donnait un fichier et plus rien. Dès le toucher, les pas qui restent
// s'ouvrent, le premier est coché, et la page dit qu'elle attend l'extension (l'étape se coche quand le pont la VOIT). Gardé pour cet onglet :
// revenir de la page des extensions retrouve les pas ouverts. Fiche de la boutique posée ⇒ mode « boutique », rien de tout cela.
const CLE_ZIP_PRIS = 'vrm_zip_pris', EVT_ZIP_PRIS = 'vrm:zip-pris';
const zipPris = () => { try { return sessionStorage.getItem(CLE_ZIP_PRIS) === '1'; } catch (_) { return false; } };
const noterZipPris = () => { try { sessionStorage.setItem(CLE_ZIP_PRIS, '1'); } catch (_) { /* navigation privée */ } try { window.dispatchEvent(new Event(EVT_ZIP_PRIS)); } catch (_) { /* hors navigateur */ } };
function useZipPris() {
  const [v, setV] = React.useState(zipPris);
  React.useEffect(() => { const f = () => setV(true); window.addEventListener(EVT_ZIP_PRIS, f); return () => window.removeEventListener(EVT_ZIP_PRIS, f); }, []);
  return v;
}
function CopierPage({ page }) {
  const [dit, setDit] = React.useState('');
  const copier = async () => { try { await navigator.clipboard.writeText(page); setDit('ok'); } catch (_) { setDit('ko'); } };
  return <button type="button" className="dm-copier" onClick={copier} data-dm-copier={dit || 'pret'}>{tr(dit === 'ok' ? 'dm.zip.copie' : dit === 'ko' ? 'dm.zip.pasCopie' : 'dm.zip.copier')}</button>;
}
function PasAPas({ pas, nav }) {
  const replie = pasReplies(pas), pris = useZipPris() && !!pas && pas.includes('telecharger');
  const [ouvert0, setOuvert] = React.useState(false);
  const ouvert = ouvert0 || pris;
  const refPas = React.useRef(null), avant = React.useRef(pris);
  React.useEffect(() => { if (pris && !avant.current && refPas.current) { avant.current = true; const calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; refPas.current.scrollIntoView({ block: 'start', behavior: calme ? 'auto' : 'smooth' }); } }, [pris]);
  if (!pas || !pas.length) return null;
  // (24 déc.) Le zip : le pas-à-pas technique se replie derrière un geste ; « Ajouter l’extension » (le plein) reste LE geste.
  if (replie && !ouvert) {
    return (
      <Groupe attrs={{ 'data-dm-pas': pas.join(','), 'data-dm-pas-replie': '' }}>
        <Rangee titre={tr('dm.pas.voir')} fin="chevron" onClick={() => setOuvert(true)} attrs={{ 'data-dm-pas-ouvrir': '', 'aria-expanded': 'false' }}/>
      </Groupe>
    );
  }
  return (
    <div ref={refPas} className={pris ? 'dm-pas-pris' : undefined} data-dm-zip={pris ? 'pris' : undefined}>
      <Groupe titre={tr('dm.pas.groupe')} attrs={{ 'data-dm-pas': pas.join(',') }}>
        {pas.map((k, i) => (pris && k === 'telecharger'
          ? <div key={k} className="dm-pas-fait" role="status" data-dm-pas-etape={k} data-dm-pas-fait=""><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" pathLength="1" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/></svg><b>{tr('dm.zip.pris')}</b></div>
          : <div key={k} className="dm-pas" data-dm-pas-etape={k}>
            <PasImage cle={k}/>
            <div className="dm-pas-texte"><span className="dm-num" aria-hidden="true">{i + 1}</span><span>{tr('dm.pas.' + k, { nav: nav || 'Chrome', page: pageExtensionsIci() })}{k === 'extensions' ? <CopierPage page={pageExtensionsIci()}/> : null}</span></div>
          </div>))}
      </Groupe>
      {pris ? <p className="dm-attend" role="status" data-dm-attend=""><span className="pl-pouls is-actif" aria-hidden="true"/>{tr('dm.zip.attend')}</p> : null}
    </div>
  );
}

// ── (24 déc., accueil-installation) VRM SUR TON ÉCRAN D'ACCUEIL ─────────────────────────────────────────────────────
// Julien : « comment installer sur l'écran d'accueil quand on est sur iPhone […] pareil pour ordi ». Le geste de CET appareil
// (./ecranAccueil.js) : l'invite native en UN toucher (le plein), sinon les gestes en images, une phrase chacun. Une fois,
// jamais comptée, « Passer » la referme. Rien ne se coche ici : une app installée ne se voit que depuis son icône.
const PAS_ECRAN = {
  partager: ['partager', 'surEcran', 'ajouter'],
  menu: ['menuAndroid', 'installerAndroid', 'confirmerAndroid'],
  barre: ['barre', 'fenetre'],
  dock: ['fichier', 'dock'],
};
const pasEcran = (mode) => {
  if (!mode || !PAS_ECRAN[mode.geste]) return [];
  const l = PAS_ECRAN[mode.geste].slice();
  if (mode.appareil === 'ipad') l[0] = 'partagerIpad';
  return l;
};
function PageEcran({ mode, resultat = null }) {
  if (!mode) return null;
  const pas = pasEcran(mode);
  const tel = mode.appareil === 'iphone' || mode.appareil === 'ipad' || mode.appareil === 'android';
  return (
    <>
      {resultat === 'refuse' || resultat === 'accepte' ? <p className="dm-phrase" role="status" data-dm-ecran-resultat={resultat}>{tr('dm.ecran.' + resultat)}</p> : null}
      {mode.geste === 'invite' ? (
        <Groupe attrs={{ 'data-dm-ecran-invite': '' }} pied={tr(tel ? 'dm.ecran.pied.tel' : 'dm.ecran.pied.ordi')}>
          <div className="dm-pas dm-pas-seul"><PasImage cle="icone"/><p className="dm-pas-texte">{tr('dm.ecran.invite')}</p></div>
        </Groupe>
      ) : (
        <Groupe titre={tr('dm.ecran.comment')} attrs={{ 'data-dm-ecran-pas': pas.join(',') }} pied={tr(tel ? 'dm.ecran.pied.tel' : 'dm.ecran.pied.ordi')}>
          {pas.map((k, i) => <div key={k} className="dm-pas" data-dm-pas-etape={k}>
            <PasImage cle={k === 'fichier' ? 'menuFichier' : k}/>
            <p className="dm-pas-texte"><span className="dm-num" aria-hidden="true">{i + 1}</span><span>{tr('dm.ecran.p.' + k)}</span></p>
          </div>)}
        </Groupe>
      )}
    </>
  );
}

// (11 déc., accueil-vendeurs — Julien : « dire clairement ce qui marche sans elle ») Sans l'extension (téléphone, Safari,
// pas encore installée), VRM sert DÉJÀ : eBay par sa connexion officielle, le stock importé d'un tableur. Chaque rangée
// ouvre l'écran qui le fait ; rien n'est coché par un toucher.
function SansExtension({ onEbay, onImporter }) {
  if (!onEbay && !onImporter) return null;
  return (
    <Groupe titre={tr('dm.sans.groupe')} attrs={{ 'data-dm-sans-ext': '' }}>
      {onEbay ? <Rangee titre={tr('dm.sans.ebay')} sousTitre={tr('dm.sans.ebaySous')} icone={<MarqueSite site="ebay" taille={24} forme="tuile"/>} fin="chevron" onClick={onEbay} attrs={{ 'data-dm-sans': 'ebay' }}/> : null}
      {onImporter ? <Rangee titre={tr('dm.sans.importer')} sousTitre={tr('dm.sans.importerSous')} fin="chevron" onClick={onImporter} attrs={{ 'data-dm-sans': 'importer' }}/> : null}
    </Groupe>
  );
}

// ── 3. Ouvre tes sites ─────────────────────────────────────────────────────────────────────
// (21 déc., premier lancement) SES données qui arrivent, en direct : les compteurs LUS de la première lecture de Vinted
// (`donneesArrivees`), « — » tant qu'un compteur n'est pas lu (jamais 0 inventé) ; un point qui respire pendant la lecture.
function DonneesEnDirect({ d }) {
  if (!d) return null;
  const lecture = d.etat === 'attente' || d.etat === 'encours' || d.etat === 'afaire';
  const v = (n) => (n == null ? '—' : String(n));
  return (
    <Groupe titre={tr('pl.donnees.groupe')} attrs={{ 'data-pl-donnees': d.etat, 'aria-live': 'polite' }}>
      <Rangee titre={d.etat === 'passu' ? tr('dm.etat.passu') : lecture ? tr(d.etat === 'afaire' ? 'pl.donnees.attend' : 'pl.donnees.lecture') : tr('pl.donnees.recu')}
        icone={d.etat === 'passu' ? null : <span className={'pl-pouls' + (lecture ? ' is-actif' : '')} aria-hidden="true"/>} attrs={{ role: 'status', 'data-pl-donnees-ligne': '' }}/>
      <Rangee titre={tr('pl.donnees.annonces')} valeur={v(d.annonces)} valeurForte={d.annonces != null} attrs={{ 'data-pl-n': 'annonces', 'data-valeur': d.annonces == null ? '' : d.annonces }}/>
      <Rangee titre={tr('pl.donnees.ventes')} valeur={v(d.ventes)} valeurForte={d.ventes != null} attrs={{ 'data-pl-n': 'ventes', 'data-valeur': d.ventes == null ? '' : d.ventes }}/>
      <Rangee titre={tr('pl.donnees.achats')} valeur={v(d.achats)} valeurForte={d.achats != null} attrs={{ 'data-pl-n': 'achats', 'data-valeur': d.achats == null ? '' : d.achats }}/>
    </Groupe>
  );
}
function PageComptes({ sites, captes, ouOuvrir, onEbay, donnees = null }) {
  return (<>
    <Groupe titre={tr('dm.comptes.groupe')}>
      {sites.map((s) => {
        const c = captes[s] || { etat: 'encours', noms: [] };
        const sous = c.etat === 'fait' ? tr('dm.comptes.capte', { compte: c.noms.slice(0, 2).join(', ') || NOM_SITE[s] })
          : c.etat === 'passu' ? tr('dm.etat.passu')
            : c.etat === 'encours' ? tr('dm.etat.encours')
              : s === 'ebay' ? tr('dm.comptes.ebay') : tr('dm.comptes.ouvre', { domaine: DOMAINE[s] });
        const geste = c.etat === 'fait' ? null : s === 'ebay' ? onEbay : (ouOuvrir ? () => ouvrir(LIEN_SITE[s]) : null);
        return (
          <Rangee key={s} titre={NOM_SITE[s]} icone={<MarqueSite site={s} taille={24} forme="tuile"/>} sousTitre={sous} sousLignes={2}
            valeur={c.etat === 'fait' ? tr('dm.comptes.vu') : c.etat === 'afaire' ? tr('dm.etat.afaire') : ''} valeurForte={c.etat === 'fait'}
            ton={c.etat === 'afaire' ? 'ambre' : 'neutre'} fin={geste ? 'chevron' : null} onClick={geste}
            attrs={{ 'data-pn-compte': s, 'data-etat': c.etat, 'data-dm-n': c.n || 0 }}/>
        );
      })}
    </Groupe>
    {sites.includes('vinted') ? <DonneesEnDirect d={donnees}/> : null}
  </>);
}

// ── (22 déc., premier résultat) TON PREMIER RÉSULTAT ──────────────────────────────────────────────────────────
// Julien : « donner un premier résultat avant de demander quoi que ce soit ». Ce que la première lecture a ramené, LU
// (src/premierResultat/regle.js) : « pas su » ⇒ « — », jamais un chiffre inventé ; puis ce que VRM peut en faire, avec SES
// nombres et ce que l'offre Gratuit en fait déjà. Aucun prix, aucun bouton de paiement ici : le seul geste est le plein du bas.
const CHIFFRES_PAGE = [['enLigne', 'pres.c.enLigne', false], ['vendu', 'pres.c.vendu', true], ['dorment', 'pres.c.dorment', false], ['favoris', 'pres.c.favoris', false], ['attente', 'pres.c.attente', true]];
// (24 déc., proposition 51) eBay : le même moment, lu sur SES données eBay déjà importées (src/premierResultat/regle.js
// `resumerEbay`) — en ligne, à expédier (la règle de Colis), offres reçues, N° VRM posé (« 12 sur 20 »).
const CHIFFRES_EBAY = [['enLigne', 'pres.e.enLigne'], ['aExpedier', 'pres.e.aExpedier'], ['offres', 'pres.e.offres'], ['numeros', 'pres.e.numeros']];
function TuilesChiffres({ liste, c, site, titre = '' }) {
  const fmt = { fmtNombre: (n) => nombre(n), fmtMontant: (e) => monnaie(e), tr };
  // (1er janv. 2027) « Vendu ce mois-ci » et « Argent en attente » sont des SOMMES : au Gratuit, un cadenas, ici comme dans Aujourd'hui.
  const sommes = useSommes();
  return (
    <Tuiles titre={titre} attrs={{ 'data-prr-chiffres': site, 'aria-live': 'polite' }}>
      {liste.map(([cle, lib, montant = false]) => {
        if (montant && sommes === 'non') return <Tuile key={cle} libelle={tr(lib)} valeur={<Cadenas taille={20}/>} detail={tr('calculs.inclusCourt', { offre: tr(cleNomOffre(OFFRE_CIBLE_CALCULS)) })} attrs={{ 'data-prr-chiffre': cle, 'data-prr-site': site, 'data-prr-etat': 'ferme', 'data-calcul-ferme': 'eur' }}/>;
        const t = montant && sommes !== 'oui' ? { etat: sommes === 'passu' ? 'passu' : 'lecture' } : texteChiffre(c[cle], { ...fmt, montant });   // offre pas lue : rien n'est montré
        return <Tuile key={cle} libelle={tr(lib)} valeur={t.etat === 'lu' ? t.texte : null} enCours={t.etat === 'lecture' ? true : null}
          detail={t.etat === 'passu' ? tr('pres.passu') : ''} attrs={{ 'data-prr-chiffre': cle, 'data-prr-site': site, 'data-prr-etat': t.etat, 'data-valeur': c[cle] && !(montant && sommes !== 'oui') ? String(montant ? c[cle].eur : c[cle].n) : '', 'data-sur': c[cle] && Number.isInteger(c[cle].sur) ? String(c[cle].sur) : undefined, 'data-au-moins': c[cle] && c[cle].auMoins ? '1' : undefined }}/>;
      })}
    </Tuiles>
  );
}
function PageResultat({ r, lecture = 'attend', sites = ['vinted'] }) {
  const aVinted = sites.includes('vinted'), aEbay = sites.includes('ebay');
  if (lecture !== 'lu') {
    return (
      <Groupe attrs={{ 'data-prr-attend': lecture }}>
        <Rangee titre={tr(lecture === 'passu' ? 'dm.etat.passu' : 'pres.attend')} sousTitre={lecture === 'passu' ? '' : tr(aVinted ? 'pres.attendSous' : 'pres.attendSousEbay')} sousLignes={2}
          icone={lecture === 'passu' ? null : <span className="pl-pouls is-actif" aria-hidden="true"/>} attrs={{ role: 'status' }}/>
      </Groupe>
    );
  }
  // r absent : la lecture de SES chiffres est en route (des squelettes, jamais 0)
  const deux = aVinted && aEbay;
  const art = r ? r.articles : undefined;
  return (
    <>
      {aVinted ? <TuilesChiffres liste={CHIFFRES_PAGE} c={(r && r.chiffres) || {}} site="vinted" titre={deux ? NOM_SITE.vinted : ''}/> : null}
      {aEbay ? <TuilesChiffres liste={CHIFFRES_EBAY} c={(r && r.chiffresEbay) || {}} site="ebay" titre={deux ? NOM_SITE.ebay : ''}/> : null}
      {/* Un article, plusieurs sites : réunis par IDENTITÉ (N°, lien posé), jamais par titre (§5). */}
      {deux ? <Groupe titre={tr('pres.art.groupe')} attrs={{ 'data-prr-articles': art === undefined ? 'lecture' : art === null ? 'passu' : String(art.deux.n) }}>
        <Rangee titre={tr('pres.art.deux')} valeur={art === undefined ? '…' : art === null ? '—' : texteChiffre(art.deux, { fmtNombre: (n) => nombre(n), tr }).texte} valeurForte={!!art}
          attrs={{ 'data-prr-deux': art ? String(art.deux.n) : '', 'data-au-moins': art && art.deux.auMoins ? '1' : undefined }}/>
        {art && art.exemples.map((x, k) => (
          <Rangee key={x.numero || x.titre || k} titre={x.titre || tr('pres.art.sansTitre')} sousTitre={(x.numero ? tr('pres.art.numero', { n: x.numero }) + ' · ' : '') + NOM_SITE.vinted + ' · ' + NOM_SITE.ebay}
            attrs={{ 'data-prr-article': x.numero || '' }}/>
        ))}
      </Groupe> : null}
      {r ? <Groupe titre={tr('pres.peut.groupe')} attrs={{ 'data-prr-actions': (r.actions || []).length }}>
        {(r.actions || []).length ? r.actions.map((a) => (
          <Rangee key={a.cle} titre={tr('pres.a.' + a.cle, { n: a.n })} lignes={2} sousLignes={2}
            sousTitre={a.quota != null ? tr('pres.offres.' + a.cle + (a.n <= a.quota ? 'Tout' : ''), { q: a.quota, n: a.n, nom: tr(cleNomOffre('extension')) }) : ''}
            attrs={{ 'data-prr-action': a.cle, 'data-n': a.n, 'data-gratuit': a.gratuit }}/>
        )) : <Rangee titre={tr('pres.rien')} sousTitre={tr(aVinted ? 'pres.rienSous' : 'pres.rienSousEbay')} sousLignes={2} attrs={{ 'data-prr-action': 'rien' }}/>}
      </Groupe> : null}
    </>
  );
}

// ── 5. Le premier import ───────────────────────────────────────────────────────────────────
function PageHistorique({ h }) {
  const pct = h.etat === 'fait' ? 100 : h.n != null && h.N ? Math.max(0, Math.min(100, Math.round((h.n / h.N) * 100))) : null;
  const phrase = h.etat === 'fait' ? tr('dm.hist.fini')
    : h.etat === 'inutile' ? tr('dm.hist.inutile')
      : h.etat === 'passu' ? tr('dm.etat.passu')
        : h.souci ? tr('dm.hist.souci')
          : h.etat === 'encours' && h.n != null ? (h.N != null ? tr('dm.hist.surN', { n: h.n, N: h.N }) : tr('dm.hist.n', { n: h.n }))
            : h.etat === 'encours' ? tr('dm.etat.encours') : tr('dm.hist.attend');
  return (
    <Groupe titre={tr('dm.hist.groupe')} attrs={{ 'data-dm-hist': h.etat, 'data-dm-hist-n': h.n == null ? '' : h.n, 'data-dm-hist-total': h.N == null ? '' : h.N }}>
      {h.etat === 'encours' || h.etat === 'fait'
        ? <div className="dm-progres"><Progression pct={pct} texte={tr('dm.hist.ligne')} detail={phrase}/></div>
        : <Rangee titre={tr('dm.hist.ligne')} sousTitre={phrase} sousLignes={2} ton={h.etat === 'afaire' ? 'ambre' : 'neutre'}/>}
    </Groupe>
  );
}

// ── 6. Tout est prêt ───────────────────────────────────────────────────────────────────────
function PagePret({ etats, aFaire, onAller, onImporter, telephone = false, sites = [], onGeste = null }) {
  const h = etats.historique;
  const import12 = h && h.etat !== 'inutile';
  // (23 déc.) Les premiers gestes utiles : trois au plus, selon SES sites, ceux de l'extension seulement si elle répond.
  const visP = sommaireVisible(aFaire, etats);   // trois étapes visibles au plus, ici aussi
  const gestes = onGeste ? premiersGestes({ sites, extensionLa: !!(etats.extension && etats.extension.etat === 'fait') }) : [];
  return (
    <>
      {gestes.length ? (
        <Groupe titre={tr('dm.gestes.groupe')} attrs={{ 'data-dm-gestes': gestes.map((g) => g.cle).join(',') }}>
          {gestes.map((g) => <Rangee key={g.cle} titre={tr('dm.gestes.' + g.cle)} fin="chevron" onClick={() => onGeste(g.tab)} attrs={{ 'data-dm-geste': g.cle }}/>)}
        </Groupe>
      ) : null}
      <Groupe titre={tr('dm.pret.groupe')} attrs={{ 'data-dm-pret': aFaire.filter((e) => !fait(etats[e])).length }} pied={visP.apres ? tr('dm.sommaire.apres', { n: visP.apres }) : ''}>
        {visP.faites.length ? <Rangee titre={tr('dm.sommaire.faites', { n: visP.faites.length })} sousTitre={visP.faites.map(court).join(' · ')} pastille={<Pastille ton="neutre">{tr('dm.etat.fait')}</Pastille>}
          attrs={{ 'data-dm-faites-ligne': visP.faites.join(',') }}/> : null}
        {visP.montrees.map((e) => (
          <Rangee key={e} titre={court(e)} pastille={<EtatEtape x={etats[e]}/>} fin={fait(etats[e]) ? null : 'chevron'}
            onClick={fait(etats[e]) ? null : () => onAller(e)} attrs={{ 'data-dm-reste': e, 'data-etat': etats[e] ? etats[e].etat : 'afaire' }}/>
        ))}
      </Groupe>
      {/* (1er janv.) UN seul groupe « Quand tu veux » pour tout ce qui n'est pas une étape (cinq groupes d'une rangée avant) :
          VRM sur l'écran d'accueil (24 déc., jamais poussée à l'ordinateur sans invite), l'étiquetage (21 déc.), son tableur
          (11 déc., une première donnée même sans extension) et le premier import, qui se fait SEUL (10 déc.) : tant qu'il n'a pas
          commencé il ne porte aucun « À faire », ce n'est pas à lui de le faire. */}
      {etats.etiquetage || (etats.ecran && etats.ecran.etat === 'afaire') || import12 || onImporter ? (
        <Groupe titre={tr('pl.pret.plusTard')} attrs={{ 'data-dm-plus-tard': '' }}>
          {etats.ecran && etats.ecran.etat === 'afaire' ? <Rangee titre={tr('dm.court.ecran')} sousTitre={tr('dm.ecran.phrase')} fin="chevron"
            onClick={() => onAller('ecran')} attrs={{ 'data-dm-reste': 'ecran', 'data-etat': 'afaire' }}/> : null}
          {etats.etiquetage ? <Rangee titre={tr('dm.court.etiquetage')} sousTitre={tr('dm.sommaire.etiquetage')} sousLignes={2} pastille={fait(etats.etiquetage) ? <EtatEtape x={etats.etiquetage}/> : null} fin="chevron"
            onClick={() => onAller('etiquetage')} attrs={{ 'data-dm-reste': 'etiquetage', 'data-etat': etats.etiquetage.etat }}/> : null}
          {onImporter ? <Rangee titre={tr('dm.sans.importer')} sousTitre={tr('dm.sans.importerSous')} fin="chevron" onClick={onImporter} attrs={{ 'data-dm-sans': 'importer', 'data-dm-premiere': '' }}/> : null}
          {import12 ? <Rangee titre={tr('dm.court.historique')} sousTitre={tr('dm.sommaire.historique')} sousLignes={2} pastille={h && h.etat === 'afaire' ? null : <EtatEtape x={h}/>} fin="chevron"
            onClick={() => onAller('historique')} attrs={{ 'data-dm-import': h ? h.etat : '' }}/> : null}
        </Groupe>
      ) : null}
      {/* (22 déc., parcours-inconnu, Julien) Les fonctions IA : ordinateur avec Chrome, dit ici, une fois. */}
      <IaOrdinateur telephone={telephone}/>
    </>
  );
}

// ── L'ÉCRAN ────────────────────────────────────────────────────────────────────────────────
// `etape` : null = le sommaire ; sinon la page poussée. `ext` : l'état EN DIRECT de l'extension
// (etatExtensionDirect) ; `navExt` : la règle de la page Extension (phrase, geste) ; `inst` :
// installationIci ; `captes` : comptesCaptes ; `etiquetage` : le réglage (EtiquetageReglage) déjà branché.
export default function Demarrage({
  etape = null, etats, ext, navExt = null, inst, pageExt = '', captes = {}, sites = ['vinted'], telephone = false,
  plateformesDepart = [], etiquetage = null, prenom = '', accueil = false, accueilForce = false, onAccueil = null, email = '', donnees = null, abo = null, resultat = null,
  onAller, onPlusTard, onFin, onGeste = null, onChoisirPlateformes, onChoisirOffre = null, onPayer = null, onBrancher, onExemple, onEbay, onDetailsExtension, onImporter = null,
}) {
  const zipDeja = useZipPris();   // (31 déc.) le paquet est déjà téléchargé dans cet onglet
  useLangue();
  const [choix, setChoix] = React.useState(() => (plateformesDepart && plateformesDepart.length ? plateformesDepart : ['vinted']));
  const [erreur, setErreur] = React.useState('');
  // (21 déc.) L'offre cochée : SON choix rangé, sinon l'offre que le serveur montre, sinon Gratuit (le défaut, sans carte).
  const offreEtat = (etats && etats.offre) || { etat: 'encours', actuelle: null, voulue: null };
  const [offreChoix, setOffreChoix] = React.useState(() => offreEtat.voulue || (offreEtat.actuelle && offreEtat.actuelle !== 'gratuit' ? offreEtat.actuelle : 'gratuit'));
  // Le serveur montre une offre payante vivante (payée ailleurs, ou au retour de Stripe) : elle est cochée.
  React.useEffect(() => { if (offreEtat.etat === 'fait' && offreEtat.actuelle && offreEtat.actuelle !== 'gratuit') setOffreChoix(offreEtat.actuelle); }, [offreEtat.etat, offreEtat.actuelle]);
  const [occupe, setOccupe] = React.useState(false);
  // (24 déc.) La réponse à l'invite native (« accepte » · « refuse ») : refusée, l'invite ne revient pas ⇒ les gestes à la main.
  const [ecranRes, setEcranRes] = React.useState(null);
  const modeEcranBrut = etats && etats.ecran ? etats.ecran.mode : null;
  const modeEcran = modeEcranBrut && modeEcranBrut.geste === 'invite' && ecranRes === 'refuse' ? { ...modeEcranBrut, geste: modeEcranBrut.appareil === 'android' ? 'menu' : 'barre' } : modeEcranBrut;
  // La bienvenue du robot n'est possible que si le parcours s'OUVRE sur le sommaire (repris à une étape ⇒ jamais : il a déjà commencé).
  const [accueilIci] = React.useState(() => !etape);
  const titreRef = React.useRef(null);
  const corpsRef = React.useRef(null);
  React.useEffect(() => { setErreur(''); try { if (corpsRef.current) corpsRef.current.scrollTop = 0; titreRef.current && titreRef.current.focus({ preventScroll: true }); } catch (_) {} }, [etape]);
  React.useEffect(() => { if (plateformesDepart && plateformesDepart.length) setChoix(plateformesDepart); }, [plateformesDepart && plateformesDepart.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sur « Tu vends où ? », le compte suit SON choix en direct (eBay seul coché ⇒ « Étape 1 sur 3 ») : jamais « sur 4 » puis « 2 sur 3 ».
  const A_FAIRE = etape === 'plateformes' ? etapesPourSites(choix) : etapesMontrees(etats);
  const ebaySeul = sites.length > 0 && sites.every((x) => x === 'ebay');
  // Une page qui ne sert pas à ce vendeur (arrivé par une position rangée, ou ses sites ont changé) : on passe à la suivante.
  const inutileIci = !!(etape && etape !== 'pret' && etats[etape] && etats[etape].etat === 'inutile');
  React.useEffect(() => { if (inutileIci) aller(suivanteMontree(etape, etats)); }, [inutileIci, etape]); // eslint-disable-line react-hooks/exhaustive-deps
  const i = etape ? A_FAIRE.indexOf(etape) : -1;
  const suivante = etape ? (etape === 'pret' ? null : suivanteMontree(etape, etats)) : null;
  const aller = (e) => { if (onAller) onAller(e); };
  // (22 déc., premier résultat) « Commencer » / « Reprendre » n'ouvrent jamais l'offre avant le premier résultat LU (`avantOffre`).
  const premiere = avantOffre(A_FAIRE.find((e) => !fait(etats[e])) || 'pret', etats);
  const premiereVue = premiere === 'pret' && ecranAPousser(etats) ? 'ecran' : premiere;   // (24 déc.) l'écran d'accueil, une fois, avant « Tout est prêt »
  const lectureResultat = etats.resultat ? (etats.resultat.etat === 'fait' ? 'lu' : etats.resultat.etat === 'passu' ? 'passu' : etats.resultat.etat === 'inutile' ? 'inutile' : 'attend') : 'attend';
  // Dès que la première lecture ABOUTIT pendant qu'il regarde ses comptes, le premier résultat s'ouvre seul (une fois).
  const vuSansLecture = React.useRef(false);
  React.useEffect(() => {
    if (etape !== 'comptes') { vuSansLecture.current = false; return undefined; }
    if (lectureResultat !== 'lu') { vuSansLecture.current = true; return undefined; }
    if (!vuSansLecture.current) return undefined;
    vuSansLecture.current = false;
    const t = setTimeout(() => aller('resultat'), 1200);
    return () => clearTimeout(t);
  }, [etape, lectureResultat]); // eslint-disable-line react-hooks/exhaustive-deps
  // Sur un téléphone sans extension (Safari, Chrome d'Android), ouvrir un site d'ici ne capte rien : la rangée ne mène nulle part.
  const ouOuvrir = !telephone || ext.etat === 'fait';

  // LE plein de la page.
  let plein = { libelle: tr('dm.continuer'), faire: () => aller(suivante) };
  if (!etape) plein = { libelle: tr(premiere === A_FAIRE[0] && !fait(etats[A_FAIRE[0]]) ? 'dm.commencer' : 'dm.reprendre'), faire: () => aller(premiereVue) };
  if (etape === 'plateformes') plein = { libelle: tr('dm.continuer'), faire: async () => {
    if (!choix.length) { setErreur(tr('dm.plateformes.aucun')); return; }
    setOccupe(true); const ok = onChoisirPlateformes ? await onChoisirPlateformes(choix) : true; setOccupe(false);
    if (ok === false) { setErreur(tr('dm.pasEcrit')); return; }
    // (10 déc.) La suite se juge sur les sites QU'IL VIENT de choisir (eBay seul ⇒ pas d'extension), pas sur l'état d'avant.
    aller(etapesPourSites(choix)[1] || 'pret');
  } };
  if (etape === 'offre') {
    const nom = tr(cleNomOffre(offreChoix));
    if (offreChoix === 'gratuit') plein = { libelle: offreEtat.etat === 'fait' && offreEtat.voulue === 'gratuit' ? tr('dm.continuer') : tr('pl.offre.continuerGratuit'), faire: async () => {
      setOccupe(true); const ok = onChoisirOffre ? await onChoisirOffre('gratuit') : true; setOccupe(false);
      if (ok === false) { setErreur(tr('dm.pasEcrit')); return; }
      aller(suivante);
    }, attrs: { 'data-pl-plein': 'gratuit' } };
    else if (offreEtat.etat === 'fait' && offreEtat.actuelle === offreChoix) plein = { libelle: tr('dm.continuer'), faire: () => aller(suivante) };
    else plein = { libelle: tr('pl.offre.choisir', { nom }), faire: async () => {
      setOccupe(true); const ok = onChoisirOffre ? await onChoisirOffre(offreChoix) : true; setOccupe(false);
      if (ok === false) { setErreur(tr('dm.pasEcrit')); return; }
      if (onPayer) onPayer(offreChoix);
    }, attrs: { 'data-pl-plein': offreChoix } };
  }
  if (etape === 'extension' && !fait(ext)) {
    if (navExt && navExt.geste === 'brancher' && onBrancher) plein = { libelle: tr('dm.ext.brancher'), faire: onBrancher };
    // (12 déc.) UN bouton, le même mot partout : « Ajouter l'extension » — la fiche de la boutique, sinon le paquet.
    else if (inst.mode === 'boutique') plein = { libelle: tr('dm.ext.ajouter'), href: inst.lien, nouvel: true, attrs: { 'data-ajouter-extension': 'boutique' } };
    else if (inst.mode === 'zip') plein = { libelle: tr(zipDeja ? 'dm.zip.encore' : 'dm.ext.ajouter'), href: inst.lien || LIENS_EXTENSION.zip, telecharger: true, onClic: noterZipPris, secondaire: zipDeja, attrs: { 'data-ajouter-extension': 'paquet', 'data-dm-zip-encore': zipDeja ? '' : undefined } };
    else if (inst.mode === 'orion') plein = { libelle: tr('dm.ext.fichierOrion'), href: inst.lien };
    else if (inst.mode === 'orion-app') plein = { libelle: tr('dm.ext.installerOrion'), href: inst.lien, nouvel: true };
  }
  // (22 déc.) Sa première lecture a abouti : LE geste de la page est de voir ce qu'elle a ramené.
  if (etape === 'comptes' && lectureResultat === 'lu' && (sites.includes('vinted') || sites.includes('ebay'))) plein = { libelle: tr('pres.voir'), faire: () => aller('resultat'), attrs: { 'data-prr-voir': '' } };
  else if (etape === 'comptes' && ouOuvrir) {
    const manque = sites.find((s) => s !== 'ebay' && captes[s] && captes[s].etat === 'afaire');
    if (manque) plein = { libelle: tr('dm.comptes.ouvrir', { domaine: DOMAINE[manque] }), href: LIEN_SITE[manque], nouvel: true };
  }
  // (10 déc.) eBay à relier et rien d'autre à ouvrir : LE geste de la page est « Relier mon compte eBay » (jamais « Continuer »).
  if (etape === 'comptes' && !plein.href && onEbay && sites.includes('ebay') && captes.ebay && captes.ebay.etat === 'afaire') {
    plein = { libelle: tr('dm.comptes.relierEbay'), faire: onEbay, geste: true };
  }
  if (etape === 'resultat') plein = { libelle: tr('dm.continuer'), faire: () => aller(suivanteMontree('resultat', etats)), attrs: { 'data-prr-suite': suivanteMontree('resultat', etats) } };
  if (etape === 'ecran' && modeEcran && modeEcran.geste === 'invite') plein = { libelle: tr('dm.ecran.installer'), geste: true, attrs: { 'data-dm-ecran-installer': '' }, faire: async () => {
    const r = await lancerInvite(); setEcranRes(r === 'absente' ? 'refuse' : r);
    if (r === 'accepte') setTimeout(() => aller('pret'), 1400);
  } };
  if (etape === 'pret') plein = { libelle: tr('dm.pret.ouvrir'), faire: () => onFin && onFin() };

  const titre = !etape ? (prenom ? tr('dm.titrePrenom', { prenom }) : tr('dm.titre'))
    : etape === 'pret' ? tr(A_FAIRE.every((e) => fait(etats[e])) ? 'dm.pret.titre' : 'dm.pret.titrePresque')
      : etape === 'comptes' && ebaySeul ? tr('dm.comptes.titreEbay') : etape === 'offre' ? tr('pl.offre.titre') : etape === 'resultat' ? tr('pres.titre') : etape === 'ecran' ? tr('dm.ecran.titre') : tr('dm.' + etape + '.titre');
  const phrase = !etape ? tr('dm.phrase', { n: A_FAIRE.length }) : etape === 'pret' ? ''
    : etape === 'comptes' && ebaySeul ? tr('dm.comptes.phraseEbay') : etape === 'offre' ? '' : etape === 'resultat' ? (lectureResultat === 'lu' ? tr(!sites.includes('vinted') ? 'pres.phraseEbay' : sites.includes('ebay') ? 'pres.phraseDeux' : 'pres.phrase') : '') : etape === 'ecran' ? tr('dm.ecran.phrase') : tr('dm.' + etape + '.phrase');
  // « Passer » : toujours là sur une étape (jamais bloquant), sauf quand le plein fait déjà la même chose (« Continuer »).
  const passer = etape && etape !== 'pret' && (plein.href || plein.geste || (etape === 'extension' && navExt && navExt.geste === 'brancher') || (etape === 'plateformes'))
    ? <Bouton variante="texte" onClick={() => aller(suivante)} attrs={{ 'data-pn-continuer': '', 'data-dm-passer': '' }}>{etape === 'plateformes' ? tr('dm.passer') : fait(etats[etape]) || (etape === 'extension' && fait(ext)) ? tr('dm.continuer') : etape === 'extension' && sites.some((x) => x === 'leboncoin' || x === 'vestiaire') ? tr('dm.plusTard') : tr('dm.passer')}</Bouton>
    : null;

  // (20 déc., premiers-pas-sites) La bienvenue du robot, une fois, avant le sommaire : « Choisir mes sites » mène à
  // « Tu vends où ? », « Passer » au sommaire. Les deux la notent vue (la coque range).
  if (accueil && (accueilForce || (accueilIci && !etape))) return <AccueilSites prenom={prenom} onChoisir={() => { if (onAccueil) onAccueil('choisir'); aller('plateformes'); }} onPasser={() => { if (onAccueil) onAccueil('passer'); }}/>;
  return (
    <div className="dm" role="dialog" aria-modal="true" aria-labelledby="dm-titre" data-parcours-nouveau="" data-demarrage="" data-pn-etape={etape || 'sommaire'}
      data-pn-rang={i >= 0 ? `${i + 1}/${A_FAIRE.length}` : etape === 'pret' ? 'pret' : etape === 'resultat' ? 'resultat' : etape === 'ecran' ? 'ecran' : 'sommaire'}>
      <header className="dm-barre">
        <span className="dm-barre-gauche">
          {etape ? <button type="button" className="dm-retour" data-dm-retour="" onClick={() => aller(null)}><span className="dm-chevron" aria-hidden="true"/>{tr('dm.court.sommaire')}</button> : null}
        </span>
        <span className="dm-barre-titre" aria-hidden="true">{i >= 0 ? tr('dm.rang', { n: i + 1, total: A_FAIRE.length }) : ''}</span>
        <span className="dm-barre-droite">
          {etape !== 'pret' ? <button type="button" className="dm-lien" data-pn-plus-tard="" onClick={() => onPlusTard && onPlusTard()}>{tr('dm.plusTard')}</button> : null}
        </span>
      </header>
      {/* (10 déc., v4) La progression en fins segments sous la barre : un par étape de CE vendeur, faits et courant pleins. */}
      {i >= 0 ? <div className="dm-segments" aria-hidden="true" data-dm-segments={A_FAIRE.length}>
        {A_FAIRE.map((e, k) => <span key={e} className={k <= i ? 'is-plein' : ''}/>)}
      </div> : null}
      <div className="dm-corps" ref={corpsRef} key={etape || 'sommaire'}>
        <div className="dm-colonne">
          <h1 id="dm-titre" className={etape === 'offre' ? 'dm-titre vrm-sr-seul' : 'dm-titre'} tabIndex={-1} ref={titreRef}>{titre}</h1>
          {phrase ? <p className="dm-phrase">{phrase}</p> : null}
          {!etape ? <Sommaire etats={etats} aFaire={A_FAIRE} ebaySeul={ebaySeul} onAller={aller} onExemple={onExemple}/> : null}
          {etape === 'plateformes' ? <PagePlateformes choix={choix} setChoix={setChoix} erreur={erreur} email={email}/> : null}
          {etape === 'offre' ? <PageOffre offre={offreEtat} choix={offreChoix} setChoix={setOffreChoix} abo={abo}/> : null}
          {etape === 'offre' && erreur ? <p className="dm-erreur" role="alert">{erreur}</p> : null}
          {etape === 'extension' ? <PageExtension sites={sites} ext={ext} navExt={navExt} inst={inst} pageExt={pageExt} onBrancher={onBrancher} onDetails={onDetailsExtension} onEbay={onEbay} onImporter={onImporter}/> : null}
          {etape === 'comptes' ? <PageComptes sites={sites} captes={captes} ouOuvrir={ouOuvrir} onEbay={onEbay} donnees={donnees}/> : null}
          {etape === 'resultat' ? <PageResultat r={resultat} lecture={lectureResultat} sites={sites}/> : null}
          {etape === 'etiquetage' ? <div className="dm-etiquetage" data-dm-etiquetage={etats.etiquetage ? etats.etiquetage.etat : ''}>{etiquetage}</div> : null}
          {etape === 'historique' ? <PageHistorique h={etats.historique}/> : null}
          {etape === 'ecran' ? <PageEcran mode={modeEcran} resultat={ecranRes}/> : null}
          {etape === 'pret' ? <PagePret etats={{ ...etats, extension: ext }} aFaire={A_FAIRE} onAller={aller} onImporter={onImporter} telephone={telephone} sites={sites} onGeste={onGeste}/> : null}
        </div>
      </div>
      <footer className="dm-pied">
        <div className="dm-colonne">
          {plein.href
            ? <a className="n-bouton dm-plein" data-n-variante={plein.secondaire ? 'teinte' : 'plein'} data-pn-plein="" {...(plein.attrs || {})} href={plein.href} onClick={plein.onClic} {...(plein.telecharger ? { download: '' } : {})} {...(plein.nouvel ? { target: '_blank', rel: 'noopener' } : {})}><span className="n-bouton-libelle">{plein.libelle}</span></a>
            : <Bouton variante="plein" chargement={occupe} onClick={plein.faire} attrs={{ 'data-pn-plein': '', ...(plein.attrs || {}) }}>{plein.libelle}</Bouton>}
          {passer}
        </div>
      </footer>
    </div>
  );
}
