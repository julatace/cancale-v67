// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LE STOCK VISUEL AU TÉLÉPHONE — maquettes v4 VALIDÉES par Julien (9 déc. : « fais exactement ça ») :
//    17a  vue d'ensemble : Paires · À ranger, puis chaque meuble vu de face (« Étagère A · 2 cases libres »), ses CASES
//         numérotées sur la planche (A1…), la paire dessinée dans sa case, la case libre vide avec son numéro ; un portant a
//         ses CROCHETS numérotés (P1…), l'article pendu ;
//    17b  une étagère ouverte (pilules des meubles, cases en grand, la paire touchée en carte dessous) ;
//    17c  un portant ouvert (même chose, crochets) ;
//    18   Ranger : « 1 sur 12 », la paire, la case proposée allumée en blanc, « Posée en B7 », « Autre case ».
//  Le reste du Stock d'hier (chercher, statuts, listes, à sortir, sortis, à écrire sur les cartons, outils) vit derrière le « ⋯ »
//  du haut (src/stockV2/StockV2.jsx) : aucune fonction n'est perdue.
//  ⚠️⚠️ AUCUN N° DE RANGEMENT N'EST ÉCRIT, CHANGÉ NI DEVINÉ ICI (§5). L'adresse d'une case (« B7 ») est la place notée dans
//  `vrm_slots` (src/stockV2/casesV4.js) ; la seule écriture est « Posée en B7 », SON toucher, par `s.poser` (src/ecrans/Stock.jsx :
//  la case prise DEMANDE, lire-fusionner-réécrire de `vrm_slots`, comparer-et-échanger sur `rev` dans `cloudPush`). Banc
//  scripts/bancs/stock-v4.cjs : en rangeant, aucun N° ne change.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { BoutonBlanc, Lab, VignetteV4, titreTaille, VideV4 } from '../natif/v4.jsx';
import { Pilule, RangeePilules, ListeGroupee, LigneListe, IconeV3 } from '../natif/v3.jsx';
import { cx } from '../natif/outils.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { LogoSite } from '../natif/LogoSite.jsx';
import { vendReel } from '../profilVendeur.js';
import { numeroVoisin, lettresMeubles, libelleCase, dimsMeuble, estPortant, placesLibres, casesLibres, caseLibreSuivante } from './casesV4.js';
import { caseUtilisable } from '../stockPlaces.js';
import { placesCase, caseAbsorbee, caseFusionnee } from '../caseCapacite.js';
import { lireEspacePage, SITES_ESPACE } from '../navigation/espaces.js';   // (24 déc.) le filtre par site du Stock : les sites de SA barre
import '../natif/v4-stock.css';
import { TableauStock } from './TableauStock.jsx';
import { comptePortant } from './MeubleDessin.jsx';   // (29 déc., revue Stock n° 11) un portant se compte comme à l'ordinateur
import { plancheSous } from './meubleVue.js';
import { ReglesMeuble } from './ReglesMeuble.jsx';
import { EtagerePhotos, nomMeuble, CartonMeuble } from './EtagerePhotos.jsx';   // (26 déc.) l'étagère en photos, 4 par ligne
import { AExpedierStock, AVerifierStock, DepuisVisite, DoublonsPasVerifies, ArriveesStock, CarteRail } from './AExpedier.jsx';   // (19 déc., stock-sans-vendus)
import { compterStatuts } from '../etagereStatut.js';
import { useAucunCompte } from '../aucunCompte.js';
import { VideAccompagne } from '../premiersPas/VideAccompagne.jsx';   // (31 déc., revue) le Stock d'un compte neuf

const RES_PAR_PAGE = 30;
// La teinte d'une paire : stable pour SON N° (une distinction entre les articles, jamais une information).
const teinte = (cle) => { let h = 0; const t = String(cle || ''); for (let k = 0; k < t.length; k++) h = (h * 31 + t.charCodeAt(k)) >>> 0; return h % 6; };
const CHAUSSURE = 'M2 16c6 0 9-9 15-9 3 0 4 3 9 4 5 1 12 1 12 5z';
// (12 déc., lot stock) Chez qui ne vend PAS que des sneakers (`vendReel`, src/profilVendeur.js), un article n'est plus dessiné en
// chaussure : pendu, un vêtement sur son cintre ; posé, un carton. Chez Julien (sneakers), rien ne change.
const VETEMENT = 'M6 2h6l5 5-3 2.5V34H4V9.5L1 7z';
const CARTON = 'M10 7l3-4h14l3 4v12H10z';
function Silhouette({ cle, pendue = false }) {
  if (vendReel() !== 'sneakers') {
    return pendue
      ? <svg className="v4st-pendue" viewBox="0 0 18 36" preserveAspectRatio="none" aria-hidden="true" focusable="false" data-v4st-forme="vetement"><path d={VETEMENT} data-t={teinte(cle)}/></svg>
      : <svg className="v4st-sil" viewBox="0 0 40 20" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false" data-v4st-forme="carton"><path d={CARTON} data-t={teinte(cle)}/></svg>;
  }
  return pendue
    ? <svg className="v4st-pendue" viewBox="3 0 15 40" preserveAspectRatio="none" aria-hidden="true" focusable="false"><g transform="translate(20 0) rotate(90)"><path d={CHAUSSURE} data-t={teinte(cle)}/></g></svg>
    : <svg className="v4st-sil" viewBox="0 0 40 20" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false"><path d={CHAUSSURE} data-t={teinte(cle)}/></svg>;
}
const CROCHET = <svg className="v4st-j" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M6 0v6a3 3 0 11-3 3"/></svg>;

// (12 déc., lot stock) UN MEUBLE PLUS LARGE QUE L'ÉCRAN (un portant de 24 crochets : 9 se voient au téléphone) : le bord où il
// CONTINUE s'estompe (`data-v4st-suite` = droite · gauche · deux), relu au défilement et au redimensionnement. Avant, rien ne disait
// que 15 crochets attendaient à droite (la barre de défilement est cachée). Affichage seul : aucune écriture.
// Une lecture par image pour TOUS les meubles (un seul observateur, toutes les lectures puis toutes les écritures) : mesuré, une
// lecture par meuble au montage forçait une mise en page chacune (280 ms à 1 200 articles, CPU ×4).
const suiteDe = (el) => { const g = el.scrollLeft > 2, d = el.scrollLeft + el.clientWidth < el.scrollWidth - 2; return g && d ? 'deux' : d ? 'droite' : g ? 'gauche' : ''; };
const poserSuite = (el, v) => { if ((el.getAttribute('data-v4st-suite') || '') !== v) { if (v) el.setAttribute('data-v4st-suite', v); else el.removeAttribute('data-v4st-suite'); } };
let roSuite = null;
const observerSuite = () => {
  if (roSuite || typeof ResizeObserver === 'undefined') return roSuite;
  roSuite = new ResizeObserver((es) => { const L = es.map((e) => [e.target, suiteDe(e.target)]); L.forEach(([el, v]) => poserSuite(el, v)); });
  return roSuite;
};
function useSuiteDefile(cle = '') {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const lire = () => poserSuite(el, suiteDe(el));
    el.addEventListener('scroll', lire, { passive: true });
    let ro = null; try { ro = observerSuite(); if (ro) ro.observe(el); else lire(); } catch (_) { lire(); }
    return () => { el.removeEventListener('scroll', lire); if (ro) ro.unobserve(el); };
  }, [cle]);   // `cle` : le meuble redessiné en entier (léger ⇒ entier) remplace l'élément
  return ref;
}

