// ════════════════════════════════════════════════════════════════════════════
//  CHAQUE CLIC FAIT CE QU'IL DIT, UNE FOIS (28 déc. 2026, lot v18-clics-app)
//
//  Julien, 28 déc. : « tu dois tester chaque bouton, chaque truc ». Le banc `scripts/bancs/app-chaque-clic.cjs` clique chaque
//  contrôle de l'app à la vraie souris et au vrai doigt ; deux défauts, les mêmes que dans le panneau de l'extension
//  (`docs/passation/2026-12-28-chaque-clic.md`), invisibles à tout autre contrôle :
//
//  <clic-garde-regle> LE CLIC PERDU. Un clic de souris n'existe que si l'appui ET le relâché tombent sur le MÊME nœud. Les données
//    se relisent sans geste du vendeur (signal de l'extension `vrm:ext`, retour sur l'onglet, relecture du nuage) ; si l'écran,
//    redessiné entre l'appui et le relâché, a REMPLACÉ le bouton (même bouton pour la personne, nœud neuf) ou l'a DÉCALÉ sous la
//    souris, le navigateur ne fait aucun clic : rien ne se passe, aucune erreur. Ici : souris (ou stylet) appuyée sur un contrôle,
//    relâchée sans avoir bougé (≤ 8 px), et aucun clic n'est arrivé sur ce contrôle ⇒ le clic est REFAIT une fois sur LE MÊME
//    contrôle : le nœud appuyé s'il est encore là, sinon celui qui est sous la souris au relâché et porte la même signature
//    (même balise, mêmes repères `data-*`, même nom — src/toucherJuste.js, jamais une ressemblance). Zéro candidat, un contrôle
//    grisé, un champ de saisie ⇒ rien. Le doigt n'est pas concerné : le navigateur vise au relâché, et src/toucherJuste.js garde
//    le toucher juste.
//
//  <double-envoi-regle> LE DOUBLE CLIC. Le premier clic agit ; le second tombe au même endroit, sur ce que le premier vient
//    d'ouvrir (le fond d'une feuille, qui la referme ; le « Oui » d'une confirmation, touché sans être lu) ou sur le même bouton
//    (la même demande repart). Le second clic d'un double clic (souris : `detail` ≥ 2 ; doigt : ≤ 350 ms et ≤ 24 px du premier)
//    est arrêté en capture, AVANT l'app. Restent libres : les champs, les cases, les étiquettes, les listes, et tout contrôle
//    marqué `data-repete`, une touche du pavé de « Compléter », un pas « + / − » (un seul signe affiché) : ils se touchent plusieurs fois de suite. Ni le clavier (`detail` 0) ni
//    un clic fabriqué par le code ne sont concernés.
//
//  Rien n'est retiré : aucune confirmation, aucun garde-fou. Le double clic en fait MOINS, le rattrapage refait le geste que le
//  vendeur a fait. `__vrmSansRattrapage` / `__vrmSansGardeDouble` (banc seulement, ses MUTATIONS) éteignent l'une ou l'autre.
// ════════════════════════════════════════════════════════════════════════════
import { actionnable, signature } from './toucherJuste.js';

export const BOUGE_MAX_PX = 8;
export const DOUBLE_DOIGT_MS = 350;
export const DOUBLE_DOIGT_PX = 24;
// Le second APPUI d'un double clic de souris : ≤ 500 ms et ≤ 6 px après le clic d'avant (le seuil du double clic des systèmes).
export const DOUBLE_SOURIS_MS = 500;
export const DOUBLE_SOURIS_PX = 6;
// Ce qui se touche plusieurs fois de suite par nature : jamais arrêté, jamais rattrapé (le navigateur s'en charge).
const LIBRE = 'input, select, textarea, label, option, [contenteditable=""], [contenteditable="true"], [role="spinbutton"], [role="slider"], [data-repete]';
// Un pas « + / − » (un seul signe pour nom affiché) et les touches d'un pavé (« Compléter ») se touchent plusieurs fois de suite.
const PAS = /^[+−–-]$/;
const REPETE = '[data-repete], [data-cp-touche], [data-cm-zoom]';
export const libre = (el) => {
  try {
    if (!el || !el.closest) return false;
    if (el.closest(LIBRE) || el.closest(REPETE)) return true;
    const b = actionnable(el);
    return !!(b && PAS.test(String(b.textContent || '').trim()));
  } catch (_) { return false; }
};
const grise = (el) => !!(el && (el.disabled || el.getAttribute('aria-disabled') === 'true' || el.closest('[inert]')));
const signaler = (nom) => { try { window.dispatchEvent(new CustomEvent(nom)); } catch (_) { /* rien */ } };

