// ── src/natif/ecrans/Annonces.jsx — l'écran Annonces : UNE liste pour TOUS les sites (19 nov.) ──
// Julien, 19 nov. (photo de l'écran Annonces → Leboncoin) : « je veux que tout soit comme Vinted, avec toutes les
// informations à côté : les prix minimum acceptés, relier un achat, relié à Vinted. Ce n'est pas parce que Vinted est
// ma plateforme principale que c'est la plateforme principale des autres. » — « Fais-moi un petit onglet "Action" :
// j'appuie, un menu déroulant, je choisis, et ça me permet de sélectionner toutes les annonces à qui appliquer. »
//
// C'est une VUE : elle ne lit aucune donnée et ne porte aucune règle. Les ARTICLES (src/articles/modele.js :
// `construireArticles`, un article = une paire, une ou plusieurs annonces) lui sont passés déjà construits, les
// gestes sont des fonctions. Le branchement (lectures, écritures par `gesteVrm`) est dans src/articles/EcranAnnonces.jsx.
//
// Props :
//   articles      undefined (lecture en cours) · null (pas su) · [article] DÉJÀ filtrés et triés
//   comptes       `compterArticles` (les nombres des segments) · filtre { site, etat } · onFiltre
//   sites         les sites que ce vendeur a (['leboncoin'] pour un vendeur Leboncoin seul) — aucun site par défaut
//   recherche / onRecherche
//   aRegler       [{ cle, titre, sousTitre, valeur, doublon, onClick }] — « À régler · N », replié en tête
//   actions       [{ cle, libelle, phrase, pour(article) → bool, juger(selection) → { ok, raison } }] — le bouton « Actions »
//   onAction(cle, [article])       lance le chemin EXISTANT de l'action sur la sélection
//   onFait(article, champs) → Promise<{ ok } | { refus }>   écrit un fait (acheté, prix mini) sur SA saisie
//   onNumero { permis, clavier, poser(a, texte), offre(a), fait(r) } (le N° en place) / onPlace(article) / onPrix(article) / onRelier(article) / onFiche(article)
//   limites       [phrase] — ce qu'un site ne permet pas, dit UNE fois en pied
//   euros(n) → « 45 € » · depuisTexte(ms) → « 12 j » · nomSite(site) · Icon · manque (phrase : une lecture qui a raté)
// Téléphone : rangées de 72 (vignette, titre, « N° · taille · site · compte », prix ; dessous « mini · acheté »).
// Ordinateur : un TABLEAU (Article · N° · Sites · Prix · Prix mini · Acheté · Bénéfice · En ligne depuis) ; une cellule
// « — » se touche et ouvre SA saisie sur place. AUCUN bouton par rangée ; « à relier » est un état discret.
import NumeroEnPlace from '../../etiquetage/NumeroEnPlace.jsx';   // (24 déc., etiquetage-design) le N° se tape en place
import { ChoixCompte } from '../ChoixCompte.jsx';   // (4 déc., lot selecteur-comptes)
import { StatutsChoix, formeStatuts } from '../StatutsChoix.jsx';   // (18 déc.) maquettes « statuts » à choisir
import React from 'react';
import { ouvrirNouveau } from '../../enAttente/preparer.js';   // (22 déc.) l'écran vide mène au « + »
import { lazySur } from '../../chargementSur.js';
import { ouvrirCompleter, useCompteursCompleter } from '../../completer/porte.js';   // (8 déc.) « Prix mini · N à poser » : le compteur de l'atelier (src/prixMiniManquants.js, en ligne et invendues)
import { Pourquoi } from '../Actions.jsx';   // (8 déc.) « Pourquoi › » des prix mini « à confirmer »
import { rangerActions } from '../menuActionsAnnonces.js';   // (1er déc., lot debutant-1) Actions en 6 entrées au plus
import { PropositionLiaison } from './PropositionLiaison.jsx';   // (20 nov.) relier depuis la liste
import { VideAccompagne } from '../../premiersPas/VideAccompagne.jsx';
import { tr, nombre as nombreI18n, localeCourante } from '../../i18n/index.js';
import { beneficeTexte } from '../../articles/beneficeTexte.js';   // (29 déc., revue) « avant frais eBay »
import { ouvrirLigne, cleLigne } from '../../ficheLigne.js';
import DansFiche from '../../DansFiche.jsx';   // (18 déc.) la fiche d'une vente vue par e-mail : sa date, son compte, « Ouvrir sur Vinted »   // (18 déc.) la vente vue par e-mail ouvre SA fiche (identité : n° de transaction, photo)
import { Page, PagePoussee, ChampRecherche } from '../Page.jsx';
import { Groupe } from '../Groupe.jsx';
import { Rangee, Vignette } from '../Rangee.jsx';
import { Bouton, BoutonIcone } from '../Bouton.jsx';
import { Segmente } from '../Segmente.jsx';
import { Feuille } from '../Feuille.jsx';
import { Faits, Fait } from '../Faits.jsx';
import { Plaque } from '../Plaque.jsx';
import { LogoSite } from '../LogoSite.jsx';   // (20 nov. soir) le logo du site de chaque annonce
import { Vide } from '../Vide.jsx';
import { Attente } from '../Attente.jsx';
import { attrsAttente } from '../outils.js';   // (25 nov., chargement propre) « mis à jour » en cours de lecture = un squelette
import { Toast } from '../Toast.jsx';
import { useOrdinateur } from '../Coque.jsx';
import '../jetons.css';
import '../natif.css';
import './annonces.css';
import '../v4-annonces.css';
import '../carte-article-tel.css';   // (23 déc., design-partout) la carte d'article au téléphone, forme « rangee » ou « grille »   // (10 déc., budget de vitesse) la feuille v4 arrive AVEC cet écran (AnnoncesV4.jsx ne l'importe plus)
import '../annonces-v5.css';   // (23 déc., offres-v3) les petites cartes du téléphone, les pastilles à nombre
import '../refonte-tel.css';   // (26 déc.) la refonte du téléphone : arrive avec l'écran
import '../refonte-tel-fiches.css';
import AnnoncesTableau from './AnnoncesTableau.jsx';   // (19 nov. soir) l'ordinateur : le tableau de travail
import { Glyphe } from '../icones.jsx';
import { groupesParCompte, articlesAffiches, lireReplis, ecrireReplis } from './annoncesComptes.js';
import { ETATS_FILTRE } from '../../articles/modele.js';   // (7 déc.) un article sous les seuls comptes où il est dans l'état du segment
import { observerTaille } from '../../tailleObservee.js';
import { BadgeLectureSeule } from '../../agir/Agir.jsx';   // (24 nov., lot agir-si-connecte)   // (20 nov.) la liste divisée par compte
import { CarteAnnonce, RangeeArticle, lireVueTel, ecrireVueTel, traceDe, texteTrace, seulementBloque, ebayTermineeSeule, bandeauDe, tailleDansTitre } from './AnnoncesCartes.jsx';   // (21 nov.) la grille « Dressing »
import { depuisMaj } from '../TableauTravail.jsx';
import GrilleInventaire from '../visuel/GrilleInventaire.jsx';
import { useArrive } from '../Jeu.jsx';
import { FiltrePlateformes } from '../FiltrePlateformes.jsx';   // (25 nov.) le filtre par plateforme de l'onglet (règle : src/filtrePlateforme.js)
import { Pilule, IconeV3, LienEntete, BoutonTexteV3 } from '../v3.jsx';   // (8 déc., onglets v3) la rangée des pilules, le « ⋯ » rond, l'en-tête d'un compte
import { Puce } from '../Puce.jsx';
import { etatAMontrer, IconeEtat } from '../EtatAnnonce.jsx';   // (1er janv. 2027) l'état d'une annonce, d'un coup d'œil
import { BadgeCompte } from '../BadgeCompte.jsx';   // (1er janv. 2027) le compte choisi, avec sa photo
import { groupesFeuillePlus, groupesActionsTableau, LIB_GROUPE } from '../groupesActions.js';
import { FeuilleFiltres, ChoixRegroupe } from './FeuilleFiltres.jsx';
import { FeuilleCompte, FeuillePlus, FeuilleV4, GroupeV4, RangV4, IcoV4 } from './AnnoncesV4.jsx';
import { cleNomOffre } from '../../abonnement/offresInclus.js';
import { ouvrirOffres } from '../../abonnement/ouvrirOffres.js';
import { OFFRE_CIBLE_CALCULS } from '../../abonnement/calculsOffre.js';
import { BandeEnsemble, FeuilleRepartition, ListeGroupee as ListeRangee, valeurTexte } from './AnnoncesEnsemble.jsx';   // (31 déc.) la vue d'ensemble, la liste rangée
import { CaseAnnonce } from './AnnoncesCase.jsx';
import { comptesArticle, comptesAffiches, lireRegroupe, ecrireRegroupe } from '../../articles/groupesArticles.js';
import { AvatarCompte as AvatarVrai, CompteV4 } from '../CompteV4.jsx';   // (9 déc.) la maquette v4 au téléphone (02, 03, 04, 24)
import { Lab, BoutonBlanc } from '../v4.jsx';
import { sansAucuneTaille, SANS_TAILLE } from '../../famillesTaille.js';
import { titreTaille } from '../../famillesTailleNoms.js';
import { trierParPrix, trierParCompte, trierParPlateforme, nombreChoix, SECTIONS as SECTIONS_F, NON as NON_F } from '../../articles/facettes.js';   // (17 déc., annonces-filtres)
import { espaceAttenduPage, lireEspacePage, sitesNiveau1 } from '../../navigation/espaces.js';
import { contexteOnglets } from '../../ongletsChoix.js';
import { filtrerRelie, comptesRelie } from '../../navigation/relie.js';
import { useNouveautes } from '../../vu/Nouveaute.jsx';   // (21 déc.) « Nouveau »
import { lienAnnonce } from '../../reconnu/supprimerAncienne.js';   // (22 déc., finitions) « Sur Vinted » au glisser : le lien de SON annonce, par identité
// (17 déc., annonces-filtres) La feuille « Filtrer » (Plateforme · Compte · Marque · Taille · Couleur) arrive à la demande : jamais dans
// l'ouverture d'Annonces (budget de vitesse).
const SectionsFiltres = lazySur(() => import('./AnnoncesFacettes.jsx'), { raison: 'fond' });
// Les tris du téléphone, dans l'ordre de la feuille (17 déc. : « Plus récentes, prix croissant, décroissant, par compte, par plateforme »).
const TRIS_TEL = ['recent', 'prixBas', 'prixHaut', 'compte', 'plateforme', 'vues', 'favoris', 'anciennes'];
const IcoTri = () => <svg className="n-af-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 4v16M3.5 7.5 7 4l3.5 3.5M17 20V4M13.5 16.5 17 20l3.5-3.5"/></svg>;
const IcoCroix = () => <svg className="n-af-ico n-af-ico-x" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 7l10 10M17 7 7 17"/></svg>;
const IcoFiltre = () => <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M4 7h16M7 12h10M10 17h4"/></svg>;
// LES FILTRES ACTIFS (17 déc., revue) : TOUTES visibles, sans défiler — les puces passent à la ligne, « × Tout effacer » en dernière
// puce. Le tri (téléphone) a SA place : une ligne fixe de 44 au-dessus, à droite, qui ne bouge jamais. À l'ordinateur la rangée des
// puces vit sous la barre d'outils (`apresOutils`) ; le tri y reste celui des colonnes.
// « Par taille » — « Catégorie » pour qui ne vend que des livres, jeux, déco… (aucune taille chez lui).
const parTitre = (k, facettes) => (k === 'taille' && facettes && sansAucuneTaille(facettes.sections) ? titreTaille(facettes.sections) : tr('va.par.titre.' + k));
function BarreActifs({ facettes, tri = null, onTri = null, attrs = null, gauche = null, pastilles = null, comptes = null, regroupe = '', onRegroupe = null, onToutEffacer = null, vue = '', onVue = null }) {
  const c = facettes && facettes.choix ? facettes.choix : null;
  const puces = [];
  if (c) for (const s of SECTIONS_F) for (const k of (c[s] || [])) {
    const lib = k === NON_F ? (s === 'taille' ? tr('va.sans.taille') : (s === 'etat' ? tr('va.par.etat') : tr('v4a.f.' + s)) + ' · ' + tr('v4a.f.non')) : facettes.libelle(s, k);
    puces.push({ cle: s + ':' + k, s, k, lib });
  }
  for (const x of comptes || []) puces.unshift({ cle: 'compte:' + x.cle, lib: x.lib, agir: x.retirer, qui: x.qui });   // (31 déc.) un compte coché se retire ici aussi
  const retirer = (p) => (p.agir ? p.agir() : facettes.onChoix({ ...c, [p.s]: (c[p.s] || []).filter((x) => x !== p.k) }));
  return (
    <div className={onRegroupe ? "n-af-barre a-ranger" : "n-af-barre"} data-af-barre="" data-af-actifs={String(puces.length)} {...(attrs || {})}>
      {/* (17 déc., revue 2) les puces d'abord, le tri à droite de la MÊME ligne quand il y tient (sa ligne seulement si elles passent à la ligne). */}
      {puces.length ? <div className="n-af-actifs" role="group" aria-label={tr('v4a.f.actifs', { n: puces.length })}>
        {puces.map((p) => <button key={p.cle} type="button" className="n-af-actif" onClick={() => retirer(p)} aria-label={tr('v4a.f.retirer', { v: p.lib })} data-af-actif={p.cle}>
          {p.qui ? <BadgeCompte comptes={[p.qui]} taille={20} sansNom/> : null}<span className="n-af-actif-t">{p.lib}</span><IcoCroix/></button>)}
        <button type="button" className="n-af-effacer" onClick={() => (onToutEffacer ? onToutEffacer() : facettes.onChoix({}))} aria-label={tr('v4a.f.toutEffacer')} title={tr('v4a.f.toutEffacer')} data-af-effacer=""><IcoCroix/></button>
      </div> : null}
      {/* (23 déc., offres-v3 — Julien : « le 47 favoris, mets-le en filtre ») les pastilles de filtre AVEC leur nombre (favoris
          connus seulement : un nombre pas lu n'entre dans aucune). Toucher = filtrer, retoucher = retirer. */}
      {Array.isArray(pastilles) && pastilles.length ? <div className="n-af-pastilles" role="group" aria-label={tr('v4a.f.pastilles')}>
        {pastilles.map((p) => <Puce key={p.cle} tuile presse={!!p.presse} className="n-af-pastille" onClick={p.attente ? () => {} : p.onClick} attrs={p.attente ? { 'data-ad-puce-attente': p.cle, 'aria-disabled': 'true' } : { 'data-ad-puce': p.cle, 'data-ad-puce-n': String(p.n) }}>
          <span className="n-af-pastille-t">{p.lib}</span><span className="n-af-pastille-c">{p.attente ? <span style={{ display: 'inline-block', width: p.ch + 'ch' }}/> : nombreI18n(p.n)}</span></Puce>)}
      </div> : null}
      {/* (19 déc., extension-etat-visible) la ligne calme « Relu il y a … » prend la place vide à gauche du tri (même ligne de 44, rien ne bouge). */}
      {gauche && !puces.length && !(Array.isArray(pastilles) && pastilles.length) ? gauche : null}
      {/* (31 déc., Julien : « trier par marque, par taille ») LE rangement, en vue : « Regrouper », ou « Par marque » quand il est posé. */}
      {onRegroupe ? <Pilule menu presse={!!regroupe} onClick={onTri} className="ens-ranger" attrs={{ 'data-ens-ranger': regroupe || 'rien', 'aria-haspopup': 'dialog' }}>{regroupe ? parTitre(regroupe, facettes) : tr('va.regrouperCourt')}</Pilule> : null}
      {onTri ? <div className="n-af-ligne-tri"><button type="button" className="n-af-tri" onClick={onTri} aria-haspopup="dialog" aria-label={tr('v4a.f.trier') + ' · ' + tr('v4a.tri.' + tri)} data-ad-v4-tri={tri}>
        <IcoTri/><span className="n-af-tri-t">{tr('v4a.tri.' + tri)}</span></button>
        {onVue ? <BoutonIcone className="ens-vue" libelle={tr(vue === 'grille' ? 'va.vueListe' : 'va.vueGrille')} icone={<IcoV4 nom={vue === 'grille' ? 'lignes' : 'grille'} taille={20}/>} onClick={onVue} attrs={{ 'data-ad-vue-bascule': vue === 'grille' ? 'liste' : 'grille' }}/> : null}</div> : null}
    </div>
  );
}   // (24 nov., visuel-annonces) les puces de filtre, natives
import { AttenteSuite } from '../../Squelette.jsx';   // (1er janv. 2027) la liste qui se lit garde les rangées du démarrage : même dessin, même place
import { AvatarCompte } from '../visuel/Inventaire.jsx';   // (24 nov.) le rond du compte, le même que sur ses tuiles   // (24 nov., lot visuel-annonces) la grille d'inventaire virtualisée

// (31 déc.) La page sous la feuille « Filtres » (elle la couvre) ne se redessine pas à chaque toucher : le nombre de « Voir N annonces »
// suit tout de suite ; la liste se met à jour en une fois, à la fermeture.
class Fige extends React.Component { shouldComponentUpdate(n) { return !n.fige; } render() { return this.props.children; } }

const PAR_PAGE = 60;
// (17 déc., plus-vivant) Le pas d'une rangée de la liste du téléphone : 76 (la photo de 56, `--n-v3-photo-liste`, + 10 px dessus et
// dessous ; 7 rangées à 390). La MÊME hauteur est posée en CSS (src/natif/v3.css, bloc plus-vivant) : les deux changent ensemble.
const LIGNE_ANNONCE = 76;
// (17 déc., actions-groupees) « Sélectionner » comme Photos : la barre du bas (src/agir/ActionsGroupees.jsx), chargée à la demande.
const BarreGroupee = lazySur(() => import('../../agir/ActionsGroupees.jsx').then((m) => ({ default: m.BarreGroupee })));
// Les quatre gestes de la barre ⇒ l'action EXISTANTE de l'écran (son chemin, ses règles) : baisser (la feuille au plancher),
// republier (l'atelier), masquer, modifier (la feuille « Éditer les annonces »). Aucune suppression (§3).
const GESTES_GROUPE = [['baisser', 'baisser'], ['republier', 'recreer'], ['masquer', 'masquer'], ['modifier', 'modifier']];
// Les segments (audit d'utilité du 19 nov.) : En ligne · À publier · Dorment.
const ETATS = ['enligne', 'apublier', 'dorment'];
// (21 nov.) « Bloqués » : le segment n'apparaît que s'il y a la dernière trace d'un compte bloqué (jamais un segment vide).
const ETATS_AVEC_BLOQUE = [...ETATS, 'bloque'];
// (24 nov.) Une annonce vendue d'après l'e-mail de vente (Vinted pas encore relu) le dit : « Vendue · par e-mail, en attente de Vinted ».
const etatMot = (e, x) => (e === 'vendue' && x && x.venteMail ? tr('vm.statut') : tr('egalite.etatAnnonce.' + e));

// Ce que dit la 2e ligne d'une rangée (20 nov., Julien : « améliore le visuel » — NATIF §1 bis) : COURTE, après la plaque N° :
// « T. 40 · sur 2 sites · acheté 30 € ». Le compte et le site sont dans l'en-tête du groupe (la liste est divisée par compte) ;
// un fait INCONNU ne s'écrit jamais sur la ligne (plus de « acheté — » / « mini — » répétés) : le manque est dit UNE fois,
// en tête du groupe (« 5 prix d'achat à compléter »).
function sousDe(a, nomSite, filtreSite, euros = (n) => String(n)) {
  const bouts = [];
  if (a.taille) bouts.push(tr('egalite.taille', { t: a.taille }));
  // (20 nov. soir) Les sites de l'article sont dits par leurs logos, devant le N° : plus de « sur N sites ».
  if (a.etat !== 'enligne') bouts.push(etatMot(a.etat, a));
  if (a.achat != null) bouts.push(tr('egalite.achete', { p: euros(a.achat) }));
  // (20 nov.) « à relier » n'est plus sur la ligne : il est dit UNE fois, en tête du groupe (« N à relier › »).
  return bouts.join(' · ');
}

// La saisie d'UN fait (acheté, prix mini) : une feuille, un champ, « Enregistrer ».
export function FeuilleFait({ cible, onFermer, onFait, euros }) {   // (27 nov.) exportée : « Paires qui dorment » ouvre la MÊME saisie de l'achat
  const [v, setV] = React.useState('');
  const [etat, setEtat] = React.useState('');           // '' · 'envoi' · le texte d'un refus
  const champ = cible ? cible.champ : '';
  const a = cible ? cible.article : null;
  React.useEffect(() => { setEtat(''); setV(a && champ ? (champ === 'buyPrice' ? (a.achat != null ? String(a.achat).replace('.', ',') : '') : (a.prixMini != null ? String(a.prixMini).replace('.', ',') : '')) : ''); }, [a && a.cle, champ]);
  const enregistrer = async () => {
    if (!a || etat === 'envoi') return;
    setEtat('envoi');
    let r = null; try { r = await onFait(a, { [champ]: v }); } catch (_) { r = null; }
    if (r && r.ok) { onFermer(true); return; }
    setEtat(tr('egalite.refus.' + ((r && r.refus) || 'pas-su')));
  };
  return (
    <Feuille ouverte={!!cible} onFermer={() => onFermer(false)} titre={champ ? tr('egalite.saisie.' + champ) : ''} attrs={{ 'data-eg-saisie': champ || undefined }}
      pied={<Bouton variante="plein" chargement={etat === 'envoi'} onClick={enregistrer} attrs={{ 'data-eg-enregistrer': '' }}>{tr('egalite.enregistrer')}</Bouton>}>
      {a ? <Groupe nu>
        <p className="n-eg-cible">{(a.numero ? tr('egalite.numeroCourt', { n: a.numero }) + ' · ' : '') + a.titre}{a.prix != null ? ' · ' + euros(a.prix) : ''}</p>
        <label className="n-eg-champ">
          <span className="n-eg-champ-nom">{tr('egalite.saisieEuros')}</span>
          <input className="n-eg-entree" type="text" inputMode="decimal" enterKeyHint="done" autoComplete="off" value={v} placeholder="0" data-eg-entree=""
            onChange={(e) => { setV(e.target.value); if (etat && etat !== 'envoi') setEtat(''); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); enregistrer(); } }}/>
        </label>
        {etat && etat !== 'envoi' ? <p className="n-eg-refus" role="alert" data-eg-refus="">{etat}</p> : null}
      </Groupe> : null}
    </Feuille>
  );
}

