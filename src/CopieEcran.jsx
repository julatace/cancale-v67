// ════════════════════════════════════════════════════════════════════════════
//  LA COPIE D'UN ÉCRAN — LE RENDU (20 nov., « affichage instantané »)
//  La règle des données est src/copieEcran.js. Ici : montrer la dernière copie
//  connue À LA PLACE de l'écran vrai, au même endroit, le temps de la relecture.
//    · INERTE (`inert` sur le contenu) : aucun toucher, aucun focus, aucun geste
//      n'en part ; rien ici ne rend une donnée à l'app (lecture seule d'affichage) ;
//    · DATÉE : « Vu à 14:05 » en gris (1er déc. ; avant « Mis à jour il y a 3 min »), avec une petite roue (14 px)
//      tant que la relecture court — posé sur l'en-tête du premier groupe, sinon sur
//      la ligne du grand titre (jamais une ligne de plus : rien ne saute quand
//      l'écran vrai prend la place) ;
//    · une relecture RATÉE garde la copie : « Pas à jour · Réessayer » (le seul
//      bouton, hors du contenu inerte : il relance la lecture, il n'écrit rien).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from './i18n/index.js';
import { ageCopieMin, remettreDefilements, masquerVersionsAutreBuild, heureCopie } from './copieEcran.js';
export { heureCopie };
import './copie-ecran.css';
import { horsLigneMaintenant } from './horsLigneEtat.js';
import { LigneReseau } from './LigneReseau.jsx';

// (1er déc., chargement sans écran vide — Julien : « Vu à hh:mm » discret) L'HEURE de la copie, pas son âge : une copie ne se
// montre que le jour de sa capture (src/copieEcran.js), l'heure suffit. `data-copie-heure` la porte (banc chargement-sans-vide).
export function ageCopieTexte(min) {
  const m = Math.max(0, Math.floor(Number(min) || 0));
  if (m < 1) return tr('natif.copie.instant');
  if (m < 60) return tr('natif.copie.minutes', { n: m });
  return tr('natif.copie.heures', { n: Math.floor(m / 60) });
}

