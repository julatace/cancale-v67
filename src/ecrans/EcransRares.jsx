// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
import { ouvrirPanneau } from '../ouvrirPanneau.js';
import { chargerCssMenuV4, cssMenuV4Pret } from '../natif/cssArgentV4.js';
import { automatismesAllumes, GROUPES_AUTOMATISMES } from '../automatisationsEtat.js';
import { bleamDe as bleamDeAuto } from '../reglagesAutoLigne.js';   // (29 déc., revue automatisations n° 12) la règle UNIQUE des automatismes allumés
import { vcFloute } from '../flouCompte.js';
import { PastilleProfil, useNomCoque } from '../profil/MenuProfil.jsx';
import { revenirSurOnglet } from '../defilementNavigation.js';
import React, { useState, useEffect, Suspense } from 'react';
import { lazySur } from '../chargementSur.js';
import { useNbPublications } from '../enAttente/publicationsEntree.jsx';
import { montant } from '../format.js';
import { idsNiveau1 } from '../navigation/espaces.js';
import { L } from '../libelles.js';
import { resiliationDirecteVisible } from '../abonnement/resilierDirect.js';
import { gesteEmailMontre } from '../abonnement/porteApp.js';
import { montrerIleOffreApp } from '../abonnement/ileOffre.js';
import { valeurChiffre, sansCompteSur } from '../design/carteChiffres.js';
import { useArgentLarge } from '../natif/ecrans/argentQuestion.js';
import { useDesignV2 } from '../designV2/reglage.js';
import * as Natif from '../natif/index.js';
import { tr } from '../i18n/index.js';
import { AUTH, AchatsSiteLazy, Bouton, BoutonComptesArgent, C, CE_QUE_VOIT_UN_MEMBRE, DEMANDE_ADRESSES, DEMANDE_SAISIE_PRIX, EQUIPE_NON_INSTALLE_AIDE, EQUIPE_NON_INSTALLE_GESTE_AIDE, Icon, LiveStatsCarte, ONGLET_PARAMETRES, OUTILS_AUJOURDHUI, PhotoVinted, REGLES_CARTE, SUPABASE_URL, ScreenHead, VrmLogo, actionEquipe, boiteEquipe, cadreEquipe, casesPaiementCochees, demanderVue, enTeteSession, groupesMenu, lireBaseRelue, load, nomDuMenu, onCloudReady, ouvrirCentreNotifs, ouvrirEntree, ouvrirResiliation, ouvrirStripe, poserMontants, poserPresentation, poserStream, save, sbAuth, seDeconnecter, useAbonnementLu, useCompteVcOuvert, useComptesARelier, useEcransVusTick, useEstProprietaire, useEtatActionsVu, useMontantsCaches, useNbNotifsNonLues, usePresentation, useProfilVendeur, useSourcesCarte, useStateCle, useStream, voyantApp } from '../App.jsx';
import { CaseCgv, TeteEquipe } from './PiecesEcrans.jsx';   // (28 déc., decoupe) sorties d'App.jsx, chargées avec cet écran

// ⟦← App.jsx #1⟧

import { GrilleMenu, CarteCompte } from '../natif/GrilleMenu.jsx';
// ⟦← App.jsx #4⟧ // (8 nov.) style de ./designV2/LigneConversation.jsx, gardé à sa place (son écran est chargé à la demande)
import { groupesParCompte as groupesParCompteV2, rangerEmails as rangerEmailsV2 } from "../designV2/messagesV2.js";
// ⟦← App.jsx #5⟧   // (27 déc.) le risque lié aux plateformes : une case à part au paiement
import { RecapPaiement } from '../abonnement/RecapPaiement.jsx';

