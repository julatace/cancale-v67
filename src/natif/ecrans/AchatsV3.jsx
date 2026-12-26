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
import React from 'react';
import { arriveePrevue } from '../../relaisPrevision.js';   // (9 déc., v4 10) « Arrivent demain » : l'arrivée LUE seulement
import { pastilleSouk } from '../../achats/pastilleSouk.js';   // (22 déc.) « via Souk »
import { tr, date as dateLangue, localeCourante } from '../../i18n/index.js';
import { StatutsChoix } from '../StatutsChoix.jsx';   // (18 déc.) maquettes « statuts » à choisir
import { Pilule, PiluleMenu, IconeV3, ListeGroupee, LigneListe, LigneAlerte, Compteurs } from '../v3.jsx';
import { sorteRetour } from '../../achats/troisEtats.js';
import { partagerOnglets, ongletsMontres, ongletOuvert } from '../../achats/ongletsAchats.js';   // (19 déc. soir) les six onglets
// (20 déc.) Plus de « Photos · Liste » : à l'ordinateur, les cases sont TOUJOURS en rangées de tableau (`enTableau`).   // (10 déc.) les cases
import { mentionVerif, echeanceColis, dateRangeColis } from '../../retraitsVue.js';
import { finDuJourParis } from '../../../api/_lib/limite-envoi.js';   // (21 déc.) la fin du jour LU, heure de Paris : l'anneau se remplit jusque-là
import { gardeDe } from '../../../api/_lib/retrait-colis.js';
import { AnneauDelai } from '../AnneauDelai.jsx';   // (17 déc.) le délai de retrait en anneau
import { nomPlateforme } from '../../plateformes.js';
import { LogoSite } from '../LogoSite.jsx';   // (22 déc., achats-plateformes) le logo du site sur chaque rangée (plusieurs sites seulement)
import { FiltresTuilesAchats, ToucheFiltresAchats, useFiltresAchats } from '../../achats/FiltresTuilesAchats.jsx';
import { nFiltresActifs } from '../../achats/filtresAchats.js';
import { mentionRecu } from '../../mentor/mention.js';   // (15 déc., mentor) « Pas de reçu » sur la ligne
import './achats-v3.css';
import './achats-design.css';   // (21 déc., achats-design) la carte de retrait, le talon, la tête en une rangée
import { Lab, useGlisseAction, VignetteV4, titreTaille, titreTailleColle } from '../v4.jsx';
import { Attente } from '../Attente.jsx';
import { quandRelatif, IconeCompte } from '../RangeeArticle.jsx';   // (18 déc., rangees-articles) le moment et la silhouette du compte, comme Kops
import { AvatarCompte } from '../CompteV4.jsx';   // (21 déc., refonte d'Achats) la photo du compte sur la rangée, son initiale sinon
import { LogoTransporteur } from '../../PastilleTransporteur.jsx';
import { copierCode } from '../../copier.js';   // (26 déc.) toucher le code = le copier (la carte de l'ordinateur)
const CarteRetraitsOrdi = React.lazy(() => import('./CarteRetraitsOrdi.jsx').catch(() => ({ default: () => null })));   // la carte n'est jamais indispensable
import { nomDuTransporteur, cleTransporteur } from '../../transporteursVisuels.js';
import { demanderRelierColis } from '../../retrouverColis.js';   // (23 déc.) « Relier » : la feuille d'Achats, sur CE n°, ces achats seulement   // (23 déc.) le nom et la clé d'un transporteur, depuis SON colis   // (9 déc.) la maquette v4 au téléphone
import { MarqueNouveau, useNouveautes } from '../../vu/Nouveaute.jsx';
import { Pourquoi } from '../Actions.jsx';   // (22 déc.) « Pourquoi ? » replié : la date ou le lieu pas lus
import { lieuExactDuPoint, horairesLusDuPoint } from '../../colis/lieuExact.js';   // (22 déc., retrait-lieu-exact) le lieu exact d'un point : nom, adresse, horaires, source, écart, Itinéraire
import { enteteDuPoint } from '../../colis/enteteRetrait.js';   // (22 déc.) l'en-tête d'un point : la ville · le commerce   // (21 déc.) « Nouveau » : un colis à retirer pas encore vu (variante forte)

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

// Une rangée d'achat (En route, À relier) : photo, titre · taille, icône + point (ou transporteur) · date, prix.
// (17 déc., maquette des cases) La rangée d'un LOT acheté : vignettes empilées (ses articles reliés), « Lot de 4 · Nike », le prix à droite,
// la barre fine, « 160 € récupérés · 3 cases sur 4 » (src/lotsAchetes.js, calculé par la coque). « Reçu attendu » n'y est pas.
function RangeeLot({ t, Photo, onToucher }) {
  const lot = t.ligne.lot;
  const pile = <span className="n-v4-lot-pile" aria-hidden="true">{(lot.photos.length ? lot.photos : ['']).slice(0, 3).map((p, i) => <span key={`${p || 'vide'}#${i}`}>{p && Photo ? Photo(p) : <SansPhoto/>}</span>)}</span>;
  return <LigneListe image={pile} titre={lot.nom} valeur={t.prix || null} onClick={onToucher || null} className="av3-ligne-lot"
    sous={<span className="n-v4-lot-ligne"><span className="n-v4-lot-barre" aria-hidden="true"><span style={{ width: (lot.pct == null ? 0 : lot.pct) + '%' }}/></span><span className="n-v4-lot-suivi" data-achat-lot-suivi-texte="">{lot.texte}</span></span>}
    attrs={{ 'data-av-tuile': t.cle, 'data-av-cat': t.cat, 'data-av-tuile-site': t.site || 'vinted', 'data-av-tuile-compte': t.compteCle || '', 'data-achat-lot-suivi': t.ligne.lotSuiviEtat || 'lu', 'data-achat-lot-pct': lot.pct == null ? '' : String(lot.pct) }}/>;
}

// (20 déc. soir, Julien : « c'est marqué en route, mais il y a pas le transporteur, ni l'endroit où il va arriver … tu dois l'avoir
// sur tous les achats ») OÙ VA UN ACHAT PAYÉ OU EN ROUTE : le point d'arrivée (`l.point`, e-mail ou conversation d'arrivée), sinon la
// DESTINATION de SA commande (`l.destination`, src/destinationAchat.js — le détail relu par l'extension, par identité) : le point,
// sa sorte LUE (consigne / point relais), ou « À domicile ». Rien de lu ⇒ `rienLu` : la rangée dit « — » et la raison, jamais un
// blanc muet. La sorte n'est jamais devinée du nom. Une seule règle pour la rangée Photos et la rangée Liste.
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
  const trLu = !!(l && l.transporteur && !l.transporteur.raison && l.transporteur.nom);
  const rienLu = enChemin && !point && sorte !== 'domicile';
  const dit = trLu || !!(l && l.detailLu);
  return { enChemin, point, lieu, sorte, sorteTexte, rienLu, raison: rienLu ? tr(dit ? 'av.dest.pasDit' : 'av.dest.pasLu') : '', raisonCourte: rienLu ? tr(dit ? 'av.dest.pasDitCourt' : 'av.dest.pasLuCourt') : '',
    cle: enChemin ? (sorte || (rienLu ? 'pas-lu' : 'pas-su')) : undefined };
}

// (21 déc., Julien : « je veux vraiment de la surbrillance ») UN ACHAT NOUVEAU (src/achats/achatsNouveaux.js, par SON n° de
// transaction) : une tuile teintée de l'accent, UNE diode de 6 px et « Nouveau » — ni orange ni pastille. Allumé jusqu'à ce qu'il
// ait été vu (sa rangée à l'écran), éteint à l'ouverture suivante.
// (22 déc.) La marque est celle du registre partagé (`MarqueNouveau` de src/vu/Nouveaute.jsx) : elle note « vu » (rangée 1 s à
// l'écran, ou touchée), pour tous les appareils, puis s'efface en fondu.
const titreAvecNouveau = (t, texte) => (t && t.nouveau ? <><MarqueNouveau genre="achats" id={String(t.cle)} t={Number(t.t) > 0 ? Number(t.t) : null} hote="[data-av-tuile]" className="av3-nouveau"/>{texte}</> : texte);
const attrsNouveau = (t) => ({ ...(t && t.nouveau ? { 'data-av-nouveau': '1' } : {}), ...(t && t.outil ? { 'data-av-outil': t.outil } : {}) });
// (21 déc., Julien : « Kops… ça vient exactement du même endroit ») L'achat lu sur Kops (ou V-Tools) est un achat Vinted : la MÊME liste,
// l'outil dit en petit (« via Kops »), jamais une plateforme à part.
// (21 déc., refonte d'Achats — « comme Revolut ») Le compte : sa photo de profil (16 px), son initiale sinon ; un compte Kops n'a pas
// de photo Vinted lue ⇒ l'initiale. Jamais un identifiant brut.
const AvatarRangee = ({ t }) => { const [g, ...r] = String((t && t.compteCle) || '').split(':'); const uid = g === 'vinted' ? r.join(':') : '';
  return <AvatarCompte compte={{ uid, site: 'vinted', login: (t && t.compte) || '' }} taille={16} site={false}/>; };
