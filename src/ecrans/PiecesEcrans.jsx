// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
import { lienCgv } from '../abonnement/lienLegal.js';   // (29 déc., revue abonnement) les CGV dans la langue de VRM
import { useTableTailles, nommerTailles } from '../famillesTailleLecture.js';
import { CreerVintedAgir } from '../agir/Agir.jsx';
import { phraseRisqueMessage, risquesMessage } from '../messageSur.js';
import { STYLE_FLOU } from '../flouCompte.js';
import { prixAchatSaisi } from '../prixAuNumerotage.js';
import { numerosABarrer, lienDe } from '../lienVestiaire.js';
import { MQ_TELEPHONE } from '../coque.js';
import React, { useState, Suspense } from 'react';
import { lazySur } from '../chargementSur.js';
import { createPortal } from 'react-dom';
import { Numero } from '../composants/Numero.jsx';
import { L } from '../libelles.js';
import { exempleActif } from '../modeExemple.js';
import { MarqueNouveau } from '../vu/Nouveaute.jsx';
import { photoArticle } from '../photosArticles.js';
import { boutiqueIci, mobileIci } from '../navigateurExtension.js';
import { CODE_TAPE as CODE_CREATEUR_TAPE, codeSaisi, lireVerdictCode, phraseVerdict } from '../abonnement/codePaiement.js';
import { comptesHorsTotauxLus } from '../rolesComptes.js';
import { LogoTransporteur } from '../PastilleTransporteur.jsx';
import Frise from '../design/Frise.jsx';
import { friseVenteFusion, ETAPES_VENTE_FUSION } from '../design/friseFusion.js';
import { ouvrirLigne, fermerLigne, lireLigne, attrsFicheLigne } from '../ficheLigne.js';
import DansFiche from '../DansFiche.jsx';
import { etapesBienDemarrer, preuveExtensionConnectee, bienDemarrerAMontrer, CLE_BIEN_DEMARRER, DEBUT_BIEN_DEMARRER, reglageMasque as reglageMasqueBD } from '../bienDemarrer/regle.js';
import { montrerIle } from '../natif/ile.js';
import { CLE_PREMIERE_LECTURE, premiereLectureADire, direPremiereLecture } from '../premiereLecture.js';
import * as Natif from '../natif/index.js';
import { ouvrirVisionneuse, galerieDe, origineVignette } from '../visionneuse.js';
import { CaseRisques } from '../abonnement/risques.jsx';
import { tr, heure as heureLangue, date as dateLangueCR, localeCourante } from '../i18n/index.js';
import { trj, useLangue } from '../i18n/react.js';
import { ROUTE_ADRESSE } from '../adresseReception.js';   // (30 déc., lancement) l'étape « ta boîte e-mail » de Bien démarrer
import { AUTH, Bouton, C, CartePremiersPas, ouvrirEmailsRelier, CompteVente, DEMANDE_REGLAGE_SOUS, EXT_ATTENDUE, FermeAuRetour, Icon, InfoPop, MicDictee, NAV, NotePaireCoque, PhotoVente, PhotoVinted, Pourquoi, VrmLogo, VuesVentes, __vmrPlusieurs, _dernieresLecturesPubliques, _lecturesPubliquesKO, aLaDemandeDiscret, classifyOrderStatus, cleNum, clesVenteStats, codePerime, compteEcarte, compteFourni, connexionExtensionVrm, dateCourteFr, dateMiseEnLigneMs, enTeteSession, etatRelais, extSait, fmt, gesteVrm, isCloudReady, lireExtrasRepartition, lireModelesRanges, load, montantCommande, onCloudReady, onVmrExt, save, seDeconnecter, texteSansBalises, toast, useComptesAutresSites, useEstProprietaire, useExtVivante, useSansSouris, useStateCle, useVcLocal, useVentesCoque, vcCarte, vcSetter, verifierMessageAvantEnvoi, viaOrdinateur, vmrExtPresent } from '../App.jsx';

// ⟦← App.jsx #1⟧ // (8 nov.) style de ./natif/GrilleMenu.jsx, gardé à sa place (son écran est chargé à la demande)   // (21 nov., onglets-menu) l'écran « Menu » en tuiles
import { AvecCssConversationV4 } from '../messages/v4Messages.js';
// ⟦← App.jsx #2⟧   // (9 déc.) la feuille v4 du « ⋯ » d'Achats, à la demande (budget de vitesse)
import { BoutonExtension, RangeeExtension, FeuilleExtension } from '../BoutonExtension.jsx';
// ⟦← App.jsx #3⟧
// ⟦→ ecrans/Comptabilite.jsx #7⟧
import {trierRecents,sansDate as convsSansDate,sansDoublons as convsSansDoublons,heureListe} from '../ordreConversations.js';
// ⟦← App.jsx #4⟧
// ⟦→ ecrans/GestesDifferes.js #2⟧
import RepartitionAnneau from '../RepartitionAnneau.jsx';
// ⟦← App.jsx #6⟧
// (19 nov., « VRM natif ») `design/ondulation.js` n'est plus importé : aucun anneau ne se pose au changement d'onglet.
// Importés ICI une fois pour les chantiers C à H (aucun n'a à retoucher cette ligne).
import { ChampRecherche } from "../composants/ChampRecherche.jsx";
// ⟦← App.jsx #7⟧
// ⟦→ ecrans/Comptabilite.jsx #63⟧
import {ResponsiveChatPortal, telFil} from "../ChatPortal.jsx";
// ⟦← App.jsx #8⟧   // (16 déc., premier-jour) UN accueil : la carte du parcours d'un nouveau se tait une fois « Premiers pas » en place
import BienDemarrer from '../bienDemarrer/BienDemarrer.jsx';
import Accompagnement from '../bienDemarrer/Accompagnement.jsx';
// ⟦← App.jsx #10⟧   // (21 nov., ext. 5.426) une paire vendue est retirée partout
import { BoutonTraduire } from '../TraduireLocal.jsx';

// ⟦← App.jsx #5⟧
// (28 nov., messages-parfaits) la photo de profil dans l'en-tête du fil — (main-vert) chargée avec le premier fil ouvert, sa feuille
// de style avec elle (le démarrage ne l'emporte plus, budget-vitesse) ; en attendant, un rond vide de la même taille.
const AvatarPersonne = lazySur(() => import('../messages/AvatarPersonne.jsx').then((m) => ({ default: m.AvatarPersonne })));
// (1er déc., lot parrainage-visible) « Invite un vendeur » — (2 déc., main-vert) chargée à la demande (budget de vitesse : la carte
// et parrainage.css hors du morceau App) ; l'attente ne montre rien (la carte arrive à sa place, en bas d'Aujourd'hui).
const CarteParrainage = lazySur(() => import('../parrainage/CarteParrainage.jsx'));
// ⟦← App.jsx #9⟧
// (17 nov., fiabilité-vitesse) à la demande, hors du morceau App : { MesModeles, InsererModele } (était importé en statique)
const InsererModele = aLaDemandeDiscret(() => import('../ModelesDescription.jsx').then((m) => ({ default: m.InsererModele })));
// ⟦← App.jsx #11⟧
// ⟦→ ecrans/Comptabilite.jsx #130⟧
// (20 nov., décision de Julien) « Créer sur Vinted » se fait dans l'extension : la feuille ne garde que la liste
// des fiches (lecture) et UN bouton qui ouvre le panneau sur ces N°. L'ancien atelier (src/CreerSurVinted.jsx) est retiré.
function FeuilleCreerVinted({ fiches, onFermer }) {
  const l = (fiches || []).filter((f) => f && f.numero);
  return <FeuilleExtension action="creerVinted" ids={l.map((f) => String(f.numero))} onFermer={onFermer} attrs={{ 'data-creer-vinted': l.length }}>
    {/* (24 nov., lot agir-tout) DEPUIS VRM, un brouillon par fiche, sur le compte choisi (la file, par la porte). */}
    <CreerVintedAgir fiches={l}/>
    <Natif.Groupe>{l.slice(0, 30).map((f) => <Natif.Rangee key={f.id || f.numero} titre={f.titre || tr('actionsExt.sansTitre')} plaque={<Natif.Plaque numero={f.numero}/>}/>)}</Natif.Groupe>
  </FeuilleExtension>;
}
// ⟦← App.jsx #12⟧
// ⟦→ ecrans/Reglages.jsx #21⟧
// La rangée de chips au-dessus d'une description (Leboncoin, eBay, brouillon de Republier).
// (9 déc., lot modeles-fiche-photo) `site` : la fiche est créée pour CE site — son modèle par défaut se pose dans une
// description vide (src/modelesSite.js).
function ChipsModeles({ valeur, surChange, champ, vars, site = '' }) {
  const [modeles, setModeles] = React.useState(() => lireModelesRanges());
  React.useEffect(() => { const f = () => setModeles(lireModelesRanges()); const off = onCloudReady(f); window.addEventListener('vrm:save', f); return () => { if (typeof off === 'function') off(); window.removeEventListener('vrm:save', f); }; }, []);
  return <InsererModele modeles={modeles} valeur={valeur} surChange={surChange} champ={champ} vars={vars} site={site}/>;
}
// ⟦← App.jsx #13⟧
// `false` · `'cache'` (la dernière connue sert) · `'passu'` (aucune connue).
const lecturesPubliquesKO = () => (_lecturesPubliquesKO ? (_dernieresLecturesPubliques ? 'cache' : 'passu') : false);
// ⟦← App.jsx #14⟧
// ── DE QUAND DATE LA LECTURE DU DRESSING, COMPTE PAR COMPTE (5.165) ─────────
// L'écran Annonces n'en disait RIEN : la lecture du 8 au soir de cinq comptes
// s'affichait comme l'état du 9 (§4.3, §5 : un chiffre qu'on ne peut pas
// vérifier est invendable). Il ne prévenait qu'au-delà de 7 JOURS, et seulement
// avec au moins deux comptes. ⇒ Au-delà de 30 min, on le DIT — une fois, au-
// dessus de la grille (§7), en nommant les comptes et l'heure, avec le geste
// vrai. Sans couleur : rien n'est cassé, c'est une date. Heure inconnue ⇒ on ne
// dit rien de ce compte (« pas su » ne vaut ni « à jour » ni « vieux »).
// ⚠️ REVUE DE LA 5.165 — 30 MIN ÉTAIT DU BRUIT PERMANENT. L'extension ne relit
//    que le compte ouvert dans Chrome : avec sept comptes, au bout d'une demi-
//    heure TOUS étaient « anciens », à chaque ouverture — une consigne qu'on ne
//    peut ni suivre ni faire disparaître (§7). Un compte est nommé quand :
//      · sa lecture a plus de 12 h (une suppression faite ailleurs — téléphone,
//        autre navigateur — n'y est peut-être pas ; mesuré : celle du 8 au soir
//        affichée le 9 à 18 h 40) ;
//      · OU l'extension l'a vu actif APRÈS cette lecture (ses ventes rangées plus
//        de 10 min après son dressing) : il est passé dessus, et le dressing n'a
//        pas été relu — c'est l'échec qu'il faut voir.
const DRESSING_FRAIS_MS = 12 * 3600 * 1000;
const DRESSING_ACTIVITE_MARGE_MS = 10 * 60 * 1000;
// (28 oct.) L'app fait relire les VENTES à chaque ouverture (commande `ventes`,
// toutes les 90 s au plus) : « ventes rangées après le dressing » ne prouve plus
// une visite sur Vinted. Mesuré : vendeurx_k « annonces lues il y a 24 min »
// signalé comme ancien. La règle d'activité ne joue qu'au-delà de 2 h.
const DRESSING_ACTIVITE_AGE_MIN_MS = 2 * 3600 * 1000;
// ⟦← App.jsx #15⟧
// (7 déc., revue textes/boutons) La même chose dans la langue affichée (heure et jour par la locale courante) :
// « il y a 5 min », « aujourd'hui à 14:05 », « hier à … », « le 3 déc. à … ».
const quandTr = (ts, maintenant = Date.now()) => {
  const d = new Date(Number(ts)); if (isNaN(d)) return '';
  const min = Math.round((maintenant - d.getTime()) / 60000);
  if (min < 60) return tr('rt.q.min', { n: Math.max(1, min) });
  const h = heureLangue(d);
  const j0 = new Date(maintenant); j0.setHours(0, 0, 0, 0);
  const t0 = new Date(d.getTime()); t0.setHours(0, 0, 0, 0);
  const dj = Math.round((j0 - t0) / 86400000);
  if (dj === 0) return tr('rt.q.auj', { h });
  if (dj === 1) return tr('rt.q.hier', { h });
  return tr('rt.q.le', { date: dateLangueCR(d, { day: 'numeric', month: 'short' }), h });
};
const depuisTr = (ts, maintenant = Date.now()) => {
  const h = (maintenant - Number(ts)) / 3600000;
  if (!isFinite(h) || !(Number(ts) > 0)) return '';
  return h < 48 ? tr('rt.q.depuisH', { n: Math.max(1, Math.round(h)) }) : tr('rt.q.depuisJ', { n: Math.round(h / 24) });
};
// Les comptes AFFICHÉS (au moins une annonce en ligne à l'écran) dont le dressing
// est ANCIEN (règle ci-dessus) — du plus ancien au plus récent. `activite` :
// uid → heure de la dernière capture de ses ventes (absente ⇒ la règle des 12 h).
const dressingsAnciens = (lues, enLigne, maintenant = Date.now(), activite = null) =>
  Object.keys(enLigne || {})
    .filter((u) => {
      if (!((enLigne[u] || 0) > 0 && lues && Number(lues[u]) > 0)) return false;
      const lu = Number(lues[u]);
      if (maintenant - lu > DRESSING_FRAIS_MS) return true;
      const act = activite && Number(activite[u]);
      return !!(act > 0 && act - lu > DRESSING_ACTIVITE_MARGE_MS && maintenant - lu > DRESSING_ACTIVITE_AGE_MIN_MS);
    })
    .sort((a, b) => Number(lues[a]) - Number(lues[b]));
