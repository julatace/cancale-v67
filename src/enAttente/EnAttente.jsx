// ── LE DOSSIER « EN ATTENTE DE PUBLICATION » (29 nov., lot en-attente) ──────────────────────────────────────────────
// En tête d'Annonces, UNE rangée « En attente · N » qui ouvre le dossier (une feuille, 390 d'abord : il est sur son
// téléphone). Dedans : « Nouvel article » (le seul plein) — il dépose TOUTES ses photos d'un coup, VRM réserve le N° (gros,
// à écrire sur le carton), garde l'ordre (réordonnable au doigt), pose la marque si « Marquer mes photos » est allumé ;
// puis, par article : « Enregistrer les photos » (feuille de partage du téléphone), « Copier la description avec le N° »,
// « Publier avec l'extension » (ordinateur), « J'ai posté » (+ « Coller le lien » de l'annonce : son identité).
// « À confirmer » : les annonces / ventes que la numérotation retient faute d'identité (src/enAttente/store.js) — chaque
// candidate avec sa photo, AUCUNE pré-choisie ; SON toucher relie (« C'est N°217 »), ou « Aucune » (règle normale).
// Les règles : src/enAttente.js (§5 : jamais le titre, jamais une ressemblance sans SON toucher). Tout texte par tr().
import { useFormatColis } from '../iaCinq/useFormatColis.js';   // (31 déc.) le réglage « Format de colis » posé quand le colis est vide
import { filigranePermis, filigraneIci } from '../abonnement/filigraneOffre.js';   // (21 déc.) le filigrane de VRM : Tout VRM seul
import { estIOS } from '../navigateurExtension.js';
import React from 'react';
import PlaceDossier from './PlaceDossier.jsx';   // (8 déc., cases-fixes) la place de la rangée pendant l'arrivée du module
import { Feuille, Groupe, Rangee, Bouton, Plaque, Vignette, Champ, Vide, useOrdinateur, Actions, Pourquoi, Pastille, EnteteArticle, Glyphe, LigneAlerte, IconeV3 } from '../natif/index.js';
import { tr } from '../i18n/index.js';
import { dossierEnAttente, descriptionAvecReference, texteReference, itemIdDuLien, repondre, CLE_FICHES, CLE_REPONSES, CLE_MARQUER,
  produitVcDuLien, lienVcEnAttente, propositionsAutresSites, etatsSitesFiche, SITES_EA, fichesOuvertes, liaisonsParMarque } from '../enAttente.js';
import { originesReprise, annoncesAReprendre, fichesDeReprise, annoncesEnDouble } from './reprise.js';
import { propositionsRepublier, libelleRepublier, prendreRepublierAilleurs } from './republierAilleurs.js';   // (24 déc.) republier sur un autre compte
import { CLE_ROLES_COMPTES } from '../rolesComptes.js';
import { useComptesBloques } from '../compteBloqueEtat.js';   // (29 nov., en-attente-3) les comptes bloqués PROUVÉS (src/compteBloque.js)
import { LogoSite } from '../natif/LogoSite.jsx';   // (29 nov., en-attente-2) le logo de chaque site sur la fiche
import { lireAConfirmer, ecouterAConfirmer } from './store.js';
import { BoutonExtension } from '../BoutonExtension.jsx';
// (30 nov., publier-achat-prixmini) Avant de publier : « Relier à un achat », « Prix minimum accepté » (src/publier/) ; et
// « Autres sites » : Leboncoin / Vestiaire mis en FILE, publiés un à la fois par l'extension (src/enAttente/fileAussi.js).
import { BlocAvantPublier, reglagesOffres } from '../publier/AvantPublier.jsx';
import { demandeRelierFiche } from '../relierAttente.js';   // (2 déc., lot relier-attente) « Relier à un achat » ⇒ Relier, CET article, « Pas encore en ligne »
import { ecritureMini, ficheAvecSaisie } from '../publier/avantPublier.js';
import PhotosAvantPublier from '../qualite/PhotosAvantPublier.jsx';   // (23 déc., ext-qualite) photos sombres, floues ou petites
import { patchDelier, opPrixParNumDelier } from '../relierAutreAchat.js';   // (1er déc.) « Relié » ⇒ délier (confirmé)
import { useFileAussi } from './fileAussiApp.js';
import { filtrerVisibles } from '../plateformesVisibles.js';
import { estPropose, parmiProposes } from '../plateformesOuvertesApp.js';   // (27 déc., Julien) seuls les sites proposés
import { bleamDe } from '../reglagesAutoLigne.js';
import { phraseRefusFile } from '../filigranePhrase.js';   // (1er janv. 2027) un envoi arrêté par le filigrane se dit
import { FA_SITES, FA_SITES_AUSSI, faCle } from './fileAussi.js';
import { resumePublication } from '../atelier/publier.js';   // (14 déc., publier-article) l'état d'une publication lancée, d'un mot
import { partir, issueTache, NOM_SITE_VOYAGE } from '../natif/voyage.js';   // (3 déc., animations-voyage) l'article voyage vers le site, PROUVÉ seulement
import { relierDeux } from '../natif/relier-anim.js';   // (3 déc., animations-voyage) deux articles qui se relient, après l'écriture
import './en-attente.css';
// (21 déc., nouvel-article) le parcours guidé de « Nouvel article » : étapes, analyse animée, tous les champs.
import { Etapes, ChampsDetails, ChampsPrix, Pli } from './FicheGuidee.jsx';
import { LimiteIa } from '../abonnement/IaHorsOffre.jsx';
// (23 déc., nouvel-article-anime) le robot qui remplit sous ses yeux, la galerie de toutes les photos, le brouillon qui reprend.
import SourcesPhotos from './SourcesPhotos.jsx';
import { NePlusDemander, ConfirmerPrix } from './QuestionPrix.jsx';   // (23 déc., article-pilote) ; (24 déc., ia-prix-propose) « Publier à ce prix ? »
import { validerPrixIA, confirmationPrix, publicationPermise } from '../publier/prixIA.js';   // (24 déc.) le prix choisi par l'IA, confirmé avant de publier
import { Galerie, PhotosPerdues, BarreRobot } from './Remplissage.jsx';
import { FermeAuRetourUi } from '../ui/retour.jsx';
import { IaClair } from '../ia/IaClair.jsx';   // (27 déc.) ce que l'IA fait, dit partout pareil
import { fileRobot, prochainChamp, rythme } from './robotRemplit.js';
import { lireBrouillon, ecrireBrouillon, effacerBrouillon, brouillonUtile, garderPhotos, lirePhotos, trierPhotosBrouillon, etapeDeReprise } from './brouillonNa.js';
import { fourchetteVue, texteAPublier, motsDeLigne } from '../publier/annonceVinted.js';
import PublierMain from '../publier/PublierMain.jsx';
import FinPublication from '../publier/FinPublication.jsx';   // (22 déc.) « dès que mon ordinateur est connecté », programmer, à la main
import { numerosVendus, ventesPourPrix } from '../publier/annonceLecture.js';
import SuggestionChrome from '../publier/SuggestionChrome.jsx';
import { BoutonDictee, CarteDefauts, PrixPropose, PretAPublier, CompleterIA } from '../publier/AnnonceAutonome.jsx';   // (22 déc.) l'annonce autonome
import { lireDictee, poserDictee } from '../publier/dictee.js';
import { ChoixEtatIA, RepereDefaut, useEtatIA } from '../publier/ChoixEtatIA.jsx';   // (27 déc.) l'état de l'article : c'est lui qui décide
import { etatIAPour, etatApresChoix, lireEtatIA } from '../publier/etatChoisi.js';
import { deciderDefaut, incoherenceEtat, defautsEnAttente, phrasesGardees } from '../publier/defauts.js';
import { planAnnonce, concordent, vueApresAnalyse } from '../publier/autonomie.js';
import { prixDepart } from '../publier/prixDepart.js';
import { publierSeulDansOffre, publierSeulAllume, decisionPublierSeul, provenances, noterJournalSeul, CLE_JOURNAL_SEUL } from '../publier/publierSeul.js';   // (22 déc. soir) « Publier tout seul »
import { lireReglagesPublier, changerReglagePublier, CLE_PUBLIER_REGLAGES } from '../publier/reglagesPublier.js';
import { noterAccordPrix, proposerNePlusDemander, prixPoseSeulPermis, ouiVautPour } from '../publier/prixAccord.js';   // (23 déc., article-pilote) « Tu es d'accord avec ce prix ? »
import { reglageDetourage, detourerPhoto } from './detourParcours.js';   // (23 déc., article-pilote) le détourage local, SON choix
import { abonnementPublie } from '../abonnement/etatAbonnement.js';
import { conseilPhoto, mesurerImage } from '../publier/guidePhoto.js';
import { CLE_ACCOMPAGNEMENT, premiereFois as premiereFoisAcc, noterAccVu } from '../publier/publierMain.js';
import { CLE_LANGUE_SITE } from '../publier/langueAnnonce.js';
import { MARQUES_CONNUES } from '../publier/listes.js';
import { EcrireCommeMoi } from '../monStyle/MonStyle.jsx';   // (30 déc., creation-parfaite) le titre et la description écrits comme SES annonces
import { iaPermiseParOffre, ouvrirSession as iaOuvrir, demanderJSON as iaJSON, fermerSession as iaFermer, chromePermisIci } from '../iaNavigateur.js';   // (22 déc.) toutes les marques connues (dictée, étiquette)
import { CLE_SUGGESTION_CHROME, noterIA } from '../publier/suggestionChrome.js';
import { FondPropre, lireReglageSerie } from '../serie/FondPropre.jsx';   // (21 déc., publier-serie) « Fond propre » pour un article   // (21 déc., publier-refonte) le prix proposé : SES articles du même modèle
import LigneFiligraneOffre from '../abonnement/LigneFiligraneOffre.jsx';
import { InviteFiligrane } from '../reconnu/Decouverte.jsx';   // (27 déc.) la marque invisible, expliquée une fois
import { SectionSites } from '../publier/FicheSites.jsx';
import { manquesDepot } from '../depot/regles.js';
import { titreVinted as titreRegle, descriptionVinted as descriptionRegle, nomMarque } from '../publier/annonceVinted.js';   // (22 déc., annonce-complete) le titre au format Vinted, la description fidèle
// (3 déc., lot photos-parcours) Le parcours Photos → N° → Infos → Achat → Publier (règle pure) ; la frise, les pastilles, l'aperçu.
import { parcoursArticle } from './parcours.js';
import { Frise, Pastilles, Apercu } from './Parcours.jsx';
// (1er déc., rafale-plus) l'appareil photo de VRM en rafale et la grille des photos (ordre, couverture, état de chaque photo).
import { GrillePhotos, Preparation } from './Rafale.jsx';
// (9 déc., photos-guidees ; RETIRÉ le 12 déc., studio-qualite) l'appareil n'impose plus de vues (face, semelle, étiquette…) :
// VRM vend N'IMPORTE QUEL article (racine §2.11) ; les photos reviennent dans l'ordre de prise, la 1re = la couverture.
import { mouvementReduit } from '../natif/outils.js';
import { lireVignettesStudio } from './vignettes.js';
import { lazySur } from '../chargementSur.js';   // (30 nov.) un morceau qui rate : relancé, jamais l'app entière (audit-ouverture)
import { prEtat, prNPhotos } from '../publier/pretRobot.js';   // (15 déc.) « Prête » / « Il manque : la taille »
import { useCategoriesVinted } from '../publier/categoriesVinted.js';   // (15 déc.) la taille jugée sur la grille servie par Vinted
const PublierAussi = lazySur(() => import('./PublierAussi.jsx'));
// (2 déc., attente-photos) Les photos du dossier, modifiables dans la fiche : chargées avec la fiche, jamais au démarrage.
const PhotosArticle = lazySur(() => import('./PhotosArticle.jsx'));
const COURT_FA = { attente: 'attente', 'en-cours': 'enCours', fait: 'fait', 'a-choisir': 'aChoisir', 'pas-su': 'pasSu', annule: 'annule' };
const eurC = (c) => (Number.isSafeInteger(c) ? `${(c / 100).toFixed(c % 100 ? 2 : 0).replace('.', ',')} €` : '—');

const app = () => import('../App.jsx');
const lire = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (_) { return d; } };
// L'identifiant d'une annonce Leboncoin dans son lien (« leboncoin.fr/ad/baskets/2934567890 » ou « …/2934567890.htm »).
export function annonceLbcDuLien(texte) {
  const ids = new Set(); const re = /leboncoin\.fr\/(?:ad\/[a-z_]+|[a-z_]+)\/(\d{7,12})(?:\.htm)?(?![0-9])/gi; let m;
  while ((m = re.exec(String(texte || '')))) ids.add(m[1]);
  return ids.size === 1 ? [...ids][0] : null;
}

// (12 déc., studio-qualite) `lireEtat` vit dans src/enAttente/etat.js : le studio (src/atelier/Studio.jsx `PasEnLigne`) lit la MÊME règle.
import { lireEtatEnAttente as lireEtat } from './etat.js';

// Relier une fiche à SON annonce Leboncoin / Vestiaire (le lien collé, la proposition touchée, ou la MARQUE lue par
// l'extension — `par`). Les mêmes cartes et les mêmes refus pour les trois chemins. Rend { ok, msg } (msg : clé tr déjà rendue).
export function relierLbcFiche(M, f, adId, cle, par = 'lien') {
  const liens = M.load('vrm_lbc_liens', {}) || {};
  if (liens[adId] && cle(liens[adId]) !== cle(f.numero)) return { ok: false, msg: tr('ea.lienDejaPris', { n: liens[adId] }) };
  M.save('vrm_lbc_liens', { ...liens, [adId]: String(f.numero) }); M.emettreClesRelues(['vrm_lbc_liens']);
  M.modifierArticleEnAttente(f.id, { lienLbc: { adId, at: new Date().toISOString(), ...(par === 'marque' ? { par } : {}) }, posteAt: f.posteAt || new Date().toISOString() });
  return { ok: true, msg: tr('ea.lienLbc') };
}
export function relierVcFiche(M, f, productId, cle, par = 'lien') {
  const liens = M.vcCarte ? M.vcCarte('vrm_vc_liens') : (M.load('vrm_vc_liens', {}) || {});
  const x = lienVcEnAttente({ liens, numerosVc: M.vcCarte ? M.vcCarte('vrm_vc_numeros') : (M.load('vrm_vc_numeros', {}) || {}), productId, numero: f.numero, ficheId: f.id, cle });
  if (x.refus) return { ok: false, msg: x.refus === 'deja-relie' ? tr('ea.lienDejaPris', { n: x.numero }) : x.refus === 'numero-ailleurs' ? tr('ea.lienVcNumeroAilleurs', { n: f.numero }) : tr('ea.lienIllisible') };
  if (!x.deja) { if (M.vcPoser) M.vcPoser('vrm_vc_liens', x.liens); else M.save('vrm_vc_liens', x.liens); M.emettreClesRelues(['vrm_vc_liens']); }
  M.modifierArticleEnAttente(f.id, { lienVc: { productId, at: new Date().toISOString(), ...(par === 'marque' ? { par } : {}) }, posteAt: f.posteAt || new Date().toISOString() });
  return { ok: true, msg: tr('ea.lienVc') };
}
// (30 nov., marque-lue) Les MARQUES lues par l'extension sur SES annonces Leboncoin / Vestiaire relient seules (une identité,
// `liaisonsParMarque`). Rend le nombre de liaisons posées.
export async function relierParMarques(M, { lu = null } = {}) {
  const etat = lireEtat(M.load);
  const fiches = fichesOuvertes(etat.neuves).filter((f) => f.marquees && (!(f.lienLbc && f.lienLbc.adId) || !(f.lienVc && f.lienVc.productId) || !(f.ebayMarque && f.ebayMarque.itemId)));
  if (!fiches.length) return 0;
  let sites = lu;
  if (!sites) { try { sites = await (await import('./sites.js')).lireSitesArticle(M); } catch (_) { sites = null; } }
  if (!sites || !sites.marques) return 0;
  const vc = M.vcCarte ? M.vcCarte('vrm_vc_liens') : (M.load('vrm_vc_liens', {}) || {});
  const liaisons = liaisonsParMarque({ fiches, marquesSites: sites.marques, cle: etat.cle,
    relies: { leboncoin: M.load('vrm_lbc_liens', {}) || {}, vestiaire: vc || {} },
    presentes: { leboncoin: sites.leboncoin ? sites.leboncoin.ids : null, vestiaire: sites.vestiaire ? sites.vestiaire.ids : null, ebay: sites.ebayIds instanceof Set ? sites.ebayIds : null } });
  let n = 0;
  for (const x of liaisons) {
    const f = (M.load(CLE_FICHES, {}) || {})[x.fiche.id] || x.fiche;
    // (9 déc., filigrane-v2) eBay : l'annonce reconnue par SA marque est notée sur la fiche (aucune carte de lien eBay ;
    // une annonce déjà reliée à une AUTRE fiche par sa marque n'est jamais reprise).
    if (x.site === 'ebay') {
      const prise = Object.values(M.load(CLE_FICHES, {}) || {}).some((g) => g && g.id !== f.id && g.ebayMarque && String(g.ebayMarque.itemId) === String(x.id));
      if (prise || (f.ebayMarque && f.ebayMarque.itemId)) continue;
      M.modifierArticleEnAttente(f.id, { ebayMarque: { itemId: String(x.id), at: new Date().toISOString(), par: 'marque' }, posteAt: f.posteAt || new Date().toISOString() });
      n++; continue;
    }
    const r = x.site === 'leboncoin' ? relierLbcFiche(M, f, x.id, etat.cle, 'marque') : relierVcFiche(M, f, x.id, etat.cle, 'marque');
    if (r.ok) n++;
  }
  return n;
}

// `deps` : ce que l'app fournit (load, save, emettreClesRelues, cleNum, STUDIO_BASE, creerArticleEnAttente,
// modifierArticleEnAttente) — par défaut le module App, chargé une fois ; le banc passe les siens (base inventée).
// (1er déc., rafale-plus — Julien : « quand je touche +, je dois retrouver mes N° en attente ») Le nombre de la rangée du dossier,
// par la MÊME règle que la rangée (la feuille du « + » l'affiche : src/enAttente/Nouveau.jsx). Rend un nombre.
export function compterEnAttente(load) {
  const etat = lireEtat(load); const aConf = lireAConfirmer();
  const conf = [...(aConf.annonces || []), ...(aConf.ventes || [])];
  const ficheConf = new Set(conf.flatMap((x) => (x.candidats || []).map((c) => String(c.fiche.id))));
  const d = dossierEnAttente(etat.neuves, { portes: etat.portes, aConfirmer: ficheConf, reconnues: etat.reconnues, cle: etat.cle });
  return d['a-confirmer'].length + d['a-poster'].length + d['pas-vue'].length;
}

