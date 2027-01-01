// ════════════════════════════════════════════════════════════════════════════
//  SCANNER POUR RETROUVER (15 nov.) — Julien : « tu scannes le code-barres d'un colis
//  reçu ou d'un bordereau, et VRM ouvre directement la bonne vente ou le bon achat,
//  grâce au numéro de suivi. Zéro recherche. »
//
//  Aucune règle ici : `lireCodeColis` (src/scanColis.js) dit le n° que porte le code
//  (formes documentées ou mesurées), `retrouverParSuivi` les enregistrements qui portent
//  CE n° (égalité exacte, §5). Un seul ⇒ SA fiche s'ouvre tout de suite ; plusieurs ⇒ la
//  liste courte, il choisit ; aucun ⇒ « Ce colis n'est pas dans VRM » avec ce qui a été lu
//  et « Chercher ce n° ». Jamais la mauvaise fiche, jamais une ressemblance.
//
//  LES SOURCES : les écrans qui ont les données (Ventes / Achats : ventes, achats, retours,
//  Vestiaire ; la coque : Leboncoin) s'enregistrent (`enregistrerSourceColis`) ; le scanner
//  les lit AU MOMENT du scan. Une source pas encore lue n'est jamais « rien » : le scanner
//  attend (« Lecture de tes ventes et achats… »), puis dit ce qui manque.
//
//  RIEN N'EST ÉCRIT, RIEN N'EST ENVOYÉ : la caméra lit DANS la page (BarcodeDetector, sinon
//  ZXing, comme le scanner de bordereau), le flux est coupé en sortant ; « Ouvrir » passe
//  par le chemin des notifications (`vrm:aller`, `?tab=…&cible=…`).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { noterUsage } from './usage/noter.js';
import { createPortal } from 'react-dom';
import { tr, monnaie, date as dateLangue } from './i18n/index.js';
import { useLangue } from './i18n/react.js';
import { useModaleAccessible } from './natif/modaleAccessible.js';
import { lireCodeColis, retrouverParSuivi, normaliserN } from './scanColis.js';
import { useLectureCamera, raisonCamera, vibrer, creerBip, zoomDe, poserZoom } from './ScannerColis.jsx';
import { lireSourcesColis, EV_RETROUVER_CODE, chercherCodeSources, sourcePrincipalePresente, lireIndexScan, horsLigneScan } from './retrouverColis.js';
import { copierCode } from './copier.js';
import { codeCherchable, normaliserCode, CODE_MIN } from './etiquettesScan.js';
import { achatDuRetraitScan } from './arriveeAchat.js';
import { achatParIdentite } from './scanAchatSuite.js';
import { cleLigne, ouvrirLigne } from './ficheLigne.js';
import { reconnaitre } from './scanUniversel.js';
import { roleScan, verdictBonColis } from './bonColis.js';   // (24 déc., proposition 101) le bon colis en deux scans
import { codeAPrendre } from './lecteurCodesOptions.js';
import { suivreImageStable } from './imageStable.js';
import './design/scanner-retrouver.css';

const ATTENTE_SOURCES_MS = 10000;
// Les zones lues par ZXing, à tour de rôle : le centre du viseur (là où il vise), puis large (un bordereau
// se tient souvent de travers). Voir `creerLecteur` (src/ScannerColis.jsx) : mesuré sur le banc scan-colis.
const CENTRE = { x: 0.15, y: 0.3, l: 0.7, h: 0.4 };
// (17 nov., lot scan-instantane) Le milieu du viseur AGRANDI ×2 (lecteur WebAssembly) : un code tenu loin, dont les
// barres tombent entre deux pixels, se lit agrandi (banc scan-instantane). Trois zones à tour de rôle, sans pause.
const LOIN = { x: 0.2, y: 0.38, l: 0.6, h: 0.24, k: 2 };
const ZONE = [CENTRE, LOIN, { x: 0.04, y: 0.18, l: 0.92, h: 0.64 }];
// (8 déc., scanner plein écran — Julien : « c'est pas ouf ») LA FENÊTRE DE LECTURE ET LA CAMÉRA, MESURÉES ICI.
// La vidéo couvre tout l'écran : sa boîte est calculée (l'image agrandie au plus petit facteur qui couvre l'écran,
// centrée) — rien ne dépend d'`object-fit`, qu'il soit appliqué ou non par le moteur. La fenêtre (un rectangle en
// paysage, centré) est posée en pixels, et la zone que le lecteur découpe dans l'image est CETTE fenêtre ramenée
// aux pixels de l'image : ce qu'il voit dans les coins est ce qui est lu (banc scanner-plein-ecran, P3).
const FEN_MARGE = 28, FEN_MAX = 520, FEN_RAPPORT = 0.46;
export const fenetreDe = (vw, vh, haut = false) => {
  const w = Math.max(120, Math.round(Math.min(vw - 2 * FEN_MARGE, FEN_MAX))), h = Math.round(w * FEN_RAPPORT);
  const cy = haut ? Math.max(h / 2 + 64, vh * 0.26) : vh * 0.46;
  return { l: Math.round((vw - w) / 2), t: Math.round(cy - h / 2), w, h };
};
// L'image (W × H) posée pour couvrir l'écran (vw × vh) : sa boîte à l'écran.
export const couvertureDe = (vw, vh, W, H) => {
  if (!(vw > 0 && vh > 0 && W > 0 && H > 0)) return null;
  const k = Math.max(vw / W, vh / H);
  return { l: (vw - W * k) / 2, t: (vh - H * k) / 2, w: W * k, h: H * k };
};
// Un rectangle de l'écran ⇒ la même zone en fractions de l'image (bornée à l'image).
export const zoneDe = (r, c, k = 0) => {
  const x = Math.max(0, (r.l - c.l) / c.w), y = Math.max(0, (r.t - c.t) / c.h);
  const z = { x, y, l: Math.min(1 - x, r.w / c.w), h: Math.min(1 - y, r.h / c.h) };
  return k > 1 ? { ...z, k } : z;
};
// Les zones lues à tour de rôle : la fenêtre ; son milieu agrandi ×2 (un code tenu loin : banc scan-instantane) ;
// l'écran entier (un bordereau tenu de travers déborde des coins).
// (1er janv. 2027, lot v22-scan) + LA BANDE DE LA FENÊTRE sur toute la largeur de l'IMAGE, en dernier : plein écran, l'image est rognée de 9 % de chaque côté (un iPhone
// filme en 9:16, son écran est plus étroit) — le long code-barres d'un bordereau qui remplissait l'écran perdait ses deux bouts, donc tout.
// À la hauteur de la fenêtre seulement : ce code la traverse, il le vise (un code entièrement hors de l'écran n'y tient pas).
export const zonesDe = (f, c, vw, vh) => {
  const m = { l: f.l + f.w * 0.1, t: f.t + f.h * 0.2, w: f.w * 0.8, h: f.h * 0.6 };
  // (18 déc., Julien : « un petit cadre ») L'écran ENTIER est lu une image sur deux : un code hors du cadre se lit aussi.
  const tout = zoneDe({ l: 0, t: 0, w: vw, h: vh }, c);
  const vise = zoneDe(f, c);
  return [tout, vise, tout, zoneDe(m, c, 2), { ...vise, x: 0, l: 1 }];
};
// Le zoom posé à l'ouverture quand la caméra en a un (Safari 17+, Chrome Android) : on vise de deux fois plus loin.
const ZOOM_LOIN = 2;
const SORTES = ['vente', 'achat', 'retour', 'colis', 'paire'];
// (24 nov., lot scanner-universel) Ouvert par une entrée UNIVERSELLE (la barre du haut, la loupe, le disque, Aujourd'hui) :
// une seule fiche trouvée s'OUVRE seule après 1 s (le code lu montré pendant ce temps) — sauf un ACHAT, dont la fiche
// du scanner EST la destination (son N°, sa case, le geste : lot scan-achat). Les boutons « Retrouver » de Ventes et
// d'Achats, et la douchette, gardent la fiche à l'écran (ils servent à vérifier un colis sans quitter la liste).
const ENTREES_UNIVERSELLES = new Set(['tete', 'loupe', 'disque', 'journee']);
const OUVERTURE_MS = 1000;
const OUVRE_SEULE = new Set(['vente', 'retour', 'colis', 'paire']);
const CLE_RAFALE = 'vrm_scan_rafale';
const lireRafale = () => { try { return localStorage.getItem(CLE_RAFALE) === '1'; } catch (_) { return false; } };
const ecrireRafale = (v) => { try { localStorage.setItem(CLE_RAFALE, v ? '1' : '0'); } catch (_) {} };
const SCANNERS_OUVERTS = { n: 0 };

// La phrase quand la caméra manque : un refus dit OÙ l'autoriser (la raison gardée par la caméra du scanner).
const phraseCamera = () => {
  const r = raisonCamera();
  return r === 'refus' ? tr('scan.r.camRefus') : r === 'occupee' ? tr('scan.r.camOccupee') : r === 'lecteur' ? tr('scan.r.camLecteur') : tr('scan.r.sansCamera');
};
// (18 déc.) La clé du panneau « sans caméra » : refus, occupée, lecteur, sinon « pas de caméra ».
const cleCamera = () => { const r = raisonCamera(); return r === 'refus' || r === 'occupee' || r === 'lecteur' ? r : 'sans'; };
const achatsLus = (S) => sourcePrincipalePresente() && !(S.manques || []).includes(tr('scan.r.manque.achats'));
// (18 déc.) Ce code est-il, EN ENTIER, le n° de suivi ou le code de retrait d'un colis connu ? (égalité exacte, §5 ; sert
// seulement à choisir lequel lire d'abord quand l'étiquette en porte plusieurs — la reconnaissance reste `reconnaitre`).
const codeConnu = (x) => {
  const n = normaliserN(x); if (n.length < 4) return false;
  try { return (lireSourcesColis().enregistrements || []).some((e) => e && ((e.code && normaliserN(e.code) === n) || (Array.isArray(e.suivis) && e.suivis.some((s) => normaliserN(s) === n)))); } catch (_) { return false; }
};
// (21 déc., scanner-colis — revue) Un numéro ne se coupe JAMAIS (« 55460002…000012 » trompait) : en entier, il renvoie à la ligne.
const court = (s) => normaliserN(s);

function Icone({ d, taille = 22 }) {
  return <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{d}</svg>;
}
const I_FERMER = <path d="M6 6l12 12M18 6L6 18"/>;
const I_COCHE = <path d="M5 12.5l4.5 4.5L19 7.5"/>;
const I_CAMERA_BARREE = <><path d="M3 3l18 18"/><path d="M9.5 5h5l1.5 2H19a2 2 0 0 1 2 2v8.5M16.5 19H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1"/><path d="M9.3 10.3a3.5 3.5 0 0 0 4.4 4.4"/></>;
const I_LAMPE = <><path d="M9 2.5h6l-1 5.5h-4z"/><path d="M10 8h4v11a2 2 0 0 1-4 0z"/><path d="M12 12v2"/></>;
const I_CLAVIER = <><rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 10h.01M10.5 10h.01M14 10h.01M17 10h.01M8 14.2h8"/></>;
const I_LOUPE = <><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></>;
const I_CHEVRON = <path d="M9 6l6 6-6 6"/>;
const I_COPIER = <><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></>;
const I_BOITE = <><path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/></>;
const I_CONTROLE = <><path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/></>;
const I_RAFALE = <><rect x="7" y="3.5" width="13" height="13" rx="2.5"/><path d="M4 7.5v10A2.5 2.5 0 0 0 6.5 20h10"/></>;
// (24 nov.) Le genre de ce qui a été lu (le bandeau d'une seconde) : l'identité qui a répondu, sinon le transporteur.
const genreLu = (r) => {
  if (!r) return '';
  if (r.etat === 'ean') return tr('scan.u.par.ean');
  const par = Array.isArray(r.par) && r.par[0] ? r.par[0] : (r.lu && r.lu.forme && ['transaction', 'code', 'numero'].includes(r.lu.forme) ? r.lu.forme : '');
  if (par && par !== 'suivi') return tr('scan.u.par.' + par);
  return (r.lu && r.lu.nom) || (r.lu && r.lu.transporteur ? tr('scan.u.par.suivi') : tr('scan.u.par.texte'));
};

