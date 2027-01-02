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
import { nomSecable } from '../../nomSecable.jsx';
import React from 'react';
import { observerTaille } from '../../tailleObservee.js';   // (1er janv., banc toucher-webkit W2) le rappel écrit la mise en page : à l'image suivante, sinon « ResizeObserver loop »
// (23 déc., ebay-parite, chantier 1) Les bordereaux eBay « à la suite » : la feuille, chargée au toucher.
const BordereauxEbaySuite = lazySur(() => import('../../ebay/BordereauxEbaySuite.jsx'));
import { categorieVente } from '../../ventesEcran.js';
import { MarqueNouveau, useNouveautes } from '../../vu/Nouveaute.jsx';   // (21 déc.) « Nouveau » : une vente captée pas encore vue
import ArriveeBordereau from '../../colis/ArriveeBordereau.jsx';   // (21 déc., moment 8) l'arrivée d'un bordereau capté
import { AnneauDelai } from '../AnneauDelai.jsx';   // (17 déc.) le délai d'envoi en anneau
import { DELAI_EXPEDITION_J } from '../../../api/_lib/limite-envoi.js';
import { montant } from '../../format.js';
import { useBaseKO } from '../../baseJoignable.js';   // (17 déc., etats-erreur) base injoignable ⇒ « — », jamais un squelette sans fin
import { useRienLuDit } from '../../rienLu.js';
import { VideRienLu } from '../../premiersPas/VideRienLu.jsx';   // (1er janv., v25) relié mais rien de lu ≠ lecture ratée
import { tr, localeCourante, date as dateLangue } from '../../i18n/index.js';
import { lienConvVente } from '../../ventes/modeleVentes.js';
import { cibleRangVente } from '../../cibleNotif.js';   // (31 déc., v19) une notification ouvre SA vente
import { allerOnglet } from '../../guides/premiereFois.js';   // (22 déc.) un écran vide mène au geste
import { lireEspacePage } from '../../navigation/espaces.js';
// ⚠️ (29 déc., Julien : « Quand j'appuie sur les ventes eBay ça me ramène sur Vinted, en plus j'ai même pas vendu sur eBay ») Dans l'espace
// eBay, un écran vide dit SON vide (« Aucune vente eBay pour l'instant ») et son geste mène à eBay · Annonces — jamais à Annonces (Vinted).
const dansEbay = () => { const e = lireEspacePage().espace; return !!(e && e.site === 'ebay'); };
const videPhrase = (cle) => (dansEbay() ? tr('ebm.ventes.aucunePourLInstant') : tr(cle));
// (1er janv. 2027) Un compte pas lu : « Rien à envoyer » n'est pas su (§5) ⇒ le compte est nommé, et le geste ouvre Vinted.
export const OuvrirVintedPasLu = () => <Bouton variante="teinte" onClick={() => { try { window.open('https://www.vinted.fr', '_blank', 'noopener'); } catch (_) {} }} attrs={{ 'data-vide-geste': 'vinted', 'data-vide-pas-lu': '' }}>{tr('dg.g.ouvrirVinted')}</Bouton>;
export const pasLusDe = (m) => (!dansEbay() && m && Array.isArray(m.comptesPasLus) ? m.comptesPasLus : []);
export const videEnvoyer = (m) => { const l = pasLusDe(m); return l.length ? tr('dg.comptes.titre', { n: l.length, comptes: l.join(', ') }) : videPhrase('v2v.vide.envoyer'); };
const videAller = () => (dansEbay() ? allerOnglet('plat_ebay&section=annonces') : allerOnglet('annonces'));
const videGeste = () => (dansEbay() ? tr('ebm.ventes.voirAnnoncesEbay') : tr('gpf.vide.annonces'));
import { nomFormatImpression } from '../../impression/nomFormat.js';   // (9 déc., lot thermique-imprimante) le VRAI papier
import { AlerteFeuille, ListeGroupee, LigneListe, IconeV3, Tuiles, Tuile } from '../v3.jsx';
import { PileLot, TitreLot } from '../ArticlesLot.jsx';   // (29 déc., vente-lot) la rangée d'un lot : photos côte à côte, ses deux articles en titre
const PlaqueLot = ({ n }) => <span className="n-v3-n" data-vn-plaque="">{n}</span>;
import { Page, PagePoussee, ChampRecherche, Groupe, Rangee, Vignette, Plaque, Bouton, BoutonIcone, Segmente, Vide, Attente, Faits, Fait, Feuille, ContexteCoque, poserIcone, iconePosee } from '../index.js';
import { filtrerRangs, rangChoisi, statutRangee } from '../../ventes/modeleVentes.js';
import { lazySur } from '../../chargementSur.js';
const VentesBureau = lazySur(() => import('./VentesBureau.jsx'));   // (10 déc.) l'ordinateur seulement
import { useNombresListeVentes } from '../../ventes/nombresListeVentes.js';   // (5 déc.) « Toutes » et « Annulées » : leurs nombres
import { NoteAnnuleesParToi } from '../../ventes/AnnulationNotes.jsx';   // (17 déc., lot-annule) « 1 vente annulée par toi »
import NoteVentesPasRelues from '../../ventes/NoteVentesPasRelues.jsx';   // (11 déc., urgence ventes) « Ventes de … lues le … »
import { Pourquoi } from '../Actions.jsx';   // (30 nov.) « Pourquoi ? » du bordereau eBay prépayé
import BoutonScannerColis from '../../scanner/BoutonScannerColis.jsx';   // (21 déc., scanner-colis) « Scanner » dans l'en-tête de « À envoyer »
import { PhotosPreuve, gestePhotoPreuve } from '../../PhotosPreuve.jsx';   // (9 déc., lot photo-preuve) « Photo du colis »
import { useOrdinateur } from '../Coque.jsx';
import { FermeAuRetourUi } from '../../ui/retour.jsx';
import { Pastille } from '../Pastille.jsx';
import { NoteMembreVu } from '../../NoteMembreVuApp.jsx';   // (17 déc., capte-tout) la note de l'acheteur vu sur vinted.fr, par SON identifiant
import { AvatarPersonne } from '../../messages/AvatarPersonne.jsx';   // (11 déc., vestiaire-egalite) l'acheteur Vestiaire : photo ou initiales
import { LogoTransporteur } from '../../PastilleTransporteur.jsx';
import { nomDuTransporteur } from '../../transporteursVisuels.js';
import { LogoSite } from '../LogoSite.jsx';   // (20 nov. soir) tout est mélangé : le logo du site de chaque vente
import { celluleAchat, GestesAchat } from './celluleAchat.jsx';
import { morceauxMarqueTaille } from '../../ventes/marqueTaille.js';
import '../ventes-lisibles.css';
import '../refonte-tel.css';   // (26 déc.) la refonte du téléphone : arrive avec l'écran
import '../refonte-tel-fiches.css';
import TeteRoute from '../../ventes/TeteRoute.jsx';   // (31 déc., v19-ventes) la tête d'« En route » : ces colis-là, l'argent attendu de ces ventes-là
import SousVente, { TitreVente } from '../../ventes/SousVente.jsx';
import ChoixPeriode from '../../ventes/ChoixPeriode.jsx';
import { lireEnRoute, etapeEffective, etapeRoute, raisonRoute } from '../../ventes/enRoute.js';
import { ChoixComptesVentes } from '../../ventes/ChoixComptes.jsx';
import { AttenteListe } from '../panneau/AttenteListe.jsx';
import { AttenteSuite } from '../../Squelette.jsx';   // (27 déc.) la liste qui se lit garde la forme du démarrage
import { useARegler } from '../../designV2/useARegler.js';
import { groupesDe, atelierCompleter } from '../../designV2/aRegler.js';
import { ligneGenerable } from '../../bordereaux/genererRegle.js';   // (30 déc., lot genbord) « Générer » sur la rangée   // (21 nov.) vignettes lisibles, titre entier, gestes de l'achat
import { ParPaquets } from '../../composants/ParPaquets.jsx';
import { AchatRangee, LiensVente, relierDans } from './liensVente.jsx';
import BoutonRelie from '../BoutonRelie.jsx';
import { HerosLot, ColisLot, TuilesLot } from '../FicheLot.jsx';   // (30 déc., v18-lotapp2) la fiche d'un lot : héros + une rangée par article, chacune son achat   // (7 déc.) « Relié » : une information de la rangée   // (2 déc.) « Relier un achat » / « Relié » sur la rangée ; l'annonce reliée seule (identité)
import { MetaVente, useAchatRange } from './rangeeVente.jsx';   // (25 nov., ventes-rangee) la rangée compacte
import { texteCommun, PointDit } from '../texteCommun.jsx';   // (7 déc., telephone-moins-texte) la même échéance UNE fois
import { demanderOuEst } from '../../ouEstLaPaire.js';
import { nombreAChercher, allerChercher } from '../../allerChercher.js';   // (4 déc., stock-simple) « Aller chercher N » après « Imprimer »   // (1er déc., lot ou-est-la-paire) « Où est-elle ? » en très grand
import { StatutsChoix, formeStatuts } from '../StatutsChoix.jsx';   // (18 déc.) maquettes « statuts » à choisir
import { FiltrePlateformes, useFiltrePlateforme, filtreTableau, phraseFiltre, usePasLus, useFiltreSites, useFiltreComptes, BarreSitesComptes, CachesParFiltre, texteFiltre } from '../FiltrePlateformes.jsx';   // (25 nov.) « Toutes · Vinted · Leboncoin… » de l'onglet
import { TOUTES, nombresPlateformes, optionsPlateformes, choixEffectif, filtrerPlateforme, optionsSites, sitesEffectifs, filtrerSites, optionsComptes, comptesEffectifs, filtrerComptes } from '../../filtrePlateforme.js';
import { DonneesDu, useIncidentsFraicheur } from '../../DonneesDu.jsx';
import { dateDonneesDu } from '../../fraicheurIncidents.js';
import { jourParis } from '../../dateParis.js';
import { GuichetDepot } from '../GuichetDepot.jsx';   // statique exprès : la feuille doit s'ouvrir HORS LIGNE au dépôt (un morceau à charger pourrait manquer)   // (9 déc., envois sans impression) le QR de dépôt, en grand   // (1er déc., garde-fraicheur) « données du 23 nov. » quand la lecture des ventes est cassée
import { BoutonBlanc, Lab, useGlisseAction, titreTailleColle, GrandChiffre } from '../v4.jsx';   // (9 déc.) la maquette v4 au téléphone
import { useCalculsEtat, ChiffreFerme } from '../../abonnement/ChiffreFerme.jsx';   // (26 déc.) somme et bénéfice hors offre : un cadenas
import { formaterMontantEbay } from '../../montantsEbay.js';
import { montantAExpedier, texteMontant, autresDevises } from '../../ventes/montantAExpedier.js';   // (17 déc.) « À envoyer · 18 · 612 € »
import { rondSelection, motChoix } from '../../ventes/choixBordereaux.js';   // (11 déc.) le rond de sélection d'« À envoyer » au téléphone
import { chargerCssTelEbay } from '../../ebay/cssTelEbay.js';   // (1er janv. 2027) Commandes eBay au téléphone : SA feuille, à la demande
import { chargerCssArgentV4 } from '../cssArgentV4.js';   // (9 déc.) la feuille v4 à la demande (budget de vitesse)
import { montrerChoisi, suivreBords } from '../defileChoisi.js';   // (15 déc., ventes-iphone)
import RembAchat from '../RembAchat.jsx';   // (16 déc., lot litiges-cout) « 20 € − 5 € remboursés = 15 € »
import { CompteV4 } from '../CompteV4.jsx';   // (9 déc.) un compte = photo ronde + pseudo   // (9 déc., v4 07/08) la fiche d'une vente et la feuille « ⋯ » au téléphone
import { IconeCompte } from '../RangeeArticle.jsx';   // (18 déc., rangees-articles) la silhouette du compte, comme Kops

// (17 déc., capte-tout) La note de l'acheteur d'une vente Vinted, vue quand il a ouvert SA page sur vinted.fr : trouvée par la
// conversation de la vente (son compte + son n°) ⇒ l'identifiant du membre ⇒ `harvest_{uid}_membres.notes`. Jamais par le pseudo ;
// jamais vu ⇒ le composant ne rend rien (la ligne vide se replie, `:empty`).
const noteAcheteurVu = (r) => {
  const uid = r && r.site === 'vinted' && /^vinted:\d+$/.test(String(r.compteCle || '')) ? String(r.compteCle).slice(7) : '';
  return uid && r.conv ? <NoteMembreVu uid={uid} conv={r.conv}/> : null;
};
export const joint = (...x) => x.filter(Boolean).join(' · ');
// La photo d'une rangée : la <PhotoVinted> de l'app quand elle est passée (sans référent, relais de l'extension quand l'adresse
// Vinted a expiré — sinon le CDN refuse et la vignette restait un carré vide), sinon l'icône dessinée.
// (30 déc., v18-lotapp — « je vois que le premier article ») Une vente en LOT : partout où sa vignette paraît (rangée, « En route »,
// fiche, volet de l'ordinateur), les photos de SES articles empilées — jamais la seule photo du premier.
const vignette = (r, Photo, taille = 56) => r && r.lot ? <PileLot lot={r.lot} PhotoVinted={Photo} taille={taille}/> : <Vignette src={r.photo || ''} alt="" taille={taille} image={r.photo && Photo ? <Photo src={r.photo} alt="" loading="lazy" decoding="async"/> : null}/>;
// (21 nov., Julien : « les icônes devant […] beaucoup trop petit, il n'y a même pas le nom de la paire en entier avec la taille »)
// « Marque · T42 » sous le titre : la marque LUE (ou écrite dans le titre, pour l'affichage seulement — jamais une identité) et la taille.
// « rien en double » : ce que le titre dit déjà (la marque, la taille) ne se répète pas (src/ventes/marqueTaille.js).
const marqueTailleM = (r) => morceauxMarqueTaille(r, (t) => tr('vv.taille', { t }));
export const marqueTaille = (r) => joint(...marqueTailleM(r));

// La date limite en mots : LUE ⇒ « avant le 22 nov. · dans 3 j » ; ESTIMÉE ⇒ « vers le 22 nov. » (jamais « en retard », §5).
// (5 déc., D1) Une vente sans N° : « Attente Vinted » pour une vente VINTED seulement (son N° viendra de la lecture de Vinted) ;
// une vente Leboncoin, Vestiaire ou eBay sans N° le dit sans nommer un autre site (« Sans N° »).
// (14 déc., Julien : « attente Vinted ça veut rien dire ») « N° ? » partout, à côté du titre de la vente (le tampon écrit
// « <titre> · N° ? ») ; les attributs gardent l'état (Vinted ou autre site).
export const attenteNum = (r) => (r && r.site && r.site !== 'vinted'
  ? <span key="attente-num" className="n-vr-attente" data-vl-sans-num={r.site}>{tr(r.numPasSur ? 'vn.numAVerifier' : 'tampons.apx.numQ')}</span>
  : <span key="attente-vinted" className="n-vr-attente" data-vl-attente-vinted="">{tr(r && r.numPasSur ? 'vn.numAVerifier' : 'tampons.apx.numQ')}</span>);

// La même rangée à envoyer, sans N° : le geste, en gras ; les attributs de l'état (Vinted ou autre site) restent.
const numAPoser = (r) => <span key="num-a-poser" className="n-vr-attente n-vt-limite" data-vt-ambre="1" data-vn-num-a-poser={r.site || 'vinted'}
  {...(r.site && r.site !== 'vinted' ? { 'data-vl-sans-num': r.site } : { 'data-vl-attente-vinted': '' })}>{tr(r.numPasSur ? 'vn.numAVerifier' : 'vn.numAPoser')}</span>;

// (22 déc. soir, regard revendeur — friction 3) Les ventes eBay à envoyer sans étiquette rangée (l'étiquette gérée par eBay se prend
// chez eBay, §2.8) et le lien qui y mène : une seule ⇒ SA page d'expédition ; plusieurs ⇒ « à expédier » chez eBay (même domaine).
export function ebaySansEtiquetteDe(rangs) {
  const liste = (rangs || []).filter((r) => r && !r.bordExiste && r.gestes && r.gestes.lien && r.gestes.lien.sorte === 'etiquette-ebay' && r.gestes.lien.url);
  if (!liste.length) return { liste, lien: '' };
  if (liste.length === 1) return { liste, lien: liste[0].gestes.lien.url };
  let h = 'www.ebay.fr'; try { h = new URL(liste[0].gestes.lien.url).host || h; } catch (_) { /* défaut */ }
  return { liste, lien: `https://${h}/sh/ord/?filter=status:AWAITING_SHIPMENT` };
}

export function texteEcheance(e) {
  if (!e) return '';
  if (e.code !== 'date') return e.texte;
  if (e.sorte === 'estimee') return tr('v2v.versLe', { date: e.texte });
  return joint(tr('vv.ech.avantLe', { date: e.texte }), e.dans ? tr('vv.ech.dans', { n: e.dans }) : '');
}
export const textePlace = (p) => (p ? tr('vv.ou.court', { meuble: p.nom || tr('vv.ou.meuble'), r: p.rangee, c: p.colonne }) : '');
const texteBordereau = (b) => (b === 'imprime' ? tr('vv.bord.imprime') : b === 'attente' ? tr('v2v.sansBordereau') : '');

// (20 nov., Julien sur sa capture de Ventes à l'ordinateur : « fais comme Vintex et comme l'extension avec les transporteurs »)
// LE TRANSPORTEUR d'une rangée : son LOGO (src/transporteursVisuels.js, le même que le panneau « Commandes » de l'extension)
// et son nom ; pas su ⇒ rien (le tableau écrit « — »), jamais une marque devinée.
export const logoTr = (r, taille = 24) => (r && r.transporteurCle ? <LogoTransporteur cle={r.transporteurCle} taille={taille}/> : null);
// L'ÉTIQUETTE d'état (« À expédier » ambre ; « En route », « Livrée », « Terminée » neutres) — `statutRangee`, aucune règle neuve.
// (4 déc.) LES MOTS DE LA RÈGLE (`commande.statut.*`, api/_lib/statut-commande.js) : les mêmes que la ligne « Toutes » et que le
// panneau de l'extension (avant : « À expédier » ici, « À envoyer » sur l'onglet et dans le panneau — audit-statut-commandes X4).
export const MOT_STATUT = { envoyer: 'commande.statut.a_expedier', verifier: 'commande.statut.a_verifier', route: 'commande.statut.en_route', livree: 'commande.statut.livree', terminee: 'commande.statut.finalisee' };
export const motStatut = (r) => tr(MOT_STATUT[statutRangee(r)] || 'tableau.vente.route');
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
const titreV4 = (r) => titreTailleColle(r && r.titre, r && r.taille, { debut: true });   // (28 déc.) une ligne au téléphone (src/natif/refonte-tel.css)   // (9 déc.) « Modèle · taille », la pièce partagée (src/natif/v4.jsx)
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
export function NoteAConfirmer({ rangs }) {
  const x = noteAConfirmer(rangs);
  if (!x) return null;
  // (8 déc., Julien : « l'écriture tu peux la mettre en pop up mais là ça gâche la vue ») UNE ligne courte ; l'explication et le
  // geste, mot pour mot, dans la feuille qu'elle ouvre.
  return <AlerteFeuille texte={tr('v3.alerte.aConfirmer', { n: x.n })} titre={x.titre}
    attrs={{ 'data-vn-note-a-confirmer': String(x.n), 'data-vn-note-comptes': x.comptes.join('|') }}
    pied={x.heures == null && !x.geste ? null : <Bouton variante="plein" onClick={() => { try { window.open('https://www.vinted.fr/my_orders/sold', '_blank', 'noopener'); } catch (_) {} }}>{tr('v3.alerte.ouvrirVentes')}</Bouton>}>
    <p data-vn-note-texte="">{x.texte}</p>{x.geste ? <p>{x.geste}</p> : null}</AlerteFeuille>;
}

