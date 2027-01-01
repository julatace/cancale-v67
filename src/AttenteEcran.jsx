// ════════════════════════════════════════════════════════════════════════════
//  L'ATTENTE D'UN ÉCRAN (6 nov., Julien : « les données apparaissent de partout,
//  je veux qu'il y ait de vrais écrans de chargement »).
//
//  Un écran nomme ses données ESSENTIELLES (`attendus`). Tant que l'une d'elles
//  est `undefined` (lecture en cours), l'écran est MONTÉ — ses lectures partent —
//  mais invisible et sans hauteur, et son squelette (src/Squelette.jsx) tient la
//  place. Quand elles sont là, il apparaît d'UN bloc (fondu de 180 ms) ; ce qui
//  arrive ensuite arrive dans un écran déjà posé.
//    · Une donnée essentielle se signale de deux façons : la coque la passe dans
//      `donnees` (ce qu'elle lit elle-même : comptes, nuage, sites), ou l'écran
//      l'annonce de l'intérieur (`useEssentiel(nom, valeur)`).
//    · « Là » veut dire `!== undefined` : `null` (pas su — la lecture a ÉCHOUÉ)
//      est une réponse, l'écran s'ouvre et dit sa panne à sa place (EtatPanne),
//      une fois. Jamais un écran qui saute de la panne au contenu : une fois
//      ouvert, il le reste (rien ne le referme tant qu'on y est).
//    · Plafond : ~2,5 s après le montage, l'écran s'ouvre avec ce qui est sûr ;
//      ses emplacements encore vides gardent leur « chargement » (jamais un « pas
//      lu » qui deviendra une valeur, §5 « pas su ne vaut pas oui »).
//    · Revenir sur un écran déjà vu (ouvert avec ses données dans cette page) :
//      aucun squelette, l'écran revient avec ce qu'il a en mémoire (cache des
//      lectures, src/memoireEcrans.js) et se complète en place.
//  Tant qu'un écran attend, son squelette porte `data-demarrage-attente` : à
//  l'ouverture de l'app, l'écran de démarrage (src/demarrage.js) reste devant.
//  (9 nov., Julien : « Ma journée affichée tout de suite ») Un écran qui a un
//  INSTANTANÉ (`instantane` : les derniers chiffres rendus sur CET appareil, pour
//  CE compte — src/journeeInstantanee.js) le montre À LA PLACE du squelette, sans
//  `data-demarrage-attente` (l'écran de démarrage s'en va), et n'ouvre l'écran vrai
//  que quand ses données sont TOUTES là (`tout`), ou au plafond long
//  (`plafondInstantaneMs`). L'instantané est inerte : aucun geste n'en part.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { Squelette } from './Squelette.jsx';
// Les parties fixes d'un écran, montrées et touchables pendant son attente (la règle est dans src/styles-attente.css).
const SEL_TOT = '.n-fsc-colle, [data-attente-tot]';
import { rafraichirDrapeaux } from './drapeauxRacine.js';
import { MUTATION_COPIE } from './copieEcran.js';
import { noterEcranPret } from './lecturesEcran.js';
import { useHorsLigneEtat } from './horsLigneEtat.js';
import { quandCalme, PLAFOND_CALME_MS, lecturesEnVol } from './horsLigneRegle.js';
import { useBaseKO } from './baseJoignable.js';   // (17 déc., etats-erreur) base injoignable : on n'attend plus ce qui ne viendra pas