// Ce qu'une case porte, lu chez l'appelant (`s.caseInfo`) : les clés des articles, dans l'ordre côte à côte.
const articlesDe = (s, mid, i) => { const o = s.caseInfo(mid, i); return o ? (o.articles || [o]) : []; };
// (29 déc., revue stock) Les places d'un meuble : `t` = cases utilisables (ni hors service ni absorbées), `n` = celles qui n'ont plus
// de place. LE chiffre de « Places libres », le même au téléphone (StockV4) et à l'ordinateur (StockV2).
export const placesMeuble = (s, m) => { const { cols, rows } = dimsMeuble(m); const libres = casesLibres(m, (i) => articlesDe(s, m.id, i).length); let t = 0; for (let i = 0; i < cols * rows; i++) if (caseUtilisable(m, i)) t += 1; return { n: Math.max(0, t - libres), t }; };

// (29 déc., revue Stock n° 11) LA mesure d'un meuble pour le cadre « Places libres », la MÊME au téléphone et à l'ordinateur : un portant
// compte ses ARTICLES pendus sur ses places (`comptePortant`, la règle du dessin), un autre meuble ses cases prises (`placesMeuble`).
export const mesureMeuble = (s, m) => {
  if (m && m.type === 'portant' && s && typeof s.caseInfo === 'function') { const q = comptePortant(m, (i) => s.caseInfo(m.id, i)); return { n: q.n, t: q.t }; }
  return placesMeuble(s, m);
};

// UN MEUBLE VU DE FACE. `taille` : 'compact' (vue d'ensemble), 'grand' (ouvert, Ranger). `choisie` : la case touchée ;
// `vise` : la case proposée (Ranger) ; `onCase(i)` : le toucher d'une case (absent ⇒ le meuble entier se touche, chez l'appelant).
// (12 déc., stock-suite) La PREMIÈRE case d'un meuble qui porte un N° en double (deux articles présents, §5), ou null.
// (29 déc., revue Stock n° 40) Un meuble ouvert défile dès 8 colonnes (`is-large`, 40 px par colonne) : une case reste ≥ 44 px au doigt.
const premiereCaseDoublon = (s, m) => { const { cols, rows } = dimsMeuble(m); for (let i = 0; i < cols * rows; i++) if (articlesDe(s, m.id, i).some((a) => a && a.double)) return i; return null; };