// Où poser la mention : sur une ligne d'en-tête qui EXISTE déjà (le grand titre de la coque, l'en-tête d'un groupe, le
// titre de l'écran), à droite, là où rien n'est dessiné — jamais une ligne de plus (rien ne saute au remplacement),
// jamais sur un bouton ou un texte. `portee` : où chercher le grand titre (la coque copiée), sinon le document.
const LARGEUR_MENTION = 170;
// Ce qui est dessiné AUTOUR de la copie compte aussi (17 déc. : la ligne des pastilles et le rond des comptes d'Annonces, à 390) :
// la copie, plus l'écran qui la porte (`.vrm-main`) quand elle y est posée.
function zoneDessinee(hote, portee) {
  const z = [portee || hote];
  try { const main = hote.closest && hote.closest('.vrm-main'); if (main && !z.includes(main)) z.push(main); } catch (_) {}
  return z;
}
// (1er janv. 2027, WebKit) LA MENTION NE CHANGE PAS DE LIGNE. La même copie se montre deux fois : avant l'app (`CoqueCopie`), puis dans l'app
// (`VueCopie`). Chacune cherchait sa ligne ; les deux cadres n'ont pas les mêmes repères, et « Mise à jour… » sautait (Messages de 12 px, Achats de
// 227 px). La ligne choisie la première fois est gardée pour CETTE copie (écran + heure) ; `placeMention` la reprend si elle est toujours libre.
const noterPlace = (copie, enveloppe, place) => { try { if (place && place.dans !== 'aucune') window.__vrmPlaceMention = { ecran: copie.ecran, t: copie.t, y: enveloppe.getBoundingClientRect().top + place.top, dans: place.dans }; } catch (_) {} };
const placeDeja = (copie) => { try { const p = window.__vrmPlaceMention; return p && p.ecran === copie.ecran && p.t === copie.t ? p : null; } catch (_) { return null; } };
function placeMention(hote, enveloppe, portee = null, deja = null) {
  try {
    const base = enveloppe.getBoundingClientRect();
    const m = enveloppe.querySelector('.vrm-ce-mention');
    const L = m && m.scrollWidth ? Math.min(LARGEUR_MENTION + 40, m.scrollWidth + 8) : LARGEUR_MENTION;
    const H = (typeof window !== 'undefined' ? window.innerHeight : 800) || 800;
    const droite = base.right - 16, gauche = droite - L;
    // Ce qui est DESSINÉ (feuilles de texte, boutons, icônes, pastilles) dans la bande d'une ligne.
    const occupe = (y) => {
      for (const e of zoneDessinee(hote, portee).flatMap((z) => [...z.querySelectorAll('button, svg, img, .n-pastille, .n-plaque, a, input, span, b, small, strong, p, h1, h2, h3, div')])) {
        if (e.closest('.vrm-ce-mention') || e.closest('.vrm-attente-cache')) continue;   // l'écran vrai caché derrière la copie ne dessine rien
        if (e.localName === 'div' || e.localName === 'span' || e.localName === 'p' || e.localName === 'h1' || e.localName === 'h2' || e.localName === 'h3' || e.localName === 'b' || e.localName === 'small' || e.localName === 'strong') {
          // un bloc de TEXTE seulement (pas un conteneur) : son texte propre
          if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
        }
        const r = e.getBoundingClientRect();
        if (!r.width || !r.height || r.bottom < y - 10 || r.top > y + 10) continue;
        // la largeur réelle du texte (un titre en bloc pleine largeur n'occupe que ses lettres)
        let dr = r.right;
        if (e.childNodes.length === 1 && e.firstChild.nodeType === 3) { try { const rg = document.createRange(); rg.selectNodeContents(e); dr = rg.getBoundingClientRect().right; } catch (_) {} }
        if (dr > gauche && r.left < droite && getComputedStyle(e).visibility !== 'hidden') return true;   // (1er janv. 2027) un bloc caché ne dessine rien : la mention montait de 76 px une image (Annonces, ordinateur), puis revenait
      }
      return false;
    };
    if (deja && deja.y > base.top - 120 && !occupe(deja.y)) return { top: Math.round(deja.y - base.top), dans: deja.dans };
    const cands = [];
    const titre = (portee || document).querySelector('.vrm-main h1.n-grand-titre');
    if (titre) { const r = titre.getBoundingClientRect(); if (r.height > 10 && r.bottom <= base.top + 120) cands.push({ r, dans: 'titre' }); }
    for (const t of (hote.querySelector('.vrm-ce-zone') || hote).querySelectorAll('.n-groupe-tete, h1, h2, header')) {
      const r = t.getBoundingClientRect();
      if (r.height < 10 || r.top > H * 0.6) continue;
      cands.push({ r, dans: t.classList.contains('n-groupe-tete') ? 'groupe' : 'titre' });
    }
    cands.sort((a, b) => a.r.top - b.r.top);
    for (const c of cands) { const y = c.r.top + c.r.height / 2; if (!occupe(y)) return { top: Math.round(y - base.top), dans: c.dans }; }
    // Aucune ligne de titre libre (Achats : boutons à droite du titre et des en-têtes) : la première ligne de TEXTE courte
    // du haut de l'écran dont la droite est vide (« 8 avec code · 140 à vérifier »).
    const lignes = [];
    for (const e of (hote.querySelector('.vrm-ce-zone') || hote).querySelectorAll('p, small, span, div')) {
      if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const r = e.getBoundingClientRect();
      if (r.height < 12 || r.height > 30 || r.top < base.top || r.top > H * 0.6) continue;
      lignes.push(r);
    }
    lignes.sort((a, b) => a.top - b.top);
    for (const r of lignes) { const y = r.top + r.height / 2; if (!occupe(y)) return { top: Math.round(y - base.top), dans: 'ligne' }; }
  } catch (_) {}
  return null;
}

