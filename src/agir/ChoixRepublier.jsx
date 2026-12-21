// ═══════════════════════════════════════════════════════════════════════════
// « REPUBLIER » : UN bouton, puis LE CHOIX (14 déc., republier-main-cote ; 15 déc., republier-modes ; 17 déc., republier-simple)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (14 déc.) : « tu as republié et après, je veux que quand tu appuies sur publier, tu choisisses avec l'extension ou à la
// main. Et après, bien sûr, ça te dit si l'extension est connectée, etc. »
// Julien (15 déc.) : « Je veux que dans republier, l'application demande si on veut mettre en brouillon et après on valide à la
// main, ou alors qu'elle fait tout. Donc tu as republié à la main, manuellement, et non pas automatiquement, et dans
// automatiquement tu as soit de en ligne à brouillon ou de en ligne à en ligne. »
// Julien (17 déc.) : « l'accompagnement pour republier est pas ouf […] Fais comme les apps d'iPhone et même comme le style de VRM
// sur l'onglet Ma Journée, des choses simples, sans trop de mots. »
// Partout où VRM propose « Republier », le toucher ouvre CETTE feuille : TROIS chemins, UN écran = UNE décision.
//   1. LE CHOIX — la photo de l'article (ou la pile des articles) en tête, puis les trois chemins :
//      · « À la main » — VRM prépare les photos (filigrane), le texte, le N° ; c'est lui qui publie. Sa règle : `main`.
//      · « Automatique », par l'extension :
//          « En ligne → brouillon » — coffre puis brouillon sur Vinted, et RIEN d'autre : l'ancienne reste en ligne ; il valide
//            ensuite. Part SANS confirmation (rien ne se défait). Porte du geste `republierBrouillon` (5.657 `repubmodes`).
//          « En ligne → en ligne » — la séquence entière, dans CET ordre (§3, jamais inversé) : coffre → brouillon → suppression
//            → mise en ligne après SON délai. Porte du geste `republier`.
//        L'extension ne peut pas agir ⇒ les deux rangées éteintes, la ligne courte ET le geste à faire (`texteRaison`), UNE fois
//        sous le groupe ; jamais un toucher où rien ne se passe. « À la main » reste.
//   2. LA CONFIRMATION (« En ligne → en ligne » seulement) — l'ordre des quatre gestes DESSINÉ (coffre → brouillon → suppression
//      → en ligne), une phrase (« l'ancienne annonce sera supprimée »), « Oui, republier ». Rien ne part avant SON toucher (§3).
//   3. LE SUIVI — chaque article : sa photo, son N°, son ÉTAT RELU dans la file (src/agir/suivi.js : en file · en cours · fait ·
//      refusé + raison · pas sûr), l'heure. « Fait » seulement quand l'extension l'a écrit après la réponse LUE de Vinted —
//      jamais supposé. Tout fini : le bilan calme (« 3 republiés »).
// L'écran 2-3 suppose que l'appelant donne `envoyer(mode)` (la porte, `republierDansApp`) ; sans lui, l'ancien chemin
// `onExtension(mode)` (l'appelant confirme et dit l'issue) reste.
// (18 déc., republier-choix, ext. 5.705 `repubchoix` — Julien : « au moment de la publication, on peut demander à la personne si
// elle veut que VRM publie tout de suite ou alors que passe de brouillon à en ligne ou simplement qu'elle veut republier directement
// brouillon […] et qu'après c'est elle qui le fasse manuellement […] de en ligne à brouillon ») : « Automatique » = UN toucher
// parmi TROIS, au lancement :
//   « Publier tout de suite »   (`auto-vite`)      — la séquence entière, mise en ligne après 45–75 s AU HASARD (jamais fixe) ;
//   « Brouillon, puis en ligne » (`auto-enligne`)  — la séquence entière, mise en ligne après SON délai (comme Vintex) ;
//   « Laisser en brouillon »    (`auto-horsligne`) — coffre → brouillon → suppression, RIEN en ligne : hors ligne jusqu'à ce
//                                                   qu'il publie lui-même le brouillon (dit sur la rangée ET à la confirmation).
//   Les trois suppriment l'ancienne ⇒ chacun passe par la confirmation (l'ordre dessiné, jamais inversé : §3). « vite » et
//   « horsligne » demandent la 5.705 (geste `republierChoix`) : une extension plus ancienne ignorerait le mode — éteintes avec
//   « Mets l'extension à jour ». L'ancienne voie « en ligne → brouillon, tu valides » (l'ancienne restait en ligne) n'est plus
//   proposée ici ; les brouillons qui l'attendent se valident toujours (`BrouillonsAValider`, mode `valider`).
// (20 déc., repub-photos, ext. 5.740 `repubretouches` — Julien, son choix : « retoucher moi-même », « avec les paramètres
// qu'on veut ») LA CONFIRMATION MONTRE LES PHOTOS de chaque article (src/republier/PhotosArticles.jsx) : il peut les retoucher une
// à une (tourner, recadrer, zoomer, déplacer, couleurs), changer l'ordre, en retirer — rien n'est modifié sans qu'il le voie. SON
// plan voyage avec la commande de CET article (`envoyer(mode, plans)` → `republierDansApp`) ; sans geste de sa part, rien ne voyage
// et les photos partent telles que lues. `photos` : { lire(article) → [{k,u}] | null, lirePixels(u), retoucheOk }.
// (20 déc., repub-photos, ext. 5.740 `repubreglages` — Julien : « le panneau complet, comme l'extension ») SOUS LES PHOTOS, SES RÉGLAGES
// (src/republier/ReglagesRepub.jsx) : titre (au début · à la fin · remplacer), prix (− / + %, jamais sous son plancher), délai avant la
// mise en ligne (« brouillon puis en ligne »). Rien par défaut ; ce qu'il change voyage avec CHAQUE commande (`envoyer(mode, plans,
// options)`). `reglages` : { ok } (l'extension sait les envoyer) — absent ⇒ la section n'est pas montrée.
// Le dernier chemin pris est RETENU pour CE lecteur (`vrm_republier_mode`, localStorage, lu sous try) : la rangée porte la coche ;
// la feuille s'ouvre quand même à chaque fois (jamais un choix fait à sa place).
// Audits : scripts/audit-republier-choix.cjs, scripts/audit-republier-modes.cjs, scripts/audit-republier-simple.cjs.
import React from 'react';
import { tr, heure } from '../i18n/index.js';
import { Feuille, Groupe, Rangee, Glyphe, Pourquoi, Bouton, Vignette, Plaque } from '../natif/index.js';
import { useJugerCibles, useSuiviCommande } from './porte.js';
import { PasConnectee, texteRaison } from './Agir.jsx';   // (agir.css porte aussi les styles .vrm-crp-* et .vrm-rs-*)
import { PhotosArticles } from '../republier/PhotosArticles.jsx';
import { cleArticle, planDe, lireRetouches, garderRetouches } from '../republier/photosRepub.js';
import { ReglagesRepub } from '../republier/ReglagesRepub.jsx';   // (20 déc., 5.740 `repubreglages`) le panneau complet : titre, prix, délai
import { REGLAGES_DEF, optionsDe } from '../republier/reglagesRepub.js';

