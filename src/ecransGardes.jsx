// ════════════════════════════════════════════════════════════════════════════
//  LES ÉCRANS GARDÉS (8 nov., Julien : « tout doit aller beaucoup plus vite »).
//
//  Mesuré (docs/passation/2026-11-08-vitesse-calcul-partage.md) : revenir sur
//  Ma journée, Colis, Ventes ou Annonces REMONTAIT tout l'écran — le moteur
//  `Comptabilite` repartait de zéro (tous ses `useMemo`), le DOM était refait, et
//  12 à 30 lectures repartaient. Ici, Ma journée, Colis et Ventes déjà vus
//  restent MONTÉS, hors de la page, et reviennent tels quels.
//
//  Les règles (chacune tient un risque) :
//   · GELÉ, pas seulement caché : un écran gardé est suspendu (React.Suspense,
//     une promesse qui ne se résout jamais) — React ne le rend plus, ne le
//     valide plus, n'exécute plus aucun de ses effets. Donc un écran caché ne
//     PUBLIE rien (`vrm_colis_aposter`, `widget_stats`…) et n'écrit rien : les
//     publieurs restent uniques, ceux de l'écran montré. Ses mises à jour d'état
//     attendent et s'appliquent d'un coup à son retour.
//   · HORS DE LA PAGE : son DOM est DÉTACHÉ du document (un portail vers un
//     conteneur qu'on retire) — aucun sélecteur, aucun lecteur d'écran, aucun
//     calcul de style ne le voit. ⚠️ Ne pas le « garder dans la page, caché »
//     (`content-visibility`, `display: none`) : ~200 règles de style
//     `.vrm-main:has(.vrm-fu-colis) …`, `.vrm-app-shell:has(.vrm-fu-journee) …`
//     s'appliqueraient alors aux AUTRES écrans (essayé et mesuré le 8 nov.).
//   · RÉUTILISÉ SEULEMENT POUR UN TOUCHER DE LA BARRE (`noterNavigationSimple`).
//     Un lien, une notification, une carte de Ma journée posent souvent une
//     demande lue AU MONTAGE (une cible, un filtre) : l'écran est alors remonté,
//     comme avant.
//   · JAMAIS PÉRIMÉ : une donnée changée pendant qu'il était caché (une
//     sauvegarde d'une clé qui compte, une relecture du nuage)
//     ⇒ il est remonté, comme avant. Le jour a changé, ou plus de
//     AGE_MAX_GARDE_MS caché : aussi. Caché plus de 10 min : il revient tout de
//     suite et relit TOUT derrière (`surVieux`), comme au retour sur l'app. Ses
//     écoutes qui LISENT se taisent pendant qu'il est caché (`useVivant`) : pas
//     de lectures en double.
//   · UN SIGNAL SE RATTRAPE (27 déc., Julien : « ça fait que recharger ») :
//     l'extension, les transporteurs, les suivis et le retour au premier plan
//     parlent toute la journée ; chacun faisait remonter tous les écrans gardés —
//     à chaque toucher d'onglet, tout l'écran repartait de zéro. Une écoute muette
//     NOTE maintenant ce qu'elle a manqué (`ecouteRattrapee`) : l'écran revient tout
//     de suite avec ce qu'il montrait, puis ses relectures partent, une fois, au
//     repos. Trop de signaux manqués (`MAX_MANQUES`) ⇒ remonté, comme avant.
//   · MÉMOIRE BORNÉE : au plus MAX_GARDES écrans (le plus ancien part).
//  Hors de ce mécanisme (tout autre écran), rien ne change.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { noterSuspens } from './journalSuspens.js';
import { espaceDe } from './design/espace.js';
import { CLES_MEMOIRES_PARESSEUSES } from './envoiParesseux.js';
import { estPublication } from './clesPublications.js';
import { createPortal, flushSync } from 'react-dom';

