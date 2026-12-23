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
import { Feuille, Bouton, Glyphe, Interrupteur, Pourquoi } from '../natif/index.js';
import { titreVinted, descriptionVinted, texteAPublier, motsDeLigne, motsCles, ligneMotsCles } from '../publier/annonceVinted.js';
import SuggestionChrome from '../publier/SuggestionChrome.jsx';
import { CLE_SUGGESTION_CHROME, noterIA } from '../publier/suggestionChrome.js';
import { tr } from '../i18n/index.js';
import { iaHorsOffre, BoutonIaHorsOffre } from '../abonnement/IaHorsOffre.jsx';   // (23 déc.) l'IA hors offre : visible, éteinte, la raison
import { articlesDepuisPhotos, basculerLien, lierAPrecedente, etatArticle, compter, lotPublication } from './serie.js';
import { traiterPhoto, vignette, lireFichier } from './traitement.js';
import { FondPropre, lireReglageSerie } from './FondPropre.jsx';
import { analyserArticle, moteurAnalyse } from './analyse.js';
import { ChampsDetails, ChampsPrix, Proposition } from '../enAttente/FicheGuidee.jsx';
import { filigraneIci } from '../abonnement/filigraneOffre.js';
import { mouvementReduit } from '../natif/outils.js';
import { ProgrammerVue, FileProgrammee } from './Programmer.jsx';   // (22 déc., publication-programmee)
import { progDemande, tachesProgrammees } from './programme.js';
import { cleNum } from '../ebay/skuLot.js';   // (22 déc., train ext 11) l'identité d'un N° (§5 : « 007 » = « 7 », B007 = B7)
import '../enAttente/fiche-guidee.css';
import './serie.css';
// (23 déc., photos-en-vrac) « Photos en vrac » : l'analyse qui range les photos par article, sa validation, le brouillon de l'appareil.
import Vrac from './vrac/Vrac.jsx';
import { reprendre as reprendreBrouillon, garderEtat as garderBrouillon, garderPhoto as garderPhotoBrouillon, effacerBrouillon, lireEtat as lireBrouillon } from './vrac/brouillon.js';