// La fiche courte de l'article (les MÊMES faits pour tous les sites) — la fiche complète est celle de l'app (`onFiche`).
function FicheArticle({ a, ouverte, onRetour, euros, depuisTexte, nomSite, onSaisir, onNumero, onPlace, onPrix, onRelier, onFiche, Icon, cote = false, liaison = null }) {
  const l = liaison && a ? liaison.de(a) : null;   // (20 nov.) la ligne du site non relié porte sa proposition, en place
  return (
    <PagePoussee ouverte={ouverte} titre={a ? (a.numero ? tr('egalite.numeroCourt', { n: a.numero }) : a.titre) : ''} libelleRetour={tr('egalite.titre')} onRetour={onRetour} className={cote ? 'n-tt-fiche' : ''} attrs={{ 'data-eg-fiche': a ? a.cle : undefined }}>
      {a ? <>
        <Groupe>
          <Rangee vignette={<Vignette src={a.photo || ''} alt=""/>} titre={a.titre} lignes={2} plaque={a.numero ? <Plaque numero={a.numero} doublon={a.doublon}/> : null}
            sousTitre={[a.taille ? tr('egalite.taille', { t: a.taille }) : '', a.condition, etatMot(a.etat, a)].filter(Boolean).join(' · ')}/>
        </Groupe>
        <Groupe>
          <Faits colonnes={2}>
            <Fait libelle={tr('egalite.col.prix')} valeur={a.prix != null ? euros(a.prix) : null} onModifier={onPrix && a.numero ? () => onPrix(a) : undefined}/>
            <Fait libelle={tr('egalite.col.prixMini')} valeur={a.prixMini != null ? euros(a.prixMini) : null} onModifier={() => onSaisir(a, 'min')}/>
            <Fait libelle={tr('egalite.col.achat')} valeur={a.achat != null ? euros(a.achat) : null} detail={a.achatRelie ? tr('egalite.achatRelie') : ''} onModifier={() => onSaisir(a, 'buyPrice')}/>
            <Fait libelle={tr('egalite.col.benefice')} valeur={beneficeTexte(a, euros)}/>
            {/* (24 déc., etiquetage-design) le N° se tape EN PLACE (src/etiquetage/NumeroEnPlace.jsx) : plus de feuille. */}
            {onNumero ? <div role="listitem" className="n-fait-case n-fait" data-fait-numero=""><span className="n-fait-libelle">{tr('egalite.col.numero')}</span>
              <NumeroEnPlace a={a} action={onNumero} variante="fait" repos={<span className="n-fait-valeur" data-n-vide={a.numero ? undefined : '1'}>{a.numero ? <Plaque numero={a.numero} doublon={a.doublon}/> : '—'}</span>}/></div>
              : <Fait libelle={tr('egalite.col.numero')} valeur={a.numero || null}/>}
            <Fait libelle={tr('egalite.col.place')} valeur={a.place ? (a.place.nom || tr('egalite.placeCase', { i: Number(a.place.i) + 1 })) : null} onModifier={a.numero && onPlace ? () => onPlace(a) : undefined}/>
            <Fait libelle={tr('egalite.col.depuis')} valeur={a.depuis != null ? depuisTexte(a.depuis) : null}/>
            <Fait libelle={tr('egalite.col.favoris')} valeur={a.favoris != null ? String(a.favoris) : null} detail={a.vues != null ? tr('egalite.vues', { n: a.vues }) : ''}/>
          </Faits>
        </Groupe>
        <Groupe titre={tr('egalite.col.sites')}>
          {a.annonces.map((x) => <Rangee key={x.site + x.id} titre={nomSite(x.site) + (x.pseudo ? ' · ' + x.pseudo : '')} sousTitre={[etatMot(x.etat, x), x.depuis != null ? depuisTexte(x.depuis) : '', x.favoris != null ? tr('egalite.favoris', { n: x.favoris }) : ''].filter(Boolean).join(' · ')}
            valeur={x.prix != null ? euros(x.prix) : null} fin={x.url ? 'chevron' : null} href={x.url || ''} attrs={{ 'data-eg-annonce': x.site + ':' + x.id }}/>)}
          {l && l.etat === 'aRelier' ? <PropositionLiaison l={l} forme="fiche" onRelier={liaison.relier} onAutre={liaison.autre} onPropre={liaison.propre} Photo={liaison.Photo || null}/>
            : a.aRelier && onRelier ? <Rangee ton="ambre" titre={tr('egalite.relier.titre')} sousTitre={tr('egalite.relier.sous')} fin="chevron" onClick={() => onRelier(a)} attrs={{ 'data-eg-relier': a.cle }}/> : null}
        </Groupe>
        {onFiche && a.numero ? <Groupe><Rangee icone={Icon ? <Icon name="list" size={22}/> : null} titre={tr('egalite.touteLaFiche')} fin="chevron" onClick={() => onFiche(a)} attrs={{ 'data-eg-toute-fiche': '' }}/></Groupe> : null}
      </> : null}
    </PagePoussee>
  );
}

// (17 déc., sans-bordures-feuilles) Les gestes d'un article en groupes : les gestes ouverts (sans en-tête), puis les gestes éteints
// pour une même raison, ensemble, la raison en en-tête du groupe — dite une fois, plus répétée sur chaque rangée (§7). Une raison
// seule pour UN geste reste sur sa rangée (le groupe n'a pas d'en-tête).
export function gestesParRaison(gestes) {
  const ouverts = [], parRaison = new Map();
  for (const x of gestes || []) {
    if (!x.porte) { ouverts.push(x); continue; }
    const r = String(x.porte.raison || '');
    if (!parRaison.has(r)) parRaison.set(r, []);
    parRaison.get(r).push(x);
  }
  const out = [];
  if (ouverts.length) out.push({ cle: 'ouverts', raison: '', gestes: ouverts });
  let i = 0;
  for (const [r, l] of parRaison) { out.push({ cle: 'eteints-' + (i++), raison: l.length > 1 && r ? r : '', gestes: l }); }
  return out;
}