// ⚠️ Pas Annonces (mesuré le 8 nov., CPU ×4) : sa grille rattachée d'un bloc (style et mise
// en page de toutes les fiches) s'affichait ~0,6 s PLUS TARD qu'un écran remonté, qui dessine
// d'abord le haut ; elle reste remontée à chaque visite, comme avant.
// (11 nov., lot DJ3) Colis n'est plus un écran (« À expédier » en tête de Ventes, « À retirer » en tête d'Achats) :
// Achats, qui prend sa place dans la barre, est gardé à sa place.
// (23 nov., latence-2) Annonces REJOINT les écrans gardés : sa grille d'hier ne se rend plus (montée cachée, src/annoncesCachees.js)
// et sa liste se pose par paquets — le retour tel quel est mesuré 834 → 336 ms (banc fluidite-generale `GARDES=…`, 390 ×4, même build),
// contre un remontage qui recalculait le moteur caché d'hier à chaque visite.
// (9 déc., fluidité — Julien : « que tout soit fluide ») Argent (`compta`) REJOINT les écrans gardés : c'est le 5e onglet de la
// barre v4, et il était le seul remonté à chaque visite — mesuré (banc fluidite-generale, 390 ×4) : 1 à 1,3 s de calcul
// à chaque retour. Cinq écrans gardés (un par onglet de la barre) : aucun onglet ne chasse plus un autre.
// (28 déc., lot fluidite — Julien veut l'app fluide) Messages et Stock (`garage`) REJOIGNENT les écrans gardés : ils étaient remontés à
// chaque visite — mesuré (copie de ses données, 390 px, CPU ×1) : 1,7 à 3,5 s de script pour Messages, ~1 s pour Stock, presque tout en
// rendu et en DOM refaits (le calcul lui-même : < 40 ms). Mêmes règles que les autres : gelés, hors de la page, remontés si une donnée a
// changé ; une entrée avec une demande (Favoris dans Messages) remonte toujours. Sept places : aucun onglet n'en chasse un autre.
export const ECRANS_GARDABLES = ['journee', 'achats', 'ventes', 'annonces', 'compta', 'messages', 'garage'];
export const MAX_GARDES = 7;
export const AGE_MAX_CACHE_MS = 10 * 60 * 1000;
// (27 déc.) Un écran caché depuis plus de 10 min n'est plus remonté : il se montre, puis relit (`surVieux`). Au plus 2 h, et le même jour.
export const AGE_MAX_GARDE_MS = 2 * 60 * 60 * 1000;
export const memeJour = (a, b) => { const x = new Date(a), y = new Date(b); return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate(); };
// Clés dont la sauvegarde ne rend aucun écran périmé : des préférences d'affichage
// d'UN écran (repliée / dépliée), réécrites à chaque montage de Comptabilite.
// (11 nov., reprise-ecrans) + `vrm_reprise_ecrans` : l'écran ouvert et les filtres retenus,
// réécrits à CHAQUE changement d'écran — sans elle, aucun écran ne resterait jamais gardé.
// (17 nov., onglets rapides — Julien : « beaucoup trop long entre les onglets, c'est catastrophique ») + `vrm_a_trancher` :
// les publications « À trancher » (src/aTrancher.js) que CHAQUE écran réécrit en passant (Ma journée et la coque publient
// la même source) faisaient remonter Achats et Ventes à CHAQUE retour — mesuré (banc onglets-rapides, 390 ×4) : 7 à 11 s
// de calcul au lieu de l'écran gardé. Son seul lecteur (`useATrancher`) l'écoute en direct (`vrm:save`) : un écran gardé
// qui le montre se met à jour à son retour, rien n'y est périmé.
// (2 janv. 2027) + `vrm_robot_conseil_jour` : la mémoire du conseil du robot s'écrit seule, une fois par jour, en plein usage ; tous les écrans gardés
// repartaient alors de zéro (Ventes : 4,5 s au lieu de 1,4, 390 ×2). Ses lecteurs sont abonnés en direct (src/robot/conseils/memoireJour.js).
export const CLES_NEUTRES = ['vinted_analyse_open', 'vinted_tips_open', 'vinted_off_open', 'vrm_reprise_ecrans', 'vrm_a_trancher', 'vrm_robot_conseil_jour'];
// Signaux de données (même sans sauvegarde) : l'écran caché ne les a pas suivis.
const SIGNAUX = ['vrm:transp-maj', 'vrm:ebay-maj', 'vrm:suivis-relire', 'vrm:suivis-manuels', 'vrm-prefixe', 'vrm-numero-ecrit'];
// (27 déc.) Ceux que les écrans gardés RATTRAPENT à leur retour (`ecouteRattrapee`) : ils ne font plus remonter l'écran.
export const SIGNAUX_RATTRAPES = ['vrm:ext', 'vrm:transp-maj', 'vrm:suivis-relire', 'vrm:suivis-manuels'];
// (27 déc.) Les mémoires qui bougent à CHAQUE changement d'onglet, sans geste (« déjà vu », le robot) : leurs lecteurs ont leur propre
// écoute (src/vu/Nouveaute.jsx) ; aucun chiffre d'un écran n'en vient.
export const CLES_MEMOIRES = CLES_MEMOIRES_PARESSEUSES;
const memoire = (k) => CLES_MEMOIRES.includes(k);
// Les écrans gardés montés : une PUBLICATION (src/clesPublications.js) changée pendant qu'ils sont cachés les fait redessiner une fois à leur
// retour (`surPublication`), jamais remonter.
const VIVANTS = new Set();
const publier = () => { for (const v of VIVANTS) if (!v.actif) for (const fn of v.publications) v.manques.set(fn, { e: null, f: fn }); };