// Le libellé de la sorte (Vente · Vinted, Achat · Leboncoin, Retour d'achat…) : traduit, le site est un nom propre.
const SITES = { vinted: 'Vinted', vestiaire: 'Vestiaire', leboncoin: 'Leboncoin', ebay: 'eBay' };
const sorteDe = (e) => {
  const s = SORTES.includes(e && e.sorte) ? e.sorte : 'colis';
  const site = e && SITES[e.site] ? SITES[e.site] : '';
  return site && s !== 'retour' ? tr('scan.r.sorte.' + s + 'Site', { site }) : tr('scan.r.sorte.' + s);
};
const ouvrirLib = (e) => tr('scan.r.ouvrir.' + (SORTES.includes(e && e.sorte) ? e.sorte : 'colis'));

// (21 déc., scanner-colis) « Copier » le n° lu d'un colis inconnu (Julien le colle dans le suivi du transporteur, un message…).
function BoutonCopierNumero({ n, large = false }) {
  const [etat, setEtat] = React.useState('');   // '' · 'ok' · 'ko'
  const m = React.useRef(null);
  React.useEffect(() => () => clearTimeout(m.current), []);
  const copier = async () => { const ok = await copierCode(n); setEtat(ok ? 'ok' : 'ko'); clearTimeout(m.current); m.current = setTimeout(() => setEtat(''), 1600); };
  return (
    <button type="button" className={'vrm-rtv-touche' + (large ? ' vrm-rtv-large' : '')} data-scan-c-copier={n} data-scan-c-copier-etat={etat || undefined}
      onClick={copier}>
      <Icone d={etat === 'ok' ? I_COCHE : I_COPIER} taille={18}/><span aria-live="polite">{etat === 'ok' ? tr('scc.copie') : etat === 'ko' ? tr('scc.copieKo') : tr('scc.copier')}</span>
    </button>
  );
}

function Vignette({ e, Photo, grande = false, tres = false }) {
  return (
    <span className={'vrm-rtv-photo' + (tres ? ' is-tres-grande' : grande ? ' is-grande' : '')} aria-hidden="true">
      {e && e.photo && Photo ? <Photo src={e.photo} alt="" decoding="async" loading="lazy"/> : <Icone d={I_BOITE} taille={tres ? 40 : grande ? 34 : 22}/>}
    </span>
  );
}

// (18 déc.) Julien : « ça ne sert à rien de montrer le code de retrait si on scanne le colis qui est déjà retiré ». Un ACHAT
// (ou un colis à retirer) ouvert par le scan : il a le colis en main — ni code de retrait, ni point relais, ni « à retirer,
// jusqu'au… ». La fiche montre l'article et le geste suivant. (Le code reste dans Achats → À retirer.)
const enMain = (e) => !!e && (e.sorte === 'achat' || e.sorte === 'colis') && (e.aFaire || !!e.code || !!e.lieu);
// (21 déc., scanner-colis — revue) Le code brut de l'étiquette, quand il n'est pas LE numéro rapproché (Code 128 Mondial Relay
// « 55… », ID13 sans clé…) : sous « Pourquoi ? », jamais à côté du numéro (un seul numéro à l'écran).
function CodeBrut({ lu, brut, genre = '' }) {
  const b = normaliserCode(brut || '');
  if (!b || !lu || b === normaliserN(lu.suivi)) return null;
  return (
    <details className="vrm-rtv-pourquoi" data-scc-pourquoi="">
      <summary>{tr('scc.pourquoi')}</summary>
      <p data-scc-code-brut={b}>{tr('scan.b.codeLu')}{genre ? ` (${genre})` : ''} : <span className="vrm-rtv-mono">{b}</span></p>
    </details>
  );
}
// LA FICHE d'un enregistrement trouvé : photo, N°, titre, état, code de retrait et point (achat), étape (retour).
function Fiche({ e, lu, Photo, onOuvrir, brut = '', genre = '' }) {
  return (
    <div className="vrm-rtv-fiche" data-scan-r-fiche={`${e.sorte}:${e.cle}`} data-scan-r-sorte={e.sorte} data-scan-r-num={e.num || ''}>
      <div className="vrm-rtv-fiche-tete">
        {/* (18 déc.) Julien : « je vois ce qui est censé être dedans » — la photo de l'article d'abord, en grand. */}
        <Vignette e={e} Photo={Photo} tres/>
        <div className="vrm-rtv-fiche-id">
          <span className="vrm-rtv-kicker" data-scan-r-kicker="">{sorteDe(e)}</span>
          {e.num ? <span className="vrm-rtv-plaque" data-scan-r-plaque={e.num}><small>N°</small>{e.num}</span> : null}
          <span className="vrm-rtv-titre" data-scan-r-titre="">{e.titre || tr('scan.r.sansTitre')}</span>
          {e.taille || e.compte ? <span className="vrm-rtv-sous">{[e.taille ? (/^\d/.test(String(e.taille)) ? tr('scan.r.taille', { t: e.taille }) : e.taille) : '', ''].filter(Boolean).join(' · ')}{e.compte ? <>{e.taille ? ' · ' : ''}<span className="vrm-sensible" data-stream-type="compte">{e.compte}</span></> : null}</span> : null}
        </div>
      </div>
      {e.etat && !enMain(e) ? (
        <div className={'vrm-rtv-etat' + (e.aFaire ? ' is-afaire' : '')} data-scan-r-bandeau={e.aFaire ? 'afaire' : 'info'}>
          <span className="vrm-rtv-etat-point" aria-hidden="true"/>
          <span className="vrm-rtv-etat-txt"><b>{e.etat}</b>{e.detail ? <small>{e.detail}</small> : null}</span>
        </div>
      ) : null}
      <p className="vrm-rtv-lu" data-scan-r-lu={lu ? lu.suivi : ''}>{lu && lu.nom ? `${lu.nom} · ` : ''}{lu ? normaliserN(lu.suivi) : ''}</p>
      <CodeBrut lu={lu} brut={brut} genre={genre}/>
      <button type="button" className="vrm-rtv-plein" data-scan-r-ouvrir={`${e.sorte}:${e.cle}`} data-acc-apres="colis.retrouver" onClick={() => onOuvrir(e)}>{ouvrirLib(e)}</button>
    </div>
  );
}