function MeubleFace({ s, m, lettre, taille = 'compact', choisie = null, vise = null, onCase = null, leger = false }) {
  const { cols, rows } = dimsMeuble(m);
  const portant = estPortant(m);
  const refDefile = useSuiteDefile(leger ? 'leger' : 'entier');
  // (12 déc., stock-suite) La case qui compte (la choisie, la visée, sinon celle d'un N° en double) est AMENÉE dans l'écran quand le
  // meuble est plus large que lui : avant, la case rouge d'un portant de 24 crochets restait coupée au bord. Défilement seul.
  const iDbl = premiereCaseDoublon(s, m);
  const cible = choisie != null ? choisie : vise != null ? vise : iDbl;
  React.useEffect(() => {
    const el = refDefile.current; if (!el || cible == null || el.scrollWidth <= el.clientWidth + 2) return;
    const c = el.querySelector('[data-v4st-i="' + Number(cible) + '"]'); if (!c) return;
    const a = el.getBoundingClientRect(), b = c.getBoundingClientRect();
    if (b.left >= a.left + 44 && b.right <= a.right - 44) return;
    el.scrollLeft += (b.left + b.width / 2) - (a.left + a.width / 2);
  }, [cible, m.id, leger]);   // eslint-disable-line react-hooks/exhaustive-deps
  const Tag = onCase ? 'button' : 'span';
  // (1er janv. 2027) Une case FUSIONNÉE prend deux colonnes, l'absorbée ne se dessine pas (comme l'étagère, EtagerePhotos.jsx) : ouverte, elle
  // se montrait en case normale suivie d'une « hors service » qui n'existe pas.
  const large2 = (i) => (caseFusionnee(m, i) ? { gridColumn: 'span 2' } : undefined);
  const caseEl = (i) => {
    if (caseAbsorbee(m, i)) return null;
    const arts = articlesDe(s, m.id, i);
    const hors = !caseUtilisable(m, i);
    const lib = libelleCase(lettre, i);
    const etat = i === vise ? 'vise' : arts.length ? (i === choisie ? 'choisie' : 'pleine') : hors ? 'hors' : (i === choisie ? 'choisie-libre' : 'libre');
    // (11 déc., stock-400-v4) DEUX PAIRES PRÉSENTES SOUS UN N° (`double`, lu chez l'appelant : `vrm_num_doublons`) : la case est
    // cerclée de ROUGE — le seul rouge de l'app (§5, §7). Avant, le Stock du téléphone ne le montrait nulle part.
    const dbl = arts.some((a) => a && a.double);
    const attrs = { key: i, style: large2(i), 'data-v4st-case': lib, 'data-v4st-i': String(i), 'data-v4st-etat': etat, 'data-v4st-n': String(arts.length),
      'data-v4st-nums': arts.length ? arts.map((a) => String(a.num)).join(',') : undefined, 'data-v4st-doublon': dbl ? '' : undefined,
      ...(onCase ? { type: 'button', onClick: () => onCase(i), 'aria-label': [lib, arts.length ? arts.map((a) => tr('v4st.numero', { num: String(a.num) })).join(', ') : tr(hors ? 'v4st.hors' : 'v4st.libre'), dbl ? tr('sm.case.double') : ''].filter(Boolean).join(' · '), 'aria-pressed': i === choisie || i === vise ? 'true' : 'false', disabled: hors && !arts.length ? true : undefined } : {}) };
    const sils = arts.slice(0, 3).map((a) => <Silhouette key={a.cle} cle={a.cle} pendue={portant}/>);
    if (portant) {
      return (
        <Tag className={cx('v4st-crochet', 'is-' + etat, dbl && 'is-doublon')} {...attrs}>
          <b className="v4st-lib">{lib}</b>{CROCHET}
          {etat === 'vise' ? <span className="v4st-vise-txt">{lib}</span> : arts.length ? <span className="v4st-habits">{sils}</span> : hors ? <span className="v4st-creux is-hors"/> : <span className="v4st-creux"/>}
        </Tag>
      );
    }
    return (
      <Tag className={cx('v4st-case', 'is-' + etat, dbl && 'is-doublon')} {...attrs}>
        {etat === 'vise' ? <span className="v4st-vise-txt" style={{ '--v4st-l': lib.length }}>{lib}</span>
          : taille === 'grand' && arts.length ? <span className="v4st-cartons" style={{ '--mf-k': Math.min(3, arts.length) }}>{arts.slice(0, 3).map((a) => <CartonMeuble key={a.cle || a.num} s={s} a={a} pas={54} Forme={Silhouette}/>)}</span>
            : <span className="v4st-sils" data-n={String(Math.min(3, arts.length))}>{sils}</span>}
      </Tag>
    );
  };
  const style = { '--v4st-n': cols };
  const sous = plancheSous(m);   // (27 déc.) les planches QU'IL a posées
  // (12 déc., stock-suite) LÉGER : un meuble loin de l'écran est dessiné à SA hauteur exacte (mêmes rangées, mêmes pièces), mais
  // une seule case invisible par rangée — ni N°, ni article, ni `data-v4st-*` de case. Il se dessine en entier en approchant.
  if (leger) {
    const fant = (r) => { const pleine = Array.from({ length: cols }, (_, c) => articlesDe(s, m.id, r * cols + c).length).some(Boolean);
      return portant
        ? <span className={cx('v4st-crochet', pleine ? 'is-pleine' : 'is-libre')} aria-hidden="true" style={{ visibility: 'hidden' }}><b className="v4st-lib">A1</b>{CROCHET}{pleine ? <span className="v4st-habits"><Silhouette cle="" pendue/></span> : <span className="v4st-creux"/>}</span>
        : <span className="v4st-case is-libre" aria-hidden="true" style={{ visibility: 'hidden' }}><span className="v4st-sils" data-n="0"/></span>; };
    return (
      <div ref={refDefile} className={cx('v4st-meuble-defile', cols >= 8 && 'is-large')} data-v4st-leger={String(m.id)} data-v4st-type={portant ? 'portant' : 'etagere'}>
        {portant ? Array.from({ length: rows }, (_, r) => (
          <div key={r} className={cx('v4st-portant', 'is-' + taille)} style={style}>
            <span className="v4st-pied is-g" aria-hidden="true"/><span className="v4st-pied is-d" aria-hidden="true"/>
            <span className="v4st-tige" aria-hidden="true"/>
            <div className="v4st-crochets">{fant(r)}</div>
          </div>))
          : <div className={cx('v4st-meuble', 'is-' + taille)} style={style}>
            {Array.from({ length: rows }, (_, r) => (
              <React.Fragment key={r}>
                <div className="v4st-cases">{fant(r)}</div>
                <div className="v4st-planche" aria-hidden="true"><b style={{ visibility: 'hidden' }}>A1</b></div>
              </React.Fragment>))}
          </div>}
      </div>
    );
  }
  if (portant) {
    return (
      <div ref={refDefile} className={cx('v4st-meuble-defile', cols >= 8 && 'is-large')} data-v4st-meuble={String(m.id)} data-v4st-type="portant">
        {Array.from({ length: rows }, (_, r) => (
          <div key={r} className={cx('v4st-portant', 'is-' + taille)} style={style} data-v4st-barre={String(r + 1)}>
            <span className="v4st-pied is-g" aria-hidden="true"/><span className="v4st-pied is-d" aria-hidden="true"/>
            <span className="v4st-tige" aria-hidden="true"/>
            <div className="v4st-crochets">{Array.from({ length: cols }, (_, c) => caseEl(r * cols + c))}</div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div ref={refDefile} className={cx('v4st-meuble-defile', cols >= 8 && 'is-large')}>
      <div className={cx('v4st-meuble', 'is-' + taille)} style={style} data-v4st-meuble={String(m.id)} data-v4st-type="etagere">
        {Array.from({ length: rows }, (_, r) => (
          <React.Fragment key={r}>
            <div className="v4st-cases">{Array.from({ length: cols }, (_, c) => caseEl(r * cols + c))}</div>
            <div className="v4st-planche" aria-hidden="true" data-mf-planches={Array.from({ length: cols }, (_, c) => sous(r + 1, c + 1)).some(Boolean) ? undefined : 'aucune'}>{Array.from({ length: cols }, (_, c) => { const i = r * cols + c; return caseAbsorbee(m, i) ? null : <b key={i} style={large2(i)} className={i === choisie || i === vise ? 'on' : undefined}>{libelleCase(lettre, i)}</b>; })}</div>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

// LA CARTE D'UNE PAIRE (17b, 17c, 18) : vignette, « titre · taille », la ligne grise ; à droite la plaque blanche de la case.
function CartePaire({ s, a, sous, plaque = '', doublon = false, onClick = null, attrs = null }) {
  const f = a && a.cle ? s.ficheDe(a.cle) : null;
  const brut = (f && f.title) || (a && a.titre) || ''; const titre = brut ? titreTaille(brut, (a && a.taille) || null) : '—';   // (9 déc.) « Modèle · taille », affichage seul
  const photo = a && a.photoDouteuse ? '' : (f && f.photo) || (a && a.photo) || '';
  return (
    <LigneListe image={<VignetteV4 src={photo} alt="" reduire/>}
      titre={titre} sous={sous}
      fin={plaque ? <span className={cx('v4st-plaque', doublon && 'is-doublon')} data-v4st-plaque={plaque}>{plaque}</span> : null} onClick={onClick} attrs={attrs}/>
  );
}

// ── (19 déc., stock-a-ranger) « À RANGER » EN GROUPES, sous les deux nombres ─────────────────────────────────────────────────
// Julien : « que les articles qui sont en ligne, ou qui sont en fiche de préparation avant d'être postés ». Un groupe par état
// (En ligne · Fiches à poster), ses articles en cartes à faire glisser (26 déc.), puis « Voir les N autres » ; toucher un
// article lance « Ranger » sur LUI (2 touchers : l'article, « Posée en B7 »). Le détail de la règle : « Pourquoi ? ». Pas su ⇒ la
// raison en une ligne, aucune liste. Rien n'est écrit ici ; aucun N° n'est proposé ni changé (§5).
// Les sites où l'article est EN LIGNE (ses annonces lues, `scSites`), en marques monochromes — rien quand aucune annonce (fiche à poster).
const NOM_SITE_AR = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire Collective' };
export function SitesARanger({ sites }) {
  const L = String(sites || '').split(',').filter((x) => NOM_SITE_AR[x]);
  if (!L.length) return null;
  return <span className="v4st-ar-sites" role="img" aria-label={L.map((x) => NOM_SITE_AR[x]).join(', ')} data-ar-sites-logos={L.join(',')}>{L.map((x) => <LogoSite key={x} site={x} taille={14} serree/>)}</span>;
}
// Ce qui n'est PAS dans la liste, en UNE ligne : « À part : 1 sans N° · 2 masquées. » (les nombres de « ⋯ », jamais devinés).
export function ARangerApart({ apart, className = '' }) {
  if (!apart) return null;
  const morceaux = [['sansNum', apart.sansNum], ['aConfirmer', apart.aConfirmer], ['masquees', apart.masquees]].filter(([, n]) => Number(n) > 0);
  if (!morceaux.length) return null;
  return <p className={className} data-ar-apart="" {...Object.fromEntries(morceaux.map(([k, n]) => ['data-ar-apart-' + k.toLowerCase(), String(n)]))}>
    {tr('ar.apart', { liste: morceaux.map(([k, n]) => tr('ar.apart.' + k, { n: nombre(n) })).join(' · ') })}</p>;
}
// ⚠️ (24 déc., Julien : « on peut mettre Stock, et là on met le filtre eBay, Leboncoin… pour les deux plateformes à chaque fois ») LE
// FILTRE PAR SITE : « Tous » puis les sites de SA barre (ceux de son offre, src/navigation/espaces.js), seulement s'il y en a deux ou
// plus. Un article EN LIGNE sur un site (ses annonces lues, `scSites` : par identité, jamais par titre) apparaît sous ce site — sur
// les deux, il apparaît sous chacun. Les fiches à poster (aucune annonce) ne sont sous aucun site : « Tous » seulement.
export const filtrerLignesSite = (lignes, site) => (!site ? lignes : lignes.filter((l) => String(l.scSites || '').split(',').includes(site)));
export function sitesFiltreStock() { try { const n1 = lireEspacePage().n1 || []; const l = SITES_ESPACE.filter((x) => n1.includes(x)); return l.length >= 2 ? l : []; } catch (_) { return []; } }
const AR_RAIL = 12;   // les cartes d'un groupe avant « Voir les N autres »
function ARangerGroupes({ s, ar, pasSu, onRanger, site = '', filtre = null }) {
  const [ouverts, setOuverts] = React.useState({});
  if (!ar) return null;
  if (pasSu) return <p className="v4st-ar-passu" data-ar-passu="">{tr('ar.passu')}</p>;
  const lignes = filtrerLignesSite(Array.isArray(ar.lignes) ? ar.lignes : [], site);
  const apart = <ARangerApart apart={ar.apart} className="v4st-ar-apart"/>;
  if (!lignes.length) return <>{filtre}{apart}</>;
  return (
    <section className="v4st-ar" data-ar="" data-ar-n={String(lignes.length)} aria-label={tr('ar.titre')}>
      {filtre}
      {/* (29 déc., revue Stock n° 14 et n° 37) Le titre VISIBLE : « À ranger · 12 » — le nombre de la liste dessous (le site choisi compris) ;
          l'état (en ligne, à poster) n'est plus qu'une légende de chaque groupe (deux « En ligne » différents sur un écran, avant). */}
      <h2 className="ro-titre" data-ar-titre-tout={String(lignes.length)}>{tr('ar.titreN', { n: nombre(lignes.length) })}</h2>
      {['enligne', 'aposter'].map((g, _, tous) => {
        const L = lignes.filter((l) => l.groupe === g); if (!L.length) return null;
        // (29 déc., revue stock) Un seul groupe : son nombre est celui de « À ranger », déjà écrit plus haut — jamais deux fois.
        const seul = tous.every((h) => h === g || !lignes.some((l) => l.groupe === h));
        const vus = ouverts[g] ? L : L.slice(0, AR_RAIL);
        return (
          <div key={g} className="v4st-ar-groupe" data-ar-groupe={g} data-ar-groupe-n={String(L.length)}>
            <h3 className="ro-titre" data-ar-titre={g}><small>{seul ? tr('ar.g.' + g + '.seul') : tr('ar.g.' + g, { n: nombre(L.length) })}</small></h3>
            <div className="ro-rail">
              {vus.map((l) => { const f = s.ficheDe(l.cle); const brut = l.titre || (f && f.title) || ''; return (
                <CarteRail key={l.key} photo={(f && f.photo) || l.photo || ''} titre={brut ? titreTaille(brut, l.taille || null) : '—'} gros={String(l.numero)} avant={tr('ro.numero')} doublon={!!l.double}
                  sous={<SitesARanger sites={l.scSites}/>} onClick={() => onRanger(l.cle)} attrs={{ 'data-ar-ligne': l.cle, 'data-ar-ligne-groupe': g, 'data-ar-sites': l.scSites || undefined }}/>); })}
              {L.length > vus.length ? <button type="button" className="ro-rail-suite" onClick={() => setOuverts((o) => ({ ...o, [g]: true }))} data-ar-plus={g}>{tr('ar.plus', { n: nombre(L.length - vus.length) })}</button> : null}
            </div>
          </div>
        );
      })}
      {apart}
      <Pourquoi attrs={{ 'data-ar-pourquoi': '' }}>{['enligne', 'aposter'].filter((g) => lignes.some((l) => l.groupe === g)).map((g) => <React.Fragment key={g}>{tr('ar.l.' + g)}<br/></React.Fragment>)}{tr('ar.pourquoi')}</Pourquoi>
    </section>
  );
}

// ── RANGER (maquette 18) ────────────────────────────────────────────────────────────────────────────────────────────────
function Ranger({ s, file, lettres, fermer, publierTitre }) {
  const [faits, setFaits] = React.useState([]);
  const [choix, setChoix] = React.useState(null);        // { meubleId, i } : la case choisie à la main (« Autre case », un toucher)
  const [derniere, setDerniere] = React.useState(null);  // le meuble de la dernière pose : la case proposée le suit
  const [enCours, setEnCours] = React.useState(false);
  const cle = file.find((k) => { if (faits.includes(k)) return false; const x = s.ficheDe(k); return !(x && s.estVendu(x)); }) || null;   // (27 déc.) vendu : jamais proposé, même pendant la séance
  const total = file.length;
  const rang = Math.min(total, faits.length + 1);
  React.useEffect(() => { publierTitre(cle ? tr('v4st.surN', { n: rang, t: total }) : '', true); }, [rang, total, cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (!cle) { const t = setTimeout(fermer, 900); return () => clearTimeout(t); } return undefined; }, [cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { setChoix(null); }, [cle]);
  const nArt = (mid, i) => articlesDe(s, mid, i).length;
  const prop = cle ? (choix || s.caseProposee(cle, derniere) || null) : null;
  const m = prop ? s.meubles.find((x) => String(x.id) === String(prop.meubleId)) : (s.meubles[0] || null);
  const lettre = m ? lettres.get(String(m.id)) : '';
  const lib = prop && m ? libelleCase(lettre, prop.i) : '';
  const f = cle ? s.ficheDe(cle) : null;
  const poser = async () => {
    if (!cle || !prop || enCours) return;
    setEnCours(true);
    let ok = false;
    try { ok = await s.poser(cle, String(prop.meubleId), prop.i);   /* (1er janv. 2027) plus muet : rien ne disait où l'article venait d'être posé */ } finally { setEnCours(false); }
    if (ok === false) return;
    setDerniere(String(prop.meubleId)); setFaits((x) => (x.includes(cle) ? x : [...x, cle]));
  };
  const autre = () => { const n = caseLibreSuivante(s.meubles, prop, nArt); if (n) setChoix(n); };
  if (!cle) return <div className="v4st-ranger" data-v4st-ranger="fin" role="status"><Lab>{tr('v4st.toutRange')}</Lab></div>;
  return (
    <div className="v4st-ranger" data-v4st-ranger={cle} data-v4st-rang={String(rang)} data-v4st-total={String(total)}>
      <ListeGroupee attrs={{ 'data-v4st-carte': 'ranger' }}>
        <CartePaire s={s} a={{ cle }} sous={tr('v4st.num', { num: String(f ? f.numero : cle) })}/>
      </ListeGroupee>
      <div className="v4st-sec"><Lab>{m ? String(m.name || '') : ''}</Lab></div>
      {m ? <MeubleFace s={s} m={m} lettre={lettre} taille="grand" vise={prop ? prop.i : null}
        onCase={(i) => setChoix({ meubleId: String(m.id), i })}/> : <div className="v4st-meuble-vide" aria-hidden="true"/>}
      {/* (1er janv., v20-stock) Les deux gestes restent SOUS LE POUCE : un meuble de 10 rangées les poussait hors de l'écran. */}
      <div className="v4st-ranger-bas" data-v4st-ranger-bas="">
      <BoutonBlanc icone={<IconeV3 nom="coche" taille={19}/>} onClick={prop && !enCours ? poser : null} attrs={{ 'data-v4st-poser': lib || '' }}>
        {lib ? tr('v4st.posee', { c: lib }) : tr('v4st.poser')}
      </BoutonBlanc>
      {/* (29 déc., revue Stock n° 15) Indisponible AVEC sa raison (NATIF §3) : plus aucune case libre, ou aucun meuble — et le geste. */}
      {!prop ? <p className="v4st-autre-l" data-v4st-pourquoi-gris={s.meubles.length ? 'plein' : 'aucunMeuble'}>{tr(s.meubles.length ? 'sr.ici.plein' : 'sr.ici.aucunMeuble')}</p> : null}
      <p className="v4st-autre-l">{!prop && typeof s.creerMeuble === 'function'
        ? <button type="button" className="v4st-autre" onClick={s.creerMeuble} data-v4st-creer-meuble="">{tr('v4st.vide.creer')}</button>
        : <button type="button" className="v4st-autre" onClick={autre} disabled={!prop} data-v4st-autre="">{tr('v4st.autre')}</button>}</p>
      </div>
    </div>
  );
}

// ── L'ÉCRAN ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// `ranger` : les clés « à ranger » (figées à l'ouverture de Ranger) ; `ouvrirFiche(cle)` : LA fiche de la paire.
// (2 janv., chargement stable) « En ligne » était-il sous « Articles » la dernière fois, sur cet appareil ? (jamais vu : oui)
const CLE_EN_LIGNE_VU = 'vrm_stock_en_ligne_vu';
const enLigneVuAvant = () => { try { return localStorage.getItem(CLE_EN_LIGNE_VU) !== '0'; } catch (_) { return true; } };
function NoterEnLigne({ vu }) { React.useEffect(() => { try { localStorage.setItem(CLE_EN_LIGNE_VU, vu ? '1' : '0'); } catch (_) { /* rien */ } }, [vu]); return null; }

export default function StockV4({ s, aRangerCles, nAffiche, ouvrirFiche, ouvrirPlus, vueDemandee = null, tailles = [], ouvrirTaille = null, regler = null }) {
  const [vue, setVue] = React.useState(null);            // null = vue d'ensemble · { m: id } = un meuble ouvert · { ranger: [...] }
  const [choisie, setChoisie] = React.useState(null);    // la case touchée du meuble ouvert
  const [siteFiltre, setSiteFiltre] = React.useState('');   // (24 déc.) le filtre par site (« Tous » par défaut)
  const sansCompte = useAucunCompte();   // true = prouvé, aucun compte relié sur aucun site
  const lettres = React.useMemo(() => lettresMeubles(s.meubles), [s.meubles]);
  React.useEffect(() => { if (vueDemandee) setVue(vueDemandee); }, [vueDemandee]);
  // Le titre, le retour et le « ⋯ » de la tête du téléphone (src/App.jsx `TeteNative`, onglet garage).
  const publierTitre = React.useCallback((titre, centre = false) => {
    try { window.dispatchEvent(new CustomEvent('vrm:titre-v3', { detail: titre || centre ? { tab: 'garage', titre: titre || ' ', centre, sansLoupe: !!titre, sansPlus: centre } : null })); } catch (_) {}
  }, []);
  const mOuvert = vue && vue.m ? s.meubles.find((x) => String(x.id) === String(vue.m)) : null;
  React.useEffect(() => { if (vue && vue.m && !mOuvert) setVue(null); }, [vue, mOuvert]);
  React.useEffect(() => { if (!vue) publierTitre(''); else if (mOuvert) publierTitre(String(mOuvert.name || '')); else if (vue.chercher || vue.sansCase) publierTitre(tr('nav.garage')); }, [vue, mOuvert && mOuvert.name]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => () => publierTitre(''), [publierTitre]);
  // (12 déc., stock-suite) Un meuble ouvert sans case demandée s'ouvre sur la case d'un N° en double (sa carte dessous, §5).
  React.useEffect(() => { setChoisie(vue && vue.m && vue.choisie != null ? vue.choisie : (mOuvert ? premiereCaseDoublon(s, mOuvert) : null)); }, [vue && vue.m, vue && vue.choisie]);   // eslint-disable-line react-hooks/exhaustive-deps
  const ouvrirChercher = React.useCallback(() => setVue({ chercher: true }), []);
  const [nRes, setNRes] = React.useState(RES_PAR_PAGE);   // les résultats montrés (30, puis « Voir N de plus »)
  React.useEffect(() => { setNRes(RES_PAR_PAGE); }, [s.q]);
  // Le rond « retour » de la tête : d'un meuble ouvert ou de Ranger, retour à la vue d'ensemble (sinon la tête ramène au Menu).
  React.useEffect(() => {
    const f = (e) => { if (e && e.detail && e.detail.tab === 'garage' && vue) { e.preventDefault(); setVue(vue.retour || null); } };   // (29 déc., revue Stock n° 38) ouvert depuis la recherche ⇒ retour aux résultats
    window.addEventListener('vrm:v4-retour', f); return () => window.removeEventListener('vrm:v4-retour', f);
  }, [vue]);
  // Le « ⋯ » et la loupe de la tête : la feuille du Stock, la recherche.
  React.useEffect(() => {
    const f = (e) => { if (e && e.detail && e.detail.tab === 'garage') { e.preventDefault(); ouvrirPlus(); } };
    const g = (e) => { if (e && e.detail && e.detail.tab === 'garage') { e.preventDefault(); ouvrirChercher(); } };
    window.addEventListener('vrm:v4-plus', f); window.addEventListener('vrm:v4-chercher', g);
    return () => { window.removeEventListener('vrm:v4-plus', f); window.removeEventListener('vrm:v4-chercher', g); };
  }, [ouvrirPlus, ouvrirChercher]);

  const lancerRanger = () => { if (aRangerCles && aRangerCles.length) setVue({ ranger: aRangerCles.slice() }); };

  // ── LA RECHERCHE (Julien, 9 déc. : « la loupe ouvre directement l'étagère ou le portant de la paire, sa case allumée ») ──
  // Un N° EXACT (même `cleNum`, §5) désigne une paire ; un modèle propose des paires (la liste) — c'est SON toucher qui choisit.
  // La CASE vient toujours de la place notée pour CE N° (`s.ouEst`, `vrm_slots`), jamais d'une ressemblance. Sans case : « À ranger ».
  const montrerPaire = (f) => {
    const k = s.cleDe(f); const ou = s.ouEst(f);
    const retour = vue && vue.chercher ? { chercher: true } : null;   // (29 déc., revue Stock n° 38) d'où l'on vient : le retour y ramène
    if (ou && ou.meuble) setVue({ m: String(ou.meuble.id), choisie: Number(ou.i), depuis: k, retour });
    else setVue({ sansCase: k, retour });
  };
  if (vue && vue.chercher) {
    const exact = s.qEstNum ? s.resultats.filter((f) => s.exactNum(f)) : [];
    // (11 déc., stock-400-v4) À 400 paires, un modèle en porte des dizaines (§5 : 50 au même titre) : le NOMBRE est dit et
    // « Voir N de plus » ouvre les suivants — avant, la liste s'arrêtait à 30 sans le dire (des paires introuvables).
    const L = s.resultats.slice(0, nRes);
    const voisin = s.q.trim() && !s.resultats.length ? numeroVoisin(s.q, (k) => !!s.ficheDe(k)) : null;
    const reste = s.resultats.length - L.length;
    return (
      <section className="v4st" data-v4st-vue="chercher" data-v4st-resultats={String(s.resultats.length)} data-v4st-q={s.qRendu == null ? undefined : s.qRendu}>
        <form className="v4st-champ" role="search" onSubmit={(e) => { e.preventDefault(); const un = exact.length === 1 ? exact[0] : (s.resultats.length === 1 ? s.resultats[0] : null); if (un) montrerPaire(un); }}>
          <IconeV3 nom="loupe" taille={17}/>
          <input autoFocus type="search" enterKeyHint="search" autoComplete="off" value={s.q} onChange={(e) => s.setQ(e.target.value)} placeholder={tr('v4st.chercher')} aria-label={tr('v4st.chercher')} data-v4st-cherche=""/>
        </form>
        {s.q.trim() && L.length ? <div className="v4st-sec"><Lab attrs={{ 'data-v4st-res-total': String(s.resultats.length) }}>{tr(s.resultats.length === 1 ? 'v4st.resultat' : 'v4st.resultats', { n: nombre(s.resultats.length) })}</Lab></div> : null}
        {s.q.trim() && L.length ? (
          <ListeGroupee attrs={{ 'data-v4st-res': String(L.length) }}>
            {L.map((f) => { const k = s.cleDe(f); const ou = s.ouEst(f); const adr = ou && ou.meuble ? libelleCase(lettres.get(String(ou.meuble.id)), ou.i) : '';
              // (12 déc., lot stock) Un N° porté par DEUX articles présents (§5) : DIT sur la ligne et la plaque cerclée de rouge — avant,
              // chercher ce N° montrait UN article, comme si de rien n'était.
              const dbl = typeof s.estDouble === 'function' && s.estDouble(k);
              return <CartePaire key={k} s={s} a={{ cle: k }} sous={/* (29 déc., revue Stock n° 41) la place n'est écrite qu'une fois (la plaque), le N° aussi */
                adr ? tr('v4st.num', { num: String(f.numero) }) + (dbl ? ' · ' + tr('v4st.double') : '') : dbl ? tr('v4st.double') : tr('v4st.num', { num: String(f.numero) }) + ' · ' + tr(s.estVendu(f) ? 'et.case.vendue' : 'v4st.aRanger')}
                plaque={adr || (dbl ? tr('v4st.num', { num: String(f.numero) }) : '')} doublon={dbl} onClick={() => montrerPaire(f)} attrs={{ 'data-v4st-res-paire': k, 'data-v4st-res-case': adr || 'aranger', 'data-v4st-res-doublon': dbl ? '' : undefined }}/>; })}
          </ListeGroupee>) : null}
        {s.q.trim() && reste > 0 ? <p className="v4st-autre-l"><button type="button" className="v4st-autre" onClick={() => setNRes((n) => n + RES_PAR_PAGE)} data-v4st-res-plus={String(reste)}>{tr('sr.liste.plus', { n: nombre(Math.min(RES_PAR_PAGE, reste)) })}</button></p> : null}
        {s.q.trim() && !L.length ? <VideV4 titre={tr('v4st.rien')} ligne={s.qEstNum ? tr('sr.cherche.rienNum', { num: s.q.trim() }) : tr('sr.cherche.rien', { q: s.q.trim() })}
          bouton={voisin ? '' : tr('reglages.recherche.effacer')} onClick={() => s.setQ('')} attrs={{ 'data-v4st-rien': '' }}/> : null}
        {/* (12 déc., stock-suite) « 7 » introuvable mais « B7 » au stock (ou l'inverse) : deux articles différents (§5), SON toucher cherche l'autre. */}
        {voisin ? <><Lab attrs={{ 'data-v4st-voisin': voisin }}>{tr('v4st.voisin.ligne', { a: s.q.trim().toUpperCase(), b: voisin })}</Lab>
          <p className="v4st-autre-l"><button type="button" className="v4st-autre" onClick={() => s.setQ(voisin)} data-v4st-voisin-voir={voisin}>{tr('v4st.voisin.voir', { n: voisin })}</button></p></> : null}
      </section>
    );
  }
  if (vue && vue.sansCase) {
    const k = vue.sansCase; const f = s.ficheDe(k);
    const vendu = !!(f && s.estVendu(f)), peut = !vendu && s.peutRanger(k);
    return (
      <section className="v4st" data-v4st-vue="sans-case" data-v4st-paire={k}>
        <ListeGroupee attrs={{ 'data-v4st-carte': 'aranger' }}>
          <CartePaire s={s} a={{ cle: k }} sous={tr('v4st.num', { num: String(f ? f.numero : k) }) + ' · ' + tr(vendu ? 'et.case.vendue' : 'v4st.aRanger')} onClick={() => ouvrirFiche(k)}/>
        </ListeGroupee>
        <div className="v4st-sec"/>
        {vendu ? null : <BoutonBlanc icone={<IconeV3 nom="colis" taille={19}/>} onClick={peut ? () => setVue({ ranger: [k, ...(aRangerCles || []).filter((x) => x !== k)] }) : null} attrs={{ 'data-v4st-ranger-paire': k }}>{tr('v4st.ranger')}</BoutonBlanc>}
        {!vendu && !peut ? <p className="v4st-autre-l" data-v4st-pourquoi-gris="pasARanger">{tr('v4st.pasARanger')}</p> : null}
      </section>
    );
  }

  if (vue && vue.ranger) {
    return <section className="v4st" data-v4st-vue="ranger"><Ranger s={s} file={vue.ranger} lettres={lettres} fermer={() => setVue(null)} publierTitre={publierTitre}/></section>;
  }

  if (mOuvert) {
    const m = mOuvert; const lettre = lettres.get(String(m.id)); const portant = estPortant(m);
    const arts = choisie != null ? articlesDe(s, m.id, choisie) : [];
    const lib = choisie != null ? libelleCase(lettre, choisie) : '';
    const toucher = (i) => {
      const a = articlesDe(s, m.id, i);
      if (a.length) { setChoisie(i); return; }
      setChoisie(null); s.toucherPlaceLibre(m.id, i);   // une case libre : y ranger (la liste « à ranger », chez l'appelant)
    };
    return (
      <section className="v4st" data-v4st-vue="meuble" data-v4st-ouvert={String(m.id)}>
        <RangeePilules defile libelle={tr('sm.seg.meubles')} className="v4st-pilules">
          {s.meubles.map((x) => <Pilule key={x.id} actif={String(x.id) === String(m.id)} onClick={() => setVue({ m: String(x.id) })} attrs={{ 'data-v4st-pilule': String(x.id) }}>{x.name || '—'}</Pilule>)}
        </RangeePilules>
        <MeubleFace s={s} m={m} lettre={lettre} taille="grand" choisie={choisie} onCase={toucher}/>
        {arts.length ? (
          <ListeGroupee attrs={{ 'data-v4st-carte': lib }}>
            {arts.map((a) => <CartePaire key={a.cle} s={s} a={a} plaque={lib}
              sous={/* (29 déc., revue Stock n° 41) le meuble est le titre, la case la plaque : la ligne dit le N° */ tr('v4st.num', { num: String(a.numero != null && a.numero !== '' ? a.numero : a.cle) })} onClick={() => ouvrirFiche(a.cle, m.id, choisie)}
              attrs={{ 'data-v4st-article': a.cle }}/>)}
          </ListeGroupee>) : null}
        {/* (27 déc.) Une case qui tient encore un article (« Max par case ») le propose ici : la règle sert à quelque chose. */}
        {arts.length && placesLibres(m, choisie, arts.length) > 0 ? <p className="v4st-autre-l"><button type="button" className="v4st-autre" onClick={() => s.toucherPlaceLibre(m.id, choisie)} data-mv-ranger-ici={lib}>{tr('mv.rangerIci', { n: nombre(arts.length), t: nombre(placesCase(m, choisie)) })}</button></p> : null}
        <div className="v4st-sec"/>
        <ReglesMeuble m={m} regler={regler}/>
      </section>
    );
  }

  // 17a — la vue d'ensemble.
  const litVentes = !!(s.aRangerInfo && s.aRangerInfo.attente);   // (27 déc.) les ventes se lisent : « À ranger » attend (aucun vendu proposé)
  const lit = s.nombres.attente && s.nombres.enLigne == null;
  // (19 déc., stock-a-ranger) LE nombre « À ranger » vient de la règle unique (`s.aRangerInfo`, src/stockARanger.js) : « — » quand les
  // annonces ne sont pas lues (jamais 0), « au moins N » quand une lecture manque.
  const ar = s.aRangerInfo || null;
  const arPasSu = !!(ar && !ar.su && !ar.attente);
  const arValeur = lit || litVentes ? undefined : arPasSu ? null : (ar && ar.auMoins ? tr('ar.auMoins', { n: nombre(aRangerCles.length) }) : nombre(aRangerCles.length));
  const arAttr = litVentes ? '' : arPasSu ? 'passu' : String(aRangerCles.length);
  // (27 déc., audit « chiffres ») « Articles » = LE total de l'étagère, comme à l'ordinateur (en ligne, à poster, vendus à envoyer) : le
  // téléphone y écrivait les seules annonces en ligne (84 contre 95). Annonces pas lues ⇒ « — », comme avant ; « En ligne » reste nommé dessous.
  const nTotal = nAffiche == null ? null : Math.max(nAffiche, s.lignes.length);
  const nEnLigne = nAffiche == null ? null : compterStatuts(s.lignes).enligne;   // (27 déc., chiffres) le nombre de l'ordinateur : un article vendu, à envoyer, n'est plus « en ligne »
  const memeNombre = !lit && !litVentes && !arPasSu && !(ar && ar.auMoins) && nTotal != null && nTotal > 0 && nTotal === aRangerCles.length;
  // (2 janv., chargement stable) « En ligne » n'arrivait qu'après les ventes et la légende montait de 80 px : sa case est là dès la lecture, vide,
  // sauf si elle n'y était pas la dernière fois sur cet appareil.
  const enLigneMontre = !lit && nAffiche != null && nAffiche !== nTotal;
  const enLigneAttendu = (lit || litVentes) && enLigneVuAvant();
  // (31 déc., revue, constat 15) « À ranger 103 » à côté de « 15 places libres » : VRM fait la soustraction et propose le geste. Seulement quand
  // les deux nombres sont SUS (jamais sur un « au moins » ni pendant une lecture).
  const libresTotal = lit ? null : s.meubles.reduce((t, m) => { const p = placesMeuble(s, m); return t + Math.max(0, p.t - p.n); }, 0);
  const manquePlaces = !lit && !litVentes && !arPasSu && !(ar && (ar.auMoins || ar.attente)) && s.meubles.length ? Math.max(0, aRangerCles.length - libresTotal) : 0;
  // Rien de lu, aucun compte relié (prouvé) : « Articles 0 · À ranger 0 » et une demi-carte vide ne disaient rien de vrai.
  const compteNeuf = sansCompte === true && !s.meubles.length && !(nTotal > 0);
  if (compteNeuf) return <section className="v4st" data-v4st-vue="neuf"><VideAccompagne ecran="stock" ligne={tr('va.l.stock')} arrive={tr('va.a.stock')}/>{typeof s.creerMeuble === 'function' ? <button type="button" className="va-exemple" onClick={s.creerMeuble} data-creer-meuble="">{tr('v4st.vide.creer')}</button> : null}</section>;
  const rangerDepuis = (k) => setVue({ ranger: [k, ...aRangerCles.filter((x) => x !== k)] });
  const sitesFiltre = sitesFiltreStock();
  return (
    <section className="v4st" data-v4st-vue="ensemble" data-v4st-meubles={String(s.meubles.length)}>
      {/* (26 déc., Julien : « que des données », puis SA demande : l'étagère en photos d'abord) Les trois cadres de l'ordinateur à faire
          glisser ; l'étagère ; ce qui part (sa case en grand) ; ce qui est à ranger. (13 déc., n° 22 — §7) Tout est à ranger ⇒ UN nombre
          (« 214 · Aucun rangé »), jamais deux fois le même. */}
      <TableauStock tete={
        <section className="ro-c ro-ts-art" aria-label={s.mots.Noms} data-v4st-duo="" data-v4st-un={memeNombre ? '' : undefined}>
          <h2 className="ro-c-nom">{s.mots.Noms}</h2>
          <p className="ro-val" data-v4st-paires={memeNombre || nTotal != null ? String(nTotal) : ''} data-v4st-a-ranger={memeNombre ? arAttr : undefined}>{lit ? <span className="n-v4-os n-v4-os-case" aria-hidden="true"/> : nTotal == null ? '—' : nombre(nTotal)}</p>
          {!lit && !memeNombre && nTotal > 0 && !arPasSu && !litVentes ? <span className="ro-pile" aria-hidden="true"><i data-ton="enligne" style={{ width: (Math.max(0, nTotal - aRangerCles.length) / nTotal * 100).toFixed(2) + '%' }}/>{aRangerCles.length ? <i style={{ width: (Math.min(nTotal, aRangerCles.length) / nTotal * 100).toFixed(2) + '%' }}/> : null}</span> : null}
          {lit || litVentes ? null : <NoterEnLigne vu={enLigneMontre}/>}
          <div className="ro-legende">
            {!lit && nAffiche != null && nAffiche !== nTotal ? <span className="ro-leg" data-v4st-en-ligne={String(nEnLigne)}><i data-ton="enligne" aria-hidden="true"/><span>{tr('et.statut.enligne')}</span><b>{nombre(nEnLigne)}</b></span>
              : enLigneAttendu ? <span className="ro-leg" aria-hidden="true" data-v4st-en-ligne-place=""><i data-ton="enligne"/><span>{tr('et.statut.enligne')}</span><b>{'\u00a0'}</b></span> : null}
            {memeNombre ? <button type="button" className="ro-leg" onClick={lancerRanger} data-v4-case="paires"><i aria-hidden="true"/><span>{tr('v4st.aucunRange')}</span><em className="v4st-aller">{tr('v4st.ranger')}</em></button>
              : <button type="button" className="ro-leg" onClick={aRangerCles.length ? lancerRanger : undefined} disabled={!aRangerCles.length} title={aRangerCles.length ? undefined : tr(lit || litVentes || arPasSu || (ar && ar.attente) ? 'v4st.aRangerPasSu' : 'v4st.aRangerRien')} data-v4-case="aranger" data-v4st-a-ranger={lit ? '' : arAttr}><i aria-hidden="true"/><span>{tr('v4st.aRanger')}</span><b>{lit || litVentes ? <span className="n-v4-os n-v4-os-case" aria-hidden="true"/> : arValeur == null ? '—' : arValeur}</b></button>}
          </div>
        </section>}
        meubles={lit ? [] : s.meubles.map((m) => ({ id: String(m.id), nom: nomMeuble(s.meubles, m, lettres), ...mesureMeuble(s, m) }))}
        ouvrirMeuble={(id) => setVue({ m: id })} tailles={lit ? [] : tailles} attendTailles={lit || litVentes} setTaille={ouvrirTaille}/>
      {/* (19 déc., stock-sans-vendus) Depuis la dernière visite : UNE ligne. */}
      <DepuisVisite d={s.depuisVisite} oublier={s.oublierDepuis}/><DoublonsPasVerifies s={s}/>
      <ArriveesStock cles={s.arrivants}/>
      {manquePlaces > 0 && typeof s.creerMeuble === 'function' ? <button type="button" className="v4st-manque" onClick={s.creerMeuble} data-v4st-manque={String(manquePlaces)} data-creer-meuble=""><span><b>{tr('v4st.manque', { n: manquePlaces })}</b><small>{tr('v4st.manqueSous')}</small></span><i aria-hidden="true">+</i></button> : null}
      {s.meubles.length ? <EtagerePhotos s={s} lettres={lettres} ouvrirMeuble={(m, i) => setVue(i == null ? { m } : { m, choisie: i })} ouvrirFiche={ouvrirFiche} Forme={Silhouette} regler={regler}/> : null}
      {/* (10 déc., bugs iPhone) Aucun meuble : rien sous les cadres (ni phrase ni geste). L'état vide v4 et SON geste. */}
      {s.meublesPasLus ? <VideV4 titre={tr('stock.meublesPasLus')} ligne={tr('stock.meublesPasLusLigne')} attrs={{ 'data-stock-meubles-pas-lus': '' }}/> : !s.meubles.length && typeof s.creerMeuble === 'function' ? <VideV4 titre={tr('v4st.vide.titre')} ligne={tr('v4st.vide.ligne')} bouton={tr('v4st.vide.creer')}
        icone={<IconeV3 nom="plus" taille={18}/>} onClick={s.creerMeuble} attrs={{ 'data-v4-vide': 'stock', 'data-creer-meuble': '' }}/> : null}
      <AExpedierStock lignes={s.aExpedier} meubles={s.meubles} onVoir={(l) => { const f = { numero: l.numero, title: l.titre }; if (s.ouEst(f)) montrerPaire(f); }}/>
      {!lit && !litVentes ? <ARangerGroupes s={s} ar={ar} pasSu={arPasSu} onRanger={rangerDepuis} site={siteFiltre} filtre={sitesFiltre.length ? (
        <RangeePilules libelle={tr('v4st.filtreSite')} className="v4st-pilules" attrs={{ 'data-stock-filtre-site': siteFiltre || 'tous' }}>
          {['', ...sitesFiltre].map((x) => <Pilule key={x || 'tous'} actif={siteFiltre === x} onClick={() => setSiteFiltre(x)} attrs={{ 'data-stock-filtre': x || 'tous' }}>{x ? NOM_SITE_AR[x] : tr('v4st.filtreTous')}</Pilule>)}
        </RangeePilules>) : null}/> : null}
      {/* (27 déc.) Après « À ranger » : une vente pas sûre est à regarder, elle n'est pas proposée. */}
      <AVerifierStock lignes={s.aVerifier} meubles={s.meubles} onVoir={(l) => { const f = { numero: l.numero, title: l.titre }; if (s.ouEst(f)) montrerPaire(f); }}/>
    </section>
  );
}

// La place d'un N° (pour la fiche, Annonces) dite en adresse de case : « B7 » (null si pas rangée).
export function adresseCase(meubles, slot) {
  if (!slot || !Array.isArray(meubles)) return null;
  const l = lettresMeubles(meubles).get(String(slot.m));
  return l ? libelleCase(l, slot.i) : null;
}
export { placesLibres };
