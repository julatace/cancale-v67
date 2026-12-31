// ── src/natif/v4.jsx — LES PIÈCES DU DESSIN « v4 » (9 déc., validé par Julien) ─────────────────────────────────────────
// Julien (9 déc.) : « design parfait, sobre, minimaliste, toujours dans le même thème », « hyper aéré », « assez sombre avec des
// boutons beaux, simples », « je veux quand même les distinctions entre les articles », « et les graphiques mais ça doit être
// sobre » ; puis : « les boutons doivent être figés pour tous les utilisateurs, la taille ne bouge pas ». La maquette validée :
// docs/design/maquettes-validees/v4/maquette-v4.html (proposition-*.png) — chaque mesure ci-dessous en est recopiée.
//
//   <GrandChiffre libelle valeur unite sous ecart/>     le chiffre de l'écran (64/700, « € » 28 gris), sa ligne dessous
//   <CourbeSept jours={[{cle,de,v}]}/>                    la courbe blanche 2 px sur 7 jours, léger dégradé, jours en 12 px
//   <BoutonBlanc icone onClick>…</BoutonBlanc>            LE geste du jour (54, rayon plein, blanc, texte noir) ; sans geste : désactivé, à sa place
//   <DuoCases cases={[{cle,valeur,libelle}]}/>            deux cases (rayon 22) : chiffre 26/700, libellé 13 gris DESSOUS
//   <PhotosQuatre>…</PhotosQuatre>                        quatre photos carrées (rayon 16, 8 entre deux), lue, une case sans vente n’est pas rendue
//   <BarresMois mois={[{cle,libelle,v,courant}]}/>        6 barres (rayon 8), gris #2A2A30, le mois en cours blanc
//   <ListeChiffres lignes={[{cle,libelle,valeur,bon}]}/>  le détail en liste groupée (filet #26262B), le bénéfice en vert s'il est positif
//
// TAILLES FIXES (Julien, 9 déc.) : chaque pièce a sa hauteur écrite en CSS (src/natif/v4.css), la même pour tous les comptes,
// dès la première image ; une valeur pas encore lue est un squelette de la MÊME taille (`null` = pas su ⇒ « — », §5).
// Aucun nombre n'est calculé ici : tout arrive de l'écran, déjà passé par tr().
import React from 'react';
import { tr, localeCourante, monnaie, date as dateLoc } from '../i18n/index.js';
import { cx } from './outils.js';
import { vendReel } from '../profilVendeur.js';   // (12 déc., lot stock) la silhouette d'un article sans photo : selon ce qu'il vend
import { LogoSite } from './LogoSite.jsx';
import { useOrdinateur } from './Coque.jsx';
import { usePhotoNette } from '../photoNette.js';   // (19 déc., photos-nettes-ventes) la bonne taille connue du même fichier
import { photoParApp } from './Rangee.jsx';   // (29 déc., photos-nettes-29dec) la photo Vinted dessinée par l'app (son secours)
import * as photosVinted from '../photosVinted.js';
import './v4.css';

// (21 déc., niveau Revolut — Julien : « c'est ça exactement… c'est carré ») LE CHIFFRE QUI ROULE : quand le texte d'un chiffre
// CHANGE (une vente arrive, une lecture se termine), le nouveau monte depuis le bas de SA boîte (qui coupe : `overflow: hidden`),
// transform seul, 340 ms — rien au premier rendu, rien d'un squelette ni vers « — » (mouvement.js M1 : seulement d'une VRAIE valeur
// précédente). Le texte reste UN nœud : le masquage des montants (`masquerSuite`) le lit comme avant. Mouvement réduit : rien (revolut.css).
const texteDeNoeud = (n) => (n == null || typeof n === 'boolean') ? '' : (typeof n === 'string' || typeof n === 'number') ? String(n)
  : Array.isArray(n) ? n.map(texteDeNoeud).join('') : React.isValidElement(n) ? texteDeNoeud(n.props && n.props.children) : '';
export function Roule({ children }) {
  const texte = texteDeNoeud(children);
  const prec = React.useRef(null);
  const roule = prec.current != null && prec.current !== texte && /\d/.test(prec.current) && /\d/.test(texte);
  React.useEffect(() => { prec.current = texte; }, [texte]);
  return <span key={texte} className={cx('n-rv-roule', roule && 'is-roule')}>{children}</span>;
}

// LE GRAND CHIFFRE. `valeur` undefined = en lecture (squelette), null = pas su (« — »), sinon le texte du montant (sans l'unité).
// (17 déc.) `coin` : un élément posé à DROITE de la rangée du chiffre, en position absolue (la pastille « Montants cachés ») — rien ne bouge.
export function GrandChiffre({ libelle = '', valeur, unite = '', sous = '', ecart = null, attrs = null, coin = null }) {
  const lecture = valeur === undefined;
  return (
    <section className="n-v4-heros" aria-busy={lecture ? 'true' : undefined} {...(attrs || {})}>
      <p className="n-v4-lab">{libelle}</p>
      <div className="n-v4-gros" data-v4-gros="">
        {lecture ? <span className="n-v4-os n-v4-os-gros" aria-hidden="true"/> : <>{valeur == null ? <span className="n-v4-inconnu" data-v4-inconnu="">—</span> : <Roule>{valeur}</Roule>}{valeur != null && unite ? <small>{unite}</small> : null}</>}
        {coin ? <span className="n-v4-heros-coin">{coin}</span> : null}
      </div>
      <div className="n-v4-sous">
        {lecture ? <span className="n-v4-os n-v4-os-sous" aria-hidden="true"/> : <>{sous}{sous && ecart ? ' · ' : ''}{ecart ? <><b className={ecart.bon ? 'n-v4-bon' : undefined} data-signe={ecart.bon ? '+' : undefined}>{ecart.texte}</b>{ecart.suite ? <span className="n-v4-sous-suite"> {ecart.suite}</span> : null}</> : null}{!sous && !ecart ? ' ' : null}</>}
      </div>
    </section>
  );
}

