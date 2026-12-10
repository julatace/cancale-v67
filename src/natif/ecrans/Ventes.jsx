// ── src/natif/ecrans/Ventes.jsx — VENTES, « VRM natif » (19 nov. 2026, docs/design/NATIF.md §4) ──────────────
// Julien : « la mise en page est catastrophique, revois absolument tout […] quelque chose de drastique ». Le CONTENU de
// Ventes qu'il aimait reste : À envoyer · En route · Toutes avec leurs nombres, les cases cochées d'office, la plaque N°,
// la date limite, la place dans le stock, le prix, le transporteur, « Imprimer N bordereaux », En route avec ses étapes
// prouvées. La mise en page est celle du contrat : <Page> à grand titre, <Segmente>, une liste groupée de <Rangee> de 72,
// le plein collé au-dessus de la barre d'onglets, balayage = imprimer, toucher = la fiche poussée (le volet de détail
// à l'ordinateur, posé par la coque).
// Cet écran ne CALCULE rien : `m` est le modèle assemblé par src/App.jsx (Comptabilite) avec les règles d'avant
// (src/ventes/modeleVentes.js range, scripts/audit-ventes-modele.cjs juge) ; `g` porte les gestes, les fonctions d'avant.
// Aucun style en ligne, aucune classe de mise en page, aucune couleur : des composants de src/natif/.
import React from 'react';
import { tr, localeCourante } from '../../i18n/index.js';
import { AlerteFeuille, ListeGroupee, LigneListe, IconeV3, Tuiles, Tuile } from '../v3.jsx';
import { Page, PagePoussee, ChampRecherche, Groupe, Rangee, Vignette, Plaque, Bouton, BoutonIcone, Segmente, Vide, Attente, Faits, Fait, Feuille, ContexteCoque, poserIcone, iconePosee } from '../index.js';
import { filtrerRangs, rangChoisi, statutRangee } from '../../ventes/modeleVentes.js';
import { TableauTravail } from '../TableauTravail.jsx';
import { useNombresListeVentes } from '../../ventes/nombresListeVentes.js';   // (5 déc.) « Toutes » et « Annulées » : leurs nombres
import { Pourquoi } from '../Actions.jsx';   // (30 nov.) « Pourquoi ? » du bordereau eBay prépayé
import { PhotosPreuve, gestePhotoPreuve } from '../../PhotosPreuve.jsx';   // (9 déc., lot photo-preuve) « Photo du colis »
import { useOrdinateur } from '../Coque.jsx';
import { FermeAuRetourUi } from '../../ui/retour.jsx';
import { Pastille } from '../Pastille.jsx';
import { LogoTransporteur } from '../../PastilleTransporteur.jsx';
import { LogoSite } from '../LogoSite.jsx';   // (20 nov. soir) tout est mélangé : le logo du site de chaque vente
import { celluleAchat, GestesAchat } from './celluleAchat.jsx';
import { morceauxMarqueTaille } from '../../ventes/marqueTaille.js';
import '../ventes-lisibles.css';
import { useARegler } from '../../designV2/useARegler.js';
import { groupesDe, atelierCompleter } from '../../designV2/aRegler.js';   // (21 nov.) vignettes lisibles, titre entier, gestes de l'achat
import { ParPaquets } from '../../composants/ParPaquets.jsx';
import { AchatRangee, LiensVente, relierDans } from './liensVente.jsx';
import BoutonRelie from '../BoutonRelie.jsx';   // (7 déc.) « Relié » : une information de la rangée   // (2 déc.) « Relier un achat » / « Relié » sur la rangée ; l'annonce reliée seule (identité)
import { MetaVente, useAchatRange } from './rangeeVente.jsx';   // (25 nov., ventes-rangee) la rangée compacte
import { texteCommun, PointDit } from '../texteCommun.jsx';   // (7 déc., telephone-moins-texte) la même échéance UNE fois
import { demanderOuEst } from '../../ouEstLaPaire.js';
import { nombreAChercher, allerChercher } from '../../allerChercher.js';   // (4 déc., stock-simple) « Aller chercher N » après « Imprimer »   // (1er déc., lot ou-est-la-paire) « Où est-elle ? » en très grand
import { FiltrePlateformes, useFiltrePlateforme, filtreTableau, phraseFiltre, usePasLus, useFiltreSites, useFiltreComptes, BarreSitesComptes, CachesParFiltre, texteFiltre } from '../FiltrePlateformes.jsx';   // (25 nov.) « Toutes · Vinted · Leboncoin… » de l'onglet
import { TOUTES, nombresPlateformes, optionsPlateformes, choixEffectif, filtrerPlateforme, optionsSites, sitesEffectifs, filtrerSites, optionsComptes, comptesEffectifs, filtrerComptes } from '../../filtrePlateforme.js';
import { DonneesDu } from '../../DonneesDu.jsx';
import { BoutonBlanc, Lab, useGlisseAction, titreTaille, GrandChiffre } from '../v4.jsx';   // (9 déc.) la maquette v4 au téléphone
import { chargerCssArgentV4 } from '../cssArgentV4.js';   // (9 déc.) la feuille v4 à la demande (budget de vitesse)
import { CompteV4 } from '../CompteV4.jsx';   // (9 déc.) un compte = photo ronde + pseudo   // (9 déc., v4 07/08) la fiche d'une vente et la feuille « ⋯ » au téléphone

const joint = (...x) => x.filter(Boolean).join(' · ');
// La photo d'une rangée : la <PhotoVinted> de l'app quand elle est passée (sans référent, relais de l'extension quand l'adresse
// Vinted a expiré — sinon le CDN refuse et la vignette restait un carré vide), sinon l'icône dessinée.
const vignette = (r, Photo, taille = 56) => <Vignette src={r.photo || ''} alt="" taille={taille} image={r.photo && Photo ? <Photo src={r.photo} alt="" loading="lazy" decoding="async"/> : null}/>;
// (21 nov., Julien : « les icônes devant […] beaucoup trop petit, il n'y a même pas le nom de la paire en entier avec la taille »)
// « Marque · T42 » sous le titre : la marque LUE (ou écrite dans le titre, pour l'affichage seulement — jamais une identité) et la taille.
// « rien en double » : ce que le titre dit déjà (la marque, la taille) ne se répète pas (src/ventes/marqueTaille.js).
const marqueTailleM = (r) => morceauxMarqueTaille(r, (t) => tr('vv.taille', { t }));
const marqueTaille = (r) => joint(...marqueTailleM(r));

// La date limite en mots : LUE ⇒ « avant le 22 nov. · dans 3 j » ; ESTIMÉE ⇒ « vers le 22 nov. » (jamais « en retard », §5).
// (5 déc., D1) Une vente sans N° : « Attente Vinted » pour une vente VINTED seulement (son N° viendra de la lecture de Vinted) ;
// une vente Leboncoin, Vestiaire ou eBay sans N° le dit sans nommer un autre site (« Sans N° »).
const attenteNum = (r) => (r && r.site && r.site !== 'vinted'
  ? <span key="attente-num" className="n-vr-attente" data-vl-sans-num={r.site}>{tr('vl.sansNumSite')}</span>
  : <span key="attente-vinted" className="n-vr-attente" data-vl-attente-vinted="">{tr('vl.attenteVinted')}</span>);

// La même rangée à envoyer, sans N° : le geste, en gras ; les attributs de l'état (Vinted ou autre site) restent.
const numAPoser = (r) => <span key="num-a-poser" className="n-vr-attente n-vt-limite" data-vt-ambre="1" data-vn-num-a-poser={r.site || 'vinted'}
  {...(r.site && r.site !== 'vinted' ? { 'data-vl-sans-num': r.site } : { 'data-vl-attente-vinted': '' })}>{tr('vn.numAPoser')}</span>;

function texteEcheance(e) {
  if (!e) return '';
  if (e.code !== 'date') return e.texte;
  if (e.sorte === 'estimee') return tr('v2v.versLe', { date: e.texte });
  return joint(tr('vv.ech.avantLe', { date: e.texte }), e.dans ? tr('vv.ech.dans', { n: e.dans }) : '');
}
const textePlace = (p) => (p ? tr('vv.ou.court', { meuble: p.nom || tr('vv.ou.meuble'), r: p.rangee, c: p.colonne }) : '');
const texteBordereau = (b) => (b === 'imprime' ? tr('vv.bord.imprime') : b === 'attente' ? tr('v2v.sansBordereau') : '');

// (20 nov., Julien sur sa capture de Ventes à l'ordinateur : « fais comme Vintex et comme l'extension avec les transporteurs »)
// LE TRANSPORTEUR d'une rangée : son LOGO (src/transporteursVisuels.js, le même que le panneau « Commandes » de l'extension)
// et son nom ; pas su ⇒ rien (le tableau écrit « — »), jamais une marque devinée.
const logoTr = (r, taille = 24) => (r && r.transporteurCle ? <LogoTransporteur cle={r.transporteurCle} taille={taille}/> : null);
// L'ÉTIQUETTE d'état (« À expédier » ambre ; « En route », « Livrée », « Terminée » neutres) — `statutRangee`, aucune règle neuve.
// (4 déc.) LES MOTS DE LA RÈGLE (`commande.statut.*`, api/_lib/statut-commande.js) : les mêmes que la ligne « Toutes » et que le
// panneau de l'extension (avant : « À expédier » ici, « À envoyer » sur l'onglet et dans le panneau — audit-statut-commandes X4).
const MOT_STATUT = { envoyer: 'commande.statut.a_expedier', verifier: 'commande.statut.a_verifier', route: 'commande.statut.en_route', livree: 'commande.statut.livree', terminee: 'commande.statut.finalisee' };
const motStatut = (r) => tr(MOT_STATUT[statutRangee(r)] || 'tableau.vente.route');
// (20 nov., « corrige le défaut visuel ») Un colis SANS bordereau n'a pas de rond (rien ne se coche) : sa raison est dite à la
// dans la méta (« N° 40 · sans bordereau · vers le 23 nov. », qui passe à la ligne plutôt que d'être coupée).
const sansBordereau = (r) => r.bordereau === 'attente' && !(r.coche && r.coche.possible);
// La date limite COURTE de la rangée (« avant le 25 nov. », « vers le 23 nov. ») : le « dans N j » reste dans la fiche.
const echeanceCourte = (e) => (!e ? '' : e.code !== 'date' ? e.texte : e.sorte === 'estimee' ? tr('v2v.versLe', { date: e.texte }) : tr('vv.ech.avantLe', { date: e.texte }));

// (25 nov., lot ventes-rangee — Julien : « c'est atroce […] la mise en page est catastrophique ») La rangée COMPACTE d'une vente
// au téléphone (src/natif/ecrans/rangeeVente.jsx) : photo de 56, le titre sur deux lignes au plus et le PRIX aligné à droite, puis UNE
// ligne « site · N° · taille · état · transporteur » ; ~84–100 px au lieu de ~260. Plus de pied « Relier · + prix » sur chaque rangée :
// l'achat se fait au balayage (seulement quand il manque), dans la fiche et dans le tableau de l'ordinateur.
// (9 déc., maquette v4 06) « Modèle · taille » : la taille LUE (r.taille) sortie du titre (« … taille 40 ») et posée après « · ».
// Sans taille lue, le titre tel quel (rien de deviné).
const titreV4 = (r) => titreTaille(r && r.titre, r && r.taille);   // (9 déc.) « Modèle · taille », la pièce partagée (src/natif/v4.jsx)
const tailleSeule = (r) => morceauxMarqueTaille({ titre: r.titre, taille: r.taille }, (t) => tr('vv.taille', { t }))[0] || '';
const transporteurDe = (r) => (r && r.transporteurCle ? { cle: r.transporteurCle, nom: r.transporteur || '', logo: logoTr(r, 18) } : null);
const prixRangee = (r) => (r.prix ? <span className="n-vr-prix" data-vt-prix="">{r.prix}</span> : null);

// (28 nov., boutons-donnees — capture de Julien : « À confirmer : Vinted pas relu » sous CHAQUE ligne) LA NOTE UNE FOIS : les ventes
// dont la liste Vinted de LEUR compte a plus de 24 h (règle `fraicheurVentesColis`, inchangée), regroupées par compte, l'âge de la
// plus vieille lecture, et le geste. Rien n'est retiré de « à envoyer » : la note dit seulement que la liste n'est pas sûre.
function noteAConfirmer(rangs) {
  const parCompte = new Map(); let n = 0;
  for (const r of rangs || []) { const a = r && r.aConfirmer; if (!a) continue; n++; const c = (a && a.compte) || ''; const h = a && Number.isFinite(a.heures) ? a.heures : null;
    const v = parCompte.get(c); parCompte.set(c, v === undefined ? h : (v == null || h == null ? null : Math.max(v, h))); }
  if (!n) return null;
  const comptes = [...parCompte.keys()].filter(Boolean);
  const hs = [...parCompte.values()]; const jamais = hs.some((h) => h == null); const h = jamais ? null : Math.max(...hs);
  const depuis = h == null ? '' : h >= 48 ? tr('bd.ac.jours', { n: Math.floor(h / 24) }) : tr('bd.ac.heures', { n: h });
  const qui = comptes.length === 1 ? comptes[0] : comptes.length ? tr('bd.ac.comptes', { n: comptes.length, noms: comptes.slice(0, 3).join(', ') + (comptes.length > 3 ? '…' : '') }) : '';
  return { n, comptes, heures: h, titre: tr('bd.ac.titre', { n }), texte: h == null ? tr('bd.ac.texteJamais', { qui: qui || 'Vinted' }) : qui ? tr('bd.ac.texte', { qui, depuis }) : tr('bd.ac.texteSans', { depuis }), geste: h == null ? '' : tr('bd.ac.geste', { n: comptes.length || 1 }) };
}
function NoteAConfirmer({ rangs }) {
  const x = noteAConfirmer(rangs);
  if (!x) return null;
  // (8 déc., Julien : « l'écriture tu peux la mettre en pop up mais là ça gâche la vue ») UNE ligne courte ; l'explication et le
  // geste, mot pour mot, dans la feuille qu'elle ouvre.
  return <AlerteFeuille texte={tr('v3.alerte.aConfirmer', { n: x.n })} titre={x.titre}
    attrs={{ 'data-vn-note-a-confirmer': String(x.n), 'data-vn-note-comptes': x.comptes.join('|') }}
    pied={x.heures == null && !x.geste ? null : <Bouton variante="plein" onClick={() => { try { window.open('https://www.vinted.fr/my_orders/sold', '_blank', 'noopener'); } catch (_) {} }}>{tr('v3.alerte.ouvrirVentes')}</Bouton>}>
    <p data-vn-note-texte="">{x.texte}</p>{x.geste ? <p>{x.geste}</p> : null}</AlerteFeuille>;
}

// (2 déc.) Le pied d'une rangée : « Relier un achat » ou « ✓ Relié », puis le champ ouvert au balayage ; rien ⇒ aucun pied.
// (7 déc., capture iPhone de Julien : un gros « ✓ Relié · 21,39 € » centré sous chaque carte, qui ne glissait pas avec elle)
// RELIÉ est une INFORMATION de la rangée (`relieMorceau`, dans sa ligne d'état), jamais un bouton sous la carte : la rangée
// entière se touche (§7) et sa fiche garde « Relié » (l'achat, « Délier » confirmé). Le pied ne porte plus que le GESTE à faire
// (« Relier un achat ») et le champ ouvert au balayage.
// (7 déc., telephone-moins-texte) `court` : au téléphone, « Relier un achat » répété sur chaque rangée devient son icône seule
// (le nom entier reste pour le lecteur d'écran et au survol) ; le geste ne change pas.
const piedAchat = (r, achat, Icon, court = false) => ((r.achat && r.achat.relie !== true && r.achat.ouvrir) || achat.pied ? <AchatRangee a={r.achat && r.achat.relie === true ? null : r.achat} titre={r.titre} Icon={Icon} pied={achat.pied} court={court}/> : null);
const relieMorceau = (r) => (r.achat && r.achat.relie === true ? <BoutonRelie key="relie" className="n-vr-relie" titre={r.achat.titre || r.titre} detail={r.achat.prix || ''} attrs={{ 'data-vt-relier': 'relie-info' }}/> : '');

