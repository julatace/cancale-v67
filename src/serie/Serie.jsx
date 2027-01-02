// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « PUBLIER EN SÉRIE » (21 déc. 2026, publier-serie — Tout VRM)
//  Julien, après la vidéo d'Optisell : « je vais pouvoir faire ça sur VRM », « tu fais exactement ce qu'il fait, modification des
//  photos, modification du fond… et ça doit être gratuit ». Il choisit beaucoup de photos ; UNE photo = UN article, sauf celles
//  qu'il range « même article que la précédente » (un toucher, ou glisser sur la précédente). Chaque photo est traitée ICI
//  (src/serie/traitement.js : lumière, netteté, 3:4, et « Fond propre » s'il l'allume), chaque article analysé (l'IA du navigateur
//  sur un Chrome d'ordinateur, sinon les règles — src/serie/analyse.js), puis la grille : analysé · à vérifier · prêt. Chaque
//  article se relit avec les mêmes champs que « Nouvel article » (src/enAttente/FicheGuidee.jsx). « Tout publier » : les PRÊTS
//  seulement — un N° réservé pour chacun, puis la file de publication (maintenant si l'extension est connectée, sinon « plus
//  tard »), dans les plafonds de l'extension. Les ORIGINAUX sont gardés dans le dossier de chaque article.
//  Refusé : une vue « pliée » ou « portée » générée ; tout serveur, toute clé, toute IA payante.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { observerTaille } from '../tailleObservee.js';
import { lazySur } from '../chargementSur.js';
import { Feuille, Bouton, Glyphe, Interrupteur, Pourquoi } from '../natif/index.js';
import { IaClair } from '../ia/IaClair.jsx';   // (27 déc.) ce que l'IA fait, dit partout pareil
import { titreVinted, descriptionVinted, texteAPublier, motsDeLigne, motsCles, ligneMotsCles } from '../publier/annonceVinted.js';
import SuggestionChrome from '../publier/SuggestionChrome.jsx';
import { CLE_SUGGESTION_CHROME, noterIA } from '../publier/suggestionChrome.js';
import { tr, localeCourante } from '../i18n/index.js';
import { iaHorsOffre, BoutonIaHorsOffre } from '../abonnement/IaHorsOffre.jsx';   // (23 déc.) l'IA hors offre : visible, éteinte, la raison
import { articlesDepuisPhotos, basculerLien, lierAPrecedente, etatArticle, compter, reglageSerie, manqueArticle, suivreGrille } from './serie.js';
import { useCategoriesVinted } from '../publier/categoriesVinted.js';   // (1er janv.) la grille de tailles : un livre n'en a pas
import { traiterPhoto, vignette, lireFichier } from './traitement.js';
import { FondPropre, lireReglageSerie } from './FondPropre.jsx';
import { analyserArticle, moteurAnalyse } from './analyse.js';
import { ChampsDetails, ChampsPrix, Proposition } from '../enAttente/FicheGuidee.jsx';
import { filigraneIci } from '../abonnement/filigraneOffre.js';
import { mouvementReduit } from '../natif/outils.js';
import { VoirPublications } from '../enAttente/publicationsEntree.jsx';   // (27 déc.) « Voir la liste »
import { ProgrammerVue, FileProgrammee } from './Programmer.jsx';   // (22 déc., publication-programmee)
import { progDemande, tachesProgrammees } from './programme.js';
import { cleNum } from '../ebay/skuLot.js';   // (22 déc., train ext 11) l'identité d'un N° (§5 : « 007 » = « 7 », B007 = B7)
import '../enAttente/fiche-guidee.css';
import './serie.css';
// (23 déc., photos-en-vrac) « Photos en vrac » : l'analyse qui range les photos par article, sa validation, le brouillon de l'appareil.
import Vrac from './vrac/Vrac.jsx';
import { reprendre as reprendreBrouillon, garderEtat as garderBrouillon, garderPhoto as garderPhotoBrouillon, effacerBrouillon, lireEtat as lireBrouillon } from './vrac/brouillon.js';
// (24 déc., publier-masse) « Publier en masse » : la frise des 4 étapes, la garde dans VRM, En ligne / Brouillon / Plus tard, « Publier à
// ces prix ? », la galerie des fonds, « Mes modèles d'annonce » ; le journal (identité d'article, jamais deux fois) : src/masse/journal.js.
import { Frise, Garde, Destination, ChoixSites, PrixAConfirmer, GalerieFonds } from '../masse/Masse.jsx';
import { nouvelId, statutMasse, statutEbay, bilanMasse, envoyables, accorderPrix, suivreFile, serieFinie, destinationDe, sitesDe, ouEstGarde, tacheDe } from '../masse/journal.js';
import { siteFermeIci, sourcesFermeesIci } from '../abonnement/plateformeOffre.js';
import { ORDRE_FONDS } from './serie.js';
import { apercuFond } from './traitement.js';
import { ChoixEtatIA, RepereDefaut, useEtatIA } from '../publier/ChoixEtatIA.jsx';   // (27 déc.) l'état de l'article : c'est lui qui décide
import { etatIAPour, etatApresChoix } from '../publier/etatChoisi.js';
import { CarteDefauts } from '../publier/AnnonceAutonome.jsx';
import '../enAttente/remplissage.css';   // « Refaire » sur un champ
import '../masse/masse-refonte.css';   // (27 déc.) le langage des pages Achats et Messages
import { deciderDefaut, defautsEnAttente } from '../publier/defauts.js';
// (1er janv. 2027, v25-publier) Les règles par article (exceptions sur des articles cochés) et le filigrane, tenu à chaque envoi.
import FeuilleRegles, { Puces } from './ReglesArticles.jsx';
import FiligraneSerie from './FiligraneSerie.jsx';
import { exceptionsDe, poserRegles, commeLesAutres } from './regles.js';
import { marqueVoulueIci, offrePasSue, visibleDuCompte, refusVisibleIci, garantirMarque, dejaDansVrm, autreArticle } from '../filigraneGarde.js';
import { phraseFiligrane, phraseRefusFile } from '../filigranePhrase.js';
const ModelesAnnonce = lazySur(() => import('../masse/ModelesAnnonce.jsx'));   // jamais React.lazy nu (audit-ouverture)

const rendre = () => new Promise((ok) => setTimeout(ok, 0));
const enCoursCat = (p) => !!(p && !p.fini);
// (24 déc., publier-masse) Un article dont le robot a une QUESTION (étiquette, défaut, catégorie : src/publier/autonomie.js) n'est
// pas « prêt » tant qu'il ne l'a pas regardé — la grille, le bilan et le bouton disent la même chose.
const etatSerie = (x) => { const e = etatArticle(x); return e === 'pret' && x && x.question && !x.envoye && !x.ficheId ? 'verifier' : e; };

// ── L'AVANT / APRÈS : la photo d'origine sous la photo traitée, un curseur entre les deux ──
function AvantApres({ avant, apres, fond }) {
  const [x, setX] = React.useState(50);
  if (!apres) return null;
  return (
    <div className="se-avap" data-se-avap={fond || 'lumiere'} style={{ '--se-x': x + '%' }}>
      <img className="se-avap-img" src={avant} alt="" draggable="false"/>
      <img className="se-avap-img is-apres" src={apres} alt="" draggable="false"/>
      <span className="se-avap-trait" aria-hidden="true"><span className="se-avap-poignee"/></span>
      <span className="se-avap-mot is-avant" aria-hidden="true">{tr('se.avant')}</span>
      <span className="se-avap-mot is-apres" aria-hidden="true">{tr('se.apres')}</span>
      <input type="range" min="0" max="100" value={x} onChange={(e) => setX(Number(e.target.value))} className="se-avap-curseur" aria-label={tr('se.avapCurseur')} data-se-avap-curseur=""/>
    </div>
  );
}