// (9 déc., ajout validé par Julien) LES GRAPHIQUES À TOUCHER. Poser ou glisser le doigt (survoler à la souris, flèches au clavier
// quand le graphique a le focus) choisit un point ; la valeur (13/600, encre) et sa date (gris) s'écrivent AU-DESSUS du graphique,
// dans un emplacement de hauteur fixe pris sur l'écart qui existait déjà (rien ne bouge) ; relâcher = retour à l'état normal.
// Aucune infobulle, aucune animation ; le défilement vertical reste libre (touch-action: pan-y, un défilement annule le geste).
// (24 déc., aujourdhui-finitions) « 46,6 € » au toucher à côté de « 46,60 € » sous la photo : un montant à centimes s'écrit avec
// ses DEUX décimales (« 46,60 € »), un montant rond sans (« 30 € ») — comme `montantCourt` (src/accueil-reglages.js).
const valeurTexte = (v) => { if (v == null || !Number.isFinite(Number(v))) return '—'; const n = Number(v); const cts = Math.round(n * 100) % 100 !== 0; return monnaie(n, 'EUR', { minimumFractionDigits: cts ? 2 : 0, maximumFractionDigits: 2 }); };
// (10 déc. après-midi) `colonnes` : des barres posées chacune dans SA colonne (le graphique d'Argent, 31 jours) — le point est la
// colonne sous le doigt (et non le point le plus proche d'une courbe, où le premier et le dernier sont aux bords).
export function useToucheGraphe(n, colonnes = false) {
  const [i, setI] = React.useState(null);
  const ref = React.useRef(null);
  const depuisX = (e) => {
    const el = ref.current; if (!el || n <= 0) return null;
    const r = el.getBoundingClientRect(); if (!r.width) return null;
    const t = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    if (colonnes) return Math.min(n - 1, Math.floor(t * n));
    return n > 1 ? Math.round(t * (n - 1)) : 0;
  };
  const pose = (e) => { if (e.pointerType === 'mouse' || e.buttons || e.type === 'pointerdown') { const k = depuisX(e); if (k != null) setI(k); } };
  const lache = () => setI(null);
  const attrs = {
    ref, tabIndex: n > 0 ? 0 : undefined, 'data-v4-touche': i == null ? '' : String(i),
    onPointerDown: pose, onPointerMove: pose, onPointerUp: (e) => { if (e.pointerType !== 'mouse') lache(); },
    onPointerCancel: lache, onPointerLeave: lache, onBlur: lache,
    onKeyDown: (e) => {
      if (n <= 0) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const d = e.key === 'ArrowRight' ? 1 : -1; setI((k) => (k == null ? (d > 0 ? 0 : n - 1) : Math.min(n - 1, Math.max(0, k + d)))); }
      else if (e.key === 'Escape') lache();
    },
  };
  return { i, attrs };
}
export function EmplacementValeur({ valeur = '', date = '', defaut = false, ancre = null }) {
  return <span className={cx('n-v4-touche-val', defaut && 'is-defaut', ancre && 'is-ancre', ancre && ancre['--v4-val-d'] === '0px' && 'is-ancre-g')} style={ancre || undefined} aria-hidden="true" data-v4-val-defaut={defaut && valeur ? '' : undefined}>{valeur ? <><b>{valeur}</b>{date ? <span>{date}</span> : null}</> : null}</span>;
}