export const PLAFOND_ATTENTE_MS = 2500;
// Avec un instantané à montrer, l'écran vrai attend ses données jusqu'à ce plafond.
export const PLAFOND_INSTANTANE_MS = 20000;
// (17 déc., hors-ligne-pareil) HORS LIGNE, rien ne viendra de plus : la coque passe `plafondInstantaneMs = PLAFOND_ATTENTE_MS`,
// l'écran vrai s'ouvre au plafond court avec la copie de l'appareil (lignes gardées, `memoireLectures`) — jamais 20 s de
// squelette ou d'instantané figé. Le changement en cours d'attente relance le plafond (dépendance de l'effet).
// (21 nov., fluidité) Données là, l'écran vrai attend encore que son PREMIER ÉCRAN soit rempli (aucun squelette natif
// dedans) — au plus ce temps-là, une copie montrée (elle tient la place, rien ne presse), ou un squelette.
export const PLAFOND_PEINT_COPIE_MS = 6000;
export const PLAFOND_PEINT_MS = 1200;
// (30 nov., apparition fluide) Sans copie, un écran EN LECTURE (`useLectureEcran`) garde son attente au plus ce temps de plus :
// Ma journée à la première ouverture du jour s'ouvrait au plafond avec ses tuiles « Pas encore lu », puis se remplissait
// bloc par bloc (7 apparitions en 2,5 s au banc apparition-fluide) ; elle arrive maintenant d'un bloc, complète.
// (30 nov., copie fraîche — régression mesurée par bissection au merge #1529 : écran utile à FROID 6,96 → 10,07 s, au chaud
// +1,1 s) 2 500 ms de plus retenaient l'écran vrai à chaque ouverture où une lecture de tête traînait. Ramené à 600 ms : la
// lecture qui arrive vraiment tout de suite est attendue (l'écran arrive d'un bloc), une lecture lente ne retient plus rien.
export const PLAFOND_TOUCHEE_MS = 4000;   // il a touché la copie : au bout de 4 s l'écran vrai la remplace, même incomplet
export const PLAFOND_LECTURE_MS = 600;
// Derrière une copie, les photos du premier écran retiennent l'écran vrai au plus ce temps (une photo lente, coupée ou en échec
// ne le retient jamais jusqu'au plafond de 6 s).
// (1er janv. 2027) 150 ms, 900 avant : la structure, les textes et les boutons suffisent — la copie, inerte, restait devant un écran vrai déjà prêt (Annonces).
// Une photo déjà sur l'appareil est là dans ce temps ; les autres gardent leur place et se posent ensuite, sans rien déplacer.
export const PLAFOND_PHOTOS_MS = 150;
// Pendant ce temps, l'écran de démarrage s'efface : c'est le SQUELETTE de l'écran (sa forme) qui tient la place, pas le logo
// (ses données sont là, seule sa première vue se complète) — l'ouverture ne s'allonge pas derrière le logo.
// (29 nov., vitesse-4) Ce que la coque lit elle-même et que l'écran vrai, derrière sa copie, attend avant d'être MONTÉ.
export const COQUE_AVANT_MONTAGE = ['comptes', 'nuage'];
export const PLAFOND_MONTAGE_MS = 8000;
// Les briques d'attente (src/natif/Attente.jsx `.n-os`, src/Squelette.jsx `.vrm-sq-barre`) : les mêmes que celles qui
// empêchent une copie d'être prise (src/copieEcran.js `capturerCopie`).
export const SELECTEUR_BRIQUES = '.n-os, .vrm-sq-barre';
// Une brique d'attente dans la première hauteur de fenêtre de l'écran vrai (encore caché, posé à sa place : `.vrm-attente-cache`
// le met en haut de l'attente, à la même largeur — ses mesures sont celles qu'il aura).
export function attenteDansPremierEcran(el) {
  try {
    const H = (typeof window !== 'undefined' && window.innerHeight) || 800;
    for (const b of el.querySelectorAll(SELECTEUR_BRIQUES)) {
      const r = b.getBoundingClientRect();
      if (r.height > 0 && r.width > 0 && r.top < H && r.bottom > 0) return true;
    }
  } catch (_) {}
  return false;
}
// (30 nov., apparition fluide — vidéos de Julien : sur Annonces, la copie montrait les photos, l'écran vrai prenait sa place
// avec des cases VIDES, puis les photos resurgissaient) Derrière une COPIE, les photos du premier écran de l'écran vrai sont
// demandées tout de suite (une image « paresseuse » dans l'hôte caché n'est jamais demandée) et l'écran vrai attend qu'elles
// soient là pour prendre la place — borné comme le reste par `PLAFOND_PEINT_COPIE_MS`. Une photo en erreur ne retient rien.
export function photosEnRoute(el) {
  try {
    const H = (typeof window !== 'undefined' && window.innerHeight) || 800;
    let n = 0;
    for (const im of el.getElementsByTagName('img')) {
      if (n > 40) break;
      const r = im.getBoundingClientRect();
      if (!(r.width > 0 && r.height > 0 && r.top < H && r.bottom > 0)) continue;
      n++;
      if (im.getAttribute('loading') === 'lazy') im.setAttribute('loading', 'eager');
      if (im.getAttribute('src') && !im.complete) return true;
      // déjà là : montrée avec l'écran, sans fondu à part (src/fonduPhotos.js)
      if (im.naturalWidth > 0 && !im.hasAttribute('data-vu')) { im.setAttribute('data-vu', ''); im.setAttribute('data-vu-deja', ''); }
    }
  } catch (_) {}
  return false;
}
// (31 déc., v19) Un compteur d'onglet encore SANS nombre (« À retirer » puis « À retirer 3 ») : l'écran n'est pas posé.
export const compteurVide = (el) => { try { return [...el.querySelectorAll('.n-v3-compteur-n, .stc-puce-n')].some((b) => !b.textContent.trim() && b.getClientRects().length > 0); } catch (_) { return false; } };
// (29 nov., vitesse-4) Un hôte VIDE (l'écran vrai pas encore rendu : monté à l'instant, ou son morceau de code encore en
// route) n'est pas « peint » : rien n'y attend, mais rien n'y est encore. Sa hauteur de contenu le dit (l'hôte caché a une
// hauteur nulle, `scrollHeight` mesure ce qu'il porte).
export function hoteRempli(el) {
  try { return el.scrollHeight > 0; } catch (_) { return true; }
}
// (10 déc., chargement stable) Au plafond, l'écran vrai n'est montré que s'il a QUELQUE CHOSE à montrer : Ma journée s'ouvrait
// au plafond sur un hôte qui n'avait encore que son cadre (padding, `input` cachés : son morceau pas arrivé) — 0,3 à 1,7 s
// d'écran vide entre la copie et l'écran vrai (banc chargement-stable S4). Un texte, une image, un dessin, un os suffisent.
// (27 déc., banc attente-fixe V) Un dessin compte s'il a une boîte : une icône rangée dans un bloc fermé faisait « montrable » un hôte sans rien
// à voir — Ma journée rouverte sans copie restait vide (la tête, puis du noir) jusqu'à l'arrivée de son morceau, 2,6 à 6,8 s mesurées.
export function hoteMontrable(el) {
  try {
    if (!el || !hoteRempli(el)) return false;
    const w = document.createTreeWalker(el, 4);   // un texte qui a une boîte (ni feuille de styles, ni mot pour les lecteurs d'écran seuls)
    for (let t = w.nextNode(); t; t = w.nextNode()) if (t.nodeValue.trim() && t.parentElement && !/^(STYLE|SCRIPT|TEMPLATE)$/.test(t.parentElement.tagName)) { const r = t.parentElement.getBoundingClientRect(); if (r.width > 3 && r.height > 3) return true; }
    // Le repli d'un morceau de code encore en route (src/Chargement.jsx, trois rangées passe-partout) n'est pas l'écran : la forme de l'écran, déjà
    // montrée, est la bonne — elle reste (Argent, Achats, Ma journée : la forme, puis trois rangées d'un autre dessin, puis l'écran).
    for (const d of el.querySelectorAll('img, svg, canvas, video, .n-os, [data-squelette]')) { if (d.closest('.vrm-skeleton')) continue; const r = d.getBoundingClientRect(); if (r.width > 3 && r.height > 3) return true; }
    return false;
  } catch (_) { return true; }
}
// Borne : au-delà, l'écran est montré même sans rien (un écran qui n'a vraiment rien à dire ne garde pas la copie).
// (27 déc.) 12 s : passé 4 s, un téléphone lent voyait un écran noir à la place de ses os ; dès qu'il y a quelque chose, l'écran s'ouvre.
const PLAFOND_HOTE_VIDE_MS = 12000;
// (27 déc., audit F2) Base injoignable : rien n'arrivera, la coque dit la panne — ce qui attend s'efface après ce temps, jamais 12 s de blocs gris.
const PLAFOND_HOTE_VIDE_PANNE_MS = 1500;
// (27 déc., vitesse — film d'Achats sur les vraies données, téléphone lent) La copie (codes, colis) était remplacée au plafond par des BLOCS GRIS, le vrai
// contenu venant bien après : une liste lisible s'effaçait pour rien. Derrière une copie, au plafond, l'écran vrai qui n'a encore que des os dans son
// premier écran attend encore ; la copie dit « Mise à jour… ». Borné : au-delà, il s'ouvre comme avant.
export const PLAFOND_OS_COPIE_MS = 30000;
export const TOUCHER_COPIE_MS = 3000;
const Ctx = React.createContext(null);
// (6 nov., v36-raccords) L'écran est-il MONTRÉ ? Faux tant qu'il attend (monté, caché) :
// un conseil (src/Conseils.jsx) ne se décide pas sur un écran que personne ne voit encore.
// Hors d'une attente : vrai.
const VisibleCtx = React.createContext(true);
export function useEcranMontre() { return React.useContext(VisibleCtx); }