// ⟦← App.jsx #2⟧
// (5 nov.) L'écran « E-mails » : boîte de réception + « Relier ma boîte » (src/BoiteEmails.jsx).
const BoiteEmails = lazySur(() => import("../BoiteEmails.jsx"));
// ⟦← App.jsx #3⟧
// ⟦→ ecrans/Comptabilite.jsx #109⟧
// (21 nov., lot journee-stats) Statistiques · Pilotage et Finances (7 · 30 · 90 j) : le morceau et son modèle (src/aujourdhui/pilotage.js).
// (11 déc., bugs-ordi) Pendant que son morceau arrive, le Pilotage tient SA place (un écran de haut au moins) : avant, rien n'était
// posé (fallback null) et ~1 000 px arrivaient d'un coup au-dessus de la vitrine — la page sautait (CLS 0,38, banc ordi-bugs-10dec X1).
const StatsPilotageV2Paresseux = lazySur(() => import("../aujourdhui/StatsBranche.jsx"));   // l'écran + son modèle (src/aujourdhui/modele.js)
const StatsPilotageV2 = function StatsPilotageV2(props) {
  return <Suspense fallback={<div className="n-ps-place" data-ps-place="" aria-hidden="true" style={{ minHeight: 'max(100vh, 1000px)' }}/>}><StatsPilotageV2Paresseux {...props}/></Suspense>;
};
// ⟦← App.jsx #6⟧
// (23 déc., navigation « comme Boursorama ») « Modifier les onglets » ouvre « Modifier la barre » du NIVEAU 1 (SA barre, `vrm_barres`).
const ouvrirModifierOnglets = () => { try { window.dispatchEvent(new CustomEvent('vrm:barre-modifier', { detail: { barre: 'n1' } })); } catch (_) {} };
// ⟦← App.jsx #7⟧   // (24 déc.) le Menu n'est jamais une place de la barre (plus de « Plus ») : pas de barre sous lui
// (29 déc., revue Menu n° 14) L'attente des sites (12 s au plus) se paie UNE fois par session, comme la barre du bas : le Menu est démonté
// dès qu'on le quitte, et son état local repartait à zéro à chaque ouverture (12 s de Menu vide à répétition, base lente).
const ATTENTE_MENU = { debut: 0, finie: false };
const ATTENTE_MENU_MS = 12000;
function EcranMenu({ tab, setTab, badges, sites, entreprise, streamVisible = false, etats = null, sombre = false, basculerSombre = null, attenteSites = false }) {
  useProfilVendeur(); useEcransVusTick(); useEtatActionsVu();
  // (28 déc., visuel3 — « tout doit être fixe ») Les grilles d'écrans dépendent des sites lus (le groupe « Sites » arrive avec eux) :
  // elles attendent ces sites, comme la barre du bas (au plus 12 s), puis se posent en une fois SOUS ce qui est déjà là. Avant, le
  // groupe s'insérait en tête des grilles et poussait le reste de 98 px au téléphone.
  const [attenteMenuFinie, poserAttenteMenuFinie] = React.useState(() => ATTENTE_MENU.finie);
  React.useEffect(() => {
    if (!attenteSites || ATTENTE_MENU.finie) return undefined;
    if (!ATTENTE_MENU.debut) ATTENTE_MENU.debut = Date.now();
    const reste = Math.max(0, ATTENTE_MENU_MS - (Date.now() - ATTENTE_MENU.debut));
    const t = setTimeout(() => { ATTENTE_MENU.finie = true; poserAttenteMenuFinie(true); }, reste);
    return () => clearTimeout(t);
  }, [attenteSites]);
  const menuEnAttente = !!attenteSites && !attenteMenuFinie;
  const aboMenu = useAbonnementLu();   // (22 déc., audit légal) « Résilier mon abonnement » à un abonnement vivant seul
  const nbNotifsMenu = useNbNotifsNonLues();   // (23 déc.) la rangée « Notifications · N » en tête
  const montants = useMontantsCaches();
  const presentation = usePresentation();
  const stream = useStream();
  const uid = (AUTH.user && AUTH.user.id) || '';
  const mail = String((AUTH.user && AUTH.user.email) || '').trim();
  // (13 déc., vidéo de Julien : le Menu disait le nom de la FACTURE — la raison sociale — et Paramètres « Julien ») Un seul nom de
  // la personne partout : son prénom (`vrm_prenom`, celui de la carte de Paramètres), sinon le nom de « Ma facture ». Banc : nom-partout.
  // (29 déc., revue Menu n° 11) Écrit par `nomCoque.texte` SEUL (la règle de `useNomCoque`, prénom d'abord) : « Masquer mon nom » allumé
  // ou pas encore lu ⇒ « Mon compte ». Avant, `prenomCoque ||` passait devant et affichait le prénom nom masqué.
  const prenomCoque = String(load('vrm_prenom', '') || '').trim();
  const nomCompte = prenomCoque || (entreprise && entreprise.nom) || '';
  const nomCoque = useNomCoque({ owner: uid, headers: enTeteSession, nom: nomCompte, email: mail });
  // (9 déc., onglets-au-choix ; 10 déc., barre eBay) SA barre : quand elle porte « Plus » (ou qu'eBay y a pris la place d'Argent), ce
  // Menu porte en tête ses écrans hors de la barre, et « Modifier ».
  const proprioMenu = useEstProprietaire();   // (22 déc., admin-visible) « Administration » en tête des Outils
  const nPubMenu = useNbPublications();
  const tousGroupes = groupesMenu({ tab, setTab, badges, sites, taille: 22, idsN1: idsNiveau1(), proprio: proprioMenu, nPub: nPubMenu });
  const groupePlus = tousGroupes.find((g) => g.cle === 'plus') || null;
  const groupes = tousGroupes.filter((g) => g !== groupePlus);
  const boutonModifier = <Natif.Bouton variante="texte" onClick={ouvrirModifierOnglets} className="n-grille-menu-action" attrs={{ 'data-onglets-modifier-ouvrir': 'plus' }}>{tr('onglets.modifier')}</Natif.Bouton>;
  void etats; void sombre; void basculerSombre;   // (9 déc., v4) plus dans le Menu : Paramètres les porte
  // (12 déc., lot apercu-net) `streamVisible` est de nouveau LU : le 9 déc. (v4) l'interrupteur Stream était montré à tous dans le
  // Menu (rangée entière touchable) alors que Julien l'avait voulu caché tant qu'il ne l'a pas choisi (6 nov.) ; allumé par
  // mégarde, il floutait l'aperçu des bordereaux sans rien dire au téléphone. Allumé, il reste visible pour l'éteindre.
  // (10 déc., budget de vitesse) sa feuille v4 arrive à l'ouverture (src/natif/cssArgentV4.js) : rien n'est dessiné sans elle.
  // (29 déc., revue Menu n° 17, 23) Ratée : un essai de plus tout seul, puis « pas pu se charger » + Réessayer (jamais un Menu sans styles).
  const [cssPret, poserCssPret] = React.useState(cssMenuV4Pret);
  const [cssEssai, poserCssEssai] = React.useState(0);
  const [cssRate, poserCssRate] = React.useState(false);
  React.useEffect(() => {
    if (cssPret) return undefined; let vivant = true;
    chargerCssMenuV4().catch(() => chargerCssMenuV4()).then(() => { if (vivant) poserCssPret(true); }, () => { if (vivant) poserCssRate(true); });
    return () => { vivant = false; };
  }, [cssPret, cssEssai]);
  if (!cssPret) return cssRate ? <div className="n-menu" data-n-menu="" data-n-menu-css-rate=""><Natif.Vide icone={<Icon name="cloudOff" size={40}/>} phrase={tr('menu.pasCharge')}
    action={<Natif.Bouton variante="secondaire" onClick={() => { poserCssRate(false); poserCssEssai((n) => n + 1); }} attrs={{ 'data-n-menu-reessayer': '' }}>{tr('menu.reessayer')}</Natif.Bouton>}/></div> : null;
  // (29 déc., revue Menu n° 7, 21) Les rangées des réglages, calculées AVANT le rendu : aucune ⇒ pas de groupe (une carte vide bordée
  // restait au pied du Menu). Elles ne dépendent pas des sites : elles ne les attendent plus (Stream ou Présentation allumés
  // s'éteignent d'un toucher dès l'ouverture, même base lente).
  const rangeesReglages = [
    resiliationDirecteVisible(aboMenu) ? <Natif.Rangee key="resilier" titre={tr('abo.resilierDirect')} icone={<Icon name="close" size={22}/>} fin="chevron" onClick={() => { revenirSurOnglet(); ouvrirResiliation(setTab); }} attrs={{ 'data-resilier-direct': 'telephone' }}/> : null,
    // (12 déc., parametres-propres) « Cacher les montants » et « Mode présentation » doublaient Paramètres → Apparence → Quand tu
    // filmes : comme le Stream (#2005), ils ne sont ici que ALLUMÉS (pour les éteindre d'un toucher).
    montants ? <Natif.Rangee key="montants" titre={tr('coque.cacherMontants')} icone={<Icon name="eyeOff" size={22}/>} interrupteur={{ actif: montants, onChange: (v) => poserMontants(v), attrs: { 'data-bouton-montants': '', 'data-montants-caches': montants ? '1' : '0' } }} attrs={{ 'data-n-plus-entree': 'montants' }}/> : null,
    streamVisible || stream ? <Natif.Rangee key="stream" titre={tr('natif.plus.stream')} icone={<Icon name="stream" size={22}/>} interrupteur={{ actif: stream, onChange: (v) => poserStream(v), attrs: { 'data-bouton-stream': '', 'data-stream-on': stream ? '1' : '0' } }} attrs={{ 'data-n-plus-entree': 'stream' }}/> : null,
    presentation ? <Natif.Rangee key="presentation" titre={tr('presentation.lib')} icone={<Icon name="presentation" size={22}/>} interrupteur={{ actif: presentation, onChange: (v) => poserPresentation(v), attrs: { 'data-bouton-presentation': '', 'data-presentation-on': presentation ? '1' : '0' } }} attrs={{ 'data-n-plus-entree': 'presentation' }}/> : null,
    // (9 déc., onglets-au-choix) Choisir les onglets de la barre du bas (comme « Modifier » de l'onglet Plus d'iPhone).
    // (19 déc., sans-doublons) Quand « Autres écrans » porte déjà « Modifier » en tête (le même geste), la rangée se tait (pendant
    // l'attente des sites, « Autres écrans » n'est pas encore là : la rangée attend avec lui, pour ne pas paraître puis partir).
    menuEnAttente || groupePlus ? null : <Natif.Rangee key="onglets" titre={tr('onglets.reglage.lib')} icone={<Icon name="ongletsBas" size={22}/>} fin="chevron" onClick={ouvrirModifierOnglets} attrs={{ 'data-n-plus-entree': 'onglets', 'data-onglets-modifier-ouvrir': 'menu' }}/>,
  ].filter(Boolean);
  return (
    <div className="n-menu n-menu-v4" data-n-menu="" data-n-feuille-plus="" data-onglets-plus={groupePlus ? '1' : '0'}>
      {/* (26 déc.) À l'ordinateur, le nom de l'écran sur la ligne du haut (au téléphone, la coque l'écrit). */}
      <h1 className="ro-menu-titre">{nomDuMenu()}</h1>
      {/* (26 déc.) Deux colonnes à l'ordinateur (les écrans · le compte et l'état) ; au téléphone, l'ordre d'avant (CSS `order`). */}
      <div className="ro-menu-cote">
      {/* (23 déc., finitions — décision réversible) Le centre de notifications en tête du Menu : 2 touchers au téléphone (rond grille,
          puis cette rangée) au lieu de 3 par Paramètres. Le nombre vient de la même source que la cloche ; rien à 0 ni pas su.
          (22 déc., recherche-unique) LA recherche de VRM, atteignable de chaque onglet au téléphone (le rond du Menu est partout ;
          Aujourd'hui n'a pas de place pour une 4e icône — banc onglets-v3, 3 ronds au plus) : la même loupe que ⌘K.
          (29 déc., revue Menu n° 8) Les deux rangées de même nature dans UNE liste groupée (filet intérieur) : avant, deux cartes d'une
          ligne séparées par le voyant (trois boîtes empilées). Le voyant passe sous la carte du compte. */}
      <Natif.Groupe attrs={{ 'data-n-menu-notifs': String(nbNotifsMenu), 'data-n-menu-recherche': '' }}>
        <Natif.Rangee titre={nbNotifsMenu ? tr('menu.notifications') + ' · ' + (nbNotifsMenu > 99 ? '99+' : String(nbNotifsMenu)) : tr('menu.notifications')} icone={<Icon name="bell2" size={22}/>} fin="chevron"
          onClick={ouvrirCentreNotifs} attrs={{ 'data-n-plus-entree': 'notifications', 'data-menu-ouvrir-centre': '' }}/>
        <Natif.Rangee titre={tr('rechu.menu')} sousTitre={tr('rechu.menuSous')} icone={<Icon name="search" size={22}/>} fin="chevron" onClick={() => { try { window.dispatchEvent(new Event('vrm:recherche-ouvrir')); } catch (_) {} }} attrs={{ 'data-recherche-loupe': '', 'data-recherche-zone': '' }}/>
      </Natif.Groupe>
      <CarteCompte avatar={uid ? <PastilleProfil owner={uid} headers={enTeteSession} nom={nomCompte} email={mail} taille={40} className="vrm-sensible"/> : <Natif.Avatar compte={{ initiales: 'V' }} taille={40}/>}
        nom={<span className="vrm-sensible">{uid ? nomCoque.texte : tr('menu.compte')}</span>} sousTitre={tr('menu.parametres')}
        onChoisir={() => { revenirSurOnglet(); ouvrirEntree(ONGLET_PARAMETRES, setTab); }} attrs={{ 'data-n-plus-entree': 'settings', 'data-nav-entree': 'settings', 'data-profil-tete': '' }}/>
      {/* (19 déc., extension-etat-visible) l'état de l'extension, atteignable de chaque onglet : un toucher ⇒ sa feuille. */}
      <div className="n-voyant-menu" data-voyant-menu="">{voyantApp('pied')}</div>
      {/* (9 déc., maquette v4 23) Les interrupteurs ; le thème, la langue et la déconnexion sont dans Paramètres (Apparence, Mon
          compte) ; l'état de la synchronisation, dans « Tout va bien ? ». */}
      {rangeesReglages.length ? <Natif.Groupe attrs={{ 'data-n-menu-reglages': '' }}>{rangeesReglages}</Natif.Groupe> : null}
      </div>
      <div className="ro-menu-ecrans" data-n-menu-attente={menuEnAttente ? '' : undefined}>
      {menuEnAttente ? null : groupePlus ? <GrilleMenu key="plus" titre={groupePlus.titre} action={boutonModifier} tuiles={groupePlus.tuiles} attrs={{ 'data-n-menu-groupe': 'plus' }}/> : null}
      {menuEnAttente ? null : groupes.map((g) => <GrilleMenu key={g.cle} titre={g.titre} pied={g.pied} tuiles={g.tuiles.map((t) => ({ ...t, pastille: t.pastille }))} attrs={{ 'data-n-menu-groupe': g.cle }}/>)}
      </div>
    </div>
  );
}
// ⟦← App.jsx #8⟧