// ── (16 nov., lot scan-achat) CE QU'IL Y A DANS LE COLIS D'UN ACHAT ───────────────────────────────────────────
// Julien : « quand on scanne un bordereau d'ACHAT, l'app doit pouvoir dire, avec les infos du bordereau, ce qu'il y
// a dans le colis ». L'achat vient de son n° de suivi SEULEMENT (`retrouverParSuivi`, égalité exacte) ; ce qui est
// montré est ce que VRM a LU : la commande (titre, prix payé, date, compte), SA transaction (le pseudo du vendeur,
// et chaque article : photo, titre, taille, état, prix — un lot ⇒ la liste), la marque seulement si le titre la
// nomme. Ce qui manque est « — », jamais deviné. Les gestes : « Ranger » (l'atelier d'arrivée : N°, case),
// « Signaler un problème » (la conversation de l'achat sur Vinted, où le signalement se fait), « Ce n'est pas ça ».
function LigneArticle({ a, Photo }) {
  return (
    <li className="vrm-rtv-article" data-scan-a-article="">
      <span className="vrm-rtv-photo" aria-hidden="true">{a.photo && Photo ? <Photo src={a.photo} alt="" decoding="async" loading="lazy"/> : <Icone d={I_BOITE} taille={22}/>}</span>
      <span className="vrm-rtv-article-txt">
        <b>{a.titre || tr('scan.r.sansTitre')}</b>
        <small>{[a.taille ? (/^\d/.test(String(a.taille)) ? tr('scan.r.taille', { t: a.taille }) : a.taille) : '', a.etat || '', a.prix != null ? monnaie(a.prix) : ''].filter(Boolean).join(' · ')}</small>
      </span>
    </li>
  );
}
// (23 nov., lot scan-achat) SON N° et LE GESTE SUIVANT (src/scanAchatSuite.js) : le N° de CET achat (par son n° de
// transaction), sa case (notée, sinon proposée par la règle du Stock), la vente qui porte déjà ce N°. Aucun N° n'est
// « prévu » sans être servi : sans N° ⇒ « Numéroter » (l'écran d'arrivée le sert, pool d'abord, puis le montre).
const caseCourte = (p) => (p ? tr('scan.a.caseCourte', { meuble: p.meuble || tr('scan.a.meuble'), r: p.rangee, c: p.colonne }) : '');
const caseLongue = (p) => (p ? tr('arv.case.mots', { meuble: p.meuble || tr('scan.a.meuble'), r: p.rangee, c: p.colonne }) : '');
function lireSuite(e) {
  if (!e || typeof e.suite !== 'function') return { su: false };
  try { const s = e.suite(); return s && typeof s === 'object' ? s : { su: false }; } catch (_) { return { su: false }; }
}
function BlocNumero({ s }) {
  if (!s || !s.su) return null;
  const nums = Array.isArray(s.numeros) ? s.numeros : [];
  const places = Array.isArray(s.places) ? s.places : null;
  const ton = s.etat === 'vendue' ? ' is-afaire' : s.etat === 'range' ? ' is-fait' : '';
  const ligne = s.etat === 'aNumeroter' ? tr('scan.a.sansNum')
    : s.etat === 'vendue' ? tr('scan.a.vendue')
    : s.etat === 'range' ? (nums.length > 1 ? tr('scan.a.rangesN', { n: nums.length }) : tr('scan.a.range', { lieu: caseLongue(places && places[0]) }))
    : nums.length > 1 ? (s.aucunMeuble ? tr('scan.a.sansMeuble') : '')
    : places && places[0] ? tr(places[0].propose ? 'scan.a.casePrevue' : 'scan.a.caseNotee', { lieu: caseLongue(places[0]) })
    : s.aucunMeuble ? tr('scan.a.sansMeuble') : places ? tr('scan.a.sansCase') : '';
  return (
    <div className={'vrm-rtv-etat vrm-rtv-num' + ton} data-scan-a-suite={s.etat} data-scan-a-nums={nums.join(',')}
      data-scan-a-case={places && places[0] ? `${places[0].meubleId}:${places[0].i}` : ''} data-scan-a-vente={s.etat === 'vendue' ? s.vente.tx : undefined}>
      <span className="vrm-rtv-etat-point" aria-hidden="true"/>
      <span className="vrm-rtv-etat-txt">
        {/* Un lot avec ses cases : chaque N° sur SA ligne, à côté de sa case (le N° écrit une fois, §7). */}
        {s.etat !== 'vendue' && places && nums.length > 1 ? nums.map((n, k) => (
          <span key={'p' + n} className="vrm-rtv-num-ligne" data-scan-a-place={n}>
            <span className="vrm-rtv-plaque is-petite" data-scan-a-num={n}><small>N°</small>{n}</span>
            <small>{places[k] ? caseLongue(places[k]) : tr('scan.a.sansCase')}</small>
          </span>
        )) : <b>{nums.length ? nums.map((n) => <span key={n} className="vrm-rtv-plaque is-petite" data-scan-a-num={n}><small>N°</small>{n}</span>) : tr('scan.a.sonNum')}</b>}
        {ligne ? <small>{ligne}</small> : null}
      </span>
    </div>
  );
}
// Le plein de la fiche : CE geste-là, un seul (« Numéroter », « Ranger en … », « Ouvrir la vente ») — rangé : aucun.
function libellePlein(s) {
  if (!s || !s.su) return tr('scan.a.ranger');
  if (s.etat === 'aNumeroter') return tr('scan.a.numeroter');
  if (s.etat === 'vendue') return tr('scan.r.ouvrir.vente');
  if (s.etat === 'range') return '';
  const p = Array.isArray(s.places) && s.numeros.length === 1 ? s.places[0] : null;
  return p ? tr('scan.a.rangerEn', { lieu: caseCourte(p) }) : s.numeros.length > 1 ? tr('scan.a.rangerN', { n: s.numeros.length }) : tr('scan.a.rangerNum', { num: s.numeros[0] });
}
function FicheAchat({ e, lu, Photo, onOuvrir, onRanger, onPasCa, onRelierVente, brut = '', genre = '' }) {
  const suite = React.useMemo(() => lireSuite(e), [e]);
  const [det, setDet] = React.useState(() => (typeof e.details === 'function' ? undefined : null));
  React.useEffect(() => {
    if (typeof e.details !== 'function') return undefined;
    let vivant = true;
    Promise.resolve().then(() => e.details()).then((d) => { if (vivant) setDet(d && typeof d === 'object' ? d : null); }, () => { if (vivant) setDet(null); });
    return () => { vivant = false; };
  }, [e]);
  const articles = det && Array.isArray(det.articles) ? det.articles : [];
  const lot = articles.length > 1;
  const un = articles.length === 1 ? articles[0] : null;
  const photo = (un && un.photo) || e.photo || null;
  const titre = (un && un.titre) || e.titre || '';
  const taille = (un && un.taille) || e.taille || '';
  const etatArticle = (un && un.etat) || '';
  const vendeur = (det && det.vendeur) || e.vendeur || '';
  const tirets = '—';
  return (
    <div className="vrm-rtv-fiche vrm-rtv-achat" data-scan-r-fiche={`${e.sorte}:${e.cle}`} data-scan-r-sorte={e.sorte} data-scan-r-num={e.num || ''} data-scan-a-details={det === undefined ? 'lecture' : det === null ? 'pas-su' : String(articles.length)}>
      <span className="vrm-rtv-kicker" data-scan-r-kicker="">{tr('scan.a.dedans')}{lot ? ` · ${tr('scan.a.lot', { n: articles.length })}` : ''}</span>
      {lot ? (
        <ul className="vrm-rtv-articles" data-scan-a-lot={articles.length}>{articles.map((a, n) => <LigneArticle key={a.cle || `n${n}`} a={a} Photo={Photo}/>)}</ul>
      ) : (
        <div className="vrm-rtv-achat-tete">
          <span className="vrm-rtv-photo is-tres-grande" aria-hidden="true">{photo && Photo ? <Photo src={photo} alt="" decoding="async" loading="lazy"/> : <Icone d={I_BOITE} taille={40}/>}</span>
          <div className="vrm-rtv-fiche-id">
            {e.num && !suite.su ? <span className="vrm-rtv-plaque" data-scan-r-plaque={e.num}><small>N°</small>{e.num}</span> : null}
            <span className="vrm-rtv-titre" data-scan-r-titre="">{titre || tr('scan.r.sansTitre')}</span>
            {taille || etatArticle ? <span className="vrm-rtv-sous" data-scan-a-taille={taille}>{[taille ? (/^\d/.test(String(taille)) ? tr('scan.r.taille', { t: taille }) : taille) : '', etatArticle].filter(Boolean).join(' · ')}</span> : null}
          </div>
        </div>
      )}
      <dl className="vrm-rtv-achat-infos">
        {e.marque ? <div><dt>{tr('scan.a.marque')}</dt><dd data-scan-a-marque={e.marque}>{e.marque}</dd></div> : null}
        <div><dt>{tr('scan.a.paye')}</dt><dd data-scan-a-prix={e.prix != null ? String(e.prix) : ''}>{e.prix != null ? monnaie(e.prix, e.devise || 'EUR') : tirets}</dd></div>
        <div><dt>{tr('scan.a.date')}</dt><dd>{e.date ? dateLangue(e.date, { day: 'numeric', month: 'long' }) : tirets}</dd></div>
        <div><dt>{tr('scan.a.vendeur')}</dt><dd className="vrm-sensible" data-scan-a-vendeur={vendeur}>{vendeur || (det === undefined ? '…' : tirets)}</dd></div>
        {e.compte ? <div><dt>{tr('scan.a.compte')}</dt><dd className="vrm-sensible">{e.compte}</dd></div> : null}
      </dl>
      {e.etat && !enMain(e) ? (
        <div className={'vrm-rtv-etat' + (e.aFaire ? ' is-afaire' : '')} data-scan-r-bandeau={e.aFaire ? 'afaire' : 'info'}>
          <span className="vrm-rtv-etat-point" aria-hidden="true"/>
          <span className="vrm-rtv-etat-txt"><b>{e.etat}</b>{e.detail ? <small>{e.detail}</small> : null}</span>
        </div>
      ) : null}
      {/* (18 déc.) Le code lu n'est pas redit quand c'est le code de retrait déjà affiché en grand. */}
      <p className="vrm-rtv-lu" data-scan-r-lu={lu ? lu.suivi : ''} hidden={!!(lu && e.code && normaliserN(lu.suivi) === normaliserN(e.code))}>{lu && lu.nom ? `${lu.nom} · ` : ''}{lu ? normaliserN(lu.suivi) : ''}</p>
      <CodeBrut lu={lu} brut={brut} genre={genre}/>
      <BlocNumero s={suite}/>
      {suite.su && suite.etat === 'vendue' ? (
        <button type="button" className="vrm-rtv-plein" data-scan-a-plein="vente" data-scan-a-ouvrir-vente={suite.vente.tx}
          onClick={() => onOuvrir({ sorte: 'vente', site: 'vinted', cle: 'v:' + suite.vente.tx, num: suite.vente.num, titre: e.titre || '', photo: e.photo || null, etat: '', lien: typeof e.lienVente === 'function' ? e.lienVente(suite.vente.tx) : '' })}>{libellePlein(suite)}</button>
      ) : typeof e.ranger === 'function' && libellePlein(suite) ? (
        <button type="button" className="vrm-rtv-plein" data-scan-a-ranger={e.cle} data-scan-a-plein={suite.su ? suite.etat : 'ranger'} onClick={() => onRanger(e)}>{libellePlein(suite)}</button>
      ) : null}
      {suite.su && suite.etat === 'aNumeroter' && suite.venteSu !== false && typeof e.relierVente === 'function' && onRelierVente ? (
        <button type="button" className="vrm-rtv-touche vrm-rtv-large" data-scan-a-relier-vente={e.cle} onClick={() => onRelierVente(e)}>{tr('scan.a.relierVente')}</button>
      ) : null}
      <div className="vrm-rtv-gestes">
        {e.signaler ? <a className="vrm-rtv-touche" data-scan-a-signaler={e.cle} href={e.signaler} target="_blank" rel="noreferrer">{tr('scan.a.signaler')}</a> : null}
        <button type="button" className="vrm-rtv-touche" data-scan-r-ouvrir={`${e.sorte}:${e.cle}`} onClick={() => onOuvrir(e)}>{ouvrirLib(e)}</button>
      </div>
      <button type="button" className="vrm-rtv-lien" data-scan-a-pas-ca="" onClick={onPasCa}>{tr('scan.a.pasCa')}</button>
    </div>
  );
}
// (20 nov., lot arrivee-scan) `arrivee` : le scanner de l'ARRIVÉE (« j'ai un colis en main, lequel est-ce ? ») — seuls les
// ACHATS répondent (`achatDuScan`, src/arriveeAchat.js : n° de suivi exact) ; un seul ⇒ `onArrivee(achat, lu)` (l'écran
// d'arrivée s'ouvre), plusieurs ⇒ la liste (SON toucher choisit), aucun ⇒ dit. Les étiquettes de VENTES ne sont pas fouillées.
// (24 déc., proposition 101) Le bloc du contrôle « bon colis » : l'étape (« Scanne le N° du carton… »), puis le verdict en grand.
function BlocControle({ ctl, Photo, onSuivant }) {
  const C = ctl || {};
  const v = C.verdict;
  if (v) {
    const env = v.envoi && v.envoi.envois && v.envoi.envois.length === 1 ? v.envoi.envois[0] : null;
    const carton = v.carton && v.carton.cles ? v.carton.cles.join(' / ') : '';
    return (
      <section className={'vrm-rtv-feuille vrm-bon-colis is-' + v.etat} role="alert" aria-live="assertive" data-bon-colis={v.etat} data-bon-colis-raison={v.raison || ''} data-bon-colis-carton={carton} data-bon-colis-vente={v.numVente || (env ? env.num || '' : '')}>
        <p className="vrm-bon-colis-mot" data-bon-colis-mot="">{tr('bonColis.' + v.etat)}</p>
        <p className="vrm-rtv-msg-sous">{v.etat === 'pasSu' ? tr('bonColis.pasSu.' + (v.raison || 'incomplet')) : (v.etat === 'doute' ? tr('bonColis.doute.sous') + ' · ' : '') + tr('bonColis.detail', { carton: carton || '—', vente: v.numVente || '—' })}</p>
        {env ? <div className="vrm-bon-colis-vente"><Vignette e={env} Photo={Photo}/><span className="vrm-rtv-rangee-txt"><small>{tr('bonColis.laVente')}</small><b>{env.num ? <span className="vrm-rtv-plaque is-petite"><small>N°</small>{env.num}</span> : null}{env.titre || tr('scan.r.sansTitre')}</b></span></div> : null}
        <button type="button" className="vrm-rtv-plein" data-bon-colis-suivant="" onClick={onSuivant}>{tr('bonColis.suivant')}</button>
      </section>
    );
  }
  const etape = C.premier ? (C.premier.role.role === 'carton' ? 'bordereau' : 'carton') : 'debut';
  return (
    <p className="vrm-rtv-aide-txt vrm-bon-colis-etape" role="status" aria-live="polite" data-bon-colis-etape={etape} data-bon-colis-msg={C.msg || undefined}>
      {C.msg === 'ni' ? tr('bonColis.ni') + ' · ' : C.msg === 'deuxCartons' || C.msg === 'deuxEnvois' ? tr('bonColis.pasSu.' + C.msg) + ' · ' : ''}
      {tr('bonColis.etape.' + etape, { n: C.premier && C.premier.role.role === 'carton' ? C.premier.role.cles.join(' / ') : '' })}
    </p>
  );
}

