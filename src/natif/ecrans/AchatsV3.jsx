// ── ACHATS, LE DESSIN v3 (8 déc. — Julien : « vas-y applique ça », les maquettes iPhone « droite » et ordinateur « B ») ──────
// Téléphone (390), de haut en bas : le grand titre et ses trois ronds (Calculette, Relier, ⋯ — la coque) ; les puces « À jour » et
// « Données du … ? » (src/achats/PucesAchats.jsx, la coque) ; Plateformes · Comptes (la coque) ; PUIS ici :
//   · les compteurs « À retirer · En route · À relier » (une case de 52 : le nombre sur le libellé ; l'active pleine d'encre) ;
//   · la recherche « Achat, N°, code », le tri (Priorité) et « Liste » (deux ronds) ;
//   · la liste : À retirer groupée PAR POINT RELAIS (épingle, nom, nombre ; une rangée par colis : vignette, titre,
//     « Jusqu'au … », le code en plaque à chasse fixe — « QR » quand le code est un QR) ; En route, À relier : leurs achats ;
//   · « N remboursés ou plus anciens › » ; la carte « Argent à revenir » EN BAS.
// Ordinateur (≥ 1024, « B ») : la barre d'outils (compteurs sur une ligne, recherche, Priorité ⌄), puis deux colonnes — la liste à
// gauche ; à droite (360) la carte « Argent à revenir », la carte « Points relais » (nom, nombre ; toucher met le point en vue) et
// le lien des remboursés.
// AUCUN NOMBRE N'EST CALCULÉ ICI : la vitrine (src/natif/ecrans/AchatsVitrine.jsx) passe ses comptes — « À retirer » = les colis
// COMPTÉS des points (`colisDuPoint`, la règle de la section, du widget et de Ma journée, §5 ; null = pas su ⇒ « — ») ; « En route »
// = les achats en route ou « arrivée à confirmer » ; « À relier » = les achats libres de la série. Chaque case montre la liste de SON
// nombre. Code et relais par identité seulement (ceux du colis du point) ; le QR est celui FOURNI (jamais fabriqué), en grand
// dans le comptoir des codes (`Guichet`), qui porte aussi « Retiré ».
// Rien n'est perdu : « Liste » ramène le tableau détaillé (arrivés, payés, annulés, autres sites : tout y est) ; les colis « à
// vérifier » restent dits (une ligne, ils se déplient dans leur point) ; « ⋯ » porte Ajouter, Retrouver, Arrivée, Points relais,
// le compte et l'aide.
import { texteContenu } from '../../contenuColis.js';
import { nomSecable } from '../../nomSecable.jsx';
import React from 'react';
import { arriveePrevue } from '../../relaisPrevision.js';   // (9 déc., v4 10) « Arrivent demain » : l'arrivée LUE seulement
import { pastilleSouk } from '../../achats/pastilleSouk.js';   // (22 déc.) « via Souk »
import { tr, date as dateLangue, localeCourante } from '../../i18n/index.js';
import { StatutsChoix } from '../StatutsChoix.jsx';   // (18 déc.) maquettes « statuts » à choisir
import { Pilule, PiluleMenu, IconeV3, LigneAlerte, Compteurs } from '../v3.jsx';
import { publierPartageAchats } from '../../achats/nombresAchatsSites.js';
import { partagerOnglets, ongletsMontres, ongletOuvert, ongletConnu, ONGLETS_TELEPHONE } from '../../achats/ongletsAchats.js';
import { retoursUnis } from '../../achats/retoursUnis.js';
import RetoursUnis from './RetoursUnis.jsx';   // (19 déc. soir) les six onglets
// (20 déc.) Plus de « Photos · Liste » : à l'ordinateur, les cases sont TOUJOURS en rangées de tableau (`enTableau`).   // (10 déc.) les cases
import { mentionVerif, echeanceColis, dateRangeColis, cleAdressePoint } from '../../retraitsVue.js';
import { finDuJourParis } from '../../../api/_lib/limite-envoi.js';   // (21 déc.) la fin du jour LU, heure de Paris : l'anneau se remplit jusque-là
import { gardeDe } from '../../../api/_lib/retrait-colis.js';
import { AnneauDelai } from '../AnneauDelai.jsx';   // (17 déc.) le délai de retrait en anneau
import { nomPlateforme } from '../../plateformes.js';
import { LogoSite } from '../LogoSite.jsx';   // (22 déc., achats-plateformes) le logo du site sur chaque rangée (plusieurs sites seulement)
import { FiltresTuilesAchats, ToucheFiltresAchats, useFiltresAchats } from '../../achats/FiltresTuilesAchats.jsx';
import { nFiltresActifs } from '../../achats/filtresAchats.js';
import { mentionRecu } from '../../mentor/mention.js';   // (15 déc., mentor) « Pas de reçu » sur la ligne
import { IcItineraire, CarteAchat, CarteColisRetire, GlisserRetire, CarteColis, LogoColis, CaseLogo, BoutonRetire, EntetePoint, CarteEnRoute, PlusDuPoint, GroupePoint, GroupesPrets, cartePret, AussiAuPoint, Couverture, AttenteCartes, moisEnMots } from './AchatsTel.jsx';
import { lazySur } from '../../chargementSur.js';
import { DepensesBande } from './DepensesBande.jsx';   // (31 déc.) dépensé aujourd'hui, cette semaine, ce mois
import { PilePoint } from './PilePoint.jsx';   // (26 déc.) les cartes du téléphone
import { memeNom, rueDuLieu } from '../../colis/pretsVinted.js';
import { repereDepuisPointsVinted } from '../../relaisColis.js';
import VoirEmailColis, { ID_EMAIL_RECU } from '../../VoirEmailColis.jsx';
import { trierRetraits, partEcoulee, distanceKm, TRIS_RETRAIT } from '../../colis/gestesRetrait.js';
import { envoyerRetrait, maPosition, positionConnue, dernierePosition } from '../../colis/envoyerRetrait.js';
import { noterDepart } from '../Guichet.jsx';
import { groupesArrivee, couperGroupes, couverturePoints } from '../../achats/arriveeAchat.js';
import './achats-v3.css';
import './carte-retraits-ordi.css';   // (1er janv. 2027, banc cases-fixes) avec l'écran : chargée avec la carte, elle changeait la largeur des colonnes et la hauteur des colis (220 → 308) une fois la liste montrée
import './achats-design.css';   // (21 déc., achats-design) la carte de retrait, le talon, la tête en une rangée
import { Lab, VignetteV4, titreTaille, titreTailleColle } from '../v4.jsx';
import { Attente } from '../Attente.jsx';
import { quandRelatif, IconeCompte } from '../RangeeArticle.jsx';   // (18 déc., rangees-articles) le moment et la silhouette du compte, comme Kops
import { AvatarCompte } from '../CompteV4.jsx';   // (21 déc., refonte d'Achats) la photo du compte sur la rangée, son initiale sinon
import { LogoTransporteur } from '../../PastilleTransporteur.jsx';
import { copierCode } from '../../copier.js';   // (26 déc.) toucher le code = le copier (la carte de l'ordinateur)
const CarteRetraitsOrdi = lazySur(() => import('./CarteRetraitsOrdi.jsx').catch(() => ({ default: () => null })));   // la carte n'est jamais indispensable
import { nomDuTransporteur, cleTransporteur } from '../../transporteursVisuels.js';
import { demanderRelierColis } from '../../retrouverColis.js';   // (23 déc.) « Relier » : la feuille d'Achats, sur CE n°, ces achats seulement   // (23 déc.) le nom et la clé d'un transporteur, depuis SON colis   // (9 déc.) la maquette v4 au téléphone
import { MarqueNouveau, useNouveautes } from '../../vu/Nouveaute.jsx';
import { Pourquoi } from '../Actions.jsx';   // (22 déc.) « Pourquoi ? » replié : la date ou le lieu pas lus
import { lieuExactDuPoint, ouvertureLueDuPoint, heureDite } from '../../colis/lieuExact.js';   // (22 déc., retrait-lieu-exact) le lieu exact d'un point : nom, adresse, horaires, source, écart, Itinéraire
import { enteteDuPoint } from '../../colis/enteteRetrait.js';   // (22 déc.) l'en-tête d'un point : la ville · le commerce   // (21 déc.) « Nouveau » : un colis à retirer pas encore vu (variante forte)
import { carteAchatsAttendue, noterFormeVue } from '../../attente/formesVues.js';   // (28 déc., v18-visuel2) la place de la carte, par case
// (30 déc., Julien : « le retrait par jour… je vais l'enlever ») « Retraits par jour » n'est plus rendu dans Achats (src/natif/ecrans/RetraitsJours.jsx reste).
import { ConfirmerAchat, RaisonConfirmer, achatAConfirmerIci } from '../../agir/ConfirmerAchat.jsx';
import RangeeAchat, { ListeRangees } from './RangeeAchat.jsx';   // (30 déc.) LA rangée de toutes les listes d'Achats sauf « À retirer »
import { partagerRetours } from '../../achats/ongletsAchats.js';
import { ColisStatsEntree } from './ColisStatsEntree.jsx';   // (30 déc., colisstats) « Arrivés et retirés »

const PAR_PAGE = 30;
// « ven. 26 » (le jour et son nom) ; au-delà d'une semaine, le mois aussi (« lun. 5 janv. ») — jamais une date à deviner.
const jourSemaine = (j) => { try { const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(String(j)) ? j + 'T12:00:00' : j); const loin = Math.abs(d.getTime() - Date.now()) > 6.5 * 864e5;
  return dateLangue(d, loin ? { weekday: 'short', day: 'numeric', month: 'short' } : { weekday: 'short', day: 'numeric' }); } catch (_) { return String(j || ''); } };
const jourCourt = (j) => { try { return dateLangue(new Date(/^\d{4}-\d{2}-\d{2}$/.test(String(j)) ? j + 'T12:00:00' : j), { day: 'numeric', month: 'short' }); } catch (_) { return String(j || ''); } };
const jourMs = (ms) => (ms ? jourCourt(ms) : '');
// Le code lu « 482913 » s'écrit « 482 913 » (lisible au comptoir) ; un autre format reste tel quel.
const codeLisible = (c) => String(c || '').replace(/^(\d{3})(\d{3})$/, '$1 $2');

// (13 déc.) la petite boutique du point relais (décorative : le nom est écrit et lu par aria-label).
const PointRelaisIc = () => <svg className="n-v4-relais-ic" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d="M4 9.5 5.5 4h13L20 9.5"/><path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0"/><path d="M5.5 12v8h13v-8"/><path d="M10 20v-4.5h4V20"/></svg>;
const SansPhoto = () => <span className="av3-sans-photo" aria-hidden="true"><VignetteV4 src="" taille={0}/></span>;   // (17 déc.) la vignette de Ventes (case grise, silhouette), plus un trait sur le fond

// (20 déc. soir, Julien : « c'est marqué en route, mais il y a pas le transporteur, ni l'endroit où il va arriver … tu dois l'avoir
// sur tous les achats ») OÙ VA UN ACHAT PAYÉ OU EN ROUTE : le point d'arrivée (`l.point`, e-mail ou conversation d'arrivée), sinon la
// DESTINATION de SA commande (`l.destination`, src/destinationAchat.js — le détail relu par l'extension, par identité) : le point,
// sa sorte LUE (consigne / point relais), ou « À domicile ». ⚠️ (26 déc., Julien : « pourquoi tu mets "détail pas encore lu" à chaque
// fois sous chaque truc ? Ça, tu m'enlèves ça ») Rien de lu ⇒ rien d'écrit sur la rangée ; combien sont connus se dit UNE fois en tête
// (`Couverture`), avec le geste ; la fiche de l'achat (« Arrive à ») garde sa raison. La sorte n'est jamais devinée du nom. Une seule règle pour la rangée Photos et la rangée Liste.
const CLE_CARTE_ORDI = 'vrm_achats_carte_ordi';
const carteOrdiAttendue = (vue) => { try { const v = (JSON.parse(localStorage.getItem(CLE_CARTE_ORDI) || 'null') || {})[vue]; return v === undefined ? vue === 'retirer' : v === 1; } catch (_) { return vue === 'retirer'; } };
const noterCarteOrdi = (vue, la) => { try { const o = JSON.parse(localStorage.getItem(CLE_CARTE_ORDI) || 'null') || {}; if (o[vue] !== (la ? 1 : 0)) localStorage.setItem(CLE_CARTE_ORDI, JSON.stringify({ ...o, [vue]: la ? 1 : 0 })); } catch (_) { /* rien */ } };
function ouVaAchat(t) {
  const l = (t && t.ligne) || null;
  // (la vitrine range un payé en `cat` « autre » / « relier » : c'est SON statut qui dit « payé » ou « en route » ; un achat que la règle
  // des colis met « à vérifier » — un lieu sans colis — n'est pas en chemin)
  const enChemin = !!l && !l.lot && (t.cat === 'route' || l.statut === 'route' || l.statut === 'paye') && !(l.etape && l.etape.aVerifier);
  const dest = l && l.destination && l.destination.connu ? l.destination : null;
  const point = l ? ((l.point && l.point.nom) || (l.arrivee && l.arrivee.nom) || (dest && dest.sorte !== 'domicile' ? dest.nom || '' : '')) : '';
  const lieu = l ? ((l.point && l.point.nom ? l.point.adresse : '') || (l.arrivee && l.arrivee.nom ? [l.arrivee.cp, l.arrivee.ville].filter(Boolean).join(' ') : '') || (dest && point && dest.nom === point ? [dest.cp, dest.ville].filter(Boolean).join(' ') : '')) : '';
  const sorte = !enChemin || !dest ? '' : dest.sorte === 'domicile' ? 'domicile' : point && dest.nom === point && dest.sorteDite ? dest.sorte : '';
  // (le nom qui dit déjà « Consigne … » / « Locker … » ne se répète pas : « Consigne Gare · consigne »)
  const sorteTexte = sorte === 'consigne' ? (/consigne|locker|casier/i.test(point) ? '' : tr('av.dest.consigne')) : sorte === 'relais' ? tr('av.dest.relais') : sorte === 'domicile' ? tr('av.dest.domicile') : '';
  const rienLu = enChemin && !point && sorte !== 'domicile';
  return { enChemin, point, lieu, sorte, sorteTexte, rienLu,
    cle: enChemin ? (sorte || (rienLu ? 'pas-lu' : 'pas-su')) : undefined };
}

// (21 déc., Julien : « je veux vraiment de la surbrillance ») UN ACHAT NOUVEAU (src/achats/achatsNouveaux.js, par SON n° de
// transaction) : une tuile teintée de l'accent, UNE diode de 6 px et « Nouveau » — ni orange ni pastille. Allumé jusqu'à ce qu'il
// ait été vu (sa rangée à l'écran), éteint à l'ouverture suivante.
// (22 déc.) La marque est celle du registre partagé (`MarqueNouveau` de src/vu/Nouveaute.jsx) : elle note « vu » (rangée 1 s à
// l'écran, ou touchée), pour tous les appareils, puis s'efface en fondu.
const titreAvecNouveau = (t, texte) => (t && t.nouveau ? <><MarqueNouveau genre="achats" id={String(t.cle)} t={Number(t.tCapte) > 0 ? Number(t.tCapte) : null} hote="[data-av-tuile]" className="av3-nouveau"/>{texte}</> : texte);
const attrsNouveau = (t) => ({ ...(t && t.nouveau ? { 'data-av-nouveau': '1' } : {}), ...(t && t.outil ? { 'data-av-outil': t.outil } : {}) });
// (21 déc., Julien : « Kops… ça vient exactement du même endroit ») L'achat lu sur Kops est un achat Vinted : la MÊME liste,
// l'outil dit en petit (« via Kops »), jamais une plateforme à part.
// (21 déc., refonte d'Achats — « comme Revolut ») Le compte : sa photo de profil (16 px), son initiale sinon ; un compte Kops n'a pas
// de photo Vinted lue ⇒ l'initiale. Jamais un identifiant brut.
const AvatarRangee = ({ t }) => { const [g, ...r] = String((t && t.compteCle) || '').split(':'); const uid = g === 'vinted' ? r.join(':') : '';
  return <AvatarCompte compte={{ uid, site: 'vinted', login: (t && t.compte) || '' }} taille={16} site={false}/>; };
// (22 déc., achats-plateformes) Le site de l'achat (son logo, son nom lu par le lecteur d'écran) quand plusieurs sites sont montrés, et
// « Relié » quand un article porte SON identité (`t.liaison`, posé par la vitrine — jamais par ressemblance).
const SITES_LOGO = new Set(['vinted', 'leboncoin', 'ebay', 'vestiaire']);
const MarqueSite = ({ t, plusieursSites }) => {
  const s = t && t.site && SITES_LOGO.has(t.site) ? t.site : '';
  return plusieursSites && s ? <span className="av3-site-logo" data-av-site-logo={s}><LogoSite site={s} taille={14} nom={tr('afa.site', { site: nomPlateforme(s) })}/></span> : null;
};
const MarqueRelie = ({ t }) => (t && t.liaison === 'relie' ? <span className="av3-hors" data-av-relie="">{tr('afa.relie')}</span> : null);
const MarqueOutil = ({ t }) => (t && t.outil ? <span className="av3-outil" data-av-outil-marque={t.outil}>{t.outil === 'kops' ? tr('kops.pastille') : t.outil === 'souk' ? pastilleSouk() : tr('av3.viaVtools')}</span> : null);