// ── La génération des données : tout ce qui rend un écran caché périmé ──────
// Deux compteurs : `generation` (tout ce qui a bougé — l'histoire des N°, src/histoireGardee.js) et `remontage` (ce qu'un écran gardé
// ne sait pas rattraper seul : lui seul décide d'un remontage).
let generation = 0, remontage = 0;
export const generationDonnees = () => generation;
export const generationRemontage = () => remontage;
export const perimer = () => { generation++; remontage++; };
const signaler = () => { generation++; };
let poses = false;
function poserEcoutes() {
  if (poses || typeof window === 'undefined') return;
  poses = true;
  // (22 nov.) `__vrmPerimes` (diagnostic, bornée à 40) : la clé qui a rendu les écrans gardés périmés — banc fluidite-generale.
  const noter = (k) => { try { const L = window.__vrmPerimes || (window.__vrmPerimes = []); L.push(String(k || '?')); if (L.length > 40) L.shift(); } catch (_) {} };
  window.addEventListener('vrm:save', (e) => { const d = e && e.detail; if (d && d.inchange === true) return; if (d && d.k && memoire(d.k)) return; if (d && d.leger === true) { signaler(); return; } if (d && d.k && estPublication(d.k)) { signaler(); publier(); return; } if (!d || !d.k || d.distant || !CLES_NEUTRES.includes(d.k)) { noter(d && d.k); perimer(); } });
  // Le nuage relu : ses clés arrivent aussi une par une (`vrm:save`, `distant`) ; seules des mémoires ont bougé ⇒ rien à refaire.
  window.addEventListener('vrm:nuage-relu', (e) => { const l = e && e.detail && e.detail.cles; if (Array.isArray(l) && l.length && l.every((k) => memoire(k) || estPublication(k))) return; noter('vrm:nuage-relu'); perimer(); });
  window.addEventListener('vrm:ext', (e) => { const d = e && e.detail; if (d && d.type === 'maj') signaler(); });
  for (const n of SIGNAUX) window.addEventListener(n, () => { if (SIGNAUX_RATTRAPES.includes(n)) { signaler(); return; } noter(n); perimer(); });
  let cacheA = 0;
  try { document.addEventListener('visibilitychange', () => { if (document.hidden) cacheA = Date.now(); else { if (cacheA && Date.now() - cacheA >= 20000) signaler(); cacheA = 0; } }); } catch (_) {}
}
poserEcoutes();

// ── Le toucher de la barre ─────────────────────────────────────────────────
const NAV = { id: null, at: 0 };
export function noterNavigationSimple(id) { NAV.id = id; NAV.at = Date.now(); }
const navigationSimple = (id) => NAV.id === id && Date.now() - NAV.at < 3000;

// Les écrans prêts à revenir tels quels (relevé pour le banc et le diagnostic).
const PRETS = new Map();   // tab → { gen, quitte }
// (2 janv. 2027, vitesse) L'écran reviendra-t-il TEL QUEL à ce toucher ? Les mêmes conditions que `garder` (EcransGardes), lues au toucher :
// la coque le demande alors d'un bloc, sans transition (App.jsx, `demanderEcran`). Un doute ⇒ non.
export function ecranPretARevenir(id) {
  const p = PRETS.get(id), t = Date.now();
  return !!p && p.gen === remontage && t - p.quitte < AGE_MAX_GARDE_MS && memeJour(p.quitte, t);
}