// (7 déc., telephone-moins-texte — Julien : « pour le téléphone trop de texte ») « à vérifier » sur CHAQUE rangée : l'échéance qui
// n'est pas une date (estimation dépassée, retard…) et que toutes les rangées concernées partagent est écrite UNE fois en tête de
// la liste (dans la ligne d'en-tête du groupe) ; la rangée garde un point (le lecteur d'écran et le survol disent le mot). Une date reste écrite.
const echeanceMot = (r) => (r && r.echeance && r.echeance.code !== 'date' ? echeanceCourte(r.echeance) : '');
const limiteCommune = (rangs) => texteCommun((rangs || []).filter((r) => echeanceMot(r)), echeanceMot);
// (8 déc., ventes-moins-texte — Julien : « le moins de phrases possible », « du coup que des boutons sinon ») `texteCommun` ne
// factorisait que si TOUTES les rangées à échéance-mot disaient la même chose : une seule « demain » parmi 27 « à vérifier »
// et le mot revenait 27 fois. L'ESTIMATION DÉPASSÉE (code `estimee-depassee` : aucune date lue, vente + 7 j passée — §5, jamais
// « en retard ») se dit désormais par un POINT sur sa rangée dès que deux rangées la portent ; son sens est écrit UNE fois dans
// l'en-tête de la liste (« ● 27 à vérifier ») et sous « Pourquoi ? ». « demain », « avant le … », « vers le … » restent écrits.
// La même règle que le tableau de l'ordinateur (`aVerifierPartout`, plus bas).
const estAVerifier = (r) => !!(r && r.echeance && r.echeance.code === 'estimee-depassee');

// (8 déc., ventes-moins-texte — Julien : « du coup que des boutons sinon ») UN RACCOURCI au-dessus de la liste du téléphone : une
// icône, un mot court, son nombre. « À régler et retours » (54 px + sa marge) et « À faire · N sans bordereau » (44 px + marge),
// empilés, poussaient la 1re vente à 437 px (banc natif-ventes H ≤ 340) : ils tiennent maintenant sur UNE ligne de boutons,
// avec « ⋯ » au bout. Les gestes et leurs repères (`data-vn-acces-ouvrir`, `data-vn-sans-filtre`, `aria-pressed`) ne changent pas.
function Raccourci({ icone, titre, n = null, ton = '', onClick, attrs = null, attrsCadre = null }) {
  return <span className="n-vn-raccourci" {...(attrsCadre || {})}>
    <Bouton variante="teinte" ton={ton} icone={icone} onClick={onClick} attrs={attrs}>{titre}{n != null ? <span className="n-vn-raccourci-n">{n}</span> : null}</Bouton>
  </span>;
}

function RangeeColis({ r, g, Icon, Photo, choisie, onOuvrir, communEch = '', pointAVerifier = false, sansDit = false }) {
  const ech = echeanceCourte(r.echeance);
  const echPoint = (!!communEch && echeanceMot(r) === communEch) || (pointAVerifier && estAVerifier(r));
  const achat = useAchatRange(r.achat, r.titre, Icon);
  const actions = [
    ...achat.actions,
    r.gestes.depose ? { cle: 'depose', libelle: tr('vn.b.depose'), ton: 'neutre', icone: <Icon name="check" size={20}/>, onClick: r.gestes.depose } : null,
    r.gestes.imprimer ? { cle: 'imprimer', libelle: tr('vn.b.imprimer'), icone: <Icon name="printer" size={20}/>, onClick: () => r.gestes.imprimer(), franc: true } : null,
    // (4 déc., F3 bordereau-ebay) Le bordereau eBay DÉJÀ PAYÉ, récupéré par l'extension (jamais acheté, §2.8).
    // (9 déc., lot photo-preuve) FACULTATIF, un toucher : l'appareil photo, la photo rangée avec CETTE vente (par identité).
    r.preuve ? { cle: 'photo-colis', libelle: tr('ppc.titre'), ton: 'neutre', icone: <Icon name="camera" size={20}/>, onClick: () => gestePhotoPreuve(r.preuve) } : null,
    r.gestes.recupererEbay ? { cle: 'recuperer-ebay', libelle: tr('eb9.bouton'), icone: <Icon name="printer" size={20}/>, onClick: (ev) => r.gestes.recupererEbay(ev), franc: true } : null,
    // (1er déc., lot ou-est-la-paire) Balayer ⇒ « Où est-elle ? » : le N° (trouvé par identité) et sa place, en très grand.
    r.num ? { cle: 'ou-est', libelle: tr('oe.bouton'), ton: 'neutre', icone: <Icon name="pin" size={20}/>, onClick: () => demanderOuEst(r.num, { titre: r.titre, photo: r.photo || '' }) } : null,
  ].filter(Boolean);
  // « À expédier » est l'onglet lui-même : la rangée ne le répète pas ; elle dit ce qui RESTE à savoir (N° à poser, sans bordereau,
  // la date limite) — chaque morceau entier.
  // (28 nov., boutons-donnees) « À confirmer : Vinted pas relu » n'est plus écrit sur CHAQUE rangée : une note en tête de la liste
  // le dit une fois, par compte, avec le geste (`NoteAConfirmer`) ; la rangée garde `data-vn-a-confirmer`.
  const morceauxEnv = [
    // (2 déc.) Pas de N° parce que Vinted n'a pas encore donné l'identité de l'annonce : « Attente Vinted » (jamais deviné par le titre).
    // (7 déc., capture de Julien : deux cartes sans plaque, « Attente Vinted ») Une vente À ENVOYER sans N° est le seul risque
    // d'envoyer la mauvaise paire (§5) : la rangée dit le GESTE (« N° à poser », en gras) ; la fiche dit pourquoi et l'offre
    // (« Choisir la vente de ce bordereau » ou « Poser le N° »). Jamais un N° deviné.
    // (7 déc.) « sans bordereau » : la ligne « À faire · N sans bordereau » le dit en tête (`sansDit`) et la rangée n'a pas de case ;
    // le mot reste pour le lecteur d'écran seulement.
    !r.num && r.numAttendu ? numAPoser(r) : '', sansBordereau(r) ? (sansDit ? <span key="sans" className="n-lu-seul" data-vt-sans-dit="">{tr('vt.sansBordMeta')}</span> : tr('vt.sansBordMeta')) : '',
    ech ? (echPoint ? <PointDit key="limite" texte={ech} ambre={!!(r.echeance && r.echeance.ambre)} attrs={{ 'data-vt-limite-rangee': '', 'data-vt-limite-point': '', 'data-vt-ambre': r.echeance && r.echeance.ambre ? '1' : undefined }}/>
      : <span key="limite" className="n-vt-limite" data-vt-limite-rangee="" data-vt-ambre={r.echeance && r.echeance.ambre ? '1' : undefined}>{ech}</span>) : '', relieMorceau(r)];
  return (
    <Rangee
      vignette={vignette(r, Photo, 56)}
      titre={r.titre} lignes={2} valeur={prixRangee(r)} valeurForte
      plaque={<MetaVente site={r.site} logo={r.site ? <LogoSite site={r.site} taille={16}/> : null} num={r.num} numDouble={r.numDouble} enAttente={r.numPasSu} taille={tailleSeule(r)} morceaux={morceauxEnv} transporteur={transporteurDe(r)}/>}
      // (2 déc., lot ventes-relier-achat — Julien : « On ne doit pas avoir le bouton Relier à l'annonce : c'est plutôt RELIER UN ACHAT »)
      // Le geste de la rangée : « Relier un achat » (ouvre « Relier achats et ventes » sur CETTE vente), « ✓ Relié » en vert une fois
      // relié (le toucher montre l'achat, « Délier » confirmé). Plus de « Relier à l'annonce » ni de « Délier » isolé sous la rangée.
      pied={piedAchat(r, achat, Icon, true)}
      selection={{ cochee: r.coche.on, indisponible: !r.coche.possible, attente: !!r.coche.attente, libelle: tr(r.coche.possible ? 'vv.coche.label' : 'vv.coche.sansBordereau', { titre: r.titre }),
        onChange: () => g.basculer(r.coche.cle), attrs: { 'data-vn-coche': r.cle } }}
      className={(sansBordereau(r) ? 'n-vt-rang n-vr n-vt-sans-case' : 'n-vt-rang n-vr') + (relierDans(r.achat, achat) ? ' n-vr-relier-dans' : '')}
      selectionnee={choisie} fin={null} onClick={() => onOuvrir(r.cle)} actions={actions.length ? actions : null}
      attrs={{ 'data-vn-rang': r.cle, 'data-vn-bordereau': r.bordereau || '', 'data-vn-limite': r.echeance ? r.echeance.sorte : '', 'data-vn-limite-code': r.echeance ? r.echeance.code : '',
        'data-vn-num': r.num, 'data-vn-a-confirmer': r.aConfirmer ? '1' : undefined, 'data-vn-place': r.place ? `${r.place.nom || ''}|${r.place.rangee}|${r.place.colonne}` : '', 'data-vn-coche-on': r.coche.on ? '1' : '0', 'data-vn-prix': r.prix,
        'data-vr-achat': r.achat ? (achat.libre ? 'libre' : 'connu') : '' }}
    />
  );
}

// (8 déc., v3 validée — Julien : « tu appliques exactement ce que j'ai validé ») UNE RANGÉE DE VENTE AU TÉLÉPHONE, le dessin v3 :
// photo 48, le titre sur UNE ligne, dessous la plaque du N° (ou « N° à poser », le geste) puis l'échéance · le transporteur, le prix
// à droite. La rangée entière se touche : sa fiche (PagePoussee) porte les gestes (imprimer, relier un achat, où est-elle…), la case
// du lot vit dans « ⋯ › Choisir » (le bouton « Imprimer N bordereaux » dit le lot). Les repères `data-vn-*` sont ceux d'avant.
function RangeeV3Vente({ r, Photo, onOuvrir, route = false }) {
  const ech = route ? (r.etat && r.etat.texte) || motStatut(r) : echeanceCourte(r.echeance);
  const tC = r.transporteur || '';
  const num = r.num ? <span className="n-v3-n" data-vn-plaque="">{r.num}</span>
    : !route && r.numAttendu ? <b className="n-v3-a-poser" data-vn-num-a-poser={r.site || 'vinted'}
      {...(r.site && r.site !== 'vinted' ? { 'data-vl-sans-num': r.site } : { 'data-vl-attente-vinted': '' })}>{tr('vn.numAPoser')}</b> : null;
  // (9 déc., validé par Julien) « À envoyer » : glisser à gauche ⇒ « Imprimer » le bordereau de CETTE vente (le geste de sa fiche).
  const impr = !route && r.gestes && typeof r.gestes.imprimer === 'function' ? r.gestes.imprimer : null;
  const G = useGlisseAction(impr ? { icone: <IconeV3 nom="imprimer"/>, libelle: tr('v4.glisse.imprimer'), attrs: { 'data-vn-glisse': r.cle },
    faire: (el) => impr({ currentTarget: el, target: el, preventDefault() {}, stopPropagation() {} }) } : null);
  return (
    <LigneListe image={vignette(r, Photo, 50)} titre={titreV4(r)} valeur={r.prix || null} onClick={() => onOuvrir(r.cle)}
      // (8 déc., cases-fixes-2 repris pour la v3) N° PAS SU (les N° du nuage pas encore lus) : la deuxième ligne attend, invisible, à sa
      // place — « N° à poser » puis la plaque arrivaient l'un après l'autre et poussaient l'échéance sous le doigt.
      sous={<span className="n-v3-sous-bloc" data-vr-attente={r.numPasSu ? '' : undefined} style={r.numPasSu ? { visibility: 'hidden', display: 'contents' } : { display: 'contents' }}>{num}<span className="n-v3-sous-texte" data-vn-transporteur={tC || undefined} data-vn-sans-bord={sansBordereau(r) ? '1' : undefined}>{ech}</span></span>}
      className="n-vt-rang"
      attrs={route ? { 'data-vn-route': r.cle, 'data-vn-num': r.num, 'data-vt-statut': statutRangee(r) }
        : { 'data-vn-rang': r.cle, 'data-vn-bordereau': r.bordereau || '', 'data-vn-limite': r.echeance ? r.echeance.sorte : '', 'data-vn-limite-code': r.echeance ? r.echeance.code : '',
          'data-vn-num': r.num, 'data-vn-a-confirmer': r.aConfirmer ? '1' : undefined, 'data-vn-coche-on': r.coche && r.coche.on ? '1' : '0', 'data-vn-prix': r.prix, ...G.attrs }}>{G.panneau}</LigneListe>
  );
}

function RangeeRoute({ r, Icon, Photo, choisie, onOuvrir }) {
  const achat = useAchatRange(r.achat, r.titre, Icon);
  const etapes = r.etapes || [];
  const ici = etapes.findIndex((e) => e.ici);
  // UN état : le mot de l'étiquette (`statutRangee` : En route · Livrée · Terminée) et sa mini-frise ; « étape n sur m » pour le lecteur.
  const etat = { cle: statutRangee(r), mot: motStatut(r), etiquette: <Pastille ton="neutre">{motStatut(r)}</Pastille>, etapes, aria: ici < 0 ? '' : tr('vn.etape', { n: ici + 1, m: etapes.length, mot: motStatut(r) }) };
  const actions = [
    ...achat.actions,
    r.lienSuivi ? { cle: 'suivre', libelle: tr('vn.b.suivre'), icone: <Icon name="truck" size={20}/>, onClick: () => { try { window.open(r.lienSuivi, '_blank', 'noopener'); } catch (_) {} }, franc: true } : null,
  ].filter(Boolean);
  return (
    <Rangee
      vignette={vignette(r, Photo, 56)}
      titre={r.titre} lignes={2} valeur={prixRangee(r)} valeurForte
      plaque={<MetaVente site={r.site} logo={r.site ? <LogoSite site={r.site} taille={16}/> : null} num={r.num} taille={tailleSeule(r)} etat={etat} morceaux={[relieMorceau(r)]} transporteur={transporteurDe(r)}/>}
      ton={r.etat.ambre ? 'ambre' : 'neutre'}
      pied={piedAchat(r, achat, Icon, true)}
      // (8 déc.) Avec « Relier un achat » : l'icône prend la place du chevron (sa colonne, réservée), la ligne d'état garde toute sa largeur.
      selectionnee={choisie} fin={relierDans(r.achat, achat) ? <span className="n-vr-relier-place" aria-hidden="true"/> : 'chevron'} onClick={() => onOuvrir(r.cle)} actions={actions.length ? actions : null}
      className={'n-vt-rang n-vr' + (relierDans(r.achat, achat) ? ' n-vr-relier-dans n-vr-relier-fin' : '')} attrs={{ 'data-vn-route': r.cle, 'data-vn-num': r.num, 'data-vn-etape': String(etapes.filter((e) => e.fait).length), 'data-vt-statut': etat.cle,
        'data-vr-achat': r.achat ? (achat.libre ? 'libre' : 'connu') : '' }}
    />
  );
}

