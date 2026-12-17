// ── src/natif/outils.js — les petits outils partagés par les composants natifs ───────────
import React from 'react';
import { tr } from '../i18n/index.js';

// Assemble des classes : cx('n-bouton', large && 'n-bouton-large', className).
export const cx = (...c) => c.filter(Boolean).join(' ');

export const mouvementReduit = () => {
  try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) { return false; }
};

// La dernière valeur d'une fonction, lue dans une référence : un écran qui se redessine ne relance aucun effet.
export function useDernier(v) { const r = React.useRef(v); r.current = v; return r; }

// Les éléments qu'on peut atteindre au clavier dans un conteneur (piège de focus d'une feuille).
const SEL_FOCUS = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
export function focusables(el) {
  if (!el) return [];
  return [...el.querySelectorAll(SEL_FOCUS)].filter((n) => n.offsetParent !== null || n === document.activeElement);
}

// « — » : la valeur qu'on ne connaît pas (CLAUDE.md §5 : « pas su » ne vaut ni 0 ni vide).
// (17 déc., feuilles nettes) À L'OUVERTURE d'une feuille, son corps commence EN HAUT, sous la tête. Un champ qui prend le
// focus en montant (`autoFocus`, un focus posé par l'écran) fait défiler le corps pendant l'entrée — la feuille est encore
// en mouvement, le navigateur la croit ailleurs — et la première rangée finit coupée sous le titre (captures de Julien :
// « Changer mon mot de passe », la feuille « ⋯ » d'une vente). Pendant la fenêtre d'entrée, tout défilement du corps que
// la personne n'a PAS fait (ni doigt, ni molette, ni touche) est remis à 0 ; après, rien n'est touché. Rend le nettoyage.
// Partagé par SheetShell et la Feuille native. Banc : scripts/bancs/feuille-mot-de-passe.cjs (P4).
export const FENETRE_ENTREE_MS = 700;
export function garderHautALOuverture(corps, fenetreMs = FENETRE_ENTREE_MS) {
  if (!corps || typeof corps.addEventListener !== 'function') return () => {};
  let sienne = false, fini = false;
  const lui = () => { sienne = true; };
  const remettre = () => { if (!fini && !sienne && corps.scrollTop) corps.scrollTop = 0; };
  const evs = ['pointerdown', 'touchstart', 'wheel', 'keydown'];
  for (const e of evs) corps.addEventListener(e, lui, { passive: true, capture: true });
  corps.addEventListener('scroll', remettre, { passive: true });
  remettre();
  const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(remettre) : 0;
  const t1 = setTimeout(remettre, Math.round(fenetreMs / 2));
  const t2 = setTimeout(() => { remettre(); fini = true; corps.removeEventListener('scroll', remettre); }, fenetreMs);
  return () => {
    fini = true;
    if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf);
    clearTimeout(t1); clearTimeout(t2);
    corps.removeEventListener('scroll', remettre);
    for (const e of evs) corps.removeEventListener(e, lui, { capture: true });
  };
}

export const TIRET = '—';
export const estVide = (v) => v == null || v === '' || v === TIRET;

// Le conteneur des feuilles : UN nœud, créé une fois sous <body> et gardé. Ouvrir une feuille
// n'insère donc rien sous <body> (rien qui invalide le style du document) : elle entre dans ce nœud.
let _portail = null;
export function portailNatif() {
  if (typeof document === 'undefined') return null;
  if (_portail && _portail.isConnected) return _portail;
  _portail = document.querySelector('[data-n-portail]');
  if (!_portail) {
    _portail = document.createElement('div');
    _portail.setAttribute('data-n-portail', '');
    _portail.className = 'n-portail';
    document.body.appendChild(_portail);
  }
  return _portail;
}

// (24 nov., livrable) UN CHIFFRE EN COURS DE LECTURE : sa raison est « lecture… » (`v2.jour.lecture`, ou la raison courte
// des cartes de chiffres, src/design/carteChiffres.js). La case dessine alors un SQUELETTE à la place du « — » et cache sa
// raison (src/styles-chiffre-attente.css : 15 s au plus, puis « — » et la raison reviennent) — jamais « pas su » (null,
// raison dite) ni une valeur. `enCours` explicite gagne ; sinon on reconnaît la raison.
export const estLecture = (t) => typeof t === 'string' && (t === tr('v2.jour.lecture') || t === 'lecture…');
export const attenteDe = (enCours, su, raison) => (!su && (enCours === true || (enCours == null && estLecture(raison))));
export const attrsAttente = (oui, role) => (oui ? { 'data-chiffre-attente': role } : null);

// (8 déc., feuille-argent-ovale) L'ENTRÉE D'UNE FEUILLE NE RESTE JAMAIS À MI-CHEMIN. Mesuré (banc feuille-intacte,
// Chromium 1512, deux passages sur trois) : « Une question ? » restée en `data-n-etat="entree"` — 16 px plus bas,
// opacité 0 à l'ordinateur, hors de l'écran au téléphone — alors que la double image (`requestAnimationFrame` ×2) avait
// bien tourné : l'unique passage vers « ouverte », armé une seule fois au montage, s'était perdu. Ici, tant que la
// feuille est ouverte ET encore « entree », le passage est (ré)armé par l'état COURANT : deux images (l'entrée se joue),
// et au plus tard `secoursMs` (images suspendues : arrière-plan, onglet caché, page chargée), sans jamais revenir en arrière.
export function useEntree(ouverte, { setEtat, etat, secoursMs = 160 }) {
  React.useEffect(() => {
    if (!ouverte || etat !== 'entree') return undefined;
    let r2 = 0;
    const ouvrir = () => setEtat((e) => (e === 'entree' ? 'ouverte' : e));
    const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(ouvrir); });
    const t = setTimeout(ouvrir, secoursMs);
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); clearTimeout(t); };
  }, [ouverte, etat, setEtat, secoursMs]);
}