// LA PLACE DE L'ANNEAU DU DÉLAI (à droite de la rangée) : réservée sur un achat au point relais, vide ici ; le délai (`AnneauDelai`,
// règle des colis à retirer) y est posé par son propriétaire (branche des retraits) — jamais un délai deviné.
const PlaceAnneau = ({ t }) => (t && (t.cat === 'retirer' || t.cat === 'verif') ? <span className="av3-anneau-place" data-av-anneau-place={t.cle} aria-hidden="true"/> : null);
// (21 déc., conseils de design #64.11 « découper les longs numéros ») Un n° de suivi se lit en groupes de 4 (« 6A12 3456 7890 »)
// — l'affichage seulement : la valeur entière reste sur `data-av-suivi` et dans la copie.
export const groupesDe4 = (n) => { const x = String(n == null ? '' : n).replace(/\s+/g, ''); return x.length > 8 ? x.replace(/(.{4})(?=.)/g, '$1\u2009') : x; };
// (22 déc., achats-plateformes) Le site de l'achat (son logo, son nom lu par le lecteur d'écran) quand plusieurs sites sont montrés, et
// « Relié » quand un article porte SON identité (`t.liaison`, posé par la vitrine — jamais par ressemblance).
const SITES_LOGO = new Set(['vinted', 'leboncoin', 'ebay', 'vestiaire']);
const MarqueSite = ({ t, plusieursSites }) => {
  const s = t && t.site && SITES_LOGO.has(t.site) ? t.site : '';
  return plusieursSites && s ? <span className="av3-site-logo" data-av-site-logo={s}><LogoSite site={s} taille={14} nom={tr('afa.site', { site: nomPlateforme(s) })}/></span> : null;
};
const MarqueRelie = ({ t }) => (t && t.liaison === 'relie' ? <span className="av3-hors" data-av-relie="">{tr('afa.relie')}</span> : null);
const MarqueOutil = ({ t }) => (t && t.outil ? <span className="av3-outil" data-av-outil-marque={t.outil}>{t.outil === 'kops' ? tr('kops.pastille') : t.outil === 'souk' ? pastilleSouk() : tr('av3.viaVtools')}</span> : null);

function RangeeAchat({ t, Photo, onToucher, v4 = false, fini = false, plusieursComptes = false, plusieursSites = false }) {
  const l = t.ligne;
  if (l && l.lot) return <RangeeLot t={t} Photo={Photo} onToucher={onToucher}/>;
  const mention = l ? mentionRecu(l.recuEtat) : null;   // (15 déc., mentor) « Pas de reçu » : dans une ligne qui existe déjà
  const lieu = l ? ((l.point && l.point.nom) || (l.transporteur && !l.transporteur.raison && l.transporteur.nom) || '') : '';
  // (9 déc., maquette v4 10-achats-en-route.png) au téléphone : « Salomon XT-6 · 44 » puis « Colissimo · 32 € » — ni icône ni prix à droite.
  // (13 déc., Julien, capture de Kops : « le point de relais dans lequel le colis va arriver … pour les achats ») LA LIGNE DU
  // TRANSPORT sous chaque achat : logo + transporteur à gauche, le point relais d'ARRIVÉE à droite (celui de SON colis, par identité,
  // src/contenuColis.js) ; toujours posée (« Transporteur inconnu » en gris) : les rangées gardent la même hauteur.
  const trCle = l && l.transporteur && !l.transporteur.raison ? (l.transporteur.cle || '') : '';
  const trNom = l && l.transporteur && !l.transporteur.raison ? (l.transporteur.nom || '') : '';
  const point = l ? ((l.point && l.point.nom) || (l.arrivee && l.arrivee.nom) || '') : '';
  const pointLieu = l ? ((l.point && l.point.nom ? l.point.adresse : '') || (l.arrivee ? [l.arrivee.cp, l.arrivee.ville].filter(Boolean).join(' ') : '')) : '';
  // (13 déc., Julien : captures des Finalisés) un achat FINI sans transporteur ni point lus ne répète plus « Transporteur inconnu »
  // sur chaque ligne : la ligne du transport ne se pose que pour un achat en cours, ou quand on sait quelque chose.
  // (20 déc., Julien : « on ne doit pas avoir transporteur inconnu ») UNE disposition pour toutes les rangées : le transporteur LU
  // (logo + nom) puis le point, dans cet ordre ; un transporteur pas lu ne s'écrit pas (ni « Transporteur inconnu » en gris) : le
  // point seul. Rien de lu ⇒ pas de ligne du transport.
  // (20 déc. soir, Julien : « c'est marqué en route, mais il y a pas le transporteur, ni l'endroit où il va arriver … tu dois l'avoir
  // sur tous les achats ») UN ACHAT EN ROUTE pose TOUJOURS sa ligne du transport : le transporteur lu (logo), OÙ il arrive (le point
  // et sa sorte — consigne / point relais —, ou « À domicile »), lus sur le détail de SA commande (`harvest_{uid}_suivi_{tx}`) ; rien
  // de lu ⇒ « — » et la raison (« détail pas encore lu ») — jamais un blanc muet. La sorte n'est jamais devinée du nom.
  const ou = ouVaAchat(t);
  const pointV = ou.point || point, lieuV = ou.lieu || pointLieu;
  const transport = !trNom && !pointV && !ou.enChemin ? null : <span className="n-v4-transport" data-av-transport={trCle || ''} data-av-dest-sorte={ou.cle}>
    {trNom ? <span className="n-v4-transport-tr">{trCle ? <LogoTransporteur cle={trCle} taille={18}/> : null}<span className="n-v4-transport-nom">{trNom}</span></span>
      // (22 déc., capture de Julien : « Super U Cancale » seul sur une rangée, « Mondial Relay … Intermarché » sur la voisine) le
      // transporteur pas lu garde SA place : « — » en gris (jamais le mot « inconnu », sa demande du 20 déc.), le point au même endroit.
      : pointV || ou.sorte === 'domicile' ? <span className="n-v4-transport-tr" data-av-tr-pas-lu=""><span className="n-v4-transport-nom av3-tr-tiret" aria-hidden="true">—</span></span> : null}
    {pointV ? <span className="n-v4-relais" data-av-relais="" aria-label={tr('av.arriveA', { point: [pointV, lieuV].filter(Boolean).join(', ') })}><PointRelaisIc/><span className="n-v4-relais-nom">{pointV + (ou.sorteTexte ? ' · ' + ou.sorteTexte : '')}</span></span>
      : ou.sorte === 'domicile' ? <span className="n-v4-relais" data-av-domicile=""><PointRelaisIc/><span className="n-v4-relais-nom">{ou.sorteTexte}</span></span> : null}
    {/* (21 déc., train 7) « — · raison » EST l'état « point pas encore connu » de la ligne du transport (16 déc., relais-photo-achat :
        `data-av-relais="inconnu"`, jamais un point) : le marqueur est posé sur lui, le texte du 20 déc. soir ne change pas. */}
    {ou.rienLu ? <span className="n-v4-transport-nom" data-av-pas-lu="" data-av-relais="inconnu" title={ou.raison}>{'— · ' + ou.raisonCourte}</span> : null}
  </span>;
  if (v4) {
    const quandV4 = quandRelatif(t.t);   // (21 déc., « on est censé avoir toutes les infos ») la date de l'achat, lue, sur chaque rangée
    return <LigneListe image={t.photo && Photo ? Photo(t.photo) : <SansPhoto/>} titre={titreAvecNouveau(t, t.titre ? titreTaille(t.titre, t.taille) : tr('av.sansTitre'))}
      // (18 déc., rangees-articles) « 32 € · 👤 compte » comme Kops (le compte : plusieurs comptes seulement, §7).
      // (20 déc., revue : « Pas … » coupé au bout de la ligne) le statut du reçu a SA ligne, jamais coupé.
      // (20 déc.) le même ordre sur chaque rangée : prix (« — » quand il n'est pas lu, jamais un trou), compte, mention.
      sous={<span className="av3-sous-lignes" style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}><span className="av3-meta" data-tt-meta=""><MarqueSite t={t} plusieursSites={plusieursSites}/><b className="n-tt-article-prix" data-tt-prix-article={t.prix ? '' : 'pas-su'}>{t.prix || '—'}</b><MarqueRelie t={t}/>{t.site === 'hors' ? <span className="av3-hors" data-av-hors="">{tr('ahp.marque')}</span> : null}{plusieursComptes && t.compte ? <span className="n-tt-article-qui" data-tt-compte-article={t.compte}><AvatarRangee t={t}/><span className="n-tt-article-qui-nom">{t.compte}</span></span> : null}<MarqueOutil t={t}/>{quandV4 ? <time className="n-tt-quand" data-tt-quand={String(Math.round(Number(t.t)))} dateTime={new Date(Number(t.t)).toISOString()}>{quandV4}</time> : null}{l && l.suivi && l.suivi.n ? <span className="av3-suivi-n" data-av-suivi={String(l.suivi.n)}>{groupesDe4(l.suivi.n)}</span> : null}</span>{mention ? <span className="av3-mention" data-av-mention-ligne="" style={{ whiteSpace: 'nowrap' }}>{mention}</span> : null}</span>} sous2={transport} onClick={onToucher || null} className="av3-ligne-transport" fin={<PlaceAnneau t={t}/>}
      attrs={{ 'data-av-tuile': t.cle, 'data-av-cat': t.cat, 'data-av-tuile-site': t.site || 'vinted', 'data-av-tuile-compte': t.compteCle || '', 'data-av-etat': t.etat || undefined, 'data-mentor-mention': mention ? l.recuEtat : undefined, ...attrsNouveau(t) }}/>;
  }
  const ic = t.cat === 'route' || t.cat === 'confirmer' ? 'camion' : t.cat === 'relier' ? 'lien' : 'colis';
  const sous = [t.cat === 'route' && lieu ? lieu : t.etat, jourMs(t.t), mention].filter(Boolean).join(' · ');
  return (
    <LigneListe image={t.photo && Photo ? Photo(t.photo) : <SansPhoto/>} titre={titreAvecNouveau(t, t.titre ? titreTaille(t.titre, t.taille) : tr('av.sansTitre'))}
      // (20 déc.) la même disposition qu'au téléphone : le prix (« — » quand il n'est pas lu), puis le transport (transporteur lu, point).
      sous={<><MarqueSite t={t} plusieursSites={plusieursSites}/><IconeV3 nom={ic}/><span>{sous}</span><MarqueRelie t={t}/></>} sous2={transport} valeur={t.prix || <span data-tt-prix-article="pas-su">—</span>} onClick={onToucher || null}
      attrs={{ 'data-av-tuile': t.cle, 'data-av-cat': t.cat, 'data-av-tuile-site': t.site || 'vinted', 'data-av-tuile-compte': t.compteCle || '', 'data-mentor-mention': mention ? l.recuEtat : undefined, ...attrsNouveau(t) }}/>
  );
}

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