// LE DÉTAIL D'UNE VENTE (la fiche poussée ; à l'ordinateur, le volet de détail) : les faits, les étapes prouvées, les gestes en rangées.
function DetailVente({ r, g, Icon, Logo, Photo, Generer }) {
  if (!r) return null;
  const d = r.detail || {};
  const route = Array.isArray(r.etapes);
  const G = r.gestes || {};
  const etapes = route ? r.etapes.map((e) => ({ cle: e.cle, fait: e.fait, ici: e.ici, libelle: tr('vv.route.' + e.cle), valeur: '' }))
    // (20 nov., décision « 4 oui ») L'étape du dépôt se dit « Déposé » (un FAIT, coché quand le suivi le constate), jamais
    // « À déposer · à faire » : aucun geste de dépôt n'est demandé.
    : (d.etapes || []).map((e) => ({ cle: e.cle, fait: e.fait, ici: e.ici, geste: false, libelle: tr(e.cle === 'adeposer' ? 'vv.route.depose' : 'vv.fiche.' + e.cle),
      valeur: e.cle === 'vendue' ? d.quand : e.cle === 'bordereau' ? d.bordereau : e.cle === 'adeposer' ? texteEcheance(r.echeance) : e.cle === 'versement' && d.versement === 'vinted' ? tr('vv.fiche.versementVinted') : '' }));
  return (
    <>
      <Groupe>
        <Rangee vignette={vignette(r, Photo)} titre={r.titre} lignes={2} plaque={r.num ? <Plaque numero={r.num} doublon={r.numDouble}/> : null}
          sousTitre={joint(r.taille ? tr('vv.taille', { t: r.taille }) : '', r.compte, r.site !== 'vinted' && Logo ? Logo.nom(r.site) : '')} attrs={{ 'data-vn-detail-tete': r.cle }}/>
        <Faits colonnes={2}>
          <Fait libelle={tr('vv.fiche.vendu')} valeur={(route ? r.prix : d.vendu) || null}/>
          <Fait libelle={tr('vv.fiche.pourToi')} valeur={(route ? (r.pourToi ? r.prix : '') : d.pourToi) || null} detail={!route && d.sansFrais ? tr('vv.fiche.sansFrais') : ''}/>
          {!route ? <Fait libelle={tr('vv.col.limite')} valeur={texteEcheance(r.echeance) || null} ton={r.echeance && r.echeance.ambre ? 'ambre' : 'neutre'} detail={r.echeance && r.echeance.sorte === 'estimee' ? tr('vv.ech.estimee') : ''}/> : null}
          {!route ? <Fait libelle={tr('vv.col.ou')} valeur={textePlace(r.place) || null}/> : null}
          <Fait libelle={tr('vv.col.transport')} valeur={r.transporteur || null} detail={route ? (r.envoi ? '' : r.suivi) : texteBordereau(r.bordereau)}/>   {/* (24 nov.) la piste dit le n° (un nombre une fois, §7) */}
          <Fait libelle={tr('vn.f.acheteur')} valeur={r.acheteur || null}/>
          {/* (28 nov., ebay-livraison) Le port PAYÉ PAR L'ACHETEUR à eBay, pour info : ni recette ni charge (§2.8). */}
          {d.portAcheteur ? <Fait libelle={tr('ebayLiv.port')} valeur={d.portAcheteur} detail={tr('ebayLiv.portInfo')}/> : null}
        </Faits>
      </Groupe>
      {/* (2 déc., lot ventes-relier-achat) Les DEUX liens de la vente : l'annonce (automatique, par identité) et l'achat (SON geste). */}
      <LiensVente r={r} Icon={Icon}/>
      {/* (7 déc.) À envoyer sans N° : pourquoi, et le geste (les rangées « Choisir la vente de ce bordereau » / « Poser le N° » plus bas). */}
      {!route && !r.num && r.numAttendu ? <Groupe nu attrs={{ 'data-vn-pourquoi-num': r.cle }}><Pourquoi>{tr('vn.numAPoserPourquoi')}</Pourquoi></Groupe> : null}
      {(r.notes || []).length ? <Groupe>{r.notes.map((n) => <Rangee key={n.cle} titre={n.texte} lignes={2} ton="neutre" attrs={{ 'data-vn-note': n.cle }}/>)}</Groupe> : null}
      {/* (24 nov., lot suivi-ventes) Un colis vendu PARTI : la piste de l'envoi (dessinée par l'app, `g.parcours`) remplace les étapes. */}
      {r.envoi && g && g.parcours ? <Groupe nu attrs={{ 'data-vn-parcours': r.cle }}>{g.parcours(r)}</Groupe>
      : etapes.length ? <Groupe titre={tr('vv.route.etapes')} attrs={{ 'data-vn-etapes': r.cle }}>
        {/* (1er déc., capture de Julien : « Bordereau … » coupé) Une valeur longue (« Mondial Relay · 15350486 ») passe SOUS le
            libellé : le libellé n'est jamais coupé. */}
        {etapes.map((e) => <Rangee key={e.cle} titre={e.libelle} valeur={e.valeur && String(e.valeur).length <= 14 ? e.valeur : null} lignes={2} fin={e.fait ? 'coche' : null}
          sousTitre={joint(e.valeur && String(e.valeur).length > 14 ? e.valeur : '', !e.fait && e.geste ? tr('vn.aFaire') : '')} ton="neutre"
          attrs={{ 'data-etape': e.cle, 'data-fait': e.fait ? '1' : '0', 'data-etape-valeur-dessous': e.valeur && String(e.valeur).length > 14 ? '1' : undefined }}/>)}
      </Groupe> : null}
      {/* (30 nov., lot facture-acheteur-pro-bouton — Julien : « J'ai toujours pas le bouton pour les comptes pro ») La facture
          d'une vente d'un compte Pro, ICI aussi (« À envoyer », « En route ») : la cellule de l'app (`g.facture`, rien sinon). */}
      {g && g.facture ? <div className="vrm-vn-facture" data-vn-facture={r.cle}>{g.facture(r)}</div> : null}
      <Groupe attrs={{ 'data-vn-gestes': r.cle }}>
        {/* (1er déc., lot ou-est-la-paire) UN toucher : le N° et sa place (meuble, rangée, case) en très grand — « Pas rangée » sinon. */}
        {!route && r.num ? <Rangee icone={<Icon name="pin" size={22}/>} titre={tr('oe.bouton')} fin="chevron"
          onClick={() => demanderOuEst(r.num, { titre: r.titre, photo: r.photo || '' })} attrs={{ 'data-vn-geste': 'ou-est', 'data-oe-ouvrir': 'fiche' }}/> : null}
        {/* (25 nov., ventes-rangee) Le prix d'achat qui manque : le champ, ici (il n'est plus posé sur chaque rangée de la liste). */}
        {r.achat && r.achat.saisir && !r.achat.relie && !r.achat.prix ? <Rangee icone={<Icon name="tag" size={22}/>} titre={tr('vt.prixAchatChamp')}
          fin={<GestesAchat a={{ ...r.achat, ouvrir: null, titre: r.achat.titre || r.titre }} Icon={Icon} court/>} attrs={{ 'data-vn-geste': 'prix-achat' }}/> : null}
        {G.imprimer ? <Rangee icone={<Icon name="printer" size={22}/>} titre={tr(G.facture ? 'vn.g.imprimerFacture' : 'vn.g.imprimer')} onClick={(ev) => G.imprimer(ev)} attrs={{ 'data-vn-geste': 'imprimer' }}/> : null}
        {G.recupererEbay ? <Rangee icone={<Icon name="printer" size={22}/>} titre={tr('eb9.bouton')} onClick={(ev) => G.recupererEbay(ev)} attrs={{ 'data-vn-geste': 'recuperer-ebay' }}/> : null}
        {G.lien ? <Rangee icone={<Icon name="printer" size={22}/>} titre={tr('vn.g.lien.' + G.lien.sorte)} href={G.lien.url} fin="chevron" attrs={{ 'data-vn-geste': 'lien' }}/> : null}
        {G.commandeEbay ? <Rangee icone={<Icon name="doc" size={22}/>} titre={tr('ebayLiv.commande')} href={G.commandeEbay} fin="chevron" attrs={{ 'data-vn-geste': 'commande-ebay' }}/> : null}
        {G.depose ? <Rangee icone={<Icon name="check" size={22}/>} titre={tr(r.depose ? 'vv.volet.pasDepose' : 'vn.g.depose')} onClick={G.depose} attrs={{ 'data-vn-geste': 'depose' }}/> : null}
        {G.pasDepose ? <Rangee icone={<Icon name="undo" size={22}/>} titre={tr('vv.volet.pasDepose')} onClick={G.pasDepose} attrs={{ 'data-vn-geste': 'pas-depose' }}/> : null}
        {r.lienSuivi || G.suivre ? <Rangee icone={<Icon name="truck" size={22}/>} titre={tr('vv.volet.suivre')} href={r.lienSuivi || G.suivre} fin="chevron" attrs={{ 'data-vn-geste': 'suivre' }}/> : null}
        {G.sortir ? <Rangee icone={<Icon name="home" size={22}/>} titre={tr('vv.fiche.jeLaiSortie')} onClick={G.sortir} attrs={{ 'data-vn-geste': 'sortir' }}/> : null}
        {G.marquerImprime ? <Rangee icone={<Icon name="doc" size={22}/>} titre={tr(G.imprimeMarque ? 'vn.g.demarquer' : 'vn.g.marquerImprime')} onClick={G.marquerImprime} attrs={{ 'data-vn-geste': 'marquer-imprime' }}/> : null}
        {G.jaiLePdf ? <Rangee icone={<Icon name="doc" size={22}/>} titre={tr('vn.g.jaiLePdf')} onClick={G.jaiLePdf} attrs={{ 'data-vn-geste': 'pdf' }}/> : null}
        {G.relier ? <Rangee icone={<Icon name="link" size={22}/>} titre={tr('vn.g.relier')} onClick={G.relier} attrs={{ 'data-vn-geste': 'relier' }}/> : null}
        {G.poserNum ? <Rangee icone={<Icon name="tag" size={22}/>} titre={tr('vn.g.poserNum')} onClick={G.poserNum} attrs={{ 'data-vn-geste': 'poser-num' }}/> : null}
        {r.fiche && g.fiche ? <Rangee icone={<Icon name="info" size={22}/>} titre={tr('vn.g.fiche')} fin="chevron" onClick={() => g.fiche(r)} attrs={{ 'data-vn-geste': 'fiche' }}/> : null}
        {G.masquer ? <Rangee icone={<Icon name="eyeOff" size={22}/>} titre={tr('vn.g.masquer')} onClick={G.masquer} attrs={{ 'data-vn-geste': 'masquer' }}/> : null}
      </Groupe>
      {/* (9 déc., lot photo-preuve) « Photo du colis » : une ou deux photos de la paire dans son carton, datées, rangées avec
          CETTE vente (par identité). Facultatif, à côté d'« Imprimer » ; jamais une étape, jamais bloquant. */}
      {r.preuve ? <Groupe titre={tr('ppc.titre')} attrs={{ 'data-vn-preuve': r.cle }}>
        <PhotosPreuve vente={{ ...r.preuve, num: r.num || '' }}/>
        <div className="vrm-ppc-pied"><Pourquoi libelle={tr('ppc.facultatif')}>{tr('ppc.pourquoi')}</Pourquoi></div>
      </Groupe> : null}
      {/* (30 nov., ebay-publication-complete) Le bordereau d'une vente eBay : PRÉPAYÉ par l'acheteur (§2.8), dit une fois. */}
      {G.lien && G.lien.sorte === 'etiquette-ebay' ? <Groupe nu attrs={{ 'data-vn-bordereau-ebay': r.cle }}><Pourquoi>{tr('ebpub.bordereau.pourquoi')}</Pourquoi></Groupe> : null}
      {G.generer && Generer ? <Groupe nu attrs={{ 'data-vn-generer': r.cle }}><Generer {...G.generer}/></Groupe> : null}
    </>
  );
}

// ⚠️ (9 déc., maquette v4 07 VALIDÉE) LA VENTE OUVERTE AU TÉLÉPHONE : rond retour · rond Messages · « ⋯ » ; la carte (photo, « Modèle ·
// taille », N°, site · compte) ; « Vendue le … », le grand prix, « bénéfice +X € » (vente − SON achat, rien quand l'un manque) ; « Imprimer le
// bordereau » à SA place (éteint s'il n'y a pas de PDF) ; Envoyer avant · Transporteur · Acheteur · Suivi du colis. TOUT le reste du détail
// d'avant (étapes, liens, N° à poser, notes, gestes, facture, générer…) est derrière « ⋯ », tel quel (DetailVente) : rien ne disparaît.
const dateCourteV4 = (ms) => { try { return ms ? new Date(ms).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }) : ''; } catch (_) { return ''; } };
function DetailVenteV4({ r, g, Icon, Logo, Photo, Generer, onRetour }) {
  const [plus, setPlus] = React.useState(false);
  if (!r) return null;
  const d = r.detail || {};
  const G = r.gestes || {};
  const route = Array.isArray(r.etapes);
  const quand = d.quand ? String(d.quand).split(' · ')[0] : dateCourteV4(r.vendueLe);
  const prixTxt = r.prix ? String(r.prix).replace(/\s*€\s*/g, '').replace(/[,.]00$/, '').trim() : null;
  const marge = r.achat && Number.isFinite(r.achat.marge) ? r.achat.marge : null;
  const margeTxt = marge == null ? '' : (marge > 0 ? '+' : marge < 0 ? '−' : '') + Math.abs(marge).toLocaleString(localeCourante(), { maximumFractionDigits: 2 }) + ' €';
  const suivi = r.lienSuivi || (typeof G.suivre === 'string' ? G.suivre : '');
  const site = r.site && Logo && Logo.nom ? Logo.nom(r.site) : '';
  const imprimer = G.imprimer || G.recupererEbay || null;
  const ouvrirPlus = () => setPlus(true);
  return (
    <div className="n-vn-v4-fiche" data-vn-v4-fiche={r.cle}>
      <div className="n-vn-v4-haut">
        <BoutonIcone libelle={tr('natif.retourVers', { ecran: tr('vn.titre') })} icone={<IconeV3 nom="retour" taille={16}/>} onClick={onRetour} attrs={{ 'data-vn-v4-retour': '' }}/>
        <span className="n-vn-v4-ronds">
          <BoutonIcone libelle={tr('nav.messages')} icone={<IconeV3 nom="message" taille={18}/>} onClick={() => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: 'messages' })); } catch (_) {} }} attrs={{ 'data-vn-v4-message': '' }}/>
          <BoutonIcone libelle={tr('v2v.outils.titre')} icone={<IconeV3 nom="points" taille={18}/>} onClick={ouvrirPlus} attrs={{ 'data-vn-v4-plus-fiche': '' }}/>
        </span>
      </div>
      <ListeGroupee className="n-vn-v4-carte" attrs={{ 'data-vn-detail-tete': r.cle }}>
        <LigneListe image={vignette(r, Photo, 50)} titre={titreV4(r)}
          sous={<span className="n-v3-sous-bloc" style={{ display: 'contents' }}>{r.num ? <span className="n-v3-n" data-vn-plaque="">{r.num}</span> : null}{r.compte ? <CompteV4 compte={{ uid: String(r.compteCle || '').split(':')[1] || '', login: r.compte, site: r.site || 'vinted' }} taille={22}/> : <span className="n-v3-sous-texte">{site}</span>}</span>}/>
      </ListeGroupee>
      <div className="n-v4-col n-vn-v4-heros">
        <GrandChiffre libelle={quand ? tr('v4v.vendueLe', { date: quand }) : tr('v4v.vendue')} valeur={prixTxt || null} unite="€"
          sous={margeTxt ? <>{tr('v4v.benefice')} <b className={marge > 0 ? 'n-v4-bon' : undefined}>{margeTxt}</b></> : ''}
          attrs={{ 'data-vn-v4-prix': r.prix || '', 'data-vn-v4-marge': marge == null ? '' : String(marge) }}/>
      </div>
      {!route ? <div className="n-v4-col n-vn-v4-geste">
        <BoutonBlanc icone={<IconeV3 nom="imprimer"/>} onClick={imprimer ? (ev) => imprimer(ev) : null} attrs={{ 'data-vn-geste': 'imprimer', 'data-vn-v4-imprimer': imprimer ? '1' : '0' }}>{tr('v4v.imprimer')}</BoutonBlanc>
      </div> : null}
      <ListeGroupee className="n-v4a-liste" attrs={{ 'data-vn-v4-faits': r.cle }}>
        {!route ? <LigneListe titre={tr('v4v.envoyerAvant')} valeur={!r.echeance ? '—' : r.echeance.sorte === 'estimee' ? tr('v2v.versLe', { date: r.echeance.texte }) : r.echeance.texte} fin="chevron" onClick={ouvrirPlus} attrs={{ 'data-vn-v4-echeance': r.echeance ? r.echeance.sorte : '' }}/> : null}
        <LigneListe titre={tr('ac.filtre.transporteur')} valeur={r.transporteur || '—'} fin="chevron" onClick={ouvrirPlus}/>
        <LigneListe titre={tr('vn.f.acheteur')} valeur={r.acheteur || '—'} fin="chevron" onClick={ouvrirPlus}/>
        <LigneListe titre={tr('v4v.suivi')} fin={suivi ? 'chevron' : null} onClick={suivi ? () => { try { window.open(suivi, '_blank', 'noopener'); } catch (_) {} } : null} attrs={{ 'data-vn-geste': 'suivre-v4', 'data-vn-v4-suivi': suivi ? '1' : '0' }}/>
      </ListeGroupee>
      <Feuille ouverte={plus} onFermer={() => setPlus(false)} titre={r.num ? tr('natif.plaque.prefixe') + ' ' + r.num : tr('vn.detail')} detente="pleine" attrs={{ 'data-vn-v4-plus-feuille': '' }}>
        <DetailVente r={r} g={g} Icon={Icon} Logo={Logo} Photo={Photo} Generer={Generer}/>
      </Feuille>
    </div>
  );
}