// `seul` (1er déc., rafale-plus) : la feuille du dossier SEULE, ouverte, sans la rangée (montée par la coque depuis le « + »).
export default function DossierEnAttente({ deps = null, seul = false, onFermerSeul = null }) {
  const [M, setM] = React.useState(deps);
  const ordiEA = useOrdinateur();   // (8 déc., maquette v3) la ligne d'alerte au téléphone
  const [, maj] = React.useReducer((x) => x + 1, 0);
  const [ouvert, setOuvert] = React.useState(() => !!seul || (!seul && !!rouvrirFraiche()));
  const [rouvrir, setRouvrir] = React.useState(() => (seul ? '' : rouvrirFraiche()));   // (2 déc.) la fiche à rouvrir au retour de Relier
  React.useEffect(() => {
    const fermer = () => { setOuvert(false); if (seul && onFermerSeul) onFermerSeul(); };
    const rouvre = () => { if (seul) return; const id = rouvrirFraiche(); if (id) { setOuvert(true); setRouvrir(id); } };
    window.addEventListener('vrm:ea-fermer', fermer); window.addEventListener('vrm:ea-rouvrir', rouvre);
    return () => { window.removeEventListener('vrm:ea-fermer', fermer); window.removeEventListener('vrm:ea-rouvrir', rouvre); };
  }, [seul]); // eslint-disable-line react-hooks/exhaustive-deps
  const [aConf, setAConf] = React.useState(lireAConfirmer());
  const cbTete = (deps && deps.useComptesBloques ? deps.useComptesBloques : useComptesBloques)();   // (en-attente-3) un compte bloqué se dit sur la rangée
  React.useEffect(() => { if (deps) return undefined; let vivant = true; app().then((m) => { if (vivant) setM(m); }); return () => { vivant = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // (30 nov., marque-lue) Une marque LUE sur SES annonces Leboncoin / Vestiaire relie seule (une fois par ouverture d'Annonces).
  React.useEffect(() => { if (!M) return undefined; let vivant = true; relierParMarques(M).then((n) => { if (vivant && n) maj(); }, () => {}); return () => { vivant = false; }; }, [M]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    const off = ecouterAConfirmer((e) => setAConf(e));
    const f = (e) => { const k = e && e.detail && e.detail.k; if (!k || k === CLE_FICHES || k === CLE_REPONSES || k === 'vinted_annonce_numeros' || k === 'vinted_sale_overrides' || k === 'vrm_lbc_liens' || k === 'vrm_vc_liens') maj(); };
    window.addEventListener('vrm:save', f); window.addEventListener('vrm:en-attente', maj);
    // Un lien PARTAGÉ vers VRM (Android : Partager → VRM, `share_target`) : ?enattente=lien&lien=<id>
    let lienPartage = null;
    try { const u = new URL(window.location.href); if (u.searchParams.get('enattente') === 'lien') { lienPartage = u.searchParams.get('lien') || ''; setOuvert(true); } } catch (_) {}
    if (lienPartage) window.__vrmLienPartage = lienPartage;
    return () => { off(); window.removeEventListener('vrm:save', f); window.removeEventListener('vrm:en-attente', maj); };
  }, []);
  if (!M) return seul ? null : <PlaceDossier/>;
  const etat = lireEtat(M.load);
  const enAttenteConf = [...(aConf.annonces || []), ...(aConf.ventes || [])];
  const ficheConf = new Set(enAttenteConf.flatMap((x) => (x.candidats || []).map((c) => String(c.fiche.id))));
  const d = dossierEnAttente(etat.neuves, { portes: etat.portes, aConfirmer: ficheConf, reconnues: etat.reconnues, cle: etat.cle });
  const total = d['a-confirmer'].length + d['a-poster'].length + d['pas-vue'].length;
  const nBloques = cbTete && cbTete.bloques instanceof Set ? cbTete.bloques.size : 0;
  const sous = enAttenteConf.length ? tr('ea.rangee.aConfirmer', { n: enAttenteConf.length }) : nBloques ? tr('ea.rangee.bloque', { n: nBloques })
    : d['pas-vue'].length ? tr('ea.rangee.pasVues', { n: d['pas-vue'].length }) : total ? tr('ea.rangee.aPoster', { n: d['a-poster'].length }) : '';   // (8 déc., moins-de-phrases) vide ⇒ le titre seul (avant : « Crée l’article, poste-le du téléphone »)
  if (seul) return <Dossier M={M} ouvert={ouvert} onFermer={() => { setOuvert(false); if (onFermerSeul) onFermerSeul(); }} d={d} conf={enAttenteConf} etat={etat} maj={maj}/>;
  // (12 déc., onglets-justes P20 — « En attente de publication › » au-dessus de « Rien à publier ») Rien en attente, rien à
  // confirmer, aucun compte bloqué : la rangée ne dit rien et n'ouvre qu'un dossier vide — elle se tait (le nouvel article
  // se crée par « Publier un article » et le « + »).
  if (!total && !nBloques && !enAttenteConf.length && !ouvert) return null;
  // (8 déc., maquette v3 de Julien) Au téléphone : UNE ligne d'alerte v3 — « 4 en attente · compte bloqué · Voir › » — à la place de
  // la rangée ; le dossier (la feuille) est le même. L'ordinateur garde la rangée.
  if (!ordiEA) return (
    <>
      <LigneAlerte icone={<IconeV3 nom="horloge"/>} texte={[total ? tr('ea.v3.n', { n: total }) : tr('ea.titre'), nBloques ? tr('ea.v3.bloque') : enAttenteConf.length ? tr('ea.v3.aConfirmer', { n: enAttenteConf.length }) : ''].filter(Boolean).join(' · ')}
        onClick={() => setOuvert(true)} attrs={{ 'data-ea-dossier': String(total), 'data-ea-confirmer': String(enAttenteConf.length), 'data-ea-ouvrir': '' }}/>
      <Dossier M={M} ouvert={ouvert} onFermer={() => setOuvert(false)} d={d} conf={enAttenteConf} etat={etat} maj={maj} rouvrir={rouvrir} onRouvert={() => setRouvrir('')}/>
    </>
  );
  return (   // (27 déc.) « 9 à poster · 9 » : le même nombre une seule fois (§7)
    <>
      <Groupe attrs={{ 'data-ea-dossier': String(total), 'data-ea-confirmer': String(enAttenteConf.length) }}>
        <Rangee titre={tr('ea.titre')} sousTitre={sous} ton={enAttenteConf.length || nBloques ? 'ambre' : 'neutre'} valeur={total && !(sous && total === d['a-poster'].length && !enAttenteConf.length && !nBloques) ? String(total) : null} fin="chevron"
          onClick={() => setOuvert(true)} attrs={{ 'data-ea-ouvrir': '' }}/>
      </Groupe>
      <Dossier M={M} ouvert={ouvert} onFermer={() => setOuvert(false)} d={d} conf={enAttenteConf} etat={etat} maj={maj} rouvrir={rouvrir} onRouvert={() => setRouvrir('')}/>
    </>
  );
}

const PAR = { lien: 'ea.par.lien', reference: 'ea.par.reference', marque: 'ea.par.marque', toucher: 'ea.par.toucher' };
// (en-attente-design) Les mêmes, sans le N° (la plaque le porte déjà : un nombre ne s'écrit pas deux fois).
const PAR_COURT = { lien: 'ea.parCourt.lien', reference: 'ea.parCourt.reference', marque: 'ea.parCourt.marque', toucher: 'ea.parCourt.toucher' };

function Dossier({ M, ouvert, onFermer, d, conf, etat, maj, rouvrir = '', onRouvert = null }) {
  const [creer, setCreer] = React.useState(false);
  // (29 nov., en-attente-3) Les comptes Vinted BLOQUÉS prouvés (« Reprendre ses annonces ») et ceux relus « actifs » qui ont
  // des reprises (« Annonces en double »). Pas su ⇒ rien.
  const cb = (M.useComptesBloques || useComptesBloques)();
  const [reprise, setReprise] = React.useState('');
  const [ouInit, setOuInit] = React.useState(null);   // (24 déc., compte-bloque-republier) la cible pré-remplie de la reprise
  const [noms, setNoms] = React.useState({});
  const [comptesL, setComptesL] = React.useState(undefined);   // les comptes Vinted reliés : undefined en cours · null pas su · liste
  React.useEffect(() => { if (!ouvert) return undefined; let vivant = true;
    import('./sites.js').then((m) => m.lireComptesVintedEA(M)).then((l) => { if (!vivant) return; setComptesL(Array.isArray(l) ? l : null); if (Array.isArray(l)) setNoms(Object.fromEntries(l.map((c) => [String(c.uid), c.nom]))); }, () => { if (vivant) setComptesL(null); });
    return () => { vivant = false; }; }, [ouvert]); // eslint-disable-line react-hooks/exhaustive-deps
  const labels = M.load('vinted_account_labels', {}) || {};
  const nomDe = (uid) => labels[uid] || noms[uid] || tr('ea.bloque.compteN', { uid });
  const bloques = [...(cb && cb.bloques instanceof Set ? cb.bloques : [])].sort();
  // (24 déc., compte-bloque-republier — Julien : « quand ton compte est bloqué, propose de republier toutes les annonces sur un autre
  // compte ») Bloqué, restreint ou suspendu ET un autre compte vendeur relié ⇒ UN geste « Republier mes N annonces sur X » qui ouvre
  // la reprise pré-remplie (src/enAttente/republierAilleurs.js). Aucun autre compte ⇒ pas de geste (un bloqué garde « Reprendre »).
  const props = propositionsRepublier({ etats: cb && cb.etats, comptes: Array.isArray(comptesL) ? comptesL.map((c) => ({ ...c, nom: labels[c.uid] || c.nom })) : comptesL,
    caches: M.load('vinted_accounts_hidden', []) || [], roles: M.load(CLE_ROLES_COMPTES, {}) || {} });
  const propDe = Object.fromEntries(props.map((p) => [p.uid, p]));
  const horsService = [...new Set([...bloques, ...props.map((p) => p.uid)])].sort();
  const [nAilleurs, setNAilleurs] = React.useState({});   // { [uid]: nombre d'articles repris (même règle que la feuille) | null pas su }
  const cleProps = props.map((p) => p.uid).join(',');
  React.useEffect(() => { if (!ouvert || !cleProps) return undefined; let vivant = true;
    import('./sites.js').then((m) => Promise.all(cleProps.split(',').map((uid) => m.lireAnnoncesCompteEA(M, uid, { pages: false }).then((x) => [uid, x], () => [uid, null]))))
      .then((l) => { if (!vivant) return; const ouv = fichesOuvertes(M.load(CLE_FICHES, {}) || {}); const nums = M.load('vinted_annonce_numeros', {}) || {};
        setNAilleurs(Object.fromEntries(l.map(([uid, x]) => [uid, x && Array.isArray(x.presentes) ? annoncesAReprendre({ annonces: x.presentes, numeros: nums, pages: null, ouvertes: ouv }).filter((a) => !a.raison).length : null]))); }, () => {});
    return () => { vivant = false; }; }, [ouvert, cleProps]); // eslint-disable-line react-hooks/exhaustive-deps
  // Le geste de la carte de la coque (src/CompteBloque.jsx) : la reprise s'ouvre seule, pré-remplie, une fois.
  React.useEffect(() => { if (!ouvert) return; const dm = prendreRepublierAilleurs(); if (dm) { setOuInit(dm.cible ? { site: 'vinted', compte: dm.cible } : null); setReprise(dm.uid); } }, [ouvert]);
  const ouvrirReprise = (uid) => { const p = propDe[uid]; setOuInit(p && p.cible ? { site: 'vinted', compte: p.cible } : null); setReprise(uid); };
  const repris = new Set(Object.values(etat.neuves).filter((f) => f && f.reprise && f.reprise.uid).map((f) => String(f.reprise.uid)));
  const actifs = Object.entries((cb && cb.etats) || {}).filter(([uid, e]) => e && e.etat === 'actif' && repris.has(String(uid))).map(([uid]) => uid).sort();
  const [fiche, setFiche] = React.useState(null);
  // (2 déc., lot relier-attente) Parti vers Relier : la fiche se ferme ; revenu : elle se rouvre (par SON identifiant).
  React.useEffect(() => { const f = () => setFiche(null); window.addEventListener('vrm:ea-fermer', f); return () => window.removeEventListener('vrm:ea-fermer', f); }, []);
  React.useEffect(() => { if (!rouvrir) return; const x = etat.neuves && etat.neuves[rouvrir]; if (x) setFiche(x); try { window.__vrmEaRouvrir = null; } catch (_) {} if (onRouvert) onRouvert(); }, [rouvrir]); // eslint-disable-line react-hooks/exhaustive-deps
  const [vignettes, setVignettes] = React.useState({});
  const [dit, setDit] = React.useState(null);
  React.useEffect(() => { if (!dit) return undefined; const t = setTimeout(() => setDit(null), 5000); return () => clearTimeout(t); }, [dit]);
  const toutes = [...d['a-confirmer'], ...d['a-poster'], ...d['pas-vue'], ...d.reconnue];
  const cleVig = toutes.map((f) => f.numero).join(',');
  React.useEffect(() => {
    if (!ouvert || !toutes.length) return undefined;
    let vivant = true;
    lireVignettes(M, toutes.map((f) => f.numero)).then((v) => { if (vivant && v) setVignettes((o) => ({ ...o, ...v })); });
    return () => { vivant = false; };
  }, [ouvert, cleVig]); // eslint-disable-line react-hooks/exhaustive-deps
  // (2 déc., attente-photos) Une couverture changée dans la fiche (src/enAttente/PhotosArticle.jsx) : la vignette de la rangée suit.
  React.useEffect(() => { const f = (e) => { const d = e && e.detail; if (d && d.cle) setVignettes((o) => ({ ...o, [d.cle]: d.img || '' })); };
    window.addEventListener('vrm:ea-couverture', f); return () => window.removeEventListener('vrm:ea-couverture', f); }, []);
  const repondreA = (cible, choix, ficheId) => {
    M.save(CLE_REPONSES, repondre(M.load(CLE_REPONSES, {}) || {}, cible, choix, ficheId));
    M.emettreClesRelues([CLE_REPONSES]);
    try { window.dispatchEvent(new CustomEvent('vrm:en-attente')); } catch (_) {}
    setDit({ id: Date.now(), message: choix === 'oui' ? tr('ea.conf.relie') : tr('ea.conf.aucune') });
    maj();
  };
  const vig = (f) => vignettes[etat.cle(f.numero)] || (Array.isArray(f.photosOrigine) && f.photosOrigine[0]) || '';
  // (29 nov., en-attente-design) Une rangée = la photo, le N°, le titre, UN état court, le prix à droite (d'un coup d'œil).
  // (1er déc., rafale-plus) « · 7 photos » : le nombre posé sur la fiche à sa création (`depot.photos`) ; pas su ⇒ rien.
  const nPh = (f) => (f && f.depot && Array.isArray(f.depot.photos) && f.depot.photos.length ? f.depot.photos.length : 0);
  // (3 déc., lot photos-parcours) Où en est chaque article : cinq pastilles (Photos · N° · Infos · Achat · Publier), src/enAttente/parcours.js.
  const coutsSaisis = M.load('vinted_buyprice_by_num', {}) || {};
  const parcoursDe = (f) => parcoursArticle(ficheAvecSaisie(f, coutsSaisis, etat.cle), { reconnue: f._etat === 'reconnue', nPhotos: vig(f) ? 1 : 0 });
  // (14 déc., publier-article) Une publication lancée (ou enregistrée pour plus tard) se lit sur la rangée : son état d'un mot.
  const FAd = useFileAussi(M);
  const resume = (f) => (f && f.atelierPub && f.atelierPub.lance ? resumePublication(f, FAd.taches, etat.cle) : '');
  // (15 déc., publier-prepare-robot) « FICHE PRÊTE À 100 % » : sur un article pas encore posté, « Prête » ou « Il manque : la taille »
  // (src/publier/pretRobot.js `prEtat`, la MÊME règle que le panneau et le robot) ; toucher un « Il manque » ouvre la fiche SUR ce champ.
  // La taille se juge sur la GRILLE servie par Vinted pour SA catégorie (`vinted_tailles_{id}`) : sans taille ⇒ rien à demander,
  // une grille lue ⇒ une de ses tailles, pas encore lue ⇒ la taille saisie (jamais devinée). La même lecture que le panneau.
  const CV = useCategoriesVinted(d['a-poster'].map((f) => f && f.categorie).filter(Boolean));
  const pretDe = (f) => (f._etat === 'a-poster' && !resume(f) ? prEtat(f, prNPhotos(f) || nPh(f), CV.grilleDe(f.categorie) || null) : null);
  const ouvrirSurChamp = async (f, champ) => { try { const { ouvrirAtelierVente } = await import('../atelier/ouvrir.js'); ouvrirAtelierVente({ ficheId: f.id, vue: champ === 'prix' ? 'ou-vendre' : 'publier', champ }); if (onFermer) onFermer(); } catch (_) { setFiche(f); } };
  const rangeeFiche = (f, sousTitre0, ton0 = 'neutre') => { const rs = resume(f); const pe = pretDe(f);
    const sousTitre = rs ? tr('atvp.resume.' + rs + (rs === 'robot' && estIOS() ? 'Tel' : '')) : pe ? (pe.prete ? tr('ea.pret.prete') : tr('ea.pret.manque', { l: tr('ea.pret.champ.' + pe.premier) })) : sousTitre0;
    const ton = rs === 'geste' ? 'ambre' : rs ? 'neutre' : pe ? (pe.prete ? 'neutre' : 'ambre') : ton0; return (
    <Rangee key={f.id} titre={f.titre || tr('ea.sansTitre')} sousTitre={nPh(f) ? `${sousTitre} · ${tr('ea.raf.nPhotos', { n: nPh(f) })}` : sousTitre} ton={ton} plaque={<Plaque numero={f.numero}/>}
      pastilleSous={<Pastilles parcours={parcoursDe(f)}/>}
      valeur={f.prix ? eur(f.prix) : null} vignette={<Vignette src={vig(f)} taille={44}/>} fin="chevron" onClick={() => (pe && !pe.prete ? ouvrirSurChamp(f, pe.premier) : setFiche(f))}
      attrs={{ 'data-ea-fiche': f.numero, 'data-ea-etat': f._etat || '', 'data-ea-publication': rs || undefined, 'data-ea-pret': pe ? (pe.prete ? '1' : pe.premier) : undefined }}/>
  ); };
  const dossierVide = !conf.length && !toutes.length && !horsService.length;
  return (
    <>
      {/* (14 déc., audit visuel #16) Dossier VIDE : la feuille prend la hauteur de son contenu (« Aucun article en attente » + « Nouvel
          article »), plus une fenêtre de 600 px vide à l'ordinateur ; pleine dès qu'il y a une fiche (la clé la remonte au bon palier). */}
      <Feuille key={dossierVide ? 'vide' : 'plein'} ouverte={ouvert} onFermer={onFermer} titre={tr('ea.titre')} detente={dossierVide ? 'auto' : 'pleine'} attrs={{ 'data-ea-feuille': '', 'data-ea-vide': dossierVide ? '' : undefined }}
        pied={<>{dit ? <p className="ea-dit" role="status" key={dit.id} data-ea-dit="">{dit.message}</p> : null}
          <Bouton variante="plein" large icone={<Glyphe nom="plus" taille={20}/>} onClick={() => setCreer(true)} attrs={{ 'data-ea-nouveau': '' }}>{tr('ea.nouveau')}</Bouton></>}>
        {horsService.length ? <>
          <Groupe titre={tr(props.length ? 'ea.autreCompte.groupe' : 'ea.bloque.titre')} attrs={{ 'data-ea-bloques': String(horsService.length) }}>
            {horsService.map((uid) => { const p = propDe[uid];
              if (!p) return <Rangee key={uid} icone={<Glyphe nom="lock" taille={22}/>} titre={tr('ea.bloque.reprendreCourt', { nom: nomDe(uid) })} sousTitre={tr('ea.bloque.sousCourt')} ton="ambre" fin="chevron"
                onClick={() => ouvrirReprise(uid)} attrs={{ 'data-ea-reprendre': uid }}/>;
              const n = nAilleurs[uid]; const lib = libelleRepublier({ n: typeof n === 'number' ? n : null, cibles: p.cibles });
              return <Rangee key={uid} icone={<Glyphe nom="restore" taille={22}/>} titre={tr(lib.cle, lib.params)} sousTitre={tr('ea.autreCompte.sous.' + p.sorte, { nom: nomDe(uid) })} ton="ambre" fin="chevron"
                onClick={() => ouvrirReprise(uid)} attrs={{ 'data-ea-reprendre': uid, 'data-ea-republier-ailleurs': uid, 'data-ea-autre-cible': p.cible || '*', 'data-ea-autre-n': typeof n === 'number' ? String(n) : '' }}/>; })}
          <Pourquoi>{tr(props.length ? 'ea.autreCompte.pied' : 'ea.bloque.pied')}</Pourquoi></Groupe>
        </> : null}
        {ouvert && actifs.length ? <EnDouble M={M} uids={actifs} etats={cb.etats} nomDe={nomDe}/> : null}
        {conf.length ? <Groupe titre={tr('ea.g.aConfirmer')} attrs={{ 'data-ea-g': 'a-confirmer' }}>
          {conf.map((x) => (
            <div key={x.cible} className="ea-conf" data-ea-cible={x.cible}>
              <Rangee titre={tr(x.sorte === 'vente' ? 'ea.conf.venteCourt' : 'ea.conf.annonceCourt')} sousTitre={x.titre || tr('ea.sansTitre')} ton="ambre"
                vignette={<Vignette src={x.photo || ''} taille={56}/>} className="ea-question"/>
              {(x.candidats || []).map((c) => (
                <Rangee key={c.fiche.id} titre={tr('ea.conf.cest')} sousTitre={[c.distance != null && c.distance <= 13 ? tr('ea.conf.photoProcheMaj') : '', c.fiche.titre || ''].filter(Boolean).join(' · ')}
                  plaque={<Plaque numero={c.fiche.numero}/>} vignette={<Vignette src={vig(c.fiche)} taille={56}/>} fin="chevron"
                  onClick={() => repondreA(x.cible, 'oui', c.fiche.id)} attrs={{ 'data-ea-oui': c.fiche.numero }}/>
              ))}
              <Rangee titre={tr('ea.conf.aucuneBouton')} sousTitre={tr('ea.conf.aucuneSous')} icone={<Glyphe nom="close" taille={22}/>} onClick={() => repondreA(x.cible, 'non')} attrs={{ 'data-ea-non': x.cible }}/>
            </div>
          ))}
          <Pourquoi>{tr('ea.conf.pied')}</Pourquoi>
        </Groupe> : null}
        {d['a-poster'].length ? <Groupe titre={tr('ea.g.aPoster')} attrs={{ 'data-ea-g': 'a-poster' }}>{d['a-poster'].map((f) => rangeeFiche({ ...f, _etat: 'a-poster' }, tr('ea.etat.aPoster')))}</Groupe> : null}
        {d['a-confirmer'].length ? <Groupe titre={tr('ea.g.proposees')} attrs={{ 'data-ea-g': 'proposees' }}>{d['a-confirmer'].map((f) => rangeeFiche({ ...f, _etat: 'a-confirmer' }, tr('ea.etat.aConfirmerCourt'), 'ambre'))}</Groupe> : null}
        {d['pas-vue'].length ? <Groupe titre={tr('ea.g.pasVues')} attrs={{ 'data-ea-g': 'pas-vue' }}>{d['pas-vue'].map((f) => rangeeFiche({ ...f, _etat: 'pas-vue' }, f.lien && f.lien.itemId ? tr('ea.etat.lienColleCourt') : tr('ea.etat.collerLien'), f.lien && f.lien.itemId ? 'neutre' : 'ambre'))}<Pourquoi>{tr('ea.g.pasVuesPied')}</Pourquoi></Groupe> : null}
        {d.reconnue.length ? <Groupe titre={tr('ea.g.reconnues')} attrs={{ 'data-ea-g': 'reconnue' }}>{d.reconnue.map((f) => rangeeFiche({ ...f, _etat: 'reconnue' }, f._reconnue && PAR_COURT[f._reconnue.par] ? tr(PAR_COURT[f._reconnue.par]) : tr('ea.etat.reconnueCourt')))}</Groupe> : null}
        {dossierVide ? <Vide icone={<Glyphe nom="box" taille={40}/>} phrase={tr('ea.vide')} detail={tr('ea.videDetailCourt')}/> : null}
      </Feuille>
      <Creer M={M} ouverte={creer} onFermer={() => setCreer(false)} onCree={(f) => { setCreer(false); maj(); setFiche(f); }}/>
      <Reprendre M={M} uid={reprise} ouInitial={ouInit} nom={reprise ? nomDe(reprise) : ''} onFermer={() => setReprise('')} onFait={(n) => { setReprise(''); maj(); setDit({ id: Date.now(), message: tr('ea.reprise.fait', { n }) }); }}/>
      <Article M={M} f={fiche ? (etat.neuves[fiche.id] || fiche) : null} vignette={fiche ? vig(fiche) : ''} etat={etat} onFermer={() => setFiche(null)} maj={maj}
        aConfirmerVinted={!!(fiche && conf.some((x) => (x.candidats || []).some((c) => String(c.fiche.id) === String(fiche.id))))}/>
    </>
  );
}

// La 1re photo de chaque N° : src/enAttente/vignettes.js (partagée avec l'étagère du Stock).
const lireVignettes = (M, numeros) => lireVignettesStudio(M.STUDIO_BASE, M.cleNum, numeros);

// ── « REPRENDRE SES ANNONCES » D'UN COMPTE BLOQUÉ (29 nov., en-attente-3, src/enAttente/reprise.js) ──────────────────
// Chaque annonce encore présente ⇒ un article « En attente » : N° INCHANGÉ, photos d'origine (adresses, telles quelles,
// aucune marque), titre, description, prix. Il choisit où republier. Rien n'est écrit avant SON toucher (le plein).
// (24 déc., compte-bloque-republier) `ouInitial` : la cible pré-remplie par « Republier mes N annonces sur X » — un choix
// proposé, qu'il peut changer ; rien n'est écrit avant SON toucher.
function Reprendre({ M, uid, nom, onFermer, onFait, ouInitial = null }) {
  const [lu, setLu] = React.useState(undefined);
  const [ou, setOu] = React.useState({ site: '', compte: '' });
  React.useEffect(() => { if (!uid) return undefined; let vivant = true; setLu(undefined); setOu(ouInitial && ouInitial.site ? { site: ouInitial.site, compte: String(ouInitial.compte || '') } : { site: '', compte: '' });
    import('./sites.js').then((m) => m.lireAnnoncesCompteEA(M, uid)).then((x) => { if (vivant) setLu(x || { presentes: null }); }, () => { if (vivant) setLu({ presentes: null }); });
    return () => { vivant = false; }; }, [uid]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!uid) return <Feuille ouverte={false} onFermer={onFermer} titre=""/>;
  const lignes = lu && Array.isArray(lu.presentes) ? annoncesAReprendre({ annonces: lu.presentes, numeros: M.load('vinted_annonce_numeros', {}) || {}, pages: lu.pages, ouvertes: fichesOuvertes(M.load(CLE_FICHES, {}) || {}) }) : [];
  const prets = lignes.filter((l) => !l.raison);
  const reprendre = () => {
    const r = M.reprendreAnnoncesEnAttente(fichesDeReprise(prets, { uid, ou }));
    if (!r || !r.ok) return tr('ea.reprise.refus.' + ((r && r.raison) || 'numeros'));
    onFait(r.n); return '';
  };
  const sous = (l) => l.raison ? tr('ea.reprise.raisonCourt.' + l.raison) : (l.photos.length === 1 ? tr('ea.reprise.nPhoto1') : tr('ea.reprise.nPhotos', { n: l.photos.length }));
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('ea.reprise.titre', { nom })} detente="pleine" attrs={{ 'data-ea-reprise': uid }}
      pied={<Bouton variante="plein" large indisponible={!prets.length} raison={lu === undefined ? tr('ea.site.lecture') : tr('ea.reprise.rien')} onClick={reprendre} attrs={{ 'data-ea-reprise-ok': String(prets.length) }}>{tr('ea.reprise.bouton', { n: prets.length })}</Bouton>}>
      <Groupe><Rangee icone={<Glyphe nom="restore" taille={22}/>} titre={tr('ea.reprise.chapo')} lignes={2} attrs={{ 'data-ea-reprise-explique': '' }}/>
        <Pourquoi>{[tr('ea.reprise.explique'), tr('ea.reprise.photosPied'), tr('ea.ou.pied')].join(' ')}</Pourquoi></Groupe>
      <ChoixOu M={M} ou={ou} onChange={setOu} sauf={uid} titre={tr('ea.ou.titreReprise')} pourquoi={false}/>
      {lu === undefined ? <Groupe><Rangee titre={tr('ea.site.lecture')}/></Groupe>
        : !Array.isArray(lu.presentes) ? <Vide phrase={tr('ea.reprise.pasLu')} detail={tr('ea.reprise.pasLuDetail')}/>
        : !lignes.length ? <Vide phrase={tr('ea.reprise.aucune')}/>
        : <><Groupe titre={tr('ea.reprise.annonces', { n: lignes.length })} attrs={{ 'data-ea-reprise-lignes': String(lignes.length) }}>
          {lignes.map((l) => <Rangee key={l.itemId} titre={l.titre || tr('ea.sansTitre')} sousTitre={sous(l)} ton={l.raison ? 'ambre' : 'neutre'} plaque={l.numero ? <Plaque numero={l.numero}/> : null}
            valeur={l.prix && !l.raison ? eur(l.prix) : null} vignette={<Vignette src={l.photos[0] || ''} taille={44}/>} className={l.raison ? 'ea-ecartee' : ''} attrs={{ 'data-ea-reprise-ligne': l.itemId, 'data-ea-reprise-raison': l.raison || 'ok' }}/>)}
        </Groupe></>}
    </Feuille>
  );
}

