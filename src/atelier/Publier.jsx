// ══════════════════════════════════════════════════════════════════════════════
//  « OÙ VENDRE » ET « PUBLICATION » — LA FIN DE L'ATELIER (9 déc., lot atelier-publier ; maquettes A9, A10, A11, O3, O4)
//  Julien : « Ok pour publier sur les 3 sites d'un seul bouton depuis l'atelier, mais ça doit bien être fait. »
// ══════════════════════════════════════════════════════════════════════════════
//  · OÙ VENDRE : le N° (la plaque), le prix et le prix mini (la garde du prix, src/gardePrix.js, à la main : un prix sous le
//    plancher se CONFIRME au chiffre), puis chaque compte (photo + pseudo, `CompteV4`) avec son interrupteur — un compte par site.
//    Un compte que l'extension ne peut pas servir (porte `peutAgir`, geste `publierfile`) est éteint, la raison et le geste dits.
//    UN bouton blanc : « Publier sur N sites ».
//  · LES CHEMINS EXISTANTS SEULEMENT : Vinted, Leboncoin, Vestiaire ⇒ la file par site `vrm_aussi_file` (l'extension la lance
//    quand CE compte est ouvert dans un onglet : dépôt par l'interface pour Vinted, « Publier aussi » pour les deux autres) ;
//    eBay ⇒ son API (brouillon `VRM-{N°}`, frais annoncés par eBay — des frais > 0 attendent SON toucher —, `programmer`).
//    Aucune requête nouvelle de VRM vers Vinted.
//  · PUBLICATION : site par site, En file → En cours → « En ligne » seulement VU (src/atelier/publier.js `vusEnLigne`) ; un
//    blocage dit SON geste (« Catégorie à choisir · Choisir ») ; « Terminer plus tard » ferme, tout reste (la fiche garde
//    `atelierPub`, la file garde ses tâches) et se reprend depuis l'article (« En attente »).
import React from 'react';
import { FermeAuRetourUi } from '../ui/retour.jsx';   // (1er janv.) le « retour » et le glisser la ferment aussi
import { tr } from '../i18n/index.js';
import { estIOS } from '../navigateurExtension.js';
// (15 déc.) Julien : « l’extension sur iPhone ne permet pas de publier » ⇒ sur iPhone, jamais « le robot te demandera » : « depuis l’ordinateur ».
const TEL = (c) => (estIOS() ? c + 'Tel' : c);
import { Glyphe } from '../natif/icones.jsx';
import { CompteV4, poserLecteurAvatars, avatarsDepuisProfils } from '../natif/CompteV4.jsx';
import { useFaitsAgir, agirMaintenant } from '../agir/porte.js';
import { cleCourte } from '../agir/court.js';
import { gardeCentimes, gardePlancher, gardePrixRegle } from '../gardePrix.js';
import { manquesDepot, ETATS_DEPOT, COLIS_DEPOT, verifierAvantPublier } from '../depot/regles.js';
import { useCategoriesVinted } from '../publier/categoriesVinted.js';   // (15 déc.) la taille jugée sur la grille servie par Vinted
import { ecritureMini } from '../publier/avantPublier.js';
import { feuilleAussi } from '../publier/aussi.js';
import { reponsesSite, ebayDepuisFiche, champsEbay } from '../publier/arbres.js';   // (16 déc., fiche-sites) SES choix de la fiche, site par site
import { useChampsSite } from '../publier/FicheSites.jsx';
import ChoixCategorieEbay from '../ebay/ChoixCategorieEbay.jsx';   // (1er janv. 2027, v22-vers-ebay)
import { proposerCategorieEbay, retenirAspectsEbay } from '../ebay/versEbayApp.js';
import { lireAspectsEbay } from '../publier/arbresLecture.js';
import { ETATS_EBAY } from '../publier/deuxSites.js';
import { depuisVinted } from '../publier/tables.js';
import { faEntree, faCle } from '../enAttente/fileAussi.js';
import { VoirPublications } from '../enAttente/publicationsEntree.jsx';
import { lireFileAussi, mettreEnFileAussi, annulerFileAussi, demanderEnLigneAussi } from '../enAttente/fileAussiApp.js';
import { phraseRefusFile } from '../filigranePhrase.js';   // (1er janv. 2027) un envoi arrêté par le filigrane se dit
import { replierModifsFiches } from '../publier/fichesModifsApp.js';
import { lireEspacePage } from '../navigation/espaces.js';   // (23 déc.) le « + » d'un espace : prérempli sur ce site
import { CLE_PUBLIER_REGLAGES, lireReglagesPublier, sitesParDefaut } from '../publier/reglagesPublier.js';
import { useComptesBloques } from '../compteBloqueEtat.js';
import { emplacementDe } from '../paireASortir.js';
import { SITES_PUB, CLE_SITES_ATV, lignesComptes, choixParDefaut, choixDansEspace, basculer, memoDuChoix, centimes, etatSite, compteEnLigne, reconnuePartout, demandesFile, vusEnLigne,
  plusTardPossible, modeCompte, libellePublier, annulable, lienAnnonce, ETAPES_PUBLIER, verrouOffre, choixPermis, friseSite, suitePublication } from './publier.js';
// (21 déc., publier-refonte) Le parcours guidé : les étapes, les marques, le suivi en frise (src/atelier/PublierGuide.jsx) ; la porte
// de l'offre (api/_lib/plan-regle.js, la même au serveur et dans l'extension) ; les VRAIS arbres des sites (src/publier/FicheSites.jsx).
import { EnteteEtape, BandeArticle, RangeeChamp, AnnonceVRM, FriseSite, PiedGuide, AnneauPublication, CarteEnLigne } from './PublierGuide.jsx';
import { plateformeDansOffre } from '../../api/_lib/plan-regle.js';
import { reglePlanCourante, venteHorsPlanUid } from '../abonnement/planVentes.js';
import { useArbreSite, FeuilleSite } from '../publier/FicheSites.jsx';
import { estPropose, parmiProposes } from '../plateformesOuvertesApp.js';   // (27 déc., Julien) seuls les sites proposés
import { FeuilleArbre, FeuilleValeurs } from '../publier/ChoixArbre.jsx';
import { choixFeuille, cheminTexte, vintedDepuisChoix } from '../publier/arbres.js';
import { categorieVersArbre } from '../publier/categorieIA.js';
import PhotosAvantPublier from '../qualite/PhotosAvantPublier.jsx';   // (23 déc., ext-qualite, idée 5) chaque photo mesurée sans IA : sombre, floue, petite — un conseil

const NOMS = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };
const OUVRIR = { vinted: 'https://www.vinted.fr/', leboncoin: 'https://www.leboncoin.fr/', vestiaire: 'https://fr.vestiairecollective.com/' };
const COULEURS = ['Noir', 'Blanc', 'Gris', 'Beige', 'Marron', 'Bleu', 'Rouge', 'Vert', 'Jaune', 'Rose', 'Multicolore'];
const CHAMPS_TEXTE = ['categorie', 'marque', 'taille', 'titre', 'description'];
const lireLocal = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
const ecrireLocal = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
const eur = (c) => (Number.isInteger(c) ? (c % 100 ? (c / 100).toFixed(2).replace('.', ',') : String(c / 100)) + ' €' : '—');
// (1er janv. 2027) eBay : une caractéristique se dit par SON nom chez eBay (« Département »), jamais « Un détail ».
const nomChamp = (k) => (String(k).startsWith('aspect:') ? String(k).slice(7) : k === 'etat-ebay' ? tr('atvp.champ.etat') : ['categorie', 'colis', 'couleurs', 'etat', 'marque', 'taille', 'titre', 'description', 'photos', 'prix', 'catalog_id', 'size', 'condition', 'color', 'brand', 'univers', 'type', 'couleur', 'pointure'].includes(k) ? tr('atvp.champ.' + k) : tr('atvp.champ.autre'));
const photosComptees = (n) => Array.from({ length: Math.max(0, Math.min(20, n)) }, (_, i) => 'data:image/jpeg;base64,AAAA' + 'A'.repeat(i));

// La lecture des photos de profil (une fois par session, projetée) : seulement si personne ne l'a posée.
let lecteurPose = false;
function poserLecteur(M) {
  if (lecteurPose || !M || !M.SUPABASE_URL || typeof M.sbAuth !== 'function') return;
  lecteurPose = true;
  poserLecteurAvatars(async () => {
    try { const r = await fetch(`${M.SUPABASE_URL}/rest/v1/app_data?id=like.harvest_*_profile&select=id,th:data->payload->user->photo->thumbnails`, { headers: M.sbAuth() }); if (!r.ok) return null; const l = await r.json(); return Array.isArray(l) ? avatarsDepuisProfils(l) : null; } catch (_) { return null; }
  });
}

// Les comptes par site : Vinted (les comptes lus), Leboncoin / Vestiaire (ceux que l'extension a vus dans ses onglets : la
// porte connaît leurs noms), eBay (le registre). `null` pour un site = pas su (rien d'allumé d'office).
async function lireComptes(M, faits) {
  if (M && typeof M.comptesPublier === 'function') return M.comptesPublier();   // le banc (base inventée)
  const out = { vinted: null, leboncoin: [], vestiaire: [], ebay: null };
  try { const { lireComptesVintedEA } = await import('../enAttente/sites.js'); const l = await lireComptesVintedEA(M); out.vinted = Array.isArray(l) ? l.map((c) => ({ uid: String(c.uid), login: c.nom || '' })) : null; } catch (_) { out.vinted = null; }
  for (const site of ['leboncoin', 'vestiaire']) {
    const noms = (faits && faits.noms && faits.noms[site]) || {};
    const ids = new Set(Object.keys(noms));
    for (const p of Array.isArray(faits && faits.presences) ? faits.presences : []) for (const c of (p && p.comptes) || []) if (c && c.site === site && c.id) ids.add(String(c.id).replace(/^(lbc-account|vc):/i, ''));
    out[site] = [...ids].map((id) => ({ uid: id, login: noms[id] || '' }));
  }
  try { const l = typeof M.lireComptesEbay === 'function' ? await M.lireComptesEbay() : null; out.ebay = Array.isArray(l) ? l.map((c) => ({ uid: c.ref, login: c.pseudo || 'eBay' })) : null; } catch (_) { out.ebay = null; }
  return out;
}
// Ce qui est VU en ligne : SES annonces Leboncoin / Vestiaire / eBay lues, et la dernière lecture « en ligne » du dressing Vinted.
async function lireVus(M, uidVinted) {
  if (M && typeof M.vusPublier === 'function') return M.vusPublier();   // le banc
  let sites = null; try { sites = await (await import('../enAttente/sites.js')).lireSitesArticle(M); } catch (_) { sites = null; }
  let vinted = null;
  if (/^\d{1,20}$/.test(String(uidVinted || '')) && M.SUPABASE_URL) {
    try { const r = await fetch(`${M.SUPABASE_URL}/rest/v1/app_data?id=eq.harvest_${uidVinted}_enligne&select=ids:data->ids`, { headers: M.sbAuth(), cache: 'no-store' });
      if (r.ok) { const l = await r.json(); vinted = Array.isArray(l) ? new Set(((l[0] && l[0].ids) || []).map(String)) : null; } } catch (_) { vinted = null; }
  }
  return { vinted, numerosVinted: (M.load && M.load('vinted_annonce_numeros', {})) || {}, leboncoin: sites && sites.leboncoin ? sites.leboncoin.ids : null, vestiaire: sites && sites.vestiaire ? sites.vestiaire.ids : null, ebay: sites ? sites.ebay : null };
}