// (26 déc., Julien : « ça doit être beaucoup plus beau sur téléphone ») AU TÉLÉPHONE, chaque achat est une CARTE (./AchatsTel.jsx
// `CarteAchat`) : les mêmes valeurs que la rangée d'avant (prix, compte, date, outil, site, « Relié », n° de suivi, mention du reçu, lot).
// ── (30 déc., maquette approuvée) LES CHAMPS DE LA RANGÉE D'UN ACHAT (src/natif/ecrans/RangeeAchat.jsx), selon SA liste. Tout est LU :
// l'étape (`etapeChemin`), l'arrivée prévue lue, le transporteur dit, le point de SON colis ou de SA commande (`ouVaAchat`), le N°.
// La date : payé le (En livraison, Annulé), retiré / arrivé le (À valider), arrivé le (Vente finalisée) — jamais devinée.
const jourDuMs = (ms) => { try { return new Date(ms).toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
// La date que la rangée ÉCRIT (et par laquelle la liste se range) : le retrait, sinon l'arrivée, sinon l'achat.
export const dateRangee = (t, mode) => { const l = (t && t.ligne) || null, ms = (v) => (Number(v) > 0 ? Number(v) : 0);
  return (['confirmer', 'termines', 'probables'].includes(mode) ? ms(l && l.retrait && l.retrait.ms) || ms(l && l.arriveLeMs) : 0) || ms(t && t.t); };
export function champsRangee(t, mode) {
  const l = (t && t.ligne) || null, lot = l && l.lot ? l.lot : null;
  const trOk = l && l.transporteur && !l.transporteur.raison && l.transporteur.nom && l.transporteur.cle ? { cle: l.transporteur.cle, nom: l.transporteur.nom } : null;
  const ou = ouVaAchat(t);
  const point = ou.point || (ou.sorte === 'domicile' ? tr('ra.domicile') : '') || (mode === 'route' && !trOk ? tr('ra.pasDit') : '');
  const ms = (v) => (Number(v) > 0 ? Number(v) : 0);
  let etat = null, quand = ms(t && t.t), sorteDate = 'commande';
  const poserRecu = () => { const r = ms(l && l.retrait && l.retrait.ms), a = ms(l && l.arriveLeMs); if (r) { quand = r; sorteDate = 'retire'; } else if (a) { quand = a; sorteDate = 'arrive'; } };
  if (mode === 'route') {
    const ar = arriveePrevue({ estimee: t && t.estimee }), i = etapeChemin(t);
    etat = ar.cle === 'lue' && ar.dans === 0 ? { cle: 'eta0', texte: tr('a3.ch.eta0'), ton: 'arrive' } : ar.cle === 'lue' && ar.dans === 1 ? { cle: 'eta1', texte: tr('a3.ch.eta1'), ton: 'arrive' }
      : { cle: ETAPES_CHEMIN[i], texte: tr('a3.ch.etape.' + ETAPES_CHEMIN[i]), ton: i ? 'teal' : 'gris' };
  } else if (mode === 'confirmer') { etat = { cle: 'valider', texte: tr('a3.o.confirmer'), ton: 'geste' }; poserRecu(); }
  else if (mode === 'termines') { etat = { cle: 'finalisee', texte: tr('ra.etat.finalisee'), ton: 'vert' }; poserRecu(); }
  else if (mode === 'probables') { etat = { cle: 'relire', texte: tr('ra.etat.relire'), ton: 'gris' }; poserRecu(); }
  else if (mode === 'annules') etat = { cle: 'annule', texte: tr('ra.etat.annule'), ton: 'gris' };
  else if (t && t.etat) etat = { cle: 'etat', texte: String(t.etat).charAt(0).toUpperCase() + String(t.etat).slice(1), ton: 'gris' };
  const date = quand ? jourMs(quand) : '';
  if (mode === 'confirmer' && t.limiteSignaler) etat = { cle: 'valider', texte: tr('ra.limite', { date: jourMs(t.limiteSignaler) }), ton: 'geste' };   // (31 déc.) la limite pour signaler, à la place du « À valider » répété sur chaque ligne
  // (30 déc., revue) titre ET taille, toujours : la taille écrite dans le titre (« … taille 42 ») est lue par `titreTaille` et dite une fois.
  const tt = (ti, ta) => { const x = titreTaille(ti, ta), m = /^(.*\S) · ([^·]+)$/.exec(x); return m ? { titre: m[1], taille: m[2].trim() } : { titre: x, taille: '' }; };
  // Un lot : chaque article RELIÉ sur SA ligne (titre · taille) ; jamais « Lot de 2 · Nike ». Les cases pas encore reliées : « N à relier ».
  const arts = lot && Array.isArray(lot.articles) ? lot.articles.map((a) => tt(a.titre, a.taille)) : [];
  const nLot = lot ? Math.max(Number(lot.nCases) || 0, arts.length, (lot.photos || []).length, 2) : 0;
  if (lot && nLot > arts.length) arts.push({ titre: arts.length ? tr('ra.aRelier', { n: nLot - arts.length }) : tr('ra.lotARelier', { n: nLot }), taille: '', aRelier: true });
  const seul = lot ? null : tt(t.titre || tr('av.sansTitre'), t.taille || '');
  return { photos: lot ? (lot.photos.length ? lot.photos : ['']) : [t.photo || ''], titre: lot ? arts.map((a) => [a.titre, a.taille].filter(Boolean).join(' · ')).join(' + ') : seul.titre,
    taille: lot ? '' : seul.taille, articles: lot ? arts : null, transp: trOk, point,
    num: !lot && t.num ? String(t.num) : '',   // (1er janv. 2027) un lot porte PLUSIEURS N° : celui d'un seul de ses articles trompait ; chacun est dans la feuille du lot
    etat, date, prix: t.prix || '', quand, transpPasLu: !trOk && mode === 'confirmer' && !!l, outil: t.outil || '',
    // (31 déc., v19-relier) la date DIT ce qu'elle est : acheté, retiré ou arrivé le… (jamais un « il y a 8 h » dont on ne sait pas de quoi).
    dateDite: date ? tr('ra.d.' + sorteDate, { date }) : '' };
}
const marquesDe = (t, plusieursSites) => <><MarqueSite t={t} plusieursSites={plusieursSites}/><MarqueRelie t={t}/>{t.site === 'hors' ? <span className="av3-hors" data-av-hors="">{tr('ahp.marque')}</span> : null}<MarqueOutil t={t}/></>;
const carteAchat = (t, { Photo, onToucher, mode = '', groupe = false, plusieursComptes = false, plusieursSites = false, onRemettre = null }) => (
  <CarteAchat key={t.cle} t={t} onRemettre={onRemettre} Photo={Photo} onToucher={onToucher} mode={mode} groupe={groupe} plusieursComptes={plusieursComptes} attrs={attrsNouveau(t)} avatar={<AvatarRangee t={t}/>}
    titre={titreAvecNouveau(t, t.ligne && t.ligne.lot ? t.ligne.lot.nom : t.titre ? titreTailleColle(t.titre, t.taille) : tr('av.sansTitre'))}
    marques={marquesDe(t, plusieursSites)}/>
);

// La raison d'un colis « à vérifier », les MÊMES mots que la liste des points (src/natif/RetraitsPoints.jsx `MENTION`).
// (19 déc. soir, captures de Julien : « Au point depuis plus … », « Code pas encore lu · à vé… ») Au téléphone, UN état court par
// rangée, jamais coupé : la même raison (`mentionVerif`), en deux ou trois mots ; la phrase longue reste à l'ordinateur et au comptoir.
const MENTION_COURT = { depasse: 'retraits.mc.depasse', 'trop-long': 'retraits.mc.tropLong', 'sans-code': 'retraits.mc.sansCode', transporteur: 'retraits.mc.transporteur', doute: 'retraits.mc.doute', 'sms-inconnu': 'retraits.mc.smsInconnu', 'sans-suivi': 'retraits.mc.sansSuivi', autre: 'retraits.m.autre' };
const GESTE_VERIF = { depasse: 'r22.g.depasse', 'trop-long': 'r22.g.retire', 'sans-code': 'r22.g.code', transporteur: 'r22.g.suivi', doute: 'r22.g.doute', 'sms-inconnu': 'r22.g.sms', 'sans-suivi': 'r22.g.retire', autre: 'r22.g.retire' };
const MENTION_VERIF = { depasse: 'retraits.m.depasse', 'trop-long': 'retraits.m.tropLong', 'sans-code': 'retraits.m.sansCode', transporteur: 'retraits.m.transporteur', doute: 'retraits.m.doute', 'sms-inconnu': 'retraits.m.smsInconnu', 'sans-suivi': 'retraits.m.sansSuivi', autre: 'retraits.m.autre' };

// (26 déc.) « Arrivé aujourd'hui / hier / il y a N j » : seulement une ARRIVÉE lue (`dateRangeColis` source « arrivee ») ; sinon « Arrivé ».
const jourLocal = (ms) => { const d = new Date(ms); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
const texteArrive = (a) => {
  if (!a || a.source !== 'arrivee' || a.ms == null) return tr('tableau.achat.arrive');
  const n = Math.round((jourLocal(Date.now()) - jourLocal(a.ms)) / 86400000);
  return n <= 0 ? tr('av3.cr.auj') : n === 1 ? tr('av3.cr.hier') : tr('av3.cr.jours', { n });
};
// Le code en grand : un toucher le copie (src/copier.js) et le dit.
function CodeACopier({ code, texte }) {
  const [etat, setEtat] = React.useState('');
  const m = React.useRef(null);
  React.useEffect(() => () => clearTimeout(m.current), []);
  const copier = async () => { const ok = await copierCode(code); setEtat(ok ? 'ok' : ''); clearTimeout(m.current); m.current = setTimeout(() => setEtat(''), 1600); };
  return (
    <button type="button" className="av3-cr-copier" data-av-copier={code} data-av-copie={etat || undefined} title={tr('retraits.v.copierAria', { code })} aria-label={tr('retraits.v.copierAria', { code })} onClick={copier}>
      <span className="av3-code-lib" aria-live="polite">{etat === 'ok' ? tr('retraits.v.copie') : tr('retraits.b.code')}</span>
      <span className="av3-plaque vrm-sensible" data-stream-type="code" data-av-code={code}>{texte}</span>
    </button>
  );
}

// Le même geste sur la carte du téléphone : le code seul, un toucher le copie et le dit.
function CodeCote({ code, texte }) {
  const [ok, setOk] = React.useState(false), m = React.useRef(null);
  React.useEffect(() => () => clearTimeout(m.current), []);
  const copier = async () => { if (!(await copierCode(code))) return; setOk(true); clearTimeout(m.current); m.current = setTimeout(() => setOk(false), 1400); };
  return <button type="button" className="apt-cote-code" data-av-copier={code} data-av-copie={ok ? 'ok' : undefined} aria-label={tr('retraits.v.copierAria', { code: texte })} onClick={copier}>
    <b className="vrm-sensible" data-stream-type="code" data-av-code={code} style={{ '--apt-larg': largeurCode(ok ? tr('retraits.v.copie') : texte) }} aria-live="polite">{ok ? tr('retraits.v.copie') : texte}</b></button>;
}

// (26 déc., Julien : « les achats à retirer » sans photo) Aucune identité ne relie ce colis : « Relier » propose les achats que VINTED dit prêts
// au point relais (mêmes comptes quand il est su), sans n° de suivi lu. Si l'e-mail de CE n° écrit le nom exact d'un seul d'entre eux, lui
// seul ; sinon ceux arrivés à la même rue. Une PROPOSITION (§5) : ni titre, ni photo ne sont tenus pour ceux du colis avant SON toucher.
// La largeur d'un code en corps (« em ») : lettres larges, chiffres, espace — pour qu'il tienne TOUJOURS sur une ligne, à la plus grande taille.
export const largeurCode = (t) => Math.max(3.2, [...String(t)].reduce((n, c) => n + (c === ' ' || c === '\u00a0' || c === '\u202f' ? 0.3 : /[MW]/.test(c) ? 0.95 : /[A-Z]/.test(c) ? 0.76 : 0.66), 0)).toFixed(2);
export function candidatsAuPoint(c, prets) {
  const t0 = (c && c.x && c.x.src && c.x.src.t) || {}, compte = String(t0.account || '').trim().toLowerCase();
  const P0 = (prets || []).filter((t) => t && t.ligne && t.ligne.cle != null);
  const memes = compte ? P0.filter((t) => String(t.compte || '').trim().toLowerCase() === compte) : [];
  const L = memes.length ? memes : P0;
  const exacts = t0.artTitle ? L.filter((t) => memeNom(t.titre, t0.artTitle)) : [], rue = rueDuLieu(t0.lieu);
  const ici = rue ? L.filter((t) => rueDuLieu(t.ligne.pretVinted && t.ligne.pretVinted.lieu) === rue) : [];   // arrivés à la même rue, d'après LEUR conversation
  const l = (exacts.length === 1 ? exacts : ici.length ? ici : L).map((t) => String(t.ligne.cle));
  return l.length ? l : null;
}
// Une rangée « à retirer » : la vignette (l'achat relié par identité, sinon le logo du transporteur), le titre, « Jusqu'au … » (la
// date LUE sur SA ligne), le code en plaque. Toute la rangée ouvre le comptoir des codes (le QR en grand, « Retiré »).
function RangeeCode({ c, l, Photo, nomTransp, onOuvrir, ordi = false, retirer = null, entetes = null, prets = null, onFiche = null, aussi = null, mode = {} }) {
  const [qrKo, setQrKo] = React.useState(false);
  // (9 déc., validé par Julien) « À retirer » au téléphone : glisser à gauche ⇒ « Retiré » (le geste du comptoir, la même règle :
  // seulement un colis compté).
  // (19 déc. soir, Julien : « les gestes de glissement, j'en veux pas ») AUCUN glisser : « Retiré » est le bouton du comptoir (la rangée).
  
  // (19 déc. soir, capture de Julien : « Transporteur · … ») un transporteur pas dit (« autre ») ne s'écrit pas : ni nom générique, ni logo.
  // (23 déc., capture : deux cartes au même cube bleu) le transporteur de CE colis d'abord — sa clé reconnue par SON n° (`x.transp`,
  // `transporteurColis`), puis le nom écrit normalisé (`cleTransporteur` : « Mondial Relay » ⇒ mondialrelay) — le point seulement en
  // dernier. Chaque transporteur a SON logo (src/transporteursVisuels.js ; le cube bleu EST Chronopost, décision du 13 nov.).
  const brutT = c.x && c.x.transporteur && c.x.transporteur !== 'autre' ? String(c.x.transporteur) : '';
  const transp = (c.x && c.x.transp && !c.x.trInconnu && c.x.transp.cle) || cleTransporteur(brutT) || brutT || ((c.p && c.p.transporteurs) || []).find((t) => t && t !== 'autre') || '';
  const nomT = transp ? nomTransp(transp) : '';
  const photo = (l && l.photo) || c.photo || '';
  const num = (l && l.num) || (c.x && c.x.num) || '';
  const prix = (l && l.prix) || c.prix || '';
  // (20 déc.) Le même titre qu'au téléphone (`titreTaille` : « Veste camel · 38 ») — avant, à l'ordinateur, « Veste camel – Taille 38 · 38 ».
  const titre = [num ? 'N°' + num : '', (l && l.titre) || c.titre ? titreTaille((l && l.titre) || c.titre, l && l.champs ? (l.champs.tailleChamp || '') : '') : (nomT ? tr('retraits.longue.colisDe', { t: nomT }) : tr('av.sansTitre'))].filter(Boolean).join(' · ');
  // « À vérifier » : SA raison en mots (la même règle et les mêmes mots que la liste des points, `mentionVerif`), jamais proposé au retrait.
  const raison = c.compte ? '' : (mentionVerif(c.x) || 'autre');
  // (17 déc., Julien : « la date limite de retrait comme ça », capture à l'appui) LE DÉLAI EN ANNEAU : les jours restants de la règle
  // (`echeanceColis` : la limite LUE, sinon ESTIMÉE par la garde du transporteur — l'anneau en pointillés et « ≈ »), sur la garde du
  // transporteur (`gardeDe`). Seulement un colis COMPTÉ, échéance sue et pas dépassée ; sinon la phrase d'avant.
  const ech = c.compte ? echeanceColis(c.x) : { jours: null, source: 'inconnue' };
  const jourLim = (c.x && c.x.limite && c.x.limite.jour) || c.limite || '';
  // (20 déc. soir, Julien : « mettre la date limite de retrait, avec la vraie date limite … disponible jusqu'au tel jour … un petit
  // rond, de vert à rouge ») L'ANNEAU ne se pose QUE pour une date LUE (e-mail du transporteur, `echeanceColis` source 'lue'),
  // teinté du vert au rouge ; à côté, « Disponible jusqu'au 23 déc. ». Une date seulement estimée ou absente : ni anneau ni date —
  // « Date limite pas sue » (jamais une limite inventée).
  const dateLue = ech.source === 'lue' && ech.jours != null && ech.jours >= 0 && !!jourLim;
  // (23 déc., capture : « Date limite pas sue » sur un Chronopost arrivé) Pas de date écrite, mais l'ARRIVÉE est lue : l'ESTIMATION de
  // la garde de SON transporteur (`limiteEstimee`, api/_lib/retrait-colis.js : Chronopost 4 j, Vinted Go 6 j, Mondial Relay 5 j), dite
  // « Vers le … », la case vide en pointillés marquée « ≈ » — jamais présentée comme sûre ; dépassée ⇒ plus rien (jamais « en retard », §5).
  const dateEst = !dateLue && ech.source === 'estimee' && ech.jours != null && ech.jours >= 0 && !!jourLim;
  const gardeEst = dateEst ? ((c.x && c.x.limite && Number.isFinite(Number(c.x.limite.garde)) && Number(c.x.limite.garde)) || gardeDe(transp)) : null;
  // (21 déc., Julien : « comme dans Kops, un rond qui se remplit ») de l'ARRIVÉE LUE au point (sinon le début de la garde de SON
  // transporteur) jusqu'à la limite LUE (son heure si le transporteur la donne, sinon la fin du jour à Paris).
  const finLue = dateLue ? (Date.parse(String((c.x && c.x.limite && typeof c.x.limite === 'object' && c.x.limite.at) || (c.x && c.x.limiteAt) || '')) || finDuJourParis(jourLim)) : null;
  const arr = dateLue ? dateRangeColis(c.x) : null;
  // (21 déc., achats-design — « comme dans Kops ») L'anneau GRAND (36 px, le temps restant dedans), à droite de la carte, à côté du
  // code ; plus jamais un petit rond perdu dans la ligne grise.
  // ⚠️ (20 déc. soir, Julien) l'ANNEAU reste aux dates LUES : une estimation garde la case vide en pointillés, marquée « ≈ ».
  const anneau = dateLue
    ? <AnneauDelai taille="grand" jours={ech.jours} fenetre={gardeDe(transp)} date={jourCourt(jourLim)} finMs={Number.isFinite(finLue) ? finLue : null} debutMs={arr && arr.source === 'arrivee' ? arr.ms : null}
        attrs={{ 'data-av-anneau': c.cle, 'data-anneau-debut': arr && arr.source === 'arrivee' ? 'arrivee' : 'garde' }}/> : null;
  // (22 déc., capture de Julien : « Disponible jusq… » coupé sur chaque carte, à côté de l'anneau « 4 j ») UNE info, lisible en
  // entier : l'anneau et « Jusqu'au ven. 26 » ensemble, sur la ligne du talon (jamais sous le titre). Date pas lue : la MÊME place et
  // la même forme — un anneau vide « — », « Jusqu'au — », et « Pourquoi ? » sous la carte. Jamais une date inventée.
  const etatDate = dateLue ? 'lue' : dateEst ? 'estimee' : 'pas-sue';
  const texteDate = !c.compte ? '' : dateEst ? tr('r23.vers', { date: jourSemaine(jourLim) }) : tr('r22.jusquau', { date: dateLue ? jourSemaine(jourLim) : '—' });
  // (26 déc., Julien) date pas lue ⇒ ni rond, ni « Jusqu'au — », ni « Pourquoi ? ».
  const blocDate = !c.compte || (!dateLue && !dateEst) ? null : (
    <span className="av3-date" data-av-date-bloc={etatDate}>
      {anneau || <span className="av3-anneau-vide" aria-hidden="true" data-anneau-estimee={dateEst ? '' : undefined}>{dateEst ? '≈' : '—'}</span>}
      <span className="av3-date-texte" data-av-limite-texte={etatDate}>{texteDate}</span>
    </span>);
  const pourquoiDate = c.compte && dateEst ? <Pourquoi attrs={{ 'data-av-date-pourquoi': c.cle, className: 'n-pourquoi av3-date-pourquoi apt-date-pourquoi' }}>{tr('r23.pq.estimee', { t: nomT || tr('r23.leTransporteur'), n: gardeEst })}</Pourquoi> : null;
  const sousTxt = [!c.compte ? tr(MENTION_VERIF[raison] || MENTION_VERIF.autre) : '', !c.compte && ordi ? tr(GESTE_VERIF[raison] || GESTE_VERIF.autre) : '', ordi ? prix : ''].filter(Boolean).join(' · ');
  const sous = !sousTxt ? '' : <span className="av3-limite">{sousTxt}</span>;
  const code = codeLisible(c.code);
  // Le QR FOURNI (rien plutôt qu'une image cassée) : un petit carré ; le toucher ouvre le comptoir, où il est en grand avec « Retiré ».
  const qr = c.qr && !qrKo ? <span className="av3-qr" data-av-qr=""><img src={c.qr} alt={tr('av3.qr')} decoding="async" onError={() => setQrKo(true)}/></span> : null;
  const plaque = code ? <span className="av3-plaque" data-av-code={c.code}>{code}</span> : null;
  // (23 déc., capture : « QR » écrit en très gros à la place du code) Un retrait PAR QR (aucun code) : « Afficher le QR », la vignette
  // du QR FOURNI dedans — la carte entière ouvre le comptoir, où il est en grand. QR annoncé mais image absente ou cassée : OÙ LE
  // TROUVER, en une phrase (l'e-mail de SON transporteur, l'app Vinted). Jamais un QR fabriqué, jamais « QR » seul.
  const qrBouton = !code && c.qr && !qrKo ? <span className="sb-touche av3-qr-afficher" data-av-qr-afficher="" data-av-qr="">
    <img src={c.qr} alt="" decoding="async" onError={() => setQrKo(true)}/><span>{tr('r23.afficherQr')}</span></span> : null;
  const qrOu = !code && !qrBouton && (qrKo || (c.x && c.x.qrDispo)) ? <span className="av3-qr-ou" data-av-qr-ou="">{transp && nomT && transp !== 'vinted' ? tr('r23.qrOu', { t: nomT }) : tr('r23.qrOuVinted')}</span> : null;
  // Au téléphone : la plaque du code (le QR est dans le comptoir, d'un toucher) ; sans code, le QR en petit. À l'ordinateur : les deux.
  // (22 déc.) le VRAI logo du transporteur aussi à l'ordinateur (src/transporteursVisuels.js), en tête du talon, comme au téléphone.
  const logoO = transp && nomT ? <span className="av3-talon-logo" data-av-logo={transp} role="img" aria-label={nomT}><LogoTransporteur cle={transp} taille={22}/></span> : null;
  const qrO = plaque ? qr : (qrBouton || qrOu);
  const valeur = ordi ? (plaque || qrO || blocDate ? <span className="av3-code-bloc av3-talon" data-av-talon="">{logoO}{blocDate}{plaque ? <span className="av3-code-case"><span className="av3-code-lib">{tr('retraits.b.code')}</span>{plaque}</span> : null}{qrO}</span> : null) : (plaque || qrBouton || qrOu);
  // Pas de photo prouvée (aucun achat relié par identité) : la case neutre à la chaussure (comme le Stock), jamais un logo vif.
  // (21 déc., achats-design) la GRANDE photo de l'achat relié par identité (72 px au téléphone, 64 à l'ordinateur) ; sinon une case
  // calme (le colis au trait, à peine marqué) — jamais la photo d'un achat au même titre.
  const image = photo && Photo ? <span className="av3-photo-achat" data-av-photo-identite="">{Photo(photo)}</span> : <span className="av3-sans-photo" aria-hidden="true" data-av-colis-ic=""><IconeV3 nom="colis" taille={22}/></span>;   // (19 déc.) un colis, pas une silhouette de chaussure
  // (8 déc., CI) Ce qu'on ne sait pas se DIT : un colis sans achat relié par identité ⇒ « Contenu pas encore lu » sous le point.
  const pasLu = !(l || c.contenuLu);
  // (23 déc., capture : « Colis Vinted Go » sans l'article) Le titre et la photo ne viennent QUE de l'achat relié par le MÊME n° de
  // suivi (Julien, 21 déc. : « si t'as pas le numéro de suivi, tu mets pas à quel article ça correspond »). Une identité qui propose
  // un achat sans le même n° — deux achats portent ce n° (`x.relier`), ou SA commande est reliée par la transaction, la conversation
  // ou le code (`txLie`) — donne « Relier » : la feuille ne montre QUE ces achats, SON toucher tranche, et le n° devient l'identité
  // de l'achat (titre, photo partout ensuite). Aucune identité ⇒ le titre générique, rien proposé (19 nov. : pas de « Relier » à vide).
  const cont = c.x && c.x.contenu;
  const sansArticle = !(cont && (cont.etat === 'relie' || cont.etat === 'autre-site' || cont.etat === 'retour'));
  // (1er janv. 2027) Le colis RETOUR d'une de SES ventes (prouvé par son n° de suivi) le DIT, avec le N° de l'article : sans cette ligne, il se lisait comme un achat.
  const ligneRetour = cont && cont.etat === 'retour' ? <span className="av3-reach" data-av-retour={cont.tx}>{texteContenu(cont, tr)}</span> : null;
  const suiviC = String((c.x && c.x.suiviColis) || '');
  const candidats = c.x && Array.isArray(c.x.relier) && c.x.relier.length > 1 ? c.x.relier.map(String) : (c.txLie ? [String(c.txLie)] : c.compte ? candidatsAuPoint(c, prets) : null);
  const boutonRelier = sansArticle && suiviC && candidats ? (<div className="av3-relier-ligne">
    <button type="button" className="sb-touche av3-relier-colis" data-av-relier-colis={suiviC} data-av-relier-candidats={candidats.join(',')} aria-label={tr('r23.relier') + ' · ' + titre}
      onClick={(e) => { e.stopPropagation(); if (!demanderRelierColis({ suivi: suiviC, transporteur: transp, nom: titre, candidats }) && onOuvrir) onOuvrir(); }}>
      <IconeV3 nom="lien" taille={15}/><span>{tr('r23.relier')}</span></button></div>) : null;
  // (31 déc., capture iPhone de Julien : « je n'ai pas eu le QR code », « je ne savais pas où aller ») Pas de QR FOURNI (l'e-mail du
  // transporteur n'est pas encore arrivé, ou il n'en porte pas) : jamais un QR fabriqué (le QR Vinted Go est signé, il ne se déduit pas
  // du code — api/_lib/qr-retrait.js) ; « Ouvrir dans Vinted » mène à LA conversation de CETTE commande (celle de l'e-mail de Vinted, ou
  // celle de l'achat relié), où Vinted montre son propre QR (« Code de retrait »). Sans conversation connue : rien (aucun lien générique).
  const tSrc = (c.x && c.x.src && c.x.src.t) || null, oSrc = (c.x && c.x.src && c.x.src.o) || null;
  const convV = String((tSrc && tSrc.conv) || (oSrc && oSrc.conversation_id) || '').trim();
  const lienVinted = !(c.qr && !qrKo) && /^[0-9a-z-]{3,64}$/i.test(convV) && (!transp || transp === 'vinted' || (tSrc && tSrc.source === 'vinted-commande') || !!oSrc) ? `https://www.vinted.fr/inbox/${convV}` : '';
  const ouvrirVinted = lienVinted ? <a className="sb-touche apt-touche av3-ouvrir-vinted" href={lienVinted} target="_blank" rel="noopener noreferrer" data-av-ouvrir-vinted={lienVinted}
    aria-label={tr('r31.ouvrirVinted') + ' · ' + titre} onClick={(e) => e.stopPropagation()}><IconeV3 nom="externe" taille={15}/><span>{tr('r31.ouvrirVinted')}</span></a> : null;
  // Transporteur : celui que prouve le n° de CE colis (ou le nom écrit par son transporteur) ; sinon il est DIT pas su — jamais deviné.
  const pasSuT = !transp ? <b className="av3-transp-pas-su" data-av-transp-pas-su="">{tr('r31.transpPasSu')}</b> : null;
  const neuf = <MarqueNouveau genre="retraits" id={(c.x && (c.x.cle || c.x.id)) || c.cle} t={c.x ? dateRangeColis(c.x).ms : null}/>;
  // (20 déc., Julien : « ça ne met pas le bon endroit ») RÉACHEMINÉ : la carte est au point le plus frais et DIT l'ancien, en peu de
  // mots (le NOM du point, jamais la rue) ; un code de l'ancien point n'est pas montré — « code du nouveau point pas reçu ».
  const reach = c.x && c.x.reachemine && c.x.reachemine.de ? c.x.reachemine : null;
  const ligneReach = reach || (c.x && c.x.codeAncienPoint) ? <span className="av3-reach" data-av-reachemine={reach ? '1' : undefined} data-av-code-ancien={c.x && c.x.codeAncienPoint ? '1' : undefined}>
    {[reach ? tr('av3.reach', { de: reach.de }) : '', c.x && c.x.codeAncienPoint ? tr('av3.codeAncien') : ''].filter(Boolean).join(' · ')}</span> : null;
  const sousN = pasLu ? <>{sous}{sous ? ' · ' : ''}<span data-av-pas-lu-texte="" title={tr('retraits.c.pasLuCourt')}>{tr('retraits.c.pasLuCourt')}</span></> : sous;
  // « Retiré » : à l'ordinateur au bout de la rangée (le geste du comptoir, annulable) ; au téléphone, le ROND coché de la maquette
  // v3 (« À retirer ») — le même geste, le même nom accessible.
  const fin = retirer && c.compte ? (ordi ? (
    <button type="button" className="sb-touche av3-retire" data-av-retire={c.cle} aria-label={tr('retraits.g.retire') + ' · ' + titre} onClick={() => retirer(c)}>
      <IconeV3 nom="coche" taille={15}/><span>{tr('retraits.g.retire')}</span>
    </button>) : (
    <button type="button" className="av3-coche" data-av-retire={c.cle} aria-label={tr('retraits.g.retire') + ' · ' + titre} onClick={() => retirer(c)}>
      <IconeV3 nom="coche" taille={15}/>
    </button>)) : null;
  // (8 déc., Julien : « exactement comme la maquette v3 ») Au téléphone, la rangée de la maquette « À retirer » : la tuile du QR à
  // gauche (sans QR fourni : la vignette d'hier), le CODE en grand comme titre, puis le titre d'hier et SA date sur la ligne d'en
  // dessous, le rond coché au bout. Rien n'est retiré : les mêmes mots, le même toucher (le comptoir).
  // (9 déc., maquette v4 09-achats.png) au téléphone : la vignette, « Nike Air Max 90 · 42 », « Mondial Relay · 9 déc. » (la date LUE
  // de SA limite), la plaque du code à droite (« QR » quand seul le QR est fourni). « Retiré » et le QR en grand : le comptoir (la rangée).
  if (!ordi) {
    // (20 déc.) Le dernier mot et la taille en UN bloc (`titreTailleColle`) : jamais une ligne qui commence par « · 42 ».
    const titreT = (l && l.titre) || c.titre ? titreTailleColle((l && l.titre) || c.titre, l && l.champs ? (l.champs.tailleChamp || '') : '') : (nomT ? tr('retraits.longue.colisDe', { t: nomT }) : tr('av.sansTitre'));
    // À vérifier : le logo dit déjà le transporteur ; la ligne ne porte que l'état court (aucune coupe à 390).
    // Compté avec l'anneau du délai : le logo nomme le transporteur, l'anneau dit le temps ; aucun nom coupé (« Chrono… »).
    // (22 déc., capture : « À vérifier · 8 » sans geste) une carte à vérifier dit CE QU'IL Y A et LE GESTE (la rangée ouvre le comptoir,
    // où « Retiré » et le suivi sont) ; un colis retiré, reparti ou au délai passé en sort seul (règle du 21 déc., audit-retraits-numeros).
    const sousT = !c.compte ? [tr(MENTION_COURT[raison] || MENTION_COURT.autre), tr(GESTE_VERIF[raison] || GESTE_VERIF.autre)].join(' · ') : '';
    // (26 déc.) LA CARTE DE L'ORDINATEUR, AU TÉLÉPHONE : la photo carrée et le logo du transporteur, le titre, le prix, le compte, « Arrivé il
    // y a N j » ; le code énorme (un toucher le copie) et le QR FOURNI à côté (un toucher l'ouvre en grand) ; la date limite ; « Retiré ».
    // (26 déc., Julien : « mets le QR code ou le code de retrait à côté de la photo ») « comme l'autre » : LA CARTE d'« En route »
    // (`CarteColis`), deux fois plus large : la photo en couleur, et ce qu'on montre au comptoir (le QR FOURNI, son code dessous ; sinon le code).
    const arrT = c.compte && c.x ? dateRangeColis(c.x) : null;
    const pastille = !arrT ? '' : dateLue && ech.jours === 0 ? tr('atel.jour.auj') : dateLue && ech.jours === 1 ? tr('atel.jour.demain') : texteArrive(arrT);
    const mail = c.x && c.x.src && c.x.src.t && c.x.src.t.emailRecu;
    const mailLu = !code && !qrBouton && !!entetes && !!mail && ID_EMAIL_RECU.test(String(mail));
    const qrVu = c.qr && !qrKo;
    // (Julien : « ne demande pas si c'est l'achat, tu dois être sûr ») La photo d'un achat PROUVÉ, sinon la même case avec le logo du transporteur.
    const gauche = photo ? <span className="apt-photo" aria-hidden="true">{image}</span> : <CaseLogo cle={transp} nom={nomT} attrs={{ 'data-av-logo': transp }}/>;
    const marque = pastille ? <span className={'apt-pastille' + (dateLue && ech.jours <= 1 ? ' est-presse' : '')} data-av-arrive={arrT.source}>{pastille}</span> : null;
    // (26 déc., Julien : « le code en plus petit sur la droite de la photo, et juste en dessous le QR code ») Le code se copie, le QR FOURNI s'ouvre en
    // grand (le comptoir) ; pas de QR : le transporteur et le point, qui ouvrent le comptoir aussi ; pas de code : c'est dit.
    const lieuC = c.p && c.p.nom ? String(c.p.nom) : '';
    const droite = <div className="apt-cote">
      {code ? <CodeCote code={String(c.code)} texte={code}/> : qrVu ? null : <span className="apt-cote-code"><span className="apt-pas-recu">{mailLu ? tr('atel.codeMail') : qrOu || tr('atel.codePasRecu')}</span></span>}
      {qrVu ? <button type="button" className="apt-montrer est-qr n-v3-ligne-corps" data-av-qr="" data-av-qr-afficher={code ? undefined : ''} aria-label={tr('r23.afficherQr') + ' · ' + titre} onClick={onOuvrir || undefined}><img src={c.qr} alt="" decoding="async" onError={() => setQrKo(true)}/></button>
        : mailLu ? <VoirEmailColis id={String(mail)} headers={entetes}/>
        : nomT || lieuC || pasSuT ? <button type="button" className="apt-cote-lieu n-v3-ligne-corps" data-av-cote-lieu="" onClick={onOuvrir || undefined}>{nomT ? <b>{nomT}</b> : pasSuT}{lieuC ? <span>{lieuC}</span> : null}</button> : null}</div>;
    const part = dateLue ? partEcoulee({ debutMs: arr && arr.source === 'arrivee' ? arr.ms : null, finMs: finLue, jours: ech.jours }) : null;
    const quandA = l ? quandRelatif(l.t) : '';
    return <GlisserRetire actif={!!(retirer && c.compte && !mode.bouton)} onRetire={() => retirer(c)} libelle={tr('retraits.g.retire') + ' · ' + titre} cle={c.cle}><CarteColis classe="apt-retrait av3-carte-retrait" photo={gauche} logo={photo && transp && nomT ? <LogoColis cle={transp} nom={nomT} attrs={{ 'data-av-logo': transp }}/> : null} pastille={marque} droite={droite}
      attrs={{ 'data-av-rangee': c.cle, 'data-av-rangee-code': c.code || '', 'data-av-rangee-tx': c.tx || '', 'data-av-compte': c.compte ? '1' : '0', 'data-av-photo': photo ? String(photo) : '', 'data-av-date': c.compte && c.limite ? String(c.limite) : undefined,
        'data-av-pas-lu': l || c.contenuLu ? undefined : '', 'data-av-verif-colis': c.compte ? undefined : c.cle, 'data-av-verif-raison': raison || undefined, 'data-av-num': num || undefined }}
      titre={<>{neuf}<span data-av-titre="">{l || c.contenuLu ? titreT : nomT ? tr('retraits.longue.colisDe', { t: nomT }) : tr('retraits.g.colis')}</span></>} onToucher={onFiche || onOuvrir || null} vendeur={l && l.vendeur}
      prix={prix || num ? <span className="apt-prix">{prix ? <b>{prix}</b> : null}{num ? <span>N°{num}</span> : null}</span> : null}
      meta={l && (l.compte || quandA) ? <>{l.compte ? <span className="n-tt-article-qui"><AvatarRangee t={l}/><span className="n-tt-article-qui-nom">{nomSecable(l.compte)}</span></span> : null}{quandA ? <time className="n-tt-quand">{quandA}</time> : null}</> : null}
      plus={<>{sousT ? <span className="apt-sous">{sousT}</span> : null}{ligneRetour}{ligneReach}{ouvrirVinted}{sansArticle && suiviC && candidats && (c.txLie || (c.x && Array.isArray(c.x.relier) && c.x.relier.length > 1)) ? <button type="button" className="sb-touche apt-touche apt-relier" data-av-relier-colis={suiviC} data-av-relier-candidats={candidats.join(',')} aria-label={tr('r23.relier') + ' · ' + titre} onClick={() => demanderRelierColis({ suivi: suiviC, transporteur: transp, nom: titre, candidats })}><IconeV3 nom="lien" taille={15}/><span>{tr('r23.relier')}</span></button> : null}</>}
      pied={aussi}
      bas={dateLue || dateEst || (mode.bouton && retirer && c.compte) ? <>{dateLue || dateEst ? <span className={'apt-delai' + (dateLue && ech.jours === 0 ? ' est-dernier' : '')} data-av-date-bloc={etatDate}>
        {part != null ? anneau : dateEst ? <span className="apt-anneau-vide" aria-hidden="true" data-anneau-estimee="">≈</span> : null}<span data-av-limite-texte={etatDate}>{dateLue ? tr('atel.jour.le', { date: jourSemaine(jourLim).replace(/ /g, '\u00a0') }) : texteDate}</span></span> : null}
        {pourquoiDate}
        {mode.bouton && retirer && c.compte ? <BoutonRetire cle={c.cle} libelle={tr('retraits.g.retire') + ' · ' + titre} onRetire={() => retirer(c)}/> : null}</> : null}/></GlisserRetire>;
  }
  // (26 déc., refonte de l'ordinateur — le dessin validé par Julien) LA CARTE D'UN COLIS : la photo carrée (le logo du transporteur en haut à
  // gauche, le QR FOURNI en haut à droite, « Arrivé il y a N j » en bas), puis le titre, le compte, le code en grand (toucher = copier),
  // la date limite, « Retiré ». Les mêmes valeurs et les mêmes gestes que la rangée d'avant ; ce qui n'est pas lu n'est pas écrit.
  const arrCarte = c.compte && c.x ? dateRangeColis(c.x) : null;
  return (
    <div className={'av3-cr' + (photo ? '' : ' av3-cr-sans-image')} role="listitem" data-av-rangee={c.cle} data-av-rangee-code={c.code || ''} data-av-rangee-tx={c.tx || ''} data-av-compte={c.compte ? '1' : '0'} data-av-photo={photo ? String(photo) : ''} data-av-date={c.compte && c.limite ? String(c.limite) : undefined}
      data-av-pas-lu={l || c.contenuLu ? undefined : ''} data-av-verif-colis={c.compte ? undefined : c.cle} data-av-verif-raison={raison || undefined}>
      <div className="av3-cr-photo">
        <button type="button" className="av3-cr-ouvrir" onClick={onOuvrir || undefined} aria-label={titre}>{image}</button>
        {transp && nomT ? <span className="av3-cr-logo" data-av-logo={transp} role="img" aria-label={nomT}><LogoTransporteur cle={transp} taille={24}/></span> : null}
        {c.qr && !qrKo ? <button type="button" className="av3-cr-qr" data-av-qr="" data-av-qr-afficher={code ? undefined : ''} aria-label={tr('r23.afficherQr') + ' · ' + titre} title={tr('r23.afficherQr')} onClick={onOuvrir || undefined}><img src={c.qr} alt="" decoding="async" onError={() => setQrKo(true)}/></button> : null}
        {arrCarte ? <span className="av3-cr-arrive" data-av-arrive={arrCarte.source}>{texteArrive(arrCarte)}</span> : null}
      </div>
      <button type="button" className="av3-cr-titre" title={titre} onClick={onOuvrir || undefined}>{neuf}<span data-av-titre="">{titre}</span></button>
      <span className="av3-cr-qui">{l && l.compte ? <><AvatarCompte compte={{ uid: String(l.compteCle || '').startsWith('vinted:') ? String(l.compteCle).slice(7) : '', site: 'vinted', login: l.compte }} taille={18} site={false}/><span className="av3-cr-compte">{l.compte}</span></> : null}
        {pasLu ? <span data-av-pas-lu-texte="" title={tr('retraits.c.pasLuCourt')}>{tr('retraits.c.pasLuCourt')}</span> : null}{prix ? <span className="av3-cr-prix">{prix}</span> : null}</span>
      {ligneRetour}{ligneReach}
      {!c.compte ? <span className="av3-limite">{[tr(MENTION_VERIF[raison] || MENTION_VERIF.autre), tr(GESTE_VERIF[raison] || GESTE_VERIF.autre)].join(' · ')}</span> : null}
      <div className="av3-cr-code">{code ? <CodeACopier code={String(c.code)} texte={code}/>
        : qrBouton ? null : qrOu || <><span className="av3-code-lib">{tr('retraits.b.code')}</span><span className="av3-cr-sans">{tr('retraits.mc.sansCode')}</span></>}</div>
      {!transp ? <span className="av3-cr-transp">{pasSuT}</span> : null}{ouvrirVinted}
      {blocDate}{pourquoiDate}{boutonRelier}
      {fin}
    </div>
  );
}

// ── (13 déc., Julien : « sur ordi c'est de la merde », « c'est brouillon ») « LISTE » À L'ORDINATEUR : les MÊMES achats que les
// photos, en rangées de tableau alignées sous UNE ligne d'en-tête — photo · article (compte dessous) · prix payé · transporteur (logo) ·
// n° de suivi · point relais d'arrivée · date · état. Une case vide reste VIDE (ni « — » ni « Pas encore dit ») : rien à lire, rien
// d'écrit. Toute la rangée se touche (la fiche de l'achat), comme au téléphone.
// (18 déc., rangees-articles — Julien, capture de la page Achats de Kops : « le même visuel pour les cases avec les articles, pas le
// reste ») LA RANGÉE DE TABLEAU comme Kops : Article (vignette, le titre sur UNE ligne, dessous « 32 € · 👤 compte ») · Transporteur
// (logo + nom, le n° de suivi dessous) · Point relais (celui de SON colis, par identité — jamais deviné) · Statut (une étiquette) ·
// Commandé le (« il y a 26 min », « 11 nov. »). Le prix passe sous le titre (Kops n'a pas de colonne Prix) : il ne s'écrit qu'une fois.
// Le compte ne s'écrit que s'il y a PLUSIEURS comptes (sinon la même phrase sur chaque ligne, CLAUDE.md §7). « Pas su » ⇒ case vide.
const COLS_TABLEAU = [['article', 'ventes.article'], ['transp', 'ventes.transporteur'], ['point', 'av.pointRelais'], ['etat', 'stock.statut'], ['date', 'ak.col.commande']];
function EnteteTableau() {
  return <div className="av3-tt-tete" role="row" data-av-tt-tete="">{COLS_TABLEAU.map(([c, k]) => <span key={c} role="columnheader" className={'av3-tt-c av3-tt-' + c}>{tr(k)}</span>)}</div>;
}
// ── (29 déc., Julien : « fais le design pour ceux qui sont en livraison… tu peux faire beaucoup mieux ») « EN CHEMIN » : UNE RANGÉE-FRISE
// PAR COLIS. La photo, le titre, le prix et le compte ; le transporteur (logo) et SON n° de suivi ; quatre étapes Payé → Expédié → En
// route → Au point relais, l'étape atteinte allumée (et datée quand la date est LUE) ; le point d'arrivée de CE colis (`ouVaAchat` : le
// colis, sinon la destination de SA commande — jamais le point habituel du compte) ; l'arrivée prévue seulement LUE, jamais devinée.
// « Au point relais » n'est jamais allumé ici : un colis arrivé passe à « À retirer » (les cartes du point, avec le code).
export const ETAPES_CHEMIN = ['paye', 'expedie', 'route', 'point'];
export function etapeChemin(t) {
  const l = (t && t.ligne) || {};
  const st = l.etape || {};
  if (st.step >= 2 || (t && t.cat === 'route' && l.statut === 'route')) return 2;
  return l.suivi && l.suivi.n ? 1 : 0;   // un n° de suivi lu : le colis est expédié ; sinon « Payé »
}
export function RangeeChemin({ t, Photo, onToucher, plusieursComptes = false, plusieursSites = false }) {
  const l = t.ligne || null;
  const i = etapeChemin(t);
  const trOk = l && l.transporteur && !l.transporteur.raison && l.transporteur.nom ? l.transporteur : null;
  const suivi = l && l.suivi && l.suivi.n ? String(l.suivi.n) : '';
  const ou = ouVaAchat(t);
  const ar = arriveePrevue({ estimee: t && t.estimee });
  const eta = ar.cle === 'lue' ? (ar.dans === 0 ? tr('a3.ch.eta0') : ar.dans === 1 ? tr('a3.ch.eta1') : tr('a3.ch.eta', { date: jourCourt(ar.jour) })) : '';
  const qui = plusieursComptes ? (t.compte || '') : '';
  const datePaye = t.t ? jourMs(t.t) : '';
  const contenu = <>
    <span className="av3-ch-photo">{t.photo && Photo ? Photo(t.photo) : <SansPhoto/>}</span>
    <span className="av3-ch-corps">
      <span className="av3-ch-tete">
        <span className="av3-ch-titre" title={t.titre || undefined}>{titreAvecNouveau(t, l && l.lot ? l.lot.nom : t.titre ? titreTaille(t.titre, t.taille) : tr('av.sansTitre'))}</span>
        {t.prix ? <b className="av3-ch-prix" data-tt-prix-article="">{t.prix}</b> : null}
      </span>
      <span className="av3-ch-meta">{qui ? <span data-tt-compte-article={qui}>{qui}</span> : null}{marquesDe(t, plusieursSites)}</span>
      <ol className="av3-ch-frise" data-av-ch-etape={ETAPES_CHEMIN[i]} aria-label={tr('a3.ch.etape.' + ETAPES_CHEMIN[i])}>
        {ETAPES_CHEMIN.map((e, k) => <li key={e} className="av3-ch-pas" data-fait={k < i ? '1' : undefined} data-actif={k === i ? '1' : undefined} aria-current={k === i ? 'step' : undefined}>
          <i aria-hidden="true"/><span>{tr('a3.ch.etape.' + e)}{k === 0 && datePaye ? <em>{datePaye}</em> : null}</span></li>)}
      </ol>
      <span className="av3-ch-bas">
        <span className="av3-ch-transp" data-av-transport={trOk ? (trOk.cle || '') : 'pas-dit'}>{trOk && trOk.cle ? <LogoTransporteur cle={trOk.cle} taille={16}/> : null}
          <span>{trOk ? trOk.nom : tr('asc.pasDitCourt')}{suivi ? <> · <span data-av-suivi="">{tr('a3.ch.suivi', { n: suivi })}</span></> : null}</span></span>
        <span className="av3-ch-point" data-av-relais={ou.point ? 'colis' : 'inconnu'} data-av-relais-nom={ou.point || undefined}>{ou.point ? <><PointRelaisIc/><span>{tr('a3.ch.vers', { point: ou.point })}</span></> : ou.sorte === 'domicile' ? <span>{ou.sorteTexte}</span> : <span className="av3-ch-gris">{tr('a3.ch.pointPasLu')}</span>}</span>
        {eta ? <span className="av3-ch-eta" data-av-eta={ar.jour}>{eta}</span> : null}
      </span>
    </span>
  </>;
  const attrs = { 'data-av-tuile': t.cle, 'data-av-cat': t.cat, 'data-av-tuile-site': t.site || 'vinted', 'data-av-tuile-compte': t.compteCle || '', 'data-av-ch-rangee': '', ...attrsNouveau(t) };
  return onToucher
    ? <button type="button" className="av3-ch-rangee" onClick={onToucher} aria-label={[t.titre, t.prix, tr('a3.ch.etape.' + ETAPES_CHEMIN[i])].filter(Boolean).join(' · ')} {...attrs}>{contenu}</button>
    : <div className="av3-ch-rangee" {...attrs}>{contenu}</div>;
}

function RangeeTableau({ t, Photo, onToucher, plusieursComptes = false, plusieursSites = false }) {
  const l = t.ligne || null;
  const mention = l ? mentionRecu(l.recuEtat, t.t) : null;
  const trOk = l && l.transporteur && !l.transporteur.raison && l.transporteur.nom ? l.transporteur : null;
  const ou = ouVaAchat(t);   // (20 déc. soir) le point d'arrivée, sinon la destination de SA commande ; rien de lu ⇒ « — » et la raison
  // (16 déc., Julien : « on doit avoir toutes les bonnes informations ») Le transporteur « pas encore dit » et le point « pas encore
  // connu » s'ÉCRIVENT (gris, la raison au survol) au lieu d'une case vide qui ne disait rien ; un achat fini ou annulé n'en parle pas.
  const trPasDit = l && l.transporteur && l.transporteur.raison && l.transporteur.nom ? String(l.transporteur.raison) : '';
  const point = ou.point;
  const pointSource = l && l.point && l.point.nom ? 'colis' : 'vinted';
  // L'adresse du point (LUE : le colis arrivé, sinon l'expédition de SA commande) et ses horaires s'ils sont lus — jamais devinés.
  const pointLieu = ou.lieu;
  const pointHoraires = l && l.point && l.point.nom && l.point.horaires ? String(l.point.horaires) : '';
  // (train 5) « — · détail pas encore lu » (ouVaAchat) et « À domicile » passent avant « point pas encore connu ».
  const pointInconnu = !point && !!l && (t.cat === 'route' || t.cat === 'confirmer') && !ou.rienLu && ou.sorte !== 'domicile';
  const suivi = l && l.suivi && l.suivi.n ? String(l.suivi.n) : '';
  const qui = plusieursComptes ? (t.compte || '') : '';
  const autreSite = t.site === 'hors' ? '' : t.site && t.site !== 'vinted' ? nomPlateforme(t.site) : '';
  const quand = quandRelatif(t.t);
  const contenu = <>
    <span role="cell" className="av3-tt-c av3-tt-article">
      <span className="av3-tt-photo">{t.photo && Photo ? Photo(t.photo) : <SansPhoto/>}</span>
      <span className="av3-tt-texte"><span className="av3-tt-titre" title={t.titre || undefined}>{titreAvecNouveau(t, l && l.lot ? l.lot.nom : t.titre ? titreTaille(t.titre, t.taille) : tr('av.sansTitre'))}</span>
        {l && l.lot ? <span className="av3-tt-sous" data-achat-lot-suivi={l.lotSuiviEtat || 'lu'}>{t.prix ? <b className="n-tt-article-prix" data-tt-prix-article="">{t.prix}</b> : null}{t.prix ? ' · ' : ''}{l.lot.texte}</span>
          : <span className="av3-tt-sous av3-tt-meta" data-tt-meta="">{t.prix ? <b className="n-tt-article-prix" data-tt-prix-article="">{t.prix}</b> : null}{qui ? <span className="n-tt-article-qui" data-tt-compte-article={qui} title={qui}><IconeCompte/><span className="n-tt-article-qui-nom">{nomSecable(qui)}</span></span> : null}{plusieursSites ? <MarqueSite t={t} plusieursSites/> : autreSite ? <span>{autreSite}</span> : null}<MarqueRelie t={t}/><MarqueOutil t={t}/>{t.site === 'hors' ? <span className="av3-hors" data-av-hors="">{tr('ahp.marque')}</span> : null}</span>}
        {mention && !(l && l.lot) ? <span className="av3-tt-sous av3-mention" data-mentor-mention={l.recuEtat} data-av-mention-ligne="" style={{ whiteSpace: 'nowrap' }}>{mention}</span> : null}</span>
    </span>
    <span role="cell" className="av3-tt-c av3-tt-transp" data-av-transport={trOk ? (trOk.cle || trOk.ambigu || '') : trPasDit ? 'pas-dit' : ''} data-av-transport-raison={trPasDit || undefined}
      title={trPasDit ? tr('asc.raison.' + trPasDit) : trOk && trOk.ambigu ? tr('transp.pickupPourquoi') : undefined}>{trOk ? <>{trOk.cle ? <LogoTransporteur cle={trOk.cle} taille={20}/> : null}<span className="av3-tt-texte"><span className="av3-tt-fort">{trOk.nom}</span>{suivi ? <span className="av3-tt-sous" data-av-suivi="">{suivi}</span> : null}</span></>
        : <span className="av3-tt-texte">{trPasDit ? <span className="av3-tt-pas-dit">{tr('asc.pasDitCourt')}</span> : null}{suivi ? <span className="av3-tt-sous" data-av-suivi="">{suivi}</span> : null}</span>}</span>
    <span role="cell" className="av3-tt-c av3-tt-point" data-av-relais={point ? pointSource : pointInconnu || ou.rienLu ? 'inconnu' : undefined} data-av-dest-sorte={ou.cle} title={point ? [point, pointLieu, pointHoraires].filter(Boolean).join(' · ') : undefined}>
      {point ? <><PointRelaisIc/><span className="av3-tt-texte"><span className="n-v4-relais-nom av3-tt-fort">{point}</span>{pointLieu || ou.sorteTexte ? <span className="av3-tt-sous" data-av-relais-adresse="">{[ou.sorteTexte, pointLieu].filter(Boolean).join(' · ')}</span> : null}</span></>
        : ou.sorte === 'domicile' ? <><PointRelaisIc/><span className="av3-tt-texte"><span className="n-v4-relais-nom av3-tt-fort" data-av-domicile="">{ou.sorteTexte}</span></span></>
        : null}</span>
    <span role="cell" className="av3-tt-c av3-tt-etat">{t.etat ? <span className="n-tt-etiquette av3-tt-etiquette" data-tt-ton="neutre" data-av-etat-pastille={t.cat || ''}>{String(t.etat).charAt(0).toUpperCase() + String(t.etat).slice(1)}</span> : null}</span>
    <span role="cell" className="av3-tt-c av3-tt-date">{quand ? <time className="n-tt-quand" dateTime={new Date(Number(t.t)).toISOString()} title={jourMs(t.t)} data-tt-quand={String(Math.round(Number(t.t)))}>{quand}</time> : null}</span>
  </>;
  const attrs = { 'data-av-tuile': t.cle, 'data-av-cat': t.cat, 'data-av-tuile-site': t.site || 'vinted', 'data-av-tuile-compte': t.compteCle || '', 'data-av-tt-rangee': '', ...attrsNouveau(t) };
  return onToucher
    ? <button type="button" role="row" className="av3-tt-rangee" onClick={onToucher} aria-label={[t.titre, t.prix, t.etat].filter(Boolean).join(' · ')} {...attrs}>{contenu}</button>
    : <div role="row" className="av3-tt-rangee" {...attrs}>{contenu}</div>;
}


// ── (10 déc. — Julien : « je veux un achat finalisé, achat en cours et achat annulé ») LES TROIS CASES ──────────────────────────
// En cours · Finalisés · Annulés, au téléphone (trois tuiles) comme à l'ordinateur (trois compteurs sur une ligne). AUCUN nombre
// n'est calculé ici : `P` vient de src/achats/troisEtats.js `troisCases` (chaque achat dans UNE case ; un colis d'un achat annulé
// n'est jamais à retirer). La case ouverte : SON dernier choix, sinon « En cours », dès la première image — plus jamais un saut
// quand les colis arrivent (la case « choisie par le nombre » d'avant sautait d'« En route » à « À retirer », deux fois).
// En cours : les colis à retirer D'ABORD, par point (point, code, date limite), puis « N colis à vérifier » (repliés), puis en route
// (« Arrivent demain » / « Plus tard » quand une arrivée est LUE), puis payés. Finalisés : les arrivés. Annulés : le bloc « Annulés
// et retours » (« X € à revenir » : ce qui n'est pas encore remboursé) et les annulés des autres sites.
// (10 déc. après-midi — « des onglets pour chaque cas […] retour va avec litige ») UNE QUATRIÈME CASE, « Retours et litiges » : les colis
// repartis chez le vendeur (« X € à revenir »), les achats à renvoyer, les litiges — un retour remboursé y reste. « Annulés » ne garde
// que les annulés et remboursés sans retour ni litige.
// (19 déc., refonte d'Achats — Julien : « pas compréhensible, trop brouillon ») LA TÊTE : ce qui l'attend, d'un coup d'œil. Le nombre
// de colis à retirer (comptés par la règle des retraits, jamais « à vérifier »), ses points, le plus pressé (échéance lue ou
// estimée), et UN geste plein : « Codes » ouvre le comptoir du plus pressé (codes, QR, « Retiré »). Rien à retirer ⇒ aucune tête.
// Un point « Agence Chronopost » (nommé par l'e-mail de CE colis, son n°) se dit : il n'est pas au point relais choisi.
// (22 déc.) Le texte de l'en-tête d'un point : « Ville · Commerce », « — » pour ce qui manque, « — · lieu pas lu » si rien n'est lu.
const texteEntete = (gp) => { const e = enteteDuPoint(gp); return e.manque === 'tout' ? tr('r22.lieuPasLu') : [e.ville, e.commerce].filter(Boolean).join(' · '); };   // (26 déc.) ce qui n'est pas lu ne s'écrit plus « — »
export const estAgenceChronopost = (nom) => /\bagence\s+chronopost\b/i.test(String(nom || ''));

// « Avant le lun. 28 déc. à 12:23 » : jusqu'à quand signaler un problème (Vinted valide seul ensuite).
const texteLimiteSignaler = (ms) => { try { return tr('ap.verif.avant', { date: new Date(ms).toLocaleString(localeCourante(), { timeZone: 'Europe/Paris', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }); } catch (_) { return ''; } };
// (29 déc.) Ouvre la feuille « Relier » de CET achat (écoutée par Comptabilite.jsx, qui tient la feuille).
export const relierAchatIci = (tx) => { try { window.dispatchEvent(new CustomEvent('vrm:relier-achat', { detail: { tx: String(tx) } })); } catch (_) { /* rien */ } };
export default function AchatsV3({ P, nCours = null, nRelier = 0, gestes = {}, vintedVu, groupesPoints, lignes, aucunAchat = false, nomTransp, nomPoint, Logo,
  Photo, toucher, ouvrirGuichet, q, setQ, tri, setTri, ordi = false, argent = null, retirerTous = null, entetesEmail = null, pointsVinted = null, rembourses = null, txBloc = null, retirer = null, attente = false,
  lecture = null, nNouveaux = 0, sourceVide = '', retoursLitiges: retoursLitigesBrut = null, limites = null, PhotoFiche = null, Icon = null, cochesSeuls = [], numerosALire = [], colisStats = null }) {
  // (29 déc., Julien : « le bouton relié à une vente, ça appuie sur rien ») Un achat « à relier à une vente » touché ouvre LA feuille
  // « Relier » (src/relier/FeuilleRelier.jsx) avec CET achat choisi (son n° de transaction) — c'est SON clic dans la feuille qui relie.
  const toucherFiche = toucher;
  toucher = (t) => (t && t.cat === 'relier' && /^\d{5,20}$/.test(String(t.cle)) ? () => relierAchatIci(String(t.cle)) : toucherFiche ? toucherFiche(t) : undefined);
  // (24 déc.) une FONCTION (appelée ici, au même rendu que le côté litiges dessiné par `argent`) : le nombre de l'onglet et la liste
  // montrée viennent du même calcul, jamais d'un rendu plus ancien.
  const retoursLitiges = typeof retoursLitigesBrut === 'function' ? (() => { try { return retoursLitigesBrut(); } catch (_) { return null; } })() : retoursLitigesBrut;
  // (19 déc. soir, Julien : « un onglet à retirer, à confirmer… terminés, annulés ») LES ONGLETS (src/achats/ongletsAchats.js) :
  // À retirer · En route · À confirmer · Terminés · Annulés (· Retours s'il y en a). Chaque achat dans UN onglet, par son état prouvé ;
  // « À retirer » s'ouvre d'abord dès que quelque chose attend. Le choix vaut pour la visite (jamais gardé : il rouvrirait un onglet
  // vide pendant qu'un colis attend).
  const O = React.useMemo(() => partagerOnglets(P), [P]);
    const [choixFait, setChoixVisite] = React.useState(null);
  // Tant que les colis ne sont pas lus (`nCours` null), « À retirer » montre SON attente ; lus, la règle choisit (au plus un passage,
  // jamais un aller-retour : banc achats-trois-etats T2).
  // (27 déc., « tu dois être fixe ») …celle que la règle a choisie la dernière fois sur cet appareil : un vendeur sans colis au point voyait
  // « À retirer » s'allumer, puis « En route ». Un souvenir d'affichage : lus, les colis décident toujours.
  const [ongletVu] = React.useState(() => { try { return localStorage.getItem('vrm_achats_onglet_vu') === 'route' ? 'route' : 'retirer'; } catch (_) { return 'retirer'; } });
  const ongletRegle = nCours == null ? '' : ongletOuvert(null, O.n);
  React.useEffect(() => { if (ongletRegle) { try { localStorage.setItem('vrm_achats_onglet_vu', ongletRegle); } catch (_) {} } }, [ongletRegle]);
  const choixVisite = choixFait || (nCours == null && ongletVu === 'route' ? 'route' : null);
  const vue = choixVisite || (nCours == null ? 'retirer' : ongletOuvert(null, O.n));
  const [voir, setVoir] = React.useState(PAR_PAGE);
  // (17 déc., ci-vrai-design D1) « À vérifier » replié par défaut — sauf quand il n'y a RIEN de compté à retirer : un achat au point
  // relais dont le code n'est pas lu n'était plus montré nulle part (le lien « À retirer » des notifications arrivait sur un écran
  // vide). SON toucher décide ensuite (null = le défaut).
  const [verifChoix, setVerifChoix] = React.useState(null);
  const verifOuvert = verifChoix == null ? !(P.retirer || []).length : verifChoix;
  // ⚠️ (20 déc., Julien : « laisse en liste tout le temps, mais pas de photo ») À l'ordinateur, TOUJOURS le tableau (aucun choix).
  const enTableau = ordi;
  const choisir = (v) => { setChoixVisite(v); setVoir(PAR_PAGE); };
  // (24 déc., litiges-sites) Un appel d'ailleurs (`vrm:achats-case`, la carte d'une notification) ouvre l'onglet Retours, et le montre.
  React.useEffect(() => {
    const f = (e) => { if (e && (e.detail === 'retours' || e.detail === 'litiges')) { choisir('retours'); try { requestAnimationFrame(() => { const el = document.querySelector('[data-av3]'); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }); } catch (_) { /* rien */ } } };
    window.addEventListener('vrm:achats-case', f); return () => window.removeEventListener('vrm:achats-case', f);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  // Retoucher l'onglet Achats (SON geste) ramène à l'onglet d'ouverture, comme les autres onglets reviennent en haut.
  React.useEffect(() => {
    const f = (e) => { if (e && e.detail === 'achats') choisir(null); };
    window.addEventListener('vrm:onglet-retouche', f); return () => window.removeEventListener('vrm:onglet-retouche', f);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const g = gestes || {};

  const mots = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const trouve = (t) => !mots.length || mots.every((m) => [t.titre, t.taille, t.num ? 'n°' + t.num : '', t.code, t.ligne && t.ligne.point && t.ligne.point.nom, t.site === 'hors' ? tr('ahp.marque') : t.site ? nomPlateforme(t.site) : ''].join(' ').toLowerCase().includes(m));
  // (21 déc., Julien : « je vois pas les nouveaux achats ») « Récents » : un achat SANS date lue (une commande captée par la nouvelle
  // liste de Vinted peut arriver sans) passait au BOUT de 1 800 achats, derrière « Voir plus » — invisible. Une date pas lue n'est pas
  // une vieille date : il vient en TÊTE (dans l'ordre de la liste), puis les datés du plus récent au plus ancien.
  const tRecent = (x) => (Number(x.t) > 0 ? Number(x.t) : Infinity);
  // (21 déc., refonte d'Achats) Les tris : date d'achat (récent d'abord, un achat sans date lue en tête), plus anciens, arrivés
  // récemment (la date LUE de l'arrivée ; sans elle, après, par date d'achat), finalisés d'abord (dits finalisés par Vinted, puis par
  // date d'arrivée lue, puis d'achat), prix. Aucune date devinée : ce qui n'en a pas se range après, jamais au hasard.
  const parDate = (a, b) => (tRecent(b) === tRecent(a) ? 0 : tRecent(b) > tRecent(a) ? 1 : -1);
  const tLu = (x) => (Number(x.t) > 0 ? Number(x.t) : null);
  const arrive = (x) => { const v = x && x.ligne && Number(x.ligne.arriveLeMs); return v > 0 ? v : 0; };
  const fini = (x) => !!(x && x.ligne && x.ligne.finalise);
  const trier = (l) => [...l].sort((a, b) => (tri === 'prix-haut' ? (b.prixN ?? -1) - (a.prixN ?? -1) : tri === 'prix-bas' ? (a.prixN ?? Infinity) - (b.prixN ?? Infinity)
    : tri === 'ancien' ? ((tLu(a) ?? Infinity) - (tLu(b) ?? Infinity))
    : tri === 'arrive' ? (arrive(b) - arrive(a) || parDate(a, b))
    : tri === 'finalise' ? ((fini(b) ? 1 : 0) - (fini(a) ? 1 : 0) || arrive(b) - arrive(a) || parDate(a, b))
    : parDate(a, b)));
  // (31 déc., Julien : « on ne classe pas du tout par transporteur, on classe par date, du plus récent en haut au plus ancien en bas ») L'ordre
  // par défaut suit la date ÉCRITE sur la rangée (retiré ou arrivé le…, sinon acheté le…) ; un autre tri choisi gagne.
  const parJour = (l, m) => (tri !== 'recent' ? trier(l) : trier(l).map((t, i) => ({ t, i, q: dateRangee(t, m) || Infinity })).sort((a, b) => (b.q === a.q ? a.i - b.i : b.q > a.q ? 1 : -1)).map((x) => x.t));
  const ligneDe = (c) => (c.tx ? (lignes || []).find((x) => String(x.cle) === c.tx) || null : null);
  const ficheDe = (c) => { const t = c.tx ? (P.cours || []).find((x) => x && x.ligne && String(x.ligne.cle) === c.tx) : null; return t && toucher ? toucher(t) || null : null; };
  const voitCode = (c) => !mots.length || mots.every((m) => [c.titre, c.code, c.p && c.p.nom, (ligneDe(c) || {}).titre].join(' ').toLowerCase().includes(m));
  // Les colis du partage, rangés par point (l'ordre point · transporteur des groupes) : comptés, puis « à vérifier » dépliés.
  const gardes = new Set([...(P.retirer || []), ...(verifOuvert ? (P.verif || []) : [])]);
  const parX = new Map([...(P.retirer || []), ...(P.verif || [])].map((c) => [c.x, c]));
  const points = vintedVu ? (groupesPoints || []).map((gp) => {
    const tous = gp.colis.map((x) => parX.get(x)).filter(Boolean);
    return { g: gp, l: tous.filter((c) => gardes.has(c) && voitCode(c)), n: tous.filter((c) => c.compte).length, nom: gp.inconnu ? nomPointInconnu(gp, nomTransp) : nomPoint(gp.p) };
  }) : [];
  const verif = vintedVu ? (P.verif || []) : [];
  const auPoint = trier((O.auPoint || []).filter(trouve));
  // Un achat que l'e-mail d'un colis du dessus nomme, ou arrivé à la même rue (`dejaVu`), n'est pas redit : il est compté avec ce colis, et proposé par « Relier ».
  // (27 déc. soir) …mais il se VOIT, dans la carte de ce colis (`avec`, src/colis/pretsVinted.js) : avant, un achat à retirer n'était nulle part dans cet onglet.
  const pretsVus = (O.prets || []).filter(trouve), idColis = (c) => String((c.x && c.x.suiviColis) || c.suivi || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const idsMontres = new Set(points.flatMap((p) => p.l.map((c) => 'e:' + idColis(c))));
  const avecDe = (t) => String((t.ligne.pretVinted && t.ligne.pretVinted.dejaVu && t.ligne.pretVinted.avec) || '');
  const pretsTous = trier(pretsVus.filter((t) => !idsMontres.has(avecDe(t))));
  // Un achat prêt au MÊME point (même code postal, même rue) qu'un colis à code : dans la carte de CE point, jamais une 2e carte du même endroit.
  const pointDuPret = (t) => { const lieu = String((t.ligne.pretVinted && t.ligne.pretVinted.lieu) || ''), k = cleAdressePoint({ cp: (/\b(\d{5})\b/.exec(lieu) || [])[1] || '', rue: rueDuLieu(lieu) });
    const m = k ? points.filter((p) => p.l.length && !p.g.inconnu && cleAdressePoint(p.g.p) === k) : []; return m.length === 1 ? String(m[0].g.cle) : ''; };
  const pretsDuPoint = new Map(); const prets = pretsTous.filter((t) => { const k = pointDuPret(t); if (!k) return true; if (!pretsDuPoint.has(k)) pretsDuPoint.set(k, []); pretsDuPoint.get(k).push(t); return false; });
  // (28 déc.) Les colis marqués « Retiré » sans achat relié : la recherche les filtre aussi (avant : comptés filtrés, montrés tous).
  const cochesVus = (cochesSeuls || []).filter((c) => trouve({ titre: [c.titre, c.lieu, c.code, c.suivi].join(' ') }));   // le plus récent d'abord : la règle les a rangés
  const enRoute = trier((O.route || []).filter((t) => t.cat === 'route' && trouve(t)));
  const payes = trier((O.route || []).filter((t) => t.cat !== 'route' && trouve(t)));
  // (27 déc., Julien : « tu m'enlèves tout ce qui est en haut […] tu me fais le style du bas ») UNE liste : la date limite pour signaler un problème est
  // sur la carte de l'achat (`limites`, src/achatsAVerifier.js), les plus urgents d'abord ; « Signaler un problème » est dans la fiche.
  const limiteDe = (t) => (limites instanceof Map && t.ligne ? Number(limites.get(String(t.cle))) || 0 : 0);
  const aConfirmer = parJour((O.confirmer || []).filter(trouve), 'confirmer').map((t, i) => ({ t: limiteDe(t) ? { ...t, limiteSignaler: limiteDe(t), etat: texteLimiteSignaler(limiteDe(t)) } : t, i }))
    .map((x) => x.t);
  const finalises = parJour((O.termines || []).filter(trouve), 'termines');
  const probables = parJour((O.probables || []).filter(trouve), 'probables');   // (22 déc.) arrivés il y a longtemps, finalisation pas relue
  // La lecture la PLUS ANCIENNE des listes d'achats de ces comptes (la date à dire : « lue le … »), jamais devinée.
  const luProbables = probables.reduce((m, t) => { const v = Number(t.ligne && t.ligne.luListeMs); return v > 0 && (!m || v < m) ? v : m; }, 0);
  const annulesVus = trier((P.annules || []).filter(trouve));
  const horsBloc = trier((P.annules || []).filter((t) => !(t.ligne && txBloc && txBloc.has(String(t.cle)))).filter(trouve));
  const garderBloc = new Set((P.annules || []).filter((t) => t.ligne && trouve(t)).map((t) => String(t.cle)));   // la recherche filtre aussi ce bloc
  
  // (27 déc. nuit) « RETOURS ET LITIGES » : une ligne par commande, par identité (src/achats/retoursUnis.js). Le nombre de l'onglet = cette liste.
  const RL = retoursLitiges || {};
  const retoursTous = React.useMemo(() => retoursUnis({ tuiles: P.retours || [], cartes: RL.cartes, perimes: RL.perimes, fiches: RL.fiches, repartis: RL.repartis }), [P, RL.cartes, RL.perimes, RL.fiches, RL.repartis]);
  // (30 déc.) Un retour ou un litige REMBOURSÉ (prouvé) est dans « Annulé » ; ceux encore ouverts restent ici.
  const retoursR = partagerRetours(retoursTous);
  const retoursVus = retoursR.ouverts.filter((e) => trouve(e.tuile || { titre: e.titre }));
  const remboursesVus = retoursR.rembourses.filter((e) => trouve(e.tuile || { titre: e.titre }));

  // (18 déc., rangees-articles) Le compte sur la rangée seulement s'il y en a PLUSIEURS parmi les achats montrables (§7).
  const plusieursComptes = React.useMemo(() => { const k = new Set(); for (const x of [...(P.cours || []), ...(P.finalises || []), ...(P.annules || []), ...(P.retours || [])]) if (x && x.compte) k.add(String(x.compte)); return k.size > 1; }, [P]);
  // (22 déc.) Le logo du site sur chaque rangée dès que DEUX sites (ou plus) sont parmi les achats montrables.
  const plusieursSites = React.useMemo(() => { const k = new Set(); for (const x of [...(P.cours || []), ...(P.finalises || []), ...(P.annules || []), ...(P.retours || [])]) if (x && x.site && SITES_LOGO.has(x.site)) k.add(x.site); return k.size > 1; }, [P]);
  // (26 déc.) « À retirer » : son tri (dernier jour, plus proche, plus récent), le point qu'on regarde, et la place des points sur la carte.
  const [triR, setTriR0] = React.useState('limite'), [placesGeo, setPlacesGeo] = React.useState(() => new Map());
  // (31 déc., carte) Le point qu'on regarde et la place des points : lus par LA CARTE seule. Rangés dans un état d'ici, ils redessinaient tout l'écran
  // Achats à chaque point qui passe pendant qu'on fait défiler, et une fois par adresse trouvée à l'ouverture.
  const actifGeo = React.useRef({ v: '', f: null }).current, placesVues = React.useRef(null);
  const setActifGeo = (v) => { if (actifGeo.v === v) return; actifGeo.v = v; if (actifGeo.f) actifGeo.f(v); };
  const surReperes = (m) => { placesVues.current = m; if (triR === 'proche') setPlacesGeo(m); };
  // (28 déc., audit Safari) « Le plus proche » : la recherche se DIT (jusqu'à 7 s), et une position refusée ou muette aussi — avant, le tri
  // passait au suivant en silence. L'île (`vrm:toast`), une phrase, le geste dedans.
  const direTri = (t, ton) => { try { window.dispatchEvent(new CustomEvent('vrm:toast', { detail: { texte: t, ton } })); } catch (_) {} };
  const setTriR = async (c) => { if (c === 'proche' && !positionConnue()) { direTri(tr('gt.trajetCherche'), 'info'); if (!(await maPosition())) { direTri(tr('gt.procheSansPosition'), 'err'); return false; } } if (c === 'proche' && placesVues.current) setPlacesGeo(placesVues.current); setTriR0(c); return true; };
  // (28 déc., v18) « Le plus proche » choisi et position vieille de plus de 5 min : redemandée en revenant sur l'écran ; pendant ce temps la
  // dernière garde l'ordre ; introuvable ⇒ le tri revient à « Dernier jour », et le menu le dit (jamais un ordre qui n'est pas celui affiché).
  const [, tourPos] = React.useState(0);
  React.useEffect(() => { if (triR !== 'proche') return undefined; let vif = true;
    const f = () => { if (document.visibilityState === 'hidden' || positionConnue()) return; maPosition().then((p) => { if (!vif) return; if (p) tourPos((n) => n + 1); else setTriR0('limite'); }); };
    f(); const t = setInterval(f, 60000); document.addEventListener('visibilitychange', f); return () => { vif = false; clearInterval(t); document.removeEventListener('visibilitychange', f); }; }, [triR]);
  React.useEffect(() => { if (typeof IntersectionObserver !== 'function') return undefined; const vus = new Map();
    const o = new IntersectionObserver((L) => { for (const e of L) vus.set(e.target, e.isIntersecting ? e.intersectionRatio : 0); let m = null, q = 0; for (const [el, v] of vus) if (v > q + 0.01) { m = el; q = v; } if (m) setActifGeo(m.getAttribute('data-av-point') || m.getAttribute('data-av-arrivee') || ''); }, { threshold: [0, .25, .5, .75, 1] });
    for (const el of document.querySelectorAll('.av3 [data-av-point], .av3 [data-av-arrivee]')) o.observe(el); return () => o.disconnect(); }, [vue, attente, (P.retirer || []).length, voir]);
  // (28 déc., v18-visuel2) La place de la ligne des cases, notée pour CETTE case une fois posée (src/attente/formesVues.js `carteAchatsAttendue`).
  React.useEffect(() => { if (ordi || attente) return undefined; const t = setTimeout(() => { try { noterFormeVue('achats'); } catch (_) { /* rien */ } }, 1800); return () => clearTimeout(t); }, [vue, attente, ordi]);
  // (1er janv., banc onglets-v3 V1) Les colis lus, leurs adresses pas encore situées : la place de la carte reste tenue (8 s au plus) — elle se fermait puis
  // se rouvrait, et la liste montait et redescendait de 192 px.
  const [geoTenue, setGeoTenue] = React.useState(() => !ordi && carteAchatsAttendue('retirer'));
  React.useEffect(() => { if (attente || !geoTenue) return undefined; const t = setTimeout(() => setGeoTenue(false), 8000); return () => clearTimeout(t); }, [attente, geoTenue]);
  const [afaOuvert, setAfaOuvert] = React.useState(false);   // (22 déc.) le panneau des filtres en tuiles, à l'ordinateur
  const optCarte = { Photo, plusieursComptes, plusieursSites };
  // (30 déc., Julien : « un design pour tout ») Toutes les listes, au téléphone ET à l'ordinateur : LA rangée (RangeeAchat). « À retirer »
  // (« au-point ») garde ses cartes, inchangées.
  const MODE_LISTE = { route: 'route', confirmer: 'confirmer', finalises: 'termines', probables: 'probables', annules: 'annules' };
  const rangee = (t, m) => { const f = champsRangee(t, m);
    return <RangeeAchat key={t.cle} {...f} geste={m === 'confirmer' && achatAConfirmerIci(t.ligne) ? <ConfirmerAchat l={t.ligne} rangee/> : f.geste || null} Photo={Photo} titre={titreAvecNouveau(t, f.titre)} onToucher={toucher(t) || null} recu={g.onRecu && t.ligne && t.ligne.o && !t.ligne.lot && m !== 'annules' ? { lu: t.ligne.recuEtat === 'la', libelle: tr(t.ligne.recuEtat === 'la' ? 'ra.recu' : 'ra.recuPasLu'), ouvrir: () => g.onRecu(t.ligne) } : null} compte={plusieursComptes ? t.compte || '' : ''} avatar={plusieursComptes && t.compte ? <AvatarRangee t={t}/> : null} libelle={[f.titre, f.taille, f.prix, plusieursComptes ? t.compte : '', f.transp && f.transp.nom, f.point, f.etat && f.etat.texte, f.dateDite].filter(Boolean).join(' · ')}
      attrs={{ 'data-av-tuile': t.cle, 'data-av-cat': t.cat, 'data-av-tuile-site': t.site || 'vinted', 'data-av-tuile-compte': t.compteCle || '', 'data-ra-mode': m, ...attrsNouveau(t) }}/>; };
  const liste = (l, cle, mode = '') => (l.length ? (cle !== 'au-point' ? (
    <ListeRangees attrs={{ 'data-av3-liste': cle, 'data-av-grille': String(l.length) }}>{l.slice(0, voir).map((t) => rangee(t, MODE_LISTE[cle] || ''))}</ListeRangees>
  ) : enTableau ? (
    <div className="av3-tt" role="table" data-av3-liste={cle} data-av-grille={String(l.length)}>
      <EnteteTableau/>
      {l.slice(0, voir).map((t) => <RangeeTableau key={t.cle} t={t} Photo={Photo} onToucher={toucher(t)} plusieursComptes={plusieursComptes} plusieursSites={plusieursSites}/>)}
    </div>
  ) : (
    <div className="apt-liste" data-av3-liste={cle} data-av-grille={String(l.length)}>
      {l.slice(0, voir).map((t) => carteAchat(t, { ...optCarte, mode, onToucher: toucher(t), onRemettre: g.onRemettre || null }))}
    </div>
  )) : null);
  // (29 déc.) « En chemin » ne range plus par point d'arrivée en grandes cartes : une rangée-frise par colis (`RangeeChemin`).
  const plus = (n) => (n > voir ? <div className="av3-plus"><Pilule onClick={() => setVoir((v) => v + PAR_PAGE)} attrs={{ 'data-av-plus': '' }}>{tr('av.voirPlus', { n: Math.min(PAR_PAGE, n - voir) })}</Pilule></div> : null);
  // Aucun achat du tout : la carte « Aucun achat pour l'instant » au-dessus (Comptabilite.jsx `data-achats-vide="aucun"`, la même
  // condition, `aucunAchat`) le dit déjà — la case ne le redit pas.
  const vide = (cle) => (!mots.length && aucunAchat && P.total === 0 ? null : <p className="av3-vide" data-av-vide="">{mots.length ? tr('av.rienIci') : tr(cle)}</p>);
  const lab = (texte, attrs = {}) => <div className="n-v4-col" {...attrs}><Lab>{texte}</Lab></div>;
  const nb = (n) => Number(n || 0).toLocaleString(localeCourante());

  const libTri = { recent: tr('av.tri.achat'), finalise: tr('av.tri.finalise'), arrive: tr('av.tri.arrive'), ancien: tr('av.tri.ancien'), 'prix-haut': tr('av.tri.prixHaut'), 'prix-bas': tr('av.tri.prixBas') };
  const optionsTri = ['recent', 'finalise', 'arrive', 'ancien', 'prix-haut', 'prix-bas'].map((cle) => ({ cle, libelle: libTri[cle] }));
  // Les nombres des onglets : ceux du partage (la somme = le total) ; « À retirer » et « En route » attendent la lecture des colis.
  const casesN = { retirer: nCours == null ? null : O.n.retirer, route: nCours == null ? null : O.n.route, confirmer: O.n.confirmer + (cochesSeuls || []).length, termines: O.n.termines + (O.n.probables || 0), annules: O.n.annules + retoursR.rembourses.length, retours: retoursR.ouverts.length };
  const nRouteP = casesN.route, nArrivesP = nCours == null ? null : casesN.confirmer + casesN.termines, nRetirerP = casesN.retirer;
  React.useEffect(() => { publierPartageAchats({ route: nRouteP, arrives: nArrivesP, retirer: nRetirerP }); return () => publierPartageAchats(null); }, [nRouteP, nArrivesP, nRetirerP]);
  const LIB = { retirer: tr('a3.o.retirer'), route: tr('a3.o.route'), confirmer: tr('a3.o.confirmer'), termines: tr('a3.o.finalisee'), annules: tr('a3.o.annule'), retours: tr('a3.o.retoursCourt') };
  const ONGLETS = ongletsMontres(O.n, vue, ordi ? undefined : ONGLETS_TELEPHONE);
  const attrsCase = (cle) => ({ 'data-av-pastille': cle, 'data-v3-achats': cle, 'data-av-n': casesN[cle] == null ? '' : String(casesN[cle]) });

  // (21 déc.) « Nouveau » : le nombre de colis à retirer pas encore vus, publié pour le menu (Achats).
  useNouveautes('retraits', points.flatMap(({ l: lc }) => lc).map((c) => ({ id: (c.x && (c.x.cle || c.x.id)) || c.cle, t: c.x ? dateRangeColis(c.x).ms : null })));
  // ── Le contenu de chaque case (le même au téléphone et à l'ordinateur ; seules les rangées changent de forme) ──
  // (22 déc., Julien : « <la ville> c'est la ville, donc ça doit mettre la ville et le point relais ») L'EN-TÊTE D'UN POINT, la même forme
  // partout : « <Ville> · <Commerce> » (src/colis/enteteRetrait.js). Jamais le nom du réseau (« Point Chronopost » : le logo de la
  // carte le dit) ni un repli ; ce qui n'est pas lu s'écrit « — », et « Pourquoi ? » dit ce qui manque.
  const enteteGroupe = (gp) => ({ e: enteteDuPoint(gp), texte: texteEntete(gp) });
  // Le point qui presse d'abord : la date limite LUE la plus proche ; les autres gardent leur ordre.
  const recentDe = (lc) => lc.reduce((m, c) => { const a = c.x ? dateRangeColis(c.x) : null; return a && a.source === 'arrivee' && a.ms != null && (m == null || a.ms > m) ? a.ms : m; }, null);
  const presse = (lc) => lc.reduce((m, c) => { const e = c.compte ? echeanceColis(c.x) : null; return e && e.source === 'lue' && e.jours != null && e.jours >= 0 ? Math.min(m, e.jours) : m; }, 1e6);
  { const ici = positionConnue() || (triR === 'proche' && dernierePosition() ? dernierePosition().p : null); points.splice(0, points.length, ...trierRetraits(points.map((p) => { const j = presse(p.l); return { p, jours: j < 1e6 ? j : null, km: distanceKm(ici, (p.g.p && p.g.p.repere) || placesGeo.get(String(p.g.cle))), arriveeMs: recentDe(p.l) }; }), triR).map((x) => x.p)); }
  // (26 déc., Julien : « plus de fonctionnalités pour retrait ») Les gestes d'un point, dans son « ⋯ » : au comptoir, tout retiré ici, envoyer, rappeler.
  const nomColis = (c) => { const k = (c.x && c.x.transp && c.x.transp.cle) || (c.x && c.x.transporteur) || ''; return k ? nomTransp(k) || k : ''; };
  const gestesPoint = (gp, lc) => { const l = lc.filter((c) => c && c.compte), suivi = l.map((c) => c.x && c.x.suiviColis).find(Boolean);
    return { n: l.length, envoyer: l.length ? () => envoyerRetrait({ nom: texteEntete(gp), adresse: (gp.p && gp.p.adresse) || '', horaires: horairesCourts(gp), colis: l.map((c) => ({ titre: (ligneDe(c) || {}).titre || '', code: codeLisible(c.code), limite: c.limite ? jourSemaine(c.limite) : '', qr: c.qr })) }) : null,
      tous: l.length > 1 && retirerTous ? () => retirerTous(l) : null,
      un: retirer ? l.map((c) => ({ cle: c.cle, nom: l.length > 1 ? (ligneDe(c) || {}).titre || codeLisible(c.code) || nomColis(c) : '', faire: () => retirer(c) })) : [],
      relier: l.filter((c) => !c.tx && c.x && c.x.suiviColis).map((c) => ({ cle: c.cle, suivi: String(c.x.suiviColis), candidats: Array.isArray(c.x.relier) && c.x.relier.length > 1 ? c.x.relier.map(String) : c.txLie ? [String(c.txLie)] : candidatsAuPoint(c, O.prets), nom: l.length > 1 ? codeLisible(c.code) || nomColis(c) : '', transporteur: (c.x.transp && c.x.transp.cle) || c.x.transporteur || '' })).filter((x) => x.candidats),
      rappel: suivi ? () => { try { window.dispatchEvent(new CustomEvent('vrm:rappel-feuille', { detail: { mode: 'creer', cible: { sorte: 'colis', suivi }, libelle: texteEntete(gp) } })); } catch (_) {} } : null }; };
  // (27 déc., audit) UNE carte partout : à l'ordinateur aussi, celle que Julien a validée au téléphone (photo, code et QR à droite, anneau), en colonnes ; à la
  // souris « Retiré » est un bouton (pas de glissement). « Codes » et l'itinéraire du point sont dans SON en-tête, comme au téléphone.
  const titrePret = (t) => (t.titre ? titreTailleColle(t.titre, t.taille) : tr('av.sansTitre'));
  const unPret = cartePret({ Photo, plusieursComptes, titreDe: titrePret, avatarDe: (t) => <AvatarRangee t={t}/>, arriveDe: (ms) => texteArrive({ source: 'arrivee', ms }), onToucher: toucher, onRetire: g.onRetirePret || null });
  const nPrets = (cle) => (pretsDuPoint.get(String(cle)) || []).filter((t) => t.ligne.pretVinted.compte).length;
  const blocPoints = points.map(({ g: gp, l: lc, n: nC, nom }) => { if (!lc.length) return null; const n = nC + nPrets(gp.cle); const E = enteteGroupe(gp); const attrsEnt = { 'data-av-ent': '', 'data-av-ent-ville': E.e.ville, 'data-av-ent-commerce': E.e.commerce, 'data-av-ent-manque': E.e.manque || undefined }; return (
    <div key={gp.cle} className={'av3-groupe apt-point apt-point-retrait' + (gp.memeAdresse ? ' av3-groupe-meme' : '')} data-av-point={gp.cle} data-av-point-nom={nom} data-av-meme-adresse={gp.memeAdresse || undefined} data-av-sans-codes={lc.some((c) => c && c.compte) ? undefined : ''}>
      {/* (26 déc.) Au téléphone : le point en tête d'un cadre, ses colis dedans — la même forme que les points d'arrivée d'« En route ». */}
      <LieuDuPoint gp={gp} nomTransp={nomTransp} entete={<b className="av3-ent" {...attrsEnt}>{[E.texte, gp.memeAdresse ? tr('av3.memeAdresse') : ''].filter(Boolean).join(' · ')}</b>} commerce={E.e.commerce} n={n} onCodes={!lc.some((c) => c && c.compte) ? null : () => ouvrirGuichet(lc.find((c) => c && c.compte))} gestes={gestesPoint(gp, lc)}/>
      {estAgenceChronopost(nom) ? <p className="av3-point-sous av3-point-agence" data-av-point-agence="">{tr('av3.tete.agence')}</p> : null}
      {<PilePoint items={[...lc, ...(pretsDuPoint.get(String(gp.cle)) || [])]} attrs={{ 'data-av3-liste': 'retirer' }} limiteDe={(c) => (c.x && c.x.limite && c.x.limite.jour) || c.limite || ''}
        rendre={(c, mode) => c.ligne && c.ligne.pretVinted ? unPret(c, ordi ? { ...mode, bouton: true } : mode) : <RangeeCode aussi={<AussiAuPoint liste={pretsVus.filter((t) => avecDe(t) === 'e:' + idColis(c))} Photo={Photo} titreDe={titrePret} onToucher={toucher}/>} key={c.cle} mode={ordi ? { ...mode, bouton: true } : mode} c={c} l={ligneDe(c)} Photo={Photo} nomTransp={nomTransp} onOuvrir={(e) => { try { noterDepart(e && e.currentTarget && e.currentTarget.closest('article')); } catch (_) {} ouvrirGuichet(c); }} retirer={retirer} entetes={entetesEmail} prets={O.prets} onFiche={ficheDe(c)}/>}/>}
    </div>
  ); });
  const ligneVerif = verif.length ? <LigneAlerte icone={<IconeV3 nom="colis"/>} texte={tr('av.aVerifier', { n: verif.length })} lien={verifOuvert ? '' : 'voir'} className="av3-verif"
    onClick={() => setVerifChoix(!verifOuvert)} attrs={{ 'data-av-verif': String(verif.length), 'aria-expanded': verifOuvert ? 'true' : 'false' }}/> : null;
  const ligneRelier = nRelier && g.onRelier ? <LigneAlerte icone={<IconeV3 nom="lien"/>} texte={tr('a3.aRelier', { n: nb(nRelier) })} onClick={g.onRelier} className="av3-relier-ligne" attrs={{ 'data-av-relier-ligne': String(nRelier) }}/> : null;
  const arriveBientot = (t) => { const ar = arriveePrevue({ estimee: t && t.estimee }); return ar.cle === 'lue' && ar.dans <= 1; };
  const bientot = enRoute.filter(arriveBientot), tard = enRoute.filter((t) => !arriveBientot(t));
  const nRetirerVu = O.n.retirer;   // les cartes comptées et les « prêts, d'après Vinted » : le nombre de l'onglet, d'Aujourd'hui et du widget
  // (10 déc. après-midi, banc onglets-v3 V1) Tant que les colis à retirer ne sont pas lus (`attente`, au plus 15 s), « En cours »
  // montre SON attente en rangées : les colis arrivaient au-dessus de « En route » et le poussaient de 369 px (layout-shift 0,19).
  // (10 déc., bugs iPhone) l'attente SANS `n-v4-col` : son groupe porte déjà la gouttière de 22 — avec la colonne, le squelette
  // était peint à 44 px du bord puis la liste arrivait à 22 (le bloc bougeait au chargement).
  const attenteBloc = <div data-av-attente="" aria-busy="true">{ordi ? <Attente forme="rangees" n={6} vignette={50} titre/> : <AttenteCartes/>}</div>;
  const versPoint = (cle) => { try { const el = document.querySelector(`[data-av-point="${String(cle).replace(/["\\]/g, '')}"]`); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (_) { /* rien */ } };
  // LA CARTE (téléphone : en haut ; ordinateur : à droite) : les points où des colis attendent, et ceux où des achats arrivent.
  // « En route » montre où les achats ARRIVENT, « À retirer » où ils attendent. La position : la liste de points de Vinted, sinon l'adresse.
  const reperesLus = (geo) => { const v = repereDepuisPointsVinted(geo, pointsVinted || []); return v && v.lat != null ? { ...geo, repere: { lat: v.lat, lon: v.lon, source: 'vinted' } } : geo; };
  const pointsGeo = attente ? [] : vue === 'retirer' ? [...points.filter((p) => p.n + nPrets(p.g.cle) > 0).map((p) => ({ cle: String(p.g.cle), n: p.n + nPrets(p.g.cle), nom: texteEntete(p.g), p: p.g.inconnu ? null : p.g.p, sorte: 'aretirer' })),
      ...groupesArrivee(prets).filter((x) => x.sorte === 'point').map((x) => ({ cle: x.cle, n: x.l.length, nom: x.lieu.nom, p: reperesLus(x.geo), sorte: 'aretirer' }))] : [];
  const allerPoint = (cle, sorte) => { const cible = sorte === 'enroute' ? 'route' : 'retirer', arrivee = /^(point|seul):/.test(String(cle)); if (vue !== cible) choisir(cible);
    setTimeout(() => { if (!arrivee) { versPoint(cle); return; } try { const el = document.querySelector(`[data-av-arrivee="${String(cle).replace(/["\\]/g, '')}"]`); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (_) { /* rien */ } }, 40); };
  const carteGeo0 = pointsGeo.some((x) => x.p && (x.p.repere || x.p.geocode)) ? <React.Suspense fallback={<div className="apt-geo-place-gardee" aria-hidden="true">{typeof window !== "undefined" && window.__vrmCartePhoto ? <img className="n-cp-image" alt="" src={window.__vrmCartePhoto.getAttribute("src")}/> : null}</div>}><CarteRetraitsOrdi key={vue} trajet={vue === 'retirer'} suivre={actifGeo} onReperes={surReperes} points={pointsGeo} onPoint={allerPoint}/></React.Suspense>
    : (ordi ? attente && !!vue && carteOrdiAttendue(vue) : attente ? carteAchatsAttendue(vue) : geoTenue && vue === 'retirer' && pointsGeo.length > 0) ? <div className="apt-geo-place-gardee" aria-hidden="true"/> : null;   // (28 déc.) seulement si CETTE case l'avait (src/attente/formesVues.js)
  // (1er janv. 2027, banc cases-fixes) À l'ordinateur, la carte est À CÔTÉ de la liste : sa colonne est tenue pendant la lecture, sinon la liste passait de 1 216 à
  // 800 px à son arrivée. Jamais vue sur cet appareil : tenue dans « À retirer » (aucune hauteur ne dépend d'elle).
  const carteVue = pointsGeo.some((x) => x.p && (x.p.repere || x.p.geocode));
  React.useEffect(() => { if (!ordi || attente || !vue) return undefined; const t = setTimeout(() => noterCarteOrdi(vue, carteVue), 1800); return () => clearTimeout(t); }, [vue, attente, ordi, carteVue]);
  const grillePoints = (x) => (ordi ? <div className="av3-points-grille" data-av3-grille-points="">{x}</div> : x);
  // (27 déc., « pas de photo, je sais pas ce qu'il y a dedans ») Un colis qu'aucun achat ne porte, et des achats au point dont le n° n'est pas encore lu : le geste, UNE fois.
  const direNumeros = !!(numerosALire || []).length && O.comptes.some((c) => c && !c.tx);
  const contenuRetirer = attente ? attenteBloc : (<>
    {direNumeros ? <p className="apt-retour-etape apt-numeros" role="status" data-av-numeros-a-lire={String(numerosALire.length)}>{tr('ru.lireNumeros', { compte: numerosALire.slice(0, 2).join(', ') })}</p> : null}
    {grillePoints(<>{blocPoints}
    {/* (26 déc., Julien : « dans les achats, on voit jamais les à retirer ») sous les vraies cartes, les achats que Vinted dit prêts. */}
{prets.length ? <GroupesPrets liste={prets} Photo={Photo} plusieursComptes={plusieursComptes} titreDe={titrePret} avatarDe={(t) => <AvatarRangee t={t}/>} arriveDe={(ms) => texteArrive({ source: 'arrivee', ms })} onToucher={toucher} onRetire={g.onRetirePret || null}/> : null}</>)}
    {/* (19 déc. nuit) les « à vérifier » : LEUR groupe, LEUR nombre (la puce et le héros ne comptent que les vrais colis) */}
    {O.n.aVerifier ? lab(tr('a3.o.aVerifierN', { n: nb(O.n.aVerifier) }), { 'data-av4-groupe': 'a-verifier', 'data-av-a-verifier-n': String(O.n.aVerifier) }) : null}
    {ligneVerif}
    {liste(auPoint, 'au-point')}{plus(auPoint.length)}
    {!points.some((p) => p.l.length) && !verif.length && !auPoint.length && !pretsVus.length ? vide('a3.o.rienRetirer') : null}
    {/* (30 déc., colisstats — Julien : « combien de colis sont arrivés aujourd'hui, combien ont été retirés ») La feuille des arrivées et des
        retraits, SOUS les cartes : l'onglet « Retirés » qui la portait n'existe plus (six onglets, 30 déc.), « À retirer » garde ses cartes en tête. */}
    <ColisStatsEntree lignes={lignes} colisStats={colisStats}/>
  </>);
  // (20 déc., revue : « En route 16 » sur l'onglet, « En route · 12 » sur la liste) UNE règle, UN nombre : l'onglet compte O.route ;
  // la liste le partage en groupes nommés autrement (« En chemin », « Payés », « Arrivent demain », « Plus tard ») dont la SOMME est
  // le nombre de l'onglet. Une recherche qui en cache le dit : « 3 sur 16 · recherche ».
  const surTotal = (montres, total, cle) => (mots.length && total != null && montres < total ? lab(tr('a3.trouves', { n: nb(montres), t: nb(total) }), { 'data-av-trouves': cle, 'data-av-trouves-n': String(montres), 'data-av-trouves-t': String(total) }) : null);
  const contenuCours = attente ? attenteBloc : (<>
    {surTotal(enRoute.length + payes.length, O.n.route, 'route')}
    {enRoute.length + payes.length ? <p className="apt-resume">{[bientot.length ? ['demain', 'v4h.demain', bientot.length] : null, bientot.length ? (tard.length ? ['tard', 'v4h.plusTard', tard.length] : null) : enRoute.length ? ['route', 'a3.enChemin', enRoute.length] : null, payes.length ? ['payes', 'a3.payes', payes.length] : null]
      .filter(Boolean).map(([cle, texte, n]) => <span key={cle} data-av4-groupe={cle} data-av-groupe-n={String(n)}>{tr(texte, { n: nb(n) })}</span>)}</p> : null}
    {/* (30 déc., maquette approuvée) « En livraison » : UNE rangée par colis (RangeeAchat), l'arrivée lue sur son étiquette — plus de groupes. */}
    {liste(trier([...enRoute, ...payes]), 'route')}
    {plus(enRoute.length + payes.length)}
    {/* (31 déc.) la couverture (« Point relais connu pour 27 sur 51 ») sous la liste : les colis d'abord */}
    <Couverture c={couverturePoints([...enRoute, ...payes])}/>
    {!enRoute.length && !payes.length ? vide('a3.o.rienRoute') : null}
    {ligneRelier}
  </>);
  // (31 déc.) L'onglet « Retirés » n'existe plus (30 déc., sa demande) : la date de retrait est sur chaque rangée, et le nombre du jour ici.
  const retiresJour = [...aConfirmer, ...finalises, ...probables].filter((t) => { const r = Number(t.ligne && t.ligne.retrait && t.ligne.retrait.ms); return r > 0 && jourDuMs(r) === jourDuMs(Date.now()); }).length;
  const contenuConfirmer = (<>
    {surTotal(aConfirmer.length, O.n.confirmer, 'confirmer')}
    {aConfirmer.length ? <>{/* le nombre de l'onglet ne se redit pas sous l'onglet (sa capture : « Terminés · 1862 » deux fois) */ retiresJour ? lab(tr('ra.retiresJour', { n: retiresJour }), { 'data-av4-groupe': 'confirmer', 'data-av-retires-jour': String(retiresJour) }) : null}<RaisonConfirmer lignes={aConfirmer.map((t) => t.ligne)}/>{liste(aConfirmer, 'confirmer')}{plus(aConfirmer.length)}</> : cochesVus.length ? null : vide('a3.o.rienConfirmer')}
    {/* (30 déc.) Un colis marqué « Retiré » qu'aucun achat ne porte : à valider (rien ne prouve la finalisation), sa rangée et « Remettre à retirer ». */}
    {cochesVus.length ? <ListeRangees attrs={{ 'data-av3-liste': 'coches-seuls' }}>{cochesVus.map((c) => { const nomT = (nomTransp && nomTransp(c.transp)) || '';
      return <RangeeAchat key={c.cle} photos={['']} titre={c.titre || (nomT ? tr('retraits.longue.colisDe', { t: nomT }) : tr('retraits.g.colis'))} transp={c.transp ? { cle: c.transp, nom: nomT } : null} point={c.lieu || ''}
        etat={{ cle: 'valider', texte: tr('a3.o.confirmer'), ton: 'geste' }} date={c.ms ? jourMs(c.ms) : ''} dateDite={c.ms ? tr('ra.d.retire', { date: jourMs(c.ms) }) : ''} transpPasLu={!c.transp} geste={c.remettre ? <button type="button" className="sb-touche ra-geste" data-av-remettre={c.cle} onClick={c.remettre}>{tr('atel.remettre')}</button> : null}
        attrs={{ 'data-av-coche-seul': c.cle, 'data-ra-mode': 'confirmer' }}/>; })}</ListeRangees> : null}
  </>);
  const contenuFinalises = (<>
    {surTotal(finalises.length, O.n.termines, 'termines')}
    {probables.length ? <>{lab(tr('a3.o.probablesN', { n: probables.length }), { 'data-av4-groupe': 'probables', 'data-av-groupe-n': String(probables.length) })}
      <p className="av3-probables-pourquoi" data-av-probables-lu={luProbables ? String(luProbables) : ''}>{luProbables ? tr('a3.o.probablesLu', { date: jourMs(luProbables) }) : tr('a3.o.probablesPasLu')}</p>
      {liste(probables, 'probables')}{plus(probables.length)}</> : null}
    {finalises.length ? <>{probables.length ? lab(tr('a3.o.termines') + ' · ' + nb(finalises.length), { 'data-av4-groupe': 'finalises', 'data-av-groupe-n': String(finalises.length) }) : null}{liste(finalises, 'finalises')}{plus(finalises.length)}</> : vide('a3.rienFinalise')}
    {ligneRelier}
  </>);
  const bloc = argent && vue === 'annules' ? argent({ ordi, garder: garderBloc, sansNombre: true, caseA: 'annules' }) : null;
  const contenuAnnules = (<>
    {bloc}
    {horsBloc.length ? <>{lab(bloc ? tr('a3.autresAnnules', { n: nb(horsBloc.length) }) : tr('a3.annules') + ' · ' + nb(horsBloc.length), { 'data-av4-groupe': 'annules' })}{liste(horsBloc, 'annules')}{plus(horsBloc.length)}</> : null}
    {/* (30 déc., Julien : « des litiges où j'ai reçu l'argent… ils vont dans annulé ») les retours et litiges REMBOURSÉS (prouvés), mêmes rangées. */}
    {remboursesVus.length ? <>{lab(tr('ra.autresRembourses', { n: nb(remboursesVus.length) }), { 'data-av4-groupe': 'rembourses', 'data-av-groupe-n': String(remboursesVus.length) })}
      <RetoursUnis l={remboursesVus.slice(0, voir)} Photo={Photo} PhotoFiche={PhotoFiche} Icon={Icon} toucher={toucher} plusieursComptes={plusieursComptes} avatar={(t) => <AvatarRangee t={t}/>} gestes={RL.gestes || {}} cle="rembourses"/></> : null}
    {!annulesVus.length && !remboursesVus.length ? vide('a3.rienAnnule') : null}
  </>);
  const listeRetours = retoursVus.length ? <RetoursUnis l={retoursVus.slice(0, voir)} Photo={Photo} PhotoFiche={PhotoFiche} Icon={Icon} toucher={toucher} plusieursComptes={plusieursComptes} avatar={(t) => <AvatarRangee t={t}/>} gestes={RL.gestes || {}}/> : null;
  const contenuRetours = (<>
    {surTotal(retoursVus.length, retoursR.ouverts.length, 'retours')}
    {listeRetours}
    {plus(retoursVus.length)}
    {!retoursVus.length ? vide('a3.rienRetour') : null}
  </>);
  // (21 déc., Julien : « j'ai vu 5 achats, puis mes 1 800 sont apparus ») UNE LISTE PAS FINIE SE DIT : « en cours » (ou le compte
  // pas encore lu) et ce qui est déjà lu — jamais montrée comme complète (trois états, §5 « Les chiffres »).
  const bandeau = lecture && !lecture.complet ? (
    <p className="av3-lecture" role="status" aria-live="polite" data-av-lecture={lecture.enCours ? 'en-cours' : 'partielle'} data-av-lecture-n={String(lecture.nLus || 0)}>
      <span className="av3-lecture-diode" aria-hidden="true"/>{lecture.enCours ? tr('av3.lecture.enCours', { n: nb(lecture.nLus || 0) }) : tr('av3.lecture.partielle', { n: Number(lecture.comptesKo) || 0, lus: nb(lecture.nLus || 0) })}
    </p>) : null;
  const nouveauxLigne = nNouveaux > 0 ? <p className="av3-nouveaux-n" data-av-nouveaux={String(nNouveaux)}><span className="av3-nouveau-diode" aria-hidden="true"/>{tr('av3.nouveauxN', { n: nNouveaux })}</p> : null;
  const contenu0 = vue === 'retirer' ? contenuRetirer : vue === 'confirmer' ? contenuConfirmer : vue === 'termines' ? contenuFinalises : vue === 'annules' ? contenuAnnules : vue === 'retours' ? contenuRetours : contenuCours;
  // (22 déc.) Une source choisie sans aucun achat : une ligne le dit, avec le geste à faire (src/natif/ecrans/AchatsVitrine.jsx `sourceVide`).
  const GESTE_SOURCE = { vinted: 'av3.sourceVide.vinted', leboncoin: 'achats.site.gesteLbc', vestiaire: 'achats.site.gesteVc', kops: 'av3.sourceVide.kops' };
  const ligneSourceVide = sourceVide ? <p className="av3-vide" role="status" data-av-source-vide={sourceVide}>{tr('av3.sourceVide.titre', { site: sourceVide === 'kops' ? 'Kops' : nomPlateforme(sourceVide) })} {GESTE_SOURCE[sourceVide] ? tr(GESTE_SOURCE[sourceVide]) : ''}</p> : null;
  // (27 déc., « j'appuie sur des boutons, il se passe rien ») L'onglet touché s'allume TOUT DE SUITE ; sa liste, plus longue à dessiner, suit : en attendant, celle d'avant
  // reste telle quelle (les mêmes éléments : React n'y touche pas). `data-av3` dit la liste MONTRÉE.
  const vueLente = React.useDeferredValue(vue), montre = React.useRef(null), enAttente = vueLente !== vue && !!montre.current;
  const neuf = { vue, carteGeo: carteGeo0, contenu: <>{bandeau}{nouveauxLigne}{ligneSourceVide}{ligneSourceVide ? null : contenu0}</> };
  if (!enAttente) montre.current = neuf;
  const { contenu, carteGeo, vue: vueMontree } = enAttente ? montre.current : neuf;
  const attrsSection = { 'data-av3': vueMontree, 'data-av': '', 'data-av3-page': vueMontree, 'data-av-cours': nCours == null ? '' : String(nCours), 'data-av-finalises': String(O.n.termines), 'data-av-confirmer': String(O.n.confirmer), 'data-av-route': nCours == null ? '' : String(O.n.route), 'data-av-annules': String(P.n.annules), 'data-av-retours': String(P.n.retours),
    'data-av-total': nCours == null ? '' : String(P.total), 'data-av-retirer': nCours == null ? '' : String(nRetirerVu), 'data-av-relier': String(nRelier), 'data-av-a-verifier': nCours == null ? '' : String(O.n.aVerifier) };

  const recherche = (
    <label className="av3-cherche">
      <IconeV3 nom="loupe" taille={16}/>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('av3.chercher')} aria-label={tr('av.chercher')} autoComplete="off" data-av-cherche=""/>
    </label>
  );

  // (21 déc.) « Seulement Kops » : le filtre d'ORIGINE (une touche choisie = tuile + diode, son nombre) — seulement s'il y en a.
  // À l'ordinateur, la MÊME pilule que les onglets (« En route 124 ») : texte + nombre, enfoncée + diode quand elle est choisie.
  // (22 déc., Julien) Plus de touche « Seulement Kops » : Kops est une tuile de la rangée des sources (src/achats/FiltreAchats.jsx).
  const origineTouche = null;
  if (ordi) {
    const enVue = (cle) => { choisir('retirer'); setTimeout(() => { try { const el = document.querySelector(`[data-av-point="${String(cle).replace(/["\\]/g, '')}"]`); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (_) { /* rien */ } }, 30); };
    const avecColis = points.map((p) => ({ ...p, n: p.n + nPrets(p.g.cle) })).filter((p) => p.n > 0);
    const pretsPoints = groupesArrivee(prets).filter((x) => x.l.some((t) => t.ligne.pretVinted.compte));   // (27 déc., audit) les points « prêts, d'après Vinted » manquaient : la liste disait 3 colis sur 8
    // (2 janv., banc onglets-v3 V1) Tant que la lecture n'est pas finie (`attente`), un colis dont le lieu n'est pas encore lu est au « Point pas encore
    // connu » : les vrais points s'inséraient au-dessus et la ligne descendait de 88 px. La liste se montre une fois lue (la carte tient sa place au-dessus).
    const pointsCarte = attente ? null : avecColis.length || pretsPoints.length ? (
      <div className="av3-carte av3-points-carte" data-av3-points="">
        <h3 className="av3-carte-titre">{tr('pr.titre')}</h3>
        {avecColis.map(({ g: gp, n, nom }) => (
          <button key={gp.cle} type="button" className="av3-point-ligne" onClick={() => enVue(gp.cle)} aria-label={tr('av3.pointsVoir') + ' · ' + nom} data-av3-point-ligne={gp.cle}>
            <span>{texteEntete(gp)}</span><b>{n}</b>
          </button>
        ))}
        {pretsPoints.map((x) => <button key={x.cle} type="button" className="av3-point-ligne" onClick={() => allerPoint(x.cle, 'aretirer')} data-av3-point-ligne={x.cle}><span>{x.sorte === 'point' ? x.lieu.nom : x.sorte === 'domicile' ? tr('av.dest.domicile') : tr('atel.inconnu')}</span><b>{x.l.filter((t) => t.ligne.pretVinted.compte).length}</b></button>)}
      </div>
    ) : null;
    return (
      <section className="av3 av3-ordi" {...attrsSection} data-av-rangees="liste">
        <DepensesBande lecture={lecture} cases={['jour', 'semaine']}/>
        <div className="av3-outils av3-outils-ordi" data-av3-outils="" data-achats-tete="" data-achats-tete-n={casesN.retirer == null ? '' : String(casesN.retirer)}>
          <Compteurs libelle={tr('av3.etapes')} valeur={vue} onChange={choisir} ligne className="av3-compteurs"
            options={ONGLETS.map((cle) => ({ cle, libelle: LIB[cle], n: casesN[cle], attrs: { 'data-av3-tuile': cle, ...attrsCase(cle) } }))}/>
          {recherche}
          {origineTouche}
          <ToucheFiltresAchats ouvert={afaOuvert} onClick={() => setAfaOuvert((o) => !o)}/>
          <PiluleMenu libelle={libTri[tri] || libTri.recent} valeur={tri} options={optionsTri} onChoisir={setTri} className="av3-tri" attrs={{ 'data-av-tri': tri }}/>
        </div>
        {afaOuvert ? <div className="av3-afa-panneau" data-av3-afa=""><FiltresTuilesAchats/></div> : null}
        {(vueMontree === 'retirer' || vueMontree === 'route') && carteGeo ? <div className="av3-colonnes av3-colonnes-carte"><div className="av3-gauche">{contenu}{rembourses}</div><aside className="av3-droite">{carteGeo}{vueMontree === 'retirer' ? pointsCarte : null}</aside></div>
          : enTableau ? <div className="av3-colonnes av3-colonnes-liste"><div className="av3-gauche">{contenu}{rembourses}</div></div> : <div className={'av3-colonnes' + (pointsCarte || rembourses ? '' : ' av3-sans-droite')}>
          {/* (14 déc., ordi-sobre) rien à droite (ni points relais ni remboursés) : la liste prend toute la colonne de lecture */}
          <div className="av3-gauche">{contenu}</div>
          <aside className="av3-droite">
            {pointsCarte}
            {rembourses}
          </aside>
        </div>}
      </section>
    );
  }
  const triRetrait = vue === 'retirer' ? { tri: triR, setTri: setTriR, optionsTri: TRIS_RETRAIT.map((cle) => ({ cle, libelle: tr('gt.' + cle) })) } : { tri, setTri, optionsTri };
  return <AchatsV3Tel {...{ lecture, carteGeo, vue, choisir, casesN, LIB, ONGLETS, attrsCase, attrsSection, contenu, recherche, q, setQ, ...triRetrait, rembourses, g, origineTouche }}/>;
}

// (19 déc., audit design §7) Plus de groupe « Point relais inconnu » : un point pas encore nommé dit SON transporteur
// (« Point Mondial Relay »), le repli de src/achats/pointVerifie.js ; plusieurs transporteurs ou aucun ⇒ « Point relais ».
function nomPointInconnu(g, nomTransp) {
  const ks = [...new Set((g.colis || []).map((x) => x && x.transporteur).filter((k) => k && k !== 'autre'))];
  const tn = ks.length === 1 ? (nomTransp(ks[0]) || '') : '';
  return tn ? tr('retraits.point.repliT', { t: tn }) : tr('retraits.point.repli');
}
// Sous le nom du point, en gris : la ville (quand le nom ne la dit pas) · le(s) transporteur(s) de SES colis.
// ── (22 déc., retrait-lieu-exact — Julien : « chaque carte doit montrer le lieu EXACT … avec un bouton Itinéraire ») LE LIEU D'UN POINT ─
// Sous l'en-tête « Ville · Commerce » : le nom du commerce ou du casier, l'adresse complète (rue, code postal et ville), les horaires
// LUS, d'où vient le lieu (le site du transporteur, l'e-mail, Vinted), l'écart quand l'e-mail et le transporteur se contredisent
// (les deux valeurs, celle gardée = la plus fraîche), et « Itinéraire » (Plans / Google Maps, sans clé ; seulement avec une adresse
// lue). Ce qui n'est pas lu est DIT (« adresse pas lue », « horaires pas lus »). Règle : src/colis/lieuExact.js.
const appareilApple = () => { try { return /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent || ''); } catch (_) { return false; } };
const jourParis = (iso) => { try { return new Date(String(iso).slice(0, 10) + 'T12:00:00Z').toLocaleDateString(localeCourante(), { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }); } catch (_) { return String(iso || ''); } };
// (23 déc., Julien : « je sais toujours pas où aller ») Adresse pas reçue : « Adresse pas reçue » et LE GESTE qui la donne — la page
// de suivi du transporteur (`suiviDuPoint`, n° d'un colis de CE point) ; « Itinéraire » sur « Commerce, Ville » seulement sans
// ambiguïté (`lienItineraireNomVille`). Un point dont rien n'est lu : le geste seul (l'en-tête dit déjà « lieu pas lu »).
const BoutonSuivi = ({ suivi, nomTransp }) => (suivi ? <a className="sb-touche av3-lieu-suivi" href={suivi.url} target="_blank" rel="noopener noreferrer" data-av-lieu-suivi={suivi.transporteur}>
  <IconeV3 nom="colis" taille={15}/><span>{tr('r23.voirSuivi', { t: (nomTransp && nomTransp(suivi.transporteur)) || nomDuTransporteur(suivi.transporteur) || suivi.transporteur })}</span></a> : null);
// Les horaires LUS, en une ligne : « Ouvert · ferme à 19 h 30 », « Fermé · ouvre demain 9 h ». Pas lus, ou ouverture pas sûre ⇒ rien.
function horairesCourts(gp) {
  const e = ouvertureLueDuPoint(gp); if (!e) return '';
  if (e.ouvert) return e.toujours ? tr('atel.h.toujours') : e.fermeA ? tr('atel.h.ouvert', { h: heureDite(e.fermeA) }) : tr('atel.h.ouvertSeul');
  if (!e.ouvreA) return tr('atel.h.ferme');
  const h = heureDite(e.ouvreA); if (e.dans === 0) return tr('atel.h.ouvre', { h }); if (e.dans === 1) return tr('atel.h.demain', { h });
  let j = ''; try { j = new Date(Date.UTC(2024, 0, Number(e.jour) || 1, 12)).toLocaleDateString(localeCourante(), { weekday: 'long', timeZone: 'UTC' }); } catch (_) {}
  return tr('atel.h.jour', { j, h });
}
function GestesPoint({ gestes: g }) {
  const [dit, setDit] = React.useState('');
  if (!g) return null;
  return <>{g.envoyer ? <button type="button" className="sb-touche apt-touche" data-av-envoyer="" onClick={async () => { const r = await g.envoyer(); setDit(r === 'copie' ? tr('gt.envoye') : ''); }}>{dit || tr('gt.envoyer')}</button> : null}
    {g.rappel ? <button type="button" className="sb-touche apt-touche" data-av-rappel="" onClick={g.rappel}>{tr('gt.rappel')}</button> : null}
    {(g.relier || []).map((x) => <button key={'r' + x.cle} type="button" className="sb-touche apt-touche" data-av-relier-colis={x.suivi} data-av-relier-candidats={x.candidats.join(',')} onClick={() => demanderRelierColis({ suivi: x.suivi, transporteur: x.transporteur, nom: x.nom, candidats: x.candidats })}>{[tr('r23.relier'), x.nom].filter(Boolean).join(' · ')}</button>)}
    {(g.un || []).map((x) => <button key={'u' + x.cle} type="button" className="sb-touche apt-touche" data-av-retire={x.cle} onClick={x.faire}><IconeV3 nom="coche" taille={15}/>{[tr('retraits.g.retire'), x.nom].filter(Boolean).join(' · ')}</button>)}
    {g.tous ? <button type="button" className="sb-touche apt-touche" data-av-tous={String(g.n)} onClick={g.tous}>{tr('gt.tousIci')}</button> : null}</>;
}
function LieuDuPoint({ gp, nomTransp = null, ordi = false, entete = null, commerce = '', n = 0, onCodes = null, gestes = null }) {
  const L = lieuExactDuPoint(gp, { horaires: horairesCourts(gp), apple: appareilApple() });
  const itineraire = L.itineraire ? <a className={ordi ? 'sb-touche av3-lieu-itineraire' : 'sb-touche apt-itineraire apt-rond'} title={tr('rle.itineraire')} href={L.itineraire} target="_blank" rel="noopener noreferrer" data-av-itineraire="" data-av-itineraire-sur={L.itineraireSur}>
    {ordi ? <IconeV3 nom="epingle" taille={15}/> : <IcItineraire/>}<span>{tr('rle.itineraire')}</span></a> : null;
  if (!ordi) {
    const cles = [...new Set((gp.transporteurs || []).map((t) => cleTransporteur(t.transp) || t.transp).filter(Boolean))];
    const adresse = [L.rue, L.cpVille].filter(Boolean).join(', ');
    return (
      <EntetePoint attrs={gp.inconnu ? { 'data-av-lieu-inconnu': '' } : { 'data-av-lieu': '', 'data-av-lieu-source': L.source || 'aucune', 'data-av-lieu-manque': L.manque.join(' ') || undefined }}
        logo={cles.length === 1 ? <LogoTransporteur cle={cles[0]} taille={36}/> : <IconeV3 nom="epingle" taille={20}/>} onOuvrir={onCodes} nom={entete} etiquette={n ? <i className={'apt-etiquette est-arrive' + (n > 1 ? '' : ' vrm-sr')} data-av-point-n={n}>{n > 1 ? n : tr('av3.cr.arrives', { n })}</i> : null}
        gestes={<>{itineraire}<PlusDuPoint cle={gp.cle} nom={commerce || L.nom} adresse={gp.inconnu ? '' : adresse}><>
          <p data-av-lieu-src={L.source || undefined}>{[L.source ? tr('rle.src.' + L.source) : '', L.horaires || gp.inconnu ? '' : tr('rle.horairesPasLus')].filter(Boolean).join(' · ')}</p>
          {L.ecarts.map((e) => <p key={e.sorte} data-av-lieu-ecart={e.sorte} data-av-lieu-gagne={e.gagne}>
            {tr('rle.ecart.' + e.sorte, { email: e.sorte === 'limite' ? jourParis(e.email) : e.email, transporteur: e.sorte === 'limite' ? jourParis(e.transporteur) : e.transporteur })} {tr('rle.garde.' + e.gagne)}</p>)}
          <GestesPoint gestes={gestes}/>
          {adresse && !gp.inconnu ? <BoutonSuivi suivi={L.suivi} nomTransp={nomTransp}/> : null}</></PlusDuPoint></>}>
        {gp.inconnu ? null : adresse ? <span data-av-lieu-adresse="">{adresse}</span> : <span data-av-lieu-adresse="pas-lu">{tr('r23.adressePasRecue')}</span>}
        {adresse && !gp.inconnu ? null : <BoutonSuivi suivi={L.suivi} nomTransp={nomTransp}/>}
        {L.horaires ? <span data-av-lieu-horaires="">{L.horaires}</span> : null}
      </EntetePoint>);
  }
  if (gp.inconnu) return L.suivi ? <div className="av3-lieu av3-lieu-inconnu" data-av-lieu-inconnu=""><BoutonSuivi suivi={L.suivi} nomTransp={nomTransp}/></div> : null;
  const src = L.source ? tr('rle.src.' + L.source) : '';
  return (
    <div className="av3-lieu" data-av-lieu="" data-av-lieu-source={L.source || 'aucune'} data-av-lieu-manque={L.manque.join(' ') || undefined}>
      {L.nom ? <p className="av3-lieu-nom" data-av-lieu-nom="">{L.nom}</p> : null}
      {L.rue || L.cpVille ? <p className="av3-lieu-adresse" data-av-lieu-adresse="">{L.rue}{L.rue && L.cpVille ? ', ' : null}{L.cpVille}</p>
        : <p className="av3-lieu-adresse av3-lieu-pas-lu" data-av-lieu-adresse="pas-lu">{tr('r23.adressePasRecue')}</p>}
      {L.horaires ? <p className="av3-lieu-horaires" data-av-lieu-horaires="">{L.horaires}</p> : null}
      {src ? <p className="av3-lieu-source" data-av-lieu-src={L.source}>{src}</p> : null}
      {L.itineraire || L.suivi ? <div className="av3-lieu-gestes">
        {itineraire}
        <BoutonSuivi suivi={L.suivi} nomTransp={nomTransp}/>
      </div> : null}
    </div>
  );
}

function sousPoint(g, nomTransp) {
  // (22 déc.) la ville est dans l'en-tête (« Ville · Commerce ») : elle ne s'écrit plus deux fois.
  if (g.inconnu || !g.p) return '';
  return [...new Set((g.transporteurs || []).map((o) => o.transp).filter(Boolean).map((k) => nomTransp(k) || k))].join(', ');
}

// ── LE TÉLÉPHONE (maquette v4 : trois cases qui tiennent dans la largeur, la choisie en blanc ; dessous, la liste de la case) ──
// Ce qui était posé sur l'écran (Relier, Calculette, Ajouter, Liste ; le tri ; le filtre ; Points relais ; Scanner) est dans le
// « ⋯ » du haut (la feuille d'Achats).
// (27 déc., Julien : « je veux en livraison, à retirer, tout, annulé, à confirmer ») TOUTES les cases sur UNE ligne qui défile, toujours là même à 0.
const CASES_DEVANT = ONGLETS_TELEPHONE;
function AchatsV3Tel({ lecture = null, carteGeo = null, vue, choisir, casesN, LIB, ONGLETS, attrsCase, attrsSection, contenu, recherche, q, setQ, tri, setTri, optionsTri, rembourses, g, origineTouche = null }) {
  const [filtre, setFiltre] = React.useState(false);
  const [filtresT] = useFiltresAchats();   // (22 déc.) le nombre de filtres en tuiles CHOISIS sur « Filtres » (les défauts ne comptent pas)
  const nAfa = nFiltresActifs(filtresT);
  const plusDActions = () => { try { const b = document.querySelector('[data-ach-plus]'); if (b) b.click(); } catch (_) {} };
  // Le « ⋯ » du haut ouvre la feuille d'Achats ; elle porte Chercher, Trier et la vue Liste (événements ci-dessous).
  React.useEffect(() => {
    const plusF = (e) => { if (e && e.detail && e.detail.tab === 'achats') { e.preventDefault(); plusDActions(); } };
    const chercher = () => setFiltre(true);
    const trierF = async (e) => { const v = e && e.detail && e.detail.cle; if (v && optionsTri.some((o) => o.cle === v)) { setTri(v); return; } const i = optionsTri.findIndex((o) => o.cle === tri); const r = await setTri(optionsTri[(i + 1) % optionsTri.length].cle); if (r === false) setTri(optionsTri[(i + 2) % optionsTri.length].cle); };
    const caseF = (e) => { const c = e && e.detail && e.detail.cle; const k = ongletConnu(c); if (k && (ONGLETS.includes(k) || CASES_DEVANT.includes(k))) choisir(k); };
    window.addEventListener('vrm:av4-case', caseF);
    window.addEventListener('vrm:v4-plus', plusF); window.addEventListener('vrm:av4-chercher', chercher); window.addEventListener('vrm:av4-trier', trierF);
    return () => { window.removeEventListener('vrm:av4-case', caseF); window.removeEventListener('vrm:v4-plus', plusF); window.removeEventListener('vrm:av4-chercher', chercher); window.removeEventListener('vrm:av4-trier', trierF); };
  });
  React.useEffect(() => { try { window.__vrmAv4 = { tri, libTri: (optionsTri.find((o) => o.cle === tri) || {}).libelle || '', liste: g.onListe || null, cases: ONGLETS.filter((cle) => !CASES_DEVANT.includes(cle)).map((cle) => ({ cle, libelle: LIB[cle], n: casesN[cle] })) }; } catch (_) {} });
  return (
    <section className="av3 av3-tel av3-v4" {...attrsSection}>
      <DepensesBande lecture={lecture}/>
      {/* (1er janv.) LES ONGLETS D'ABORD, la carte dessous, comme à l'ordinateur : « les boutons ont une place précise ». La carte n'existe que sous
          « À retirer » ; au-dessus des onglets, elle les faisait sauter de 190 px à chaque changement d'onglet et à chaque ouverture. */}
      {/* (19 déc. soir) UNE rangée de puces identiques (StatutsChoix, celles de Mes chiffres), plus jamais les tuiles. */}
      {/* (26 déc., Julien : « trop de cadres ») UNE ligne basse : À retirer · En route · Retirés, et « Filtres » (qui porte À confirmer, Terminés,
          Annulés, Retours, Chercher, Trier, les comptes et les sites). Une case choisie là-bas s'ajoute à la ligne tant qu'elle est ouverte. */}
      <div className="apt-barre" data-achats-tete="" data-achats-tete-n={casesN.retirer == null ? '' : String(casesN.retirer)}>
        <StatutsChoix forme="b" ligneClasse="av3-onglets" attrs={{ 'data-attente-tot': '', 'data-av3-onglets': '' }} libelle={tr('a3.statuts')} valeur={vue} onChange={choisir}
          options={[...CASES_DEVANT, ...ONGLETS.filter((c) => !CASES_DEVANT.includes(c))].map((cle) => (CASES_DEVANT.includes(cle) || cle === vue) && ({ cle, libelle: LIB[cle], n: casesN[cle] == null ? undefined : casesN[cle], attrs: { 'data-av3-tuile': cle, ...attrsCase(cle) } })).filter(Boolean)}/>
        <button type="button" className="sb-touche apt-rond apt-filtres" aria-haspopup="dialog" aria-label={tr('av3.filtres')} title={tr('av3.filtres')} aria-pressed={nAfa ? 'true' : undefined} onClick={plusDActions} data-achats-filtres-ouvrir="">
          <IconeV3 nom="filtre" taille={18}/>{nAfa ? <b className="afa-ouvrir-n" data-afa-n={String(nAfa)} aria-label={tr('afa.n', { n: nAfa })}>{nAfa}</b> : null}</button>
        {origineTouche}
      </div>
      {filtre || q ? <div className="av3-outils">{recherche}<Pilule rond icone={<IconeV3 nom="retour" taille={16}/>} libelle={tr('commun.fermer')} onClick={() => { setQ(''); setFiltre(false); }} attrs={{ 'data-av3-filtre': '1' }}/></div> : null}
      {carteGeo}
      {contenu}
      {rembourses}
    </section>
  );
}