export default function Serie({ M: M0 = null, ouverte = true, fichiers = null, onFermer }) {
  const [A, setA] = React.useState(() => (M0 && M0.banc ? {} : null));
  React.useEffect(() => { if (A) return undefined; let vivant = true; import('../App.jsx').then((m) => { if (vivant) setA(m); }, () => { if (vivant) setA({}); }); return () => { vivant = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const M = React.useMemo(() => ({ ...(A || {}), ...(M0 || {}) }), [A, M0]);
  const offre = filigraneIci();
  // (27 déc., Julien : « choisir AVANT si l'IA doit être critique sur l'état ») le choix de CE lot, sinon le défaut rangé ; un
  // article relu peut avoir le sien (`a.etatIA`). Lu à l'analyse de CHAQUE article ; changé après, l'état suit sans nouvel appel.
  const etatDefaut = useEtatIA(M);
  const [etatLot, setEtatLot] = React.useState(null);
  const refEtatIA = React.useRef(null); refEtatIA.current = { lot: etatLot, defaut: etatDefaut.valeur };
  const etatIADe = (x) => etatIAPour(x && x.etatIA, refEtatIA.current.lot, refEtatIA.current.defaut);
  const [vue, setVue] = React.useState('photos');          // 'photos' · 'grille' · 'article'
  const [photos, setPhotos] = React.useState([]);          // { cle, src, vig, etat, img, vigImg, lumiere, fond, avert }
  const [liens, setLiens] = React.useState([]);
  const [reglage, setReglage] = React.useState(lireReglageSerie);   // SON dernier choix (cet appareil), éteint par défaut
  const [articles, setArticles] = React.useState([]);
  const [ici, setIci] = React.useState(-1);                // l'article relu
  const [suite, setSuite] = React.useState(false);         // (1er janv.) « Vérifier N articles » : valider ouvre le suivant à vérifier
  const [lecture, setLecture] = React.useState(0);         // photos en lecture (fichiers choisis)
  const [prog, setProg] = React.useState(null);            // { fait, total }
  const [ditIA, setDitIA] = React.useState('');             // (22 déc.) « L'IA marche sur Chrome pour ordinateur. », une fois
  const [dit, setDit] = React.useState('');
  const [envoi, setEnvoi] = React.useState(false);
  const [comptes, setComptes] = React.useState(undefined);
  const [compte, setCompte] = React.useState('');
  const [glisse, setGlisse] = React.useState(-1);
  // (22 déc., publication-programmee) SON plan (aperçu = ce qui sera écrit), la programmation qu'il vient de poser, la file relue.
  const [plan, setPlan] = React.useState(null);
  const [progId, setProgId] = React.useState('');
  const [fileT, setFileT] = React.useState(undefined);      // undefined : en cours · null : pas su · { [cle]: tâche }
  const [occupe, setOccupe] = React.useState('');
  const [horloge, setHorloge] = React.useState(() => Date.now());
  // (23 déc., photos-en-vrac) `vrac` : { fichiers } (un import) ou { reprise } (le brouillon) ; `brouillon` : undefined lu pas encore,
  // null aucun, { n, phase } ; `piedVrac` : le pied que l'analyse pose ; `refVrac` : la série vient du vrac (le brouillon la suit).
  const [vrac, setVrac] = React.useState(null);
  const [brouillon, setBrouillon] = React.useState(undefined);
  const [piedVrac, setPiedVrac] = React.useState(null);
  const [choixNouvelles, setChoixNouvelles] = React.useState(null);
  const refVrac = React.useRef(false);
  // (24 déc., publier-masse) `tous` : En ligne / Brouillon / Plus tard pour tous ; `garde` : où c'est gardé (dit sans arrondir) ;
  // `feuillePrix` : la feuille « Publier à ces prix ? » ; `modeles` : l'écran « Mes modèles d'annonce » ; `fondTous` : le fond choisi pour tous.
  const [tous, setTous] = React.useState('ligne');
  // (24 déc., Julien : « côté eBay ») les SITES pour tous : Vinted, eBay ou les deux — seulement ceux que l'offre lue ouvre.
  const sitesOuverts = ['vinted', 'ebay'].filter((x) => !siteFermeIci(x));
  const deuxOuverts = sitesOuverts.length === 2 && !sourcesFermeesIci();
  const [sitesTous, setSitesTous] = React.useState(() => (siteFermeIci('vinted') && !siteFermeIci('ebay') ? ['ebay'] : ['vinted']));
  const sitesGardes = (l) => { const o = (Array.isArray(l) ? l : []).filter((x) => sitesOuverts.includes(x)); return o.length ? o : null; };
  const [garde, setGarde] = React.useState({ ou: 'rien', ecriture: '' });   // (27 déc., audit) « gardé » n'est dit qu'après une écriture réussie
  const [feuillePrix, setFeuillePrix] = React.useState(null);
  const [modeles, setModeles] = React.useState(false);
  const [fondOuvert, setFondOuvert] = React.useState(false);
  const [retraite, setRetraite] = React.useState(null);   // { fait, total } pendant un changement de fond
  const refJournal = React.useRef({ id: '', creeAt: 0 });
  const refRefs = React.useRef({});         // { [clé photo]: 'stockage:studio/…' } — les photos déjà dans VRM (seau `studio`)
  const [nuage, setNuage] = React.useState(undefined);   // le journal lu dans VRM quand cet appareil n'a rien (autre appareil)
  const refPhotos = React.useRef([]); refPhotos.current = photos;
  const refArts = React.useRef([]); refArts.current = articles;
  const refStop = React.useRef(false);
  React.useEffect(() => () => { refStop.current = true; for (const p of refPhotos.current) if (/^blob:/.test(p.vig || '')) { try { URL.revokeObjectURL(p.vig); } catch (_) {} } }, []);
  // Une autre vue repart de SON haut (la grille montre sa progression, l'article sa photo) ; revenir d'un article
  // remet CET article sous les yeux dans la grille.
  const refHaut = React.useRef(null); const refVue = React.useRef(vue);
  // (22 déc.) La hauteur RÉELLE de la barre du bas ⇒ --se-pied (la marge sous la grille) ; suivie quand la barre change.
  React.useEffect(() => {
    const f = refHaut.current && refHaut.current.closest('.n-feuille'); const p = f && f.querySelector('.n-feuille-pied');
    if (!f || !p || typeof ResizeObserver === 'undefined') return undefined;
    const poser = () => f.style.setProperty('--se-pied', Math.ceil(p.getBoundingClientRect().height) + 'px');
    poser(); return observerTaille([p], poser);
  }, [vue, ouverte]);
  React.useEffect(() => {
    const avant = refVue.current; refVue.current = vue; if (avant === vue || !refHaut.current) return;
    let el = refHaut.current.parentElement;
    while (el && !(el.scrollHeight > el.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowY))) el = el.parentElement;
    const tuile = vue === 'grille' && avant === 'article' ? document.querySelector(`[data-se-art="${ici}"]`) : null;
    if (tuile) tuile.scrollIntoView({ block: 'center' }); else if (el) el.scrollTop = 0;
  }, [vue]); // eslint-disable-line react-hooks/exhaustive-deps
  // L'article SUIVANT (même vue) repart aussi de son haut.
  React.useEffect(() => { if (vue !== 'article' || !suite || !refHaut.current) return; const el = refHaut.current.closest('.n-feuille-corps'); if (el) el.scrollTop = 0; }, [ici]); // eslint-disable-line react-hooks/exhaustive-deps
  const changerPhoto = (i, patch) => { refPhotos.current = refPhotos.current.map((p, k) => (k === i ? { ...p, ...patch } : p)); setPhotos((l) => l.map((p, k) => (k === i ? { ...p, ...patch } : p))); };
  const changerArt = (i, f) => setArticles((l) => { const n = l.map((a, k) => (k === i ? (typeof f === 'function' ? f(a) : { ...a, ...f }) : a)); refArts.current = n; return n; });

  // SES comptes Vinted (le compte de la série : le premier, au choix).
  React.useEffect(() => {
    if (!A) return undefined; let vivant = true;
    (async () => { let l = null; try { if (typeof M.comptesSerie === 'function') l = await M.comptesSerie(); else { const { lireComptesVintedEA } = await import('../enAttente/sites.js'); const x = await lireComptesVintedEA(M); l = Array.isArray(x) ? x.map((c) => ({ uid: String(c.uid), login: c.nom || '' })) : null; } } catch (_) { l = null; }
      if (!vivant) return; setComptes(l); if (l && l.length) setCompte((c) => c || l[0].uid); })();
    return () => { vivant = false; };
  }, [A]); // eslint-disable-line react-hooks/exhaustive-deps

  // (22 déc.) LA FILE PROGRAMMÉE, relue : à l'ouverture, sur sa vue (toutes les 30 s), au retour sur l'onglet, au signal de l'extension.
  const relireFile = React.useCallback(async () => { try { const { lireFileAussi } = await import('../enAttente/fileAussiApp.js'); const t = await lireFileAussi(M); setFileT(t); } catch (_) { setFileT(null); } setHorloge(Date.now()); }, [M]);
  React.useEffect(() => {
    if (!A || (vue !== 'photos' && vue !== 'file' && vue !== 'grille')) return undefined;   // (24 déc.) la grille suit la file (publié = prouvé)
    relireFile();
    const v = () => { if (document.visibilityState === 'visible') relireFile(); };
    const e = (ev) => { const x = ev && ev.detail; if (x && x.quoi === 'aussifile') relireFile(); };
    const t = vue === 'file' || vue === 'grille' ? setInterval(relireFile, 30000) : null;
    document.addEventListener('visibilitychange', v); window.addEventListener('vrm:ext', e);
    return () => { if (t) clearInterval(t); document.removeEventListener('visibilitychange', v); window.removeEventListener('vrm:ext', e); };
  }, [A, vue, relireFile]);
  // (24 déc., publier-masse) La file relue ⇒ chaque article garde ce qu'elle PROUVE (en ligne : l'identifiant rendu par Vinted).
  React.useEffect(() => {
    if (!fileT || !refArts.current.length) return;
    const n = suivreFile(refArts.current, fileT, cleNum);
    if (n.some((x, k) => x !== refArts.current[k] && JSON.stringify([x.itemId, x.brouillonId, x.suivi]) !== JSON.stringify([refArts.current[k].itemId, refArts.current[k].brouillonId, refArts.current[k].suivi]))) { refArts.current = n; setArticles(n); }
  }, [fileT]); // eslint-disable-line react-hooks/exhaustive-deps
  // (24 déc., publier-masse) LE FOND (détourage local, gratuit) pour un article ou pour tous : ses photos retraitées une à une (la main
  // rendue entre deux), l'ORIGINAL toujours gardé ; un détourage pas net garde la photo d'origine et le dit (`avert`).
  const changerFond = async (cible, fond) => {
    // (1er janv. 2027) `cible` : 'tous' (le réglage général : les articles qui ont LEUR fond le gardent), un article, ou une liste d'articles
    // dont le fond vient d'être posé (`fond` null : chacun le sien, sinon le général).
    const generalAvant = reglage.fondPropre ? reglage.fond : 'origine';
    const reglagePour = (f) => ({ ...reglage, fondPropre: f !== 'origine', fond: f !== 'origine' ? f : reglage.fond });
    const r0 = reglagePour(fond == null ? generalAvant : fond);
    if (cible === 'tous') { setReglage(reglageSerie(r0)); try { localStorage.setItem('vrm_serie_reglage', JSON.stringify(reglageSerie(r0))); } catch (_) {} }
    const ids = cible === 'tous' ? refArts.current.map((x, k) => k).filter((k) => !refArts.current[k].ficheId && !(refArts.current[k].fond && refArts.current[k].fond !== generalAvant)) : Array.isArray(cible) ? cible : [cible];
    const reglageDe = {}; for (const k of ids) { const f = cible === 'tous' ? fond : fond == null ? refArts.current[k].fond || generalAvant : fond; for (const ip of refArts.current[k].photos) reglageDe[ip] = reglagePour(f); }
    const ips = ids.flatMap((k) => refArts.current[k].photos);
    let fait = 0; setRetraite({ fait, total: ips.length });
    if (fond != null) for (const k of ids) changerArt(k, { fond: cible === 'tous' || fond === generalAvant ? '' : fond, maj: Date.now() });
    for (const ip of ips) {
      let p = refPhotos.current[ip]; if (!p) continue;
      if (!p.src && p.fichier) { const src = await lireFichier(p.fichier); if (src) { changerPhoto(ip, { src }); p = { ...p, src }; } }
      changerPhoto(ip, { etat: 'traitement' });
      let r = null; try { r = p.src ? await traiterPhoto(p.src, reglageSerie(reglageDe[ip] || r0)) : null; } catch (_) { r = null; }
      if (r && r.ok) { const vigImg = await vignette(r.img); changerPhoto(ip, { etat: 'fait', img: r.img, vigImg, fond: r.fond, avert: r.avertissement || '' }); } else changerPhoto(ip, { etat: 'fait' });
      fait++; setRetraite({ fait, total: ips.length }); await rendre();
    }
    setRetraite(null);
  };
  // (1er janv. 2027, v25-publier) SES RÈGLES PAR ARTICLE : les articles cochés, la feuille, le réglage général vu par chaque article.
  const [coches, setCoches] = React.useState([]);          // identités d'articles (jamais une place)
  const [regles, setRegles] = React.useState(null);        // les identités dont la feuille est ouverte
  const [, setTicF] = React.useState(0);                   // le réglage du filigrane vient de changer
  const generalDe = (x) => ({ reco: marqueVoulueIci(M), visible: visibleDuCompte(M, (x && x.compte) || compte).general, fond: reglage.fondPropre ? reglage.fond : 'origine', destination: tous, compte, sites: sitesTous });
  const reglable = (x) => !x.phase && !x.envoye && !x.ficheId && !x.erreur;
  const visibleFerme = typeof M.extConnait === 'function' && M.extConnait('filigranearticle') && M.extSait && M.extSait('filigranearticle') === 'ok' ? '' : tr('sr.visibleBientot');
  const poserSur = (ids, f) => {
    const refaire = [];
    ids.forEach((id) => { const i = refArts.current.findIndex((x) => x.id === id); if (i < 0 || !reglable(refArts.current[i])) return; const av = refArts.current[i]; const ap = f(av); changerArt(i, { ...ap, suivi: null }); if ((av.fond || '') !== (ap.fond || '')) refaire.push(i); });
    if (refaire.length) changerFond(refaire, null);
  };
  const fondsGalerie = React.useMemo(() => ORDRE_FONDS.map((k) => ({ cle: k, apercu: apercuFond(k, 0.04) })), []);
  const geste = async (quoi, cles) => {
    if (occupe) return; setOccupe(quoi); setDit('');
    try {
      const m = await import('../enAttente/fileAussiApp.js');
      const r = quoi === 'annuler' ? await m.annulerFileAussi(M, cles) : await m.reprogrammerFileAussi(M, quoi, cles);
      if (!r || !r.ok) setDit(tr(r && r.raison === 'trop-tard' ? 'se.prog.tropTard' : 'se.prog.geste.rate'));
      else setDit(tr('se.prog.geste.' + quoi, { n: cles.length }));
    } finally { setOccupe(''); relireFile(); }
  };

  // ── 1. LES PHOTOS CHOISIES (la pellicule, le disque) : lues ici, une à une ──
  const ajouter = async (liste) => {
    const fs = [...(liste || [])].filter((f) => f && /^image\//.test(String(f.type || 'image/')));
    if (!fs.length) return;
    setLecture((n) => n + fs.length);
    for (const f of fs) {
      const src = await lireFichier(f);
      setLecture((n) => Math.max(0, n - 1));
      if (!src) { setDit(tr('se.illisible')); continue; }
      const vig = await vignette(src);
      setPhotos((l) => [...l, { cle: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), src, vig, etat: 'attente', fichier: f }]);
      await rendre();
    }
  };
  // (23 déc., photos-en-vrac) Des photos choisies au « + » partent DROIT dans l'analyse (aucune photo entière lue avant) ; une série
  // en cours sur cet appareil est proposée d'abord (un toucher : la reprendre, ou commencer avec les nouvelles).
  React.useEffect(() => {
    let vivant = true;
    (async () => {
      let e = null; try { e = await lireBrouillon(); } catch (_) { e = null; }
      // (28 déc.) « Tout publier », puis l'écran fermé : la file finit SANS lui. Tout est en ligne (prouvé par la file) ⇒ le brouillon
      // s'efface ici, jamais « Reprendre ma série » sur une série finie. File pas lue ⇒ rien n'est effacé.
      if (e && e.phase === 'serie' && Array.isArray(e.articles) && e.articles.length && e.articles.every((x) => x && x.ficheId)) {
        try {
          const { lireFileAussi } = await import('../enAttente/fileAussiApp.js'); const jobs = await lireFileAussi(M);
          if (jobs && serieFinie(suivreFile(e.articles, jobs, cleNum), sitesGardes(e.sitesTous) || sitesTous)) {
            await effacerBrouillon(); e = null; const G = await import('../masse/garde.js'); await G.viderJournalVrm(M);
          }
        } catch (_) {}
      }
      if (!vivant) return;
      const b = e && Array.isArray(e.cles) && e.cles.length ? { n: e.cles.length, phase: e.phase } : null;
      setBrouillon(b);
      // (24 déc., publier-masse) Rien sur cet appareil : la série gardée dans VRM (un autre appareil, un navigateur vidé) est proposée.
      if (!b) { try { const G = await import('../masse/garde.js'); const j = await G.lireJournalVrm(M); if (vivant) setNuage(j && j.articles.length ? j : null); } catch (_) { if (vivant) setNuage(null); } }
      if (fichiers && fichiers.length) { if (b) setChoixNouvelles(fichiers); else { setVrac({ fichiers }); setVue('vrac'); } }
    })();
    return () => { vivant = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const commencerVrac = async (fs) => { await effacerBrouillon(); setChoixNouvelles(null); setBrouillon(null); setVrac({ fichiers: fs }); setVue('vrac'); setPiedVrac(null); };
  const reprendreSerie = async () => {
    const r = await reprendreBrouillon();
    if (!r || !r.photos.length) { setBrouillon(null); setDit(tr('se.vrac.manque', { n: brouillon ? brouillon.n : 0 })); return; }
    setChoixNouvelles(null);
    if (r.manque) setDit(tr('se.vrac.manque', { n: r.manque }));
    if (r.etat.phase === 'serie' && Array.isArray(r.etat.liens)) {
      const ph = r.photos.map((p) => ({ cle: p.cle, fichier: p.fichier, vig: p.vignette ? URL.createObjectURL(p.vignette) : '', etat: 'attente' }));
      const li = r.photos.map((p) => r.etat.liens[r.etat.cles.indexOf(p.cle)] === true); if (li.length) li[0] = false;
      refVrac.current = true; refPhotos.current = ph; setPhotos(ph); setLiens(li);
      if (r.etat.journal && r.etat.journal.id) refJournal.current = { id: r.etat.journal.id, creeAt: r.etat.journal.creeAt || 0 };
      if (['ligne', 'brouillon', 'plusTard'].includes(r.etat.tous)) setTous(r.etat.tous);
      if (sitesGardes(r.etat.sitesTous)) setSitesTous(sitesGardes(r.etat.sitesTous));   // SES sites (28 déc. : une série eBay reprise repartait sur Vinted)
      lancer(articlesDepuisPhotos(ph.length, li), Array.isArray(r.etat.articles) && r.photos.length === r.etat.cles.length ? r.etat.articles : null);
      return;
    }
    setVrac({ reprise: r }); setVue('vrac'); setPiedVrac(null);
  };
  // (24 déc., publier-masse) REPRENDRE depuis VRM : les photos relues dans le seau (leurs références), les groupes, les textes, les
  // fiches déjà créées (jamais recréées). Une photo qui ne se relit pas ⇒ son article attend (« photos sur l'autre appareil »), dit.
  const reprendreNuage = async () => {
    const j = nuage; if (!j) return;
    setDit(tr('pmasse.garde.enCours'));
    let S = null; try { S = await import('../studioStockage.js'); } catch (_) { S = null; }
    const base = { url: M.SUPABASE_URL, auth: (x) => M.sbAuth(x), owner: () => (M.AUTH && M.AUTH.user && M.AUTH.user.id) || '' };
    const cles = [], li = [], arts = [], ph = []; let manque = 0;
    for (const a0 of j.articles) {
      const photosA = [];
      for (const c of a0.photos) {
        const ref = j.photos && j.photos[c] && j.photos[c].ref;
        let url = null; if (ref && S) { try { url = await S.telecharger(base, ref); } catch (_) { url = null; } }
        if (!url) { manque++; continue; }
        let f = null; try { const bl = await (await fetch(url)).blob(); f = new File([bl], c + '.jpg', { type: bl.type || 'image/jpeg' }); } catch (_) { f = null; }
        if (!f) { manque++; continue; }
        refRefs.current[c] = ref; photosA.push(c); ph.push({ cle: c, fichier: f, vig: url, etat: 'attente' });
      }
      if (!photosA.length) continue;
      photosA.forEach((c, k) => { cles.push(c); li.push(k > 0); });
      arts.push(a0);
    }
    if (!ph.length) { setDit(tr('pmasse.garde.pourquoi.textes')); return; }
    if (manque) setDit(tr('se.vrac.manque', { n: manque })); else setDit('');
    if (li.length) li[0] = false;
    refJournal.current = { id: j.id || nouvelId(), creeAt: j.creeAt || Date.now() };
    if (['ligne', 'brouillon', 'plusTard'].includes(j.tous)) setTous(j.tous);
    if (sitesGardes(j.sitesTous)) setSitesTous(sitesGardes(j.sitesTous));
    refVrac.current = true; refPhotos.current = ph; setPhotos(ph); setLiens(li); setNuage(null);
    lancer(articlesDepuisPhotos(ph.length, li), arts);
  };
  // La validation : les groupes deviennent la série (l'ordre, la principale en tête, « même article »), puis le parcours de chaque article.
  const depuisVrac = ({ photos: ph0, liens: li }) => {
    const ph = ph0.map((p) => ({ cle: p.cle, fichier: p.fichier, vig: p.vig, etat: 'attente' }));
    refVrac.current = true; refPhotos.current = ph; setPhotos(ph); setLiens(li); setVrac(null); setPiedVrac(null);
    refJournal.current = { id: nouvelId(), creeAt: Date.now() };   // (24 déc.) la série porte une identité (le journal dans VRM)
    garderBrouillon({ phase: 'serie', cles: ph.map((p) => p.cle), liens: li, tous, journal: refJournal.current, articles: null });
    lancer(articlesDepuisPhotos(ph.length, li));
  };
  // Ses saisies (prix, titres, envois) suivent dans le brouillon ; tout envoyé ⇒ le brouillon s'efface.
  // (24 déc., publier-masse) …et le JOURNAL dans VRM (src/masse/garde.js) : identité, fiche, N°, destination, accord du prix, suivi de
  // la file. « Tout est gardé » n'est dit qu'APRÈS la réponse de l'écriture ; tout EN LIGNE (prouvé) ⇒ effacé.
  const articleGarde = (x) => ({ ...(x.etatIA ? { etatIA: x.etatIA } : {}), ...(x.defautsVus && x.defautsVus.length ? { defautsVus: x.defautsVus } : {}), ...(x.etatLu ? { etatLu: x.etatLu } : {}), id: x.id, champs: x.champs, marques: x.marques, edite: x.edite, envoye: !!x.envoye, numero: x.numero || '', ficheId: x.ficheId || '', itemId: x.itemId || '', brouillonId: x.brouillonId || '', lien: x.lien || '',
    destination: x.destination || '', sites: Array.isArray(x.sites) ? x.sites : null, ebayBrouillonId: x.ebayBrouillonId || '', ebayItemId: x.ebayItemId || '', prixPar: x.prixPar || '', prixAccord: x.prixAccord || null, prixRaison: x.prixRaison || '', suivi: x.suivi || null, fond: x.fond || '', filigrane: x.filigrane || null, compte: x.compte || '', quand: x.quand || 0, achat: x.achat || null, prixRegle: x.prixRegle || null, descPar: x.descPar || '', mode: x.mode || '', marqueAC: x.marqueAC || '', question: x.question || null, maj: x.maj || 0 });
  const journalCourant = () => ({ id: refJournal.current.id, creeAt: refJournal.current.creeAt, maj: Date.now(), compte, tous, sitesTous, groupesValides: true,
    photos: Object.fromEntries(refPhotos.current.map((p) => [p.cle, refRefs.current[p.cle] ? { ref: refRefs.current[p.cle] } : {}])),
    articles: refArts.current.map((x) => ({ ...articleGarde(x), photos: x.photos.map((ip) => refPhotos.current[ip] && refPhotos.current[ip].cle).filter(Boolean) })) });
  React.useEffect(() => {
    if (!refVrac.current || !articles.length) return undefined;
    // (27 déc., audit) Fini SITE PAR SITE : une série eBay seule restait « à reprendre » pour toujours.
    const fini = serieFinie(articles, sitesTous);
    const t = setTimeout(() => {
      if (fini) { effacerBrouillon(); import('../masse/garde.js').then((G) => G.viderJournalVrm(M)).catch(() => {}); return; }
      garderBrouillon({ phase: 'serie', cles: refPhotos.current.map((p) => p.cle), liens, tous, sitesTous, journal: { id: refJournal.current.id, creeAt: refJournal.current.creeAt }, articles: articles.map((x) => (x.phase ? (x.id ? { id: x.id } : null) : articleGarde(x))) })
        .then((r) => { if (r != null) setGarde((g) => (g.ou === 'rien' ? { ...g, ou: 'appareil' } : g)); });
    }, 400);
    const t2 = fini ? null : setTimeout(async () => {
      setGarde((g) => ({ ...g, ecriture: 'en-cours' }));
      let ok = null; try { const G = await import('../masse/garde.js'); ok = await G.ecrireJournalVrm(M, journalCourant()); } catch (_) { ok = null; }
      const sansFiche = refArts.current.filter((x) => !x.ficheId).length;
      const photosVrm = refPhotos.current.filter((p) => refRefs.current[p.cle]).length;
      setGarde({ ou: ouEstGarde({ local: true, nuage: ok === true, photosVrm, photosTotal: refPhotos.current.length, articlesSansFiche: sansFiche }), ecriture: '' });
    }, 1500);
    return () => { clearTimeout(t); if (t2) clearTimeout(t2); };
  }, [articles, tous, sitesTous]); // eslint-disable-line react-hooks/exhaustive-deps
  // (24 déc., publier-masse) LES PHOTOS DANS VRM, en tâche de fond : compressées (≤ 1600 px) puis rangées dans le seau privé `studio`
  // — SEULEMENT si l'extension de ce navigateur sait les relire (src/masse/garde.js `photosDansVrmPermis`) ; sinon elles restent ici
  // et la garde le dit (« Annonces gardées dans VRM », jamais « tout »). Une à la fois ; une refusée reste ici, rien n'est perdu.
  const refEnvoiPhotos = React.useRef(false);
  React.useEffect(() => {
    if (!refVrac.current || !articles.length || refEnvoiPhotos.current) return undefined;
    refEnvoiPhotos.current = true; let vivant = true;
    (async () => {
      let G = null; try { G = await import('../masse/garde.js'); if (!(await G.photosDansVrmPermis(M))) return; } catch (_) { return; }
      for (let k = 0; k < refPhotos.current.length && vivant && !refStop.current; k++) {
        const p = refPhotos.current[k]; if (!p || refRefs.current[p.cle]) continue;
        let src = p.src; if (!src && p.fichier) { try { src = await lireFichier(p.fichier); } catch (_) { src = null; } }
        if (!src) continue;
        const ref = await G.photoVersVrm(M, p.cle.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || 'p' + k, src);
        if (ref) refRefs.current[p.cle] = ref;
        await rendre();
      }
      if (vivant) setArticles((l) => l.slice());   // le journal (et la garde) se réécrivent avec les références
    })();
    return () => { vivant = false; };
  }, [articles.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const retirer = (i) => { setPhotos((l) => l.filter((_, k) => k !== i)); setLiens((l) => { const n = l.slice(); n.splice(i, 1); if (n.length) n[0] = false; return n; }); };
  const groupes = articlesDepuisPhotos(photos.length, liens);

  // ── 2. LE TRAITEMENT + L'ANALYSE (une photo à la fois, la main rendue entre deux : 100 photos sans geler l'écran) ──
  // (23 déc., photos-en-vrac) `gs` : les articles décidés (le vrac validé, ou le brouillon repris) ; `reprise` : SES saisies gardées
  // (un article envoyé n'est ni retraité ni renvoyé ; un article déjà rempli n'est pas réanalysé).
  const lancer = async (gs = null, reprise = null) => {
    refStop.current = false;
    const groupesL = Array.isArray(gs) ? gs : groupes;
    // (27 déc., audit) « Une photo = un article » : gardé sur l'appareil comme le tri en vrac (avant : « Tout est gardé » s'affichait, rien ne l'était).
    if (!refVrac.current) {
      const ph0 = refPhotos.current; const li0 = liens.slice(); refJournal.current = { id: nouvelId(), creeAt: Date.now() }; setGarde({ ou: 'rien', ecriture: 'en-cours' });
      (async () => { let bon = ph0.length > 0;
        for (const p of ph0) { let f = p.fichier; if (!f && p.src) { try { f = await (await fetch(p.src)).blob(); } catch (_) { f = null; } } if (!f || !(await garderPhotoBrouillon(p.cle, { fichier: f, nom: f.name || '' }))) bon = false; }
        if (bon) bon = (await garderBrouillon({ phase: 'serie', cles: ph0.map((p) => p.cle), liens: li0, tous, journal: refJournal.current, articles: null })) != null;
        if (bon) { refVrac.current = true; setGarde({ ou: 'appareil', ecriture: '' }); setArticles((l) => l.slice()); } else setGarde({ ou: 'rien', ecriture: '' });
      })();
    }
    // (24 déc., publier-masse) chaque article porte SON identité (gardée à la reprise) : c'est elle qui le désigne, jamais son titre.
    const arts = groupesL.map((g, i) => ({ cle: 'a' + i, id: (reprise && reprise[i] && reprise[i].id) || nouvelId(Date.now() + i), photos: g.photos, phase: 'attente', champs: {}, marques: {}, mode: '', edite: {} }));
    setArticles(arts); refArts.current = arts; setVue('grille'); setDit('');
    const total = arts.reduce((n, x) => n + x.photos.length, 0); let fait = 0; setProg({ fait, total });
    // (22 déc., revue) LA porte unique : Chrome PRÊT, sinon l'IA en ligne de SON abonnement (téléphone compris), sinon les règles.
    const mo = await moteurAnalyse(null);
    const mode = mo.api ? 'ia' : 'regles';
    try { const MI = await import('../publier/moteurIA.js'); const memo = M.load ? M.load(CLE_SUGGESTION_CHROME, null) : null;
      if (!iaHorsOffre() && MI.phraseSansIA({ moteur: mo.moteur, abonne: mo.abonne, memo, mobile: await import('../atelier/iaFiche.js').then((F) => F.appareilMobile()).catch(() => true) }) === 'dire') { setDitIA(tr('na.ia.absente')); if (M.save) M.save(CLE_SUGGESTION_CHROME, MI.noterPhraseDite(memo)); } } catch (_) {}
    if (mode === 'ia') { try { if (M.save && M.load) M.save(CLE_SUGGESTION_CHROME, noterIA(M.load(CLE_SUGGESTION_CHROME, null))); } catch (_) {} }
    // (22 déc., annonce-complete) Sans IA : les règles remplissent ; « L’IA marche sur Chrome pour ordinateur » est sous « Pourquoi ? » de l'article.
    let fiches = []; try { fiches = Object.values((M.load && M.load('vrm_fiches_neuves', {})) || {}); } catch (_) { fiches = []; }
    let feuilles = null; try { const cv = await import('../publier/categoriesVinted.js'); feuilles = await cv.lireFeuillesVinted(); } catch (_) { feuilles = null; }
    const plans = [];   // (22 déc.) LA SÉRIE AUTONOME : N annonces prêtes ; seules les douteuses remontent, UNE notification
    for (let ia = 0; ia < arts.length; ia++) {
      if (refStop.current) return;
      const sv = reprise && reprise[ia] && typeof reprise[ia] === 'object' ? reprise[ia] : null;
      if (sv && (sv.envoye || sv.ficheId || sv.itemId)) { changerArt(ia, { ...sv, phase: undefined }); fait += arts[ia].photos.length; setProg({ fait, total }); continue; }   // (24 déc.) une fiche déjà créée n'est jamais retraitée ni recréée
      changerArt(ia, { phase: 'traitement' });
      for (const ip of arts[ia].photos) {
        if (refStop.current) return;
        changerPhoto(ip, { etat: 'traitement' });
        let p = refPhotos.current[ip];
        if (!p.src && p.fichier) { const src = await lireFichier(p.fichier); if (src) { changerPhoto(ip, { src }); p = { ...p, src }; } }
        let r = null; try { r = p.src ? await traiterPhoto(p.src, sv && sv.fond ? reglageSerie({ ...reglage, fondPropre: sv.fond !== 'origine', fond: sv.fond !== 'origine' ? sv.fond : reglage.fond }) : reglage) : null; /* (1er janv. 2027) SON fond d'article, repris */ } catch (_) { r = null; }
        if (r && r.ok) { const vigImg = await vignette(r.img); changerPhoto(ip, { etat: 'fait', img: r.img, vigImg, lumiere: r.lumiere, fond: r.fond, avert: r.avertissement || '' }); }
        else changerPhoto(ip, { etat: 'erreur' });
        fait++; setProg({ fait, total });
        await rendre();
      }
      // (1er janv.) Aucune photo lisible ⇒ l'article le DIT et ne part jamais (avant : une annonce sans photo pouvait passer « prête »).
      if (!arts[ia].photos.some((ip) => { const p = refPhotos.current[ip]; return p && (p.img || p.src); })) { changerArt(ia, { phase: undefined, erreur: true }); continue; }
      if (sv && sv.champs && Object.keys(sv.champs).length) { changerArt(ia, { ...sv, phase: undefined }); plans.push({ id: ia, plan: null }); await rendre(); continue; }
      changerArt(ia, { phase: 'analyse' });
      const couv = refPhotos.current[arts[ia].photos[0]];
      let an = null; try { an = await analyserArticle({ couverture: couv && couv.src, photos: arts[ia].photos.map((ip) => refPhotos.current[ip] && refPhotos.current[ip].src).filter(Boolean), mode, fiches, feuilles, M, etatIA: etatIADe(refArts.current[ia]) }); } catch (_) { an = null; }
      plans.push({ id: ia, plan: an && an.plan ? an.plan : null });
      // (24 déc., publier-masse) SES MODÈLES D'ANNONCE en premier (src/masse/modelesAnnonce.js) : le titre et la description suivent le
      // modèle de la catégorie — l'IA de Chrome le suit (même contrôle, rien d'inventé), sinon les règles le remplissent. Puis le PRIX
      // proposé par l'IA en ligne (offre comprise, src/publier/prixIALecture.js), jamais posé sans SON « oui » (« Publier à ces prix ? »).
      const ch = { ...((an && an.champs) || {}) }, mq = { ...((an && an.marques) || {}) };
      let descPar = an && an.descPar ? an.descPar : '', prixPar = ch.prix ? 'regle' : '', prixRaison = '';
      try { const MA = await import('../masse/modelesAnnonce.js'); const mods = M.load ? M.load(MA.CLE_MODELES_ANNONCE, null) : null;
        if (MA.modelePour(mods, ch.categorie)) {
          const iaM = mo.api && mo.moteur !== 'en-ligne' ? async ({ modele }) => { const AV = await import('../publier/annonceVinted.js'); const r = await AV.ecrireDescriptionIA({ api: mo.api, v: ch, modele }); return r && r.texte; } : null;
          const r = await MA.annonceDuModele({ fiche: ch, modeles: mods, ia: iaM });
          if (r.titre) { ch.titre = r.titre; mq.titre = 'verifier'; }
          if (r.description) { ch.description = r.description; mq.description = 'verifier'; descPar = r.descPar === 'ia' ? 'ia' : 'modele'; }
        } } catch (_) {}
      try { if (!refStop.current && M.prixIA !== false) { const PI = await import('../publier/prixIALecture.js');
        const e = typeof M.prixIA === 'function' ? await M.prixIA(ch) : await PI.prixIAIci({ M, article: { marque: ch.marque, modele: ch.modele, taille: ch.taille, etat: ch.etat, categorie: ch.categorie, defauts: ch.defauts }, brouillon: arts[ia].id });
        const est = e && e.estimation;
        if (est && Number(est.prix) > 0) { ch.prix = String(est.prix); mq.prix = 'verifier'; prixPar = 'ia'; prixRaison = String(est.raison || '').slice(0, 120); } } } catch (_) {}
      changerArt(ia, (a) => ({ ...a, phase: undefined, mode: an ? an.mode : 'regles', champs: ch, marques: mq, descPar, prixPar, prixRaison, marqueAC: an && an.marqueAConfirmer ? an.marqueAConfirmer : '', catProposees: (an && an.catProposees) || [], defautsVus: (an && an.defautsVus) || [], etatLu: (an && an.etatLu) || '' }));
      changerArt(ia, suivreEtat);   // son choix a pu changer pendant la lecture
      await rendre();
    }
    try { const { bilanSerie } = await import('../publier/autonomie.js'); const b = bilanSerie(plans);
      for (const x of b.aRevoir) changerArt(x.id, (o) => ({ ...o, question: x.question }));
      if (b.notification) { const txt = tr('se.verifierN', { n: refArts.current.filter((x) => etatSerie(x) === 'verifier').length });   // (1er janv.) le compte des CARTES : « 4 annonces prêtes » se disait sans un seul prix
        try { if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) new Notification('VRM', { body: txt, tag: 'vrm-serie' }); } catch (_) {} } } catch (_) {}
    setProg((p) => (p ? { ...p, fini: true } : p));
  };

  // (27 déc., Julien : « après on les affiche tous et il peut en régénérer un qui ne lui convient pas ») REFAIRE UN article (ou UN champ, `seul`) :
  // la même analyse, sur lui seul. Ce que VRM avait posé est remplacé ; ce qu'IL a tapé (sans marque VRM) ne bouge jamais ; le prix non plus.
  // Une réponse vide ⇒ rien ne change, et c'est dit.
  // (2 janv. 2027) Un titre ou une marque écrits sur un article sans catégorie : elle se remplit seule, « à vérifier » ; jamais si c'est lui qui l'a vidée.
  const sansCat = enCoursCat(prog) ? '' : (articles || []).map((x, i) => (x && !x.phase && !x.erreur && !x.envoye && !x.ficheId && !(x.champs || {}).categorie && !(x.edite || {}).categorie && ((x.champs || {}).titre || (x.champs || {}).marque) ? i + ':' + x.champs.titre + '|' + x.champs.marque : '')).filter(Boolean).join('\n');
  React.useEffect(() => {
    if (!sansCat) return undefined; let vivant = true;
    const t = setTimeout(async () => { try { const K = await import('../publier/categorieSeuleApp.js'); const f = (M.load && M.load('vrm_fiches_neuves', {})) || {};
      for (const k of sansCat.split('\n')) { const i = Number(k.split(':')[0]), x = refArts.current[i]; if (!x || (x.champs || {}).categorie) continue;
        const c = await K.categorieDepuisSaisie(x.champs, f); if (!vivant || !c) continue;
        changerArt(i, (o) => (o.champs.categorie ? o : { ...o, champs: { ...o.champs, ...c }, marques: { ...o.marques, categorie: 'verifier' } })); } } catch (_) {} }, 900);
    return () => { vivant = false; clearTimeout(t); };
  }, [sansCat]); // eslint-disable-line react-hooks/exhaustive-deps
  const [refait, setRefait] = React.useState('');   // 'i' ou 'i:champ'
  const refaire = async (i, seul = '') => {
    const o0 = refArts.current[i]; if (refait || !o0 || o0.phase || o0.envoye || o0.ficheId || (prog && !prog.fini)) return;
    setRefait(seul ? i + ':' + seul : String(i)); setDit('');
    let an = null;
    try {
      const mo = await moteurAnalyse(null); const mode = mo.api ? 'ia' : 'regles';
      let fiches = []; try { fiches = Object.values((M.load && M.load('vrm_fiches_neuves', {})) || {}); } catch (_) { fiches = []; }
      let feuilles = null; try { const cv = await import('../publier/categoriesVinted.js'); feuilles = await cv.lireFeuillesVinted(); } catch (_) { feuilles = null; }
      const src = []; for (const ip of o0.photos) { const p = refPhotos.current[ip]; const x = p && (p.src || (p.fichier ? await lireFichier(p.fichier) : null)); if (x) src.push(x); }
      an = src.length ? await analyserArticle({ couverture: src[0], photos: src, mode, fiches, feuilles, M, etatIA: etatIADe(o0) }) : null;
    } catch (_) { an = null; }
    const ch = (an && an.champs) || {}, vide = (x) => !String(x == null ? '' : x).trim();
    const cles = Object.keys(ch).filter((k) => k !== 'prix' && !vide(ch[k]) && (seul ? k === seul || (seul === 'categorie' && k === 'catalogId') || (seul === 'couleur' && k === 'couleur2') : vide(o0.champs[k]) || (o0.marques[k] && !o0.edite[k])));
    if (cles.length) changerArt(i, (o) => { const champs = { ...o.champs }, marques = { ...o.marques }; for (const k of cles) { champs[k] = ch[k]; marques[k] = (an.marques && an.marques[k]) || 'verifier'; }
      return { ...o, champs, marques, mode: an.mode, maj: Date.now(), ...(seul ? { edite: { ...o.edite, [seul]: false } } : { defautsVus: an.defautsVus || [], etatLu: an.etatLu || '' }), ...(cles.includes('description') ? { descPar: an.descPar || '' } : {}) }; });
    setRefait(''); setDit(cles.length ? '' : tr('pmasse.refaire.rien'));
  };
  const flecheRefaire = (i, seul, nom) => <button type="button" className="se-refaire" onClick={() => refaire(i, seul)} disabled={!!refait || enCoursAnalyse} data-se-refaire={seul ? i + ':' + seul : String(i)} data-tourne={refait === (seul ? i + ':' + seul : String(i)) ? '' : undefined}
    aria-label={tr(seul ? 'na.rb.refaireChamp' : 'pmasse.refaire.un', { champ: nom, n: i + 1 })} title={tr(seul ? 'na.rb.refaireChamp' : 'pmasse.refaire.un', { champ: nom, n: i + 1 })}><Glyphe nom="sync" taille={18}/></button>;
  const enCoursAnalyse = !!(prog && !prog.fini);

  // (27 déc.) L'état d'un article suit SON choix ; ce qu'il a posé lui-même ne bouge pas ; la description rebâtie si c'est VRM qui l'écrit.
  function suivreEtat(o) {
    if (!o || o.phase || o.envoye || o.ficheId) return o;
    const e = etatIADe(o), toujours = e.mode === 'toujours';
    const question = o.question && o.question.type === 'defaut' && (toujours || !defautsEnAttente(o.defautsVus).length) ? null : o.question || null;
    const r = etatApresChoix({ etat: o.champs && o.champs.etat, marque: o.marques && o.marques.etat, lu: o.etatLu || '', defautsVus: o.defautsVus || [], defauts: (o.champs && o.champs.defauts) || '', etatIA: e });
    const n = question === (o.question || null) ? o : { ...o, question };
    return r ? suivre(n, { ...n.champs, etat: r.etat }, { ...n.marques, etat: r.marque }) : n;
  }
  const choisirLot = (v) => { setEtatLot(v); refEtatIA.current = { ...refEtatIA.current, lot: v }; const l = refArts.current.map(suivreEtat); refArts.current = l; setArticles(l); };
  const choisirArticle = (v) => changerArt(ici, (o) => suivreEtat({ ...o, etatIA: v, maj: Date.now() }));
  // SON toucher sur un défaut VU : gardé, il entre dans l'annonce ; retiré, il ne compte plus.
  const deciderUnDefaut = (idD, statut) => changerArt(ici, (o) => {
    const d = (o.defautsVus || []).find((x) => x.id === idD); if (!d) return o;
    const defautsVus = deciderDefaut(o.defautsVus, idD, statut); let champs = o.champs;
    if (statut === 'garde') { const deja = String(champs.defauts || '').trim().replace(/[.\s]+$/, ''); champs = { ...champs, defauts: deja ? deja + '. ' + d.phrase : d.phrase, ...(o.edite.description ? {} : { description: '' }) }; }
    const n = { ...o, defautsVus, champs, maj: Date.now(), ...(statut === 'garde' && !o.edite.description ? { descPar: 'regles' } : {}) };
    return suivreEtat(statut === 'garde' ? suivre(n, champs, n.marques) : n);
  });
  const choixEtat = (attrs, repli = false) => <ChoixEtatIA repli={repli} titre={tr('etatia.lot')} valeur={etatIADe(null)} onChange={choisirLot} defaut={etatDefaut.valeur} onGarder={etatDefaut.garder} attrs={attrs}/>;

  // ── 3. RELIRE UN ARTICLE (les champs de « Nouvel article ») ──
  const a = ici >= 0 ? articles[ici] : null;
  // (22 déc., annonce-complete) SA saisie change un champ : le titre et la description que VRM propose (pas encore réécrits par lui)
  // suivent la fiche ; ce qu'IL a tapé ne bouge jamais.
  const suivre = (o, champs, m) => {
    const c = { ...champs }; const mm = { ...m };
    if (!o.edite.titre && (!c.titre || mm.titre)) { const t = titreVinted(c); if (t && t !== c.titre) { c.titre = t; mm.titre = 'verifier'; } }
    if (!o.edite.description && (!c.description || mm.description) && o.descPar !== 'ia') { const d = descriptionVinted(c); if (d && d !== c.description) { c.description = d; mm.description = 'verifier'; } }
    if (!c.motsCles || mm.motsCles) { const l = ligneMotsCles(motsCles({ fiche: c, details: c.details, marqueSure: !!c.marque && mm.marque !== 'verifier' })); if (l && l !== c.motsCles) { c.motsCles = l; mm.motsCles = 'verifier'; } }
    return { ...o, champs: c, marques: mm };
  };
  const poser = (k, x) => changerArt(ici, (o0) => { const o = { ...o0, maj: Date.now(), ...(k === 'prix' ? { prixPar: 'saisi', prixRegle: null } : {}) }; const m = { ...o.marques }; delete m[k]; const champs = { ...o.champs, [k]: x }; return k === 'titre' || k === 'description' ? { ...o, champs, marques: m } : suivre(o, champs, m); });
  const poserPlusieurs = (obj0) => changerArt(ici, (o) => { const obj = obj0.categorie ? { ...obj0, sansTaille: false } : obj0; const m = { ...o.marques }; for (const k of Object.keys(obj)) delete m[k]; return suivre(o, { ...o.champs, ...obj }, m); });
  const accepterDesc = () => changerArt(ici, (o) => ({ ...o, marques: { ...o.marques, description: 'sur' } }));
  const enCouverture = (ip) => changerArt(ici, (o) => ({ ...o, photos: [ip, ...o.photos.filter((x) => x !== ip)] }));
  const vu = (k) => changerArt(ici, (o) => (o.marques[k] === 'verifier' ? { ...o, marques: { ...o.marques, [k]: 'sur' } } : o));
  const accepterTitre = () => changerArt(ici, (o) => ({ ...o, marques: { ...o.marques, titre: 'sur' } }));
  const [sens, setSens] = React.useState(0);   // l'article validé sort, le suivant entre (animation, une fois)
  // (1er janv.) LE PARCOURS : le prochain article « à vérifier » après celui-ci (puis depuis le début), sinon -1.
  const prochainAVerifier = (apres = -1) => { const l = refArts.current, N = l.length; for (let k = 1; k <= N; k++) { const i = (apres + k + N) % N; if (i !== apres && etatSerie(l[i]) === 'verifier') return i; } return -1; };
  const verifierTout = () => { const n = prochainAVerifier(-1); if (n < 0) return; setDit(''); setSuite(true); setIci(n); setVue('article'); };
  // La grille de tailles LUE de chaque catégorie : une catégorie sans taille (livre, sac) n'en demande plus (avant : jamais « prêt »).
  const CV = useCategoriesVinted(articles.map((x) => (!x.phase && !x.ficheId && x.champs && x.champs.categorie) || '').filter(Boolean));
  React.useEffect(() => { const l = refArts.current.map((x) => { if (!x || x.phase || x.ficheId || !x.champs || !x.champs.categorie) return x; const r = suivreGrille(x, CV.grilleDe(x.champs.categorie)); return r ? { ...x, ...r } : x; });
    if (l.some((x, k) => x !== refArts.current[k])) { refArts.current = l; setArticles(l); } }, [articles, CV.grilleDe]); // eslint-disable-line react-hooks/exhaustive-deps
  const valider = () => { setDit(''); changerArt(ici, (o) => ({ ...o, question: null, maj: Date.now(), marques: Object.fromEntries(Object.keys(o.marques).map((k) => [k, 'sur'])) }));
    // (31 déc., revue, constat 16) Valider mène TOUJOURS au prochain article à vérifier ; plus aucun ⇒ la grille.
    const n = prochainAVerifier(ici); if (n >= 0) { setSens((x) => x + 1); setIci(n); if (refHaut.current) { try { refHaut.current.scrollIntoView({ block: 'start' }); } catch (_) { /* rien */ } } return; } setSuite(false); setIci(-1); setVue('grille'); };

  // ── 4. « TOUT PUBLIER » : les prêts, dans la place de la file ; un N° chacun ; maintenant ou plus tard ──
  const c = compter(articles);
  // (27 déc., audit) Le nombre du bouton = EXACTEMENT ce qui partira avec des heures (« Plus tard » compris, un article en question exclu).
  const evProg = envoyables(articles, fileT || {}, { etatDe: etatSerie, tous, cleNum, sitesTous, programme: true });
  const listeProg = [...evProg.remettre.filter((x) => !x.envoye), ...evProg.creer, ...evProg.prixAttente].filter((x) => !(Number(x.quand) > 0));   // (1er janv. 2027) un article à SON heure ne prend pas de place dans le plan
  const nProgrammables = listeProg.length;
  // `pl` (22 déc.) : SON plan de programmation (src/serie/programme.js `planifier`) — chaque article part à SON heure, sans
  // attendre le robot (SON « Programmer » vaut son accord), au nom du compte choisi ; sans `pl` : maintenant (ou « plus tard »).
  const toutPublier = async (pl = null, accord = null) => {
    if (envoi) return;
    if (!compte && sitesTous.includes('vinted')) { setDit(tr('se.pasDeCompte')); return; }
    // (22 déc.) Resté longtemps sur l'aperçu : une heure déjà (presque) passée n'est plus SON heure ⇒ rien n'est écrit, c'est dit.
    if (pl && !(Number(pl.heures && pl.heures[0]) >= Date.now() + 30000)) { setDit(tr('se.prog.raison.trop-tot')); setHorloge(Date.now()); return; }
    setEnvoi(true); setDit('');
    try {
      const { lireFileAussi, mettreEnFileAussi } = await import('../enAttente/fileAussiApp.js');
      const { faPlace } = await import('../enAttente/fileAussi.js');
      const { demandesFile, modeCompte } = await import('../atelier/publier.js');
      const jobs = await lireFileAussi(M);
      // (24 déc., publier-masse) LE JOURNAL décide (src/masse/journal.js `envoyables`) : les prêts au prix ACCORDÉ, jamais un
      // article déjà créé (il est seulement REMIS en file, la même fiche, le même N°), jamais un article en ligne.
      let arts = refArts.current;
      if (accord && accord.length) { arts = accorderPrix(arts, accord); refArts.current = arts; setArticles(arts); }
      const ev = envoyables(arts, jobs, { etatDe: etatSerie, tous, cleNum: cleNum, sitesTous, programme: !!pl });
      if (ev.raison === 'file-pas-lue') { setDit(tr('se.filePasLue')); return; }
      if (ev.prixAttente.length) { setFeuillePrix({ ids: ev.prixAttente.map((x) => x.id), pl }); return; }   // « Publier à ces prix ? » d'abord
      const place = faPlace({ jobs: jobs || {} });   // (27 déc.) ce qui attend compte, jamais les publications finies
      const remettre = ev.remettre.slice(0, place);
      const creer = ev.creer.slice(0, Math.max(0, place - remettre.length));
      const restent = ev.creer.length - creer.length;
      if (!creer.length && !remettre.length && !ev.ebay.length) { setDit(tr(restent ? 'se.filePleine' : 'se.rienPret')); return; }
      // (1er janv. 2027, v25-publier) Chaque article part sur SON compte (le sien, sinon celui de la série) ; une heure à lui déjà passée se dit.
      const compteDe = (x) => String(x.compte || compte);
      const passee = [...creer, ...remettre].find((x) => Number(x.quand) > 0 && Number(x.quand) < Date.now() + 30000);
      if (passee) { setDit(tr('sr.heurePassee', { n: refArts.current.findIndex((x) => x.id === passee.id) + 1 })); return; }
      const verdictDe = async (uid) => { let verdict = null;
      try { if (typeof M.verdictSerie === 'function') verdict = M.verdictSerie(uid); else { const { agirMaintenant } = await import('../agir/porte.js'); verdict = agirMaintenant('vinted', uid, 'publierfile', ''); } } catch (_) { verdict = null; }
      return modeCompte('vinted', verdict); };
      const besoinVinted = [...creer, ...remettre].some((x) => sitesDe(x, sitesTous).includes('vinted'));
      const modes = {}; for (const u of new Set([...creer, ...remettre].filter((x) => sitesDe(x, sitesTous).includes('vinted')).map(compteDe))) modes[u] = await verdictDe(u);
      if (besoinVinted && Object.values(modes).some((x) => !x)) { setDit(tr('se.porte')); return; }
      const mode = Object.values(modes).every((x) => x === 'ok') ? 'ok' : 'plustard';
      // LE FILIGRANE : un article qui ne peut pas le porter comme il l'a demandé s'ARRÊTE, la raison sur sa carte ; les autres continuent.
      let nFili = 0, nDeja = 0;
      const arreter = (id, raison) => { const i = refArts.current.findIndex((x) => x.id === id); if (i >= 0) changerArt(i, { suivi: { etat: 'arrete', raison }, maj: Date.now() }); };
      const refusV = (x) => (sitesDe(x, sitesTous).includes('vinted') ? refusVisibleIci(M, { uid: compteDe(x), exception: x.filigrane }) : '');
      const cle = M.cleNum || ((v) => String(v == null ? '' : v).trim().toUpperCase());
      const demandes = []; const poses = [];
      let refus = '';   // (27 déc., audit) la raison d'un arrêt reste DITE à la fin (elle était effacée par un message vide)
      const demandeDe = (fiche, art, k) => {
        if (!sitesDe(art, sitesTous).includes('vinted')) return [];   // eBay seul : aucune tâche Vinted
        const uid = compteDe(art), aSonHeure = Number(art.quand) > 0;
        const dem = demandesFile({ fiche, choix: { vinted: uid }, taches: jobs || {}, avant: {}, cle, attendre: modes[uid] === 'plustard' && !pl && !aSonHeure ? { vinted: true } : {} });
        for (const d of dem) { if (destinationDe(art, tous) === 'brouillon') d.mode = 'brouillon'; if (aSonHeure) d.prog = progDemande(art.quand, 0, 0, 'q' + art.id); else if (pl) { d.prog = progDemande(pl.heures[k.i], pl.ecarts[k.i], pl.fin, pl.id); k.i++; } }
        return dem;
      };
      const place0 = { i: 0 };   // la prochaine heure de SON plan (un article à son heure n'en prend pas)
      // 1. REMETTRE en file ce qui a déjà sa fiche (coupure entre la création et la file) : rien n'est recréé.
      const fichesVrm = (M.load && M.load('vrm_fiches_neuves', {})) || {};
      for (const art of remettre) {
        const fiche = fichesVrm[art.ficheId] || { id: art.ficheId, numero: art.numero };
        // (1er janv. 2027) reprise et nouvel essai : le filigrane vérifié comme au premier envoi.
        const rv = refusV(art); const g = rv ? { ok: false, raison: rv } : await garantirMarque({ M, fiche });
        if (!g || !g.ok) { nFili++; arreter(art.id, phraseFiligrane(g && g.raison)); continue; }
        demandes.push(...demandeDe(fiche, art, place0)); poses.push({ id: art.id, numero: art.numero, ficheId: art.ficheId });
      }
      const nRemis = poses.length;   // ceux qui repartent vraiment (un article arrêté n'est pas compté)
      // 2. CRÉER les nouveaux : la fiche et SON N° sont ÉCRITS dans le journal (appareil + VRM) AVANT la file.
      for (const art of creer) {
        const i = refArts.current.findIndex((x) => x.id === art.id);
        const imgs = art.photos.map((ip) => refPhotos.current[ip]).map((p) => p && (p.img || p.src)).filter(Boolean);   // (1er janv.) une retouche ratée ⇒ l'ORIGINALE part, jamais une photo perdue en silence
        // AVANT de réserver un N° : le filigrane visible tenable ? une photo déjà marquée pour un AUTRE article (jamais deux annonces du même) ?
        const rv = refusV(art) || (offrePasSue(M, art.filigrane) ? 'offre' : ''); if (rv) { nFili++; arreter(art.id, phraseFiligrane(rv)); continue; }
        const dejaA = await dejaDansVrm(M, art.photos.map((ip) => refPhotos.current[ip] && (refPhotos.current[ip].fichier || refPhotos.current[ip].src)).filter(Boolean), { lire: M.lireMarqueRapide || null });
        if (dejaA) { nDeja++; arreter(art.id, tr('fg.deja', { n: dejaA.numero || '—' })); continue; }
        const marquer = marqueVoulueIci(M, art.filigrane);
        const v = art.champs;
        const siteP = sitesDe(art, sitesTous).includes('vinted') ? 'vinted' : 'ebay';
        const r = await M.creerArticleEnAttente({ titre: v.titre, marque: v.marque, description: texteAPublier(v.description, motsDeLigne(v.motsCles)), prix: v.prix, site: siteP, compte: compteDe(art), ...(art.achat ? { prixAchat: String(art.achat) } : {}), photos: imgs, marquer, photosDe: marquer ? async () => null : null });
        if (!r || !r.ok) { refus = tr('ea.refus.' + ((r && r.raison) || 'numeros')); break; }
        const ch = { modele: v.modele || '', marque: v.marque || '', taille: v.taille || '', etat: v.etat || '', couleurs: [v.couleur, v.couleur2].filter(Boolean), matieres: v.matiere ? [v.matiere] : [], categorie: v.categorie || '', catalogId: v.catalogId || '', ...(v.defauts ? { defauts: v.defauts } : {}), ...(v.mesures ? { mesures: v.mesures } : {}), ...(v.mesuresCm ? { mesuresCm: v.mesuresCm } : {}), ...(v.motsCles ? { motsCles: v.motsCles } : {}), ...(['petit', 'moyen', 'grand'].includes(v.colis) ? { colis: v.colis } : {}), ...(art.filigrane ? { filigrane: art.filigrane } : {}), serie: { fond: art.fond ? (art.fond === 'origine' ? '' : art.fond) : reglage.fondPropre ? reglage.fond : '', preset: reglage.fondPropre ? reglage.preset : '' }, ...(v.choixVinted && typeof v.choixVinted === 'object' ? { choixVinted: v.choixVinted } : {}) };
        let fiche = r.fiche; try { if (fiche && fiche.id && typeof M.modifierArticleEnAttente === 'function' && M.modifierArticleEnAttente(fiche.id, ch)) fiche = { ...fiche, ...ch }; } catch (_) {}
        // La PREUVE de création d'abord : une coupure après cette ligne ne recrée jamais la fiche (elle sera remise en file).
        changerArt(i, { ficheId: String((fiche && fiche.id) || ''), numero: String(r.numero), maj: Date.now() });
        try { await garderBrouillon({ phase: 'serie', cles: refPhotos.current.map((p) => p.cle), liens, tous, sitesTous, journal: refJournal.current, articles: refArts.current.map((x) => (x.phase ? (x.id ? { id: x.id } : null) : articleGarde(x))) }); } catch (_) {}
        // Les ORIGINAUX gardés dans le dossier de l'article (jamais publiés : hors de `depot.photos`).
        try { const orig = art.photos.map((ip, k) => ({ id: fiche.id + '-orig-' + k, img: refPhotos.current[ip].src, at: fiche.creeAt })); if (typeof M.garderOriginaux === 'function') await M.garderOriginaux(r.numero, orig); else if (M.STUDIO_BASE) { const { ajouterPhotosDossier } = await import('../studioPhoto.js'); await ajouterPhotosDossier(M.STUDIO_BASE, cle(r.numero), r.numero, orig); } } catch (_) {}
        // Le marquage a raté (une photo, le stockage) ⇒ une seconde tentative sur le dossier, sinon RIEN ne part : l'article garde sa fiche et SON N°.
        const g = await garantirMarque({ M, fiche });
        if (!g || !g.ok) { nFili++; arreter(art.id, phraseFiligrane(g && g.raison)); continue; }
        demandes.push(...demandeDe(fiche, art, place0));
        poses.push({ id: art.id, numero: r.numero, ficheId: String((fiche && fiche.id) || '') });
      }
      try { const G = await import('../masse/garde.js'); await G.ecrireJournalVrm(M, journalCourant()); } catch (_) {}
      if (demandes.length) {
        const w = await mettreEnFileAussi(M, demandes);
        // Refus (dont « deja » : la file a déjà une tâche pour un de ces N°) ⇒ RIEN n'est écrit ; la file relue dira ce qui y est.
        if (!w || !w.ok) { setDit(phraseRefusFile(w, tr('se.fileRatee'))); relireFile(); return; }
      }
      for (const p of poses) { const i = refArts.current.findIndex((x) => x.id === p.id); if (i >= 0) changerArt(i, { envoye: true, numero: String(p.numero), ficheId: p.ficheId, suivi: null, maj: Date.now(), ...(pl ? { prog: true } : {}) }); }
      // 3. eBay : un BROUILLON eBay par article (photos de SA fiche envoyées chez eBay, SKU VRM-{N°}, livraison gérée par eBay — §2.8 :
      // jamais d'étiquette achetée, jamais « livraison gratuite »), au prix ACCORDÉ ; la mise en ligne reste SA confirmation dans ses
      // brouillons eBay (frais annoncés). Un N° qui a déjà son brouillon n'en reçoit jamais un second (la route le refuse aussi).
      let nEbay = 0, ebayRefus = '';
      if (typeof M.appelEbay === 'function' || typeof M.preparerBrouillonEbay === 'function') {
        const { preparerEbayEnAttente } = await import('../enAttente/sites.js');
        const fichesNow = (M.load && M.load('vrm_fiches_neuves', {})) || {};
        const aFaire = envoyables(refArts.current, jobs, { etatDe: etatSerie, tous, cleNum, sitesTous, programme: !!pl }).ebay;
        for (const art of aFaire) {
          const f = fichesNow[art.ficheId] || { id: art.ficheId, numero: art.numero, titre: art.champs.titre, marque: art.champs.marque, description: art.champs.description, prix: art.champs.prix };
          let r = null; try { r = await preparerEbayEnAttente(M, { ...f, prix: art.prixAccord || art.champs.prix }, { titre: String(art.champs.titre || '').slice(0, 80), prix: art.prixAccord || art.champs.prix }); } catch (_) { r = null; }
          const i = refArts.current.findIndex((x) => x.id === art.id);
          if (r && r.ok && r.brouillonId) { nEbay++; if (i >= 0) changerArt(i, { ebayBrouillonId: String(r.brouillonId), maj: Date.now() }); } else if (r && r.raison === 'filigrane') { nFili++; arreter(art.id, r.detail || phraseFiligrane('marque')); } else ebayRefus = (r && r.raison) || 'ebayRefus';
        }
      }
      const filiDit = (nFili ? ' ' + tr('fg.dit', { n: nFili }) : '') + (nDeja ? ' ' + tr('fg.dejaDit', { n: nDeja }) : '');
      if (pl && poses.length) { setProgId(pl.id); setVue('file'); setDit(tr('se.prog.fait', { n: poses.length }) + filiDit + (refus ? ' ' + refus : '') + (restent ? ' ' + tr('se.restent', { n: restent }) : '')); return; }
      setDit(((nRemis ? tr('pmasse.remis', { n: nRemis }) + ' ' : '') + (poses.length ? tr(mode !== 'ok' ? 'se.enregistres' : poses.every((p) => destinationDe(refArts.current.find((x) => x.id === p.id), tous) === 'brouillon') ? 'se.envoyesBrouillon' : 'se.envoyes', { n: poses.length }) : '') + (nEbay ? ' ' + tr('pmasse.ebay.brouillons', { n: nEbay }) : '') + (ebayRefus ? ' ' + tr('pmasse.ebay.refus') : '') + filiDit + (refus ? ' ' + refus : '') + (restent ? ' ' + tr('se.restent', { n: restent }) : '')).trim() || tr('se.rienPret'));
      relireFile();
    } finally { setEnvoi(false); }
  };

  // ── LE RENDU ──
  if (!offre.ok) {
    return (
      <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('se.titre')} detente="auto" attrs={{ 'data-se': '', 'data-se-offre': offre.raison || '' }}>
        <div className="se-offre"><Glyphe nom="info" taille={18}/><p>{tr(offre.raison === 'offre' ? 'se.offre' : 'se.offrePasSu')}</p></div>
      </Feuille>);
  }
  // (1er janv. 2027) La marque lue sur les photos en vrac : SA clé, et l'article que VRM connaît sous cet identifiant (src/serie/vrac/filigranesVrac.js).
  const marquesVrac = () => { const c = M.load ? M.load('vrm_cle_marque', null) : null; if (!filigraneIci().ok || !c || !/^[0-9a-f]{64}$/.test(String(c.cle || ''))) return null;
    return { lire: async (f) => (M.lireMarqueRapide || (await import('../marqueRapide.js')).lireMarqueRapide)(f, c.cle), articleDe: (id) => autreArticle(M, id) }; };
  const calme = mouvementReduit();
  const nPhotos = photos.length, nArts = groupes.length;
  const enCours = prog && !prog.fini;
  const nProg = fileT ? tachesProgrammees(fileT, horloge).filter((x) => ['programmee', 'attend', 'plage'].includes(x.etat)).length : 0;
  const nomCompte = ((comptes || []).find((x) => x.uid === compte) || {}).login || compte;
  const nomDe = (uid) => ((comptes || []).find((x) => String(x.uid) === String(uid)) || {}).login || uid;
  const cochesIci = coches.filter((id) => articles.some((x) => x.id === id && reglable(x)));
  const titreTache = (j) => { const x = articles.find((y) => y.numero && cleNum(y.numero) === cleNum(j.numero)); return ((x && x.champs && x.champs.titre) || tr('se.prog.numero', { n: j.numero })) + (x ? ' · N° ' + j.numero : ''); };
  // (24 déc., publier-masse) La frise, le bilan, ce qui partira au toucher du plein (destination comprise, jamais deux fois).
  const etatDe = etatSerie;
  const bilan = bilanMasse(articles, etatDe, tous, sitesTous);
  const aEnvoyer = articles.filter((x) => !x.ficheId && !x.itemId && etatDe(x) === 'pret' && destinationDe(x, tous) !== 'plusTard').length
    + articles.filter((x) => x.ficheId && sitesDe(x, sitesTous).includes('ebay') && !x.ebayBrouillonId && !x.ebayItemId && destinationDe(x, tous) !== 'plusTard').length;
  const aRemettre = articles.filter((x) => x.ficheId && !x.envoye && !x.itemId && !x.brouillonId && destinationDe(x, tous) !== 'plusTard').length;
  const etapeIci = vue === 'photos' ? (nPhotos ? 'photos' : 'photos') : vue === 'vrac' ? 'articles' : vue === 'file' || (articles.length && bilan.publies + bilan.brouillons + bilan.enFile + bilan.crees === articles.length) ? 'ligne' : 'annonces';
  const nFrise = { photos: nPhotos ? String(nPhotos) : undefined, articles: articles.length ? String(articles.length) : undefined, annonces: articles.length ? String(bilan.prets + bilan.plusTard + bilan.publies + bilan.enFile + bilan.crees + bilan.brouillons) + '/' + articles.length : undefined, ligne: articles.length ? String(bilan.publies + bilan.brouillons) + '/' + articles.length : undefined };
  // (1er janv.) Enregistré extension éteinte : la tâche ATTEND son accord dans l'extension — jamais « ça continue tout seul ».
  const attendExt = (x) => { const j = tacheDe(x, fileT, cleNum); return !!(j && j.etat === 'attente' && j.attendre === true && !j.prog && !(Number(j.confirme) > 0)); };
  const nAttend = articles.filter(attendExt).length;
  const mot = (l) => l.map((k) => { const t = tr(k === 'prix' ? 'se.manque.prix' : 'na.champ.' + k); return /^de/.test(localeCourante()) ? t : t.toLocaleLowerCase(); }).join(', ');
  // Tout est parti, sauf des articles ARRÊTÉS : le geste est dans la liste, pas un « Publier » éteint.
  const arretSeul = bilan.arretes > 0 && !(aEnvoyer + aRemettre) && !articles.some((x) => etatDe(x) === 'verifier') && !bilan.plusTard;
  let pied = null;
  // Rien à publier mais des articles à vérifier ⇒ LE geste plein est « Vérifier », pas un bouton éteint.
  const c2verifier = articles.filter((x) => etatDe(x) === 'verifier').length;
  const aVerifierSeul = !enCours && !(aEnvoyer + aRemettre) && c2verifier > 0;
  // (23 déc., photos-en-vrac) Le geste principal est « Ranger par article » (l'analyse) ; « Une photo = un article » reste à côté.
  const avecFichiers = nPhotos >= 2 && photos.every((p) => p.fichier);
  if (vue === 'photos') pied = choixNouvelles ? null : <div className={'se-pied-duo' + (avecFichiers ? ' is-pile' : '')}>
    {nPhotos ? <Bouton variante={avecFichiers ? 'teinte' : 'plein'} large={!avecFichiers} indisponible={!nPhotos || lecture > 0} raison={tr(lecture ? 'se.lecture' : 'se.choisirAvant')} icone={<Glyphe nom="check" taille={18}/>} onClick={lancer} attrs={{ 'data-se-lancer': String(nArts) }}>{avecFichiers ? tr('se.vrac.unParUn') : tr('se.preparer', { n: nArts })}</Bouton> : null}
    {avecFichiers || !nPhotos ? <Bouton variante="plein" large indisponible={!avecFichiers || lecture > 0} raison={tr(lecture ? 'se.lecture' : 'se.choisirAvant')} icone={<Glyphe nom="grid" taille={18}/>} onClick={() => commencerVrac(photos.map((p) => p.fichier))} attrs={{ 'data-se-vrac': String(nPhotos) }}>{tr('se.vrac.regrouper')}</Bouton> : null}
  </div>;
  else if (vue === 'vrac') pied = piedVrac;
  // (24 déc., publier-masse) Tout est parti (en file, en ligne, en brouillon) : plus rien à toucher — la phrase rassure, le bouton ferme.
  else if (vue === 'grille' && articles.length && !enCours && (etapeIci === 'ligne' || arretSeul) && !(aEnvoyer + aRemettre)) pied = <>
    <p className="se-dit" role="status" data-ms-ligne-sous="">{arretSeul ? tr('pmasse.ligne.arretes') : dit || tr(nAttend ? 'pmasse.ligne.attend' : 'pmasse.ligne.sous')}</p>
    <div className="se-pied-duo is-pile">
    <Bouton variante="teinte" large icone={<Glyphe nom="check" taille={18}/>} onClick={onFermer} attrs={{ 'data-ms-fermer-fini': '' }}>{tr(nAttend || arretSeul ? 'pmasse.fermerGarde' : 'pmasse.fermer')}</Bouton>{arretSeul ? <VoirPublications avant={onFermer}/> : null}</div></>;
  else if (vue === 'grille') pied = <>
    {dit ? <p className="se-dit" role="status" data-se-dit="">{dit}</p> : null}
    {bilan.enFile > 0 && !enCours ? <VoirPublications avant={onFermer}/> : null}
    <div className={'se-pied-duo' + (aVerifierSeul ? ' is-pile' : '')}>
      {nProgrammables && !enCours ? <Bouton variante="teinte" className="se-programmer" indisponible={envoi} raison={tr('se.attendre')} icone={<Glyphe nom="calendar" taille={18}/>} onClick={() => { setPlan(null); setDit(''); setHorloge(Date.now()); setVue('programmer'); }} attrs={{ 'data-se-ouvrir-prog': String(nProgrammables) }}>{tr('se.prog.ouvrir')}</Bouton> : null}
      <Bouton variante={aVerifierSeul ? 'teinte' : 'plein'} large={!aVerifierSeul} className="se-publier" chargement={envoi} indisponible={!(aEnvoyer + aRemettre) || enCours} raison={aVerifierSeul ? '' : tr(enCours ? 'se.attendre' : tous === 'plusTard' ? 'pmasse.dest.plusTard' : 'se.aucunPret')} icone={<Glyphe nom="send" taille={18}/>} onClick={() => toutPublier()} attrs={{ 'data-se-publier': String(aEnvoyer + aRemettre) }}>{!(aEnvoyer + aRemettre) ? tr('se.publierCourt') : tr(tous === 'brouillon' ? 'pmasse.publier.brouillon' : 'pmasse.publier.ligne', { n: aEnvoyer + aRemettre })}</Bouton>
      {aVerifierSeul ? <Bouton variante="plein" large className="se-verifier" icone={<Glyphe nom="check" taille={18}/>} onClick={verifierTout} attrs={{ 'data-se-verifier': String(c2verifier) }}>{tr('se.verifierN', { n: c2verifier })}</Bouton> : null}
    </div></>;
  else if (vue === 'programmer') pied = <>
    {dit ? <p className="se-dit" role="status" data-se-dit="">{dit}</p> : null}
    <Bouton variante="plein" large className="se-publier" chargement={envoi} indisponible={!plan || !nProgrammables} raison={tr('se.prog.choisirAvant')} icone={<Glyphe nom="calendar" taille={18}/>}
      onClick={() => plan && toutPublier({ ...plan, id: 'p' + Date.now().toString(36) })} attrs={{ 'data-se-programmer-ok': plan ? String(plan.heures.length) : '0' }}>{tr('se.prog.valider', { n: nProgrammables })}</Bouton></>;
  else if (vue === 'file') pied = <>
    {dit ? <p className="se-dit" role="status" data-se-dit="">{dit}</p> : null}
    <VoirPublications avant={onFermer}/>
    {articles.length ? <Bouton variante="teinte" large icone={<Glyphe nom="grid" taille={18}/>} onClick={() => { setDit(''); setVue('grille'); }} attrs={{ 'data-se-file-retour': '' }}>{tr('se.retour')}</Bouton> : null}</>;
  else if (vue === 'article' && a) pied = <>
    {manqueArticle(a).length ? <p className="se-dit" data-se-manque={manqueArticle(a).join(',')}><b>{tr('se.manque', { l: mot(manqueArticle(a)) })}</b></p> : null}
    <Bouton variante="plein" large icone={<Glyphe nom="check" taille={18}/>} onClick={valider} attrs={{ 'data-se-valider': '', 'data-se-suivant': prochainAVerifier(ici) >= 0 ? String(prochainAVerifier(ici)) : undefined }}>{tr(prochainAVerifier(ici) >= 0 ? 'se.validerSuivant' : 'se.valider')}</Bouton></>;

  return (
    <>
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={vue === 'article' && a ? tr('se.articleSur', { n: ici + 1, t: articles.length }) : vue === 'programmer' ? tr('se.prog.titre') : vue === 'file' ? tr('se.prog.fileTitre') : tr('pmasse.titre')} detente="pleine" pied={pied}
      attrs={{ 'data-se': '', 'data-se-vue': vue, 'data-se-etape': etapeIci === 'ligne' && aEnvoyer + aRemettre ? 'remettre' : etapeIci, 'data-se-calme': calme ? '1' : undefined }}>
      <span ref={refHaut} className="se-haut" aria-hidden="true"/>
      {vue === 'photos' || vue === 'vrac' || vue === 'grille' || vue === 'file' ? <div className="ms-haut"><Frise ici={etapeIci} n={nFrise}/></div> : null}
      {vue === 'vrac' && vrac ? <div className="se-etat-vrac">{choixEtat({ 'data-se-etat-ia': 'vrac' })}</div> : null}
      {vue === 'vrac' && vrac ? <Vrac key={vrac.reprise ? 'reprise' : 'neuf'} fichiers={vrac.fichiers || null} reprise={vrac.reprise || null} onValider={depuisVrac} onPied={setPiedVrac} marques={marquesVrac}
        juge={async () => { if (typeof M.jugeVrac === 'function') return M.jugeVrac(); const J = await import('./vrac/verifierIA.js'); return (await J.iaImagesIci()) ? J.ouvrirJuge() : null; }}/> : null}
      {vue === 'photos' && choixNouvelles ? (<div className="se-corps" data-se-choix-brouillon="">
        <button type="button" className="se-choisir is-petit" onClick={reprendreSerie} data-se-reprendre="">
          <span className="se-choisir-ic" aria-hidden="true"><Glyphe nom="restore" taille={18}/></span>
          <span className="se-choisir-txt"><b>{tr('se.vrac.reprise')}</b><small>{tr('se.vrac.repriseSous', { n: brouillon ? brouillon.n : 0 })}</small></span></button>
        <button type="button" className="se-choisir is-petit" onClick={() => commencerVrac(choixNouvelles)} data-se-nouvelles={choixNouvelles.length}>
          <span className="se-choisir-ic" aria-hidden="true"><Glyphe nom="image" taille={18}/></span>
          <span className="se-choisir-txt"><b>{tr('se.vrac.nouvelles', { n: choixNouvelles.length })}</b></span></button>
      </div>) : null}
      {vue === 'photos' && !choixNouvelles ? (<div className="se-corps">
        {!brouillon && nuage && !nPhotos ? <button type="button" className="se-choisir is-petit" onClick={reprendreNuage} data-ms-reprendre-vrm={String(nuage.articles.length)}>
          <span className="se-choisir-ic" aria-hidden="true"><Glyphe nom="cloud" taille={18}/></span>
          <span className="se-choisir-txt"><b>{tr('pmasse.reprise.titre')}</b><small>{tr('pmasse.garde.textes')} · {tr('pmasse.bilan.enAttente', { n: nuage.articles.length })}</small></span><Glyphe nom="chevron" taille={14}/></button> : null}
        {brouillon && !nPhotos ? <button type="button" className="se-choisir is-petit" onClick={reprendreSerie} data-se-reprendre="">
          <span className="se-choisir-ic" aria-hidden="true"><Glyphe nom="restore" taille={18}/></span>
          <span className="se-choisir-txt"><b>{tr('se.vrac.reprise')}</b><small>{tr('se.vrac.repriseSous', { n: brouillon.n })}</small></span><Glyphe nom="chevron" taille={14}/></button> : null}
        <label className={'se-choisir' + (nPhotos ? ' is-petit' : '')} data-se-choisir="">
          <span className="se-choisir-ic" aria-hidden="true"><Glyphe nom="image" taille={nPhotos ? 18 : 28}/></span>
          <span className="se-choisir-txt"><b>{tr(nPhotos ? 'se.ajouter' : 'se.choisir')}</b>{nPhotos ? null : <small>{tr('se.choisirSous')}</small>}</span>
          <input type="file" accept="image/*" multiple className="se-fichier" onChange={(e) => { const l = [...(e.target.files || [])]; e.target.value = ''; ajouter(l); }} data-se-fichiers=""/>
        </label>
        {nProg ? <button type="button" className="se-choisir is-petit se-vers-file" onClick={() => { setProgId(''); setVue('file'); }} data-se-vers-file={String(nProg)}>
          <span className="se-choisir-ic" aria-hidden="true"><Glyphe nom="calendar" taille={18}/></span>
          <span className="se-choisir-txt"><b>{tr('se.prog.entree', { n: nProg })}</b></span><Glyphe nom="chevron" taille={14}/></button> : null}
        {nPhotos ? <p className="se-compte" data-se-compte={nPhotos + '/' + nArts}>{tr('se.compte', { p: nPhotos, a: nArts })}{lecture ? ' · ' + tr('se.lectureN', { n: lecture }) : ''}</p> : null}
        {nPhotos ? <p className="se-aide">{tr('se.aideGrouper')}</p> : null}
        <ol className="se-photos" data-se-photos={String(nPhotos)}>
          {photos.map((p, i) => {
            const g = groupes.findIndex((x) => x.photos.includes(i));
            const lie = i > 0 && liens[i] === true;
            return (
              <li key={p.cle} className={'se-photo' + (lie ? ' is-liee' : '') + (glisse === i ? ' is-glisse' : '')} data-se-photo={i} data-se-article={g} draggable={i > 0}
                onDragStart={() => setGlisse(i)} onDragEnd={() => setGlisse(-1)} onDragOver={(e) => { if (glisse === i + 1) e.preventDefault(); }}
                onDrop={(e) => { e.preventDefault(); if (glisse === i + 1) setLiens((l) => lierAPrecedente(l, glisse)); setGlisse(-1); }}>
                <img src={p.vig} alt="" className="se-photo-img" loading="lazy" decoding="async"/>
                <span className="se-photo-n" aria-hidden="true">{g + 1}</span>
                <button type="button" className="se-photo-retirer" onClick={() => retirer(i)} aria-label={tr('se.retirer', { n: i + 1 })} data-se-retirer={i}><Glyphe nom="close" taille={14}/></button>
                {i > 0 ? <button type="button" className={'se-lien' + (lie ? ' is-on' : '')} aria-pressed={lie} onClick={() => setLiens((l) => basculerLien(l, i))} data-se-lien={i}>
                  <Glyphe nom="link" taille={14}/><span>{tr('se.meme')}</span></button> : null}
              </li>);
          })}
        </ol>
        {nPhotos ? null : <p className="se-note" data-se-astuce="">{tr('se.vrac.astuce')}</p>}
        {nPhotos ? <FondPropre reglage={reglage} onChange={setReglage}/> : null}
        {nPhotos ? choixEtat({ 'data-se-etat-ia': 'photos' }) : null}
        {nPhotos ? <p className="se-note">{tr('se.local')}</p> : null}
      </div>) : null}

      {vue === 'grille' ? (<div className="se-corps">
        {prog ? <div className={'se-prog' + (prog.fini && articles.length ? ' ms-cache' : '')} data-se-prog={prog.fait + '/' + prog.total} data-se-prog-fini={prog.fini ? '1' : '0'}>
          <p className="se-prog-txt"><b>{prog.fini ? tr('se.progFini', { n: prog.total }) : tr('se.progEnCours', { fait: prog.fait, total: prog.total })}</b>
            {prog.fini ? null : <span>{tr('se.etats', { pret: c.pret, verifier: c.verifier, envoye: c.envoye })}</span>}</p>
          <div className="se-prog-barre" role="progressbar" aria-valuemin={0} aria-valuemax={prog.total} aria-valuenow={prog.fait} aria-label={tr('se.progLib')}><span style={{ width: (prog.total ? (100 * prog.fait) / prog.total : 0) + '%' }}/></div>
        </div> : null}
        <div className="se-colonnes"><div className="se-cote">
        {articles.length ? <Garde ou={garde.ou} bilan={bilan} ecriture={garde.ecriture} attend={nAttend} erreurs={c.erreur} onVerifier={enCours ? null : verifierTout}/> : null}
        {/* (31 déc., revue, constat 29) Le COMPTE d'abord : vingt articles préparés pour le mauvais compte se voyaient trop tard. */}
        {comptes && comptes.length > 1 ? <div className="se-comptes" role="radiogroup" aria-label={tr('se.compteVinted')}>
          {comptes.map((x) => <button key={x.uid} type="button" role="radio" aria-checked={compte === x.uid} className={'se-compte-choix' + (compte === x.uid ? ' is-choisi' : '')} onClick={() => setCompte(x.uid)} data-se-compte-choix={x.uid}>{x.login || x.uid}</button>)}
        </div> : null}
        <div className="ms-pourtous" data-ms-pourtous={tous}>
          <div className="ms-pourtous-tete"><span><b>{tr('pmasse.pourTous')}</b><small>{tr('pmasse.pourTousSous')}</small></span>
            <button type="button" className="ms-lien" onClick={() => setModeles(true)} data-ms-ouvrir-modeles=""><Glyphe nom="gabarit" taille={16}/><span>{tr('pmasse.mod.ouvrir')}</span><Glyphe nom="chevron" taille={12}/></button></div>
          <Destination valeur={tous} onChange={(k) => setTous(k)}/>
          {sitesOuverts.length > 1 ? <ChoixSites valeur={sitesTous} deux={deuxOuverts} onChange={setSitesTous}/> : null}
        </div>
        {choixEtat({ 'data-se-etat-ia': 'grille' }, true)}
        <section className={'ms-studio' + (fondOuvert ? ' is-ouvert' : ' is-plie')} data-ms-studio="tous" aria-label={tr('pmasse.studio.titre')}>
          <button type="button" className="ms-studio-tete ms-studio-bascule" aria-expanded={fondOuvert} onClick={() => setFondOuvert((x) => !x)} data-ms-studio-ouvrir="">
            <span className="ms-studio-pastille" aria-hidden="true">{reglage.fondPropre ? <img src={apercuFond(reglage.fond, 0.04)} alt=""/> : <Glyphe nom="image" taille={16}/>}</span>
            <span><b>{tr('pmasse.studio.titre')}</b><small>{retraite ? tr('pmasse.studio.encours', { fait: retraite.fait, total: retraite.total }) : tr('pmasse.fond.' + (reglage.fondPropre ? reglage.fond : 'origine')) + ' · ' + tr('pmasse.studio.sous')}</small></span>
            <Glyphe nom={fondOuvert ? 'chevronHaut' : 'chevronBas'} taille={14}/></button>
          {fondOuvert ? <GalerieFonds fonds={fondsGalerie} valeur={reglage.fondPropre ? reglage.fond : 'origine'} onChange={(k) => { if (!retraite && !enCours) changerFond('tous', k); }} attrs={{ 'data-ms-fonds': 'tous' }}/> : null}
        </section>
        <FiligraneSerie key={compte} M={M} compte={compte} nomCompte={nomCompte} photo={(photos[0] && (photos[0].img || photos[0].src || photos[0].vig)) || ''} ebay={sitesOuverts.includes('ebay')}
          ferme={visibleDuCompte(M, compte).general && typeof M.extSait === 'function' && M.extSait('filigranevisible') === 'retard' ? tr('fg.refus.ext-pose') : ''} onChange={() => setTicF((n) => n + 1)}/>
        </div><div className="se-liste">
        {articles.some(reglable) ? <div className="sr-barre" data-sr-barre={String(cochesIci.length)}>
          <button type="button" onClick={() => setCoches(cochesIci.length === articles.filter(reglable).length ? [] : articles.filter(reglable).map((x) => x.id))} data-sr-tout=""><Glyphe nom="check" taille={16}/><span>{tr(cochesIci.length && cochesIci.length === articles.filter(reglable).length ? 'sr.toutDecocher' : 'sr.toutCocher')}</span></button>
          <button type="button" disabled={!cochesIci.length || !!retraite} title={cochesIci.length ? undefined : tr('sr.ouvrirAide')} onClick={() => setRegles(cochesIci)} data-sr-ouvrir={String(cochesIci.length)}><Glyphe nom="curseurs" taille={16}/><span>{tr('sr.ouvrir')}</span></button>
          <span className="sr-nb" role="status">{cochesIci.length ? tr('sr.coches', { n: cochesIci.length }) : tr('sr.ouvrirAide')}</span>
        </div> : null}
        {ditIA ? <p className="se-note" role="status" data-se-sans-ia="">{ditIA}</p> : null}
        {prog && prog.fini ? <SuggestionChrome M={M} attrs={{ 'data-se-sc': '' }}/> : null}
        <ol className="se-grille" data-se-grille={String(articles.length)}>
          {articles.map((x, i) => {
            const e = etatSerie(x);
            const st = statutMasse(x, e, tous, sitesTous);
            const se = statutEbay(x, sitesTous);   // (24 déc.) en ligne (prouvé) · en file · brouillon · plus tard · prêt · à vérifier…
            const p0 = photos[x.photos[0]] || {};
            const img = p0.vigImg || p0.vig;
            const titre = (x.champs && x.champs.titre) || tr('se.articleN', { n: i + 1 });
            const ouvrable = !x.phase && !x.envoye && !x.ficheId && !x.erreur;
            const attend = attendExt(x), manque = e === 'verifier' ? manqueArticle(x) : [];
            const corps = <>
              <span className="se-art-photo">{img ? <img src={img} alt="" loading="lazy" decoding="async"/> : null}{x.phase ? <span className="se-art-rond" aria-hidden="true"/> : null}{x.photos.length > 1 ? <span className="se-art-n">{x.photos.length}</span> : null}</span>
              <span className="se-art-txt"><b>{titre}</b>
                <span className={'se-etat is-' + e + ' is-m-' + st} data-se-etat-txt={e} data-ms-statut={st}>{['traitement', 'analyse'].includes(e) ? tr('se.etat.' + e) : attend ? tr('se.prog.etat.attend') : x.erreur ? tr('se.etat.erreur') : tr('pmasse.etat.' + st)}{x.numero ? ' · N° ' + x.numero : ''}</span>
                {se && sitesDe(x, sitesTous).includes('vinted') ? <span className={'se-etat is-m-' + se} data-ms-ebay={se}>{tr('pmasse.ebay.etat.' + se)}</span> : null}
                {x.question && !x.envoye ? <span className="se-question" data-se-question={x.question.type}>{x.question.type === 'etiquette' ? (manque.length ? tr('se.manque', { l: mot(manque) }) : tr('se.question.etiquette')) : x.question.type === 'defaut' ? tr('na.pret.defaut') : tr('na.pret.categorie')}</span>
                  : manque.length ? <span className="se-question" data-se-manque={manque.join(',')}>{tr('se.manque', { l: mot(manque) })}</span> : null}
                {st === 'arrete' && x.suivi && x.suivi.raison ? <span className="se-question" data-se-arret="">{x.suivi.raison}</span> : null}</span></>;
            return (
              <li key={x.cle} className={'se-art is-' + e + (refait === String(i) ? ' is-refait' : '')} data-se-art={i} data-se-etat={e} style={calme ? undefined : { '--i': Math.min(i, 8) }}>
                {ouvrable ? <button type="button" className="se-art-btn" onClick={() => { setSuite(false); setIci(i); setVue('article'); }} data-se-ouvrir={i}>{corps}</button> : <div className="se-art-btn is-fixe">{corps}</div>}
                {reglable(x) ? <button type="button" role="checkbox" aria-checked={coches.includes(x.id)} aria-label={tr('sr.cocher', { n: i + 1 })} className="sr-coche" onClick={() => setCoches((l) => (l.includes(x.id) ? l.filter((y) => y !== x.id) : [...l, x.id]))} data-sr-coche={i}><i aria-hidden="true">{coches.includes(x.id) ? <Glyphe nom="check" taille={16}/> : null}</i></button> : null}
                <Puces i={i} exceptions={x.phase ? [] : exceptionsDe(x, generalDe(x))} nomCompte={nomDe} onRetour={reglable(x) && !retraite ? () => poserSur([x.id], (o) => commeLesAutres(o)) : null}/>
                {/* (23 déc., photos-en-vrac) LE PRIX, saisi dans la grille (le plus vite) : SA saisie, jamais devinée. */}
                {ouvrable ? <div className="se-art-pied"><label className="se-art-prix"><input type="text" inputMode="decimal" autoComplete="off" value={(x.champs && x.champs.prix) || ''} placeholder="0"
                  onChange={(ev) => { const v = ev.target.value.replace(/[^\d.,]/g, ''); changerArt(i, (o0) => { const m = { ...o0.marques }; delete m.prix; const o = { ...o0, prixPar: 'saisi', prixRegle: null, maj: Date.now() }; return { ...o, champs: { ...o.champs, prix: v }, marques: m }; }); }}
                  aria-label={tr('se.prixGrille', { n: i + 1 })} data-se-prix-grille={i}/><span aria-hidden="true">€</span></label>{flecheRefaire(i, '', titre)}</div> : null}
              </li>);
          })}
        </ol>
        </div></div>
      </div>) : null}

      {vue === 'programmer' && typeof M.extSait === 'function' && M.extSait('publierprog') === 'retard' ? <p className="se-raison se-marge" role="status" data-se-prog-maj="">{tr('se.prog.majExt')}</p> : null}
      {vue === 'programmer' ? <ProgrammerVue n={nProgrammables} titres={listeProg.map((x) => x.champs && x.champs.titre)} compte={nomCompte} maintenant={horloge} onPlan={setPlan}/> : null}
      {vue === 'file' ? <FileProgrammee taches={fileT} id={progId} maintenant={horloge} titreDe={titreTache} occupe={occupe}
        onAnnuler={(cles) => geste('annuler', cles)} onMaintenant={(cles) => geste('maintenant', cles)} onContinuer={(cles) => geste('continuer', cles)}/> : null}
      {vue === 'article' && a ? (<div key={'relu-' + sens} className={'se-corps' + (sens ? ' se-entre' : '')} data-se-relu={ici}>
        <div className="se-relu-tete"><button type="button" className="se-retour" onClick={() => { setSuite(false); setIci(-1); setVue('grille'); }} data-se-retour=""><Glyphe nom="chevron" taille={14}/><span>{tr('se.retour')}</span></button></div>
        {a.photos.map((ip) => { const p = photos[ip]; return p && p.img ? <AvantApres key={p.cle} avant={p.src} apres={p.img} fond={p.fond}/> : null; }).slice(0, 1)}
        {/* (22 déc., annonce-complete) La couverture se CHOISIT : un toucher sur une autre photo la met en premier (Vinted montre la 1re). */}
        {a.photos.length > 1 ? <div className="se-mini" data-se-couvertures="">{a.photos.slice(1).map((ip) => { const p = photos[ip]; return p ? <button key={p.cle} type="button" className="se-couv" onClick={() => enCouverture(ip)} aria-label={tr('se.couverture')} data-se-couv={ip}><img src={p.vigImg || p.vig} alt="" loading="lazy"/></button> : null; })}</div> : null}
        {/* (1er janv.) La catégorie lue mais pas prouvée : PROPOSÉE, un toucher (avant : l'arbre entier à parcourir pour chaque article). */}
        {!a.champs.categorie && (a.catProposees || []).length ? <div className="se-cats" role="group" aria-label={tr('na.pret.categorie')} data-se-cats={a.catProposees.length}><b>{tr('na.pret.categorie')}</b>
          {a.catProposees.map((c) => { const l = String(c).split(/\s*[>›]\s*/); const f = CV.feuilleDe(c); return <button key={c} type="button" onClick={() => poserPlusieurs({ categorie: c, catalogId: f ? String(f.id) : '' })} data-se-cat={c}>
            <span><b>{l[l.length - 1]}</b><small>{l.slice(0, -1).join(' › ')}</small></span><i className="se-cats-rond" aria-hidden="true"/></button>; })}</div> : null}
        <p className="se-par" data-se-par={a.mode}><Glyphe nom="spark" taille={14}/><span>{tr(a.mode === 'ia' ? 'se.parIa' : 'se.parRegles')}</span></p>
        {a.mode !== 'ia' && iaHorsOffre() ? <BoutonIaHorsOffre ecran="serie"/>
          : a.mode === 'ia' ? null : <Pourquoi attrs={{ 'data-se-pourquoi-ia': a.mode === 'ia' ? 'ia' : 'regles' }}>{tr(a.mode === 'ia' ? 'av.pourquoi' : 'av.pourquoiSans')}</Pourquoi>}
        <p className="se-refaire-l"><span>{tr('na.champ.titre')}</span>{flecheRefaire(ici, 'titre', tr('na.champ.titre'))}</p>
        <div className="se-titre-prop">
          <Proposition cle="titre" propose={a.edite.titre ? '' : a.champs.titre || ''} par={a.mode} valeur={a.champs.titre || ''} edite={!!a.edite.titre} onEditer={() => changerArt(ici, (o) => ({ ...o, edite: { ...o.edite, titre: true } }))} onChange={(x) => poser('titre', x)}/>
          {a.champs.titre && !a.edite.titre ? (a.marques.titre === 'verifier' ? <button type="button" className="se-accepter" onClick={accepterTitre} data-se-accepter="titre"><Glyphe nom="check" taille={16}/><span>{tr('se.accepterTitre')}</span></button>
            : <p className="se-accepte" data-se-accepte="titre"><Glyphe nom="check" taille={14}/><span>{tr('se.titreAccepte')}</span></p>) : null}
        </div>
        <p className="se-refaire-l"><span>{tr('na.champ.description')}</span>{flecheRefaire(ici, 'description', tr('na.champ.description'))}</p>
        <div className="se-titre-prop se-desc-prop">
          <Proposition cle="description" long propose={a.edite.description ? '' : a.champs.description || ''} par={a.descPar === 'ia' ? 'ia' : a.mode} valeur={a.champs.description || ''} edite={!!a.edite.description} onEditer={() => changerArt(ici, (o) => ({ ...o, edite: { ...o.edite, description: true } }))} onChange={(x) => poser('description', x)}/>
          {a.champs.description && !a.edite.description ? (a.marques.description === 'verifier' ? <button type="button" className="se-accepter" onClick={accepterDesc} data-se-accepter="description"><Glyphe nom="check" taille={16}/><span>{tr('se.accepterDesc')}</span></button>
            : <p className="se-accepte" data-se-accepte="description"><Glyphe nom="check" taille={14}/><span>{tr('se.descAcceptee')}</span></p>) : null}
        </div>
        {a.etatIA ? <ChoixEtatIA titre={tr('etatia.article')} valeur={a.etatIA} onChange={choisirArticle} onComme={() => choisirArticle(null)} attrs={{ 'data-se-etat-ia': 'article' }}/>
          : <button type="button" className="se-accepter" onClick={() => choisirArticle(etatIADe(null))} data-se-etat-ouvrir=""><Glyphe nom="spark" taille={16}/><span>{tr('etatia.article')}</span></button>}
        <RepereDefaut defautsVus={a.defautsVus} etatIA={etatIADe(a)}/>
        {etatIADe(a).mode === 'toujours' ? null : <CarteDefauts defauts={a.defautsVus || []} photos={a.photos.map((ip) => photos[ip] && (photos[ip].vig || photos[ip].src))} onDecider={deciderUnDefaut}/>}
        <ChampsDetails M={M} v={a.champs} poser={poser} poserPlusieurs={poserPlusieurs} marques={a.marques} vu={vu} actif={ouverte} marqueAConfirmer={a.marqueAC || ''} rb={{ refaire: (k) => refaire(ici, k), peutRefaire: (k) => !refait && ['marque', 'taille', 'etat', 'categorie', 'couleur', 'matiere'].includes(k) }}/>
        {a.mode === 'ia' ? <IaClair lieu="annonce"/> : null}
        <ChampsPrix v={a.champs} poser={poser} marques={a.marques} vu={vu}/>
        {a.prixPar === 'ia' && a.prixRaison ? <p className="se-note" data-ms-prix-raison=""><Glyphe nom="spark" taille={12}/> {a.prixRaison}</p> : null}
        <div className="ms-pourtous" data-ms-dest-article={destinationDe(a, tous)}>
          <div className="ms-pourtous-tete"><b>{tr('pmasse.dest.libelleUn')}</b></div>
          <Destination valeur={destinationDe(a, tous)} onChange={(k) => changerArt(ici, { destination: k, quand: 0, maj: Date.now() })}/>
          {sitesOuverts.length > 1 ? <ChoixSites valeur={sitesDe(a, sitesTous)} deux={deuxOuverts} onChange={(l) => changerArt(ici, { sites: l, maj: Date.now() })}/> : null}
        </div>
        {reglable(a) ? <><button type="button" className="se-accepter" onClick={() => setRegles([a.id])} data-sr-ouvrir-un={ici}><Glyphe nom="curseurs" taille={16}/><span>{tr('sr.ouvrirUn')}</span></button>
          <Puces i={ici} exceptions={exceptionsDe(a, generalDe(a))} nomCompte={nomDe} onRetour={retraite ? null : () => poserSur([a.id], (o) => commeLesAutres(o))}/></> : null}
        <section className="ms-studio" data-ms-studio="article" aria-label={tr('pmasse.studio.titre')}>
          <div className="ms-studio-tete"><span><b>{tr('pmasse.studio.titre')}</b><small>{retraite ? tr('pmasse.studio.encours', { fait: retraite.fait, total: retraite.total }) : tr('pmasse.studio.sous')}</small></span></div>
          {/* (31 déc., revue, constat 17) Le comparateur « avant / après » est en tête de l'article : plus de seconde paire de vignettes ici. */}
          {photos[a.photos[0]] && photos[a.photos[0]].avert === 'detourage' ? <p className="ms-studio-avert" data-ms-studio-rate=""><Glyphe nom="info" taille={14}/>{tr('pmasse.studio.rate')}</p> : null}
          <GalerieFonds fonds={fondsGalerie} valeur={a.fond || (reglage.fondPropre ? reglage.fond : 'origine')} onChange={(k) => { if (!retraite) changerFond(ici, k); }} attrs={{ 'data-ms-fonds': 'article' }}/>
        </section>
      </div>) : null}
    </Feuille>
    {feuillePrix ? <PrixAConfirmer ouverte={!!feuillePrix} verbe={tous}
      lignes={articles.filter((x) => feuillePrix.ids.includes(x.id)).map((x) => { const p0 = photos[x.photos[0]] || {}; return { id: x.id, titre: (x.champs && x.champs.titre) || tr('se.articleN', { n: articles.indexOf(x) + 1 }), img: p0.vigImg || p0.vig, prix: (x.champs && x.champs.prix) || '', par: x.prixPar === 'ia' ? 'ia' : 'regle', raison: x.prixRaison || '' }; })}
      onPrix={(id, v) => { const i = refArts.current.findIndex((x) => x.id === id); if (i >= 0) changerArt(i, (o) => ({ ...o, champs: { ...o.champs, prix: v }, maj: Date.now() })); }}
      onOui={(ids) => { const pl = feuillePrix.pl; setFeuillePrix(null); setTimeout(() => toutPublier(pl, ids), 0); }}
      onFermer={() => setFeuillePrix(null)}/> : null}
    {regles ? <FeuilleRegles articles={articles.filter((x) => regles.includes(x.id))} general={generalDe} comptes={comptes || []} deuxSites={deuxOuverts} fonds={fondsGalerie} nomCompte={nomDe} visibleFerme={visibleFerme}
      onFermer={() => setRegles(null)} onPoser={(choix) => { const ids = regles; setRegles(null); setCoches([]); poserSur(ids, (o) => poserRegles(o, choix).article); setDit(tr('sr.posees', { n: ids.length })); }}/> : null}
    {modeles ? <React.Suspense fallback={null}><ModelesAnnonce M={M} ouverte={modeles} onFermer={() => setModeles(false)}/></React.Suspense> : null}
    </>
  );
}