// (17 déc., hors-ligne-pareil — « Vu à 17:14 » à moitié caché sous les pastilles d'Annonces, 390) La place se cherche AVANT
// la première image ; la mise en page de la copie peut encore bouger ensuite (feuille de style d'un écran chargée après,
// polices). Une fois posée, la mention est RE-VÉRIFIÉE sur son vrai rectangle : si elle couvre un texte, un bouton, une
// icône ou une pastille de la copie, on cherche une autre ligne libre, sinon elle se pose en bas (`is-bas`), jamais dessus.
function blocDessine(e) {
  const n = e.localName;
  if (n === 'div' || n === 'span' || n === 'p' || n === 'h1' || n === 'h2' || n === 'h3' || n === 'b' || n === 'small' || n === 'strong') {
    return [...e.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim());
  }
  return true;
}
export function mentionChevauche(zone, m) {
  try {
    const a = m.getBoundingClientRect(); if (!a.width || !a.height) return false;
    for (const e of zoneDessinee(zone, null).flatMap((z) => [...z.querySelectorAll('button, svg, img, .n-pastille, .n-plaque, a, input, span, b, small, strong, p, h1, h2, h3, div')])) {
      if (e.closest('.vrm-ce-mention') || e.closest('.vrm-attente-cache') || !blocDessine(e)) continue;
      const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
      if (!(r.left < a.right - 0.5 && r.right > a.left + 0.5 && r.top < a.bottom - 0.5 && r.bottom > a.top + 0.5)) continue;
      if (getComputedStyle(e).visibility === 'hidden') continue;
      let dr = r.right;
      if (e.childNodes.length === 1 && e.firstChild.nodeType === 3) { try { const rg = document.createRange(); rg.selectNodeContents(e); dr = rg.getBoundingClientRect().right; } catch (_) {} }
      if (r.left < a.right - 0.5 && dr > a.left + 0.5 && r.top < a.bottom - 0.5 && r.bottom > a.top + 0.5) return true;
    }
  } catch (_) {}
  return false;
}
function useMentionLibre(hote, conteneur, place, setPlace, portee) {
  const essais = React.useRef(0);
  React.useLayoutEffect(() => {
    const h = hote.current; const c = conteneur(); if (!h || !c || !place || place.dans === 'aucune') return undefined;
    let fini = false;
    const verifier = () => {
      if (fini) return; const m = c.querySelector(':scope > .vrm-ce-mention');
      if (!m) return;
      if (!mentionChevauche(h, m)) return;
      essais.current++;
      const p = essais.current < 3 ? placeMention(h, c, portee ? h : null) : null;
      fini = true; setPlace(p && (p.top !== place.top || p.dans !== place.dans) ? p : { dans: 'aucune' });
    };
    verifier();   // avant la première image (effet de mise en page) : jamais dessinée par-dessus, même une image
    const raf = requestAnimationFrame(verifier);
    const t = setTimeout(verifier, 400);
    let ro = null; try { ro = new ResizeObserver(() => verifier()); ro.observe(h); } catch (_) {}
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(verifier, () => {}); } catch (_) {}
    return () => { fini = true; cancelAnimationFrame(raf); clearTimeout(t); if (ro) ro.disconnect(); };
  }, [place && place.dans, place && place.top]);
}

function Mention({ place, pasAJour, age, t = 0, onReessayer, rappel = false }) {
  const heure = heureCopie(t);
  // (24 déc., aujourdhui-finitions — capture de Julien à 14:32 : « Vu à 14:32 » et la roue) Une copie de la MINUTE MÊME n'a pas
  // d'heure à dire (« vu à » l'heure qu'affiche le téléphone) : la roue et « Mise à jour… » seulement. L'heure reste portée par
  // `data-copie-heure` (banc chargement-sans-vide C5) et revient dès que la minute a tourné.
  const maMinute = !!heure && heure === heureCopie(Date.now());
  return (
    <div className={'vrm-ce-mention' + (place ? ' is-pose' : '') + (place && place.dans === 'aucune' ? ' is-bas' : '')} data-copie-mention={place ? place.dans : ''} style={place && place.dans !== 'aucune' ? { top: place.top } : undefined}>
      {pasAJour ? <>
        <span>{tr('natif.copie.pasAJour')}</span>
        <span aria-hidden="true">·</span>
        <button type="button" className="vrm-ce-reessayer" data-copie-reessayer="" onClick={() => { if (onReessayer) onReessayer(); }}>{tr('natif.copie.reessayer')}</button>
      </> : <>
        <span className="vrm-ce-roue" aria-hidden="true"/>
        <span data-copie-rappel={rappel ? '' : undefined} data-copie-heure={!rappel && heure ? heure : undefined} data-copie-minute={!rappel && maMinute ? '' : undefined}>{rappel ? tr('natif.copie.relecture') : maMinute ? tr('natif.copie.miseAJour') : heure ? tr('natif.copie.vuA', { heure }) : tr('natif.copie.misAJour', { age: ageCopieTexte(age) })}</span>
      </>}
    </div>
  );
}