// (10 déc., chargement-rapide — coordination, d'après la vidéo de Julien) LA LIGNE D'ÉTAT DE VENTES, EN TÊTE, À HAUTEUR RÉSERVÉE.
// « données du 23 nov. » était une note grise SOUS la liste (sa place dépendait de la longueur de la liste) : sur son téléphone, des
// comptes n'avaient plus leurs ventes relues depuis 17 jours (lu en base, `vrm_fraicheur`). La ligne dit maintenant, en tête, la chose
// la plus urgente — ventes pas relues (avec le geste : ouvrir ses ventes sur Vinted), sinon les ventes à confirmer — dans une place de
// 44 px (+ 12) quand elle parle.
// (12 déc., ventes-ligne-etat — Julien : une bande vide de 56 px entre « Imprimer » et « À envoyer » ressemble à une panne) RIEN À
// DIRE ⇒ la ligne se REFERME (`data-vn-ligne-etat="vide"`, hauteur 0, v3.css). La note « à confirmer » se décide sur les rangées
// elles-mêmes (elle arrive avec la liste, rien ne bouge) ; « données du … » arrive avec la lecture partagée de `vrm_fraicheur`
// (souvent déjà en mémoire) : si elle arrive après la liste, la liste descend UNE fois — plutôt qu'un trou permanent.
function LigneEtatVentes({ rangs }) {
  const l = useIncidentsFraicheur();
  const depuis = dateDonneesDu(l, ['ventes', 'commandes']);
  const inc = Array.isArray(l) ? l.find((i) => i && Array.isArray(i.flux) && i.flux.some((f) => f === 'ventes' || f === 'commandes')) : null;
  const nComptes = inc && Number(inc.comptes) > 1 ? Number(inc.comptes) : 0;
  let contenu = null;
  if (depuis != null) {
    const jour = dateLangue(depuis, { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' });
    contenu = <AlerteFeuille texte={nComptes ? tr('vn.perime.n', { n: nComptes, date: jour }) : tr('vn.perime', { date: jour })} titre={tr('vn.perime.titre')}
      attrs={{ 'data-vn-perime': jourParis(depuis), 'data-vn-perime-comptes': nComptes || undefined }}
      pied={<Bouton variante="plein" onClick={() => { try { window.open('https://www.vinted.fr/my_orders/sold', '_blank', 'noopener'); } catch (_) {} }}>{tr('v3.alerte.ouvrirVentes')}</Bouton>}>
      <p>{tr('vn.perime.pourquoi')}</p></AlerteFeuille>;
  } else if (Array.isArray(rangs) && rangs.length && noteAConfirmer(rangs)) contenu = <NoteAConfirmer rangs={rangs}/>;
  return <div className="n-vn-ligne-etat" data-vn-ligne-etat={contenu ? 'pleine' : 'vide'}>{contenu}</div>;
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
    // (17 déc., Julien : « la date limite comme ça ») LE DÉLAI EN ANNEAU quand les jours restants sont sus (lue ou estimée — « ≈ » et
    // pointillés) ; sinon la date courte d'avant. La date entière reste le nom accessible de l'anneau.
    r.echeance && r.echeance.jours != null ? <AnneauDelai key="limite" sorte="envoi" jours={r.echeance.jours} fenetre={DELAI_EXPEDITION_J} finMs={r.echeance.finMs} debutMs={r.echeance.debutMs} estimee={r.echeance.sorte === 'estimee'} date={r.echeance.texte}
      attrs={{ 'data-vt-limite-rangee': '', 'data-vt-anneau': '', 'data-vt-ambre': r.echeance.ambre ? '1' : undefined }}/> :
    ech ? (echPoint ? <PointDit key="limite" texte={ech} ambre={!!(r.echeance && r.echeance.ambre)} attrs={{ 'data-vt-limite-rangee': '', 'data-vt-limite-point': '', 'data-vt-ambre': r.echeance && r.echeance.ambre ? '1' : undefined }}/>
      : <span key="limite" className="n-vt-limite" data-vt-limite-rangee="" data-vt-ambre={r.echeance && r.echeance.ambre ? '1' : undefined}>{ech}</span>) : '',
    // (9 déc., lot ebay-heure-delai) eBay : le temps qui reste jusqu'à la date LUE (« Reste 1 j 4 h ») ; pas lue ⇒ rien ici.
    r.delai && r.delai.lu ? <span key="delai" className="n-vt-limite" data-vt-delai-ebay={String(r.delai.ms)}>{r.delai.texte}</span> : '', relieMorceau(r)];
  return (
    <Rangee
      vignette={vignette(r, Photo, 56)}
      titre={<>{marqueVente(r)}{r.titre}</>} lignes={2} valeur={prixRangee(r)} valeurForte
      plaque={<MetaVente site={r.site} logo={r.site ? <LogoSite site={r.site} taille={16}/> : null} num={r.num} numDouble={r.numDouble} enAttente={r.numPasSu} taille={tailleSeule(r)} morceaux={morceauxEnv} transporteur={transporteurDe(r)}/>}
      // (2 déc., lot ventes-relier-achat — Julien : « On ne doit pas avoir le bouton Relier à l'annonce : c'est plutôt RELIER UN ACHAT »)
      // Le geste de la rangée : « Relier un achat » (ouvre « Relier achats et ventes » sur CETTE vente), « ✓ Relié » en vert une fois
      // relié (le toucher montre l'achat, « Délier » confirmé). Plus de « Relier à l'annonce » ni de « Délier » isolé sous la rangée.
      pied={piedAchat(r, achat, Icon, true)}
      selection={{ cochee: r.coche.on, indisponible: !r.coche.possible, attente: !!r.coche.attente, libelle: tr(r.coche.possible ? 'vv.coche.label' : 'vv.coche.sansBordereau', { titre: r.titre }),
        onChange: () => g.basculer(r.coche.cle), attrs: { 'data-vn-coche': r.cle } }}
      className={(sansBordereau(r) ? 'n-vt-rang n-vr n-vt-sans-case' : 'n-vt-rang n-vr') + (relierDans(r.achat, achat) ? ' n-vr-relier-dans' : '')}
      selectionnee={choisie} fin={null} onClick={() => onOuvrir(r.cle)} actions={actions.length ? actions : null}
      attrs={{ 'data-cible': cibleRangVente(r), 'data-vn-rang': r.cle, 'data-vn-bordereau': r.bordereau || '', 'data-vn-limite': r.echeance ? r.echeance.sorte : '', 'data-vn-limite-code': r.echeance ? r.echeance.code : '',
        'data-vn-num': r.num, 'data-vn-a-confirmer': r.aConfirmer ? '1' : undefined, 'data-vn-place': r.place ? `${r.place.nom || ''}|${r.place.rangee}|${r.place.colonne}` : '', 'data-vn-coche-on': r.coche.on ? '1' : '0', 'data-vn-prix': r.prix,
        'data-vr-achat': r.achat ? (achat.libre ? 'libre' : 'connu') : '' }}
    />
  );
}

// (8 déc., v3 validée — Julien : « tu appliques exactement ce que j'ai validé ») UNE RANGÉE DE VENTE AU TÉLÉPHONE, le dessin v3 :
// photo 48, le titre sur UNE ligne, dessous la plaque du N° (ou « N° à poser », le geste) puis l'échéance · le transporteur, le prix
// à droite. La rangée entière se touche : sa fiche (PagePoussee) porte les gestes (imprimer, relier un achat, où est-elle…), la case
// du lot vit dans « ⋯ › Choisir » (le bouton « Imprimer N bordereaux » dit le lot). Les repères `data-vn-*` sont ceux d'avant.
const NOMS_SITE_V3 = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };
// (11 déc., choisir-bordereaux — Julien, iPhone : « D'ici je ne peux pas sélectionner mes bordereaux que je n'ai pas imprimés. Je veux
// pouvoir sélectionner ce que je vais imprimer ») LE ROND DE SÉLECTION d'« À envoyer », à gauche, 44 px au doigt : la MÊME case que la
// colonne de l'ordinateur (`r.coche`, le lot `cochesEffectives`, `g.basculer`) — cochée d'office si le bordereau est prêt et pas encore
// imprimé (`cochesParDefaut`), décochée s'il est déjà imprimé, et toujours sélectionnable. Sans bordereau prêt : AUCUN rond, la rangée
// dit pourquoi (`raisonSansRond`). Le bouton « Imprimer N bordereaux » compte la sélection (`pleinImprimer`).
function RondChoix({ r, g }) {
  const s = rondSelection(r);
  // (12 déc.) Sans rond, la place reste (photos alignées) et porte un signe gris, jamais un rond : l'horloge (bordereau attendu) ou
  // la flèche vers eBay (l'étiquette est là-bas). Le mot de la raison est sur la ligne, après la limite (il peut s'y raccourcir).
  if (!s.rond) return <span className="n-v4-choix n-v4-choix-sans" aria-hidden="true" data-vn-choix-sans={s.raison || ''}>{s.raison ? <IconeV3 nom={s.raison === 'ebay' ? 'externe' : 'horloge'} taille={18}/> : null}</span>;
  // Une CASE native (role checkbox, clavier, lecteur d'écran) dessinée en rond : le label entier (44 px) se touche.
  return <label className={'n-v4-choix' + (s.on ? ' is-on' : '')} data-vn-choix={r.cle} data-vn-choix-on={s.on ? '1' : '0'} onClick={(ev) => ev.stopPropagation()}>
    <input type="checkbox" className="n-v4-choix-case" checked={s.on} aria-label={tr('vv.coche.label', { titre: r.titre || r.num || '' })}
      onChange={() => { if (g && typeof g.basculer === 'function') g.basculer(r.coche.cle); }}/>
    <span className="n-v4-choix-rond" aria-hidden="true"/></label>;
}
// (19 déc., Julien : « je voudrais le bouton imprimer à côté de l'article, tu vois. Parce que là, je suis obligé de cliquer ») IMPRIMER
// SUR LA RANGÉE : une touche compacte (`.sb-touche`, 44 px au doigt) à côté de l'article, seulement quand SON bordereau est prêt (la ligne
// du lot, `gestes.imprimerLigne`) — le `Bouton` « teinte » du design natif. Le toucher ouvre le PDF lui-même (partage d'iPhone, visionneuse qui imprime seule à l'ordinateur) —
// jamais la fiche. Imprimé ⇒ la touche se fait discrète, « Imprimé », et réimprime toujours. `data-imprime` : la visionneuse de
// l'ordinateur s'ouvre AU toucher (« Préparation… »), le geste se voit tout de suite.
// (30 déc., lot genbord) La vente porte-t-elle « Générer » sur sa rangée : la règle (src/bordereaux/genererRegle.js `ligneGenerable`).
export const genererDeLigne = ligneGenerable;
export function BoutonImprimerLigne({ r }) {
  const f = r && r.gestes && typeof r.gestes.imprimerLigne === 'function' ? r.gestes.imprimerLigne : null;
  if (!f) return null;
  const fait = r.bordereau === 'imprime';
  const titre = r.titre || r.num || '';
  return <span className="n-vn-il-bloc"><Bouton variante="teinte" ajuste className={'n-vn-il' + (fait ? ' is-fait' : '')} icone={<IconeV3 nom={fait ? 'coche' : 'imprimer'} taille={18}/>}
    onClick={(ev) => { ev.stopPropagation(); f(ev); }}
    attrs={{ 'data-imprime': '1', 'data-vn-imprimer-ligne': r.cle, 'data-vn-imprime-ligne': fait ? '1' : '0', 'data-impr-pret': r.gestes.imprimerPret ? '1' : '0',
      'aria-label': tr(fait ? 'vn.il.ariaImprime' : 'vn.il.aria', { titre }) }}>{tr(fait ? 'vn.il.imprime' : 'vn.il.imprimer')}</Bouton></span>;
}
// (21 déc., moment 8) « À envoyer » : une vente dont le BORDEREAU vient d'arriver porte le « Nouveau » du genre « expedier » (temps =
// l'arrivée du bordereau, `bordLe`) ; sinon celui de la vente (genre « ventes »). Une marque par rangée, jamais deux.
export const marqueVente = (r, route = false) => (!route && r.bordLe
  ? <MarqueNouveau genre="expedier" id={r.cle} t={r.bordLe}/> : <MarqueNouveau genre="ventes" id={r.cle} t={r.vendueLe ?? r.t}/>);