// ── « ANNONCES EN DOUBLE » : COMPTE DÉBLOQUÉ ENSUITE (29 nov., en-attente-3) ───────────────────────────────────────────
// Les annonces du compte relu « actif » dont la paire (même N° par identité) est en ligne ailleurs. « Supprimer » : SON
// toucher, confirmé, ouvre le panneau de l'extension sur CETTE annonce (§3 : jamais de suppression automatique).
const NOM_SITE_COURT = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire' };
function EnDouble({ M, uids, etats, nomDe }) {
  const [lus, setLus] = React.useState({});
  React.useEffect(() => { let vivant = true;
    import('./sites.js').then((m) => Promise.all(uids.map((uid) => m.lireAnnoncesCompteEA(M, uid, { pages: false }).then((x) => [uid, x && x.presentes], () => [uid, null]))))
      .then((l) => { if (vivant) setLus(Object.fromEntries(l)); }, () => {});
    return () => { vivant = false; }; }, [uids.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  const vcLiens = M.vcCarte ? M.vcCarte('vrm_vc_liens') : (M.load('vrm_vc_liens', {}) || {});
  const liste = uids.flatMap((uid) => annoncesEnDouble({ uid, etat: etats && etats[uid], presentes: lus[uid], fiches: M.load(CLE_FICHES, {}) || {}, numeros: M.load('vinted_annonce_numeros', {}) || {},
    lbcLiens: M.load('vrm_lbc_liens', {}) || {}, vcLiens }).map((x) => ({ ...x, uid })));
  if (!liste.length) return null;
  const supprimer = async (x) => {
    const ouvrir = M.ouvrirPanneau || (await import('../ouvrirPanneau.js')).ouvrirPanneau;
    const ok = ouvrir({ site: 'vinted', page: 'annonces', ids: [x.itemId], action: 'supprimer', compte: x.uid });
    return ok ? tr('ea.double.ouvert') : tr('ea.double.pasOuvert', { nom: nomDe(x.uid) });   // dit sous le bouton (jamais un toast caché derrière le plein)
  };
  const ailleurs = (x) => [...new Set(x.ou.map((o) => NOM_SITE_COURT[o.split(':')[0]]))].join(', ');
  return (
    <>
      <Groupe titre={tr('ea.double.titre')} attrs={{ 'data-ea-doubles': String(liste.length) }}>
        {liste.map((x) => <div key={x.uid + x.itemId} className="ea-conf" data-ea-double={x.itemId}>
          <Rangee titre={x.titre || tr('ea.sansTitre')} plaque={<Plaque numero={x.numero}/>} sousTitre={tr('ea.double.sousCourt', { ou: ailleurs(x) })} ton="ambre"
            note={tr('ea.double.compte', { nom: nomDe(x.uid) })}
            pied={<Bouton variante="destructif" ton="ambre" taille="compact" icone={<Glyphe nom="trash" taille={18}/>} confirmation={tr('ea.double.confirmer', { n: x.numero })} onClick={() => supprimer(x)} attrs={{ 'data-ea-double-supprimer': x.itemId }}>{tr('ea.double.supprimer')}</Bouton>}/>
        </div>)}
      <Pourquoi>{tr('ea.double.pied')}</Pourquoi></Groupe>
    </>
  );
}

// ── « OÙ LE PUBLIER » (29 nov., en-attente-2) ─────────────────────────────────────────────────────────────────────
// Un menu replié : « Pas encore choisi », chacun de ses comptes Vinted, Leboncoin, Vestiaire, eBay. `sauf` : un compte à ne
// pas proposer (le compte BLOQUÉ d'une reprise). Rien n'est écrit ici : le choix part avec la fiche.
// (1er janv. 2027) `direct` : rien de choisi ⇒ SES comptes et les sites sont là, un toucher suffit (plus « Pas encore choisi » à ouvrir d'abord).
export function ChoixOu({ M, ou, onChange, actif = true, sauf = '', titre = '', pourquoi = true, direct = false }) {
  const [ouvert, setOuvert] = React.useState(false);
  const [comptes, setComptes] = React.useState(undefined);
  React.useEffect(() => { if (!actif || comptes !== undefined) return undefined; let vivant = true;
    import('./sites.js').then((m) => m.lireComptesVintedEA(M)).then((l) => { if (vivant) setComptes(l || null); }, () => { if (vivant) setComptes(null); });
    return () => { vivant = false; }; }, [actif]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (!actif) setOuvert(false); }, [actif]);
  const lesComptes = (Array.isArray(comptes) ? comptes : []).filter((c) => String(c.uid) !== String(sauf));
  const options = [{ cle: '', site: '', compte: '', titre: tr('ea.ou.pasChoisi') },
    ...lesComptes.map((c) => ({ cle: 'v:' + c.uid, site: 'vinted', compte: c.uid, titre: tr('ea.ou.vinted', { nom: c.nom }) })),
    ...(lesComptes.length ? [] : [{ cle: 'vinted', site: 'vinted', compte: '', titre: 'Vinted' }]),
    { cle: 'leboncoin', site: 'leboncoin', compte: '', titre: 'Leboncoin' }, { cle: 'vestiaire', site: 'vestiaire', compte: '', titre: 'Vestiaire Collective' }, { cle: 'ebay', site: 'ebay', compte: '', titre: 'eBay' }].filter((o) => !o.site || estPropose(o.site) || o.site === ou.site);   // un choix déjà fait reste lisible
  const cleOu = ou.compte ? 'v:' + ou.compte : ou.site;
  const lib = (options.find((o) => o.cle === cleOu) || options[0]).titre;
  return (
    <><Groupe titre={titre || tr('ea.ou.titre')} attrs={{ 'data-ea-ou': cleOu || 'aucun' }}>
      {direct && !cleOu ? null : <Rangee titre={lib} icone={ou.site ? <LogoSite site={ou.site} taille={20}/> : <Glyphe nom="shop" taille={22}/>} fin={ouvert ? null : 'chevron'} onClick={() => setOuvert((x) => !x)} attrs={{ 'data-ea-ou-ouvrir': '' }}/>}
      {ouvert || (direct && !cleOu) ? options.filter((o) => o.cle !== cleOu).map((o) => (
        <Rangee key={o.cle || 'aucun'} titre={o.titre} icone={o.site ? <LogoSite site={o.site} taille={20}/> : null}
          onClick={() => { onChange({ site: o.site, compte: o.compte }); setOuvert(false); }} attrs={{ 'data-ea-ou-choix': o.cle || 'aucun' }}/>
      )) : null}
    {pourquoi ? <Pourquoi>{tr('ea.ou.pied')}</Pourquoi> : null}</Groupe></>
  );
}

// ── NOUVEL ARTICLE — « PRÉPARER MES PHOTOS » ──────────────────────────────────────────────────────────────────────
// (30 nov., marque-lue — Julien : « un onglet où je prépare mes photos […] je les mets dans un dossier à part à chaque fois et ça
// attribue à chaque fois un numéro ; ça modifie la photo pour que ça puisse reconnaître sur Vinted et sur toutes les plateformes ») :
// deux gestes au même niveau, « Prendre une photo » (l'appareil, plusieurs prises d'affilée s'ajoutent au même dossier) et
// « Choisir dans mes photos » (plusieurs d'un coup) ; « Réserver le N° » (`prochainLibre`, jamais un trou, jamais réattribué) ;
// `global` (le « + » de la barre, le Menu) : le N° réservé reste affiché, « Article suivant » ouvre un dossier neuf (nouveau N°).
// « Marquer mes photos » est ALLUMÉ tant qu'il ne l'a pas éteint (sa demande : la photo modifiée pour être reconnue).
// (1er déc., rafale-plus — Julien : « une rafale de 15 photos d'affilée, et après "Utiliser". Pouvoir les mettre dans l'ordre ») :
// « Prendre » ouvre l'appareil de VRM (src/enAttente/Rafale.jsx, repli : l'entrée fichier de l'appareil du téléphone) ; la grille
// range, retire, met en couverture ; chaque photo montre SON état réel (analyse, marque, enregistrement) jusqu'à la fiche.
export const marquerActif = (M) => { if (!filigranePermis()) return false; const r = M.load(CLE_MARQUER, null); return r && typeof r === 'object' && 'actif' in r ? !!r.actif : true; };
// (23 déc., créer-une-annonce) La prise de vue de l'onglet Photos (le Studio, src/atelier/Studio.jsx `Viseur`) — la MÊME, jamais une
// seconde caméra : chargée au geste seulement.
const ViseurStudio = lazySur(() => import('../atelier/Studio.jsx').then((m) => ({ default: m.ViseurGarde })));
const SEUIL_VRAC = 12;   // (23 déc.) au-delà : « Photos en vrac » (plusieurs articles)
const ETAPES_NA_ORDRE = ['photos', 'details', 'prix', 'ou'];
// Ce qui est à ranger : une photo ajoutée, retirée, déplacée, ou PRÊTE (sa version préparée se range aussi).
const signaturePhotos = (l) => (l || []).map((p) => p.cle + (p.img ? '+' : '')).join(',');
const blobDeDonnee = (d) => { const [t, b] = String(d).split(','); const s = atob(b || ''); const o = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return new Blob([o], { type: (/^data:([^;]+)/.exec(t) || [])[1] || 'image/jpeg' }); };
const CHAMPS_CHOIX = ['etat', 'couleur', 'couleur2', 'matiere', 'taille', 'colis'];
export function Creer({ M, ouverte, onFermer, onCree, global = false, appareil = false, fichiers = null }) {
  // [{ cle, source (Blob/File), apercu (URL), etat, img, empreinte, essai }] — l'état de CHAQUE photo (src/enAttente/Rafale.jsx `GrillePhotos`)
  const [photos, setPhotos] = React.useState([]);
  // (21 déc., nouvel-article — Julien : « prix d'achat, c'est débile », « il manque beaucoup de champs ») TOUS les champs de
  // l'annonce (ceux du formulaire de Vinted, src/depot/regles.js) ; plus AUCUN prix d'achat : il vient de l'achat RELIÉ
  // (src/prixAchatRecu.js, par identité), relié à la dernière étape.
  const [v, setV] = React.useState(() => ({ titre: '', marque: '', modele: '', categorie: '', catalogId: '', taille: '', etat: '', couleur: '', couleur2: '', matiere: '', description: '', prix: '', colis: '', sites: {} }));
  const refV = React.useRef(v); refV.current = v;
  // (21 déc.) Le PARCOURS : photos → détails → prix → où → prêt (« Étape 2 sur 5 · Les détails ») ; `marques` : les champs remplis
  // par VRM ('sur' | 'verifier', retiré dès qu'il écrit dedans) ; `an` : l'analyse des photos (annoncée, animée, puis son bilan).
  const [etape, setEtape] = React.useState('photos');
  // (27 déc., vers-ebay) L'étape la plus LOIN atteinte : les barres mènent à toute étape déjà vue, en arrière comme en avant ;
  // `perdues` : les photos du brouillon que l'appareil n'a plus (dites, à remettre).
  const [loin, setLoin] = React.useState('photos');
  const [perdues, setPerdues] = React.useState(0);
  const [marques, setMarques] = React.useState({});
  const [edite, setEdite] = React.useState({});   // (21 déc.) « Modifier » touché sur la description ou le titre proposés
  const AN0 = { etat: 'avant', mode: 'regles', trouves: [], montres: 0, bilan: null, dit: '', progres: null };
  const [an, setAn] = React.useState(AN0);
  const refAn = React.useRef(0);
  // (23 déc., nouvel-article-anime — Julien : « le robot qui remplit tout, en continuité », « qu'on puisse interrompre et qu'après
  // il puisse reprendre ») LE ROBOT : la file des VRAIES valeurs de l'analyse (src/enAttente/robotRemplit.js), écrites une à une
  // sous ses yeux. `touches` : les champs qu'IL a écrits (jamais réécrits) ; `pause` : il a touché un champ, le robot l'attend.
  const RB0 = { etat: 'attente', cle: '', texte: '', fait: 0, total: 0, pauseSur: '' };
  const [rb, setRb] = React.useState(RB0);
  const refCatVRM = React.useRef(''); const refCatSaisie = React.useRef(false);   // la catégorie posée par VRM (et non par lui)
  const refRb = React.useRef({ id: 0, file: [], touches: new Set(), faits: new Set(), refaire: new Set(), ecrits: [], pause: false, pauseSur: '', court: false, fin: null });
  const refProps = React.useRef({});          // ce que l'analyse a proposé, champ par champ (« Refaire ce champ »)
  const [reprise, setReprise] = React.useState(false);   // un brouillon a été repris à l'ouverture
  const refRestaure = React.useRef(false);
  // (22 déc., coût) LA 2e requête de l'IA en ligne (src/iaEnLigne.js `completer`) : gardée ici, lancée seulement par SON toucher.
  const refCompleter = React.useRef(null);
  const [compl, setCompl] = React.useState(null);
  const refDefile = React.useRef(null);
  // (29 nov., en-attente-2) « Où le publier ? » : un compte Vinted, ou Leboncoin / Vestiaire / eBay — rien = pas encore choisi.
  // La proposition « C'est celle-ci ? » ne regarde alors que CE compte / CE site (src/enAttente.js `candidatsEnAttente`).
  const [ou, setOu] = React.useState({ site: '', compte: '' });
  // (22 déc. soir, décision de Julien) « PUBLIER TOUT SEUL » (src/publier/publierSeul.js) : la décision prise à la fin de l'analyse
  // ({ geste: 'publier' | 'brouillon', champ, ou, prixSource }) ; `seulGo` : « Créer » lancé par VRM au rendu suivant (état frais) ;
  // `refEstime` : l'estimation de l'IA (règle 3 du prix : « à vérifier », jamais seule pour publier).
  const refSeul = React.useRef(null);
  const refOu = React.useRef(ou); refOu.current = ou;
  const [seul, setSeul] = React.useState(null);
  const [seulGo, setSeulGo] = React.useState(false);
  const refEstime = React.useRef(null);
  // (24 déc., ia-prix-propose — Julien : « l'IA choisit le prix et après ça demande confirmation, juste avant de publier ») `refPrixIA` :
  // l'estimation de l'IA (src/publier/prixIA.js : { estimation, stats }) ; `confPrix` : la feuille « Publier à ce prix ? » ouverte.
  const refPrixIA = React.useRef(null);
  const [confPrix, setConfPrix] = React.useState(false);
  // (23 déc., article-pilote — Julien : « sauf pour le prix : l'IA demandera "Tu es d'accord avec ce prix ?" ») `refPrixOui` : le prix
  // sur lequel il a dit « Oui » (un autre prix redemande) ; `refPrixSeul` : le prix posé par VRM sans question (« Valider le prix »
  // éteint par LUI), noté au journal et sur la fiche ; `nePlus` : « Ne plus te demander ? » proposé (une fois, après 12 accords).
  const refPrixOui = React.useRef(null);
  const refPlanSeul = React.useRef(null);
  const [prixOuvert, setPrixOuvert] = React.useState(false);
  // (23 déc., article-pilote) L'IDENTITÉ du brouillon pour la porte des annonces IA offertes (une génération par article : la reprise,
  // « Refaire ce champ », SA saisie ne recomptent pas) — tirée une fois par article, gardée dans le brouillon.
  const refBid = React.useRef('');
  const bid = () => { if (!refBid.current) { const a = new Uint8Array(10); try { crypto.getRandomValues(a); } catch (_) { for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256); } refBid.current = [...a].map((x) => x.toString(36).padStart(2, '0')).join('').slice(0, 20); } return refBid.current; };
  const refPrixSeul = React.useRef(false);
  const [nePlus, setNePlus] = React.useState(false);
  // (23 déc., article-pilote) LE DÉTOURAGE, SON choix (interrupteur) : chaque photo détourée ICI, l'original gardé.
  const [detour, setDetour] = React.useState({ on: false, encours: false, rates: 0 });
  const refDetour = React.useRef(detour); refDetour.current = detour;
  // (22 déc., Julien : « l'IA fait TOUT seule et ne demande que quand elle bute ») L'ANNONCE AUTONOME : le plan (double lecture),
  // les défauts VUS (jamais écrits sans « Garder »), la vue (« Prêt à publier » sauf la 1re fois ou sur demande), le guide photo.
  const [auto, setAuto] = React.useState({ plan: null, defauts: [], vue: 'pas-a-pas', question: null });
  // (27 déc., Julien : « choisir AVANT si l'IA doit être critique sur l'état ») le choix de CET article, sinon le défaut rangé.
  const etatDefaut = useEtatIA(M);
  const [etatArt, setEtatArt] = React.useState(null);
  const refEtatIA = React.useRef(null); refEtatIA.current = etatIAPour(etatArt, null, etatDefaut.valeur);
  const refEtatLu = React.useRef('');   // l'état LU par l'IA (sert seulement s'il change d'avis)
  const etatIA = refEtatIA.current;
  const [guide, setGuide] = React.useState(null);
  const refDit = React.useRef({});            // ce qu'il a DIT (src/publier/dictee.js) : vaut sa saisie
  const refEtiq = React.useRef(null);         // l'étiquette lue sur l'appareil (null = pas su : jamais « il manque »)
  const [marqueAC, setMarqueAC] = React.useState('');   // (22 déc.) « Marque à confirmer ? » (jamais posée seule)
  const [main, setMain] = React.useState(null);        // (22 déc.) « Publier à la main » : { photos } ouverte
  const [fait, setFait] = React.useState(null);      // (global) l'article réservé : { numero, fiche, photosOk }
  const [raison, setRaison] = React.useState('');
  const [sortie, setSortie] = React.useState('');
  const refExistant = React.useRef(null);              // l'article du Studio repris : SA fiche (son N°, ses photos) — jamais un autre
  const [existant, setExistant] = React.useState(null);
  const refConnues = React.useRef([]);                 // (27 déc.) les photos de SON dossier montrées à l'ouverture (identifiants)
  const refEtiqAttend = React.useRef(false);           // (27 déc.) l'étiquette demandée : la prochaine photo est relue
  const [cam, setCam] = React.useState(false);       // (1er déc., rafale-plus) l'appareil photo de VRM, ouvert
  // (1er déc., rafale-plus — Julien : « une animation où ça analyse et ça modifie les photos jusqu'à la fin du processus ») La
  // préparation montrée pas à pas, sur les VRAIS évènements : `phase` photos → traitement → fin ; `etapes` = le dossier (N°
  // réservé), la marque (photo par photo), l'enregistrement (la ligne studio écrite). Aucun minuteur : une étape cochée est FAITE.
  const [phase, setPhase] = React.useState('photos');
  const [etapes, setEtapes] = React.useState(null);  // { numero, dossier, marque: { fait, total } | 'impossible' | 'sans' | null, enreg }
  const [attendMarque, setAttendMarque] = React.useState(false);
  // (4 déc., audit-site-2, robot chaque-bouton) Le choix touché est gardé ICI : `M.save` écrit en différé, relire la mémoire
  // tout de suite rendait l'ANCIEN état — l'interrupteur affichait l'inverse du réglage rangé (un toucher de retard).
  const [marquerIci, setMarquerIci] = React.useState(null);
  const [fondUn, setFondUn] = React.useState(lireReglageSerie);   // (21 déc., publier-serie) éteint par défaut, SON choix gardé
  const marquer = marquerIci != null ? marquerIci : marquerActif(M);
  const refFichier = React.useRef(null);
  const refCarte = React.useRef(null);
  const refFile = React.useRef([]);                 // la file d'analyse (cle:essai), lue par `traiter`
  const refTourne = React.useRef(false);
  const refReponse = React.useRef(null);            // la réponse attendue après une marque ratée (« Réessayer » / « sans la marque »)
  const refCree = React.useRef(null);               // { numero, fiche, finales } : ce qui reste à réenregistrer si l'écriture rate
  const refPhotos = React.useRef(photos); refPhotos.current = photos;
  const urls = React.useRef(new Set());
  const libererApercus = () => { for (const u of urls.current) { try { URL.revokeObjectURL(u); } catch (_) {} } urls.current.clear(); };
  // (23 déc.) Le robot s'arrête (fermeture, nouvel article) : sa file se vide, l'analyse qui l'attendait est libérée.
  const arreterRobot = () => { const R = refRb.current; R.id += 1; R.file = []; R.faits = new Set(); R.touches = new Set(); R.refaire = new Set(); R.ecrits = []; R.pause = false; R.pauseSur = '';
    const f = R.fin; R.fin = null; if (f) f('annule'); refProps.current = {}; setRb(RB0); };
  const reinit = () => { refCatVRM.current = ''; refCatSaisie.current = false; refBid.current = ''; refPrixOui.current = null; refPrixIA.current = null; setConfPrix(false); setPrixOuvert(false); refPrixSeul.current = false; setNePlus(false); setDetour({ on: false, encours: false, rates: 0 }); libererApercus(); arreterRobot(); setReprise(false); setOffre(null); refExistant.current = null; setExistant(null); refConnues.current = []; refEtiqAttend.current = false; refFile.current = []; setPhotos([]); setV({ titre: '', marque: '', modele: '', categorie: '', catalogId: '', taille: '', etat: '', couleur: '', couleur2: '', matiere: '', description: '', prix: '', colis: '', sites: {} }); setEtape('photos'); setLoin('photos'); setPerdues(0); setMarques({}); refAn.current += 1; setAn(AN0); setRaison(''); setOu({ site: '', compte: '' }); setFait(null); setSortie('');
    setPerdues(0); setPhase('photos'); setEtapes(null); setAttendMarque(false); refCree.current = null; const r = refReponse.current; refReponse.current = null; if (r) r('ferme'); };
  // `vider` : un NOUVEL article — le brouillon rangé est effacé ; `reinit` (la feuille se ferme) le garde.
  const vider = () => { reinit(); if (global) effacerBrouillon(); };
  React.useEffect(() => { if (!ouverte) { reinit(); setCam(false); } }, [ouverte]); // eslint-disable-line react-hooks/exhaustive-deps
  // « Photos » du « + » : l'appareil s'ouvre tout de suite (sinon, sans appareil, la feuille reste sur ses deux gestes).
  React.useEffect(() => { if (ouverte && appareil) setCam(true); }, [ouverte, appareil]);
  React.useEffect(() => () => libererApercus(), []); // eslint-disable-line react-hooks/exhaustive-deps
  // « Depuis mes photos » du « + » : les photos choisies arrivent avec l'ouverture (une fois par choix) et la préparation part.
  const refFichiersVus = React.useRef(null);
  React.useEffect(() => { if (ouverte && Array.isArray(fichiers) && fichiers.length && refFichiersVus.current !== fichiers) { refFichiersVus.current = fichiers; if (global) effacerBrouillon(); ajouter(fichiers); } }, [ouverte, fichiers]); // eslint-disable-line react-hooks/exhaustive-deps
  // ── (23 déc., nouvel-article-anime) LE BROUILLON : rangé sur CET appareil à chaque changement (src/enAttente/brouillonNa.js),
  // repris à l'ouverture de « Nouvel article » (sans nouvelles photos) — les photos, les champs, SES saisies, la file du robot.
  const refEtat = React.useRef({}); refEtat.current = { etatArt, etape, loin, marques, an, ou, auto };
  const refPhotosGardees = React.useRef('');
  // (27 déc.) Les photos du brouillon que l'appareil n'a plus (ou qui ne se lisent pas) : dites, avec « Remettre les photos », jamais un carré muet.
  const restaurer = async () => {
    const b = lireBrouillon(); if (!brouillonUtile(b)) return false;
    refRestaure.current = true;
    try {
      // (27 déc., vers-ebay) Chaque photo revient avec ses octets, ou elle est comptée perdue et dite : jamais un cadre vide.
      const { photos: revenues, perdues } = await trierPhotosBrouillon(b.ordre || [], await lirePhotos(b.ordre || []));
      const neuves = revenues.map(({ cle, blob, img, empreinte }) => { const source = blob || blobDeDonnee(img); const u = img || URL.createObjectURL(source); if (!img) urls.current.add(u);
        return { cle, source, apercu: u, essai: 1, ...(b.idsStudio && b.idsStudio[cle] ? { idStudio: b.idsStudio[cle] } : {}), ...(img ? { etat: 'pret', img, empreinte } : { etat: 'file' }) }; });
      refPhotosGardees.current = perdues ? '' : signaturePhotos(neuves); setPerdues(perdues);
      refPhotos.current = neuves; setPhotos(neuves); refFile.current.push(...neuves.filter((p) => p.etat === 'file').map((p) => ({ cle: p.cle, essai: 1 })));
      const vv = { ...refV.current, ...(b.v || {}) }; refV.current = vv; setV(vv); setMarques(b.marques || {}); if (typeof b.bid === 'string' && /^[a-z0-9]{8,40}$/.test(b.bid)) refBid.current = b.bid;
      const R = refRb.current; R.touches = new Set(b.touches || []); R.faits = new Set(b.faits || []); R.file = Array.isArray(b.file) ? b.file : []; R.ecrits = Array.isArray(b.ecrits) ? b.ecrits : [];
      R.pause = !!b.pause; R.pauseSur = b.pauseSur || ''; R.fin = null;
      refProps.current = b.props || {};
      if (b.existant) { const f = (M.load(CLE_FICHES, {}) || {})[b.existant]; if (f) { refExistant.current = f; setExistant(f); refConnues.current = Array.isArray(b.connues) ? b.connues : []; } }
      if (b.ou) setOu(b.ou); if (b.auto) setAuto((o) => ({ ...o, ...b.auto })); if (b.etatIA) setEtatArt(lireEtatIA(b.etatIA));
      setEtape(etapeDeReprise(b.etape, { photos: neuves.length, perdues })); setLoin(ETAPES_NA_ORDRE.includes(b.loin) ? b.loin : b.etape || 'photos');
      setReprise(true); setCam(false);
      const a = b.an || {};
      if (a.etat === 'fini' || R.file.length) {
        // L'analyse avait rendu sa file : le robot reprend où il en était (en pause s'il l'était).
        setAn({ ...AN0, etat: 'fini', mode: a.mode || 'regles', bilan: a.bilan || null, dit: a.dit || '', trouves: R.file });
        if (R.pause) etatRb({ etat: 'pause', pauseSur: R.pauseSur }); else avancer();
        traiter();
      } else if (a.etat === 'encours' && neuves.length) { refRestaure.current = false; lancerAnalyse(); }   // l'analyse n'avait rien rendu : elle repart
      else traiter();
    } catch (_) { /* un brouillon illisible ne bloque rien : la feuille s'ouvre vide */ } finally { refRestaure.current = false; }
    return true;
  };
  const refOuvert = React.useRef(false);
  React.useEffect(() => {
    if (!ouverte) { refOuvert.current = false; return; }
    if (refOuvert.current) return; refOuvert.current = true;
    // ⚠️ (30 déc., studiofix — Julien : « quand je fais créer une nouvelle annonce, ça me ramène encore sur la dernière fois », « je ne
    // peux pas enlever les photos », « aucun bouton ne marche ») « Créer une nouvelle annonce » part TOUJOURS d'une annonce VIDE. Le
    // brouillon d'avant n'est plus repris d'office (il rouvrait l'étape 2, défilée au milieu, sans les photos à retirer) : il est
    // PROPOSÉ, une ligne en tête (« Reprendre » · « Nouvelle »), et rien ne l'efface tant qu'il n'a pas choisi ou commencé autre chose.
    if (global && !(Array.isArray(fichiers) && fichiers.length)) proposerBrouillon();
  }, [ouverte]); // eslint-disable-line react-hooks/exhaustive-deps
  // L'annonce commencée, PROPOSÉE : { n, titre, apercu } (null = rien à proposer). Lue sur CET appareil seulement.
  const [offre, setOffre] = React.useState(null);
  const refOffre = React.useRef(null); refOffre.current = offre;
  const proposerBrouillon = async () => {
    const b = lireBrouillon(); if (!brouillonUtile(b)) { setOffre(null); return; }
    const ordre = Array.isArray(b.ordre) ? b.ordre : [];
    const o = { n: ordre.length, titre: String((b.v && b.v.titre) || '').trim().slice(0, 80), apercu: '' };
    setOffre(o);
    if (ordre.length) { try { const r = await trierPhotosBrouillon([ordre[0]], await lirePhotos([ordre[0]])); const x = r && r.photos && r.photos[0];
      const u = x ? (x.img || (x.blob ? URL.createObjectURL(x.blob) : '')) : ''; if (u && !x.img) urls.current.add(u);
      if (u) setOffre((y) => (y === o || (y && y.n === o.n && y.titre === o.titre) ? { ...y, apercu: u } : y)); } catch (_) {} }
  };
  const versLeHaut = () => { try { const d = refDefile.current && refDefile.current.closest('.n-feuille-corps'); if (d) d.scrollTop = 0; } catch (_) {} };
  const reprendreBrouillon = async () => { setOffre(null); await restaurer(); versLeHaut(); return ''; };
  // « Nouvelle » : SON choix — le brouillon d'avant est effacé (ses photos aussi, sur cet appareil), la feuille reste vide.
  const nouvelleAnnonce = () => { setOffre(null); effacerBrouillon(); versLeHaut(); return ''; };
  React.useEffect(() => {
    if (!global || !ouverte || fait || phase !== 'photos') return undefined;
    const t = setTimeout(() => {
      if (refRestaure.current) return;
      // (30 déc.) Une annonce commencée est PROPOSÉE et la feuille est encore vide : rien n'est écrit ni effacé (il n'a pas choisi).
      if (refOffre.current && !refPhotos.current.length && !Object.values(refV.current || {}).some((x) => typeof x === 'string' && x.trim())) return;
      if (refOffre.current) setOffre(null);   // il a commencé une NOUVELLE annonce : elle remplace l'ancienne
      const R = refRb.current; const E = refEtat.current;
      const b = { etape: E.etape, loin: E.loin, v: refV.current, marques: E.marques, touches: [...R.touches], faits: [...R.faits], file: R.file, ecrits: R.ecrits, pause: R.pause, pauseSur: R.pauseSur, props: refProps.current,
        an: { etat: E.an.etat, mode: E.an.mode, bilan: E.an.bilan, dit: E.an.dit }, ou: E.ou, ...(E.etatArt ? { etatIA: E.etatArt } : {}), auto: { defauts: E.auto.defauts, vue: E.auto.vue, question: E.auto.question }, ordre: refPhotos.current.map((p) => p.cle), idsStudio: Object.fromEntries(refPhotos.current.filter((p) => p.idStudio).map((p) => [p.cle, p.idStudio])), connues: refConnues.current, existant: refExistant.current ? String(refExistant.current.id) : '', bid: refBid.current };
      if (!brouillonUtile(b)) { if (lireBrouillon()) effacerBrouillon(); refPhotosGardees.current = ''; return; }
      ecrireBrouillon(b);
      const cles = signaturePhotos(refPhotos.current); if (cles !== refPhotosGardees.current) { refPhotosGardees.current = cles; garderPhotos(refPhotos.current); }
    }, 250);
    return () => clearTimeout(t);
  }, [global, ouverte, fait, phase, etape, v, marques, rb.etat, rb.fait, rb.pauseSur, an.etat, ou, photos]); // eslint-disable-line react-hooks/exhaustive-deps
  const poser = (k) => (x) => setV((o) => ({ ...o, [k]: typeof x === 'string' ? x : (x && x.target ? x.target.value : '') }));
  const changer = (cle, champs) => setPhotos((o) => o.map((p) => (p.cle === cle ? { ...p, ...champs } : p)));
  const tous = (etat, sauf = null) => setPhotos((o) => o.map((p) => (sauf && sauf.has(p.etat) ? p : { ...p, etat })));
  // L'ANALYSE, une photo après l'autre (src/enAttente/photos.js `preparerPhoto` : la mise au format — 1200 px au plus, fond blanc
  // sous la transparence, JPEG — et l'empreinte qui servira à reconnaître l'annonce). Chaque fin est un évènement réel.
  const refFin = React.useRef(null);                // la promesse de l'analyse en cours (« Réserver » l'attend, jamais bloqué)
  const traiter = () => { if (refTourne.current) return refFin.current; refTourne.current = true; refFin.current = traiter0(); return refFin.current; };
  const traiter0 = async () => {
    try {
      const { preparerPhoto } = await import('./photos.js');
      while (refFile.current.length) {
        const { cle, essai } = refFile.current.shift();
        const p = refPhotos.current.find((x) => x.cle === cle) || null;
        if (!p || p.essai !== essai) continue;
        setPhotos((o) => o.map((x) => (x.cle === cle && x.essai === essai ? { ...x, etat: 'analyse' } : x)));   // CELLE-CI, maintenant
        let r = null; try { r = await preparerPhoto(p.source); } catch (_) { r = null; }
        const fini = (x) => (x.cle !== cle || x.essai !== essai ? x : r ? { ...x, etat: 'pret', img: r.img, empreinte: r.empreinte } : { ...x, etat: 'erreur' });
        refPhotos.current = refPhotos.current.map(fini);
        setPhotos((o) => o.map(fini));
      }
    } finally { refTourne.current = false; }
  };
  const ajouter = (liste, { sansVrac = false } = {}) => {
    const fichiers = [...(liste || [])].filter((f) => f && (/^image\//.test(f.type || '') || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name || '')));
    // (1er déc., fusion étagère) AUCUN plafond pour le dossier : toutes ses photos, rangées par pages de PHOTOS_MAX_PAR_PAIRE
    // (src/studioPhoto.js `ajouterPhotosDossier`) ; la préparation les montre TOUTES.
    const pris = fichiers; setRaison('');
    if (!pris.length) return;
    setPerdues(0);
    // (23 déc., Photos en vrac) Plus de 12 photos : VRM PROPOSE « Photos en vrac » (src/serie/) au-dessus de la grille — jamais
    // d'office (une rafale de 15 photos d'UN article reste ici, décision du 1er déc.).
    const neuves = pris.map((f) => { const u = URL.createObjectURL(f); urls.current.add(u); return { cle: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), source: f, apercu: u, etat: 'file', essai: 1, ...(f.vrmPhoto ? { idStudio: f.vrmPhoto } : {}) }; });
    refPhotos.current = [...refPhotos.current, ...neuves];
    setPhotos((o) => [...o, ...neuves]);
    refFile.current.push(...neuves.map((p) => ({ cle: p.cle, essai: 1 })));
    const fini = traiter();
    // (27 déc., audit) La photo d'étiquette que VRM a DEMANDÉE est relue : l'analyse repart et ne remplit que les champs vides ; rien lu ⇒ dit.
    if (refEtiqAttend.current) { refEtiqAttend.current = false; (async () => {
      try { await fini; } catch (_) {}
      allerA('details'); try { await lancerAnalyse(); } catch (_) {}
      const v1 = refV.current; if (!(String(v1.marque || '').trim() && String(v1.taille || '').trim())) setRaison(tr('na.etiquette.pasLue')); else setAuto((o) => (o.question && ['marque', 'taille'].includes(o.question.champ) ? { ...o, question: null } : o));
    })(); }
  };
  // (22 déc.) LE GUIDE PHOTO EN DIRECT : la DERNIÈRE photo mesurée sur l'appareil, au plus une phrase, jamais bloquante.
  const nPhotosGuide = photos.length; const dernierePhoto = photos.length ? (photos[photos.length - 1].apercu || photos[photos.length - 1].img) : null;
  React.useEffect(() => {
    let vivant = true; if (!dernierePhoto) { setGuide(null); return undefined; }
    (async () => {
      const m = await mesurerImage(dernierePhoto);
      try { if (typeof window !== 'undefined' && 'TextDetector' in window && refEtiq.current !== true) { const LR = await import('../publier/lecturesRegles.js');
        const b = await (await fetch(dernierePhoto)).blob(); const t = await LR.lireTexteLocal([b]); const r = LR.lecturesRegles({ texte: t, marques: [...MARQUES_CONNUES] });
        refEtiq.current = !!(r.marque || r.taille) ? true : false; } } catch (_) {}
      if (vivant) setGuide(conseilPhoto(m, { nPhotos: nPhotosGuide, etiquetteLue: refEtiq.current, categorie: refV.current && refV.current.categorie, vues: null }));
    })();
    return () => { vivant = false; };
  }, [dernierePhoto, nPhotosGuide]);
  // (22 déc.) LA DICTÉE : ce qu'il dit vaut un champ sûr, sauf une marque contre l'étiquette lue nettement (une question).
  const dicter = (texte) => {
    const lu = lireDictee(texte, { marques: [...new Set([...MARQUES_CONNUES, ...Object.values(M.load(CLE_FICHES, {}) || {}).map((f) => f && f.marque).filter(Boolean)])] });
    const saisis = Object.fromEntries(Object.entries(refV.current || {}).filter(([k, x]) => String(x || '').trim() && marques[k] !== 'sur' && marques[k] !== 'verifier'));
    const etiq = auto.plan && auto.plan.champs && auto.plan.champs.marque && auto.plan.champs.marque.par === 'deux' ? { valeur: auto.plan.champs.marque.valeur, sur: true } : null;
    const r = poserDictee(lu, { v: refV.current, saisis, etiquette: etiq });
    for (const k of Object.keys(r.champs)) if (k !== 'defauts') refDit.current[k] = r.champs[k];
    refV.current = { ...refV.current, ...r.champs }; setV((o) => ({ ...o, ...r.champs })); setMarques((o) => ({ ...o, ...r.marques }));
    if (r.question) setAuto((o) => ({ ...o, question: { type: 'marque-dite', champ: 'marque', propositions: r.question.choix } }));
  };
  const versVrac = (plus = []) => {
    // (27 déc., audit) Hors de l'offre, la série ne s'ouvre pas : dit ICI, rien n'est quitté ni effacé.
    const off = filigraneIci(); if (!off.ok) { const t = tr(off.raison === 'offre' ? 'na.vrac.offre' : 'na.vrac.offrePasSu'); setRaison(t); return t; }
    const tout = [...refPhotos.current.map((p) => p.source).filter(Boolean), ...plus];
    import('../serie/ouvrir.js').then(async (m) => {
      m.ouvrirSerie({ fichiers: tout }); if (onFermer) onFermer();   // la feuille se ferme, le brouillon RESTE…
      if (!global) return;
      // …jusqu'à ce que la série ait gardé toutes les photos sur l'appareil ; sinon il les retrouve ici.
      const S = await import('../serie/vrac/brouillon.js'); const b0 = lireBrouillon(); const at0 = b0 && b0.at;
      for (let i = 0; i < 90; i++) { await dormir(1000); let e = null; try { e = await S.lireEtat(); } catch (_) { e = null; } const b = lireBrouillon(); if (!b || b.at !== at0) return;
        if (e && Array.isArray(e.cles) && e.cles.length >= tout.length && Number(e.at) > at0) { effacerBrouillon(); return; } }
    }).catch(() => setRaison(tr('ea.publierPasOuvert'))); return ''; };
  const choisir = (e) => { const l = [...((e.target && e.target.files) || [])]; e.target.value = ''; ajouter(l); };
  // (23 déc., créer-une-annonce — Julien : « les articles qu'on a déjà pris en photo dans VRM ») Un article du Studio, par SON
  // identité (sa fiche, son N°) : ses photos du dossier, ses champs déjà saisis (les siens : le robot ne les réécrit jamais) ;
  // le robot complète le reste. À la fin, SA fiche est complétée : aucun nouveau N°, aucune photo réécrite.
  const prendreExistant = async (f, blobs = []) => {
    if (!f || !f.id) return;
    setRaison('');
    refExistant.current = f; setExistant(f); refConnues.current = (blobs || []).map((b) => b && b.vrmPhoto).filter(Boolean);
    const t = (v) => String(v == null ? '' : v).trim();
    const siens = {}; const mettre = (k, v) => { if (t(v)) siens[k] = t(v); };
    mettre('titre', f.titre); mettre('marque', f.marque); mettre('modele', f.modele); mettre('taille', f.taille); mettre('etat', f.etat); mettre('categorie', f.categorie); mettre('catalogId', f.catalogId);
    mettre('couleur', Array.isArray(f.couleurs) ? f.couleurs[0] : ''); mettre('couleur2', Array.isArray(f.couleurs) ? f.couleurs[1] : ''); mettre('matiere', Array.isArray(f.matieres) ? f.matieres[0] : '');
    mettre('description', f.description); if (f.prix != null && t(f.prix)) siens.prix = t(f.prix); if (['petit', 'moyen', 'grand'].includes(f.colis)) siens.colis = f.colis;
    if (Object.keys(siens).length) poserPlusieurs(siens);
    if (blobs && blobs.length) ajouter(blobs, { sansVrac: true }); else setRaison(tr('na.src.sansPhotos'));
    return '';
  };
  const prendre = () => { setCam(true); return ''; };
  const reessayer = (cle) => {
    const p = refPhotos.current.find((x) => x.cle === cle); if (!p) return;
    if (p.etat === 'erreur') { const essai = (p.essai || 1) + 1; refPhotos.current = refPhotos.current.map((x) => (x.cle === cle ? { ...x, etat: 'file', essai } : x)); changer(cle, { etat: 'file', essai }); refFile.current.push({ cle, essai }); traiter(); return; }
    if (p.etat === 'erreur-marque') { const r = refReponse.current; refReponse.current = null; if (r) r('reessayer:' + cle); return; }
    if (p.etat === 'erreur-enreg') reenregistrer();
  };
  const deplacer = (de, vers) => setPhotos((o) => { const l = o.slice(); const [x] = l.splice(de, 1); l.splice(vers, 0, x); return l; });
  const couverture = (cle) => setPhotos((o) => { const i = o.findIndex((p) => p.cle === cle); if (i <= 0) return o; const l = o.slice(); const [x] = l.splice(i, 1); l.unshift(x); return l; });
  const retirer = (cle) => { const p = refPhotos.current.find((x) => x.cle === cle); if (p && p.apercu) { try { URL.revokeObjectURL(p.apercu); } catch (_) {} urls.current.delete(p.apercu); } setPhotos((o) => o.filter((x) => x.cle !== cle)); };

  // ── (21 déc., nouvel-article) LA FICHE GUIDÉE ─────────────────────────────────────────────────────────────────────────
  // SA saisie retire la marque « Rempli par VRM » du champ (la valeur est à lui) ; toucher un champ « à vérifier » l'éteint.
  // (23 déc.) SA saisie : le champ est à LUI — le robot ne le réécrira jamais (sauf « Refaire ce champ ») ; un CHOIX fait pendant la
  // pause sur ce champ vaut la sortie du champ : le robot reprend.
  const toucherRb = (k) => { const R = refRb.current; R.touches.add(k); R.refaire.delete(k);
    if (R.pause && R.pauseSur === k && CHAMPS_CHOIX.includes(k)) setTimeout(() => { const Q = refRb.current; const a = typeof document !== 'undefined' ? document.activeElement : null; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) return; if (Q.pause && Q.pauseSur === k) reprendre(); }, 450); };
  const poserChamp = (k, x) => { toucherRb(k); refV.current = { ...refV.current, [k]: x }; setV((o) => ({ ...o, [k]: x })); setMarques((o) => { if (!(k in o)) return o; const n = { ...o }; delete n[k]; return n; }); };
  // (31 déc., v20-reglages) Le format de colis selon SON réglage, une fois le robot arrêté ; « à vérifier » comme ses habitudes.
  useFormatColis({ categorie: v.categorie, colis: v.colis, actif: !(an.etat === 'encours' || rb.etat === 'ecrit' || rb.etat === 'pause'),
    poser: (x) => { refV.current = { ...refV.current, colis: x }; setV((o) => ({ ...o, colis: x })); setMarques((o) => ({ ...o, colis: 'verifier' })); } });
  const poserPlusieurs = (obj) => { for (const k of Object.keys(obj)) toucherRb(k); refV.current = { ...refV.current, ...obj }; setV((o) => ({ ...o, ...obj })); setMarques((o) => { const n = { ...o }; for (const k of Object.keys(obj)) delete n[k]; return n; }); };
  // ── LE ROBOT (23 déc.) ─────────────────────────────────────────────────────────────────────────────────────────────
  const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
  // Pose UNE valeur du robot : jamais dans un champ qu'il a touché ni dans un champ déjà rempli (sauf « Refaire »).
  const poserRobot = (x) => {
    const R = refRb.current; const k = x.cle;
    R.faits.add(k);
    if (R.touches.has(k)) return false;
    if (String(refV.current[k] || '').trim() && !R.refaire.has(k)) return false;
    R.refaire.delete(k);
    refV.current = { ...refV.current, [k]: x.valeur, ...(x.extra || {}) };
    setV((o) => ({ ...o, [k]: x.valeur, ...(x.extra || {}) }));
    setMarques((o) => ({ ...o, [k]: x.marque || (x.sur ? 'sur' : 'verifier') }));
    R.ecrits = [...R.ecrits.filter((y) => y.cle !== k), x];
    return true;
  };
  const etatRb = (o) => setRb((p) => ({ ...p, ...o, fait: refRb.current.faits.size, total: refRb.current.file.length }));
  // La boucle : le prochain champ, écrit lettre à lettre (un choix posé d'un coup) ; une pause le termine d'un coup et attend.
  const avancer = async () => {
    const R = refRb.current; if (R.court) return; R.court = true; const id = R.id;
    try {
      for (;;) {
        if (id !== R.id) return;
        const x = prochainChamp(R.file, { touches: R.touches, faits: R.faits, v: refV.current, refaire: R.refaire });
        // (1er janv. 2027) Une pause n'a de sens que s'il RESTE un champ à écrire : « En pause · 2/2 » restait affiché, fiche incomplète.
        if (R.pause && x) { etatRb({ etat: 'pause', cle: '', texte: '', pauseSur: R.pauseSur }); return; }
        if (!x) {
          R.pause = false; R.pauseSur = ''; R.ecrit = true;
          etatRb({ etat: 'fini', cle: '', texte: '', pauseSur: '' });
          const ec = R.ecrits; setAn((o) => (o.etat === 'fini' && !R.fin ? { ...o, bilan: { remplis: ec.length, verifier: ec.filter((y) => !y.sur).length } } : o));
          const f = R.fin; R.fin = null; if (f) f('fini');
          return;
        }
        const calme = mouvementReduit();
        const { pas, battements } = rythme(x.cle, x.valeur, calme);
        for (let b = 1; b <= battements; b++) {
          if (id !== R.id || R.pause || R.touches.has(x.cle)) break;
          etatRb({ etat: 'ecrit', cle: x.cle, texte: x.valeur.slice(0, b * pas), pauseSur: '' });
          await dormir(16);
        }
        if (id !== R.id) return;
        if (!battements) etatRb({ etat: 'ecrit', cle: x.cle, texte: x.valeur, pauseSur: '' });
        poserRobot(x);
        etatRb({ etat: R.pause ? 'pause' : 'ecrit', cle: R.pause ? '' : x.cle, texte: x.valeur, pauseSur: R.pauseSur });
        // Mouvement réduit : posé d'un coup, sans lettre à lettre, mais un champ après l'autre (il voit où en est VRM).
        if (!R.pause) await dormir(calme ? 60 : battements ? 140 : 260);
      }
    } finally { R.court = false; }
  };
  // `items` : la file ; rend une promesse tenue quand la file est écrite (ou le parcours fermé).
  const jouerRobot = (items) => new Promise((ok) => { const R = refRb.current; R.file = items; R.faits = new Set(); R.ecrits = []; R.ecrit = false; R.fin = ok; avancer(); });
  // Il touche un champ : le robot s'arrête (sur CE champ) ; « Continuer » ou la sortie du champ le relance.
  const pauser = (k) => { const R = refRb.current; if (!(an.etat === 'encours' || rb.etat === 'ecrit' || rb.etat === 'pause')) return; if (R.ecrit || (R.pause && R.pauseSur === k)) return; R.pause = true; R.pauseSur = k; etatRb({ etat: 'pause', pauseSur: k }); };
  const reprendre = () => { const R = refRb.current; if (!R.pause) return; R.pause = false; R.pauseSur = ''; if (an.etat === 'encours' && !R.file.length) { etatRb({ etat: 'regarde', pauseSur: '' }); return; } avancer(); };
  const sortieChamp = (k) => { setTimeout(() => { const R = refRb.current; if (!R.pause || R.pauseSur !== k) return; const a = typeof document !== 'undefined' ? document.activeElement : null;
    if (a && a.closest && a.closest('[data-na-champ]')) return; reprendre(); }, 220); };
  // « Refaire ce champ » : la proposition de VRM rebâtie sur la fiche ACTUELLE (titre, description) ou celle de l'analyse ; ce
  // champ seul, réécrit sous ses yeux. C'est SON toucher : il remplace sa saisie de CE champ, rien d'autre.
  const valeurRefaire = (k) => { const vv = refV.current; if (k === 'titre') return String(titreRegle(vv) || '').trim(); if (k === 'description') return String(descriptionRegle(vv) || '').trim(); const p = refProps.current[k]; return p && String(p.valeur || '').trim() ? String(p.valeur).trim() : ''; };
  const refaire = (k) => {
    const valeur = valeurRefaire(k); if (!valeur) return;
    const R = refRb.current; const p = refProps.current[k] || {};
    R.touches.delete(k); R.faits.delete(k); R.refaire.add(k);
    const x = { cle: k, valeur, sur: !!p.sur, marque: p.marque || (p.sur ? 'sur' : 'verifier'), ...(p.extra ? { extra: p.extra } : {}) };
    R.file = [x, ...R.file.filter((y) => y.cle !== k)];
    refV.current = { ...refV.current, [k]: '' }; setV((o) => ({ ...o, [k]: '' }));
    R.pause = false; R.pauseSur = ''; R.ecrit = false; avancer();
  };
  const rbChamps = { cle: rb.cle, texte: rb.texte, etat: rb.etat, pauseSur: rb.pauseSur, onToucher: pauser, onSortie: sortieChamp, refaire, peutRefaire: (k) => (rb.etat === 'pause' || rb.etat === 'fini') && !!valeurRefaire(k) };
  const vu = (k) => setMarques((o) => (o[k] === 'verifier' ? { ...o, [k]: 'sur' } : o));
  // L'ANALYSE : annoncée à l'étape des photos, lancée par SON « Continuer » (le geste qu'exige le téléchargement du modèle).
  // Chrome d'ordinateur avec le modèle : l'IA du navigateur (src/atelier/iaFiche.js) lit la couverture ; partout ailleurs, les
  // règles (la couleur lue sur la photo, SES habitudes — src/enAttente/remplirFiche.js). Ce qu'il a déjà écrit n'est jamais remplacé.
  const lancerAnalyse = async () => {
    const id = ++refAn.current;
    let mode = 'regles', ia = null, dit = '', tout = null, limite = false;
    // (22 déc., revue) LA porte unique (src/publier/moteurIA.js) : Chrome PRÊT, sinon l'IA en ligne de SON abonnement (téléphone
    // compris), sinon le modèle de Chrome à télécharger (SON « Continuer » est le geste), sinon les règles.
    let mo = { moteur: 'regles', api: null, image: false, abonne: false };
    try { const A = await import('../serie/analyse.js'); mo = await A.moteurAnalyse(refV.current && refV.current.numero ? refV.current.numero : null, bid()); } catch (_) {}
    if (mo.api) mode = 'ia';
    // Sans IA ici et sans abonnement : « L'IA marche sur Chrome pour ordinateur. » dite UNE fois, clairement (puis sous « Pourquoi ? »).
    try { const MI = await import('../publier/moteurIA.js'); const memo = M.load(CLE_SUGGESTION_CHROME, null);
      const horsOffre = await import('../abonnement/IaHorsOffre.jsx').then((H) => H.iaHorsOffre()).catch(() => false);   // (23 déc.) l'offre, pas l'appareil : le bouton éteint le dit
      // (24 déc.) 9,99 € : les 10 annonces IA offertes du mois sont faites ⇒ « dès 19,99 € », une ligne (porteIaOffertes.js).
      if (mo.offerte === 'epuise' || mo.enLigne === 'epuise') limite = true;   // (26 déc.) la limite ⇒ l'offre au-dessus, un bouton (LimiteIa)
      if (mo.offerte === 'epuise') dit = await import('../abonnement/IaHorsOffre.jsx').then((H) => H.phraseOffertesFinies()).catch(() => dit);
      else if (!horsOffre && MI.phraseSansIA({ moteur: mo.moteur, abonne: mo.abonne, memo, mobile: await import('../atelier/iaFiche.js').then((F) => F.appareilMobile()).catch(() => true) }) === 'dire') { dit = tr('na.ia.absente'); M.save(CLE_SUGGESTION_CHROME, MI.noterPhraseDite(memo)); } } catch (_) {}
    // (26 déc., Julien : « ça remplit rien et ça dit rien ») Téléphone sans IA ouverte : VRM ne remplit que couleur + état. Au lieu
    // de rester MUET (règle §2.9 : « se tait ET dit pourquoi »), il le DIT — sans jamais écrire « IA » sur le téléphone (règle §7).
    if (!dit && mo.moteur === 'regles') { try { if (await import('../atelier/iaFiche.js').then((F) => F.appareilMobile()).catch(() => false)) dit = tr('na.auto.indispo'); } catch (_) {} }
    if (id !== refAn.current) return;
    setAn({ ...AN0, etat: 'encours', mode, dit: limite ? '' : dit, limiteIa: limite, moteur: mo.moteur }); { const R = refRb.current; R.file = []; R.faits = new Set(); R.ecrits = []; R.ecrit = false; etatRb({ etat: R.pause ? 'pause' : 'regarde', cle: '', texte: '', pauseSur: R.pauseSur }); } refCompleter.current = null; setCompl(null); refEstime.current = null; refPrixIA.current = null; refSeul.current = null; setSeul(null); setSeulGo(false);
    try { await traiter(); } catch (_) {}
    const couv = refPhotos.current.find((p) => p.img);
    // (21 déc., publier-refonte) SES fiches : SON style (descriptions) pour l'IA, SES habitudes pour les règles ; l'arbre de
    // Vinted LU pour rapporter la catégorie proposée à un VRAI nœud (sinon rejetée — src/publier/categorieIA.js).
    let fiches = []; try { fiches = Object.values(M.load('vrm_fiches_neuves', {}) || {}); } catch (_) { fiches = []; }
    const exemples = fiches.map((f) => f && f.description).filter((x) => typeof x === 'string' && x.trim().length > 20).slice(-3);
    let feuilles = null; try { const cv = await import('../publier/categoriesVinted.js'); feuilles = await cv.lireFeuillesVinted(); } catch (_) { feuilles = null; }
    if (id !== refAn.current) return;
    const etatChoix = refEtatIA.current, etatMode = etatChoix.mode;   // SON choix, figé pour CETTE lecture
    let descEnLigne = null;
    if (mode === 'ia' && mo.moteur === 'en-ligne') {
      // (22 déc., coût) L'IA EN LIGNE : UNE requête pour toute l'annonce (src/publier/annonceEnLigne.js) ; les règles vérifient ensuite.
      try { const AE = await import('../publier/annonceEnLigne.js'); const MI = await import('../publier/moteurIA.js');
        const blobs = []; for (const ph of refPhotos.current.filter((p) => p.img)) { try { blobs.push(await (await fetch(ph.img)).blob()); } catch (_) {} }
        const r = await AE.annonceEnLigneIci({ images: blobs, texte: [refV.current.marque, refV.current.taille, refV.current.etat].filter(Boolean).join(', '), numero: refV.current && refV.current.numero, brouillon: bid(), feuilles,
          marquesSiennes: fiches.map((f) => f && f.marque).filter(Boolean), entetes: MI.entetesSession, etatMode });
        MI.oublierEtatEnLigne();   // le compteur du mois est relu : « 0 sur 25 » restait affiché après l'avoir utilisée
        if (r) { ia = r.ia; descEnLigne = r.descriptionIA; refCompleter.current = r.completer; refEstime.current = r.annonce && Number.isInteger(r.annonce.prixEstime) ? r.annonce.prixEstime : null; } else dit = tr('na.ia.pasLu');
      } catch (_) { dit = tr('na.ia.pasLu'); }
    } else if (mode === 'ia') {
      try { const m = await import('../atelier/iaFiche.js'); const blob = couv ? await (await fetch(couv.img)).blob() : null;
        const r = await m.remplirFiche({ images: blob ? [blob] : [], exemples, api: mo.api, imageIci: mo.telecharger ? null : mo.image, etatMode }); if (r && r.ok && r.image) ia = r.fiche; else dit = tr('na.ia.pasLu');
        // (22 déc., Julien : « c'est elle qui doit aussi faire toutes les catégories ») L'IA de Chrome CHOISIT ensuite dans les listes de
        // Vinted : la catégorie jusqu'à la feuille, la marque, la taille, l'état, la couleur, chaque attribut obligatoire (src/publier/iaPublier.js).
        if (ia && blob && id === refAn.current) { try { const L = await import('../publier/iaPublierLecture.js');
          tout = await L.iaToutRemplirIci({ images: [blob], image: true, api: mo.api, fiche: ia, saisi: { ...refV.current }, delaiMs: 45000,
            surEtape: (k, x) => { if (id === refAn.current) setAn((o) => ({ ...o, progres: k === 'cran' ? { k: 'categorie', c: x.join(' › ') } : k === 'categorie' ? { k: 'categorie', c: '…' } : k === 'marque' ? { k: 'marque' } : k === 'attributs' || k === 'attribut' ? { k: 'attributs' } : o.progres })); } }); } catch (_) { tout = null; } }
      } catch (_) { dit = tr('na.ia.pasLu'); }
    }   // (22 déc.) sans IA : « L’IA marche sur Chrome pour ordinateur » est sous « Pourquoi ? » (src/enAttente/FicheGuidee.jsx Analyse)
    const { propositions, habitudes, ORDRE_ANALYSE, couleurDominante } = await import('./remplirFiche.js');
    const couleur = couv ? await lireCouleurPhoto(couv.img, couleurDominante) : null;
    // (22 déc.) L'IA a servi ICI : la suggestion « passe sur Chrome » ne sera jamais montrée sur ses autres appareils.
    if (ia) { try { M.save(CLE_SUGGESTION_CHROME, noterIA(M.load(CLE_SUGGESTION_CHROME, null))); } catch (_) {} }
    let props = propositions({ ia, couleur, hab: habitudes(fiches), feuilles });
    refEtatLu.current = ia && ia.etat ? String(ia.etat.valeur || '') : '';
    let choixVinted = null;
    if (tout) { const { fusionnerIA } = await import('../publier/iaPublier.js'); const f = fusionnerIA(props, tout, refV.current, titreRegle); props = f.props; choixVinted = Object.keys(f.choixVinted).length ? f.choixVinted : null; }
    // (22 déc., annonce-complete) L'ANNONCE COMPLÈTE : chaque valeur DANS le catalogue de Vinted (sinon retirée), le titre au format
    // Vinted, la description courte et fidèle (l'IA du navigateur la réécrit, gardée seulement si rien n'y est inventé) ; SA saisie d'abord.
    try { const L = await import('../publier/annonceLecture.js'); const ann = await L.annonceComplete({ M, props, saisi: { ...refV.current }, feuilles, ia: !!ia, moteur: mo, descriptionDonnee: descEnLigne, defautsVus: ia && Array.isArray(ia.defautsVus) ? ia.defautsVus : null, etatIA: etatChoix });
      const garde = {}; for (const k of Object.keys(props)) if (!['marque', 'etat', 'couleur', 'couleur2', 'matiere', 'categorie', 'taille', 'titre', 'description', 'defauts', 'details', 'motsCles', 'marqueAConfirmer'].includes(k)) garde[k] = props[k];
      props = { ...garde, ...ann }; setMarqueAC(ann.marqueAConfirmer ? ann.marqueAConfirmer.valeur : ''); } catch (_) {}
    if (id !== refAn.current) return;
    if (choixVinted && id === refAn.current) setV((o) => ({ ...o, choixVinted: { ...(o.choixVinted || {}), ...choixVinted } }));
    // (22 déc.) LA DOUBLE LECTURE : l'IA (photos) d'un côté, les RÈGLES de l'autre (texte de l'étiquette lu SUR l'appareil, catalogue,
    // ses habitudes) ; concordantes ⇒ sûr sans toucher ; divergentes ou une vide ⇒ UNE question, jamais une valeur devinée.
    let plan = null; let defautsVus = [];
    try {
      const LR = await import('../publier/lecturesRegles.js');
      const blobs = []; for (const ph of refPhotos.current.filter((p) => p.img).slice(0, 4)) { try { blobs.push(await (await fetch(ph.img)).blob()); } catch (_) {} }
      const texteEt = await LR.lireTexteLocal(blobs);
      const rr = LR.lecturesRegles({ texte: texteEt, marques: [...MARQUES_CONNUES] });
      if (texteEt) refEtiq.current = !!(rr.marque || rr.taille);
      const pr = propositions({ ia: null, couleur, hab: habitudes(fiches), feuilles });
      const val = (x) => (x && typeof x === 'object' ? String(x.valeur || '') : String(x || ''));
      const iaDe = (k) => (k === 'categorie' && tout && tout.categorie && Array.isArray(tout.categorie.noms) ? tout.categorie.noms.join(' > ') : k === 'marque' && tout && tout.marque ? val(tout.marque) : ia ? val(ia[k]) : '');
      const saisiDe = (k) => String((refDit.current[k]) || (marques[k] ? '' : refV.current[k]) || '').trim();
      // (1er janv.) SA catégorie habituelle n'est pas une lecture de CETTE photo : elle confirme l'IA, elle ne la contredit pas (même règle que la série, src/serie/analyse.js).
      const catIa = iaDe('categorie'), habC = val(pr.categorie);
      const catRegles = rr.categorie.length ? [rr.categorie[0]] : habC && (!catIa || concordent('categorie', catIa, habC)) ? [habC] : [];
      const lectures = {
        categorie: { ia: catIa, regles: catRegles, saisi: saisiDe('categorie') },
        marque: { ia: iaDe('marque'), regles: rr.marque, saisi: saisiDe('marque') },
        taille: { ia: iaDe('taille'), regles: rr.taille, saisi: saisiDe('taille') },
      };
      defautsVus = ia && Array.isArray(ia.defautsVus) ? ia.defautsVus : [];
      plan = planAnnonce({ lectures, defauts: etatMode === 'toujours' ? [] : defautsVus });   // « Toujours » : un repère, jamais une question
      // (2 janv. 2027, Julien : « ce n'est pas à moi de faire ça ») La catégorie n'est jamais une question : la feuille la plus proche, « à vérifier ».
      const K = await import('../publier/categorieSeuleApp.js'); const S = await import('../publier/categorieSeule.js');
      const vq = (k) => String(refV.current[k] || '').trim() || (props[k] ? String(props[k].valeur || '') : '');
      const c1 = K.categorieSansQuestion({ plan, pose: props.categorie, dites: [catIa, ...catRegles, ...(rr.categorie || [])], feuilles: await K.feuillesPourChoisir(feuilles), passe: S.passeDesFiches(fiches),
        article: { titre: vq('titre'), marque: vq('marque'), modele: vq('modele'), taille: vq('taille'), description: vq('description') } });
      plan = c1.plan; if (c1.categorie) { props = { ...props, categorie: c1.categorie }; refCatVRM.current = c1.categorie.valeur; }
    } catch (_) { plan = null; }
    const trouves = ORDRE_ANALYSE.filter((k) => props[k] && !String(refV.current[k] || '').trim() && !refRb.current.touches.has(k)).map((k) => ({ cle: k, valeur: props[k].valeur, sur: props[k].sur }));
    if (id !== refAn.current) return;
    setAn((o) => ({ ...o, trouves, montres: trouves.length }));
    const vuePrevue = plan ? vueApresAnalyse({ plan, premiereFois: premiereFoisAcc(M.load(CLE_ACCOMPAGNEMENT, null)) }) : 'pas-a-pas';
    // (23 déc., nouvel-article-anime) LE ROBOT écrit chaque VRAIE valeur, une à une, sous ses yeux (src/enAttente/robotRemplit.js) ;
    // ce qu'il a écrit entre-temps n'est jamais touché ; il peut l'arrêter et le relancer. (22 déc.) un doute n'est JAMAIS posé
    // quand la vue POSE la question (« Prêt à publier ») ; au pas à pas, le doute se pose « À vérifier », jamais « sûr ».
    const items = fileRobot(trouves.filter((x) => !(plan && plan.doutes.includes(x.cle) && !(plan.seules && plan.seules[x.cle]) && vuePrevue !== 'pas-a-pas')).map((x) => ({ ...x,
      extra: x.cle === 'categorie' && props.categorie.catalogId ? { catalogId: props.categorie.catalogId } : null })))
      .map((x) => ({ ...x, marque: !(plan && plan.doutes.includes(x.cle)) && (x.sur || (plan && plan.champs[x.cle] && plan.champs[x.cle].sur)) ? 'sur' : 'verifier' }));
    refProps.current = Object.fromEntries(items.map((x) => [x.cle, x]));
    await jouerRobot(items);
    if (id !== refAn.current) return;
    // (24 déc., ia-prix-propose) LE PRIX CHOISI PAR L'IA : UNE demande compacte (l'article + au plus 8 de SES comparables déjà lus +
    // le calcul fait en code), seulement si l'IA en ligne lui est permise (19,99 €, ou les annonces offertes à 9,99 €) ; aucune requête
    // vers Vinted ni eBay ; la même entrée ⇒ le cache. Pas su ⇒ rien (la règle de SES ventes reste) ; jamais sous SON prix minimum.
    try { const PL = await import('../publier/prixIALecture.js'); const vv = refV.current;
      if (!String(vv.marque || '').trim() && !String(vv.categorie || '').trim()) throw new Error('article inconnu');   // (1er janv. 2027) ni marque ni catégorie : rien à comparer
      const r = await PL.prixIAIci({ M, article: { marque: vv.marque, modele: vv.modele, taille: vv.taille, etat: vv.etat, categorie: vv.categorie, defauts: vv.defauts }, prixMini: plancherIci(vv), numero: vv.numero || null, brouillon: bid() });
      if (id === refAn.current) refPrixIA.current = r && r.estimation ? r : null; } catch (_) {}
    if (id !== refAn.current) return;
    const poses = refRb.current.ecrits;
    setAn((o) => ({ ...o, etat: 'fini', bilan: { remplis: poses.length, verifier: poses.filter((x) => x.marque === 'verifier').length }, dit }));
    // (22 déc., coût) Un champ obligatoire encore vide après la requête unique ⇒ « Compléter avec l'IA » est PROPOSÉ (jamais lancé seul).
    { const manque = ['categorie', 'marque', 'taille', 'etat'].filter((k) => !String(refV.current[k] || '').trim() && !(k === 'marque' && props.marqueAConfirmer));   // une marque déjà lue attend SON « Oui », pas une 2e demande
      setCompl(refCompleter.current && manque.length ? { etat: 'pret', manquants: manque } : null); }
    // (22 déc.) La vue : la 1re fois, le pas à pas complet ; ensuite « Prêt à publier » (ou LA question) directement.
    const memoAcc = M.load(CLE_ACCOMPAGNEMENT, null);
    const vue = plan ? vueApresAnalyse({ plan, premiereFois: premiereFoisAcc(memoAcc) }) : 'pas-a-pas';
    setAuto({ plan, defauts: defautsVus, vue, question: plan ? plan.question : null });
    if (premiereFoisAcc(memoAcc)) { try { M.save(CLE_ACCOMPAGNEMENT, noterAccVu(memoAcc)); } catch (_) {} }
    if (vue !== 'pas-a-pas') {
      for (const k of ['description', 'titre']) if (!String(refV.current[k] || '').trim() && !refRb.current.touches.has(k)) accepter(k);
      const pd = prixPour(refV.current); if (pd && pd.prix != null && !String(refV.current.prix || '').trim() && !refRb.current.touches.has('prix')) { refV.current = { ...refV.current, prix: String(pd.prix) }; setV((o) => (String(o.prix || '').trim() ? o : { ...o, prix: String(pd.prix) })); setMarques((o) => ({ ...o, prix: pd.aVerifier ? 'verifier' : 'sur' })); }
      allerA('ou');   // (24 déc., ia-prix-propose) le prix proposé se confirme JUSTE AVANT de publier (« Publier à ce prix ? », sur SON « Créer »)
    }
    // (22 déc. soir) « PUBLIER TOUT SEUL » : SON réglage pour CE compte (ou le seul compte Vinted où il l'a allumé), l'offre à 20 €,
    // tous les champs obligatoires, aucun doute, un prix de SES ventes ou de SA marge ⇒ VRM crée et met en file, sans toucher.
    // Sinon : un brouillon, UN champ à compléter, dit. Éteint ou hors offre ⇒ rien ne change.
    refPlanSeul.current = plan; deciderSeul(id);
  };
  // (22 déc., décision de Julien — remplace le refus du 11 oct.) LE PRIX DE DÉPART : la RÈGLE sur SES ventes comparables
  // (src/publier/prixDepart.js) — (22 déc. soir) SES ventes (5 datées, même modèle sûr sinon même marque), sinon achat × SA marge,
  // sinon l'estimation de l'IA « à vérifier » (jamais seule pour publier) ; jamais sous le plancher (prix mini, sinon ta règle générale).
  // (24 déc., ia-prix-propose) L'ESTIMATION DE L'IA, quand elle existe, EST la proposition (source 'ia', « à vérifier », jamais
  // autonome : la feuille « Publier à ce prix ? » la confirme toujours) — remontée à SON prix minimum s'il l'a posé depuis.
  const prixPour = (vv) => { const e = refPrixIA.current && refPrixIA.current.estimation; if (e) { const pl = plancherIci(vv); const x = pl != null && e.prix < pl ? validerPrixIA(e, { plancher: pl, nComparables: e.n }) : e; return x ? { ...x, stats: refPrixIA.current.stats } : null; } return prixDepartPour(vv); };
  const prixDepartPour = (vv) => { try { const cleN0 = M.cleNum || ((x) => String(x == null ? '' : x).trim().toUpperCase()); return prixDepart({ marque: vv.marque, categorie: vv.categorie, taille: vv.taille, etat: vv.etat, modele: vv.modele }, ventesPourPrix(M.load, cleN0), { prixAchat: Number(vv.prixAchat) > 0 ? Number(vv.prixAchat) : null, prixMini: Number(vv.prixMini) > 0 ? Number(vv.prixMini) : null, marge: lireReglagesPublier(M.load(CLE_PUBLIER_REGLAGES, null)).marge, estimationIA: refEstime.current }); } catch (_) { return null; } };
  // (27 déc.) IL CHANGE D'AVIS sur l'état après l'analyse : l'état posé par VRM suit, sans nouvel appel ; SA saisie ne bouge pas.
  const choisirEtatIA = (x) => {
    setEtatArt(x); refEtatIA.current = x;
    if (an.etat !== 'fini') return;
    const r = etatApresChoix({ etat: refV.current.etat, marque: marques.etat, lu: refEtatLu.current, defautsVus: auto.defauts, defauts: refV.current.defauts, etatIA: x });
    if (r) { const n = { ...refV.current, etat: r.etat }; const d = marques.description ? String(descriptionRegle(n) || '').trim() : '';
      if (d) n.description = d; refV.current = n; setV(n); setMarques((o) => ({ ...o, etat: r.marque })); }
    if (x.mode === 'toujours') setAuto((o) => (o.question && o.question.type === 'defaut' ? { ...o, question: null } : o));
  };
  // SON toucher sur un défaut : « Garder » l'ajoute aux défauts (la description le dira), « Retirer » l'écarte.
  const deciderUnDefaut = (idD, statut) => {
    setAuto((o) => {
      const d = (o.defauts || []).find((x) => x.id === idD); const defauts = deciderDefaut(o.defauts, idD, statut);
      if (d && statut === 'garde') { const deja = String(refV.current.defauts || '').trim(); const t = deja ? deja.replace(/[.\s]+$/, '') + '. ' + d.phrase : d.phrase;
        refV.current = { ...refV.current, defauts: t, description: '' }; setV((x) => ({ ...x, defauts: t, description: '' })); setMarques((x) => ({ ...x, defauts: 'sur', description: undefined })); }
      const question = o.question && o.question.type === 'defaut' ? (defautsEnAttente(defauts)[0] ? { type: 'defaut', defaut: defautsEnAttente(defauts)[0] } : null) : o.question;
      return { ...o, defauts, question };
    });
  };
  // SON toucher sur « Compléter avec l'IA » : la 2e requête, une fois ; une valeur n'est posée que dans un champ encore VIDE,
  // marquée « à vérifier » (jamais une saisie écrasée).
  const completerIA = async () => {
    const f = refCompleter.current; if (!f) return; const id = refAn.current;
    setCompl((o) => (o ? { ...o, etat: 'encours' } : o));
    let out = null; try { out = await f({ dejaLa: { ...refV.current } }); } catch (_) { out = null; }
    if (id !== refAn.current) return;
    refCompleter.current = null;
    if (out && out.marqueAConfirmer) { setMarqueAC(out.marqueAConfirmer); }
    const poses = {}; for (const [k, x] of Object.entries(out || {})) if (k !== 'marqueAConfirmer' && !(k === 'catalogId' && String(refV.current.categorie || '').trim())) if (x && !String(refV.current[k] || '').trim() && !refRb.current.touches.has(k)) poses[k] = x;
    if (Object.keys(poses).length) { refV.current = { ...refV.current, ...poses }; setV((o) => { const n = { ...o }; for (const [k, x] of Object.entries(poses)) if (!String(n[k] || '').trim()) n[k] = x; return n; });
      setMarques((o) => { const n = { ...o }; for (const k of Object.keys(poses)) if (k !== 'catalogId') n[k] = 'verifier'; return n; }); }
    const reste = ['categorie', 'marque', 'taille', 'etat'].filter((k) => !String(refV.current[k] || '').trim());
    setCompl(reste.length ? { etat: 'rien', manquants: reste } : null);
  };
  // (2 janv. 2027) Le titre ou la marque écrits APRÈS (ou sans) l'analyse : la catégorie vide se remplit seule, « à vérifier », et suit ce
  // qu'il écrit tant qu'il ne l'a pas touchée.
  React.useEffect(() => {
    const libre = () => { const x = String(refV.current.categorie || '').trim(); return !refRb.current.touches.has('categorie') && (!x || (x === refCatVRM.current && refCatSaisie.current)); };
    if (an.etat === 'encours' || rb.etat === 'ecrit' || etape === 'photos' || !libre()) return undefined;
    const i = setTimeout(async () => {
      let c = null; try { const K = await import('../publier/categorieSeuleApp.js'); c = await K.categorieDepuisSaisie(refV.current, M.load('vrm_fiches_neuves', {}) || {}); } catch (_) { c = null; }
      if (!c || !libre() || c.categorie === refV.current.categorie) return;
      refCatVRM.current = c.categorie; refCatSaisie.current = true;
      refV.current = { ...refV.current, ...c }; setV((o) => ({ ...o, ...c })); setMarques((o) => ({ ...o, categorie: 'verifier' }));
    }, 900);
    return () => clearTimeout(i);
  }, [v.titre, v.marque, v.modele, v.categorie, an.etat, rb.etat, etape]); // eslint-disable-line react-hooks/exhaustive-deps
  const repondre1 = (champ, x) => { refV.current = { ...refV.current, [champ]: x }; setV((o) => ({ ...o, [champ]: x })); setMarques((o) => ({ ...o, [champ]: 'sur' })); setAuto((o) => ({ ...o, question: null })); };
  const allerA = (e) => { setEtape(e); setLoin((l) => (ETAPES_NA_ORDRE.indexOf(e) > ETAPES_NA_ORDRE.indexOf(l) ? e : l)); setRaison(''); try { const d = refDefile.current && refDefile.current.closest('.n-feuille-corps'); if (d) d.scrollTop = 0; } catch (_) {} };
  // (21 déc., publier-refonte) LE PARCOURS QUE JULIEN DÉCRIT : photos → analyse → description → titre → champs → prix → où.
  // Rien de proposé n'est posé sans lui : « Accepter » pose la proposition (marquée « Rempli par VRM »), « Modifier » ouvre la saisie.
  // (23 déc., nouvel-article-anime) UN parcours continu : photos → les détails (le robot remplit sous ses yeux) → prix → où → prêt.
  const SUITE_NA = { photos: 'details', details: 'prix', prix: 'ou' };
  const AVANT_NA = { details: 'photos', prix: 'details', ou: 'prix' };
  const proposeDe = (k) => { const x = String(v[k] || '').trim(); if (x) return x; return String((k === 'titre' ? titreRegle(v) : descriptionRegle(v)) || '').trim(); };
  const parDe = (k) => (!proposeDe(k) ? '' : String(v[k] || '').trim() && marques[k] && an.mode === 'ia' && !estIOS() ? 'ia' : 'regles');
  const accepter = (k) => { const x = proposeDe(k); if (x) { refV.current = { ...refV.current, [k]: x }; setV((o) => ({ ...o, [k]: x })); setMarques((o) => ({ ...o, [k]: 'sur' })); } };
  const continuer = () => {
    if (etape === 'photos') { allerA('details'); if (an.etat === 'avant' && refPhotos.current.length) lancerAnalyse(); return ''; }
    if (etape === 'details' && rb.etat === 'pause') { reprendre(); return ''; }
    if (etape === 'details' && (an.etat === 'encours' || rb.etat === 'ecrit')) return '';
    if (etape === 'prix') return continuerPrix();
    if (SUITE_NA[etape]) { allerA(SUITE_NA[etape]); return ''; }
    return '';
  };
  // (23 déc., article-pilote) SON « Oui » au prix (ou « Continuer » sur SON prix tapé) : le prix vaut pour CE prix ; le compteur
  // d'accords monte (même prix que proposé) ou repart de zéro (changé) ; 12 d'affilée ⇒ « Ne plus te demander ? » UNE fois.
  // « Publier tout seul » en attente de ce oui ⇒ l'annonce part (la file existante, les plafonds de l'extension inchangés).
  // La décision « Publier tout seul » (après l'analyse, et de nouveau sur SON « Oui » au prix : rien n'est figé).
  // Une question du plan (catégorie, étiquette…) est réglée quand IL a lui-même rempli ce(s) champ(s) depuis : elle ne bloque plus.
  const questionOuverte = (plan) => { const q = plan && plan.question; if (!q) return null;
    const ch = Array.isArray(q.champs) && q.champs.length ? q.champs : q.champ ? [q.champ] : [];
    return ch.length && ch.every((k) => refRb.current.touches.has(k) && String(refV.current[k] || '').trim()) ? null : q; };
  const deciderSeul = (id, { feuille = true } = {}) => {
    if (refEtat.current.etape === 'photos') return;   // (27 déc.) il est revenu à l'étape 1 : VRM ne l'emmène pas ailleurs
    const plan = refPlanSeul.current;
    try {
      const R = lireReglagesPublier(M.load(CLE_PUBLIER_REGLAGES, null));
      const seuls = R.seul.filter((k) => k.startsWith('vinted:'));
      const o2 = refOu.current && refOu.current.site ? refOu.current : seuls.length === 1 ? { site: 'vinted', compte: seuls[0].slice(7) } : null;
      if (o2 && publierSeulAllume(R, o2.site, o2.compte)) {
        const pd = prixPour(refV.current);
        if (pd && pd.prix != null && !String(refV.current.prix || '').trim() && !refRb.current.touches.has('prix')) { refV.current = { ...refV.current, prix: String(pd.prix) }; setV((x) => (String(x.prix || '').trim() ? x : { ...x, prix: String(pd.prix) })); setMarques((x) => ({ ...x, prix: pd.aVerifier ? 'verifier' : 'sur' })); }
        const vv = refV.current;
        const ficheS = { titre: String(vv.titre || '').trim() || titreRegle(vv), description: String(vv.description || '').trim() || descriptionRegle(vv), categorie: vv.categorie, marque: vv.marque, taille: vv.taille, etat: vv.etat,
          couleurs: [vv.couleur, vv.couleur2].filter(Boolean), colis: vv.colis, prix: vv.prix };
        const manque = manquesDepot(ficheS, refPhotos.current.filter((p) => p.img).length, 'publier', null).manque;
        // (23 déc., article-pilote) Rien ne part sans SON « Oui » sur CE prix — sauf « Valider le prix » éteint par LUI, prix sûr, au-dessus de SON plancher.
        const prixSeul = !refRb.current.touches.has('prix') && prixPoseSeulPermis({ validerPrix: R.validerPrix, prix: pd, plancher: plancherIci(refV.current) });
        const d = decisionPublierSeul({ offre: publierSeulDansOffre((() => { try { return abonnementPublie(); } catch (_) { return null; } })()), allume: true, manque, doute: questionOuverte(plan), prix: pd,
          prixOui: refPrixOui.current, prixActuel: vv.prix, prixSeul });
        if (d.geste !== 'rien' && (id == null || id === refAn.current)) {
          const avant = refSeul.current;
          refSeul.current = { ...d, ou: o2, prixSource: pd ? pd.source : null };
          setSeul({ ...d }); setOu(o2); if (d.geste === 'brouillon' && !(avant && avant.geste === 'brouillon' && avant.champ === d.champ)) setTimeout(() => noterSeul('brouillon', '', d.champ), 0);
          if (d.geste === 'publier') { refPrixSeul.current = d.raison === 'prix-seul' || (d.raison === 'oui' && refPrixSeul.current === true); allerA('ou'); setSeulGo(true); }
          if (d.geste === 'prix' && !feuille) return;   // la question attend « Créer »
          if (d.geste === 'prix') { allerA('ou'); setConfPrix(true); }   // (24 déc.) la confirmation juste avant de publier
        }
      }
    } catch (_) {}
  };
  // (24 déc., ia-prix-propose) L'ÉTAT DE LA CONFIRMATION pour le prix du champ (src/publier/prixIA.js `confirmationPrix`).
  const etatPrix = () => { try {
    const vv = refV.current; const pd = prixPour(vv); const x = String(vv.prix || '').trim();
    const touche = refRb.current.touches.has('prix') || !pd || pd.prix == null || (!!x && !ouiVautPour(pd.prix, x));
    const poseSeul = !touche && prixPoseSeulPermis({ validerPrix: lireReglagesPublier(M.load(CLE_PUBLIER_REGLAGES, null)).validerPrix, prix: pd, plancher: plancherIci(vv) });
    return confirmationPrix({ prixActuel: x || (pd && pd.prix), touche, oui: refPrixOui.current, poseSeul, source: pd && pd.source });
  } catch (_) { return { etat: 'demander' }; } };
  // « Continuer » à l'étape du prix : la proposition posée dans un champ VIDE (marquée « proposé »), puis « Où » — la confirmation
  // vient sur « Créer ».
  const continuerPrix = () => {
    const pd = prixPour(refV.current);
    if (!String(refV.current.prix || '').trim() && pd && pd.prix != null && !refRb.current.touches.has('prix')) { const f = String(pd.prix); refV.current = { ...refV.current, prix: f }; setV((o) => ({ ...o, prix: f })); setMarques((o) => ({ ...o, prix: pd.aVerifier ? 'verifier' : 'sur' })); }
    allerA('ou');
    // (1er janv. 2027) Le robot avait gardé un brouillon (« il manque la marque ») et IL l'a complété depuis : la décision est refaite sur la fiche
    // d'AUJOURD'HUI. Sans ça, « Valider le prix » éteint n'agissait plus (aucune question, donc aucune reprise) et le manque déjà réglé restait
    // dit. La question du prix, elle, vient toujours sur « Créer ».
    if (refSeul.current && refSeul.current.geste !== 'publier') deciderSeul(null, { feuille: false });
    return '';
  };
  // « Publier » dans la feuille : SON accord vaut pour CE prix ; l'annonce part (ou « Publier tout seul » reprend sa décision).
  const publierAuPrix = () => { setConfPrix(false); const avant = refSeul.current; direOuiPrix(); if (refSeul.current && refSeul.current.geste === 'publier' && refSeul.current !== avant) return ''; return reserver(); };   // « Publier tout seul » repris ⇒ c'est lui qui crée (une fois)
  // « Changer le prix » : la saisie du prix, ouverte ; son prix tapé sera le sien (aucune 2e confirmation).
  const changerPrixFeuille = () => { setConfPrix(false); try { const R0 = lireReglagesPublier(M.load(CLE_PUBLIER_REGLAGES, null)); M.save(CLE_PUBLIER_REGLAGES, changerReglagePublier(R0, 'accords', 0)); } catch (_) {} allerA('prix'); setPrixOuvert(true); setTimeout(() => changerPrix0(), 60); return ''; };   // un prix changé : la série d'accords repart de zéro
  const direOuiPrix = () => {
    const pd = prixPour(refV.current);
    let final = String(refV.current.prix || '').trim();
    if (!final && pd && pd.prix != null) { final = String(pd.prix); refV.current = { ...refV.current, prix: final }; setV((o) => ({ ...o, prix: final })); setMarques((o) => ({ ...o, prix: 'sur' })); }
    if (!final) { allerA('ou'); return ''; }
    const R0 = lireReglagesPublier(M.load(CLE_PUBLIER_REGLAGES, null));
    const touche = refRb.current.touches.has('prix');
    // « Valider le prix » éteint par LUI : le prix proposé SÛR, au-dessus de SON plancher, est posé sans question (noté) ; sinon on demande.
    const seulIci = !touche && prixPoseSeulPermis({ validerPrix: R0.validerPrix, prix: pd, plancher: plancherIci(refV.current) }) && ouiVautPour(pd.prix, final);
    refPrixOui.current = final; refPrixSeul.current = seulIci;
    if (!seulIci && pd && pd.prix != null) { try {
      const n = noterAccordPrix(R0.accords, { propose: touche ? null : pd.prix, final });
      const R1 = changerReglagePublier(R0, 'accords', n); M.save(CLE_PUBLIER_REGLAGES, R1);
      if (proposerNePlusDemander(R1)) setNePlus(true);
    } catch (_) {} }
    allerA('ou');
    if (refSeul.current && refSeul.current.geste !== 'publier') deciderSeul(null);   // SON oui ⇒ la décision refaite sur la fiche d'AUJOURD'HUI
    return '';
  };
  // « Ne plus te demander ? » : Oui ⇒ « Valider le prix » éteint (réversible dans Réglages) ; « Continuer à demander » ⇒ zéro.
  const repondreNePlus = (oui) => { try { const R0 = lireReglagesPublier(M.load(CLE_PUBLIER_REGLAGES, null)); M.save(CLE_PUBLIER_REGLAGES, oui ? changerReglagePublier(R0, 'validerPrix', false) : changerReglagePublier(R0, 'accords', 0)); } catch (_) {} setNePlus(false); return ''; };
  // LE DÉTOURAGE : allumé, chaque photo pas encore détourée l'est ICI, une à la fois (l'analyse et le robot continuent) ; éteint,
  // les originaux reviennent (rien n'est effacé). Une photo ratée garde son original, et c'est dit.
  const basculerDetour = async (on) => {
    setDetour((o) => ({ ...o, on: !!on })); if (!on || refDetour.current.encours) return;
    setDetour((o) => ({ ...o, encours: true, rates: 0 }));
    const reg = await reglageDetourage(M.STUDIO_BASE); let rates = 0;
    for (;;) {
      if (!refDetour.current.on) break;
      const p = refPhotos.current.find((x) => x.img && !x.detoure && !x.detourKo); if (!p) break;
      const r = await detourerPhoto(p.img, reg);
      if (r && r.ok && r.img) changer(p.cle, { detoure: r.img }); else { rates++; changer(p.cle, { detourKo: true }); }
      await new Promise((ok) => setTimeout(ok, 0));
    }
    setDetour((o) => ({ ...o, encours: false, rates }));
  };
  // (23 déc., lot sans-achat-10) Le plancher d'un prix posé seul : SON prix minimum (la règle générale arrive par src/gardePrix.js) —
  // JAMAIS l'achat + 10 % ; aucun ⇒ null ⇒ la question revient.
  const plancherIci = (vv) => (Number(vv && vv.prixMini) > 0 ? Number(vv.prixMini) : null);
  const srcPhoto = (p) => (detour.on && p.detoure ? p.detoure : p.img || p.apercu);
  const retour = AVANT_NA[etape] ? () => allerA(AVANT_NA[etape]) : null;
  // Ce qui part avec la fiche : TOUS les champs (les mêmes clés que l'atelier, src/atelier/Atelier.jsx `enregistrer`).
  const champsFiche = () => {
    const t = (x) => String(x == null ? '' : x).trim();
    const couleurs = [v.couleur, v.couleur2].map(t).filter((c, i, l) => c && l.indexOf(c) === i).slice(0, 2);
    return { modele: t(v.modele), marque: t(v.marque), taille: t(v.taille), etat: t(v.etat), couleurs, matieres: t(v.matiere) ? [t(v.matiere)] : [], categorie: t(v.categorie),
      catalogId: t(v.catalogId), ...(['petit', 'moyen', 'grand'].includes(v.colis) ? { colis: v.colis } : {}),
      ...(t(v.defauts) ? { defauts: t(v.defauts) } : {}), ...(t(v.motsCles) ? { motsCles: t(v.motsCles) } : {}), ...(t(v.mesures) ? { mesures: t(v.mesures) } : {}), ...(v.mesuresCm ? { mesuresCm: v.mesuresCm } : {}),   // (22 déc.) ce que dit la description
      ...(refPrixSeul.current ? { prixPar: 'vrm' } : {}),   // (23 déc., article-pilote) « prix posé par VRM » (sans sa question), visible sur la fiche
      ...(v.choixVinted && typeof v.choixVinted === 'object' ? { choixVinted: v.choixVinted } : {}), sites: v.sites && typeof v.sites === 'object' ? v.sites : {},
      // (21 déc., publier-refonte) Ce que VRM a rempli (et qu'il n'a pas réécrit) : « Publier » le marque encore, champ par champ.
      remplisVRM: Object.fromEntries(Object.entries(marques).filter(([, m]) => m === 'sur' || m === 'verifier')), parIA: an.mode === 'ia' };
  };
  // LA FIN : les photos se rangent dans la carte du dossier (sa plaque N°), puis la fiche s'affiche. Transform + opacity, ≤ 420 ms ;
  // mouvement réduit : rien ne vole, la fiche s'affiche.
  const ranger = async () => {
    const carte = refCarte.current;
    const tuiles = carte ? [...document.querySelectorAll('[data-ea-trt] .ea-tuile')].filter((t) => { const q = t.getBoundingClientRect(); return q.bottom > 0 && q.top < innerHeight; }).slice(0, 24) : [];   // 25+ photos : seules celles À L'ÉCRAN volent
    if (!carte || !tuiles.length || mouvementReduit() || typeof tuiles[0].animate !== 'function') return;
    const c = carte.getBoundingClientRect(); const cx = c.left + 52, cy = c.top + c.height / 2;
    const pas = Math.min(18, 160 / Math.max(1, tuiles.length));
    const anims = tuiles.map((t, i) => { const q = t.getBoundingClientRect();
      return t.animate([{ transform: 'none', opacity: 1 }, { transform: `translate3d(${cx - (q.left + q.width / 2)}px, ${cy - (q.top + q.height / 2)}px, 0) scale(.3)`, opacity: 0 }],
        { duration: 340, delay: i * pas, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' }); });
    try { await Promise.all(anims.map((a) => a.finished)); } catch (_) {}
    try { await carte.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.025)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }).finished; } catch (_) {}
  };
  const finir = async (r, photosOk) => {
    setPhase('fin'); if (global) effacerBrouillon();   // (23 déc.) l'article existe : le brouillon n'a plus lieu d'être
    if (photosOk) await ranger();
    if (global) { setFait({ numero: r.numero, fiche: r.fiche, photosOk }); try { window.dispatchEvent(new Event('vrm:en-attente')); } catch (_) {} }
    else onCree(r.fiche);
  };
  // L'enregistrement raté (la ligne studio pas écrite) : « Réessayer » réécrit les photos qui manquent, par le même chemin
  // (src/studioPhoto.js `lireStudioTout` puis `ajouterPhotosDossier`, par pages : une lecture ratée n'écrit rien).
  const reenregistrer = async () => {
    const c = refCree.current; if (!c) return;
    tous('enregistrement'); setEtapes((e) => ({ ...e, enreg: 'encours' }));
    let ok = false;
    try {
      const { lireStudioTout, ajouterPhotosDossier } = await import('../studioPhoto.js');
      const ids = (c.fiche && c.fiche.depot && c.fiche.depot.photos) || [];
      const lu = await lireStudioTout(M.STUDIO_BASE, M.cleNum(c.numero));
      if (lu) {
        const deja = new Set(lu.photos.map((x) => x && x.id));
        const neuves = c.finales.map((img, i) => ({ id: ids[i], img, at: c.fiche.creeAt })).filter((x) => x.id && !deja.has(x.id));
        const w = neuves.length ? await ajouterPhotosDossier(M.STUDIO_BASE, M.cleNum(c.numero), c.numero, neuves) : { ok: true };
        ok = !!(w && w.ok);
      }
    } catch (_) { ok = false; }
    if (!ok) { tous('erreur-enreg'); setEtapes((e) => ({ ...e, enreg: 'erreur' })); return; }
    tous('enregistre'); setEtapes((e) => ({ ...e, enreg: 'fait' }));
    await finir({ numero: c.numero, fiche: c.fiche }, true);
  };
  // « Réserver » n'est jamais grisé : il ATTEND la fin de l'analyse (la préparation la montre), puis réserve. Une photo illisible
  // ⇒ retour à la grille, dit (« Une photo est à reprendre ») : rien n'est réservé avec une photo en moins sans qu'il le voie.
  const reserver = async () => {
    setRaison('');
    // (24 déc., ia-prix-propose) RIEN NE PART sans SA confirmation du prix proposé (« Publier à ce prix ? ») ; un prix qu'IL a tapé
    // est le sien (aucune 2e confirmation) ; sans prix, l'article reste un brouillon (rien n'est publié).
    if (!publicationPermise(etatPrix()) && etatPrix().etat === 'demander') { setConfPrix(true); return ''; }
    // La préparation s'ouvre en haut de la feuille (l'étape « Où » a pu défiler) : rien ne saute en changeant de vue.
    try { const d = refDefile.current && refDefile.current.closest('.n-feuille-corps'); if (d) d.scrollTop = 0; } catch (_) {}
    if (refFile.current.length || refTourne.current) {
      setPhase('traitement'); setEtapes({ numero: null, dossier: 'attente', marque: null, enreg: 'attente' });
      try { await traiter(); } catch (_) {}
    }
    if (refPhotos.current.some((p) => p.etat === 'erreur')) { setPhase('photos'); setEtapes(null); const t = tr('ea.trt.reprendre'); setRaison(t); return t; }
    // (23 déc., créer-une-annonce) Un article du Studio repris : SA fiche est complétée (par SON id), son N° gardé, ses photos sont
    // déjà dans son dossier — rien n'est recréé ni réécrit.
    if (refExistant.current && typeof M.modifierArticleEnAttente === 'function') {
      const f0 = refExistant.current; const ch = champsFiche();
      const maj = { ...ch, titre: String(v.titre || '').trim() || titreRegle(v), description: texteAPublier(String(v.description || '').trim() || descriptionRegle(v), motsDeLigne(v.motsCles)),
        ...(String(v.prix || '').trim() ? { prix: v.prix } : {}), site: ou.site, compte: ou.compte };
      // (27 déc., audit) SES photos d'abord : ajoutées, retirées, rangées, détourées — elles s'affichaient puis se perdaient. Refus ⇒ dit, rien n'est fini.
      if (refPhotos.current.length || refConnues.current.length) {
        setPhase('traitement'); setEtapes({ numero: f0.numero, dossier: 'fait', marque: null, enreg: 'encours' });
        let px = null; try { const { enregistrerPhotosExistant } = await import('./photosExistant.js');
          const voulues = refPhotos.current.filter((p) => p.etat === 'pret' && (p.idStudio || p.img)).map((p) => ({ ...(p.idStudio ? { id: p.idStudio } : {}), ...(refDetour.current.on && p.detoure ? { img: p.detoure } : p.idStudio ? {} : { img: p.img }), empreinte: p.empreinte }));
          px = voulues.length ? await enregistrerPhotosExistant(M, f0, { connues: refConnues.current, voulues }) : { ok: true }; } catch (_) { px = null; }
        setPhase('photos'); setEtapes(null);
        if (!px || !px.ok) { const t = tr('na.photosPasEcrites'); setRaison(t); return t; }
        if (px.patch) Object.assign(f0, px.patch);
      }
      let ok = false; try { ok = !!M.modifierArticleEnAttente(f0.id, maj); } catch (_) { ok = false; }
      if (!ok) { const t = tr('ea.refus.numeros'); setRaison(t); return t; }
      const fiche = { ...f0, ...maj };
      await finir({ ok: true, numero: f0.numero, fiche }, true);
      if (refPrixSeul.current && !(refSeul.current && refSeul.current.geste === 'publier')) noterSeul('prix', f0.numero);
      return tr('ea.cree', { n: f0.numero });
    }
    const prets = refPhotos.current.filter((p) => p.etat === 'pret');
    let imgs = prets.map((p) => (refDetour.current.on && p.detoure ? p.detoure : p.img));   // (23 déc.) SES photos détourées s'il l'a choisi
    // (21 déc., publier-serie) « Fond propre » allumé : chaque photo traitée ICI (lumière, netteté, 3:4, fond du préréglage) ;
    // une photo que le traitement ne rend pas garde son image ; les ORIGINAUX sont gardés dans le dossier après la réservation.
    const originaux = imgs.slice();
    if (fondUn.fondPropre && filigraneIci().ok && imgs.length) {
      setPhase('traitement'); setEtapes({ numero: null, dossier: 'attente', marque: null, enreg: 'attente' });
      try { const { traiterPhoto } = await import('../serie/traitement.js'); const out = [];
        for (const im of imgs) { let r = null; try { r = await traiterPhoto(im, fondUn); } catch (_) { r = null; } out.push(r && r.ok && r.img ? r.img : im); }
        imgs = out; } catch (_) {}
    } else if (imgs.length && (fondUn.redresser !== false || fondUn.recadrer !== false)) {
      // (22 déc., annonce-complete) Sans fond propre : redressée, recadrée sur l'article, au format, lumière — l'objet jamais changé.
      setPhase('traitement'); setEtapes({ numero: null, dossier: 'attente', marque: null, enreg: 'attente' });
      try { const { traiterPhoto } = await import('../serie/traitement.js'); const out = [];
        for (const im of imgs) { let r = null; try { r = await traiterPhoto(im, { ...fondUn, fondPropre: false }); } catch (_) { r = null; } out.push(r && r.ok && r.img ? r.img : im); }
        imgs = out; } catch (_) {}
    }
    const avant = refPhotos.current;
    setPhase('traitement');
    setEtapes({ numero: null, dossier: 'encours', marque: null, enreg: imgs.length ? 'attente' : 'sans' });
    let finales = imgs;
    // Appelé par `creerArticleEnAttente` APRÈS la réservation du N° (le dossier existe) : la marque, photo par photo.
    const photosDe = async (f) => {
      setEtapes((e) => ({ ...e, numero: f.numero, dossier: 'fait' }));
      if (!marquer) { tous('enregistrement'); setEtapes((e) => ({ ...e, marque: 'sans', enreg: 'encours' })); return null; }
      const { marquerPhotos } = await import('./photos.js');
      const { numeroPortable } = await import('./filigrane.js');
      if (numeroPortable(f.numero) == null) { tous('enregistrement'); setEtapes((e) => ({ ...e, marque: 'impossible', enreg: 'encours' })); return null; }
      const out = imgs.map(() => null);
      let nFait = 0;
      setEtapes((e) => ({ ...e, marque: { fait: 0, total: imgs.length } }));
      const marquerUne = async (i) => {
        changer(prets[i].cle, { etat: 'marquage' });
        let m = null; try { m = await marquerPhotos([imgs[i]], { numero: f.numero }); } catch (_) { m = null; }
        if (m && typeof m[0] === 'string') { out[i] = m[0]; nFait++; changer(prets[i].cle, { etat: 'marque', img: m[0] }); setEtapes((e) => ({ ...e, marque: { fait: nFait, total: imgs.length } })); return; }
        changer(prets[i].cle, { etat: 'erreur-marque' });
      };
      for (let i = 0; i < imgs.length; i++) await marquerUne(i);
      // Une marque ratée est DITE sur sa photo : « Réessayer », ou « Continuer sans la marque » (alors AUCUNE photo n'est dite marquée).
      while (out.some((x) => !x)) {
        setAttendMarque(true);
        const rep = await new Promise((ok) => { refReponse.current = ok; });
        setAttendMarque(false);
        if (typeof rep === 'string' && rep.startsWith('reessayer:')) { const i = prets.findIndex((p) => p.cle === rep.slice(10)); if (i >= 0) await marquerUne(i); continue; }
        tous('enregistrement'); setEtapes((e) => ({ ...e, marque: 'sans', enreg: 'encours' })); return null;
      }
      tous('enregistrement'); setEtapes((e) => ({ ...e, enreg: 'encours' }));
      finales = out;
      return out;
    };
    // (7 déc., lot reglages-donnees) SON réglage « Marquer mes photos » est passé : éteint ⇒ aucune marque posée.
    // (1er janv. 2027, v20-publier) HORS LIGNE : le code de la réservation arrive à la demande ; sans réseau il ne venait pas, rien n'attrapait
    // l'échec et « Réservation du N°… » tournait sans fin. Un échec revient aux étapes, tout gardé, et le DIT.
    let r = null;
    try { r = await M.creerArticleEnAttente({ titre: String(v.titre || '').trim() || titreRegle(v), marque: v.marque, description: texteAPublier(String(v.description || '').trim() || descriptionRegle(v), motsDeLigne(v.motsCles)), prix: v.prix, site: ou.site, compte: ou.compte, photos: imgs, empreintes: prets.map((p) => p.empreinte).filter(Boolean), marquer, photosDe: imgs.length ? photosDe : null }); } catch (e) { r = { ok: false, raison: 'reseau' }; }
    if (!r || !r.ok) { const t = tr('ea.refus.' + ((r && r.raison) || 'numeros')); setPhotos(avant); setPhase('photos'); setEtapes(null); setRaison(t); return t; }
    setEtapes((e) => ({ ...e, numero: r.numero, dossier: 'fait' }));
    // (21 déc., nouvel-article) Tous les champs sur SA fiche, par SON id (le même chemin que l'atelier) — après SON « Réserver ».
    if (r.fiche && r.fiche.id && typeof M.modifierArticleEnAttente === 'function') { const ch = champsFiche(); try { if (M.modifierArticleEnAttente(r.fiche.id, ch)) r.fiche = { ...r.fiche, ...ch }; } catch (_) {} }
    if (!imgs.length) { await finir(r, true); return tr('ea.cree', { n: r.numero }); }
    // (7 déc.) Les images que la création a VRAIMENT écrites (la marque à clé est posée par `creerArticleEnAttente`) :
    //    « Réessayer » réécrit celles-ci, jamais les photos d'avant la marque.
    if (Array.isArray(r.finales) && r.finales.length === imgs.length) finales = r.finales;
    setEtapes((e) => ({ ...e, marque: (marquer && r.fiche && r.fiche.marquees) ? { fait: imgs.length, total: imgs.length } : 'sans' }));
    refCree.current = { numero: r.numero, fiche: r.fiche, finales };
    if (originaux.some((o, i) => o !== imgs[i]) && r.fiche && r.fiche.id) { try { const orig = originaux.map((img, k) => ({ id: r.fiche.id + '-orig-' + k, img, at: r.fiche.creeAt }));
      if (typeof M.garderOriginaux === 'function') await M.garderOriginaux(r.numero, orig); else if (M.STUDIO_BASE) { const { ajouterPhotosDossier } = await import('../studioPhoto.js'); await ajouterPhotosDossier(M.STUDIO_BASE, M.cleNum(r.numero), r.numero, orig); } } catch (_) {} }
    if (!r.photosOk) { tous('erreur-enreg'); setEtapes((e) => ({ ...e, enreg: 'erreur' })); return ''; }
    tous('enregistre'); setEtapes((e) => ({ ...e, enreg: 'fait' }));
    await finir(r, true);
    if (refPrixSeul.current && !(refSeul.current && refSeul.current.geste === 'publier')) noterSeul('prix', r.numero);   // (23 déc.) le prix posé par VRM, au journal
    return tr('ea.cree', { n: r.numero });
  };
  const sansMarque = () => { const r = refReponse.current; refReponse.current = null; if (r) r('sans'); };
  // (22 déc. soir) « Publier tout seul » : « Créer » lancé par VRM, une fois, sur l'état frais de ce rendu (jamais une fermeture périmée).
  React.useEffect(() => { if (!seulGo || etape !== 'ou' || phase !== 'photos') return; setSeulGo(false); reserver(); }, [seulGo, etape]); // eslint-disable-line react-hooks/exhaustive-deps
  // Le journal : d'où vient chaque champ (lu, saisi, règles, ventes, marge — jamais le moteur d'IA), ligne synchronisée.
  const noterSeul = (geste, numero, champ) => { try {
    const c = refSeul.current; const vv = refV.current;
    const champs = provenances({ champs: { categorie: vv.categorie, marque: vv.marque, taille: vv.taille, etat: vv.etat, couleur: vv.couleur, titre: vv.titre, description: vv.description, prix: vv.prix },
      marques, saisis: new Set([...Object.keys(edite || {}).filter((k) => edite[k]), ...refRb.current.touches]), prixSource: c && c.prixSource });
    M.save(CLE_JOURNAL_SEUL, noterJournalSeul(M.load(CLE_JOURNAL_SEUL, []), { geste, numero, champ, prixSeul: refPrixSeul.current, compte: c && c.ou ? c.ou.compte : '', champs }));
  } catch (_) {} };
  const continuerSansPhotos = async () => { const c = refCree.current; if (!c) return ''; await finir({ numero: c.numero, fiche: c.fiche }, false); return ''; };
  const enregistrer = async () => {
    const f = fait && fait.fiche; if (!f) return '';
    let imgs = null; try { const { lireStudioTout } = await import('../studioPhoto.js'); const st = await lireStudioTout(M.STUDIO_BASE, M.cleNum(f.numero)); imgs = st && Array.isArray(st.photos) ? st.photos.map((p) => p.img).filter(Boolean) : null; } catch (_) { imgs = null; }
    if (imgs == null) { setSortie(tr('ea.photosPasLues')); return ''; }
    if (!imgs.length) { setSortie(tr('ea.aucunePhoto')); return ''; }
    // (12 déc., studio-qualite) marquées pour SA fiche et relues (src/sortieMarquee.js) ; ratée ⇒ rien ne sort, dit.
    const { sortirPhotosMarquees } = await import('./photos.js'); const r = await sortirPhotosMarquees(M, imgs, f.numero, 'N' + f.numero); const x = r.sortie;
    setSortie(x === 'sansMarque' ? tr('ea.sortie.sansMarque') : x === 'partage' || x === 'telecharge' ? tr('ea.photosSorties', { n: imgs.length }) + (r.marquee ? '' : ' · ' + tr('ea.sortie.reglage')) : x === 'pretes' ? tr('ea.photosTouche') : x === 'annule' ? '' : tr('ea.photosPasSorties')); return '';
  };
  const basculerMarque = (actif) => { setMarquerIci(!!actif); M.save(CLE_MARQUER, { actif: !!actif, at: new Date().toISOString() }); M.emettreClesRelues([CLE_MARQUER]); };
  // (Loi des hooks : AVANT tout retour anticipé — #300 « moins de hooks » à la fermeture.) Le champ que le robot écrit vient sous ses yeux (sans saut : au plus près ; mouvement réduit : sans glisser).
  React.useEffect(() => {
    if (rb.etat !== 'ecrit' || !rb.cle) return;
    const el = suivreRobot && refDefile.current && refDefile.current.querySelector(`[data-na-champ="${rb.cle}"]`);
    if (el && typeof el.scrollIntoView === 'function') { try { el.scrollIntoView({ block: 'nearest', behavior: mouvementReduit() ? 'auto' : 'smooth' }); } catch (_) {} }
  }, [rb.etat, rb.cle]);
  // (1er janv. 2027, v20-publier) LA GRILLE DE TAILLES de SA catégorie, servie par Vinted : un livre, un sac n'ont PAS de taille. Sans elle,
  // « Il manque : la taille » ne s'éteignait jamais pour eux (l'article n'était jamais prêt).
  const CVna = useCategoriesVinted([v.categorie]);
  const grilleNa = v.categorie ? CVna.grilleDe(v.categorie) || null : null;
  // Sans IA (un téléphone), l'étape « Les détails » s'ouvre EN HAUT : le robot n'écrit que l'état et la couleur, le suivre menait au
  // milieu du formulaire, la catégorie et la marque vides cachées au-dessus.
  const suivreRobot = an.mode === 'ia';
  if (fait) {
    // (21 déc., nouvel-article — « jamais un cul-de-sac ») ÉTAPE 5 : l'article, ce qui lui manque encore, et LA suite en vue :
    // « Publier » (le seul plein), « Relier à un achat » (le prix d'achat vient de là), les photos, « Article suivant ».
    const premiere = photos.find((p) => p.img);
    const ff = fait.fiche || {};
    const ficheVue = { ...ff, titre: ff.titre || v.titre, marque: v.marque, taille: v.taille, etat: v.etat, couleurs: [v.couleur, v.couleur2].filter(Boolean), categorie: v.categorie, colis: v.colis, prix: ff.prix != null ? ff.prix : v.prix, description: ff.description || v.description };
    const manque = manquesDepot(ficheVue, photos.length, 'publier', grilleNa).manque;
    // (22 déc.) « Publier à la main » : les photos ÉCRITES dans SON dossier (dans l'ordre, la couverture d'abord), relues.
    const ouvrirMain = async () => { let imgs = []; try { const { lireStudioTout } = await import('../studioPhoto.js'); const st = await lireStudioTout(M.STUDIO_BASE, M.cleNum(ff.numero || fait.numero)); imgs = st && Array.isArray(st.photos) ? st.photos.map((p) => p.img).filter(Boolean) : []; } catch (_) { imgs = []; } setMain({ photos: imgs }); };
    // (23 déc., publier-deux-sites — Julien : « publier à la fois en même temps sur eBay et sur Vinted ») « Publier » ouvre le formulaire à
    // deux colonnes (src/publier/PublierDeuxSites.jsx) sur CET article : même N°, même fiche ; eBay « Bientôt » pour un client.
    const publier = async () => { try { const { ouvrirPublication } = await import('../publier/ouvrirPublication.js'); ouvrirPublication({ article: ff, sites: ['vinted', 'ebay'], depuis: 'creer' }); } catch (_) { return tr('ea.publierPasOuvert'); } if (onFermer) onFermer(); return ''; };
    return (<>
      <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('ea.nouveau')} detente="pleine" attrs={{ 'data-ea-creer': '', 'data-ea-fait': String(fait.numero), 'data-ea-global': global ? '1' : undefined }}
        pied={<div className="na-pied na-pied-deux">
          <Bouton variante="teinte" large icone={<Glyphe nom="plus" taille={18}/>} onClick={vider} attrs={{ 'data-ea-suivant': '' }}>{tr('ea.prep.suivant')}</Bouton>
          <Bouton variante="plein" large icone={<Glyphe nom="send" taille={18}/>} onClick={publier} attrs={{ 'data-ea-publier': fait.numero, 'data-na-publier': '' }}>{tr('ea.publier')}</Bouton></div>}>
        <Etapes etape="pret" phrase={manque.length ? tr('na.phrase.pretManque') : tr('na.phrase.pret')}/>
        <div className="ea-fait-entree">
          <EnteteArticle photo={premiere ? <img src={premiere.img} alt=""/> : null} plaque={<Plaque numero={fait.numero} grand/>} titre={ficheVue.titre || tr('ea.sansTitre')}
            etat={manque.length ? tr('ea.pret.manque', { l: manque.map((k) => tr('ea.pret.champ.' + k)).join(', ') }) : tr('ea.pret.prete')} ton={manque.length ? 'ambre' : 'vert'} className="ea-tete" attrs={{ 'data-ea-numero': fait.numero, 'data-na-manque': manque.join(',') }}/>
        </div>
        {nePlus ? <NePlusDemander onRepondre={repondreNePlus}/> : null}
        {ff.prixPar === 'vrm' ? <p className="na-note na-prix-par" role="status" data-na-prix-par="vrm"><Glyphe nom="spark" taille={14}/><span>{tr('na.qp.poseParVrm', { prix: String(ff.prix != null ? ff.prix : v.prix).replace('.', ',') })}</span></p> : null}
        {/* (22 déc.) Préparé ici, publié dès que l'extension est connectée, ou programmé, ou à la main — la file EXISTANTE. */}
        {ou && ou.site === 'vinted' ? <FinPublication M={M} fiche={{ ...ff, numero: ff.numero || fait.numero }} compte={ou.compte} onMain={ouvrirMain}
          auto={!!(seul && seul.geste === 'publier')} onAuto={() => noterSeul('publier', ff.numero || fait.numero)} onModifier={() => { publier(); }}/> : null}
        <Groupe titre={tr('na.ensuite')} attrs={{ 'data-na-ensuite': '' }}>
          <Rangee icone={<Glyphe nom="link" taille={20}/>} titre={tr('na.achat.relier')} sousTitre={tr('na.achat.pasRelie')} fin="chevron" onClick={() => ouvrirRelier(ff)} attrs={{ 'data-na-relier': '', 'data-na-achat': 'pas-relie' }}/>
          <Rangee icone={<Glyphe nom="save" taille={20}/>} titre={tr('na.photos.enregistrer')} sousTitre={sortie || tr('na.photos.sous')} fin="chevron" onClick={enregistrer} attrs={{ 'data-ea-enregistrer': '' }}/>
          <Pourquoi>{[fait.photosOk ? (ff.marquees ? tr('ea.pq.photosMarquees') : tr('ea.pq.photos')) : tr('ea.creeSansPhotos', { n: fait.numero }), tr('na.pq.achat'), tr('ea.prep.pied')].join(' ')}</Pourquoi>
        </Groupe>
        {sortie ? <p className="ea-raison" role="status" data-ea-sortie="">{sortie}</p> : null}
      </Feuille>
      {main ? <PublierMain M={M} numero={fait.numero} fiche={{ ...ficheVue, motsCles: ff.motsCles || v.motsCles, description: String(v.description || '').trim() || descriptionRegle(v) }} photos={main.photos} onFermer={() => setMain(null)}/> : null}
    </>);
  }
  const total = photos.length;
  const nPrets = photos.filter((p) => p.etat === 'pret').length;
  // (12 déc., studio-qualite — Julien : « arrête de supposer des chaussures ») AUCUNE vue imposée : l'appareil prend, c'est tout.
  // (23 déc., créer-une-annonce) La prise de vue de l'onglet Photos (le Studio), plusieurs prises à la suite ; « Annuler » revient ici.
  const appareilPhoto = cam && ouverte ? <React.Suspense fallback={null}><ViseurStudio ouvert etiquette={tr('ea.nouveau')} onFermer={() => setCam(false)}
    onTerminer={(l) => { setCam(false); if (l && l.length) ajouter(l.map((x) => x.blob).filter(Boolean)); }}/></React.Suspense> : null;
  if (phase !== 'photos') {
    const e = etapes || {};
    const mq = e.marque;
    const etatMarque = mq && typeof mq === 'object' ? (mq.fait === mq.total ? 'fait' : attendMarque ? 'erreur' : 'encours') : mq === 'sans' || mq === 'impossible' ? 'saute' : 'attente';
    const nPretsT = photos.filter((p) => p.etat === 'pret').length;
    const resume = e.dossier === 'attente' ? tr('ea.trt.prets', { n: nPretsT, total }) : e.enreg === 'erreur' ? tr('ea.trt.resumeErreur') : mq && typeof mq === 'object' && etatMarque !== 'fait' ? tr('ea.trt.resumeMarque', { n: mq.fait, total: mq.total })
      : e.enreg === 'fait' ? tr('ea.trt.resumeFini', { n: total }) : e.enreg === 'encours' ? tr('ea.trt.resumeEnreg', { n: total }) : tr('ea.trt.resumeDossier');
    return (<>
      <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('ea.nouveau')} detente="pleine" attrs={{ 'data-ea-creer': '', 'data-ea-global': global ? '1' : undefined, 'data-ea-trt': phase }}
        pied={attendMarque ? <Bouton variante="teinte" large onClick={sansMarque} attrs={{ 'data-ea-sans-marque': '' }}>{tr('ea.trt.sansMarque')}</Bouton>
          : e.enreg === 'erreur' ? <div className="na-pied na-pied-deux" data-ea-pied-erreur="">
            {/* (1er janv. 2027, v20-publier) Le geste d'abord : tout réessayer d'un toucher ; partir SANS ses photos reste possible, en second. */}
            <Bouton variante="teinte" large onClick={continuerSansPhotos} attrs={{ 'data-ea-continuer': '' }}>{tr('na.trt.sansPhotos')}</Bouton>
            <Bouton variante="plein" large icone={<Glyphe nom="restore" taille={18}/>} onClick={() => { reenregistrer(); return ''; }} attrs={{ 'data-ea-tout-reessayer': '' }}>{tr('ea.grille.reessayer')}</Bouton></div> : null}>
        <Preparation refCarte={refCarte} numero={e.numero} photos={photos} resume={resume} onReessayer={reessayer} attrsGrille={{ 'data-ea-photos': String(total) }} etapes={[
          { cle: 'dossier', titre: tr('ea.trt.etape.dossier'), etat: e.dossier === 'fait' ? 'fait' : e.dossier === 'attente' ? 'attente' : 'encours', valeur: e.numero ? tr('ea.trt.numero', { n: e.numero }) : '' },
          { cle: 'marque', titre: tr('ea.trt.etape.marque'), etat: etatMarque, valeur: mq && typeof mq === 'object' ? `${mq.fait} / ${mq.total}` : mq === 'sans' ? tr('ea.trt.sansMarqueCourt') : mq === 'impossible' ? tr('ea.trt.marqueImpossible') : '' },
          { cle: 'enreg', titre: tr('ea.trt.etape.enreg'), etat: e.enreg === 'fait' ? 'fait' : e.enreg === 'encours' ? 'encours' : e.enreg === 'erreur' ? 'erreur' : 'attente' },
        ]}/>
      </Feuille>
      {null}
    </>);
  }
  // (21 déc., nouvel-article) LES ÉTAPES 1 À 4 : une phrase (ce qu'il fait maintenant), UN bouton plein (la suite), « Retour ».
  const nCouv = photos.find((p) => p.img || p.apercu);
  const ficheOu = { titre: String(v.titre || '').trim() || titreRegle(v), description: String(v.description || '').trim() || descriptionRegle(v), marque: v.marque, taille: v.taille, etat: v.etat, couleurs: [v.couleur, v.couleur2].filter(Boolean), categorie: v.categorie, colis: v.colis, prix: v.prix };
  const manqueOu = manquesDepot(ficheOu, total, 'publier', grilleNa).manque;
  const requisDet = ['categorie', 'marque', ...(grilleNa && grilleNa.sansTaille ? [] : ['taille']), 'etat', 'couleurs', 'titre', 'description'];
  const manqueDet = requisDet.filter((k) => manqueOu.includes(k) && !((k === 'titre' || k === 'description') && ['categorie', 'marque'].some((c) => manqueOu.includes(c))));   // le titre et la description s'écrivent seuls dès la catégorie ou la marque
  const versChamp = (k) => { try { const el = refDefile.current && refDefile.current.querySelector(`[data-na-champ="${k === 'couleurs' ? 'couleur' : k}"]`); if (!el) return; el.scrollIntoView({ block: 'center', behavior: mouvementReduit() ? 'auto' : 'smooth' }); const c = el.querySelector('input, textarea, button.na-rangee'); if (c) c.focus({ preventScroll: true }); } catch (_) {} };
  const etapeDe = (k) => (k === 'photos' ? 'photos' : k === 'prix' || k === 'colis' ? 'prix' : 'details');
  // (23 déc.) L'état du robot montré : il REGARDE tant que l'analyse court (et qu'il n'est ni en pause ni en train d'écrire).
  // Le mot « IA » seulement à l'ordinateur (jamais sur un téléphone, décision du 21 déc.).
  const motIA = an.mode === 'ia' && !estIOS() && !(typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) ? 'ia' : 'regles';
  const rbEtat = rb.etat === 'pause' ? 'pause' : an.etat === 'encours' && rb.etat !== 'ecrit' ? 'regarde' : rb.etat === 'ecrit' ? 'ecrit' : an.etat === 'fini' ? 'fini' : 'attente';
  const illisibles = photos.filter((p) => p.etat === 'erreur' && !p.img);
  const nPerdues = perdues + illisibles.length;
  const remettre = (l) => { for (const p of illisibles) retirer(p.cle); setPerdues(0); if (illisibles.length) refPhotos.current = refPhotos.current.filter((p) => !illisibles.some((x) => x.cle === p.cle)); ajouter(l); if (etape === 'details') lancerAnalyse(); };   // les photos revenues sont lues : ce que le robot n'avait pas pu remplir l'est, SA saisie ne bouge pas
  const phrase = etape === 'photos' ? (total ? tr('na.phrase.photosPretes') : tr('na.phrase.photos'))
    : etape === 'details' ? (rbEtat === 'pause' ? tr('na.phrase.detailsPause') : rbEtat === 'regarde' || rbEtat === 'ecrit' ? tr('na.phrase.detailsLecture') : manqueDet.length ? tr('na.phrase.details') : an.bilan && an.bilan.verifier ? tr(an.bilan.verifier === 1 ? 'na.phrase.verifier1' : 'na.phrase.verifierN', { n: an.bilan.verifier }) : tr(an.etat === 'fini' ? 'na.phrase.detailsPrets' : 'na.phrase.details'))
      : etape === 'prix' ? tr('na.phrase.prix') : tr('na.phrase.ou');
  // (27 déc.) « Recommencer » efface TOUT (photos comprises) : une confirmation, puis l'étape 1 vide.
  const recommencer = async () => {
    const oui = typeof M.askConfirm === 'function' ? await M.askConfirm({ title: tr('na.rb.recommencerTitre'), desc: tr('na.rb.recommencerDesc'), ok: tr('na.rb.recommencer') }) : true;
    if (oui) vider(); return ''; };
  const pauseBouton = () => { const R = refRb.current; R.pause = true; R.pauseSur = ''; etatRb({ etat: 'pause', pauseSur: '' }); return ''; };
  const cleN = M.cleNum || ((x) => String(x == null ? '' : x).trim().toUpperCase());
  const prixProp = etape === 'prix' || etape === 'ou' ? prixPour(v) : null;   // (22 déc.) la règle sur SES ventes comparables, « proposé »
  // (23 déc.) Le pied de « Les détails » : « Pause » (teinte) pendant que le robot lit ou écrit ; en pause, « Continuer » (le plein)
  // le relance ; fini, « Continuer » (le plein) va au prix. Un seul plein, toujours.
  // (23 déc., article-pilote) LA question du prix : un prix proposé par VRM (pas tapé par lui), sans SON « Oui » sur ce prix.
  // (24 déc., ia-prix-propose) Plus de question à l'étape du prix : la confirmation est la feuille « Publier à ce prix ? », sur « Créer ».
  const qPrix = false;
  const changerPrix0 = () => { const el = refDefile.current && refDefile.current.querySelector('[data-na-saisie="prix"]'); if (el) { try { el.focus(); el.select(); } catch (_) {} } };
  const detourRangee = total ? <Groupe><Rangee icone={<Glyphe nom="image" taille={20}/>} titre={tr('na.detour.titre')}
    sousTitre={detour.encours ? tr('na.detour.encours') : detour.on && detour.rates ? tr('na.detour.rates', { n: detour.rates }) : tr('na.detour.sous')}
    interrupteur={{ actif: detour.on, onChange: basculerDetour }} attrs={{ 'data-na-detour': detour.on ? 'oui' : 'non', 'data-na-detour-encours': detour.encours ? '1' : '0',
      'data-na-detourees': String(photos.filter((p) => p.detoure).length), 'data-na-detour-rates': String(detour.rates) }}/></Groupe> : null;
  const ecrireMoi = global ? <EcrireCommeMoi M={M} v={v} poser={poserChamp} attendre={rbEtat === 'regarde' || rbEtat === 'ecrit'} marques={[...MARQUES_CONNUES]}
          ia={{ permise: iaPermiseParOffre() && chromePermisIci(), ouvrirSession: iaOuvrir, demanderJSON: iaJSON, fermerSession: iaFermer }}/> : null;
  const boutonSuite = qPrix
    ? <Bouton variante="plein" large icone={<Glyphe nom="check" taille={18}/>} onClick={direOuiPrix} attrs={{ 'data-na-prix-oui': String(prixProp.prix) }}>{tr('na.qp.oui', { prix: String(prixProp.prix).replace('.', ',') })}</Bouton>
    : etape === 'ou'
    ? <Bouton variante="plein" large icone={<Glyphe nom="check" taille={18}/>} onClick={reserver} attrs={{ 'data-ea-reserver': '', 'data-na-continuer': 'reserver' }}>{tr('na.creer')}</Bouton>
    : etape === 'details' && rbEtat === 'pause' ? <Bouton variante="plein" large onClick={reprendre} attrs={{ 'data-na-reprendre': '' }}>{tr('na.continuer')}</Bouton>
      : etape === 'details' && (rbEtat === 'regarde' || rbEtat === 'ecrit') ? <Bouton variante="teinte" large onClick={pauseBouton} attrs={{ 'data-na-pause': '' }}>{tr('na.rb.pauseBouton')}</Bouton>
        : <Bouton variante={etape === 'photos' && !total ? 'teinte' : 'plein'} large onClick={continuer} attrs={{ 'data-na-continuer': etape, 'data-na-sans-photo': etape === 'photos' && !total ? '' : undefined, 'data-na-allume': etape === 'details' && an.etat === 'fini' ? '1' : undefined }}>{tr(etape === 'photos' && !total ? 'na.continuerSansPhoto' : 'na.continuer')}</Bouton>;
  return (
    <>
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('ea.nouveau')} detente="pleine" attrs={{ 'data-ea-creer': '', 'data-ea-global': global ? '1' : undefined, 'data-na-etape-courante': etape }}
      pied={boutonSuite}>
      <div className={'na-deux' + (total || String(v.titre || '').trim() ? ' a-apercu' : '')}>
      <div ref={refDefile} className="na-flux" data-na-flux="">
      <Etapes etape={etape} phrase={phrase} onRetour={retour} onAller={allerA} loin={loin}/>
      {/* (27 déc., vers-ebay) Le geste « retour » du téléphone recule d'UNE étape (la feuille ne se ferme qu'à l'étape 1). */}
      {ouverte && retour ? <FermeAuRetourUi fermer={retour}/> : null}
      {reprise ? <p className="na-reprise" data-na-reprise="" data-na-perdues={etape !== 'details' && perdues ? perdues : undefined}><span>{etape !== 'details' && perdues ? tr('na.rb.perdues', { n: perdues }) : tr('na.rb.repris')}</span><button type="button" className="na-refaire-tout" onClick={recommencer} data-na-recommencer=""><Glyphe nom="restore" taille={16}/>{tr('na.rb.recommencer')}</button></p> : null}
      {offre && etape === 'photos' && !total && !reprise ? (
        <div className="na-offre" role="group" aria-label={tr('na.offre.nom')} data-na-offre={String(offre.n)}>
          <span className="na-offre-vignette" aria-hidden="true">{offre.apercu ? <img src={offre.apercu} alt="" draggable="false"/> : <Glyphe nom="image" taille={18}/>}</span>
          <span className="na-offre-textes"><b>{tr('na.offre.titre')}</b><small>{offre.titre || (offre.n ? tr(offre.n === 1 ? 'na.offre.sous1' : 'na.offre.sousN', { n: offre.n }) : '')}</small></span>
          <button type="button" className="na-offre-b is-reprendre" onClick={reprendreBrouillon} data-na-offre-reprendre="">{tr('na.offre.reprendre')}</button>
          <button type="button" className="na-offre-b" onClick={nouvelleAnnonce} data-na-offre-nouvelle="">{tr('na.offre.nouvelle')}</button>
        </div>) : null}
      {etape === 'photos' ? (<>
        <Groupe titre={tr('ea.photos')} pied={total > 1 ? tr('na.photos.ranger') : ''} attrs={{ 'data-ea-photos': String(nPrets), 'data-ea-photos-total': String(total) }}>
          {total ? <GrillePhotos photos={detour.on ? photos.map((p) => (p.detoure ? { ...p, img: p.detoure, apercu: p.detoure } : p)) : photos} onDeplacer={deplacer} onRetirer={retirer} onCouverture={couverture} onReessayer={reessayer}/> : null}
          {/* (23 déc., créer-une-annonce — Julien) TROIS SOURCES, trois tuiles égales : la galerie, la prise de vue du Studio, ce qui a
              déjà été pris dans Photos (par article). Une tuile entière se touche. */}
          {/* (23 déc., créer-une-annonce — Julien) TROIS SOURCES, trois tuiles égales (src/enAttente/SourcesPhotos.jsx, partagé avec eBay). */}
          {!total ? <SourcesPhotos M={M} site={ou && ou.site ? ou.site : 'vinted'} avecVrm={global} onPhotos={(l) => ajouter(l)} onArticle={prendreExistant}/> : null}
          {existant ? <p className="ea-compte" role="status" data-na-existant={String(existant.numero)}>{tr('na.src.repris', { n: existant.numero })}</p> : null}
          {total ? <Actions elements={[
            { cle: 'prendre', icone: <Glyphe nom="camera" taille={18}/>, libelle: tr('ea.prep.prendre'), onClick: prendre, attrs: { 'data-ea-prendre': '' } },
            { cle: 'choisir', icone: <Glyphe nom="image" taille={18}/>, libelle: tr('ea.prep.choisir'), onClick: () => { if (refFichier.current) refFichier.current.click(); return ''; }, attrs: { 'data-ea-choisir': '' } },
          ]}/> : null}
          <p className="ea-compte" role="status" aria-live="polite" data-ea-compte-photos="" data-ea-prets={String(nPrets)}>
            {total ? tr('ea.trt.prets', { n: nPrets, total }) : null /* (23 déc.) les tuiles le disent déjà */}</p>
          <input ref={refFichier} type="file" accept="image/*" multiple hidden onChange={choisir} data-ea-fichiers=""/>
        </Groupe>

        {/* (23 déc., ext-qualite, idée 5) Chaque photo mesurée DANS le navigateur, sans IA (sombre, floue, petite) : un conseil nommé par photo,
            jamais bloquant ; le code de mesure arrive à la demande (src/qualite/PhotosAvantPublier.jsx). */}
        {total ? <PhotosAvantPublier photos={photos.map((p) => (p && (p.img || p.apercu)) || '').filter((x) => typeof x === 'string' && x)}/> : null}
        {/* L'annonce AVANT l'analyse : il sait ce qui va se passer quand il touche « Continuer ». */}
        {/* Le filigrane : posé seul avec Tout VRM (publier est une fonction de Tout VRM) ; sinon UNE ligne et l'offre. */}
        <BoutonDictee onTexte={dicter}/>
        {/* (1er janv. 2027, v20-publier) LES RÉGLAGES DES PHOTOS, sous un pli : l'étape 1 demande des photos, pas six choix. */}
        {total ? <Pli titre={tr('na.photos.reglages')} sous={[filigraneIci().ok ? tr(marquer ? 'na.photos.r.marque' : 'na.photos.r.sansMarque') : '', tr(detour.on ? 'na.photos.r.detour' : fondUn.fondPropre && filigraneIci().ok ? 'na.photos.r.fond' : 'na.photos.r.original')].filter(Boolean).join(' · ').replace(/^./, (c) => c.toUpperCase())} ouvert={detour.encours} attrs={{ 'data-na-reglages-photos': '' }}>
        {detourRangee}
        <ChoixEtatIA repli titre={tr('etatia.article')} valeur={etatIA} onChange={choisirEtatIA} defaut={etatDefaut.valeur} onGarder={etatDefaut.garder} attrs={{ 'data-na-etat-ia': '' }}/>
        {filigraneIci().ok ? <Groupe><Rangee titre={tr('ea.marquer')} sousTitre={tr('ea.marquerSous')} interrupteur={{ actif: marquer, onChange: basculerMarque }} attrs={{ 'data-ea-marquer': marquer ? 'oui' : 'non', 'data-na-filigrane': 'auto' }}/></Groupe>
          : <div className="na-filigrane-offre" data-na-filigrane-offre=""><LigneFiligraneOffre raison={filigraneIci().raison}/></div>}
        {filigraneIci().ok && total ? <FondPropre reglage={fondUn} onChange={setFondUn}/> : null}
        </Pli> : null}
        {total ? <InviteFiligrane M={M} moment="prepa"/> : null}
        {guide ? <p className="na-guide" role="status" aria-live="polite" data-na-guide={guide}><Glyphe nom="camera" taille={14}/><span>{tr(guide)}</span></p> : null}
        {total ? <p className="na-annonce" data-na-annonce=""><Glyphe nom="spark" taille={14}/><span>{tr('na.annonce')}</span></p> : null}
        {global ? <button type="button" className="na-plusieurs" onClick={() => versVrac()} data-na-vrac={total > SEUIL_VRAC ? 'propose' : ''}>{total > SEUIL_VRAC ? tr('na.vrac.propose', { n: total }) : tr('na.rb.plusieurs')}</button> : null}
      </>) : null}
      {etape === 'details' ? (<>
        {nPerdues ? <PhotosPerdues n={nPerdues} onRemettre={remettre} onSans={() => { for (const p of illisibles) retirer(p.cle); setPerdues(0); }}/> : null}
        {total > illisibles.length ? <Galerie photos={photos.filter((p) => (p.img || p.apercu) && !illisibles.includes(p)).map((p) => ({ cle: p.cle, src: srcPhoto(p) }))} lecture={rbEtat === 'regarde'} filigrane={!!marquer && filigraneIci().ok}
          nom={an.etat === 'encours' ? '' : [nomMarque(v.marque), v.modele].map((x) => String(x || '').trim()).filter(Boolean).join(' ')} mode={motIA} onPrincipale={couverture}/>
          : nPerdues ? null : <p className="na-annonce" data-na-annonce="sans-photo"><Glyphe nom="info" taille={14}/><span>{tr('na.an.sansPhoto')}</span></p>}
        {total ? <button type="button" className="na-photos-modifier" onClick={() => allerA('photos')} data-na-photos-modifier=""><Glyphe nom="image" taille={16}/><span>{tr('na.photos.modifier')}</span></button> : null}
        {an.etat !== 'avant' ? <BarreRobot etat={rbEtat} mode={motIA} champ={rb.cle || rb.pauseSur} fait={rb.fait} total={rb.total} verifier={an.bilan ? an.bilan.verifier : 0} bilan={an.bilan} manque={rbEtat === 'fini' ? manqueDet : []} requis={requisDet.length} onManque={versChamp}/> : null}
        {rbEtat === 'regarde' && an.progres && an.progres.k ? <p className="na-analyse-dit" role="status" data-na-ia-prog={an.progres.k}>{tr('na.ia.prog.' + an.progres.k, { c: an.progres.c || '…' })}</p> : null}
        {an.dit && motIA === 'ia' ? <p className="na-analyse-dit" data-na-sans-ia="">{an.dit}</p> : null}
        {an.limiteIa ? <LimiteIa/> : null}
        {rbEtat === 'fini' ? <RepereDefaut defautsVus={auto.defauts} etatIA={etatIA}/> : null}
        {rbEtat === 'fini' && etatIA.mode !== 'toujours' ? <CarteDefauts defauts={auto.defauts} photos={photos.map((p) => p.apercu || p.img)} onDecider={deciderUnDefaut} incoherence={incoherenceEtat(v.etat, auto.defauts, '')}/> : null}
        {compl ? <CompleterIA dejaDit etat={compl.etat} manquants={compl.manquants} onCompleter={completerIA}/> : null}
        <ChampsDetails M={M} v={v} poser={poserChamp} poserPlusieurs={poserPlusieurs} marques={marques} vu={vu} actif={ouverte} marqueAConfirmer={marqueAC} rb={an.etat === 'avant' ? null : rbChamps} ordre={motIA === 'ia' ? 'robot' : 'faits'}/>
        {ecrireMoi}
        {an.etat !== 'avant' && motIA === 'ia' ? <IaClair lieu="annonce"/> : null}
        {an.dit && motIA !== 'ia' && manqueDet.length ? <p className="na-analyse-dit" data-na-sans-ia="">{an.dit}</p> : null}
        {detourRangee ? <Pli titre={tr('na.photos.reglages')} sous={tr(detour.on ? 'na.photos.r.detour' : 'na.photos.r.original').replace(/^./, (c) => c.toUpperCase())} ouvert={detour.encours} attrs={{ 'data-na-detour-pli': '' }}>{detourRangee}</Pli> : null}
        {an.etat === 'fini' && motIA !== 'ia' ? <Pourquoi attrs={{ 'data-na-pourquoi-ia': motIA }}>{tr(motIA === 'ia' ? 'av.pourquoi' : 'av.pourquoiSans')}</Pourquoi> : null}
      </>) : null}
      {etape === 'prix' ? <>{!qPrix && prixProp && prixProp.prix != null ? <PrixPropose p={prixProp} tape={!!String(v.prix || '').trim()} onPrendre={(x) => { poserChamp('prix', String(x)); setMarques((o) => ({ ...o, prix: 'sur' })); }}/> : null}<ChampsPrix sansPrix={qPrix && !prixOuvert} v={v} poser={poserChamp} marques={marques} vu={vu} propose={null}/>{!qPrix && prixProp && prixProp.prix == null ? <PrixPropose p={prixProp}/> : null}</> : null}
      {etape === 'ou' ? (<>
        {nePlus ? <NePlusDemander onRepondre={repondreNePlus}/> : null}
        {seul && seul.geste === 'brouillon' ? <p className="na-note na-seul" role="status" data-na-seul="brouillon" data-na-seul-champ={seul.champ}>{tr(seul.raison === 'doute' ? 'na.seul.brouillonDoute' : 'na.seul.brouillon', { champ: tr('ea.pret.champ.' + (seul.champ === 'defauts' || seul.champ === 'prix' || seul.champ === 'photos' || seul.champ === 'categorie' || seul.champ === 'marque' || seul.champ === 'taille' || seul.champ === 'etat' || seul.champ === 'titre' || seul.champ === 'description' || seul.champ === 'couleurs' || seul.champ === 'colis' ? seul.champ : 'prix')) })}</p> : null}
        {auto.vue !== 'pas-a-pas' ? (<>
          <PretAPublier question={auto.question} onModifier={() => { setAuto((o) => ({ ...o, vue: 'pas-a-pas' })); allerA('details'); }}
            onRepondre={repondre1} onEtiquette={() => { refEtiqAttend.current = true; allerA('photos'); prendre(); }}
            resume={[['titre', tr('na.etape.titre')], ['marque', tr('atvp.champ.marque')], ['taille', tr('atvp.champ.taille')], ['etat', tr('atvp.champ.etat')], ['categorie', tr('atvp.champ.categorie')]].map(([k, l]) => ({ cle: k, libelle: l, valeur: v[k] }))
              .concat(String(v.prix || '').trim() ? [{ cle: 'prix', libelle: tr('na.champ.prix'), valeur: v.prix + ' €' + (marques.prix === 'sur' && prixProp && String(prixProp.prix) === String(v.prix) ? ' · ' + tr('na.prix.proposeCourt') : '') }] : [])}/>
          {compl ? <CompleterIA etat={compl.etat} manquants={compl.manquants} onCompleter={completerIA}/> : null}
          <RepereDefaut defautsVus={auto.defauts} etatIA={etatIA}/>
          {etatIA.mode === 'toujours' ? null : <CarteDefauts defauts={auto.defauts} photos={photos.map((p) => p.apercu || p.img)} onDecider={deciderUnDefaut} incoherence={incoherenceEtat(v.etat, auto.defauts, '')}/>}
          {prixProp ? <PrixPropose p={prixProp} tape/> : null}
          <BoutonDictee onTexte={dicter}/>
        </>) : null}
        <ChoixOu M={M} ou={ou} onChange={setOu} actif={ouverte} titre={tr('ea.ou.compte')} direct/>
        <div className="na-carte na-sites" data-na-groupe="sites" data-na-manque={manqueOu.join(',')}>
          <SectionSites M={M} sites={v.sites} onSites={(site, part) => setV((o) => ({ ...o, sites: { ...(o.sites || {}), [site]: part } }))}
            vinted={{ pret: !manqueOu.length, manque: manqueOu, nom: manqueOu.length ? tr('atvp.champ.' + manqueOu[0]) : '' }} onVinted={() => { if (manqueOu.length) allerA(etapeDe(manqueOu[0])); }}/>
        </div>
        <Groupe><Rangee titre={tr('na.langueSite')} sousTitre={tr('na.langueSiteSous')} interrupteur={{ actif: M.load(CLE_LANGUE_SITE, false) === true, onChange: (x) => { M.save(CLE_LANGUE_SITE, !!x); setAuto((o) => ({ ...o })); } }} attrs={{ 'data-na-langue-site': M.load(CLE_LANGUE_SITE, false) === true ? 'oui' : 'non' }}/></Groupe>
        <SuggestionChrome M={M}/>
      </>) : null}
      {raison ? <p className="ea-raison" role="status" data-ton="ambre">{raison}</p> : null}
      </div>
      {/* (27 déc., Julien : « ça doit être une dinguerie ») À L'ORDINATEUR, l'annonce telle que l'acheteur la verra, vivante, et ce qui manque
          (un toucher mène à l'étape). Au téléphone, l'écran garde ses étapes : cette colonne n'y est pas affichée. */}
      {total || String(v.titre || '').trim() ? <aside className="na-cote" data-na-apercu="" aria-label={tr('na.apercu')}>
        <div className="na-cote-carte"><p className="na-cote-tete">{tr('na.apercu')}</p>
          <Apercu photo={(() => { const p = photos.find((x) => !illisibles.includes(x) && (x.img || x.apercu)); return p ? srcPhoto(p) : ''; })()} titre={ficheOu.titre} prix={v.prix || null} marque={v.marque || ''} taille={v.taille || ''} description={ficheOu.description}/></div>
        <div className="na-cote-carte"><p className="na-cote-tete">{tr('na.reste')}</p>
          {manqueOu.length ? <ul className="na-reste" data-na-reste={manqueOu.join(',')}>{manqueOu.map((k) => <li key={k}><button type="button" className="na-reste-champ" onClick={() => allerA(etapeDe(k))} data-na-reste-champ={k}><span>{tr('atvp.champ.' + k)}</span><Glyphe nom="chevron" taille={14}/></button></li>)}</ul>
            : <p className="na-reste-fini"><Glyphe nom="check" taille={16}/><span>{tr('na.resteFini')}</span></p>}</div>
      </aside> : null}
      </div>
    </Feuille>
    {/* (24 déc., ia-prix-propose) « Prix : 68 € — Publier à ce prix ? » : juste avant de publier, sur SON « Créer ». */}
    <ConfirmerPrix ouverte={confPrix && ouverte} p={confPrix ? prixPour(v) : null} prix={v.prix} onPublier={publierAuPrix} onChanger={changerPrixFeuille} onFermer={() => setConfPrix(false)}/>
    {appareilPhoto}
    </>
  );
}