function Rond({ etat }) {
  if (etat === 'enligne') return <span className="atvp-rond is-ok" aria-hidden="true"><Glyphe nom="check" taille={14}/></span>;
  if (etat === 'cours') return <span className="atvp-rond is-cours" aria-hidden="true"/>;
  return <span className="atvp-rond is-attente" aria-hidden="true"/>;
}

export default function PublierAtelier({ M: M0, ficheId, numero, photo = '', photos: photosConnues = null, nPhotos: nPhotosConnu = 0, ordinateur = false, vue, onVue, onFermer, onGalerie = null, ui }) {
  const { Tete, Pilule } = ui;
  const [A, setA] = React.useState(() => (M0 && M0.banc ? {} : null));
  React.useEffect(() => { if (A) return undefined; let vivant = true; import('../App.jsx').then((m) => { if (vivant) setA(m); }, () => { if (vivant) setA({}); }); return () => { vivant = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const M = React.useMemo(() => ({ ...(A || {}), ...(M0 || {}) }), [A, M0]);
  const cle = M.cleNum || ((v) => String(v == null ? '' : v).trim().toUpperCase());
  const [tic, setTic] = React.useState(0);
  const maj = () => setTic((n) => n + 1);
  const fiche = ((M.load && M.load('vrm_fiches_neuves', {})) || {})[ficheId] || null;
  const pub = (fiche && fiche.atelierPub) || {};
  const faits = useFaitsAgir();
  const [comptes, setComptes] = React.useState(undefined);
  const [choix, setChoix] = React.useState(null);
  const [ecartes, setEcartes] = React.useState([]);   // (15 déc.) ses comptes habituels PAS cochés d'office, et pourquoi
  const cb = useComptesBloques();
  const [prix, setPrix] = React.useState(() => (fiche && fiche.prix != null ? String(fiche.prix).replace('.', ',') : ''));
  const [mini, setMini] = React.useState(() => (fiche && fiche.min ? String(fiche.min).replace('.', ',') : ''));
  const [confirmeC, setConfirmeC] = React.useState(null);
  const [dit, setDit] = React.useState('');
  // (14 déc.) Ce qu'un toucher a fait se dit en tête, puis s'efface (6 s) : le suivi de chaque site prend le relais, jamais un mot périmé.
  React.useEffect(() => { if (!dit || vue !== 'publication') return undefined; const t = setTimeout(() => setDit(''), 6000); return () => clearTimeout(t); }, [dit, vue]);
  const [envoi, setEnvoi] = React.useState(false);
  const [taches, setTaches] = React.useState(undefined);
  const [vus, setVus] = React.useState({});
  const [ebay, setEbay] = React.useState(() => { const e = pub.ebay || null; return e && e.etat === 'cours' ? { ...e, etat: 'incertain' } : e; });   // une coupure pendant l'envoi : « Vérifier » (le même envoi, jamais deux)
  const [choisir, setChoisir] = React.useState(null);      // { site, champ, questions? }
  // (1er janv. 2027) Les champs obligatoires d'eBay, relus à chaque changement des faits jugés (`cleE`, posée plus bas au rendu).
  const [manquesELus, setManquesELus] = React.useState(null);
  const [questionE, setQuestionE] = React.useState(null);
  const [nRelireE, relireE] = React.useState(0);
  const cleERef = React.useRef({ cle: '', lire: null });
  React.useEffect(() => { const { cle: c, lire } = cleERef.current; if (!c || !lire || (manquesELus && manquesELus.cle === c && manquesELus.n === nRelireE)) return; setManquesELus({ cle: c, n: nRelireE, v: undefined });
    lire().then((v) => { if (cleERef.current.cle === c) setManquesELus({ cle: c, n: nRelireE, v: v === undefined ? null : v }); }, () => setManquesELus({ cle: c, n: nRelireE, v: null })); });
  // (21 déc., publier-refonte) L'étape du parcours guidé (0 « Où publier » … 3 « Vérifier »), la feuille ouverte (l'arbre de Vinted,
  // la fiche d'un autre site), et ce qu'IL a confirmé d'une proposition de VRM (« À vérifier » touché).
  const [pas, setPas] = React.useState(0);
  const [ouvre, setOuvre] = React.useState('');
  // (16 déc., fiche-sites) Les champs du formulaire Leboncoin de SA catégorie (pour porter SES réponses dans la tâche).
  const [champsLbc] = useChampsSite('leboncoin', (((fiche && fiche.sites) || {}).leboncoin || {}).categorie ? fiche.sites.leboncoin.categorie.id : '', M);

  React.useEffect(() => { poserLecteur(M); }, [M]);
  React.useEffect(() => { if (!A) return undefined; let vivant = true; lireComptes(M, faits).then((c) => { if (vivant) setComptes(c); }, () => { if (vivant) setComptes(null); }); return () => { vivant = false; }; }, [A, faits && faits.noms]); // eslint-disable-line react-hooks/exhaustive-deps
  // (27 déc.) Une publication DÉJÀ lancée vers un site fermé garde sa ligne (son suivi) ; sinon il n'est pas offert.
  const lancee = (site) => !!(pub.sites && pub.sites[site]);
  const lignes = React.useMemo(() => lignesComptes(comptes || {}).filter((l) => estPropose(l.site) || lancee(l.site)), [comptes]); // eslint-disable-line react-hooks/exhaustive-deps
  const verdict = (site, uid) => (site === 'ebay' ? agirMaintenant('ebay', uid, 'publier') : agirMaintenant(site, uid, 'publierfile', ''));
  // (14 déc., publier-article) 'ok' part maintenant · 'plustard' est ENREGISTRÉ et part quand l'extension s'allume · '' non.
  const modeDe = (site, uid) => modeCompte(site, verdict(site, uid));
  // (21 déc., publier-refonte) LA PORTE DE L'OFFRE : Leboncoin, Vestiaire, eBay avec Tout VRM seul ; un compte Vinted au-delà de SON
  // offre (Gratuit : 1, Extension : 5 — vrai seulement quand c'est SÛR). Un site verrouillé n'est jamais choisi, jamais envoyé.
  const plan = (reglePlanCourante() || {}).plan;
  const verrou = (site, uid) => (!estPropose(site) && !lancee(site) ? 'ferme' : verrouOffre(plateformeDansOffre, plan, site, uid, venteHorsPlanUid));
  // (23 déc.) Ouvert depuis l'espace d'un site (le « + » de Vinted ou d'eBay) : l'article est préparé pour CE site (choixDansEspace).
  const siteEspace = (() => { try { const e = lireEspacePage().espace; return e && e.site ? e.site : ''; } catch (_) { return ''; } })();
  const dansEspace = (c) => choixDansEspace(c, siteEspace, lignes, (s, u) => modeDe(s, u) !== '' && !verrou(s, u));
  React.useEffect(() => {
    if (choix || comptes === undefined) return;
    const deja = pub.sites && typeof pub.sites === 'object' ? Object.fromEntries(Object.entries(pub.sites).map(([s, x]) => [s, x && x.compte])) : null;
    if (deja) { setChoix(deja); return; }   // une publication déjà lancée : son suivi (ce qui est parti est parti)
    // (15 déc., publier-prepare-robot) SES sites habituels (Réglages → Mise en ligne, synchronisés) : chaque article neuf est préparé
    // pour eux ; un compte restreint, en pause, absent ou que l'extension ne peut pas servir n'est JAMAIS coché d'office — dit.
    const R = lireReglagesPublier(M.load ? M.load(CLE_PUBLIER_REGLAGES, null) : null);
    if (Object.keys(R.sites).length) {
      const sd = sitesParDefaut(R, (site, uid) => (!lignes.some((x) => x.site === site && x.uid === uid) ? 'absent'
        : site === 'vinted' && cb.bloques && cb.bloques.has(uid) ? 'restreint' : site === 'vinted' && cb.pause && cb.pause.has(uid) ? 'pause' : modeDe(site, uid) === '' ? 'porte' : ''));
      setEcartes(sd.ecartes.filter((x) => estPropose(x.site))); setChoix(dansEspace(choixPermis(sd.coches, verrou))); return;
    }
    setChoix(dansEspace(choixParDefaut(lignes, lireLocal(CLE_SITES_ATV), (s, u) => modeDe(s, u) !== '' && !verrou(s, u))));
  }, [comptes]); // eslint-disable-line react-hooks/exhaustive-deps

  // La file (relue toutes les 6 s pendant la publication) et ce qui est vu en ligne (toutes les 20 s).
  // (15 déc.) Ce que le panneau de l'extension a préparé sur cette fiche est replié dans VRM avant d'être montré.
  const relireFile = React.useCallback(() => { replierModifsFiches(M).then((n) => { if (n) maj(); }, () => {}); return lireFileAussi(M).then((t) => setTaches(t === null ? null : t || {})); }, [M]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (!A) return undefined; relireFile(); if (vue !== 'publication') return undefined; const i = setInterval(relireFile, 6000);
    const e = (ev) => { const x = ev && ev.detail; if (x && (x.quoi === 'aussifile' || x.quoi === 'fichemodif')) relireFile(); }; window.addEventListener('vrm:ext', e);
    return () => { clearInterval(i); window.removeEventListener('vrm:ext', e); }; }, [A, vue, relireFile]);
  const tacheDe = (site) => (taches && fiche ? taches[faCle(site, fiche.numero, cle)] || null : null);
  const uidVinted = (choix && choix.vinted) || '';
  React.useEffect(() => { if (!A || vue !== 'publication') return undefined; let vivant = true;
    const lire = () => lireVus(M, uidVinted).then((x) => { if (vivant) setVus(x || {}); }, () => {});
    // Relue toutes les 20 s, et quand l'extension dit qu'une tâche a bougé (l'annonce vient peut-être d'être lue).
    const e = (ev) => { const x = ev && ev.detail; if (x && (x.quoi === 'aussifile' || x.quoi === 'enligne')) lire(); };
    lire(); const i = setInterval(lire, 20000); window.addEventListener('vrm:ext', e);
    return () => { vivant = false; clearInterval(i); window.removeEventListener('vrm:ext', e); }; }, [A, vue, uidVinted]); // eslint-disable-line react-hooks/exhaustive-deps

  // Une tâche Leboncoin / Vestiaire « faite » avec l'identifiant rendu : la fiche est RELIÉE à cette annonce (identité, §5).
  React.useEffect(() => {
    if (!fiche || !taches) return;
    for (const site of ['leboncoin', 'vestiaire']) {
      const t = tacheDe(site);
      if (!t || t.etat !== 'fait' || !/^[\w-]{1,40}$/.test(String(t.id || ''))) continue;
      const relie = site === 'leboncoin' ? !!(fiche.lienLbc && fiche.lienLbc.adId) : !!(fiche.lienVc && fiche.lienVc.productId);
      if (relie) continue;
      const fn = site === 'leboncoin' ? 'relierLbcFiche' : 'relierVcFiche';
      (typeof M[fn] === 'function' ? Promise.resolve(M) : import('../enAttente/EnAttente.jsx')).then((m) => { m[fn](M, fiche, String(t.id), cle, 'publication'); maj(); }, () => {});
    }
  }, [taches]); // eslint-disable-line react-hooks/exhaustive-deps

  const CV = useCategoriesVinted([fiche && fiche.categorie]);   // avant tout retour : la grille de SA catégorie
  // L'ARBRE RÉEL de Vinted (celui de sa page « Vendre », capté par l'extension), lu à l'étape « Pour chaque site » seulement.
  const [arbreV, relireArbreV] = useArbreSite('vinted', M, vue !== 'publication' && pas === 1);
  if (!fiche) return null;
  const choisis = SITES_PUB.filter((s) => choix && choix[s] && !verrou(s, choix[s]));
  // Les photos : l'extension les relit dans le studio (le N°) ; ici, celles que l'atelier vient de marquer (ou la fiche).
  const nPhotos = nPhotosConnu || (fiche.depot && Array.isArray(fiche.depot.photos) ? fiche.depot.photos.length : 0) || (Array.isArray(fiche.vignettes) ? fiche.vignettes.length : 0) || (Array.isArray(fiche.empreintes) ? fiche.empreintes.length : 0) || 1;

  // CE QUI RETIENT un site AVANT tout envoi (rien ne part) : la porte, un champ obligatoire, la catégorie eBay.
  // SES choix de la fiche (« Sur chaque site ») pour un site : catégorie (libellés + identifiant) et champs du formulaire.
  // + la catégorie de VRM qui correspond à l'IDENTIFIANT Vinted choisi dans l'arbre (la table, par identifiant — jamais par le titre) :
  // c'est elle que l'agent pose sur Leboncoin et Vestiaire.
  const repFiche = (f, site) => {
    if (site !== 'leboncoin' && site !== 'vestiaire') return {};
    const d = depuisVinted(f && f.catalogId);
    return { ...(d && d.cle ? { categorie: d.cle } : {}), ...reponsesSite(f, site, site === 'leboncoin' && Array.isArray(champsLbc) ? champsLbc : []) };
  };
  // (1er janv. 2027) CE QU'eBAY EXIGE ENCORE, jugé par la règle du brouillon (`manquesEbayPour`) : undefined = lecture en cours ·
  // null = pas su · { manque, verifier }. « Prêt » ne se dit que sur une lecture faite et rien de vide. `cleE` : les faits jugés — une
  // réponse d'une autre catégorie ou d'avant SA saisie ne vaut pas.
  const catEbayDe = (f) => { const c = f && f.sites && f.sites.ebay && f.sites.ebay.categorie; if (c && c.id) return { id: String(c.id), nom: String((c.noms || [])[(c.noms || []).length - 1] || c.nom || ''), ...(c.chemin ? { chemin: String(c.chemin) } : {}), ...(c.aVerifier ? { aVerifier: true } : {}) }; const c0 = ((f || {}).atelierPub || {}).ebayCat; return c0 && c0.id ? c0 : null; };
  const lireManquesE = async (f) => { const categorie = catEbayDe(f); if (!categorie) return undefined; const e = (f.sites && f.sites.ebay) || {};
    try { const m = await import('../enAttente/sites.js'); return await m.manquesEbayEnAttente(M, f, { categorie, aspects: e.attributs || null, etatEbay: e.etat || '' }); } catch (_) { return null; } };
  const catE = catEbayDe(fiche);
  // (1er janv. 2027, v22-vers-ebay) eBay choisi, aucune catégorie encore : VRM pose la meilleure qu'eBay propose pour SA catégorie Vinted,
  // dite « à vérifier » (SA réponse passée ⇒ la sienne). eBay muet ⇒ « à choisir », où « Réessayer » attend. Une fois par article ouvert.
  const proposeE = React.useRef('');
  const cheminV = String(fiche.categorie || '').replace(/\s*›\s*/g, ' > ');
  const cleProp = choix && choix.ebay && !catE && !(ebay && ebay.etat === 'en-ligne') && (fiche.catalogId || cheminV) ? [ficheId, fiche.catalogId || '', cheminV].join('|') : '';
  React.useEffect(() => {
    if (!cleProp || proposeE.current === cleProp) return; proposeE.current = cleProp;
    proposerCategorieEbay(M, { catalogId: fiche.catalogId || '', chemin: cheminV, titre: fiche.titre || [fiche.marque, fiche.modele].filter(Boolean).join(' ') }).then((r) => {
      if (!r || !r.choix) return;
      const f = (M.load('vrm_fiches_neuves', {}) || {})[ficheId]; if (!f || catEbayDe(f)) return;      // il a choisi entre-temps
      const s0 = (f.sites && typeof f.sites === 'object') ? f.sites : {};
      M.modifierArticleEnAttente(ficheId, { sites: { ...s0, ebay: { ...(s0.ebay || {}), categorie: { id: r.choix.id, noms: [r.choix.nom || r.choix.id], chemin: r.choix.chemin || '', ...(r.aVerifier ? { aVerifier: true } : {}) } } } }); maj();
    }, () => {});
  }, [cleProp]); // eslint-disable-line react-hooks/exhaustive-deps
  const cleE = choix && choix.ebay && catE && !(ebay && ebay.etat === 'en-ligne') ? JSON.stringify([catE.id, (fiche.sites && fiche.sites.ebay && [fiche.sites.ebay.attributs, fiche.sites.ebay.etat]) || 0, fiche.titre, fiche.marque, fiche.taille, fiche.etat, fiche.couleurs, fiche.categorie, fiche.catalogId]) : '';
  cleERef.current = { cle: cleE, lire: () => lireManquesE(fiche) };
  const manquesE = manquesELus && manquesELus.cle === cleE ? manquesELus.v : undefined;
  const avantDe = (site, f = fiche, mE = manquesE) => {
    const uid = choix && choix[site]; if (!uid) return null;
    const v = verdict(site, uid);
    if (!v.ok && !plusTardPossible(site, v)) return { code: 'porte', verdict: v };   // passagère (extension éteinte…) ⇒ enregistrée, la file attend
    if (site === 'vinted') { const m = manquesDepot(f, nPhotos, 'publier', CV.grilleDe(f.categorie) || null); return m.manque.length ? { code: 'choisir', champs: m.manque } : null; }
    if (site === 'leboncoin' || site === 'vestiaire') {
      const t = tacheDe(site);
      const fa = feuilleAussi(faEntree(f, photosComptees(nPhotos)), { sites: [site], reponses: { ...((t && t.reponses) || {}), ...repFiche(f, site), ...((((f.atelierPub || {}).reponses) || {})[site] || {}) }, pct: {}, deja: { [site]: false }, marqueVc: f.marque ? { etat: 'listee', valeur: f.marque } : null });
      const S = fa && fa.ok ? fa.sites[site] : null;
      if (!S) return { code: 'choisir', champs: ['titre'] };
      if (S.etat === 'refus') return { code: 'refus', refus: (S.refus && S.refus.code) || '' };
      const qs = (S.questions || []).filter((q) => q.raison !== 'marques-vc-pas-lues');
      return S.etat === 'pret' || !qs.length ? null : { code: 'choisir', champs: qs.map((q) => q.champ), questions: qs };
    }
    // (1er janv. 2027) eBay sans catégorie : « Catégorie à choisir » se dit AVANT (Vérifier affichait « Prêt », puis « Publier » la
    // réclamait). La même lecture que `lancerEbay` : la fiche d'abord, sinon SA réponse d'ici.
    if (site === 'ebay' && !(ebay && ebay.etat === 'en-ligne')) { const c = f && f.sites && f.sites.ebay && f.sites.ebay.categorie; if (!(c && c.id) && !((f || {}).atelierPub || {}).ebayCat) return { code: 'choisir', champs: ['categorie'] };
      // … puis ses champs obligatoires : un vide est NOMMÉ, une lecture pas finie ou ratée n'est jamais « Prêt ».
      if (mE === undefined) return { code: 'lecture' };
      if (mE === null) return { code: 'passu' };
      if (mE.manque.length) return { code: 'choisir', champs: mE.manque.map((x) => x.champ) }; }
    return null;
  };
  const avants = pub.avant || {};   // retenus lors du dernier « Publier » (relus de la fiche)
  const etats = {};
  const vu = vusEnLigne(fiche, vus, cle, (tacheDe('vinted') || {}).id || '');
  for (const s of choisis) etats[s] = etatSite(s, { enLigne: vu[s], tache: tacheDe(s), ebay, avant: avants[s] || null, plusTard: !verdict(s, choix[s]).ok });
  const compte = compteEnLigne(choisis, etats);

  // ── « PUBLIER SUR N SITES » ─────────────────────────────────────────────────────────────────────────────────────────
  const prixC = centimes(prix), miniC = centimes(mini);
  const achatC = gardeCentimes(((M.load && M.load('vinted_buyprice_by_num', {})) || {})[cle(fiche.numero)]);
  const g = Number.isInteger(prixC) ? gardePrixRegle({ prixC, plancher: gardePlancher(Number.isInteger(miniC) ? miniC : null, achatC), mode: 'main', confirmeC }) : null;
  const ecrirePub = (patch) => { const p = { ...((((M.load && M.load('vrm_fiches_neuves', {})) || {})[ficheId] || {}).atelierPub || {}), ...patch, at: new Date().toISOString() }; M.modifierArticleEnAttente(ficheId, { atelierPub: p }); maj(); return p; };

  const lancerEbay = async (fraisOk = null) => {
    const uid = choix && choix.ebay; if (!uid) return;
    const f0 = (M.load('vrm_fiches_neuves', {}) || {})[ficheId] || fiche;
    // (16 déc., fiche-sites) La catégorie choisie dans la FICHE (l'arbre d'eBay) d'abord, avec SES caractéristiques ; sinon
    // celle choisie ici parmi les suggestions d'eBay. Aucune ⇒ « à choisir », jamais devinée.
    let aspectsE = null;
    if (f0 && f0.sites && f0.sites.ebay && f0.sites.ebay.categorie) { try { const a = await lireAspectsEbay(M, f0.sites.ebay.categorie.id); aspectsE = a === null ? null : champsEbay(a); } catch (_) { aspectsE = null; } }
    const deFiche = ebayDepuisFiche(f0, aspectsE || []);
    if (deFiche && aspectsE === null) deFiche.aspects = { ...(f0.sites.ebay.attributs || {}) };   // liste pas relue : SES réponses partent quand même (eBay les vérifie)
    const cat = (deFiche && deFiche.categorie) || ((f0 || {}).atelierPub || {}).ebayCat || null;
    if (!cat) { const e = { etat: 'choisir' }; setEbay(e); ecrirePub({ ebay: e }); return; }
    const enCours = { etat: 'cours', etape: 'photos', at: Date.now() }; setEbay(enCours); ecrirePub({ ebay: enCours });
    const f = (M.load('vrm_fiches_neuves', {}) || {})[ficheId] || fiche;
    let x = null; try { const m = typeof M.preparerEbayEnAttente === 'function' ? M : await import('../enAttente/sites.js'); x = await m.preparerEbayEnAttente(M, f, { categorie: cat, ...(deFiche && Object.keys(deFiche.aspects).length ? { aspects: deFiche.aspects } : {}), ...(f0.sites && f0.sites.ebay && f0.sites.ebay.etat ? { etatEbay: f0.sites.ebay.etat } : {}) }); } catch (_) { x = null; }
    let e;
    if (!x || !x.ok) e = { etat: 'refus', err: (x && (x.detail || x.raison)) || '' };
    else {
      M.modifierArticleEnAttente(ficheId, { ebay: { brouillonId: x.brouillonId, at: new Date().toISOString() } });
      setEbay({ etat: 'cours', etape: 'envoi', at: Date.now() });
      let r = null; try { const pub2 = typeof M.publierBrouillonEbayMaintenant === 'function' ? M.publierBrouillonEbayMaintenant : (await import('../ecrans/Ebay.jsx')).publierBrouillonEbayMaintenant; r = await pub2(x.brouillonId, { compte: uid, fraisOk }); } catch (_) { r = null; }
      e = !r ? { etat: 'incertain' } : r.etat === 'en-ligne' ? { etat: 'en-ligne', itemId: r.itemId } : r.etat === 'frais' ? { etat: 'frais', fees: r.fees } : r.etat === 'manque' ? { etat: 'manque', err: r.err } : r.etat === 'incertain' ? { etat: 'incertain' } : { etat: 'refus', err: r.err || '' };
    }
    setEbay(e); ecrirePub({ ebay: e });
  };

  const envoyerFile = async (sites, reponses = {}) => {
    const f = (M.load('vrm_fiches_neuves', {}) || {})[ficheId] || fiche;
    const ch = Object.fromEntries(Object.entries(choix || {}).filter(([s, u]) => sites.includes(s) && !verrou(s, u)));   // jamais un site hors de SON offre
    // (15 déc., publier-prepare-robot) Extension éteinte pour ce site : la tâche ATTEND son « Publier » au robot (jamais seule).
    const attendre = Object.fromEntries(Object.keys(ch).filter((s) => modeDe(s, ch[s]) === 'plustard').map((s) => [s, true]));
    const rep = Object.fromEntries(Object.keys(ch).map((s) => [s, { ...repFiche(f, s), ...((reponses && reponses[s]) || {}) }]));
    const dem = demandesFile({ fiche: f, choix: ch, taches: taches || {}, avant: {}, cle, reponses: rep, attendre });
    if (!dem.length) return { ok: true, n: 0 };
    const r = await mettreEnFileAussi(M, dem);
    relireFile();
    return r && r.ok ? { ok: true, n: dem.length } : { ok: false, raison: (r && r.raison) || 'ecriture', detail: r && r.detail };
  };

  const publier = async () => {
    if (envoi || !choisis.length) return;
    setDit('');
    if (!Number.isInteger(prixC)) { setDit(tr('atvp.prixIllisible')); return; }
    if (mini.trim() && !Number.isInteger(miniC)) { setDit(tr('atvp.miniIllisible')); return; }
    if (Number.isInteger(miniC) && miniC > prixC) { setDit(tr('atvp.miniAuDessus')); return; }
    if (g && g.bloque) { setDit(tr('atvp.prixBloque')); return; }
    if (g && g.aConfirmer) { setConfirmeC(prixC); setDit(tr('atvp.prixSous', { p: eur(prixC), pl: eur(g.plancherC) })); return; }
    setEnvoi(true);
    try {
      // Le prix et le prix mini sur la fiche (et la ligne du prix mini par N°, lue par l'extension), puis le choix retenu.
      // (23 déc., ext-publication) SA confirmation d'un prix sous le plancher est posée sur la fiche, pour CE prix seulement : le dépôt
      // de l'extension la relit (`prixPublicationOk`) ; sans elle, une fiche sous le plancher ne part jamais.
      M.modifierArticleEnAttente(ficheId, { prix: prixC / 100, prixSousPlancherOk: g && g.confirme ? prixC : null, ...(Number.isInteger(miniC) ? ecritureMini(miniC) : {}) });
      if (Number.isInteger(miniC) && typeof M.poserPrixMiniLigne === 'function') { try { await M.poserPrixMiniLigne({ num: String(fiche.numero), min: String(miniC / 100), prix: prixC / 100 }); } catch (_) {} }
      ecrireLocal(CLE_SITES_ATV, memoDuChoix(choix, lignes));
      const f = (M.load('vrm_fiches_neuves', {}) || {})[ficheId] || fiche;
      const av = {};
      const mE = choix.ebay ? await lireManquesE(f) : undefined;
      for (const s of choisis) { const a = avantDe(s, f, mE); if (a) av[s] = a; }
      ecrirePub({ sites: Object.fromEntries(choisis.map((s) => [s, { compte: choix[s] }])), avant: av, lance: true });
      const r = await envoyerFile(['vinted', 'leboncoin', 'vestiaire'].filter((s) => choix[s] && !av[s]));
      if (!r.ok) { setDit(phraseRefusFile(r, tr('atvp.pasEcrit'))); return; }
      // (14 déc.) Jamais un toucher muet : ce qui vient de se passer, dit en tête du suivi (envoyé · enregistré pour plus tard).
      const pt = choisis.filter((x) => !av[x] && modeDe(x, choix[x]) === 'plustard').length;
      setDit(pt && pt === choisis.filter((x) => !av[x]).length ? tr(TEL('atvp.ditEnregistre')) : pt ? tr(TEL('atvp.ditEnvoyePlusTard'), { n: pt }) : tr('atvp.ditEnvoye'));
      onVue('publication');
      if (choix.ebay && !av.ebay && !(ebay && ebay.etat === 'en-ligne')) lancerEbay();
    } finally { setEnvoi(false); }
  };

  // ── LES GESTES D'UN SITE ────────────────────────────────────────────────────────────────────────────────────────────
  const ouvrirChoisir = async (site) => {
    const e = etats[site];
    if (site === 'ebay' && catE && !(manquesE && !manquesE.manque.length)) { ouvrirQuestionE(e && e.champ); return; }
    if (site === 'ebay') { setChoisir({ site, champ: 'categorie' }); return; }
    const t = tacheDe(site);
    const av = avants[site];
    const qs = t && t.etat === 'a-choisir' && Array.isArray(t.questions) && t.questions.length ? t.questions : av && av.questions ? av.questions : null;
    setChoisir({ site, champ: e.champ, questions: qs });
  };
  const relancer = async (site) => {
    const f = (M.load('vrm_fiches_neuves', {}) || {})[ficheId] || fiche;
    const a = avantDe(site, f, site === 'ebay' ? await lireManquesE(f) : undefined);
    const av = { ...((f.atelierPub || {}).avant || {}) }; if (a) av[site] = a; else delete av[site];
    ecrirePub({ avant: av });
    if (a) return;
    if (site === 'ebay') { lancerEbay(); return; }
    const r = await envoyerFile([site], (((M.load('vrm_fiches_neuves', {}) || {})[ficheId] || {}).atelierPub || {}).reponses || {});
    if (!r.ok) setDit(phraseRefusFile(r, tr('atvp.pasEcrit')));
  };
  // (1er janv. 2027) LA QUESTION d'eBay : la caractéristique qui manque, avec les valeurs d'eBay ; plus rien ne manque (relu) ⇒ relancée.
  const ouvrirQuestionE = async (champ) => { const m = manquesE || (await lireManquesE(fiche)); const l = (m && m.manque) || []; const q = l.find((x) => x.champ === champ) || l[0]; if (q) { setQuestionE(q); return; } relancer('ebay'); };
  const repondreE = async (q, valeur) => {
    setQuestionE(null); if (!String(valeur || '').trim()) return;
    const f = (M.load('vrm_fiches_neuves', {}) || {})[ficheId] || fiche; const c = catEbayDe(f); if (!c) return;
    const s0 = (f.sites && typeof f.sites === 'object') ? f.sites : {}; const e = s0.ebay || {};
    const part = { ...e, categorie: e.categorie && e.categorie.id ? e.categorie : { id: String(c.id), noms: [c.nom || String(c.id)] }, ...(q.champ === 'etat-ebay' ? { etat: String(valeur) } : { attributs: { ...(e.attributs || {}), [q.nom]: String(valeur).trim() } }) };
    M.modifierArticleEnAttente(ficheId, { sites: { ...s0, ebay: part } }); maj();
    // (1er janv. 2027) SA réponse sert aux articles suivants de la même catégorie eBay.
    if (q.nom) retenirAspectsEbay(M, { categorie: String(c.id), reponses: [{ nom: q.nom, valeur: String(valeur).trim() }], faits: { marque: f.marque || '', taille: f.taille || '', couleurs: f.couleurs, matieres: f.matieres } });
    if (vue === 'publication') await relancer('ebay');
  };
  // SA catégorie eBay, sur la fiche : ses caractéristiques d'une AUTRE catégorie ne suivent pas.
  const poserCatE = (c) => { const f = (M.load('vrm_fiches_neuves', {}) || {})[ficheId] || fiche; const s0 = (f.sites && typeof f.sites === 'object') ? f.sites : {}; const e = s0.ebay || {}; const meme = e.categorie && String(e.categorie.id) === String(c.id);
    M.modifierArticleEnAttente(ficheId, { sites: { ...s0, ebay: { ...e, categorie: { id: String(c.id), noms: meme ? e.categorie.noms : [c.nom || String(c.id)], chemin: c.chemin || '' }, attributs: meme ? e.attributs || {} : {} } } }); maj(); };
  // SA réponse dans la feuille « Choisir » : un champ de la fiche, ou une réponse à une question d'un site.
  const repondre = async (site, champ, valeur, sorte) => {
    setChoisir(null);
    if (sorte === 'ebay') { poserCatE(valeur); await relancer('ebay'); return; }
    if (sorte === 'fiche') { M.modifierArticleEnAttente(ficheId, champ === 'couleurs' ? { couleurs: [valeur] } : { [champ]: valeur }); maj(); }
    else {
      const rp = { ...((((M.load('vrm_fiches_neuves', {}) || {})[ficheId] || {}).atelierPub || {}).reponses || {}) }; rp[site] = { ...(rp[site] || {}), [champ]: String(valeur) };
      ecrirePub({ reponses: rp });
    }
    await relancer(site);
  };
  // (14 déc.) ANNULER une publication qui n'est pas partie (en file, ou un champ à choisir) : la tâche passe « annulée » en base
  // (comparer-et-échanger : déjà prise par l'extension ⇒ refus, dit) ; le site sort du suivi. Rien n'est jamais retiré d'un site.
  const annuler = async (site) => {
    const t = tacheDe(site);
    if (t && !annulable(t)) { setDit(tr('atvp.tropTard')); return; }
    if (t) { const r = await annulerFileAussi(M, [faCle(site, fiche.numero, cle)]); if (!r || !r.ok) { setDit(tr(r && r.raison === 'trop-tard' ? 'atvp.tropTard' : 'atvp.pasEcrit')); relireFile(); return; } }
    const nv = basculer(choix, site, choix[site]); setChoix(nv);
    const sites = { ...(pub.sites || {}) }; delete sites[site];
    ecrirePub({ sites, lance: Object.keys(sites).length > 0 });
    setDit(tr('atvp.ditAnnule', { site: NOMS[site] }));
    relireFile();
  };
  const geste = (site) => {
    const e = etats[site]; if (!e) return null;
    const t = tacheDe(site);
    if (e.etat === 'enligne') { const l = lienAnnonce(site, { tache: t, ebay, fiche, idVinted: (t && t.id) || '' }); return l ? { libelle: tr('atvp.g.voir'), lien: l } : null; }
    if (e.etat === 'file' && annulable(t)) return { libelle: tr('atvp.g.annuler'), faire: () => annuler(site), annuler: true };
    if (e.geste === 'choisir') return { libelle: tr('atvp.g.choisir'), faire: () => ouvrirChoisir(site) };
    if (e.geste === 'relire') return { libelle: tr('atv.reessayer'), faire: () => relancer(site) };
    if (e.geste === 'frais') return { libelle: tr('atvp.g.frais', { f: e.frais == null ? '—' : eur(Math.round(e.frais * 100)) }), faire: () => lancerEbay(e.frais) };
    if (e.geste === 'ouvrir' || e.geste === 'finir' || (e.geste === 'verifier' && site !== 'ebay')) return OUVRIR[site] ? { libelle: tr(e.geste === 'verifier' ? 'atvp.g.verifier' : 'atvp.g.ouvrir'), faire: () => { try { window.open(OUVRIR[site], '_blank', 'noopener'); } catch (_) {} } } : null;
    if (e.geste === 'verifier' && site === 'ebay') return { libelle: tr('atvp.g.verifier'), faire: () => lancerEbay() };
    if (e.geste === 'ebay') return { libelle: tr('atvp.g.ebay'), faire: () => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=plat_ebay' })); } catch (_) {} onFermer(); } };
    if (e.geste === 'remettre' && t && t.etat === 'arrete') return { libelle: tr('atvp.g.remettre'), faire: () => relancer(site) };
    // (15 déc.) « Brouillon d'abord » : SON « Mettre en ligne », par la porte (extension connectée à CE compte), sinon la raison dite.
    if (e.geste === 'enligne') return { libelle: tr('atvp.g.enLigne'), faire: async () => {
      const v = verdict(site, choix && choix[site]);
      if (!v.ok) { setDit(cleCourte(v) ? tr(cleCourte(v)) : tr('atvp.e.ouvrir', { site: NOMS[site] })); return; }
      const r = await demanderEnLigneAussi(M, faCle(site, fiche.numero, cle));
      setDit(r && r.ok ? tr('atvp.ditEnLigne') : tr('atvp.pasEcrit'));
      relireFile();
    } };
    return null;
  };
  const phrase = (site) => {
    const e = etats[site]; if (!e) return '';
    if (e.etat === 'enligne') return e.code === 'partiel' && e.nonRelus && e.nonRelus.length ? tr('atvp.e.enlignePartiel') : tr('atvp.e.enligne');
    if (e.etat === 'cours' && e.code === 'relecture') return tr('atvp.e.pasRelue', { site: NOMS[site] });
    if (e.etat === 'cours') return tr(e.code === 'lecture' ? 'atvp.e.lecture' : site === 'ebay' && e.code === 'photos' ? 'atvp.e.photos' : 'atvp.e.enCours');
    if (e.etat === 'file') return tr(e.code === 'programmee' ? 'atvp.e.programmee' : e.code === 'plustard' ? 'atvp.e.plusTard' : e.code === 'accord' ? 'atvp.e.accord' : e.code === 'eteinte' ? 'atvp.e.file' : 'atvp.e.envoye');
    if (e.geste === 'choisir') return tr('atvp.e.choisir', { champ: nomChamp(e.champ) });
    if (e.geste === 'relire') return tr('pg.e.pasLu');
    if (e.geste === 'ouvrir') { const v = (avants[site] || {}).verdict; const c = v ? cleCourte(v) : ''; return c ? tr(c) : tr('atvp.e.ouvrir', { site: NOMS[site] }); }
    if (e.geste === 'frais') return tr('atvp.e.frais');
    if (e.geste === 'verifier') return tr('atvp.e.verifier');
    if (e.geste === 'finir') return tr('atvp.e.finir');
    if (e.geste === 'enligne') return tr('atvp.e.brouillon');
    if (e.geste === 'ebay') return tr('atvp.e.ebay');
    if (e.code === 'vendue') return tr('atvp.e.vendue');
    return tr('atvp.e.arret');
  };
  const nomCompte = (site, uid) => { const l = lignes.find((x) => x.site === site && x.uid === uid); return l ? l.login : NOMS[site]; };

  // ── RENDU ────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const titreArticle = [fiche.modele || fiche.titre || tr('ea.sansTitre'), fiche.taille].filter(Boolean).join(' · ');
  // La case du Stock : celle où CE N° est rangé (le plan du Stock) ; pas rangé ⇒ « — ».
  let caseStock = '—';
  try { const e = emplacementDe(fiche.numero, { slots: M.load('vrm_slots', {}) || {}, meubles: M.load('vrm_meubles', []) || [], cle }); if (e && e.lieu) caseStock = String.fromCharCode(64 + Math.min(26, e.lieu.rangee)) + e.lieu.colonne; } catch (_) {}
  const tuiles = (
    <div className="atvp-tuiles" data-atvp-tuiles="">
      <div className="atvp-tuile"><b className="atvp-gros atvp-num">{numero || fiche.numero}</b><small>{tr('atvp.numero')}</small></div>
      <div className="atvp-tuile" data-atvp-case={caseStock}><b className="atvp-gros atvp-num">{caseStock}</b><small>{tr('atvp.case')}</small></div>
      <label className="atvp-tuile"><span className="atvp-euro"><input className="atvp-saisie atvp-gros" inputMode="decimal" value={prix} onChange={(e) => { setPrix(e.target.value); setConfirmeC(null); setDit(''); }} placeholder="—" aria-label={tr('atvp.prix')} data-atvp-prix="" readOnly={vue === 'publication'} size={5}/><b className="atvp-gros">€</b></span><small>{tr('atvp.prix')}</small></label>
      <label className="atvp-tuile"><span className="atvp-euro"><input className="atvp-saisie atvp-gros" inputMode="decimal" value={mini} onChange={(e) => { setMini(e.target.value); setConfirmeC(null); setDit(''); }} placeholder="—" aria-label={tr('atvp.mini')} data-atvp-mini="" readOnly={vue === 'publication'} size={5}/><b className="atvp-gros">€</b></span><small>{tr('atvp.mini')}</small></label>
    </div>);

  // (21 déc.) Tant que SON choix n'est pas posé (un rendu entre « comptes lus » et l'effet qui choisit), la liste reste « en cours » :
  // jamais tous les interrupteurs éteints un instant, puis rallumés (un toucher dans ce rendu se perdait).
  // ÉTAPE 1 — OÙ PUBLIER : un compte par site ; ce que SON offre ferme est UNE rangée verrouillée (jamais un interrupteur).
  const verrouilles = [...new Set(lignes.filter((l) => verrou(l.site, l.uid) === 'offre').map((l) => l.site))];
  const sitesFermes = parmiProposes(['leboncoin', 'vestiaire', 'ebay']).filter((s) => verrou(s, '') === 'offre');
  const listeChoix = comptes === undefined || choix === null ? <div className="atv-carte atvp-liste" data-atvp-comptes="" aria-busy="true"><div className="atvp-ligne atvp-ligne-vide"/></div> : (
    <div className="atv-carte atvp-liste" data-atvp-comptes={String(lignes.filter((l) => !verrouilles.includes(l.site)).length)}>
      {!lignes.length ? <p className="atv-note atv-note-gauche">{tr('atvp.aucunCompte')}</p> : null}
      {ecartes.some((x) => x.raison === 'absent') ? <p className="atv-note atv-note-gauche" data-atvp-absent="">{tr('atvp.ecarteAbsent', { n: ecartes.filter((x) => x.raison === 'absent').length })}</p> : null}
      {lignes.filter((l) => !verrouilles.includes(l.site)).map((l) => {
        const v = verdict(l.site, l.uid);
        const md = modeCompte(l.site, v);
        const vr = verrou(l.site, l.uid);
        const on = !vr && !!(choix && choix[l.site] === l.uid);
        // (14 déc.) Extension éteinte (raison passagère) : le compte reste choisissable, « Part à l'allumage » ; sinon la raison courte.
        const court0 = vr === 'compte' ? tr('pg.horsOffreCompte') : v.ok ? '' : md === 'plustard' ? tr('atvp.plusTardCourt') : (cleCourte(v) ? tr(cleCourte(v)) : tr('atvp.e.ouvrir', { site: NOMS[l.site] }));
        const ec = !on && ecartes.find((x) => x.site === l.site && x.compte === l.uid);
        const court = ec ? tr('atvp.ecarte', { r: tr('atvp.ecarte.' + (['restreint', 'pause', 'porte'].includes(ec.raison) ? ec.raison : 'porte')) }) : court0;
        return (
          <button key={l.cle} type="button" role="switch" aria-checked={on} className={'atvp-ligne atvp-ligne-bouton' + (on ? '' : ' is-eteint')} disabled={(!md && !on) || !!vr}
            onClick={() => { setDit(''); setChoix((c) => basculer(c, l.site, l.uid)); }} title={v.ok ? '' : tr(v.cle, v.vars)}
            data-atvp-compte={l.cle} data-atvp-ecarte={ec ? ec.raison : undefined} data-atvp-on={on ? '1' : '0'} data-atvp-porte={v.ok ? 'ok' : v.raison} data-atvp-mode={md || 'non'} data-pg-verrou={vr || undefined}>
            <CompteV4 compte={{ uid: l.uid, login: l.login, site: l.site }} taille={44} sansNom/>
            <span className="atvp-site"><b className="vrm-sensible">{l.login}</b><small>{court || NOMS[l.site]}</small></span>
            {vr ? <span className="pg-cadenas" aria-hidden="true"><Glyphe nom="lock" taille={16}/></span> : <span className={'atvp-inter' + (on ? ' is-on' : '')} aria-hidden="true"><i/></span>}
          </button>);
      })}
      {sitesFermes.length ? (
        <div className="atvp-ligne pg-verrou" data-pg-verrou-sites={sitesFermes.join(',')}>
          <span className="pg-verrou-ic" aria-hidden="true"><Glyphe nom="lock" taille={18}/></span>
          <span className="atvp-site"><b>{sitesFermes.map((s) => NOMS[s]).join(', ')}</b><small>{tr('pg.avecToutVrm')}</small></span>
          <button type="button" className="atvp-geste is-discret" onClick={() => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=settings&reglage=abonnement' })); } catch (_) {} onFermer(); }} data-pg-offres="">{tr('pg.voirOffres')}</button>
        </div>) : null}
    </div>);

  // ÉTAPE 2 — POUR CHAQUE SITE : ce que VRM a préparé depuis la fiche, champ par champ, marqué ; les VRAIES listes des sites.
  const fs0 = fiche.sites && typeof fiche.sites === 'object' ? fiche.sites : {};
  const arbreVLu = arbreV && arbreV.arbre ? arbreV.arbre : null;
  // Ce que VRM a rempli à la création (src/enAttente/EnAttente.jsx `remplisVRM`) ; déclaré AVANT `catV` qui le lit (§4.6, TDZ).
  const rv = fiche.remplisVRM && typeof fiche.remplisVRM === 'object' ? fiche.remplisVRM : {};
  const catV = (() => {
    if (!arbreVLu) return { m: fiche.categorie ? 'fiche' : 'manque', valeur: fiche.categorie || '', choix: null };
    // La catégorie de la fiche, rapportée à un VRAI nœud de l'arbre (par son identifiant d'abord, puis par son chemin) ;
    // introuvable ⇒ « À choisir » — jamais un identifiant inventé.
    const parId = /^\d{1,9}$/.test(String(fiche.catalogId || '')) ? choixFeuille(arbreVLu, String(fiche.catalogId), arbreV.at) : null;
    if (parId) return { m: rv.categorie === 'sur' ? 'vrm' : rv.categorie === 'verifier' ? 'verifier' : 'fiche', valeur: cheminTexte(parId, ' › '), choix: parId };
    const p = categorieVersArbre(arbreVLu, fiche.categorie);
    const c = p ? choixFeuille(arbreVLu, p.id, arbreV.at) : null;
    return c ? { m: p.exact ? 'vrm' : 'verifier', valeur: cheminTexte(c, ' › '), choix: c } : { m: 'manque', valeur: '', choix: null };
  })();
  const lisibleCle = (c) => String(c || '').split('/').filter(Boolean).map((x) => x.charAt(0).toUpperCase() + x.slice(1).replace(/-/g, ' ')).join(' › ');
  const catAutre = (site) => {
    const c = fs0[site] && fs0[site].categorie;
    if (c && Array.isArray(c.noms)) return { m: c.aVerifier ? 'verifier' : 'fiche', valeur: cheminTexte(c, ' › ') };
    if (site === 'ebay') { const c0 = pub.ebayCat; return c0 && c0.id ? { m: 'fiche', valeur: c0.nom || String(c0.id) } : { m: 'manque', valeur: '' }; }
    const d = depuisVinted(fiche.catalogId);   // la table de VRM, par l'IDENTIFIANT de Vinted (jamais le titre)
    return d && d.cle ? { m: 'verifier', valeur: lisibleCle(d.cle) } : { m: 'manque', valeur: '' };
  };
  // SON choix ôte la marque « Rempli par VRM » de ce champ (la valeur est à lui).
  const poserFiche = (patch) => { const r0 = fiche.remplisVRM && typeof fiche.remplisVRM === 'object' ? fiche.remplisVRM : null;
    const rv2 = r0 ? Object.fromEntries(Object.entries(r0).filter(([k]) => !(k in patch))) : undefined;
    M.modifierArticleEnAttente(ficheId, rv2 ? { ...patch, remplisVRM: rv2 } : patch); maj(); };
  // Ce que VRM a rempli à la création (src/enAttente/EnAttente.jsx `remplisVRM`) reste marqué ; SA saisie l'a retiré.
  const marqueDe = (k) => (!String(fiche[k] || '').trim() ? 'manque' : rv[k] === 'sur' ? 'vrm' : rv[k] === 'verifier' ? 'verifier' : 'fiche');
  const champsSites = [];
  const ajouter = (site, x) => champsSites.push({ site, ...x });
  if (choisis.includes('vinted')) {
    ajouter('vinted', { champ: 'categorie', libelle: tr('pg.c.categorie'), valeur: catV.valeur, marque: catV.m, toucher: () => setOuvre('arbre-vinted')});
    ajouter('vinted', { champ: 'taille', libelle: tr('pg.c.taille'), valeur: fiche.taille || '', marque: marqueDe('taille'), toucher: () => { const gr = CV.grilleDe(fiche.categorie); if (gr && Array.isArray(gr.options) && gr.options.length) setOuvre('taille'); else setChoisir({ site: 'vinted', champ: 'taille' }); } });
    ajouter('vinted', { champ: 'etat', libelle: tr('pg.c.etat'), valeur: fiche.etat || '', marque: marqueDe('etat'), toucher: () => setChoisir({ site: 'vinted', champ: 'etat' }) });
  }
  for (const site of ['leboncoin', 'vestiaire', 'ebay']) {
    if (!choisis.includes(site)) continue;
    const c = catAutre(site);
    ajouter(site, { champ: 'categorie', libelle: tr(site === 'leboncoin' ? 'pg.c.categorieOptions' : 'pg.c.categorie'), valeur: c.valeur, marque: c.m, toucher: () => (site === 'ebay' ? setChoisir({ site: 'ebay', champ: 'categorie' }) : setOuvre('site:' + site)) });
    // (1er janv. 2027) Les caractéristiques obligatoires d'eBay encore vides, et celles que VRM a tirées du titre (à vérifier) : ici aussi.
    if (site === 'ebay' && manquesE) {
      for (const q of manquesE.manque) ajouter('ebay', { champ: q.champ, libelle: nomChamp(q.champ), valeur: '', marque: 'manque', toucher: () => setQuestionE(q) });
      for (const q of manquesE.verifier || []) ajouter('ebay', { champ: q.champ, libelle: q.nom, valeur: q.valeur, marque: 'verifier', toucher: () => setQuestionE(q) });
    }
    if (site === 'ebay') ajouter('ebay', { champ: 'port', libelle: tr('pg.c.port'), valeur: tr('pg.portAcheteur'), marque: 'fixe', toucher: null });
  }
  const remplis = champsSites.filter((x) => x.marque === 'vrm' || x.marque === 'verifier' || x.marque === 'fixe').length + (rv.colis && fiche.colis ? 1 : 0);
  const aVerifier = champsSites.filter((x) => x.marque === 'verifier').length;
  const manquent = champsSites.filter((x) => x.marque === 'manque');
  const colisChoix = (
    <div className="pg-colis" role="radiogroup" aria-label={tr('pg.c.colis')} data-pg-champ="colis" data-pg-marque-champ={fiche.colis ? 'fiche' : 'manque'}>
      <span className="pg-colis-lib">{tr('pg.c.colis')}</span>
      <div className="pg-colis-cases">
        {Object.keys(COLIS_DEPOT).map((c) => <button key={c} type="button" role="radio" aria-checked={fiche.colis === c} className={'pg-case' + (fiche.colis === c ? ' is-choisie' : '')} onClick={() => poserFiche({ colis: c })} data-pg-colis={c}>{tr('atvp.colis.' + c)}</button>)}
      </div>
    </div>);
  const blocSites = (
    <div className="pg-sites" data-pg-sites={choisis.join(',')}>
      <AnnonceVRM remplis={remplis} verifier={aVerifier} ia={!!fiche.parIA && !estIOS()}/>
      {arbreV === null || (arbreV && (arbreV.jamais || arbreV.illisible)) ? (
        <div className="pg-geste-ligne" role="status" data-pg-arbre-absent={arbreV ? (arbreV.jamais ? 'jamais' : 'illisible') : 'pas-su'}>
          <Glyphe nom="info" taille={16}/><span><b>{tr('pg.arbreAbsent')}</b><small>{tr('pg.arbreAbsentGeste')}</small></span>
          {arbreV === null ? <button type="button" className="atvp-geste is-discret" onClick={relireArbreV} data-pg-relire-arbre="">{tr('fs.reessayer')}</button> : null}
        </div>) : null}
      {choisis.map((site) => (
        <section key={site} className="pg-site-bloc" data-pg-site-bloc={site}>
          <h3 className="pg-site-titre"><CompteV4 compte={{ uid: choix[site], login: nomCompte(site, choix[site]), site }} taille={24} sansNom/><span>{NOMS[site]}</span></h3>
          <div className="pg-carte">
            {champsSites.filter((x) => x.site === site).map((x, i) => (
              <RangeeChamp key={x.champ} i={i} champ={site + ':' + x.champ} libelle={x.libelle} valeur={x.valeur} marque={x.marque} onToucher={x.toucher}
                attrs={x.champ === 'categorie' && site === 'vinted' ? { 'data-pg-chemin': catV.choix ? catV.choix.ids.join('/') : '' } : {}}/>))}
            {site === 'vinted' ? colisChoix : null}
          </div>
        </section>))}
    </div>);

  // ÉTAPE 4 — VÉRIFIER : chaque site, prêt ou ce qui manque (son geste), l'extension (la porte `peutAgir`), puis « Publier ».
  const recap = (
    <div className="atv-carte atvp-liste" data-pg-recap="">
      {choisis.map((s) => {
        const a = avantDe(s);
        const md = modeDe(s, choix[s]);
        // (1er janv. 2027) la catégorie eBay proposée par VRM : nommée, « à vérifier », à un toucher d'une autre.
        const catAV = s === 'ebay' && !a && catE && catE.aVerifier ? catE : null;
        const ph = catAV ? tr('cve.aVerifierCat', { c: catAV.nom }) : a && a.code === 'choisir' ? tr('atvp.e.choisir', { champ: nomChamp((a.champs || [])[0]) }) : a && a.code === 'porte' ? (cleCourte(a.verdict) ? tr(cleCourte(a.verdict)) : tr('atvp.e.ouvrir', { site: NOMS[s] }))
          : a && a.code === 'lecture' ? tr('atvp.lecture') : a && a.code === 'passu' ? tr('pg.e.pasLu') : a && a.code === 'refus' ? tr('atvp.e.arret') : md === 'plustard' ? tr(TEL('atvp.e.plusTardSous')) : tr('pg.pret');
        return (
          <div key={s} className="atvp-ligne" data-pg-recap-site={s} data-pg-recap-etat={a ? a.code : md === 'plustard' ? 'plustard' : 'pret'} data-pg-recap-champ={(a && a.champs && a.champs[0]) || undefined}>
            <CompteV4 compte={{ uid: choix[s], login: nomCompte(s, choix[s]), site: s }} taille={44} sansNom/>
            <span className="atvp-site"><b className="vrm-sensible">{nomCompte(s, choix[s])}</b><small>{NOMS[s]} · {ph}</small></span>
            {a && a.code === 'choisir' ? <button type="button" className="atvp-geste is-discret" onClick={() => (s !== 'ebay' ? setPas(1) : catE ? ouvrirQuestionE(a.champs[0]) : setChoisir({ site: 'ebay', champ: 'categorie' }))} data-pg-recap-geste={s}>{tr('atvp.g.choisir')}</button>
              : a && a.code === 'passu' ? <button type="button" className="atvp-geste is-discret" onClick={() => relireE((x) => x + 1)} data-pg-recap-geste={s}>{tr('atv.reessayer')}</button>
              : catAV ? <button type="button" className="atvp-geste is-discret" onClick={() => setChoisir({ site: 'ebay', champ: 'categorie' })} data-pg-recap-verifier={catAV.id}>{tr('cve.changerCourt')}</button>
              : !a && md !== 'plustard' ? <span className="atvp-rond is-ok" aria-hidden="true"><Glyphe nom="check" taille={14}/></span> : null}
          </div>);
      })}
    </div>);

  // (23 déc., ext-publication, idée 6) AVANT DE PUBLIER, sans IA : la liste des points de la fiche pour Vinted (src/depot/regles.js
  // `verifierAvantPublier`). Ce qui MANQUE est nommé avec SON geste (l'étape à toucher) ; « bloquant » seulement si le dépôt de VRM
  // (donc Vinted) le refuserait ; un conseil ne bloque jamais ; sous le plancher ⇒ « à confirmer » (le bouton le demande).
  // Photos pas connues ⇒ pas jugées (jamais un « 1 photo » inventé).
  const nPhotosSu = nPhotosConnu || (fiche.depot && Array.isArray(fiche.depot.photos) ? fiche.depot.photos.length : 0) || (Array.isArray(fiche.vignettes) ? fiche.vignettes.length : 0) || (Array.isArray(fiche.empreintes) ? fiche.empreintes.length : 0) || null;
  const vap = choisis.includes('vinted') ? verifierAvantPublier(fiche, { nPhotos: nPhotosSu, grille: CV.grilleDe(fiche.categorie) || null, achatParNum: Number.isInteger(achatC) ? { [cle(fiche.numero)]: achatC / 100 } : null }) : null;
  const ETAPE_DE = { details: 1, prix: 2 };
  const aVoir = vap ? [...vap.bloquants, ...vap.conseils] : [];
  const avantPub = vap ? (
    <div className="atv-carte atvp-liste" data-pv-liste="" data-pv-pret={vap.pret ? '1' : '0'} data-pv-bloquants={String(vap.bloquants.length)} data-pv-conseils={String(vap.conseils.length)}>
      <div className="atvp-ligne pv-tete">
        <span className={'atvp-rond' + (vap.pret ? ' is-ok' : '')} aria-hidden="true"><Glyphe nom={vap.pret ? 'check' : 'info'} taille={14}/></span>
        <span className="atvp-site"><b>{tr('pv.titre')}</b><small>{vap.pret ? tr('pv.pret', { n: vap.points.filter((p) => p.ok).length }) : tr('pv.manqueN', { n: vap.bloquants.length })}</small></span>
      </div>
      {aVoir.map((p) => {
        const conf = p.cle === 'plancher';
        const etat = conf ? tr('pv.confirmer', { pl: eur(p.plancherC) }) : p.bloquant ? tr('pv.bloquant') : tr('pv.conseil');
        const pas2 = ETAPE_DE[p.champ];
        return (
          <div key={p.cle} className="atvp-ligne" data-pv-point={p.cle} data-pv-bloquant={p.bloquant && !conf ? '1' : '0'}>
            <span className="atvp-site"><b>{tr('pv.c.' + p.cle, { n: p.n == null ? '' : p.n })}</b><small>{etat}</small></span>
            {pas2 != null ? <button type="button" className="atvp-geste is-discret" onClick={() => setPas(pas2)} data-pv-geste={p.cle}>{tr('pv.corriger')}</button> : null}
          </div>);
      })}
    </div>) : null;

  // Pendant le parcours, une réponse ne fait que poser le champ sur la fiche (RIEN ne part avant « Publier ») ; pendant le suivi,
  // elle relance CE site (`repondre`).
  const repondreFiche = (site, champ, valeur, sorte) => { setChoisir(null); if (sorte === 'ebay') { poserCatE(valeur); return; } if (sorte === 'fiche') poserFiche(champ === 'couleurs' ? { couleurs: [valeur] } : { [champ]: valeur }); };
  const feuille = choisir ? <FeuilleChoisir choisir={choisir} fiche={fiche} M={M} catE={catE} cheminV={cheminV} onArbre={vue === 'publication' ? null : () => { setChoisir(null); setOuvre('site:ebay'); }} onFermer={() => setChoisir(null)} onRepondre={vue === 'publication' ? repondre : repondreFiche}/> : null;
  const grilleV = ouvre === 'taille' ? CV.grilleDe(fiche.categorie) : null;
  const feuilleE = questionE ? <FeuilleValeurs quoi={'ebay:' + questionE.champ} titre={nomChamp(questionE.champ)} sous={'eBay · ' + tr('fs.obligatoire')} libre={!!questionE.libre}
    valeurs={questionE.champ === 'etat-ebay' && !questionE.valeurs.length ? ETATS_EBAY.map((x) => ({ v: x.id, t: tr('p2.etatEbay.' + x.cle) })) : questionE.valeurs}
    choisie={questionE.valeur || ''} onChoisir={(v) => repondreE(questionE, v)} onFermer={() => setQuestionE(null)}/> : null;
  const feuilleTaille = grilleV && Array.isArray(grilleV.options) ? <FeuilleValeurs quoi="vinted:taille" titre={tr('pg.c.taille')} sous="Vinted" valeurs={grilleV.options.map((o) => o.t)} choisie={fiche.taille || ''} grille
    onChoisir={(t) => { if (t) poserFiche({ taille: t }); setOuvre(''); }} onFermer={() => setOuvre('')}/> : null;
  const feuilleArbre = ouvre === 'arbre-vinted' ? <FeuilleArbre site="vinted" etat={arbreV} choisi={catV.choix} onFermer={() => setOuvre('')} onReessayer={relireArbreV}
    onChoisir={(id) => { const c = arbreVLu ? choixFeuille(arbreVLu, id, arbreV.at) : null; const vd = vintedDepuisChoix(c); if (vd) poserFiche({ categorie: vd.categorie, catalogId: vd.catalogId }); setOuvre(''); }}/> : null;
  // (1er janv. 2027) L'article va avec la feuille : la catégorie lui est PROPOSÉE (SON toucher la pose), comme dans sa fiche.
  const articleFs = { titre: fiche.titre || [fiche.marque, fiche.modele].filter(Boolean).join(' '), marque: fiche.marque, modele: fiche.modele, description: fiche.description, taille: fiche.taille, etat: fiche.etat, photo: (fiche.photosOrigine && fiche.photosOrigine[0]) || '' };
  const feuilleSite = ouvre.startsWith('site:') ? <FeuilleSite M={M} article={articleFs} site={ouvre.slice(5)} s={fs0[ouvre.slice(5)] || null}
    onChanger={(part) => poserFiche({ sites: { ...fs0, [ouvre.slice(5)]: part } })} onFermer={() => setOuvre('')}/> : null;

  if (vue !== 'publication') {
    const n = choisis.length;
    const modes = Object.fromEntries(choisis.map((x) => [x, modeDe(x, choix[x])]));
    const lb = libellePublier(choisis, modes);
    const etape = ETAPES_PUBLIER[pas];
    const libelle = g && g.aConfirmer && confirmeC === prixC && Number.isInteger(prixC) ? tr('atvp.confirmer', { p: eur(prixC) }) : lb.cle === 'plustard' ? tr('atvp.enregistrerPlusTard') : n === 1 ? tr('pg.publierSur', { site: NOMS[choisis[0]] || '' }) : tr('atvp.publier', { n });
    // Le prix se vérifie AVANT d'aller plus loin (jamais une surprise à la dernière étape).
    const erreurPrix = () => (!Number.isInteger(prixC) ? tr('atvp.prixIllisible') : mini.trim() && !Number.isInteger(miniC) ? tr('atvp.miniIllisible') : Number.isInteger(miniC) && miniC > prixC ? tr('atvp.miniAuDessus') : g && g.bloque ? tr('atvp.prixBloque') : '');
    const continuer = () => {
      setDit('');
      if (etape === 'sites' && !n) { setDit(tr('pg.choisisUnSite')); return; }
      if (etape === 'prix') { const e = erreurPrix(); if (e) { setDit(e); return; } }
      setPas((x) => Math.min(ETAPES_PUBLIER.length - 1, x + 1));
    };
    const phrase = etape === 'sites' ? tr('pg.ph.sites') : etape === 'details' ? (manquent.length ? tr('pg.ph.detailsManque', { n: manquent.length }) : aVerifier ? tr('pg.ph.detailsVerifier') : tr('pg.ph.details'))
      : etape === 'prix' ? tr('pg.ph.prix') : (() => { const nC = choisis.filter((x) => { const a = avantDe(x); return a && a.code === 'choisir'; }).length;
        const codeE = choisis.includes('ebay') ? (avantDe('ebay') || {}).code : '';   // (1er janv. 2027) eBay pas encore lu ⇒ jamais « Tout est prêt »
        return nC ? tr(nC > 1 ? 'pg.ph.verifierChoisirN' : 'pg.ph.verifierChoisir', { n: nC }) : codeE === 'lecture' ? tr('pg.ph.verifierLecture') : codeE === 'passu' ? tr('pg.ph.verifierPasLu') : lb.cle === 'plustard' ? tr('pg.ph.verifierPlusTard') : tr('pg.ph.verifier'); })();
    const bouton = etape === 'verifier'
      ? <Pilule plein onClick={publier} desactive={!n || envoi || !A} icone={envoi ? <span className="pg-bouton-anneau" aria-hidden="true"/> : <Glyphe nom={lb.cle === 'plustard' ? 'save' : 'send'} taille={16}/>} attrs={{ 'data-atvp-publier': String(n), 'data-atvp-bouton': lb.cle, 'data-pg-envoi': envoi ? '1' : undefined }}>{envoi ? tr('atvp.envoi') : libelle}</Pilule>
      : <Pilule plein onClick={continuer} desactive={!A || comptes === undefined} attrs={{ 'data-pg-continuer': etape }}>{tr('pg.continuer')}</Pilule>;
    // (14 déc.) L'extension n'est pas connectée pour au moins un site choisi : on le DIT, avec SON geste, et ce qui va se passer —
    // rien n'est envoyé à un site : la tâche attend SON « Publier » au robot (jamais un bouton mort).
    const vEteinte = choisis.map((s) => verdict(s, choix[s])).find((v) => v && !v.ok);
    const eteinte = lb.plusTard > 0 ? (
      <div className="atv-carte atv-ligne atvp-eteinte" role="status" data-atvp-eteinte={String(lb.plusTard)} data-pg-porte={vEteinte ? vEteinte.raison : ''}>
        <span className="atv-ligne-ic"><Glyphe nom="save" taille={14}/></span>
        <span className="atv-ligne-txt"><b>{tr('atvp.eteinte')}</b>
          <small data-pg-geste-porte="">{vEteinte && cleCourte(vEteinte) ? tr(cleCourte(vEteinte)) : tr('atvp.e.ouvrir', { site: 'Vinted' })}</small>
          <small>{lb.cle === 'plustard' ? tr(TEL('atvp.eteinteSous')) : tr(TEL('atvp.eteinteSousN'), { n: lb.plusTard })}</small></span>
      </div>) : null;
    return (
      <div className="atv-ecran pg" data-atv-ecran="ou-vendre" data-pg="">
        <div className="atv-defile">
          <Tete onFermer={pas ? () => { setDit(''); setPas(pas - 1); } : onFermer} retour={pas > 0}/>
          <div className={ordinateur && photo ? 'atv-fiche-cols' : ''}>
            {ordinateur && photo ? <div className="atv-fiche-photo"><img src={photo} alt=""/></div> : null}
            <div key={etape} className="pg-corps">
              <EnteteEtape pas={pas} phrase={phrase}/>
              {!(ordinateur && photo) ? <BandeArticle photo={photo} titre={titreArticle} numero={numero || fiche.numero} prix={etape === 'verifier' && Number.isInteger(prixC) ? prixC / 100 : null}/> : null}
              {etape === 'sites' ? <>{listeChoix}{eteinte}</> : null}
              {etape === 'details' ? blocSites : null}
              {etape === 'prix' ? tuiles : null}
              {etape === 'verifier' ? <PhotosAvantPublier photos={Array.isArray(photosConnues) && photosConnues.length ? photosConnues : null} numero={numero || fiche.numero} M={M} className="atv-carte"/> : null}
              {etape === 'verifier' ? <>{avantPub}{recap}{eteinte}{onGalerie ? <button type="button" className="atvp-lien" onClick={onGalerie} data-atv-enregistrer="">{tr('atv.enregistrerGalerie')}</button> : null}</> : null}
              {ordinateur ? <div className="atvp-pied-ordi pg-pied-ordi"><PiedGuide ligne={dit || (etape === 'prix' && prix.trim() ? erreurPrix() : '')}>{bouton}</PiedGuide></div> : null}
            </div>
          </div>
        </div>
        {!ordinateur ? <div className="atv-pied"><PiedGuide ligne={dit || (etape === 'prix' && prix.trim() ? erreurPrix() : '')}>{bouton}</PiedGuide></div> : null}
        {dit ? <span hidden data-atvp-dit="">{dit}</span> : null}
        {feuille}{feuilleArbre}{feuilleSite}{feuilleTaille}{feuilleE}
      </div>);
  }

  // ── LA PUBLICATION, EN DIRECT ─────────────────────────────────────────────────────────────────────────────────────────
  // Site par site : la frise (Envoyé → Photos envoyées → Brouillon → En ligne ✓), le lien quand elle est en ligne (RELUE), la raison
  // et le geste quand ça bloque. L'écran n'est JAMAIS une impasse : chaque site dit sa suite, et un bouton plein ferme toujours.
  const fini = reconnuePartout(choisis, etats);
  const suite = suitePublication(choisis, etats);
  const listeSuivi = (
    <div className="pg-suivi" data-atvp-suivi={choisis.join(',')}>
      {choisis.map((s) => { const e = etats[s]; const gs = geste(s); const t = tacheDe(s);
        const fr = friseSite(s, { etat: e, tache: t, ebay, enLigne: e.etat === 'enligne' });
        const sous = e.etat === 'enligne' ? tr('pg.vuEnLigne', { site: NOMS[s] }) : e.etat === 'file' ? (e.code === 'plustard' ? tr(TEL('atvp.e.plusTardSous')) : e.code === 'accord' ? tr('atvp.e.accordSous', { site: NOMS[s] }) : e.code === 'eteinte' ? tr('atvp.e.fileVinted', { site: NOMS[s] }) : tr('atvp.e.envoyeSous', { site: NOMS[s] }))
          : e.etat === 'cours' ? phrase(s) : e.etat === 'geste' || e.etat === 'arret' ? phrase(s) : tr('pg.attente');
        const precis = (e.etat === 'arret' || (e.etat === 'geste' && (e.geste === 'verifier' || e.geste === 'enligne' || e.geste === 'finir'))) && t && String(t.raison || '').trim() ? (() => { const r = String(t.raison).trim().slice(0, 160); return r.charAt(0).toUpperCase() + r.slice(1); })() : '';
        const act = (suite.suite.find((x) => x.site === s) || {}).action || '';
        return (
          <section key={s} className={'pg-site is-' + e.etat} data-atvp-site={s} data-atvp-etat={e.etat} data-atvp-geste={e.geste || ''} data-atvp-code={e.code || ''} data-pg-suite={act}>
            <div className="pg-site-tete">
              <CompteV4 compte={{ uid: choix[s], login: nomCompte(s, choix[s]), site: s }} taille={40} sansNom/>
              <span className="atvp-site"><b className="vrm-sensible">{nomCompte(s, choix[s])}</b><small>{NOMS[s]}</small></span>
              {gs && gs.lien ? <a className="atvp-geste" href={gs.lien} target="_blank" rel="noopener noreferrer" data-atvp-voir={s}>{gs.libelle}</a>
                : gs ? <button type="button" className={'atvp-geste' + (gs.annuler ? ' is-discret' : ' is-discret is-fort')} onClick={gs.faire} data-atvp-faire={s} data-atvp-annuler={gs.annuler ? s : undefined}>{gs.libelle}</button>
                : <Rond etat={e.etat}/>}
            </div>
            <FriseSite site={s} frise={fr}/>
            {e.etat === 'enligne' ? <CarteEnLigne site={s} nomSite={NOMS[s]} photo={photo} titre={titreArticle} prix={Number.isInteger(prixC) ? prixC / 100 : null} lien={e.lien || (gs && gs.lien) || ''}/> : null}
            {sous && e.lien ? <a className="pg-site-sous atvp-raison" href={e.lien} target="_blank" rel="noopener noreferrer" data-atvp-phrase="" data-atvp-relire={s}>{sous}</a>
              : <p className="pg-site-sous atvp-raison" data-atvp-phrase="">{sous}</p>}
            {precis ? <p className="pg-site-sous atvp-precis" data-atvp-precis="">{precis}</p> : null}
          </section>);
      })}
    </div>);
  const finLibelle = fini ? tr('atv.termine') : suite.fini ? tr('pg.fermer') : tr('atvp.plusTard');
  const finBouton = <Pilule plein onClick={onFermer} attrs={{ 'data-atvp-plus-tard': fini ? 'fini' : '', 'data-pg-fin': suite.fini ? 'fini' : 'continue' }}>{finLibelle}</Pilule>;
  return (
    <div className="atv-ecran pg" data-atv-ecran="publication" data-pg="" data-atvp-k={String(compte.k)} data-atvp-n={String(compte.n)} data-atvp-partout={fini ? '1' : '0'} data-pg-fini={suite.fini ? '1' : '0'}>
      <div className="atv-defile">
        <Tete onFermer={onFermer}/>
        <div className={ordinateur && photo ? 'atv-fiche-cols' : ''}>
          {ordinateur && photo ? <div className="atv-fiche-photo"><img src={photo} alt=""/></div> : null}
          <div className="pg-corps">
            <div className="pg-etapes" data-pg-etape="publication">
              <p className="pg-etapes-titre"><span className="pg-etapes-nom">{tr('atvp.publication')}</span> · <span className="pg-etapes-n">{tr('pg.kSurN', { k: compte.k, n: compte.n })}</span></p>
              <p className="pg-phrase" data-pg-phrase="">{fini ? tr('atvp.reconnuePartout') : suite.fini ? (() => { const nG = suite.suite.filter((x) => x.action === 'geste').length; return nG > 1 ? tr('pg.ph.finGestes', { n: nG }) : nG ? tr('pg.ph.finGeste') : tr('pg.ph.finRobot'); })() : tr('pg.ph.suivi')}</p>
            </div>
            {!(ordinateur && photo) ? <BandeArticle photo={photo} titre={titreArticle} numero={numero || fiche.numero}/> : null}
            <AnneauPublication frises={choisis.map((s) => friseSite(s, { etat: etats[s], tache: tacheDe(s), ebay, enLigne: etats[s].etat === 'enligne' }))} fini={fini}/>
            {fini ? <div className="atv-carte atv-ligne pg-partout" data-atvp-reconnue=""><span className="atv-ligne-ic"><Glyphe nom="check" taille={14}/></span><span className="atv-ligne-txt"><b>{tr('atvp.reconnuePartout')}</b><small>{tr('atvp.reconnueSous', { n: fiche.numero })}</small></span></div> : null}
            {dit ? <p className="atv-dit atvp-dit-haut" role="status" data-atvp-dit="">{dit}</p> : null}
            {/* (27 déc., publications) Où retrouver ce qui attend : la liste, d'un toucher. */}
            {Object.values(etats).some((e) => e && e.etat === 'file') ? <VoirPublications avant={onFermer}/> : null}
            {listeSuivi}
            {ordinateur ? <div className="atvp-pied-ordi pg-pied-ordi">{finBouton}</div> : null}
          </div>
        </div>
      </div>
      {!ordinateur ? <div className="atv-pied">{finBouton}</div> : null}
      {feuille}{feuilleE}
    </div>);
}

// LA FEUILLE « CHOISIR » : le champ qui manque (sur la fiche) ou la question d'un site (SES choix parmi la liste du site).
function FeuilleChoisir({ choisir, fiche, M, catE = null, cheminV = '', onArbre = null, onFermer, onRepondre }) {
  const [propE, setPropE] = React.useState(null);   // (1er janv. 2027) la proposition de VRM, cochée « à vérifier » : SON toucher la confirme
  const { site, champ } = choisir;
  const [texte, setTexte] = React.useState(() => String((fiche && fiche[champ]) || ''));
  const [cherche, setCherche] = React.useState('');
  const q = Array.isArray(choisir.questions) ? choisir.questions.find((x) => x && x.champ === champ) || choisir.questions[0] : null;
  let corps;
  const bouton = (cle, libelle, faire, attrs = {}) => <button key={cle} type="button" className="atv-ligne atv-ligne-bouton" onClick={faire} {...attrs}><span className="atv-ligne-txt"><b>{libelle}</b></span><Glyphe nom="chevron" taille={14}/></button>;
  // (14 déc., publier-article) Ce que SA fiche dit déjà (matière, couleur, taille) passe EN TÊTE de la liste du site : une proposition
  // d'ordre, c'est SON toucher qui choisit (rien n'est posé seul).
  const indice = (k) => { const f = fiche || {}; const m = { material: Array.isArray(f.matieres) ? f.matieres[0] : '', matiere: Array.isArray(f.matieres) ? f.matieres[0] : '', color: Array.isArray(f.couleurs) ? f.couleurs[0] : '', couleur: Array.isArray(f.couleurs) ? f.couleurs[0] : '', size: f.taille, taille: f.taille, pointure: f.taille }[k]; return String(m || '').trim().toLowerCase(); };
  const enTete = (l, k, lib) => { const h = indice(k); if (!h) return l; const oui = l.filter((x) => String(lib(x)).toLowerCase().includes(h)); return oui.length ? [...oui, ...l.filter((x) => !oui.includes(x))] : l; };
  const filtre = (l) => { const c = cherche.trim().toLowerCase(); return c ? l.filter((x) => String(x[1]).toLowerCase().includes(c)) : enTete(l, q && q.champ, (x) => x[1]); };
  if (site === 'ebay') {
    corps = <><ChoixCategorieEbay M={M} catalogId={(fiche && fiche.catalogId) || ''} chemin={cheminV} titre={(fiche && (fiche.titre || [fiche.marque, fiche.modele].filter(Boolean).join(' '))) || ''} valeur={catE || propE}
      onChoisir={(c) => { if (c.aVerifier) setPropE(c); else onRepondre('ebay', 'categorie', c, 'ebay'); }}/>
      {onArbre ? <button type="button" className="atvp-geste is-discret" onClick={onArbre} data-atvp-arbre-ebay="">{tr('cve.toutArbre')}</button> : null}</>;
  } else if (q && Array.isArray(q.options) && q.options.length) {                  // une question de Vinted : [[id, libellé]]
    corps = <>
      <input className="atvp-cherche" value={cherche} onChange={(e) => setCherche(e.target.value)} placeholder={tr('atvp.chercher')} aria-label={tr('atvp.chercher')}/>
      <div className="atv-liste atv-liste-defile" data-atvp-choix={q.champ}>{filtre(q.options).slice(0, 80).map((o) => bouton(o[0], o[1], () => onRepondre(site, q.champ, o[0], 'reponse'), { 'data-atvp-option': o[0] }))}</div>
    </>;
  } else if (q && Array.isArray(q.choix) && q.choix.length) {                      // une question de Leboncoin / Vestiaire : des libellés
    const k = q.site ? q.site + '|' + q.champ : q.champ;
    // Une catégorie de la table de VRM (« chaussures/baskets/homme ») se lit « Chaussures › Baskets › Homme ».
    const lisible = (c) => (/^[a-z-]+(\/[a-z-]*)+$/.test(c) ? c.split('/').filter(Boolean).map((x) => x.charAt(0).toUpperCase() + x.slice(1).replace(/-/g, ' ')).join(' › ') : c);
    corps = <div className="atv-liste atv-liste-defile" data-atvp-choix={q.champ}>{enTete(q.choix, q.champ, (c) => c).slice(0, 120).map((c) => bouton(c, lisible(c), () => onRepondre(site, k, c, 'reponse'), { 'data-atvp-option': c }))}</div>;
  } else if (champ === 'colis') {
    corps = <div className="atv-liste" data-atvp-choix="colis">{Object.keys(COLIS_DEPOT).map((c) => bouton(c, tr('atvp.colis.' + c), () => onRepondre(site, 'colis', c, 'fiche'), { 'data-atvp-option': c }))}</div>;
  } else if (champ === 'etat') {
    corps = <div className="atv-liste" data-atvp-choix="etat">{ETATS_DEPOT.map((e, i) => bouton(e, tr('depot.etat.' + i), () => onRepondre(site, 'etat', e, 'fiche'), { 'data-atvp-option': e }))}</div>;
  } else if (champ === 'couleurs') {
    corps = <div className="atv-liste atv-liste-defile" data-atvp-choix="couleurs">{COULEURS.map((c) => bouton(c, c, () => onRepondre(site, 'couleurs', c, 'fiche'), { 'data-atvp-option': c }))}</div>;
  } else if (CHAMPS_TEXTE.includes(champ)) {
    corps = <form className="atvp-texte" onSubmit={(e) => { e.preventDefault(); if (texte.trim()) onRepondre(site, champ, texte.trim(), 'fiche'); }}>
      {champ === 'description' ? <textarea value={texte} onChange={(e) => setTexte(e.target.value)} rows={4} aria-label={nomChamp(champ)} data-atvp-saisie={champ}/> : <input value={texte} onChange={(e) => setTexte(e.target.value)} aria-label={nomChamp(champ)} placeholder={champ === 'categorie' ? tr('atvp.categorieEx') : ''} data-atvp-saisie={champ}/>}
      <button type="submit" className="atvp-geste" disabled={!texte.trim()} data-atvp-valider={champ}>{tr('atvp.valider')}</button>
    </form>;
  } else corps = <p className="atv-note">{tr('atvp.surLeSite', { site: NOMS[site] })}</p>;
  return (
    <div className="atv-feuille-couche" data-atvp-feuille={site + ':' + champ}>
      <FermeAuRetourUi fermer={onFermer}/>
      <div className="atv-voile" onClick={onFermer} aria-hidden="true"/>
      <div className="atv-feuille" role="dialog" aria-modal="true" aria-label={tr('atvp.choisirTitre', { champ: nomChamp(champ) })}>
        <span className="atv-poignee" aria-hidden="true"/>
        <div className="atv-feuille-tete"><h3>{tr('atvp.choisirTitre', { champ: nomChamp(champ) })}</h3><button type="button" className="atv-rond atv-rond-petit" onClick={onFermer} aria-label={tr('atv.fermer')}><Glyphe nom="close" taille={14}/></button></div>
        <p className="atv-sous">{NOMS[site]}{q && q.texte ? ' · « ' + q.texte + ' »' : ''}</p>
        {corps}
      </div>
    </div>);
}