// LA COURBE DES 7 JOURS : une ligne blanche de 2 px, un dégradé à 14 % dessous ; un jour pas su (v null) coupe la ligne.
// La boîte (90 + 8 + 15) est la même, lue ou pas : rien ne bouge quand la série arrive.
// (24 déc., aujourdhui-finitions — capture de Julien : « V S D L M M J » et une ligne, aucune valeur lisible sans toucher) `valeurDefaut` :
// au repos, l'emplacement de la valeur (déjà réservé au-dessus du graphique : rien ne bouge) dit le DERNIER JOUR CONNU, à droite,
// au-dessus de son point (« 30 € aujourd’hui ») ; un toucher le remplace par le jour touché. Aucun jour connu ⇒ rien.
// (24 déc., semaine-alignee) `semaine` : les 7 jours sont ceux de la SEMAINE DU CALENDRIER (lundi → dimanche, `joursSemaine`,
// src/aujourdhui/modele.js), comme « Vendu cette semaine » au-dessus. Un jour À VENIR (`avenir`) a SA lettre mais ni point, ni trait
// « pas su », ni morceau de ligne (un 0 dessiné y dirait « aucune vente ») ; la lettre allumée est AUJOURD'HUI ; le toucher s'arrête à
// aujourd'hui ; la valeur au repos se pose au-dessus du point du jour (pas au bord droit). `va` (le même jour de la semaine passée) :
// un trait pointillé discret, seulement s'il a au moins deux jours lus. Le lundi matin, un seul point : voulu (le point d'encre).
export function CourbeSept({ jours = null, libelle = '', attrs = null, valeurDefaut = false, semaine = false }) {
  const L = Array.isArray(jours) ? jours.slice(-7) : [];
  const W = 346, H = 90, haut = 8, bas = 58;
  const avenir = L.map((j) => !!(semaine && j && j.avenir));
  const vals = L.map((j, i) => (!avenir[i] && j && j.v != null && Number.isFinite(Number(j.v)) ? Number(j.v) : null));
  const valsA = semaine ? L.map((j) => (j && j.va != null && Number.isFinite(Number(j.va)) ? Number(j.va) : null)) : [];
  const avecAvant = valsA.filter((v) => v != null).length >= 2;
  const iAuj = semaine ? (() => { const k = L.findIndex((j) => j && j.auj); if (k >= 0) return k; let d = -1; avenir.forEach((a, i) => { if (!a) d = i; }); return d; })() : L.length - 1;
  const max = Math.max(0, ...vals.filter((v) => v != null), ...(avecAvant ? valsA.filter((v) => v != null) : []));
  const x = (i) => (L.length > 1 ? (i * W) / (L.length - 1) : 0);
  const y = (v) => (max > 0 ? bas - ((bas - haut) * v) / max : bas);
  const morceaux = []; let cour = [];
  vals.forEach((v, i) => { if (v == null) { if (cour.length) morceaux.push(cour); cour = []; } else cour.push([x(i), y(v)]); });
  if (cour.length) morceaux.push(cour);
  const ligne = morceaux.map((m) => m.map(([a, b], k) => (k ? 'L' : 'M') + a.toFixed(1) + ',' + b.toFixed(1)).join(' ')).join(' ');
  const ligneAvant = avecAvant ? (() => { const M = []; let c = []; valsA.forEach((v, i) => { if (v == null) { if (c.length) M.push(c); c = []; } else c.push([x(i), y(v)]); }); if (c.length) M.push(c);
    return M.filter((m) => m.length > 1).map((m) => m.map(([a, b], k) => (k ? 'L' : 'M') + a.toFixed(1) + ',' + b.toFixed(1)).join(' ')).join(' '); })() : '';
  const aire = morceaux.filter((m) => m.length > 1).map((m) => m.map(([a, b], k) => (k ? 'L' : 'M') + a.toFixed(1) + ',' + b.toFixed(1)).join(' ') + ` L${m[m.length - 1][0].toFixed(1)},${H} L${m[0][0].toFixed(1)},${H} Z`).join(' ');
  const jourLettre = (j) => { try { return new Date(j.de).toLocaleDateString(localeCourante(), { weekday: 'narrow' }).toLocaleUpperCase(localeCourante()); } catch (_) { return ''; } };
  const id = React.useId ? React.useId().replace(/:/g, '') : 'v4c';
  const { i: ti0, attrs: tAttrs } = useToucheGraphe(L.length);
  const ordinateurC = useOrdinateur();
  const ti = ti0 != null && semaine ? (iAuj >= 0 ? Math.min(ti0, iAuj) : null) : ti0;
  const tj = ti != null ? L[ti] : null;
  const tVal = tj ? valeurTexte(vals[ti]) : '';
  const tDate = tj ? dateLoc(tj.de, { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  const iDer = (() => { for (let k = vals.length - 1; k >= 0; k--) if (vals[k] != null) return k; return -1; })();
  const dJ = valeurDefaut && !tj && iDer >= 0 ? L[iDer] : null;
  const dDate = dJ ? (new Date(dJ.de).toDateString() === new Date().toDateString() ? tr('v4.courbe.auj') : dateLoc(dJ.de, { weekday: 'long' })) : '';
  // (24 déc., semaine-alignee) la valeur au repos, au-dessus de SON point : partant du point vers la droite sur la première moitié,
  // finissant au point sur la seconde (jamais coupée par un bord).
  // (30 déc., banc onglets-v3 V1 au téléphone) Pas encore de valeur au repos (la semaine se lit encore, `valeurDefaut` faux) : la boîte VIDE
  // est déjà posée au-dessus d'aujourd'hui (`iAuj`, su par le calendrier) — quand la valeur arrive, sa boîte n'a pas à bouger.
  const iAncre = dJ ? iDer : semaine && iAuj >= 0 ? iAuj : -1;
  const pctDer = !tj && semaine && L.length > 1 && iAncre >= 0 ? (x(iAncre) / W) * 100 : null;
  const ancre = pctDer == null ? null : pctDer <= 50 ? { '--v4-val-g': pctDer + '%', '--v4-val-d': '0px' } : { '--v4-val-g': '0px', '--v4-val-d': (100 - pctDer) + '%' };
  const libAvant = avecAvant ? ' · ' + tr('v4.courbe.avant') : '';
  return (
    <figure className={cx('n-v4-graphe', tj && 'is-touche')} role="img" aria-label={(tj ? libelle + ' · ' + tVal + ' · ' + tDate : dJ ? libelle + ' · ' + valeurTexte(vals[iDer]) + ' · ' + dDate : libelle) + libAvant} {...tAttrs} data-v4-courbe={vals.map((v) => (v == null ? '' : String(Math.round(v * 100)))).join(',')}
      data-v4-courbe-jours={semaine ? L.map((j) => (j ? j.cle : '')).join(',') : undefined} data-v4-courbe-avenir={semaine ? avenir.map((a) => (a ? '1' : '0')).join(',') : undefined}
      data-v4-courbe-auj={semaine ? String(iAuj) : undefined} data-v4-courbe-avant={avecAvant ? valsA.map((v) => (v == null ? '' : String(Math.round(v * 100)))).join(',') : undefined} {...(attrs || {})}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs><linearGradient id={'g' + id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity=".14"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
        {ligneAvant ? <path className="n-v4-courbe-avant" d={ligneAvant} fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 4" strokeLinecap="round" strokeOpacity=".32" vectorEffect="non-scaling-stroke" data-v4-avant=""/> : null}
        {aire ? <path d={aire} fill={`url(#g${id})`}/> : null}
        {ligne ? <path d={ligne} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"/> : null}
      </svg>
      {/* (26 déc., refonte de l'ordinateur) Deux séries ⇒ la légende dit laquelle est laquelle. À l'ordinateur seulement. */}
      {avecAvant && ordinateurC ? <ul className="n-v4-legende" aria-hidden="true" data-v4-legende=""><li><i/>{tr('v4.courbe.cette')}</li><li><i className="is-avant"/>{tr('v4.courbe.passee')}</li></ul> : null}
      {dJ ? <EmplacementValeur valeur={valeurTexte(vals[iDer])} date={dDate} defaut ancre={ancre}/> : <EmplacementValeur valeur={tVal} date={tDate} defaut={!tj && !!ancre} ancre={tj ? null : ancre}/>}
      {tj ? <span className="n-v4-touche-trait" aria-hidden="true" style={{ left: (x(ti) / W) * 100 + '%' }}>{vals[ti] != null ? <i style={{ top: `calc(var(--v4-ech, 1) * ${y(vals[ti])}px)` }}/> : null}</span> : null}
      {/* (17 déc., revue) Chaque jour a SA place, sous SON point : un repère par jour à x(i) ; un jour pas su (`null`, p. ex.
          aujourd'hui quand des comptes manquent) n'est jamais tracé à 0 (§5) — un petit trait sur la ligne de base dit « pas su »,
          sous sa lettre, au lieu d'une lettre seule au bout de la courbe. */}
      {L.map((j, i) => avenir[i] ? null : <span key={'p' + (j ? j.de : i)} className={cx('n-v4-point', vals[i] == null && 'is-passu')} aria-hidden="true" data-v4-point={i} data-v4-point-etat={vals[i] == null ? 'passu' : 'lu'} data-v4-point-dernier={vals[i] != null && vals.slice(i + 1).every((w) => w == null) ? '' : undefined}
        style={{ left: (L.length > 1 ? (x(i) / W) * 100 : 0) + '%', top: `calc(var(--v4-ech, 1) * ${((vals[i] == null ? bas : y(vals[i])) / H) * 90}px)` }}/>)}
      {/* (22 déc., train app 4) Le point d'encre du dernier jour connu (niveau Revolut) est SON élément, à la clé de SON jour : quand la
          valeur d'aujourd'hui arrive, le trait « pas su » s'efface et un point naît à sa place — rien de visible ne se déplace
          (onglets-v3 V1 : le trait de 10 px devenait le point de 16 px, 7 px plus haut). */}
      {L.map((j, i) => (vals[i] != null && vals.slice(i + 1).every((w) => w == null)
        ? <span key={'d' + (j ? j.de : i)} className="n-v4-point-dernier" aria-hidden="true" data-v4-dernier={i}
            style={{ left: (L.length > 1 ? (x(i) / W) * 100 : 0) + '%', top: `calc(var(--v4-ech, 1) * ${(y(vals[i]) / H) * 90}px)` }}/>
        : null))}
      <div className="n-v4-jours" aria-hidden="true">
        {(L.length ? L : Array.from({ length: 7 }, () => null)).map((j, i, T) => <span key={j ? 'j' + j.de : 'case' + i} className={(semaine && L.length ? i === iAuj : i === T.length - 1) ? 'on' : avenir[i] ? 'is-avenir' : undefined} data-v4-jour={i} data-v4-jour-avenir={avenir[i] ? '' : undefined}
          style={{ left: (T.length > 1 ? (i / (T.length - 1)) * 100 : 0) + '%' }}>{j ? jourLettre(j) : ' '}</span>)}
      </div>
    </figure>
  );
}

// (9 déc.) LE TITRE D'UNE PAIRE dans TOUTES les listes : « Modèle · taille » (maquettes : « Nike Samba · 36 », « New Balance XT-6 ·
// 40 »). AFFICHAGE SEULEMENT (le titre rangé ne change jamais). La taille LUE à part est retirée du titre où elle est écrite
// (« taille 40 », « T. 40 », « T40 », « pointure 40 », « EU 40 ») et posée après « · » ; sans taille à part, « taille 40 » / « T. 40 » /
// « pointure 40 » écrit à la FIN du titre devient « · 40 » ; rien d'autre (une taille pas sûre : le titre tel quel). Un titre tout en
// minuscules prend une majuscule au début (« nike samba » → « Nike samba ») ; les autres mots ne changent pas.
// (20 déc., Achats) Le tiret long de Vinted (« Veste camel – Taille 38 ») part avec la taille : avant, « Veste camel – · 38 ».
const TAILLE_ECRITE = /(?:taille|pointure|size|t\.|t(?=\s*\d)|eu)/.source;
// (26 déc., captures : « Asics GT-2160 blanc argen · 42 », « très bon éta · 44 ») Le « t » de « T42 » doit commencer un mot : « argent 42 »
// perdait sa dernière lettre. Un début, une espace ou un trait avant lui — jamais une lettre.
const AVANT_TAILLE = '(?:^|\\s+[-–—,·]?\\s*|[-–—,·]\\s*)';
const majuscule = (x) => (x && x === x.toLowerCase() ? x.charAt(0).toLocaleUpperCase() + x.slice(1) : x);
export function titreTaille(titre, taille) {
  const ti = String(titre || '').trim(); const t = taille != null ? String(taille).trim() : '';
  if (!t) {
    const m = new RegExp('^(.*?)' + AVANT_TAILLE + '(' + TAILLE_ECRITE + ')\\s*:?\\s*(\\d{2}(?:[.,]5)?(?:\\s*[23]\\/3|\\s*1\\/2)?)(?![0-9])\\s*$', 'i').exec(ti);
    // (12 déc., lot stock-suite) « T37 » / « T. 37 » (la taille d'un vêtement) reste « T37 » : avant, la lettre tombait (« · 37 »,
    // une pointure ?). « taille 40 », « pointure 40 », « EU 40 » ⇒ « · 40 », comme avant.
    const val = m ? m[3].replace(/\s+/g, ' ') : '';
    return majuscule(m && m[1].trim() ? m[1].trim() + ' · ' + (/^t\.?$/i.test(m[2]) ? 'T' + val : val) : ti);
  }
  // (17 déc. soir, capture iPhone de Julien : « … taille 36,5 · 36.5 » ; repris de #2214 le 24 déc.) La taille se compare en NOMBRE :
  // « 36,5 » = « 36.5 » (la virgule et le point s'échangent) ; une taille écrite nue à la FIN du titre (« … Air Max 1 36,5 ») est
  // retirée aussi — dite une fois, après « · ».
  const e = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\?[.,]/g, '[.,]');
  const base = ti.replace(new RegExp(AVANT_TAILLE + TAILLE_ECRITE + '\\s*:?\\s*' + e + '(?![0-9a-z])', 'ig'), '')
    .replace(new RegExp('\\s+[-–—,·]?\\s*' + e + '\\s*$'), '').trim();
  return majuscule(base ? base + ' · ' + t : (ti ? ti + ' · ' + t : t));
}
// (14 déc., finition Ventes) Le titre AFFICHÉ sur deux lignes : le dernier mot du modèle et la taille forment UN bloc insécable
// (« xt-6 · 40 ») — jamais une ligne qui commence par « · » (banc nouveau-vendeur), ni « xt- » / « 6 · 40 » coupé au trait d'union.
// Même intention qu'Annonces (#2078, espaces insécables), poussée jusqu'au dernier mot. Pour l'écran seulement : une comparaison
// ou une recherche lit `titreTaille` (une chaîne).
// (24 déc., offres-v3) Le titre SANS la taille qu'il écrit déjà (« Asics Gel-1130 taille 42 » ⇒ « Asics Gel-1130 ») : la petite carte
// d'Annonces dit la taille dans sa ligne d'informations — le même nombre n'est jamais écrit deux fois. Pour l'écran seulement.
export function titreSansTaille(titre, taille) {
  const ti = String(titre || '').trim(); const t = taille != null ? String(taille).trim() : '';
  if (!t || !ti) return ti;
  // (24 déc., #2214) La même comparaison en nombre que titreTaille (« 36,5 » = « 36.5 », taille nue en fin de titre).
  const e = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\?[.,]/g, '[.,]');
  const base = ti.replace(new RegExp(AVANT_TAILLE + TAILLE_ECRITE + '\\s*:?\\s*' + e + '(?![0-9a-z])', 'ig'), '')
    .replace(new RegExp('\\s+[-–—,·]?\\s*' + e + '\\s*$'), '').trim();
  return base || ti;
}
// (28 déc., lot v18-iphone) `debut` : le début du titre dans SA boîte (`n-titre-debut`), pour une rangée qui tient le titre sur UNE ligne
// (Ventes au téléphone, src/natif/refonte-tel.css) : le début se coupe (« … »), le dernier mot et la taille restent lisibles.
export function titreTailleColle(titre, taille, { debut = false } = {}) {
  const t = titreTaille(titre, taille);
  const m = /^(.*?)(\S+ · [^·]+)$/.exec(t);
  if (!m) return debut && t ? <span className="n-titre-debut">{t}</span> : t;
  const d = debut ? m[1].trim() : m[1];
  return <>{debut ? (d ? <span className="n-titre-debut">{d}</span> : null) : d}<span className="n-titre-fin" style={{ whiteSpace: 'nowrap' }}>{m[2]}</span></>;
}

// LE BOUTON BLANC : le seul plein de l'écran (54, rayon plein). Sans geste (rien à faire, ou en lecture) il reste à SA place,
// désactivé — jamais un bouton qui part et fait remonter l'écran.
export function BoutonBlanc({ icone = null, onClick = null, attrs = null, etat = false, children }) {
  const actif = typeof onClick === 'function';
  // (23 déc.) `etat` : rien à faire, et c'est SU (« Aucun bordereau à imprimer ») — dit comme un état, jamais un bouton grisé.
  return (
    <button type="button" className={cx('n-v4-plein', !actif && (etat ? 'is-etat' : 'is-eteint'))} onClick={actif ? onClick : undefined} disabled={!actif} aria-disabled={actif ? undefined : 'true'} {...(attrs || {})}>
      <span className="n-v4-plein-centre" data-v4-centre="">
        {icone ? <span className="n-v4-plein-ic" aria-hidden="true">{icone}</span> : null}
        <span className="n-v4-plein-txt">{children}</span>
      </span>
    </button>
  );
}

// (10 déc., bugs iPhone) L'ÉTAT VIDE v4 : un titre, UNE ligne grise (≤ 8 mots), LE bouton blanc. Pour un écran qui n'a rien à
// montrer et le SAIT (jamais pendant une lecture : c'est le squelette) — ex. aucun compte relié sur aucun site.
export function VideV4({ titre, ligne = '', bouton = '', icone = null, onClick = null, attrs = null }) {
  return (
    <div className="n-v4-vide" {...(attrs || {})}>
      {/* (22 déc., accessibilite-22dec) Un <div>, pas un <p> grossi (axe « p-as-heading », Stock au téléphone) : l'état vide n'ouvre
          aucune section, il ne prend pas de niveau de titre (le plan des titres de l'écran reste celui de son h1). */}
      {titre ? <div className="n-v4-vide-titre">{titre}</div> : null}
      {ligne ? <p className="n-v4-vide-ligne">{ligne}</p> : null}
      {bouton ? <BoutonBlanc icone={icone} onClick={onClick} attrs={{ 'data-v4-vide-geste': '' }}>{bouton}</BoutonBlanc> : null}
    </div>
  );
}

// DEUX CASES : le chiffre (26/700) puis le libellé (13 gris) dessous ; valeur undefined = squelette, null = « — ».
function TraceCase({ v }) {
  const W = 56, H = 22, max = Math.max(...v.map((x) => (Number.isFinite(x) ? x : 0)), 0);
  const pts = v.map((x, k) => [(k / (v.length - 1)) * W, H - 2 - (max > 0 ? ((Number.isFinite(x) ? x : 0) / max) * (H - 4) : 0)]);
  const d = pts.map((p, k) => (k ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const der = pts[pts.length - 1];
  return (
    <svg className="n-v4-case-trace" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" data-v4-trace={v.join(',')}>
      <path d={d} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx={der[0]} cy={der[1]} r="2.4"/>
    </svg>
  );
}
export function DuoCases({ cases = [], attrs = null }) {
  return (
    <div className="n-v4-duo" {...(attrs || {})}>
      {cases.map((c) => {
        const Tag = c.onClick ? 'button' : 'div';
        return (
          <Tag key={c.cle} type={c.onClick ? 'button' : undefined} className="n-v4-case" onClick={c.onClick || undefined} data-v4-case={c.cle || undefined} {...(c.attrs || {})}>
            <span className="n-v4-case-v">{c.valeur === undefined ? <span className="n-v4-os n-v4-os-case" aria-hidden="true"/> : c.valeur == null ? '—' : <Roule>{c.valeur}</Roule>}</span>
            <span className="n-v4-case-l">{c.libelle}</span>
            {/* (10 déc., onglet eBay) Une ligne de sens sous le libellé (« avant 17 h », « 12 observateurs »), place gardée quand `sous` vaut '' : rien ne bouge. */}
            {c.sous !== undefined ? <span className="n-v4-case-s">{c.sous || '\u00a0'}</span> : null}
            {/* (9 déc.) Une mini-barre vers un objectif POSÉ (0–100), au pied de la case, sans changer sa hauteur ; rien sans objectif. */}
            {Number.isFinite(c.barre) ? <span className="n-v4-case-barre" aria-hidden="true"><i style={{ width: Math.max(0, Math.min(100, c.barre)) + '%' }}/></span> : null}
            {/* (10 déc., onglet eBay) Une petite TENDANCE (`trace` : des nombres ≥ 0, du plus ancien au plus récent) en haut à droite de
                la case, en position absolue : la case garde sa hauteur, rien ne bouge quand elle arrive. Décorative : le nombre est écrit. */}
            {Array.isArray(c.trace) && c.trace.length > 1 ? <TraceCase v={c.trace}/> : null}
          </Tag>
        );
      })}
    </div>
  );
}

// L'EN-TÊTE D'UNE SECTION (13 gris, rien d'autre).
export function Lab({ children, attrs = null }) { return <p className="n-v4-lab n-v4-lab-section" {...(attrs || {})}>{children}</p>; }

// QUATRE PHOTOS : la rangée est réservée dès la première image. (9 déc., capture de Julien : des carrés gris vides) Une case sans
// vente n'est dessinée qu'en lecture (`attente` : le squelette) ; lue, elle n'existe pas (17 déc.) — jamais un carré vide.
// (31 déc.) `n` : six photos à l'ordinateur ; quatre ailleurs, comme avant.
export function PhotosQuatre({ children, attrs = null, attente = false, pied = null, n = 4 }) {
  const places = Array.from({ length: n }, (_, k) => k);
  const enfants = React.Children.toArray(children).slice(0, n);
  return (
    <>
      <div className="n-v4-photos" role="group" {...(attrs || {})}>
        {/* (17 déc., revue du coordinateur : un 4e carré gris vide à côté de 3 ventes) Lue, une case sans vente n'est PAS rendue : 3 ventes
            = 3 cases (la grille garde ses 4 pistes, les cases leur taille) ; le squelette (`attente`) seul tient les 4 places. */}
        {attente ? places.map((k) => enfants[k] || <span key={'v' + k} className="n-v4-ph n-v4-ph-vide" aria-hidden="true"/>) : enfants}
      </div>
      {Array.isArray(pied) ? <div className="n-v4-photos-pied" aria-hidden="true">{places.map((k) => <span key={k}>{pied[k] || ''}</span>)}</div> : null}
    </>
  );
}

// (17 déc., déplacée d'Aujourdhui.jsx) LA VIGNETTE D'UNE VENTE : sa photo, sinon la silhouette, le logo du site et le N° (#2212) — jamais
// un carré vide. Ma journée et l'onglet d'un site (src/ecrans/EspaceSite.jsx) dessinent la même.
export function VignetteVenteV4({ l, Photo = null }) {
  const [ko, setKo] = React.useState(false);
  React.useEffect(() => { setKo(false); }, [l.photo]);
  // (17 déc., noir-vivant — Julien refuse les vignettes à lettre « E », « L ») Sans photo : la silhouette de chaussure de toute
  // l'app (`SilhouetteV4`), le petit logo du site dans un coin, et le N° en petit (le pied ne montre que le prix).
  const cleSite = (() => { const s = String(l.site || '').toLowerCase(); return s.startsWith('vinted') ? 'vinted' : s.startsWith('leboncoin') ? 'leboncoin' : s.startsWith('ebay') ? 'ebay' : s.startsWith('vestiaire') ? 'vestiaire' : ''; })();
  const repli = (
    <span className="n-v4-repli" data-v4-repli={l.num ? 'num' : 'silhouette'}>
      <SilhouetteV4/>
      {cleSite ? <span className="n-v4-repli-site"><LogoSite site={cleSite} taille={14}/></span> : null}
      {l.num ? <span className="n-v4-repli-num">{'N° ' + l.num}</span> : null}
    </span>
  );
  if (!l.photo || ko) return repli;
  return Photo
    ? <Photo className="n-vignette" src={l.photo} alt="" loading="lazy" decoding="async" repli={repli} onError={() => setKo(true)}/>
    : <img className="n-vignette" src={l.photo} alt="" referrerPolicy="no-referrer" loading="lazy" decoding="async" onError={() => setKo(true)}/>;
}

// LES 6 BARRES DES MOIS : hauteur relative au plus haut ; un mois pas su = une barre vide (pointillé), jamais une barre à 0 inventée.
export function BarresMois({ mois = [], libelle = '', attrs = null }) {
  const M = mois.slice(-6);
  const max = Math.max(0, ...M.map((m) => (m.v != null ? Number(m.v) : 0)));
  const { i: ti, attrs: tAttrs } = useToucheGraphe(M.length);
  const tm = ti != null ? M[ti] : null;
  const tVal = tm ? valeurTexte(tm.v) : '';
  const tDate = tm ? (tm.date || (/^\d{4}-\d{2}$/.test(String(tm.cle)) ? dateLoc(tm.cle + '-01T12:00:00', { month: 'long', year: 'numeric' }) : tm.libelle)) : '';
  return (
    <div className={cx('n-v4-barres', tm && 'is-touche')} role="img" aria-label={tm ? libelle + ' · ' + tVal + ' · ' + tDate : libelle} {...tAttrs} data-v4-barres={M.map((m) => (m.v == null ? '' : String(Math.round(Number(m.v) * 100)))).join(',')} {...(attrs || {})}>
      <EmplacementValeur valeur={tVal} date={tDate}/>
      {M.map((m, k) => (
        <div key={m.cle} className={cx(m.courant && 'on', m.v == null && 'is-passu', k === ti && 'touche')}>
          <i style={{ height: m.v == null || max <= 0 ? '4%' : Math.max(4, Math.round((Number(m.v) / max) * 100)) + '%' }}/>
          <span>{m.libelle}</span>
        </div>
      ))}
    </div>
  );
}

// LE DÉTAIL EN LISTE GROUPÉE : libellé à gauche, montant à droite ; `bon` (un bénéfice positif) en vert, seul vert de l'écran.
// (18 déc., banc onglets-v3 V1 — Argent 1512) Le « — » d'un montant pas encore lu est SON nœud : quand le montant arrive, il le
// REMPLACE. Écrit en texte nu, React réécrivait le même nœud texte (« — » → « 3 630 € ») ; aligné à droite dans sa case de 9ch, son
// début glissait vers la gauche et Chromium comptait un décalage de mise en page (« Argent à venir », layout-shift > 0). Rien ne change
// à l'écran : le même tiret, au même endroit.
const Tiret = () => <span data-v4-tiret="">—</span>;
export function ListeChiffres({ lignes = [], attrs = null }) {
  return (
    <div className="n-v4-rep" {...(attrs || {})}>
      {lignes.map((l) => {
        const Tag = l.onClick ? 'button' : 'div';
        return (
          <Tag key={l.cle} type={l.onClick ? 'button' : undefined} className="n-v4-r" onClick={l.onClick || undefined} {...(l.attrs || {})}>
            <span>{l.libelle}</span><b className={l.bon ? 'n-v4-bon' : undefined} data-signe={l.bon ? '+' : undefined}>{l.valeur == null || l.valeur === '—' ? <Tiret/> : l.valeur}</b>
          </Tag>
        );
      })}
    </div>
  );
}

export const libelleNombre = (n) => tr('v4.ventes', { n });

// GLISSER POUR AGIR (9 déc., validé par Julien) : une ligne glissée vers la GAUCHE montre UNE action sobre (fond surface 2, icône +
// verbe) ; relâchée AU-DELÀ du seuil, l'action part UNE fois ; en deçà, la ligne revient (retour élastique). Le geste ne prend que
// l'horizontal net (le défilement vertical reste au navigateur : `touch-action: pan-y`) ; le toucher qui suit un glissement ne
// rouvre pas la ligne. Sans action ⇒ rien (aucun gestionnaire). Mouvement réduit ⇒ aucun ressort, la ligne se repose net.
// Usage : const G = useGlisseAction({ icone, libelle, faire, attrs }) ; <LigneListe attrs={{ ...attrs, ...G.attrs }}>{G.panneau}</LigneListe>
export const SEUIL_GLISSE = 88;
export function useGlisseAction(action) {
  const [dx, setDx] = React.useState(0);
  const [tire, setTire] = React.useState(false);
  const st = React.useRef(null);
  const taire = React.useRef(0);
  if (!action || typeof action.faire !== 'function') return { attrs: {}, panneau: null };
  const MAX = 132;
  const fin = () => { st.current = null; setTire(false); setDx(0); };
  const attrs = {
    'data-v4-glisse': dx <= -SEUIL_GLISSE ? 'pret' : dx < 0 ? 'tire' : '',
    style: { '--v4-glisse': dx + 'px' },
    onPointerDown: (e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; st.current = { x: e.clientX, y: e.clientY, id: e.pointerId, mode: null, el: e.currentTarget }; },
    onPointerMove: (e) => {
      const s = st.current; if (!s || s.id !== e.pointerId) return;
      const ddx = e.clientX - s.x, ddy = e.clientY - s.y;
      if (!s.mode) {
        if (Math.abs(ddx) < 10 && Math.abs(ddy) < 10) return;
        s.mode = ddx < 0 && Math.abs(ddx) > Math.abs(ddy) * 1.3 ? 'h' : 'v';
        if (s.mode === 'v') { st.current = null; return; }
        try { s.el.setPointerCapture(e.pointerId); } catch (_) { /* rien */ }
        setTire(true);
      }
      setDx(Math.max(-MAX, Math.min(0, ddx)));
    },
    onPointerUp: (e) => {
      const s = st.current; if (!s || s.id !== e.pointerId) { st.current = null; return; }
      const d = Math.min(0, e.clientX - s.x);
      fin();
      if (s.mode !== 'h') return;
      taire.current = Date.now();
      if (d <= -SEUIL_GLISSE) {
        try { window.dispatchEvent(new CustomEvent('vrm:v4-glisse-fait', { detail: Object.entries(action.attrs || {}).map(([k, v]) => k + '=' + v).join(' ') })); } catch (_) { /* rien */ }
        try { action.faire(s.el); } catch (_) { /* rien */ }
      }
    },
    onPointerCancel: () => fin(),
    onClickCapture: (e) => { if (Date.now() - taire.current < 400) { e.preventDefault(); e.stopPropagation(); } },
    ...(action.attrs || {}),
  };
  const panneau = (
    <span className={cx('n-v4-glisse-action', tire && 'is-tire')} aria-hidden="true" data-v4-glisse-action="">
      {action.icone ? <span className="n-v4-glisse-ic">{action.icone}</span> : null}<span>{action.libelle}</span>
    </span>
  );
  return { attrs, panneau, tire };
}

// LA VIGNETTE v4 (9 déc., pièce partagée — toutes les listes et vignettes) : un carré sombre (surface 2), rayon et taille FIXES,
// réservés dès la 1re image (aucun saut quand la photo arrive) ; la vraie photo recadrée (cover), chargée paresseusement ; sans
// photo (ou photo cassée) : la silhouette des maquettes, même taille. `taille` en px (50 dans une liste, 0 = remplit son parent).
// (12 déc., lot stock) Chez qui ne vend pas que des sneakers (`vendReel`), un carton neutre — jamais une chaussure pour un sac.
export function SilhouetteV4() {
  if (vendReel() !== 'sneakers') return <svg className="n-v4-silhouette" viewBox="0 0 40 20" aria-hidden="true" data-v4-forme="carton"><path d="M10 7l3-4h14l3 4v12H10z"/></svg>;
  return <svg className="n-v4-silhouette" viewBox="0 0 40 20" aria-hidden="true"><path d="M2 16c6 0 9-9 15-9 3 0 4 3 9 4 5 1 12 1 12 5z"/></svg>;
}
export function VignetteV4({ src = '', alt = '', taille = 50, rayon = null, attrs = null, reduire = false }) {   // (22 déc.) `reduire` : la plus petite taille connue qui suffit
  const [ko, setKo] = React.useState(false);
  React.useEffect(() => { setKo(false); }, [src]);
  const [nette, surCharge] = usePhotoNette(src, taille, { reduire });
  const style = taille ? { width: taille, height: taille, ...(rayon != null ? { borderRadius: rayon } : {}) } : (rayon != null ? { borderRadius: rayon } : undefined);
  // (29 déc., photos-nettes-29dec — Julien, sur SON iPhone : « les photos des articles que j'ai sont toutes floues ») Un iPhone
  // où Vinted refuse le chargement direct (`murNatif`), ou une photo Vinted que le direct a refusée : la vignette n'avait plus
  // que la silhouette (Annonces, Stock). Elle passe alors par la photo de l'app (`PhotoVinted` : le secours de VRM, puis la
  // bonne taille par le même chemin) — mesuré par le banc photos-nettes-partout (« mur »).
  const parApp = src && photosVinted.estPhotoVinted(src) && (ko || photosVinted.murNatif()) ? photoParApp(nette || src) : null;
  if (parApp) {
    return (
      <span className={cx('n-v4-vig', !taille && 'n-v4-vig-plein')} style={style} data-v4-vig="photo" data-v4-vig-secours="" {...(attrs || {})}>{parApp}</span>
    );
  }
  return (
    <span className={cx('n-v4-vig', !taille && 'n-v4-vig-plein')} style={style} data-v4-vig={src && !ko ? 'photo' : 'vide'} {...(attrs || {})}>
      {src && !ko ? <img src={nette || src} alt={alt} loading="lazy" decoding="async" onLoad={surCharge} onError={() => setKo(true)} data-photo-origine={nette && nette !== src ? src : undefined} data-photo-geree=""/> : <SilhouetteV4/>}
    </span>
  );
}

// (9 déc., Aujourd'hui v4) « Par site » : une pastille par site (logo + nombre), chacune se touche (Ventes filtré sur ce site).
export function RangeeSites({ sites = [], libelle = '', onChoisir = null, attrs = null }) {
  return (
    <div className="n-v4-sites" role="group" aria-label={libelle} {...(attrs || {})}>
      {sites.map((s) => <button key={s.cle} type="button" className="n-v4-site" onClick={() => onChoisir && onChoisir(s.cle)} aria-label={s.libelle} data-v4-site={s.cle}>{s.icone}{s.texte}</button>)}
    </div>
  );
}