// Le plan d'une feuille de confirmation (App.jsx `Z_CONFIRMATION`) : au-dessus de toute autre feuille.
export const Z_CHOIX_REPUBLIER = 20000;
export const CLE_MODE_REPUBLIER = 'vrm_republier_mode';
const MODES = ['main', 'auto-vite', 'auto-enligne', 'auto-horsligne'];
export function lireModeRepublier() { try { const v = localStorage.getItem(CLE_MODE_REPUBLIER); return MODES.includes(v) ? v : ''; } catch (_) { return ''; } }
function retenirModeRepublier(v) { try { if (MODES.includes(v)) localStorage.setItem(CLE_MODE_REPUBLIER, v); } catch (_) {} }

// L'ORDRE de la séquence entière (CLAUDE.md §3 « Republication ») : dessiné tel quel dans la confirmation. Ne jamais l'inverser.
export const ORDRE_REPUBLIER = Object.freeze(['coffre', 'brouillon', 'suppression', 'enligne']);
const ICONE_ORDRE = { coffre: 'archive', brouillon: 'doc', suppression: 'trash', enligne: 'check' };

// L'état d'UNE annonce dans le suivi : l'issue du dépôt (`parArticle` de `republierDansApp`) puis la vue RELUE de SA commande.
//   'attente' en file · 'pris' en cours · 'fait' · 'refuse' · 'incertain' · 'perimee' · 'passu' (lecture ratée : « — »).
export function etatSuiviRepub(issue, vue) {
  if (!issue) return 'passu';
  if (!issue.cmd) return 'refuse';          // rien n'a été déposé (refusé par la porte, base injoignable) : rien n'est parti
  if (vue === undefined) return 'attente';
  if (vue === null || typeof vue !== 'object' || vue.absente) return 'passu';
  return ['attente', 'pris', 'fait', 'refuse', 'incertain', 'perimee', 'annulee'].includes(vue.etat) ? (vue.etat === 'annulee' ? 'refuse' : vue.etat) : 'refuse';
}
export const suiviRepubTermine = (e) => e === 'fait' || e === 'refuse' || e === 'incertain' || e === 'perimee' || e === 'passu';