// ── Ce que voit un composant d'un écran gardé ─────────────────────────────
//  `useVivant()` : null hors d'un écran gardé ; sinon un objet STABLE (aucun
//  rendu quand il change) : `actif` (montré ?), `surRetour(fn)` (rappelée à
//  chaque retour, sans remontage ; rend de quoi se désabonner).
const VivantCtx = React.createContext(null);
export const useVivant = () => React.useContext(VivantCtx);
export const estCache = (v) => !!(v && !v.actif);
// (27 déc.) CE QU'UN ÉCRAN CACHÉ A MANQUÉ. `ecouteRattrapee(vivant, f, cle)` : montré, `f(e)` tout de suite ; caché, `f(e)` est noté — un seul
// par `cle(e)`, le dernier (dix signaux « ventes » du même compte = une relecture), ou les deux FONDUS (`fondre(avant, e)` : rien n'est perdu) — et part à son retour, au repos, après l'image.
export const MAX_MANQUES = 60;
let _ecoute = 0;
export function ecouteRattrapee(vivant, f, cle = null, fondre = null) {
  const moi = 'e' + (++_ecoute) + ':';
  return (e) => {
    if (!estCache(vivant)) return f(e);
    let k = ''; try { k = cle ? String(cle(e)) : ''; } catch (_) { k = ''; }
    const a = vivant.manques.get(moi + k); let ev = e;
    if (a && fondre) { try { ev = fondre(a.e, e) || e; } catch (_) { ev = e; } }
    vivant.manques.delete(moi + k); vivant.manques.set(moi + k, { e: ev, f });
    return undefined;
  };
}
// Rejoués un par un, au repos : jamais dans l'image du toucher. Recaché entre-temps ⇒ le reste attend le retour suivant.
export function rejouerManques(vivant, attente = (fn) => { try { if (typeof window.requestIdleCallback === 'function') { window.requestIdleCallback(fn, { timeout: 1500 }); return; } } catch (_) {} setTimeout(fn, 60); }) {
  if (!vivant || !vivant.manques.size || vivant.rejoue) return;
  vivant.rejoue = true;
  const pas = () => {
    const k = vivant.actif ? vivant.manques.keys().next() : { done: true };
    if (k.done) { vivant.rejoue = false; return; }
    const m = vivant.manques.get(k.value); vivant.manques.delete(k.value);
    try { m.f(m.e); } catch (_) {}
    attente(pas);
  };
  attente(pas);
}
// Montré ou non, en valeur (re-rend le composant qui le lit) : pour les portails
// vers la coque (`DansBarreHaut`) qui ne doivent pas rester derrière l'écran.
const MontreCtx = React.createContext(true);
export const useEcranGardeMontre = () => React.useContext(MontreCtx);