export default function ScannerRetrouver({ Photo = null, onFermer, onChercher = null, onAttendreSources = null, onRelier = null, codeInitial = '', zIndex = 18000, children = null, arrivee = false, onArrivee = null, indexHorsLigne = null, depuis = '', onAbandon = null }) {
  React.useEffect(() => { noterUsage('scan-ouvert'); }, []);   // (18 déc., pilotage-admin) parcours du scanner : ouvert
  // (20 déc., demos-anim) la première ouverture propose sa démo une fois (src/demos/offrir.js, à la demande).
  React.useEffect(() => { const t = setTimeout(() => { import('./demos/offrir.js').then((m) => m.offrirDemo('scanner')).catch(() => {}); }, 1200); return () => clearTimeout(t); }, []);
  useLangue();
  const video = React.useRef(null);
  const saisieRef = React.useRef(null);
  const [res, setRes] = React.useState(null);          // { etat, lu, trouve?, trouves?, brut, n, manques? }
  const [choisi, setChoisi] = React.useState(null);    // dans « plusieurs » : celui qu'il a touché
  const [indice, setIndice] = React.useState('');      // un code lu qui n'est pas un n° de suivi (la caméra continue)
  const [saisie, setSaisie] = React.useState('');
  const [clavier, setClavier] = React.useState(false);
  const [lampe, setLampe] = React.useState(null);      // null : pas de lampe ; false / true
  const [zoom, setZoom] = React.useState(null);        // (17 nov.) null : pas de zoom ; sinon le zoom posé (1, 2…)
  const [luAt, setLuAt] = React.useState(0);           // (17 nov.) l'instant où un code a été lu (le viseur le montre tout de suite)
  const piste = React.useRef(null);
  const bip = React.useRef(null); if (!bip.current) bip.current = creerBip();
  const n = React.useRef(0);
  const enCours = React.useRef(null);                  // la lecture qui attend les sources
  const resRef = React.useRef(null); resRef.current = res;
  // (24 nov., lot scanner-universel) LA RAFALE (au bureau de poste) : chaque résultat s'ajoute à la liste, la caméra
  // continue ; rien ne s'ouvre seul. Gardée sur CET appareil (une commodité, `localStorage`).
  const [rafale, setRafale] = React.useState(() => !arrivee && lireRafale());
  const rafaleRef = React.useRef(rafale); rafaleRef.current = rafale && !arrivee;
  const [liste, setListe] = React.useState([]);
  const [bandeau, setBandeau] = React.useState(null);   // { code, at } : le code lu, montré 1 s
  const [reste, setReste] = React.useState(false);      // il a touché la fiche : elle ne s'ouvre plus seule
  const auto = !arrivee && ENTREES_UNIVERSELLES.has(String(depuis || ''));
  // (24 déc., proposition 101) LE CONTRÔLE « BON COLIS » : deux lectures (le N° du carton, le bordereau — dans l'ordre qu'il veut)
  // comparées par src/bonColis.js : OUI · STOP · doute · pas su. Rien n'est ouvert ni écrit ; « Suivant » recommence.
  const [controle, setControle] = React.useState(false);
  const [ctl, setCtl] = React.useState(null);   // { premier: { role, r } } · { verdict, a, b } · { msg }
  const ctlRef = React.useRef(null); ctlRef.current = controle && !arrivee ? (ctl || {}) : null;
  // (21 déc., scanner-colis — revue) Ouvert depuis les VENTES : le « que faire » d'un achat (ouvrir l'achat sur vinted.fr) ne s'y dit pas.
  const scanVente = depuis === 'envoyer' || depuis === 'ventes';
  // Le résultat posé : à la feuille, ou — en rafale — à la liste (la caméra reprend aussitôt).
  const poser = React.useCallback((r) => {
    // Le code lu reste montré 1 s À PARTIR du résultat (une lecture qui a attendu ses sources le remontre).
    if (r && r.etat !== 'attente' && r.brut) setBandeau({ code: String(r.brut), at: Date.now() });
    if (r && r.etat !== 'attente' && ctlRef.current) {
      const C = ctlRef.current;
      if (C.verdict) return;
      let regles = null; try { regles = lireSourcesColis().regles || null; } catch (_) { regles = null; }
      const o = regles && typeof regles.cleNum === 'function' ? { cleNum: regles.cleNum } : {};
      const role = roleScan(r, o);
      setRes(null);
      if (!role) { setCtl({ ...C, msg: 'ni', brut: String(r.brut || '') }); return; }
      if (!C.premier) { setCtl({ premier: { role, r } }); return; }
      const v = verdictBonColis(C.premier.role, role, o);
      if (v.etat === 'pasSu' && (v.raison === 'deuxCartons' || v.raison === 'deuxEnvois')) { setCtl({ premier: { role, r }, msg: v.raison }); return; }
      vibrer(v.etat === 'oui' ? 40 : [90, 60, 90, 60, 90]); try { bip.current(v.etat === 'oui'); } catch (_) {}
      setCtl({ verdict: v, a: C.premier, b: { role, r } });
      return;
    }
    if (r && r.etat !== 'attente' && rafaleRef.current) {
      setListe((L) => {
        const cle = r.etat === 'un' && r.trouve ? `${r.trouve.sorte}:${r.trouve.cle}` : 'code:' + normaliserN(r.brut);
        if (L.some((x) => x.cle === cle)) return L;
        return [{ ...r, cle }, ...L].slice(0, 60);
      });
      setRes(null);
      return;
    }
    setReste(false);
    setRes(r);
  }, []);

  const dejaCherches = React.useRef(new Set());       // (17 nov.) codes déjà cherchés dans les étiquettes, sans résultat
  // (24 nov., lot scanner-universel) Un code de la CAMÉRA qui n'est rien : « Inconnu », le texte lu et « Chercher », sans
  // arrêter la caméra (un 2e code d'étiquette ne doit pas bloquer le scan). L'arrivée garde son indice d'avant.
  const [inconnu, setInconnu] = React.useState('');
  // (21 déc., scanner-colis) Hors ligne, le résultat vient de l'index gardé sur cet appareil : SA date (jamais « à jour »).
  const [perime, setPerime] = React.useState(0);
  const direInconnu = (brut) => { if (arrivee) setIndice(court(brut)); else { setIndice(''); setInconnu(String(brut)); } };
  const resoudre = React.useCallback((brut, { tape = false } = {}) => {
    noterUsage('scan-lu');   // (18 déc., pilotage-admin) parcours du scanner : un code lu (un compte, jamais le code)
    setPerime(0);
    const lu = lireCodeColis(brut);
    // (17 nov., lot scan-bordereau-vente) Un code qui n'est pas un n° de suivi (le grand code d'une étiquette
    // Mondial Relay / InPost, un code de dépôt…) est cherché, tel quel, dans le texte des étiquettes de SES ventes
    // (src/etiquettesScan.js) : une identité exacte. Trop court ⇒ jamais cherché.
    const cherchable = codeCherchable(brut);
    const code = normaliserCode(brut);
    // (23 nov., lot scan-achat) Un n° TAPÉ (ou lu par la douchette) qui n'est pas un n° de suivi peut être le n° de
    // TRANSACTION d'un achat ou le CODE DE RETRAIT d'un colis : une identité exacte (`achatParIdentite`), cherchée une
    // fois les sources lues. Jamais pour une lecture de la caméra (un code quelconque ne doit rien ouvrir).
    // (27 nov., lot scan-ce-matin) À L'ARRIVÉE (au point relais), la CAMÉRA y a droit aussi : le QR / code-barres du
    // retrait porte le code de retrait ENTIER — une identité exacte (`achatDuRetraitScan`, src/arriveeAchat.js).
    const idPossible = (tape || arrivee) && normaliserN(brut).length >= 4;
    // (24 nov., lot scanner-universel) Hors arrivée, TOUT code lu est soumis à la reconnaissance universelle
    // (src/scanUniversel.js : suivi, transaction, code de retrait, N°, boîte) — identités exactes seulement.
    // Un code de la caméra déjà dit « inconnu » ne relance rien (la caméra le relit en boucle).
    const univ = !arrivee && normaliserN(brut).length > 0 && !(!tape && dejaCherches.current.has(code));
    if (!lu && !idPossible && !univ && (arrivee || !cherchable || (!tape && dejaCherches.current.has(code)))) {
      if (tape) { n.current += 1; setRes({ etat: 'pasReconnu', brut: String(brut), n: n.current, cherche: dejaCherches.current.has(code) }); vibrer([30, 60, 30]); bip.current(false); }
      else direInconnu(brut);
      return;
    }
    setIndice('');
    const finir = (incomplet, Sf = null) => {
      const S = Sf || lireSourcesColis();
      const parId = idPossible ? achatParIdentite(brut, S.enregistrements) : { etat: 'aucun' };
      const luId = parId.etat !== 'aucun' ? { suivi: normaliserN(brut), nom: null, transporteur: null, forme: parId.par } : null;
      const trouvesId = parId.etat === 'un' ? [parId.trouve] : parId.etat === 'plusieurs' ? parId.trouves : [];
      if (arrivee) {
        n.current += 1;
        // (27 nov., lot scan-ce-matin) Le n° de suivi, puis le CODE DE RETRAIT ENTIER (caméra ou saisie) : `achatDuRetraitScan`
        // (src/arriveeAchat.js). Tapé : le n° de TRANSACTION d'un achat aussi (`achatParIdentite`). Rien d'autre ne relie.
        let ra = achatDuRetraitScan(brut, lu, S.enregistrements);
        if (ra.etat !== 'un' && ra.etat !== 'plusieurs' && tape && luId) {
          const A = trouvesId.filter((x) => x.sorte === 'achat');
          if (A.length === 1) ra = { etat: 'un', lu: luId, trouve: A[0] };
          else if (A.length > 1) ra = { etat: 'plusieurs', lu: luId, trouves: A };
        }
        // Ni n° de suivi ni code connu : la caméra se tait (un code quelconque n'ouvre rien), la saisie dit « pas reconnu ».
        if (!lu && (ra.etat === 'aucun' || ra.etat === 'pasReconnu')) { if (tape) { setRes({ etat: 'pasReconnu', brut: String(brut), n: n.current }); vibrer([30, 60, 30]); bip.current(false); } else { setRes(null); setIndice(court(brut)); } return; }
        const bon = ra.etat === 'un' || ra.etat === 'plusieurs';
        vibrer(bon ? 40 : [30, 60, 30]); bip.current(bon); setChoisi(null);
        setRes({ ...ra, brut: String(brut), n: n.current, manques: incomplet || !bon ? S.manques : [], incomplet: !!incomplet });
        if (ra.etat === 'un' && onArrivee) { const t = ra.trouve; setTimeout(() => { try { onArrivee(t, ra.lu || lu); } catch (_) {} }, 0); }
        return;
      }
      // (24 nov., lot scanner-universel) LA RECONNAISSANCE UNIVERSELLE : n° de suivi, n° de transaction, code de retrait,
      // N° VRM / SKU (la paire), boîte (EAN, jamais une identité). Toutes les identités EXACTES réunies : une ⇒ elle,
      // plusieurs ⇒ la liste. La caméra y a droit comme la saisie : seule l'égalité exacte relie (§5).
      const u = reconnaitre(brut, { enregistrements: S.enregistrements, regles: S.regles, camera: !tape });
      if (u.etat === 'ean') {
        n.current += 1; vibrer([30, 60, 30]); bip.current(false); setChoisi(null);
        poser({ etat: 'ean', lu: u.lu, brut: String(brut), n: n.current, par: [] });
        return;
      }
      let r = u.etat === 'un' ? { etat: 'un', lu: u.lu, trouve: u.trouve, par: u.par, parIdentite: u.par[0] }
        : u.etat === 'plusieurs' ? { etat: 'plusieurs', lu: u.lu, trouves: u.trouves, par: u.par, parIdentite: u.par[0] }
        : { etat: 'aucun', lu: lu || null, numero: u.numero || null };
      if (r.etat !== 'un' && r.etat !== 'plusieurs' && luId) r = trouvesId.length === 1 ? { etat: 'un', lu: luId, trouve: trouvesId[0], parIdentite: parId.par } : { etat: 'plusieurs', lu: luId, trouves: trouvesId, parIdentite: parId.par };
      const trouveR = r.etat === 'un' || r.etat === 'plusieurs';
      if (r.etat === 'aucun' && cherchable && S.chercheurs && S.chercheurs.length && !dejaCherches.current.has(code)) {
        setRes({ etat: 'attente', lu, brut: String(brut), n: n.current, etiquettes: true });
        // (29 nov., lot achats-plus) Le code a été LU comme un n° (un GeoLabel Colissimo, un DataMatrix qui porte l'ID13) :
        // c'est CE n°, imprimé en clair sur l'étiquette, qu'on y cherche — pas la chaîne entière du code (adresse, poids…).
        const codeE = lu && normaliserCode(lu.suivi).length >= CODE_MIN ? normaliserCode(lu.suivi) : code;
        chercherCodeSources(codeE, S.chercheurs, { brut: String(brut), suivi: lu && lu.suivi ? String(lu.suivi) : '' }).then((rc) => {
          n.current += 1;
          if (rc.etat === 'un' || rc.etat === 'plusieurs') {
            vibrer(40); bip.current(true); setChoisi(null);
            const luE = lu || { suivi: code, nom: null, transporteur: null, forme: 'etiquette' };
            poser(rc.etat === 'un' ? { etat: 'un', lu: luE, trouve: rc.trouves[0], brut: String(brut), n: n.current, parEtiquette: true }
              : { etat: 'plusieurs', lu: luE, trouves: rc.trouves, brut: String(brut), n: n.current, parEtiquette: true });
            return;
          }
          if (rc.etat === 'aucun') dejaCherches.current.add(code);
          if (!lu) {
            if (tape) { poser({ etat: 'pasReconnu', brut: String(brut), n: n.current, cherche: true, pasSu: rc.etat === 'pasSu', numero: r.numero || null }); vibrer([30, 60, 30]); bip.current(false); }
            else { setRes(null); direInconnu(brut); }
            return;
          }
          vibrer([30, 60, 30]); bip.current(false); setChoisi(null);
          poser({ ...r, brut: String(brut), n: n.current, manques: S.manques, incomplet: !!incomplet, cherche: true, pasSu: rc.etat === 'pasSu' });
        });
        return;
      }
      if (!lu && !trouveR) {
        n.current += 1;
        if (tape) { poser({ etat: 'pasReconnu', brut: String(brut), n: n.current, numero: r.numero || null }); vibrer([30, 60, 30]); bip.current(false); }
        else { setRes(null); dejaCherches.current.add(code); direInconnu(brut); }
        return;
      }
      n.current += 1;
      const bon = r.etat === 'un' || r.etat === 'plusieurs';
      vibrer(bon ? 40 : [30, 60, 30]); bip.current(bon);
      setChoisi(null);
      poser({ ...r, brut: String(brut), n: n.current, manques: incomplet || r.etat === 'aucun' ? S.manques : [], incomplet: !!incomplet });
    };
    const t0 = Date.now();
    const essayer = () => {
      enCours.current = null;
      const S = lireSourcesColis();
      // (21 déc., scanner-colis) Hors ligne, les écrans ne relisent rien : ce qu'ils ont en mémoire PLUS l'index gardé sur CET
      // appareil (src/retrouverColis.js `lireIndexScan`, fusionné par sorte + clé, la mémoire gagne : n° EXACT, jamais un code de
      // retrait) reconnaissent le colis, et le scanner dit de quand datent les données. Rien de gardé ⇒ comme en ligne.
      if (!arrivee && horsLigneScan()) {
        const I = lireIndexScan();
        if (I) {
          const vus = new Set(S.enregistrements.map((e) => `${e.sorte || ''}:${e.cle}`));
          const L = S.enregistrements.concat(I.l.filter((e) => !vus.has(`${e.sorte || ''}:${e.cle}`)));
          setPerime(I.at); finir(false, { pret: true, enregistrements: L, manques: [], chercheurs: [], regles: S.regles || null }); return;
        }
      }
      if (S.pret) { finir(false); return; }
      // (20 nov., lot arrivee-scan) L'arrivée ne cherche que des ACHATS : leur liste lue (même en cache, hors ligne) suffit,
      // les ventes et bordereaux pas lus ne peuvent pas porter un achat. Achats pas lus ⇒ on attend, comme avant.
      if (arrivee && achatsLus(S)) { finir(false); return; }
      // Hors ligne, les écrans ne relisent rien : les achats connus de CET appareil (l'index gardé à la dernière lecture
      // complète, par n° de suivi — src/App.jsx `garderIndexArrivee`) reconnaissent le colis. Jamais en ligne (on relit).
      if (arrivee && typeof indexHorsLigne === 'function' && typeof navigator !== 'undefined' && navigator.onLine === false) {
        const L = indexHorsLigne();
        if (Array.isArray(L) && L.length) { finir(false, { pret: true, enregistrements: L, manques: [] }); return; }
      }
      // Une source pas lue n'est jamais « rien » (ni « un seul » : l'autre source pourrait porter le même n°) :
      // on attend qu'elles soient lues ; au-delà de 10 s, on dit ce qui manque.
      if (Date.now() - t0 >= ATTENTE_SOURCES_MS) { finir(true); return; }
      setRes({ etat: 'attente', lu, brut: String(brut), n: n.current });
      enCours.current = setTimeout(essayer, 300);
    };
    if (enCours.current) clearTimeout(enCours.current);
    if (!lireSourcesColis().pret && onAttendreSources) { try { onAttendreSources(); } catch (_) {} }
    essayer();
  }, [onAttendreSources, arrivee, onArrivee, indexHorsLigne, poser]);

  // La caméra lit en continu ; une fiche montrée, elle ne remplace plus rien tant qu'il ne rescanne pas.
  const traiter = React.useCallback((brut) => {
    if (resRef.current) return;   // une fiche, une liste, un message ou une attente est montré
    if (ctlRef.current && ctlRef.current.verdict) return;   // (24 déc., proposition 101) le verdict reste devant tant qu'il ne touche pas « Suivant »
    setLuAt(Date.now());
    setBandeau({ code: String(brut), at: Date.now() });
    resoudre(brut);
  }, [resoudre]);
  // (8 déc.) L'écran et l'image de la caméra, mesurés : la boîte de la vidéo, la fenêtre et la zone lue en découlent.
  const racine = React.useRef(null);
  // (12 déc., lot accessibilite) Fenêtre modale plein écran : le focus y ENTRE, Tab y reste, et revient au bouton « Scanner » à la
  // fermeture (mesuré avant : Tab sortait 7 fois sur 25 sous le voile, le focus tombait sur <body>). Échap reste le sien (plus bas).
  useModaleAccessible(null, true, racine);
  const [image, setImage] = React.useState(false);
  const [essai, setEssai] = React.useState(0);       // (18 déc.) « Réessayer » : la caméra est redemandée
  const [geo, setGeo] = React.useState(() => ({ vw: typeof window !== 'undefined' ? window.innerWidth : 0, vh: typeof window !== 'undefined' ? window.innerHeight : 0, W: 0, H: 0 }));
  React.useEffect(() => {
    const v = video.current;
    const lire = () => {
      const r = racine.current;
      const vw = r && r.clientWidth ? r.clientWidth : window.innerWidth, vh = r && r.clientHeight ? r.clientHeight : window.innerHeight;
      const W = v ? v.videoWidth : 0, H = v ? v.videoHeight : 0;
      setGeo((g) => (g.vw === vw && g.vh === vh && g.W === W && g.H === H ? g : { vw, vh, W, H }));
    };
    // (31 déc., Julien : « un petit carré, après ça zoome, un gros carré dégueulasse ») Montrée à la première image (18 déc.), la caméra
    // de l'iPhone changeait ENCORE de taille sous ses yeux. Elle ne se montre que STABLE (src/imageStable.js), déjà à sa taille
    // définitive ; une taille qui change la cache aussitôt, sans fondu.
    const lacher = suivreImageStable(v, setImage);
    lire();
    const evs = ['loadedmetadata', 'loadeddata', 'resize', 'playing', 'timeupdate'];
    if (v) evs.forEach((e) => v.addEventListener(e, lire));
    window.addEventListener('resize', lire);
    const vv = window.visualViewport; if (vv) vv.addEventListener('resize', lire);
    return () => { lacher(); if (v) evs.forEach((e) => v.removeEventListener(e, lire)); window.removeEventListener('resize', lire); if (vv) vv.removeEventListener('resize', lire); };
  }, []);
  const haut = !!(res && res.etat !== 'attente');
  const fen = fenetreDe(geo.vw, geo.vh, haut);
  const couv = couvertureDe(geo.vw, geo.vh, geo.W, geo.H);
  // La zone lue est recalculée À CHAQUE lecture, sur l'image et l'écran du moment (la première image n'attend pas
  // le rendu qui suit son arrivée) : c'est la même règle que la fenêtre dessinée.
  const hautRef = React.useRef(haut); hautRef.current = haut;
  const zonesMaintenant = React.useCallback(() => {
    const v = video.current, r = racine.current;
    const vw = r && r.clientWidth ? r.clientWidth : window.innerWidth, vh = r && r.clientHeight ? r.clientHeight : window.innerHeight;
    const c = v ? couvertureDe(vw, vh, v.videoWidth, v.videoHeight) : null;
    return c ? zonesDe(fenetreDe(vw, vh, hautRef.current), c, vw, vh) : ZONE;
  }, []);
  const zone0 = couv ? zoneDe(fen, couv) : null;   // la fenêtre (data-scan-r-zone)
  // (18 déc.) Un résultat montré (hors rafale) : la caméra est RENDUE (Julien : le témoin rouge de l'iPhone) ; l'image du
  // moment reste, figée (`figee`), sous la fiche. « Scanner un autre colis » la reprend.
  const actif = !haut;
  const figee = React.useRef(null);
  const [aFigee, setAFigee] = React.useState(false);
  React.useLayoutEffect(() => {
    if (actif) return;
    const v = video.current, c = figee.current;
    try { if (v && c && v.videoWidth > 0 && v.readyState >= 2) { c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); setAFigee(true); } } catch (_) {}
    setImage(false);
  }, [actif]);
  React.useEffect(() => { if (image) setAFigee(false); }, [image]);
  const opts = React.useMemo(() => ({
    essai, actif,
    get zone() { return zonesMaintenant(); }, pause: 90,
    // (18 déc.) Plusieurs codes sur l'étiquette (un code de tri à côté du n° de suivi) : UN par image, celui qui est un
    // n° de suivi d'une forme connue, ou le code ENTIER d'un colis connu (n° ou code de retrait, égalité exacte), d'abord.
    choisir: (vals, n) => codeAPrendre(vals, (x) => !!lireCodeColis(x) || codeConnu(x), n),   // (ZXing en JavaScript seulement : le lecteur WebAssembly lit chaque image, sans pause)
    surFlux: (flux) => {
      try {
        const t = flux && flux.getVideoTracks ? flux.getVideoTracks()[0] : null; piste.current = t || null;
        const caps = t && typeof t.getCapabilities === 'function' ? t.getCapabilities() : null;
        setLampe(caps && caps.torch ? false : null);
        // (18 déc., Julien : « un petit cadre et après ça zoome ») Plus de zoom posé tout seul : l'image reste à l'échelle
        // où elle s'ouvre ; « 2× » seulement sur SON toucher.
        const z = zoomDe(t);
        setZoom(z && z.max >= ZOOM_LOIN ? z.valeur : null);
      } catch (_) { setLampe(null); setZoom(null); }
    },
  }), [zonesMaintenant, essai, actif]);
  const camera = useLectureCamera(video, traiter, opts);

  React.useEffect(() => () => { if (enCours.current) clearTimeout(enCours.current); }, []);
  // (16 nov., lot scan-achat) Un code DÉJÀ lu (la douchette) à l'ouverture, ou pendant que le scanner est ouvert.
  React.useEffect(() => { if (codeInitial) resoudre(codeInitial, { tape: true }); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    const f = (ev) => { const c = ev && ev.detail && ev.detail.code; if (!c) return; setRes(null); setChoisi(null); resoudre(String(c), { tape: true }); };
    window.addEventListener(EV_RETROUVER_CODE, f); return () => window.removeEventListener(EV_RETROUVER_CODE, f);
  }, [resoudre]);
  // L'app dessous n'est plus dessinée tant que le scanner la couvre (scanner-retrouver.css), rendue à la fermeture.
  // (17 nov., lot scan-instantane) Rendue APRÈS la première image qui suit la fermeture : redessiner toute l'app
  // (le style de chaque élément) dans la même tâche que la fiche ouverte retardait la fiche (banc scan-instantane).
  React.useEffect(() => {
    const h = document.documentElement; SCANNERS_OUVERTS.n += 1; h.setAttribute('data-scan-retrouver', '');
    return () => { SCANNERS_OUVERTS.n -= 1; const rendre = () => { if (SCANNERS_OUVERTS.n <= 0) h.removeAttribute('data-scan-retrouver'); };
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => setTimeout(rendre, 0)); else rendre(); };
  }, []);
  React.useEffect(() => {
    const f = (e) => { if (e.key === 'Escape') { if (resRef.current) { setRes(null); setChoisi(null); } else if (onAbandon || onFermer) (onAbandon || onFermer)(); } };
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f);
  }, [onFermer, onAbandon]);
  // Sans caméra (ordinateur sans webcam, refus) : la saisie prend la main.
  React.useEffect(() => { if (camera === 'sans') { setClavier(true); setTimeout(() => { try { saisieRef.current && saisieRef.current.focus({ preventScroll: true }); } catch (_) {} }, 50); } }, [camera]);
  // Un indice (« ce code n'est pas un n° de suivi ») s'efface seul.
  React.useEffect(() => { if (!indice) return undefined; const t = setTimeout(() => setIndice(''), 2600); return () => clearTimeout(t); }, [indice]);
  React.useEffect(() => { if (!inconnu) return undefined; const t = setTimeout(() => setInconnu(''), 4000); return () => clearTimeout(t); }, [inconnu]);

  const basculerLampe = async () => {
    const t = piste.current; if (!t || lampe == null) return;
    const v = !lampe;
    try { await t.applyConstraints({ advanced: [{ torch: v }] }); setLampe(v); } catch (_) { setLampe(null); }
  };
  // (17 nov.) « 2× / 1× » : de plus loin, ou tout près (une étiquette qui déborde du viseur).
  const basculerZoom = async () => {
    const t = piste.current; if (!t || zoom == null) return;
    const z = zoomDe(t); if (!z) { setZoom(null); return; }
    const v = await poserZoom(t, zoom >= ZOOM_LOIN ? z.min : ZOOM_LOIN);
    if (v != null) setZoom(v);
  };
  React.useEffect(() => { if (!luAt) return undefined; const t = setTimeout(() => setLuAt(0), 700); return () => clearTimeout(t); }, [luAt]);
  // (8 déc.) UN CODE TROUVÉ (une fiche ou le choix, à la feuille ou dans la rafale) : la fenêtre s'allume un instant —
  // en même temps que la vibration courte (`vibrer(40)`, là où l'appareil sait vibrer) et le bip.
  const [flash, setFlash] = React.useState(0);
  const flashN = React.useRef(0);
  React.useEffect(() => {
    const bon = (x) => x && (x.etat === 'un' || x.etat === 'plusieurs');
    const r = bon(res) ? res : bon(liste[0]) ? liste[0] : null;
    if (!r || r.n === flashN.current) return;
    flashN.current = r.n; setFlash(Date.now());
  }, [res, liste]);
  React.useEffect(() => { if (!flash) return undefined; const t = setTimeout(() => setFlash(0), 650); return () => clearTimeout(t); }, [flash]);
  const valider = (e) => { e.preventDefault(); const s = saisie.trim(); if (!s) return; setBandeau({ code: s, at: Date.now() }); resoudre(s, { tape: true }); setSaisie(''); };
  // (24 nov.) Le code lu reste une seconde à l'écran (avec ce qu'il est), puis s'efface.
  React.useEffect(() => { if (!bandeau) return undefined; const t = setTimeout(() => setBandeau(null), OUVERTURE_MS); return () => clearTimeout(t); }, [bandeau]);
  // Le retour au toucher : une vibration courte là où l'appareil sait vibrer (Android ; l'iPhone se tait), le bip sinon.
  const autre = () => { setRes(null); setChoisi(null); setIndice(''); setInconnu(''); };
  // (17 nov., lot scan-instantane) « Ouvrir la vente » : LA FICHE de la vente s'ouvre À L'INSTANT avec ce que le
  // scanner sait déjà (N°, transaction, photo, titre, état — les identités de CETTE vente, jamais un titre), puis
  // Ventes se place dessous sur la ligne de cette vente ; la ligne trouvée, la fiche devient la sienne et se
  // remplit (récapitulatif, gestes : `fiche=` dans le lien, src/cibleNotif.js). Avant : l'écran Ventes, défiler,
  // puis un toucher simulé sur la ligne, rejoué à 0,7, 1,6 et 3 s — lent, et la fiche se rouvrait.
  const ouvrir = (e) => {
    // (24 nov., lot scanner-universel) Une PAIRE (N° VRM, SKU) : SA fiche (« Tout sur le N° », `vrm:fiche-paire`).
    if (e && e.sorte === 'paire' && e.num) {
      if (onFermer) onFermer();
      const n0 = String(e.num);
      const aller = () => { try { window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: n0 })); } catch (_) {} };
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => setTimeout(aller, 0)); else aller();
      return;
    }
    if (!e || !e.lien) return;
    let lien = e.lien;
    const tx = e.sorte === 'vente' && e.site === 'vinted' && /^v:\d+$/.test(String(e.cle || '')) ? String(e.cle).slice(2) : '';
    if (tx) {
      const cle = cleLigne({ contexte: 'vente', site: 'vinted', cle: 'scan-' + tx });
      try {
        ouvrirLigne({ cle, contexte: 'vente', site: 'vinted', nums: e.num ? [String(e.num)] : [], item: '', tx, suivi: '', photo: e.photo || '', titre: e.titre || '', prix: '', sous: e.etat || '' });
        lien += '&fiche=' + encodeURIComponent(cle);
      } catch (_) {}
    }
    if (onFermer) onFermer();
    // L'écran dessous (Ventes, la ligne) se place APRÈS la première image de la fiche : la fiche ne l'attend pas.
    const aller = () => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: lien })); } catch (_) {} };
    if (tx && typeof requestAnimationFrame === 'function') requestAnimationFrame(() => setTimeout(aller, 0)); else aller();
  };
  const chercher = (lu) => { if (onChercher && lu) onChercher(lu.suivi); if (onFermer) onFermer(); };
  const chercherTexte = (t) => { const v = String(t || '').trim(); if (!v) return; if (onChercher) onChercher(v.slice(0, 64)); if (onFermer) onFermer(); };
  // (16 nov., lot scan-achat) « Ranger » : l'atelier d'arrivée s'ouvre une fois le scanner fermé (il le couvrirait).
  const ranger = (e) => { if (onFermer) onFermer(); setTimeout(() => { try { e.ranger(); } catch (_) {} }, 60); };
  // « Relier à un achat » : le n° lu part avec la demande ; SON clic dans la liste relie (src/relierColis.js).
  // (23 nov.) « Déjà vendue ? Relier à une vente » : la feuille d'Achats s'ouvre sur CET achat, une fois le scanner fermé.
  const relierVente = (e) => { if (onFermer) onFermer(); setTimeout(() => { try { e.relierVente(); } catch (_) {} }, 60); };
  const relier = (lu) => { if (!lu || !onRelier) return; if (onFermer) onFermer(); setTimeout(() => { try { onRelier({ suivi: lu.suivi, transporteur: lu.transporteur || '', nom: lu.nom || '' }); } catch (_) {} }, 60); };
  const pasCa = () => { setRes(null); setChoisi(null); setIndice(tr('scan.a.pasCaIndice')); };
  const montrer = arrivee ? null : res && res.etat === 'un' ? res.trouve : res && res.etat === 'plusieurs' && choisi ? choisi : null;
  const choisirArrivee = (e) => { if (onArrivee) onArrivee(e, res ? res.lu : null); };
  // (17 nov.) Une vente trouvée : le morceau de la fiche se charge PENDANT qu'il lit la feuille (« Ouvrir » n'attend pas le réseau).
  const venteMontree = !!(montrer && montrer.sorte === 'vente');
  React.useEffect(() => { if (venteMontree) import('./FichePaire.jsx').catch(() => {}); }, [venteMontree]);
  const sansCam = camera === 'sans';
  // (24 nov., lot scanner-universel) L'OUVERTURE DIRECTE : une seule fiche (vente, retour, colis, paire) trouvée depuis une
  // entrée universelle s'ouvre après 1 s ; son toucher sur la feuille l'arrête (« Rester ici »).
  const aOuvrir = auto && !rafale && !reste && res && res.etat === 'un' && res.trouve && OUVRE_SEULE.has(res.trouve.sorte) ? res.trouve : null;
  const ouvrirRef = React.useRef(ouvrir); ouvrirRef.current = ouvrir;
  const [parti, setParti] = React.useState(false);
  React.useEffect(() => {
    setParti(false);
    if (!aOuvrir) return undefined;
    const r0 = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => setParti(true)) : null;
    const t = setTimeout(() => { try { ouvrirRef.current(aOuvrir); } catch (_) {} }, OUVERTURE_MS);
    return () => { clearTimeout(t); if (r0 && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(r0); };
  }, [aOuvrir]);
  const basculerControle = () => { const v = !controle; setControle(v); setCtl(null); setRes(null); setChoisi(null); };
  const basculerRafale = () => { const v = !rafale; setRafale(v); ecrireRafale(v); if (v) { setRes(null); setChoisi(null); } };
  const ouvrirDeListe = (x) => {
    if (!x) return;
    if (x.etat === 'un' && x.trouve) { if (x.trouve.sorte === 'achat') { setRafale(false); setRes(x); return; } ouvrir(x.trouve); return; }
    if (x.etat === 'plusieurs') { setRafale(false); setChoisi(null); setRes(x); }
  };
  const derniere = rafale && liste.length ? liste[0] : null;
  const genreBandeau = bandeau && res && res.brut === bandeau.code ? genreLu(res) : bandeau && derniere && derniere.brut === bandeau.code ? genreLu(derniere) : '';

  return createPortal(
    <div className={'vrm-rtv' + (res && res.etat !== 'attente' ? ' a-resultat' : '') + (rafale && !arrivee && liste.length ? ' a-rafale' : '') + (sansCam ? ' sans-camera' : '') + (image && couv && !sansCam ? ' a-image' : '') + (aFigee ? ' a-figee' : '')} role="dialog" aria-modal="true" aria-label={arrivee ? tr('arv.scan.titre') : tr('scan.r.titre')} data-scan-arrivee={arrivee ? '' : undefined}
      data-scan-r="" data-scan-r-camera={camera} data-scan-r-etat={res ? res.etat : ''} data-scan-r-n={res ? res.n : 0} style={{ zIndex }}
      ref={racine} data-scan-r-zone={zone0 ? ['x', 'y', 'l', 'h'].map((k) => zone0[k].toFixed(4)).join(',') : undefined}>
      {children}
      {/* (8 déc.) La caméra plein écran : la boîte de l'image calculée (`couvertureDe`), aucun logo, aucun titre dessus. */}
      <div className="vrm-rtv-vue" aria-hidden="true">
        <canvas ref={figee} className="vrm-rtv-figee" style={couv ? { left: couv.l + 'px', top: couv.t + 'px', width: couv.w + 'px', height: couv.h + 'px' } : undefined}/>
        <video ref={video} playsInline muted autoPlay data-scan-r-video=""
          style={couv ? { left: couv.l + 'px', top: couv.t + 'px', width: couv.w + 'px', height: couv.h + 'px', right: 'auto', bottom: 'auto' } : undefined}/>
      </div>
      <header className="vrm-rtv-tete">
        <button type="button" className="vrm-rtv-rond" data-scan-r-fermer="" aria-label={tr('scan.r.fermer')} onClick={onAbandon || onFermer}><span className="vrm-rtv-pil" aria-hidden="true"><Icone d={I_FERMER} taille={16}/></span></button>
      </header>
      {!sansCam ? (
        <div className={'vrm-rtv-viseur' + (res && (res.etat === 'un' || res.etat === 'plusieurs') ? ' is-trouve' : '') + (luAt || (res && res.etat === 'attente') ? ' is-lu' : '') + (flash ? ' is-flash' : '')} aria-hidden="true"
          data-scan-r-lu-vu={luAt ? '1' : ''} data-scan-r-fenetre="" data-scan-r-flash={flash ? '1' : '0'}
          style={{ left: fen.l + 'px', top: fen.t + 'px', width: fen.w + 'px', height: fen.h + 'px' }}>
          <i/><i/><i/><i/><span className="vrm-rtv-coche"><Icone d={I_COCHE} taille={26}/></span>
        </div>
      ) : null}
      {/* (18 déc.) Le code de retrait déjà montré en grand sur la fiche n'est pas redit dans la pastille du haut. */}
      {/* (21 déc., scanner-colis — revue) Le bandeau ne vit que pendant la visée : dès qu'une feuille de résultat est là, c'est
          ELLE qui dit LE numéro rapproché (une fois, en entier) ; le code brut, s'il diffère, est sous « Pourquoi ? ». */}
      {bandeau && (!res || res.etat === 'attente') ? (
        <p className="vrm-rtv-lu-bandeau" data-scan-u-lu={normaliserN(bandeau.code)} aria-hidden="true">
          {genreBandeau ? <small data-scan-u-genre="">{genreBandeau}</small> : null}<span className="vrm-rtv-mono">{normaliserN(bandeau.code)}</span>
        </p>
      ) : null}
      <div className="vrm-rtv-aide" role="status" aria-live="polite" style={sansCam ? undefined : { top: (fen.t + fen.h + 16) + 'px' }}>
        {sansCam ? <div className="vrm-rtv-sanscam" data-scan-r-sans-camera={raisonCamera() || ''}>
            <span className="vrm-rtv-sanscam-icone" aria-hidden="true"><Icone d={I_CAMERA_BARREE} taille={26}/></span>
            <p className="vrm-rtv-sanscam-titre">{tr('scan.r.cam.titre.' + cleCamera())}</p>
            <p className="vrm-rtv-sanscam-sous" title={phraseCamera()}>{tr('scan.r.cam.sous.' + cleCamera())}</p>
            {cleCamera() !== 'sans' ? <button type="button" className="vrm-rtv-touche" data-scan-r-reessayer="" onClick={() => setEssai((x) => x + 1)}>{tr('scan.r.reessayer')}</button> : null}
          </div>
          : inconnu && !res ? <>
            <p className="vrm-rtv-aide-txt is-indice" data-acc-echec="colis.retrouver" data-acc-raison="pasReconnu" data-scan-u-inconnu={normaliserN(inconnu)} data-scan-c-aucun={normaliserN(inconnu)}>{tr('scc.aucun')} · <span className="vrm-rtv-mono">{normaliserN(inconnu)}</span></p>
            <BoutonCopierNumero n={normaliserN(inconnu)}/>
            {onChercher ? <button type="button" className="vrm-rtv-indice-chercher" data-scan-u-chercher={normaliserN(inconnu)} onClick={() => chercherTexte(inconnu)}><Icone d={I_LOUPE} taille={18}/>{tr('scan.u.chercher')}</button> : null}
          </>
          : indice ? <p className="vrm-rtv-aide-txt is-indice" data-acc-echec="colis.retrouver" data-acc-raison="pasReconnu" data-scan-r-indice={indice}>{tr('scan.r.indice')}</p>
          : !res ? <p className="vrm-rtv-aide-txt" data-acc-avant="colis.retrouver">{camera === 'demarrage' || !image ? tr('scan.r.demarrage') : arrivee ? tr('arv.scan.aide') : tr('acc.colis.retrouver.avant')}</p> : null}
      </div>
      <div className="vrm-rtv-bas">
        {res && res.etat !== 'attente' ? (
          <section className="vrm-rtv-feuille" role="status" aria-live="assertive" data-scan-r-resultat={res.etat} data-scan-r-par={res.parEtiquette ? 'etiquette' : 'suivi'} data-scan-u-par={Array.isArray(res.par) ? res.par.join(',') : ''} data-scan-r-cle={montrer ? `${montrer.sorte}:${montrer.cle}` : ''}
            data-scan-u-auto={aOuvrir ? `${aOuvrir.sorte}:${aOuvrir.cle}` : undefined} onPointerDown={aOuvrir ? () => setReste(true) : undefined}>
            {arrivee && res.etat === 'un' ? (
              <div className="vrm-rtv-msg" data-arv-scan="un" data-arv-scan-cle={res.trouve ? res.trouve.cle : ''}>
                <p className="vrm-rtv-msg-titre">{res.trouve && res.trouve.titre ? res.trouve.titre : tr('scan.r.sansTitre')}</p>
                <button type="button" className="vrm-rtv-plein" data-arv-scan-ouvrir="" onClick={() => choisirArrivee(res.trouve)}>{tr('arv.scan.ouvrir')}</button>
              </div>
            ) : arrivee && (res.etat === 'sansAchat' || res.etat === 'aucun') ? (
              <div className="vrm-rtv-msg" data-arv-scan={res.etat}>
                <p className="vrm-rtv-msg-titre" data-scan-r-message="">{res.incomplet ? tr('scan.r.pasLu') : res.etat === 'sansAchat' ? tr('arv.scan.sansAchat') : tr('arv.scan.aucun')}</p>
                <dl className="vrm-rtv-lu-detail">
                  <div><dt>{tr('scan.r.transporteur')}</dt><dd>{res.lu.nom || tr('scan.r.transporteurInconnu')}</dd></div>
                  <div><dt>{tr('scan.r.numero')}</dt><dd className="vrm-rtv-mono" data-scan-r-suivi={res.lu.suivi}>{res.lu.suivi}</dd></div>
                </dl>
                <p className="vrm-rtv-msg-sous">{res.manques && res.manques.length ? tr('scan.r.manques', { quoi: res.manques.join(', ') }) : tr('arv.scan.aucunSous')}</p>
              </div>
            ) : montrer ? <>
              {res.etat === 'plusieurs' ? <button type="button" className="vrm-rtv-lien vrm-rtv-retour" data-scan-r-liste-retour="" onClick={() => setChoisi(null)}>{tr('scan.r.plusieursRetour', { n: res.trouves.length })}</button> : null}
              {montrer.sorte === 'achat' ? <FicheAchat e={montrer} lu={res.lu} Photo={Photo} onOuvrir={ouvrir} onRanger={ranger} onPasCa={pasCa} onRelierVente={relierVente} brut={res.brut} genre={genreLu(res)}/> : <Fiche e={montrer} lu={res.lu} Photo={Photo} onOuvrir={ouvrir} brut={res.brut} genre={genreLu(res)}/>}
              {montrer.sorte === 'colis' && onRelier && res.lu ? <button type="button" className="vrm-rtv-touche" data-scan-a-relier={res.lu.suivi} onClick={() => relier(res.lu)}>{tr('scan.a.relier')}</button> : null}
              {aOuvrir ? (
                <div className={'vrm-rtv-auto' + (parti ? ' is-parti' : '')} data-scan-u-ouverture="">
                  <span className="vrm-rtv-auto-fil" aria-hidden="true"><span/></span>
                  <span className="vrm-rtv-msg-sous" style={{ margin: 0 }}>{tr('scan.u.ouverture')}</span>
                  <button type="button" className="vrm-rtv-lien" data-scan-u-rester="" onClick={() => setReste(true)}>{tr('scan.u.rester')}</button>
                </div>
              ) : null}
            </> : res.etat === 'plusieurs' ? (
              <div className="vrm-rtv-plusieurs" data-scan-r-plusieurs={res.trouves.length}>
                <p className="vrm-rtv-msg-titre">{tr('scan.r.plusieurs', { n: res.trouves.length })}</p>
                <p className="vrm-rtv-msg-sous">{tr('scan.r.plusieursSous')}</p>
                <ul className="vrm-rtv-liste">
                  {res.trouves.map((e) => (
                    <li key={`${e.sorte}:${e.cle}`}>
                      <button type="button" className="vrm-rtv-rangee" data-scan-r-choix={`${e.sorte}:${e.cle}`} onClick={() => (arrivee ? choisirArrivee(e) : setChoisi(e))}>
                        <Vignette e={e} Photo={Photo}/>
                        <span className="vrm-rtv-rangee-txt"><small>{sorteDe(e)}</small><b>{e.num ? <span className="vrm-rtv-plaque is-petite"><small>N°</small>{e.num}</span> : null}{e.titre || tr('scan.r.sansTitre')}</b></span>
                        <Icone d={I_CHEVRON} taille={18}/>
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="vrm-rtv-lu">{res.lu && res.lu.nom ? `${res.lu.nom} · ` : ''}{res.lu ? normaliserN(res.lu.suivi) : ''}</p>
              </div>
            ) : res.etat === 'ean' ? (
              <div className="vrm-rtv-msg" data-scan-u-ean={res.lu ? res.lu.suivi : ''}>
                <p className="vrm-rtv-msg-titre" data-scan-r-message="">{tr('scan.u.ean')}</p>
                <dl className="vrm-rtv-lu-detail"><div><dt>{tr('scan.b.codeLu')}</dt><dd className="vrm-rtv-mono">{normaliserCode(res.brut)}</dd></div></dl>
                <p className="vrm-rtv-msg-sous">{tr('scan.u.eanSous')}</p>
                {onChercher ? <button type="button" className="vrm-rtv-plein" data-scan-u-chercher={res.lu ? res.lu.suivi : ''} onClick={() => chercherTexte(res.brut)}>{tr('scan.u.chercher')}</button> : null}
              </div>
            ) : res.etat === 'aucun' ? (
              <div className="vrm-rtv-msg" data-acc-echec="colis.retrouver" data-acc-raison={res.incomplet ? 'pasSu' : 'pasTrouve'}>
                <p className="vrm-rtv-msg-titre" data-scan-r-message="" data-scan-a-inconnu={res.incomplet ? undefined : res.lu.suivi} data-scan-c-aucun={res.incomplet ? undefined : res.lu.suivi}>{res.incomplet ? tr('scan.r.pasLu') : tr('scc.aucun')}</p>
                <dl className="vrm-rtv-lu-detail">
                  <div><dt>{tr('scan.r.transporteur')}</dt><dd data-scan-r-transporteur={res.lu.transporteur || ''}>{res.lu.nom || tr('scan.r.transporteurInconnu')}</dd></div>
                  <div><dt>{tr('scan.r.numero')}</dt><dd className="vrm-rtv-mono" data-scan-r-suivi={res.lu.suivi}>{res.lu.suivi}</dd></div>
                </dl>
                {res.manques && res.manques.length ? <p className="vrm-rtv-msg-sous" data-scan-r-manques="">{tr('scan.r.manques', { quoi: res.manques.join(', ') })}</p> : <>
                  {!res.incomplet && (!scanVente || normaliserCode(res.brut) !== res.lu.suivi) ? <details className="vrm-rtv-pourquoi" data-scc-pourquoi="">
                    <summary>{tr('scc.pourquoi')}</summary>
                    {scanVente ? null : <p data-scan-a-quoi-faire="">{tr('scan.a.quoiFaire')}</p>}
                    {normaliserCode(res.brut) !== res.lu.suivi ? <p data-scc-code-brut={normaliserCode(res.brut)}>{tr('scan.b.codeLu')} : <span className="vrm-rtv-mono">{normaliserCode(res.brut)}</span></p> : null}
                  </details> : null}
                </>}
                {!res.incomplet && onRelier ? <button type="button" className="vrm-rtv-plein" data-scan-a-relier={res.lu.suivi} onClick={() => relier(res.lu)}>{tr('scan.a.relier')}</button> : null}
                {!res.incomplet ? <BoutonCopierNumero n={res.lu.suivi}/> : null}
                {onChercher ? <button type="button" className="vrm-rtv-touche" data-scan-r-chercher={res.lu.suivi} onClick={() => chercher(res.lu)}><Icone d={I_LOUPE} taille={18}/>{tr('scan.r.chercher')}</button> : null}
              </div>
            ) : (
              <div className="vrm-rtv-msg" data-acc-echec="colis.retrouver" data-acc-raison="pasReconnu">
                <p className="vrm-rtv-msg-titre" data-scan-r-message="" data-scan-u-num-inconnu={res.numero && res.numero.length ? res.numero[0] : undefined} data-scan-c-aucun={res.numero && res.numero.length ? undefined : normaliserCode(res.brut)}>{res.numero && res.numero.length ? tr('scan.u.numInconnu', { n: res.numero[0] }) : tr('scc.aucun')}</p>
                <dl className="vrm-rtv-lu-detail"><div><dt>{tr('scan.b.codeLu')}</dt><dd className="vrm-rtv-mono" data-scan-b-code-lu={normaliserCode(res.brut)}>{normaliserCode(res.brut)}</dd></div></dl>
                <p className="vrm-rtv-msg-sous" data-scan-b-quoi-faire={res.cherche ? (res.pasSu ? 'pas-su' : 'cherche') : 'court'}>{res.cherche ? (res.pasSu ? tr('scan.b.pasSu') : tr('scan.b.pasSurEtiquette')) : tr('acc.colis.retrouver.pasReconnu')}</p>
                {!(res.numero && res.numero.length) ? <BoutonCopierNumero n={normaliserCode(res.brut)} large/> : null}
                {onChercher ? <button type="button" className="vrm-rtv-touche vrm-rtv-large" data-scan-u-chercher={normaliserN(res.brut)} onClick={() => chercherTexte(res.brut)}><Icone d={I_LOUPE} taille={18}/>{tr('scan.u.chercher')}</button> : null}
              </div>
            )}
            {perime ? <p className="vrm-rtv-msg-sous vrm-rtv-perime" data-scan-c-perime={String(perime)}>{tr('scc.perime', { quand: dateLangue(perime, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) })}</p> : null}
            <button type="button" className="vrm-rtv-lien" data-scan-r-autre="" onClick={autre}>{tr('scan.r.autre')}</button>
          </section>
        ) : res && res.etat === 'attente' ? (
          <section className="vrm-rtv-feuille is-attente" role="status" data-scan-r-resultat="attente"><span className="vrm-rtv-roue" aria-hidden="true"/><p className="vrm-rtv-msg-sous">{res.etiquettes ? tr('scan.b.attente') : tr('scan.r.attente')}</p></section>
        ) : (
          <div className="vrm-rtv-colonne">
          {rafale && !arrivee && liste.length ? (
            <section className="vrm-rtv-rafale" data-scan-u-rafale={liste.length} aria-live="polite">
              <div className="vrm-rtv-rafale-tete">
                <b>{tr('scan.u.rafaleN', { n: liste.length })}</b>
                <button type="button" className="vrm-rtv-lien" data-scan-u-effacer="" onClick={() => setListe([])}>{tr('scan.u.effacer')}</button>
              </div>
              <ul className="vrm-rtv-liste">
                {liste.map((x) => {
                  const e = x.etat === 'un' ? x.trouve : null;
                  const muet = !(x.etat === 'un' || x.etat === 'plusieurs');
                  return (
                    <li key={x.cle}>
                      <button type="button" className={'vrm-rtv-rangee' + (muet ? ' is-muet' : '')} data-scan-u-ligne={x.cle} data-scan-u-ligne-etat={x.etat} disabled={muet} onClick={() => ouvrirDeListe(x)}>
                        <Vignette e={e} Photo={Photo}/>
                        <span className="vrm-rtv-rangee-txt">
                          <small>{e ? sorteDe(e) : x.etat === 'plusieurs' ? tr('scan.u.choix', { n: x.trouves.length }) : x.etat === 'ean' ? tr('scan.u.par.ean') : tr('scan.u.inconnu')}</small>
                          <b>{e && e.num ? <span className="vrm-rtv-plaque is-petite"><small>N°</small>{e.num}</span> : null}{e ? (e.titre || tr('scan.r.sansTitre')) : <span className="vrm-rtv-mono">{court(x.brut)}</span>}</b>
                        </span>
                        {muet ? null : <Icone d={I_CHEVRON} taille={18}/>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
          {controle && !arrivee ? <BlocControle ctl={ctl} Photo={Photo} onSuivant={() => setCtl(null)}/> : null}
          <div className="vrm-rtv-outils">
            {!arrivee ? <button type="button" className={'vrm-rtv-rond' + (controle ? ' is-actif' : '')} data-bon-colis-bouton={controle ? '1' : '0'} aria-pressed={controle ? 'true' : 'false'} aria-label={tr('bonColis.bouton')} title={tr('bonColis.bouton')} onClick={basculerControle}><span className="vrm-rtv-pil" aria-hidden="true"><Icone d={I_CONTROLE} taille={16}/></span></button> : null}
            {!arrivee ? <button type="button" className={'vrm-rtv-rond' + (rafale ? ' is-actif' : '')} data-scan-u-rafale-bouton={rafale ? '1' : '0'} aria-pressed={rafale ? 'true' : 'false'} aria-label={tr('scan.u.rafale')} title={tr('scan.u.rafale')} onClick={basculerRafale}><span className="vrm-rtv-pil" aria-hidden="true"><Icone d={I_RAFALE} taille={16}/></span></button> : null}
            {lampe != null ? <button type="button" className={'vrm-rtv-rond' + (lampe ? ' is-actif' : '')} data-scan-r-lampe={lampe ? '1' : '0'} aria-pressed={lampe ? 'true' : 'false'} aria-label={tr('scan.r.lampe')} onClick={basculerLampe}><span className="vrm-rtv-pil" aria-hidden="true"><Icone d={I_LAMPE} taille={16}/></span></button> : null}
            {zoom != null ? <button type="button" className={'vrm-rtv-rond vrm-rtv-zoom' + (zoom >= ZOOM_LOIN ? ' is-actif' : '')} data-scan-r-zoom={String(zoom)} aria-pressed={zoom >= ZOOM_LOIN ? 'true' : 'false'} aria-label={tr('scan.r.zoom')} onClick={basculerZoom}><span className="vrm-rtv-pil" aria-hidden="true">{zoom >= ZOOM_LOIN ? '2×' : '1×'}</span></button> : null}
            {clavier || sansCam ? (
              <form className="vrm-rtv-saisie" onSubmit={valider}>
                <input ref={saisieRef} data-scan-r-saisie="" value={saisie} onChange={(e) => setSaisie(e.target.value)} placeholder={arrivee ? tr('scan.r.saisie') : tr('scan.r.saisieDeux')} aria-label={tr('scan.r.saisieDeux')}
                  inputMode="text" autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search"/>
                <button type="submit" data-scan-r-ok="" disabled={!saisie.trim()} title={!saisie.trim() ? tr('scan.r.okRaison') : undefined}>{tr('scan.r.ok')}</button>
              </form>
            ) : (
              <button type="button" className="vrm-rtv-touche is-verre" data-scan-r-clavier="" onClick={() => { setClavier(true); setTimeout(() => { try { saisieRef.current && saisieRef.current.focus({ preventScroll: true }); } catch (_) {} }, 30); }}>
                <span className="vrm-rtv-pil"><Icone d={I_CLAVIER} taille={15}/>{tr('scan.r.taper')}</span>
              </button>
            )}
          </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