// ⟦← App.jsx #16⟧
// ⟦→ ecrans/Stats.jsx #6⟧
function FraicheurAnnonces({ lues, enLigne, noms, supprimees, aConfirmer, numeros, activite, attr = 'data-ann-fraicheur', style }) {
  // 5.188 : un téléphone qui a l'extension (Firefox pour Android) fait le geste ICI.
  const sansSouris = useSansSouris() && !vmrExtPresent();
  const [, majExt] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => onVmrExt(majExt), []);
  const [ouvert, setOuvert] = useState(false);
  const vieux = dressingsAnciens(lues, enLigne, Date.now(), activite);
  const nSuppr = Object.keys(supprimees || {}).filter((u) => enLigne && u in enLigne).reduce((t, u) => t + (Number(supprimees[u]) || 0), 0);
  const ac = Array.isArray(aConfirmer) ? aConfirmer.filter(Boolean) : [];
  const parC = {};
  for (const it of ac) { const u = String((it._acc && it._acc.vinted_user_id) || ''); if (u) (parC[u] = parC[u] || []).push(it); }
  const uidsAC = Object.keys(parC).sort((a, b) => (Number(lues && lues[a]) || 0) - (Number(lues && lues[b]) || 0));
  // Les lectures publiques de ses autres comptes n'ont pas pu être lues (la base a
  // hoqueté) — dit seulement quand l'écran montre déjà quelque chose (une panne
  // totale a son propre bloc, sur la coque : une voix, pas deux, §7).
  const pubKO = !!lecturesPubliquesKO() && (Object.keys(enLigne || {}).length > 0 || ac.length > 0);
  if (!vieux.length && !nSuppr && !ac.length && !pubKO) return null;
  const nom = (u) => (noms && noms[u]) || `#${u}`;
  const cap = extSait('enligne');                 // relit le dressing public des autres comptes (5.170)
  const capS = extSait('supprimees');             // voit une suppression faite dans ce Chrome (5.165)
  const plusieurs = !!__vmrPlusieurs;
  const ailleurs = cap === 'absente' || sansSouris;          // le geste ne se fait pas sur CET appareil
  const connexion = ailleurs ? 'ailleurs' : connexionExtensionVrm();
  // ⚠️⚠️ Fusion du 11 octobre (deux chantiers) : un code PÉRIMÉ (manifeste neuf,
  //    service worker d'avant, ⟳ jamais cliqué) ne fait pas ce que la version
  //    annoncée sait faire. La pastille dit « Lecture seule — clique ⟳ » ; on ne
  //    promet donc ici aucune relecture (§11, une voix) : on dit le même geste.
  const perime = !ailleurs && !!codePerime();
  const relit = connexion === 'ok' && !perime;                 // la relecture aura vraiment lieu
  const promet = capS === 'ok' && !plusieurs && !sansSouris && relit;
  const s = nSuppr > 1 ? 's' : '';
  const nAC = ac.length;
  const ageAC = (u) => { const t = Number(lues && lues[u]); return t > 0 ? tr('rt.fr.derniere', { quand: depuisTr(t) }) : tr('rt.fr.jamaisDatee'); };
  // Le geste, UNE fois, pour ce qui est à confirmer ET ce qui date de quelques heures.
  const aRelire = [...uidsAC, ...vieux];
  // (7 déc., revue textes/boutons) dans la langue affichée : des MORCEAUX de phrase entiers (`rt.fr.*`), jamais un « s » collé.
  const ceux = tr(aRelire.length > 1 ? 'rt.fr.ceuxPlus' : 'rt.fr.ceuxUn');
  const cleElles = nAC > 0 ? (nAC > 1 ? 'rt.fr.ellesVerif' : 'rt.fr.elleVerif') : 'rt.fr.ellesRelues';
  const elles = tr(cleElles);
  const visite = tr(aRelire.length > 3 ? 'rt.fr.visiteTrois' : 'rt.fr.visite');
  const geste = !aRelire.length ? null
    : ailleurs ? tr('rt.fr.g.ailleurs', { elles, visite, ceux })
    : perime ? tr('rt.fr.g.perime', { de: NAV.de, ouvrir: NAV.ouvrirPageExt, recharger: NAV.rechargerExt })
    : cap === 'ok' && relit ? tr('rt.fr.g.relit', { elles: tr(cleElles + 'Cap'), visite })
    : cap === 'ok' && (connexion === 'non' || connexion === 'autre') ? tr(connexion === 'autre' ? 'rt.fr.g.autre' : 'rt.fr.g.non', { de: NAV.de })
    : cap === 'ok' ? tr('rt.fr.g.attend', { de: NAV.de, elles, visite })
    : tr('rt.fr.g.maj', { v: EXT_ATTENDUE, visite, ceux, dans: NAV.dansNu });
  const num = (it) => { if (!numeros) return ''; const n = numeros[it.id] && numeros[it.id].numero; return n != null && String(n).trim() !== '' ? `N°${n}` : 'sans N°'; };
  // (9 nov., lot AI — Julien : « ça fait très moche ») L'écran ne garde qu'UNE ligne courte
  // (le signal : retirées, à confirmer, l'heure de lecture) ; TOUT le texte d'avant passe,
  // tel quel, dans la pop-up (src/composants/InfoPop.jsx). Ambre : un geste à faire.
  // (10 nov., Julien : « ça n'a rien changé ») Des PASTILLES sans phrase ; la feuille dit UNE phrase (le fait +
  // le geste, 12 mots au plus) et replie le détail d'avant sous « Pourquoi ? ».
  const puces = [];
  if (nSuppr > 0) puces.push({ texte: tr('annonces.retireeVinted', { nSuppr: String(nSuppr), s: String(s) }) });
  if (nAC > 0) puces.push({ texte: tr('annonces.confirmer', { nAC: String(nAC) }), ton: 'ambre' });
  if (vieux.length === 1) puces.push({ texte: tr('annonces.lu', { quandFr: String(quandTr(Number(lues[vieux[0]]))) }) });
  else if (vieux.length > 1) puces.push({ texte: tr('annonces.comptesRelire', { vieuxN: String(vieux.length) }), ton: relit ? undefined : 'ambre' });
  if (pubKO) puces.push({ texte: tr('annonces.relectureLue'), ton: 'ambre' });
  const ambre = nAC > 0 || pubKO || (!!geste && !relit);
  const unCompte = aRelire.length === 1 ? nom(aRelire[0]) : '';
  const compteDit = unCompte || tr('rt.fr.chaqueCompte');
  const phrase = pubKO ? tr('rt.fr.ph.pubKO')
    : nAC > 0 ? (relit ? tr('rt.fr.ph.acRelit') : tr('rt.fr.ph.acOuvre', { compte: compteDit }))
    : aRelire.length ? (relit ? tr('rt.fr.ph.relues') : tr('rt.fr.ph.ouvre', { compte: compteDit }))
    : tr('rt.fr.ph.retirees', { n: nSuppr });
  return (
    <InfoPop nom="fraicheur-annonces" titre={tr('annonces.annoncesVinted')} ton={ambre ? 'ambre' : 'neutre'} puces={puces} phrase={phrase}
      style={{ ...(style || {}) }}
      attrs={{ [attr]: '', 'data-vieux': vieux.join(','), 'data-supprimees': nSuppr, 'data-cap': cap, 'data-cap-suppr': capS,
        'data-promesse': promet ? '1' : '0', 'data-ailleurs': ailleurs ? '1' : '0', 'data-relit': relit ? '1' : '0', 'data-perime': perime ? '1' : '0', 'data-pub-ko': pubKO ? '1' : '0',
        'data-a-confirmer': nAC, 'data-a-confirmer-comptes': uidsAC.join(',') }}>
    <div data-fraicheur-detail={attr} style={{ fontSize: 15, color: C.text, lineHeight: 1.5 }}>
      {pubKO && <span data-pub-ko-dit>{lecturesPubliquesKO() === 'cache'
        ? tr('annonces.derniereRelectureAutres')
        : tr('annonces.relecturesAutresComptes')}</span>}
      {nSuppr > 0 && <span data-suppr-dit>{trj('annonces.annoncePlusLigne', { nSuppr: nSuppr, s: s })}</span>}
      {nAC > 0 && <span data-a-confirmer-dit>
        <button type="button" data-a-confirmer-ouvrir aria-expanded={ouvert} onClick={() => setOuvert((o) => !o)}
          className="vrm-lien-action" style={{ border: 'none', background: 'transparent', padding: 0, font: 'inherit', color: C.text, fontWeight: 600, cursor: 'pointer', textAlign: 'left', minHeight: 0 }}>
          {ouvert ? '▾' : '▸'} {uidsAC.length === 1 ? tr('rt.fr.acBoutonDe', { n: nAC, nom: String(nom(uidsAC[0])) }) : tr('rt.fr.acBouton', { n: nAC })}
        </button>
        {' '}— {uidsAC.length === 1
          ? ageAC(uidsAC[0])
          : uidsAC.map((u, i) => <React.Fragment key={u}>{i ? ', ' : ''}<b style={{ color: C.text }}>{nom(u)}</b> ({parC[u].length}, {ageAC(u)})</React.Fragment>)}
        {' '}: {tr('rt.fr.acPasComptee', { n: nAC })}{' '}
      </span>}
      {vieux.length > 0 && <span data-vieux-dit>
        {vieux.length === 1
          ? <><b style={{ color: C.text }}>{nom(vieux[0])}</b> {tr('annonces.annoncesLues')} {quandTr(Number(lues[vieux[0]]))}</>
          : <>{tr('annonces.annoncesLues2')} {vieux.map((u, i) => <React.Fragment key={u}>{i ? ', ' : ''}<b style={{ color: C.text }}>{nom(u)}</b> {quandTr(Number(lues[u]))}</React.Fragment>)}</>}
        {' '}{tr('annonces.asSupprimeMis')}{nSuppr > 0 ? tr('annonces.horsCellesEnlevees') : ''}.{' '}
      </span>}
      {geste && <span data-geste-dit>
        {geste}
        {promet && tr('annonces.suppressionFaiteVinted', { dans: String(NAV.dans) })}
        {plusieurs && tr('annonces.deuxExtensionsVrm', { dans: String(NAV.dans) })}
      </span>}
      {ouvert && nAC > 0 && (
        <div data-a-confirmer-liste style={{ marginTop: 8, borderTop: `1px solid ${C.border}`, paddingTop: 6 }}>
          {ac.slice(0, 40).map((it) => (
            <div key={`${(it._acc && it._acc.vinted_user_id) || ''}_${it.id}`} data-a-confirmer-annonce={String(it.id)}
              style={{ display: 'flex', gap: 8, alignItems: 'baseline', padding: '3px 0', minWidth: 0 }}>
              {numeros && <span style={{ color: C.text, fontWeight: 600, flex: '0 0 auto' }}>{num(it)}</span>}
              <span style={{ color: C.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0, flex: '1 1 auto' }}>{it.title || '—'}</span>
              <span style={{ flex: '0 0 auto' }}>{it.price != null ? fmt(it.price) : '—'}</span>
              <span style={{ flex: '0 0 auto' }}>{nom(String((it._acc && it._acc.vinted_user_id) || ''))}</span>
            </div>
          ))}
          {ac.length > 40 && <div style={{ paddingTop: 4 }}>{trj('annonces.autres', { n: ac.length - 40 })}</div>}
        </div>
      )}
    </div>
    </InfoPop>
  );
}
// ⟦← App.jsx #17⟧
// ⟦→ ecrans/Comptabilite.jsx #154⟧
// L'heure d'un message : aujourd'hui « 14:32 », hier « hier 14:32 », sinon
// « 12 oct. 14:32 » (l'année si ce n'est pas celle-ci).
const heureMessage = (t) => {
  if (!t || !isFinite(t)) return '';
  const d = new Date(t), auj = new Date();
  const hh = d.toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' });
  const jour = (x) => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
  if (jour(d) === jour(auj)) return hh;
  const hier = new Date(auj); hier.setDate(auj.getDate() - 1);
  if (jour(d) === jour(hier)) return `hier ${hh}`;
  const opts = { day: 'numeric', month: 'short' }; if (d.getFullYear() !== auj.getFullYear()) opts.year = 'numeric';
  return `${d.toLocaleDateString(localeCourante(), opts)} ${hh}`;
};
// ⟦← App.jsx #18⟧
// ⟦→ ecrans/Comptabilite.jsx #167⟧
function LigneRelais({ quoi }) {
  useExtVivante();
  const rl = etatRelais();
  if (rl.niveau !== 'vivant') return null;
  return (
    <div data-relais-info={rl.vinted ? rl.vinted.uid : ''} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13, color: C.text, background: C.card,
      border: `1px solid ${C.border}`, borderRadius: 12, padding: '9px 12px', marginBottom: 10, lineHeight: 1.45 }}>
      <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 6, background: C.accent, flexShrink: 0, marginTop: 5 }}/>
      <span style={{ minWidth: 0 }}><b>{quoi} {viaOrdinateur(rl.vinted)}</b>{rl.vinted ? '' : ' — ouvre vinted.fr dans le navigateur de ton ordinateur pour agir.'}</span>
    </div>
  );
}
// ⟦← App.jsx #19⟧
// ⟦→ ecrans/Achats.jsx #5⟧
// ── LE COÛT D'UNE VENTE, SANS OBLIGATION DE RELIER (écran Ventes) ───────────
// Julien : « enregistrer un prix d'achat sans relier ». Le champ existait, mais
// caché derrière « Modifier », et le seul geste visible était « Relier
// l'achat » — qui exige un achat VINTED (une paire de brocante n'en a pas).
// Les deux gestes sont maintenant côte à côte, visibles tant que le coût
// manque : « Saisir le prix » écrit `saleOv[tx].buyPrice` — la MÊME écriture
// que le champ de « Modifier », déjà lue par `effEntry` → `beneficePaire` (§11).
// Un montant illisible n'est jamais enregistré : on le dit (§2.5, on ne devine pas).
// (1er nov.) `recap` : dans le récapitulatif de la vente, à la place du montant
// d'achat qui manque — un seul geste AMBRE « Saisir le prix d'achat » (§7 : un
// geste à faire), « ou relier un achat » à côté, discret. Mêmes écritures.
function CoutAchatVente({ onSaisir, onRelier, surLigne = false, recap = false, propose = null, onUtiliser = null }) {
  const [edit, setEdit] = useState(false);
  const [txt, setTxt] = useState('');
  const [err, setErr] = useState('');
  const valider = () => {
    const p = prixAchatSaisi(txt);
    if (p === undefined) { setEdit(false); setErr(''); return; }
    if (p === null) { setErr(tr('ventes.montantEurosEx')); return; }
    onSaisir(p); setEdit(false); setTxt(''); setErr('');
  };
  return (
    <div data-cout-vente={surLigne ? 'ligne' : recap ? 'recap' : ''} className={recap ? 'vrm-cout-vente vrm-cout-recap' : 'vrm-cout-vente'} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <div className="vrm-cout-rangee" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {recap ? null : <span className="vrm-cout-label" style={{ fontSize: 12, color: C.muted, flex: '0 0 auto' }}>{tr('ventes.coutAchat')}</span>}
        {edit ? (
          <form onSubmit={ev => { ev.preventDefault(); valider(); }} style={{ display: 'flex', alignItems: 'center', gap: 6, flex: '1 1 200px', minWidth: 0 }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
              <input data-cout-vente-champ autoFocus value={txt} onChange={e => { setTxt(e.target.value); setErr(''); }} inputMode="decimal" enterKeyHint="done" placeholder={tr('ventes.prixPaye')} aria-label={tr('ventes.prixAchatArticle')}
                onKeyDown={e => { if (e.key === 'Escape') { setEdit(false); setTxt(''); setErr(''); } }}
                style={{ width: '100%', boxSizing: 'border-box', height: 44, border: `1px solid ${C.border}`, borderRadius: 12, padding: '0 28px 0 12px', fontSize: 17, background: C.card, color: C.text, outline: 'none', fontFamily: 'inherit' }} />
              <span aria-hidden="true" style={{ position: 'absolute', right: 11, top: '50%', transform: 'translateY(-50%)', color: C.muted, pointerEvents: 'none' }}>€</span>
            </div>
            <Bouton type="submit" variante="primaire" data-cout-vente-ok>OK</Bouton>
            {/* (16 nov., lot ventes-clair) Sur la ligne, « Relier un achat » vient avec la saisie (la puce seule reste discrète). */}
            {surLigne && onRelier ? <Bouton variante="discret" icone="link" data-cout-vente-relier="" onClick={() => onRelier(false)} title={tr('ventes.choisirAchatVinted')}>{tr('ventes.puceRelier')}</Bouton> : null}
          </form>
        ) : (
          <>
            {propose && onUtiliser ? <Bouton variante="primaire" data-prix-propose={propose.centimes} data-prix-propose-par={propose.par} onClick={onUtiliser}>{trj('ventes.utiliser2', { texte: propose.texte })}</Bouton> : null}
            <Bouton variante="secondaire" icone="pencil" className={recap ? 'vrm-geste-ambre' : undefined} data-cout-vente-saisir onClick={() => setEdit(true)} title={tr('ventes.taperPrixPaye')}>{recap ? tr('ventes.saisirPrixAchat') : surLigne ? tr('ventes.puceAchat') : 'Prix d’achat'}</Bouton>
            {onRelier && !(surLigne && !(propose && onUtiliser)) && <Bouton variante={recap ? 'discret' : 'secondaire'} icone="link" data-cout-vente-relier data-cout-vente-autre={propose && onUtiliser ? '1' : undefined} onClick={() => onRelier(!!(propose && onUtiliser))} title={tr('ventes.choisirAchatVinted')}>{propose && onUtiliser ? tr('ventes.choisirAutreAchat') : recap ? tr('ventes.relierAchat') : surLigne ? tr('ventes.puceRelier') : tr('ventes.relierAchat2')}</Bouton>}
          </>
        )}
      </div>
      {propose && onUtiliser && !edit ? <div className="vrm-prix-propose-detail" data-prix-propose-detail="" style={{ fontSize: 12, color: C.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{propose.detail}</div> : null}
      {err && <div role="alert" style={{ fontSize: 12, color: C.warn }}>{err}</div>}
    </div>
  );
}
// ⟦← App.jsx #20⟧
// ── TRADUCTION DES MESSAGES (G35) ─────────────────────────────────────────────
// Un acheteur écrit en anglais, en espagnol… (mesuré : « Trainers are in post »,
// cf. la section IA). On traduit en français AVEC LE TRADUCTEUR INTÉGRÉ du
// navigateur (API `Translator`/`LanguageDetector` de Chrome), SANS clé ni
// serveur — ce que le navigateur fait SEUL (§2.9). Jamais sur SA clé, jamais
// l'IA de réponse. Le bouton n'apparaît QUE si l'API existe (Safari, vieux
// Chrome : rien — §2.7) et UNIQUEMENT sur le clic (pas de téléchargement de
// modèle ni d'appel en rafale). On n'écrase pas le message : la traduction
// s'ajoute dessous, et on DIT de quelle langue — jamais « traduit » sans dire
// d'où, et un message déjà en français n'est pas « traduit » pour rien.
// (21 nov., ext. 5.430) « Traduire » : src/TraduireLocal.jsx (langue reconnue, vers SA langue, sur l'appareil, textes par tr()).
// ══════════════════════════════════════════════════════════════════════════════
// MESSAGES EN VOLETS — LA COMPOSITION PARTAGÉE (1er nov.)
// ══════════════════════════════════════════════════════════════════════════════
// Julien a choisi la mise en page de Messages · Vinted (31 oct.) : liste · fil ·
// fiche de la paire. Ces morceaux la portent pour les QUATRE sites (Vinted,
// Leboncoin, eBay, Vestiaire) : une ligne de liste, l'en-tête du fil, une bulle,
// les pastilles de réponses rapides, le champ (dictée du navigateur, §2.9),
// la fiche de la paire, et le pied « on ne peut pas répondre d'ici ».
// Rien de métier ici : AUCUN envoi, aucune règle d'identité. Chaque site garde
// SES gestes (ceux qui existaient), et décide lui-même ce que la fiche dit —
// toujours par identité (§5), sinon « Pas reliée ». Un site qui ne permet pas
// de répondre depuis VRM pose `PiedSansEnvoi` : il le dit, il ne fait pas semblant.
function LigneConv({ actif, onClick, attrs, style, ariaLabel, photo, nom, sensible = false, compte, quand, couleurHeure, titre, num, etat, extrait, couleurExtrait, toi = false, apres = null, point = null, attrsExtrait, nouveau = null }) {   // (21 déc.) `nouveau` : { genre, id, t } ⇒ « Nouveau » (src/vu/Nouveaute.jsx)
  const morceaux = [titre || null, num ? `N°${num}` : null].filter(Boolean);
  return (
    <button className={'vrm-inbox-row' + (actif ? ' is-current' : '') + (point ? ' is-nonlu' : '')} type="button" {...(attrs || {})} data-nonlu={point ? '1' : undefined} aria-label={ariaLabel} onClick={onClick} style={style}>
      <span className="vrm-msg-av" style={{background:C.card2||C.bg}}>
        {photo ? <PhotoVinted src={photo} alt="" loading="lazy" style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:12}}/> : <span className={sensible ? 'vrm-msg-ini vrm-sensible' : 'vrm-msg-ini'} data-stream-type="acheteur" style={{color:C.muted}}>{String(nom || '').trim().charAt(0).toUpperCase() || '·'}</span>}
      </span>
      <span className="vrm-msg-body">
        <span className="vrm-msg-l1">
          {nouveau ? <MarqueNouveau {...nouveau}/> : null}
          <span className="vrm-msg-name" title={sensible ? undefined : (typeof nom === 'string' ? nom : undefined)}>{sensible ? <span className="vrm-sensible" data-stream-type="acheteur">{nom}</span> : nom}</span>
          <time className="vrm-msg-time" dateTime={quand ? new Date(quand).toISOString() : undefined} title={quand ? new Date(quand).toLocaleString(localeCourante(),{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}) : undefined} style={{color:couleurHeure||C.muted}}>{quand ? heureListe(quand) : ''}</time>
        </span>
        {/* (5 nov., chantier G, revue 2.23) Le COMPTE passe sur la ligne de la paire : sur la ligne du
            pseudo il le coupait (« mathilde_sn… · bou… »). Le pseudo a toute la ligne, l'heure à droite. */}
        {(morceaux.length > 0 || etat || compte) && (
          <span className="vrm-msg-article vrm-msg-paire" data-conv-paire="">
            {/* (31 oct., maquettes) « modèle · N° » : le N° vient de l'identité, jamais du titre. */}
            {/* (9 nov., direction artistique 3) Le N° est son propre élément de la ligne : au téléphone
                c'est le modèle qui se coupe (« Nike samba ta… · N°368 »), jamais le N°. Même texte, même ordre. */}
            {morceaux.length > 0 && (() => { const iN = num ? morceaux.indexOf(`N°${num}`) : -1;
              if (iN < 0) return <span className="vrm-msg-paire-t">{morceaux.join(' · ')}</span>;
              const av = morceaux.slice(0, iN), ap = morceaux.slice(iN + 1);
              return <>{av.length ? <span className="vrm-msg-paire-t">{av.join(' · ')}</span> : null}<b className="vrm-msg-paire-num" style={{color:C.text,fontWeight:600}}>{av.length ? '· ' : ''}{morceaux[iN]}</b>{ap.length ? <span className="vrm-msg-paire-t vrm-msg-paire-suite">{'· ' + ap.join(' · ')}</span> : null}</>; })()}
            {compte && <span className="vrm-msg-acc" data-conv-compte-nom="" style={{color:C.muted}}>{morceaux.length ? '· ' : ''}{compte}</span>}
            {etat && <span className="vrm-msg-etat" data-etat={etat.k} style={{color:C.muted,borderColor:C.border}}>{etat.t}</span>}
          </span>
        )}
        <span className="vrm-msg-l2">
          <span className="vrm-msg-extrait" {...(attrsExtrait || {})} style={{color:couleurExtrait||C.muted}}>{toi?<span className="vrm-msg-toi" style={{color:C.muted}}>{tr('messages.toi')} </span>:null}{extrait||''}</span>
          {apres}
          {/* (22 déc., nouveau-fin) « non lu » (`point`) = le nom et l'aperçu en GRAS, plus un point : le seul point de l'app est « Nouveau » (src/vu/nouveaute.js). */}
          {point ? <span className="vrm-sr-seul" data-conv-nonlu-dit=""> · {tr('messages.nonLu')}</span> : null}
        </span>
      </span>
    </button>
  );
}
// Le cadre du fil : plein écran au téléphone (portail), volet du milieu sur ordinateur.
function CadreFil({ etiquette, onFermer, refPanneau, attrs, children }) {
  return (
    <AvecCssConversationV4><ResponsiveChatPortal><div className="vrm-chat-overlay vrm-chat-inline">
      <FermeAuRetour fermer={onFermer}/>
      <div ref={refPanneau} className="vrm-chat-panel" role="dialog" aria-label={etiquette} aria-modal={telFil() ? 'true' : undefined} {...(attrs || {})} style={{display:'flex',flexDirection:'column',background:C.bg,overflow:'hidden'}}>{children}</div>
    </div></ResponsiveChatPortal></AvecCssConversationV4>
  );
}
function TeteFil({ onFermer, photo, nom, sensible = false, titre, compte, title, libelleFermer = null, sousV4 = null, sousSansCarte = false, children }) {
  return (
    <div className="vrm-chat-head" style={{borderBottom:`1px solid ${C.border}`,background:C.card}} title={title}>
      <button type="button" className="vrm-chat-back" aria-label={libelleFermer || tr('dv17.fermerConv')} onClick={onFermer} style={{color:C.accentTexte}}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
      </button>
      {/* (28 nov., messages-parfaits) La photo de profil de la personne (ronde, 36 px fixes), sinon son initiale — plus la bulle. */}
      <React.Suspense fallback={<span className="vrm-chat-head-av" aria-hidden="true" style={{width:36,height:36,flex:'none',borderRadius:'50%',display:'inline-block'}}/>}>
        <AvatarPersonne photo={photo} nom={typeof nom === 'string' ? nom : ''} taille={36} Photo={PhotoVinted} sensible={sensible} className="vrm-chat-head-av" attrs={{ 'data-fil-avatar': photo ? 'photo' : 'initiale' }}/>
      </React.Suspense>
      <div className="vrm-chat-head-t">
        <div className="vrm-chat-head-n" style={{color:C.text}}>{sensible ? <span className="vrm-sensible" data-stream-type="acheteur">{nom}</span> : nom}</div>
        {/* (revue) Le compte a sa propre place, jamais coupé : sur téléphone le
            titre de la paire se coupe, le nom du compte reste lisible. */}
        <div className="vrm-chat-head-s" style={{color:C.muted}}>{titre&&<span className="vrm-chat-head-titre">{titre}</span>}{titre&&compte&&<span aria-hidden="true" className="vrm-chat-head-sep"> · </span>}{compte&&<span className="vrm-chat-head-compte" data-fil-compte="">{compte}</span>}</div>
        {/* (9 déc., v4 maquette 20) Au téléphone, sous le nom : la note de l'acheteur (« ★ 4,9 · 132 ») ; la paire et le compte sont dans la carte. */}
        {/* (2 janv.) Sans carte de l'article dessous, la tête dit DE QUOI on parle et sur quel compte. */}
        {sousSansCarte && (titre || compte) ? <div className="vrm-chat-head-v4 vrm-chat-head-sujet" data-fil-tete-sujet="">{[titre, compte].filter(Boolean).join(' · ')}</div> : null}
        {sousV4 ? <div className="vrm-chat-head-v4" data-fil-tete-v4="">{sousV4}</div> : null}
      </div>
      {children}
    </div>
  );
}
// Une bulle : lui = encre pleine, l'autre = surface ; l'heure DANS la bulle.
// `qui` est dit aux lecteurs d'écran (« Toi », « L'autre personne »), jamais un nom
// que le site ne donne pas.
function BulleConv({ moi, qui, texte, quand, avecDate = false, attrs, apres = null, traduire = '' }) {
  const d = quand ? new Date(quand) : null; const ok = d && isFinite(d.getTime());
  return (
    <div className={moi?'vrm-bulle-l vrm-bulle-moi':'vrm-bulle-l'} {...(attrs || {})}>
      <div className="vrm-bulle" data-bulle={moi?'moi':'acheteur'} style={moi?{background:C.text,color:C.bg}:{background:C.card2||C.card,color:C.text}}>{qui?<span className="vrm-sr">{qui} : </span>:null}<span className="vrm-bulle-t">{texteSansBalises(texte)}</span>{ok && <time className="vrm-bulle-h" dateTime={d.toISOString()}>{avecDate ? heureMessage(d.getTime()) : d.toLocaleTimeString(localeCourante(),{hour:'2-digit',minute:'2-digit'})}</time>}</div>
      {apres}
      {!moi && traduire ? <div className="vrm-bulle-pied"><BoutonTraduire texte={traduire}/></div> : null}
    </div>
  );
}
// ⟦← App.jsx #21⟧
// (11 nov., demande de Julien : « plus naturel et simple ») UNE seule entrée pour les réponses
// rapides : cette rangée, qui défile au doigt, au texte lisible (coupé par la largeur, plus à
// 24 signes) ; le crayon au bout ouvre leur réglage (`onModifier`). La barre « Réponses
// rapides » posée sous la liste (le doublon) n'existe plus.
function RapidesConv({ liste, onChoisir, desactive = false, style, onModifier = null }) {
  return (
    <div className="vrm-chat-rapides" data-rapides-rangee="" role="group" aria-label={tr('rr.app.titre')} style={style}>
      {liste.map((q,i)=>(
        <button key={`${i}·${q.t}`} type="button" className="vrm-chat-rapide" data-reponse-rapide={i} disabled={desactive} onClick={()=>onChoisir(q.t)} title={q.t}>
          {q.t.length>60?q.t.slice(0,60)+'…':q.t}
        </button>
      ))}
      {onModifier && <button type="button" className="vrm-chat-rapide vrm-chat-rapides-modifier" data-rapides-modifier="" aria-label={tr('td.modifierMesReponsesRapides')} title={tr('td.modifierMesReponsesRapides')} onClick={onModifier}><Icon name="pencil" size={15}/></button>}
    </div>
  );
}
function ComposeConv({ valeur, onChange, onEnvoyer, desactive = false, placeholder = 'Écris ta réponse…', etiquette = 'Réponse à la conversation', libelleEnvoyer = 'Envoyer', entreeEnvoie = false, envoiBloque = false, enCours = false, attrsChamp, attrsEnvoyer, site = 'vinted' }) {
  // (12 nov., sécurité des comptes) Un mot qui fait bannir (src/messageSur.js) : dit en
  // ambre PENDANT la saisie, puis la feuille « Envoyer quand même » avant de partir.
  const risques = risquesMessage(valeur, site);
  const envoyerSur = async () => { if (risques.length && !(await verifierMessageAvantEnvoi(valeur, site))) return; onEnvoyer(); };
  // (1er nov., finition) Un Envoyer grisé dit POURQUOI (infobulle) : champ vide,
  // envoi en cours, ou la raison déjà écrite au-dessus du champ. Le libellé
  // lu par les lecteurs d'écran reste « Envoyer ».
  const raisonBloque = !envoiBloque ? libelleEnvoyer : enCours ? 'Envoi en cours…' : !String(valeur || '').trim() ? 'Écris d’abord ta réponse' : 'Envoi impossible ici pour le moment — la raison est écrite au-dessus';
  return (<>
    {risques.length > 0 && <p className="vrm-message-risque" role="status" data-message-risque={risques.map((r) => r.code).join(' ')} style={{margin:'0 0 6px',fontSize:13,lineHeight:1.4,fontWeight:600,color:C.warn}}>{risques[0].texte} · {phraseRisqueMessage(site)}</p>}
    <div className="vrm-chat-compose">
      <textarea aria-label={etiquette} disabled={desactive} value={valeur} onChange={e=>onChange(e.target.value)} rows={1} placeholder={placeholder} onKeyDown={entreeEnvoie ? (e=>{ if(e.key==='Enter'&&!e.shiftKey){ e.preventDefault(); envoyerSur(); } }) : undefined} style={{color:C.text}} {...(attrsChamp || {})}/>
      {/* (31 oct.) La dictée : la reconnaissance vocale DU NAVIGATEUR
          (`MicDictee`, déjà celle de la recherche) — aucune IA, aucune
          clé (§2.9). Elle AJOUTE au champ ; rien ne part sans « Envoyer ». */}
      {!desactive && <MicDictee titre={tr('td.t.dicterLaReponse')} onText={(t)=>onChange((valeur&&valeur.trim()?valeur.replace(/\s*$/,' '):'')+t)}/>}
      <button type="button" className="vrm-chat-send" aria-label={enCours?'Envoi en cours':libelleEnvoyer} title={raisonBloque} data-envoi-bloque={envoiBloque?'':undefined} onClick={envoyerSur} disabled={envoiBloque} {...(attrsEnvoyer || {})}><Icon name={enCours?'sync':'send'} size={19}/></button>
    </div>
  </>);
}
// Le pied d'un fil où VRM NE PEUT PAS répondre : la raison, puis le seul geste qui marche.
function PiedSansEnvoi({ raison, lien, texteLien, attrs, children }) {
  return (
    <div className="vrm-chat-foot" data-pied-envoi="impossible" {...(attrs || {})} style={{borderTop:`1px solid ${C.border}`,background:C.card}}>
      <p className="vrm-chat-pied-raison" style={{margin:'0 0 10px',fontSize:13,lineHeight:1.5,color:C.muted}}>{raison}</p>
      {children}
      {lien && <a className="vrm-chat-vinted" data-pied-ouvrir="" href={lien} target="_blank" rel="noreferrer" style={{background:C.accent,color:C.onAccent||'#fff'}}>{texteLien}</a>}
    </div>
  );
}
// LA FICHE DE LA PAIRE (volet de droite, ordinateur ≥ 1024 px). `fc` est déjà
// RELIÉE par identité par le site qui l'appelle ; sans elle : « Pas reliée » et
// la raison du site. Lecture seule : aucun geste ici.
function FicheConvVolet({ etat, fc, raison, site }) {
  const a = { className: 'vrm-msg-fiche', 'aria-label': 'Fiche de l’article', 'data-fiche-site': site || undefined };
  // (11 nov., Julien : pas de grand vide) Sans conversation ouverte, pas de volet : la fiche arrive AVEC le fil.
  if (etat === 'aucune') return null;
  if (etat === 'attente') return <aside {...a} data-fiche-conv="attente"/>;
  if (!fc) return (
    <aside {...a} data-fiche-conv="non-reliee">
      <div className="vrm-msg-fiche-ph"><Icon name="image" size={36}/></div>
      <p className="vrm-msg-fiche-vide"><b>Pas reliée à une annonce.</b> {raison}</p>
    </aside>);
  return (
    <aside {...a} data-fiche-conv="reliee" data-fiche-item={fc.item != null ? String(fc.item) : undefined} data-fiche-num={fc.num||undefined}>
      <div className="vrm-msg-fiche-ph">{fc.photo?<PhotoVinted src={fc.photo} alt="" loading="lazy"/>:<Icon name="image" size={36}/>}</div>
      {fc.titre&&<div className="vrm-msg-fiche-t" data-fiche-titre="">{fc.titre}{fc.taille?` · ${fc.taille}`:''}</div>}
      <div className="vrm-msg-fiche-s">{(fc.sous||[]).filter(Boolean).join(' · ')}</div>
      {/* (5 nov., chantier G) La pastille N° commune (`Numero`) : plus la pastille blanche en sombre. */}
      {fc.num&&<Numero n={fc.num} taille="grand" className="vrm-msg-fiche-num"/>}
      {(fc.blocs||[]).filter(x=>x&&x.val).map(x=><div key={x.cle} className="vrm-msg-fiche-bloc" {...{['data-fiche-'+x.cle]:''}}><small>{x.lib}</small><b>{x.val}</b></div>)}
      {fc.lien&&fc.lien.href&&<a className="vrm-msg-fiche-lien" href={fc.lien.href} target="_blank" rel="noreferrer">{fc.lien.texte}</a>}
    </aside>);
}
// ⟦← App.jsx #22⟧
// Ce que dit un compte muet, sur sa ligne : la PREUVE (ses ventes sans email),
// jamais une supposition sur la cause.
const phraseCompteMuet = (l) => l.jamais
  ? `aucun e-mail de Vinted n’est jamais arrivé — ${l.nSansEmail} vente${l.nSansEmail > 1 ? 's' : ''} depuis le ${dateCourteFr(l.premiereSansEmail)}, aucune n’a eu son e-mail`
  : `plus aucun e-mail depuis le ${dateCourteFr(l.depuis)} — ${l.nSansEmail} vente${l.nSansEmail > 1 ? 's' : ''} depuis, sans leur e-mail`;
// ⟦→ ecrans/Comptabilite.jsx #197⟧
// Le bloc : qui, depuis quand, ce que ça coûte (une fois), et LE geste (une fois).
// ⚠️ « Masquer mon adresse » n'est PAS la cause prouvée (deux comptes à adresse
//    Apple recevaient très bien leurs emails, relecture du 11 octobre) : c'est
//    UNE vérification de plus, dite seulement pour les comptes concernés. La
//    première vérification est celle des notifications email de Vinted.
function BlocComptesMuets({ muets }) {
  if (!muets || !muets.length) return null;
  const n = muets.length;
  const apple = muets.filter((l) => l.relaisApple);
  const tousApple = apple.length === n;
  return (
    <div data-comptes-muets={n} style={{border:`1px solid ${C.warn}`,borderLeft:`3px solid ${C.warn}`,background:`${C.warn}10`,borderRadius:12,padding:'9px 11px'}}>
      <div style={{fontSize:13,fontWeight:700,color:C.text}}>
        {n} compte{n>1?'s':''} Vinted n’envoie{n>1?'nt':''} aucun e-mail à VRM
      </div>
      <div style={{display:'flex',flexDirection:'column',gap:3,marginTop:5}}>
        {muets.map((l) => (
          <div key={l.uid} data-compte-muet={l.login} style={{fontSize:12,color:C.muted,lineHeight:1.45}}>
            <b style={{color:C.text}}>{l.login}</b> — {phraseCompteMuet(l)}{l.relaisApple && !tousApple ? ' (adresse « Masquer mon adresse » d’Apple)' : ''}.
          </div>
        ))}
      </div>
      {/* ⚠️ REVUE DU 11 OCTOBRE : ce qui est PROUVÉ, pas plus. « Leurs codes de
          retrait n'arrivent pas » n'était pas prouvé (ils viennent des
          transporteurs, côté achats), et la phrase parlait au pluriel pour un
          seul compte.
          ⚠️ (22 oct.) « Pas de rappel du matin pour leurs colis » est devenu
          FAUX : le rappel du matin compte maintenant toutes les ventes à
          expédier (la liste du soir). Ce qui reste vrai et prouvé : sans
          l'email du bordereau, la date limite de leurs colis est ESTIMÉE (vente
          + 7 jours, sans l'heure — 90 bordereaux sur 205 disent « avant 10 h »). */}
      <div style={{fontSize:12,color:C.muted,marginTop:6,lineHeight:1.45}} data-effet-muets>
        Sans e-mail&nbsp;: <b style={{color:C.text}}>date limite estimée</b> (vente + 7 j), pas d’alerte sur ton téléphone. <Pourquoi>{n>1?'Leurs':'Ses'} ventes s’affichent bien (l’extension les capte), mais {n>1?'leurs':'ses'} bordereaux n’arrivent pas par e-mail&nbsp;: la date limite de {n>1?'leurs':'ses'} colis est estimée (vente + 7 jours, sans l’heure), et ton téléphone ne sonne ni pour {n>1?'leurs':'ses'} ventes ni pour {n>1?'leurs':'ses'} messages.</Pourquoi>
      </div>
      <div style={{fontSize:12,color:C.text,marginTop:6,lineHeight:1.5}} data-geste-muets>
        <b>Pour {n>1?'chacun':'ce compte'}&nbsp;:</b> 1. sur Vinted, connecté sur {n>1?'ce compte':muets[0].login}&nbsp;: <b>Paramètres → Notifications</b>, active les e-mails (messages, offres, ventes).
        {' '}2. {tousApple
          ? <>{n>1?'Leur':'Son'} adresse est une adresse « Masquer mon adresse » d’Apple&nbsp;: sur l’iPhone, <b>Réglages → ton nom → Connexion et sécurité → Se connecter avec Apple → Vinted → Transférer à</b>, choisis la boîte reliée à VRM.</>
          : <>Vérifie que sa boîte fait suivre les e-mails de Vinted vers celle reliée à VRM{apple.length ? <> — pour {apple.map((l) => l.login).join(', ')} (adresse « Masquer mon adresse » d’Apple)&nbsp;: sur l’iPhone, <b>Réglages → ton nom → Connexion et sécurité → Se connecter avec Apple → Vinted → Transférer à</b></> : null}.</>}
      </div>
    </div>
  );
}
// ⟦← App.jsx #23⟧
function BienDemarrerApp({ comptes, comptesLus, lecture, lectureComplete = null, onNav }) {
  useLangue();
  const proprio = useEstProprietaire();
  // (24 déc., arrivee-client — 54) La première lecture COMPLÈTE d'un dressing, dite UNE fois (île + notification si permise).
  // Le nuage d'abord (`isCloudReady`) : un autre appareil qui l'a déjà dite ne la redit pas.
  const [luDite, setLuDite] = useStateCle(CLE_PREMIERE_LECTURE, () => load(CLE_PREMIERE_LECTURE, null));
  React.useEffect(() => {
    if (!premiereLectureADire({ complete: lectureComplete, dite: luDite, proprietaire: proprio, inscritLe: AUTH.user && AUTH.user.created_at, exemple: exempleActif(), pret: isCloudReady() })) return;
    const v = direPremiereLecture({ montrerIle, ouvrir: () => { if (onNav) onNav('annonces'); },
      textes: { t0: tr('pl.t0'), t1: tr('pl.t1'), titre: tr('pl.notifTitre'), corps: tr('pl.notifCorps') } });
    save(CLE_PREMIERE_LECTURE, v); setLuDite(v);
  }, [lectureComplete, luDite, proprio]);
  const ext = useExtVivante();
  const [reglage, setReglage] = useStateCle(CLE_BIEN_DEMARRER, () => load(CLE_BIEN_DEMARRER, null));
  const nComptes = Array.isArray(comptes) ? comptes.length : null;
  // (23 nov., lot demarrage-guide) Un compte Leboncoin, Vestiaire ou eBay relié compte aussi (lu par le chemin de
  // Paramètres → Plateformes → Mes comptes, seulement pour un compte NOUVEAU : jamais pour le propriétaire) ; l'accompagnement ouvert.
  const nouveauCompte = proprio === false && String((AUTH.user && AUTH.user.created_at) || '').slice(0, 10) >= DEBUT_BIEN_DEMARRER;
  const [autresLus] = useComptesAutresSites(nouveauCompte);
  const listes = [autresLus.leboncoin, autresLus.vestiaire, autresLus.ebay];
  const autres = listes.some((x) => Array.isArray(x) && x.length > 0) ? true : listes.every((x) => Array.isArray(x)) ? false : null;
  const [guide, setGuide] = React.useState(null);
  // (30 déc., lancement) La boîte e-mail reliée, PROUVÉE par le serveur : un e-mail reçu à son adresse VRM (`dernier`).
  // Lue seulement pour un compte NOUVEAU (la carte ne parle qu'à lui), puis à chaque retour sur la page ; une route muette ⇒ pas su.
  const [emailsLu, setEmailsLu] = React.useState(null);
  React.useEffect(() => {
    if (!nouveauCompte || exempleActif()) return undefined;
    let vivant = true;
    const lire = () => { fetch(ROUTE_ADRESSE, { cache: 'no-store', headers: enTeteSession() }).then((r) => (r.ok ? r.json() : null)).then((j) => {
      if (!vivant) return; setEmailsLu(j && j.ok === true && j.pret !== false ? (j.dernier ? true : j.dernier === null ? false : null) : null);
    }).catch(() => { if (vivant) setEmailsLu(null); }); };
    lire();
    const vu = () => { if (document.visibilityState === 'visible') lire(); };
    document.addEventListener('visibilitychange', vu);
    return () => { vivant = false; document.removeEventListener('visibilitychange', vu); };
  }, [nouveauCompte]);
  // (1er déc., lot demarrage-visible) TROIS étapes : l'extension installée ET connectée à CE compte VRM (sa dernière
  // réponse le dit), un compte relié, les premiers chiffres lus. Une extension qui répond sans être connectée : « à faire »
  // avec la raison (`uxr.bd.extConnecter`), jamais cochée.
  const extConnectee = preuveExtensionConnectee({ present: ext.present, etat: ext.etat, uid: AUTH.user && AUTH.user.id });
  const etapes = etapesBienDemarrer({
    extension: extConnectee,
    comptes: comptesLus ? nComptes > 0 : null, autres,
    emails: emailsLu,
    lecture: comptesLus && nComptes === 0 ? (autres === true ? true : false) : lecture,
  }).map((e) => (e.cle === 'lecture' && e.etat !== 'fait' && nComptes === 0 ? { ...e, etat: 'afaire', attente: 'uxr.bd.lectureAttend' } : e.cle === 'lecture' && e.etat !== 'fait' && nComptes > 0 ? { ...e, attente: 'uxr.bd.enCours' } : e.cle === 'extension' && e.etat !== 'fait' && ext.present ? { ...e, etat: 'afaire', attente: 'uxr.bd.extConnecter' } : e.cle === 'extension' && e.etat === 'passu' ? { ...e, etat: 'afaire' } : e));
  const montrer = bienDemarrerAMontrer({ etapes, reglage, proprietaire: proprio, inscritLe: AUTH.user && AUTH.user.created_at, exemple: exempleActif() });
  // (1er déc., lot demarrage-visible) Vue inachevée PUIS tout prouvé sous ses yeux : « Tout est prêt » 4 s, puis elle part.
  const vueInachevee = React.useRef(false);
  const [fini, setFini] = React.useState(false);
  const toutFait = etapes.every((e) => e.etat === 'fait');
  if (montrer) vueInachevee.current = true;
  React.useEffect(() => {
    if (!toutFait || !vueInachevee.current) return undefined;
    vueInachevee.current = false; setFini(true);
    const t = setTimeout(() => setFini(false), 4000);
    return () => clearTimeout(t);
  }, [toutFait]);
  if (fini) return <BienDemarrer etapes={etapes} fini/>;
  // (15 déc., premier-jour) « Bien démarrer » fini (ou pas pour lui) : la carte « Premiers pas » prend sa place — UNE carte à
  // la fois, le même « × » (pour de bon). Elle ne lit rien pour Julien, un compte d'avant ou une carte fermée.
  if (!montrer) return <CartePremiersPas comptesVinted={comptesLus ? comptes : undefined}/>;
  const allerA = (cle) => {
    if (!onNav) return;
    if (cle === 'extension' || cle === 'lecture') return onNav('extension');
    if (cle === 'compte') return onNav('vintedaccounts');
    if (cle === 'emails') { ouvrirEmailsRelier('reception'); return onNav('emails'); }
    if (cle === 'numeros') return onNav('annonces');
    if (cle === 'fiscal') { DEMANDE_REGLAGE_SOUS.id = 'regime'; onNav('settings'); setTimeout(() => { try { window.dispatchEvent(new Event('vrm:reglage-sous')); } catch (_) {} }, 60); }
  };
  return <>
    <BienDemarrer etapes={etapes} Icon={Icon} onEtape={allerA} onGuider={setGuide} onMasquer={() => { const v = reglageMasqueBD(); save(CLE_BIEN_DEMARRER, v); setReglage(v); }}/>
    {guide ? <Accompagnement ouverte Icon={Icon} etapes={etapes} cle={guide} setCle={setGuide} nav={boutiqueIci().nav} mobile={mobileIci()}
      onGeste={(cle) => { setGuide(null); allerA(cle); }} onFermer={() => setGuide(null)}/> : null}
  </>;
}
// (1er déc., lot parrainage-visible — Julien : « il ne doit pas y avoir de frictions ») LA CARTE « INVITE UN VENDEUR »
// (src/parrainage/CarteParrainage.jsx) : Aujourd'hui (masquable, son « × » rangé dans `vrm_parrainage_carte`, SYNC_KEYS) et
// Paramètres → Compte et abonnement → Abonnement (toujours là, à la place de la simple rangée). La règle et les nombres viennent du serveur.
const CLE_PARRAINAGE_CARTE = 'vrm_parrainage_carte';
function CarteParrainageApp({ onNav, masquable = false }) {
  useLangue();
  const proprio = useEstProprietaire();
  const [reglage, setReglage] = useStateCle(CLE_PARRAINAGE_CARTE, () => load(CLE_PARRAINAGE_CARTE, null));
  if (exempleActif()) return null;
  if (masquable && reglage && reglage.masque) return null;
  return <Suspense fallback={null}><CarteParrainage Icon={Icon} toast={toast} enTete={enTeteSession} proprio={masquable ? null : proprio}
    onOuvrir={onNav ? () => onNav('parrainage') : null}
    onMasquer={masquable ? () => { const v = { masque: true, at: new Date().toISOString() }; save(CLE_PARRAINAGE_CARTE, v); setReglage(v); } : null}/></Suspense>;
}
// ⟦← App.jsx #24⟧
// ⟦→ ecrans/Comptabilite.jsx #218⟧

// (11 nov., lot clics-directs) Julien : « dans les ventes, quand je clique sur les photos, je ne
// veux pas voir la loupe mais la photo en plus grand ». Toucher la photo ouvre DIRECTEMENT LA
// visionneuse de l'app (src/Visionneuse.jsx — la seule ; l'ancien panneau à part et sa loupe
// sont retirés) : les autres photos de l'article (`galerieDe`, par fichier — jamais par titre)
// se balaient dedans. Le bouton reste (clavier, lecteur d'écran) ; le titre de l'article est
// passé à la visionneuse (`article`, mode stream : la photo en grand dit son article).
function PhotoArticleAgrandissable({src,titre,children}) {
  const url=photoArticle({photo:src});
  const bouton=React.useRef(null);
  if(!url) return children;
  const ouvrir=()=>{
    const image=bouton.current?.querySelector('img');
    const vue=image&&image.complete&&image.naturalWidth>0?origineVignette(image):'';
    const g=galerieDe(vue||url);
    ouvrirVisionneuse(g.photos.length?g.photos:[url],g.index,{titre:titre||'',article:titre||''});
  };
  return <button ref={bouton} type="button" className="vrm-photo-open" data-photo-grand="" aria-label={`Voir la photo de ${titre || 'cet article'} en grand`} onClick={ouvrir}>{children}</button>;
}
// ⟦← App.jsx #25⟧
function FiltresVentes({ value, onChange, search, onSearch, cancelled = false, doneLabel = 'Finalisées', count, plateforme }) {
  // (5 nov., chantier E2) Les mots retenus (src/libelles.js), la recherche partagée, et le
  // filtre choisi dessiné comme celui de Vinted (la règle commune `.vrm-filtres`, plus un aplat bleu à part).
  const tabs=[['all','Toutes'],['pending',L.aEnvoyer],['done',doneLabel],...(cancelled?[['cancelled','Annulées']]:[])];
  return <div className="vrm-workbar vrm-shared-workbar">
    <ChampRecherche valeur={search} onChange={onSearch} label={tr('ventes.rechercherVente')} placeholder={tr('ventes.rechercherVente')} micro style={{marginBottom:10}} data-ventes-recherche=""/>
    {/* (27 oct., « pareil que Vinted ») « Mes vues » ne prend plus une ligne à
        lui seul : il est au bout de la ligne des filtres, et ne reprend toute
        la largeur que déplié (styles-annonces-ventes.css). */}
    <div className="vrm-ventes-filtres-ligne">
    <div className="vrm-rangee vrm-sales-filters vrm-filtres" role="group" aria-label={tr('td.filtrerVentes')} style={{display:'flex',gap:6,marginBottom:10}}>{tabs.map(([id,label])=><button key={id} type="button" aria-pressed={value===id} onClick={()=>onChange(id)} style={{whiteSpace:'nowrap',flexShrink:0,padding:'7px 14px',fontSize:12,fontWeight:600,cursor:'pointer',fontFamily:'inherit'}}>{label}</button>)}</div>
    {plateforme && <VuesVentes owner={AUTH.user?.id} plateforme={plateforme} valeur={{filtre:value,recherche:search}} onAppliquer={v=>{onChange(v.filtre);onSearch(v.recherche);}}/>}
    </div>
    {(search || value!=='all') && <div className="vrm-filter-recap"><span role="status">Filtres actifs</span><Bouton variante="discret" onClick={()=>{onSearch('');onChange('all');}}>Réinitialiser</Bouton></div>}
  </div>;
}

// (26 oct., « trop brouillon ») La ligne repliée dit aussi QUAND et SUR QUEL
// COMPTE (`sous`, une seconde ligne discrète), et l'état qui demande un geste
// (`ton="action"` : à expédier) se distingue des autres — sans autre couleur
// que l'ambre des choses à faire (§7).
// (31 oct., Julien : « on est obligé d'appuyer sur les points pour remplir le
// prix d'achat ou relier un achat ») `gestes` : ce qui MANQUE à la vente se fait
// sur la ligne elle-même, sous le titre — les MÊMES composants et les MÊMES
// écritures que dans le tiroir (`CoutAchatVente`), rien de neuf. Le tiroir ne
// change pas.
// (1er nov.) `benef` : les colonnes Achat · Bénéfice de la ligne (src/beneficeLigne.js,
// la règle de `beneficePaire`) — { etat, achatTxt, benefTxt, achatCentimes,
// benefCentimes }. Absent ⇒ la ligne d'avant, rien de plus.
// (1er nov., « je veux que ce soit clair ») `recap` : le RÉCAPITULATIF de la vente
// (maquette A, « fiche en lignes nettes ») — une fonction ({ titreId, fermerRef,
// fermer }) ⇒ le contenu ENTIER du tiroir (en-tête photo · N° · nom, phrase
// d'état et frise, l'argent en lignes, les détails, les gestes). Absent ⇒ le
// tiroir d'avant (Leboncoin, eBay). Rien d'autre ne change : même feuille, même
// fermeture d'un toucher à côté, même `FermeAuRetour`, même portail.
// (2 nov., Fusion) `frise` : la frise de suivi de la vente (src/design/Frise.jsx),
// posée sous la ligne ; `bas` : le geste principal (« Imprimer le bordereau ») et
// le transporteur. Absents ⇒ la ligne d'avant.
// (2 nov., 22 h, maquette FusionVentes « à l'identique ») `fusion` : { nom, num, site } —
// la ligne prend la forme de la maquette : photo 60 px, le nom et le prix sur la première
// ligne, la puce N° noire et le site, l'état ; les colonnes Achat · Bénéfice restent dans
// la page (mêmes `data-*`) mais ne s'affichent plus sur la carte (le tiroir les porte).
// (3 nov., critique #6) La frise du récapitulatif = celle de la ligne (Frise.jsx, 4 segments,
// « Vendue · Postée · Livrée · Payée »), projetée par `friseVenteFusion` des étapes PROUVÉES de
// `friseVente` (aucune règle neuve). Le bordereau n'est plus une 5ᵉ étape : une ligne de détail
// (« Bordereau reçu le 2 nov. »), seulement s'il est prouvé. Les dates des étapes faites suivent.
function RecapFrise({ etapes, cle = '', verification = false }) {
  const f = friseVenteFusion(etapes, { verification });
  if (!f) return null;
  const jour = (t) => new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' });
  const bord = etapes.find((x) => x.cle === 'bordereau');
  const dates = ETAPES_VENTE_FUSION.map(([c, l, src]) => { const x = etapes.find((y) => y.cle === src); return x && x.fait && x.t != null && src !== 'argent' ? `${l} le ${jour(x.t)}` : null; }).filter(Boolean);
  return <div className="vrm-recap-frise" data-recap-frise="" data-recap-bordereau={bord ? (bord.fait ? '1' : '0') : undefined}>
    <Frise etapes={f} cle={cle} className="vrm-fu-recap-frise" label={tr('ventes.vente3')}/>
    {(bord && bord.fait) || dates.length ? <p className="vrm-recap-frise-detail">{[bord && bord.fait ? (bord.t != null ? `Bordereau reçu le ${jour(bord.t)}` : 'Bordereau reçu') : null, ...dates].filter(Boolean).join(' · ')}</p> : null}
  </div>;
}
// ⟦← App.jsx #26⟧
// ⟦→ ecrans/Comptabilite.jsx #220⟧
function LigneVenteCompacte({ photo, photoNoeud = null, titre: titreNom, numTitre = '', sous = '', compte: compteBrut = undefined, etat, etatNoeud = null, ton = '', montant, children, numerosArticle = [], plateforme = '', initialOuvert = false, gestes = null, montantCentimes, benef, recap = null, friseEtat = null, frise = null, bas = null, basSeul = false, fusion = null, glisse = null, fl = null, ...props }) {
  const compte = compteFourni(compteBrut) ? compteBrut : undefined;
  // (5 nov., chantier E2) Le N° du titre en pastille `Numero` (la même qu'au téléphone) ; le texte
  // complet « N°x · nom » reste le nom lu et l'infobulle.
  const titre = numTitre ? `N°${numTitre} · ${titreNom || ''}` : titreNom;
  const [ouvert, setOuvert] = React.useState(initialOuvert);
  const panneau = React.useId();
  const declencheur = React.useRef(null);
  const fermer = React.useRef(null);
  React.useEffect(()=>{if(initialOuvert)setOuvert(true);},[initialOuvert]);
  React.useEffect(()=>{
    const autre=e=>{if(e.detail!==panneau)setOuvert(false);};
    window.addEventListener('vrm:vente-ouverte',autre);
    return()=>window.removeEventListener('vrm:vente-ouverte',autre);
  },[panneau]);
  React.useEffect(()=>{
    if(!ouvert)return;
    window.dispatchEvent(new CustomEvent('vrm:vente-ouverte',{detail:panneau}));
    fermer.current?.focus({preventScroll:true});
  },[ouvert,panneau]);
  const close=()=>{setOuvert(false);declencheur.current?.focus({preventScroll:true});};
  // (1er nov.) LE TIROIR SE CONDUIT COMME UNE FEUILLE. Ouvert, il gardait la
  //  main sur l'écran : sur téléphone la feuille du bas couvrait les filtres
  //  (« À expédier ») et un toucher au-dessus ne faisait rien d'autre que passer
  //  (banc `compact` : « un tiroir intercepte le clic »). Désormais :
  //   · un toucher sur la PAGE, hors du tiroir, le referme ET atteint sa cible
  //     (rien n'est empêché) — jamais un toucher dans le tiroir, sur sa propre
  //     ligne (elle bascule d'elle-même), ni dans une autre feuille ou une
  //     confirmation ouverte par-dessus (portail, `role="dialog"`) ;
  //   · au téléphone, la ligne ouverte remonte AU-DESSUS de la feuille (une
  //     marge de la hauteur de la feuille est réservée au bas de la page le
  //     temps qu'elle est ouverte) : la vente qu'on lit et les filtres restent
  //     visibles et touchables.
  React.useEffect(()=>{
    if(!ouvert)return undefined;
    const racine=document.documentElement;
    const dehors=(e)=>{
      const t=e.target;if(!t||typeof t.closest!=='function')return;
      const tiroir=document.getElementById(panneau);
      if(tiroir&&tiroir.contains(t))return;
      if(declencheur.current&&declencheur.current.contains(t))return;
      if(t.closest('.vrm-ledger-drawer-host,[role="dialog"],[role="alertdialog"],[aria-modal="true"]'))return;
      if(!t.closest('.vrm-app-shell'))return;
      setOuvert(false);
    };
    document.addEventListener('pointerdown',dehors,true);
    let posee=false;
    const raf=requestAnimationFrame(()=>{
      try{
        if(!window.matchMedia(MQ_TELEPHONE).matches)return;
        const tiroir=document.getElementById(panneau);const ligne=declencheur.current&&declencheur.current.closest('[data-ligne-ouverte]');
        if(!tiroir||!ligne)return;
        const haut=tiroir.getBoundingClientRect().top,r=ligne.getBoundingClientRect();
        const main=ligne.closest('.vrm-main');const z=(main&&typeof main.currentCSSZoom==='number'&&main.currentCSSZoom>0)?main.currentCSSZoom:1;
        racine.style.setProperty('--vrm-feuille-vente',Math.ceil((window.innerHeight-haut)/z)+'px');racine.setAttribute('data-feuille-vente',panneau);posee=true;
        const depasse=Math.min(r.bottom,r.top+declencheur.current.getBoundingClientRect().height)-(haut-12);
        if(depasse<=0)return;
        let defile=ligne.parentElement;
        while(defile&&defile!==document.body){const cs=getComputedStyle(defile);if(/(auto|scroll)/.test(cs.overflowY)&&defile.scrollHeight>defile.clientHeight)break;defile=defile.parentElement;}
        if(!defile||defile===document.body)defile=document.scrollingElement||racine;
        defile.scrollBy({top:depasse,behavior:'auto'});
      }catch(_){}
    });
    return()=>{document.removeEventListener('pointerdown',dehors,true);cancelAnimationFrame(raf);if(posee&&racine.getAttribute('data-feuille-vente')===panneau){racine.removeAttribute('data-feuille-vente');racine.style.removeProperty('--vrm-feuille-vente');}};
  },[ouvert,panneau]);
  // ⚠️ LE TIROIR N'EST MONTÉ QU'À SA PREMIÈRE OUVERTURE, PUIS GARDÉ (31 oct.).
  //    Depuis le 21 oct., chaque ligne montait d'avance son tiroir complet
  //    (photo, coûts, bordereau, facture…), même fermé : c'était l'essentiel du
  //    coût d'une lettre tapée dans Ventes (banc `ventes-frappe`). Fermé, il
  //    n'existait que caché (`hidden`) : rien de visible ne change. Une fois
  //    ouvert il reste monté (une saisie en cours survit à « Fermer »). Ce que
  //    les bancs lisaient dans un tiroir fermé, ils le lisent après l'avoir
  //    ouvert — ou sur la ligne quand la donnée y a sa place.
  const dejaOuvert = React.useRef(false);
  if (ouvert) dejaOuvert.current = true;
  const numerosFiche=[...new Set(numerosArticle.map(n=>String(n||'').trim()).filter(Boolean))];
  const numerosNote=[...new Set([...numerosFiche, fusion && fusion.num, numTitre].map(n=>String(n||'').trim()).filter(Boolean).map(cleNum))];
  // (14 nov., proposition 62) Toucher la ligne ouvre LA fiche de la paire (src/ficheLigne.js), désignée par
  // les N° que la liste a trouvés PAR IDENTITÉ (`numerosArticle`), son n° de transaction, son annonce — jamais
  // le titre. Le récapitulatif (ou le détail) de la vente y est rendu EN HAUT (`DansFiche`, place « contexte »).
  // Une vente sans N° ni transaction a sa clé de ligne (`panneau`) : la fiche de la LIGNE, « pas de paire reliée ».
  const attrsFl = attrsFicheLigne({ contexte: 'vente', site: plateforme || (fl && fl.site) || '', nums: numerosFiche, tx: fl && fl.tx, item: fl && fl.item,
    cle: 'l' + panneau, photo: typeof photo === 'string' ? photo : '',
    titre: titreNom || '', prix: typeof montant === 'string' ? montant : (fusion && typeof fusion.prix === 'string' ? fusion.prix : ''), sous: typeof etat === 'string' ? etat : '' });
  const ouvrirFiche = (e) => { const el = e && e.currentTarget && e.currentTarget.closest('[data-fiche-ligne]'); const l = el ? lireLigne(el) : null; if (l) { ouvrirLigne(l); return true; } return false; };
  const cleFl = attrsFl['data-fiche-ligne'] || '';
  return <div {...props} {...attrsFl} data-ligne-ouverte={ouvert} data-plateforme-vente={plateforme||undefined} data-vente-compte={compte||undefined} data-benef-cols={benef?'':undefined} data-fu-forme={fusion?'':undefined}>
    <button ref={declencheur} type="button" className="vrm-ledger-sale-toggle" aria-expanded={ouvert} aria-controls={panneau} aria-haspopup="dialog" aria-label={tr('studio.ouvrirActionsVente', { titre: titre || tr('studio.venteSansTitre') })} onClick={(e)=>{ if (!ouvrirFiche(e)) setOuvert(v=>!v); }}>
      <span className="vrm-ledger-photo-empty">{photoNoeud || <PhotoVente src={photo} size={46} portrait/>}</span>
      {fusion ? <span className="vrm-fu-vente-txt" data-fu-deux-lignes={fusion.deuxLignes ? '' : undefined}>
        <span className="vrm-fu-vente-l1"><span className="vrm-fu-vente-nom">{fusion.nom || tr('journee.sansTitre')}</span>{fusion.sousPrix || fusion.benefSu ? <span className="vrm-fu-vente-prixbloc" aria-hidden="true"><span className="vrm-fu-vente-prix">{fusion.prix || montant}</span>{fusion.sousPrix ? <span className="vrm-fu-vente-recu" data-fu-recu="">{fusion.sousPrix}</span> : null}{fusion.benefSu ? <span className="vrm-fu-vente-benefsu" data-fu-benef-su="">{fusion.benefSu}</span> : null}</span> : <span className="vrm-fu-vente-prix" aria-hidden="true">{fusion.prix || montant}</span>}</span>
        <span className="vrm-fu-vente-l2">{fusion.lot ? <span className="vrm-fu-lot" data-vente-lot={fusion.lot.n || ""} data-lot-nums={(fusion.lot.nums || []).join(",")} data-lot-non-relies={fusion.lot.nonRelies || 0}>{fusion.lot.n && new RegExp(`\\b${fusion.lot.n}\\s*articles?\\b`, "i").test(fusion.nom || "") ? null : <span className="vrm-fu-lot-mot">{fusion.lot.n ? tr('ventes.lotArticles', { x: String(fusion.lot.n) }) : tr('ventes.lot')}</span>}{(fusion.lot.nums || []).map((n) => <Numero key={n} n={n} taille="petit" data-fu-num=""/>)}{fusion.lot.nonRelies ? <span className="vrm-fu-lot-mot vrm-fu-lot-manque" data-lot-ligne-manque={fusion.lot.nonRelies}>{trj('ventes.nonRelies', { n: fusion.lot.nonRelies })}</span> : null}</span> : fusion.num ? <Numero n={fusion.num} taille="petit" data-fu-num=""/> : null}<span className="vrm-fu-site" data-site={fusion.site || plateforme}>{fusion.siteNom || ''}</span>{fusion.ref ? <span className="vrm-fu-vente-ref" data-fu-ref="">· {fusion.ref}</span> : null}{fusion.transp && fusion.transp.cle ? <span className="vrm-fu-vente-transp" title={fusion.transp.nom || ''} aria-label={fusion.transp.nom || ''} data-fu-transp-ligne={fusion.transp.cle} data-transporteur={fusion.transp.cle}><LogoTransporteur cle={fusion.transp.cle} taille={16}/></span> : null}{compte !== undefined ? <span className="vrm-fu-vente-compte" data-fu-compte="">· <CompteVente compte={compte} plateforme={plateforme} ou="ligne-court"/></span> : null}{fusion.taille ? <span className="vrm-fu-vente-taille" data-fu-taille={fusion.taille}>· {/^\d/.test(String(fusion.taille)) ? `T${fusion.taille}` : fusion.taille}</span> : null}</span>
        <span className="vrm-fu-vente-l3" data-ton={ton || undefined}>{etatNoeud || etat}</span>
      </span> : null}
      <span className="vrm-ledger-sale-title" title={titre}><span className="vrm-ledger-sale-nom">{numTitre ? <><Numero n={numTitre} taille="petit" data-titre-num=""/>{' '}{titreNom || tr('journee.sansTitre')}</> : (titre || tr('journee.sansTitre'))}</span>{(sous || compte !== undefined) ? <span className="vrm-ledger-sale-sous" data-vente-sous="">{/* (11 nov., Julien : « il MANQUE les logos de transporteur ») À l'ordinateur (colonne Article), le logo du transporteur connu au même endroit sur chaque ligne ; au téléphone c'est celui de la ligne « N° · Vinted · logo ». */}{fusion && fusion.transp && fusion.transp.cle ? <span className="vrm-ledger-sale-transp" title={fusion.transp.nom || ''} aria-label={fusion.transp.nom || ''} data-fu-transp-ligne={fusion.transp.cle} data-transporteur={fusion.transp.cle}><LogoTransporteur cle={fusion.transp.cle} taille={16}/></span> : null}<CompteVente compte={compte} plateforme={plateforme} ou="ligne"/>{compte !== undefined && sous ? ' · ' : ''}{sous}</span> : null}</span>
      <span className="vrm-ledger-sale-state" title={etat} data-ton={ton || undefined}>{etatNoeud || etat}</span>
      {/* (11 nov., lot ventes-achats-visuel) La frise FINE, dans la ligne : sous l'état au téléphone,
          dans la colonne « État » à l'ordinateur (une grille alignée : photo · N° + titre · état · prix ·
          bénéfice). Rien d'interactif dedans (des <span>) : un toucher ouvre la vente, comme avant. */}
      {friseEtat ? <span className="vrm-ledger-sale-frise" data-frise-ligne="">{friseEtat}</span> : null}
      <span className="vrm-ledger-sale-amount" data-prix-vente={montantCentimes ?? undefined}>{montant}</span>
      {benef ? <span className="vrm-ledger-sale-achat" data-achat-ligne={benef.achatCentimes ?? ''} data-achat-etat={benef.achatCentimes == null ? 'manque' : 'lu'}>{benef.achatTxt}</span> : null}
      {benef ? <span className="vrm-ledger-sale-benef" data-benef-ligne={benef.benefCentimes ?? ''} data-benef-etat={benef.etat} aria-label={benef.aria || undefined}>{benef.etat === 'partiel' ? <><span className="vrm-benef-borne">{tr('ventes.plus')} </span>{benef.benefTxt}</> : benef.benefTxt}</span> : null}
      <span className="vrm-ledger-sale-plus" aria-hidden="true">{ouvert?'−':'⋯'}</span>
    </button>
    {/* (3 nov., critique #5) Maquette FusionVentes : deux commandes au plus sur la carte (puce +
        bordereau). Le reste (prix d'achat, relier un achat, « Déposé », « sur Vinted ») passe
        derrière « … », le même motif que Colis — rien n'est retiré, un toucher l'ouvre. */}
    {/* (6 nov., vague 2) `basSeul` : la rangée du bas est toute visible (« Remettre en vente ») — pas de « … » vide. */}
    {/* (16 nov., lot ventes-clair — Julien : « les points doivent être remplacés ») Plus de « ⋯ » sur la ligne : toucher la vente
        ouvre sa fiche avec TOUS ses gestes ; « Prix d'achat ? » / « Relier un achat » sont des puces toujours visibles quand
        ils manquent, « Imprimer » et « Déposé » restent compacts sur la ligne. */}
    {frise}
    {/* (10 nov., lot BD) La note privée de chaque paire de la vente, par SON N° (jamais le titre). */}
    {numerosNote.length ? <div className="vrm-note-rangee" data-vente-notes="">{numerosNote.map((n) => <NotePaireCoque key={n} numero={n}/>)}</div> : null}
    {gestes ? <div className="vrm-ledger-gestes" data-gestes-ligne="">{gestes}</div> : null}
    {bas}
    {/* (11 nov., gestes-glisser) Le tiroir de LigneGlissable : un enfant DIRECT de la ligne. */}
    {glisse}
    {/* « Retour » (geste du téléphone, ← du navigateur) ferme d'abord le tiroir. */}
    {ouvert && <FermeAuRetour fermer={close}/>}
    {cleFl ? <DansFiche cle={cleFl} place="contexte" seulementFiche>
      {/* (29 déc., revue Ventes n° 31) une fonction : le récapitulatif n'est calculé que fiche ouverte */}
      {() => (recap ? <div className="vrm-recap vrm-recap-fiche" data-recap-vente="">{recap({ titreId: panneau+'-titre', fermerRef: fermer, fermer: fermerLigne })}</div>
        : <div className="vrm-ventes-liste"><div className={props.className} data-ligne-ouverte="true"><div className="vrm-ledger-sale-content">{children}</div></div></div>)}
    </DansFiche> : null}
    {dejaOuvert.current && createPortal(<div className="vrm-app-shell vrm-ledger-drawer-host" hidden={!ouvert}>
      <section className={recap?'vrm-ledger-drawer vrm-recap':'vrm-ledger-drawer'} role="dialog" aria-modal="false" aria-labelledby={panneau+'-titre'} id={panneau} data-recap-vente={recap?'':undefined} onKeyDown={e=>{if(e.target.matches('input,textarea,select,[contenteditable=true]'))return;if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();e.stopPropagation();close();}}}>
        {recap ? <div className="vrm-main vrm-ledger-drawer-body vrm-recap-corps">{recap({ titreId: panneau+'-titre', fermerRef: fermer, fermer: close })}</div> : <>
        <header className="vrm-ledger-drawer-head"><div><span>{tr('ventes.vente')}</span><h2 id={panneau+'-titre'}>{titre || tr('ventes.vente2')}</h2><p>{etat}{etat&&montant?' · ':''}{montant}</p></div><button ref={fermer} type="button" aria-label={tr('ventes.fermerDetailsVente')} onClick={close}><Icon name="close" size={18}/></button></header>
        <div className="vrm-main vrm-ledger-drawer-body">
          <div className="vrm-fiche-vente-acces"><span data-vente-acces="">{plateforme?plateforme[0].toUpperCase()+plateforme.slice(1):tr('ventes.vente2')}{compte !== undefined ? <> {tr('ventes.vendue')} <CompteVente compte={compte} plateforme={plateforme} ou="detail"/></> : null}{sous ? ` · ${sous}` : (compte === undefined ? tr('ventes.compteDateDans') : '')}</span>
          {numerosFiche.length?numerosFiche.map(n=><Bouton variante="discret" key={n} onClick={()=>{close();window.dispatchEvent(new CustomEvent('vrm:fiche-article',{detail:n}));}}>{trj('ventes.fiche3', { x: n })}</Bouton>):<small title={tr('ventes.numeroVrmConfirme')}>{tr('ventes.sansVrm')}</small>}</div>
          <div className="vrm-ventes-liste"><div className={props.className} data-ligne-ouverte="true"><div className="vrm-ledger-sale-content">{children}</div></div></div></div>
        </>}
      </section>
    </div>,document.body)}
  </div>;
}
function LigneVente({ photo, titre, meta, montant, actions, etat, etatNoeud = null, details, sous = '', compte = undefined, ton = '', data = null, numerosArticle = [], plateforme = '', floute = false, gestes = null, frise = null, suite = null, fl = null }) {
  return <LigneVenteCompacte fl={fl} {...(data || {})} gestes={gestes} frise={frise} numerosArticle={numerosArticle} plateforme={plateforme} photo={photo} titre={titre} sous={sous} compte={compte} ton={ton} etat={etat} etatNoeud={etatNoeud} montant={montant} initialOuvert={!!details?.props.ouvrir} className="vrm-sale-row vrm-shared-sale" style={{padding:'12px 14px',borderBottom:`1px solid ${C.border}`,...(floute?STYLE_FLOU:null)}}>
    <div className="vrm-sale-overview" style={{display:'flex',gap:12,alignItems:'flex-start'}}>
      <div className="vrm-sale-photo"><PhotoArticleAgrandissable src={photo} titre={titre}><PhotoVente src={photo} size={64} portrait/></PhotoArticleAgrandissable></div>
      <div className="vrm-sale-info" style={{flex:1,minWidth:0}}>
        <div className="vrm-sale-title" style={{fontSize:15,fontWeight:600,lineHeight:1.3,color:C.text}}>{titre || '(sans titre)'}</div>
        <div className="vrm-sale-meta" style={{fontSize:12,color:C.muted,marginTop:4}}>{meta}</div>
      </div>
      <div className="vrm-sale-price" style={{textAlign:'right',flexShrink:0}}><span className="vrm-display" style={{fontSize:17,fontWeight:700,color:C.text}}>{montant}</span>{actions}</div>
    </div>
    {details}
    {suite /* (10 nov., lot S) sous le détail : la facture Pro d'une vente d'un autre site */}
  </LigneVenteCompacte>;
}
// (5 nov.) L'ÉCRAN RESTE ALLUMÉ tant que le code / QR est affiché en grand (Screen Wake Lock) :
// au comptoir, un écran qui s'éteint fait tout recommencer. Refusé ou absent ⇒ rien (aucune erreur).
function GardeEcranAllume() {
  React.useEffect(() => {
    let verrou = null, vivant = true;
    const prendre = () => { try { if (navigator.wakeLock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then((v) => { if (vivant) verrou = v; else v.release().catch(() => {}); }).catch(() => {}); } catch (_) {} };
    prendre();
    const vis = () => { if (document.visibilityState === 'visible') prendre(); };
    document.addEventListener('visibilitychange', vis);
    return () => { vivant = false; document.removeEventListener('visibilitychange', vis); try { if (verrou) verrou.release().catch(() => {}); } catch (_) {} };
  }, []);
  return null;
}
// Le QR d'un colis Leboncoin : l'image si elle charge, sinon un lien (api.leboncoin
// peut exiger la session). On ne PROMET pas l'image — on la montre si elle vient,
// sinon la porte vers elle. Même principe que PhotoVente.
function QrColis({ url, size = 88 }) {
  const [ko, setKo] = React.useState(false);
  if (!url || !/^https?:\/\//.test(String(url))) return null;
  if (ko) return <a href={url} target="_blank" rel="noreferrer" style={{ flexShrink: 0, width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', border: `1px solid ${C.border}`, borderRadius: 12, background: C.bg, color: C.accentTexte, fontSize: 11, fontWeight: 700, textDecoration: 'none', padding: 6 }}>Voir le QR ↗</a>;
  return <a href={url} target="_blank" rel="noreferrer" style={{ flexShrink: 0, lineHeight: 0 }}><img src={url} alt={tr('ac.codes.qr')} data-stream-image="code" width={size} height={size} onError={() => setKo(true)} style={{ width: size, height: size, borderRadius: 12, background: '#fff', border: `1px solid ${C.border}`, objectFit: 'contain' }} /></a>;
}
// ⟦← App.jsx #27⟧
// Les N° à barrer (une liaison a remplacé un N° déjà donné), jusqu'à « C'est écrit ».
function BlocBarrerVc({ titres = {} }) {
  const vcLoc = useVcLocal();
  const liste = numerosABarrer(vcLoc.liens);
  if (!liste.length) return null;
  return <section className="vrm-lvc-barrer" data-vc-a-barrer={liste.length} aria-label={tr('annonces.barrer')}>
    <h3>{liste.length > 1 ? tr('annonces.barrer2', { listeN: String(liste.length) }) : tr('annonces.barrer3')}</h3>
    {liste.map((x) => <div key={x.productId} className="vrm-lvc-barrer-ligne" data-vc-barrer={x.productId} data-vc-barrer-de={x.de} data-vc-barrer-vers={x.vers}>
      <span><s>N°{x.de}</s> → <b>N°{x.vers}</b>{titres[x.productId] ? ` · ${String(titres[x.productId]).slice(0, 48)}` : ''}</span>
      <button type="button" className="vrm-lvc-geste" data-vc-barre={x.productId} onClick={() => { const e = lienDe(vcCarte('vrm_vc_liens'), x.productId); if (e) gesteVrm(`N°${x.de} barré`, [{ k: 'vrm_vc_liens', type: 'champs', id: String(x.productId), apres: { ecrit: new Date().toISOString() }, avant: { ecrit: e.ecrit } }], { vrm_vc_liens: vcSetter('vrm_vc_liens') }); }}>{tr('annonces.ecrit')}</button>
    </div>)}
  </section>;
}
// ⟦← App.jsx #28⟧
// ⟦→ ecrans/Stats.jsx #14⟧
const nomPays = (cc) => {
  try { if (typeof Intl !== 'undefined' && Intl.DisplayNames) { const n = new Intl.DisplayNames(['fr'], { type: 'region' }).of(cc); if (n && n !== cc) return n; } } catch (_) {}
  return cc;
};
// LA RÈGLE, pure (testée par scripts/audit-repartitions.cjs) : des ventes, un
// index transaction → {item, cc}, un index annonce → {brand, size, createdTs},
// les dates lues sur la page. Rend des comptes PAR NOTION avec leur couverture.
const repartitionsVentes = ({ ventes, txn, items, dates, ecarte, nommer = null }) => {
  const garde = (Array.isArray(ventes) ? ventes : []).filter((o) => o && classifyOrderStatus(o.status) !== 'cancelled' && !(typeof ecarte === 'function' && ecarte(o)));
  const vide = () => ({ par: {}, n: 0 });
  const R = { total: garde.length, marques: vide(), tailles: vide(), modeles: vide(), pays: txn ? vide() : null, delai: null };
  const ajoute = (b, k, eur) => { if (!k) return; const e = b.par[k] || (b.par[k] = { k, n: 0, eur: 0 }); e.n += 1; e.eur += eur; b.n += 1; };
  const jours = [], tailles = [];
  for (const o of garde) {
    const eur = montantCommande(o);
    const tx = String(o.transaction_id || '');
    const t = (txn && tx && txn[tx]) || null;
    const it = (t && t.item && items && items[t.item]) || null;
    // (31 oct.) La clé vient de `clesVenteStats` — la même pour les marges de
    // « Bénéfice et marge » (§11).
    const cles = clesVenteStats(o.title, it);
    ajoute(R.marques, cles.marque, eur);
    tailles.push({ taille: cles.taille, eur, cat: String((t && t.cat) || (it && it.cat) || '') });
    ajoute(R.modeles, cles.modele, eur);
    if (R.pays && t && t.cc) ajoute(R.pays, t.cc, eur);
    if (it) {
      const enLigne = dateMiseEnLigneMs(it, dates || null);
      const vendu = Date.parse(o.date || '');
      if (enLigne != null && vendu > 0 && vendu >= enLigne) jours.push((vendu - enLigne) / 86400000);
    }
  }
  for (const x of (nommer ? nommer(tailles) : tailles)) ajoute(R.tailles, x.taille, x.eur);   // (31 déc.) une taille dit sa famille dès qu'il y en a plusieurs
  if (items) {
    jours.sort((a, b) => a - b);
    R.delai = jours.length ? {
      n: jours.length,
      moyenne: jours.reduce((a, b) => a + b, 0) / jours.length,
      mediane: jours.length % 2 ? jours[(jours.length - 1) / 2] : (jours[jours.length / 2 - 1] + jours[jours.length / 2]) / 2,
      rapide: jours.filter((j) => j <= 7).length,
    } : { n: 0 };
  }
  return R;
};
// ⟦← App.jsx #29⟧
// ⟦→ ecrans/Comptabilite.jsx #246⟧
function RepartitionsVentes({ panelOff, apercu = false }) {
  const { ventes, ko } = useVentesCoque();
  const [extras, setExtras] = React.useState(undefined);
  React.useEffect(() => { let mort = false; lireExtrasRepartition().then((x) => { if (!mort) setExtras(x); }).catch(() => { if (!mort) setExtras({ txn: null, items: null, dates: null }); }); return () => { mort = true; }; }, []);
  const [mode, setMode] = React.useState('marques');
  const catsV = React.useMemo(() => (extras && extras.txn ? Object.values(extras.txn) : null), [extras]), tableT = useTableTailles(catsV);
  const R = React.useMemo(() => {
    if (!Array.isArray(ventes)) return null;
    const hAcc = comptesHorsTotauxLus(load);   // (12 déc., chiffres-alignes) une répartition est un total : écartés ET personnels
    const ecarte = (o) => compteEcarte(o && o._acc && o._acc.vinted_user_id, hAcc, panelOff || {});
    const x = extras || {};
    return repartitionsVentes({ ventes, txn: extras ? x.txn : {}, items: extras ? x.items : null, dates: x.dates, ecarte, nommer: (l) => nommerTailles(l, tableT) });
  }, [ventes, extras, panelOff, tableT]);
  const sCarte = {padding:18,background:C.card,border:`1px solid ${C.border}`,borderRadius:12,boxShadow:C.shadow};
  const sNote = {fontSize:13,color:C.muted,lineHeight:1.5};
  const titre = <div style={{fontSize:15,fontWeight:600,color:C.text,letterSpacing:-0.15}}>Ce qui se vend</div>;
  if (ventes === undefined) return <div data-stats-carte="repartitions" data-repart-etat="encours" style={sCarte}>{titre}<div style={{...sNote,marginTop:8}}>Je lis tes ventes…</div></div>;
  if (!R) return <div data-stats-carte="repartitions" data-repart-etat="passu" style={sCarte}>{titre}<div style={{...sNote,marginTop:8}}>Tes ventes n'ont pas pu être lues : rien n'est réparti. Rouvre l'écran dans un moment.</div></div>;
  if (apercu) return <section className="vrm-analyses-ventes" aria-label={tr('journee.analysesVentes')}>
    <p className="vrm-analyses-perimetre">Vinted · toutes périodes · données reçues</p>
    <div className="vrm-analyses-duo">{[['marques','Marques vendues'],['pays','Pays des acheteurs']].map(([cle,titre])=>{
      const bloc=R[cle];const lignes=bloc?Object.values(bloc.par).sort((a,b)=>b.n-a.n):[];
      const top=lignes.slice(0,5);const nom=k=>cle==='pays'?nomPays(k):k;
      const attente=cle==='pays'&&extras===undefined;
      return <div key={cle} className="vrm-analyse-mini" data-analyse={cle}><h4>{titre}</h4>
        {attente?<p>Lecture des pays…</p>:!bloc?<p>Lecture indisponible.</p>:!bloc.n?<p>{cle==='pays'?'Aucun pays reçu.':'Aucune marque identifiée.'}</p>:<>
          <RepartitionAnneau elements={top.map(e=>({...e,k:nom(e.k)}))} total={bloc.n}/>
          <ul>{top.map(e=><li key={e.k}><span title={nom(e.k)}>{nom(e.k)}</span><b>{Math.round(e.n/bloc.n*100)}&nbsp;%</b></li>)}{lignes.length>5&&<li><span>Autres</span><b>{Math.round((bloc.n-top.reduce((n,e)=>n+e.n,0))/bloc.n*100)}&nbsp;%</b></li>}</ul>
          <small>{bloc.n} sur {R.total} ventes renseignées</small>
        </>}
      </div>;
    })}</div>
    {!!(ko||[]).length&&<p className="vrm-analyses-perimetre">Lecture partielle : certains comptes n’ont pas pu être lus.</p>}
  </section>;
  const libelles = { marques: 'Marques', tailles: 'Tailles', modeles: 'Modèles', pays: 'Pays' };
  const bloc = R[mode];
  const lignes = bloc ? Object.values(bloc.par).sort((a, b) => b.n - a.n || b.eur - a.eur) : [];
  const top = lignes.slice(0, 6);
  const autres = lignes.slice(6).reduce((a, e) => ({ n: a.n + e.n, eur: a.eur + e.eur, k: a.k + 1 }), { n: 0, eur: 0, k: 0 });
  const maxN = Math.max(1, ...top.map((e) => e.n));
  const lib = (k) => mode === 'pays' ? nomPays(k) : mode === 'tailles' && /^\d+([.,]\d+)?$/.test(k) ? `T${k}` : k;
  const extrasPasSu = extras && extras.txn === null;
  const delai = R.delai;
  const jFmt = (j) => (j < 1 ? 'moins d’un jour' : `${Math.round(j)} j`);
  const manque = (ko || []).length;
  return (
    <div data-stats-carte="repartitions" data-repart-etat="lu" data-repart-total={R.total} style={sCarte}>
      <div style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',gap:10,flexWrap:'wrap'}}>
        {titre}
        <span style={{fontSize:13,color:C.muted}}>{R.total} vente{R.total > 1 ? 's' : ''} Vinted, tous comptes</span>
      </div>
      {/* Le temps de vente (28 déc., lot attribution) : la MÉDIANE (jamais la moyenne, au moins 3 ventes datées), la part
          vendue en moins d'une semaine, et SUR combien de ventes. */}
      <div data-repart-delai={delai && delai.n >= 3 ? Math.round(delai.mediane * 10) / 10 : ''} data-repart-delai-n={delai ? delai.n : ''} style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:'4px 16px',marginTop:14,paddingTop:12,borderTop:`1px solid ${C.border}`}}>
        <div style={{minWidth:0}}>
          <div style={{fontSize:13,color:C.muted,fontWeight:400}}>{tr('stats.moitiePart')}</div>
          <div className="vrm-display" style={{fontSize:20,fontWeight:700,color:delai && delai.n >= 3 ? C.text : C.muted,letterSpacing:-0.5,marginTop:4,fontVariantNumeric:'tabular-nums'}}>{delai && delai.n >= 3 ? jFmt(delai.mediane) : '—'}</div>
        </div>
        <div style={{minWidth:0}}>
          <div style={{fontSize:13,color:C.muted,fontWeight:400}}>{tr('stats.moinsSemaine')}</div>
          <div className="vrm-display" style={{fontSize:20,fontWeight:700,color:delai && delai.n ? C.text : C.muted,letterSpacing:-0.5,marginTop:4,fontVariantNumeric:'tabular-nums'}}>{delai && delai.n ? `${delai.rapide} / ${delai.n}` : '—'}</div>
        </div>
        <div style={{...sNote,fontSize:11,gridColumn:'1 / -1',marginTop:2}}>
          {extras === undefined ? 'Je lis les dates de mise en ligne…'
            : !delai ? "Tes annonces n'ont pas pu être lues : le temps de vente n'est pas calculé."
            : delai.n === 0 ? "Aucune vente n'a encore sa date de mise en ligne connue."
            : <>De la mise en ligne à la vente · sur {delai.n} vente{delai.n > 1 ? 's' : ''} dont la date de mise en ligne est connue (sur {R.total}).</>}
        </div>
      </div>
      <div role="group" aria-label={tr('td.repartition')} style={{display:'flex',gap:3,background:C.card2||C.bg,borderRadius:12,padding:3,marginTop:14,width:'fit-content',maxWidth:'100%',flexWrap:'wrap'}}>
        {Object.entries(libelles).map(([k, l]) => (
          <button key={k} type="button" data-repart-mode={k} aria-pressed={mode === k} onClick={() => setMode(k)} style={{border:'none',borderRadius:999,padding:'5px 12px',fontSize:13,fontWeight:600,cursor:'pointer',fontFamily:'inherit',minHeight:32,background:mode === k ? C.card : 'transparent',color:mode === k ? C.text : C.muted,boxShadow:mode === k ? C.shadow : 'none'}}>{l}</button>
        ))}
      </div>
      <div className="vrm-repartition-visuel">
      {bloc?.n>0 && <RepartitionAnneau elements={top.map(e=>({...e,k:lib(e.k)}))} total={bloc.n}/>}
      <div data-repart-liste={mode} style={{marginTop:12}}>
        {mode === 'pays' && extrasPasSu ? <div style={sNote}>Le détail des transactions n'a pas pu être lu : pays non affiché.</div>
          : mode === 'pays' && extras === undefined ? <div style={sNote}>Je lis le pays de tes clients…</div>
          : !top.length ? <div style={sNote}>Rien à répartir pour l'instant.</div>
          : <div style={{display:'flex',flexDirection:'column',gap:9}}>
              {top.map((e) => (
                <div key={e.k} data-repart-ligne={e.k} data-repart-n={e.n} style={{display:'grid',gridTemplateColumns:'minmax(70px, 34%) 1fr auto',alignItems:'center',gap:10}}>
                  <span style={{fontSize:13,color:C.text,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}} title={lib(e.k)}>{lib(e.k)}</span>
                  <div style={{height:8,background:C.card2||C.bg,borderRadius:6,overflow:'hidden'}}><div style={{width:`${Math.max(4, e.n / maxN * 100)}%`,height:'100%',background:C.accent,borderRadius:6}}/></div>
                  <span style={{fontSize:13,color:C.muted,whiteSpace:'nowrap',fontVariantNumeric:'tabular-nums',textAlign:'right'}}><b style={{color:C.text,fontWeight:600}}>{e.n}</b> · {fmt(e.eur)}</span>
                </div>
              ))}
              {autres.n > 0 && <div style={{fontSize:13,color:C.muted}}>+ {autres.k} autre{autres.k > 1 ? 's' : ''} · {autres.n} vente{autres.n > 1 ? 's' : ''} · {fmt(autres.eur)}</div>}
            </div>}
        {bloc && <div data-repart-couverture={`${bloc.n}/${R.total}`} style={{...sNote,fontSize:11,marginTop:10}}>
          Sur {bloc.n} vente{bloc.n > 1 ? 's' : ''} dont {mode === 'pays' ? 'le pays du client' : mode === 'marques' ? 'la marque' : mode === 'tailles' ? 'la taille' : 'le modèle'} est connu{mode === 'marques' || mode === 'tailles' ? 'e' : ''} (sur {R.total}){mode === 'pays' ? ' · lu dans le détail de la transaction' : mode === 'modeles' ? ' · lu dans le titre' : ' · lue sur l’annonce, sinon dans le titre'}.
        </div>}
        {manque > 0 && <div style={{...sNote,fontSize:11,marginTop:4}}>Sans {manque} compte{manque > 1 ? 's' : ''} dont les ventes n'ont pas pu être lues.</div>}
      </div>
      </div>
    </div>
  );
}
// ⟦← App.jsx #30⟧
// ⟦→ ecrans/Comptabilite.jsx #251⟧

// Ce que le tampon a dû faire quand la page n'avait pas de zone libre (3 nov.).
function TamponPose({ r }) {
  const f = (r && r.fiches) || 0, b = (r && r.bandes) || 0;
  if (!f && !b) return null;
  return <div data-tampon-pose={f ? 'fiche' : 'bande'} style={{ fontSize: 12, color: C.muted, lineHeight: 1.45, marginBottom: 8, textAlign: 'left' }}>
    {f > 0 && <div>Pas de place sur {f > 1 ? `${f} étiquettes` : 'l’étiquette'} : N° et titre sur une <b style={{ color: C.text }}>fiche colis</b> juste après.</div>}
    {b > 0 && <div>Pas de place sur {b > 1 ? `${b} bordereaux` : 'le bordereau'} : N° et titre dans une <b style={{ color: C.text }}>bande dessous</b>, taille réelle gardée.</div>}
  </div>;
}
// ⟦← App.jsx #31⟧
function CaseCgv({ cases, onChange, avecCode, paiement = false }) {
  const c = cases || {};
  const [code, setCode] = React.useState(CODE_CREATEUR_TAPE.v);
  const [voirCode, setVoirCode] = React.useState(!!CODE_CREATEUR_TAPE.v);
  // (24 déc.) « J'ai un code » : le serveur dit, pendant la frappe, si le code existe et de qui il est (créateur ou
  // parrain) — `undefined` rien · { etat } (src/abonnement/codePaiement.js). Rattaché au toucher ⇒ « Code appliqué ».
  const [verdict, setVerdict] = React.useState(undefined);
  React.useEffect(() => {
    if (!avecCode || !code) { setVerdict(undefined); CODE_CREATEUR_TAPE.sorte = null; return undefined; }
    let mort = false;
    setVerdict({ etat: 'verif' }); CODE_CREATEUR_TAPE.sorte = null;
    const t = setTimeout(async () => {
      const v = await lireVerdictCode(code);
      if (mort) return;
      if (v.etat === 'ok' && CODE_CREATEUR_TAPE.v === code) CODE_CREATEUR_TAPE.sorte = v.sorte;
      setVerdict(v.etat === 'court' ? undefined : v);
    }, 450);
    return () => { mort = true; clearTimeout(t); };
  }, [code, avecCode]);
  React.useEffect(() => {
    if (!avecCode) return undefined;
    const relu = () => { if (code && !CODE_CREATEUR_TAPE.v) setVerdict({ etat: 'applique' }); };
    window.addEventListener('vrm-abonnement-relire', relu);
    return () => window.removeEventListener('vrm-abonnement-relire', relu);
  }, [code, avecCode]);
  const phrase = phraseVerdict(verdict);
  const pose = (k) => (ev) => onChange({ ...c, [k]: ev.target.checked });
  // (24 déc., parcours-client) Chaque case se touche au doigt sur toute sa ligne : 44 px au moins (la 1re faisait 38 px à 390).
  const ligne = { display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13, color: C.text, marginTop: 10, lineHeight: 1.45, cursor: 'pointer', minHeight: 44, boxSizing: 'border-box' };
  const boite = { marginTop: 2, width: 16, height: 16, flex: '0 0 auto' };
  return (<>
    <label data-case-cgv={c.cgv ? 'cochee' : 'vide'} style={ligne}>
      <input type="checkbox" checked={!!c.cgv} onChange={pose('cgv')} style={boite}/>
      <span>{tr('abo.case.cgv.avant')} <a href={lienCgv()} target="_blank" rel="noopener noreferrer" style={{ color: C.text }}>{tr('abo.case.cgv.lien')}</a> {tr('abo.case.cgv.apres')}</span>
    </label>
    <label data-case-acces-immediat={c.acces ? 'cochee' : 'vide'} style={ligne}>
      <input type="checkbox" checked={!!c.acces} onChange={pose('acces')} style={boite}/>
      <span>{tr('abo.case.acces')} (<a href="/legal/retractation.html" target="_blank" rel="noopener noreferrer" style={{ color: C.text }}>{tr('abo.case.acces.lien')}</a>).</span>
    </label>
    {paiement ? <div style={{ marginTop: 10 }}><CaseRisques coche={!!c.risques} onChange={(v) => onChange({ ...c, risques: v })}/></div> : null}
    {avecCode ? (voirCode ? (
      <div data-code-createur-paiement="" data-code-paiement-etat={verdict ? verdict.etat : ''} data-code-paiement-sorte={verdict && verdict.sorte ? verdict.sorte : undefined} style={{ ...ligne, flexDirection: 'column', gap: 6, cursor: 'auto' }}>
        <label htmlFor="vrm-code-paiement">{tr('paiement.code.champ')} <span style={{ color: C.muted }}>{tr('auth.champ.facultatif')}</span></label>
        <input id="vrm-code-paiement" type="text" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={40} placeholder={tr('paiement.code.exemple')} value={code}
          aria-describedby={phrase ? 'vrm-code-paiement-verdict' : undefined} aria-invalid={verdict && verdict.etat === 'inconnu' ? 'true' : undefined}
          onChange={(ev) => { const v = codeSaisi(ev.target.value); CODE_CREATEUR_TAPE.v = v; CODE_CREATEUR_TAPE.sorte = null; setCode(v); }}
          data-code-paiement-champ=""
          style={{ minHeight: 44, padding: '0 12px', borderRadius: 10, border: `1px solid ${C.border}`, background: 'transparent', color: C.text, font: 'inherit', fontSize: 16, letterSpacing: '.06em' }}/>
        {phrase ? <span id="vrm-code-paiement-verdict" role="status" aria-live="polite" data-code-paiement-phrase="" style={{ color: verdict.etat === 'ok' || verdict.etat === 'applique' ? C.text : C.muted, fontWeight: verdict.etat === 'ok' || verdict.etat === 'applique' ? 600 : 400, overflowWrap: 'anywhere' }}>{tr(phrase.cle, phrase.vars)}</span> : null}
      </div>
    ) : <button type="button" className="sb-lien" style={{ minHeight: 44, marginTop: 6 }} onClick={() => setVoirCode(true)} data-code-createur-paiement-ouvrir="">{tr('paiement.code.ouvrir')}</button>) : null}
  </>);
}
// ⟦← App.jsx #32⟧
function TeteEquipe({ titre, sous, onPropre }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
      <VrmLogo size={36} style={{ color: C.text }}/>
      <div style={{ flex: '1 1 200px', minWidth: 0 }}>
        <div style={{ fontSize: 20, fontWeight: 700, color: C.text, letterSpacing: -0.3 }}>{titre}</div>
        {sous && <div style={{ fontSize: 13, color: C.muted, marginTop: 2, overflowWrap: 'anywhere' }}>{sous}</div>}
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" data-equipe-propre="" onClick={onPropre} style={{ border: `1px solid ${C.border}`, background: C.card, color: C.text, borderRadius: 12, padding: '8px 12px', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Ma propre boutique</button>
        <button type="button" onClick={() => { seDeconnecter({ question: false }); }} style={{ border: 'none', background: 'transparent', color: C.muted, cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, padding: '8px 4px' }}>Se déconnecter</button>
      </div>
    </div>
  );
}
export { LigneVenteCompacte, RepartitionsVentes, FraicheurAnnonces, CaseCgv, CoutAchatVente, LigneConv, BlocComptesMuets, BienDemarrerApp, TeteFil, FicheConvVolet, ComposeConv, LigneVente, FiltresVentes, TeteEquipe, BlocBarrerVc, BulleConv, RecapFrise, QrColis, RapidesConv, LigneRelais, TamponPose, PiedSansEnvoi, GardeEcranAllume, PhotoArticleAgrandissable, CadreFil, FeuilleCreerVinted, CarteParrainageApp, ChipsModeles };