// ── LE GEL, SANS JAMAIS RETENIR UNE TRANSITION (22 nov., P0 — Julien : « l'app bug beaucoup trop ») ─────────────────────
//  Geler = lancer une promesse qui ne se résout jamais dans une limite <Suspense>. Sans danger quand la limite montre DÉJÀ
//  son attente (React n'a rien à cacher) ou quand le rendu est URGENT (React pose l'attente tout de suite). Mais lancée
//  dans une TRANSITION (un toucher d'onglet) sur une limite qui montre encore l'écran, elle la retient POUR TOUJOURS :
//  React ne remplace jamais un contenu montré par une attente dans une transition, il attend la promesse — l'onglet
//  s'allume, l'écran ne change plus, et chaque toucher suivant (toutes les transitions sont rendues ensemble) bute au même
//  endroit (banc fluidite-generale, mutation `gel-transition` : 10/10 bloqués). Donc ici, deux cas seulement lancent :
//   · `etat.repli` — l'attente de la limite est POSÉE (couche `Repli`, effet de mise en page) : rien à cacher ;
//   · `etat.permis` — le rendu URGENT que l'écran demande lui-même en se cachant (`geler()`, mise à jour posée dans un
//     effet de mise en page, rendue de façon synchrone avant la fin de la validation).
//  Tout autre rendu qui le trouverait à geler (une transition, une vague de lectures) le REND tel quel (son dernier élément :
//  rien ne change, rien n'est recalculé) et demande le gel urgent juste après sa validation. Aucune promesse sans fin
//  n'atteint plus jamais une transition.
const JAMAIS = new Promise(() => {});
try { JAMAIS.__vrmAttente = 'gel'; } catch (_) {}   // diagnostic : la promesse reconnue par le banc (fluidite-generale ATTENTES)
function Repli({ etat }) {
  React.useLayoutEffect(() => { etat.repli = true; return () => { etat.repli = false; }; }, [etat]);
  return null;
}
function Gel({ fige, etat, tab = '', children }) {
  React.useLayoutEffect(() => { if (etat.aGeler) { etat.aGeler = false; etat.geler(); } });
  if (fige) {
    if (etat.repli || etat.permis) { noterSuspens('gel', tab + (etat.repli ? '' : ' · urgent')); throw JAMAIS; }
    // Un rendu qui n'est pas le gel urgent veut cacher un écran encore MONTRÉ : jamais (il retiendrait la transition).
    noterSuspens('gel-refuse', tab);
    try { window.__vrmGelRefuse = (window.__vrmGelRefuse || 0) + 1; } catch (_) {}
    etat.aGeler = true;
  }
  return children;
}
// Caché : on ne re-rend pas avec les nouvelles props de la coque (l'écran garde son dernier rendu). `n` : un gel redemandé.
const GelMemo = React.memo(Gel, (a, b) => !b.actif && a.fige === b.fige && a.n === b.n);

// ── Le même écran, au même état ? ─────────────────────────────────────────
//  La coque refait l'élément de l'écran à chacun de ses rendus (fonctions en
//  ligne, objets littéraux). S'il est ÉQUIVALENT au dernier rendu (mêmes types,
//  mêmes valeurs, mêmes références de données, fonctions au même texte), on
//  rend l'ancien élément tel quel : React n'y redescend pas (le retour sur un
//  écran gardé ne recalcule rien). Ses propres états et ses contextes, eux,
//  continuent de le mettre à jour comme d'habitude.
//  ⚠️ Une fonction au même texte peut tenir une valeur différente de la coque :
//  les fonctions passées à ces quatre écrans n'appellent que des poseurs d'état
//  (setTab, setPlatSub…) ou des fonctions qui lisent l'état par `prev =>` —
//  à garder ainsi (un nouvel appel qui capture une valeur doit la passer AUSSI
//  en prop, et l'équivalence verra son changement).
const ELEMENT = Symbol.for('react.element');
const PORTAIL = Symbol.for('react.portal');
const estObjetSimple = (x) => { if (!x || typeof x !== 'object') return false; const p = Object.getPrototypeOf(x); return p === Object.prototype || p === null; };
// `pile` (diagnostic, `window.__vrmGardeDebug`) : le chemin du premier écart.
export function egalRendu(a, b, budget = { n: 20000 }, pile = null) {
  const non = (pourquoi) => { if (pile && !pile.ecart) pile.ecart = pile.chemin.join('') + ' : ' + pourquoi; return false; };
  const sous = (etape, x, y) => { if (pile) pile.chemin.push(etape); const r = egalRendu(x, y, budget, pile); if (pile) pile.chemin.pop(); return r; };
  if (Object.is(a, b)) return true;
  if (--budget.n < 0) return non('trop grand');
  const ta = typeof a;
  if (ta !== typeof b) return non('type');
  if (ta === 'function') return a.toString() === b.toString() || non('fonction');
  if (!a || !b || ta !== 'object') return non('valeur');
  if (a.$$typeof === ELEMENT || b.$$typeof === ELEMENT) {
    if (!(a.$$typeof === b.$$typeof && a.type === b.type && a.key === b.key && a.ref === b.ref)) return non('élément');
    const nom = typeof a.type === 'string' ? a.type : (a.type && (a.type.displayName || a.type.name)) || '?';
    return sous('<' + nom + '>', a.props, b.props);
  }
  if (a.$$typeof === PORTAIL || b.$$typeof === PORTAIL) return non('portail');
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return non('liste');
    for (let i = 0; i < a.length; i++) if (!sous('[' + i + ']', a[i], b[i])) return false;
    return true;
  }
  if (!estObjetSimple(a) || !estObjetSimple(b)) return non('objet');   // Set, Map, Date… : la même référence seulement
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return non('clés');
  for (const k of ka) { if (!Object.prototype.hasOwnProperty.call(b, k)) return non('clé ' + k); if (!sous('.' + k, a[k], b[k])) return false; }
  return true;
}