// L'écran dit qu'une donnée essentielle est là (`valeur !== undefined`).
// Hors d'une attente (écran sans attente, feuille), ne fait rien.
// `nom` vide : ce composant ne lit pas cette donnée ici (il ne la retient pas).
// Deux composants peuvent porter la même donnée (Colis monte deux lecteurs) :
// elle n'est « là » que quand TOUS ceux qui l'ont annoncée la disent là.
export function useEssentiel(nom, valeur) {
  const ctx = React.useContext(Ctx);
  const id = React.useId();
  const la = valeur !== undefined;
  React.useLayoutEffect(() => { if (ctx && nom) ctx.signaler(id, nom, la); }, [ctx, id, nom, la]);
  React.useLayoutEffect(() => () => { if (ctx && nom) ctx.oublier(id, nom); }, [ctx, id, nom]);
}
// (29 nov., vitesse-4) L'écran dit qu'il est EN LECTURE (rien encore à montrer à la place de ce qu'il aura : Ma journée
// avant ses premières listes). Derrière une copie seulement, l'écran vrai n'est pas « peint » tant qu'il l'est : la copie
// reste au lieu d'un écran qui se remplit (borné par `PLAFOND_PEINT_COPIE_MS`). Sans copie : sans effet.
export function useLectureEcran(enCours) {
  const ctx = React.useContext(Ctx);
  const id = React.useId();
  const v = !!enCours;
  React.useLayoutEffect(() => { if (ctx) ctx.signalerLecture(id, v); }, [ctx, id, v]);
  React.useLayoutEffect(() => () => { if (ctx) ctx.signalerLecture(id, false); }, [ctx, id]);
}
// (1er janv. 2027) UN BLOC MONTÉ MAIS CACHÉ (`CacheSiV2`, src/App.jsx) : ce qu'il annonce « en lecture » ne retient pas l'écran — personne ne le
// voit. Ventes avait ses 30 lignes prêtes et restait gris jusqu'à l'arrivée du code d'un ancien bloc invisible. Ses données ESSENTIELLES, elles,
// s'annoncent toujours : ce bloc peut être celui qui les lit.
const RIEN = () => {};
export function LectureMuette({ children }) {
  const ctx = React.useContext(Ctx);
  const muet = React.useMemo(() => (ctx ? { ...ctx, signalerLecture: RIEN } : ctx), [ctx]);
  return <Ctx.Provider value={muet}>{children}</Ctx.Provider>;
}
// Le plafond est passé et l'écran s'est ouvert sans toutes ses données.
export function useAttentePlafond() {
  const ctx = React.useContext(Ctx);
  return !!(ctx && ctx.plafond);
}
// (9 nov.) Toutes les données essentielles de l'écran sont là (pas seulement le plafond) :
// c'est le seul moment où un instantané peut être pris. Hors d'une attente : faux.
export function useAttenteComplete() {
  const ctx = React.useContext(Ctx);
  return !!(ctx && ctx.tout);
}