// ── (20 nov.) VENTES À L'ORDINATEUR, EN TABLEAU DE TRAVAIL (NATIF.md §2 bis) ─────────────────────────────────────────────
// Julien, sur sa capture (Edge ~1500 px : liste étroite au centre, en-tête « AU MOINS 10 À ENVOYER · … · 1 À DÉPOSER »,
// « Imprimer » pâle désactivé, grand volet vide) : « j'aime pas ça du tout, je veux que tu fasses comme Vintex et comme
// l'extension avec les transporteurs ». La référence : la page « Commandes » du panneau de l'extension 5.410 (barre d'outils,
// tableau pleine largeur, transporteur en logo, statut en étiquette). Les MÊMES rangées-objets (`m`, src/ventes/modeleVentes.js),
// les mêmes gestes (`g`) : aucun chiffre ne change, c'est la disposition. Le détail ne s'ouvre à droite QUE sur le toucher d'une
// vente (plus de volet vide permanent). Plus de phrase-en-tête : les compteurs sont dans « Statut ▾ » et en tête de colonne.
// « Imprimer N bordereaux » vit dans la barre d'outils, montré seulement quand des bordereaux partent. Jamais « à déposer ».
// (4 déc., disposition — « date avec l'année complète ») « 29 nov. », l'année seulement si ce n'est pas celle-ci.
const datePiste = (ms) => { if (ms == null) return null; try { const d = new Date(ms); const o = { day: 'numeric', month: 'short' }; if (d.getFullYear() !== new Date().getFullYear()) o.year = 'numeric'; return d.toLocaleDateString(undefined, o); } catch (_) { return null; } };
const STATUTS_ENVOYER = ['pret', 'attente', 'imprime', 'site'];
const statutEnvoyer = (r) => (r.bordereau === 'pret' || r.bordereau === 'attente' || r.bordereau === 'imprime' ? r.bordereau : 'site');
const rangLimite = (e) => (!e ? null : e.ambre ? 0 : e.sorte === 'lue' ? 1 : 2);

function VentesBureau({ m, g, Icon, Logo, Photo, Generer, segment, avant, avantRoute, apresListe, filtre, onOutils, fp }) {
  const [choisie, setChoisie] = React.useState(null);
  const [majLe, setMajLe] = React.useState(undefined);
  // (25 nov., « un filtre avec toutes les plateformes ») Le filtre « Site » du menu de filtres du tableau est LE filtre de
  // l'onglet (`fp` : le choix retenu sur cet appareil, src/filtrePlateforme.js), le même qu'au téléphone et sous « Terminées ».
  const E = m.envoyer, R = m.route;
  const surEnvoyer = m.onglet === 'envoyer';
  React.useEffect(() => { setChoisie(null); }, [m.onglet]);
  const rangs = surEnvoyer ? E.rangs : R ? R.rangs : [];
  const lu = surEnvoyer ? (E.lu || E.rangs.length > 0) : !!(R && R.lu);
  const erreur = surEnvoyer ? (E.erreur && !E.rangs.length) : !!(R && R.erreur && !R.lu);
  const ouverte = rangChoisi(rangs, choisie);
  // La fraîcheur : l'heure où la liste montrée a été lue ici (« pas su » si la lecture a échoué) ; ⟳ relance la lecture EXISTANTE.
  React.useEffect(() => { if (erreur) setMajLe(null); else if (lu) setMajLe(Date.now()); }, [lu, erreur, rangs]);
  // (28 nov., boutons-donnees — audit a11y O2, WCAG 2.4.3) Le focus ENTRE dans le volet à son ouverture (son titre), Échap le
  // ferme — même pris dans le tableau, qui retenait la touche — et rend le focus à la ligne d'où il venait.
  const refVolet = React.useRef(null);
  const retourFocus = React.useRef(null);
  const fermerVolet = React.useCallback(() => {
    setChoisie(null);
    const r = retourFocus.current; retourFocus.current = null;
    if (r && r.isConnected) setTimeout(() => { try { r.focus({ preventScroll: true }); } catch (_) {} }, 0);
  }, []);
  const cleOuverte = ouverte ? ouverte.cle : '';
  React.useEffect(() => {
    if (!cleOuverte) return undefined;
    const a = refVolet.current;
    if (a && !a.contains(document.activeElement)) {
      if (!retourFocus.current) retourFocus.current = document.activeElement;
      const t = a.querySelector('.n-vt-volet-titre'); if (t) try { t.focus({ preventScroll: true }); } catch (_) {}
    }
    // (audit a11y P9) Un texte coupé (« Bordereau… ») se lit en entier au survol et au lecteur : son `title`.
    const titres = () => { if (!a) return; for (const x of a.querySelectorAll('*')) { if (x.children.length || x.title || x.scrollWidth <= x.clientWidth + 1) continue; const cs = getComputedStyle(x); if (cs.textOverflow === 'ellipsis' || cs.overflow === 'hidden') x.title = (x.textContent || '').trim(); } };
    const tt = setTimeout(titres, 250);
    // (4 déc., audit-site-1, robot chaque-bouton) Une feuille posée PAR-DESSUS (« Où est le N° », « Relier un achat »…) prend Échap
    // pour elle seule : écouté en capture, le volet se fermait AVANT elle — on perdait la vente ouverte en refermant la feuille.
    const couche = () => [...document.querySelectorAll('.n-feuille, [role="dialog"], [role="alertdialog"], [aria-modal="true"]')]
      .some((x) => !(a && a.contains(x)) && !x.contains(a) && !x.closest('[hidden],[inert]') && x.getClientRects().length && x.getBoundingClientRect().height > 40 && getComputedStyle(x).visibility !== 'hidden');
    const f = (e) => { if (e.key === 'Escape' && (!e.defaultPrevented || (a && a.contains(e.target))) && !couche()) fermerVolet(); };
    window.addEventListener('keydown', f, true); return () => { clearTimeout(tt); window.removeEventListener('keydown', f, true); };
  }, [cleOuverte, fermerVolet]);
  // UNE vérité : une lecture ratée sans rien de lu ⇒ « pas su » (jamais « Mis à jour à l'instant » + « Rien à envoyer »).
  const rangsVus = fp.filtre ? fp.garder(rangs) : rangs;
  const filtresSite = [];   // (5 déc.) le site et le compte : la barre Plateformes · Comptes tout en haut de l'écran (`barreHaut`)
  // (23 nov., style-clarte-5 — §7 « une même phrase sur chaque ligne est UNE phrase ») L'état d'envoi (« Bordereau prêt »…) n'est
  // écrit sur la rangée que s'il ne vaut PAS pour toutes les rangées montrées ; sinon il est dit une fois, à côté du nombre.
  const sousDe = (r) => { const st = surEnvoyer ? statutEnvoyer(r) : statutRangee(r); return surEnvoyer ? (st === 'site' ? '' : tr('vt.st.' + st)) : (r.etat && r.etat.texte) || ''; };
  // L'état le PLUS FRÉQUENT (au moins deux rangées) se tait sur les rangées et se dit une fois en tête (« 24 · bordereau prêt ») ;
  // seules les rangées qui en diffèrent gardent le leur — on lit l'exception, pas la règle répétée.
  const compteSous = new Map(); for (const r of rangsVus) { const x = sousDe(r); if (x) compteSous.set(x, (compteSous.get(x) || 0) + 1); }
  const [sousCommun, nCommun] = [...compteSous.entries()].sort((a, b) => b[1] - a[1])[0] || ['', 0];
  // (4 déc., disposition — « 39 ventes · 6 : livré · vendue il y a 25 j », incompréhensible) L'état ne se dit UNE fois en tête
  // que s'il vaut pour TOUTES les rangées montrées (§7 : une même phrase sur chaque ligne est UNE phrase) ; sinon chaque rangée
  // garde le sien (rien de perdu). Banc : scripts/bancs/style-pistes.cjs P8.
  const factorise = sousCommun && nCommun >= 2 && nCommun === rangsVus.length;
  const lignes = erreur ? null : !lu ? undefined : rangsVus.map((r) => {
    const st = surEnvoyer ? statutEnvoyer(r) : statutRangee(r);
    const sousR = sousDe(r);
    const sous = factorise && sousR === sousCommun ? '' : sousR;
    return { cle: r.cle, r, titre: r.titre, photo: r.photo || '', image: r.photo && Photo ? <Photo src={r.photo} alt="" loading="lazy" decoding="async"/> : null,
      sous: joint(marqueTaille(r), sous), statut: st, statutLibelle: motStatut(r), nonCochable: !(r.coche && r.coche.possible), num: r.num, prix: r.prix, t: r.t, prixGrille: r.prix,
      texte: [r.titre, r.num ? 'n' + r.num + ' n°' + r.num + ' ' + r.num : '', r.taille, r.acheteur, r.compte, r.transporteur, r.suivi, sousR].filter(Boolean).join(' '),
      attrs: surEnvoyer
        ? { 'data-vn-rang': r.cle, 'data-vn-a-confirmer': r.aConfirmer ? '1' : undefined, 'data-vn-bordereau': r.bordereau || '', 'data-vn-limite': r.echeance ? r.echeance.sorte : '', 'data-vn-limite-code': r.echeance ? r.echeance.code : '', 'data-vn-num': r.num, 'data-vn-prix': r.prix, 'data-vt-site': r.site, 'data-vt-statut': 'envoyer', 'data-vt-transporteur': r.transporteurCle || '' }
        : { 'data-vt-site': r.site, 'data-vn-route': r.cle, 'data-vn-num': r.num, 'data-vn-etape': String((r.etapes || []).filter((e) => e.fait).length), 'data-vt-statut': st, 'data-vt-transporteur': r.transporteurCle || '' } };
  });
  const presses = surEnvoyer ? rangsVus.filter((r) => r.echeance && r.echeance.ambre).length : 0;
  const nAVerifier = surEnvoyer ? rangsVus.filter((r) => r.echeance && r.echeance.code === 'estimee-depassee').length : 0;
  const aVerifierPartout = nAVerifier >= 2;
  const colonnes = [
    // (20 nov. soir) Tout est mélangé : une colonne « Site » ÉTROITE, le logo seul (le nom au survol).
    { cle: 'site', libelle: tr('tableau.col.site'), titreCourt: false,   /* (4 déc.) « Site » écrit : une colonne au titre vide (« ↕ » seul) ne se lit pas */ tri: (l) => l.r.site || null, rendu: (l) => (l.r.site ? <LogoSite site={l.r.site} taille={18} nom={Logo && Logo.nom ? Logo.nom(l.r.site) : l.r.site}/> : null) },
    // (20 nov., Julien : « il y a la place pour mettre le bouton relier ») L'ACHAT : le bouton-icône « Relier » (les deux maillons) ouvre
    // l'atelier sur CETTE vente ; reliée : les maillons en gris et le prix d'achat. Hors Vinted : « — ». Jamais relié tout seul (§5).
    { cle: 'achat', libelle: tr('vt.col.achat'), tri: (l) => (l.r.achat ? (l.r.achat.relie ? 1 : 0) : null), rendu: (l) => celluleAchat(l.r.achat ? { ...l.r.achat, titre: l.r.achat.titre || l.r.titre } : null, Icon) },
    { cle: 'numero', libelle: tr('egalite.col.numero'), tri: (l) => l.num || null, rendu: (l) => (l.num ? <Plaque numero={l.num} doublon={l.r.numDouble}/> : l.r && l.r.numAttendu ? attenteNum(l.r) : null) },   // (2 déc.) sans identité : « Attente Vinted »
    { cle: 'prix', libelle: tr('egalite.col.prix'), num: true, tri: (l) => { const n = parseFloat(String(l.prix || '').replace(/[^\d,.-]/g, '').replace(',', '.')); return Number.isFinite(n) ? n : null; }, rendu: (l) => l.prix || null },
    // (20 nov.) Tableau étroit (1280 px, Site + Achat en plus) : la date de vente se replie (src/natif/tableau.css, requête de conteneur)
    // pour que le titre garde ≥ 200 px ; la date LIMITE reste.
    { cle: 'date', libelle: tr('tableau.col.date'), num: true, tri: (l) => l.t, rendu: (l) => datePiste(l.t) },
    // (23 nov.) Une colonne vide sur TOUTES les rangées montrées (aucun transporteur lu) ne se montre pas (`replieVide`).
    { cle: 'transporteur', libelle: tr('tableau.col.transporteur'), replieVide: true, tri: (l) => l.r.transporteur || null,
      rendu: (l) => (l.r.transporteur ? <span className="n-tt-transporteur" data-transporteur={l.r.transporteurCle || ''} title={l.r.transporteur}>{logoTr(l.r)}<span className="n-tt-transporteur-nom">{l.r.transporteur}</span></span> : null) },
    { cle: 'statut', libelle: tr('tableau.col.statut'), tri: (l) => l.statut },
    ...(surEnvoyer ? [{ cle: 'limite', apresStatut: true, libelle: tr('vt.col.limite'), titreCourt: presses > 0 ? tr('vt.col.limiteN', { n: presses }) : '', tri: (l) => rangLimite(l.r.echeance),
      // (23 nov.) « à vérifier » (aucune date lue) répété sur chaque rangée ne disait rien : la case reste vide (« — » du tableau) et
      // l'en-tête dit combien sont à vérifier ; une date lue ou estimée s'écrit comme avant.
      // (28 nov., Julien : « la colonne ⋯ est coupée, il faut faire glisser ») La date limite sur DEUX lignes courtes (« avant le 3 déc. »
      // puis « dans 5 j ») au lieu d'une longue : la colonne garde la largeur de la date.
      rendu: (l) => { const e = l.r.echeance; const masque = e && e.code === 'estimee-depassee' && aVerifierPartout; const t = masque ? '' : texteEcheance(e); if (!t) return null;
        const deux = e && e.code === 'date' && e.sorte !== 'estimee' && e.dans;
        return <span className="n-vt-limite" data-vt-ambre={e.ambre ? '1' : undefined} title={t}>{deux ? <><span className="n-vt-limite-l">{tr('vv.ech.avantLe', { date: e.texte })}</span><span className="n-vt-limite-l n-vt-limite-dans">{tr('vv.ech.dans', { n: e.dans })}</span></> : t}</span>; } }] : []),
  ];
  const statuts = surEnvoyer
    ? STATUTS_ENVOYER.map((c) => ({ cle: c, libelle: tr('vt.st.' + c), ton: 'ambre' }))
    : ['route', 'livree', 'terminee'].map((c) => ({ cle: c, libelle: tr(MOT_STATUT[c]), ton: 'neutre' }));
  const P = fp.plein || E.plein;
  const nChercher = surEnvoyer ? nombreAChercher() : 0;
  // LES CASES = LE LOT D'IMPRESSION (la règle d'avant : `cochesEffectives`, cochées d'office là où le bordereau est prêt, jamais
  // sans bordereau) ; « Imprimer N bordereaux » de la barre d'outils imprime CES cases (N = le plein d'avant, `pleinImprimer`).
  const coches = React.useMemo(() => new Set(rangs.filter((r) => r.coche && r.coche.on).map((r) => r.cle)), [rangs]);
  const cocher = (cles, on) => { const k = new Set(cles); for (const r of rangs) if (k.has(r.cle) && r.coche && r.coche.possible && !!r.coche.on !== !!on) g.basculer(r.coche.cle); };
  const outilsPlus = surEnvoyer ? <>
    {P.n > 0 || P.occupe ? <Bouton variante="plein" ajuste icone={<Icon name="printer" size={18}/>} chargement={P.occupe} onClick={fp.imprimer || g.imprimer}
      attrs={{ 'data-vn-plein': String(P.n), 'data-colis-barre-btn': 'imprimer', 'data-imprimer-prets': P.nVentes, 'data-impr-lot': P.nVentes, 'data-impr-retours-coches': P.nRetours, 'data-fsc-imprimer': fp.filtre ? fp.texte : undefined }}>{fp.filtre ? tr('fsc.imprimer', { texte: tr('vt.imprimerN', { n: P.n }), filtre: fp.texte }) : tr('vt.imprimerN', { n: P.n })}</Bouton> : null}
    {nChercher > 0 ? <Bouton variante="teinte" ajuste icone={<Icon name="box" size={18}/>} onClick={allerChercher} attrs={{ 'data-stp-vers-chercher': String(nChercher) }}>{tr('stp.allerChercherN', { n: nChercher })}</Bouton> : null}
    {filtre}
    <BoutonIcone libelle={tr('vt.outils')} icone={<Icon name="more" size={20}/>} onClick={onOutils} attrs={{ 'data-vn-plus': '' }}/>
  </> : filtre;
  const unite = (n) => [m.auMoins && surEnvoyer && n === rangs.length ? tr('vt.auMoins', { n }) : tr('tableau.ventes', { n }),
    factorise && rangsVus.length === n ? (nCommun === n ? tr('vt.tous', { etat: sousCommun.toLowerCase() }) : tr('vt.nEtat', { n: nCommun, etat: sousCommun.toLowerCase() })) : '',
    aVerifierPartout ? tr('vt.limitesAVerifier', { n: nAVerifier }) : '', fp.phrase].filter(Boolean).join(' · ');
  const retours = surEnvoyer && E.retours.length && fp.retours ? <Groupe titre={tr('vn.retours')} attrs={{ 'data-vn-retours': String(E.retours.length) }}>
    {E.retours.map((l) => <Rangee key={l.cle} titre={l.titre || tr('retours.article')} plaque={l.num ? <Plaque numero={l.num}/> : null} sousTitre={l.vendeur ? tr('impr.retour.vendeur', { qui: l.vendeur }) : ''}
      selection={{ cochee: l.on, libelle: tr('impr.retour.caseAria', { qui: l.num ? tr('retours.numero', { n: l.num }) : (l.titre || tr('retours.article')) }), onChange: () => g.basculerRetour(l.cle), attrs: { 'data-retour-coche': l.cle } }}
      attrs={{ 'data-lot-retour': l.tx }}/>)}
  </Groupe> : null;
  return (
    <div className="n-vt" data-vt={m.onglet} data-vt-detail={ouverte ? '1' : '0'}>
      <TableauTravail key={m.onglet} id={'ventes-' + m.onglet} titre={tr('vn.titre')} compte={null} cases={surEnvoyer} coches={surEnvoyer ? coches : null} onCocher={surEnvoyer ? cocher : null} majLe={majLe} onRafraichir={() => { setMajLe(undefined); try { window.dispatchEvent(new Event('vrm:relire-coque')); } catch (_) {} }} lignes={lignes} filtres={filtresSite} statuts={statuts} colonnes={colonnes}
        onOuvrir={(l) => setChoisie((c) => (c === l.cle ? null : l.cle))} ligneChoisie={ouverte ? ouverte.cle : ''}
        menuLigne={(l) => [{ cle: 'ouvrir', libelle: tr('tableau.ouvrirVente'), onClick: () => setChoisie(l.cle) },
          // (9 déc., lot photo-preuve) le geste facultatif de la ligne, comme le balayage au téléphone
          ...(l.r.preuve ? [{ cle: 'photo-colis', libelle: tr('ppc.titre'), onClick: () => gestePhotoPreuve(l.r.preuve) }] : []),
          ...(l.r.lienSuivi ? [{ cle: 'suivre', libelle: tr('vv.volet.suivre'), onClick: () => { try { window.open(l.r.lienSuivi, '_blank', 'noopener'); } catch (_) {} } }] : [])]}
        unite={unite} placeholder={tr('vt.chercher')} avantOutils={segment} haut={<><DonneesDu flux={['ventes', 'commandes']}/>{avant}{surEnvoyer ? <NoteAConfirmer rangs={rangsVus}/> : avantRoute}</>} outilsPlus={outilsPlus}
        pied={surEnvoyer && E.bordsPasSu ? tr('vt.bordsPasSu') : ''} grille={false}
        vide={tr(surEnvoyer ? 'v2v.vide.envoyer' : 'v2v.vide.route')} pasSu={tr('v2v.erreur')} Icon={Icon} iconeVide={surEnvoyer ? 'box' : 'truck'}
        actionPasSu={g.relire ? <Bouton variante="texte" onClick={g.relire} attrs={{ 'data-vt-reessayer': '' }}>{tr('commun.reessayer')}</Bouton> : null}
        enfants={<>{surEnvoyer ? fp.caches : null}{retours}{surEnvoyer ? apresListe : null}</>} attrs={{ 'data-vn': 'ventes', 'data-vn-onglet': m.onglet, 'data-vn-liste': surEnvoyer ? 'envoyer' : 'route', 'data-vn-n': String(rangs.length), 'data-vn-affiche': surEnvoyer && m.nEnv != null ? String(m.nEnv) : '' }}/>
      {/* (22 nov., bugs-totale) Le volet du détail se ferme au geste « retour » (← du navigateur, glisser du trackpad) comme une
          feuille : avant, le retour quittait Ventes pour l'écran d'avant, volet ouvert. Une entrée pour tout le temps où un détail
          est montré (passer d'une vente à l'autre n'en ajoute pas). */}
      {ouverte ? <FermeAuRetourUi fermer={() => setChoisie(null)}/> : null}
      {ouverte ? <aside ref={refVolet} className="n-vt-volet" data-vn-detail={ouverte.cle} aria-label={ouverte.num ? tr('natif.plaque.prefixe') + ' ' + ouverte.num : tr('vn.detail')}>
        <div className="n-vt-volet-tete">
          <span className="n-vt-volet-titre" tabIndex={-1}>{ouverte.num ? tr('natif.plaque.prefixe') + ' ' + ouverte.num : tr('vn.detail')}</span>
          <BoutonIcone libelle={tr('vt.fermer')} icone={<Icon name="close" size={20}/>} onClick={fermerVolet} attrs={{ 'data-vt-fermer': '' }}/>
        </div>
        <div className="n-vt-volet-corps"><DetailVente r={ouverte} g={g} Icon={Icon} Logo={Logo} Photo={Photo} Generer={Generer}/></div>
      </aside> : null}
    </div>
  );
}