function Vivant({ tab = '', actif, hote, evincer, fiche = null, children }) {
  const dernier = React.useRef(null);
  // Caché : le DERNIER élément montré (jamais `null`) — un rendu qui traverse l'écran caché sans le geler n'y change rien.
  let rendu = actif ? children : dernier.current;
  if (actif) {
    if (dernier.current && egalRendu(dernier.current, children)) rendu = dernier.current;
    else if (dernier.current && typeof window !== 'undefined' && window.__vrmGardeDebug) { const pile = { chemin: [], ecart: '' }; egalRendu(dernier.current, children, undefined, pile); (window.__vrmGardeEcarts = window.__vrmGardeEcarts || []).push(pile.ecart); }
    dernier.current = rendu;
  }
  const vivant = React.useRef(null);
  if (!vivant.current) {
    const retours = new Set(), vieux = new Set();
    vivant.current = { actif, retours, manques: new Map(), rejoue: false, surRetour(fn) { retours.add(fn); return () => retours.delete(fn); },
      publications: new Set(), surPublication(fn) { const v = this; v.publications.add(fn); return () => v.publications.delete(fn); },
      quitteA: 0, surVieux(fn) { vieux.add(fn); return () => vieux.delete(fn); }, vieux };
  }
  if (fiche) fiche.vivant = vivant.current;   // la coque compte ce qu'il a manqué
  // (14 nov., Studio bleu clair) La racine de l'écran gardé porte son ESPACE (src/design/espace.js) : studio.css y règle l'aplat.
  const [conteneur] = React.useState(() => { const d = document.createElement('div'); d.className = 'vrm-ecran-vivant'; if (tab) d.setAttribute('data-espace', espaceDe(tab)); return d; });
  const [fige, setFige] = React.useState(false);
  const [n, setN] = React.useState(0);
  const dejaMontre = React.useRef(false);
  // L'état du gel (objet stable) : `geler()` pose la demande URGENTE (appelée depuis un effet de mise en page : React la
  // rend de façon synchrone avant la fin de la validation, seule fenêtre où `permis` est vrai).
  const [gel] = React.useState(() => {
    const g = { repli: false, permis: false, aGeler: false, aCacher: false, geler: null };
    g.geler = () => { g.permis = true; setN((x) => x + 1); Promise.resolve().then(() => { g.permis = false; }); };
    return g;
  });
  return (
    <VivantCtx.Provider value={vivant.current}>
      <MontreCtx.Provider value={actif}>
        <Attacheur actif={actif} hote={hote} conteneur={conteneur} vivant={vivant.current} setFige={setFige} gel={gel} dejaMontre={dejaMontre} evincer={evincer}/>
        <React.Suspense fallback={<Repli etat={gel}/>}>
          <GelMemo fige={fige && !actif} actif={actif} tab={tab} etat={gel} n={n}>{createPortal(rendu, conteneur)}</GelMemo>
        </React.Suspense>
      </MontreCtx.Provider>
    </VivantCtx.Provider>
  );
}
// Une FEUILLE de l'écran ouverte hors de lui (un portail vers <body> ou la coque :
// fiche, visionneuse, choix…) ? Elle resterait affichée par-dessus l'écran suivant
// (React ne cache pas un portail d'une limite suspendue — essayé) : l'écran n'est
// alors pas gardé, il se démonte comme avant. Reconnu par l'arbre de React (la
// fibre portée par le nœud) : on remonte jusqu'au portail de CET écran.
function feuilleOuverte(conteneur) {
  try {
    const hors = [...document.body.children];
    const coque = document.querySelector('.vrm-app-shell');
    if (coque) hors.push(...coque.children);
    for (let i = 0; i < hors.length; i++) {
      const n = hors[i];
      if (n.id === 'root' || n.hidden || n.contains(conteneur)) continue;
      // ⚠️ (29 déc., revue coque) Le conteneur des feuilles natives (`portailNatif()`, src/natif/outils.js : <div data-n-portail>
      // créé à la main) ne porte AUCUNE fibre : React n'en pose que sur ses enfants. Il était sauté, et une `Feuille` ou une
      // `PagePoussee` ouverte (la fiche d'une vente) n'était jamais vue : l'écran était gelé, la fiche restait devant l'écran suivant.
      // On regarde donc chacun de SES enfants.
      if (n.hasAttribute && n.hasAttribute('data-n-portail')) { hors.push(...n.children); continue; }
      const cle = Object.keys(n).find((k) => k.startsWith('__reactFiber'));
      for (let f = cle ? n[cle] : null; f; f = f.return) {
        if (f.tag === 4 && f.stateNode && f.stateNode.containerInfo === conteneur) return true;
      }
    }
  } catch (_) {}
  return false;
}
// Premier enfant de `Vivant` : ses effets de mise en page passent AVANT ceux de
// l'écran (ordre de l'arbre) — l'écran qui revient est déjà dans la page quand
// il se mesure.
function Attacheur({ actif, hote, conteneur, vivant, setFige, gel, dejaMontre, evincer }) {
  const evincerRef = React.useRef(evincer); evincerRef.current = evincer;
  React.useLayoutEffect(() => {
    vivant.actif = actif;
    const h = hote.current;
    if (actif) { if (h && conteneur.parentNode !== h) h.appendChild(conteneur); }
    else {
      // Démonté comme avant : sa feuille avec lui, ou un écran tombé (son garde-fou
      // `GardeEcran` affiché) — y revenir doit le relancer à neuf (banc garde-ecrans P4).
      if (feuilleOuverte(conteneur) || conteneur.querySelector('[data-garde-ecran]')) { gel.aCacher = false; evincerRef.current(); return; }
      if (conteneur.parentNode) conteneur.parentNode.removeChild(conteneur);
      vivant.quitteA = Date.now();
    }
    gel.aCacher = !actif;
  }, [actif, hote, conteneur, vivant, setFige, gel]);
  // Se cacher : le gel URGENT (`permis` le temps de ce rendu synchrone). Se montrer : dégelé.
  // (28 déc., fluide2) APRÈS l'image, plus dans l'effet de mise en page : une mise à jour posée là est rendue de façon synchrone dans la
  // même tâche, et React exécute alors d'abord tous les effets en attente — ceux de la coque et de l'écran qui revient — AVANT la première
  // image du nouvel écran (mesuré, banc fluidite-usage, 390 ×4 : la tâche du toucher durait 0,7 à 0,9 s). L'écran quitté est déjà hors
  // de la page (ci-dessus) ; il est gelé à l'effet suivant (rendu synchrone, `flushSync` : `permis` vaut le temps de ce rendu seulement).
  React.useEffect(() => {
    if (actif) { setFige(false); return; }
    if (!gel.aCacher) return;   // démonté comme avant (sa feuille ouverte) : rien à geler
    gel.aCacher = false;
    gel.permis = true;
    try { flushSync(() => setFige(true)); } catch (_) { setFige(true); }
    Promise.resolve().then(() => { gel.permis = false; });
  }, [actif, setFige, gel]);
  React.useEffect(() => {
    if (!actif) return;
    if (dejaMontre.current) { for (const fn of [...vivant.retours]) { try { fn(); } catch (_) {} }
      if (vivant.quitteA && Date.now() - vivant.quitteA >= AGE_MAX_CACHE_MS) for (const fn of [...vivant.vieux]) vivant.manques.set(fn, { e: null, f: fn });
      vivant.quitteA = 0; rejouerManques(vivant); }
    dejaMontre.current = true;
  }, [actif, vivant, dejaMontre]);
  React.useEffect(() => { VIVANTS.add(vivant); return () => { VIVANTS.delete(vivant); }; }, [vivant]);
  React.useLayoutEffect(() => () => { if (conteneur.parentNode) conteneur.parentNode.removeChild(conteneur); }, [conteneur]);
  return null;
}

