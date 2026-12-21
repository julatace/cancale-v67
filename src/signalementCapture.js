// ── LA CAPTURE DE L'ÉCRAN POUR « SIGNALER UN PROBLÈME » (21 déc., lot emails-signaler) ─────────────────────────────────
// Une vraie image de ce que la personne voit, prise DANS son navigateur (html-to-image, MIT, aucun service, aucune clé —
// CLAUDE.md §2.9), au moment où elle ouvre « Signaler un problème ». Récit : docs/passation/2026-12-21-emails-signaler.md.
// ⚠️ ELLE VOIT L'IMAGE AVANT L'ENVOI et peut la retirer (une case, cochée par défaut) : rien ne part sans qu'elle l'ait vue.
// ⚠️ CE QUI EST RETIRÉ AVANT MÊME L'APERÇU : tout ce que l'app marque sensible (`.vrm-sensible`, `[data-stream-type]` :
//    pseudos des acheteurs, comptes, adresses du mode stream) et tout champ de mot de passe n'est PAS copié dans l'image
//    (le filtre du clone : ni flou réversible, ni rectangle peint après coup qu'un défilement intérieur décalerait).
//    La feuille « Signaler » elle-même n'est pas dans l'image. Limite connue : une liste défilée À L'INTÉRIEUR d'un
//    conteneur est dessinée depuis son haut (html-to-image ne recopie pas ce défilement) ; la fenêtre, elle, est suivie.
// ⚠️ JAMAIS PLUS LOURD QUE `CAPTURE_MAX` (api/_lib/signalement.js) : JPEG, qualité puis taille réduites jusqu'à tenir ;
//    sinon `null` (« pas prise », dit). Les polices ne sont pas redemandées ; une image d'un autre site que le
//    navigateur refuse de relire devient un gris (elle ne fait pas échouer la capture). Rien n'est envoyé à un tiers.
// Trois états (§5) : la promesse rend une image (data URL), ou `null` (pas prise, et pourquoi n'est pas une donnée).
import { CAPTURE_MAX } from '../api/_lib/signalement.js';

export const SELECTEUR_SENSIBLE = '.vrm-sensible, [data-stream-type], input[type="password"], [data-capture-masque]';
// Un pixel gris : ce qui remplace une image qu'on ne peut pas lire sans la redemander à un autre site.
const GRIS = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mOsrwcAAc8BCBAz7GsAAAAASUVORK5CYII=';
const DELAI_MS = 8000;

export const estSensible = (n) => !!(n && n.nodeType === 1 && n.matches && n.matches(SELECTEUR_SENSIBLE));
const estFeuilleSignaler = (n) => !!(n && n.nodeType === 1 && n.classList && n.classList.contains('vrm-fs-cadre') && n.querySelector && n.querySelector('[data-feuille-signaler]'));

// (21 déc.) Ce qu'on ne voit pas n'est pas recopié : html-to-image recopie TOUS les styles calculés de chaque nœud ; sur
// un écran long (Réglages, une liste de 1 000 articles) le clone du corps entier bloquait la page jusqu'à la faire tomber
// (mesuré par le banc signaler-capture : onglet planté). Un élément non rendu (`display:none`) ou entièrement hors de la
// fenêtre (marge de 40 px) est sauté avec tout ce qu'il contient ; `display:contents` n'a pas de boîte, il est gardé.
export const horsDeVue = (n, l, h) => {
  if (!n || n.nodeType !== 1 || !n.getBoundingClientRect) return false;
  if (!n.getClientRects().length) { try { return getComputedStyle(n).display !== 'contents'; } catch (_) { return false; } }
  const r = n.getBoundingClientRect(), m = 40;
  return r.bottom < -m || r.right < -m || r.top > h + m || r.left > l + m;
};

// La capture : une image JPEG (data URL) ≤ CAPTURE_MAX, ou null.
export async function captureEcran({ doc = (typeof document !== 'undefined' ? document : null), win = (typeof window !== 'undefined' ? window : null), lib = null } = {}) {
  if (!doc || !win || !doc.body) return null;
  try {
    const { toCanvas } = lib || await import('html-to-image');
    const l = Math.round(win.innerWidth), h = Math.round(win.innerHeight);
    const fond = getComputedStyle(doc.body).backgroundColor || '#111';
    const travail = toCanvas(doc.body, {
      width: l, height: h, pixelRatio: 1, cacheBust: false, skipFonts: true, imagePlaceholder: GRIS, backgroundColor: fond,
      style: { transform: `translate(${-Math.round(win.scrollX || 0)}px, ${-Math.round(win.scrollY || 0)}px)`, transformOrigin: '0 0' },
      filter: (n) => !estFeuilleSignaler(n) && !estSensible(n) && !(n && n.tagName === 'IFRAME') && !horsDeVue(n, l, h),
    });
    const delai = new Promise((r) => setTimeout(() => r(null), DELAI_MS));
    const c = await Promise.race([travail, delai]);
    if (!c || !c.getContext) { pasPrise(win, c ? 'forme' : 'delai'); return null; }
    // Tenir sous la borne : qualité puis taille.
    for (const [q, k] of [[0.72, 1], [0.55, 1], [0.5, 0.75], [0.45, 0.5]]) {
      let src = c;
      if (k < 1) { src = doc.createElement('canvas'); src.width = Math.round(c.width * k); src.height = Math.round(c.height * k); src.getContext('2d').drawImage(c, 0, 0, src.width, src.height); }
      const url = src.toDataURL('image/jpeg', q);
      if (url.length <= CAPTURE_MAX && /^data:image\/jpeg;base64,/.test(url)) return url;
    }
    pasPrise(win, 'trop-lourde'); return null;
  } catch (e) { pasPrise(win, String((e && (e.message || e.type)) || e || 'erreur').slice(0, 120)); return null; }
}
// Pourquoi la capture n'a pas été prise : une ligne dans la console (pour un banc ou un dépannage), rien d'envoyé.
function pasPrise(win, raison) { try { win.console.info('[vrm] capture pas prise :', raison); } catch (_) {} }