// Le contrôle à refaire après un relâché sans clic : le nœud appuyé encore là, sinon le même redessiné sous la souris.
export function controleARefaire(appui, doc, x, y) {
  if (!appui || !appui.el || !appui.sig) return null;
  const sous = actionnable(doc.elementFromPoint(x, y));
  if (sous && sous !== appui.el && signature(sous) === appui.sig && !grise(sous)) return sous;
  if (appui.el.isConnected && !grise(appui.el) && signature(appui.el) === appui.sig && (!sous || !appui.el.contains(sous))) return appui.el;
  return null;
}

// Le second clic d'un double clic ? (`dernier` : le clic d'avant de cette personne, { t, x, y }.)
export function secondClic(e, dernier, now) {
  if (!e || e.detail === 0) return false;
  if (e.pointerType !== 'touch' && e.detail >= 2) return true;
  // Le clic d'un toucher déjà compté à son relâché (même `pointerId`) n'est pas un second toucher : c'est le même geste.
  if (e.pointerType === 'touch' && dernier && dernier.pid != null && e.pointerId === dernier.pid) return false;
  if (e.pointerType === 'touch' && dernier && now - dernier.t <= DOUBLE_DOIGT_MS && Math.hypot(e.clientX - dernier.x, e.clientY - dernier.y) <= DOUBLE_DOIGT_PX) return true;
  return false;
}