const titreDe = (a) => String((a && (a.titre || a.title)) || '');
const numDe = (a) => String((a && (a.numero || a.num)) || '');
const photoDe = (a) => String((a && (a.photo || a.image)) || '');

// La tête de chaque écran : LA photo de l'article (grande) ou la pile des articles choisis.
function TeteArticles({ articles, n }) {
  const l = (Array.isArray(articles) ? articles : []).filter(Boolean);
  if (!l.length) return null;
  if (l.length === 1 && n <= 1) {
    const a = l[0];
    return (
      <div className="vrm-rs-tete" data-rs-tete="1">
        <span className="vrm-rs-photo">{photoDe(a) ? <img src={photoDe(a)} alt="" width="76" height="95" loading="eager" decoding="async" referrerPolicy="no-referrer" draggable="false"/> : <Glyphe nom="image" taille={28}/>}</span>
        <span className="vrm-rs-tete-texte">
          {numDe(a) ? <Plaque numero={numDe(a)}/> : null}
          <span className="vrm-rs-tete-titre">{titreDe(a) || tr('rs.sansTitre')}</span>
        </span>
      </div>);
  }
  const vus = l.slice(0, 4);
  return (
    <div className="vrm-rs-tete" data-rs-tete={String(n)}>
      <span className="vrm-rs-pile" aria-hidden="true">
        {vus.map((a, i) => <span key={(a.compte || '') + ':' + (a.id || i)} className="vrm-rs-pile-photo" style={{ '--rs-i': i }}>{photoDe(a) ? <img src={photoDe(a)} alt="" width="56" height="70" loading="eager" decoding="async" referrerPolicy="no-referrer" draggable="false"/> : <Glyphe nom="image" taille={20}/>}</span>)}
      </span>
      <span className="vrm-rs-tete-texte"><span className="vrm-rs-tete-titre">{tr('rs.articlesN', { n })}</span></span>
    </div>);
}

// L'ordre des quatre gestes, dessiné : quatre ronds reliés, le nom court dessous.
// « Laisser en brouillon » : les trois premiers gestes seulement (rien en ligne).
// Leboncoin (`lbc`) : la copie gardée (sauvegarde), la suppression, la remise en ligne — il n'y a pas de brouillon.
export const ORDRE_REPUBLIER_LBC = Object.freeze(['coffre', 'suppression', 'enligne']);
function OrdreRepublier({ horsLigne = false, lbc = false }) {
  const pas = lbc ? ORDRE_REPUBLIER_LBC : horsLigne ? ORDRE_REPUBLIER.filter((k) => k !== 'enligne') : ORDRE_REPUBLIER;
  return (
    <ol className="vrm-rs-ordre" data-rs-ordre={pas.join(',')} aria-label={tr('rs.ordre.aria')}>
      {pas.map((k, i) => (
        <li key={k} className="vrm-rs-ordre-pas" data-rs-ordre-pas={k}>
          <span className="vrm-rs-ordre-rond" aria-hidden="true"><Glyphe nom={ICONE_ORDRE[k]} taille={20}/></span>
          <span className="vrm-rs-ordre-nom"><span className="vrm-rs-ordre-rang" aria-hidden="true">{i + 1}</span>{tr(`rs.ordre.${k}`)}</span>
        </li>))}
    </ol>);
}