// Une rangée « à retirer » : la vignette (l'achat relié par identité, sinon le logo du transporteur), le titre, « Jusqu'au … » (la
// date LUE sur SA ligne), le code en plaque. Toute la rangée ouvre le comptoir des codes (le QR en grand, « Retiré »).
function RangeeCode({ c, l, Photo, nomTransp, onOuvrir, ordi = false, retirer = null }) {
  const [qrKo, setQrKo] = React.useState(false);
  // (9 déc., validé par Julien) « À retirer » au téléphone : glisser à gauche ⇒ « Retiré » (le geste du comptoir, la même règle :
  // seulement un colis compté).
  // (19 déc. soir, Julien : « les gestes de glissement, j'en veux pas ») AUCUN glisser : « Retiré » est le bouton du comptoir (la rangée).
  const G = useGlisseAction(null);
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
  const titre = [num ? 'N°' + num : '', (l && l.titre) || c.titre ? titreTaille((l && l.titre) || c.titre, l && l.champs ? l.champs.taille : '') : (nomT ? tr('retraits.longue.colisDe', { t: nomT }) : tr('av.sansTitre'))].filter(Boolean).join(' · ');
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
  const blocDate = !c.compte ? null : (
    <span className="av3-date" data-av-date-bloc={etatDate}>
      {anneau || <span className="av3-anneau-vide" aria-hidden="true" data-anneau-estimee={dateEst ? '' : undefined}>{dateEst ? '≈' : '—'}</span>}
      <span className="av3-date-texte" data-av-limite-texte={etatDate}>{texteDate}</span>
    </span>);
  const pourquoiDate = c.compte && !dateLue ? <Pourquoi attrs={{ 'data-av-date-pourquoi': c.cle, className: 'n-pourquoi av3-date-pourquoi' }}>{dateEst ? tr('r23.pq.estimee', { t: nomT || tr('r23.leTransporteur'), n: gardeEst }) : tr('r22.pq.date')}</Pourquoi> : null;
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
  const suiviC = String((c.x && c.x.suiviColis) || '');
  const candidats = c.x && Array.isArray(c.x.relier) && c.x.relier.length > 1 ? c.x.relier.map(String) : (c.txLie ? [String(c.txLie)] : null);
  const boutonRelier = sansArticle && suiviC && candidats ? (<div className="av3-relier-ligne">
    <button type="button" className="sb-touche av3-relier-colis" data-av-relier-colis={suiviC} data-av-relier-candidats={candidats.join(',')} aria-label={tr('r23.relier') + ' · ' + titre}
      onClick={(e) => { e.stopPropagation(); if (!demanderRelierColis({ suivi: suiviC, transporteur: transp, nom: titre, candidats }) && onOuvrir) onOuvrir(); }}>
      <IconeV3 nom="lien" taille={15}/><span>{tr('r23.relier')}</span></button></div>) : null;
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
    const titreT = (l && l.titre) || c.titre ? titreTailleColle((l && l.titre) || c.titre, l && l.champs ? l.champs.taille : '') : (nomT ? tr('retraits.longue.colisDe', { t: nomT }) : tr('av.sansTitre'));
    // À vérifier : le logo dit déjà le transporteur ; la ligne ne porte que l'état court (aucune coupe à 390).
    // Compté avec l'anneau du délai : le logo nomme le transporteur, l'anneau dit le temps ; aucun nom coupé (« Chrono… »).
    // (22 déc., capture : « À vérifier · 8 » sans geste) une carte à vérifier dit CE QU'IL Y A et LE GESTE (la rangée ouvre le comptoir,
    // où « Retiré » et le suivi sont) ; un colis retiré, reparti ou au délai passé en sort seul (règle du 21 déc., audit-retraits-numeros).
    const sousT = !c.compte ? [tr(MENTION_COURT[raison] || MENTION_COURT.autre), tr(GESTE_VERIF[raison] || GESTE_VERIF.autre)].join(' · ') : '';
    const plaqueT = plaque || qrBouton || qrOu;
    const talonT = !!(blocDate || plaqueT);
    const texteT = <span className="av3-limite">{sousT}</span>;
    return (
      // (13 déc., Julien : « pour les colis à retirer, mets par exemple le logo ») le logo du transporteur devant son nom, comme En route.
      // (21 déc., achats-design) LA CARTE DE RETRAIT : la grande photo, le titre (deux lignes, jamais coupé), le logo et la date
      // (qui passe à la ligne plutôt que d'être coupée) ; dessous, le TALON : l'anneau et le code en grand, à droite.
      // Avec un talon, le logo du transporteur y passe (à gauche) ; sans talon, il reste devant la date.
      <LigneListe image={image} titre={<>{neuf}<span data-av-titre="">{titreT}</span></>} sous={transp && nomT && !talonT ? <span className="av3-sous-logo" data-av-logo={transp}><LogoTransporteur cle={transp} taille={16}/>{sousT ? texteT : <span className="vrm-sr">{nomT}</span>}</span> : (sousT ? texteT : null)} sous2={ligneReach} onClick={onOuvrir}
        valeur={talonT ? <span className="av3-talon" data-av-talon="">{transp && nomT ? <span className="av3-talon-logo" data-av-logo={transp} role="img" aria-label={nomT}><LogoTransporteur cle={transp} taille={22}/></span> : null}{blocDate}{plaqueT}</span> : null} className={'av3-ligne-v4 av3-carte-retrait' + (talonT ? ' av3-avec-talon' : '')}
        attrs={{ 'data-av-rangee': c.cle, 'data-av-rangee-code': c.code || '', 'data-av-rangee-tx': c.tx || '', 'data-av-compte': c.compte ? '1' : '0', 'data-av-photo': photo ? String(photo) : '', 'data-av-date': c.compte && c.limite ? String(c.limite) : undefined, 'data-av-pas-lu': l || c.contenuLu ? undefined : '', 'data-av-verif-colis': c.compte ? undefined : c.cle, 'data-av-verif-raison': raison || undefined, 'data-av-num': num || undefined, ...G.attrs }}>{G.panneau}{pourquoiDate}{boutonRelier}</LigneListe>
    );
  }
  if (!ordi && code) {
    const tuile = c.qr && !qrKo ? <span className="av3-qr av3-qr-grand" data-av-qr=""><img src={c.qr} alt={tr('av3.qr')} decoding="async" onError={() => setQrKo(true)}/></span> : null;
    return (
      <LigneListe image={tuile || image} className={tuile ? 'av3-ligne-code av3-ligne-qr' : 'av3-ligne-code'} titre={<>{neuf}{plaque}</>} sous={<><span data-av-titre="">{titre}</span>{sousN ? ' · ' : ''}{sousN}</>} onClick={onOuvrir} fin={fin}
        attrs={{ 'data-av-rangee': c.cle, 'data-av-rangee-code': c.code || '', 'data-av-rangee-tx': c.tx || '', 'data-av-compte': c.compte ? '1' : '0', 'data-av-photo': photo ? String(photo) : '', 'data-av-date': c.compte && c.limite ? String(c.limite) : undefined, 'data-av-pas-lu': l || c.contenuLu ? undefined : '', 'data-av-verif-colis': c.compte ? undefined : c.cle, 'data-av-verif-raison': raison || undefined }}/>
    );
  }
  // (26 déc., refonte de l'ordinateur — le dessin validé par Julien) LA CARTE D'UN COLIS : la photo carrée (le logo du transporteur en haut à
  // gauche, le QR FOURNI en haut à droite, « Arrivé il y a N j » en bas), puis le titre, le compte, le code en grand (toucher = copier),
  // la date limite, « Retiré ». Les mêmes valeurs et les mêmes gestes que la rangée d'avant ; ce qui n'est pas lu n'est pas écrit.
  const arrCarte = c.compte && c.x ? dateRangeColis(c.x) : null;
  return (
    <div className="av3-cr" role="listitem" data-av-rangee={c.cle} data-av-rangee-code={c.code || ''} data-av-rangee-tx={c.tx || ''} data-av-compte={c.compte ? '1' : '0'} data-av-photo={photo ? String(photo) : ''} data-av-date={c.compte && c.limite ? String(c.limite) : undefined}
      data-av-pas-lu={l || c.contenuLu ? undefined : ''} data-av-verif-colis={c.compte ? undefined : c.cle} data-av-verif-raison={raison || undefined}>
      <div className="av3-cr-photo">
        <button type="button" className="av3-cr-ouvrir" onClick={onOuvrir || undefined} aria-label={titre}>{image}</button>
        {transp && nomT ? <span className="av3-cr-logo" data-av-logo={transp} role="img" aria-label={nomT}><LogoTransporteur cle={transp} taille={24}/></span> : null}
        {c.qr && !qrKo ? <button type="button" className="av3-cr-qr" data-av-qr="" aria-label={tr('r23.afficherQr') + ' · ' + titre} title={tr('r23.afficherQr')} onClick={onOuvrir || undefined}><img src={c.qr} alt="" decoding="async" onError={() => setQrKo(true)}/></button> : null}
        {arrCarte ? <span className="av3-cr-arrive" data-av-arrive={arrCarte.source}>{texteArrive(arrCarte)}</span> : null}
      </div>
      <button type="button" className="av3-cr-titre" title={titre} onClick={onOuvrir || undefined}>{neuf}<span data-av-titre="">{titre}</span></button>
      <span className="av3-cr-qui">{l && l.compte ? <><AvatarCompte compte={{ uid: String(l.compteCle || '').startsWith('vinted:') ? String(l.compteCle).slice(7) : '', site: 'vinted', login: l.compte }} taille={18} site={false}/><span className="av3-cr-compte">{l.compte}</span></> : null}
        {pasLu ? <span data-av-pas-lu-texte="" title={tr('retraits.c.pasLuCourt')}>{tr('retraits.c.pasLuCourt')}</span> : null}{prix ? <span className="av3-cr-prix">{prix}</span> : null}</span>
      {ligneReach}
      {!c.compte ? <span className="av3-limite">{[tr(MENTION_VERIF[raison] || MENTION_VERIF.autre), tr(GESTE_VERIF[raison] || GESTE_VERIF.autre)].join(' · ')}</span> : null}
      <div className="av3-cr-code">{code ? <CodeACopier code={String(c.code)} texte={code}/>
        : qrBouton ? <button type="button" className="sb-touche av3-cr-qr-seul" data-av-qr-afficher="" onClick={onOuvrir || undefined}>{tr('r23.afficherQr')}</button>
        : qrOu || <><span className="av3-code-lib">{tr('retraits.b.code')}</span><span className="av3-cr-sans">{tr('retraits.mc.sansCode')}</span></>}</div>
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
function RangeeTableau({ t, Photo, onToucher, plusieursComptes = false, plusieursSites = false }) {
  const l = t.ligne || null;
  const mention = l ? mentionRecu(l.recuEtat) : null;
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
          : <span className="av3-tt-sous av3-tt-meta" data-tt-meta="">{t.prix ? <b className="n-tt-article-prix" data-tt-prix-article="">{t.prix}</b> : null}{qui ? <span className="n-tt-article-qui" data-tt-compte-article={qui} title={qui}><IconeCompte/><span className="n-tt-article-qui-nom">{qui}</span></span> : null}{plusieursSites ? <MarqueSite t={t} plusieursSites/> : autreSite ? <span>{autreSite}</span> : null}<MarqueRelie t={t}/><MarqueOutil t={t}/>{t.site === 'hors' ? <span className="av3-hors" data-av-hors="">{tr('ahp.marque')}</span> : null}</span>}
        {mention && !(l && l.lot) ? <span className="av3-tt-sous av3-mention" data-mentor-mention={l.recuEtat} data-av-mention-ligne="" style={{ whiteSpace: 'nowrap' }}>{mention}</span> : null}</span>
    </span>
    <span role="cell" className="av3-tt-c av3-tt-transp" data-av-transport={trOk ? (trOk.cle || trOk.ambigu || '') : trPasDit ? 'pas-dit' : ''} data-av-transport-raison={trPasDit || undefined}
      title={trPasDit ? tr('asc.raison.' + trPasDit) : trOk && trOk.ambigu ? tr('transp.pickupPourquoi') : undefined}>{trOk ? <>{trOk.cle ? <LogoTransporteur cle={trOk.cle} taille={20}/> : null}<span className="av3-tt-texte"><span className="av3-tt-fort">{trOk.nom}</span>{suivi ? <span className="av3-tt-sous" data-av-suivi="">{suivi}</span> : null}</span></>
        : <span className="av3-tt-texte">{trPasDit ? <span className="av3-tt-pas-dit">{tr('asc.pasDitCourt')}</span> : null}{suivi ? <span className="av3-tt-sous" data-av-suivi="">{suivi}</span> : null}</span>}</span>
    <span role="cell" className="av3-tt-c av3-tt-point" data-av-relais={point ? pointSource : pointInconnu ? 'inconnu' : undefined} data-av-dest-sorte={ou.cle} title={point ? [point, pointLieu, pointHoraires].filter(Boolean).join(' · ') : pointInconnu ? tr('av.pointPasConnu') : undefined}>
      {point ? <><PointRelaisIc/><span className="av3-tt-texte"><span className="n-v4-relais-nom av3-tt-fort">{point}</span>{pointLieu || ou.sorteTexte ? <span className="av3-tt-sous" data-av-relais-adresse="">{[ou.sorteTexte, pointLieu].filter(Boolean).join(' · ')}</span> : null}</span></>
        : ou.sorte === 'domicile' ? <><PointRelaisIc/><span className="av3-tt-texte"><span className="n-v4-relais-nom av3-tt-fort" data-av-domicile="">{ou.sorteTexte}</span></span></>
        : ou.rienLu ? <span className="av3-tt-texte"><span className="av3-tt-fort">—</span><span className="av3-tt-sous" data-av-pas-lu="" title={ou.raison}>{ou.raisonCourte}</span></span>
        : pointInconnu ? <span className="av3-tt-pas-dit" data-av-relais-inconnu="">{tr('av.pointPasConnuCourt')}</span> : null}</span>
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
const texteEntete = (gp) => { const e = enteteDuPoint(gp); return e.manque === 'tout' ? '— · ' + tr('r22.lieuPasLu') : e.texte; };
export const estAgenceChronopost = (nom) => /\bagence\s+chronopost\b/i.test(String(nom || ''));
function TeteRetraits({ retirer, points, ouvrirGuichet, nb }) {
  const comptes = (retirer || []).filter((c) => c && c.compte);
  if (!comptes.length) return null;
  // (21 déc., revue de #2333) SEULE une date limite LUE (e-mail, transporteur) fait « le plus pressé » : une estimée (garde du
  // transporteur) disait « dans 4 j » au-dessus d'une carte « Date limite pas sue ». Aucune lue ⇒ « Date limite pas sue ».
  const jours = (c) => { const e = echeanceColis(c.x); return e && e.source === 'lue' && e.jours != null && e.jours >= 0 ? e.jours : null; };
  const urgent = [...comptes].sort((a, b) => ((jours(a) ?? 1e9) - (jours(b) ?? 1e9)))[0];
  const pointDe = (c) => (points || []).find((p) => p.g && Array.isArray(p.g.colis) && p.g.colis.includes(c.x)) || null;
  const pu = pointDe(urgent);
  const j = jours(urgent);
  const quand = j == null ? tr('av3.limitePasSue') : j === 0 ? tr('retraits.v.aujourdhui') : tr('av3.tete.jours', { n: j });
  const agence = pu && estAgenceChronopost(pu.nom);
  return (
    // (19 déc. soir — Julien : « c'est ça que je veux pour le site », la page Mes chiffres) Le héros de Mes chiffres : le GRAND
    // chiffre (GrandChiffre de v4.jsx, le même composant), son libellé gris, UNE ligne grise ; puis le seul geste plein.
    // (21 déc., achats-design — « pas de nombre répété ») La puce « À retirer » dit déjà le nombre : la tête ne le redit plus en
    // grand. Elle tient en UNE rangée : le plus pressé (son point, son délai lu) et le seul geste plein, « Codes ».
    <div className="av3-tete av3-tete-compacte" data-achats-tete="" data-achats-tete-n={String(comptes.length)} data-achats-tete-limite={j == null ? 'pas-sue' : 'lue'} data-achats-tete-jours={j == null ? undefined : String(j)}
      role="group" aria-label={tr('av3.tete.titre', { n: nb(comptes.length) })}>
      <div className="av3-tete-ligne">
        <p className="av3-tete-presse" data-achats-tete-heros="">
          {pu && j != null ? <><span className="av3-tete-lib">{tr('av3.tete.presseLib')}</span><span className="av3-tete-point">{texteEntete(pu.g)}</span><span className="av3-tete-quand">{quand}</span></>
            : <span className="av3-tete-quand">{quand}</span>}
        </p>
        <button type="button" className="sb-btn-plein av3-tete-codes" data-achats-tete-codes="" onClick={() => ouvrirGuichet(urgent)}>
          <IconeV3 nom="scan" taille={18}/><span>{tr('av3.tete.codes')}</span>
        </button>
      </div>
      {agence ? <p className="av3-tete-note" data-achats-tete-agence="">{tr('av3.tete.agence')}</p> : null}
    </div>
  );
}

export default function AchatsV3({ P, nCours = null, nRelier = 0, gestes = {}, vintedVu, groupesPoints, lignes, aucunAchat = false, nomTransp, nomPoint, Logo,
  Photo, toucher, ouvrirGuichet, q, setQ, tri, setTri, ordi = false, argent = null, rembourses = null, txBloc = null, retirer = null, attente = false,
  lecture = null, nNouveaux = 0, sourceVide = '', retoursLitiges: retoursLitigesBrut = null }) {
  // (24 déc.) une FONCTION (appelée ici, au même rendu que le côté litiges dessiné par `argent`) : le nombre de l'onglet et la liste
  // montrée viennent du même calcul, jamais d'un rendu plus ancien.
  const retoursLitiges = typeof retoursLitigesBrut === 'function' ? (() => { try { return retoursLitigesBrut(); } catch (_) { return null; } })() : retoursLitigesBrut;
  // (19 déc. soir, Julien : « un onglet à retirer, à confirmer… terminés, annulés ») LES ONGLETS (src/achats/ongletsAchats.js) :
  // À retirer · En route · À confirmer · Terminés · Annulés (· Retours s'il y en a). Chaque achat dans UN onglet, par son état prouvé ;
  // « À retirer » s'ouvre d'abord dès que quelque chose attend. Le choix vaut pour la visite (jamais gardé : il rouvrirait un onglet
  // vide pendant qu'un colis attend).
  const O = React.useMemo(() => partagerOnglets(P), [P]);
  const [choixVisite, setChoixVisite] = React.useState(null);
  // Tant que les colis ne sont pas lus (`nCours` null), « À retirer » montre SON attente ; lus, la règle choisit (au plus un passage,
  // jamais un aller-retour : banc achats-trois-etats T2).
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
  // (24 déc., litiges-sites) « Retours et litiges › » du bloc « À renvoyer » (src/RetoursLitiges.jsx) ouvre la case Retours, et la montre.
  React.useEffect(() => {
    const f = (e) => { if (e && e.detail === 'retours') { choisir('retours'); try { requestAnimationFrame(() => { const el = document.querySelector('[data-av3]'); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }); } catch (_) { /* rien */ } } };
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
  const ligneDe = (c) => (c.tx ? (lignes || []).find((x) => String(x.cle) === c.tx) || null : null);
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
  const enRoute = trier((O.route || []).filter((t) => t.cat === 'route' && trouve(t)));
  const payes = trier((O.route || []).filter((t) => t.cat !== 'route' && trouve(t)));
  const aConfirmer = trier((O.confirmer || []).filter(trouve));
  const finalises = trier((O.termines || []).filter(trouve));
  const probables = trier((O.probables || []).filter(trouve));   // (22 déc.) arrivés il y a longtemps, finalisation pas relue
  // La lecture la PLUS ANCIENNE des listes d'achats de ces comptes (la date à dire : « lue le … »), jamais devinée.
  const luProbables = probables.reduce((m, t) => { const v = Number(t.ligne && t.ligne.luListeMs); return v > 0 && (!m || v < m) ? v : m; }, 0);
  const horsBloc = trier((P.annules || []).filter((t) => !(t.ligne && txBloc && txBloc.has(String(t.cle)))).filter(trouve));
  const garderBloc = new Set((P.annules || []).filter((t) => t.ligne).map((t) => String(t.cle)));
  const garderRetours = new Set((P.retours || []).filter((t) => t.ligne).map((t) => String(t.cle)));
  // (24 déc., litiges-sites) UNE place par retour : un achat que le côté « Retours et litiges » (au-dessus, avec SA date limite, SON
  // bordereau) montre déjà, par SON n° de transaction, n'est pas redit en rangée dessous ; l'onglet compte les deux, chacun une fois.
  const dejaLitige = (t) => !!(retoursLitiges && retoursLitiges.ids instanceof Set && retoursLitiges.ids.has(String(t.cle)));
  const retHors = trier((P.retours || []).filter((t) => !(t.ligne && txBloc && txBloc.has(String(t.cle)))).filter((t) => !dejaLitige(t)).filter(trouve));
  const retRenvoyer = retHors.filter((t) => t.ligne && sorteRetour(t.ligne) === 'renvoyer'), retLitiges = retHors.filter((t) => t.ligne && sorteRetour(t.ligne) === 'litige');
  const retAutres = retHors.filter((t) => !retRenvoyer.includes(t) && !retLitiges.includes(t));

  // (18 déc., rangees-articles) Le compte sur la rangée seulement s'il y en a PLUSIEURS parmi les achats montrables (§7).
  const plusieursComptes = React.useMemo(() => { const k = new Set(); for (const x of [...(P.cours || []), ...(P.finalises || []), ...(P.annules || []), ...(P.retours || [])]) if (x && x.compte) k.add(String(x.compte)); return k.size > 1; }, [P]);
  // (22 déc.) Le logo du site sur chaque rangée dès que DEUX sites (ou plus) sont parmi les achats montrables.
  const plusieursSites = React.useMemo(() => { const k = new Set(); for (const x of [...(P.cours || []), ...(P.finalises || []), ...(P.annules || []), ...(P.retours || [])]) if (x && x.site && SITES_LOGO.has(x.site)) k.add(x.site); return k.size > 1; }, [P]);
  const [afaOuvert, setAfaOuvert] = React.useState(false);   // (22 déc.) le panneau des filtres en tuiles, à l'ordinateur
  const liste = (l, cle, v4 = false) => (l.length ? (enTableau ? (
    <div className="av3-tt" role="table" data-av3-liste={cle} data-av-grille={String(l.length)}>
      <EnteteTableau/>
      {l.slice(0, voir).map((t) => <RangeeTableau key={t.cle} t={t} Photo={Photo} onToucher={toucher(t)} plusieursComptes={plusieursComptes} plusieursSites={plusieursSites}/>)}
    </div>
  ) : (
    <ListeGroupee attrs={{ 'data-av3-liste': cle, 'data-av-grille': String(l.length) }}>
      {l.slice(0, voir).map((t) => <RangeeAchat key={t.cle} t={t} Photo={Photo} onToucher={toucher(t)} v4={v4} fini={vue === 'termines' || vue === 'annules'} plusieursComptes={plusieursComptes} plusieursSites={plusieursSites}/>)}
    </ListeGroupee>
  )) : null);
  const plus = (n) => (n > voir ? <div className="av3-plus"><Pilule onClick={() => setVoir((v) => v + PAR_PAGE)} attrs={{ 'data-av-plus': '' }}>{tr('av.voirPlus', { n: Math.min(PAR_PAGE, n - voir) })}</Pilule></div> : null);
  // Aucun achat du tout : la carte « Aucun achat pour l'instant » au-dessus (Comptabilite.jsx `data-achats-vide="aucun"`, la même
  // condition, `aucunAchat`) le dit déjà — la case ne le redit pas.
  const vide = (cle) => (!mots.length && aucunAchat && P.total === 0 ? null : <p className="av3-vide" data-av-vide="">{mots.length ? tr('av.rienIci') : tr(cle)}</p>);
  const lab = (texte, attrs = {}) => <div className="n-v4-col" {...attrs}><Lab>{texte}</Lab></div>;
  const nb = (n) => Number(n || 0).toLocaleString(localeCourante());

  const libTri = { recent: tr('av.tri.achat'), finalise: tr('av.tri.finalise'), arrive: tr('av.tri.arrive'), ancien: tr('av.tri.ancien'), 'prix-haut': tr('av.tri.prixHaut'), 'prix-bas': tr('av.tri.prixBas') };
  const optionsTri = ['recent', 'finalise', 'arrive', 'ancien', 'prix-haut', 'prix-bas'].map((cle) => ({ cle, libelle: libTri[cle] }));
  // Les nombres des onglets : ceux du partage (la somme = le total) ; « À retirer » et « En route » attendent la lecture des colis.
  const nRetoursLitiges = retoursLitiges && Number.isFinite(retoursLitiges.n) ? retoursLitiges.n : 0;
  const nRetoursCase = O.n.retours - (P.retours || []).filter(dejaLitige).length + nRetoursLitiges;
  const casesN = { retirer: nCours == null ? null : O.n.retirer, route: nCours == null ? null : O.n.route, confirmer: O.n.confirmer, termines: O.n.termines + (O.n.probables || 0), annules: O.n.annules, retours: nRetoursCase };
  const LIB = { retirer: tr('a3.o.retirer'), route: tr('a3.o.route'), confirmer: tr('a3.o.confirmer'), termines: tr('a3.o.termines'), annules: tr('a3.annules'), retours: tr('a3.retoursCourt') };
  const ONGLETS = ongletsMontres({ ...O.n, retours: nRetoursCase }, vue);
  const attrsCase = (cle) => ({ 'data-av-pastille': cle, 'data-v3-achats': cle, 'data-av-n': casesN[cle] == null ? '' : String(casesN[cle]) });

  // (21 déc.) « Nouveau » : le nombre de colis à retirer pas encore vus, publié pour le menu (Achats).
  useNouveautes('retraits', points.flatMap(({ l: lc }) => lc).map((c) => ({ id: (c.x && (c.x.cle || c.x.id)) || c.cle, t: c.x ? dateRangeColis(c.x).ms : null })));
  // ── Le contenu de chaque case (le même au téléphone et à l'ordinateur ; seules les rangées changent de forme) ──
  // (22 déc., Julien : « <la ville> c'est la ville, donc ça doit mettre la ville et le point relais ») L'EN-TÊTE D'UN POINT, la même forme
  // partout : « <Ville> · <Commerce> » (src/colis/enteteRetrait.js). Jamais le nom du réseau (« Point Chronopost » : le logo de la
  // carte le dit) ni un repli ; ce qui n'est pas lu s'écrit « — », et « Pourquoi ? » dit ce qui manque.
  const enteteGroupe = (gp) => {
    const e = enteteDuPoint(gp);
    const lu = gp && gp.p && gp.p.nomRepli && gp.p.nomLu ? gp.p.nomLu : '';
    const pq = e.manque ? <Pourquoi attrs={{ 'data-av-ent-pourquoi': e.manque, className: 'n-pourquoi av3-ent-pourquoi' }}>{tr('r22.pq.' + e.manque)}{lu ? <> {tr('r22.pq.lu', { t: lu })}</> : null}</Pourquoi> : null;
    return { e, pq, texte: texteEntete(gp) };
  };
  const blocPoints = points.map(({ g: gp, l: lc, n, nom }) => { if (!lc.length) return null; const E = enteteGroupe(gp); const attrsEnt = { 'data-av-ent': '', 'data-av-ent-ville': E.e.ville, 'data-av-ent-commerce': E.e.commerce, 'data-av-ent-manque': E.e.manque || undefined }; return (
    <div key={gp.cle} className={'av3-groupe' + (gp.memeAdresse ? ' av3-groupe-meme' : '')} data-av-point={gp.cle} data-av-point-nom={nom} data-av-meme-adresse={gp.memeAdresse || undefined} data-av-sans-codes={lc.some((c) => c && c.compte) ? undefined : ''}>
      {ordi ? <>
        <div className="av3-point" {...attrsEnt}><span className="av3-point-logo" aria-hidden="true">{(gp.transporteurs || []).length === 1 && gp.transporteurs[0].transp ? <LogoTransporteur cle={gp.transporteurs[0].transp} taille={36}/> : <IconeV3 nom="epingle" taille={18}/>}</span><span className="av3-point-nom">{E.texte}</span>{gp.memeAdresse ? <span className="av3-point-meme">{tr('av3.memeAdresse')}</span> : null}{n ? <span className="av3-point-n" data-av-point-n={n}>{tr('av3.cr.arrives', { n })}</span> : null}
          {/* (26 déc., refonte de l'ordinateur) les codes de CE point, en grand : le même comptoir que « Codes » et que la rangée. */}
          {lc.some((c) => c && c.compte) ? <button type="button" className="sb-touche av3-point-codes" data-av-point-codes={gp.cle} aria-label={tr('av3.tete.codes') + ' · ' + nom} onClick={() => ouvrirGuichet(lc.find((c) => c && c.compte))}><IconeV3 nom="scan" taille={15}/><span>{tr('av3.tete.codes')}</span></button> : null}</div>
        {sousPoint(gp, nomTransp) ? <p className="av3-point-sous" data-av-point-sous="">{sousPoint(gp, nomTransp)}</p> : null}
      </> : <div className="n-v4-col av3-ent" {...attrsEnt}><Lab>{[E.texte, gp.memeAdresse ? tr('av3.memeAdresse') : ''].filter(Boolean).join(' · ')}</Lab></div>}
      {E.pq ? <div className="av3-ent-pq">{E.pq}</div> : null}
      <LieuDuPoint gp={gp} ordi={ordi} nomTransp={nomTransp}/>
      {estAgenceChronopost(nom) ? <p className="av3-point-sous av3-point-agence" data-av-point-agence="">{tr('av3.tete.agence')}</p> : null}
      {ordi ? (() => {
        // Deux transporteurs dans le même magasin : deux groupes, chacun son logo et son nombre. Aucun colis n'est regroupé autrement.
        const carte1 = (c) => <RangeeCode key={c.cle} c={c} l={ligneDe(c)} Photo={Photo} nomTransp={nomTransp} onOuvrir={() => ouvrirGuichet(c)} ordi retirer={retirer}/>;
        const parT = (gp.transporteurs || []).map((t) => ({ t: t.transp, l: lc.filter((c) => t.colis.includes(c.x)) })).filter((t) => t.l.length);
        const seuls = lc.filter((c) => !parT.some((t) => t.l.includes(c)));
        return <div className="av3-cartes-hote" data-av3-liste="retirer">
          {parT.map((t) => <React.Fragment key={t.t || '?'}>
            {parT.length > 1 ? <div className="av3-cr-transp" data-av-sous-groupe={t.t || ''}>{t.t ? <LogoTransporteur cle={t.t} taille={24}/> : null}<b>{t.t ? nomTransp(t.t) || t.t : tr('retraits.p.pointRelais')}</b><span>{tr('av3.cr.arrives', { n: t.l.filter((c) => c.compte).length })}</span></div> : null}
            <div className="av3-cartes" role="list">{t.l.map(carte1)}</div>
          </React.Fragment>)}
          {seuls.length ? <div className="av3-cartes" role="list">{seuls.map(carte1)}</div> : null}
        </div>; })() : <ListeGroupee attrs={{ 'data-av3-liste': 'retirer' }}>
        {lc.map((c) => <RangeeCode key={c.cle} c={c} l={ligneDe(c)} Photo={Photo} nomTransp={nomTransp} onOuvrir={() => ouvrirGuichet(c)} ordi={ordi} retirer={retirer}/>)}
      </ListeGroupee>}
    </div>
  ); });
  const ligneVerif = verif.length ? <LigneAlerte icone={<IconeV3 nom="colis"/>} texte={tr('av.aVerifier', { n: verif.length })} lien={verifOuvert ? '' : 'voir'} className="av3-verif"
    onClick={() => setVerifChoix(!verifOuvert)} attrs={{ 'data-av-verif': String(verif.length), 'aria-expanded': verifOuvert ? 'true' : 'false' }}/> : null;
  const ligneRelier = nRelier && g.onRelier ? <LigneAlerte icone={<IconeV3 nom="lien"/>} texte={tr('a3.aRelier', { n: nb(nRelier) })} onClick={g.onRelier} className="av3-relier-ligne" attrs={{ 'data-av-relier-ligne': String(nRelier) }}/> : null;
  const arriveBientot = (t) => { const ar = arriveePrevue({ estimee: t && t.estimee }); return ar.cle === 'lue' && ar.dans <= 1; };
  const bientot = enRoute.filter(arriveBientot), tard = enRoute.filter((t) => !arriveBientot(t));
  const nRetirerVu = (P.retirer || []).length;
  // (10 déc. après-midi, banc onglets-v3 V1) Tant que les colis à retirer ne sont pas lus (`attente`, au plus 15 s), « En cours »
  // montre SON attente en rangées : les colis arrivaient au-dessus de « En route » et le poussaient de 369 px (layout-shift 0,19).
  // (10 déc., bugs iPhone) l'attente SANS `n-v4-col` : son groupe porte déjà la gouttière de 22 — avec la colonne, le squelette
  // était peint à 44 px du bord puis la liste arrivait à 22 (le bloc bougeait au chargement).
  const attenteBloc = <div data-av-attente="" aria-busy="true"><Attente forme="rangees" n={6} vignette={50} titre/></div>;
  const versPoint = (cle) => { try { const el = document.querySelector(`[data-av-point="${String(cle).replace(/["\\]/g, '')}"]`); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (_) { /* rien */ } };
  const contenuRetirer = attente ? attenteBloc : (<>
    {ordi && points.some((p) => p.n > 0 && p.g && !p.g.inconnu) ? <React.Suspense fallback={null}><CarteRetraitsOrdi points={points.filter((p) => p.n > 0 && p.g && !p.g.inconnu).map((p) => ({ cle: p.g.cle, n: p.n, nom: p.nom, p: p.g.p }))} onPoint={versPoint}/></React.Suspense> : null}
    {nRetirerVu ? <TeteRetraits retirer={P.retirer} points={points} ouvrirGuichet={ouvrirGuichet} nb={nb}/> : null}
    {nRetirerVu && !(P.retirer || []).some((c) => c && c.compte) ? lab(tr('a3.aRetirer', { n: nb(nRetirerVu) }), { 'data-av4-groupe': 'retirer' }) : null}
    {blocPoints}
    {/* (19 déc. nuit) les « à vérifier » : LEUR groupe, LEUR nombre (la puce et le héros ne comptent que les vrais colis) */}
    {O.n.aVerifier ? lab(tr('a3.o.aVerifierN', { n: nb(O.n.aVerifier) }), { 'data-av4-groupe': 'a-verifier', 'data-av-a-verifier-n': String(O.n.aVerifier) }) : null}
    {ligneVerif}
    {auPoint.length ? <>{lab(tr('a3.o.auPoint', { n: nb(auPoint.length) }), { 'data-av4-groupe': 'au-point' })}{liste(auPoint, 'au-point', !ordi)}</> : null}
    {!points.some((p) => p.l.length) && !verif.length && !auPoint.length ? vide('a3.o.rienRetirer') : null}
  </>);
  // (20 déc., revue : « En route 16 » sur l'onglet, « En route · 12 » sur la liste) UNE règle, UN nombre : l'onglet compte O.route ;
  // la liste le partage en groupes nommés autrement (« En chemin », « Payés », « Arrivent demain », « Plus tard ») dont la SOMME est
  // le nombre de l'onglet. Une recherche qui en cache le dit : « 3 sur 16 · recherche ».
  const surTotal = (montres, total, cle) => (mots.length && total != null && montres < total ? lab(tr('a3.trouves', { n: nb(montres), t: nb(total) }), { 'data-av-trouves': cle, 'data-av-trouves-n': String(montres), 'data-av-trouves-t': String(total) }) : null);
  const contenuCours = attente ? attenteBloc : (<>
    {surTotal(enRoute.length + payes.length, O.n.route, 'route')}
    {enRoute.length ? (bientot.length ? <>
      {lab(tr('v4h.demain', { n: nb(bientot.length) }), { 'data-av4-groupe': 'demain', 'data-av-groupe-n': String(bientot.length) })}{liste(bientot, 'route', !ordi)}
      {tard.length ? <>{lab(tr('v4h.plusTard', { n: nb(tard.length) }), { 'data-av4-groupe': 'tard', 'data-av-groupe-n': String(tard.length) })}{liste(tard, 'route', !ordi)}</> : null}
    </> : <>{lab(payes.length ? tr('a3.enChemin', { n: nb(enRoute.length) }) : tr('av.p.route') + ' · ' + nb(enRoute.length), { 'data-av4-groupe': 'route', 'data-av-groupe-n': String(enRoute.length) })}{liste(enRoute, 'route', !ordi)}</>) : null}
    {payes.length ? <>{lab(tr('a3.payes', { n: nb(payes.length) }), { 'data-av4-groupe': 'payes', 'data-av-groupe-n': String(payes.length) })}{liste(payes, 'payes', !ordi)}</> : null}
    {plus(Math.max(enRoute.length, payes.length))}
    {!enRoute.length && !payes.length ? vide('a3.o.rienRoute') : null}
    {ligneRelier}
  </>);
  const contenuConfirmer = (<>
    {surTotal(aConfirmer.length, O.n.confirmer, 'confirmer')}
    {aConfirmer.length ? <>{lab(tr('a3.o.confirmerN', { n: nb(aConfirmer.length) }), { 'data-av4-groupe': 'confirmer' })}{liste(aConfirmer, 'confirmer', !ordi)}{plus(aConfirmer.length)}</> : vide('a3.o.rienConfirmer')}
  </>);
  const contenuFinalises = (<>
    {surTotal(finalises.length, O.n.termines, 'termines')}
    {probables.length ? <>{lab(tr('a3.o.probablesN', { n: probables.length }), { 'data-av4-groupe': 'probables', 'data-av-groupe-n': String(probables.length) })}
      <p className="av3-probables-pourquoi" data-av-probables-lu={luProbables ? String(luProbables) : ''}>{luProbables ? tr('a3.o.probablesLu', { date: jourMs(luProbables) }) : tr('a3.o.probablesPasLu')}</p>
      {liste(probables, 'probables', !ordi)}{plus(probables.length)}</> : null}
    {finalises.length ? <>{lab(tr('a3.o.termines') + ' · ' + nb(finalises.length), { 'data-av4-groupe': 'finalises', 'data-av-groupe-n': String(finalises.length) })}{liste(finalises, 'finalises', !ordi)}{plus(finalises.length)}</> : vide('a3.rienFinalise')}
    {ligneRelier}
  </>);
  const bloc = argent && vue === 'annules' ? argent({ ordi, garder: garderBloc, sansNombre: true, caseA: 'annules' }) : null;
  const blocRetours = argent && vue === 'retours' ? argent({ ordi, garder: garderRetours, sansNombre: true, caseA: 'retours' }) : null;
  const contenuAnnules = (<>
    {bloc}
    {horsBloc.length ? <>{lab(bloc ? tr('a3.autresAnnules', { n: nb(horsBloc.length) }) : tr('a3.annules') + ' · ' + nb(horsBloc.length), { 'data-av4-groupe': 'annules' })}{liste(horsBloc, 'annules', !ordi)}{plus(horsBloc.length)}</> : null}
    {!P.n.annules ? vide('a3.rienAnnule') : null}
  </>);
  const groupeRet = (l, cle, lib) => (l.length ? <>{lab(tr(lib, { n: nb(l.length) }), { 'data-av4-groupe': cle })}{liste(l, cle, !ordi)}</> : null);
  const contenuRetours = (<>
    {blocRetours}
    {groupeRet(retRenvoyer, 'renvoyer', 'a3.aRenvoyer')}
    {groupeRet(retLitiges, 'litiges', 'a3.litiges')}
    {groupeRet(retAutres, 'retours-autres', blocRetours || retRenvoyer.length || retLitiges.length ? 'a3.autresRetours' : 'a3.retoursN')}
    {plus(Math.max(retRenvoyer.length, retLitiges.length, retAutres.length))}
    {!P.n.retours && !nRetoursLitiges ? vide('a3.rienRetour') : null}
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
  const GESTE_SOURCE = { vinted: 'av3.sourceVide.vinted', leboncoin: 'achats.site.gesteLbc', vestiaire: 'achats.site.gesteVc', kops: 'av3.sourceVide.kops', vtools: 'av3.sourceVide.vtools' };
  const ligneSourceVide = sourceVide ? <p className="av3-vide" role="status" data-av-source-vide={sourceVide}>{tr('av3.sourceVide.titre', { site: sourceVide === 'kops' ? 'Kops' : sourceVide === 'vtools' ? 'V-Tools' : nomPlateforme(sourceVide) })} {GESTE_SOURCE[sourceVide] ? tr(GESTE_SOURCE[sourceVide]) : ''}</p> : null;
  const contenu = <>{bandeau}{nouveauxLigne}{ligneSourceVide}{ligneSourceVide ? null : contenu0}</>;
  const attrsSection = { 'data-av3': vue, 'data-av': '', 'data-av3-page': vue, 'data-av-cours': nCours == null ? '' : String(nCours), 'data-av-finalises': String(O.n.termines), 'data-av-confirmer': String(O.n.confirmer), 'data-av-route': nCours == null ? '' : String(O.n.route), 'data-av-annules': String(P.n.annules), 'data-av-retours': String(P.n.retours),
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
    const avecColis = points.filter((p) => p.n > 0);
    const pointsCarte = avecColis.length ? (
      <div className="av3-carte av3-points-carte" data-av3-points="">
        <h3 className="av3-carte-titre">{tr('pr.titre')}</h3>
        {avecColis.map(({ g: gp, n, nom }) => (
          <button key={gp.cle} type="button" className="av3-point-ligne" onClick={() => enVue(gp.cle)} aria-label={tr('av3.pointsVoir') + ' · ' + nom} data-av3-point-ligne={gp.cle}>
            <span>{texteEntete(gp)}</span><b>{n}</b>
          </button>
        ))}
      </div>
    ) : null;
    return (
      <section className="av3 av3-ordi" {...attrsSection} data-av-rangees="liste">
        <div className="av3-outils av3-outils-ordi" data-av3-outils="">
          <Compteurs libelle={tr('av3.etapes')} valeur={vue} onChange={choisir} ligne className="av3-compteurs"
            options={ONGLETS.map((cle) => ({ cle, libelle: LIB[cle], n: casesN[cle], attrs: { 'data-av3-tuile': cle, ...attrsCase(cle) } }))}/>
          {recherche}
          {origineTouche}
          <ToucheFiltresAchats ouvert={afaOuvert} onClick={() => setAfaOuvert((o) => !o)}/>
          <PiluleMenu libelle={libTri[tri] || libTri.recent} valeur={tri} options={optionsTri} onChoisir={setTri} className="av3-tri" attrs={{ 'data-av-tri': tri }}/>
        </div>
        {afaOuvert ? <div className="av3-afa-panneau" data-av3-afa=""><FiltresTuilesAchats/></div> : null}
        {enTableau ? <div className="av3-colonnes av3-colonnes-liste"><div className="av3-gauche">{contenu}{rembourses}</div></div> : <div className={'av3-colonnes' + (pointsCarte || rembourses ? '' : ' av3-sans-droite')}>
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
  return <AchatsV3Tel {...{ vue, choisir, casesN, LIB, ONGLETS, attrsCase, attrsSection, contenu, recherche, q, setQ, tri, setTri, optionsTri, rembourses, g, origineTouche }}/>;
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
function LieuDuPoint({ gp, nomTransp = null , ordi = false }) {
  const L = lieuExactDuPoint(gp, { horaires: horairesLusDuPoint(gp), apple: appareilApple() });
  if (gp.inconnu) return L.suivi ? <div className="av3-lieu av3-lieu-inconnu" data-av-lieu-inconnu=""><BoutonSuivi suivi={L.suivi} nomTransp={nomTransp}/></div> : null;
  const src = L.source ? tr('rle.src.' + L.source) : '';
  return (
    <div className="av3-lieu" data-av-lieu="" data-av-lieu-source={L.source || 'aucune'} data-av-lieu-manque={L.manque.join(' ') || undefined}>
      {L.nom ? <p className="av3-lieu-nom" data-av-lieu-nom="">{L.nom}</p> : null}
      {L.rue || L.cpVille ? <p className="av3-lieu-adresse" data-av-lieu-adresse="">{L.rue}{L.rue && L.cpVille ? (ordi ? ', ' : <br/>) : null}{L.cpVille}</p>
        : <p className="av3-lieu-adresse av3-lieu-pas-lu" data-av-lieu-adresse="pas-lu">{tr('r23.adressePasRecue')}</p>}
      {ordi && !L.horaires ? null : <p className={'av3-lieu-horaires' + (L.horaires ? '' : ' av3-lieu-pas-lu')} data-av-lieu-horaires={L.horaires ? '' : 'pas-lu'}>{L.horaires || tr('rle.horairesPasLus')}</p>}
      {src ? <p className="av3-lieu-source" data-av-lieu-src={L.source}>{src}</p> : null}
      {L.ecarts.map((e) => <p key={e.sorte} className="av3-lieu-ecart" data-av-lieu-ecart={e.sorte} data-av-lieu-gagne={e.gagne}>
        {tr('rle.ecart.' + e.sorte, { email: e.sorte === 'limite' ? jourParis(e.email) : e.email, transporteur: e.sorte === 'limite' ? jourParis(e.transporteur) : e.transporteur })} {tr('rle.garde.' + e.gagne)}</p>)}
      {L.itineraire || L.suivi ? <div className="av3-lieu-gestes">
        {L.itineraire ? <a className="sb-touche av3-lieu-itineraire" href={L.itineraire} target="_blank" rel="noopener noreferrer" data-av-itineraire="" data-av-itineraire-sur={L.itineraireSur}>
          <IconeV3 nom="epingle" taille={15}/><span>{tr('rle.itineraire')}</span></a> : null}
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
function AchatsV3Tel({ vue, choisir, casesN, LIB, ONGLETS, attrsCase, attrsSection, contenu, recherche, q, setQ, tri, setTri, optionsTri, rembourses, g, origineTouche = null }) {
  const [filtre, setFiltre] = React.useState(false);
  const [filtresT] = useFiltresAchats();   // (22 déc.) le nombre de filtres en tuiles CHOISIS sur « Filtres » (les défauts ne comptent pas)
  const nAfa = nFiltresActifs(filtresT);
  const plusDActions = () => { try { const b = document.querySelector('[data-ach-plus]'); if (b) b.click(); } catch (_) {} };
  // Le « ⋯ » du haut ouvre la feuille d'Achats ; elle porte Chercher, Trier et la vue Liste (événements ci-dessous).
  React.useEffect(() => {
    const plusF = (e) => { if (e && e.detail && e.detail.tab === 'achats') { e.preventDefault(); plusDActions(); } };
    const chercher = () => setFiltre(true);
    const trierF = () => { const i = optionsTri.findIndex((o) => o.cle === tri); setTri(optionsTri[(i + 1) % optionsTri.length].cle); };
    window.addEventListener('vrm:v4-plus', plusF); window.addEventListener('vrm:av4-chercher', chercher); window.addEventListener('vrm:av4-trier', trierF);
    return () => { window.removeEventListener('vrm:v4-plus', plusF); window.removeEventListener('vrm:av4-chercher', chercher); window.removeEventListener('vrm:av4-trier', trierF); };
  });
  React.useEffect(() => { try { window.__vrmAv4 = { tri, libTri: (optionsTri.find((o) => o.cle === tri) || {}).libelle || '', liste: g.onListe || null }; } catch (_) {} });
  return (
    <section className="av3 av3-tel av3-v4" {...attrsSection}>
      {/* (19 déc. soir) UNE rangée de puces identiques (StatutsChoix, celles de Mes chiffres), plus jamais les tuiles. */}
      <StatutsChoix forme="b" ligneClasse="av3-onglets" attrs={{ 'data-attente-tot': '', 'data-av3-onglets': '' }} libelle={tr('a3.statuts')} valeur={vue} onChange={choisir}
        options={ONGLETS.map((cle) => ({ cle, libelle: LIB[cle], n: casesN[cle] == null ? undefined : casesN[cle], attrs: { 'data-av3-tuile': cle, ...attrsCase(cle) } }))}/>
      {/* (19 déc., refonte — « c'est ça que je veux », la page Mes chiffres) Sous les statuts, la rangée de puces de Mes chiffres
          (`stc-b`, même dessin que ses « Site ▾ · Compte ▾ ») : « Filtres ▾ » ouvre LA feuille d'Achats (comptes, sites, trier,
          affichage) — le seul système de filtres ; « Chercher » ouvre le champ. */}
      <div className="stc stc-b av3-frang" data-av3-frang=""><div className="stc-defile" role="group" aria-label={tr('av3.filtres')}>
        <button type="button" className="stc-puce av3-fpuce sb-touche" aria-haspopup="dialog" aria-pressed={nAfa ? 'true' : undefined} onClick={plusDActions} data-achats-filtres-ouvrir="">
          <IconeV3 nom="filtre" taille={16}/><span className="stc-puce-lib">{tr('av3.filtres')}</span>{nAfa ? <b className="afa-ouvrir-n" data-afa-n={String(nAfa)} aria-label={tr('afa.n', { n: nAfa })}>{nAfa}</b> : null}
          <svg className="av3-fpuce-chevron" width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        <button type="button" className="stc-puce av3-fpuce sb-touche" aria-pressed={filtre || q ? 'true' : 'false'} onClick={() => setFiltre((f) => !f)} data-av3-chercher="">
          <IconeV3 nom="loupe" taille={16}/><span className="stc-puce-lib">{tr('v4.chercher')}</span>
        </button>
        {origineTouche}
      </div></div>
      {filtre || q ? <div className="av3-outils">{recherche}<Pilule rond icone={<IconeV3 nom="retour" taille={16}/>} libelle={tr('commun.fermer')} onClick={() => { setQ(''); setFiltre(false); }} attrs={{ 'data-av3-filtre': '1' }}/></div> : null}
      {contenu}
      {rembourses}
    </section>
  );
}