// (22 nov., choix n° 1 de Julien) STATISTIQUES D'UN COMPTE NEUF : l'ancien écran « Bienvenue » (logo, guide, « Déjà des
// données ? ») posé PAR-DESSUS les cartes vides de Statistiques est remplacé par UN état natif, un seul à la fois —
// la règle `etatStatsNouveau` (src/statsNouveau.js) : 'attente' (squelette), 'pasSu' (pas pu lire + Réessayer), 'vide'
// (le `Vide` : icône, une phrase, « Relier un compte »). La tête (titre et segments d'Argent) reste la même que l'écran plein.
function StatsNouveau({ etat, onNav, sousNav = null }) {
  return (
    <div className="vrm-finance-page vrm-statistiques-premium" data-espace="argent" data-stats-nouveau={etat} style={{padding:16,display:'flex',flexDirection:'column',gap:18}}>
      <ScreenHead titreCoque icon="euro" title={L.argent} phrase="dashboard" sous={sousNav ? <div className="vrm-stats-sous-nav" data-stats-sous-nav="">{sousNav}</div> : null}/>
      {etat === 'attente' ? <Natif.Attente forme="faits" n={4} colonnes={2}/>
        : etat === 'pasSu' ? <div className="ux-vide-hote" data-ux-vide=""><Natif.Vide icone={<Icon name="cloudOff" size={40}/>} phrase={tr('af.stats.pasSu')} detail={tr('af.stats.pasSuDetail')}
            action={<Bouton variante="secondaire" icone="sync" data-stats-reessayer="" onClick={() => { try { window.location.reload(); } catch (_) {} }}>{tr('af.stats.reessayer')}</Bouton>}/></div>
        : <div className="ux-vide-hote" data-ux-vide="" data-ux-vide-ecran="stats"><Natif.Vide icone={<Icon name="chart" size={40}/>} phrase={tr('af.stats.vide')} detail={tr('af.stats.videDetail')}
            action={onNav ? <Bouton variante="secondaire" icone="link" data-stats-relier="" onClick={() => onNav('vintedaccounts')}>{tr('uxr.vide.relier')}</Bouton> : null}/></div>}
    </div>
  );
}
// ⟦← App.jsx #9⟧
function AchatsVestiaire() {
  const [d, setD] = React.useState(undefined);   // undefined en cours · null pas su · objet
  const vcOuvert = useCompteVcOuvert();
  const relire = React.useCallback(async () => {
    // (1er nov.) Relue une fois sur un échec passager (`lireBaseRelue`).
    const j = await lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_achats&select=achats:data->achats,lecture:data->lecture`);
    if (!Array.isArray(j)) { setD(null); return; }
    const a = j[0] && j[0].achats;
    setD({ achats: a && typeof a === 'object' && !Array.isArray(a) ? a : null, lecture: (j[0] && j[0].lecture) || null });
  }, []);
  React.useEffect(() => { relire(); }, [relire]);
  React.useEffect(() => {
    const f = (e) => { const x = e && e.detail; if (x && x.type === 'maj' && x.quoi === 'vestiaire') relire(); };
    window.addEventListener('vrm:ext', f); return () => window.removeEventListener('vrm:ext', f);
  }, [relire]);
  // (20 nov.) La disposition des achats Vinted : `src/achats/AchatsSite.jsx` (chargé avec l'écran).
  // (20 nov., intégration 5.410) Le flou des achats d'un AUTRE compte Vestiaire (`vcFloute`, audit-regroupe-comptes S7) reste.
  return <AchatsSiteLazy site="vestiaire" d={d} floute={(v) => vcFloute(vcOuvert, v.compte)}/>;
}
// ⟦← App.jsx #10⟧   // (15 déc. soir) la section « Achats » de Ma journée
// ⟦→ ecrans/Comptabilite.jsx #249⟧
// (21 nov., lot journee-stats) STATISTIQUES · PILOTAGE ET FINANCES — la question au propriétaire (`valeurChiffre` sur les
// sources de la carte des chiffres : les MÊMES que Ma journée et Argent), les ventes de la coque et les outils de lecture ;
// le morceau (src/aujourdhui/StatsBranche.jsx) range tout par `statsFenetre` (src/aujourdhui/pilotage.js). Aucune règle ici.
function StatsPilotageApp({ liveStats, onNav, comptes = null, panelOff = null }) {
  const liveCoque = React.useContext(LiveStatsCarte);
  const live = liveStats || liveCoque;
  const S = useSourcesCarte(live);
  const valeurSel = React.useCallback((id, p, sel) => sansCompteSur(valeurChiffre(id, { id, p }, S, sel, REGLES_CARTE, Date.now()), S), [S]);
  const somme = (x) => (Math.abs(Number(x)) < 1000 ? montant(x) : montant(x, { centimes: 'jamais' }));
  // Les automatisations actives : LA règle de la rangée de Paramètres (src/automatisationsEtat.js), lue, jamais devinée.
  // (29 déc., revue automatisations n° 11, 12) LA règle de l'écran Automatismes, de Paramètres et du Menu (`automatismesAllumes` : les
  //    groupes du panneau ; « pas su » ⇒ null, la rangée se tait, jamais « 0 ») ; la rangée ouvre l'écran Automatismes de VRM.
  let auto = null; try { const nA = automatismesAllumes(load, bleamDeAuto); auto = nA == null ? null : { n: nA, sur: GROUPES_AUTOMATISMES.length }; } catch (_) { auto = null; }
  const large = useArgentLarge();
  const comptesLien = large && onNav ? <BoutonComptesArgent comptes={comptes} panelOff={panelOff} className="n-arg-comptes n-ps-comptes" onClick={() => onNav('vintedaccounts')}/> : null;
  return <StatsPilotageV2 valeurSel={valeurSel} live={live} outils={OUTILS_AUJOURDHUI} montant={somme} Icon={Icon} onNav={onNav} automatisations={auto} comptesLien={comptesLien}
    onSaisirPrix={() => { DEMANDE_SAISIE_PRIX.ouvrir(); }}
    onAutomatisations={() => { if (onNav) onNav('automatisations'); }}
    onDorment={() => { demanderVue('dorment'); if (onNav) onNav('cat_annonces'); }}/>;
}
// ⟦← App.jsx #11⟧
function AbonnementRequis({ info }) {
  const [occupe, setOccupe] = React.useState(false);
  const [msg, setMsg] = React.useState('');
  // Un prélèvement qui échoue depuis plus de 14 jours : l'abonnement existe
  // encore chez Stripe, on ne lui en vend pas un second — on l'envoie mettre
  // sa carte à jour (sinon « S'abonner » répondrait « tu es déjà abonné »).
  const impaye = !!(info && info.peutGerer && (info.statut === 'past_due' || info.statut === 'unpaid'));
  // ⚠️ LE PAIEMENT EST FERMÉ (revue du 11 octobre) : le prix réglé chez Stripe
  //    n'est pas celui des CGV (`prixConforme: false`), ou Stripe n'est pas
  //    branché. Le serveur refuserait le paiement (api/compte.js, 503
  //    `prix-cgv`) : la porte — second écran qui vend l'abonnement, comme la
  //    carte « Mon compte » (§11) — ne propose donc NI la case des CGV NI
  //    « S'abonner », et ne dit aucun prix. Elle disait « 12,99 € / mois » et
  //    menait au refus. Un impayé, lui, garde « Mettre à jour ma carte » (son
  //    abonnement existe : rien à voir avec le prix de l'offre).
  //    « Pas su » (`info` pas encore lu, `prixConforme: null`) ne ferme rien.
  // 22 oct. — et les mentions légales vides (`mentionsCompletes: false`) : même
  //    fermeture, même phrase générique (le détail n'est dit qu'au propriétaire).
  // ⚠️ 23 oct. (revue) — ET ILLISIBLES (`null`, un editeur.js mal écrit) : le
  //    serveur traite « pas su » comme FERMÉ (503 `mentions-legales`), la porte
  //    aussi. Elle proposait les deux cases et « S'abonner » sur un refus certain
  //    — le défaut de la revue du 11 octobre, refait sur l'état « pas su ».
  //    (≠ `prixConforme: null` : Stripe muet est passager et le serveur relit le
  //    prix au clic ; un fichier illisible le reste, le refus est certain.)
  const paiementFerme = !impaye && !!info && (info.prixConforme === false || info.configure === false || info.mentionsCompletes !== true);
  const [cases, setCases] = React.useState({ cgv: false, acces: false, risques: false });
  const cgv = casesPaiementCochees(cases);
  const agir = async () => {
    if (paiementFerme) return;
    if (!impaye && !cgv) { setMsg(tr('risque.casesPaiement')); return; }
    setOccupe(true); setMsg('');
    const m = await ouvrirStripe(impaye ? 'portail' : 'checkout', impaye ? null : { cgv: true, accesImmediat: true, risques: true, plan: 'pro' });   // (23 déc.) l'offre dont le prix est dit (RecapPaiement offre="pro")
    if (m) { setMsg(m); setOccupe(false); }
  };
  return (
    <div data-abonnement-requis="" style={{ minHeight: '100vh', background: C.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ width: '100%', maxWidth: 420, background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: '26px 22px', boxShadow: C.shadowLg || 'none' }}>
        <VrmLogo size={44} style={{ color: C.text }}/>
        <div style={{ fontSize: 20, fontWeight: 700, color: C.text, marginTop: 16, letterSpacing: -0.4 }}>{paiementFerme ? tr('auth.porte.fermee.titre') : 'Ton abonnement VRM'}</div>
        <div style={{ fontSize: 15, color: C.muted, marginTop: 8, lineHeight: 1.55 }} data-impaye={impaye ? '' : undefined} data-paiement-ferme={paiementFerme ? '' : undefined}>
          {impaye
            ? "Prélèvement échoué depuis 14 jours : VRM en pause. Mets ta carte à jour."
            : paiementFerme
              // (12 déc., premier-contact) Un inconnu lisait « Paiement pas encore ouvert » sous « Ton abonnement » :
              // il croyait devoir payer. Dit en clair : le compte existe, rien n'est prélevé, revenir plus tard.
              ? tr('auth.porte.fermee.phrase')
              // (23 déc., piège légal n° 5) Plus de prix calculé ICI (il disait le prix de la clé `vrm_mensuel`, et
              // « 3 jours gratuits » alors que le paiement n'ouvre plus d'essai chez Stripe depuis le 20 déc.) : le prix
              // PAYÉ est dit par `RecapPaiement`, juste avant le bouton, avec la remise que le serveur posera.
              : tr('porte.offre', { nom: tr('offres.nom.pro') })}
        </div>
        {/* (1er nov., vendeur neuf) L'essai (3 jours depuis le 15 déc.) que promettent les CGV se dit
            AUSSI sur la porte — `essaiDispo` vient du serveur (une règle, la même
            que la carte de Paramètres) : jamais annoncé s'il ne peut pas être tenu. */}
        {/* (23 déc.) « Essai gratuit une seule fois » retiré d'ici : ce bouton paie (mode=checkout, plus d'essai chez Stripe) ;
            l'essai sans carte se lance dans Réglages → Abonnement. */}
        {!paiementFerme && info && info.modeTest && <div style={{ fontSize: 12, color: C.muted, marginTop: 8 }}>Mode test : aucune vraie carte n'est débitée.</div>}
        {!impaye && !paiementFerme && <CaseCgv cases={cases} onChange={setCases} avecCode paiement/>}
        {!impaye && !paiementFerme && <RecapPaiement x={info} offre="pro" style={{ marginTop: 12 }}/>}
        {!paiementFerme && (
          <Bouton variante="primaire" plein disabled={occupe || (!impaye && !cgv)} data-sabonner="" onClick={agir}  style={{ marginTop: 18 }} title={!impaye && !cgv ? 'Coche d’abord les conditions de vente' : undefined}>
            {occupe ? 'Ouverture du paiement…' : (impaye ? 'Mettre à jour ma carte' : tr('offres20.sabonner'))}
          </Bouton>
        )}
        {msg && !paiementFerme && <div style={{ fontSize: 13, color: C.warn, marginTop: 8 }}>{msg}</div>}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, fontSize: 13 }}>
          <a href="/legal/cgv.html" target="_blank" rel="noopener noreferrer" style={{ color: C.muted }}>Conditions de vente</a>
          <Bouton variante="discret" onClick={() => { seDeconnecter({ question: false }); }}>Se déconnecter</Bouton>
        </div>
      </div>
    </div>
  );
}
// ⟦← App.jsx #12⟧
function EquipeSansAcces({ nonInstalle, onPropre }) {
  return (
    <div data-equipe-sans-acces={nonInstalle ? 'non-installe' : 'revoque'} style={cadreEquipe()}>
      <div style={boiteEquipe()}>
        <TeteEquipe titre={tr('td.t.colisDeLEquipe')} onPropre={onPropre}/>
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: '16px 18px', fontSize: 15, color: C.text, lineHeight: 1.55 }}>
          {nonInstalle ? <>{EQUIPE_NON_INSTALLE_AIDE}<div data-equipe-geste="aide" style={{ fontSize: 13, color: C.muted, marginTop: 6 }}>{EQUIPE_NON_INSTALLE_GESTE_AIDE}</div></> : "Plus d'accès aux colis de cette équipe. Invitation retirée ou quittée."}
        </div>
      </div>
    </div>
  );
}
function InvitationsEquipe({ invitations, uid, onPropre, onFait }) {
  const [occupe, setOccupe] = React.useState('');
  const [msg, setMsg] = React.useState('');
  const accepter = async (inv) => {
    setOccupe(inv.id); setMsg('');
    const r = await actionEquipe('accepter', { id: inv.id });
    setOccupe('');
    if (!r.ok) { setMsg(r.message); return; }
    onFait();
  };
  return (
    <div data-equipe-invitations="" style={cadreEquipe()}>
      <div style={boiteEquipe()}>
        <TeteEquipe titre={tr('td.t.tuEsInviteDans')} onPropre={onPropre}/>
        {invitations.map((inv) => (
          <div key={inv.id} data-invitation={inv.id} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: '16px 18px', marginBottom: 10 }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: C.text, overflowWrap: 'anywhere' }}>{inv.de || 'Un vendeur'} t'invite à préparer ses colis</div>
            <div style={{ fontSize: 13, color: C.muted, marginTop: 6, lineHeight: 1.5 }}>{CE_QUE_VOIT_UN_MEMBRE}</div>
            <button type="button" data-accepter={inv.id} disabled={!!occupe} onClick={() => accepter(inv)} style={{ marginTop: 12, border: 'none', background: C.accent, color: C.onAccent || '#fff', borderRadius: 12, padding: '11px 16px', fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
              {occupe === inv.id ? 'Acceptation…' : 'Accepter'}
            </button>
          </div>
        ))}
        {msg && <div data-equipe-msg="" style={{ fontSize: 13, color: C.warn, marginTop: 6 }}>{msg}</div>}
      </div>
    </div>
  );
}
// ⟦← App.jsx #13⟧
// ⟦→ ecrans/Reglages.jsx #45⟧
// ── « RELIER LA BOÎTE DE <COMPTE> » (6 nov., onglets C) ──────────────────────
// La règle des comptes muets (`etatEmailsComptes`, §11) projetée par src/relierCompte.js :
// les comptes dont les e-mails n'arrivent pas, avec LE geste. La preuve de la
// vérification : la date du dernier e-mail rangé AU NOM du compte (le même champ que
// la règle : `meta->>account` des lignes `email_*` et le journal), lue à la demande —
// deux lectures scalaires (une ligne, `limit=1`) et le journal (`data->entries`).
// Lecture ratée ⇒ `null` (pas su), jamais « relié ».
async function lireDernierEmailCompte(login) {
  const l = String(login || '').trim(); if (!l) return null;
  // Bornée (15 s) et annulable : une vérification est un GESTE, elle lit la base à neuf
  // (une lecture avec `signal` n'est jamais servie par le partage des lectures, src/lecturesPartagees.js).
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  const t = ac ? setTimeout(() => { try { ac.abort(); } catch (_) {} }, 15000) : null;
  const opt = ac ? { headers: sbAuth(), signal: ac.signal } : { headers: sbAuth() };
  try {
    const [r1, r2] = await Promise.all([
      fetch(`${SUPABASE_URL}/rest/v1/app_data?id=like.email_*&meta->>account=eq.${encodeURIComponent(l)}&select=at:meta->>receivedAt&order=meta->>receivedAt.desc.nullslast&limit=1`, opt),
      fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.email_journal&select=entries:data->entries`, opt),
    ]);
    if (!r1.ok || !r2.ok) return null;
    const a = await r1.json(), b = await r2.json();
    if (!Array.isArray(a) || !Array.isArray(b)) return null;
    let d = '';
    const prend = (v) => { const t = Date.parse(String(v || '')); if (Number.isFinite(t) && (!d || t > Date.parse(d))) d = new Date(t).toISOString(); };
    for (const x of a) prend(x && x.at);
    for (const e of ((b[0] && Array.isArray(b[0].entries)) ? b[0].entries : [])) if (e && String(e.account || '').trim() === l) prend(e.at);
    return d;
  } catch (_) { return null; } finally { if (t) clearTimeout(t); }
}
// ⟦← App.jsx #14⟧
// L'écran E-mails, avec les comptes à relier (en tête) et la demande venue d'ailleurs.
// (26 déc.) À 9,99 € (`portee` réduite) : le N° mène à l'offre Pro, seuls les gestes dont l'écran est ouvert se montrent, et « Ranger »
// (rangé dans la ligne `main`, que cette offre n'écrit pas) se tait plutôt que de se perdre.
function EcranEmails({ comptes, portee = 'complete', ...props }) {
  const reduit = portee === 'extension' || portee === 'ebay';
  const gesteMontre = React.useCallback((g) => gesteEmailMontre(portee, g), [portee]);
  const { liste, boites } = useComptesARelier(comptes);
  // La demande « Relier la boîte de <compte> » (Comptes liés, Colis, Ma journée) est servie une fois.
  // ⚠️ Consommée APRÈS le montage (effet), jamais dans l'initialiseur : au premier montage, l'écran
  //    (chargé à la demande) suspend et React rejoue l'initialiseur — la demande était déjà vidée.
  const [compteInitial] = useState(() => DEMANDE_ADRESSES.compte || '');
  useEffect(() => { DEMANDE_ADRESSES.compte = ''; const f = () => { DEMANDE_ADRESSES.compte = ''; }; window.addEventListener('vrm:relier-compte', f); return () => window.removeEventListener('vrm:relier-compte', f); }, []);
  // (17 nov., nouveau design) « Ranger » (glisser à gauche) : une marque synchronisée (`vrm_emails_ranges`, { id: date }),
  // jamais une suppression ; au retour du nuage, seule une valeur vide est remplacée. (20 déc., décision de Julien) Plus
  // d'« e-mails à rattacher » : la réclamation « C'est à moi » n'existe plus (la route la refuse, 410).
  const designV2 = useDesignV2();
  const [ranges, setRanges] = useStateCle('vrm_emails_ranges', () => load('vrm_emails_ranges', {}) || {});
  useEffect(() => onCloudReady(() => setRanges((v) => (v && Object.keys(v).length ? v : (load('vrm_emails_ranges', {}) || {})))), []);
  const ranger = React.useCallback((e, oui) => { setRanges((v) => { const n = rangerEmailsV2(v, e && e.id, oui); save('vrm_emails_ranges', n); return n; }); }, []);
  return <BoiteEmails {...props} {...(reduit ? { gesteMontre, onNum: () => montrerIleOffreApp(portee, 'garage') } : {})} Photo={PhotoVinted} aRelier={liste} boites={boites} compteInitial={compteInitial} lireDernier={lireDernierEmailCompte}
    ranges={designV2 && !reduit ? ranges : null} onRanger={designV2 && !reduit ? ranger : null}/>;
}
export { EcranMenu, StatsNouveau, StatsPilotageApp, EcranEmails, AchatsVestiaire, AbonnementRequis, EquipeSansAcces, InvitationsEquipe };