// ── La coque : `<EcransGardes ecran={tab} cle={uid}>{l'écran montré}</EcransGardes>` ──
//  `children` est l'écran COURANT (le même élément qu'avant) ; un écran gardable
//  est rendu dans son `Vivant`, les autres comme avant, à la même place.
export function EcransGardes({ ecran, cle = '', pret = true, children }) {
  const hote = React.useRef(null);
  const etat = React.useRef({ liste: [], dernier: null, cle, n: 0 });
  const [, forcer] = React.useState(0);
  const e = etat.current;
  if (e.cle !== cle) { e.liste = []; e.dernier = null; e.cle = cle; PRETS.clear(); }
  // (19 nov.) Un banc de mesure peut essayer une autre liste sur le MÊME build (`window.__VRM_ECRANS_GARDABLES`, onglets-trace GARDES=…).
  const gardables = (typeof window !== 'undefined' && Array.isArray(window.__VRM_ECRANS_GARDABLES)) ? window.__VRM_ECRANS_GARDABLES : ECRANS_GARDABLES;
  const maxGardes = (typeof window !== 'undefined' && window.__VRM_MAX_GARDES > 0) ? window.__VRM_MAX_GARDES : MAX_GARDES;
  const gardable = gardables.includes(ecran);
  // Décidé UNE fois par changement d'écran (rendu rejoué ⇒ même décision).
  if (e.dernier !== ecran) {
    const parti = e.liste.find((x) => x.tab === e.dernier);
    if (parti) { parti.quitte = Date.now(); parti.gen = remontage; PRETS.set(parti.tab, { gen: parti.gen, quitte: parti.quitte }); }
    if (gardable) {
      const ici = e.liste.find((x) => x.tab === ecran);
      const garder = ici && navigationSimple(ecran) && ici.gen === remontage && !(ici.vivant && ici.vivant.manques.size > MAX_MANQUES) && Date.now() - ici.quitte < AGE_MAX_GARDE_MS && memeJour(ici.quitte, Date.now());
      if (ici && !garder) ici.cle = ecran + '#' + (++e.n);       // remonté, comme avant
      if (!ici) e.liste.push({ tab: ecran, cle: ecran + '#' + (++e.n), quitte: 0, gen: remontage });
      PRETS.delete(ecran);
      // Au-delà de MAX_GARDES, le plus anciennement quitté part (l'ordre de la liste ne bouge pas).
      while (e.liste.length > maxGardes) {
        const v = e.liste.filter((x) => x.tab !== ecran).sort((a, b) => a.quitte - b.quitte)[0];
        e.liste = e.liste.filter((x) => x !== v); PRETS.delete(v.tab);
      }
    }
    e.dernier = ecran;
  }
  const evincer = React.useCallback((cleV) => {
    const x = etat.current.liste.find((y) => y.cle === cleV);
    if (!x) return;
    etat.current.liste = etat.current.liste.filter((y) => y !== x); PRETS.delete(x.tab);
    forcer((n) => n + 1);
  }, []);
  // `pret` faux (la section de l'écran n'est pas encore posée) : l'écran visé reste gelé
  // un rendu de plus — jamais rendu avec la section de l'écran d'avant.
  const montre = gardable && pret ? ecran : null;
  return (
    <>
      <div ref={hote} className="vrm-ecrans-gardes" data-ecrans-gardes={e.liste.map((x) => x.tab).join(' ')}/>
      {/* (29 déc., vitesse — Julien : « tout doit être plus fluide ») L'écran MONTRÉ est rendu en dernier : les écrans qu'on quitte sortent
          de la page (leur `Attacheur`) AVANT que l'écran qui revient se mesure (ses effets de mise en page, `DrapeauxAvantMesure` en tête) —
          les drapeaux de racine (src/drapeauxRacine.js) sont alors posés une fois, justes, avant la première mesure. Avant, quand l'écran
          qui revient précédait dans la liste celui qu'on quittait, les deux étaient dans la page pendant sa mesure : les drapeaux changeaient
          encore juste après, et tout le style de la page était refait une seconde fois (mesuré, 390 px ×4 : deux restylages de 90 à 160 ms).
          Les clés ne changent pas : React déplace les écrans, il ne les remonte pas ; aucun n'a de nœud à cette place (portails). */}
      {[...e.liste.filter((x) => x.tab !== montre), ...e.liste.filter((x) => x.tab === montre)].map((x) => <Vivant key={x.cle} tab={x.tab} actif={x.tab === montre} hote={hote} evincer={() => evincer(x.cle)} fiche={x}>{x.tab === montre ? children : null}</Vivant>)}
      {!gardable && children}
    </>
  );
}
export default EcransGardes;