// UNE rangée du suivi : la photo, le N°, le titre, SON état relu (pastille) et l'heure.
function LigneSuivi({ a, issue, mode, onEtat }) {
  const vue = useSuiviCommande(issue && issue.cmd ? issue.cmd : null);
  const e = etatSuiviRepub(issue, vue);
  React.useEffect(() => { if (typeof onEtat === 'function') onEtat(e); }, [e]);   // eslint-disable-line react-hooks/exhaustive-deps
  const quand = vue && typeof vue === 'object' ? (e === 'fait' ? vue.finiLe : e === 'pris' ? vue.prisLe : vue.demandeLe) : null;
  const raison = e === 'refuse' ? String((vue && vue.raison) || (issue && !issue.cmd ? tr('rs.raison.pasParti') : '')).slice(0, 140) : e === 'incertain' ? tr('rs.raison.incertain') : e === 'perimee' ? tr('rs.raison.perimee') : '';
  const motEtat = tr(e === 'fait' && (mode === 'brouillon' || mode === 'horsligne') ? 'rs.etat.brouillon' : `rs.etat.${e}`);
  return (
    <Rangee vignette={<Vignette src={photoDe(a)} alt="" taille={44}/>} titre={titreDe(a) || tr('rs.sansTitre')} plaque={numDe(a) ? <Plaque numero={numDe(a)}/> : null}
      sousTitre={raison} sousLignes={2}
      valeur={<span className="vrm-rs-etat" data-rs-etat={e}>{e === 'fait' ? <Glyphe nom="check" taille={12}/> : null}{motEtat}</span>}
      detailValeur={quand ? heure(quand) : ''}
      attrs={{ 'data-rs-ligne': `${a.compte || ''}:${a.id || ''}`, 'data-rs-ligne-etat': e }}/>);
}

function Suivi({ articles, envoi, mode }) {
  const par = (envoi && Array.isArray(envoi.parArticle)) ? envoi.parArticle : [];
  const cle = (x) => `${x.compte || ''}:${x.id || ''}`;
  const idx = new Map((Array.isArray(articles) ? articles : []).map((a) => [cle(a), a]));
  const lignes = par.map((p) => ({ issue: p, a: idx.get(cle(p)) || { compte: p.compte, id: p.id } }));
  const [etats, setEtats] = React.useState({});
  const total = lignes.length;
  const faits = lignes.filter((l) => etats[cle(l.issue)] === 'fait').length;
  const finis = lignes.filter((l) => suiviRepubTermine(etats[cle(l.issue)])).length;
  const pris = lignes.filter((l) => etats[cle(l.issue)] === 'pris').length;   // pris par l'extension : la barre avance à moitié (aucun « fait » deviné)
  const toutFini = total > 0 && finis === total;
  const titre = !toutFini ? tr('rs.suivi.encours', { f: faits, n: total })
    : faits === total ? tr(mode === 'brouillon' || mode === 'horsligne' ? 'rs.suivi.brouillonsN' : 'rs.suivi.faitsN', { n: total })
    : tr('rs.suivi.faitsSur', { f: faits, n: total });
  return (
    <div className="vrm-rs-suivi" data-rs-suivi={toutFini ? 'fini' : 'encours'} data-rs-faits={`${faits}/${total}`}>
      <div className="vrm-rs-bilan" data-rs-bilan={toutFini ? (faits === total ? 'tout' : 'partiel') : 'encours'}>
        <span className="vrm-rs-bilan-rond" aria-hidden="true">{toutFini && faits === total ? <Glyphe nom="check" taille={26}/> : <Glyphe nom="sync" taille={24}/>}</span>
        <span className="vrm-rs-bilan-titre" role="status" aria-live="polite">{titre}</span>
        <span className="vrm-rs-bilan-barre" aria-hidden="true"><span style={{ width: `${total ? Math.round(((faits + 0.5 * pris) / total) * 100) : 0}%` }}/></span>
        <span className="vrm-rs-bilan-phrase">{tr(toutFini ? (faits === total ? 'rs.suivi.phraseTout' : 'rs.suivi.phrasePartiel') : 'rs.suivi.phraseEncours')}</span>
      </div>
      <Groupe titre={tr('rs.suivi.liste')} niveau={3}>
        {lignes.map((l) => <LigneSuivi key={cle(l.issue)} a={l.a} issue={l.issue} mode={mode} onEtat={(e) => setEtats((p) => (p[cle(l.issue)] === e ? p : { ...p, [cle(l.issue)]: e }))}/>)}
      </Groupe>
      <div className="vrm-crp-pourquoi"><Pourquoi attrs={{ 'data-rs-pourquoi': '' }}><p>{tr('rs.suivi.pourquoi')}</p></Pourquoi></div>
    </div>);
}