export const attrsArrivee = (r) => (r && r.bordLe ? { 'data-arrivee-id': r.cle } : {});
// (24 déc., propositions 102 et 103) La phrase courte d'une alerte d'envoi (src/envoiAlertes.js), ou null.
// (26 déc., refonte du téléphone) `carte` : au téléphone, « Identique à N°96, N°104 » passe dans la FICHE — la case N° de la carte suffit à
// prendre le bon article. Sans N° sur la vente, c'est le seul avertissement : il reste sur la carte, court (« 3 identiques, sans N° »).
export function texteAlerteEnvoi(r, brut = false, carte = false) {
  const j0 = r && Array.isArray(r.jumelles) ? r.jumelles : [];
  const j = carte && r && r.num ? [] : j0;
  const n = r && r.memeAcheteur > 1 ? r.memeAcheteur : 0;
  if (!j.length && !n) return null;
  const t = [carte && j.length ? tr('envoi.jumelle.sansNum', { n: j.length }) : j.length ? tr('envoi.jumelle.court', { nums: j.slice(0, 2).map((x) => tr('natif.plaque.prefixe') + x).join(', ') + (j.length > 2 ? ' +' + (j.length - 2) : '') }) : '',
    n ? tr('envoi.memeAcheteur.court', { n }) : ''].filter(Boolean).join(' · ');
  if (brut) return t;
  return <span className="n-lan-indice" data-envoi-alerte={[j.length ? 'jumelle' : '', n ? 'meme-acheteur' : ''].filter(Boolean).join(' ')} data-envoi-jumelles={j.join(',')} data-envoi-meme-acheteur={n ? String(n) : undefined}>{t}</span>;
}
function RangeeV3Vente({ r, g = null, Photo, Generer = null, onOuvrir, route = false, aVerifierEnTete = false, plusieursComptes = false }) {
  // (10 déc., bugs iPhone) Sous l'en-tête « En route · N », le « En route · » répété sur CHAQUE rangée coupait la date
  // (« En route · vendue il y a … ») : la même phrase sur chaque ligne est UNE phrase, dans l'en-tête (CLAUDE.md §7).
  // Un autre état (Livré, Terminée, un retour) garde son mot.
  // (14 déc., « simplifie ») « à vérifier » (estimation dépassée, §5) porté par plusieurs rangées : dit UNE fois dans l'en-tête du groupe
  // (`aVerifierEnTete`), la rangée le garde pour le lecteur d'écran seulement — comme la colonne de l'ordinateur (`aVerifierPartout`).
  const motCache = !route && aVerifierEnTete && estAVerifier(r) ? echeanceCourte(r.echeance) : '';
  // (31 déc., v19-ventes) L'étape de la rangée EST celle de sa puce (src/ventes/enRoute.js) ; un colis à vérifier garde sa raison.
  const ech = route ? raisonRoute(r) || tr('vco.' + etapeRoute(r)) : motCache ? '' : echeanceCourte(r.echeance);
  const tC = r.transporteur || '';
  // (13 déc., Julien, capture de Kops : « il met le logo Mondial Relay … comme ici » puis « pour les ventes, simplement Mondial Relay,
  // Chronopost, pas le point relais où on va déposer ») LA LIGNE DU TRANSPORT sous chaque vente : le logo et le nom du transporteur.
  // Toujours posée (en gris s'il n'est pas su) : les rangées d'une liste gardent la même hauteur (onglets-v3 V11).
  // (19 déc., transporteur-juste — Julien : « on ne peut pas avoir transporteur inconnu […] on a les bordereaux ») sans bordereau
  // encore : « Bordereau pas encore généré » ; un bordereau existe mais son transporteur n'est pas lu : « Transporteur à identifier ».
  // Jamais « Transporteur inconnu » sur une vente.
  // (30 déc., lot genbord) « Générer » à droite : la ligne du transport dit « Sans bordereau », court (la phrase entière passait sous la touche).
  const genIci = !route && !(r.gestes && typeof r.gestes.imprimerLigne === 'function') && !!Generer && genererDeLigne(r);
  const trCle = r.transporteurCle || '';
  const trNom = (trCle && nomDuTransporteur(trCle)) || r.transporteur || '';
  const placeRangee = !route ? textePlace(r.place) : '';
  const transport = <span className="n-v4-transport" data-vr-transport={trCle || ''}>
    <span className="n-v4-transport-tr">{trCle ? <LogoTransporteur cle={trCle} taille={18}/> : null}{trNom ? <span className="n-v4-transport-nom">{trNom}</span> : <span className="n-v4-transport-nom n-v4-transport-inconnu" data-vr-transport-pas-su={r.bordExiste ? 'a-identifier' : 'sans-bordereau'}>{r.bordExiste ? tr('v2.pt.aIdentifier') : <span className="n-vn-a-generer" data-vn-pas-encore-bord="">{tr(genIci ? 'vt.st.attente' : 'v2.pt.sansBordereau')}</span>}</span>}
      {/* (20 déc., Julien : « remets où dans le stock ») « À envoyer » : la place du Stock, lue par son N° (la MÊME source que la fiche,
          `textePlace(r.place)`), discrète, après le transporteur ; pas de place connue ⇒ rien. */}
      {placeRangee ? <span className="n-v4-place" data-vn-ou={`${r.place.nom || ''}|${r.place.rangee}|${r.place.colonne}`}>{placeRangee}</span> : null}</span>
    {/* (18 déc., rangees-articles — Kops) à droite, le compte qui a vendu (silhouette + pseudo), seulement s'il y en a plusieurs (§7) ;
        jamais le point relais sur une vente (décision du 13 déc.). */}
    {plusieursComptes && r.compte ? <span className="n-tt-article-qui n-v4-qui" data-tt-compte-article={r.compte}><IconeCompte/><span className="n-tt-article-qui-nom">{nomSecable(r.compte)}</span></span> : null}
  </span>;
  // (20 déc.) N° pas encore su (bloc caché, place gardée) : la place d'une PLAQUE, pas celle de « N° à poser » — la sous-ligne
  // passe à la ligne quand elle déborde ; un texte d'attente plus large la faisait passer sur deux lignes puis revenir (onglets-v3 V1).
  // (30 déc., v18-lotapp) Une vente en lot : chaque article porte le sien dans le titre (un nombre ne s'écrit qu'une fois).
  const num = r.lot ? null
    : r.num ? <span className="n-v3-n" data-vn-plaque="">{r.num}</span>
    : r.numPasSu ? <span className="n-v3-n" data-vn-plaque-attente="" aria-hidden="true">00</span>
    : !route && r.numAttendu ? <b className="n-v3-a-poser" data-vn-num-a-poser={r.site || 'vinted'}
      {...(r.site && r.site !== 'vinted' ? { 'data-vl-sans-num': r.site } : { 'data-vl-attente-vinted': '' })}>{tr(r.numPasSur ? 'vn.numAVerifier' : 'vn.numAPoser')}</b> : null;
  // (9 déc., validé par Julien) « À envoyer » : glisser à gauche ⇒ « Imprimer » le bordereau de CETTE vente (le geste de sa fiche).
  const impr = !route && r.gestes && typeof r.gestes.imprimer === 'function' ? r.gestes.imprimer : null;
  const G = useGlisseAction(impr ? { icone: <IconeV3 nom="imprimer"/>, libelle: tr('v4.glisse.imprimer'), attrs: { 'data-vn-glisse': r.cle },
    faire: (el) => impr({ currentTarget: el, target: el, preventDefault() {}, stopPropagation() {} }) } : null);
  // (11 déc.) Ce que la rangée dit de son bordereau, discret, après l'échéance : « imprimé » (elle RESTE à envoyer : elle ne sort que sur
  // preuve de dépôt, §3) ou, sans rond, pourquoi (« bordereau pas encore là », « étiquette dans eBay »).
  const sel = !route ? rondSelection(r) : null;
  const cleMot = sel ? motChoix(r) : '';
  // « imprimé » : une petite imprimante après la plaque (le mot pour le lecteur d'écran) — la date limite garde sa place sur la ligne.
  // (19 déc.) La touche « Imprimer / Imprimé » de la rangée dit déjà l'état : la petite imprimante ne se répète pas (§7).
  const toucheImpr = !route && r.gestes && typeof r.gestes.imprimerLigne === 'function';
  // (30 déc., lot genbord — Julien : « à côté des ventes où les bordereaux ne sont pas encore générés, je voudrais un bouton ») Sans PDF
  // encore, la MÊME place porte « Générer » (src/bordereaux/GenererLigne.jsx) : une commande pour CETTE vente, au nom de SON compte.
  const toucheGen = genIci;
    const imprimeMarque = cleMot && sel.rond && !toucheImpr ? <span className="n-v4-choix-imprime" data-vn-choix-mot="imprime" title={tr(cleMot)}><IconeV3 nom="imprimer" taille={14}/><span className="n-lu-seul">{tr(cleMot)}</span></span> : null;
  // (12 déc., revue des captures) La limite passe AVANT la raison et ne se coupe jamais ; la raison suit, en un mot court (« En attente »).
  // (24 déc., propositions 102 et 103) UNE ligne discrète sous la vente : une jumelle présente (« Identique à N°87 ») ou le même
  // acheteur sur deux ventes séparées (« 2 colis séparés ») — le détail (le geste) est dans les notes de SA fiche. Rien n'est relié.
  const alerteEnvoi = !route ? texteAlerteEnvoi(r, false, true) : null;
  // (28 déc., Julien : « Donc là, il y a pas encore de bordereau ») Sans bordereau, la ligne du transport le dit EN CLAIR, en entier
  // (« Bordereau pas encore généré », plus « À générer » seul) : « · En attente » ne le redit pas, plus vague, à côté. Aucun bouton (rien à imprimer).
  const ditParTransport = !!sel && !sel.rond && sel.raison === 'attente' && !r.bordExiste && !trNom;
  const etatChoix = cleMot && !sel.rond && !ditParTransport ? <span className="n-v4-choix-mot" data-vn-choix-mot={sel.raison}>{(ech || r.parEmail || (r.delai && r.delai.lu) ? ' · ' : '') + tr(cleMot)}</span> : null;
  return (
    <LigneListe image={vignette(r, Photo, 50)} titre={<>{marqueVente(r, route)}{r.lot ? <TitreLot lot={r.lot} titre={r.titre}/> : route ? <TitreVente titre={r.titre} taille={r.taille}/> : titreV4(r)}</>} valeur={r.prix || null} onClick={() => onOuvrir(r.cle)}
      debut={!route && g ? <RondChoix r={r} g={g}/> : null}
      fin={toucheImpr ? <BoutonImprimerLigne r={r}/> : toucheGen ? <Generer {...r.gestes.generer} ligne titre={r.titre || r.num || ''}/> : null}
      // (8 déc., cases-fixes-2 repris pour la v3) N° PAS SU (les N° du nuage pas encore lus) : la deuxième ligne attend, invisible, à sa
      // place — « N° à poser » puis la plaque arrivaient l'un après l'autre et poussaient l'échéance sous le doigt.
      // (11 déc., banc vestiaire-messages-comptes B) Les ventes de TOUS les sites sont mélangées : la rangée porte le logo de SON
      // site avant la plaque (§2.11, LogoSite du 20 nov.), comme la colonne « Site » de l'ordinateur — nommé pour le lecteur d'écran.
      sous={route ? <SousVente site={r.site} nomSite={NOMS_SITE_V3[r.site] || r.site} num={num} texte={ech} tr={trCle ? { cle: trCle, nom: trNom } : null} compte={plusieursComptes ? r.compte : ''} attente={!!r.numPasSu} attrsTexte={{ 'data-vn-transporteur': tC || undefined }}/>
        : <span className="n-v3-sous-bloc" data-vr-attente={r.numPasSu ? '' : undefined} style={r.numPasSu ? { visibility: 'hidden', display: 'contents' } : { display: 'contents' }}>{r.site ? <span className="n-vt-site-tel" data-vt-logo-site={r.site}><LogoSite site={r.site} taille={16} nom={NOMS_SITE_V3[r.site] || r.site}/></span> : null}{num}{imprimeMarque}<span className="n-v3-sous-texte" data-vn-transporteur={tC || undefined} data-vn-sans-bord={sansBordereau(r) ? '1' : undefined} data-vn-par-email={r.parEmail ? '' : undefined}>{!route && r.delai && r.delai.lu ? <span className="n-v4-ech" data-vn-echeance="" data-vt-delai-ebay={String(r.delai.ms)}>{r.delai.texte}</span> : ech ? (route ? ech : <span className="n-v4-ech" data-vn-echeance="">{r.echeance && r.echeance.jours != null ? <AnneauDelai taille="grand" sorte="envoi" jours={r.echeance.jours} fenetre={DELAI_EXPEDITION_J} finMs={r.echeance.finMs} debutMs={r.echeance.debutMs} estimee={r.echeance.sorte === 'estimee'} date={r.echeance.texte} attrs={{ 'data-vt-anneau': '' }}/> : ech}</span>) : ech}{motCache ? <span className="n-lu-seul" data-vn-a-verifier-cache="">{motCache}</span> : null}{r.parEmail ? <span className="n-v4-sous-reste">{(ech || (!route && r.delai && r.delai.lu)) ? ' · ' + tr('vem.recueCourt') : tr('vem.recue')}</span> : null}{etatChoix}</span></span>}
      // (17 déc., lot-annule) Un e-mail d'annulation NON RELIÉ pourrait être celui de cette vente : UNE ligne discrète (une suggestion,
      // rien retiré) ; le geste « Vente annulée sur Vinted ? » est dans sa fiche.
      sous2={route ? null : (r.annulEmail || alerteEnvoi) ? <>{transport}{r.annulEmail ? <span className="n-lan-indice" data-lan-indice={r.cle}>{tr('lan.indice')}</span> : null}{alerteEnvoi}</> : transport}
      className={(toucheImpr || toucheGen ? 'n-vt-rang n-vt-rang-il' : route ? 'n-vt-rang vco-rang' : 'n-vt-rang') + (r.lot && r.lot.articles && r.lot.articles.length > 1 ? ' n-vt-rang-lot' : '')}
      attrs={route ? { 'data-cible': cibleRangVente(r), 'data-vn-route': r.cle, 'data-vn-num': r.num, 'data-vt-statut': statutRangee(r), 'data-vco-etape-rang': etapeRoute(r) }
        : { ...attrsArrivee(r), 'data-cible': cibleRangVente(r), 'data-vn-rang': r.cle, 'data-vn-bordereau': r.bordereau || '', 'data-vn-limite': r.echeance ? r.echeance.sorte : '', 'data-vn-limite-code': r.echeance ? r.echeance.code : '',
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
      titre={<><MarqueNouveau genre="ventes" id={r.cle} t={r.vendueLe ?? r.t}/>{r.lot ? <TitreLot lot={r.lot} titre={r.titre}/> : r.titre}</>} lignes={2} valeur={prixRangee(r)} valeurForte
      plaque={<MetaVente site={r.site} logo={r.site ? <LogoSite site={r.site} taille={16}/> : null} num={r.lot ? '' : r.num} taille={tailleSeule(r)} etat={etat} morceaux={[relieMorceau(r)]} transporteur={transporteurDe(r)}/>}
      ton={r.etat.ambre ? 'ambre' : 'neutre'}
      pied={piedAchat(r, achat, Icon, true)}
      // (8 déc.) Avec « Relier un achat » : l'icône prend la place du chevron (sa colonne, réservée), la ligne d'état garde toute sa largeur.
      selectionnee={choisie} fin={relierDans(r.achat, achat) ? <span className="n-vr-relier-place" aria-hidden="true"/> : 'chevron'} onClick={() => onOuvrir(r.cle)} actions={actions.length ? actions : null}
      className={'n-vt-rang n-vr' + (relierDans(r.achat, achat) ? ' n-vr-relier-dans n-vr-relier-fin' : '')} attrs={{ 'data-cible': cibleRangVente(r), 'data-vn-route': r.cle, 'data-vn-num': r.num, 'data-vn-etape': String(etapes.filter((e) => e.fait).length), 'data-vt-statut': etat.cle,
        'data-vr-achat': r.achat ? (achat.libre ? 'libre' : 'connu') : '' }}
    />
  );
}

// LE DÉTAIL D'UNE VENTE (la fiche poussée ; à l'ordinateur, le volet de détail) : les faits, les étapes prouvées, les gestes en rangées.
export function DetailVente({ r, g, Icon, Logo, Photo, Generer }) {
  const calculsV = useCalculsEtat();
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
      {/* (30 déc., v18-lotapp2 — maquette 1 validée) UNE VENTE EN LOT, dans le volet de l'ordinateur aussi : le héros puis « Dans le
          colis », une rangée par article, chacune SON achat (le même composant que le téléphone). */}
      {r.lot ? <HerosLot r={r} PhotoVinted={Photo} Icon={Icon} prix={r.prix ? String(r.prix).replace(/\s*€\s*/g, '').trim() : ''}
        meta={joint(d.quand ? String(d.quand).split(' · ')[0] : '', r.compte)} etat={!route && r.echeance ? etatLotV4(r) : route ? motStatut(r) : ''}
        benefice={r.achat && Number.isFinite(r.achat.marge) && calculsV === true ? <>{tr('v4v.benefice')} <b>{(r.achat.marge > 0 ? '+' : r.achat.marge < 0 ? '−' : '') + montant(Math.abs(r.achat.marge))}</b></> : null}/> : null}
      {r.lot ? <ColisLot r={r} PhotoVinted={Photo} Icon={Icon} Numero={PlaqueLot} onRelierNum={r.relierLot || null}/> : null}
      <Groupe>
        {r.lot ? null : <Rangee vignette={vignette(r, Photo)} titre={r.titre} lignes={2} plaque={r.num ? <Plaque numero={r.num} doublon={r.numDouble}/> : null}
          sousTitre={joint(r.taille ? tr('vv.taille', { t: r.taille }) : '', r.compte, r.site !== 'vinted' && Logo ? Logo.nom(r.site) : '')} attrs={{ 'data-vn-detail-tete': r.cle }}/>}
        <Faits colonnes={2}>
          {/* (11 déc., revue de la fiche Vestiaire) Le prix de la RANGÉE quand le détail ne le porte pas (Vestiaire : `sellerPrice` lu) ;
              ni vendu ni « pour toi » sus ⇒ UNE case « Montant pas encore lu », jamais deux « — ». Une date limite, une place,
              un acheteur pas sus ⇒ pas de case (aucun « — » seul). */}
          {/* (22 déc., ebay-niveau) « En route » : le détail du site d'abord quand il en porte un (eBay : « Vendu » = prix des articles,
              « Pour toi » = le reçu) — avant, « Vendu » y disait le reçu et « Pour toi » « — ». Sans détail (Vinted) : rien ne change. */}
          {(d.vendu || r.prix) || (d.pourToi || (route && r.pourToi ? r.prix : '')) ? <>
            {r.lot ? null : <Fait libelle={tr('vv.fiche.vendu')} valeur={(d.vendu || r.prix) || null}/>}
            {r.lot && (d.pourToi || (route && r.pourToi ? r.prix : '')) === r.prix ? null : <Fait libelle={tr('vv.fiche.pourToi')} valeur={(d.pourToi || (route && r.pourToi ? r.prix : '')) || null} detail={!route && d.sansFrais ? tr('vv.fiche.sansFrais') : ''}/>}
          </> : <Fait libelle={tr('vv.fiche.vendu')} valeur={tr('v4v.montantPasLu')} attrs={{ 'data-vn-montant': 'pas-lu' }}/>}
          {!route && r.echeance && !r.lot ? <Fait libelle={tr('vv.col.limite')} valeur={texteEcheance(r.echeance) || null} ton={r.echeance && r.echeance.ambre ? 'ambre' : 'neutre'} detail={r.echeance && r.echeance.sorte === 'estimee' ? tr('vv.ech.estimee') : ''}/> : null}
          {/* (9 déc., lot ebay-heure-delai) eBay : le compte à rebours jusqu'à SA date limite lue ; pas lue ⇒ « — ». */}
          {!route && r.delai ? <Fait libelle={tr('ehd.titre')} valeur={r.delai.lu ? r.delai.texte : null} attrs={{ 'data-vn-delai-ebay': r.delai.lu ? String(r.delai.ms) : 'pas-lue' }}/> : null}
          {!route && textePlace(r.place) ? <Fait libelle={tr('vv.col.ou')} valeur={textePlace(r.place)} attrs={{ 'data-vn-ou': `${r.place.nom || ''}|${r.place.rangee}|${r.place.colonne}` }}/> : null}
          <Fait libelle={tr('vv.col.transport')} valeur={r.transporteur || null} detail={route ? (r.envoi ? '' : r.suivi) : texteBordereau(r.bordereau)}/>   {/* (24 nov.) la piste dit le n° (un nombre une fois, §7) */}
          {/* (11 déc., vestiaire-egalite) Vestiaire : la photo de profil de l'acheteur (sinon ses initiales) devant son pseudo, par SON identifiant. */}
          {r.acheteur || r.acheteurPhoto ? <Fait libelle={tr('vn.f.acheteur')} valeur={r.site === 'vestiaire' && (r.acheteurPhoto || r.acheteur)
            ? <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}><AvatarPersonne photo={r.acheteurPhoto} nom={r.acheteur} taille={28} Photo={Photo} deux attrs={{ 'data-vn-acheteur-av': r.acheteurPhoto ? 'photo' : 'initiales' }}/><span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.acheteur || '—'}</span></span>
            : (r.acheteur || null)} detail={noteAcheteurVu(r)}/> : null}
          {/* (28 nov., ebay-livraison) Le port PAYÉ PAR L'ACHETEUR à eBay, pour info : ni recette ni charge (§2.8). */}
          {d.portAcheteur ? <Fait libelle={tr('ebayLiv.port')} valeur={d.portAcheteur} detail={tr('ebayLiv.portInfo')}/> : null}
        </Faits>
      </Groupe>
      {/* (2 déc., lot ventes-relier-achat) Les DEUX liens de la vente : l'annonce (automatique, par identité) et l'achat (SON geste). */}
      <LiensVente r={r} Icon={Icon}/>
      {/* (7 déc.) À envoyer sans N° : pourquoi, et le geste (les rangées « Choisir la vente de ce bordereau » / « Poser le N° » plus bas). */}
      {!route && !r.num && r.numAttendu ? <Groupe nu attrs={{ 'data-vn-pourquoi-num': r.cle }}><Pourquoi>{tr(r.numPasSur ? (r.site === 'ebay' ? 'ebv19.numPasSur' : 'impr.nums.pasSurDesc') : 'vn.numAPoserPourquoi')}</Pourquoi></Groupe> : null}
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
      {/* (11 déc., lot ebay-tout-dans-vrm — « qu'il n'y ait rien à faire sur eBay ») Une vente eBay à envoyer : l'annuler d'ici
          (rupture, demande, adresse), vérifiée chez eBay, confirmée, relue — la cellule de l'app (`g.ebayGestes`, rien sinon). */}
      {g && g.ebayEnvoi && r.ebayCommande ? <div data-vn-ebay-envoi={r.cle}>{g.ebayEnvoi(r)}</div> : null}
      {g && g.ebayGestes && r.ebayCommande ? <div className="vrm-vn-ebay-gestes" data-vn-ebay-gestes={r.cle}>{g.ebayGestes(r)}</div> : null}
      <Groupe attrs={{ 'data-vn-gestes': r.cle }}>
        {/* (1er déc., lot ou-est-la-paire) UN toucher : le N° et sa place (meuble, rangée, case) en très grand — « Pas rangée » sinon. */}
        {!route && r.num ? <Rangee icone={<Icon name="pin" size={22}/>} titre={tr('oe.bouton')} fin="chevron"
          onClick={() => demanderOuEst(r.num, { titre: r.titre, photo: r.photo || '' })} attrs={{ 'data-vn-geste': 'ou-est', 'data-oe-ouvrir': 'fiche' }}/> : null}
        {/* (25 nov., ventes-rangee) Le prix d'achat qui manque : le champ, ici (il n'est plus posé sur chaque rangée de la liste). */}
        {r.achat && r.achat.saisir && !r.achat.relie && !r.achat.prix ? <Rangee icone={<Icon name="tag" size={22}/>} titre={tr('vt.prixAchatChamp')}
          fin={<GestesAchat a={{ ...r.achat, ouvrir: null, titre: r.achat.titre || r.titre }} Icon={Icon} court/>} attrs={{ 'data-vn-geste': 'prix-achat' }}/> : null}
        {r.achat && r.achat.saisir && !r.achat.relie && !r.achat.prix && g && g.saisieSerie ? <Rangee icone={<Icon name="pencil" size={22}/>} titre={tr('vn.g.saisieSerie')} fin="chevron"
          onClick={g.saisieSerie} attrs={{ 'data-vn-geste': 'saisie-serie', 'data-saisie-serie-ouvrir': 'fiche' }}/> : null}
        {r.achat && r.achat.remb ? <RembAchat remb={r.achat.remb}/> : null}
        {G.imprimer ? <Rangee icone={<Icon name="printer" size={22}/>} titre={tr(G.facture ? 'vn.g.imprimerFacture' : 'vn.g.imprimer')} onClick={(ev) => G.imprimer(ev)} attrs={{ 'data-vn-geste': 'imprimer' }}/> : null}
        {G.recupererEbay ? <Rangee icone={<Icon name="printer" size={22}/>} titre={tr('eb9.bouton')} onClick={(ev) => G.recupererEbay(ev)} attrs={{ 'data-vn-geste': 'recuperer-ebay' }}/> : null}
        {G.lien ? <Rangee icone={<Icon name="printer" size={22}/>} titre={tr('vn.g.lien.' + G.lien.sorte)} sousTitre={G.lien.sorte === 'etiquette-ebay' && !(r.bordExiste || r.pdf === true) ? tr('ebpub.bordereau.manque') : ''} href={G.lien.url} fin="chevron" attrs={{ 'data-vn-geste': 'lien', ...(G.lien.sorte === 'etiquette-ebay' && !(r.bordExiste || r.pdf === true) ? { 'data-vn-bordereau-manque': r.cle } : {}) }}/> : null}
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
        {/* (17 déc., lot-annule) SA décision, confirmée et réversible : toute la transaction sort des envois et du chiffre d'affaires. */}
        {!route && G.annulee ? <Rangee icone={<Icon name="close" size={22}/>} titre={tr('lan.geste')} sousTitre={r.annulEmail ? tr('lan.indice') : ''} onClick={G.annulee} attrs={{ 'data-vn-geste': 'annulee', 'data-lan-indice-fiche': r.annulEmail ? r.cle : undefined }}/> : null}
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

// (10 déc., bugs iPhone) LE « ⋯ » D'UNE VENTE OUVERTE, EN v4 (téléphone). Avant : `DetailVente` tel quel — la carte d'en tête
// redite (« … taille 42 »), les faits déjà sur la page (Vendu, Date limite, Transport, Acheteur), « Reliée » en vert, « Relier un
// achat » en bouton bordé de 30 px. Ici : SEULEMENT ce que la page n'a pas, en listes v4 dont la RANGÉE ENTIÈRE se touche (≥ 44 px) —
// Pour toi, Où dans le stock, l'annonce et l'achat, les étapes, puis les mêmes gestes (aucun ne disparaît), la facture, la photo du
// colis, le bordereau eBay, Générer.
function DetailVentePlusV4({ r, g, Icon, Generer, onFermer = null }) {
  // (28 déc., v18) Un geste qui ouvre un AUTRE écran ferme d'abord cette feuille (19000) : il s'ouvrait dessous, invisible.
  const puis = (f) => (f ? (...x) => { if (onFermer) onFermer(); return f(...x); } : f);
  if (!r) return null;
  const d = r.detail || {};
  const route = Array.isArray(r.etapes);
  const G = r.gestes || {};
  const ic = (nom) => <Icon name={nom} size={18}/>;
  const ouvrirUrl = (u) => () => { try { window.open(u, '_blank', 'noopener'); } catch (_) {} };
  const etapes = route ? r.etapes.map((e) => ({ cle: e.cle, fait: e.fait, libelle: tr('vv.route.' + e.cle), valeur: '' }))
    : (d.etapes || []).map((e) => ({ cle: e.cle, fait: e.fait, libelle: tr(e.cle === 'adeposer' ? 'vv.route.depose' : 'vv.fiche.' + e.cle),
      valeur: e.cle === 'vendue' ? d.quand : e.cle === 'bordereau' ? d.bordereau : e.cle === 'adeposer' ? texteEcheance(r.echeance) : e.cle === 'versement' && d.versement === 'vinted' ? tr('vv.fiche.versementVinted') : '' }));
  const pourToi = (d.pourToi || (route && r.pourToi ? r.prix : '')) || '';
  const place = !route ? textePlace(r.place) : '';
  const an = r.annonce || '', a = r.achat || null;
  const achatL = !a ? null : a.relie === true
    ? <LigneListe icone={ic('relier')} titre={a.kops ? a.kops.texte : tr('vl.achat')} valeur={a.kops ? null : (a.prix || tr('vl.reliee'))} sous={a.kops && a.kops.raisonTexte ? a.kops.raisonTexte : null} fin={a.voir || a.ouvrir ? 'chevron' : null} onClick={puis(a.voir || a.ouvrir || null)} attrs={{ 'data-vl-ligne': 'achat', 'data-vl-achat': 'relie', 'data-vak-achat': a.kops ? (a.kops.raison || 'lu') : undefined }}/>
    : a.ouvrir ? <LigneListe icone={ic('relier')} titre={tr('vl.relierAchat')} fin="chevron" onClick={puis(a.ouvrir)} attrs={{ 'data-vl-ligne': 'achat', 'data-vl-achat': 'arelier' }} attrsCorps={{ 'data-vl-relier-achat': '', 'aria-label': tr('vl.relierAria', { titre: String(a.titre || r.titre || '').slice(0, 80) }) }}/>
    : <LigneListe icone={ic('relier')} titre={tr('vl.achat')} valeur={tr('vl.aRelier')} attrs={{ 'data-vl-ligne': 'achat', 'data-vl-achat': 'arelier' }}/>;
  const gestes = [
    !route && r.num ? { cle: 'ou-est', icone: 'pin', titre: tr('oe.bouton'), onClick: puis(() => demanderOuEst(r.num, { titre: r.titre, photo: r.photo || '' })), chevron: true, attrs: { 'data-oe-ouvrir': 'fiche' } } : null,
    G.imprimer ? { cle: 'imprimer', icone: 'printer', titre: tr(G.facture ? 'vn.g.imprimerFacture' : 'vn.g.imprimer'), onClick: puis((ev) => G.imprimer(ev)) } : null,
    G.recupererEbay ? { cle: 'recuperer-ebay', icone: 'printer', titre: tr('eb9.bouton'), onClick: (ev) => G.recupererEbay(ev) } : null,
    G.lien ? { cle: 'lien', icone: 'printer', titre: tr('vn.g.lien.' + G.lien.sorte), onClick: ouvrirUrl(G.lien.url), chevron: true, ...(G.lien.sorte === 'etiquette-ebay' && !(r.bordExiste || r.pdf === true) ? { sous: tr('ebpub.bordereau.manque'), attrs: { 'data-vn-bordereau-manque': r.cle } } : {}) } : null,
    G.commandeEbay ? { cle: 'commande-ebay', icone: 'doc', titre: tr('ebayLiv.commande'), onClick: ouvrirUrl(G.commandeEbay), chevron: true } : null,
    G.depose ? { cle: 'depose', icone: 'check', titre: tr(r.depose ? 'vv.volet.pasDepose' : 'vn.g.depose'), onClick: G.depose } : null,
    G.pasDepose ? { cle: 'pas-depose', icone: 'undo', titre: tr('vv.volet.pasDepose'), onClick: G.pasDepose } : null,
    r.lienSuivi || G.suivre ? { cle: 'suivre', icone: 'truck', titre: tr('vv.volet.suivre'), onClick: ouvrirUrl(r.lienSuivi || G.suivre), chevron: true } : null,
    G.sortir ? { cle: 'sortir', icone: 'home', titre: tr('vv.fiche.jeLaiSortie'), onClick: puis(G.sortir) } : null,
    G.marquerImprime ? { cle: 'marquer-imprime', icone: 'doc', titre: tr(G.imprimeMarque ? 'vn.g.demarquer' : 'vn.g.marquerImprime'), onClick: G.marquerImprime } : null,
    G.jaiLePdf ? { cle: 'pdf', icone: 'doc', titre: tr('vn.g.jaiLePdf'), onClick: puis(G.jaiLePdf) } : null,
    G.relier ? { cle: 'relier', icone: 'link', titre: tr('vn.g.relier'), onClick: puis(G.relier) } : null,
    G.poserNum ? { cle: 'poser-num', icone: 'tag', titre: tr('vn.g.poserNum'), onClick: puis(G.poserNum) } : null,
    r.fiche && g && g.fiche ? { cle: 'fiche', icone: 'info', titre: tr('vn.g.fiche'), onClick: puis(() => g.fiche(r)), chevron: true } : null,
    G.masquer ? { cle: 'masquer', icone: 'eyeOff', titre: tr('vn.g.masquer'), onClick: G.masquer } : null,
    // (17 déc., lot-annule) « Vente annulée sur Vinted ? » : confirmée, réversible (« Elle n'est pas annulée »).
    !route && G.annulee ? { cle: 'annulee', icone: 'close', titre: tr('lan.geste'), onClick: puis(G.annulee) } : null,
  ].filter(Boolean);
  const prixAchat = r.achat && r.achat.saisir && !r.achat.relie && !r.achat.prix;
  return (
    <div className="n-vn-v4-plus-corps" data-vn-v4-plus-corps={r.cle}>
      <ListeGroupee className="n-v4a-liste" plate attrs={{ 'data-vn-v4-plus-faits': r.cle }}>
        <LigneListe titre={tr('vv.fiche.pourToi')} valeur={pourToi || '—'} sous={!route && d.sansFrais ? tr('vv.fiche.sansFrais') : null} attrs={{ 'data-vn-v4-pour-toi': pourToi }}/>
        {!route ? <LigneListe titre={tr('vv.col.ou')} valeur={place || '—'} attrs={{ 'data-vn-ou': r.place ? `${r.place.nom || ''}|${r.place.rangee}|${r.place.colonne}` : '' }}/> : null}
        {d.portAcheteur ? <LigneListe titre={tr('ebayLiv.port')} valeur={d.portAcheteur} sous={tr('ebayLiv.portInfo')}/> : null}
        {an ? <LigneListe icone={ic('tag')} titre={tr('vl.annonce')} valeur={tr(an === 'reliee' ? 'vl.reliee' : 'vl.attente')} attrs={{ 'data-vl-ligne': 'annonce', 'data-vl-annonce': an }}/> : null}
        {achatL}
      </ListeGroupee>
      {an && an !== 'reliee' ? <div className="n-v4-col"><Pourquoi>{tr('vl.pourquoi.attente')}</Pourquoi></div> : null}
      {!route && !r.num && r.numAttendu ? <div className="n-v4-col" data-vn-pourquoi-num={r.cle}><Pourquoi>{tr(r.numPasSur ? (r.site === 'ebay' ? 'ebv19.numPasSur' : 'impr.nums.pasSurDesc') : 'vn.numAPoserPourquoi')}</Pourquoi></div> : null}
      {(r.notes || []).length ? <ListeGroupee className="n-v4a-liste" plate>{r.notes.map((n) => <LigneListe key={n.cle} titre={n.texte} attrs={{ 'data-vn-note': n.cle }}/>)}</ListeGroupee> : null}
      {r.envoi && g && g.parcours ? <div className="n-v4-col" data-vn-parcours={r.cle}>{g.parcours(r)}</div>
        : etapes.length ? <>
          <div className="n-v4-col"><Lab>{tr('vv.route.etapes')}</Lab></div>
          <ListeGroupee className="n-v4a-liste" plate attrs={{ 'data-vn-etapes': r.cle }}>
            {etapes.map((e) => <LigneListe key={e.cle} titre={e.libelle} sous={e.valeur || null} fin={e.fait ? <span className="n-vn-v4-coche" aria-label={tr('dm.etat.fait')}>✓</span> : null}
              attrs={{ 'data-etape': e.cle, 'data-fait': e.fait ? '1' : '0' }}/>)}
          </ListeGroupee>
        </> : null}
      {g && g.facture ? <div className="vrm-vn-facture n-v4-col" data-vn-facture={r.cle}>{g.facture(r)}</div> : null}
      {g && g.ebayGestes && r.ebayCommande ? <div className="vrm-vn-ebay-gestes n-v4-col" data-vn-ebay-gestes={r.cle}>{g.ebayGestes(r)}</div> : null}
      {gestes.length || prixAchat ? <ListeGroupee className="n-v4a-liste" plate attrs={{ 'data-vn-gestes': r.cle }}>
        {prixAchat ? <LigneListe icone={ic('tag')} titre={tr('vt.prixAchatChamp')} fin={<GestesAchat a={{ ...r.achat, ouvrir: null, titre: r.achat.titre || r.titre }} Icon={Icon} court/>} attrs={{ 'data-vn-geste': 'prix-achat' }}/> : null}
        {prixAchat && g && g.saisieSerie ? <LigneListe icone={ic('pencil')} titre={tr('vn.g.saisieSerie')} fin="chevron" onClick={puis(g.saisieSerie)} attrs={{ 'data-vn-geste': 'saisie-serie', 'data-saisie-serie-ouvrir': 'fiche' }}/> : null}
        {gestes.map((x) => <LigneListe key={x.cle} icone={ic(x.icone)} titre={x.titre} sous={x.sous || null} fin={x.chevron ? 'chevron' : null} onClick={x.onClick} attrs={{ 'data-vn-geste': x.cle, ...(x.attrs || {}) }}/>)}
      </ListeGroupee> : null}
      {r.preuve ? <div className="n-v4-col" data-vn-preuve={r.cle}><Lab>{tr('ppc.titre')}</Lab><PhotosPreuve vente={{ ...r.preuve, num: r.num || '' }}/>
        <div className="vrm-ppc-pied"><Pourquoi libelle={tr('ppc.facultatif')}>{tr('ppc.pourquoi')}</Pourquoi></div></div> : null}
      {G.lien && G.lien.sorte === 'etiquette-ebay' ? <div className="n-v4-col" data-vn-bordereau-ebay={r.cle}><Pourquoi>{tr('ebpub.bordereau.pourquoi')}</Pourquoi></div> : null}
      {G.generer && Generer ? <div className="n-v4-col" data-vn-generer={r.cle}><Generer {...G.generer}/></div> : null}
    </div>
  );
}

// ⚠️ (9 déc., maquette v4 07 VALIDÉE) LA VENTE OUVERTE AU TÉLÉPHONE : rond retour · rond Messages · « ⋯ » ; la carte (photo, « Modèle ·
// taille », N°, site · compte) ; « Vendue le … », le grand prix, « bénéfice +X € » (vente − SON achat, rien quand l'un manque) ; « Imprimer le
// bordereau » à SA place (éteint s'il n'y a pas de PDF) ; Envoyer avant · Transporteur · Acheteur · Suivi du colis. TOUT le reste du détail
// d'avant (étapes, liens, N° à poser, notes, gestes, facture, générer…) est derrière « ⋯ », tel quel (DetailVente) : rien ne disparaît.
const dateCourteV4 = (ms) => { try { return ms ? new Date(ms).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }) : ''; } catch (_) { return ''; } };
// La date limite telle que la fiche v4 l'écrit (« 6 janv. », « vers le 6 janv. »).
// L'état du héros d'un lot : « À envoyer avant le 6 janv. », « À envoyer vers le 6 janv. » (estimée), sinon le mot de l'échéance.
const etatLotV4 = (r) => (!r || !r.echeance ? '' : r.echeance.code === 'date' ? tr(r.echeance.sorte === 'estimee' ? 'lot30.envoyerVers' : 'lot30.envoyerAvant', { date: r.echeance.texte }) : echeanceV4(r));
const echeanceV4 = (r) => (!r || !r.echeance ? '—' : r.echeance.code === 'date' && r.echeance.sorte === 'estimee' ? tr('v2v.versLe', { date: r.echeance.texte }) : r.echeance.texte);
function DetailVenteV4({ r, g, Icon, Logo, Photo, Generer, onRetour }) {
  const [plus, setPlus] = React.useState(false);
  const calculs = useCalculsEtat();
  if (!r) return null;
  const d = r.detail || {};
  const G = r.gestes || {};
  const route = Array.isArray(r.etapes);
  const quand = d.quand ? String(d.quand).split(' · ')[0] : dateCourteV4(r.vendueLe);
  // (17 déc., argent-fiche-achats) Le grand prix garde ses centimes (« 53,00 € », comme la liste et le grand chiffre d'Aujourd'hui) : la règle
  // unique des montants (src/format.js), « € » posé à part par `GrandChiffre`.
  const prixTxt = r.prix ? String(r.prix).replace(/\s*€\s*/g, '').trim() : null;
  // (26 déc., Julien : « sur les ventes, tu mets un cadenas ») Le bénéfice est un calcul : hors offre, un cadenas, jamais le chiffre.
  const marge = calculs === true && r.achat && Number.isFinite(r.achat.marge) ? r.achat.marge : null;
  const margeTxt = marge == null ? '' : (marge > 0 ? '+' : marge < 0 ? '−' : '') + montant(Math.abs(marge));
  const suivi = r.lienSuivi || (typeof G.suivre === 'string' ? G.suivre : '');
  const site = r.site && Logo && Logo.nom ? Logo.nom(r.site) : '';
  const imprimer = G.imprimer || G.recupererEbay || null;
  const ouvrirPlus = () => setPlus(true);
  return (
    <div className="n-vn-v4-fiche" data-vn-v4-fiche={r.cle}>
      <div className="n-vn-v4-haut">
        <BoutonIcone libelle={tr('natif.retourVers', { ecran: tr('vn.titre') })} icone={<IconeV3 nom="retour" taille={16}/>} onClick={onRetour} attrs={{ 'data-vn-v4-retour': '' }}/>
        <span className="n-vn-v4-ronds">
          {/* (28 déc., v18) LA conversation de cette vente (son n°, le compte de la vente), jamais la boîte entière ; pas de n° ⇒ pas de bouton. */}
          {lienConvVente(r) ? <BoutonIcone libelle={tr('nav.messages')} icone={<IconeV3 nom="message" taille={18}/>} onClick={() => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: lienConvVente(r) })); } catch (_) {} }} attrs={{ 'data-vn-v4-message': r.conv }}/> : null}
          <BoutonIcone libelle={tr('v2v.outils.titre')} icone={<IconeV3 nom="points" taille={18}/>} onClick={ouvrirPlus} attrs={{ 'data-vn-v4-plus-fiche': '' }}/>
        </span>
      </div>
      {/* (30 déc., v18-lotapp2 — maquette 1 validée : « Ok pour le lot ») UNE VENTE EN LOT : le héros (photos en éventail, « Lot · N
          articles », le total, la date, l'état) puis « Dans le colis », une rangée par article — chacune SON achat. */}
      {r.lot ? <HerosLot r={r} PhotoVinted={Photo} Icon={Icon} prix={prixTxt || ''} meta={joint(quand ? tr('v4v.vendueLe', { date: quand }) : tr('v4v.vendue'), r.compte || site)}
        etat={!route && r.echeance ? etatLotV4(r) : route ? motStatut(r) : ''}
        benefice={margeTxt ? <>{tr('v4v.benefice')} <b data-signe={marge > 0 ? '+' : undefined}>{margeTxt}</b></> : null}/> : null}
      {r.lot ? <ColisLot r={r} PhotoVinted={Photo} Icon={Icon} Numero={PlaqueLot} onRelierNum={r.relierLot || null}/> : null}
      {r.lot && !route ? <TuilesLot tuiles={[
        r.echeance ? { cle: 'echeance', icone: <Icon name="clock" size={20}/>, titre: tr('v4v.envoyerAvant'), valeur: echeanceV4(r), onClick: ouvrirPlus } : null,
        { cle: 'transporteur', icone: <Icon name="truck" size={20}/>, titre: tr('ac.filtre.transporteur'), valeur: r.transporteur || '—', onClick: ouvrirPlus },
      ]}/> : null}
      {r.lot ? null : <ListeGroupee className="n-vn-v4-carte" attrs={{ 'data-vn-detail-tete': r.cle }}>
        <LigneListe image={vignette(r, Photo, 50)} titre={titreV4(r)}
          sous={<span className="n-v3-sous-bloc" style={{ display: 'contents' }}>{r.lot ? null : r.num ? <span className="n-v3-n" data-vn-plaque="">{r.num}</span> : null}{r.compte ? <CompteV4 compte={{ uid: String(r.compteCle || '').split(':')[1] || '', login: r.compte, site: r.site || 'vinted' }} taille={22}/> : <span className="n-v3-sous-texte">{site}</span>}</span>}/>
      </ListeGroupee>}
      {/* (30 déc., v18-lotapp — Julien : « je veux le détail de mes deux articles ») UNE VENTE EN LOT : chacun de SES articles, ouvert —
          photo, N° (par identité), titre, taille, prix affiché, part du lot ; « Relier » sur un article sans N° (SON clic). */}

      {/* (11 déc., vestiaire-egalite — revue de la fiche Vestiaire) Montant pas lu : UNE ligne courte (« Vendue le … · Montant pas encore
          lu »), jamais un « — » géant suivi d'une bande vide. Montant lu : le grand chiffre, comme avant. */}
      {r.lot ? null : prixTxt ? <div className="n-v4-col n-vn-v4-heros">
        <GrandChiffre libelle={quand ? tr('v4v.vendueLe', { date: quand }) : tr('v4v.vendue')} valeur={prixTxt} unite="€"
          sous={margeTxt ? <>{tr('v4v.benefice')} <b className={marge > 0 ? 'n-v4-bon' : undefined} data-signe={marge > 0 ? '+' : undefined}>{margeTxt}</b></> : calculs === false ? <span className="n-vn-cadenas" data-vn-benefice-ferme="">{tr('v4v.benefice')} <ChiffreFerme etiquette={false} taille={15} nomAcces={tr('v4v.benefice')} style={{ minWidth: 44, alignItems: 'center' }}/></span> : ''}
          attrs={{ 'data-vn-v4-prix': r.prix || '', 'data-vn-v4-marge': marge == null ? '' : String(marge) }}/>
      </div> : <div className="n-v4-col"><p className="n-v4-lab" data-vn-v4-prix="" data-vn-v4-montant="pas-lu">{(quand ? tr('v4v.vendueLe', { date: quand }) : tr('v4v.vendue')) + ' · ' + tr('v4v.montantPasLu')}</p></div>}
      {!route ? <div className="n-v4-col n-vn-v4-geste">
        {/* (10 déc. soir, eBay sans extension) aucun bordereau à imprimer mais une page d'envoi (eBay : l'étiquette prépayée se prend
            chez eBay, §2.8) ⇒ le bouton y mène d'un toucher, au lieu d'un « Imprimer » éteint. */}
        {!imprimer && G.lien && G.lien.url
          ? <><BoutonBlanc icone={<IconeV3 nom="imprimer"/>} onClick={() => { try { window.open(G.lien.url, '_blank', 'noopener'); } catch (_) {} }} attrs={{ 'data-vn-geste': 'lien', 'data-href': G.lien.url, 'data-vn-v4-imprimer': 'lien' }}>{tr('vn.g.lien.' + G.lien.sorte)}</BoutonBlanc>{G.lien.sorte === 'etiquette-ebay' ? <p className="n-v4-lab" role="status" data-vn-bordereau-manque={r.cle}>{tr('ebpub.bordereau.manque')}</p> : null}</>
          : imprimer ? <BoutonBlanc icone={<IconeV3 nom="imprimer"/>} onClick={(ev) => imprimer(ev)} attrs={{ 'data-vn-geste': 'imprimer', 'data-vn-v4-imprimer': '1' }}>{tr('v4v.imprimer')}</BoutonBlanc>
          /* (11 déc., revue de la fiche Vestiaire) Pas de bordereau : pas de bouton éteint, la raison en une ligne. */
          : <p className="n-v4-lab" data-vn-v4-imprimer="0" data-vn-v4-sans-bordereau="">{tr('v4v.sansBordereau')}</p>}
      </div> : null}
      {/* (1er janv. 2027) eBay : hors UE (douane), point relais, authentificateur — ce qu'il faut savoir AVANT de poster, lu dans la commande. */}
      {!route && g && g.ebayEnvoi && r.ebayCommande ? <div className="n-v4-col" data-vn-ebay-envoi={r.cle}>{g.ebayEnvoi(r)}</div> : null}
      {/* (17 déc., lot-annule) Un e-mail d'annulation non relié pourrait être celui de cette vente : la ligne mène au geste (confirmé). */}
      {!route && r.annulEmail && G.annulee ? <ListeGroupee className="n-v4a-liste" attrs={{ 'data-lan-indice-fiche': r.cle }}>
        <LigneListe icone={<Icon name="mail" size={18}/>} titre={tr('lan.indice')} fin="chevron" onClick={G.annulee} attrs={{ 'data-vn-geste': 'annulee-indice' }}/>
      </ListeGroupee> : null}
      {r.lot && !route && !(r.acheteur || r.acheteurPhoto || suivi || r.suivi || r.delai || (Array.isArray(r.jumelles) && r.jumelles.length) || (r.achat && r.achat.remb)) ? null : <ListeGroupee className="n-v4a-liste" attrs={{ 'data-vn-v4-faits': r.cle }}>
        {/* (12 déc., lot relier-simple — « relier c'est assez compliqué ») L'ACHAT, en tête des faits : « Relier un achat » ouvre LA feuille
            unique d'un toucher (avant : « ⋯ » puis la rangée) ; relié ⇒ son prix, le toucher le montre. Le même geste que la rangée de « ⋯ ». */}
        {r.achat && (r.achat.relie === true ? (r.achat.voir || r.achat.ouvrir) : r.achat.ouvrir)
          ? <LigneListe titre={r.achat.relie === true && r.achat.kops ? r.achat.kops.texte : tr(r.achat.relie === true ? 'vl.achat' : 'vl.relierAchat')} valeur={r.achat.relie === true ? (r.achat.kops ? null : (r.achat.prix || tr('vl.reliee'))) : null} sous={r.achat.relie === true && r.achat.kops && r.achat.kops.raisonTexte ? r.achat.kops.raisonTexte : null} fin="chevron"
              onClick={r.achat.relie === true ? (r.achat.voir || r.achat.ouvrir) : r.achat.ouvrir} attrs={{ 'data-vn-v4-achat': r.achat.relie === true ? 'relie' : 'arelier', 'data-vak-achat': r.achat.relie === true && r.achat.kops ? (r.achat.kops.raison || 'lu') : undefined }}/> : null}
        {r.achat && r.achat.saisir && !r.achat.relie && !r.achat.prix && g && g.saisieSerie ? <LigneListe titre={tr('vn.g.saisieSerie')} fin="chevron" onClick={g.saisieSerie} attrs={{ 'data-vn-geste': 'saisie-serie', 'data-saisie-serie-ouvrir': 'fiche' }}/> : null}
        {r.achat && r.achat.remb ? <RembAchat remb={r.achat.remb}/> : null}
        {/* (11 déc., revue de la fiche Vestiaire) Aucune date limite lue ni estimée : la rangée se tait (jamais « — » seul). */}
        {!route && r.echeance && !r.lot ? <LigneListe titre={tr('v4v.envoyerAvant')} valeur={!r.echeance ? '—' : r.echeance.code === 'date' && r.echeance.sorte === 'estimee' ? tr('v2v.versLe', { date: r.echeance.texte }) : r.echeance.texte} fin="chevron" onClick={ouvrirPlus} attrs={{ 'data-vn-v4-echeance': r.echeance ? r.echeance.sorte : '' }}/> : null}
        {/* (9 déc., lot ebay-heure-delai) eBay : le temps qui reste avant SA date limite lue ; pas lue ⇒ « — ». */}
        {!route && r.delai ? <LigneListe titre={tr('ehd.titre')} valeur={r.delai.lu ? r.delai.texte : '—'} attrs={{ 'data-vn-delai-ebay': r.delai.lu ? String(r.delai.ms) : 'pas-lue' }}/> : null}
        {Array.isArray(r.jumelles) && r.jumelles.length ? <LigneListe titre={tr('envoi.jumelle.titre')} valeur={r.jumelles.slice(0, 3).map((x) => tr('natif.plaque.prefixe') + x).join(', ') + (r.jumelles.length > 3 ? ' +' + (r.jumelles.length - 3) : '')} fin="chevron" onClick={ouvrirPlus} attrs={{ 'data-envoi-jumelles': r.jumelles.join(',') }}/> : null}
        {r.lot && !route ? null : <LigneListe titre={tr('ac.filtre.transporteur')} valeur={r.transporteur || '—'} fin="chevron" onClick={ouvrirPlus}/>}
        {/* (11 déc., vestiaire-egalite — Julien : « la pp de l'acheteur n'apparaît pas ») Vestiaire : la photo de profil de l'acheteur,
            trouvée par SON identifiant (sinon ses initiales) ; acheteur inconnu ⇒ « — » sans visage, jamais deviné. */}
        {r.acheteur || r.acheteurPhoto ? <LigneListe image={r.site === 'vestiaire' && (r.acheteurPhoto || r.acheteur) ? <AvatarPersonne photo={r.acheteurPhoto} nom={r.acheteur} taille={50} Photo={Photo} deux attrs={{ 'data-vn-acheteur-av': r.acheteurPhoto ? 'photo' : 'initiales' }}/> : null}
          titre={tr('vn.f.acheteur')} valeur={r.acheteur || null} sous={noteAcheteurVu(r)} fin="chevron" onClick={ouvrirPlus}/> : null}   {/* (11 déc.) acheteur pas su : pas de rangée « — » */}
        {/* (11 déc., revue de la fiche Vestiaire) Le suivi : son n° (et le lien quand il est connu) ; ni n° ni lien ⇒ pas de rangée vide. */}
        {suivi || r.suivi ? <LigneListe titre={tr('v4v.suivi')} valeur={r.suivi || null} fin={suivi ? 'chevron' : null} onClick={suivi ? () => { try { window.open(suivi, '_blank', 'noopener'); } catch (_) {} } : null} attrs={{ 'data-vn-geste': 'suivre-v4', 'data-vn-v4-suivi': suivi ? '1' : '0' }}/> : null}
      </ListeGroupee>}
      <Feuille ouverte={plus} onFermer={() => setPlus(false)} titre={r.lot ? r.titre : r.num ? tr('natif.plaque.prefixe') + ' ' + r.num : tr('vn.detail')} detente="pleine" attrs={{ 'data-vn-v4-plus-feuille': '' }}>
        <DetailVentePlusV4 r={r} g={g} Icon={Icon} Generer={Generer} onFermer={() => setPlus(false)}/>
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
// (10 déc., budget de vitesse) Le TABLEAU DE TRAVAIL de l'ordinateur (À envoyer · En route) vit dans ./VentesBureau.jsx, chargé à
// la demande : le téléphone (et Aujourd'hui, qui monte Ventes) ne charge plus ses octets ni ceux de TableauTravail.