const rendre = () => new Promise((ok) => setTimeout(ok, 0));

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
  const [vue, setVue] = React.useState('photos');          // 'photos' · 'grille' · 'article'
  const [photos, setPhotos] = React.useState([]);          // { cle, src, vig, etat, img, vigImg, lumiere, fond, avert }
  const [liens, setLiens] = React.useState([]);
  const [reglage, setReglage] = React.useState(lireReglageSerie);   // SON dernier choix (cet appareil), éteint par défaut
  const [articles, setArticles] = React.useState([]);
  const [ici, setIci] = React.useState(-1);                // l'article relu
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
  const refPhotos = React.useRef([]); refPhotos.current = photos;
  const refArts = React.useRef([]); refArts.current = articles;
  const refStop = React.useRef(false);
  React.useEffect(() => () => { refStop.current = true; }, []);
  // Une autre vue repart de SON haut (la grille montre sa progression, l'article sa photo) ; revenir d'un article
  // remet CET article sous les yeux dans la grille.
  const refHaut = React.useRef(null); const refVue = React.useRef(vue);
  // (22 déc.) La hauteur RÉELLE de la barre du bas ⇒ --se-pied (la marge sous la grille) ; suivie quand la barre change.
  React.useEffect(() => {
    const f = refHaut.current && refHaut.current.closest('.n-feuille'); const p = f && f.querySelector('.n-feuille-pied');
    if (!f || !p || typeof ResizeObserver === 'undefined') return undefined;
    const poser = () => f.style.setProperty('--se-pied', Math.ceil(p.getBoundingClientRect().height) + 'px');
    poser(); const ro = new ResizeObserver(poser); ro.observe(p); return () => ro.disconnect();
  }, [vue, ouverte]);
  React.useEffect(() => {
    const avant = refVue.current; refVue.current = vue; if (avant === vue || !refHaut.current) return;
    let el = refHaut.current.parentElement;
    while (el && !(el.scrollHeight > el.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowY))) el = el.parentElement;
    const tuile = vue === 'grille' && avant === 'article' ? document.querySelector(`[data-se-art="${ici}"]`) : null;
    if (tuile) tuile.scrollIntoView({ block: 'center' }); else if (el) el.scrollTop = 0;
  }, [vue]); // eslint-disable-line react-hooks/exhaustive-deps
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
    if (!A || (vue !== 'photos' && vue !== 'file')) return undefined;
    relireFile();
    const v = () => { if (document.visibilityState === 'visible') relireFile(); };
    const e = (ev) => { const x = ev && ev.detail; if (x && x.quoi === 'aussifile') relireFile(); };
    const t = vue === 'file' ? setInterval(relireFile, 30000) : null;
    document.addEventListener('visibilitychange', v); window.addEventListener('vrm:ext', e);
    return () => { if (t) clearInterval(t); document.removeEventListener('visibilitychange', v); window.removeEventListener('vrm:ext', e); };
  }, [A, vue, relireFile]);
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
      if (!vivant) return;
      const b = e && Array.isArray(e.cles) && e.cles.length ? { n: e.cles.length, phase: e.phase } : null;
      setBrouillon(b);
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
      lancer(articlesDepuisPhotos(ph.length, li), Array.isArray(r.etat.articles) && r.photos.length === r.etat.cles.length ? r.etat.articles : null);
      return;
    }
    setVrac({ reprise: r }); setVue('vrac'); setPiedVrac(null);
  };
  // La validation : les groupes deviennent la série (l'ordre, la principale en tête, « même article »), puis le parcours de chaque article.
  const depuisVrac = ({ photos: ph0, liens: li }) => {
    const ph = ph0.map((p) => ({ cle: p.cle, fichier: p.fichier, vig: p.vig, etat: 'attente' }));
    refVrac.current = true; refPhotos.current = ph; setPhotos(ph); setLiens(li); setVrac(null); setPiedVrac(null);
    garderBrouillon({ phase: 'serie', cles: ph.map((p) => p.cle), liens: li, articles: null });
    lancer(articlesDepuisPhotos(ph.length, li));
  };
  // Ses saisies (prix, titres, envois) suivent dans le brouillon ; tout envoyé ⇒ le brouillon s'efface.
  React.useEffect(() => {
    if (!refVrac.current || !articles.length) return undefined;
    const t = setTimeout(() => {
      if (articles.every((x) => x.envoye)) { effacerBrouillon(); return; }
      garderBrouillon({ phase: 'serie', cles: refPhotos.current.map((p) => p.cle), liens, articles: articles.map((x) => (x.phase ? null : { champs: x.champs, marques: x.marques, edite: x.edite, envoye: !!x.envoye, numero: x.numero || '', descPar: x.descPar || '', mode: x.mode || '', marqueAC: x.marqueAC || '' })) });
    }, 400);
    return () => clearTimeout(t);
  }, [articles]); // eslint-disable-line react-hooks/exhaustive-deps
  const retirer = (i) => { setPhotos((l) => l.filter((_, k) => k !== i)); setLiens((l) => { const n = l.slice(); n.splice(i, 1); if (n.length) n[0] = false; return n; }); };
  const groupes = articlesDepuisPhotos(photos.length, liens);

  // ── 2. LE TRAITEMENT + L'ANALYSE (une photo à la fois, la main rendue entre deux : 100 photos sans geler l'écran) ──
  // (23 déc., photos-en-vrac) `gs` : les articles décidés (le vrac validé, ou le brouillon repris) ; `reprise` : SES saisies gardées
  // (un article envoyé n'est ni retraité ni renvoyé ; un article déjà rempli n'est pas réanalysé).
  const lancer = async (gs = null, reprise = null) => {
    refStop.current = false;
    const groupesL = Array.isArray(gs) ? gs : groupes;
    const arts = groupesL.map((g, i) => ({ cle: 'a' + i, photos: g.photos, phase: 'attente', champs: {}, marques: {}, mode: '', edite: {} }));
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
      if (sv && sv.envoye) { changerArt(ia, { ...sv, phase: undefined }); fait += arts[ia].photos.length; setProg({ fait, total }); continue; }
      changerArt(ia, { phase: 'traitement' });
      for (const ip of arts[ia].photos) {
        if (refStop.current) return;
        changerPhoto(ip, { etat: 'traitement' });
        let p = refPhotos.current[ip];
        if (!p.src && p.fichier) { const src = await lireFichier(p.fichier); if (src) { changerPhoto(ip, { src }); p = { ...p, src }; } }
        let r = null; try { r = p.src ? await traiterPhoto(p.src, reglage) : null; } catch (_) { r = null; }
        if (r && r.ok) { const vigImg = await vignette(r.img); changerPhoto(ip, { etat: 'fait', img: r.img, vigImg, lumiere: r.lumiere, fond: r.fond, avert: r.avertissement || '' }); }
        else changerPhoto(ip, { etat: 'erreur' });
        fait++; setProg({ fait, total });
        await rendre();
      }
      if (sv && sv.champs && Object.keys(sv.champs).length) { changerArt(ia, { ...sv, phase: undefined }); plans.push({ id: ia, plan: null }); await rendre(); continue; }
      changerArt(ia, { phase: 'analyse' });
      const couv = refPhotos.current[arts[ia].photos[0]];
      let an = null; try { an = await analyserArticle({ couverture: couv && couv.src, photos: arts[ia].photos.map((ip) => refPhotos.current[ip] && refPhotos.current[ip].src).filter(Boolean), mode, fiches, feuilles, M }); } catch (_) { an = null; }
      plans.push({ id: ia, plan: an && an.plan ? an.plan : null });
      changerArt(ia, (a) => ({ ...a, phase: undefined, mode: an ? an.mode : 'regles', champs: { ...((an && an.champs) || {}) }, marques: { ...((an && an.marques) || {}) }, descPar: an && an.descPar ? an.descPar : '', marqueAC: an && an.marqueAConfirmer ? an.marqueAConfirmer : '' }));
      await rendre();
    }
    try { const { bilanSerie } = await import('../publier/autonomie.js'); const b = bilanSerie(plans);
      for (const x of b.aRevoir) changerArt(x.id, (o) => ({ ...o, question: x.question }));
      if (b.notification) { const txt = tr('na.serie.aRevoir', { n: b.prets.length, k: b.notification.n }); setDit(txt);
        try { if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) new Notification('VRM', { body: txt, tag: 'vrm-serie' }); } catch (_) {} } } catch (_) {}
    setProg((p) => (p ? { ...p, fini: true } : p));
  };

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
  const poser = (k, x) => changerArt(ici, (o) => { const m = { ...o.marques }; delete m[k]; const champs = { ...o.champs, [k]: x }; return k === 'titre' || k === 'description' ? { ...o, champs, marques: m } : suivre(o, champs, m); });
  const poserPlusieurs = (obj) => changerArt(ici, (o) => { const m = { ...o.marques }; for (const k of Object.keys(obj)) delete m[k]; return suivre(o, { ...o.champs, ...obj }, m); });
  const accepterDesc = () => changerArt(ici, (o) => ({ ...o, marques: { ...o.marques, description: 'sur' } }));
  const enCouverture = (ip) => changerArt(ici, (o) => ({ ...o, photos: [ip, ...o.photos.filter((x) => x !== ip)] }));
  const vu = (k) => changerArt(ici, (o) => (o.marques[k] === 'verifier' ? { ...o, marques: { ...o.marques, [k]: 'sur' } } : o));
  const accepterTitre = () => changerArt(ici, (o) => ({ ...o, marques: { ...o.marques, titre: 'sur' } }));
  const valider = () => { changerArt(ici, (o) => ({ ...o, marques: Object.fromEntries(Object.keys(o.marques).map((k) => [k, 'sur'])) })); setIci(-1); setVue('grille'); };

  // ── 4. « TOUT PUBLIER » : les prêts, dans la place de la file ; un N° chacun ; maintenant ou plus tard ──
  const c = compter(articles);
  // `pl` (22 déc.) : SON plan de programmation (src/serie/programme.js `planifier`) — chaque article part à SON heure, sans
  // attendre le robot (SON « Programmer » vaut son accord), au nom du compte choisi ; sans `pl` : maintenant (ou « plus tard »).
  const toutPublier = async (pl = null) => {
    if (envoi) return;
    if (!compte) { setDit(tr('se.pasDeCompte')); return; }
    // (22 déc.) Resté longtemps sur l'aperçu : une heure déjà (presque) passée n'est plus SON heure ⇒ rien n'est écrit, c'est dit.
    if (pl && !(Number(pl.heures && pl.heures[0]) >= Date.now() + 30000)) { setDit(tr('se.prog.raison.trop-tot')); setHorloge(Date.now()); return; }
    setEnvoi(true); setDit('');
    try {
      const { lireFileAussi, mettreEnFileAussi } = await import('../enAttente/fileAussiApp.js');
      const { FA_MAX } = await import('../enAttente/fileAussi.js');
      const { demandesFile, modeCompte } = await import('../atelier/publier.js');
      const jobs = await lireFileAussi(M);
      const lot = lotPublication(refArts.current, jobs, FA_MAX);
      if (!lot.envoyer.length) { setDit(tr(lot.raison === 'file-pas-lue' ? 'se.filePasLue' : lot.raison === 'file-pleine' ? 'se.filePleine' : 'se.rienPret')); return; }
      let verdict = null;
      try { if (typeof M.verdictSerie === 'function') verdict = M.verdictSerie(compte); else { const { agirMaintenant } = await import('../agir/porte.js'); verdict = agirMaintenant('vinted', compte, 'publierfile', ''); } } catch (_) { verdict = null; }
      const mode = modeCompte('vinted', verdict);
      if (!mode) { setDit(tr('se.porte')); return; }
      let marquer = true; try { marquer = filigraneIci().ok && (M.load ? M.load('vrm_marquer_photos', true) !== false : true); } catch (_) { marquer = false; }
      const cle = M.cleNum || ((v) => String(v == null ? '' : v).trim().toUpperCase());
      const demandes = []; const poses = [];
      for (const art of lot.envoyer) {
        const i = refArts.current.indexOf(art);
        const imgs = art.photos.map((ip) => refPhotos.current[ip]).filter((p) => p && p.img).map((p) => p.img);
        const v = art.champs;
        const r = await M.creerArticleEnAttente({ titre: v.titre, marque: v.marque, description: texteAPublier(v.description, motsDeLigne(v.motsCles)), prix: v.prix, site: 'vinted', compte, photos: imgs, marquer, photosDe: marquer ? async () => null : null });
        if (!r || !r.ok) { setDit(tr('ea.refus.' + ((r && r.raison) || 'numeros'))); break; }
        const ch = { modele: v.modele || '', marque: v.marque || '', taille: v.taille || '', etat: v.etat || '', couleurs: [v.couleur, v.couleur2].filter(Boolean), matieres: v.matiere ? [v.matiere] : [], categorie: v.categorie || '', catalogId: v.catalogId || '', ...(v.defauts ? { defauts: v.defauts } : {}), ...(v.mesures ? { mesures: v.mesures } : {}), ...(v.motsCles ? { motsCles: v.motsCles } : {}), ...(['petit', 'moyen', 'grand'].includes(v.colis) ? { colis: v.colis } : {}), serie: { fond: reglage.fondPropre ? reglage.fond : '', preset: reglage.fondPropre ? reglage.preset : '' } , ...(v.choixVinted && typeof v.choixVinted === 'object' ? { choixVinted: v.choixVinted } : {}) };
        let fiche = r.fiche; try { if (fiche && fiche.id && typeof M.modifierArticleEnAttente === 'function' && M.modifierArticleEnAttente(fiche.id, ch)) fiche = { ...fiche, ...ch }; } catch (_) {}
        // Les ORIGINAUX gardés dans le dossier de l'article (jamais publiés : hors de `depot.photos`).
        try { const orig = art.photos.map((ip, k) => ({ id: fiche.id + '-orig-' + k, img: refPhotos.current[ip].src, at: fiche.creeAt })); if (typeof M.garderOriginaux === 'function') await M.garderOriginaux(r.numero, orig); else if (M.STUDIO_BASE) { const { ajouterPhotosDossier } = await import('../studioPhoto.js'); await ajouterPhotosDossier(M.STUDIO_BASE, cle(r.numero), r.numero, orig); } } catch (_) {}
        const dem = demandesFile({ fiche, choix: { vinted: compte }, taches: jobs || {}, avant: {}, cle, attendre: mode === 'plustard' && !pl ? { vinted: true } : {} });
        if (pl) { const k = poses.length; for (const d of dem) d.prog = progDemande(pl.heures[k], pl.ecarts[k], pl.fin, pl.id); }
        demandes.push(...dem);
        poses.push({ i, numero: r.numero });
      }
      if (demandes.length) {
        const w = await mettreEnFileAussi(M, demandes);
        if (!w || !w.ok) { setDit(tr('se.fileRatee')); return; }
      }
      for (const p of poses) changerArt(p.i, { envoye: true, numero: p.numero, ...(pl ? { prog: true } : {}) });
      if (pl && poses.length) { setProgId(pl.id); setVue('file'); setDit(tr('se.prog.fait', { n: poses.length }) + (lot.restent ? ' ' + tr('se.restent', { n: lot.restent }) : '')); return; }
      setDit(tr(mode === 'ok' ? 'se.envoyes' : 'se.enregistres', { n: poses.length }) + (lot.restent ? ' ' + tr('se.restent', { n: lot.restent }) : ''));
    } finally { setEnvoi(false); }
  };

  // ── LE RENDU ──
  if (!offre.ok) {
    return (
      <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('se.titre')} detente="auto" attrs={{ 'data-se': '', 'data-se-offre': offre.raison || '' }}>
        <div className="se-offre"><Glyphe nom="info" taille={18}/><p>{tr(offre.raison === 'offre' ? 'se.offre' : 'se.offrePasSu')}</p></div>
      </Feuille>);
  }
  const calme = mouvementReduit();
  const nPhotos = photos.length, nArts = groupes.length;
  const enCours = prog && !prog.fini;
  const nProg = fileT ? tachesProgrammees(fileT, horloge).filter((x) => ['programmee', 'attend', 'plage'].includes(x.etat)).length : 0;
  const nomCompte = ((comptes || []).find((x) => x.uid === compte) || {}).login || compte;
  const titreTache = (j) => { const x = articles.find((y) => y.numero && cleNum(y.numero) === cleNum(j.numero)); return ((x && x.champs && x.champs.titre) || tr('se.prog.numero', { n: j.numero })) + (x ? ' · N° ' + j.numero : ''); };
  let pied = null;
  // (23 déc., photos-en-vrac) Le geste principal est « Ranger par article » (l'analyse) ; « Une photo = un article » reste à côté.
  const avecFichiers = nPhotos >= 2 && photos.every((p) => p.fichier);
  if (vue === 'photos') pied = choixNouvelles ? null : <div className="se-pied-duo">
    {nPhotos ? <Bouton variante={avecFichiers ? 'teinte' : 'plein'} large={!avecFichiers} indisponible={!nPhotos || lecture > 0} raison={tr(lecture ? 'se.lecture' : 'se.choisirAvant')} icone={<Glyphe nom="check" taille={18}/>} onClick={lancer} attrs={{ 'data-se-lancer': String(nArts) }}>{avecFichiers ? tr('se.vrac.unParUn') : tr('se.preparer', { n: nArts })}</Bouton> : null}
    {avecFichiers || !nPhotos ? <Bouton variante="plein" large indisponible={!avecFichiers || lecture > 0} raison={tr(lecture ? 'se.lecture' : 'se.choisirAvant')} icone={<Glyphe nom="grid" taille={18}/>} onClick={() => commencerVrac(photos.map((p) => p.fichier))} attrs={{ 'data-se-vrac': String(nPhotos) }}>{tr('se.vrac.regrouper')}</Bouton> : null}
  </div>;
  else if (vue === 'vrac') pied = piedVrac;
  else if (vue === 'grille') pied = <>
    {dit ? <p className="se-dit" role="status" data-se-dit="">{dit}</p> : null}
    <div className="se-pied-duo">
      {c.pret && !enCours ? <Bouton variante="teinte" className="se-programmer" indisponible={envoi} raison={tr('se.attendre')} icone={<Glyphe nom="calendar" taille={18}/>} onClick={() => { setPlan(null); setDit(''); setHorloge(Date.now()); setVue('programmer'); }} attrs={{ 'data-se-ouvrir-prog': String(c.pret) }}>{tr('se.prog.ouvrir')}</Bouton> : null}
      <Bouton variante="plein" large className="se-publier" chargement={envoi} indisponible={!c.pret || enCours} raison={tr(enCours ? 'se.attendre' : 'se.aucunPret')} icone={<Glyphe nom="send" taille={18}/>} onClick={() => toutPublier()} attrs={{ 'data-se-publier': String(c.pret) }}>{tr('se.toutPublier', { n: c.pret })}</Bouton>
    </div></>;
  else if (vue === 'programmer') pied = <>
    {dit ? <p className="se-dit" role="status" data-se-dit="">{dit}</p> : null}
    <Bouton variante="plein" large className="se-publier" chargement={envoi} indisponible={!plan || !c.pret} raison={tr('se.prog.choisirAvant')} icone={<Glyphe nom="calendar" taille={18}/>}
      onClick={() => plan && toutPublier({ ...plan, id: 'p' + Date.now().toString(36) })} attrs={{ 'data-se-programmer-ok': plan ? String(plan.heures.length) : '0' }}>{tr('se.prog.valider', { n: c.pret })}</Bouton></>;
  else if (vue === 'file') pied = <>
    {dit ? <p className="se-dit" role="status" data-se-dit="">{dit}</p> : null}
    {articles.length ? <Bouton variante="teinte" large icone={<Glyphe nom="grid" taille={18}/>} onClick={() => { setDit(''); setVue('grille'); }} attrs={{ 'data-se-file-retour': '' }}>{tr('se.retour')}</Bouton> : null}</>;
  else if (vue === 'article' && a) pied = <Bouton variante="plein" large icone={<Glyphe nom="check" taille={18}/>} onClick={valider} attrs={{ 'data-se-valider': '' }}>{tr('se.valider')}</Bouton>;

  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={vue === 'article' && a ? tr('se.articleN', { n: ici + 1 }) : vue === 'programmer' ? tr('se.prog.titre') : vue === 'file' ? tr('se.prog.fileTitre') : tr('se.titre')} detente="pleine" pied={pied}
      attrs={{ 'data-se': '', 'data-se-vue': vue, 'data-se-calme': calme ? '1' : undefined }}>
      <span ref={refHaut} className="se-haut" aria-hidden="true"/>
      {vue === 'vrac' && vrac ? <Vrac key={vrac.reprise ? 'reprise' : 'neuf'} fichiers={vrac.fichiers || null} reprise={vrac.reprise || null} onValider={depuisVrac} onPied={setPiedVrac}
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
        {nPhotos ? <p className="se-note">{tr('se.local')}</p> : null}
      </div>) : null}

      {vue === 'grille' ? (<div className="se-corps">
        {prog ? <div className="se-prog" data-se-prog={prog.fait + '/' + prog.total} data-se-prog-fini={prog.fini ? '1' : '0'}>
          <p className="se-prog-txt"><b>{prog.fini ? tr('se.progFini', { n: prog.total }) : tr('se.progEnCours', { fait: prog.fait, total: prog.total })}</b>
            <span>{tr('se.etats', { pret: c.pret, verifier: c.verifier, envoye: c.envoye })}</span></p>
          <div className="se-prog-barre" role="progressbar" aria-valuemin={0} aria-valuemax={prog.total} aria-valuenow={prog.fait} aria-label={tr('se.progLib')}><span style={{ width: (prog.total ? (100 * prog.fait) / prog.total : 0) + '%' }}/></div>
        </div> : null}
        {comptes && comptes.length > 1 ? <div className="se-comptes" role="radiogroup" aria-label={tr('se.compteVinted')}>
          {comptes.map((x) => <button key={x.uid} type="button" role="radio" aria-checked={compte === x.uid} className={'se-compte-choix' + (compte === x.uid ? ' is-choisi' : '')} onClick={() => setCompte(x.uid)} data-se-compte-choix={x.uid}>{x.login || x.uid}</button>)}
        </div> : null}
        {ditIA ? <p className="se-note" role="status" data-se-sans-ia="">{ditIA}</p> : null}
        {prog && prog.fini ? <SuggestionChrome M={M} attrs={{ 'data-se-sc': '' }}/> : null}
        <ol className="se-grille" data-se-grille={String(articles.length)}>
          {articles.map((x, i) => {
            const e = etatArticle(x);
            const p0 = photos[x.photos[0]] || {};
            const img = p0.vigImg || p0.vig;
            const titre = (x.champs && x.champs.titre) || tr('se.articleN', { n: i + 1 });
            const ouvrable = !x.phase && !x.envoye;
            const corps = <>
              <span className="se-art-photo">{img ? <img src={img} alt="" loading="lazy" decoding="async"/> : null}{x.phase ? <span className="se-art-rond" aria-hidden="true"/> : null}{x.photos.length > 1 ? <span className="se-art-n">{x.photos.length}</span> : null}</span>
              <span className="se-art-txt"><b>{titre}</b>
                <span className={'se-etat is-' + e} data-se-etat-txt={e}>{tr('se.etat.' + e)}{x.envoye && x.numero ? ' · N° ' + x.numero : ''}</span>
                {x.question && !x.envoye ? <span className="se-question" data-se-question={x.question.type}>{x.question.type === 'etiquette' ? tr('na.pret.etiquette') : x.question.type === 'defaut' ? tr('na.pret.defaut') : tr('na.pret.categorie')}</span> : null}</span></>;
            return (
              <li key={x.cle} className={'se-art is-' + e} data-se-art={i} data-se-etat={e} style={calme ? undefined : { '--i': Math.min(i, 8) }}>
                {ouvrable ? <button type="button" className="se-art-btn" onClick={() => { setIci(i); setVue('article'); }} data-se-ouvrir={i}>{corps}</button> : <div className="se-art-btn is-fixe">{corps}</div>}
                {/* (23 déc., photos-en-vrac) LE PRIX, saisi dans la grille (le plus vite) : SA saisie, jamais devinée. */}
                {ouvrable ? <label className="se-art-prix"><input type="text" inputMode="decimal" autoComplete="off" value={(x.champs && x.champs.prix) || ''} placeholder="0"
                  onChange={(ev) => { const v = ev.target.value.replace(/[^\d.,]/g, ''); changerArt(i, (o) => { const m = { ...o.marques }; delete m.prix; return { ...o, champs: { ...o.champs, prix: v }, marques: m }; }); }}
                  aria-label={tr('se.prixGrille', { n: i + 1 })} data-se-prix-grille={i}/><span aria-hidden="true">€</span></label> : null}
              </li>);
          })}
        </ol>
      </div>) : null}

      {vue === 'programmer' && typeof M.extSait === 'function' && M.extSait('publierprog') === 'retard' ? <p className="se-raison se-marge" role="status" data-se-prog-maj="">{tr('se.prog.majExt')}</p> : null}
      {vue === 'programmer' ? <ProgrammerVue n={c.pret} titres={articles.filter((x) => etatArticle(x) === 'pret').map((x) => x.champs && x.champs.titre)} compte={nomCompte} maintenant={horloge} onPlan={setPlan}/> : null}
      {vue === 'file' ? <FileProgrammee taches={fileT} id={progId} maintenant={horloge} titreDe={titreTache} occupe={occupe}
        onAnnuler={(cles) => geste('annuler', cles)} onMaintenant={(cles) => geste('maintenant', cles)} onContinuer={(cles) => geste('continuer', cles)}/> : null}
      {vue === 'article' && a ? (<div className="se-corps" data-se-relu={ici}>
        <button type="button" className="se-retour" onClick={() => { setIci(-1); setVue('grille'); }} data-se-retour=""><Glyphe nom="chevron" taille={14}/><span>{tr('se.retour')}</span></button>
        {a.photos.map((ip) => { const p = photos[ip]; return p && p.img ? <AvantApres key={p.cle} avant={p.src} apres={p.img} fond={p.fond}/> : null; }).slice(0, 1)}
        {/* (22 déc., annonce-complete) La couverture se CHOISIT : un toucher sur une autre photo la met en premier (Vinted montre la 1re). */}
        {a.photos.length > 1 ? <div className="se-mini" data-se-couvertures="">{a.photos.slice(1).map((ip) => { const p = photos[ip]; return p ? <button key={p.cle} type="button" className="se-couv" onClick={() => enCouverture(ip)} aria-label={tr('se.couverture')} data-se-couv={ip}><img src={p.vigImg || p.vig} alt="" loading="lazy"/></button> : null; })}</div> : null}
        {photos[a.photos[0]] && photos[a.photos[0]].avert === 'detourage' ? <p className="se-note" data-se-avert="detourage">{tr('se.avertDetourage')}</p> : null}
        <p className="se-par" data-se-par={a.mode}><Glyphe nom="spark" taille={14}/><span>{tr(a.mode === 'ia' ? 'se.parIa' : 'se.parRegles')}</span></p>
        {a.mode !== 'ia' && iaHorsOffre() ? <BoutonIaHorsOffre ecran="serie"/>
          : <Pourquoi attrs={{ 'data-se-pourquoi-ia': a.mode === 'ia' ? 'ia' : 'regles' }}>{tr(a.mode === 'ia' ? 'av.pourquoi' : 'av.pourquoiSans')}</Pourquoi>}
        <div className="se-titre-prop">
          <Proposition cle="titre" propose={a.edite.titre ? '' : a.champs.titre || ''} par={a.mode} valeur={a.champs.titre || ''} edite={!!a.edite.titre} onEditer={() => changerArt(ici, (o) => ({ ...o, edite: { ...o.edite, titre: true } }))} onChange={(x) => poser('titre', x)}/>
          {a.champs.titre && !a.edite.titre ? (a.marques.titre === 'verifier' ? <button type="button" className="se-accepter" onClick={accepterTitre} data-se-accepter="titre"><Glyphe nom="check" taille={16}/><span>{tr('se.accepterTitre')}</span></button>
            : <p className="se-accepte" data-se-accepte="titre"><Glyphe nom="check" taille={14}/><span>{tr('se.titreAccepte')}</span></p>) : null}
        </div>
        <div className="se-titre-prop se-desc-prop">
          <Proposition cle="description" long propose={a.edite.description ? '' : a.champs.description || ''} par={a.descPar === 'ia' ? 'ia' : a.mode} valeur={a.champs.description || ''} edite={!!a.edite.description} onEditer={() => changerArt(ici, (o) => ({ ...o, edite: { ...o.edite, description: true } }))} onChange={(x) => poser('description', x)}/>
          {a.champs.description && !a.edite.description ? (a.marques.description === 'verifier' ? <button type="button" className="se-accepter" onClick={accepterDesc} data-se-accepter="description"><Glyphe nom="check" taille={16}/><span>{tr('se.accepterDesc')}</span></button>
            : <p className="se-accepte" data-se-accepte="description"><Glyphe nom="check" taille={14}/><span>{tr('se.descAcceptee')}</span></p>) : null}
        </div>
        <ChampsDetails M={M} v={a.champs} poser={poser} poserPlusieurs={poserPlusieurs} marques={a.marques} vu={vu} actif={ouverte} marqueAConfirmer={a.marqueAC || ''}/>
        <ChampsPrix v={a.champs} poser={poser} marques={a.marques} vu={vu}/>
      </div>) : null}
    </Feuille>
  );
}