// `ext` / `main` : { ok, raison } (la règle de la sélection, texte déjà écrit) · null = pas proposé ici (dit).
// `cibles` : [{ site: 'vinted', compte }] — les comptes des annonces, pour la porte de l'extension.
// `articles` : [{ compte, id, photo, titre, numero }] — la tête et le suivi (l'identité : compte + id, jamais un titre).
// `envoyer(mode)` : dépose les commandes par la porte, rend { ok, n, parArticle, annule?, verdict? } (mode '' | 'vite' | 'horsligne').
// `onExtension(mode)` : l'ancien chemin, quand `envoyer` n'est pas donné.
// (21 déc., repub-lbc-photos, ext. `repubretoucheslbc`) `site="leboncoin"` : la MÊME feuille pour un article Leboncoin — un seul écran
// (`lbc`) : l'ordre Leboncoin dessiné (copie → suppression → en ligne), SES photos (retouchables), « Continuer sur Leboncoin ».
// `onLbc(plans)` range SON plan (ou l'absence de plan) puis ouvre le panneau, où C'EST LUI qui confirme « sans retour » (§3) ;
// rend { ok } | { ok: false }. Rien n'est lancé d'ici.
export function ChoixRepublier({ ouverte = true, n = 1, cibles = [], articles = [], ext = null, main = null, envoyer = null, onExtension = null, onMain = null, onRefus = null, onFermer, photos = null, reglages = null, site = 'vinted', onLbc = null }) {
  const lbc = site === 'leboncoin';
  // (20 déc., repub-photos) Les photos de chaque article (lues une fois), SES retouches en cours (brouillon de ce lecteur).
  const [listes, setListes] = React.useState({});
  const [etats, setEtats] = React.useState(() => (photos ? lireRetouches() : {}));
  const lireP = photos && typeof photos.lire === 'function' ? photos.lire : null;
  const cleArts = (Array.isArray(articles) ? articles : []).map(cleArticle).join(',');
  React.useEffect(() => {
    if (!lireP) return undefined;
    let vivant = true;
    for (const a of (Array.isArray(articles) ? articles : [])) {
      const c = cleArticle(a);
      Promise.resolve().then(() => lireP(a)).then((l) => { if (vivant) setListes((p) => ({ ...p, [c]: Array.isArray(l) ? l : null })); }, () => { if (vivant) setListes((p) => ({ ...p, [c]: null })); });
    }
    return () => { vivant = false; };
  }, [cleArts, lireP]);   // eslint-disable-line react-hooks/exhaustive-deps
  const poserEtat = (c, e) => setEtats((p) => { const n2 = { ...p }; if (e) n2[c] = { ...e, at: Date.now() }; else delete n2[c]; garderRetouches(n2); return n2; });
  // (20 déc.) « sait-elle ? » se juge par LA PORTE de ses comptes (ce Chrome OU son ordinateur allumé, à la bonne version),
  // comme les voies automatiques — jamais par la seule extension de CE navigateur (sur l'iPhone il n'y en a pas).
  const jP = useJugerCibles(cibles, 'republierPhotos', lbc ? ['panneau'] : ['file']), jR = useJugerCibles(cibles, 'republierReglages', ['file']);   // la voie de `republierDansApp`
  const retoucheOk = !!photos && photos.retoucheOk !== false && !!(jP && jP.ok);
  const [regl, setRegl] = React.useState(REGLAGES_DEF);
  const reglOk = !!reglages && reglages.ok !== false && !!(jR && jR.ok);
  // Le plan de chaque article : seulement s'il a été vu ET changé, et si l'extension sait l'envoyer (sinon rien ne voyage).
  const plans = () => { if (!retoucheOk) return {}; const o = {}; for (const a of (Array.isArray(articles) ? articles : [])) { const c = cleArticle(a); const p = Array.isArray(listes[c]) ? planDe(etats[c], listes[c]) : null; if (p) o[c] = p; } return o; };
  const j = useJugerCibles(cibles, 'republier');
  const jC = useJugerCibles(cibles, 'republierChoix');   // 5.705 : « tout de suite » et « laisser en brouillon »
  const [dernier] = React.useState(lireModeRepublier);
  const [ecran, setEcran] = React.useState(lbc ? 'lbc' : 'choix');   // choix · confirmer · suivi · lbc (Leboncoin : un écran)
  const [erreurLbc, setErreurLbc] = React.useState(false);
  const [envoi, setEnvoi] = React.useState(null);      // { mode, r }
  const [modeConf, setModeConf] = React.useState('');  // la voie à confirmer : '' (brouillon puis en ligne) · 'vite' · 'horsligne'
  const [enCours, setEnCours] = React.useState(false);
  const regleExt = ext && !ext.ok ? ext.raison || tr('choixRepub.ext.pasIci') : '';
  const peutEnvoyer = typeof envoyer === 'function' || typeof onExtension === 'function';
  // La porte commune des trois voies : celle de « republier ». « Tout de suite » et « Laisser en brouillon » demandent en plus la
  // 5.705 (SA porte) : une extension plus ancienne ⇒ elles seules éteintes, avec SON geste (« Mets l'extension à jour »).
  const autoOk = !!(ext && ext.ok && j.ok && peutEnvoyer);
  const choixOk = autoOk && jC.ok;
  const mainOk = !!(main && main.ok && typeof onMain === 'function');
  const raisonAuto = !ext ? tr('choixRepub.ext.pasIci') : regleExt ? regleExt : !j.ok ? null : '';
  const titre = ecran === 'lbc' ? tr('rlbc.titre') : ecran === 'suivi' ? tr('rs.suivi.titre') : n > 1 ? tr('choixRepub.titreN', { n }) : tr('choixRepub.titre');
  const fin = (mode, ok) => (ok ? (dernier === mode ? 'coche' : 'chevron') : null);
  const lecture = (ok, v) => (ok ? {} : { 'data-agir': 'lecture', 'data-agir-raison': (v && v.raison) || 'regle' });
  // L'envoi : par `envoyer` (la feuille suit chaque article), sinon l'ancien chemin.
  const partir = async (mode) => {
    if (typeof envoyer !== 'function') { onExtension(mode); return; }
    if (enCours) return;
    setEnCours(true);
    const pl = plans();
    const op = reglOk ? optionsDe(regl, mode) : null;
    let r = null; try { r = await envoyer(mode, pl, op); } catch (_) { r = null; }
    setEnCours(false);
    // Les retouches déposées avec SA commande : le brouillon de CES articles est effacé (rouvrir repart des photos de l'annonce).
    if (r && r.ok && Array.isArray(r.parArticle)) { const faits = new Set(r.parArticle.filter((x) => x && x.ok).map(cleArticle)); setEtats((p) => { const n2 = { ...p }; for (const c of faits) delete n2[c]; garderRetouches(n2); return n2; }); }
    if (r && r.ok && Array.isArray(r.parArticle)) { setEnvoi({ mode, r }); setEcran('suivi'); return; }
    if (r && r.annule) return;
    if (typeof onRefus === 'function') onRefus(r); else onFermer();
  };
  // Leboncoin : SON plan rangé (ou effacé : un plan d'avant ne vaut plus), puis le panneau ; jamais le panneau sur une écriture ratée.
  const partirLbc = async () => {
    if (enCours || typeof onLbc !== 'function') return;
    setEnCours(true); setErreurLbc(false);
    const pl = plans();
    let r = null; try { r = await onLbc(pl); } catch (_) { r = null; }
    setEnCours(false);
    if (!r || !r.ok) { setErreurLbc(true); return; }
    const faits = new Set((Array.isArray(articles) ? articles : []).map(cleArticle));
    setEtats((p) => { const n2 = { ...p }; for (const c of faits) delete n2[c]; garderRetouches(n2); return n2; });
    onFermer();
  };
  const prendre = (mode, fn) => () => { retenirModeRepublier(mode); fn(); };
  // Les trois voies suppriment l'ancienne : l'écran de confirmation d'abord (l'envoi seul, sinon l'ancien chemin).
  const confirmer = (mode) => () => { if (typeof envoyer === 'function') { setModeConf(mode); setEcran('confirmer'); } else partir(mode); };
  const pied = ecran === 'lbc'
    ? <Bouton variante="plein" large chargement={enCours} onClick={partirLbc} attrs={{ 'data-rs-lbc-continuer': '' }}>{tr('rlbc.continuer')}</Bouton>
    : ecran === 'confirmer'
    ? <div className="vrm-rs-pied">
        <Bouton variante="plein" large chargement={enCours} onClick={() => partir(modeConf)} attrs={{ 'data-rs-confirmer-ok': modeConf || 'enligne' }}>{tr(modeConf === 'horsligne' ? 'rs.confirmer.ok.horsligne' : 'agir.republier.oui')}</Bouton>
        <Bouton variante="texte" large onClick={() => setEcran('choix')} attrs={{ 'data-rs-retour': '' }}>{tr('rs.retour')}</Bouton>
      </div>
    : ecran === 'suivi'
      ? <Bouton variante="plein" large onClick={onFermer} attrs={{ 'data-rs-fermer': '' }}>{tr('rs.fermer')}</Bouton>
      : null;
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={titre} z={Z_CHOIX_REPUBLIER} pied={pied}
      attrs={{ 'data-choix-republier': String(n), 'data-choix-site': lbc ? 'leboncoin' : 'vinted', 'data-choix-ext': autoOk ? 'ok' : 'non', 'data-choix-main': mainOk ? 'ok' : 'non', 'data-choix-dernier': dernier || '', 'data-rs-ecran': ecran }}>
      {ecran === 'choix' ? <>
        <TeteArticles articles={articles} n={n}/>
        <Groupe attrs={{ 'data-choix-groupe': 'main' }}>
          <Rangee icone={<Glyphe nom="image" taille={22}/>} titre={tr('choixRepub.main.titre')} sousTitre={mainOk ? tr('rs.main.sous') : ''} sousLignes={2}
            indisponible={!mainOk} fin={fin('main', mainOk)}
            raison={mainOk ? '' : <span className="vrm-crp-raison"><span className="vrm-crp-geste">{(main && main.raison) || tr('choixRepub.main.pasIci')}</span></span>}
            onClick={mainOk ? prendre('main', onMain) : null}
            attrs={{ 'data-choix-republier-option': 'main', 'data-choix-ok': mainOk ? '1' : '0', ...(dernier === 'main' ? { 'data-choix-dernier-ici': '' } : {}) }}/>
        </Groupe>
        <Groupe titre={tr('choixRepub.auto.titre')} attrs={{ 'data-choix-groupe': 'auto' }}>
          <Rangee icone={<Glyphe nom="eclair" taille={22}/>} titre={tr('choixRepub.auto.vite')} sousTitre={choixOk ? tr('choixRepub.auto.vite.sous') : ''} sousLignes={2}
            indisponible={!choixOk} fin={fin('auto-vite', choixOk)}
            raison={choixOk || !autoOk ? '' : <span className="vrm-crp-raison"><PasConnectee verdict={jC.verdict}/><span className="vrm-crp-geste">{texteRaison(jC.verdict)}</span></span>}
            onClick={choixOk ? prendre('auto-vite', confirmer('vite')) : null}
            attrs={{ 'data-choix-republier-option': 'auto-vite', 'data-choix-ok': choixOk ? '1' : '0', ...lecture(choixOk, (autoOk ? jC : j).verdict), ...(dernier === 'auto-vite' ? { 'data-choix-dernier-ici': '' } : {}) }}/>
          <Rangee icone={<Glyphe nom="sync" taille={22}/>} titre={tr('choixRepub.auto.enligne')} sousTitre={autoOk ? tr('choixRepub.auto.enligne.sous') : ''} sousLignes={2}
            indisponible={!autoOk} fin={fin('auto-enligne', autoOk)}
            onClick={autoOk ? prendre('auto-enligne', confirmer('')) : null}
            attrs={{ 'data-choix-republier-option': 'auto-enligne', 'data-choix-ok': autoOk ? '1' : '0', ...lecture(autoOk, j.verdict), ...(dernier === 'auto-enligne' ? { 'data-choix-dernier-ici': '' } : {}) }}/>
          <Rangee icone={<Glyphe nom="archive" taille={22}/>} titre={tr('choixRepub.auto.horsligne')} sousTitre={choixOk ? tr('choixRepub.auto.horsligne.sous') : ''} sousLignes={2}
            indisponible={!choixOk} fin={fin('auto-horsligne', choixOk)}
            raison={choixOk || !autoOk ? '' : <span className="vrm-crp-raison"><PasConnectee verdict={jC.verdict}/><span className="vrm-crp-geste">{texteRaison(jC.verdict)}</span></span>}
            onClick={choixOk ? prendre('auto-horsligne', confirmer('horsligne')) : null}
            attrs={{ 'data-choix-republier-option': 'auto-horsligne', 'data-choix-ok': choixOk ? '1' : '0', ...lecture(choixOk, (autoOk ? jC : j).verdict), ...(dernier === 'auto-horsligne' ? { 'data-choix-dernier-ici': '' } : {}) }}/>
        </Groupe>
        {!autoOk ? (
          <div className="vrm-crp-auto-raison" data-choix-auto-raison="">
            {raisonAuto === null
              ? <span className="vrm-crp-raison"><PasConnectee verdict={j.verdict}/><span className="vrm-crp-geste">{texteRaison(j.verdict)}</span></span>
              : <span className="vrm-crp-raison"><span className="vrm-crp-geste">{raisonAuto}</span></span>}
          </div>
        ) : null}
        <div className="vrm-crp-pourquoi"><Pourquoi attrs={{ 'data-choix-pourquoi': '' }}>
          <p>{tr('choixRepub.pourquoi.main')}</p>
          <p>{tr('choixRepub.pourquoi.vite')}</p>
          <p>{tr('choixRepub.pourquoi.enligne')}</p>
          <p>{tr('choixRepub.pourquoi.horsligne')}</p>
        </Pourquoi></div>
      </> : null}
      {ecran === 'confirmer' ? (
        <div className="vrm-rs-confirmer" data-rs-confirmer="" data-rs-confirmer-mode={modeConf || 'enligne'}>
          <TeteArticles articles={articles} n={n}/>
          <OrdreRepublier horsLigne={modeConf === 'horsligne'}/>
          <p className="vrm-rs-phrase" data-rs-phrase="">{n > 1 ? tr('rs.confirmer.phrase', { n }) : tr('rs.confirmer.une')}</p>
          {photos ? <PhotosArticles articles={articles} listes={listes} etats={etats} onEtat={poserEtat} lirePixels={photos.lirePixels || null} retoucheOk={retoucheOk}/> : null}
          {reglages ? <ReglagesRepub valeur={regl} onChange={setRegl} mode={modeConf} ok={reglOk} titreExemple={n === 1 && articles[0] ? String(articles[0].titre || '') : ''}/> : null}
          {modeConf ? <p className="vrm-rs-phrase" data-rs-phrase-mode={modeConf}>{tr(modeConf === 'horsligne' ? 'choixRepub.auto.horsligne.sous' : 'choixRepub.auto.vite.sous')}</p> : null}
          <div className="vrm-crp-pourquoi"><Pourquoi attrs={{ 'data-rs-confirmer-pourquoi': '' }}>{modeConf === 'horsligne' ? <p>{tr('choixRepub.pourquoi.horsligne')}</p> : <><p>{tr(modeConf === 'vite' ? 'choixRepub.pourquoi.vite' : 'choixRepub.pourquoi.enligne')}</p><p>{tr('rs.confirmer.pourquoi')}</p></>}</Pourquoi></div>
        </div>) : null}
      {ecran === 'lbc' ? (
        <div className="vrm-rs-confirmer" data-rs-lbc="">
          <TeteArticles articles={articles} n={n}/>
          <OrdreRepublier lbc/>
          <p className="vrm-rs-phrase" data-rs-phrase-lbc="">{tr('rlbc.phrase')}</p>
          {photos ? <PhotosArticles articles={articles} listes={listes} etats={etats} onEtat={poserEtat} lirePixels={photos.lirePixels || null} retoucheOk={retoucheOk}/> : null}
          {erreurLbc ? <p className="vrm-rs-phrase" role="alert" data-rs-lbc-erreur="">{tr('rlbc.erreur')}</p> : null}
          <div className="vrm-crp-pourquoi"><Pourquoi attrs={{ 'data-rs-lbc-pourquoi': '' }}><p>{tr('rlbc.pourquoi')}</p></Pourquoi></div>
        </div>) : null}
      {ecran === 'suivi' && envoi ? <Suivi articles={articles} envoi={envoi.r} mode={envoi.mode}/> : null}
    </Feuille>
  );
}
export default ChoixRepublier;