// (21 déc., niveau Revolut — moment « vente lue », validé par Julien) chargé à la demande : le robot n'alourdit pas l'ouverture.
const VenteLue = lazySur(() => import('../../robot/VenteLue.jsx'));
export default function VentesNatif({ m, g, Icon, Logo = null, Photo = null, Generer = null, plateforme = null, apresListe = null, avant = null, relances = null, nRetoursAvant = 0, retoursBloc = null, children = null, emailSites = null }) {
  // (10 déc., ventes-email-plateformes) `emailSites` : { n, noeud } — les ventes Leboncoin / eBay / Vestiaire connues par e-mail
  // seulement (src/ventes/VentesEmailSites.jsx), dites EN TÊTE d'« À envoyer » ; présentes, « rien à envoyer » ne se dit pas.
  const nEmailSites = emailSites && emailSites.n > 0 ? emailSites.n : 0;
  if (!iconePosee()) poserIcone(Icon);
  const [q, setQ] = React.useState('');
  const [choisie, setChoisie] = React.useState(null);
  const [feuilleBordEbay, setFeuilleBordEbay] = React.useState(false);   // (23 déc., ebay-parite) bordereaux eBay à la suite
  // (19 déc., Julien : « quand j'appuie sur imprimer, ça reste sur l'onglet imprimé et les informations ») Un bordereau qui s'imprime
  // (rangée ou fiche, `imprimerLigne`) referme la fiche : rien ne reste devant le PDF.
  React.useEffect(() => { const f = () => setChoisie(null); window.addEventListener('vrm:vn-imprime', f); return () => window.removeEventListener('vrm:vn-imprime', f); }, []);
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
  React.useEffect(() => { if (!cherche) setQ(''); }, [cherche]);   // (15 déc., ventes-iphone) recherche refermée ⇒ plus de filtre caché
  const ordinateur = useOrdinateur();
  const enEbay = dansEbay();
  React.useEffect(() => { if (enEbay && !ordinateur) chargerCssTelEbay(); }, [enEbay, ordinateur]);
  const refCases = React.useRef(null);   // (15 déc., ventes-iphone) la rangée des cases au téléphone (la choisie entière à l'écran)
  // (9 déc., v4) le « ⋯ » du haut ouvre la feuille de Ventes au téléphone (la maquette n'a plus de « ⋯ » dans la rangée des pilules)
  React.useEffect(() => { if (ordinateur) return undefined; const f = (e) => { if (e && e.detail && e.detail.tab === 'ventes') { e.preventDefault(); setFeuilleGestes(true); } };
    // (15 déc., ventes-iphone — revue A #2109 : la loupe touchée une 2e fois, recherche ouverte, ne faisait rien) La loupe ouvre ET
    // referme la recherche ; refermée, la liste n'est plus filtrée en silence (le mot tapé part avec elle).
    const c = () => setCherche((v) => !v);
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
  // (29 déc., revue coque) Le genre `ventes` est celui de l'espace VINTED (src/vu/nouveaute.js GENRES_ESPACE.vinted) : la liste publiée
  // ne porte que les ventes Vinted (« toutes » y mettait les ventes eBay, Leboncoin, Vestiaire : « Vinted · Ventes 1 » pour une vente eBay).
  useNouveautes('ventes', [...((E && E.rangs) || []), ...((R && R.rangs) || [])].filter((r) => (r.site || 'vinted') === 'vinted').map((r) => ({ id: r.cle, t: r.vendueLe ?? r.t })));   // (21 déc.) le nombre pour le menu
  // Les ventes connues de l'écran (À envoyer + En route) ; tant qu'aucune n'est lue, rien (le moment attend une vraie lecture).
  const rangsLus = (E && Array.isArray(E.rangs)) || (R && Array.isArray(R.rangs)) ? [...((E && E.rangs) || []), ...((R && R.rangs) || [])] : null;
  const momentVente = rangsLus ? <React.Suspense fallback={null}><VenteLue rangs={rangsLus}/></React.Suspense> : null;
  // (21 déc., moment 8) Les bordereaux arrivés depuis la dernière fois qu'il a regardé « À envoyer » : leur arrivée se joue une fois.
  const bordsE = React.useMemo(() => ((E && E.rangs) || []).filter((r) => r && r.bordLe), [E]);
  const nvBords = useNouveautes('expedier', React.useMemo(() => bordsE.map((r) => ({ id: r.cle, t: r.bordLe })), [bordsE]));
  const arrivees = m.onglet === 'envoyer' ? bordsE.filter((r) => nvBords.estNouveau(r.cle)).map((r) => ({ id: r.cle, t: r.bordLe, titre: r.titre, num: r.num, transporteur: r.transporteur,
    transporteurCle: r.transporteurCle, photo: r.photo, limite: r.echeance && r.echeance.code === 'date' ? echeanceCourte(r.echeance) : '' })) : [];
  // (17 déc., etats-erreur — audit F2) Base injoignable : rien n'arrivera. Plus aucun squelette (« ça arrive ») : « — » et la
  // raison, sans redire la panne (le bloc de la coque la dit UNE fois, §5). Une lecture RATÉE (base joignable) passe AVANT
  // l'attente : la branche « Réessayer » était inatteignable (`!E.lu` testé d'abord, une lecture ratée laisse `lu` faux).
  const baseKO = useBaseKO();
  const pasLuBase = <p className="n-vt-pas-su" data-vn-pas-su="base"><b aria-hidden="true">—</b>{' '}{tr('ee.ventes.pasLu')}</p>;
  const fg = (f) => () => { setFeuilleGestes(false); if (f) f(); };
  // (26 déc.) Dans l'espace d'un AUTRE site que Vinted (`m.site`), les notes sur les lectures de Vinted se taisent.
  const autreSite = !!m.site && m.site !== 'vinted';
  const calculsV = useCalculsEtat();
  const surEnvoyer = m.onglet === 'envoyer', surRoute = m.onglet === 'envoyes';
  // (22 déc., saisie-serie-prix — CLAUDE.md §5 « le chiffre faux est la porte pour le corriger ») « Coût d'achat · N/M renseignés »
  // ouvre la saisie en série des prix d'achat (`g.saisieSerie`, la feuille de src/ecrans/Comptabilite.jsx). Compté par la règle
  // d'avant (`bandeauPrixAchat`, src/ventesEcran.js) ; tout connu ou pas su ⇒ pas de ligne.
  const PA = m.prixAchat;
  const notePrixAchat = PA && g && g.saisieSerie ? <Groupe attrs={{ 'data-vn-prix-achat': `${PA.n}/${PA.m}` }}>
    <Rangee icone={<Icon name="tag" size={22}/>} titre={tr('vn.prixAchat.titre', { n: PA.n, m: PA.m })} fin="chevron" onClick={g.saisieSerie} attrs={{ 'data-saisie-serie-ouvrir': 'ventes' }}/>
  </Groupe> : null;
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
  // (9 déc., Julien : « Ok pour les envois sans impression ») LES ENVOIS AU QR : la ligne « À présenter au dépôt · QR »,
  // séparée des bordereaux à imprimer (le plein ne les compte pas : src/lotSelection.js) ; son toucher ouvre le QR en grand.
  // La liste est celle du modèle (`E.qr`, src/envoiDepot.js `entreeEnvoiQr`) : aucune règle ici.
  const [depotQr, setDepotQr] = React.useState(null);
  const qrE = Array.isArray(E.qr) ? E.qr : [];
  const blocQr = surEnvoyer && qrE.length ? <Groupe attrs={{ 'data-vn-qr': String(qrE.length) }}>
    <Rangee icone={<Icon name="qr" size={22}/>} titre={tr('envoiQr.ligne')} valeur={String(qrE.length)}
      sousTitre={E.plein && E.plein.n > 0 ? '' : tr('envoiQr.rien', { n: qrE.length })} fin="chevron" onClick={() => setDepotQr({ depart: qrE[0].cle })}
      attrs={{ 'data-vn-qr-ouvrir': '', 'data-vn-qr-rien': E.plein && E.plein.n > 0 ? '0' : '1' }}/>
  </Groupe> : null;
  const feuilleQr = depotQr ? <GuichetDepot envois={qrE} depart={depotQr.depart} Icon={Icon} onFermer={() => setDepotQr(null)}/> : null;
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
  const pasLusTous = usePasLus('ventes');   // (3 déc.) les sites dont les ventes n'ont pas pu être lues : « — pas lu », jamais 0
  // (29 déc., coutures — banc coutures-vinted-ventes C1) Dans l'espace d'UN site (`m.site`), seul CE site peut être « pas lu » : la puce
  // « Tous » de l'espace Vinted proposait « Vestiaire — pas lu » (un autre site, à choisir dans l'espace de Vinted).
  const pasLusP = React.useMemo(() => (m.site ? pasLusTous.filter((s) => s === m.site) : pasLusTous), [pasLusTous, m.site]);
  // (14 déc.) La rangée attend la lecture de Vinted (E.lu) : avant, elle naissait avec Leboncoin · Vestiaire · eBay, puis « Vinted »
  // s'insérait devant — chaque pilule glissait d'un cran sous le doigt (un toucher sur eBay choisissait Vestiaire, banc onglets-sites).
  // Une lecture ratée (un site « pas lu ») ne fait pas attendre : la rangée le dit.
  const baseP = !surRoute ? ((E.lu || (E.rangs.length && pasLusP.length)) ? E.rangs : null) : R && R.lu ? R.rangs : null;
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
  // (31 déc., v19-ventes) Les étapes des rangées MONTRÉES d'« En route » et l'argent attendu d'elles (src/ventes/enRoute.js) ; une puce filtre la liste.
  const [etapeR, setEtapeR] = React.useState('');
  const parmi = filtreP && g.parmi ? g.parmi(eRangsP.filter((r) => r.coche && r.coche.on).map((r) => r.coche.cle), avecRetoursP) : null;
  // Sous « Toutes » et « Annulées », la barre prend les entrées que la LISTE publie (VentesToutes, src/ventes/nombresListeVentes.js).
  const BL = NL.barre;
  const sitesL = BL ? sitesEffectifs(choixS.join(','), BL.sites || []) : [];
  const comptesL = BL ? comptesEffectifs(choixC, BL.tousComptes || []) : [];
  const barre = surListe
    ? (BL ? <BarreSitesComptes ecran="ventes" total={BL.total} sites={BL.sites || []} choixSites={sitesL} onSites={poserSites} comptes={BL.comptes || []} choixComptes={comptesL} onComptes={poserComptes} seulCache/> : null)
    : <BarreSitesComptes ecran="ventes" total={Array.isArray(baseP) ? baseP.length : null} sites={optionsS} choixSites={sitesP} onSites={poserSites} comptes={optionsC} choixComptes={comptesP} onComptes={poserComptes} seulCache/>;
  // (29 déc., coutures — banc coutures-vinted-ventes) `seulCache` : un SEUL site (l'espace Vinted, un vendeur Vinted seul) ⇒ pas de pilule
  // « Vinted · 30 » : elle ne filtrait rien et redisait le nombre de la case allumée (§7 : le même nombre deux fois sur l'écran).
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
    poser(); return observerTaille([el], poser);
  }, [elHaut]);
  const barreHaut = barre ? <div ref={setElHaut} className="n-fsc-colle" data-fsc-haut="">{barre}</div> : null;
  const toutVoir = () => { poserSites([]); poserComptes([]); };
  const nCaches = filtreP && surEnvoyer ? E.rangs.length - eRangsP.length : 0;
  const caches = <CachesParFiltre n={nCaches} cle="envoyer" onToutVoir={toutVoir}/>;
  // (28 déc., audit v18) Une liste vide SANS recherche tapée ne dit plus « Aucun colis pour «  » » (guillemets vides) : c'est le filtre
  // (site ou compte) qui la vide ⇒ dit, avec « Tout voir » (sauf si la rangée « N cachés · Tout voir » est déjà là).
  const videListe = () => (q.trim() ? <Vide phrase={tr('v2v.vide.recherche', { q: q.trim() })}/>
    : <Vide phrase={tr('v2v.vide.filtre')} action={filtreP && !nCaches ? <Bouton variante="teinte" onClick={toutVoir} attrs={{ 'data-vn-vide-tout-voir': '' }}>{tr('fsc.toutVoir')}</Bouton> : null} className="n-vn-vide-filtre"/>);
  const fp = { eff: effP, filtre: filtreP, garder, barre, caches, phrase: phraseP, texte: texteP, retours: avecRetoursP, texteComptes: comptesP.length ? texteFiltre([], comptesP, optionsComptes(Array.isArray(baseP) ? baseP : [])) : '',
    // Filtré sans la fonction du lot restreint : le plein se tait (jamais imprimer un colis caché par le filtre).
    plein: filtreP ? (parmi ? parmi.plein : { ...E.plein, n: 0, occupe: false, dispo: false }) : null, imprimer: parmi ? parmi.imprimer : null };
  // (27 déc.) Dans l'espace d'un autre site que Vinted, le nombre publié peut manquer (lecture de Vinted) alors que SA liste est lue :
  // « À envoyer · — » au-dessus de quatre colis. Le nombre est alors celui des rangées montrées.
  const nEnvP = filtreP ? eRangsP.length : m.nEnv != null ? m.nEnv : autreSite && E.lu ? eRangsP.length : null;
  const nRouteP = filtreP ? (rRangsP ? rRangsP.length : undefined) : m.nRoute;
  // ── (10 déc. après-midi — Julien : « Pareil pour les ventes : ventes annulées, en cours, litige, retour. Du coup, retour va avec
  // litige ») LES QUATRE CASES : En cours (à envoyer, puis en route, puis les autres en cours) · Terminées · Annulées · Retours et
  // litiges. La règle : src/ventes/quatreCases.js (publiée par la liste, `NL`) ; « En cours » compte ce qu'il MONTRE (à envoyer +
  // en route + les autres en cours publiés), jamais un nombre d'une autre source. Pas su ⇒ « — » (la case garde sa place).
  // (11 déc.) UNE vente, UNE place sous En cours : la liste publie TOUTES ses ventes En cours ; celles déjà MONTRÉES comme rangées à
  // envoyer ou en route (ou dans le groupe « Reçues par e-mail ») ne sont ni redites ni recomptées, le reste est dit sous « autres ».
  // Avant : « En cours 3 » à côté de « Toutes · 2 » (la vente Leboncoin, « En cours » dans la liste, comptée deux fois), et une vente
  // « Livrée » absente des rangées n'était comptée nulle part (somme des cases ≠ Toutes). Identité `site:n°` (la clé de la rangée sans
  // son préfixe : `l:`, `v:`, `p:`, `vc:`, `e:compte:`), jamais le titre.
  const idRangV = (r) => (r && r.site && r.cle ? r.site + ':' + String(r.cle).split(':').pop() : '');
  const montresV = new Set([...(E.rangs || []), ...((R && R.rangs) || [])].map(idRangV).filter(Boolean));
  // Attendu tant que les rangées à envoyer ET en route ne sont pas lues : sinon une vente pas encore montrée passait un instant sous
  // « autres » puis en sortait (banc onglets-v3 : « Autres en cours · 12 » apparu puis retiré, l'écran sautait).
  // (11 déc., ventes-vide) Un site encore en lecture : les nombres de ce qui EST lu (`NL.provisoire`), dits « au moins » — au téléphone
  // tout de suite (les cases ne bougent pas : seul leur chiffre change), à l'ordinateur passé l'attente (le segmenté ne se redessine pas
  // à chaque site lu, 8 déc.). Jamais « — » quand des ventes sont connues ; jamais un total complet quand un site manque (§5).
  const provV = NL.provisoire && (!ordinateur || comptesAttendus) ? NL.provisoire : null;
  const nbV = (k) => (NL[k] != null ? NL[k] : provV ? provV[k] : null);
  const autresPub = Array.isArray(NL.autres) ? NL.autres : provV && Array.isArray(provV.autres) ? provV.autres : null;
  const manqueV = Array.isArray(NL.manque) ? NL.manque : [];
  const autresLus = Array.isArray(autresPub) && E.lu && R && R.lu ? autresPub.filter((x) => !montresV.has(String(x.cle)) && !x.emailBloc) : null;
  // Une RELECTURE (la liste repasse un instant par « pas su ») ne retire pas le groupe déjà posé : la dernière liste lue reste jusqu'à
  // la suivante (jamais inventée : avant la première lecture, « pas su » reste « pas su ») — banc onglets-v3, 1512 : le groupe
  // « Autres en cours » disparaissait à ~11 s puis revenait.
  const autresDernier = React.useRef(null);
  if (autresLus) autresDernier.current = autresLus;
  const autresNL = autresLus || autresDernier.current;
  const nAutresV = autresNL ? autresNL.length : null;
  // (27 déc. soir) À expédier et En route : deux onglets. Une vente « en cours » qu'aucune rangée ne montre va avec celle que SON état dit : partie
  // (« Livrée », « En route ») ⇒ En route ; sinon (payée, à vérifier) ⇒ À expédier. Jamais cachée, jamais dans les deux.
  const estPartieV = (x) => categorieVente(x && x.etat) === 'route', nAutresRoute = autresNL ? autresNL.filter(estPartieV).length : null;
  // Les ventes SÛRES connues par e-mail seulement (le groupe « Reçues par e-mail », pas encore parties) : dans « Toutes » (la liste les
  // range « À envoyer »), donc aussi dans En cours — comptées ici, montrées dans leur groupe. Même filtre que la liste.
  const suresEmail = emailSites && Array.isArray(emailSites.sures) ? emailSites.sures : [];
  const nEmailSures = comptesP.length ? 0 : sitesP.length ? suresEmail.filter((s) => sitesP.includes(s)).length : suresEmail.length;
  // Ce qui est MONTRÉ sous En cours : les rangées à envoyer (lues), en route (lues), les autres publiées, les ventes reçues par e-mail.
  const nEnvMontre = E.lu || E.rangs.length ? eRangsP.length : null, nRouteMontre = rRangsP ? rRangsP.length : null;
  // (2 janv. 2027) UN SEUL NOMBRE : une commande dont l'acheteur demande l'annulation n'est pas « à expédier ». L'onglet disait 3, la liste 2 :
  // elle sort du nombre et garde SA ligne sous la liste (`groupeAnnul`), avec son geste. Identité `ebay:n°`.
  const annulP = garder((m.annulations || []).filter((x) => x && x.cle)), clesAnnul = new Set((m.annulations || []).map((x) => String(x.cle)));
  const nAnnulV = autresNL ? autresNL.filter((x) => !estPartieV(x) && clesAnnul.has(String(x.cle))).length : 0;
  const nCoursV = nEnvMontre != null && nRouteMontre != null && nAutresV != null ? nEnvMontre + nRouteMontre + nAutresV + nEmailSures : null;
  const nExpedierV = nEnvMontre != null && nAutresV != null ? nEnvMontre + nEmailSures + (nAutresV - nAutresRoute - nAnnulV) : null, nEnRouteV = nRouteMontre != null && nAutresV != null ? nRouteMontre + nAutresRoute : null;   // leur somme + `nAnnulV` = nCoursV
  const caseActive = m.onglet === 'envoyer' || m.onglet === 'envoyes' ? 'cours' : m.onglet;
  const nToutesV = nbV('toutes');
  // « Au moins » : un site manque (lecture, pas su, comptes pas lus) et un nombre est dit. Les sites NOMMÉS sous « Pourquoi ? » (§7).
  // « Au moins 0 » ne se dit jamais (§5) : une case à 0 quand un site manque reste « — » (pas su), jamais un zéro.
  const NOM_SITE_V = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };
  const auMoinsV = manqueV.length > 0 && nToutesV != null;
  const plancherV = (n) => (auMoinsV && n === 0 ? null : n);
  // Les mêmes noms et le même ordre que l'extension (vinted-sync-extension/vrm-badge.js `FILTRES_V9`).
  const CASES_V = [['envoyer', 'envoyer', tr('vq.expedier'), plancherV(nExpedierV)], ['route', 'envoyes', tr('vv.seg.route'), plancherV(nEnRouteV)], ['terminees', 'terminees', tr('vq.terminees'), plancherV(nbV('terminees'))], ['retours', 'retours', tr('vq.retours'), plancherV(nbV('retours'))], ['annulees', 'annulees', tr('vq.annulees'), plancherV(nbV('annulees'))]];
  const rienLuDit = useRienLuDit('ventes');   // (2 janv., v25) « pas encore lues » le dit déjà, avec son geste : pas un second « Pourquoi ? »
  const pourquoiManque = auMoinsV && !rienLuDit ? <Pourquoi attrs={{ 'data-vq-manque': manqueV.join(',') }}>{tr('vq.manque', { sites: manqueV.map((x) => (Logo && Logo.nom ? Logo.nom(x) : '') || NOM_SITE_V[x] || x).join(', ') })}</Pourquoi> : null;
  React.useEffect(() => { try { window.__vrmVq = { toutes: NL.toutes, cours: NL.cours, terminees: NL.terminees, annulees: NL.annulees, retours: NL.retours, autres: nAutresV, coursMontre: nCoursV, auMoins: auMoinsV, manque: manqueV, provisoire: !!provV }; } catch (_) {} });   // (10 déc.) pour les bancs
  const attrsCaseV = (c, o, n) => ({ 'data-vq-case': c, 'data-colis-onglet-choix': o, 'data-colis-onglet-n': n != null ? String(n) : '', 'data-vq-au-moins': auMoinsV && n != null ? '1' : undefined,
    ...(o === 'envoyer' || o === 'envoyes' ? { 'data-vq-sous': o, 'data-vq-sous-n': (o === 'envoyer' ? nEnvMontre : nRouteMontre) != null ? String(o === 'envoyer' ? nEnvMontre : nRouteMontre) : '', 'data-vq-envoyer-n': o === 'envoyer' && nEnvP != null ? String(nEnvP) : undefined, 'data-fp-filtre': filtreP ? effP : undefined } : {}) });
  // L'argent en attente : jamais une somme tant que la liste entière n'est pas lue, ou quand un site manque (§5).
  const autresRouteV = surRoute && autresNL ? autresNL.filter(estPartieV) : [];
  const luRoute = React.useMemo(() => (surRoute && rRangsP ? lireEnRoute(rRangsP, autresRouteV) : null), [surRoute, rRangsP && rRangsP.map((r) => r.cle).join('|'), R && R.rangs, autresNL]);   // eslint-disable-line react-hooks/exhaustive-deps
  const etapeE = etapeEffective(etapeR, luRoute);
  const rRangsE = etapeE ? luRoute.etapes[etapeE].filter((r) => rRangsP.includes(r)) : rRangsP;
  const teteRoute = surRoute && luRoute ? <TeteRoute lu={luRoute} choix={etapeE} onChoix={setEtapeR} auMoins={nAutresRoute == null || auMoinsV}/> : null;
  const autresV = autresNL ? autresNL.filter((x) => estPartieV(x) === surRoute && (surRoute || !clesAnnul.has(String(x.cle))) && (!surRoute || !etapeE || etapeRoute(x) === etapeE)).filter((x) => !q.trim() || String(x.titre || '').toLowerCase().includes(q.trim().toLowerCase())) : [];
  // (28 déc., v18) Toucher une vente « Autres en cours » : SA fiche, celle de « Toutes » (par son identité `site:n°`, jamais son titre).
  const ouvrirAutre = (x) => { try { window.__vrmVenteAOuvrir = { cle: x.cle, at: Date.now() }; } catch (_) {} g.onglet('toutes'); setTimeout(() => { try { window.dispatchEvent(new Event('vrm:ouvrir-vente')); } catch (_) {} }, 60); };
  const annulV = surEnvoyer ? annulP.filter((x) => !q.trim() || (x.titre + ' ' + x.num).toLowerCase().includes(q.trim().toLowerCase())) : [];
  const groupeAnnul = (ordi) => (annulV.length ? <div data-ebay-ne-pas-poster={String(annulV.length)}>
    <div className="n-v4-col" data-vn-v4-section="annulation"><Lab>{tr('ebAnn.titre', { n: annulV.length })}</Lab></div>
    <ListeGroupee attrs={{ 'data-vn-liste': 'annulation' }}>
      {annulV.map((x) => { const a = (autresNL || []).find((y) => String(y.cle) === x.cle) || {}; return <LigneListe key={x.ident} image={a.photo && Photo ? <Photo src={a.photo} alt="" loading="lazy" decoding="async"/> : null}
        icone={<LogoSite site="ebay" taille={ordi ? 18 : 22} nom="eBay"/>} titre={x.titre} sous={joint(x.num ? tr('retours.numero', { n: x.num }) : '', tr('ebAnn.garde'))} valeur={a.prix || ''}
        fin={g.repondreAnnulation ? <span style={{ flex: 'none', marginLeft: 10 }}><Bouton variante="teinte" onClick={g.repondreAnnulation} attrs={{ 'data-ebay-annul-repondre': x.orderId }}>{tr('ebAnn.repondre')}</Bouton></span> : null}
        attrs={{ 'data-ebay-ne-pas-poster-cmd': x.orderId, 'data-colis-ident': x.ident, 'data-numero': x.num }}/>; })}
    </ListeGroupee>
  </div> : null);
  const groupeAutres = (ordi) => (autresV.length ? <div data-vq-autres={String(autresV.length)}>
    <div className="n-v4-col" data-vn-v4-section="autres"><Lab>{tr('vq.autresCours', { n: autresV.length.toLocaleString(localeCourante()) })}</Lab></div>
    <ListeGroupee attrs={{ 'data-vn-liste': 'autres' }}>
      {/* (11 déc., Julien : une vente Vestiaire sans photo sous « Autres en cours ») La photo de l'ARTICLE de la vente (celle que sa
          lecture porte, identité de la vente), sinon le logo du site comme avant. */}
      {autresV.map((x) => <LigneListe key={x.cle} image={x.photo && Photo ? <Photo src={x.photo} alt="" loading="lazy" decoding="async"/> : null} icone={<LogoSite site={x.site} taille={ordi ? 18 : 22} nom={Logo && Logo.nom ? Logo.nom(x.site) : x.site}/>} titre={x.titre || tr('vq.sansTitre')}
        sous={joint(x.etat, x.aVerifier ? tr('vq.aVerifier') : '')} valeur={x.prix || ''} fin={g.onglet ? 'chevron' : null} onClick={g.onglet ? () => ouvrirAutre(x) : null} attrs={{ 'data-vq-autre': x.cle, 'data-vq-a-verifier': x.aVerifier ? '1' : undefined }}/>)}
    </ListeGroupee>
  </div> : null);
  const rangs = surEnvoyer ? filtrerRangs(eRangsP, q) : surRoute && R ? filtrerRangs(rRangsE || [], q) : [];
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
        attrs={{ 'data-vn-plein': String(P.n), 'data-colis-barre-btn': 'imprimer', 'data-imprimer-prets': P.nVentes, 'data-impr-lot': P.nVentes, 'data-impr-pret': P.pret ? '1' : '0', 'data-impr-retours-coches': P.nRetours }}>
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
  // (24 déc.) « au moins » NOMME le compte pas lu (« shop_x pas lu · au moins ») — la page de l'onglet Vinted qui le disait est retirée.
  const manqueEnv = Array.isArray(m.manque) ? m.manque : [];
  // Dans l'espace Vinted (filtre « Vinted » seul, aucun compte choisi), la liste est elle aussi partielle : « au moins » s'y dit, sur SON nombre.
  const auMoinsIci = !!(m.auMoins && m.nEnv != null && comptesP.length === 0 && (!filtreP || sitesP.includes('vinted')));
  const nAuMoins = filtreP ? nEnvP : m.nEnv;
  const ditManque = auMoinsIci && manqueEnv.length ? (manqueEnv.length === 1 ? tr('esc.i.auMoinsUn', { nom: manqueEnv[0] }) : tr('esc.i.auMoinsN', { n: manqueEnv.length })) : '';
  const teteListe = joint(auMoinsIci && nAuMoins != null ? tr('vn.auMoins', { n: nAuMoins }) : '', ditManque, !filtreP && m.presses > 0 ? tr('sv.presses.envoyer', { n: m.presses }) : '', ecart, phraseP) || tr('vv.seg.expedier');
  // (8 déc.) Rien d'autre à dire que le nom de l'onglet ⇒ pas d'en-tête (le segmenté le dit déjà).
  const teteSeule = teteListe === tr('vv.seg.expedier');
  // (audit d'utilité du 19 nov.) UN bouton « Filtrer » au lieu de la rangée des sites ; les gestes rares (Préparer mes colis,
  // Je dépose, la tournée, Emballer — décision n° 6 en attente de Julien : ils RESTENT) sont rangés derrière « ⋯ ».
  const filtre = plateforme ? <Bouton variante="texte" onClick={() => setFeuillePlateforme(true)} attrs={{ 'data-vn-plateforme': plateforme.cle }}>{plateforme.cle === 'toutes' ? tr('vn.filtrer') : plateforme.libelle}</Bouton> : null;
  const actionPlateforme = <>{filtre}{surEnvoyer || g.sections ? <BoutonIcone libelle={tr('vn.plus')} icone={<Icon name="more" size={22}/>} onClick={() => setFeuilleGestes(true)} attrs={{ 'data-vn-plus': '' }}/> : null}</>;
  const comptesPrets = comptesAttendus || (E.lu && (filtreP || (m.nEnv != null && m.nRoute != null)) && NL.toutes != null && NL.annulees != null);
  // (10 déc. après-midi) LES QUATRE CASES (le segmenté de l'ordinateur) ; sous « En cours », le choix À envoyer · En route (un
  // tableau à la fois à l'ordinateur), les mêmes onglets qu'avant (`envoyer`, `envoyes`).
  const segment = <>
    <Segmente forme="pilules" libelle={tr('vv.seg.label')} valeur={m.onglet} onChange={g.onglet}
      options={[...CASES_V.map(([c, o, lib, n]) => ({ cle: o, libelle: lib, n: comptesPrets && n ? n : undefined, retenir: true, pret: !!comptesPrets, attrs: attrsCaseV(c, o, n) })),
        // « Toutes » : la somme des quatre (la liste entière, son tableau) — après les cases, jamais une case de plus.
        { cle: 'toutes', libelle: tr('vq.toutes'), n: comptesPrets && nToutesV && !auMoinsV ? nToutesV : undefined, retenir: true, pret: !!comptesPrets,   /* « au moins N » : dit une fois, sur la ligne dessous (§7) */ attrs: { 'data-colis-onglet-choix': 'toutes', 'data-colis-onglet-n': nToutesV != null ? String(nToutesV) : '', 'data-vq-toutes': '', 'data-vq-au-moins': auMoinsV ? '1' : undefined } }]}/>
    {comptesPrets && auMoinsV && !(rienLuDit && !nToutesV) ? <span className="vq-au-moins" data-vq-au-moins-ligne=""><span className="vq-au-moins-mot">{tr('vq.toutes') + (nToutesV ? ' · ' + tr('vq.auMoinsN', { n: nToutesV.toLocaleString(localeCourante()) }) : '')}</span>{pourquoiManque}</span> : null}
  </>;
  // (10 déc. après-midi) Les quatre cases en DEUX rangées de deux (le nom entier de chaque case, dans les cinq langues), comme Achats.
  // (13 déc., Julien : « en route, litige, annulé, essaye de faire ça sur une seule ligne ») UNE ligne de pilules (le nom entier et
  // son nombre dans une pastille, comme les onglets de Kops) qui défile de côté si la langue est longue ; les mêmes boutons, les mêmes repères.
  // (15 déc., ventes-iphone — captures de Julien : sous « Annulées », la case choisie coupée au bord droit ; sous « Terminées », une
  // demi-case à gauche) La case CHOISIE est toujours entière à l'écran, la rangée posée sur le début d'une case (src/natif/defileChoisi.js) ;
  // le fondu se pose seulement du côté où il reste des cases (`data-defile-bords`).
  React.useLayoutEffect(() => {
    const d = refCases.current; if (!d || ordinateur) return undefined;
    const el = d.querySelector('[data-colis-onglet-choix="' + m.onglet + '"]');
    montrerChoisi(d, el, parseFloat(getComputedStyle(d).scrollPaddingLeft) || 0);
    return suivreBords(d);
  }, [m.onglet, comptesPrets, ordinateur, CASES_V.map((c) => c[3]).join(',')]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (15 déc., ventes-iphone — capture de Julien : « Terminées 2 173 » à côté de « Tous 2 176 · Vinted 2 172 », la pilule Vestiaire cochée
  // hors de l'écran) Les nombres des cases sont ceux des sites COCHÉS : quand un filtre est posé, la ligne sous les cases le DIT
  // (« Vinted, Vestiaire seulement »), jamais un écart muet entre les cases et « Tous ».
  const texteCasesV = surListe ? ((sitesL.length || comptesL.length) && BL ? texteFiltre(sitesL, comptesL, BL.tousComptes || []) : '') : texteP;
  // (31 déc., v19-ventes) Les comptes choisis, visibles dans chaque onglet (src/ventes/ChoixComptes.jsx).
  const choixComptesV = ordinateur ? null : surListe ? <ChoixComptesVentes comptes={(BL && BL.tousComptes) || []} choix={comptesL}/> : <ChoixComptesVentes comptes={optionsComptes(Array.isArray(baseP) ? baseP : [])} choix={comptesP}/>;
  // Le compte choisi est dit par ce bouton : la phrase du filtre ne garde que le site (jamais deux fois le même mot sur la ligne, §7).
  const comptesDits = !!choixComptesV && (surListe ? comptesL : comptesP).length > 0, sitesDits = texteFiltre(surListe ? sitesL : sitesP, [], []);
  // « Toutes les ventes » (la somme des quatre cases) : un lien discret sous les cases, la liste entière.
  const toutesLigneV = <div className={'vq-toutes-ligne' + (m.onglet === 'terminees' ? ' vco-avec-periode' : '')}><Bouton variante="texte" className="vq-toutes" onClick={() => g.onglet && g.onglet('toutes')}
      attrs={{ 'aria-pressed': m.onglet === 'toutes' ? 'true' : 'false', 'data-colis-onglet-choix': 'toutes', 'data-colis-onglet-n': nToutesV != null ? String(nToutesV) : '', 'data-vq-toutes': '', 'data-vq-au-moins': auMoinsV ? '1' : undefined }}><span>{tr('vq.toutes')}</span>{nToutesV != null && plancherV(nToutesV) != null ? <span className="vq-toutes-n">{' · ' + (auMoinsV ? tr('vq.auMoinsN', { n: nToutesV.toLocaleString(localeCourante()) }) : nToutesV.toLocaleString(localeCourante()))}</span> : null}</Bouton>{nToutesV != null ? pourquoiManque : null}{m.onglet === 'terminees' ? <ChoixPeriode/> : null}{texteCasesV && (!comptesDits || sitesDits) ? <span className="vq-toutes-filtre" data-vq-filtre={texteCasesV}>{tr('fp.seulement', { site: comptesDits ? sitesDits : texteCasesV })}</span> : null}{choixComptesV}</div>;
  const tuilesCases = <>
    <Tuiles colonnes={4} className="vq-tuiles n-cases4 vq-une-ligne" attrs={{ ref: refCases, 'data-vq-defile': '', 'data-attente-tot': '' }}>
      {CASES_V.map(([c, o, lib, n]) => <Tuile key={c} libelle={lib} valeur={n != null ? n.toLocaleString(localeCourante()) : null} onClick={() => g.onglet && g.onglet(o)} actif={m.onglet === o} attrs={attrsCaseV(c, o, n)}/>)}
    </Tuiles>
    {toutesLigneV}
  </>;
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
        <Rangee icone={<Icon name="printer" size={22}/>} titre={tr('vv.format')} valeur={nomFormatImpression(E.format)} fin="chevron" onClick={fg(g.format)} attrs={{ 'data-impr-format': E.format }}/>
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
    const attenteBureau = <div className="n-vt-attente-bureau" aria-busy="true"><AttenteListe geste={263}/></div>;
    return <><ArriveeBordereau nouveaux={arrivees}/>
      {barreHaut}{momentVente}
      {/* (8 déc.) Tant que les nombres ne sont pas tous sus, la forme d'attente : l'entrée « Commandes annulées » et les nombres du
          segmenté arrivaient APRÈS le tableau et le poussaient de 76 px. */}
      {/* (10 déc.) Le tableau arrive avec son morceau (./VentesBureau.jsx) : la même forme d'attente pendant ce temps (rien ne saute). */}
      {/* (17 déc., etats-erreur — audit F2) Base injoignable ou lecture ratée : « — » et la raison, jamais l'attente sans fin. */}
      {!comptesPrets && !E.rangs.length && baseKO ? <>{segment ? <div className="n-vt-segment">{segment}</div> : null}{pasLuBase}</>
      : !comptesPrets && !E.rangs.length && E.erreur ? <VideRienLu ecran="ventes" rate={<Vide icone={<Icon name="cloudOff" size={40}/>} phrase={tr('v2v.erreur')}
          action={g.relire ? <Bouton variante="texte" onClick={g.relire} attrs={{ 'data-vt-reessayer': '' }}>{tr('commun.reessayer')}</Bouton> : null}/>}/>
      : !comptesPrets ? attenteBureau
      : <React.Suspense fallback={attenteBureau}><VentesBureau m={m} g={g} Icon={Icon} Logo={Logo} Photo={Photo} Generer={Generer} segment={<div className="n-vt-segment">{segment}</div>} avant={notePrixAchat || blocQr || avantA ? <>{notePrixAchat}{blocQr}{avantA}</> : null} avantRoute={teteRoute} filtreEtape={etapeE ? () => rRangsE : null} apresListe={apresListe} emailSites={emailSites}
        filtre={filtre} onOutils={() => setFeuilleGestes(true)} fp={fp}/>
        {/* (11 déc.) « Autres en cours » DANS le même chargement que le tableau : posé avant lui (forme d'attente plus courte), le groupe
            était repoussé hors de l'écran à l'arrivée du tableau (banc onglets-v3, 1512 : « Autres en cours · 12 » 897 → hors vue). */}
        {caseActive === 'cours' ? <>{groupeAnnul(true)}{groupeAutres(true)}</> : null}</React.Suspense>}
      {children}
      {feuilles}
      {feuilleQr}
    </>;
  }
  // `vv-tete` : la section des colis cache tout le reste sous « Toutes » (src/design/ventes-verre.css) — le segmenté doit rester.
  // Sous « Terminées », la liste est VentesToutes (son tableau à l'ordinateur) : ici, seulement le segmenté pour revenir
  // (avant le 20 nov., la page natif de « Toutes » était cachée par cette règle : on ne revenait plus à « À envoyer »).
  // (10 déc. après-midi) Sous « Retours et litiges », les retours à suivre (étiquettes, colis qui reviennent, litiges : le bloc
  // `RetoursVentes`, les mêmes gestes) passent AVANT la liste des ventes de la case ; « À régler » reste dans « ⋯ ».
  // ⚠️ (20 déc., train 4 — banc puces-egales P2, captures de Julien « la puce choisie plus grosse ») Au téléphone, « Terminées »,
  // « Annulées », « Retours » montraient une AUTRE ligne (les cases d'avant, pastilles grises, la rangée des sites au-dessus) : toucher
  // un statut faisait sauter toute la ligne de 56 px. La MÊME ligne de statuts que sous « En cours » (StatutsChoix, la puce des sites
  // en tête) ; seule la puce choisie change de couleur.
  const formeL = !ordinateur ? formeStatuts() : '';
  const fusionL = formeL === 'b' && barre ? React.cloneElement(barre, { fusion: true }) : null;
  const segListeTel = formeL ? <>
    <StatutsChoix forme={formeL} ligneClasse="n-cases4 vq-une-ligne" attrs={{ 'data-attente-tot': '', 'data-vn-colle': '' }} libelle={tr('vv.seg.label')} valeur={m.onglet} onChange={g.onglet}
      avant={fusionL} principaux={['envoyer', 'envoyes', 'terminees']}
      options={[...CASES_V.map(([c, o, lib, n]) => ({ cle: o, libelle: lib, n: comptesPrets && n != null ? n : undefined, attrs: attrsCaseV(c, o, n) })),
        ...(formeL === 'b' ? [] : [{ cle: 'toutes', libelle: tr('vq.toutes'), n: comptesPrets && nToutesV != null && !auMoinsV ? nToutesV : undefined, attrs: { 'data-colis-onglet-choix': 'toutes', 'data-colis-onglet-n': nToutesV != null ? String(nToutesV) : '', 'data-vq-toutes': '', 'data-vq-au-moins': auMoinsV ? '1' : undefined } }])]}/>
    {formeL === 'b' ? toutesLigneV : null}
  </> : tuilesCases;
  if (surListe) return <><div className="vv-tete">{fusionL ? null : barreHaut}<div className={ordinateur ? 'n-vt-segment n-vt-segment-seul' : 'n-vt-segment n-vt-segment-tel vq-cases-tel'} data-vn="ventes" data-vn-onglet={m.onglet}>{ordinateur ? segment : segListeTel}{ordinateur ? filtre : null}{ordinateur ? <BoutonIcone libelle={tr('vn.plus')} icone={<Icon name="more" size={22}/>} onClick={() => setFeuilleGestes(true)} attrs={{ 'data-vn-plus': '' }}/> : null}</div>{/* (24 déc., litiges-sites) DANS `vv-tete` : sous une case de liste, la section des colis cache tout ce qui n'y est pas (src/design/ventes-verre.css, `data-vv-toutes`) — le côté litiges et les colis retour étaient montés mais jamais vus. */}{/* (1er janv. 2027) Un compte dont la liste n'a pas été relue manque aux chiffres de « Terminées » : il est nommé ici aussi. */}{m.onglet === 'terminees' ? <NoteVentesPasRelues liste={m.pasRelues} lieu="terminees"/> : null}{m.onglet === 'retours' && retoursBloc ? <div className="vq-retours-bloc" data-vq-retours-bloc="">{retoursBloc}</div> : null}</div><DonneesDu flux={['ventes', 'commandes']}/>{momentVente}{children}{feuilles}</>;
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
    // (18 déc., maquettes « statuts » à choisir) Le choix du statut d'Annonces, Ventes et Achats en UN composant (src/natif/StatutsChoix.jsx) ;
    // sans forme choisie, les cases d'avant.
    const formeStc = formeStatuts();
    // (19 déc.) En B : les QUATRE statuts sur la ligne (bancs ligne-transport T3, ventes-quatre-cases), « Toutes » reste le lien
    // discret dessous (la liste entière, « au moins N » et « Pourquoi ? ») ; en A et C, « Toutes » est un choix de la feuille.
    // (19 déc., onglets-sites — audit de design §1.6) En B, UNE ligne : la puce des sites (« Tous ⌄ » ouvre leur feuille) en tête des
    // statuts ; la rangée des sites au-dessus disparaît (src/natif/FiltrePlateformes.jsx `fusion`).
    const fusionSites = formeStc === 'b' && barre ? React.cloneElement(barre, { fusion: true }) : null;
    const segTel = formeStc ? <>
      <StatutsChoix forme={formeStc} ligneClasse="n-cases4 vq-une-ligne" attrs={{ 'data-attente-tot': '', 'data-vn-colle': '' }} libelle={tr('vv.seg.label')} valeur={m.onglet} onChange={g.onglet}
        avant={fusionSites}
        principaux={['envoyer', 'envoyes', 'terminees']}
        options={[...CASES_V.map(([c, o, lib, n]) => ({ cle: o, libelle: lib, n: comptesPrets && n != null ? n : undefined, attrs: attrsCaseV(c, o, n) })),
          ...(formeStc === 'b' ? [] : [{ cle: 'toutes', libelle: tr('vq.toutes'), n: comptesPrets && nToutesV != null && !auMoinsV ? nToutesV : undefined, attrs: { 'data-colis-onglet-choix': 'toutes', 'data-colis-onglet-n': nToutesV != null ? String(nToutesV) : '', 'data-vq-toutes': '', 'data-vq-au-moins': auMoinsV ? '1' : undefined } }])]}/>
      {formeStc === 'b' ? toutesLigneV : m.onglet === 'toutes' && comptesPrets && auMoinsV ? <span className="vq-au-moins stc-note" data-vq-au-moins-ligne=""><span className="vq-au-moins-mot">{tr('vq.toutes') + (nToutesV ? ' · ' + tr('vq.auMoinsN', { n: nToutesV.toLocaleString(localeCourante()) }) : '')}</span>{pourquoiManque}</span> : null}
    </> : tuilesCases;
    const peutImprimer = (P.n > 0 || P.occupe) && (P.dispo || P.occupe);
    // (11 déc., ventes-vide — capture de Julien : un bouton gris « Aucun bordereau à imprimer » pleine largeur) §7 : aucun bouton qui ne
    // dit qu'un état. Rien à imprimer, SU (ventes ET bordereaux lus) ⇒ pas de bouton. Tant que ce n'est pas su, il garde sa place (rien
    // ne saute à l'arrivée des bordereaux) ; « Bordereaux » reste dans « ⋯ ».
    const boutonImprimerVu = P.n > 0 || P.occupe || !E.lu || E.bordsLus === false;
    const { liste: ebaySansEtiquette, lien: lienEbaySansEtiquette } = ebaySansEtiquetteDe(liste);
    const libImprimer = !E.lu || E.bordsLus === false ? tr('v4.imprimer') : P.n > 0 ? (filtreP ? tr('fsc.imprimer', { texte: tr('vt.imprimerN', { n: P.n }), filtre: texteP }) : tr('vt.imprimerN', { n: P.n })) : P.occupe ? tr('v2v.imprimer') : tr('v4.rienImprimer');
    // (12 déc., revue des captures) Une limite LUE et passée n'est pas « avant demain » : elle a son groupe « En retard ». Seule une
    // limite lue fait un retard (`echeanceRangee` : une estimée dépassée devient 'estimee-depassee', jamais 'retard', §5).
    const estRetard = (r) => !!(r.echeance && r.echeance.sorte === 'lue' && r.echeance.code === 'retard');
    const retards = liste.filter(estRetard);
    const presses = liste.filter((r) => r.echeance && r.echeance.ambre && !estRetard(r));
    const ensuite = liste.filter((r) => !(r.echeance && r.echeance.ambre) && !estRetard(r));
    // « Cette semaine » seulement si CHAQUE échéance du reste est connue et à 7 jours au plus ; sinon « Ensuite » (une estimation
    // n'est qu'un plancher, §5 : on ne l'annonce pas « cette semaine »).
    const semaine = ensuite.length > 0 && ensuite.every((r) => r.echeance && r.echeance.sorte === 'lue' && r.echeance.dans != null && r.echeance.dans <= 7);
    const nAVerifierTel = liste.filter(estAVerifier).length;
    const aVerifierEnTete = nAVerifierTel >= 2;
    const plusieursComptes = new Set([...liste, ...((m.envoyer && m.envoyer.rangs) || []), ...((m.route && m.route.rangs) || [])].map((r) => r && r.compte).filter(Boolean)).size > 1;   // (18 déc.) le compte sur la rangée : plusieurs comptes seulement
    const rendreV = (r) => <RangeeV3Vente key={r.cle} r={r} g={g} Photo={Photo} Generer={Generer} onOuvrir={setChoisie} aVerifierEnTete={aVerifierEnTete} plusieursComptes={plusieursComptes}/>;
    return (
      <><ArriveeBordereau nouveaux={arrivees}/>
        <Page titre={tr('vn.titre')} attrs={{ 'data-vn': 'ventes', 'data-vn-onglet': m.onglet, 'data-vn-v3': '', 'data-vn-v4': '' }}
          recherche={cherche ? <ChampRecherche valeur={q} onChange={setQ} placeholder={tr('v2v.rechercher')} libelle={tr('v2v.rechercher')} onScanner={g.retrouver} attrs={{ 'data-vn-champ': '' }}/> : null}>
          {/* (14 déc.) 6 px de plus que la rangée (16) : la gouttière v4 de 22. (Julien : « on ne peut pas cliquer sur les onglets ») La rangée des sites en haut de la page, comme sous « Toutes »
              et à l'ordinateur (elle n'était que dans « ⋯ ») : elle filtre la liste, les nombres et le plein. */}
          {barre && !fusionSites ? <div className="n-fsc-colle" style={{ paddingLeft: 6, paddingRight: 6 }} data-fsc-haut="" data-vn-v3-barre="">{barre}</div> : null}
          {momentVente}
          {/* (1er janv. 2027) `data-vn-colle` est sur la ligne des statuts (refonte-tel.css, « LA LIGNE DES ÉTATS RESTE EN HAUT ») : « Toutes » défile. */}
          <div className="vq-cases-tel" aria-busy={comptesPrets || baseKO || E.erreur ? undefined : 'true'}>{segTel}</div>
          <NoteVentesPasRelues liste={m.pasRelues} lieu="ventes"/>{autreSite ? null : <NoteAnnuleesParToi lieu="ventes"/>}
          {surEnvoyer && boutonImprimerVu ? <div className="n-v4-col">
            {/* (9 déc.) Le bouton est là dès la 1re image (rien ne saute) ; ses nombres n'existent qu'une fois Ventes lu (« pas su » ≠ 0). */}
            <BoutonBlanc icone={<IconeV3 nom="imprimer"/>} onClick={peutImprimer ? (fp.imprimer || g.imprimer) : null}
              attrs={{ 'data-vn-plein': E.lu ? String(P.n || 0) : undefined, 'data-colis-barre-btn': 'imprimer', 'data-imprimer-prets': E.lu ? P.nVentes : undefined, 'data-impr-lot': P.nVentes, 'data-impr-pret': P.pret ? '1' : '0', 'data-impr-retours-coches': P.nRetours,
                'aria-busy': P.occupe ? 'true' : undefined, title: P.raison ? tr('vn.plein.' + P.raison) : undefined }}>{libImprimer}</BoutonBlanc>
          </div> : null}
          {/* (22 déc. soir, regard revendeur — friction 3) Une vendeuse eBay seule : « À envoyer · 2 » et aucun bouton. Une étiquette gérée
              par eBay se prend chez eBay (aucune route ne rend son PDF, §2.8) : rien à imprimer ici ⇒ le bouton qui y MÈNE, avec le nombre
              de ventes eBay sans étiquette rangée (une seule : SA page d'expédition ; plusieurs : « à expédier » chez eBay). */}
          {surEnvoyer && E.lu && ebaySansEtiquette.length ? <div className="n-v4-col">
            <BoutonBlanc icone={<IconeV3 nom="imprimer"/>} onClick={() => (ebaySansEtiquette.length > 1 ? setFeuilleBordEbay(true) : (() => { try { window.open(lienEbaySansEtiquette, '_blank', 'noopener'); } catch (_) {} })())}
              attrs={{ 'data-vn-ebay-etiquettes': String(ebaySansEtiquette.length), 'data-href': lienEbaySansEtiquette }}>{tr('vn.ebayEtiquettesN', { n: ebaySansEtiquette.length })}</BoutonBlanc>
          </div> : null}
          {feuilleBordEbay ? <React.Suspense fallback={null}><BordereauxEbaySuite rangs={liste} onFermer={() => setFeuilleBordEbay(false)}/></React.Suspense> : null}
          {surEnvoyer || surRoute ? <LigneEtatVentes rangs={surEnvoyer && E.rangs.length ? rangs : null}/> : null}
          {surEnvoyer && nEmailSites ? emailSites.noeud : null}
          {/* (17 déc., places-fixes — Julien : « quand j'ai des colis à expédier, le montant du chiffre d'affaires que j'ai à expédier »)
              « À envoyer · 18 · 612 € » : la somme des montants des RANGÉES montrées (le même montant que chaque rangée, comptes
              sélectionnés : src/ventes/montantAExpedier.js) — on peut la vérifier en lisant la liste. Un montant inconnu est NOMMÉ au bord
              droit (« 2 montants inconnus »), jamais compté 0, jamais « ≥ ». La ligne est UNE ligne, ses deux bords insécables : rien
              n'est poussé quand un nombre change (banc places-fixes). */}
          {surEnvoyer && E.rangs.length ? (() => {
            const mE = calculsV === true ? montantAExpedier(eRangsP) : null; const dE = calculsV === true ? autresDevises(eRangsP) : [];
            const sommeE = [mE && mE.n > 0 ? texteMontant(mE) : '', ...dE.map((x) => formaterMontantEbay(x.montant.toFixed(2), x.devise))].filter(Boolean).join(' + ');   // (26 déc.) une SOMME : hors offre, un cadenas (jamais le chiffre, même en attribut)
            const droite = [mE && mE.inconnus > 0 ? tr('vq.montantsInconnus', { n: mE.inconnus }) : '', aVerifierEnTete ? tr('vt.limitesAVerifier', { n: nAVerifierTel }) : ''].filter(Boolean).join(' · ');
            return <div className="n-v4-col scc-lab-scan" data-vn-v4-section="envoyer" data-vq-envoyer-n={nEnvP != null ? String(nEnvP) : ''} data-vn-au-moins={auMoinsIci ? '1' : undefined} data-vn-manque={auMoinsIci && manqueEnv.length ? manqueEnv.join(',') : undefined}
              data-vq-montant={mE && mE.centimes != null ? String(mE.centimes) : ''} data-vq-montant-inconnus={mE ? String(mE.inconnus) : ''} data-vq-montant-connus={mE ? String(mE.connus) : ''}>
              {/* (30 déc., banc onglets-v3 V1) Le nombre publié arrive juste après les rangées (`m.nEnvEnCours`) : la ligne garde sa place sans rien
                  écrire (« À envoyer · — · 1 770 € » puis « · 30 · » faisait glisser la ligne) ; « pas su » reste « — », écrit. */}
              <Lab attrs={{ className: 'n-v4-lab n-v4-lab-section n-vq-tete-env', 'data-vq-env-attente': nEnvP == null && m.nEnvEnCours ? '' : undefined, style: nEnvP == null && m.nEnvEnCours ? { visibility: 'hidden' } : undefined }}>
                <span className="n-vq-env-g">{tr('vq.aEnvoyer', { n: nEnvP != null ? nEnvP.toLocaleString(localeCourante()) : '—' })}{sommeE && !auMoinsIci ? <><span aria-hidden="true">{' · '}</span><b className="n-vq-env-montant" data-vq-montant-texte="">{sommeE}</b></> : calculsV === false ? <span className="n-vn-cadenas" data-vn-somme-fermee=""><ChiffreFerme etiquette={false} taille={15} nomAcces={tr('calculs.ca')} style={{ minWidth: 44, alignItems: 'center' }}/></span> : null}{/* (24 déc.) un compte pas lu : le NOMBRE est « au moins » et le compte est NOMMÉ ; le montant se tait (un site pas lu ⇒ pas de montant, B5) */}{auMoinsIci ? <span className="n-vn-au-moins" data-vn-au-moins-dit="">{' · ' + (ditManque || tr('vn.auMoins', { n: nAuMoins }))}</span> : null}</span>
                {droite ? <><span className="n-lu-seul">{' · '}</span><span className="n-vq-env-d" title={droite}>{aVerifierEnTete ? <span className="n-vn-a-verifier-n" data-vn-a-verifier-n={String(nAVerifierTel)}>{droite}</span> : droite}</span></> : null}
              </Lab><BoutonScannerColis depuis="envoyer"/></div>;
          })() : null}
          {surEnvoyer ? <>
            {baseKO && !E.rangs.length ? pasLuBase
              : E.erreur && !E.rangs.length ? <VideRienLu ecran="ventes" rate={<Vide icone={<Icon name="cloudOff" size={40}/>} phrase={tr('v2v.erreur')}
                  action={g.relire ? <Bouton variante="texte" onClick={g.relire} attrs={{ 'data-vt-reessayer': '' }}>{tr('commun.reessayer')}</Bouton> : null}/>}/>
              : !E.lu && !E.rangs.length ? <AttenteSuite ecran="ventes" secours={<Attente forme="rangees" n={5} vignette={50} titre/>}/>
              : !E.rangs.length ? (nEmailSites || autresV.length ? null : <Vide icone={<Icon name="box" size={40}/>} phrase={videEnvoyer(m)} action={pasLusDe(m).length ? <OuvrirVintedPasLu/> : <Bouton variante="teinte" onClick={videAller} attrs={{ 'data-vide-geste': dansEbay() ? 'annonces-ebay' : 'annonces' }}>{videGeste()}</Bouton>}/>)
              : <>
                {/* (9 déc., envois sans impression) « À présenter au dépôt · QR » : arrive AVEC la liste (même lecture), au-dessus d'elle ;
                    le bouton blanc n'en compte aucun (`resumeLot`). Le toucher ouvre le QR en grand (src/natif/GuichetDepot.jsx). */}
                {qrE.length ? <ListeGroupee attrs={{ 'data-vn-qr': String(qrE.length) }}>
                  <LigneListe fin="chevron" icone={<Icon name="qr" size={18}/>} titre={tr('envoiQr.ligne')} valeur={String(qrE.length)}
                    sous={P.n > 0 ? null : tr('envoiQr.rien', { n: qrE.length })} onClick={() => setDepotQr({ depart: qrE[0].cle })}
                    attrsCorps={{ 'data-vn-qr-ouvrir': '', 'data-vn-qr-rien': P.n > 0 ? '0' : '1' }}/>
                </ListeGroupee> : null}
                {retards.length ? <div className="n-v4-col" data-vn-v4-section="retard"><Lab>{tr('v4.vn.enRetard', { n: retards.length.toLocaleString(localeCourante()) })}</Lab></div> : null}
                {retards.length ? <ListeGroupee attrs={{ 'data-vn-liste': 'envoyer', 'data-vn-n': String(eRangsP.length), 'data-vn-v4-liste': 'retard', 'data-fp-filtre': filtreP ? effP : undefined }}>
                  <ParPaquets items={retards} rendre={rendreV}/>
                </ListeGroupee> : null}
                {presses.length ? <div className="n-v4-col" data-vn-v4-section="presses"><Lab>{tr('v4.vn.avantDemain', { n: presses.length.toLocaleString(localeCourante()) })}</Lab></div> : null}
                {presses.length ? <ListeGroupee attrs={retards.length ? { 'data-vn-liste': 'envoyer-suite', 'data-vn-v4-liste': 'presses' } : { 'data-vn-liste': 'envoyer', 'data-vn-n': String(eRangsP.length), 'data-vn-v4-liste': 'presses', 'data-fp-filtre': filtreP ? effP : undefined }}>
                  <ParPaquets items={presses} rendre={rendreV}/>
                </ListeGroupee> : null}
                {/* (14 déc., « simplifie ») Seul groupe sous « À envoyer · N » et pas « Cette semaine » : « Plus tard · N » redisait le même
                    nombre juste sous le premier titre — il se tait. */}
                {(ensuite.length || retoursTel) && (retards.length || presses.length || semaine) ? <div className="n-v4-col" data-vn-v4-section="ensuite"><Lab>{tr(semaine ? 'v4.vn.semaine' : 'v4.vn.ensuite', { n: ensuite.length.toLocaleString(localeCourante()) })}</Lab></div> : null}
                {ensuite.length || retoursTel ? <ListeGroupee attrs={presses.length || retards.length ? { 'data-vn-liste': 'envoyer-suite', 'data-vn-v4-liste': 'ensuite' } : { 'data-vn-liste': 'envoyer', 'data-vn-n': String(eRangsP.length), 'data-vn-v4-liste': 'ensuite', 'data-fp-filtre': filtreP ? effP : undefined }}>
                  <ParPaquets items={ensuite} rendre={rendreV}/>
                  {retoursTel}
                </ListeGroupee> : null}
                {!liste.length ? videListe() : null}
                {caches}
              </>}
            {!E.rangs.length && E.retours.length ? <ListeGroupee attrs={{ 'data-vn-retours': String(E.retours.length) }}>{retoursTel}</ListeGroupee> : null}
            {groupeAnnul(false)}
            {groupeAutres(false)}
          </> : null}
          {surRoute ? <>
            {teteRoute}
            {!R || !R.lu ? (baseKO ? pasLuBase : R && R.erreur ? <VideRienLu ecran="ventes" rate={<Vide icone={<Icon name="cloudOff" size={40}/>} phrase={tr('v2v.erreur')}/>}/> : <AttenteSuite ecran="ventes" secours={<Attente forme="rangees" n={5} vignette={50} titre/>}/>)
              : !R.rangs.length ? autresV.length ? null : <Vide icone={<Icon name="truck" size={40}/>} phrase={videPhrase('v2v.vide.route')} action={<Bouton variante="teinte" onClick={videAller} attrs={{ 'data-vide-geste': dansEbay() ? 'annonces-ebay' : 'annonces' }}>{videGeste()}</Bouton>}/>
              : <ListeGroupee attrs={{ 'data-vn-liste': 'route', 'data-vn-n': String(rRangsP ? rRangsP.length : R.rangs.length), 'data-fp-filtre': filtreP ? effP : undefined }}>
                  <ParPaquets items={rangs} rendre={(r) => <RangeeV3Vente key={r.cle} r={r} Photo={Photo} onOuvrir={setChoisie} route plusieursComptes={plusieursComptes}/>}/>
                  {!rangs.length && !(etapeE && autresV.length) ? videListe() : null}
                </ListeGroupee>}
            {groupeAutres(false)}
          </> : null}
          {/* (10 déc.) la note « à confirmer » et « données du … » sont dans la ligne d'état EN TÊTE (`LigneEtatVentes`), refermée si vide (12 déc.) */}
          {accesVu ? <Feuille ouverte={feuilleAvant} onFermer={() => setFeuilleAvant(false)} titre={tr('vn.acces.titre')} detente="pleine" attrs={{ 'data-vn-acces-feuille': '' }}>
            <div className="n-vn-acces-corps" data-vn-acces-corps="">{avantA}</div>
          </Feuille> : null}
          {surEnvoyer ? apresListe : null}
          {/* (24 déc.) « Coût d'achat · N/M » APRÈS la liste : son nombre attend la lecture des ventes ET des achats ; posé au-dessus
              d'« Imprimer N bordereaux », il le poussait de 78 px vers 12 s (banc onglets-v3 V1, layout-shift 0,0182). Rien ne
              s'insère au-dessus de ce qui est affiché (commentaire du 9 déc. plus haut). */}
          {notePrixAchat}
          {relances}
          {children}
        </Page>
        {/* (9 déc., maquette v4 07) la vente ouverte : sa tête est DANS la page (rond retour, Messages, « ⋯ »), la barre de la page est cachée */}
        <PagePoussee ouverte={!!ouverte && cssV4} titre={ouverte && ouverte.lot ? ouverte.titre : ouverte && ouverte.num ? tr('natif.plaque.prefixe') + ' ' + ouverte.num : ouverte ? tr('vn.detail') : ''} libelleRetour={tr('vn.titre')} onRetour={() => setChoisie(null)}
          className="n-vn-v4-poussee" attrs={{ 'data-vn-detail': ouverte ? ouverte.cle : '', 'data-vn-v4-detail': '' }}>
          {ouverte ? <DetailVenteV4 r={ouverte} g={g} Icon={Icon} Logo={Logo} Photo={Photo} Generer={Generer} onRetour={() => setChoisie(null)}/> : null}
        </PagePoussee>
        {feuilleQr}
        {/* ⚠️ (9 déc., maquette v4 08 VALIDÉE) LE « ⋯ » DE VENTES : Toutes les ventes · Retours et litiges · Bordereaux · Imprimante · eBay, puis
            Carte de remerciement · Exporter les ventes. Le reste des outils d'avant (chercher, annulées, sans bordereau, scanner, stock, relier
            en série, bordereaux faits, plateformes, Menu) suit dans un troisième groupe : rien ne disparaît. */}
        <Feuille ouverte={feuilleGestes && cssV4} onFermer={() => setFeuilleGestes(false)} titre={tr('vn.titre')} detente="moitie" detentes={['moitie', 'pleine']} attrs={{ 'data-vn-v4-feuille': '' }}>
          <ListeGroupee className="n-v4a-liste n-vn-v4-plus" attrs={{ 'data-vn-v4-plus': '1' }}>
            <LigneListe fin="chevron" icone={<IconeV3 nom="colis" taille={18}/>} titre={tr('v4v.toutes')} onClick={fg(() => g.onglet && g.onglet('toutes'))} attrs={{ 'data-vn-v4-toutes': '' }}/>
            {/* (14 déc., audit #10) Cette ligne compte « À régler » + les retours à suivre (la feuille qu'elle ouvre) : elle porte SON nom
                (« À régler et retours »), plus celui de la case « Retours et litiges » (un autre nombre) ; plus de chevron gauche en icône. */}
            {accesVu ? <LigneListe fin="chevron" icone={<IconeV3 nom="info" taille={18}/>} titre={tr('vn.acces.titre')} valeur={nAccesV3 - nAnnul > 0 ? (nAccesV3 - nAnnul).toLocaleString(localeCourante()) : ''} onClick={() => { setFeuilleGestes(false); setFeuilleAvant(true); }}
              attrs={{ 'data-vn-acces': '', 'data-vn-acces-ouvrir': '', 'data-vn-acces-n': String(nAccesV3) }}/> : null}
            <LigneListe fin="chevron" icone={<IconeV3 nom="doc" taille={18}/>} titre={tr('v4v.bordereaux')} valeur={P.n > 0 ? P.n.toLocaleString(localeCourante()) : ''} onClick={fg(g.choisir)}
              attrs={{ 'data-lot-ouvrir': '1', 'data-impr-autres': String(E.autres || 0), title: E.exclus ? tr('impr.exclu.choisir', { liste: E.exclus }) : undefined }}/>
            <LigneListe fin="chevron" icone={<IconeV3 nom="imprimer" taille={18}/>} titre={tr('v4v.imprimante')} valeur={tr('v4v.fmt.' + (E.format === 'thermique' || E.format === 'planche4' ? E.format : 'normale'))} onClick={fg(g.format)} attrs={{ 'data-impr-format': E.format }}/>
            {g.sections ? <LigneListe fin="chevron" icone={<IconeV3 nom="stats" taille={18}/>} titre={Logo && Logo.nom ? Logo.nom('ebay') : 'eBay'} valeur={tr('v4v.ebayVal')} onClick={() => { setFeuilleGestes(false); setFeuilleEbay(true); }} attrs={{ 'data-vn-v4-ebay': '' }}/> : null}
          </ListeGroupee>
          {g.carteMerci || g.exporter ? <ListeGroupee className="n-v4a-liste n-vn-v4-plus">
            {g.carteMerci ? <LigneListe fin="chevron" icone={<IconeV3 nom="message" taille={18}/>} titre={tr('confort.merci.lib')} onClick={fg(g.carteMerci)} attrs={{ 'data-vn-v4-carte': '' }}/> : null}
            {g.exporter ? <LigneListe fin="chevron" icone={<IconeV3 nom="externe" taille={18}/>} titre={tr('v4v.exporter')} onClick={fg(g.exporter)} attrs={{ 'data-vn-v4-exporter': '' }}/> : null}
          </ListeGroupee> : null}
          <ListeGroupee className="n-v4a-liste n-vn-v4-plus" attrs={{ 'data-vn-v3-outils': '', 'data-vn-outils': '' }}>
            {/* (12 déc., onglets-justes P20 — « le ⋯ de Ventes redit les boutons de l'écran ») « Rechercher » (la loupe en haut, toujours là) et
                « Annulées » (sa tuile sur l'écran) ne sont plus redits ici. */}
            {surEnvoyer && filtreSans ? <LigneListe fin="chevron" icone={<IconeV3 nom="imprimer" taille={18}/>} titre={tr('vt.sansTout')} onClick={() => { setFeuilleGestes(false); setSeulSans(false); }} attrs={{ 'data-vn-sans-ligne': String(nSansP), 'data-vn-sans-filtre': '1' }}/> : null}
            {surEnvoyer && nSansP > 0 && !filtreSans ? <LigneListe fin="chevron" icone={<IconeV3 nom="imprimer" taille={18}/>} titre={tr('vt.sansCourt', { n: nSansP })}
              onClick={() => { setFeuilleGestes(false); setSeulSans(true); }} attrs={{ 'data-vn-sans-ligne': String(nSansP), 'data-vn-sans-filtre': '0', 'data-vn-sans-plus': '' }}/> : null}
            <LigneListe fin="chevron" icone={<IconeV3 nom="scan" taille={18}/>} titre={tr('sv.scanner.envoi')} onClick={fg(g.scanner)} attrs={{ 'data-vn-outil': 'scanner' }}/>
            {g.stock ? <LigneListe fin="chevron" className="vv-opt-deux" icone={<IconeV3 nom="maison" taille={18}/>} titre={tr(g.stock.n > 1 ? 'vn.o.stockN' : 'vn.o.stock1')} onClick={fg(g.stock.ouvrir)} attrs={{ 'data-colis-stock': String(g.stock.n) }}/> : null}
            {g.serieRelier ? <LigneListe fin="chevron" icone={<IconeV3 nom="lien" taille={18}/>} titre={tr('la.serie.entree')} valeur={g.serieRelier.n.toLocaleString(localeCourante())} onClick={fg(g.serieRelier.ouvrir)} attrs={{ 'data-vn-serie-relier': String(g.serieRelier.n) }}/> : null}
            {g.bordsFaits ? <LigneListe fin="chevron" className="vv-opt-deux" icone={<IconeV3 nom="doc" taille={18}/>} titre={tr('vn.o.bordsFaits', { n: g.bordsFaits.n })} valeur={tr(g.bordsFaits.ouvert ? 'vn.o.masquer' : 'vn.o.voir')} onClick={fg(g.bordsFaits.basculer)}
              attrs={{ 'data-bords-faits': String(g.bordsFaits.n), 'data-bords-faits-voir': '', 'aria-expanded': g.bordsFaits.ouvert ? 'true' : 'false' }}/> : null}
            {/* (12 déc., onglets-justes P20) plus de rangée « Menu » : la grille en haut à droite y mène déjà. */}
          </ListeGroupee>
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
    <><ArriveeBordereau nouveaux={arrivees}/>
      <Page titre={tr('vn.titre')} plein={plein} avantRecherche={barreHaut} attrs={{ 'data-vn': 'ventes', 'data-vn-onglet': m.onglet, 'data-vn-fsc': barreHaut ? '' : undefined }}
        recherche={!surListe ? <ChampRecherche valeur={q} onChange={setQ} placeholder={tr('v2v.rechercher')} libelle={tr('v2v.rechercher')} onScanner={g.retrouver} attrs={{ 'data-vn-champ': '' }}/> : null}>
        {/* (20 nov.) Le segmenté reste collé sous la barre de titre, sur un fond opaque : jamais caché, rien ne passe dessus. */}
        <div className="n-vn-colle" data-vn-colle="">{segment}</div>
        {autreSite ? null : <DonneesDu flux={['ventes', 'commandes']}/>}{momentVente}
        <NoteVentesPasRelues liste={m.pasRelues} lieu="ventes"/>{autreSite ? null : <NoteAnnuleesParToi lieu="ventes"/>}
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
          {baseKO && !E.rangs.length ? pasLuBase
            : E.erreur && !E.rangs.length ? <VideRienLu ecran="ventes" rate={<Vide icone={<Icon name="cloudOff" size={40}/>} phrase={tr('v2v.erreur')}
                action={g.relire ? <Bouton variante="texte" onClick={g.relire} attrs={{ 'data-vt-reessayer': '' }}>{tr('commun.reessayer')}</Bouton> : null}/>}/>
            : !E.lu && !E.rangs.length ? <Attente forme="rangees" n={5} vignette={56} titre/>
            : !E.rangs.length ? autresV.length ? null : <Vide icone={<Icon name="box" size={40}/>} phrase={videEnvoyer(m)} action={pasLusDe(m).length ? <OuvrirVintedPasLu/> : <Bouton variante="teinte" onClick={videAller} attrs={{ 'data-vide-geste': dansEbay() ? 'annonces-ebay' : 'annonces' }}>{videGeste()}</Bouton>}/>
            : <>
              {blocQr}
              <NoteAConfirmer rangs={rangs}/>
              {/* (7 déc.) l'échéance commune dans la ligne d'en-tête de la liste (« 6 cochés · Date limite : à vérifier ») : aucune ligne de plus */}
              <Groupe titre={communEchTel ? joint(teteListe, tr('vt.limiteCommune', { t: communEchTel })) : pointAVerifierTel ? <>{teteSeule ? '' : teteListe + ' · '}<span className="n-vn-legende" data-vn-legende-a-verifier={String(nAVerifierTel)}><PointDit texte={tr('vn.aVerifier.point')}/>{tr('vn.aVerifier.n', { n: nAVerifierTel })}</span></> : teteSeule ? '' : teteListe}
                niveau={teteSeule && !communEchTel && !pointAVerifierTel ? 2 : 0} action={<>{pointAVerifierTel ? <Pourquoi attrs={{ 'data-vn-pourquoi-a-verifier': '' }}>{tr('vn.aVerifier.pourquoi')}</Pourquoi> : null}<BoutonScannerColis depuis="envoyer"/></>} attrs={{ 'data-vn-limite-commune': communEchTel || undefined, 'data-vn-liste': 'envoyer', 'data-vn-n': String(eRangsP.length), 'data-vn-affiche': nEnvP == null ? '' : String(nEnvP), 'data-vn-au-moins': auMoinsIci ? '1' : undefined, 'data-vn-manque': auMoinsIci && manqueEnv.length ? manqueEnv.join(',') : undefined, 'data-fp-filtre': filtreP ? effP : undefined }}>
                <ParPaquets items={filtreSans ? sansVus : rangs} rendre={(r) => <RangeeColis key={r.cle} r={r} g={g} Icon={Icon} Photo={Photo} choisie={!!ouverte && ouverte.cle === r.cle} onOuvrir={setChoisie} communEch={communEchTel} pointAVerifier={pointAVerifierTel} sansDit={nSansP > 0}/>}/>
                {!rangs.length ? videListe() : null}
                {retoursTel}
              </Groupe>{caches}</>}
          {!E.rangs.length && filtre ? <Groupe nu>{filtre}</Groupe> : null}
          {!E.rangs.length && E.retours.length ? <Groupe titre={tr('vn.retours')} attrs={{ 'data-vn-retours': String(E.retours.length) }}>{retoursTel}</Groupe> : null}
          {apresListe}
        </> : null}
        {surRoute ? <>
          {teteRoute}
          {!R || !R.lu ? (baseKO ? pasLuBase : R && R.erreur ? <VideRienLu ecran="ventes" rate={<Vide icone={<Icon name="cloudOff" size={40}/>} phrase={tr('v2v.erreur')}/>}/> : <Attente forme="rangees" n={5} vignette={56} titre/>)
            : !R.rangs.length ? autresV.length ? null : <Vide icone={<Icon name="truck" size={40}/>} phrase={videPhrase('v2v.vide.route')} action={<Bouton variante="teinte" onClick={videAller} attrs={{ 'data-vide-geste': dansEbay() ? 'annonces-ebay' : 'annonces' }}>{videGeste()}</Bouton>}/>
            : <Groupe titre={joint(tr('vv.seg.route'), phraseP)} action={actionPlateforme} attrs={{ 'data-vn-liste': 'route', 'data-vn-n': String(rRangsP ? rRangsP.length : R.rangs.length), 'data-fp-filtre': filtreP ? effP : undefined }}>
                <ParPaquets items={rangs} rendre={(r) => <RangeeRoute key={r.cle} r={r} Icon={Icon} Photo={Photo} choisie={!!ouverte && ouverte.cle === r.cle} onOuvrir={setChoisie}/>}/>
                {!rangs.length ? videListe() : null}
              </Groupe>}
        </> : null}
        {surListe && filtre ? <Groupe nu>{filtre}</Groupe> : null}
        {/* (22 nov.) « À relancer » au téléphone : son groupe à lui (replié), APRÈS la liste — il se lit à part, et posé
            au-dessus il poussait les colis vers le bas en arrivant (banc couches-chargement, décalage 0,17). */}
        {notePrixAchat}{/* (24 déc.) après la liste : son nombre arrive tard, rien ne s'insère au-dessus */}
        {relances}
        {children}
      </Page>
      <PagePoussee ouverte={!!ouverte || (volet && !surListe)} titre={ouverte && ouverte.lot ? ouverte.titre : ouverte && ouverte.num ? tr('natif.plaque.prefixe') + ' ' + ouverte.num : ouverte ? tr('vn.detail') : ''} libelleRetour={tr('vn.titre')} onRetour={() => setChoisie(null)}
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
      {feuilleQr}
    </>
  );
}