export default function VentesNatif({ m, g, Icon, Logo = null, Photo = null, Generer = null, plateforme = null, avantRoute = null, apresListe = null, avant = null, relances = null, nRetoursAvant = 0, retoursBloc = null, children = null }) {
  if (!iconePosee()) poserIcone(Icon);
  const [q, setQ] = React.useState('');
  const [choisie, setChoisie] = React.useState(null);
  const [feuillePlateforme, setFeuillePlateforme] = React.useState(false);
  const [feuilleGestes, setFeuilleGestes] = React.useState(false);
  const [feuilleEbay, setFeuilleEbay] = React.useState(false);   // (9 déc., v4 08) « eBay · Offres, clients »
  // (9 déc., budget de vitesse) La vente ouverte (07) et les feuilles « ⋯ » (08) attendent LEUR feuille de styles avant de s'ouvrir :
  // elle n'est plus chargée avec Ventes. Rien ne s'ouvre sans elle (une première image hors maquette se verrait), rien n'est perdu.
  const [cssV4, setCssV4] = React.useState(false);
  const besoinCssV4 = choisie != null || feuilleGestes || feuilleEbay;
  React.useEffect(() => { if (!besoinCssV4 || cssV4) return undefined; let vivant = true; chargerCssArgentV4().then(() => { if (vivant) setCssV4(true); }); return () => { vivant = false; }; }, [besoinCssV4, cssV4]);
  const [seulSans, setSeulSans] = React.useState(false);   // (23 nov.) « N sans bordereau » filtre la liste
  const [feuilleAvant, setFeuilleAvant] = React.useState(false);
  const [cherche, setCherche] = React.useState(false);   // (8 déc., v3) au téléphone, la recherche s'ouvre par « ⋯ › Rechercher »
  const ordinateur = useOrdinateur();
  // (9 déc., v4) le « ⋯ » du haut ouvre la feuille de Ventes au téléphone (la maquette n'a plus de « ⋯ » dans la rangée des pilules)
  React.useEffect(() => { if (ordinateur) return undefined; const f = (e) => { if (e && e.detail && e.detail.tab === 'ventes') { e.preventDefault(); setFeuilleGestes(true); } };
    const c = () => setCherche(true);
    window.addEventListener('vrm:v4-plus', f); window.addEventListener('vrm:vn-chercher', c);
    return () => { window.removeEventListener('vrm:v4-plus', f); window.removeEventListener('vrm:vn-chercher', c); }; }, [ordinateur]);
  // Combien « À régler » en a pour Ventes : la MÊME publication et la même règle que le bloc (src/designV2/aRegler.js `groupesDe`).
  const pubRegler = useARegler();
  // (8 déc., cases-fixes — Julien : « ça bouge quand ça charge ») La ligne « À régler et retours » arrivait APRÈS la liste et la
  // poussait de 74 px (« À régler » est publié par Aujourd'hui, parfois des secondes plus tard) : tant que ce n'est pas publié, la
  // ligne est LÀ (sans nombre — rien n'est inventé), et elle ne part que si tout s'avère à zéro.
  const reglerPasSu = pubRegler == null;
  const nRegler = React.useMemo(() => { try { return pubRegler && pubRegler.groupes ? groupesDe('ventes', pubRegler.groupes, { completer: atelierCompleter() }).length : 0; } catch (_) { return 0; } }, [pubRegler]);
  const presseRegler = React.useMemo(() => { try { return !!(pubRegler && pubRegler.groupes && groupesDe('ventes', pubRegler.groupes, { completer: atelierCompleter() }).some((x) => x.ambre)); } catch (_) { return false; } }, [pubRegler]);
  const E = m.envoyer, R = m.route;
  const fg = (f) => () => { setFeuilleGestes(false); if (f) f(); };
  const surEnvoyer = m.onglet === 'envoyer', surRoute = m.onglet === 'envoyes';
  const surListe = ['toutes', 'annulees', 'terminees', 'retours'].includes(m.onglet);   // (5 déc.) la liste de VentesToutes (Toutes, Annulées) · (10 déc.) + Terminées, Retours et litiges
  const NL = useNombresListeVentes();
  // (8 déc., onglets v3 — « que ça ne bouge pas au chargement ») Les nombres des pilules arrivent l'un après l'autre (En route, puis
  // Toutes et Annulées publiés par la liste) : chaque nombre élargissait sa pilule et poussait les suivantes. La rangée garde sa
  // forme d'attente (mêmes place et hauteur) jusqu'à ce que TOUS soient sus ; au plus 20 s (une lecture ratée n'efface pas la rangée).
  const [comptesAttendus, setComptesAttendus] = React.useState(false);
  React.useEffect(() => { const t = setTimeout(() => setComptesAttendus(true), 20000); return () => clearTimeout(t); }, []);
  React.useEffect(() => { setChoisie(null); setFeuilleAvant(false); setSeulSans(false); }, [m.onglet]);
  // (5 déc.) « Commandes annulées · N » dans « À régler » / « Retours et litiges » : ouvre le segment « Annulées ». Le nombre est
  // celui que publie la liste (src/ventes/nombresListeVentes.js) ; pas su ou 0 ⇒ pas d'entrée.
  const nAnnul = Number.isFinite(NL.annulees) ? NL.annulees : 0;
  const entreeAnnulees = nAnnul > 0 ? <Groupe attrs={{ 'data-vn-entree-annulees': String(nAnnul) }}>
    <Rangee icone={<Icon name="restore" size={22}/>} titre={tr('fsc.annulees.entree')} valeur={String(nAnnul)} fin="chevron" onClick={() => g.onglet && g.onglet('annulees')} attrs={{ 'data-vn-ouvrir-annulees': '' }}/>
  </Groupe> : null;
  // (10 déc. après-midi) « Commandes annulées » n'est plus une entrée ici : c'est la case « Annulées », en haut de l'écran.
  const avantA = avant || null;   // (entreeAnnulees gardée pour qui la poserait ailleurs)
  void entreeAnnulees;
  // (25 nov., Julien : « un filtre avec toutes les plateformes et par plateforme dans les onglets ») LE FILTRE DE L'ONGLET :
  // « Toutes » puis chaque site PRÉSENT dans la liste montrée (son logo, son nombre), retenu sur cet appareil. Il filtre la liste,
  // les nombres du segmenté, le plein (seuls les colis MONTRÉS partent à l'impression) — la règle : src/filtrePlateforme.js.
  // (5 déc., Julien : « On ne peut sélectionner par plate-forme nulle part » — « on ne voit pas en fonction du compte ») LA BARRE
  // PLATEFORMES · COMPTES (src/natif/FiltrePlateformes.jsx `BarreSitesComptes`, choix multiples) remplace la rangée d'un seul site :
  // elle filtre la liste, les nombres du segmenté et le plein (seuls les colis MONTRÉS partent à l'impression, le bouton le dit) ;
  // quand elle cache des colis à envoyer, une ligne neutre le dit sous la liste (« N autres colis… · Tout voir »).
  const [choixS, poserSites] = useFiltreSites('ventes');
  const [choixC, poserComptes] = useFiltreComptes('ventes', m.vendeur || '');
  const baseP = !surRoute ? ((E.lu || E.rangs.length) ? E.rangs : null) : R && R.lu ? R.rangs : null;
  const pasLusP = usePasLus('ventes');   // (3 déc.) les sites dont les ventes n'ont pas pu être lues : « — pas lu », jamais 0
  const optionsS = React.useMemo(() => optionsSites(Array.isArray(baseP) ? baseP : [], { pasLus: pasLusP }), [baseP, pasLusP]);
  const sitesP = sitesEffectifs(choixS.join(','), optionsS);
  const optionsC = React.useMemo(() => optionsComptes(filtrerSites(Array.isArray(baseP) ? baseP : [], sitesP)), [baseP, sitesP.join(',')]);   // eslint-disable-line react-hooks/exhaustive-deps
  const comptesP = comptesEffectifs(choixC, optionsComptes(Array.isArray(baseP) ? baseP : []));
  const filtreP = sitesP.length > 0 || comptesP.length > 0;
  const garder = (l) => filtrerComptes(filtrerSites(l, sitesP), comptesP);
  const effP = sitesP.length === 1 ? sitesP[0] : TOUTES;   // les repères d'avant (`data-fp-filtre`) : le site seul, sinon « toutes »
  const texteP = filtreP ? texteFiltre(sitesP, comptesP, optionsComptes(Array.isArray(baseP) ? baseP : [])) : '';
  const phraseP = texteP ? tr('fp.seulement', { site: texteP }) : '';
  const eRangsP = filtreP ? garder(E.rangs) : E.rangs;
  const rRangsP = R && R.lu ? (filtreP ? garder(R.rangs) : R.rangs) : null;
  const avecRetoursP = (!sitesP.length || sitesP.includes('vinted')) && !comptesP.length;   // les étiquettes retour sont des colis Vinted, sans compte lu
  const parmi = filtreP && g.parmi ? g.parmi(eRangsP.filter((r) => r.coche && r.coche.on).map((r) => r.coche.cle), avecRetoursP) : null;
  // Sous « Toutes » et « Annulées », la barre prend les entrées que la LISTE publie (VentesToutes, src/ventes/nombresListeVentes.js).
  const BL = NL.barre;
  const sitesL = BL ? sitesEffectifs(choixS.join(','), BL.sites || []) : [];
  const comptesL = BL ? comptesEffectifs(choixC, BL.tousComptes || []) : [];
  const barre = surListe
    ? (BL ? <BarreSitesComptes ecran="ventes" total={BL.total} sites={BL.sites || []} choixSites={sitesL} onSites={poserSites} comptes={BL.comptes || []} choixComptes={comptesL} onComptes={poserComptes}/> : null)
    : <BarreSitesComptes ecran="ventes" total={Array.isArray(baseP) ? baseP.length : null} sites={optionsS} choixSites={sitesP} onSites={poserSites} comptes={optionsC} choixComptes={comptesP} onComptes={poserComptes}/>;
  // La rangée est collée en haut ; le segmenté se colle SOUS elle, à SA hauteur mesurée (texte « très grand », autre moteur :
  // une hauteur fixe le faisait passer dessous — banc ventes-ligne-propre sous WebKit, 5 déc.).
  // (5 déc., vitesse-ouverture) Mesurée quand l'élément CHANGE (ref par état), puis par le ResizeObserver : l'effet sans liste
  // de dépendances relisait la hauteur (mise en page forcée) et recréait l'observateur à CHAQUE rendu de Ventes — ~0,8 s de
  // processeur à l'ouverture au banc ouverture.cjs 11 (CPU ×4). La hauteur suit toujours la barre (l'observateur la voit changer).
  const [elHaut, setElHaut] = React.useState(null);
  React.useLayoutEffect(() => {
    const el = elHaut; if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const page = el.closest('[data-vn-fsc]') || el.parentElement;
    const poser = () => { try { if (page) page.style.setProperty('--n-fsc-h', Math.ceil(el.getBoundingClientRect().height) + 'px'); } catch (_) { /* rien */ } };
    poser(); const ro = new ResizeObserver(poser); ro.observe(el);
    return () => ro.disconnect();
  }, [elHaut]);
  const barreHaut = barre ? <div ref={setElHaut} className="n-fsc-colle" data-fsc-haut="">{barre}</div> : null;
  const toutVoir = () => { poserSites([]); poserComptes([]); };
  const nCaches = filtreP && surEnvoyer ? E.rangs.length - eRangsP.length : 0;
  const caches = <CachesParFiltre n={nCaches} cle="envoyer" onToutVoir={toutVoir}/>;
  const fp = { eff: effP, filtre: filtreP, garder, barre, caches, phrase: phraseP, texte: texteP, retours: avecRetoursP, texteComptes: comptesP.length ? texteFiltre([], comptesP, optionsComptes(Array.isArray(baseP) ? baseP : [])) : '',
    // Filtré sans la fonction du lot restreint : le plein se tait (jamais imprimer un colis caché par le filtre).
    plein: filtreP ? (parmi ? parmi.plein : { ...E.plein, n: 0, occupe: false, dispo: false }) : null, imprimer: parmi ? parmi.imprimer : null };
  const nEnvP = filtreP ? eRangsP.length : m.nEnv;
  const nRouteP = filtreP ? (rRangsP ? rRangsP.length : undefined) : m.nRoute;
  // ── (10 déc. après-midi — Julien : « Pareil pour les ventes : ventes annulées, en cours, litige, retour. Du coup, retour va avec
  // litige ») LES QUATRE CASES : En cours (à envoyer, puis en route, puis les autres en cours) · Terminées · Annulées · Retours et
  // litiges. La règle : src/ventes/quatreCases.js (publiée par la liste, `NL`) ; « En cours » compte ce qu'il MONTRE (à envoyer +
  // en route + les autres en cours publiés), jamais un nombre d'une autre source. Pas su ⇒ « — » (la case garde sa place).
  const nAutresV = Array.isArray(NL.autres) ? NL.autres.length : null;
  // Ce qui est MONTRÉ sous En cours : les rangées à envoyer (lues), en route (lues), les autres publiées.
  const nEnvMontre = E.lu || E.rangs.length ? eRangsP.length : null, nRouteMontre = rRangsP ? rRangsP.length : null;
  const nCoursV = nEnvMontre != null && nRouteMontre != null && nAutresV != null ? nEnvMontre + nRouteMontre + nAutresV : null;
  const caseActive = m.onglet === 'envoyer' || m.onglet === 'envoyes' ? 'cours' : m.onglet;
  const CASES_V = [['cours', 'envoyer', tr('vq.cours'), nCoursV], ['terminees', 'terminees', tr('vq.terminees'), NL.terminees], ['annulees', 'annulees', tr('vq.annulees'), NL.annulees], ['retours', 'retours', tr('vq.retours'), NL.retours]];
  React.useEffect(() => { try { window.__vrmVq = { toutes: NL.toutes, cours: NL.cours, terminees: NL.terminees, annulees: NL.annulees, retours: NL.retours, autres: nAutresV, coursMontre: nCoursV }; } catch (_) {} });   // (10 déc.) pour les bancs
  const attrsCaseV = (c, o, n) => ({ 'data-vq-case': c, 'data-colis-onglet-choix': o, 'data-colis-onglet-n': n != null ? String(n) : '' });
  const autresV = Array.isArray(NL.autres) ? NL.autres.filter((x) => !q.trim() || String(x.titre || '').toLowerCase().includes(q.trim().toLowerCase())) : [];
  const groupeAutres = (ordi) => (autresV.length ? <div data-vq-autres={String(autresV.length)}>
    <div className="n-v4-col" data-vn-v4-section="autres"><Lab>{tr('vq.autresCours', { n: autresV.length.toLocaleString() })}</Lab></div>
    <ListeGroupee attrs={{ 'data-vn-liste': 'autres' }}>
      {autresV.map((x) => <LigneListe key={x.cle} icone={<LogoSite site={x.site} taille={ordi ? 18 : 22} nom={Logo && Logo.nom ? Logo.nom(x.site) : x.site}/>} titre={x.titre || tr('vq.sansTitre')}
        sous={joint(x.etat, x.aVerifier ? tr('vq.aVerifier') : '')} valeur={x.prix || ''} attrs={{ 'data-vq-autre': x.cle, 'data-vq-a-verifier': x.aVerifier ? '1' : undefined }}/>)}
    </ListeGroupee>
  </div> : null);
  const rangs = surEnvoyer ? filtrerRangs(eRangsP, q) : surRoute && R ? filtrerRangs(rRangsP || [], q) : [];
  const ouverte = rangChoisi(surEnvoyer ? (R && R.rangs ? [...E.rangs, ...R.rangs] : E.rangs) : surRoute && R ? R.rangs : [], choisie);   // (10 déc.) En cours montre aussi les ventes en route
  // À l'ordinateur, la coque pose le volet de détail à droite (ContexteCoque.voletDetail) : sans vente touchée, il dit
  // quoi faire (l'état vide dessiné du contrat, §2) au lieu de rester blanc.
  const coque = React.useContext(ContexteCoque);
  const volet = !!(coque && coque.voletDetail);
  const P = fp.plein || E.plein;
  // (21 nov., capture iPhone de Julien : « Imprimer · Coche un colis pour l'imprimer » toujours là, sans rien de coché) Le plein
  // n'apparaît qu'avec une sélection (N > 0) ou pendant l'impression — comme à l'ordinateur.
  const plein = surEnvoyer && (P.n > 0 || P.occupe)
    ? <Bouton variante="plein" icone={<Icon name="printer" size={20}/>} chargement={P.occupe} indisponible={!P.dispo && !P.occupe}
        raison={P.raison ? tr('vn.plein.' + P.raison) : ''} onClick={fp.imprimer || g.imprimer}
        attrs={{ 'data-vn-plein': String(P.n), 'data-colis-barre-btn': 'imprimer', 'data-imprimer-prets': P.nVentes, 'data-impr-lot': P.nVentes, 'data-impr-retours-coches': P.nRetours }}>
        {P.n > 0 ? (filtreP ? tr('fsc.imprimer', { texte: tr('vt.imprimerN', { n: P.n }), filtre: texteP }) : tr('vt.imprimerN', { n: P.n })) : tr('v2v.imprimer')}
      </Bouton>
    : null;
  // Les retours à imprimer (étiquettes retour) : des rangées de la MÊME liste, cochables, sans titre de groupe à elles.
  const retoursTel = E.retours.length && avecRetoursP ? E.retours.map((l) => <Rangee key={l.cle} icone={<Icon name="undo" size={22}/>} titre={l.titre || tr('retours.article')} plaque={l.num ? <Plaque numero={l.num}/> : null}
    sousTitre={joint(tr('vn.retourEtiquette'), l.vendeur ? tr('impr.retour.vendeur', { qui: l.vendeur }) : '')}
    selection={{ cochee: l.on, libelle: tr('impr.retour.caseAria', { qui: l.num ? tr('retours.numero', { n: l.num }) : (l.titre || tr('retours.article')) }), onChange: () => g.basculerRetour(l.cle), attrs: { 'data-retour-coche': l.cle } }}
    attrs={{ 'data-lot-retour': l.tx, 'data-vn-retours': String(E.retours.length) }}/>) : null;
  // (23 nov., revue UX P1 #5) « N sans bordereau » n'est plus un chiffre gris dans l'en-tête : une rangée ambre « À faire » qui FILTRE la
  // liste sur ces colis (le toucher suivant remet tout) ; « N cochés » reste dans l'en-tête (il vit avec le bouton d'impression).
  const nCochesP = filtreP ? eRangsP.filter((r) => r.coche && r.coche.on).length : E.ecart.coches;
  const nSansP = filtreP ? eRangsP.filter(sansBordereau).length : E.ecart.sans;
  // (7 déc., jour-ventes) Le filtre ne vaut que s'il RESTE des colis sans bordereau dans la liste montrée : bordereaux arrivés,
  // plateforme ou recherche qui les écarte ⇒ la liste entière revient (jamais « À envoyer » vide par un filtre resté posé).
  const sansVus = rangs.filter(sansBordereau);
  const filtreSans = seulSans && sansVus.length > 0;
  const communEchTel = limiteCommune(filtreSans ? sansVus : rangs);   // (7 déc., telephone-moins-texte) l'échéance commune, dite une fois
  // (8 déc., ventes-moins-texte) « à vérifier » : un point par rangée dès deux, le sens une fois en tête (voir `estAVerifier`).
  const nAVerifierTel = communEchTel ? 0 : (filtreSans ? sansVus : rangs).filter(estAVerifier).length;
  const pointAVerifierTel = nAVerifierTel >= 2;
  // (8 déc., ventes-moins-texte, §7 « le même nombre ne s'écrit jamais deux fois sur un écran ») « N cochés » se tait quand le bouton
  // « Imprimer N bordereaux » collé en bas dit déjà ce N ; un écart (retours cochés, filtre) reste écrit.
  const ecart = joint(nCochesP && !(P.n === nCochesP && plein) ? tr('vn.e.coches', { n: nCochesP }) : '');   // (20 nov.) plus de « N à déposer » : le départ est constaté par le suivi (décision « 4 oui »)
  // (audit d'utilité du 19 nov.) Plus de grand chiffre : le segment porte le nombre. L'en-tête de la liste dit ce que
  // le nombre ne dit pas — ce qui part à l'impression, ce qui attend son bordereau, ce qui presse (« au moins » si le
  // compte est partiel, §5 : un total partiel ne se présente jamais comme complet).
  const accesVu = !!avantA && (nRegler > 0 || nRetoursAvant > 0);
  const teteListe = joint(!filtreP && m.auMoins && m.nEnv != null ? tr('vn.auMoins', { n: m.nEnv }) : '', !filtreP && m.presses > 0 ? tr('sv.presses.envoyer', { n: m.presses }) : '', ecart, phraseP) || tr('vv.seg.expedier');
  // (8 déc.) Rien d'autre à dire que le nom de l'onglet ⇒ pas d'en-tête (le segmenté le dit déjà).
  const teteSeule = teteListe === tr('vv.seg.expedier');
  // (audit d'utilité du 19 nov.) UN bouton « Filtrer » au lieu de la rangée des sites ; les gestes rares (Préparer mes colis,
  // Je dépose, la tournée, Emballer — décision n° 6 en attente de Julien : ils RESTENT) sont rangés derrière « ⋯ ».
  const filtre = plateforme ? <Bouton variante="texte" onClick={() => setFeuillePlateforme(true)} attrs={{ 'data-vn-plateforme': plateforme.cle }}>{plateforme.cle === 'toutes' ? tr('vn.filtrer') : plateforme.libelle}</Bouton> : null;
  const actionPlateforme = <>{filtre}{surEnvoyer || g.sections ? <BoutonIcone libelle={tr('vn.plus')} icone={<Icon name="more" size={22}/>} onClick={() => setFeuilleGestes(true)} attrs={{ 'data-vn-plus': '' }}/> : null}</>;
  const comptesPrets = comptesAttendus || (E.lu && (filtreP || (m.nEnv != null && m.nRoute != null)) && NL.toutes != null && NL.annulees != null);
  const pilulesAttente = (cl) => <div className={cl} data-v3-comptes-attente="" aria-busy="true">{[104, 98, 84, 100].map((l) => <span key={"os" + l} className="n-os n-v3-os-pilule" style={{ width: l, height: 32, borderRadius: 16, flex: 'none' }}/>)}</div>;
  // (10 déc. après-midi) LES QUATRE CASES (le segmenté de l'ordinateur) ; sous « En cours », le choix À envoyer · En route (un
  // tableau à la fois à l'ordinateur), les mêmes onglets qu'avant (`envoyer`, `envoyes`).
  const segment = <>
    <Segmente forme="pilules" libelle={tr('vv.seg.label')} valeur={caseActive === 'cours' ? 'envoyer' : m.onglet} onChange={g.onglet}
      options={CASES_V.map(([c, o, lib, n]) => ({ cle: o, libelle: lib, n: comptesPrets && n ? n : undefined, attrs: attrsCaseV(c, o, n) }))}/>
    {caseActive === 'cours' ? <Segmente forme="pilules" libelle={tr('vq.cours')} valeur={m.onglet} onChange={g.onglet}
      options={[{ cle: 'envoyer', libelle: tr('vv.seg.expedier'), n: nEnvMontre || undefined, attrs: { 'data-vq-sous': 'envoyer', 'data-vq-sous-n': nEnvMontre != null ? String(nEnvMontre) : '', 'data-fp-filtre': filtreP ? effP : undefined } },
        { cle: 'envoyes', libelle: tr('vv.seg.route'), n: nRouteMontre || undefined, attrs: { 'data-vq-sous': 'envoyes', 'data-colis-onglet-choix': 'envoyes', 'data-colis-onglet-n': nRouteP != null ? String(nRouteP) : '', 'data-fp-filtre': filtreP ? effP : undefined } }]}/> : null}
  </>;
  // (10 déc. après-midi) Les quatre cases en DEUX rangées de deux (le nom entier de chaque case, dans les cinq langues), comme Achats.
  const tuilesCases = <Tuiles colonnes={4} className="vq-tuiles n-cases4">
    {CASES_V.map(([c, o, lib, n]) => <Tuile key={c} libelle={lib} valeur={comptesPrets && n != null ? n.toLocaleString() : null} onClick={() => g.onglet && g.onglet(o)} actif={caseActive === c} attrs={attrsCaseV(c, o, n)}/>)}
  </Tuiles>;
  // (24 nov., main-vert) Les repères d'avant (`data-colis-onglet-choix`, `data-colis-onglet-n`, VentesVerre) remis sur le segmenté
  // natif : la visite guidée (src/accueilReste/visiteEcrans.js, cible « envoyer ») et les bancs les touchent ; le natif les avait perdus.
  // (20 nov.) À l'ordinateur, « À envoyer » et « En route » sont le TABLEAU DE TRAVAIL (VentesBureau) ; « Terminées » est déjà le
  // tableau de VentesToutes (src/natif/ecrans/VentesTableau.jsx) : ici, seulement le segmenté au-dessus de lui.
  // (21 nov., ventes-lisibles — captures iPhone de Julien) Le menu « ⋯ » de Ventes porte aussi ce qui était posé SUR la liste : « Où sont
  // ces articles dans le stock » (la pilule flottante), l'historique des bordereaux déjà traités (la rangée collée bord à bord) et ce
  // qu'eBay a en plus (le groupe « EBAY » au milieu de Ventes). Les mêmes gestes, rangés ; rien n'est retiré.
  const corpsOutils = <>
    <Groupe attrs={{ 'data-vn-outils': '' }}>
        {/* (10 déc. après-midi) « Toutes les ventes » (la somme des quatre cases) : ici, plus une pilule. */}
        <Rangee icone={<Icon name="box" size={22}/>} titre={tr('v4v.toutes')} fin="chevron" onClick={fg(() => g.onglet && g.onglet('toutes'))} attrs={{ 'data-vn-toutes-ouvrir': '' }}/>
        <Rangee icone={<Icon name="printer" size={22}/>} titre={tr('vv.format')} valeur={tr('impr.format.' + E.format)} fin="chevron" onClick={fg(g.format)} attrs={{ 'data-impr-format': E.format }}/>
        <Rangee icone={<Icon name="check" size={22}/>} titre={E.exclus ? tr('impr.exclu.choisir', { liste: E.exclus }) : E.autres > 0 ? tr('impr.choisirAutres', { n: E.autres }) : tr('vv.choisir')} fin="chevron" onClick={fg(g.choisir)} attrs={{ 'data-lot-ouvrir': '1', 'data-impr-autres': String(E.autres || 0) }}/>
        <Rangee icone={<Icon name="scan" size={22}/>} titre={tr('sv.scanner.envoi')} fin="chevron" onClick={fg(g.scanner)} attrs={{ 'data-vn-outil': 'scanner' }}/>
        {g.stock ? <Rangee icone={<Icon name="home" size={22}/>} titre={tr(g.stock.n > 1 ? 'vn.o.stockN' : 'vn.o.stock1')} fin="chevron" onClick={fg(g.stock.ouvrir)} attrs={{ 'data-colis-stock': String(g.stock.n) }}/> : null}
        {/* (21 nov., lot relier-code) « N ventes sans achat » : la feuille « Lier à un achat », vente après vente. */}
        {g.serieRelier ? <Rangee icone={<Icon name="link" size={22}/>} titre={tr('la.serie.entree')} valeur={tr('la.serie.sansAchat', { n: g.serieRelier.n })} fin="chevron" onClick={fg(g.serieRelier.ouvrir)}
          attrs={{ 'data-vn-serie-relier': String(g.serieRelier.n) }}/> : null}
        {g.bordsFaits ? <Rangee icone={<Icon name="doc" size={22}/>} titre={tr('vn.o.bordsFaits', { n: g.bordsFaits.n })} valeur={tr(g.bordsFaits.ouvert ? 'vn.o.masquer' : 'vn.o.voir')} onClick={fg(g.bordsFaits.basculer)}
          attrs={{ 'data-bords-faits': String(g.bordsFaits.n), 'data-bords-faits-voir': '', 'aria-expanded': g.bordsFaits.ouvert ? 'true' : 'false' }}/> : null}
    </Groupe>
    {g.sections ? <Groupe titre={Logo && Logo.nom ? Logo.nom('ebay') : 'eBay'} attrs={{ 'data-tache-sections': 'ebay' }}>
      {g.sections.map((x) => <Rangee key={x.cle} titre={x.libelle} fin="chevron" onClick={fg(x.onClick)} attrs={{ 'data-tache-section-entree': x.cle }}/>)}
    </Groupe> : null}
  </>;
  const feuilles = <>
      <Feuille ouverte={feuilleGestes} onFermer={() => setFeuilleGestes(false)} titre={tr('v2v.outils.titre')} detente="moitie" detentes={['moitie', 'pleine']}>
        {corpsOutils}
      </Feuille>
      {plateforme ? <Feuille ouverte={feuillePlateforme} onFermer={() => setFeuillePlateforme(false)} titre={tr('vn.plateformes')} detente="moitie">
        <Groupe>{plateforme.options.map((o) => <Rangee key={o.cle} titre={o.libelle} fin={o.cle === plateforme.cle ? 'coche' : null} onClick={() => { setFeuillePlateforme(false); plateforme.onChoisir(o.cle); }} attrs={{ 'data-vn-plateforme-choix': o.cle }}/>)}</Groupe>
      </Feuille> : null}
  </>;
  if (ordinateur && !surListe) {
    return <>
      {barreHaut}
      {/* (8 déc.) Tant que les nombres ne sont pas tous sus, la forme d'attente : l'entrée « Commandes annulées » et les nombres du
          segmenté arrivaient APRÈS le tableau et le poussaient de 76 px. */}
      {!comptesPrets ? <div className="n-vt-attente-bureau" aria-busy="true">{pilulesAttente('n-vt-segment n-v3-pilules-attente')}<Attente forme="rangees" n={8} vignette={56} titre/></div>
      : <VentesBureau m={m} g={g} Icon={Icon} Logo={Logo} Photo={Photo} Generer={Generer} segment={<div className="n-vt-segment">{segment}</div>} avant={avantA} avantRoute={avantRoute} apresListe={apresListe}
        filtre={filtre} onOutils={() => setFeuilleGestes(true)} fp={fp}/>}
      {comptesPrets && caseActive === 'cours' ? groupeAutres(true) : null}
      {children}
      {feuilles}
    </>;
  }
  // `vv-tete` : la section des colis cache tout le reste sous « Toutes » (src/design/ventes-verre.css) — le segmenté doit rester.
  // Sous « Terminées », la liste est VentesToutes (son tableau à l'ordinateur) : ici, seulement le segmenté pour revenir
  // (avant le 20 nov., la page natif de « Toutes » était cachée par cette règle : on ne revenait plus à « À envoyer »).
  // (10 déc. après-midi) Sous « Retours et litiges », les retours à suivre (étiquettes, colis qui reviennent, litiges : le bloc
  // `RetoursVentes`, les mêmes gestes) passent AVANT la liste des ventes de la case ; « À régler » reste dans « ⋯ ».
  if (surListe) return <><div className="vv-tete">{barreHaut}<div className={ordinateur ? 'n-vt-segment n-vt-segment-seul' : 'n-vt-segment n-vt-segment-tel vq-cases-tel'} data-vn="ventes" data-vn-onglet={m.onglet}>{ordinateur ? segment : tuilesCases}{ordinateur ? filtre : null}{ordinateur ? <BoutonIcone libelle={tr('vn.plus')} icone={<Icon name="more" size={22}/>} onClick={() => setFeuilleGestes(true)} attrs={{ 'data-vn-plus': '' }}/> : null}</div></div>{m.onglet === 'retours' && retoursBloc ? <div className="vq-retours-bloc" data-vq-retours-bloc="">{retoursBloc}</div> : null}<DonneesDu flux={['ventes', 'commandes']}/>{children}{feuilles}</>;
  // ── AU TÉLÉPHONE : LE DESSIN v3 VALIDÉ (8 déc.) ─────────────────────────────────────────────────────────────────────────────
  // « Pas relues… › » (la feuille dit tout), les pilules À envoyer · En route · Toutes · Annulées (+ « ⋯ » au bout de la rangée),
  // la carte « N avant demain » avec « Imprimer N bordereaux », la liste groupée, « À régler et retours › ». Ce que la v3 ne dessine
  // pas reste à deux touchers dans « ⋯ » : chercher, Plateformes · Comptes, N sans bordereau, format, choisir le lot, scanner, eBay.
  if (!ordinateur) {
    const liste = surEnvoyer ? (filtreSans ? sansVus : rangs) : rangs;
    const nAccesV3 = nRegler + nRetoursAvant + nAnnul;
    // ── (9 déc., maquette v4 validée, docs/design/maquettes-validees/v4/06-ventes.png) ────────────────────────────────────────
    // Pilules À envoyer · En route · Toutes (largeur FIXE : la case du nombre réserve 3 chiffres, vide tant qu'il n'est pas su) ;
    // « Annulées » passe dans « ⋯ » (la pilule n'apparaît que lorsqu'on l'a choisie, sur SON geste) ; le bouton blanc à SA place dès la
    // 1re image (éteint s'il n'y a rien à imprimer) ; puis « Avant demain · N » (l'échéance ambre, la même que « N avant demain ») et le
    // reste. « À régler et retours », « N sans bordereau », la note « à confirmer » et « données du … » : dans « ⋯ » ou sous la liste,
    // jamais au-dessus (rien n'est inséré au-dessus de ce qui est affiché).
    const segTel = tuilesCases;
    const peutImprimer = (P.n > 0 || P.occupe) && (P.dispo || P.occupe);
    const libImprimer = !E.lu ? tr('v4.imprimer') : P.n > 0 ? (filtreP ? tr('fsc.imprimer', { texte: tr('vt.imprimerN', { n: P.n }), filtre: texteP }) : tr('vt.imprimerN', { n: P.n })) : P.occupe ? tr('v2v.imprimer') : tr('v4.rienImprimer');
    const presses = liste.filter((r) => r.echeance && r.echeance.ambre);
    const ensuite = liste.filter((r) => !(r.echeance && r.echeance.ambre));
    // « Cette semaine » seulement si CHAQUE échéance du reste est connue et à 7 jours au plus ; sinon « Ensuite » (une estimation
    // n'est qu'un plancher, §5 : on ne l'annonce pas « cette semaine »).
    const semaine = ensuite.length > 0 && ensuite.every((r) => r.echeance && r.echeance.sorte === 'lue' && r.echeance.dans != null && r.echeance.dans <= 7);
    const rendreV = (r) => <RangeeV3Vente key={r.cle} r={r} Photo={Photo} onOuvrir={setChoisie}/>;
    return (
      <>
        <Page titre={tr('vn.titre')} attrs={{ 'data-vn': 'ventes', 'data-vn-onglet': m.onglet, 'data-vn-v3': '', 'data-vn-v4': '' }}
          recherche={cherche ? <ChampRecherche valeur={q} onChange={setQ} placeholder={tr('v2v.rechercher')} libelle={tr('v2v.rechercher')} onScanner={g.retrouver} attrs={{ 'data-vn-champ': '' }}/> : null}>
          <div className="vq-cases-tel" data-vn-colle="" aria-busy={comptesPrets ? undefined : 'true'}>{segTel}</div>
          {surEnvoyer ? <div className="n-v4-col">
            {/* (9 déc.) Le bouton est là dès la 1re image (rien ne saute) ; ses nombres n'existent qu'une fois Ventes lu (« pas su » ≠ 0). */}
            <BoutonBlanc icone={<IconeV3 nom="imprimer"/>} onClick={peutImprimer ? (fp.imprimer || g.imprimer) : null}
              attrs={{ 'data-vn-plein': E.lu ? String(P.n || 0) : undefined, 'data-colis-barre-btn': 'imprimer', 'data-imprimer-prets': E.lu ? P.nVentes : undefined, 'data-impr-lot': P.nVentes, 'data-impr-retours-coches': P.nRetours,
                'aria-busy': P.occupe ? 'true' : undefined, title: P.raison ? tr('vn.plein.' + P.raison) : undefined }}>{libImprimer}</BoutonBlanc>
          </div> : null}
          {surEnvoyer ? <>
            {!E.lu && !E.rangs.length ? <Attente forme="rangees" n={5} vignette={50} titre/>
              : E.erreur && !E.rangs.length ? <Vide icone={<Icon name="cloudOff" size={40}/>} phrase={tr('v2v.erreur')}
                  action={g.relire ? <Bouton variante="texte" onClick={g.relire} attrs={{ 'data-vt-reessayer': '' }}>{tr('commun.reessayer')}</Bouton> : null}/>
              : !E.rangs.length ? <Vide icone={<Icon name="box" size={40}/>} phrase={tr('v2v.vide.envoyer')}/>
              : <>
                {presses.length ? <div className="n-v4-col" data-vn-v4-section="presses"><Lab>{tr('v4.vn.avantDemain', { n: presses.length.toLocaleString() })}</Lab></div> : null}
                {presses.length ? <ListeGroupee attrs={{ 'data-vn-liste': 'envoyer', 'data-vn-n': String(eRangsP.length), 'data-vn-v4-liste': 'presses', 'data-fp-filtre': filtreP ? effP : undefined }}>
                  <ParPaquets items={presses} rendre={rendreV}/>
                </ListeGroupee> : null}
                {ensuite.length || retoursTel ? <div className="n-v4-col" data-vn-v4-section="ensuite"><Lab>{tr(semaine ? 'v4.vn.semaine' : 'v4.vn.ensuite', { n: ensuite.length.toLocaleString() })}</Lab></div> : null}
                {ensuite.length || retoursTel ? <ListeGroupee attrs={presses.length ? { 'data-vn-v4-liste': 'ensuite' } : { 'data-vn-liste': 'envoyer', 'data-vn-n': String(eRangsP.length), 'data-vn-v4-liste': 'ensuite', 'data-fp-filtre': filtreP ? effP : undefined }}>
                  <ParPaquets items={ensuite} rendre={rendreV}/>
                  {retoursTel}
                </ListeGroupee> : null}
                {!liste.length ? <Vide phrase={tr('v2v.vide.recherche', { q: q.trim() })}/> : null}
                {caches}
              </>}
            {!E.rangs.length && E.retours.length ? <ListeGroupee attrs={{ 'data-vn-retours': String(E.retours.length) }}>{retoursTel}</ListeGroupee> : null}
            {/* (10 déc. après-midi) « En cours » : sous les ventes à envoyer, celles EN ROUTE, puis les autres en cours (jamais cachées). */}
            {rRangsP && rRangsP.length ? <>
              <div className="n-v4-col" data-vn-v4-section="route"><Lab>{tr('vq.enRoute', { n: rRangsP.length.toLocaleString() })}</Lab></div>
              <ListeGroupee attrs={{ 'data-vn-liste': 'route-cours', 'data-vn-n': String(rRangsP.length) }}>
                <ParPaquets items={filtrerRangs(rRangsP, q)} rendre={(r) => <RangeeV3Vente key={r.cle} r={r} Photo={Photo} onOuvrir={setChoisie} route/>}/>
              </ListeGroupee>
            </> : null}
            {groupeAutres(false)}
          </> : null}
          {surRoute ? <>
            {avantRoute}
            {!R || !R.lu ? (R && R.erreur ? <Vide icone={<Icon name="cloudOff" size={40}/>} phrase={tr('v2v.erreur')}/> : <Attente forme="rangees" n={5} vignette={50} titre/>)
              : !R.rangs.length ? <Vide icone={<Icon name="truck" size={40}/>} phrase={tr('v2v.vide.route')}/>
              : <ListeGroupee attrs={{ 'data-vn-liste': 'route', 'data-vn-n': String(rRangsP ? rRangsP.length : R.rangs.length), 'data-fp-filtre': filtreP ? effP : undefined }}>
                  <ParPaquets items={rangs} rendre={(r) => <RangeeV3Vente key={r.cle} r={r} Photo={Photo} onOuvrir={setChoisie} route/>}/>
                  {!rangs.length ? <Vide phrase={tr('v2v.vide.recherche', { q: q.trim() })}/> : null}
                </ListeGroupee>}
          </> : null}
          {/* sous la liste (jamais au-dessus) : la note « à confirmer » et « données du … » */}
          {surEnvoyer && E.rangs.length ? <NoteAConfirmer rangs={rangs}/> : null}
          <DonneesDu flux={['ventes', 'commandes']}/>
          {accesVu ? <Feuille ouverte={feuilleAvant} onFermer={() => setFeuilleAvant(false)} titre={tr('vn.acces.titre')} detente="pleine" attrs={{ 'data-vn-acces-feuille': '' }}>
            <div className="n-vn-acces-corps" data-vn-acces-corps="">{avantA}</div>
          </Feuille> : null}
          {surEnvoyer ? apresListe : null}
          {relances}
          {children}
        </Page>
        {/* (9 déc., maquette v4 07) la vente ouverte : sa tête est DANS la page (rond retour, Messages, « ⋯ »), la barre de la page est cachée */}
        <PagePoussee ouverte={!!ouverte && cssV4} titre={ouverte && ouverte.num ? tr('natif.plaque.prefixe') + ' ' + ouverte.num : ouverte ? tr('vn.detail') : ''} libelleRetour={tr('vn.titre')} onRetour={() => setChoisie(null)}
          className="n-vn-v4-poussee" attrs={{ 'data-vn-detail': ouverte ? ouverte.cle : '', 'data-vn-v4-detail': '' }}>
          {ouverte ? <DetailVenteV4 r={ouverte} g={g} Icon={Icon} Logo={Logo} Photo={Photo} Generer={Generer} onRetour={() => setChoisie(null)}/> : null}
        </PagePoussee>
        {/* ⚠️ (9 déc., maquette v4 08 VALIDÉE) LE « ⋯ » DE VENTES : Toutes les ventes · Retours et litiges · Bordereaux · Imprimante · eBay, puis
            Carte de remerciement · Exporter les ventes. Le reste des outils d'avant (chercher, annulées, sans bordereau, scanner, stock, relier
            en série, bordereaux faits, plateformes, Menu) suit dans un troisième groupe : rien ne disparaît. */}
        <Feuille ouverte={feuilleGestes && cssV4} onFermer={() => setFeuilleGestes(false)} titre={tr('vn.titre')} detente="moitie" detentes={['moitie', 'pleine']} attrs={{ 'data-vn-v4-feuille': '' }}>
          <ListeGroupee className="n-v4a-liste n-vn-v4-plus" attrs={{ 'data-vn-v4-plus': '1' }}>
            <LigneListe fin="chevron" icone={<IconeV3 nom="colis" taille={18}/>} titre={tr('v4v.toutes')} onClick={fg(() => g.onglet && g.onglet('toutes'))} attrs={{ 'data-vn-v4-toutes': '' }}/>
            {accesVu ? <LigneListe fin="chevron" icone={<IconeV3 nom="retour" taille={18}/>} titre={tr('v4v.retours')} valeur={nAccesV3 - nAnnul > 0 ? (nAccesV3 - nAnnul).toLocaleString() : ''} onClick={() => { setFeuilleGestes(false); setFeuilleAvant(true); }}
              attrs={{ 'data-vn-acces': '', 'data-vn-acces-ouvrir': '', 'data-vn-acces-n': String(nAccesV3) }}/> : null}
            <LigneListe fin="chevron" icone={<IconeV3 nom="doc" taille={18}/>} titre={tr('v4v.bordereaux')} valeur={P.n > 0 ? P.n.toLocaleString() : ''} onClick={fg(g.choisir)}
              attrs={{ 'data-lot-ouvrir': '1', 'data-impr-autres': String(E.autres || 0), title: E.exclus ? tr('impr.exclu.choisir', { liste: E.exclus }) : undefined }}/>
            <LigneListe fin="chevron" icone={<IconeV3 nom="imprimer" taille={18}/>} titre={tr('v4v.imprimante')} valeur={tr('v4v.fmt.' + (E.format === 'thermique' || E.format === 'planche4' ? E.format : 'normale'))} onClick={fg(g.format)} attrs={{ 'data-impr-format': E.format }}/>
            {g.sections ? <LigneListe fin="chevron" icone={<IconeV3 nom="stats" taille={18}/>} titre={Logo && Logo.nom ? Logo.nom('ebay') : 'eBay'} valeur={tr('v4v.ebayVal')} onClick={() => { setFeuilleGestes(false); setFeuilleEbay(true); }} attrs={{ 'data-vn-v4-ebay': '' }}/> : null}
          </ListeGroupee>
          {g.carteMerci || g.exporter ? <ListeGroupee className="n-v4a-liste n-vn-v4-plus">
            {g.carteMerci ? <LigneListe fin="chevron" icone={<IconeV3 nom="message" taille={18}/>} titre={tr('confort.merci.lib')} onClick={fg(g.carteMerci)} attrs={{ 'data-vn-v4-carte': '' }}/> : null}
            {g.exporter ? <LigneListe fin="chevron" icone={<IconeV3 nom="externe" taille={18}/>} titre={tr('v4v.exporter')} onClick={fg(g.exporter)} attrs={{ 'data-vn-v4-exporter': '' }}/> : null}
          </ListeGroupee> : null}
          <ListeGroupee className="n-v4a-liste n-vn-v4-plus" attrs={{ 'data-vn-v3-outils': '', 'data-vn-outils': '' }}>
            <LigneListe fin="chevron" icone={<IconeV3 nom="loupe" taille={18}/>} titre={tr('v2v.rechercher')} onClick={() => { setFeuilleGestes(false); setCherche(true); }} attrs={{ 'data-vn-v3-chercher': '' }}/>
            <LigneListe fin="chevron" icone={<IconeV3 nom="retour" taille={18}/>} titre={tr('vv.seg.annulees')} valeur={NL.annulees ? NL.annulees.toLocaleString() : ''} onClick={() => { setFeuilleGestes(false); g.onglet('annulees'); }} attrs={{ 'data-vn-v4-annulees': '' }}/>
            {surEnvoyer && filtreSans ? <LigneListe fin="chevron" icone={<IconeV3 nom="imprimer" taille={18}/>} titre={tr('vt.sansTout')} onClick={() => { setFeuilleGestes(false); setSeulSans(false); }} attrs={{ 'data-vn-sans-ligne': String(nSansP), 'data-vn-sans-filtre': '1' }}/> : null}
            {surEnvoyer && nSansP > 0 && !filtreSans ? <LigneListe fin="chevron" icone={<IconeV3 nom="imprimer" taille={18}/>} titre={tr('vt.sansCourt', { n: nSansP })}
              onClick={() => { setFeuilleGestes(false); setSeulSans(true); }} attrs={{ 'data-vn-sans-ligne': String(nSansP), 'data-vn-sans-filtre': '0', 'data-vn-sans-plus': '' }}/> : null}
            <LigneListe fin="chevron" icone={<IconeV3 nom="scan" taille={18}/>} titre={tr('sv.scanner.envoi')} onClick={fg(g.scanner)} attrs={{ 'data-vn-outil': 'scanner' }}/>
            {g.stock ? <LigneListe fin="chevron" icone={<IconeV3 nom="maison" taille={18}/>} titre={tr(g.stock.n > 1 ? 'vn.o.stockN' : 'vn.o.stock1')} onClick={fg(g.stock.ouvrir)} attrs={{ 'data-colis-stock': String(g.stock.n) }}/> : null}
            {g.serieRelier ? <LigneListe fin="chevron" icone={<IconeV3 nom="lien" taille={18}/>} titre={tr('la.serie.entree')} valeur={g.serieRelier.n.toLocaleString()} onClick={fg(g.serieRelier.ouvrir)} attrs={{ 'data-vn-serie-relier': String(g.serieRelier.n) }}/> : null}
            {g.bordsFaits ? <LigneListe fin="chevron" icone={<IconeV3 nom="doc" taille={18}/>} titre={tr('vn.o.bordsFaits', { n: g.bordsFaits.n })} valeur={tr(g.bordsFaits.ouvert ? 'vn.o.masquer' : 'vn.o.voir')} onClick={fg(g.bordsFaits.basculer)}
              attrs={{ 'data-bords-faits': String(g.bordsFaits.n), 'data-bords-faits-voir': '', 'aria-expanded': g.bordsFaits.ouvert ? 'true' : 'false' }}/> : null}
            <LigneListe fin="chevron" icone={<IconeV3 nom="points" taille={18}/>} titre={tr('v4.menu')} onClick={() => { setFeuilleGestes(false); try { window.dispatchEvent(new CustomEvent('vrm:v4-menu')); } catch (_) {} }} attrs={{ 'data-v4-vers-menu': '', 'data-vn-v4-menu': '' }}/>
          </ListeGroupee>
          {barre ? <div className="n-vn-v3-barre" data-vn-v3-barre="">{barre}</div> : null}
        </Feuille>
        {g.sections ? <Feuille ouverte={feuilleEbay && cssV4} onFermer={() => setFeuilleEbay(false)} titre={Logo && Logo.nom ? Logo.nom('ebay') : 'eBay'} detente="moitie">
          <ListeGroupee className="n-v4a-liste" attrs={{ 'data-tache-sections': 'ebay' }}>
            {g.sections.map((x) => <LigneListe key={x.cle} titre={x.libelle} fin="chevron" onClick={() => { setFeuilleEbay(false); if (x.onClick) x.onClick(); }} attrs={{ 'data-tache-section-entree': x.cle }}/>)}
          </ListeGroupee>
        </Feuille> : null}
        {plateforme ? <Feuille ouverte={feuillePlateforme} onFermer={() => setFeuillePlateforme(false)} titre={tr('vn.plateformes')} detente="moitie">
          <Groupe>{plateforme.options.map((o) => <Rangee key={o.cle} titre={o.libelle} fin={o.cle === plateforme.cle ? 'coche' : null} onClick={() => { setFeuillePlateforme(false); plateforme.onChoisir(o.cle); }} attrs={{ 'data-vn-plateforme-choix': o.cle }}/>)}</Groupe>
        </Feuille> : null}
      </>
    );
  }
  return (
    <>
      <Page titre={tr('vn.titre')} plein={plein} avantRecherche={barreHaut} attrs={{ 'data-vn': 'ventes', 'data-vn-onglet': m.onglet, 'data-vn-fsc': barreHaut ? '' : undefined }}
        recherche={!surListe ? <ChampRecherche valeur={q} onChange={setQ} placeholder={tr('v2v.rechercher')} libelle={tr('v2v.rechercher')} onScanner={g.retrouver} attrs={{ 'data-vn-champ': '' }}/> : null}>
        {/* (20 nov.) Le segmenté reste collé sous la barre de titre, sur un fond opaque : jamais caché, rien ne passe dessus. */}
        <div className="n-vn-colle" data-vn-colle="">{segment}</div>
        <DonneesDu flux={['ventes', 'commandes']}/>
        {/* (21 nov., capture iPhone de Julien : « À RÉGLER · 2 », « RETOURS ET LITIGES · 10 », « RETOURS À IMPRIMER » en titres empilés)
            Au téléphone : UNE ligne d'accès discrète, qui ouvre une feuille avec « À régler » et « Retours et litiges » (les mêmes blocs,
            les mêmes gestes, ouverts). Les retours à IMPRIMER rejoignent la liste des colis (ils partent avec le même plein). */}
        {/* (8 déc., ventes-moins-texte) « À régler et retours », « N sans bordereau » et « ⋯ » : UNE ligne de boutons (`Raccourci`). */}
        {accesVu || (surEnvoyer && E.rangs.length > 0) ? <div className="n-vn-raccourcis" data-vn-raccourcis="">
          {accesVu ? <Raccourci icone={<Icon name="check" size={18}/>} titre={tr('vn.acces.court')} n={String(nRegler + nRetoursAvant + nAnnul)} ton={presseRegler ? 'ambre' : ''} onClick={() => setFeuilleAvant(true)}
            attrsCadre={{ 'data-vn-acces': '' }} attrs={{ 'data-vn-acces-ouvrir': '', 'data-vn-acces-n': String(nRegler + nRetoursAvant + nAnnul), 'aria-label': joint(tr('vn.acces.titre'), nRegler > 0 ? tr('vn.acces.regler', { n: nRegler }) : '', nRetoursAvant > 0 ? tr('vn.acces.retours', { n: nRetoursAvant }) : '', nAnnul > 0 ? tr('fsc.annulees.entree') + ' · ' + nAnnul : '') }}/> : null}
          {surEnvoyer && E.rangs.length > 0 && nSansP > 0 ? <Raccourci icone={<Icon name="printer" size={18}/>} ton="ambre" titre={filtreSans ? tr('vt.sansTout') : tr('vt.sansCourt', { n: nSansP })}
            onClick={() => setSeulSans(!filtreSans)} attrsCadre={{ 'data-vn-sans-ligne': String(nSansP) }} attrs={{ 'data-vn-sans-filtre': filtreSans ? '1' : '0', 'aria-pressed': filtreSans ? 'true' : 'false' }}/> : null}
          {surEnvoyer && E.rangs.length > 0 ? <span className="n-vn-raccourcis-fin">{actionPlateforme}</span> : null}
        </div> : null}
        {accesVu ? <Feuille ouverte={feuilleAvant} onFermer={() => setFeuilleAvant(false)} titre={tr('vn.acces.titre')} detente="pleine" attrs={{ 'data-vn-acces-feuille': '' }}>
            <div className="n-vn-acces-corps" data-vn-acces-corps="">{avantA}</div>
          </Feuille> : null}
        {surEnvoyer ? <>
          {!E.lu && !E.rangs.length ? <Attente forme="rangees" n={5} vignette={56} titre/>
            : E.erreur && !E.rangs.length ? <Vide icone={<Icon name="cloudOff" size={40}/>} phrase={tr('v2v.erreur')}
                action={g.relire ? <Bouton variante="texte" onClick={g.relire} attrs={{ 'data-vt-reessayer': '' }}>{tr('commun.reessayer')}</Bouton> : null}/>
            : !E.rangs.length ? <Vide icone={<Icon name="box" size={40}/>} phrase={tr('v2v.vide.envoyer')}/>
            : <>
              <NoteAConfirmer rangs={rangs}/>
              {/* (7 déc.) l'échéance commune dans la ligne d'en-tête de la liste (« 6 cochés · Date limite : à vérifier ») : aucune ligne de plus */}
              <Groupe titre={communEchTel ? joint(teteListe, tr('vt.limiteCommune', { t: communEchTel })) : pointAVerifierTel ? <>{teteSeule ? '' : teteListe + ' · '}<span className="n-vn-legende" data-vn-legende-a-verifier={String(nAVerifierTel)}><PointDit texte={tr('vn.aVerifier.point')}/>{tr('vn.aVerifier.n', { n: nAVerifierTel })}</span></> : teteSeule ? '' : teteListe}
                niveau={teteSeule && !communEchTel && !pointAVerifierTel ? 2 : 0} action={pointAVerifierTel ? <Pourquoi attrs={{ 'data-vn-pourquoi-a-verifier': '' }}>{tr('vn.aVerifier.pourquoi')}</Pourquoi> : null} attrs={{ 'data-vn-limite-commune': communEchTel || undefined, 'data-vn-liste': 'envoyer', 'data-vn-n': String(eRangsP.length), 'data-vn-affiche': nEnvP == null ? '' : String(nEnvP), 'data-fp-filtre': filtreP ? effP : undefined }}>
                <ParPaquets items={filtreSans ? sansVus : rangs} rendre={(r) => <RangeeColis key={r.cle} r={r} g={g} Icon={Icon} Photo={Photo} choisie={!!ouverte && ouverte.cle === r.cle} onOuvrir={setChoisie} communEch={communEchTel} pointAVerifier={pointAVerifierTel} sansDit={nSansP > 0}/>}/>
                {!rangs.length ? <Vide phrase={tr('v2v.vide.recherche', { q: q.trim() })}/> : null}
                {retoursTel}
              </Groupe>{caches}</>}
          {!E.rangs.length && filtre ? <Groupe nu>{filtre}</Groupe> : null}
          {!E.rangs.length && E.retours.length ? <Groupe titre={tr('vn.retours')} attrs={{ 'data-vn-retours': String(E.retours.length) }}>{retoursTel}</Groupe> : null}
          {apresListe}
        </> : null}
        {surRoute ? <>
          {avantRoute}
          {!R || !R.lu ? (R && R.erreur ? <Vide icone={<Icon name="cloudOff" size={40}/>} phrase={tr('v2v.erreur')}/> : <Attente forme="rangees" n={5} vignette={56} titre/>)
            : !R.rangs.length ? <Vide icone={<Icon name="truck" size={40}/>} phrase={tr('v2v.vide.route')}/>
            : <Groupe titre={joint(tr('vv.seg.route'), phraseP)} action={actionPlateforme} attrs={{ 'data-vn-liste': 'route', 'data-vn-n': String(rRangsP ? rRangsP.length : R.rangs.length), 'data-fp-filtre': filtreP ? effP : undefined }}>
                <ParPaquets items={rangs} rendre={(r) => <RangeeRoute key={r.cle} r={r} Icon={Icon} Photo={Photo} choisie={!!ouverte && ouverte.cle === r.cle} onOuvrir={setChoisie}/>}/>
                {!rangs.length ? <Vide phrase={tr('v2v.vide.recherche', { q: q.trim() })}/> : null}
              </Groupe>}
        </> : null}
        {surListe && filtre ? <Groupe nu>{filtre}</Groupe> : null}
        {/* (22 nov.) « À relancer » au téléphone : son groupe à lui (replié), APRÈS la liste — il se lit à part, et posé
            au-dessus il poussait les colis vers le bas en arrivant (banc couches-chargement, décalage 0,17). */}
        {relances}
        {children}
      </Page>
      <PagePoussee ouverte={!!ouverte || (volet && !surListe)} titre={ouverte && ouverte.num ? tr('natif.plaque.prefixe') + ' ' + ouverte.num : ouverte ? tr('vn.detail') : ''} libelleRetour={tr('vn.titre')} onRetour={() => setChoisie(null)}
        attrs={{ 'data-vn-detail': ouverte ? ouverte.cle : '' }}>
        {ouverte ? <DetailVente r={ouverte} g={g} Icon={Icon} Logo={Logo} Photo={Photo} Generer={Generer}/> : <Vide icone={<Icon name="box" size={40}/>} phrase={tr('vn.detailVide')}/>}
      </PagePoussee>
      <Feuille ouverte={feuilleGestes} onFermer={() => setFeuilleGestes(false)} titre={tr('v2v.outils.titre')} detente="moitie" detentes={['moitie', 'pleine']}>
        {/* (19 nov., décision de Julien « 4 oui ») « Préparer mes colis », « Je dépose », la tournée et « Emballer » sont RETIRÉS :
            le dépôt est constaté par le suivi du transporteur (aExpedier, statut lu). Restent le format, le choix du lot, le scanner. */}
        {corpsOutils}
      </Feuille>
      {plateforme ? <Feuille ouverte={feuillePlateforme} onFermer={() => setFeuillePlateforme(false)} titre={tr('vn.plateformes')} detente="moitie">
        <Groupe>{plateforme.options.map((o) => <Rangee key={o.cle} titre={o.libelle} fin={o.cle === plateforme.cle ? 'coche' : null} onClick={() => { setFeuillePlateforme(false); plateforme.onChoisir(o.cle); }} attrs={{ 'data-vn-plateforme-choix': o.cle }}/>)}</Groupe>
      </Feuille> : null}
    </>
  );
}