// LA COQUE COPIÉE (barre du haut, grand titre, l'écran, barre d'onglets), peinte AVANT l'app dans l'écran de démarrage
// (src/OuvertureInstantanee.jsx). Inerte, datée : la même mention que dans l'app.
// (31 déc., v19) Hors ligne, l'état d'une lecture (« Favoris en cours de lecture ») se tait dans l'écran vrai (src/EtatLecture.jsx) : il sort
// aussi de la copie, sinon l'écran vrai remontait de sa place.
const taireLectures = (h) => { try { for (const e of h.querySelectorAll('[data-etat-lecture]')) e.remove(); } catch (_) {} };
// (1er janv., banc attente-fixe — Ventes « copie ») LA PUCE DES SITES que l'écran vrai n'aura pas : posée d'avance au tout premier lancement (les comptes
// n'étaient pas lus), elle était dans la copie ; à l'ouverture suivante (un seul compte, un seul site) ni la forme d'avant l'app ni l'écran vrai ne
// l'ont, et toute la ligne des statuts glissait de 80 px à l'aller puis au retour. La même règle que src/natif/FiltrePlateformes.jsx (`fusion`).
const tairePuceSeule = (h) => { try { if (window.__vrmPuceSites !== false) return;
  for (const e of h.querySelectorAll('.n-fsc-fusion')) { const sites = String(e.getAttribute('data-fsc-options') || '').split('|').length - 1;
    if (sites <= 1 && !e.getAttribute('data-fsc-sites') && !e.getAttribute('data-fsc-comptes')) e.remove(); } } catch (_) {} };
// (1er janv., banc attente-fixe) La case du nombre d'une puce a dans la copie la largeur d'AVANT la lecture (3 chiffres) ; la forme d'avant l'app et
// l'écran vrai la tiennent d'après le souvenir (`vrm_stc_chiffres`, src/natif/StatutsChoix.jsx) : la ligne glissait de 9 à 18 px, aller puis retour.
const recalerPuces = (h) => { try { const C = JSON.parse(localStorage.getItem('vrm_stc_chiffres') || 'null'); if (!C) return;
  for (const g of h.querySelectorAll('.stc-b [role="radiogroup"]')) { const v = C[g.getAttribute('aria-label')]; if (!v) continue;
    for (const b of g.querySelectorAll('[data-stc-cle]')) { const n = b.querySelector('.stc-puce-n'), l = v[b.getAttribute('data-stc-cle')]; if (n && Number.isFinite(l)) n.style.minWidth = l + 'ch'; } } } catch (_) {} };
export function CoqueCopie({ copie, maintenant = null }) {
  const hote = React.useRef(null), enveloppe = React.useRef(null);
  const [place, setPlace] = React.useState(null);
  React.useLayoutEffect(() => {
    const h = hote.current; if (!h) return;
    try { h.inert = true; } catch (_) {}
    h.setAttribute('inert', '');
    const z = h.querySelector('.vrm-ce-zone'); if (z) z.setAttribute('data-copie-contenu', '');
    tairePuceSeule(h); recalerPuces(h);
    remettreDefilements(h);
    if (horsLigneMaintenant()) taireLectures(h);
    masquerVersionsAutreBuild(h, copie);   // (30 nov., copie fraîche) une version écrite par un autre build ne se montre pas
    // (30 nov., apparition fluide) La place de la mention se cherche AVANT la première image : la copie et sa date paraissent
    // ENSEMBLE (avant : la date surgissait après coup, en fondu, sur l'en-tête — vidéo de Julien, Ventes et Argent).
    if (enveloppe.current) setPlace(placeMention(h, enveloppe.current, h) || { dans: 'aucune' });
    return undefined;
  }, [copie && copie.coque && copie.coque.html]);
  useMentionLibre(hote, () => enveloppe.current, place, setPlace, true);
  React.useLayoutEffect(() => { if (copie && enveloppe.current) noterPlace(copie, enveloppe.current, place); }, [copie, place]);
  if (!copie || !copie.coque || !copie.coque.html) return null;
  const age = ageCopieMin(copie, maintenant || Date.now());
  const hl = horsLigneMaintenant();   // (31 déc., v19) hors ligne, la copie se tait : la ligne du réseau, déjà à SA place (src/horsLigneRegle.js §4)
  return (
    <div ref={enveloppe} className="vrm-ji vrm-ce vrm-ce-coque" data-copie-ecran={copie.ecran} data-copie-t={String(copie.t)} data-copie-age={String(age)} data-copie-etat="mise-a-jour" aria-busy="true" style={{ position: 'absolute', inset: 0 }}>
      <span className="vrm-sr-seul" role="status">{tr('natif.copie.nom')}</span>
      <div ref={hote} className="vrm-ce-contenu" dangerouslySetInnerHTML={{ __html: copie.coque.html }}/>
      {hl ? <LigneReseau dansLaCopie uid={copie.owner} action={{ libelle: tr('popups.panne.recharger'), onClick: () => { try { window.location.reload(); } catch (_) {} } }}/> : <Mention place={place} pasAJour={false} age={age} t={copie.t}/>}
    </div>
  );
}