// Les écrans déjà OUVERTS avec leurs données dans cette page (par vendeur) : y revenir
// ne remonte pas le squelette — l'écran revient avec ce qu'il a en mémoire et se
// complète en place (les lectures en cache se reposent dans les millisecondes qui suivent).
const VUS = new Set();

// (19 nov.) Avant que l'écran se MESURE (ses effets de mise en page passent après celui-ci, placé devant lui) : les
// drapeaux de racine (src/drapeauxRacine.js) sont à jour — les règles « cet écran porte tel bloc » s'appliquent déjà.
function DrapeauxAvantMesure() { React.useLayoutEffect(() => { rafraichirDrapeaux(); }); return null; }

export function AttenteEcran({ ecran, attendus = [], donnees = null, ordi = false, plafondMs = PLAFOND_ATTENTE_MS, memoire = '', instantane = null, plafondInstantaneMs = PLAFOND_INSTANTANE_MS, garderInstantane = false, children }) {
  const recus = React.useRef({});
  const [, rafraichir] = React.useState(0);
  const [plafond, setPlafond] = React.useState(false);
  const [plafondLong, setPlafondLong] = React.useState(false);
  const cleVu = memoire || ecran;
  const [ouvert, setOuvert] = React.useState(() => VUS.has(cleVu));
  const aAttendu = React.useRef(false);
  const signaler = React.useCallback((id, nom, la) => {
    const m = recus.current[nom] || (recus.current[nom] = new Map());
    if (m.get(id) === la) return;
    m.set(id, la);
    rafraichir((t) => t + 1);
  }, []);
  const oublier = React.useCallback((id, nom) => {
    const m = recus.current[nom];
    if (m && m.delete(id)) rafraichir((t) => t + 1);
  }, []);
  const lectures = React.useRef(new Map());
  const [enLecture, setEnLecture] = React.useState(false);
  const signalerLecture = React.useCallback((id, v) => {
    const m = lectures.current;
    if (v) m.set(id, true); else m.delete(id);
    setEnLecture(m.size > 0);
  }, []);
  // Après la première passe (les composants montés se sont annoncés), une donnée qu'AUCUN
  // composant monté n'annonce n'est pas attendue (l'écran n'en a pas sur ce filtre).
  // (20 nov., affichage instantané) Avec une copie à montrer et un écran jamais ouvert dans la page : la copie est
  // PEINTE d'abord ; l'écran vrai (son premier rendu coûte jusqu'à plusieurs secondes au téléphone) n'est monté qu'à
  // l'image suivante — le toucher d'un onglet montre tout de suite quelque chose de vrai, jamais l'ancien écran figé.
  const [enfants, setEnfants] = React.useState(() => !(instantane && !VUS.has(cleVu)));
  // (29 nov., vitesse-4) Derrière sa copie, à l'OUVERTURE de l'app : l'écran vrai n'est monté qu'une fois les comptes et le
  // nuage lus par la coque (`COQUE_AVANT_MONTAGE`), au plus `PLAFOND_MONTAGE_MS`. Mesuré (banc iphone-rapide, 1512, chaud,
  // ×4) : monté à 3,6 s, il se rendait ~10 fois pendant que la liste des comptes attendait son tour sur le fil (lue par la
  // base à 2,5 s, reçue par la page à 6,2 s) ; ses lectures par compte, elles, attendaient de toute façon les comptes.
  // Rien ne change de ce qui est montré (la copie tient la place, inerte) ni de ce qui est attendu (`tout` ne regarde que
  // les données). Hors ouverture (comptes et nuage déjà là, ou écran sans copie) : inchangé.
  const coquePrete = !donnees || COQUE_AVANT_MONTAGE.every((n) => !attendus.includes(n) || !Object.prototype.hasOwnProperty.call(donnees, n) || donnees[n] !== undefined);
  React.useEffect(() => {
    if (enfants || coquePrete) return undefined;
    const t = setTimeout(() => setEnfants(true), PLAFOND_MONTAGE_MS);
    return () => clearTimeout(t);
  }, [enfants, coquePrete]);
  React.useEffect(() => {
    if (enfants || !coquePrete) return undefined;
    let a = 0, b = 0;
    try { a = requestAnimationFrame(() => { b = setTimeout(() => setEnfants(true), 0); }); } catch (_) {}
    const filet = setTimeout(() => setEnfants(true), 250);   // onglet caché : pas d'image, on n'attend pas
    return () => { try { cancelAnimationFrame(a); } catch (_) {} clearTimeout(b); clearTimeout(filet); };
  }, [enfants, coquePrete]);
  const [monte, setMonte] = React.useState(false);
  const [peint, setPeint] = React.useState(false);
  const hoteVrai = React.useRef(null);
  // Les composants de l'écran s'annoncent dans leurs effets de mise en page, AVANT celui-ci : après lui, ce qui n'est
  // pas annoncé n'est pas attendu.
  React.useLayoutEffect(() => { if (enfants) setMonte(true); }, [enfants]);
  const lu = (n) => { const m = recus.current[n]; return m && m.size > 0 ? [...m.values()].every(Boolean) : monte; };
  const la = (n) => (donnees && Object.prototype.hasOwnProperty.call(donnees, n) ? donnees[n] !== undefined : lu(n));
  const tout = attendus.every(la);
  // (20 nov., affichage instantané) Une lecture RATÉE (base injoignable, hors ligne) avec une copie à montrer : la copie
  // RESTE (« Pas à jour · Réessayer », src/CopieEcran.jsx) au lieu d'un écran vide qui dirait sa panne.
  const garde = !!instantane && !!garderInstantane && !ouvert && MUTATION_COPIE !== 'panne';
  const [hotePlein, setHotePlein] = React.useState(false);
  // (17 déc., etats-erreur — audit F2) Base injoignable : rien n'arrivera (« nuage », « sites »… ne seront jamais lus).
  // L'écran vrai se montre tout de suite et dit « — » avec sa raison, sous le bloc de panne ; plus de squelette (« ça arrive »).
  const baseKO = useBaseKO();
  // (27 déc., Julien : « j'appuie sur des boutons, il se passe rien ») Il TOUCHE la copie (inerte) : UNE règle, tenue par src/toucherCopie.js
  // (le bouton touché s'enfonce, et il est refait sur l'écran vrai) qui annonce `vrm:copie-touchee`. Ici, la copie cède la place :
  //   · touchee = 1 : dès que les données de l'écran vrai sont lues, sans attendre les photos ni les dernières briques ;
  //   · touchee = 2 : dès que l'écran vrai a quelque chose à montrer, même ses lectures pas finies (ce qui manque garde son
  //     « chargement » à sa place) — tout de suite si la copie était là depuis `TOUCHER_COPIE_MS` (base lente, il veut agir),
  //     sinon `PLAFOND_TOUCHEE_MS` après le toucher.
  // (28 déc., lot v18-iphone) Remplace l'écouteur de clic posé sur la zone, qui ne valait qu'après 3 s : un toucher plus tôt n'ouvrait rien.
  const [touchee, setTouchee] = React.useState(0);
  React.useEffect(() => { if (ouvert || !instantane) return undefined; let t = 0; const t0 = Date.now();
    const f = (e) => {
      if (e && e.detail && e.detail.ecran && instantane.props && instantane.props.copie && e.detail.ecran !== instantane.props.copie.ecran) return;
      const vieille = Date.now() - t0 >= TOUCHER_COPIE_MS;
      setTouchee((v) => Math.max(v, vieille ? 2 : 1));
      if (!vieille && !t) t = setTimeout(() => setTouchee(2), PLAFOND_TOUCHEE_MS);
    };
    window.addEventListener('vrm:copie-touchee', f); return () => { window.removeEventListener('vrm:copie-touchee', f); clearTimeout(t); }; }, [ouvert, !!instantane]);   // eslint-disable-line react-hooks/exhaustive-deps
  // ⚠️ (31 déc., v19 — src/horsLigneRegle.js §3) HORS LIGNE : ce qui est peint (la copie, sinon la forme) reste jusqu'à ce que l'écran vrai
  // soit POSÉ (ses lectures servies par l'appareil, plus rien qui change dedans). Avant : ouvert au bout de 2,5 s quoi qu'il en soit —
  // pastilles vides puis pleines, tuiles qui se décalent (« il bouge dans tous les sens »). Un toucher sur la copie l'ouvre toujours.
  const horsLigne = useHorsLigneEtat();
  const [calme, setCalme] = React.useState(false);
  React.useEffect(() => {
    if (!horsLigne || ouvert || calme || !enfants) return undefined;
    const el = hoteVrai.current; if (!el) { setCalme(true); return undefined; }
    return quandCalme(el, () => setCalme(true), { plafondMs: PLAFOND_CALME_MS, pret: (x) => hoteMontrable(x) && !attenteDansPremierEcran(x) && !compteurVide(x) });
  }, [horsLigne, ouvert, calme, enfants]);
  // (1er janv. 2027) Base en panne, aucune copie à garder, et plus AUCUNE lecture en vol (celles que l'appareil garde sont servies) : rien
  // n'arrivera. Un écran vide, ou dont une brique attend une donnée, n'est jamais « calme » : il restait en blocs gris 8 s
  // (`PLAFOND_CALME_MS`) sous le bloc qui dit la panne. La règle du 27 déc. (`PLAFOND_HOTE_VIDE_PANNE_MS`) vaut ici aussi.
  React.useEffect(() => {
    if (!horsLigne || !baseKO || instantane || ouvert || calme || !enfants) return undefined;
    let t = 0;
    const voir = () => { const el = hoteVrai.current; if (el && !lecturesEnVol()) setCalme(true); else t = setTimeout(voir, 500); };
    t = setTimeout(voir, PLAFOND_HOTE_VIDE_PANNE_MS);
    return () => clearTimeout(t);
  }, [horsLigne, baseKO, !!instantane, ouvert, calme, enfants]);   // eslint-disable-line react-hooks/exhaustive-deps
  const pose = horsLigne ? calme : null;
  const visible = !garde && enfants && (ouvert || (pose !== null ? pose || (touchee > 0 && hotePlein) : false) || (pose === null && ((touchee > 0 && hotePlein && (tout || touchee > 1)) || (baseKO && !instantane && hotePlein) || (tout && peint) || (plafond && (!enLecture || plafondLong) && hotePlein))));
  // Une fois ouvert, il le reste.
  React.useLayoutEffect(() => { if (visible && !ouvert) setOuvert(true); }, [visible, ouvert]);
  // (17 déc., squelette-entete — coordination : « les parties fixes doivent être TOUCHABLES, pas seulement dessinées ») Pendant
  // l'attente, ce qui ne dépend d'aucune donnée et que l'écran vrai a DÉJÀ monté — la rangée Sites · Comptes (`.n-fsc-colle`), ou
  // tout bloc marqué `data-attente-tot` — est montré et touchable À SA PLACE (src/styles-attente.css) ; seule la zone des données
  // attend. L'hôte n'est plus `aria-hidden` alors (`visibility` cache le reste aux lecteurs d'écran ; un bouton montré sous
  // `aria-hidden` serait muet). Banc scripts/bancs/parties-fixes-touchables.cjs.
  const [tot, setTot] = React.useState(false);
  const avecCopieRef = React.useRef(false); avecCopieRef.current = !!instantane && !ouvert;
  React.useLayoutEffect(() => {
    if (visible) return undefined;
    const el = hoteVrai.current; if (!el) return undefined;
    let image = 0, obs = null;
    // (31 déc., v19) Derrière une COPIE, la vraie rangée ne prend la place de la sienne qu'avec ses NOMBRES : montrée vide, « À retirer 3 »
    // devenait « À retirer », puis « 3 » revenait. Hors ligne, jamais : l'écran vrai entier arrive dans la seconde.
    const voir = () => { image = 0; const a = !!el.querySelector(SEL_TOT) && !(avecCopieRef.current && (horsLigne || compteurVide(el))); setTot((v) => (v === a ? v : a)); };
    voir();
    try { obs = new MutationObserver(() => { if (!image) { try { image = requestAnimationFrame(voir); } catch (_) { voir(); } } }); obs.observe(el, { subtree: true, childList: true }); } catch (_) {}
    return () => { try { if (image) cancelAnimationFrame(image); } catch (_) {} try { if (obs) obs.disconnect(); } catch (_) {} };
  }, [visible, horsLigne]);
  // (10 déc., chargement-rapide) Montré : les lectures des autres écrans, retenues jusque-là, partent au prochain repos.
  React.useEffect(() => { if (visible) noterEcranPret(ecran); }, [visible, ecran]);
  // Ouvert par ses données (pas par le plafond) : la prochaine fois, il revient sans squelette.
  React.useEffect(() => { if (tout && attendus.length) VUS.add(cleVu); }, [tout, cleVu, attendus.length]);
  // L'instantané n'est montré que tant que l'écran n'a jamais été ouvert : une fois ouvert, il le reste.
  const avecInstantane = !!instantane && !ouvert;
  const vuInstantane = React.useRef(false);
  if (!visible && avecInstantane) vuInstantane.current = true;
  if (!visible && !avecInstantane) aAttendu.current = true;
  // (21 nov., fluidité) L'écran vrai est-il PEINT ? Ses données essentielles sont là, mais une partie de son premier écran
  // peut encore attendre la sienne (une liste qui se calcule, son squelette natif `.n-os`) : tant que c'est le cas, ce qui
  // est montré (la copie, le squelette) reste — l'écran vrai prend la place d'un bloc, déjà rempli, jamais une copie
  // remplacée par des blocs gris qui se remplissent ensuite (mesuré, banc couches-chargement : Ventes au toucher, copie →
  // squelettes → liste, CLS 0,32). Borné : `PLAFOND_PEINT_*` après les données.
  // (25 nov., régressions — passages d'onglet filmés : Ventes, Achats, Argent montraient leur squelette UNE image à la 1re visite,
  // données déjà là — un clignotement gris) L'écran vrai, déjà rempli dès son premier rendu, est conclu « peint » AVANT la
  // peinture (effet de mise en page) : le squelette n'est jamais dessiné pour rien. Sinon, l'attente ci-dessous (inchangée).
  const lectureRetient = enLecture;
  // Lu dans la table (synchrone) : les composants de l'écran se signalent dans leurs effets de mise en page, juste AVANT
  // celui-ci, dans la même validation — l'état `enLecture` n'y est pas encore.
  const avecInstantaneRef = React.useRef(avecInstantane); avecInstantaneRef.current = avecInstantane;
  const retenuParLecture = () => lectures.current.size > 0;
  // Les photos ne retiennent que derrière une copie, et au plus PLAFOND_PHOTOS_MS depuis la première fois qu'on les regarde.
  const photosDepuis = React.useRef(0);
  const photosRetiennent = (el) => {
    if (!avecInstantaneRef.current) return false;
    const n = Date.now();
    if (!photosDepuis.current) photosDepuis.current = n;
    return n - photosDepuis.current < PLAFOND_PHOTOS_MS && photosEnRoute(el);
  };
  const revoirPeint = React.useRef(null);
  React.useLayoutEffect(() => {
    if (ouvert || peint || !enfants || !tout || retenuParLecture()) return;
    const el = hoteVrai.current;
    if (el && el.isConnected && hoteMontrable(el) && !attenteDansPremierEcran(el) && !photosRetiennent(el)) setPeint(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouvert, peint, enfants, tout, lectureRetient]);
  React.useEffect(() => {
    if (ouvert || peint || !enfants || !tout) return undefined;
    const el = hoteVrai.current;
    if (!el || typeof MutationObserver === 'undefined') { setPeint(true); return undefined; }
    let fini = false, image = 0, obs = null, auPlafond = false, osPermis = !avecInstantane, borneVide = 0, borneOs = 0;
    const conclure = () => { if (fini) return; fini = true; setPeint(true); };
    const voir = () => { image = 0; if (!fini && hoteMontrable(el) && ((auPlafond && (osPermis || !attenteDansPremierEcran(el))) || (!retenuParLecture() && !attenteDansPremierEcran(el) && !photosRetiennent(el)))) conclure(); };
    const revoirPhotos = setTimeout(() => voir(), PLAFOND_PHOTOS_MS + 30);
    const bientot = () => { if (!image && !fini) { try { image = requestAnimationFrame(voir); } catch (_) { voir(); } } };
    revoirPeint.current = bientot;
    try { obs = new MutationObserver(bientot); obs.observe(el, { subtree: true, childList: true }); } catch (_) {}
    try { el.addEventListener('load', bientot, true); el.addEventListener('error', bientot, true); } catch (_) {}
    // Au plafond, l'écran s'ouvre avec ce qu'il a — s'il a quelque chose ; sinon ce qui est montré (os, copie) reste, borné.
    const plafondPeint = setTimeout(() => { auPlafond = true; if (osPermis) borneVide = setTimeout(conclure, PLAFOND_HOTE_VIDE_MS); else borneOs = setTimeout(conclure, PLAFOND_OS_COPIE_MS); voir(); }, avecInstantane ? PLAFOND_PEINT_COPIE_MS : retenuParLecture() ? PLAFOND_PEINT_MS + PLAFOND_LECTURE_MS : PLAFOND_PEINT_MS);
    voir();
    return () => { fini = true; clearTimeout(plafondPeint); clearTimeout(borneVide); clearTimeout(borneOs); clearTimeout(revoirPhotos); try { if (image) cancelAnimationFrame(image); } catch (_) {} try { if (obs) obs.disconnect(); } catch (_) {} try { el.removeEventListener('load', bientot, true); el.removeEventListener('error', bientot, true); } catch (_) {} };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  // (1er janv. 2027) + `avecInstantane` : sur un réseau lent la copie arrive APRÈS (elle attend ses feuilles) ; le plafond restait celui de l'écran
  // SANS copie (1,8 s, os permis) et la copie était remplacée par des blocs gris.
  }, [ouvert, peint, enfants, tout, avecInstantane]);
  // La lecture finie, l'écran est revu (sans attendre une mutation).
  React.useEffect(() => { if (!lectureRetient && revoirPeint.current) revoirPeint.current(); }, [lectureRetient]);
  React.useEffect(() => {
    if (ouvert) return undefined;
    const t = setTimeout(() => setPlafond(true), avecInstantane ? Math.max(plafondMs, plafondInstantaneMs) : plafondMs);
    const t2 = setTimeout(() => setPlafondLong(true), (avecInstantane ? Math.max(plafondMs, plafondInstantaneMs) : plafondMs) + PLAFOND_LECTURE_MS);
    return () => { clearTimeout(t); clearTimeout(t2); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouvert, avecInstantane, plafondInstantaneMs]);
  // Au plafond : l'hôte a-t-il quelque chose à montrer ? (sinon ce qui est montré — copie, os — reste, borné)
  React.useEffect(() => {
    if (ouvert || hotePlein || !(plafond || baseKO || touchee) || !enfants) return undefined;   // (27 déc.) base injoignable : l'écran s'ouvre dès qu'il a quelque chose à dire, pas avant (il restait noir)
    const el = hoteVrai.current;
    const pret = () => hoteMontrable(el) && (touchee > 0 || !avecInstantaneRef.current || !attenteDansPremierEcran(el));   // une copie n'est pas remplacée par des os
    if (!el || typeof MutationObserver === 'undefined' || pret()) { setHotePlein(true); return undefined; }
    let obs = null, image = 0;
    const voir = () => { image = 0; if (pret()) setHotePlein(true); };
    try { obs = new MutationObserver(() => { if (!image) { try { image = requestAnimationFrame(voir); } catch (_) { voir(); } } }); obs.observe(el, { subtree: true, childList: true, characterData: true }); } catch (_) {}
    const borne = setTimeout(() => setHotePlein(true), baseKO ? PLAFOND_HOTE_VIDE_PANNE_MS : avecInstantaneRef.current ? PLAFOND_OS_COPIE_MS : PLAFOND_HOTE_VIDE_MS);
    return () => { clearTimeout(borne); try { if (image) cancelAnimationFrame(image); } catch (_) {} try { if (obs) obs.disconnect(); } catch (_) {} };
  }, [ouvert, hotePlein, plafond, baseKO, enfants, touchee]);
  const ctx = React.useMemo(() => ({ signaler, oublier, signalerLecture, plafond, tout }), [signaler, oublier, signalerLecture, plafond, tout]);
  const manquent = visible ? [] : attendus.filter((n) => !la(n));
  return <div className="vrm-attente" data-attente-tot={!visible && tot ? '' : undefined} data-attente={visible ? (tout ? 'pret' : 'plafond') : (avecInstantane ? 'instantane' : 'attente')} data-attente-ecran={ecran} data-attente-manque={manquent.join(' ') || undefined} data-attente-instantane={vuInstantane.current ? '1' : undefined}>
    <DrapeauxAvantMesure/>
    {/* L'instantané prend le cadre de l'écran prêt (`vrm-attente-pret` : mêmes marges), sans fondu. */}
    {/* (20 nov.) La COPIE d'un écran (src/CopieEcran.jsx, `sansCadre`) se pose APRÈS l'écran vrai caché : ses `id` copiés
        ne passent jamais devant ceux de l'écran vrai (`getElementById` rend l'élément vrai dès qu'il est monté). */}
    {!visible && !(avecInstantane && instantane.type && instantane.type.sansCadre) && (avecInstantane ? <div className="vrm-attente-pret vrm-attente-sans-fondu" data-attente-instantane-cadre="">{instantane}</div> : <Squelette ecran={ecran} ordi={ordi} data-demarrage-attente={tout && enLecture ? undefined : ''} data-attente-lecture={tout && enLecture ? '' : undefined}/>)}
    {/* Remplacé EN PLACE : après un instantané, l'écran vrai arrive sans fondu (rien ne « réapparaît »). */}
    <div ref={hoteVrai} className={visible ? (vuInstantane.current ? 'vrm-attente-pret vrm-attente-sans-fondu' : aAttendu.current ? 'vrm-attente-pret' : undefined) : 'vrm-attente-cache'} aria-hidden={visible || tot ? undefined : 'true'}>
      <Ctx.Provider value={ctx}><VisibleCtx.Provider value={visible}>{enfants ? children : null}</VisibleCtx.Provider></Ctx.Provider>
    </div>
    {!visible && avecInstantane && instantane.type && instantane.type.sansCadre ? instantane : null}
  </div>;
}
export default AttenteEcran;