// (21 déc., nouvel-article) La couleur dominante de la couverture : une copie de 64 px dessinée SUR L'APPAREIL, lue par la règle.
function lireCouleurPhoto(src, regle) {
  return new Promise((ok) => {
    try {
      const im = new Image();
      im.onload = () => { try { const w = 64, h = Math.max(8, Math.round((64 * im.naturalHeight) / Math.max(1, im.naturalWidth))); const c = document.createElement('canvas'); c.width = w; c.height = h;
        const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); ok(regle(x.getImageData(0, 0, w, h).data, w, h)); } catch (_) { ok(null); } };
      im.onerror = () => ok(null); im.src = src;
    } catch (_) { ok(null); }
  });
}

// (2 déc., lot relier-attente — Julien : « Je veux que ça ouvre le panneau où on peut tout relier, et avec le filtre on
// sélectionne les articles pas encore en ligne ») « Relier à un achat » ouvre « Relier achats et ventes » (Achats), CET article
// choisi (sa fiche, par son identifiant), le filtre « Pas encore en ligne » posé ; le dossier se ferme (il ne reste pas sous
// l'écran), fermer Relier ramène ici, la fiche rouverte. Relier reste SON toucher sur un achat puis « Oui » (src/relierAttente.js).
export function ouvrirRelier(f) {
  try {
    window.__vrmRelierCible = demandeRelierFiche(f, { retour: 'annonces' });
    window.dispatchEvent(new Event('vrm:ea-fermer'));
    window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=achats' }));
    setTimeout(() => { try { window.dispatchEvent(new Event('vrm:relier-ouvrir')); } catch (_) {} }, 300);
  } catch (_) {}
}
// La demande de réouverture (posée par Achats à la fermeture de Relier) : 10 s, prise une fois.
function rouvrirFraiche() { try { const r = window.__vrmEaRouvrir; return r && r.id && Date.now() - r.at < 10000 ? String(r.id) : ''; } catch (_) { return ''; } }