// LA COPIE DANS L'APP, à la place exacte de l'écran vrai : le conteneur de la copie EST le conteneur de l'écran prêt
// (`vrm-attente-pret`, enfant direct de l'attente) — la même arborescence, donc les mêmes règles de style (une règle
// « .vrm-attente-pret > section » s'applique pareil) : rien ne bouge quand l'écran vrai prend la place.
// src/AttenteEcran.jsx la pose SANS cadre (`sansCadre`). La mention est sa voisine, hors du contenu inerte.
// (17 déc., hors-ligne-pareil — revue : « Vu à 17:14 » à moitié sous les pastilles d'Annonces, 390) `horsLigne` : le badge
// « Hors ligne » est le SEUL signe (Julien : « simplement marqué qu'on est en mode hors ligne … et c'est tout ») — la mention
// ne se dessine pas ; l'heure de la dernière capture est dans le « pourquoi » du badge (son nom, au survol et au lecteur).
export function VueCopie({ copie, etat = 'maj', onReessayer = null, maintenant = null, horsLigne = false }) {
  const hote = React.useRef(null);
  const [now, setNow] = React.useState(() => maintenant || Date.now());
  React.useEffect(() => { if (maintenant) return undefined; const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, [maintenant]);
  const [place, setPlace] = React.useState(null);
  // (30 nov., copie fraîche) Un toucher sur la copie (inerte : aucun geste n'en part) dit POURQUOI rien ne se passe — la
  // mention devient « Relecture en cours, un instant » 2,5 s — au lieu d'un écran qui ne répond pas.
  const [rappel, setRappel] = React.useState(false);
  React.useEffect(() => {
    const h = hote.current; const parent = h && h.parentElement; if (!parent) return undefined;
    let t = 0;
    const f = (e) => {
      try { const r = h.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return; } catch (_) { return; }
      setRappel(true); clearTimeout(t); t = setTimeout(() => setRappel(false), 2500);
    };
    parent.addEventListener('click', f);
    return () => { clearTimeout(t); parent.removeEventListener('click', f); };
  }, []);
  // Inerte : ni focus ni clic (React 18 ne connaît pas l'attribut).
  React.useLayoutEffect(() => {
    const h = hote.current; if (!h) return;
    try { h.inert = true; } catch (_) {}
    h.setAttribute('inert', '');
    tairePuceSeule(h); recalerPuces(h);
    remettreDefilements(h);
    if (horsLigne) taireLectures(h);
    masquerVersionsAutreBuild(h, copie);
    // (27 déc., vitesse) La photo de la carte des retraits reste à portée quand la copie s'efface (src/natif/CartePoints.jsx `vueGardee`).
    try { const i = h.querySelector('img[data-cp-vue]'); if (i) window.__vrmCartePhoto = i.cloneNode(false); } catch (_) { /* le dessin de secours */ }
    const parent = h.parentElement;
    if (parent && getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
    if (parent) setPlace(placeMention(h, parent, null, placeDeja(copie)) || { dans: 'aucune' });
    return undefined;
  }, [copie && copie.html]);
  useMentionLibre(hote, () => hote.current && hote.current.parentElement, place, setPlace, false);
  if (!copie || !copie.html) return null;
  const age = ageCopieMin(copie, maintenant || now);
  const pasAJour = etat === 'pas-a-jour';
  // Le HTML est la projection NETTOYÉE (liste blanche, src/copieEcran.js `nettoyer`) que l'écran vrai a rendue.
  return (
    <>
      <span className="vrm-sr-seul" role="status">{tr('natif.copie.nom')}</span>
      <div ref={hote} className="vrm-attente-pret vrm-attente-sans-fondu vrm-ce vrm-ce-contenu" data-copie-contenu="" data-copie-ecran={copie.ecran} data-copie-t={String(copie.t)}
        data-copie-age={String(age)} data-copie-etat={pasAJour ? 'pas-a-jour' : 'mise-a-jour'} aria-busy={pasAJour ? undefined : 'true'}
        dangerouslySetInnerHTML={{ __html: copie.html }}/>
      {horsLigne && !pasAJour ? null : <Mention place={place} pasAJour={pasAJour} age={age} t={copie.t} onReessayer={onReessayer} rappel={rappel}/>}
    </>
  );
}
VueCopie.sansCadre = true;
export default VueCopie;