// (23 déc., design-partout — Julien : « les annonces pas très belles sur iPhone ») La forme de la carte d'article au téléphone :
// 'rangee' ou 'grille' (src/natif/carte-article-tel.css) ; rien de posé ⇒ la rangée v4 d'avant, inchangée. L'ordinateur ne lit pas ce choix.
// La géométrie de la liste virtuelle suit la forme (le pas DOIT égaler la hauteur de la rangée, CSS carte-article-tel.css) :
// « rangee » 92 px ; « grille » deux colonnes, la photo carrée + 58 px de texte, 16 px entre les cases ; sinon la rangée v4 (76).
const geoCarteTel = (sel = false) => { const f = sel ? '' : formeCarteTel(); return f === 'grille' ? { corps: 58, colonnesTel: 2, gap: 16 } : { ligne: f === 'rangee' ? 92 : LIGNE_ANNONCE, gap: 0 }; };
export function formeCarteTel() { try { const v = localStorage.getItem('vrm_carte_annonce'); return v === 'rangee' || v === 'grille' ? v : ''; } catch (_) { return ''; } }
export default function VueAnnonces({ articles: articlesLus, jamaisLu = null, piedJamais = '', comptes = null, filtre = { site: 'tous', etat: 'enligne' }, onFiltre, sites = [], recherche = '', onRecherche,
  aRegler = [], actions: actionsEcran = [], onAction: onActionEcran, onFait, onNumero = null, onPlace = null, onPrix = null, onRelier = null, onRelierAchat = null, onFiche = null, limites = [], manque = '', liaison = null,
  euros = (n) => String(n) + ' €', depuisTexte = () => '', nomSite = (s) => s, Icon = null, onPublier = null, onEcranSite = null, ecransRelies = [], travail = null,
  filtreSite = true, Logo = null, onCompleter = null, dortDe = null, plusVueDe = null, Photo = null, formeRangee = 'a', videAction = null, sansCompte = null, priorite = null, photoDouble = null, parMail = null, ventesMailSeules = null, fp = null, barreSites = null, dorment = null, froides = null, enAttente = null, aReglerV2 = null,
  triTel = undefined, onTriTel = null, triTableau = undefined, onTriTableau = null, sc = null, baisses = null, seuilDort = 30, facettes = null, ensemble = null, grouper = null, brouillonDe = null, onRetirerBrouillon = null, siteFixe = false }) {   // (4 déc., lot reprise-ecrans-natif) le tri retenu de l'écran (`annonces-tri`)   // (29 nov., lot en-attente) enAttente : le dossier « En attente de publication » (src/enAttente/EnAttente.jsx)
  // (24 déc., nouvel-utilisateur) `jamaisLu` = { phrase, ligne, action } : AUCUN dressing jamais lu (pas un échec). La liste vaut
  // « pas su » (`null`) : ni « 0 », ni filtres comptés, ni heure ; l'état dit « Pas encore lu » et LE geste (une seule fois).
  const articles = jamaisLu ? null : articlesLus;
   // (27 nov.) dorment : { entree } — « Paires qui dorment », l'entrée du plan (src/natif/ecrans/PairesDorment.jsx), posée sur le segment « Dorment »   // (22 nov., choix 27) plusVueDe(a) → jours ou null   // (22 nov., choix n° 35) photoDouble : { n, contenu } — le segment « Photo en double »   // (21 nov., prio-recherche) priorite : { n, contenu, plein } — le segment « À republier »   // (21 nov., ux-reglages) videAction : LE geste de l'état vide (« Relier un compte »)   // (21 nov., 2e passe) formeRangee : 'a' | 'b'   // (21 nov.) dortDe(a) → jours (règle « Dorment ») ou null   // Logo(site) : le logo d'un site ; onCompleter(sujet) : ouvre « Compléter »   // (20 nov.) faux ⇒ le site vient du sélecteur global de l'app : pas de menu des sites ici
  const ordinateur = useOrdinateur();
  // (20 nov.) RELIER DEPUIS LA LISTE : l'état du lien et LA proposition de chaque annonce (`liaison.de(a)`, lu dans
  // src/liaisonEtat.js) ; « Relier les N sûres » est une action de la sélection comme les autres (la relecture, puis un geste).
  const lienDe = (a) => (liaison && a ? liaison.de(a) : null);
  const actionLot = liaison ? { cle: 'relierSurs', libelle: tr('liaL.lot'), icone: 'link', phrase: tr('liaL.lotPhrase'),
    pour: (a) => { const l = lienDe(a); return !!(l && l.etat === 'aRelier' && l.prop && l.prop.niveau === 'sur'); },
    juger: (sel) => (sel.length ? { ok: true } : { ok: false, raison: tr('liaL.lotAucune') }) } : null;
  const actions = actionLot && (Array.isArray(actionsEcran) ? actionsEcran : []).every((x) => x.cle !== 'relierSurs') ? [...(actionsEcran || []), actionLot] : (actionsEcran || []);
  const onAction = (cle, sel) => { if (cle === 'relierSurs' && liaison) { liaison.lot(sel.map((a) => lienDe(a)).filter(Boolean)); return; } if (onActionEcran) onActionEcran(cle, sel); };
  const [reglerOuvert, setReglerOuvert] = React.useState(false);
  const [menuSites, setMenuSites] = React.useState(false);
  const [menuActions, setMenuActions] = React.useState(false);
  const [action, setAction] = React.useState(null);          // l'action choisie ⇒ la liste est en SÉLECTION
  const [sel, setSel] = React.useState(() => new Set());
  const [ouvert, setOuvert] = React.useState('');            // la clé de l'article ouvert
  const [saisie, setSaisie] = React.useState(null);          // { article, champ }
  const [dit, setDit] = React.useState(null);                // le toast
  const [max, setMax] = React.useState(PAR_PAGE);
  const [replis, setReplis] = React.useState(lireReplis);   // (20 nov.) les comptes repliés (cet appareil)
  const basculerRepli = (cle) => setReplis((r) => { const n = new Set(r); if (n.has(cle)) n.delete(cle); else n.add(cle); ecrireReplis(n); return n; });
  React.useEffect(() => { setMax(PAR_PAGE); }, [filtre.site, filtre.etat, recherche]);
  // (23 déc., navigation « comme Boursorama ») Dans l'espace d'un site, avec un autre site prouvé : « Seulement sur <site> » / « Sur les
  // deux » (src/navigation/relie.js). Hors espace, ou un seul site : rien ne change.
  const espRelie = lireEspacePage().espace;
  // les AUTRES sites PROUVÉS du vendeur (la même source que la barre du niveau 1), jamais ceux d'un filtre d'écran
  const autresRelie = sitesNiveau1(contexteOnglets().sites).filter((k) => !espRelie || k !== espRelie.site);
  const relieActif = !!(espRelie && espRelie.site && autresRelie.length);
  const [relieChoix, setRelieChoix] = React.useState('');
  const liste0 = Array.isArray(articles) ? articles : [];
  const liste = relieActif && relieChoix ? filtrerRelie(liste0, relieChoix, espRelie.site, autresRelie) : liste0;
  const relie = relieActif ? { site: espRelie.site, autres: autresRelie, choix: relieChoix, onChoix: setRelieChoix, n: comptesRelie(liste0, espRelie.site, autresRelie) } : null;
  useNouveautes('annonces', Array.isArray(articles) ? articles.map((a) => ({ id: a.cle, t: a.depuis })) : null);   // (21 déc.) le nombre pour le menu
  const visibles = liste.slice(0, max);
  // (20 nov., Julien : « divise par comptes ») Un groupe par compte, au site choisi ; seuls les groupes qui ont un résultat.
  // Chaque compte montre ses `max` premières annonces (« Voir N de plus » les allonge toutes) : un compte n'est jamais caché
  // derrière la pagination d'un autre.
  // (24 nov., lot visuel-annonces — « la praticité ») Au pouce, sous les segments : un tri et des puces (Sans N°, À confirmer, un
  // compte). Elles filtrent ce que l'écran a DÉJÀ donné (aucune lecture, aucune règle) ; « Dorment » reste un segment.
  const [puce, setPuce] = React.useState('');
  const [cherche, setCherche] = React.useState(false);   // (8 déc., onglets v3) au téléphone, le champ de recherche vit derrière « ⋯ »
  const [menuFiltre, setMenuFiltre] = React.useState(false);
  const [teteLibre, setTeteLibre] = React.useState(false);
  // (8 déc., CI) Une liste VIDE au premier rendu n'est pas encore « lu vide » : la vraie liste arrivait 80 ms plus tard (« En ligne »
  // passait de rien à « 246 » et poussait les pilules). « 0 » ne vaut qu'après 4 s sans rien.
  const [zeroSur, setZeroSur] = React.useState(false);
  React.useEffect(() => { const t = setTimeout(() => setZeroSur(true), 4000); return () => clearTimeout(t); }, []);
  React.useEffect(() => { const t = setTimeout(() => setTeteLibre(true), 20000); return () => clearTimeout(t); }, []);   // (8 déc., onglets v3) le rond « filtre » de l'en-tête d'un compte
  const [triPropre, setTriPropre] = React.useState('recent');
  const tri = onTriTel ? (triTel || 'recent') : triPropre;
  const setTri = onTriTel || setTriPropre;
  // (17 déc., annonces-filtres) Combien de filtres sont posés : Marque · Taille · Couleur, et les sites et comptes cochés (la pastille de « Filtrer »).
  const nFacettes = facettes ? nombreChoix(facettes.choix) : 0;
  // (27 déc.) Dans l'espace d'un site (`relie`), le site EST l'espace : il n'est pas un filtre posé. Compté, « Filtrer » portait un « 1 »
  // que rien ne montrait dans la feuille et que « Effacer » n'enlevait jamais.
  const nFiltres = nFacettes + (sc ? (relie || siteFixe || (ordinateur && lireEspacePage().espace && lireEspacePage().espace.site) ? 0 : (sc.choixSites || []).length) + (sc.choixComptes || []).length : 0) + (relie && relie.choix ? 1 : 0) + (puce === 'avecfav' || puce === 'sansfav' ? 1 : 0);
  const [filtresOrdi, setFiltresOrdi] = React.useState(false);
  const [menuTri, setMenuTri] = React.useState(false);
  // (9 déc., maquette v4) Au téléphone : les deux ronds du haut (filtre, « ⋯ ») ouvrent les feuilles 03 et 04 ; « Compte › » la 24.
  const [v4Filtres, setV4Filtres] = React.useState(false);
  const [v4Compte, setV4Compte] = React.useState(false);
  const [v4Plus, setV4Plus] = React.useState(false);
  const [v4Baisses, setV4Baisses] = React.useState(false);
  const [v4Detail, setV4Detail] = React.useState(false);   // (31 déc.) la répartition
  const [regroupe, setRegroupe0] = React.useState(lireRegroupe);
  const setRegroupe = (v) => { setRegroupe0(v); ecrireRegroupe(v); };
  React.useEffect(() => {
    if (ordinateur) return undefined;
    const plus = (e) => { if (e && e.detail && e.detail.tab === 'annonces') { e.preventDefault(); setV4Plus(true); } };
    const filtres = () => setV4Filtres(true);
    window.addEventListener('vrm:v4-plus', plus); window.addEventListener('vrm:ad-v4-filtres', filtres);
    return () => { window.removeEventListener('vrm:v4-plus', plus); window.removeEventListener('vrm:ad-v4-filtres', filtres); };
  }, [ordinateur]);
  // (27 déc., chiffres) Vinted pas relu depuis 24 h : TOUTES ses annonces sont « à confirmer ». L'écran disait « En ligne 0 · Aucune annonce
  // en ligne · Publier un article » à un vendeur qui en a quatre-vingts. Il dit combien attendent, le geste (ouvrir vinted.fr) et les montre.
  const nARelire = filtre.etat !== 'enligne' || recherche || !Array.isArray(articles) || liste.length ? 0 : (comptes && comptes[filtre.site] && comptes[filtre.site].aconfirmer) || 0;
  const videARelire = nARelire ? <Vide icone={Icon ? <Icon name="sync" size={40}/> : null} phrase={tr('egalite.vide.aRelire', { n: nARelire })} detail={tr('egalite.vide.aRelireGeste')}
    action={<Bouton variante="teinte" onClick={() => onFiltre({ ...filtre, etat: 'toutes' })} attrs={{ 'data-eg-vide-a-relire': String(nARelire) }}>{tr('egalite.vide.aRelireVoir')}</Bouton>}/> : null;
  const groupesTous = React.useMemo(() => groupesParCompte(liste, filtre.site, ETATS_FILTRE[filtre.etat]), [liste, filtre.site, filtre.etat]);
  const ordreVu = React.useRef({ vue: null, rang: new Map() });
  // (15 déc., annonces-vc-parfait) La rangée « En ligne · Brouillons · Toutes » défile de côté quand elle ne tient pas (nombres à 4
  // chiffres, langue plus longue) : elle le DIT par un fondu à droite (`data-ad-pilules-deborde`), jamais une pilule tranchée net.
  const refPilules = React.useRef(null);
  const [pilulesDeborde, setPilulesDeborde] = React.useState('');
  React.useLayoutEffect(() => {
    const d = refPilules.current; if (!d) return undefined;
    const mesurer = () => { const trop = d.scrollWidth > d.clientWidth + 1; const v = !trop ? '' : (d.scrollLeft + d.clientWidth >= d.scrollWidth - 2 ? 'fin' : 'milieu'); setPilulesDeborde((x) => (x === v ? x : v)); };
    mesurer();
    const finTaille = observerTaille([d, ...d.querySelectorAll('[data-eg-segment]')], mesurer);
    d.addEventListener('scroll', mesurer, { passive: true });
    return () => { finTaille(); d.removeEventListener('scroll', mesurer); };
  });
  const listeVue = React.useMemo(() => {
    let l = liste;
    if (puce === 'sansnum') l = l.filter((a) => !a.numero);
    else if (puce === 'aconfirmer') l = l.filter((a) => a.annonces.some((x) => x.etat === 'aconfirmer'));
    // (23 déc., offres-v3) favoris en filtre : un nombre LU seulement (« pas su » n'est ni avec ni sans favoris).
    else if (puce === 'avecfav') l = l.filter((a) => Number.isFinite(a.favoris) && a.favoris > 0);
    else if (puce === 'sansfav') l = l.filter((a) => a.favoris === 0);
    else if (puce.startsWith('compte:')) { const g = groupesTous.find((x) => 'compte:' + x.cle === puce); const dans = new Set(g ? g.articles.map((a) => a.cle) : []); l = l.filter((a) => dans.has(a.cle)); }
    const n = (v) => (v == null ? -Infinity : v);
    // (17 déc., annonces-filtres) Le prix par SON montant (un nombre) ; sans prix ⇒ à la fin dans les deux sens (src/articles/facettes.js).
    if (tri === 'prixHaut') l = trierParPrix(l, 'desc');
    else if (tri === 'prixBas') l = trierParPrix(l, 'asc');
    else if (tri === 'compte') l = trierParCompte(l);
    else if (tri === 'plateforme') l = trierParPlateforme(l);
    else if (tri === 'vues') l = l.slice().sort((x, y) => n(y.vues) - n(x.vues));
    else if (tri === 'favoris') l = l.slice().sort((x, y) => n(y.favoris) - n(x.favoris));
    else if (tri === 'anciennes') l = l.slice().sort((x, y) => (x.depuis == null ? Infinity : x.depuis) - (y.depuis == null ? Infinity : y.depuis));
    // (31 déc.) Les brouillons : ceux qu'une lecture récente montre d'abord, ceux qu'elle ne montre plus depuis longtemps à la fin.
    if (filtre.etat === 'apublier' && brouillonDe) { const vieux = (a) => { const b = brouillonDe(a); return b && b.ancien ? 1 : 0; }; l = l.map((a, i) => [a, vieux(a), i]).sort((x, y) => x[1] - y[1] || x[2] - y[2]).map((x) => x[0]); }
    // (v4, rien ne bouge au chargement) Au téléphone, une rangée déjà montrée garde SA place tant que la vue (tri, puce,
    // filtre, recherche) ne change pas : un N° qui arrive après coup ne réordonne pas les rangées à égalité de date.
    // Une rangée nouvelle se range après celles déjà montrées, dans l'ordre du tri.
    if (!ordinateur) {
      const vue = [tri, puce, filtre.site, filtre.etat, recherche, facettes ? facettes.sig : ''].join('|');
      const R = ordreVu.current;
      if (R.vue !== vue) { R.vue = vue; R.rang = new Map(); R.des = Date.now(); }
      const rang = R.rang;
      // (1er janv., banc temps-reel) Sauf une annonce MISE EN LIGNE pendant que l'écran est ouvert : sous « Plus récentes » elle arrive en
      // tête — rangée après les autres, elle tombait tout en bas de la liste. Une date inconnue ou d'avant l'ouverture ne bouge rien.
      if (tri === 'recent' && rang.size) {
        const msDe = (v) => { const t = Number(v); return v == null || !Number.isFinite(t) ? 0 : t < 1e12 ? t * 1000 : t; };
        const neuves = l.filter((a) => !rang.has(a.cle) && msDe(a.depuis) >= R.des - 60000).sort((x, y) => msDe(y.depuis) - msDe(x.depuis));
        if (neuves.length) { const min = Math.min(...rang.values()); neuves.forEach((a, i) => rang.set(a.cle, min - neuves.length + i)); }
      }
      let fin = rang.size ? Math.max(...rang.values()) + 1 : 0;
      l.forEach((a) => { if (!rang.has(a.cle)) rang.set(a.cle, fin++); });
      l = l.slice().sort((x, y) => rang.get(x.cle) - rang.get(y.cle));
    }
    return l;
  }, [liste, puce, tri, groupesTous, ordinateur, filtre.site, filtre.etat, recherche, facettes && facettes.sig, brouillonDe]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (31 déc., Julien : « on ne voit pas le nom du compte ») Plusieurs comptes dans la liste ⇒ chaque rangée dit le sien ; un seul ⇒ une fois, en tête.
  const comptesVus = React.useMemo(() => comptesAffiches(listeVue), [listeVue]);
  // (31 déc.) Plusieurs SITES mêlés dans la liste ⇒ la marque du site sur l'avatar de chaque compte.
  const sitesMeles = React.useMemo(() => new Set(listeVue.flatMap((a) => a.sites || [])).size > 1, [listeVue]);
  const comptesDe1 = (a) => (comptesVus.length > 1 ? comptesArticle(a) : null);
  const groupes = React.useMemo(() => groupesParCompte(listeVue, filtre.site, ETATS_FILTRE[filtre.etat]), [listeVue, filtre.site, filtre.etat]);
  // (v4) la liste du téléphone est UNE liste (maquette 02) : chaque rangée dit quand même SON compte (`data-eg-compte`), le premier
  // compte où l'article est (même règle que les groupes) — jamais « tous ».
  const compteParCle = React.useMemo(() => { const m = new Map(); for (const g of groupes) for (const a of g.articles) if (!m.has(a.cle)) m.set(a.cle, g.cle); return m; }, [groupes]);
  // (24 nov., lot visuel-annonces) « Sans latence » : le contenu DÉJÀ connu s'affiche tel quel ; seule la liste qui ARRIVE (la
  // lecture finie pendant que l'écran est ouvert) se dévoile, une fois (GrilleInventaire fige les rangs). Calculé AU RENDU.
  const arrivee = React.useRef({ vide: articles === undefined, liste: null });
  if (articles === undefined) arrivee.current.vide = true;
  else if (arrivee.current.vide && Array.isArray(articles)) { arrivee.current.vide = false; arrivee.current.liste = articles; }
  // `useArrive` (Jeu.jsx) : déjà montrée une fois dans la session (retour sur l'onglet) ⇒ plus jamais de cascade.
  const arriveeSession = useArrive(Array.isArray(articles), 'annonces');
  const enArrivee = arriveeSession && Array.isArray(articles) && articles === arrivee.current.liste;
  // La cascade continue d'un compte au suivant : chacun compte les cases de SA 1re fenêtre (5 rangées ; 2 colonnes en « Détaillé »).
  const debutDe = (cle) => { let n = 0; for (const g of groupes) { if (g.cle === cle) return n; if (!replis.has(g.cle)) n += Math.min(g.articles.length, vueTel === 'grille' ? 10 : 5); } return n; };
  const resteGroupes = groupes.reduce((n, g) => n + Math.max(0, g.articles.length - max), 0);
  // (17 déc., actions-groupees) « groupe » : la sélection d'abord, le geste ensuite (la barre du bas).
  const gestesGroupe = GESTES_GROUPE.map(([g, k]) => [g, actions.find((x) => x.cle === k)]).filter(([, X]) => X);
  const aGroupe = gestesGroupe.length ? { cle: 'groupe', libelle: tr('ag.titre'), phrase: '', pour: (a) => gestesGroupe.some(([, X]) => !X.pour || X.pour(a)), juger: (sel) => ({ ok: sel.length > 0, raison: '' }) } : null;
  const A = action === 'groupe' ? aGroupe : action ? actions.find((x) => x.cle === action) : null;
  const cochable = (a) => !A || !A.pour || A.pour(a);
  const choisis = liste.filter((a) => sel.has(a.cle));
  const jugement = A && A.juger ? A.juger(choisis) : { ok: choisis.length > 0, raison: '' };
  const basculer = (a) => { if (!cochable(a)) return; setSel((s) => { const n = new Set(s); if (n.has(a.cle)) n.delete(a.cle); else n.add(a.cle); return n; }); };
  // (7 déc.) « Tout cocher » = ce qui est AFFICHÉ : au téléphone, la puce choisie et les comptes dépliés (la rangée des puces est
  // cachée pendant la sélection, son filtre reste) ; à l'ordinateur, le tableau montre `liste`.
  const tousVisibles = (ordinateur ? liste : articlesAffiches(groupes, replis)).filter(cochable);
  const toutCocher = () => { const tous = tousVisibles; setSel((s) => (tous.every((a) => s.has(a.cle)) ? new Set() : new Set(tous.map((a) => a.cle)))); };
  const quitter = () => { setAction(null); setSel(new Set()); };
  const lancer = () => { if (!A || !jugement.ok) return; const c = choisis; quitter(); if (onAction) onAction(A.cle, c); };
  const pourGeste = (X) => choisis.filter((a) => !X.pour || X.pour(a));
  const barreGroupe = A && A.cle === 'groupe' ? <React.Suspense fallback={null}><BarreGroupee n={choisis.length}
    gestes={gestesGroupe.map(([g, X]) => ({ cle: g, juger: () => { const c = pourGeste(X); return c.length ? (X.juger ? X.juger(c) : { ok: true }) : { ok: false, raison: tr('ag.pasPour') }; } }))}
    onGeste={(g) => { const X = (gestesGroupe.find(([k]) => k === g) || [])[1]; if (!X) return; const c = pourGeste(X); quitter(); if (onAction) onAction(X.cle, c); }}/></React.Suspense> : null;
  // (19 nov., fiche directe — Julien : « je dois cliquer sur la paire puis […] pour avoir des informations ») UN toucher : un
  // article qui a son N° ouvre LA fiche complète (`onFiche`) ; sans N°, la fiche courte d'ici (il n'a pas encore de fiche).
  const ouvrir = (a) => { if (A) basculer(a); else if (onFiche && a.numero) onFiche(a); else setOuvert(a.cle); };
  const saisir = (a, champ) => setSaisie({ article: a, champ });
  const articleOuvert = ouvert ? liste.find((a) => a.cle === ouvert) || null : null;
  const nSite = (s) => (comptes && comptes[s] ? comptes[s][filtre.etat] : null);
  const nBloque = comptes && comptes[filtre.site] ? comptes[filtre.site].bloque || 0 : 0;
  // (21 nov., prio-recherche) « À republier » : un segment de plus quand l'écran donne la liste du jour (src/republierPriorite.js).
  // (22 nov., choix n° 35) « Photo en double » : un segment de plus SEULEMENT quand la règle en signale (ou qu'on y est).
  const avecPhoto = !!photoDouble && (photoDouble.n > 0 || filtre.etat === 'photodouble');
  // (29 nov., finitions-29) L'écran d'un SITE (mesure, publication, brouillons…) : celui du filtre ; et quand UN SEUL site a des
  // annonces (le vendeur Vestiaire seul n'a ni pastilles ni filtre à poser : il n'avait AUCUNE porte vers son écran), ce site.
  const siteEcran = filtre.site !== 'tous' ? filtre.site : (Array.isArray(sites) && sites.length === 1 && sites[0] !== 'vinted' ? sites[0] : null);
  // (4 déc., lot ebay-complet F2) Un site RELIÉ (eBay connecté) a son écran dans « ⋯ » même sans annonce lue ni filtre posé :
  // un vendeur qui vient de relier eBay n'a pas encore de puce eBay (aucune annonce), et n'avait AUCUNE porte vers ses outils
  // eBay (publier, inactives, réglages, retrait automatique). Le site du filtre d'abord, puis les sites reliés, sans doublon.
  const ecransMenu = [...new Set([siteEcran, ...(Array.isArray(ecransRelies) ? ecransRelies : [])].filter((x) => x && x !== 'vinted'))];
  const ETATS_BASE = [...ETATS, ...(priorite ? ['arepublier'] : []), ...(avecPhoto ? ['photodouble'] : [])];
  const ETATS_VUS = nBloque || filtre.etat === 'bloque' ? [...ETATS_BASE, 'bloque'] : ETATS_BASE;
  const enPhoto = !!photoDouble && filtre.etat === 'photodouble';
  const enPrio = (!!priorite && filtre.etat === 'arepublier') || enPhoto;   // une vue à elle (son contenu, pas la liste)
  // Quatre segments sur 390 : le nombre seulement sur le segment choisi (sinon « À publ… » est coupé) ; le nombre de chacun reste lu
  // par le lecteur d'écran et dans `data-eg-segment-n`.
  const optionsEtat = ETATS_VUS.map((e) => { const nE = e === 'arepublier' ? (priorite && Number.isFinite(priorite.n) ? priorite.n : undefined) : e === 'photodouble' ? (photoDouble && Number.isFinite(photoDouble.n) ? photoDouble.n : undefined) : comptes && comptes[filtre.site] ? comptes[filtre.site][e] : undefined;
    return { cle: e, libelle: e === 'photodouble' ? tr('photoDouble.segment') : tr('egalite.etat.' + e), n: (ETATS_VUS.length > 3 && e !== filtre.etat) || (e === 'arepublier' && ETATS_VUS.length > 3) ? undefined : nE, place: e === filtre.etat, attrs: { 'data-eg-segment': e, 'data-eg-segment-n': nE != null ? String(nE) : undefined, 'aria-label': nE != null ? tr('egalite.etat.' + e) + ' · ' + nE : undefined } }; });
  // (21 nov.) La vue du téléphone : GRILLE de cartes (le Dressing de Bleam) ou LISTE (les « Articles » de Vintex), mémorisée.
  const [vueTel, setVueTel] = React.useState(lireVueTel);
  const basculerVue = () => setVueTel((v) => { const n = v === 'grille' ? 'liste' : 'grille'; ecrireVueTel(n); return n; });
  // (1er déc., lot debutant-1) Le menu « Actions » rangé (src/natif/menuActionsAnnonces.js) ; « Avancé » : sa propre feuille.
  const [menuAvance, setMenuAvance] = React.useState(false);
  // (8 déc., Julien : « On ne met pas de prix mini sur des articles vendus ») L'entrée du prix mini dans Actions : le nombre
  // est celui de l'atelier « Compléter » (règle `prixMiniManquants` : en ligne et invendues seulement) ; « pas su » ⇒ « — »,
  // 0 ⇒ pas d'entrée. « Liste » ouvre la liste (règle en lot), « Un par un » la série (photo, N°, prix, puis la suivante).
  const cplCompteurs = useCompteursCompleter();
  const nMiniCpl = cplCompteurs === undefined ? undefined : (cplCompteurs && Number.isFinite(cplCompteurs.mini) ? cplCompteurs.mini : null);
  const nMiniAc = cplCompteurs && Number.isFinite(cplCompteurs.miniAConfirmer) ? cplCompteurs.miniAConfirmer : 0;   // (8 déc.) « N à confirmer », même règle
  const menu = rangerActions(actions);
  const icone = (nom) => (Icon ? <Icon name={nom} size={22}/> : <Glyphe nom={nom} taille={22}/>);
  const rangeeAction = (x, fermer = () => setMenuActions(false)) => <Rangee key={x.cle} icone={x.icone ? icone(x.icone) : null} titre={x.titreMenu || x.libelle} sousTitre={x.court || ''} fin="chevron"
    onClick={() => { fermer(); setSel(new Set()); setAction(x.cle); }} attrs={{ 'data-eg-action': x.cle }}/>;
  const autresAvance = [
    // (21 nov., lot relier-code) « Relier mes achats en série » : annonce après annonce, la meilleure proposition en tête.
    onCompleter && !A ? <Rangee key="serie" icone={icone('link')} titre={tr('la.serie.entreeAnnonces')} fin="chevron"
      onClick={() => { setMenuAvance(false); onCompleter('relier-serie'); }} attrs={{ 'data-eg-serie-relier': '' }}/> : null,
    // (20 nov., « téléphone bâclé ») Les outils propres d'un site.
    ...(onEcranSite ? ecransMenu : []).map((sx) => <Rangee key={'site-' + sx} titre={tr('egalite.ecranSite', { site: nomSite(sx) })} sousTitre={tr('egalite.ecranSite.sous')} fin="chevron"
      onClick={() => { setMenuAvance(false); onEcranSite(sx); }} attrs={{ 'data-eg-ecran-site': sx }}/>),
    // (9 déc., lot espace-ebay) L'ONGLET eBay (tout eBay au même endroit), joignable sans la barre du bas : eBay relié ou filtré.
    onEcranSite && ecransMenu.includes('ebay') ? <Rangee key="espace-ebay" icone={icone('shop')} titre={tr('ebe.entreeAnnonces')} sousTitre={tr('ebe.entreeAnnonces.sous')} fin="chevron"
      onClick={() => { setMenuAvance(false); try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=ebay' })); } catch (_) {} }} attrs={{ 'data-eg-espace-ebay': '' }}/> : null,
  ].filter(Boolean);
  const [gestesDe, setGestesDe] = React.useState('');
  const [reglerTel, setReglerTel] = React.useState(false);      // la clé de l'article dont la feuille des gestes est ouverte
  const majLe = travail ? travail.majLe : undefined;
  const [maintenantMaj, setMaintenantMaj] = React.useState(() => Date.now());
  React.useEffect(() => { setMaintenantMaj(Date.now()); const t = setInterval(() => setMaintenantMaj(Date.now()), 30000); return () => clearInterval(t); }, [majLe]);
  const lesSites = ['tous', ...sites];

  const plein = enPhoto ? null : enPrio ? (priorite.plein || null) : A && A.cle === 'groupe' ? barreGroupe : A
    ? <Bouton variante="plein" indisponible={!jugement.ok} raison={!jugement.ok ? (jugement.raison || tr('egalite.selection.aucune')) : ''} onClick={lancer} attrs={{ 'data-eg-lancer': A.cle, 'data-eg-n': String(choisis.length) }}>{tr('egalite.selection.lancer', { action: A.libelle, n: choisis.length })}</Bouton>
    // (20 nov., affichage instantané) Aucun bouton d'action au-dessus d'un squelette : la liste pas encore lue, pas de « Publier ».
    // (21 nov., captures iPhone de Julien) Au téléphone, plus de grand plein « Publier un article » collé sur la barre : le geste
    // est dans « ⋯ » (et le « + » de la barre). L'ordinateur (sans tableau de travail) le garde.
    // (24 déc., finition nouvel-utilisateur) Rien de lu : LE plein est le geste de lecture (dans l'état vide) ; « Créer » passe en second.
    : (onPublier && articles !== undefined && ordinateur ? <Bouton variante={jamaisLu ? 'teinte' : 'plein'} onClick={onPublier} attrs={{ 'data-eg-publier': '' }}>{tr('egalite.publier')}</Bouton> : null);

  // (8 déc., onglets v3 — « que ça ne bouge pas au chargement ») Au téléphone, la rangée garde sa forme d'attente tant que le nombre
  // de la pilule choisie n'est pas su (il élargissait sa pilule et poussait les autres) ; au plus 20 s.
  const nEtat = (optionsEtat.find((o) => o.cle === filtre.etat) || {}).n;
  // « 0 » avant la lecture des comptes ne s'écrit pas (la pilule n'a pas de nombre) : su = un nombre > 0, ou une liste lue vide.
  const nEtatSu = Array.isArray(articles) && (nEtat > 0 || (nEtat === 0 && !articles.length && zeroSur));
  if (!ordinateur && !A && !nEtatSu && !teteLibre) for (const o of optionsEtat) if (o.cle === filtre.etat) o.n = undefined;
  // (10 déc., chargement-rapide — banc reperes-fixes : la rangée d'attente cédait sa place à la vraie, « En ligne » devenait choisi
  // tard et la liste remontait de 3 px) La VRAIE rangée dès la 1re image, le choix posé : le nombre de la pilule choisie a sa place
  // réservée (`place`, src/natif/v4.css), vide tant qu'il n'est pas su — il s'écrit dedans, rien ne bouge.
  const teteAttente = false && !ordinateur && !A && !nEtatSu && !teteLibre;
  const tete = teteAttente ? <div className="n-eg-tete n-v3-pilules n-v3-defile" data-eg-tete="" data-eg-tete-v3="" data-v3-comptes-attente="" aria-busy="true">
    {[104, 98, 92, 96].map((l) => <span key={"os" + l} className="n-os n-v3-os-pilule" style={{ width: l, height: 32, borderRadius: 16, flex: 'none' }}/>)}
  </div> : (
    <div className={!ordinateur && !A ? 'n-eg-tete n-v3-pilules n-v3-defile' : 'n-eg-tete'} data-eg-tete="" data-eg-tete-v3={!ordinateur && !A ? '' : undefined}>
      <Segmente forme="pilules" libelle={tr('egalite.etat.libelle')} valeur={filtre.etat} onChange={(e) => onFiltre({ ...filtre, etat: e })} options={optionsEtat}/>
      {/* (8 déc., onglets v3) Au téléphone, « ⋯ » est le rond au bout des pilules (la v3 n'a pas de rangée de recherche). */}
      {!ordinateur && !A && (actions.length || onPublier || (onEcranSite && ecransMenu.length)) && articles !== undefined ? <Pilule rond libelle={tr('egalite.actions')} icone={<IconeV3 nom="points"/>} onClick={() => setMenuActions(true)} attrs={{ 'data-eg-actions': '' }}/> : null}
      <div className="n-eg-outils" data-eg-outils={A || (filtreSite && sites.length > 1) ? '1' : undefined}>
        {A ? <>
          <Bouton variante="texte" onClick={toutCocher} attrs={{ 'data-eg-tout': '' }}>{tousVisibles.every((a) => sel.has(a.cle)) && sel.size ? tr('egalite.selection.rien') : tr('egalite.selection.tout')}</Bouton>
          <Bouton variante="texte" onClick={quitter} attrs={{ 'data-eg-annuler': '' }}>{tr('egalite.selection.annuler')}</Bouton>
        </> : (filtreSite && sites.length > 1 ? <Bouton variante="texte" onClick={() => setMenuSites(true)} attrs={{ 'data-eg-filtre': filtre.site }}>{filtre.site === 'tous' ? tr('egalite.site.titre') : tr('egalite.site.titre') + ' · ' + nomSite(filtre.site)}</Bouton> : null)}
      </div>
      {A ? <p className="n-eg-phrase" data-eg-phrase={A.cle}>{A.phrase}</p> : null}
    </div>
  );

  // Une cellule du tableau : la valeur, ou « — » qui se touche et ouvre SA saisie.
  const cellule = (a, cle, valeur, onModifier) => (
    <td className="n-eg-td" data-eg-col={cle} data-eg-vide={valeur == null ? '1' : undefined}>
      {onModifier && !A ? <button type="button" data-n-famille="lien" className="n-eg-cellule" data-eg-modifier={cle} aria-label={(valeur == null ? '— · ' : typeof valeur === 'string' || typeof valeur === 'number' ? String(valeur) + ' · ' : '') + tr('egalite.modifier', { quoi: tr('egalite.col.' + cle), article: a.titre })} onClick={(e) => { e.stopPropagation(); onModifier(); }}>{valeur == null ? '—' : valeur}</button>
        : <span className="n-eg-valeur">{valeur == null ? '—' : valeur}</span>}
    </td>
  );
  const tableau = (
    <Groupe attrs={{ 'data-eg-tableau': '' }}>
      <table className="n-eg-table">
        <thead><tr>
          {A ? <th className="n-eg-th n-eg-th-case" scope="col"><span className="n-eg-sr">{tr('egalite.selection.colonne')}</span></th> : null}
          {['article', 'numero', 'sites', 'prix', 'prixMini', 'achat', 'benefice', 'depuis'].map((c) => <th key={c} scope="col" className="n-eg-th" data-eg-th={c}>{tr('egalite.col.' + c)}</th>)}
        </tr></thead>
        <tbody>
          {visibles.map((a) => {
            const grise = A && !cochable(a);
            return (
              <tr key={a.cle} className="n-eg-tr" tabIndex={0} data-eg-article={a.cle} data-eg-sites={a.sites.join(',')} data-eg-numero={a.numero || ''} data-eg-choisie={(A ? sel.has(a.cle) : ouvert === a.cle) ? '1' : undefined} data-eg-grise={grise ? '1' : undefined}
                data-eg-coche={A ? (sel.has(a.cle) ? '1' : '0') : undefined} onClick={() => ouvrir(a)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ouvrir(a); } }}>
                {A ? <td className="n-eg-td n-eg-td-case"><input type="checkbox" className="n-eg-coche" checked={sel.has(a.cle)} disabled={!!grise} aria-label={a.titre} onChange={() => basculer(a)} onClick={(e) => e.stopPropagation()}/></td> : null}
                <td className="n-eg-td n-eg-td-article" data-eg-col="article"><Vignette src={a.photo || ''} alt="" taille={44}/><span className="n-eg-article"><span className="n-eg-article-titre">{a.titre || tr('egalite.sansTitre')}</span>
                  <span className="n-eg-article-sous">{[a.taille ? tr('egalite.taille', { t: a.taille }) : '', a.condition, a.etat !== 'enligne' ? etatMot(a.etat, a) : ''].filter(Boolean).join(' · ') || ' '}</span></span></td>
                <td className="n-eg-td" data-eg-col="numero">{onNumero && !A ? <NumeroEnPlace a={a} action={onNumero} variante="cellule" attrs={{ 'data-eg-modifier': 'numero' }}
                  repos={a.numero ? <Plaque numero={a.numero} doublon={a.doublon}/> : <span className="n-eg-valeur n-nep-vide">{tr('natif.plaque.prefixe')} —</span>}/>
                  : a.numero ? <Plaque numero={a.numero} doublon={a.doublon}/> : <span className="n-eg-valeur">—</span>}</td>
                <td className="n-eg-td" data-eg-col="sites"><span className="n-eg-sites">{a.sites.map((s) => nomSite(s)).join(' · ')}</span>
                  {a.aRelier ? <span className="n-eg-arelier" data-eg-arelier="">{tr('egalite.aRelier')}</span> : (a.annonces.length === 1 && a.annonces[0].pseudo ? <span className="n-eg-article-sous">{a.annonces[0].pseudo}</span> : null)}</td>
                {cellule(a, 'prix', a.prix != null ? euros(a.prix) : null, onPrix && a.numero ? () => onPrix(a) : null)}
                {cellule(a, 'prixMini', a.prixMini != null ? euros(a.prixMini) : null, () => saisir(a, 'min'))}
                {cellule(a, 'achat', a.achat != null ? euros(a.achat) : null, () => saisir(a, 'buyPrice'))}
                {cellule(a, 'benefice', beneficeTexte(a, euros), null)}
                {cellule(a, 'depuis', a.depuis != null ? depuisTexte(a.depuis) : null, null)}
              </tr>
            );
          })}
        </tbody>
      </table>
    </Groupe>
  );

  // (19 nov. soir, NATIF.md §2 bis) À l'ordinateur : le TABLEAU DE TRAVAIL (barre d'outils, Statut à compteurs, colonnes,
  // sélection). Mêmes articles, mêmes saisies, mêmes actions ; la fiche s'ouvre en panneau à droite, la liste reste visible.
  const actionsTableau = actions;
  // (20 déc., Julien : « beaucoup de choses […] mieux le trier ») « Choisir une action » en groupes titrés (src/natif/groupesActions.js) ;
  // le prix mini (`miniTableau`) reste EN TÊTE du menu (8 déc.), sur toute la largeur.
  // « Nouvel article » ouvre « Créer », comme au téléphone (le bouton du haut reste).
  const nouvelTableau = onPublier ? ({ fermer, Choix }) => <Choix choisi={false} libelle={tr('egalite.publier')} onClick={() => { fermer(); onPublier(); }} attrs={{ 'data-tt-nouvel': '', role: 'menuitem' }}/> : null;
  const grouperTableau = (l) => {
    const gs = groupesActionsTableau(l);
    if (nouvelTableau && !gs.some((g) => g.cle === 'creer')) gs.unshift({ cle: 'creer', items: [] });
    return gs.map((g) => ({ ...g, titre: tr(LIB_GROUPE[g.cle]), avant: g.cle === 'creer' ? nouvelTableau : null }));
  };
  // (8 déc., prix mini à l'ordinateur) Le tableau n'a pas de « ⋯ » : « Prix mini · N à poser » et « N à confirmer » vont dans SON menu
  // « Choisir une action », avec le MÊME nombre (compteurs de l'atelier, `prixMiniManquants`) et les MÊMES feuilles.
  const miniTableau = !onCompleter || nMiniCpl === undefined || (nMiniCpl === 0 && !(nMiniAc > 0)) ? null : ({ fermer, Choix }) => (
    <div className="n-eg-mini-tt" data-eg-prixmini={nMiniCpl == null ? 'pas-su' : String(nMiniCpl)}>
      {nMiniCpl !== 0 ? <>
        <p className="n-eg-mini-tt-titre">{nMiniCpl == null ? tr('egm.mini.pasSu') : tr('egm.mini.titre', { n: nMiniCpl })}</p>
        <Choix choisi={false} libelle={tr('egm.mini.liste')} onClick={() => { fermer(); ouvrirCompleter({ sujet: 'mini', lot: true }); }} attrs={{ 'data-eg-prixmini-mode': 'liste', role: 'menuitem' }}/>
        <Choix choisi={false} libelle={tr('egm.mini.unParUn')} onClick={() => { fermer(); ouvrirCompleter({ sujet: 'mini', serie: true }); }} attrs={{ 'data-eg-prixmini-mode': 'serie', role: 'menuitem' }}/>
      </> : null}
      {nMiniAc > 0 ? <div className="n-eg-mini-ac" data-eg-prixmini-ac={String(nMiniAc)}>
        <p className="n-eg-mini-ac-ligne">{tr('egm.mini.aConfirmer', { n: nMiniAc })}</p>
        <Pourquoi libelle={tr('egm.mini.pourquoi')} attrs={{ 'data-eg-prixmini-pourquoi': '' }}>{tr('egm.mini.aConfirmerPourquoi')}</Pourquoi>
      </div> : null}
    </div>);
  // (24 nov., vente-mail-annonce) Les annonces VENDUES d'après l'e-mail de vente, Vinted pas encore relu : hors d'« En ligne » et des
  // totaux, dites ici une fois (gris, jamais ambre) — « Vendue · par e-mail, en attente de Vinted » ; un toucher ouvre SA fiche.
  // (18 déc., ventes-email-annonces — Julien : « dans les vendus par e-mail, je ne vois pas cette vente, je n'y ai pas accès ») Le
  // groupe dit aussi les ventes vues par e-mail SANS annonce reliée (`ventesMailSeules`, la liste de Ventes : src/ventesEmailAnnonces.js),
  // sur « En ligne », « Toutes » et « Vendues » ; CHAQUE rangée se touche : SA fiche (N° ⇒ la fiche de l'article ; sinon la fiche de
  // la vente, par identité — n° de transaction, photo exacte). Avant, une annonce reliée sans N° ne s'ouvrait pas.
  const seulesM = Array.isArray(ventesMailSeules) ? ventesMailSeules : [];
  const lesMail = Array.isArray(parMail) ? parMail : [];
  const dateVente = (t) => { try { return Number.isFinite(t) ? new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }) : ''; } catch (_) { return ''; } };
  const ligneVenteMail = ({ tx, item, photo, titre, prix, cle }) => ({ contexte: 'vente', site: 'vinted', cle: tx || cle, tx: tx || '', item: item || '', photo: photo || '', titre: titre || '', prix: prix != null ? euros(prix) : '', sous: tr('vm.statut') });
  const ouvrirVenteMail = (x) => { const l = ligneVenteMail(x); const k = cleLigne(l); if (k) ouvrirLigne({ ...l, cle: k, nums: [] }); };
  // Ce que la fiche de la vente dit d'elle (posé DANS la fiche, place « contexte », seulement quand elle est ouverte depuis CETTE rangée) :
  // une phrase, la date et le compte, et UN bouton « Ouvrir sur Vinted » (la page de SA transaction, n° lu dans l'e-mail ; sans n° : aucun).
  const ficheVenteMail = (v) => { const k = cleLigne(ligneVenteMail({ tx: v.tx, photo: v.photo, titre: v.titre, prix: v.prix, cle: v.cle })); if (!k) return null;
    const url = /^\d{6,20}$/.test(String(v.tx || '')) ? 'https://www.vinted.fr/member/transactions/' + encodeURIComponent(v.tx) : '';
    return <DansFiche cle={k} place="contexte" seulementFiche>
      <div className="n-vea-fiche" data-vea-fiche={v.cle}>
        <p className="n-vea-fiche-phrase">{tr('vea.fichePhrase')}</p>
        <p className="n-vea-fiche-sous" data-vea-fiche-sous="">{[dateVente(v.t), v.pseudo].filter(Boolean).join(' · ')}</p>
        {url ? <Bouton variante="teinte" large onClick={() => { try { window.open(url, '_blank', 'noopener'); } catch (_) {} }} attrs={{ 'data-vea-ouvrir-vinted': v.tx }}>{tr('vea.ouvrirVinted')}</Bouton> : null}
      </div>
    </DansFiche>; };
  const nMail = lesMail.length + seulesM.length;
  const parMailHaut = nMail && ['enligne', 'toutes', 'vendue'].includes(filtre.etat) && !A ? <Groupe titre={tr('vm.statut')} attrs={{ 'data-vm-annonces': String(nMail), 'data-vem-seules': String(seulesM.length) }}>
    {lesMail.map((a) => { const an = (a.annonces || []).find((x) => x && x.site === 'vinted' && x.venteMail) || (a.annonces || [])[0] || {};
      return <Rangee key={a.cle} vignette={<Vignette src={a.photo || ''} alt="" taille={44} image={a.photo && Photo ? Photo(a.photo) : null}/>} titre={a.titre || tr('egalite.sansTitre')} lignes={2}
      plaque={a.numero ? <Plaque numero={a.numero}/> : null} sousTitre={[(a.annonces || []).map((x) => x.pseudo).filter(Boolean)[0] || '', an.venduLe ? dateVente(an.venduLe) : ''].filter(Boolean).join(' · ')} fin="chevron"
      onClick={onFiche && a.numero ? () => onFiche(a) : () => ouvrirVenteMail({ item: an.id, photo: a.photo, titre: a.titre, prix: a.prix, cle: a.cle })} attrs={{ 'data-vm-annonce': a.cle, 'data-vm-annonce-num': a.numero || '' }}/>; })}
    {seulesM.map((v) => <React.Fragment key={'vem:' + v.cle}>{ficheVenteMail(v)}<Rangee vignette={<Vignette src={v.photo || ''} alt="" taille={44} image={v.photo && Photo ? Photo(v.photo) : null}/>} titre={v.titre || tr('egalite.sansTitre')} lignes={2}
      plaque={v.numero ? <Plaque numero={v.numero}/> : null} valeur={v.prix != null ? euros(v.prix) : '—'}
      sousTitre={tr('vea.vueEmail')} fin="chevron"
      onClick={() => ouvrirVenteMail({ tx: v.tx, photo: v.photo, titre: v.titre, prix: v.prix, cle: v.cle })}
      attrs={{ 'data-vem-seule': v.cle, 'data-vem-seule-num': v.numero || '', 'data-vem-seule-tx': v.tx || '' }}/></React.Fragment>)}
  </Groupe> : null;
  const aReglerHaut = aRegler.length ? <Groupe titre={tr('egalite.aRegler')} repli={{ ouvert: reglerOuvert, onBascule: () => setReglerOuvert((o) => !o), n: aRegler.length }} attrs={{ 'data-eg-regler': String(aRegler.length) }}>
    {aRegler.map((r) => <Rangee key={r.cle} titre={r.titre} sousTitre={r.sousTitre || ''} valeur={r.valeur != null ? r.valeur : null} ton={r.doublon ? 'neutre' : 'ambre'} plaque={r.doublon ? <Plaque numero={r.doublon} doublon/> : null} fin={r.onClick ? 'chevron' : null} onClick={r.onClick || null} attrs={{ 'data-eg-regle': r.cle }}/>)}
  </Groupe> : null;
  const listeTableau = travail && Array.isArray(travail.articles) ? travail.articles : (travail ? travail.articles : undefined);
  const articleOuvertT = ouvert && Array.isArray(listeTableau) ? (listeTableau.find((x) => x.a.cle === ouvert) || {}).a || null : null;
  // (10 déc., correctif) ce crochet vit AVANT le retour anticipé du tableau à l’ordinateur : placé après (9 déc.), un écran
  // qui passait du téléphone à l’ordinateur rendait moins de crochets ⇒ React #300, « Cet écran a un souci » sur Annonces.
  // (9 déc., maquette 47) la sélection au téléphone est une page à elle : la tête de l'onglet (« Annonces », Filtres, « ⋯ »)
  // se retire tant qu'elle est ouverte (drapeau sur la racine, retiré à la sortie).
  const enSelV4 = !!(A && !ordinateur);
  React.useEffect(() => {
    if (!enSelV4) return undefined;
    const h = document.documentElement; h.setAttribute('data-vrm-v4sel', '');
    return () => h.removeAttribute('data-vrm-v4sel');
  }, [enSelV4]);
  // (17 déc., vendeur-neuf — revue du coordinateur) AUCUN compte relié sur aucun site (prouvé) : ni recherche, ni filtres, ni
  // « En ligne 0 · Brouillons 0 · Toutes 0 » — rien à chercher ni à trier. L'état vide simple des autres écrans : « Relie ton
  // premier compte », SA ligne, LE plein blanc (`sansCompte`). Après tous les crochets (l'ordre des crochets ne change pas).
  // Au téléphone : à l'ordinateur, le tableau (TableauTravail) a déjà SON état sans compte, avec « Relier » (`data-tt-relier`).
  if (sansCompte && !ordinateur) {
    return (
      <Page titre={tr('egalite.titre')} plein={plein} attrs={{ 'data-eg-ecran': '', 'data-ux-vide-ecran': 'annonces', 'data-vide-premier-site': '' }}>
        <VideAccompagne ecran="annonces" ligne={tr('pc.vide.annonces')} arrive={tr('va.a.annonces')}/>
      </Page>
    );
  }
  if (ordinateur && travail && !enPrio) {
    return (
      <>
        {/* (5 déc.) La rangée Plateformes · Comptes, tout en haut, collée au défilement (un seul contrôle des comptes). */}
        {barreSites ? <div className="n-fsc-colle" data-fsc-haut="">{barreSites}</div> : null}
        {/* (17 déc., annonces-filtres, revue) « Nouvel article » monte dans l'île du titre, à côté de la cloche : seul sur une
            2e ligne de la barre d'outils, il avait l'air cassé. Sans île (écran gardé caché, tablette), il reste dans la barre. */}
        {/* (31 déc., v19-onglets) « Créer une nouvelle annonce » est LE geste de l'écran, à côté du chiffre (AnnoncesTableau, `tetiere`). */}
        {/* (1er janv. 2027) rien d'affiché ET un site pas lu : « VRM n'a pas pu lire », jamais « Aucune annonce » (la règle du téléphone, 20 nov.) */}
        <AnnoncesTableau aRelire={comptes && comptes[filtre.site] && !comptes[filtre.site].enligne ? comptes[filtre.site].aconfirmer : 0} site={travail.site || 'tous'} Logo={Logo} dortDe={dortDe} plusVueDe={plusVueDe} Photo={Photo} liaison={liaison} articles={Array.isArray(listeTableau) && !listeTableau.length && manque && !recherche ? null : listeTableau} filtres={travail.filtres || []} compte={travail.compte === null ? null : (travail.compte || '')} majLe={travail.majLe} vendues={travail.vendues} onRafraichir={travail.onRafraichir} rafraichit={!!travail.rafraichit}
          actions={actionsTableau} actionsPlus={miniTableau} grouperActions={grouperTableau} onAction={onAction} onOuvrir={(a) => { if (onFiche && a.numero) onFiche(a); else setOuvert(a.cle); }} saisir={saisir} onNumero={onNumero} onPrix={onPrix} onRelier={onRelier} onRelierAchat={onRelierAchat} onFiche={onFiche}
          onPublier={onPublier || null} onEcranSite={onEcranSite} ecransRelies={ecransRelies}
          haut={<>{/* (21 déc., niveau Revolut — Julien : « écrit de manière bizarre ») plus la ligne des comptes : l'heure de lecture est dans « Comptes » */}{parMailHaut}{aReglerHaut}{aReglerV2 && !A ? aReglerV2 : null}{enAttente && !A ? enAttente : null}{dorment && dorment.entree && !A ? dorment.entree : null}</>} pied={jamaisLu ? '' : [manque, piedJamais].filter(Boolean).join(' · ')} pasSu={jamaisLu ? jamaisLu.phrase : manque ? tr('egalite.pasSu.court') : ''} actionPasSu={jamaisLu ? jamaisLu.action : null} onAutomatisations={travail.onAutomatisations || null} euros={euros} depuisTexte={depuisTexte} nomSite={nomSite} Icon={Icon} sites={sites}
          recherche={onRecherche ? recherche : undefined} onRecherche={onRecherche || null} triVue={triTableau} onTriVue={onTriTableau}
          statutsVue={travail.statuts} onStatutsVue={travail.onStatuts || null}
          filtrer={facettes ? { n: nFiltres, onOuvrir: () => setFiltresOrdi(true), actifs: nFacettes ? <BarreActifs facettes={facettes} attrs={{ 'data-af-barre-ordi': '' }}/> : null } : null}/>
        {/* (17 déc., annonces-filtres) À l'ordinateur, la MÊME feuille « Filtrer » (une carte centrée), chargée à son ouverture. Le pied
            ne redit pas de nombre : le tableau dit déjà « N annonces » (une rangée par compte), un second nombre le contredirait. */}
        {facettes && filtresOrdi ? <Feuille ouverte onFermer={() => setFiltresOrdi(false)} titre={tr('v4a.filtrer')} className="n-af-feuille-ordi" attrs={{ 'data-af-feuille-ordi': '' }}
          pied={<div className="n-af-pied" data-af-pied-ordi="">
            {/* (21 déc., niveau Revolut) « Effacer » (texte) à côté de LA seule action pleine ; il ne se montre que s'il y a quelque chose à effacer. */}
            {nFiltres ? <Bouton variante="texte" onClick={() => { if (sc) { sc.onSites([]); sc.onComptes([]); } facettes.onChoix({}); }} attrs={{ 'data-af-effacer-ordi': '' }}>{tr('v4a.effacer')}</Bouton> : null}
            <Bouton variante="plein" large onClick={() => setFiltresOrdi(false)} attrs={{ 'data-af-voir-ordi': '' }}>{tr('v4a.voirAttente')}</Bouton></div>}>
          <React.Suspense fallback={<div className="n-af-attente" aria-busy="true"/>}><SectionsFiltres choix={facettes.choix} onChoix={facettes.onChoix} options={facettes.options}
            sites={facettes.sites} choixSites={sc ? sc.choixSites || [] : []} onSites={sc ? sc.onSites : () => {}} comptes={facettes.comptes} choixComptes={sc ? sc.choixComptes || [] : []} onComptes={sc ? sc.onComptes : () => {}} relie={relie} siteFixe={siteFixe}/></React.Suspense>
        </Feuille> : null}
        <FeuilleFait cible={saisie} euros={euros} onFait={onFait} onFermer={(ok) => { const s = saisie; setSaisie(null); if (ok && s) setDit({ id: Date.now(), message: tr('egalite.enregistre', { quoi: tr('egalite.col.' + (s.champ === 'min' ? 'prixMini' : 'achat')) }) }); }}/>
        <FicheArticle liaison={liaison} a={articleOuvertT} ouverte={!!articleOuvertT} cote onRetour={() => setOuvert('')} euros={euros} depuisTexte={depuisTexte} nomSite={nomSite} onSaisir={saisir}
          onNumero={onNumero} onPlace={onPlace} onPrix={onPrix} onRelier={onRelier} onFiche={onFiche} Icon={Icon}/>
        {dit ? <Toast key={dit.id} message={dit.message} onFin={() => setDit(null)}/> : null}
      </>
    );
  }

  // ── le téléphone (21 nov., « Dressing » + « Articles ») ───────────────────────────────────────────────────────
  // En haut, UNE barre : la recherche, la bascule grille ⇄ liste, « ⋯ » (Actions). Dessous, les segments, puis UNE ligne
  // discrète « Mis à jour il y a 18 min · ⟳ ». Puis la liste, divisée par compte : un intertitre (logo · pseudo · N), au plus une
  // ligne ambre par geste à faire, puis les cartes (grille) ou les rangées (liste). Rien d'autre n'est empilé.
  const vueG = vueTel === 'grille';
  const lesGestes = (a) => {
    if (!a) return [];
    const enGeste = (x) => { const j0 = x.juger ? x.juger([a]) : { ok: true }; return { cle: 'action:' + x.cle, libelle: x.libelle, icone: x.icone, porte: j0 && !j0.ok && j0.porte ? j0 : null,
      onClick: () => { const j = x.juger ? x.juger([a]) : { ok: true }; if (j && j.ok) onAction(x.cle, [a]); else setDit({ id: Date.now(), message: (j && j.raison) || tr('egalite.selection.aucune') }); } }; };
    // (1er déc., ebay-parite) Terminée sur eBay, sans vente : « Remettre en vente » seulement (s'il est permis), rien d'autre.
    if (seulementBloque(a)) return ebayTermineeSeule(a) ? actions.filter((x) => x.cle === 'remettreEbay' && (!x.pour || x.pour(a))).map(enGeste) : [];
    const l = lienDe(a);
    // (1er déc., agir-connecte-partout) Un geste que la porte refuse pour le compte de CET article (`juger` rend `porte: true`) est
    // ÉTEINT d'avance, la ligne courte dessous — avant, il restait allumé et ne disait la raison qu'au toucher.
    const out = actions.filter((x) => x.cle !== 'relierSurs' && (!x.pour || x.pour(a))).map(enGeste);
    // (23 nov.) « Relier un achat » : EN TÊTE quand l'article n'a pas d'achat relié ; sinon « Achat relié » (sa fiche : Délier, Reçu).
    const brG = brouillonDe && onRetirerBrouillon && a.etat === 'brouillon' ? brouillonDe(a) : null;
    if (brG && brG.ancien) out.push({ cle: 'retirerBrouillon', libelle: tr('va.br.retirer'), icone: 'x', onClick: () => { onRetirerBrouillon(brG.id); setDit({ id: Date.now(), message: tr('va.br.retire') }); } });
    if (onRelierAchat) { const g = { cle: 'relierAchat', libelle: a.achat == null ? tr('ventes.relierAchat2') : tr('ru.ann.achatRelie'), icone: 'link', onClick: () => onRelierAchat(a) }; if (a.achat == null) out.unshift(g); else out.push(g); }
    out.push({ cle: 'mini', libelle: tr('egalite.saisie.min'), icone: 'target', onClick: () => saisir(a, 'min') });
    out.push({ cle: 'achat', libelle: tr('egalite.saisie.buyPrice'), icone: 'euro', onClick: () => saisir(a, 'buyPrice') });
    // (24 nov.) « Copier le lien » : l'adresse LUE de l'annonce (jamais fabriquée) ; sans adresse, pas de geste.
    const url = (a.annonces.find((x) => x && x.url && /^https:\/\//.test(x.url)) || {}).url;
    if (url) out.push({ cle: 'lien', libelle: tr('inv.copier'), icone: 'copy', onClick: () => { const dire = (ok) => setDit({ id: Date.now(), message: tr(ok ? 'inv.lienCopie' : 'inv.lienPasCopie') });
      try { navigator.clipboard.writeText(url).then(() => dire(true), () => dire(false)); } catch (_) { dire(false); } } });
    // (le balayage d'avant : « Relier N° » · « Autre… » · « Que sur ce site ») — les mêmes gestes, dans la feuille.
    if (l && l.etat === 'aRelier' && liaison) {
      if (l.prop) out.push({ cle: 'relier', libelle: tr('liaL.relierN', { numero: l.prop.numero }), icone: 'relier', ambre: true, onClick: () => liaison.relier(l) });
      out.push({ cle: 'autre', libelle: tr('liaL.autre'), icone: 'search', onClick: () => liaison.autre(l) });
      if (!l.prop) out.push({ cle: 'propre', libelle: tr('liaL.propreCourt'), icone: 'check', onClick: () => liaison.propre(l) });
    }
    else if (a.aRelier && onRelier) out.push({ cle: 'relier', libelle: tr('egalite.relier.titre'), icone: 'relier', ambre: true, onClick: () => onRelier(a) });
    return out;
  };
  const articleGestes = gestesDe ? liste.find((x) => x.cle === gestesDe) || null : null;
  const gestesOuverts = articleGestes ? lesGestes(articleGestes) : [];
  const carte = (a, cleCompte, rv = null, etatDit = null) => (
    <CarteAnnonce key={a.cle + '|' + cleCompte} a={a} revele={rv} groupe etatDit={etatDit} onOuvrir={ouvrir} onGestes={(x) => setGestesDe(x.cle)} euros={euros} depuisTexte={depuisTexte} nomSite={nomSite} Icon={Icon}
      Photo={Photo} dort={dortDe && !A ? dortDe(a) : null} plusVue={plusVueDe && !A ? plusVueDe(a) : null}
      selection={A ? { cochee: sel.has(a.cle), cochable: cochable(a), raison: A.raisonLigne && !cochable(a) ? A.raisonLigne(a) : '', onBascule: () => basculer(a) } : null}
      attrs={{ 'data-eg-article': a.cle, 'data-eg-sites': a.sites.join(','), 'data-eg-numero': a.numero || '', 'data-eg-coche': A ? (sel.has(a.cle) ? '1' : '0') : undefined, 'data-eg-compte': cleCompte }}/>
  );
  // La liste « Articles » au téléphone (21 nov., 2e passe) : `RangeeArticle`, forme A ou B (`formeRangee`), pleine largeur, filets fins.
  // Glisser la rangée : « Baisser le prix » et « Republier » (les actions EXISTANTES de l'écran, jugées sur cet article).
  const rapidesDe = (a) => {
    if (A || seulementBloque(a)) return null;
    const out = [];
    for (const cle of ['baisser', 'recreer']) {
      const x = actions.find((y) => y.cle === cle); if (!x || (x.pour && !x.pour(a))) continue;
      const j0 = x.juger ? x.juger([a]) : { ok: true };
      out.push({ cle, libelle: cle === 'baisser' ? tr('inv.rapide.baisser') : tr('inv.rapide.republier'), icone: x.icone || (cle === 'baisser' ? 'tag' : 'sync'), porte: j0 && !j0.ok && j0.porte ? j0 : null,
        onClick: () => { const j = x.juger ? x.juger([a]) : { ok: true }; if (j && j.ok) onAction(x.cle, [a]); else setDit({ id: Date.now(), message: (j && j.raison) || tr('egalite.selection.aucune') }); } });
    }
    // (22 déc., finitions-22dec — « glisser une ligne pour ouvrir sur le site ») L'annonce EN LIGNE sur UN seul site : « Sur Vinted »
    // ouvre SA page (lien bâti sur son identifiant, jamais sur un titre). Rien n'est écrit : sans risque. Deux sites ⇒ rien (lequel ?).
    const enLigne = (a.annonces || []).filter((y) => y && y.etat === 'enligne' && y.site !== 'vestiaire' && lienAnnonce(y.id, y.site));   // Vestiaire : pas de page d'annonce par identifiant
    if (out.length < 2 && enLigne.length === 1) {
      const y = enLigne[0], url = lienAnnonce(y.id, y.site);
      out.push({ cle: 'site', libelle: tr('bal.surSite', { site: nomSite(y.site) }), icone: 'link', onClick: () => { try { window.open(url, '_blank', 'noopener'); } catch (_) {} } });
    }
    return out.length ? out : null;
  };
  const rangeeTel = (a, cleCompte, rv = null, etatDit = null, v4 = false) => (
    <RangeeArticle sitesMeles={sitesMeles} comptes={v4 ? comptesDe1(a) : null} siteFixe={siteFixe && espRelie ? espRelie.site : ''} brouillon={v4 && brouillonDe && a.etat === 'brouillon' ? brouillonDe(a) : null} sitesVendeur={sc && !A && formeCarteTel() ? (sc.sites || []).map((o) => o.cle).filter((k) => k && k !== 'tous') : null} key={a.cle + '|' + cleCompte} a={a} v4={v4} forme={formeRangee} groupe etatDit={etatDit} revele={rv} rapides={rapidesDe(a)} plusAuGlisse onOuvrir={ouvrir} onNumero={!A && onNumero ? onNumero : null} onGestes={(x) => setGestesDe(x.cle)} euros={euros} depuisTexte={depuisTexte}
      nomSite={nomSite} Icon={Icon} Photo={Photo} plusVue={plusVueDe && !A ? plusVueDe(a) : null} selection={A ? { cochee: sel.has(a.cle), cochable: cochable(a), raison: A.raisonLigne && !cochable(a) ? A.raisonLigne(a) : '', onBascule: () => basculer(a) } : null}
      attrs={{ 'data-eg-article': a.cle, 'data-eg-sites': a.sites.join(','), 'data-eg-numero': a.numero || '', 'data-eg-coche': A ? (sel.has(a.cle) ? '1' : '0') : undefined, 'data-eg-compte': cleCompte }}/>
  );
  // (25 nov., régressions — capture iPhone de Julien : « Pas revue récemment » écrit sur CHAQUE rangée) Une même phrase sur
  // chaque ligne est UNE phrase, dans l'en-tête du groupe (CLAUDE.md §7) : dès que deux rangées d'un compte portent le même
  // état « à confirmer », l'en-tête le dit une fois (avec leur nombre quand ce ne sont pas toutes) ; chaque rangée concernée ne
  // garde qu'un point discret (son nom au lecteur d'écran). Aucune règle ne change : c'est l'état de `bandeauDe`.
  const etatGroupe = (g) => {
    const k = g.articles.filter((a) => bandeauDe(a) === 'aconfirmer').length;
    return k >= 2 ? { cle: 'aconfirmer', n: k, tous: k === g.articles.length } : null;
  };
  const enTeteCompte = (g, n, premier = false) => {
    const titre = g.cle === 'sans' ? tr('egalite.groupe.sansCompte') : (g.pseudo || ('#' + g.compte));
    const eg = etatGroupe(g);
    const ouvertG = !replis.has(g.cle);
    const bloque = g.articles.length > 0 && g.articles.every((x) => x.annonces.some((y) => y.etat === 'bloque' && (y.site + ':' + y.compte) === g.cle));
    const trace = bloque ? g.articles.map(traceDe).filter((t) => t && t.le != null).sort((x, y) => y.le - x.le)[0] || null : null;
    return (
      <div className="n-ad-tete-compte" data-ad-bloque={bloque ? '1' : undefined}>
        <button type="button" className="n-ad-compte" data-n-famille="rangee" aria-expanded={ouvertG ? 'true' : 'false'} onClick={() => basculerRepli(g.cle)} data-ad-repli={g.cle}>
          {Logo && g.site ? <span className="n-eg-compte-logo" aria-hidden="true">{Logo(g.site)}</span> : null}
          {g.cle !== 'sans' ? <AvatarCompte pseudo={titre} cle={g.cle} petit/> : null}
          <span className="n-ad-compte-nom">{titre}<span className="n-ad-compte-n"> · {nombreI18n(n)}</span></span>
          {g.site ? <span className="n-eg-sr"> · {nomSite(g.site)} · {tr('egalite.groupe.n', { n })}</span> : null}
          {bloque ? <span className="n-ad-etiquette" data-ad-bandeau="bloque">{tr('tableau.etat.bloque')}</span> : null}
          {/* (24 nov.) « Lecture seule » : l'extension n'a ce compte dans aucun onglet — ses annonces restent visibles, ses gestes éteints. */}
          {/* (7 déc., telephone-moins-texte) le cadenas seul, comme dans Messages : « Lecture seule » répété sur chaque compte faisait
              du bruit ; le nom et la raison restent au lecteur d'écran et au survol. */}
          {['vinted', 'leboncoin', 'vestiaire'].includes(g.site) && g.compte ? <BadgeLectureSeule forme="icone" site={g.site} compte={g.compte}/> : null}
          {!bloque && eg ? <span className="n-ad-etiquette" data-ad-bandeau={eg.cle} data-ad-etat-groupe={String(eg.n)}>{tr('tableau.etat.' + eg.cle) + (eg.tous ? '' : ' · ' + eg.n)}</span> : null}
          <span className="n-ad-chevron" data-ouvert={ouvertG ? '1' : '0'} aria-hidden="true"><Glyphe nom="chevron" taille={16}/></span>
        </button>
        {/* (8 déc., onglets v3) Au téléphone, l'en-tête du PREMIER compte porte le tri (« Récentes ⌄ ») et le rond « filtre » :
            la rangée des puces d'avant n'existe plus, « Sans N° » et « À confirmer » sont dans ce filtre et sous la liste. */}
        {premier && !ordinateur && !A ? <div className="n-v3-entete-action n-ad-tete-v3">
          <Pilule menu icone={<IconeV3 nom="tri"/>} onClick={() => setMenuTri(true)} attrs={{ 'data-ad-tri': tri, 'aria-haspopup': 'dialog' }}>{tr('inv.tri.' + tri)}</Pilule>
          <Pilule rond libelle={tr('vn.filtrer')} icone={<IconeV3 nom="filtre"/>} presse={!!puce} onClick={() => setMenuFiltre(true)} attrs={{ 'data-ad-filtre-v3': puce || '', 'aria-haspopup': 'dialog' }}/>
        </div> : null}
        {/* (1er déc., fiabilité — « une annonce Vestiaire sans compte ») Jamais en silence : UNE phrase dit pourquoi et le geste. */}
        {g.cle === 'sans' && ouvertG ? <p className="n-ad-phrase" data-ad-phrase-sans-compte="">{tr('egalite.groupe.sansCompteRaison')}</p> : null}
        {bloque && ouvertG ? <p className="n-ad-phrase" data-ad-phrase-bloque="">{trace ? tr('egalite.d.bloque.phraseDate', { d: texteTrace(trace) }) : tr('egalite.d.bloque.phrase')}</p> : null}
      </div>
    );
  };
  // (21 nov., audit-design §11 + captures de Julien) « 22 prix d'achat à compléter » n'est plus en tête de CHAQUE compte : UNE rangée
  // « À régler » sous les segments, pour tout l'écran (point ambre). Un seul sujet ⇒ elle mène droit au geste ; deux ⇒ une feuille.
  const aRelTous = !A && (onRelier || liaison) ? liste.filter((x) => x.aRelier || (lienDe(x) && lienDe(x).etat === 'aRelier')) : [];
  const sansAchatListe = !A && onCompleter ? liste.filter((x) => x.numero && x.achat == null && !seulementBloque(x)).length : 0;
  // (29 déc., coutures — « un chiffre qui résume une liste = cette liste ») « Prix d'achat N » ouvre l'atelier Compléter sur le prix
  // d'achat : N est le nombre de SA file (règle `compteurs`, src/completer/regles.js, propriétaire), comme « Prix mini » (8 déc.).
  // L'entrée garde sa place quand cette liste a des articles sans achat ; file pas sue ⇒ « — », jamais un autre nombre.
  const nAchatCpl = cplCompteurs && Number.isFinite(cplCompteurs.achat) ? cplCompteurs.achat : null;
  const sansAchatTous = !A && onCompleter && (nAchatCpl > 0 || (nAchatCpl == null && sansAchatListe > 0)) ? (nAchatCpl > 0 ? nAchatCpl : -1) : 0;   // -1 : à régler, nombre pas su
  const sujets = [];
  if (aRelTous.length) sujets.push({ cle: 'relier', n: aRelTous.length, libelle: tr('egalite.groupe.aRelier', { n: aRelTous.length }),
    go: () => { const l0 = lienDe(aRelTous[0]); if (l0 && liaison) liaison.autre(l0); else if (onRelier) onRelier(aRelTous[0]); } });
  if (sansAchatTous > 0) sujets.push({ cle: 'achat', n: sansAchatTous, libelle: tr('egalite.groupe.achats', { n: sansAchatTous }), go: () => onCompleter('achat') });
  // (21 nov., 2e passe) « À régler » et « Mis à jour » sur UNE ligne fine : « Mis à jour il y a 18 min · ● 24 à régler › · ⟳ ».
  const nRegler = sujets.reduce((t, x) => t + x.n, 0);
  const nSansNum = liste.filter((a) => !a.numero).length, nAConf = liste.filter((a) => a.annonces.some((x) => x.etat === 'aconfirmer')).length;
  const aReglerTel = sujets.length ? (
    <button type="button" data-n-famille="lien" className="n-ad-afaire n-ad-aregler" data-ad-aregler={String(nRegler)} aria-label={tr('egalite.d.aReglerN', { n: nRegler }) + ' · ' + sujets.map((x) => x.libelle).join(' · ')}
      onClick={() => (sujets.length === 1 ? sujets[0].go() : setReglerTel(true))}>
      <span className="n-ad-point" aria-hidden="true"/><span className="n-ad-afaire-texte">{tr('egalite.d.aReglerN', { n: nRegler })}</span><Glyphe nom="chevron" taille={14}/>
    </button>) : null;
  const barreHaut = (
    <div className="n-eg-recherche">
      <ChampRecherche valeur={recherche} onChange={onRecherche} placeholder={tr('egalite.chercher')} libelle={tr('egalite.chercherNom')}/>
      {/* (8 déc., cases-fixes) Le bouton « … » est là dès la lecture (éteint) : le champ ne rétrécit plus de 52 px à l'arrivée des annonces. */}
      {ordinateur && (actions.length || onPublier || (onEcranSite && ecransMenu.length)) && !A ? (articles !== undefined
        ? <BoutonIcone libelle={tr('egalite.actions')} icone={<Glyphe nom="more" taille={22}/>} onClick={() => setMenuActions(true)} attrs={{ 'data-eg-actions': '' }}/>
        : <BoutonIcone libelle={tr('egalite.actions')} icone={<Glyphe nom="more" taille={22}/>} indisponible raison={tr('inv.chargement')} attrs={{ 'data-eg-actions-attente': '' }}/>) : null}
    </div>
  );
  // (24 nov., lot visuel-annonces) Le squelette a la FORME finale : l'intertitre d'un compte, puis la grille aux mêmes cases.
  const attenteGrille = <div data-ad-attente="" role="group" aria-busy="true" aria-label={tr('inv.chargement')}><section className="n-ad-section"><div className="n-ad-tete-compte n-inv-tete-os" aria-hidden="true"><span className="n-os"/></div>
    <GrilleInventaire items={undefined} attente={6} corps={96}/></section></div>;
  // ── (9 déc., MAQUETTE v4 VALIDÉE — 02 Annonces, 03 Filtres, 04 « ⋯ », 24 Compte) LE TÉLÉPHONE ─────────────────────────────────
  // De haut en bas : le titre et DEUX ronds (Filtres, « ⋯ » : src/App.jsx `TeteNative`) ; le champ « N°, modèle, taille » ; les
  // pilules En ligne · Brouillons · Toutes (case du nombre réservée) ; l'en-tête gris du tri ; UNE liste. Rien n'est perdu :
  // le site, le compte, l'état, le tri, l'ancienneté et « Photo en double » sont dans Filtres (03) ; les gestes (Republier, Publier
  // ailleurs, Modifier en masse, Préparer des photos, Sélectionner ⇒ toutes les actions d'hier) et ce qui est à régler (prix
  // d'achat, retirées, N° à écrire, à relier, prix mini, sans N°, à confirmer, baisses, écrans de site) dans « ⋯ » (04), avec
  // l'affichage, la relecture et le Menu. « En attente de publication » vit sous « Brouillons ».
  // (12 déc., lot annonces) « Brouillons » vide : « Rien à publier. » sans geste laissait le vendeur devant un mur. Le geste
  // qui remplit cette liste est là, sous le même nom que partout (« Nouvel article ») ; l'état vide d'un compte à relier garde le sien.
  // (22 déc., guides « la première fois ») Un écran vide dit quoi faire : « En ligne » / « Toutes » vides ⇒ « Publier un article » (le « + »).
  const videGeste = videAction || (filtre.etat === 'apublier' && onPublier && !A
    ? <Bouton variante="teinte" onClick={onPublier} attrs={{ 'data-eg-vide-nouveau': '', 'data-vide-geste': 'publier' }}>{tr('egalite.publier')}</Bouton>
    : !A && (filtre.etat === 'enligne' || filtre.etat === 'toutes')
      ? <Bouton variante="teinte" onClick={onPublier || ouvrirNouveau} attrs={{ 'data-eg-vide-nouveau': '', 'data-vide-geste': 'publier' }}>{tr('gpf.vide.publier')}</Bouton> : null);
  const PILULES_V4 = ['enligne', 'apublier', 'toutes'];
  // (14 déc., capture iPhone de Julien : « Brouillons » démesuré, sans nombre ; « Toutes » sans nombre) Chaque pilule porte SON
  // nombre — celui de la liste qu'elle ouvre (`compterArticles`, « toutes » compris). Il n'est SU que sur une liste lue : non vide,
  // ou vide depuis 4 s (`zeroSur` — une liste vide au premier rendu n'est pas encore « lu vide », la vraie arrive 80 ms après) ;
  // avant, aucun nombre (jamais un « 0 » faux). La case du nombre fait 2 chiffres (« 71 », « 0 » + un demi-blanc), plus si le
  // nombre est plus long ; PENDANT la lecture elle tient le nombre de chiffres vu la dernière fois sur cet appareil
  // (`vrm_annonces_pilules_ch`, une commodité d'affichage) : le nombre qui arrive ne pousse rien, et plus de case de 3 chiffres vide
  // qui élargissait « Brouillons ».
  const listeSue = Array.isArray(articles) && (articles.length > 0 || zeroSur);
  const nCompte = (e) => (listeSue && comptes && comptes[filtre.site] && Number.isFinite(comptes[filtre.site][e]) ? comptes[filtre.site][e] : undefined);
  const segN = (e) => { const k = nCompte(e); return k != null ? String(k) : undefined; };
  // (pas de hook ici : l'ordinateur sort plus haut — l'ordre des hooks ne doit pas dépendre de la largeur)
  let vusTxt = null; try { vusTxt = localStorage.getItem('vrm_annonces_pilules_ch'); } catch (_) {}
  const chiffresVus = (() => { try { const o = JSON.parse(vusTxt || 'null'); return o && typeof o === 'object' ? o : {}; } catch (_) { return {}; } })();
  if (listeSue && PILULES_V4.every((e) => nCompte(e) != null)) {
    const o = {}; for (const e of PILULES_V4) o[e] = String(nombreI18n(nCompte(e))).replace(/\D/g, '').length;
    // (26 déc., chargement à sa place) la rangée « Avec favoris · Sans favoris » et la largeur de ses nombres (0 : pastille absente)
    if (!A) { const nf = (t) => { const k = liste.filter(t).length; return k ? String(nombreI18n(k)).replace(/\D/g, '').length : 0; }; o.af = nf((a) => Number.isFinite(a.favoris) && a.favoris > 0); o.sf = nf((a) => a.favoris === 0); o.vf = nCompte('verification') ? 1 : 0; }
    const j = JSON.stringify(o); if (j !== vusTxt) { try { localStorage.setItem('vrm_annonces_pilules_ch', j); } catch (_) {} }
  }
  const pilV4 = (e, libelle) => { const k = nCompte(e); const ch = Math.max(2, Math.min(5, Number(chiffresVus[e]) || (e === 'apublier' ? 2 : 3)));   // (27 déc.) jamais vu : trois chiffres, comme la forme d'attente (« En ligne 214 » poussait ses voisines)
    // (28 déc., v18-visuel2 — Julien : « les boutons ne sont pas fixes ») LA CASE DU NOMBRE A UNE LARGEUR FIXE, lu ou non : au moins quatre chiffres
    // pour En ligne et Toutes (« 1 025 », séparateur compris), deux pour Brouillons, plus si cet appareil en a vu plus. « En ligne » gagnait 4 px et
    // « Brouillons » en perdait 8 quand les nombres arrivaient ; un nombre plus court se pose dans sa case, la pilule ne change plus.
    const mini = Math.max(ch, e === 'apublier' ? 2 : 4);
    return { cle: e, libelle, n: e === 'enligne' && k === 0 && nARelire ? '—' : k != null ? nombreI18n(k) : undefined, place: k == null, attrs: { 'data-eg-segment': e, 'data-eg-segment-n': segN(e), style: { '--n-seg-ch': ch, '--n-seg-min': mini, '--n-seg-sep': mini >= 4 ? '.2em' : '0px' } } }; };
  const optionsV4 = [
    pilV4('enligne', tr('egalite.etat.enligne')),
    pilV4('apublier', tr('v4a.brouillons')),
    pilV4('toutes', tr('v4a.toutes')),
    // L'état choisi dans Filtres qui n'est pas une des trois : SA pilule, posée seulement quand on l'a choisi.
    ...(PILULES_V4.includes(filtre.etat) || ['dorment', 'arepublier', 'masquees', 'verification'].includes(filtre.etat) ? [] : [{ cle: filtre.etat, libelle: filtre.etat === 'photodouble' ? tr('v4a.photoDouble') : tr('egalite.etat.' + filtre.etat), attrs: (() => { const o = optionsEtat.find((x) => x.cle === filtre.etat);
      // (23 déc., train ext 16 — banc republier-priorite) La pilule de l'état choisi portait seulement son nom : le nombre (« À republier »
      // · 10, celui de la publication) n'allait plus au lecteur d'écran ni dans `data-eg-segment-n` depuis la v4. Repris d'`optionsEtat`.
      return o ? { 'data-eg-segment': filtre.etat, 'data-eg-segment-n': o.attrs['data-eg-segment-n'], 'aria-label': o.attrs['aria-label'] } : { 'data-eg-segment': filtre.etat }; })() }]),
  ];
  // (19 déc., onglets-sites — audit de design §1.6) Au téléphone, UNE ligne : la puce des sites (« Tous ⌄ » ouvre leur feuille) en tête
  // des statuts ; la rangée des sites au-dessus disparaît (src/natif/FiltrePlateformes.jsx `fusion`).
  // (27 déc., capture de Julien : « Vinted ⌄ » poussait « Toutes » hors de l'écran) Dans l'ESPACE d'un site, la puce du site ne dit rien de plus :
  // elle se tait (CLAUDE.md §3, 24 déc.) ; ses comptes et les autres sites restent dans « Filtrer ».
  const dansEspace = !!(lireEspacePage().espace && lireEspacePage().espace.site) || (!ordinateur && espaceAttenduPage());
  const fusionSites = !ordinateur && !A && barreSites && !dansEspace && (!formeStatuts() || formeStatuts() === 'b') ? React.cloneElement(barreSites, { fusion: true }) : null;
  const teteV4 = A ? tete : <div ref={refPilules} className="n-eg-tete n-v3-pilules n-v3-defile" data-eg-tete="" data-eg-tete-v3="" data-attente-tot="" data-ad-v4-pilules="" data-ad-pilules-deborde={pilulesDeborde || undefined}>
    {/* (19 déc.) B = les pilules d'Annonces telles quelles (déjà UNE ligne, chaque statut avec son nombre, la case du nombre
        tenue pendant la lecture : bancs annonces-finition P1/P2) ; A et C restent essayables ici. */}
    {formeStatuts() && formeStatuts() !== 'b' ? <StatutsChoix libelle={tr('egalite.etat.libelle')} valeur={filtre.etat} onChange={(e) => onFiltre({ ...filtre, etat: e })} options={optionsV4}/>
      : <>{fusionSites}<Segmente forme="pilules" libelle={tr('egalite.etat.libelle')} valeur={filtre.etat} onChange={(e) => onFiltre({ ...filtre, etat: e })} options={optionsV4}/></>}
  </div>;
  // Filtres (03).
  const sitesV4 = sc ? (sc.sites || []).map((o) => ({ cle: o.cle, libelle: nomSite(o.cle) })) : [];
  const siteV4 = sc && Array.isArray(sc.choixSites) && sc.choixSites.length === 1 ? sc.choixSites[0] : 'tous';
  const compteV4 = sc && Array.isArray(sc.choixComptes) && sc.choixComptes.length === 1 ? sc.choixComptes[0] : '';
  const compteV4Nom = compteV4 && sc ? ((sc.comptes || []).find((c) => c.cle === compteV4) || {}).libelle || '' : '';
  const nRetireesV = comptes && comptes.vinted && comptes.vinted.retirees > 0 ? comptes.vinted.retirees : 0;
  // (27 déc.) « En ligne » ne compte plus les masquées (84, comme Aujourd'hui) : elles ont leur choix, avec leur nombre.
  const nMasqueesV = comptes ? Number((comptes[siteV4] || comptes.tous || {}).masquees) || 0 : 0;
  const nVerifV = comptes ? Number((comptes[siteV4] || comptes.tous || {}).verification) || 0 : 0;
  const ETATS_V4 = ['enligne', 'apublier', 'toutes', ...(nVerifV || filtre.etat === 'verification' ? ['verification'] : []), ...(nMasqueesV || filtre.etat === 'masquees' ? ['masquees'] : []), ...(nBloque || filtre.etat === 'bloque' ? ['bloque'] : []), ...(nRetireesV || filtre.etat === 'retirees' ? ['retirees'] : [])];
  const etatsV4 = ETATS_V4.map((e) => ({ cle: e, n: nCompte(e), libelle: e === 'apublier' ? tr('v4a.brouillons') : e === 'toutes' ? tr('v4a.toutes') : tr('egalite.etat.' + e) }));
  const etatV4 = ['dorment', 'arepublier', 'photodouble'].includes(filtre.etat) ? 'enligne' : filtre.etat;
  const ancienneteV4 = filtre.etat === 'dorment' ? 'dorment' : filtre.etat === 'arepublier' ? 'arepublier' : 'toutes';
  const anciennetesV4 = [{ cle: 'toutes', libelle: tr('v4a.toutes') }, { cle: 'dorment', n: nCompte('dorment'), libelle: tr('va.dorment', { n: seuilDort }) }, ...(priorite ? [{ cle: 'arepublier', n: Number.isFinite(priorite.n) ? priorite.n : null, libelle: tr('va.aRepublier') }] : [])];
  const trisV4 = TRIS_TEL.map((t) => ({ cle: t, libelle: tr('v4a.tri.' + t) }));
  // (23 déc., offres-v3) « Avec favoris 12 · Sans favoris 30 » : les nombres de la liste affichée (avant cette pastille), favoris LUS.
  const nAvecFav = Array.isArray(articles) ? liste.filter((a) => Number.isFinite(a.favoris) && a.favoris > 0).length : 0;
  const nSansFav = Array.isArray(articles) ? liste.filter((a) => a.favoris === 0).length : 0;
  // (26 déc., chargement à sa place) Pendant la lecture, la rangée est DÉJÀ là (ses noms, la case de leur nombre vide, inertes) : elle
  // arrivait avec la liste et poussait « Plus récentes » de 44 px. Absente la dernière fois ⇒ pas réservée.
  const pastillesFav = A ? null : articles === undefined ? [['avecfav', 'v4a.f.avecFav', chiffresVus.af === undefined ? 3 : chiffresVus.af], ['sansfav', 'v4a.f.sansFav', chiffresVus.sf === undefined ? 2 : chiffresVus.sf]].filter((x) => x[2] > 0).map(([cle, lib, ch]) => ({ cle, lib: tr(lib), ch: Math.min(5, ch), attente: true })) : !Array.isArray(articles) ? null : [
    nAvecFav || puce === 'avecfav' ? { cle: 'avecfav', lib: tr('v4a.f.avecFav'), n: nAvecFav, presse: puce === 'avecfav', onClick: () => setPuce((p) => (p === 'avecfav' ? '' : 'avecfav')) } : null,
    nSansFav || puce === 'sansfav' ? { cle: 'sansfav', lib: tr('v4a.f.sansFav'), n: nSansFav, presse: puce === 'sansfav', onClick: () => setPuce((p) => (p === 'sansfav' ? '' : 'sansfav')) } : null,
  ].filter(Boolean);
  const effacerV4 = () => { if (sc) { sc.onSites([]); sc.onComptes([]); } if (facettes) facettes.onChoix({}); setTri('recent'); setPuce(''); setRegroupe(''); setRelieChoix(''); onFiltre({ ...filtre, etat: 'enligne' }); };
  // « ⋯ » (04) : les gestes, puis ce qui est à régler (une rangée seulement quand il y a quelque chose : jamais « 0 »).
  const actionV4 = (cle) => actions.find((x) => x.cle === cle) || null;
  const choisirAction = (cle) => { setSel(new Set()); setAction(cle); };
  const nPour = (x) => (x && Array.isArray(articles) ? liste.filter((a) => !x.pour || x.pour(a)).length : 0);
  const aRepub = actionV4('recreer'), aPartout = actionV4('partout'), aModif = actionV4('modifier') || actionV4('masse');
  const plusHaut = [
    // (12 déc., lot annonces) Créer un article : LE geste le plus courant, en tête, sous LE nom qu'il porte partout (« Nouvel
    // article » : le bouton de l'ordinateur, la feuille qu'il ouvre). « Préparer des photos » ne disait pas qu'on crée un article.
    // (21 déc., nouvel-article) « Nouvel article » a quitté le « ⋯ » : il est EN VUE dans la tête (src/App.jsx, rond « + »).
    { cle: 'republier', ic: 'repub', t: tr('v4a.republier'), onClick: aRepub ? () => choisirAction(aRepub.cle) : null, desactive: !aRepub, attrs: { 'data-ad-v4-geste': 'recreer' } },
    { cle: 'partout', ic: 'partager', t: tr('v4a.publierAilleurs'), val: aPartout && nPour(aPartout) ? nombreI18n(nPour(aPartout)) : null, onClick: aPartout ? () => choisirAction(aPartout.cle) : null, desactive: !aPartout, attrs: { 'data-ad-v4-geste': 'partout' } },
    { cle: 'modifier', ic: 'crayon', t: tr('v4a.modifierMasse'), onClick: aModif ? () => choisirAction(aModif.cle) : null, desactive: !aModif, attrs: { 'data-ad-v4-geste': 'modifier' } },
    { cle: 'groupe', ic: 'check', t: tr('v4a.selectionner'), fin: 'none', onClick: aGroupe ? () => { setV4Plus(false); choisirAction('groupe'); } : null, desactive: !aGroupe, attrs: { 'data-ag-selectionner': '' } },
    { cle: 'selectionner', ic: 'menu', t: tr('ag.toutes'), fin: 'none', onClick: () => { setV4Plus(false); setMenuActions(true); }, desactive: !actions.length, attrs: { 'data-eg-actions': '' } },
  ];
  const sujetRelier = sujets.find((x) => x.cle === 'relier');
  const plusBas = [
    sansAchatTous ? { cle: 'achat', ic: 'euro', t: tr('v4a.prixAchat'), val: sansAchatTous > 0 ? nombreI18n(sansAchatTous) : '—', onClick: () => onCompleter('achat'), attrs: { 'data-eg-manque': 'achat', 'data-eg-manque-n': sansAchatTous > 0 ? String(sansAchatTous) : '' } } : null,
    nRetireesV ? { cle: 'retirees', ic: 'masquer', t: tr('v4a.retireesVinted'), val: nombreI18n(nRetireesV), onClick: () => { if (sc) sc.onSites(['vinted']); onFiltre({ ...filtre, etat: 'retirees' }); }, attrs: { 'data-ad-v4-retirees': String(nRetireesV) } } : null,
    sujetRelier ? { cle: 'relier', ic: 'lien', t: tr('v4a.aRelier'), val: nombreI18n(sujetRelier.n), onClick: sujetRelier.go, attrs: { 'data-eg-manque': 'relier', 'data-eg-manque-n': String(sujetRelier.n) } } : null,
    !A && onCompleter && nMiniCpl ? { cle: 'mini', ic: 'tag', t: tr('v4a.prixMini'), val: nombreI18n(nMiniCpl), onClick: () => ouvrirCompleter({ sujet: 'mini', serie: true }), attrs: { 'data-eg-prixmini': String(nMiniCpl) } } : null,
    nSansNum || puce === 'sansnum' ? { cle: 'sansnum', ic: 'numero', t: tr('v4a.sansNum'), val: nombreI18n(nSansNum), fin: puce === 'sansnum' ? 'ok' : undefined, onClick: () => setPuce((p) => (p === 'sansnum' ? '' : 'sansnum')), attrs: { 'data-ad-puce': 'sansnum', 'data-ad-puce-n': String(nSansNum) } } : null,
    nAConf || puce === 'aconfirmer' ? { cle: 'aconfirmer', ic: 'alerte', t: tr('v4a.aConfirmer'), val: nombreI18n(nAConf), fin: puce === 'aconfirmer' ? 'ok' : undefined, onClick: () => setPuce((p) => (p === 'aconfirmer' ? '' : 'aconfirmer')), attrs: { 'data-ad-puce': 'aconfirmer', 'data-ad-puce-n': String(nAConf) } } : null,
    baisses && baisses.n > 0 ? { cle: 'baisses', ic: 'baisse', t: tr('v4a.baisses'), val: nombreI18n(baisses.n), onClick: () => setV4Baisses(true), attrs: { 'data-ad-v4-baisses': String(baisses.n) } } : null,
    ...(onEcranSite ? ecransMenu : []).map((sx) => ({ cle: 'site-' + sx, ic: 'graphique', t: sx === 'ebay' ? tr('v4a.ebay') : nomSite(sx), val: sx === 'ebay' ? tr('v4a.ebaySous') : null, onClick: () => onEcranSite(sx), attrs: { 'data-eg-ecran-site': sx } })),
  ].filter(Boolean);
  const plusOutils = [
    { cle: 'affichage', ic: vueG ? 'lignes' : 'grille', t: tr('inv.affichage'), val: tr('inv.vue.' + (vueG ? 'grille' : 'liste')), fin: 'none', onClick: basculerVue, attrs: { 'data-ad-affichage': vueG ? 'grille' : 'liste' } },
    travail && travail.onRafraichir ? { cle: 'relire', ic: 'sync', t: tr('tableau.rafraichir'), val: depuisMaj(majLe, maintenantMaj), fin: 'none', desactive: !!travail.rafraichit, onClick: () => { if (!travail.rafraichit) travail.onRafraichir(); }, attrs: { 'data-ad-rafraichir': '', 'data-ad-maj': majLe === undefined ? 'lecture' : majLe == null ? 'passu' : 'lu' } } : null,
    // (12 déc., onglets-justes P20) plus de rangée « Menu » : la grille en haut à droite y mène déjà (le même geste deux fois).
  ].filter(Boolean);
  // (20 déc., Julien : « il y a beaucoup de choses […] mieux le trier ») La feuille « ⋯ » en groupes titrés, le geste le plus courant
  // d'abord : Créer (nouvel article, une annonce déjà en ligne sur un autre site) · Plusieurs annonces (sélectionner, modifier en masse,
  // republier) · À régler (ce qui manque, seulement s'il y a quelque chose) · Plus (toutes les actions, affichage, relire, menu).
  // Aucune entrée retirée : les mêmes objets, les mêmes chemins (src/natif/groupesActions.js `groupesFeuillePlus`).
  const plusGroupes = groupesFeuillePlus({ haut: plusHaut, bas: plusBas, outils: plusOutils }, tr);
  // (31 déc.) UNE fonction rend une liste d'articles, à plat ou dans un groupe : la grille à trois colonnes ou les rangées, virtualisées.
  // (1er janv. 2027) Le mot de l'état, sauf quand le filtre posé le dit déjà (« Masquées », « En vérification ») : la photo garde son signe.
  const ETAT_DU_FILTRE = { masquees: 'masquee', verification: 'verification', vendues: 'vendue', retirees: 'retiree', apublier: 'brouillon' }[filtre.etat] || '';
  const etatCase = (a) => { const e = etatAMontrer(a); return e && e !== ETAT_DU_FILTRE && e !== 'bloque' ? e : ''; };
  const caseTel = (a, rv = null) => <CaseAnnonce sites={sitesMeles} key={a.cle} a={a} comptes={comptesDe1(a)} euros={euros} etat={etatCase(a)} signe={etatAMontrer(a)} brouillon={brouillonDe && a.etat === 'brouillon' ? brouillonDe(a) : null} onOuvrir={ouvrir} onGestes={(x) => setGestesDe(x.cle)} revele={rv}
    selection={A ? { cochee: sel.has(a.cle), cochable: cochable(a), onBascule: () => basculer(a) } : null}
    attrs={{ 'data-eg-article': a.cle, 'data-eg-sites': a.sites.join(','), 'data-eg-numero': a.numero || '', 'data-eg-coche': A ? (sel.has(a.cle) ? '1' : '0') : undefined, 'data-eg-compte': compteParCle.get(a.cle) || 'tous' }}/>;
  const rendreListe = (l, g = null) => { const A0 = g ? {} : { 'data-eg-groupe': 'tous', 'data-eg-groupe-n': String(l.length) }; return (vueG
    ? <div className="n-v4a-grille"><section className="n-ad-section" {...A0}><GrilleInventaire items={l} cle={(a) => a.cle} rendu={(a, i, rv) => caseTel(a, rv)} colonnesTel={3} gap={8} corps={44} revele={!g && enArrivee} attrs={{ 'data-ad-grille': g ? g.cle : 'tous' }}/></section></div>
    : <div className="n-v4a-liste"><section className="n-ad-section" {...A0}><GrilleInventaire items={l} {...geoCarteTel(!!A)} cle={(a) => a.cle} rendu={(a, i, rv) => rangeeTel(a, compteParCle.get(a.cle) || 'tous', rv, ETAT_DU_FILTRE ? { cle: ETAT_DU_FILTRE, tous: true } : null, true)} revele={!g && enArrivee} className="n-ar-liste" attrs={{ 'data-ad-forme': formeRangee, 'data-ad-liste-compte': g ? g.cle : 'tous' }}/></section></div>); };
  const groupesVus = regroupe && grouper && !A ? grouper(listeVue, regroupe) : null;
  const listeV4 = <div key={articles === undefined ? 'attente' : 'liste'} data-eg-liste="" data-eg-groupes={groupesVus ? String(groupesVus.length) : '1'} data-ad-liste={vueG ? 'grille' : 'liste'} data-inv-arrivee={enArrivee ? '1' : undefined}>
    {groupesVus ? <ListeRangee groupes={groupesVus} rendre={rendreListe} cleVue={regroupe + '|' + filtre.etat}/> : rendreListe(listeVue)}</div>;
  // ── LA VUE D'ENSEMBLE (31 déc.) ── six chiffres sous les pilules (qui disent déjà En ligne, Brouillons, Toutes) ; chacun ouvre SA liste.
  const allerEtat = (e, t = null) => { if (onRecherche && recherche) onRecherche(''); setPuce(''); if (t) setTri(t); onFiltre({ ...filtre, etat: e }); };
  const basculerEtat = (e) => allerEtat(filtre.etat === e ? 'enligne' : e);
  const E = ensemble && listeSue ? ensemble : null;
  const nb = (v, auMoins) => (v == null || !Number.isFinite(v) ? null : auMoins ? tr('va.auMoins', { v: nombreI18n(v) }) : nombreI18n(v));
  const enL = filtre.etat === 'enligne';
  const casesEns = [
    { cle: 'valeur', lib: tr('va.valeur'), ferme: !!(E && E.valeurFermee), attrs: E && E.valeurFermee ? { 'aria-label': tr('va.valeur') + ' · ' + tr('calculs.inclusCourt', { offre: tr(cleNomOffre(OFFRE_CIBLE_CALCULS)) }) } : null,
      v: E ? (E.valeur == null ? null : valeurTexte(E.valeur, E.valeurAuMoins)) : null, actif: !(E && E.valeurFermee) && enL && tri === 'prixHaut', onClick: E && E.valeurFermee ? () => ouvrirOffres(OFFRE_CIBLE_CALCULS) : () => allerEtat('enligne', enL && tri === 'prixHaut' ? 'recent' : 'prixHaut') },
    { cle: 'vues', lib: tr('va.vues'), v: E ? nb(E.vues, E.vuesAuMoins) : null, actif: enL && tri === 'vues', onClick: () => allerEtat('enligne', enL && tri === 'vues' ? 'recent' : 'vues') },
    { cle: 'favoris', lib: tr('va.favoris'), v: E ? nb(E.favoris, E.favorisAuMoins) : null, actif: enL && tri === 'favoris', onClick: () => allerEtat('enligne', enL && tri === 'favoris' ? 'recent' : 'favoris') },
    { cle: 'dorment', lib: tr('va.dorment', { n: seuilDort }), v: E ? nb(E.dorment) : null, actif: filtre.etat === 'dorment', onClick: () => basculerEtat('dorment'), attrs: { 'data-eg-segment': 'dorment', 'data-eg-segment-n': E && E.dorment != null ? String(E.dorment) : undefined } },
    ...(priorite ? [{ cle: 'arepublier', lib: tr('va.aRepublier'), v: nb(priorite.n), actif: filtre.etat === 'arepublier', onClick: () => basculerEtat('arepublier'), attrs: { 'data-eg-segment': 'arepublier', 'data-eg-segment-n': Number.isFinite(priorite.n) ? String(priorite.n) : undefined } }] : []),
    { cle: 'masquees', lib: tr('va.masquees'), v: E ? nb(E.masquees) : null, actif: filtre.etat === 'masquees', onClick: () => basculerEtat('masquees'), attrs: { 'data-eg-segment': 'masquees', 'data-eg-segment-n': E && E.masquees != null ? String(E.masquees) : undefined } },
  ];
  // (1er janv. 2027) « En vérification » : une ligne au pied de la bande, seulement quand Vinted en vérifie (rare) ; sa place est gardée à
  // l'ouverture si cet appareil en avait vu la dernière fois. Masquées a déjà sa case, juste au-dessus.
  const nVerif = nCompte('verification');
  const ligneVerif = nVerif || filtre.etat === 'verification' || (articles === undefined && chiffresVus.vf) ? { cle: 'verification', icone: <IconeEtat etat="verification" taille={17}/>, lib: tr('egalite.etat.verification'), v: nVerif != null ? nombreI18n(nVerif) : null, actif: filtre.etat === 'verification', onClick: () => basculerEtat('verification'), attrs: { 'data-eg-segment': 'verification', 'data-eg-segment-n': segN('verification'), title: tr('egalite.verif.pourquoi') } } : null;
  // Sur « Brouillons » elle se tait : ses chiffres sont ceux des annonces en ligne.
  const bande = !A && !jamaisLu && ensemble !== undefined && filtre.etat !== 'apublier' ? <BandeEnsemble cases={casesEns} attente={articles === undefined} onDetail={grouper ? () => setV4Detail(true) : null} bas={ligneVerif}/> : null;
  // La répartition : sur la liste de l'écran (état, comptes, filtres posés) ; toucher une ligne = filtrer (marque, taille, compte) ou ranger.
  const repartition = v4Detail && grouper ? Object.fromEntries(['marque', 'taille', 'compte', 'prix', 'anciennete', 'etat'].map((k) => [k, grouper(liste, k)])) : null;
  if (repartition) { if (!repartition.taille.some((g) => SANS_TAILLE.includes(g.sec))) repartition.etat = null; repartition.nonLues = facettes ? facettes.nonLues || 0 : 0; }   // l'état : pour qui vend des livres, jeux, déco…
  const choisirGroupe = (g) => { setV4Detail(false);
    if ((g.par === 'marque' || g.par === 'taille') && facettes) facettes.onChoix({ ...facettes.choix, [g.par]: [g.cle] });
    else if (g.par === 'compte' && sc && !g.non) sc.onComptes([g.cle]);
    else setRegroupe(g.par); };
  // Ce qui est posé, avec sa croix : les comptes, le site relié, l'état d'une vue à part, le regroupement (marque, taille, couleur : `facettes`).
  const comptesPoses = sc ? (sc.choixComptes || []).map((k) => ({ cle: k, qui: (sc.comptes || []).find((c) => c.cle === k) || { cle: k }, lib: ((sc.comptes || []).find((c) => c.cle === k) || {}).libelle || k, retirer: () => sc.onComptes((sc.choixComptes || []).filter((x) => x !== k)) })) : [];
  const actifsFeuille = [
    ...comptesPoses.map((c) => ({ ...c, cle: 'compte:' + c.cle })),
    ...(facettes ? SECTIONS_F.flatMap((s) => (facettes.choix[s] || []).map((k) => ({ cle: s + ':' + k, lib: k === NON_F ? (s === 'taille' ? tr('va.sans.taille') : (s === 'etat' ? tr('va.par.etat') : tr('v4a.f.' + s)) + ' · ' + tr('v4a.f.non')) : facettes.libelle(s, k), retirer: () => facettes.onChoix({ ...facettes.choix, [s]: (facettes.choix[s] || []).filter((x) => x !== k) }) }))) : []),
    ...(!['enligne', 'photodouble'].includes(filtre.etat) ? [{ cle: 'etat', lib: (etatsV4.concat(anciennetesV4).find((o) => o.cle === filtre.etat) || {}).libelle || tr('egalite.etat.' + filtre.etat), retirer: () => onFiltre({ ...filtre, etat: 'enligne' }) }] : []),
    ...(relie && relie.choix ? [{ cle: 'relie', lib: relie.choix === 'seul' ? tr('va.seul', { site: nomSite(relie.site) }) : relie.autres.length === 1 ? tr('va.aussi', { site: nomSite(relie.autres[0]) }) : tr('esp.f.ailleurs'), retirer: () => setRelieChoix('') }] : []),
    ...(puce === 'avecfav' || puce === 'sansfav' ? [{ cle: 'puce:' + puce, lib: tr(puce === 'avecfav' ? 'v4a.f.avecFav' : 'v4a.f.sansFav'), retirer: () => setPuce('') }] : []),
    ...(regroupe ? [{ cle: 'regroupe', lib: parTitre(regroupe, facettes), retirer: () => setRegroupe('') }] : []),
  ];
  // UN seul compte affiché alors qu'il en a plusieurs, et aucun filtre de compte ne le dit : une fois, au-dessus de la liste.
  const unCompte = !A && Array.isArray(articles) && comptesVus.length === 1 && sc && (sc.comptes || []).length > 1 && !comptesPoses.length ? comptesVus[0] : null;
  const teteUnCompte = unCompte ? <div className="ens-seul" data-ens-seul={unCompte.cle}><AvatarVrai compte={{ uid: unCompte.compte, login: unCompte.pseudo, site: unCompte.site }} taille={20} site={false}/><span className="ens-cpt-t">{tr('va.toutesDe', { nom: unCompte.pseudo || ('#' + unCompte.compte) })}</span></div> : null;
  // (1er janv. 2027) « En ligne » compte des ARTICLES (même N° ou même fichier photo = un seul, src/articles/memeArticle.js) : quand la liste a plus
  // d'annonces que d'articles, elle le dit — sinon le nombre de la pilule semblerait faux.
  const nAnn = !A && filtre.etat === 'enligne' && comptes && comptes[filtre.site] ? comptes[filtre.site].enligneAnnonces : null, nArt = nCompte('enligne');
  const annoncesPour = Number.isFinite(nAnn) && nArt > 0 && nAnn > nArt ? <div className="ens-seul" data-ens-annonces={String(nAnn)}>{tr('v4a.annoncesPour', { n: nombreI18n(nAnn), a: nombreI18n(nArt) })}</div> : null;
  // Les brouillons que Vinted n'a pas remontrés depuis plus de 24 h : dit une fois, avec le geste.
  const vieuxBr = !A && filtre.etat === 'apublier' && brouillonDe ? listeVue.map(brouillonDe).filter((b) => b && b.ancien) : [];
  const nomsVieux = [...new Set(vieuxBr.map((b) => b.pseudo || ('#' + b.compte)))];
  const ligneVieux = vieuxBr.length ? <div className="ens-vieux" data-ens-vieux={String(vieuxBr.length)}><span className="ens-vieux-x"><b>{tr('va.br.vieux', { n: vieuxBr.length })}</b><span>{tr('va.br.verifier', { noms: nomsVieux.slice(0, 2).join(', ') + (nomsVieux.length > 2 ? ' +' + (nomsVieux.length - 2) : '') })}</span></span>
    <Bouton variante="texte" onClick={() => { try { window.open('https://www.vinted.fr/', '_blank', 'noopener'); } catch (_) {} }} attrs={{ 'data-ens-ouvrir-vinted': '' }}>{tr('va.br.ouvrir')}</Bouton></div> : null;
  const pageV4 = (
    <Page titre={tr('egalite.titre')} plein={plein} attrs={{ 'data-eg-ecran': '', 'data-ad-v4': '', 'data-eg-site': filtre.site, 'data-eg-etat': filtre.etat, 'data-eg-selection': A ? A.cle : undefined, 'data-eg-vue': 'liste', 'data-ad-vue': vueG ? 'grille' : 'liste', 'data-carte-tel': formeCarteTel() || undefined }}
      recherche={<div className="n-eg-recherche n-af-rech"><ChampRecherche valeur={recherche} onChange={onRecherche} placeholder={tr('v4a.chercher')} libelle={tr('egalite.chercherNom')} micro={false} attrs={{ 'data-ad-v4-champ': '' }}/>
        {/* (17 déc., annonces-filtres) « Filtrer », à côté de la recherche (il était en haut, loin du pouce) ; sa pastille dit combien de filtres sont posés. */}
        <BoutonIcone className="n-af-filtrer" libelle={nFiltres ? tr('v4a.filtrer') + ' · ' + tr('v4a.f.actifs', { n: nFiltres }) : tr('v4a.filtrer')} icone={<IcoFiltre/>} actif={nFiltres > 0} onClick={() => setV4Filtres(true)}
          pastille={nFiltres ? <span className="n-af-pastille-n" aria-hidden="true">{nombreI18n(nFiltres)}</span> : null} attrs={{ 'data-v4-rond': 'filtres', 'data-ad-v4-rond-filtres': '', 'data-af-filtrer': String(nFiltres) }}/></div>}>
      {/* (14 déc., Julien : « on ne peut pas cliquer sur les onglets […] Vinted, Leboncoin, eBay, Vestiaire ») La rangée des sites, la
          MÊME qu'à l'ordinateur (BarreSitesComptes, choix retenu par écran) : au téléphone elle n'était que dans la feuille Filtres. */}
      {/* (23 déc., créer-une-annonce — Julien : « je vois pas où est l'endroit pour publier ») Au téléphone, LE geste de l'écran en vue,
          en tête : « Créer une nouvelle annonce » (le seul plein ; l'ordinateur le porte dans la tête de la page). Dès la 1re image,
          liste lue ou non : créer n'agit pas sur la liste (la règle « aucun bouton au-dessus d'un squelette » vise les gestes SUR
          la liste), et sa place tenue dès le début, rien ne saute à l'arrivée de la liste. */}
      {/* (29 déc., revue) Sur « À republier », le plein est « Republier N » (`plein`) : pas un second plein « Créer » au-dessus. */}
      {onPublier && !A && !enPrio ? <div className="n-af-creer" data-af-creer=""><Bouton variante={jamaisLu ? 'teinte' : 'plein'} large icone={<IconeV3 nom="plus"/>} onClick={onPublier} attrs={{ 'data-eg-publier': '', 'data-na-creer': 'annonces' }}>{tr('ea.nouveau')}</Bouton></div> : null}
      {barreSites && !A && !fusionSites && !dansEspace ? <div className="n-fsc-colle" style={{ paddingLeft: 6, paddingRight: 6 }} data-fsc-haut="">{barreSites}</div> : null}
      {jamaisLu ? null : teteV4}
      {jamaisLu ? null : bande}
      {!enPrio ? parMailHaut : null}
      {/* (17 déc., ci-vrai-design D3) « À régler » publié pour Annonces (src/designV2/ARegler.jsx), quel que soit le filtre. */}
      {aReglerV2 && !A && !enPrio ? aReglerV2 : null}
      {filtre.etat === 'apublier' && enAttente && !A ? enAttente : null}
      {dorment && dorment.entree && !A && !enPrio ? dorment.entree : null}
      {/* (31 déc.) « Ne plaisent pas » est dans « Détail » (la répartition) : la liste remonte. */}
      {enPhoto ? photoDouble.contenu : enPrio ? priorite.contenu
        : <>
          {/* (12 déc., lot annonces-suite) L'en-tête du tri n'est posé qu'au-dessus d'une liste (ou de sa forme d'attente) : au-dessus
              d'un état vide, « Récentes » triait du vide. */}
          {/* (17 déc., annonces-filtres) La rangée des filtres posés (« Nike × », « Tout effacer ») et du tri, hauteur fixe : posée au-dessus
              de la liste, de sa forme d'attente, ET de l'état vide d'un filtre (on doit pouvoir le retirer). */}
          {articles === undefined || (Array.isArray(articles) && ((liste.length && listeVue.length) || nFacettes)) ? <BarreActifs facettes={facettes} tri={tri} onTri={() => setMenuTri(true)} gauche={null} pastilles={null} comptes={[...(puce === 'avecfav' || puce === 'sansfav' ? [{ cle: puce, lib: tr(puce === 'avecfav' ? 'v4a.f.avecFav' : 'v4a.f.sansFav'), retirer: () => setPuce('') }] : []), ...comptesPoses]} regroupe={regroupe} sectionsTaille={facettes ? facettes.sections : null} onRegroupe={grouper ? setRegroupe : null} onToutEffacer={() => { if (facettes) facettes.onChoix({}); if (sc) sc.onComptes([]); setPuce(''); }} vue={vueTel} onVue={basculerVue}/> : null}
          {Array.isArray(articles) && liste.length ? <>{ligneVieux}{teteUnCompte}{annoncesPour}</> : null}
          {articles === undefined ? <div key="attente" className="n-v4a-liste" data-ad-attente="" role="group" aria-busy="true" aria-label={tr('inv.chargement')}>
              <AttenteSuite ecran="annonces" secours={<GrilleInventaire items={undefined} attente={8} {...geoCarteTel(!!A)} squelette={() => <span className="n-ar-os" aria-hidden="true"><span className="n-os n-ar-os-photo"/><span className="n-ar-os-texte"><span className="n-os"/><span className="n-os" data-court=""/></span></span>}/>}/></div>
            : articles === null ? (jamaisLu ? <div data-eg-jamais-lu=""><Vide icone={Icon ? <Icon name="eye" size={40}/> : null} phrase={jamaisLu.phrase} detail={jamaisLu.ligne} action={jamaisLu.action}/></div> : <Vide icone={Icon ? <Icon name="alert" size={40}/> : null} phrase={tr('egalite.pasSu.court')} detail={manque || tr('egalite.pasSu.rienPerdu')}/>)
            : !liste.length && manque && !recherche ? <Vide icone={Icon ? <Icon name="alert" size={40}/> : null} phrase={tr('egalite.pasSu.court')} detail={manque}/>
            : (!liste.length || !listeVue.length) && nFacettes ? <Vide icone={Icon ? <Icon name="tag" size={40}/> : null} phrase={tr('v4a.f.vide')} action={<Bouton variante="teinte" onClick={() => facettes.onChoix({})} attrs={{ 'data-af-vide-effacer': '' }}>{tr('v4a.f.toutEffacer')}</Bouton>} attrs={{ 'data-af-vide': '' }}/>
            : videARelire && !videAction ? videARelire
            : !liste.length || !listeVue.length ? <Vide icone={Icon ? <Icon name="tag" size={40}/> : null} phrase={recherche ? tr('egalite.videRecherche') : tr('egalite.vide.' + (filtre.etat === 'toutes' ? 'enligne' : filtre.etat))} action={!recherche ? videGeste : null}/>
            : listeV4}
        </>}
      {!enPrio && Array.isArray(articles) && manque && !(!liste.length && !recherche) ? <Groupe nu pied={manque} attrs={{ 'data-eg-pied': '' }}/> : null}
      {!enPrio && Array.isArray(articles) && piedJamais ? <Groupe nu pied={piedJamais} attrs={{ 'data-eg-pied-jamais': '' }}/> : null}
    </Page>
  );
  // (9 déc., MAQUETTE v4 47 — Julien : « tout doit être parfait ») LA SÉLECTION D'UN GESTE AU TÉLÉPHONE (Republier, Ailleurs, Modifier…) :
  // le rond retour, le grand titre du geste, deux pilules (le compte : sa photo et son pseudo ⌄ · « N choisies », qui coche / décoche
  // tout ce qui est affiché), le bouton blanc « Republier N », la liste (coche ronde à droite), et pour Republier ce que la file
  // fait de toute façon : l'espacement au hasard (§3) et les photos telles quelles. Le geste part par le MÊME chemin (`lancer` →
  // `onAction`, la porte, SA confirmation) ; une raison de refus (≤ 1 ligne) reste dite sous le bouton.
  const cochablesV4 = A ? listeVue.filter(cochable) : [];
  const tousV4 = cochablesV4.length > 0 && cochablesV4.every((a) => sel.has(a.cle));
  const nLaisses = A ? listeVue.length - cochablesV4.length : 0;
  const compteSel = compteV4 && sc ? (sc.comptes || []).find((c) => c.cle === compteV4) || null : null;
  const selV4 = A && !ordinateur ? (
    <div className="n-page n-v4a-sel" data-eg-ecran="" data-ad-v4="" data-ad-v4-sel={A.cle} data-eg-selection={A.cle} data-eg-site={filtre.site} data-eg-etat={filtre.etat} data-eg-vue="liste" data-ad-vue="liste">
      <header className="n-barre-titre n-v4a-sel-barre">
        <div className="n-barre-gauche"><BoutonIcone className="n-v4a-sel-rond" libelle={tr('egalite.selection.annuler')} icone={<IcoV4 nom="retour" taille={20}/>} onClick={quitter} attrs={{ 'data-eg-annuler': '' }}/></div>
        <div className="n-barre-centre" aria-hidden="true"/>
        <div className="n-barre-droite"/>
      </header>
      <h1 className="n-grand-titre n-v4a-sel-titre">{A.libelle}</h1>
      <div className="n-page-contenu">
        {/* Les gestes autres que Republier (brouillon ⇄ en ligne, à la main…) gardent le choix En ligne · Brouillons · Toutes :
            un brouillon doit pouvoir se cocher pour « Remettre en ligne ». Republier (maquette 47) n'agit que sur l'en ligne. */}
        {A.cle !== 'recreer' ? <div className="n-eg-tete n-v3-pilules n-v3-defile n-v4a-sel-segments" data-eg-tete="" data-ad-v4-pilules="">
          <Segmente forme="pilules" libelle={tr('egalite.etat.libelle')} valeur={filtre.etat} onChange={(e) => onFiltre({ ...filtre, etat: e })} options={optionsV4}/>
        </div> : null}
        <div className="n-v4a-sel-pilules">
          {/* (29 déc., revue) Un seul compte : la pilule est un ÉTAT (le compte, sans chevron ni menu) — jamais un bouton qui ne fait rien. */}
          {sc && (sc.comptes || []).length > 1 ? <Bouton variante="teinte" ajuste bloc="contenu" className="n-v4a-sel-pilule" onClick={() => setV4Compte(true)} attrs={{ 'aria-haspopup': 'dialog', 'data-ad-v4-sel-compte': compteV4 || '', 'aria-label': A.cle === 'groupe' && !compteSel ? tr('v4a.tousComptes') : undefined }}>
            {compteSel ? <CompteV4 compte={{ uid: compteSel.uid, login: compteSel.login || compteSel.libelle, site: compteSel.site }} taille={24} site={false}/> : <span className="n-v4a-sel-t">{A.cle === 'groupe' ? tr('ag.puce.comptes') : tr('v4a.tousComptes')}</span>}
            <svg className="n-v4a-sel-chev" viewBox="0 0 12 8" aria-hidden="true" focusable="false"><path d="M1 1.5l5 5 5-5"/></svg>
          </Bouton> : <span className="n-v4a-sel-pilule n-v4a-sel-etat" data-ad-v4-sel-compte={compteV4 || ''} data-ad-v4-sel-seul="">
            {compteSel ? <CompteV4 compte={{ uid: compteSel.uid, login: compteSel.login || compteSel.libelle, site: compteSel.site }} taille={24} site={false}/> : <span className="n-v4a-sel-t">{A.cle === 'groupe' ? tr('ag.puce.comptes') : tr('v4a.tousComptes')}</span>}
          </span>}
          <Bouton variante="teinte" ajuste bloc="contenu" className="n-v4a-sel-pilule" onClick={() => cochablesV4.length && setSel(tousV4 ? new Set() : new Set(cochablesV4.map((a) => a.cle)))} attrs={{ 'aria-pressed': tousV4 ? 'true' : 'false', 'data-eg-tout': '', 'aria-label': A.cle === 'groupe' ? tr(tousV4 ? 'ag.rienSel' : 'ag.toutSel') : undefined }}>
            {/* (12 déc., lot annonces-suite) La pilule COCHE ou DÉCOCHE tout ce qui est affiché : elle le dit (« 0 choisie » ne disait
                pas qu'on pouvait la toucher). Le nombre choisi reste sur le bouton blanc (« Modifier les articles 3 »). */}
            <span className="n-v4a-sel-t" data-ad-v4-sel-tout={tousV4 ? 'rien' : 'tout'}>{A.cle === 'groupe' ? tr(tousV4 ? 'ag.puce.aucun' : 'ag.puce.tout') : tousV4 ? tr('v4a.sel.rien') : tr('v4a.sel.tout')}</span>
          </Bouton>
        </div>
        {A.cle === 'groupe' ? null : <div className="n-v4a-sel-lancer">
          <BoutonBlanc icone={<IcoV4 nom={A.cle === 'recreer' ? 'sync' : 'check'} taille={20}/>} onClick={jugement.ok ? lancer : null} attrs={{ 'data-eg-lancer': A.cle, 'data-eg-n': String(choisis.length), title: !jugement.ok ? (jugement.raison || tr('egalite.selection.aucune')) : undefined }}>{A.libelle + (choisis.length ? ' ' + choisis.length : '')}</BoutonBlanc>
          {choisis.length && !jugement.ok && jugement.raison ? <p className="n-v4a-sel-raison" data-eg-raison="">{jugement.raison}</p> : null}
          {/* (23 déc., offres-v3 — Julien : « un article qui ne convient pas n'éteint pas le geste ») ce que le geste laisse de côté
              dans ce qui est affiché, dit UNE fois (la raison de chacun est sur SA rangée grisée). */}
          {nLaisses > 0 ? <p className="n-v4a-sel-laisses" data-ad-laisses={String(nLaisses)}>{tr('v4a.sel.laisses', { n: nLaisses })}</p> : null}
        </div>}
        {articles === undefined ? null : !listeVue.length ? <Vide icone={Icon ? <Icon name="tag" size={40}/> : null} phrase={tr('egalite.vide.' + (filtre.etat === 'toutes' ? 'enligne' : filtre.etat))}/> : listeV4}
        {A.cle === 'recreer' ? <GroupeV4 attrs={{ 'data-ad-v4-sel-reglages': '' }}>
          <RangV4 t={tr('v4a.rep.espacement')} val={tr('v4a.rep.hasard')} attrs={{ 'data-ad-v4-sel-esp': 'hasard' }}/>
          <RangV4 t={tr('v4a.rep.photos')} val={tr('v4a.rep.tellesQuelles')} attrs={{ 'data-ad-v4-sel-photos': 'telles' }}/>
        </GroupeV4> : null}
      </div>
      {barreGroupe}
    </div>
  ) : null;
  const feuillesV4 = ordinateur ? null : <>
    <FeuilleFiltres ouverte={v4Filtres} onFermer={() => setV4Filtres(false)} sites={sitesV4} site={siteV4} onSite={(c) => { if (sc) sc.onSites(c === 'tous' ? [] : [c]); }}
      etat={etatV4} etats={etatsV4} onEtat={(e) => onFiltre({ ...filtre, etat: e })} compte={compteV4Nom} onCompte={sc && (sc.comptes || []).length > 1 ? () => { setV4Filtres(false); setV4Compte(true); } : null}
      tri={tri} tris={trisV4} onTri={setTri} anciennete={ancienneteV4} anciennetes={anciennetesV4} onAnciennete={(c) => onFiltre({ ...filtre, etat: c === 'toutes' ? etatV4 : c })}
      photo={filtre.etat === 'photodouble'} onPhoto={photoDouble ? () => onFiltre({ ...filtre, etat: filtre.etat === 'photodouble' ? 'enligne' : 'photodouble' }) : null}
      n={Array.isArray(articles) ? listeVue.length : null} onEffacer={effacerV4} actifs={actifsFeuille} favoris={pastillesFav && articles !== undefined ? pastillesFav : null} regroupe={regroupe} onRegroupe={grouper ? setRegroupe : null}
      facettes={facettes && v4Filtres ? <React.Suspense fallback={<div className="n-af-attente" aria-busy="true"/>}><SectionsFiltres choix={facettes.choix} onChoix={facettes.onChoix} options={facettes.options}
        sites={facettes.sites} choixSites={sc ? sc.choixSites || [] : []} onSites={sc ? sc.onSites : () => {}} comptes={facettes.comptes} choixComptes={sc ? sc.choixComptes || [] : []} onComptes={sc ? sc.onComptes : () => {}} relie={relie} siteFixe={siteFixe}/></React.Suspense> : null}/>
    <FeuilleCompte ouverte={v4Compte} onFermer={() => setV4Compte(false)} comptes={sc ? (sc.comptes || []).map((c) => ({ cle: c.cle, site: c.site, uid: c.uid, login: c.login, libelle: c.libelle, n: c.n })) : []} valeur={compteV4}
      onChoisir={(c) => { if (sc) sc.onComptes(c ? [c] : []); setV4Compte(false); }}/>
    <FeuillePlus ouverte={v4Plus} onFermer={() => setV4Plus(false)} groupes={plusGroupes}/>
    <FeuilleV4 ouverte={v4Baisses} onFermer={() => setV4Baisses(false)} titre={tr('v4a.baisses')} attrs={{ 'data-ad-v4-baisses-feuille': '' }}>{baisses ? baisses.contenu : null}</FeuilleV4>
    <FeuilleRepartition ouverte={v4Detail} onFermer={() => setV4Detail(false)} repartition={repartition} onChoisir={choisirGroupe} note={liste.length && !enL ? (etatsV4.concat(anciennetesV4).find((o) => o.cle === filtre.etat) || {}).libelle || '' : ''}
      haut={froides && (filtre.etat === 'enligne' || filtre.etat === 'toutes') ? froides : null}/>
  </>;
  return (
    <>
      {!ordinateur ? <Fige fige={v4Filtres && !selV4}>{selV4 || pageV4}</Fige> : <Page titre={tr('egalite.titre')} plein={plein} avantRecherche={barreSites && !A ? <div className="n-fsc-colle" data-fsc-haut="">{barreSites}</div> : null} attrs={{ 'data-eg-ecran': '', 'data-eg-site': filtre.site, 'data-eg-etat': filtre.etat, 'data-eg-selection': A ? A.cle : undefined, 'data-eg-vue': ordinateur ? 'tableau' : 'liste', 'data-ad-vue': vueG ? 'grille' : 'liste' }}
        recherche={ordinateur || cherche || recherche ? barreHaut : null}>
        {tete}
        {/* (23 déc.) Dans l'ESPACE d'un site, la plateforme EST l'espace : pas de rangée des sites (navigation-sites E11). */}
        {fp && !A && !ordinateur && !(lireEspacePage().espace && lireEspacePage().espace.site) ? <FiltrePlateformes ecran="annonces" options={fp.options} valeur={fp.valeur} onChange={fp.onChange}/> : null}
        {/* Pendant la lecture, la rangée des puces est déjà là (même hauteur) : rien ne saute à l'arrivée. */}
        {false ? <div className="n-ad-puces" aria-hidden="true" data-ad-puces-os="">{[96, 84, 110].map((w) => <span key={'os-' + w} className="n-ad-puce"><span className="n-ad-puce-pilule n-os" style={{ width: w }}/></span>)}</div> : null}
        {/* (30 nov., apparition fluide — vidéo de Julien) Une puce vide (« Sans N° 0 ») ne paraît que si C'EST elle qui est choisie :
            avant, toucher « À confirmer » faisait naître « Sans N° 0 » devant elle, et la puce touchée sautait sous le doigt. */}
        {!A && !enPrio && Array.isArray(articles) && liste.length && ordinateur ? <div className="n-ad-puces" role="toolbar" aria-label={tr('inv.puces')} data-ad-puces="">
          <Puce className="n-ad-puce" menu icone={Icon ? <Icon name="filter" size={16}/> : null} onClick={() => setMenuTri(true)} attrs={{ 'data-ad-tri': tri, 'aria-haspopup': 'dialog' }}>{tr('inv.tri.' + tri)}</Puce>
          {[['sansnum', liste.filter((a) => !a.numero).length], ['aconfirmer', liste.filter((a) => a.annonces.some((x) => x.etat === 'aconfirmer')).length]].filter(([c, k]) => k > 0 || puce === c)
            .map(([c, k]) => <Puce key={c} className="n-ad-puce" presse={puce === c} onClick={() => setPuce((p) => (p === c ? '' : c))} attrs={{ 'data-ad-puce': c, 'data-ad-puce-n': String(k) }}><span className="n-ad-puce-pilule">{tr('inv.puce.' + c)}<span className="n-ad-puce-n">{k}</span></span></Puce>)}
          {/* (5 déc.) Les comptes : « Comptes » de la rangée du haut quand elle est là (un seul contrôle des comptes). */}
          {/* (4 déc., lot selecteur-comptes, repris le 5 déc.) Sans la rangée « Plateformes · Comptes » du haut : plus une pilule par compte,
              LE choix de compte (src/natif/ChoixCompte.jsx), groupé par site, chaque compte une fois sous son pseudo. La même valeur (`compte:{site}:{id}`). */}
          {groupesTous.filter((g) => g.cle !== 'sans').length > 1 && !barreSites ? <ChoixCompte className="n-ad-puce-compte" court data-ad-puce-compte={puce.startsWith('compte:') ? puce.slice(7) : 'tous'}
            comptes={groupesTous.filter((g) => g.cle !== 'sans').map((g) => ({ id: g.cle, site: g.site, nom: g.pseudo || ('#' + g.compte), n: g.articles.length }))}
            valeur={puce.startsWith('compte:') ? puce.slice(7) : ''} onChange={(v) => setPuce(v ? 'compte:' + v : '')}/> : null}
        </div> : null}
        {false ? <div className="n-ad-maj" data-ad-maj={!travail ? 'aucun' : majLe === undefined ? 'lecture' : majLe == null ? 'passu' : 'lu'}>
          <span className="n-ad-maj-texte" data-copie-vide="" {...(attrsAttente(!!travail && majLe === undefined, 'valeur') || {})}>{travail ? depuisMaj(majLe, maintenantMaj) : ''}</span>
          {aReglerTel}
          {travail && travail.onRafraichir ? <BoutonIcone libelle={tr('tableau.rafraichir')} indisponible={!!travail.rafraichit} icone={Icon ? <Icon name="sync" size={18}/> : null}
            onClick={() => { if (!travail.rafraichit) travail.onRafraichir(); }} className="n-ad-rafraichir" attrs={{ 'data-ad-rafraichir': '', 'aria-busy': travail.rafraichit ? 'true' : undefined }}/> : null}
        </div> : null}
        {!enPrio ? parMailHaut : null}
        {aRegler.length && !A && !enPrio ? <Groupe titre={tr('egalite.aRegler')} repli={{ ouvert: reglerOuvert, onBascule: () => setReglerOuvert((o) => !o), n: aRegler.length }} attrs={{ 'data-eg-regler': String(aRegler.length) }}>
          {aRegler.map((r) => <Rangee key={r.cle} titre={r.titre} sousTitre={r.sousTitre || ''} valeur={r.valeur != null ? r.valeur : null} ton={r.doublon ? 'neutre' : 'ambre'} plaque={r.doublon ? <Plaque numero={r.doublon} doublon/> : null} fin={r.onClick ? 'chevron' : null} onClick={r.onClick || null} attrs={{ 'data-eg-regle': r.cle }}/>)}
        </Groupe> : null}
        {aReglerV2 && !A && !enPrio ? aReglerV2 : null}
        {enAttente && !A && !enPrio ? enAttente : null}
        {dorment && dorment.entree && !A && !enPrio ? dorment.entree : null}
        {froides && !A && !enPrio && (filtre.etat === 'enligne' || filtre.etat === 'toutes') ? froides : null}
        {enPhoto ? photoDouble.contenu : enPrio ? priorite.contenu
          : articles === undefined ? (vueG ? attenteGrille : <div data-ad-attente="" role="group" aria-busy="true" aria-label={tr('inv.chargement')}><section className="n-ad-section"><div className="n-ad-tete-compte n-inv-tete-os" aria-hidden="true"><span className="n-os"/></div>
              <GrilleInventaire items={undefined} attente={9} ligne={72} gap={0} squelette={() => <span className="n-ar-os" aria-hidden="true"><span className="n-os n-ar-os-photo"/><span className="n-ar-os-texte"><span className="n-os"/><span className="n-os" data-court=""/></span></span>}/></section></div>)
          : articles === null ? <Vide icone={Icon ? <Icon name="alert" size={40}/> : null} phrase={tr('egalite.pasSu.court')} detail={manque || tr('egalite.pasSu.rienPerdu')}/>
          // (20 nov., chasse-bugs) Rien d'affiché ET une lecture ratée (`manque`) : « VRM n'a pas pu lire », jamais « Aucune annonce » (§5 : rien lu ≠ rien).
          : !liste.length && manque && !recherche ? <Vide icone={Icon ? <Icon name="alert" size={40}/> : null} phrase={tr('egalite.pasSu.court')} detail={manque}/>
          : videARelire && !videAction ? videARelire
          : !liste.length ? <Vide icone={Icon ? <Icon name="tag" size={40}/> : null} phrase={recherche ? tr('egalite.videRecherche') : tr('egalite.vide.' + filtre.etat)} action={!recherche ? videGeste : null}/>
          : ordinateur ? tableau
          : <div data-eg-liste="" data-eg-groupes={String(groupes.length)} data-inv-arrivee={enArrivee ? '1' : undefined} data-ad-liste={vueG ? 'grille' : 'liste'}>{groupes.map((g) => {
              const n = g.articles.length;
              const ouvertG = !replis.has(g.cle);
              return (
                <section key={g.cle} className="n-ad-section" data-eg-groupe={g.cle} data-eg-groupe-n={String(n)}>
                  {enTeteCompte(g, n, g === groupes[0])}
                  {ouvertG ? <>
                    {vueG ? <GrilleInventaire items={g.articles} cle={(a) => a.cle + '|' + g.cle} rendu={(a, i, rv) => carte(a, g.cle, rv, etatGroupe(g))} corps={96} revele={enArrivee} debut={debutDe(g.cle)} attrs={{ 'data-ad-grille': g.cle }}/>
                      : <GrilleInventaire items={g.articles} ligne={72} gap={0} cle={(a) => a.cle + '|' + g.cle} rendu={(a, i, rv) => rangeeTel(a, g.cle, rv, etatGroupe(g))} revele={enArrivee} debut={debutDe(g.cle)} className="n-ar-liste" attrs={{ 'data-ad-forme': formeRangee, 'data-ad-liste-compte': g.cle }}/>}
                  </> : null}
                </section>);
            })}</div>}
        {!enPrio && (ordinateur && liste.length > max) ? <Groupe nu><Bouton variante="texte" large onClick={() => setMax((m) => m + PAR_PAGE)} attrs={{ 'data-eg-plus': '' }}>{tr('egalite.plus', { n: ordinateur ? liste.length - max : resteGroupes })}</Bouton></Groupe> : null}
        {/* (8 déc., onglets v3) Sous la liste, au téléphone : « 11 sans N° · 14 à confirmer      Régler › » — chaque nombre filtre la
            liste (touché à nouveau : tout revient), « Régler › » mène aux sujets à régler (le geste d'avant). */}
        {!ordinateur && !A && !enPrio && Array.isArray(articles) && liste.length && (nSansNum || nAConf || puce === 'sansnum' || puce === 'aconfirmer' || sujets.length) ? <div className="n-v3-entete n-ad-pied-v3" data-ad-pied-v3="">
          <div className="n-ad-pied-v3-n">
            {[['sansnum', nSansNum, 'v3.ad.sansNum'], ['aconfirmer', nAConf, 'v3.ad.aConfirmer']].filter(([c, k]) => k > 0 || puce === c).map(([c, k, cle], i) => <React.Fragment key={c}>
              {i ? <span aria-hidden="true">{' · '}</span> : null}
              <BoutonTexteV3 className="n-ad-pied-v3-puce" presse={puce === c} onClick={() => setPuce((p) => (p === c ? '' : c))} attrs={{ 'data-ad-puce': c, 'data-ad-puce-n': String(k) }}>{tr(cle, { n: k })}</BoutonTexteV3>
            </React.Fragment>)}
          </div>
          {sujets.length ? <LienEntete onClick={() => (sujets.length === 1 ? sujets[0].go() : setReglerTel(true))} attrs={{ 'data-ad-aregler': String(nRegler) }}>{tr('v3.ad.regler')}</LienEntete> : null}
        </div> : null}
        {/* (20 nov., « téléphone bâclé ») Sous la liste, seulement ce qui MANQUE (un site pas lu : « rien lu » n'est pas « rien »). */}
        {!enPrio && Array.isArray(articles) && manque && !(!liste.length && !recherche) ? <Groupe nu pied={manque} attrs={{ 'data-eg-pied': '' }}/> : null}
      </Page>}
      {feuillesV4}

      {/* (17 déc., sans-bordures-feuilles — revue « tout ») Le « Plus » d'un article dans la feuille de Ventes et d'Annonces (grand
          titre à gauche, groupes sans contour, `.n-v4a-feuille`) ; les gestes ouverts d'abord ; les gestes éteints pour la MÊME raison
          (« Extension pas connectée sur ce compte ») ensemble, la raison UNE fois dans l'en-tête de leur groupe (§7), plus sur chaque
          rangée ; « Toute la fiche » a son icône (« list » n'existait pas : la rangée était décalée). */}
      <Feuille ouverte={!!articleGestes} onFermer={() => setGestesDe('')} titre={articleGestes ? (articleGestes.numero ? tr('egalite.numeroCourt', { n: articleGestes.numero }) + ' · ' : '') + (articleGestes.titre || '') : ''} className="n-v4a-feuille" attrs={{ 'data-ad-feuille-gestes': articleGestes ? articleGestes.cle : undefined, 'data-feuille-plus': 'article' }}>
        {articleGestes ? <>
          {seulementBloque(articleGestes) && !gestesOuverts.length ? <Groupe nu pied={tr('egalite.d.bloque.aucunGeste')} attrs={{ 'data-ad-aucun-geste': '' }}/> : null}
          {gestesParRaison(gestesOuverts).map((gr) => <Groupe key={gr.cle} titre={gr.raison} attrs={{ 'data-ad-gestes-groupe': gr.cle }}>{gr.gestes.map((x) => <Rangee key={x.cle} icone={Icon && x.icone ? <Icon name={x.icone} size={22}/> : null} titre={x.libelle} ton={x.ambre ? 'ambre' : 'neutre'} fin={x.porte ? undefined : 'chevron'}
            indisponible={!!x.porte} raison={x.porte && !gr.raison ? x.porte.raison : ''} onClick={x.porte ? undefined : () => { setGestesDe(''); x.onClick(); }}
            attrs={{ 'data-ad-geste': x.cle, ...(x.porte ? { 'data-agir': 'lecture', 'data-agir-raison': x.porte.code || '', 'aria-disabled': 'true', title: x.porte.long || '' } : {}) }}/>)}</Groupe>)}
          {/* (23 déc., navigation « comme Boursorama ») Dans l'espace Vinted ou eBay, un article en ligne ici et pas sur l'autre : « Publier aussi
              sur <l'autre> » ouvre la double publication (point d'entrée convenu : l'évènement `vrm:publication`, src/publier/ouvrirPublication.js
              de l'agent « publier-deux-sites »), l'autre site coché ; son arc part de la vignette (`vrm:publication-lancee`). */}
          {relie && Array.isArray(articleGestes.sites) && articleGestes.sites.includes(relie.site) ? relie.autres.filter((x) => (x === 'vinted' || x === 'ebay') && (relie.site === 'vinted' || relie.site === 'ebay') && !articleGestes.sites.includes(x)).map((x) => (
            <Groupe key={'aussi-' + x}><Rangee icone={Icon ? <Icon name="plus" size={22}/> : null} titre={tr('esp.publierAussi', { site: x === 'ebay' ? 'eBay' : 'Vinted' })} fin="chevron"
              onClick={() => { const a = articleGestes; const v = document.querySelector(`[data-tt-ligne="${a.cle}"] img, [data-ad-cle="${a.cle}"] img`); const r = v ? v.getBoundingClientRect() : null; setGestesDe('');
                try { window.dispatchEvent(new CustomEvent('vrm:publication', { detail: { ficheId: a.ficheId ? String(a.ficheId) : '', sites: [x], depuis: 'publier-aussi', sourceRect: r ? { x: r.x, y: r.y, width: r.width, height: r.height } : null } })); } catch (_) {} }}
              attrs={{ 'data-ad-geste': 'publier-aussi', 'data-publier-aussi': x }}/></Groupe>)) : null}
          <Groupe><Rangee icone={Icon ? <Icon name="doc" size={22}/> : null} titre={tr(articleGestes.numero && onFiche ? 'egalite.touteLaFiche' : 'egalite.d.ouvrir')} fin="chevron"
            onClick={() => { const a = articleGestes; setGestesDe(''); ouvrir(a); }} attrs={{ 'data-ad-geste': 'fiche' }}/></Groupe>
        </> : null}
      </Feuille>

      <Feuille ouverte={menuTri} onFermer={() => setMenuTri(false)} titre={!ordinateur && grouper ? tr('va.triTitre') : tr('inv.tri.titre')} className={ordinateur ? '' : 'n-v4a-feuille flt-feuille'} attrs={{ 'data-ad-menu-tri': '' }}>
        {!ordinateur && grouper ? <><p className="flt-titre">{tr('va.regrouper')}</p><div className="ens-regrouper"><ChoixRegroupe sections={facettes ? facettes.sections : null} valeur={regroupe} onChoix={(k) => { setRegroupe(k); setMenuTri(false); }}/></div><p className="flt-titre">{tr('v4a.trierPar')}</p></> : null}
        <Groupe>{TRIS_TEL.map((t) => <Rangee key={t} titre={tr('v4a.tri.' + t)} fin={tri === t ? 'coche' : null}
          onClick={() => { setTri(t); setMenuTri(false); }} attrs={{ 'data-ad-tri-choix': t }}/>)}</Groupe>
      </Feuille>

      {/* (8 déc., onglets v3) Le rond « filtre » de l'en-tête : Sans N°, À confirmer, le compte (les puces d'avant, au même état `puce`). */}
      <Feuille ouverte={menuFiltre} onFermer={() => setMenuFiltre(false)} titre={tr('vn.filtrer')} attrs={{ 'data-ad-menu-filtre': '' }}>
        <Groupe>
          <Rangee titre={tr('v3.ad.tout')} fin={!puce ? 'coche' : null} onClick={() => { setPuce(''); setMenuFiltre(false); }} attrs={{ 'data-ad-filtre-choix': '' }}/>
          {[['sansnum', nSansNum], ['aconfirmer', nAConf]].map(([c, k]) => <Rangee key={c} titre={tr('inv.puce.' + c)} valeur={String(k)} fin={puce === c ? 'coche' : null}
            onClick={() => { setPuce(c); setMenuFiltre(false); }} attrs={{ 'data-ad-filtre-choix': c }}/>)}
        </Groupe>
        {groupesTous.filter((g) => g.cle !== 'sans').length > 1 && !barreSites ? <Groupe titre={tr('cc.titre')}>
          <div className="n-ad-filtre-compte"><ChoixCompte court comptes={groupesTous.filter((g) => g.cle !== 'sans').map((g) => ({ id: g.cle, site: g.site, nom: g.pseudo || ('#' + g.compte), n: g.articles.length }))}
            valeur={puce.startsWith('compte:') ? puce.slice(7) : ''} onChange={(v) => { setPuce(v ? 'compte:' + v : ''); setMenuFiltre(false); }}/></div>
        </Groupe> : null}
      </Feuille>

      <Feuille ouverte={reglerTel && sujets.length > 1} onFermer={() => setReglerTel(false)} titre={tr('egalite.aRegler')} attrs={{ 'data-ad-feuille-regler': '' }}>
        <Groupe>{sujets.map((x) => <Rangee key={x.cle} titre={x.libelle} ton="ambre" fin="chevron" onClick={() => { setReglerTel(false); x.go(); }} attrs={{ 'data-eg-manque': x.cle, 'data-eg-manque-n': String(x.n) }}/>)}</Groupe>
      </Feuille>

      <Feuille ouverte={menuSites} onFermer={() => setMenuSites(false)} titre={tr('egalite.site.titre')} attrs={{ 'data-eg-menu-sites': '' }}>
        <Groupe>{lesSites.map((s) => <Rangee key={s} titre={s === 'tous' ? tr('egalite.site.tous') : nomSite(s)} valeur={nSite(s) != null ? String(nSite(s)) : null} fin={filtre.site === s ? 'coche' : null}
          onClick={() => { onFiltre({ ...filtre, site: s }); setMenuSites(false); }} attrs={{ 'data-eg-site-choix': s }}/>)}</Groupe>
      </Feuille>

      {/* ⚠️ (1er déc., lot debutant-1 — revue « compréhensible par un débutant en 3 s ») LE MENU « ACTIONS » EN 6 ENTRÉES AU PLUS,
          rangées Publier · Prix · Republier · Avancé (src/natif/menuActionsAnnonces.js `rangerActions`). Aucune fonction retirée :
          les gestes rares (brouillon, remise en ligne, à la main, l'assistant, le prix sur tous ses sites, la pause Leboncoin,
          relier, l'écran du site…) vivent sous « Avancé », chacun avec SON chemin d'avant. */}
      <Feuille ouverte={menuActions} onFermer={() => setMenuActions(false)} titre={tr('egalite.actions')} attrs={{ 'data-eg-menu-actions': '', 'data-eg-menu-n': String(menu.n) }}>
        {menu.publier.length || (onPublier && !ordinateur) ? <Groupe titre={tr('egm.g.publier')} attrs={{ 'data-eg-menu-groupe': 'publier' }}>
          {onPublier && !ordinateur ? <Rangee icone={icone('plus')} titre={tr('egm.nouvel')} fin="chevron" onClick={() => { setMenuActions(false); onPublier(); }} attrs={{ 'data-eg-publier': '' }}/> : null}
          {menu.publier.map((x) => rangeeAction(x))}
        </Groupe> : null}
        {menu.prix.length || menu.republier.length ? <Groupe titre={tr('egm.g.vendre')} attrs={{ 'data-eg-menu-groupe': 'vendre' }}>
          {menu.prix.map((x) => rangeeAction(x))}
          {menu.republier.map((x) => rangeeAction(x))}
        </Groupe> : null}
        {!A && onCompleter && nMiniCpl !== 0 && nMiniCpl !== undefined ? <Groupe titre={nMiniCpl == null ? tr('egm.mini.pasSu') : tr('egm.mini.titre', { n: nMiniCpl })} attrs={{ 'data-eg-menu-groupe': 'mini', 'data-eg-prixmini': nMiniCpl == null ? 'pas-su' : String(nMiniCpl) }}>
          <Rangee icone={icone('menu')} titre={tr('egm.mini.liste')} fin="chevron" onClick={() => { setMenuActions(false); ouvrirCompleter({ sujet: 'mini', lot: true }); }} attrs={{ 'data-eg-prixmini-mode': 'liste' }}/>
          <Rangee icone={icone('tag')} titre={tr('egm.mini.unParUn')} fin="chevron" onClick={() => { setMenuActions(false); ouvrirCompleter({ sujet: 'mini', serie: true }); }} attrs={{ 'data-eg-prixmini-mode': 'serie' }}/>
        </Groupe> : null}
        {!A && onCompleter && nMiniAc > 0 ? <div className="n-eg-mini-ac" data-eg-prixmini-ac={String(nMiniAc)}>
          <p className="n-eg-mini-ac-ligne">{tr('egm.mini.aConfirmer', { n: nMiniAc })}</p>
          <Pourquoi libelle={tr('egm.mini.pourquoi')} attrs={{ 'data-eg-prixmini-pourquoi': '' }}>{tr('egm.mini.aConfirmerPourquoi')}</Pourquoi>
        </div> : null}
        {menu.avance.length || autresAvance.length || !ordinateur ? <Groupe attrs={{ 'data-eg-menu-groupe': 'avance' }}>
          {menu.avance.length || autresAvance.length ? <Rangee icone={icone('more')} titre={tr('egm.avance')} valeur={String(menu.avance.length + autresAvance.length)} fin="chevron"
            onClick={() => { setMenuActions(false); setMenuAvance(true); }} attrs={{ 'data-eg-avance': String(menu.avance.length + autresAvance.length) }}/> : null}
          {/* (8 déc., onglets v3) Au téléphone : chercher (le champ d'avant, ouvert en haut) et relire (« À l'instant ⟳ » d'avant). */}
          {!ordinateur ? <Rangee icone={icone('search')} titre={tr('v2v.rechercher')} fin="chevron" onClick={() => { setMenuActions(false); setCherche(true); }} attrs={{ 'data-ad-v3-chercher': '' }}/> : null}
          {!ordinateur && travail && travail.onRafraichir ? <Rangee icone={icone('sync')} titre={tr('tableau.rafraichir')} valeur={depuisMaj(majLe, maintenantMaj)} indisponible={!!travail.rafraichit}
            onClick={() => { if (!travail.rafraichit) { setMenuActions(false); travail.onRafraichir(); } }} attrs={{ 'data-ad-rafraichir': '', 'data-ad-maj': majLe === undefined ? 'lecture' : majLe == null ? 'passu' : 'lu' }}/> : null}
          {/* (24 nov.) L'affichage vit ici : Liste par défaut, Détaillé (les tuiles) — UNE rangée qui bascule. */}
          {!ordinateur ? <Rangee icone={icone(vueTel === 'liste' ? 'menu' : 'grid')} titre={tr('inv.affichage')} valeur={tr('inv.vue.' + vueTel)}
            onClick={() => { setMenuActions(false); basculerVue(); }} attrs={{ 'data-ad-affichage': vueG ? 'grille' : 'liste', 'data-ad-vue-choix': vueTel === 'liste' ? 'grille' : 'liste' }}/> : null}
        </Groupe> : null}
      </Feuille>
      <Feuille ouverte={menuAvance} onFermer={() => setMenuAvance(false)} titre={tr('egm.avance')} attrs={{ 'data-eg-menu-avance': '' }}>
        {menu.avance.length ? <Groupe>{menu.avance.map((x) => rangeeAction(x, () => setMenuAvance(false)))}</Groupe> : null}
        {autresAvance.length ? <Groupe>{autresAvance}</Groupe> : null}
      </Feuille>

      <FeuilleFait cible={saisie} euros={euros} onFait={onFait} onFermer={(ok) => { const s = saisie; setSaisie(null); if (ok && s) setDit({ id: Date.now(), message: tr('egalite.enregistre', { quoi: tr('egalite.col.' + (s.champ === 'min' ? 'prixMini' : 'achat')) }) }); }}/>

      <FicheArticle liaison={liaison} a={articleOuvert} ouverte={!!articleOuvert} onRetour={() => setOuvert('')} euros={euros} depuisTexte={depuisTexte} nomSite={nomSite} onSaisir={saisir}
        onNumero={onNumero} onPlace={onPlace} onPrix={onPrix} onRelier={onRelier} onFiche={onFiche} Icon={Icon}/>

      {dit ? <Toast key={dit.id} message={dit.message} onFin={() => setDit(null)}/> : null}
    </>
  );
}