// ── L'ARTICLE ─────────────────────────────────────────────────────────────────────────────────────────────────────
const NOM_SITE = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay' };
const eur = (n) => `${(Math.round(Number(n) * 100) / 100).toFixed(Number.isInteger(Number(n)) ? 0 : 2).replace('.', ',')} €`;
// (3 déc., animations-voyage) Une tâche « Publier aussi » terminée SANS preuve : sa phrase (la même que la feuille) et le geste.
const PHRASE_FA = { 'pas-su': 'voy.fa.pasSu', arrete: 'voy.fa.arrete', annule: 'voy.fa.annule', 'a-choisir': 'voy.fa.aChoisir', fait: 'voy.fa.pasSu' };   // courtes : le site est dit au-dessus
const GESTE_FA = { 'pas-su': 'voy.act.verifier', fait: 'voy.act.verifier', arrete: 'voy.act.remettre', 'a-choisir': 'voy.act.choisir' };
const phraseFa = (j) => { const site = NOM_SITE_VOYAGE[j.site] || j.site; return [tr(PHRASE_FA[j.etat] || 'voy.fa.arrete', { site }), GESTE_FA[j.etat] ? tr(GESTE_FA[j.etat], { site }) : '']; };
// Le geste de l'île : il rouvre « Autres sites », où l'état de chaque site est dit (vérifier, remettre en file, choisir).
const teteArticle = (n) => { try { return document.querySelector(`[data-ea-numero="${String(n).replace(/["\\]/g, '')}"]`); } catch (_) { return null; } };
function Article({ M, f, vignette, etat, onFermer, maj, aConfirmerVinted = false }) {
  const ordinateur = useOrdinateur();
  const [lienOuvert, setLienOuvert] = React.useState(false);
  const [lien, setLien] = React.useState('');
  const [dit, setDit] = React.useState('');           // le texte à copier à la main (copie impossible ici)
  const [msg, setMsg] = React.useState(null);          // ce qu'un geste a fait, dit 5 s au-dessus du bouton du bas
  const dire = (t) => { if (t) setMsg({ id: Date.now() + Math.random(), message: t }); };
  React.useEffect(() => { if (!msg) return undefined; const t = setTimeout(() => setMsg(null), 5000); return () => clearTimeout(t); }, [msg]);
  const [sites, setSites] = React.useState(undefined);     // undefined en cours · lecture (chaque site : null = pas su)
  const [ebayConf, setEbayConf] = React.useState(false);
  const [ebayEnvoi, setEbayEnvoi] = React.useState(false);
  const [prix, setPrix] = React.useState('');
  const [tic, setTic] = React.useState(0);
  const [aussi, setAussi] = React.useState(false);
  const [couv, setCouv] = React.useState(null);        // (attente-photos) la couverture relue dans le dossier (null : pas encore lue)
  React.useEffect(() => { setCouv(null); }, [f && f.id]);
  const FA = useFileAussi(M);
  // (3 déc., animations-voyage) LA MISE EN LIGNE dans l'île (src/natif/voyage.js) : « Leboncoin · envoi… » à SON « Mettre en
  // file » et tant que la tâche attend ; « En ligne sur Leboncoin » seulement quand la tâche est faite avec l'identifiant de
  // l'annonce (`issueTache`) ; sinon la phrase et UN geste (rouvrir « Autres sites »). Rien n'attend l'île (l'écriture part avant).
  const gesteFa = (libelle) => (libelle ? { libelle, faire: () => setAussi(true) } : null);
  const voys = React.useRef({}), vus = React.useRef({});
  React.useEffect(() => {
    if (!f || !FA.taches) return;
    for (const s of FA_SITES) {
      const j = FA.taches[faCle(s, f.numero, etat.cle)] || null, q = issueTache(vus.current[s], j);
      if (j) vus.current[s] = j;
      if (q === 'route' && !voys.current[s]) voys.current[s] = partir({ source: teteArticle(f.numero), photo: vignette, numero: f.numero, titre: f.titre || '', sites: [s], deja: true });
      else if (q === 'arrive' && voys.current[s]) { voys.current[s].arrive(s, { lien: j.lien || '' }); delete voys.current[s]; }
      else if (q === 'retour' && voys.current[s]) { const [ph, g] = phraseFa(j); voys.current[s].retour(s, ph, gesteFa(g)); delete voys.current[s]; }
    }
  }, [FA.taches, f && f.id]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => () => { for (const v of Object.values(voys.current)) v.lacher(); voys.current = {}; vus.current = {}; }, [f && f.id]);
  React.useEffect(() => { setLienOuvert(false); setLien(''); setDit(''); setEbayConf(false); setPrix(f && f.prix != null ? String(f.prix).replace('.', ',') : '');
    if (f && window.__vrmLienPartage) { setLien(window.__vrmLienPartage); setLienOuvert(true); window.__vrmLienPartage = null; } }, [f && f.id]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (!f) return undefined; let vivant = true; setSites(undefined);
    import('./sites.js').then((m) => m.lireSitesArticle(M)).then(async (x) => { if (!vivant) return; if (x && await relierParMarques(M, { lu: x })) maj(); if (vivant) setSites(x || null); }, () => { if (vivant) setSites(null); });
    return () => { vivant = false; }; }, [f && f.id, tic]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!f) return <Feuille ouverte={false} onFermer={onFermer} titre=""/>;
  const k = etat.cle(f.numero);
  const reconnue = etat.portes.has(k);
  const r = etat.reconnues[k];
  const modifier = (champs) => { const ok = M.modifierArticleEnAttente(f.id, champs); maj(); return ok; };
  // (3 déc., animations-voyage) Deux choses reliées (l'achat, l'annonce d'un autre site) : l'aimant APRÈS l'écriture.
  const animerLien = (de, titre, ok, raison = '') => relierDeux({ a: { el: teteArticle(f.numero), photo: vignette, numero: f.numero, titre: f.titre || '' }, b: { el: de, titre },
    numero: f.numero, ouvrir: false, issue: Promise.resolve(ok ? { ok: true } : { ok: false, raison: raison || tr('lienAnim.pasEnregistre') }) });
  const texte = descriptionAvecReference([f.titre, f.description].filter(Boolean).join('\n\n'), f.numero);
  const copier = async () => { try { await navigator.clipboard.writeText(texte); return tr('ea.copie'); } catch (_) { setDit(texte); return tr('ea.copiePasPossible'); } };
  const photosStudio = async () => { if (Array.isArray(f.photosOrigine) && f.photosOrigine.length) return f.photosOrigine.slice();   // une reprise : les photos d'origine, telles quelles
    const { lireStudioTout } = await import('../studioPhoto.js'); const s = await lireStudioTout(M.STUDIO_BASE, M.cleNum(f.numero)); return s && Array.isArray(s.photos) ? s.photos.map((p) => p.img).filter(Boolean) : null; };
  const enregistrer = async () => { const imgs = await photosStudio(); if (imgs == null) return tr('ea.photosPasLues'); if (!imgs.length) return tr('ea.aucunePhoto');
    const { sortirPhotosMarquees } = await import('./photos.js'); const r = await sortirPhotosMarquees(M, imgs, f.numero, 'N' + f.numero); const s = r.sortie;   // (12 déc.) marquées, relues
    return s === 'sansMarque' ? tr('ea.sortie.sansMarque') : s === 'partage' || s === 'telecharge' ? tr('ea.photosSorties', { n: imgs.length }) + (r.marquee ? '' : ' · ' + tr('ea.sortie.reglage')) : s === 'pretes' ? tr('ea.photosTouche') : s === 'annule' ? '' : tr('ea.photosPasSorties'); };
  const poste = () => { modifier({ posteAt: new Date().toISOString() }); setLienOuvert(true); };
  // Le lien Leboncoin : l'identité de l'annonce (`vrm_lbc_liens`, la carte de la liaison).
  // Le lien Leboncoin / Vestiaire : l'identité de l'annonce (`vrm_lbc_liens`, `vrm_vc_liens` — src/lienVestiaire.js).
  const relierLbc = (adId) => { const x = relierLbcFiche(M, f, adId, etat.cle); if (x.ok) { maj(); setLienOuvert(false); } return x.msg; };
  const relierVc = (productId) => { const x = relierVcFiche(M, f, productId, etat.cle); if (x.ok) { maj(); setLienOuvert(false); } return x.msg; };
  const appliquerLien = (texteLien) => {
    const id = itemIdDuLien(texteLien);
    if (id) { modifier({ lien: { itemId: id, at: new Date().toISOString() }, posteAt: f.posteAt || new Date().toISOString() }); setLienOuvert(false); return tr('ea.lienVinted'); }
    const lbc = annonceLbcDuLien(texteLien); if (lbc) return relierLbc(lbc);
    const vc = produitVcDuLien(texteLien); if (vc) return relierVc(vc);
    return tr('ea.lienIllisible');
  };
  const collerLien = async () => { try { const t = await navigator.clipboard.readText(); if (t && t.trim()) { setLien(t); return appliquerLien(t); } } catch (_) {} return tr('ea.collerAMain'); };
  const retirer = () => { modifier({ retireeAt: new Date().toISOString() }); onFermer(); };
  // (14 déc., publier-article) L'atelier s'ouvre sur CET article (sa fiche, puis « Où vendre » ; ou le suivi) ; le dossier se ferme.
  const ouvrirPublier = async (x, vue) => { try { const { ouvrirAtelierVente } = await import('../atelier/ouvrir.js'); ouvrirAtelierVente({ ficheId: x.id, vue }); } catch (_) { dire(tr('ea.publierPasOuvert')); return; } if (onFermer) onFermer(); };
  // L'état sur chaque site (src/enAttente.js `etatsSitesFiche`) et les propositions d'ailleurs (photo proche, SON toucher).
  const lu = sites || {};
  const relies = { leboncoin: new Set(Object.keys(M.load('vrm_lbc_liens', {}) || {})), vestiaire: new Set(Object.keys((M.vcCarte ? M.vcCarte('vrm_vc_liens') : M.load('vrm_vc_liens', {})) || {})) };
  // (1er janv. 2027) Une annonce d'un site CACHÉ (30 déc., Julien : « rien de visuellement présent », src/plateformesVisibles.js) n'est pas proposée :
  // « C'est l'annonce Vestiaire Collective… » s'affichait encore ici. Ses liens déjà posés ne bougent pas.
  const props = sites ? filtrerVisibles(propositionsAutresSites({ fiche: f, empreintesSites: lu.empreintes || {}, relies }), (x) => x.site) : [];
  const etats = etatsSitesFiche(f, { cle: etat.cle, vus: { vinted: etat.portesVinted.has(k), leboncoin: lu.leboncoin ? lu.leboncoin.ids : null, vestiaire: lu.vestiaire ? lu.vestiaire.ids : null, ebay: lu.ebay || null, ebayIds: lu.ebayIds || null },
    aConfirmer: { vinted: aConfirmerVinted, leboncoin: props.some((x) => x.site === 'leboncoin'), vestiaire: props.some((x) => x.site === 'vestiaire') } });
  const prixEnr = () => { const n = Number(String(prix).replace(',', '.').trim()); const v = Number.isFinite(n) && n > 0 && n < 100000 ? Math.round(n * 100) / 100 : undefined; if (v !== f.prix) modifier({ prix: v }); };
  const envoyerEbay = async () => {
    setEbayEnvoi(true);
    let x = null; try { const m = await import('./sites.js'); x = await m.preparerEbayEnAttente(M, f); } catch (_) { x = null; }
    setEbayEnvoi(false); setEbayConf(false);
    if (!x || !x.ok) { dire(tr('ea.ebay.refus.' + ((x && x.raison) || 'ebayRefus')) + (x && x.detail ? ' · ' + x.detail : '')); return; }
    modifier({ ebay: { brouillonId: x.brouillonId, at: new Date().toISOString() } });
    dire(x.manque && x.manque.length ? tr('ea.ebay.preteManque', { l: x.manque.join(', ') }) : tr('ea.ebay.prete'));
  };
  // (29 nov., en-attente-design, Julien : « l'affichage est moche et c'est pas clair ») La fiche se lit de haut en bas :
  // la paire (photo, N° à écrire, titre, LE prochain geste) · une ligne par site (logo + état court) · les gestes en boutons ·
  // le prix · la sortie. Les explications sont sous « Pourquoi ? ».
  const etatSite = (s) => {
    const e = etats[s];
    if (sites === undefined && s !== 'vinted' && e !== 'en-ligne') return { v: tr('ea.site.lecture') };
    if (s === 'ebay' && e === 'poste') return { v: tr('ea.site.ebayCourt') };
    if (e === 'poste' && s !== 'vinted' && sites && lu[s] === null) return { v: tr('ea.site.posteCourt') + ', ' + tr('ea.site.pasSuCourt') };
    if (e === 'poste') return { v: tr('ea.site.poste') };
    if (e === 'en-ligne') return { v: tr('ea.site.enLigneCourt'), fort: true };
    if (e === 'a-confirmer') return { p: tr('ea.site.aConfirmerCourt') };
    return { v: tr('ea.site.aPublier') };
  };
  const geste = reconnue ? (r && PAR_COURT[r.par] ? tr(PAR_COURT[r.par]) : tr('ea.etat.reconnueCourt'))
    : f.posteAt ? tr('ea.geste.lien') : tr('ea.geste.carton');
  const ebayPret = !!(f.ebay && f.ebay.brouillonId);
  // (30 nov.) AVANT DE PUBLIER. L'achat : SON toucher sur « Relier » (une suggestion n'est qu'une suggestion) ; le prix du
  // REÇU de CET achat seulement, jamais sur un prix déjà saisi (celui tapé à la création vit dans `vinted_buyprice_by_num`).
  // Le prix mini : la ligne `vrm_prix_mini` par N° d'abord (ce que lit l'extension), la fiche ensuite ; une écriture ratée
  // ne pose rien. L'annonce reconnue PAR IDENTITÉ en hérite (Comptabilite, `heritageAvant`).
  const fv = ficheAvecSaisie(f, M.load('vinted_buyprice_by_num', {}) || {}, etat.cle);
  const prixFC = (() => { const n = Number(f.prix); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null; })();
  const onMini = async (c) => {
    const ok = typeof M.poserPrixMiniLigne === 'function' ? await M.poserPrixMiniLigne({ num: String(f.numero), min: c == null ? null : String(c / 100), ...(prixFC ? { prix: prixFC / 100 } : {}) }) : false;
    if (!ok) return false;
    modifier(ecritureMini(c)); dire(c == null ? tr('ap.mini.efface') : tr('ap.mini.fait', { prix: eurC(c) }));
    return true;
  };
  // (1er déc., lot relier-filtres) DÉLIER (après SA confirmation, `BlocAvantPublier`) : le lien part de SA fiche ; le prix posé PAR
  // le lien aussi (`patchDelier`), et le prix de SON N° quand c'est exactement celui du lien — un prix tapé par lui reste.
  const onDelier = () => {
    const p = patchDelier(f); if (!p) return false;
    // (29 déc., revue achats) le prix du N° posé par ce lien (l'article seul, ou le reçu de CET achat) : la règle de src/relierAutreAchat.js.
    const couts = M.load('vinted_buyprice_by_num', {}) || {}; const opN = opPrixParNumDelier({ ...f, numero: f.numero != null ? f.numero : k }, couts, etat.cle);
    modifier(p);
    if (opN) { const n = { ...couts }; delete n[opN.id]; M.save('vinted_buyprice_by_num', n); M.emettreClesRelues(['vinted_buyprice_by_num']); }
    dire(tr('fd.delier.fait', { n: String(f.numero) })); return true;
  };
  // La file « Autres sites » : l'état de chaque tâche, lu (pas su ⇒ rien dit).
  const tacheDe = (s) => (FA.taches && FA_SITES.includes(s) ? FA.taches[faCle(s, f.numero, etat.cle)] || null : null);
  // (3 déc., lot photos-parcours) LE PARCOURS : la frise dit où en est CET article ; une étape touchée mène à SON geste (rien
  // n'est fait seul) — l'achat ouvre « Relier à un achat » (le même chemin que la rangée du bloc « Avant de publier »).
  const relierAchat = () => ouvrirRelier(f);
  const parcours = parcoursArticle(fv, { reconnue, nPhotos: (couv || vignette) ? 1 : 0 });
  const allerA = (sel, focus = false) => { try { const el = document.querySelector(sel); if (!el) return; el.scrollIntoView({ block: 'center', behavior: mouvementReduit() ? 'auto' : 'smooth' }); if (focus) { const s = el.matches('input') ? el : el.querySelector('input'); if (s) s.focus({ preventScroll: true }); } } catch (_) {} };
  const onEtape = (cle) => {
    if (cle === 'achat' && relierAchat && parcours.etapes[3].etat !== 'fait') { relierAchat(); return; }
    if (cle === 'photos') allerA('[data-ea-photos-article], [data-ea-enregistrer]');
    else if (cle === 'numero') allerA('[data-ea-numero]');
    else if (cle === 'infos') allerA('[data-ea-prix]', true);
    else if (cle === 'achat') allerA('[data-ea-avant]');
    else if (cle === 'publier') allerA('[data-eapc-apercu]');
  };
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('ea.fiche.titre')} detente="pleine" attrs={{ 'data-ea-article': f.numero }}
      pied={<>{msg ? <p className="ea-dit" role="status" key={msg.id} data-ea-dit="">{msg.message}</p> : null}{reconnue ? null : f.posteAt
        ? <Bouton variante="plein" large icone={<Glyphe nom="link" taille={20}/>} onClick={() => setLienOuvert(true)} attrs={{ 'data-ea-lien-ouvrir': '' }}>{tr('ea.collerLien')}</Bouton>
        // (14 déc., publier-article — Julien : « on appuie sur publier, on choisit la plateforme et après on choisit catégorie et tout ») :
        // LE bouton d'un article pas encore posté est « Publier » (sa fiche complète, puis « Où vendre ») ; lancé ⇒ « Suivre la publication ».
        : f.atelierPub && f.atelierPub.lance
          ? <Bouton variante="plein" large icone={<Glyphe nom="send" taille={20}/>} onClick={() => ouvrirPublier(f, 'publication')} attrs={{ 'data-ea-publier-suivre': f.numero }}>{tr('atvp.suivre')}</Bouton>
          : <Bouton variante="plein" large icone={<Glyphe nom="send" taille={20}/>} onClick={() => ouvrirPublier(f, 'publier')} attrs={{ 'data-ea-publier': f.numero }}>{tr('ea.publier')}</Bouton>}</>}>
      <EnteteArticle photo={(couv != null ? couv : vignette) ? <img src={couv != null ? couv : vignette} alt=""/> : null} plaque={<Plaque numero={f.numero} grand/>} titre={f.titre || tr('ea.sansTitre')}
        etat={geste} ton={reconnue ? 'neutre' : 'ambre'} className="ea-tete" attrs={{ 'data-ea-numero': f.numero }}/>
      <Frise parcours={parcours} onEtape={onEtape} attrs={{ 'data-ea-parcours': f.numero }}/>
      {Array.isArray(f.photosOrigine) && f.photosOrigine.length ? null
        : <React.Suspense fallback={null}><PhotosArticle M={M} f={f} onPremiere={(img) => setCouv(img || '')}/></React.Suspense>}
      <Groupe titre={tr('eapc.apercu.titre')} attrs={{ 'data-ea-apercu-groupe': '' }}>
        <Apercu photo={(couv != null ? couv : vignette) || ''} titre={f.titre || ''} prix={f.prix} marque={f.marque || ''} taille={f.taille || ''} description={descriptionAvecReference(String(f.description || ''), f.numero)}/>
      </Groupe>
      <Groupe titre={tr('ea.sites')} attrs={{ 'data-ea-sites': sites === undefined ? 'lecture' : '' }}>
        {parmiProposes(SITES_EA, (s) => etats[s] !== 'a-publier' || !!tacheDe(s)).map((s) => { const j = etats[s] !== 'en-ligne' ? tacheDe(s) : null; const x = j ? { v: tr('fa.c.' + (COURT_FA[j.etat] || 'arrete')), fort: j.etat === 'fait' } : etatSite(s); return <Rangee key={s} titre={NOM_SITE[s]} icone={<LogoSite site={s} taille={22} nom={NOM_SITE[s]}/>}
          valeur={x.v || null} valeurForte={!!x.fort} pastille={x.p ? <Pastille ton="ambre">{x.p}</Pastille> : null}
          attrs={{ 'data-ea-site': s, 'data-ea-site-etat': etats[s], 'data-ea-site-file': j ? j.etat : undefined }}/>; })}
      </Groupe>
      <BlocAvantPublier fiche={fv} prixC={prixFC} reglages={reglagesOffres(M.load, bleamDe)} attrs={{ 'data-ea-avant': f.numero }}
        confirmer={({ titre, desc, ok }) => (typeof M.askConfirm === 'function' ? M.askConfirm({ title: titre, desc, ok }) : Promise.resolve(false))}
        onMini={onMini} onRelier={() => ouvrirRelier(f)} onDelier={onDelier}/>
      {props.length ? <><Groupe titre={tr('ea.ailleurs.titreCourt')} attrs={{ 'data-ea-ailleurs': String(props.length) }}>
        {props.slice(0, 8).map((x) => <Rangee key={x.site + x.id} titre={(lu[x.site] && lu[x.site].titres && lu[x.site].titres[x.id]) || tr('ea.ailleurs.annonce', { site: NOM_SITE[x.site], id: x.id })}
          sousTitre={x.distance <= 13 ? tr('ea.ailleurs.memePhoto') : tr('ea.ailleurs.ressembleRelier')} icone={<LogoSite site={x.site} taille={22} nom={NOM_SITE[x.site]}/>} ton="ambre" fin="chevron"
          onClick={(ev) => { const de = ev && ev.currentTarget; const x2 = x.site === 'leboncoin' ? relierLbcFiche(M, f, x.id, etat.cle) : relierVcFiche(M, f, x.id, etat.cle);
            if (x2.ok) { maj(); setLienOuvert(false); } animerLien(de, (lu[x.site] && lu[x.site].titres && lu[x.site].titres[x.id]) || NOM_SITE[x.site], !!x2.ok, x2.ok ? '' : x2.msg); dire(x2.msg); setTic((t) => t + 1); }} attrs={{ 'data-ea-ailleurs-oui': x.site + ':' + x.id }}/>)}
      <Pourquoi>{tr('ea.ailleurs.pied')}</Pourquoi></Groupe>{f.marquees ? null : <InviteFiligrane M={M} moment="nonRelie"/>}</> : null}
      <Groupe titre={tr('ea.etapes')}>
        <Actions elements={[
          // (14 déc.) « J'ai posté » (posté à la main, ailleurs) reste un geste ; « Publier » est le bouton du bas.
          reconnue || f.posteAt ? null : { cle: 'poste', icone: <Glyphe nom="check" taille={18}/>, libelle: tr('ea.jaiPoste'), onClick: async () => { poste(); return ''; }, attrs: { 'data-ea-poste': '' } },
          { cle: 'photos', icone: <Glyphe nom="save" taille={18}/>, libelle: tr('ea.act.photos'), onClick: enregistrer, attrs: { 'data-ea-enregistrer': '' } },
          { cle: 'copier', icone: <Glyphe nom="copy" taille={18}/>, libelle: tr('ea.act.copier'), onClick: copier, attrs: { 'data-ea-copier': '' } },
          ebayPret ? null : { cle: 'ebay', icone: <Glyphe nom="tag" taille={18}/>, libelle: tr('ea.act.ebay'),
            onClick: async () => { if (!f.prix) return tr('ea.ebay.refus.prix'); setEbayConf(true); return ''; }, attrs: { 'data-ea-ebay': '' } },
          // (19 déc., ext. 5.722.0 `gesteappris`) « Publier sur Leboncoin » d'un toucher : la même feuille, Leboncoin seul choisi ;
          // l'extension publie par la file (gardes inchangées) et la feuille montre la progression pas à pas.
          !estPropose('leboncoin') ? null : { cle: 'lbc', icone: <LogoSite site="leboncoin" taille={18} nom="Leboncoin"/>, libelle: tr('fa.publierSur', { site: 'Leboncoin' }), onClick: async () => { setAussi('leboncoin'); return ''; }, attrs: { 'data-ea-publier-lbc': f.numero } },
          !parmiProposes(FA_SITES_AUSSI, (s) => !!tacheDe(s)).length ? null : { cle: 'aussi', icone: <Glyphe nom="send" taille={18}/>, libelle: tr('fa.act'), onClick: async () => { setAussi(true); return ''; }, attrs: { 'data-ea-aussi': f.numero } },
          // (9 déc., atelier-publier) SA publication sur N sites lancée depuis l'atelier : le suivi se reprend ici (l'app fermée entre-temps).
          f.atelierPub && f.atelierPub.lance ? { cle: 'suivi', icone: <Glyphe nom="check" taille={18}/>, libelle: tr('atvp.suivre'),
            onClick: async () => { ouvrirPublier(f, 'publication'); return ''; }, attrs: { 'data-ea-atvp-suivi': f.numero } } : null,
        ]}/>
        {ordinateur ? <Rangee titre="Vinted" icone={<LogoSite site="vinted" taille={22} nom="Vinted"/>} fin={<BoutonExtension action="creerVinted" ids={[String(f.numero)]} attrs={{ 'data-ea-extension': f.numero }}/>} className="ea-ext"/> : null}
      <Pourquoi>{[f.marquees ? tr('ea.pq.photosMarquees') : tr('ea.pq.photos'), tr('ea.pq.copier', { ref: texteReference(f.numero) }), f.prix ? tr('ea.pq.ebay', { prix: eur(f.prix), n: f.numero }) : tr('ea.pq.ebaySansPrix'), tr('fa.pq.file')].join(' ')}</Pourquoi></Groupe>
      {aussi ? <React.Suspense fallback={null}><PublierAussi seul={typeof aussi === 'string' ? aussi : null} brouillon={f} cleNum={M.cleNum} taches={FA.taches || {}}
        photosN={Array.isArray(f.photosOrigine) && f.photosOrigine.length ? f.photosOrigine.length : (f.depot && Array.isArray(f.depot.photos) ? f.depot.photos.length : 0)}
        onMettre={async (d) => {
          const sitesV = d.map((x) => x.site).filter((s) => !voys.current[s]);
          const v = sitesV.length ? partir({ source: teteArticle(f.numero), photo: vignette, numero: f.numero, titre: f.titre || '', sites: sitesV }) : null;
          for (const s of sitesV) voys.current[s] = v;
          const r = await FA.mettre(d);
          if (r && r.ok) dire(tr('fa.enFile', { n: String(d.length) }));
          else if (v) for (const s of sitesV) { v.retour(s, phraseRefusFile(r, tr('fa.pasEcrit')), gesteFa(tr('voy.act.reessayer'))); delete voys.current[s]; }
          return r; }} onFermer={() => setAussi(false)}/></React.Suspense> : null}
      {ebayConf ? <><Groupe titre={tr('ea.ebay.confTitre')} attrs={{ 'data-ea-ebay-conf': '' }}>
        <Rangee icone={<Glyphe nom="send" taille={22}/>} titre={ebayEnvoi ? tr('ea.ebay.envoi') : tr('ea.ebay.confirmer', { prix: eur(f.prix) })} fin={ebayEnvoi ? null : 'chevron'} onClick={ebayEnvoi ? undefined : envoyerEbay} attrs={{ 'data-ea-ebay-confirmer': String(f.prix) }}/>
        <Rangee icone={<Glyphe nom="close" taille={22}/>} titre={tr('ea.ebay.annuler')} onClick={() => setEbayConf(false)} attrs={{ 'data-ea-ebay-annuler': '' }}/>
      <Pourquoi>{tr('ea.ebay.confPied')}</Pourquoi></Groupe></> : null}
      {dit ? <pre className="ea-texte" data-ea-texte="">{dit}</pre> : null}
      {lienOuvert && !reconnue ? <><Groupe titre={tr('ea.lienTitre')} pied={tr('ea.lienPiedCourt')} attrs={{ 'data-ea-lien': '' }}>
        <Rangee icone={<Glyphe nom="link" taille={22}/>} titre={tr('ea.collerPressePapiers')} fin="chevron" onClick={async () => dire(await collerLien())} attrs={{ 'data-ea-coller': '' }}/>
        <Champ libelle={tr('ea.lienChamp')} valeur={lien} onChange={(x) => setLien(typeof x === 'string' ? x : (x && x.target ? x.target.value : ''))} attrs={{ 'data-ea-lien-champ': '' }}/>
        <Rangee icone={<Glyphe nom="check" taille={22}/>} titre={tr('ea.lienValider')} onClick={() => dire(appliquerLien(lien))} attrs={{ 'data-ea-lien-valider': '' }}/>
        <Rangee icone={<Glyphe nom="close" taille={22}/>} titre={tr('ea.sansLien')} sousTitre={tr('ea.sansLienSousCourt')} onClick={() => setLienOuvert(false)} attrs={{ 'data-ea-sans-lien': '' }}/>
      <Pourquoi>{tr('ea.lienPied')}</Pourquoi></Groupe></> : null}
      <Groupe titre={tr('ea.prix.titre')} className="ea-champs">
        <Champ libelle={tr('ea.champ.prix')} valeur={prix} onChange={(x) => setPrix(typeof x === 'string' ? x : (x && x.target ? x.target.value : ''))} inputMode="decimal" suffixe="€" attrs={{ 'data-ea-prix': '', onBlur: prixEnr }}/>
      </Groupe>
      <div className="ea-bas">
        {f.posteAt && !reconnue ? <Bouton variante="texte" icone={<Glyphe nom="undo" taille={18}/>} onClick={() => modifier({ posteAt: undefined, lien: undefined })} attrs={{ 'data-ea-depos': '' }}>{tr('ea.pasEncorePoste')}</Bouton> : null}
        <Bouton variante="destructif" ton="ambre" icone={<Glyphe nom="archive" taille={18}/>} confirmation={tr('ea.retirerConfirmer', { n: f.numero })} onClick={retirer} attrs={{ 'data-ea-retirer': f.numero }}>{tr('ea.retirer')}</Bouton>
      </div>
      <Pourquoi>{tr('ea.ecrisCarton') + ' ' + tr('ea.retirerNote')}</Pourquoi>
    </Feuille>
  );
}