let pose = false;
export function poserClicsSurs(cible = typeof window !== 'undefined' ? window : null) {
  if (!cible || pose) return;
  pose = true;
  const doc = cible.document;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  // L'instant d'un geste est celui du GESTE (`e.timeStamp`, posé par le navigateur quand le doigt ou la souris a agi), pas celui où
  // la page a pu le traiter : après le premier toucher l'écran se redessine, le second toucher (90 ms plus tard sous le doigt)
  // n'est traité qu'une seconde après — mesuré au banc app-chaque-clic (touchers à 89 ms, traités à 957 ms d'écart). Les deux
  // instants comparés viennent tous deux d'événements : même origine.
  const quand = (e) => (e && typeof e.timeStamp === 'number' && e.timeStamp > 0 ? e.timeStamp : now());
  const etat = { rattrapes: 0, doubles: 0, appuisArretes: 0 };
  try { cible.__vrmClicsSurs = etat; } catch (_) {}
  let appui = null, attendu = null, dernierDoigt = null, dernierClic = null, appuiDoigt = null;

  // ── <clic-garde-regle> ──
  cible.addEventListener('pointerdown', (e) => {
    // <double-envoi-regle> Le second APPUI d'un double clic est arrêté lui aussi : un menu, une bulle qui se ferment « au toucher
    // dehors » (écouteur `pointerdown` en capture) se refermaient au second appui, avant même son clic.
    const d = dernierClic;
    if (e.isTrusted && d && d.type === e.pointerType && !cible.__vrmSansGardeDouble && !libre(e.target)) {   // n'importe où : le fond d'une feuille à peine ouverte aussi
      const doigt = e.pointerType === 'touch';
      if (quand(e) - d.t <= (doigt ? DOUBLE_DOIGT_MS : DOUBLE_SOURIS_MS) && Math.hypot(e.clientX - d.x, e.clientY - d.y) <= (doigt ? DOUBLE_DOIGT_PX : DOUBLE_SOURIS_PX)) {
        e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation();
        appui = null; appuiDoigt = null;
        etat.appuisArretes++;
        signaler('vrm:appui-arrete');
        return;
      }
    }
    // Le doigt sur un contrôle : son relâché compte comme un toucher même si aucun clic ne suit (plus bas).
    if (e.isTrusted && e.pointerType === 'touch') { const c = actionnable(e.target); appuiDoigt = c && !libre(e.target) ? { pid: e.pointerId } : null; }
    if (!e.isTrusted || e.pointerType === 'touch' || e.button !== 0) { appui = null; return; }
    const el = actionnable(e.target);
    appui = el && !libre(el) ? { el, sig: signature(el), x: e.clientX, y: e.clientY } : null;
  }, { capture: true });
  cible.addEventListener('pointerup', (e) => {
    // <double-envoi-regle> Un toucher qui agit AU RELÂCHÉ (la poignée d'une feuille la ferme au `pointerup`, la feuille part avec
    // le pointeur capturé : aucun clic ne suit) compte comme un toucher : le second, 90 ms après, tombait sur ce qu'il y avait
    // dessous et l'ouvrait (banc app-chaque-clic, « Glisser vers le bas pour fermer »).
    const ad = appuiDoigt; appuiDoigt = null;
    if (ad && e.isTrusted && e.pointerType === 'touch' && ad.pid === e.pointerId) {
      const t = quand(e);
      dernierDoigt = { t, x: e.clientX, y: e.clientY, pid: e.pointerId };
      dernierClic = { t, x: e.clientX, y: e.clientY, type: 'touch', pid: e.pointerId };
    }
    const a = appui; appui = null;
    if (!a || !e.isTrusted || e.pointerType === 'touch' || cible.__vrmSansRattrapage) return;
    if (Math.hypot(e.clientX - a.x, e.clientY - a.y) > BOUGE_MAX_PX) return;   // il a glissé hors du bouton : il renonce
    const sous = actionnable(doc.elementFromPoint(e.clientX, e.clientY));
    if (a.el.isConnected && sous && (sous === a.el || a.el.contains(sous))) return;   // le cas de tous les jours : le navigateur clique
    const el = controleARefaire(a, doc, e.clientX, e.clientY);
    if (!el) return;
    attendu = el;
    // Le clic du navigateur part dans la même tâche que le relâché : s'il est arrivé sur ce contrôle, rien n'est refait.
    setTimeout(() => {
      const r = attendu; attendu = null;
      if (!r || !r.isConnected || grise(r)) return;
      etat.rattrapes++;
      try { r.click(); } catch (_) { /* rien */ }
      signaler('vrm:clic-rattrape');
    }, 0);
  }, { capture: true, passive: true });

  // ── <double-envoi-regle> (et le clic arrivé, qui dispense de rattraper) ──
  cible.addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    if (attendu && (e.target === attendu || (attendu.contains && attendu.contains(e.target)))) attendu = null;
    if (e.detail === 0) return;
    const t = quand(e);
    const second = secondClic(e, dernierDoigt, t);
    if (e.pointerType === 'touch') dernierDoigt = second ? null : { t, x: e.clientX, y: e.clientY, pid: e.pointerId };
    // Seulement après un clic sur un CONTRÔLE : un double clic sur du texte sélectionne toujours un mot.
    // (Le clic d'un toucher déjà compté à son relâché garde ce compte : le contrôle a pu partir sous le doigt.)
    const memeToucher = e.pointerType === 'touch' && dernierClic && dernierClic.pid != null && dernierClic.pid === e.pointerId;
    if (!memeToucher) dernierClic = second || !actionnable(e.target) || libre(e.target) ? null : { t, x: e.clientX, y: e.clientY, type: e.pointerType || 'mouse', pid: e.pointerId };
    if (!second || cible.__vrmSansGardeDouble || libre(e.target)) return;
    e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation();
    attendu = null;
    etat.doubles++;
    signaler('vrm:double-arrete');
  }, { capture: true });
}
