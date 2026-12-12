// ── src/natif/modaleAccessible.js — les anciennes fenêtres modales, accessibles (28 nov., lot boutons-donnees) ─────────
// L'audit d'accessibilité du 28 nov. (O1, WCAG 2.1.2 / 2.4.3 / 4.1.2) : des fenêtres faites main (`<div position:fixed>` +
// voile) sans `role="dialog"`, sans `aria-modal`, sans piège de focus — au clavier ou au lecteur d'écran on se perdait sous le
// voile. Leur passage à `Feuille` (src/natif/Feuille.jsx) est l'objectif ; en attendant, CE crochet leur donne le même
// comportement que `Feuille`, sans toucher leur dessin :
//   · le focus ENTRE dans la fenêtre à l'ouverture (le 1er contrôle, sinon la fenêtre elle-même) ;
//   · Tab / Maj+Tab restent DEDANS (piège) ;
//   · Échap la ferme (si `onFermer`) ;
//   · à la fermeture, le focus revient à l'élément d'où elle a été ouverte.
// Usage : const ref = useModaleAccessible(onFermer);  <div ref={ref} role="dialog" aria-modal="true" aria-label="…">
import React from 'react';

const FOCALISABLES = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';
const visibles = (el) => [...el.querySelectorAll(FOCALISABLES)].filter((x) => x.getClientRects().length && !x.closest('[inert], [hidden]'));

// `refExterne` (12 déc., lot accessibilite) : la fenêtre a déjà sa ref (mesures, caméra) — le crochet s'y pose au lieu d'en créer une.
// `onFermer` nul : la fenêtre garde SA touche Échap (ex. le scanner : Échap efface d'abord le résultat, puis ferme).
// Le dernier élément qui a eu le focus : si le bouton qui ouvre la fenêtre est RETIRÉ dans le même rendu (la coque du téléphone
// redessine ses ronds quand le scanner s'ouvre), `document.activeElement` est déjà <body> quand la fenêtre se monte.
let dernierFocus = null;
if (typeof document !== 'undefined') { try { document.addEventListener('focusin', (e) => { dernierFocus = e.target; }, true); } catch (_) {} }

export function useModaleAccessible(onFermer, actif = true, refExterne = null) {
  const refPropre = React.useRef(null);
  const ref = refExterne || refPropre;
  const fermer = React.useRef(onFermer);
  fermer.current = onFermer;
  React.useEffect(() => {
    if (!actif || typeof document === 'undefined') return undefined;
    const el = ref.current; if (!el) return undefined;
    const actifAvant = document.activeElement;
    const avant = actifAvant && actifAvant !== document.body ? actifAvant : (dernierFocus && !el.contains(dernierFocus) ? dernierFocus : actifAvant);
    // Le nom de la fenêtre : celui posé par l'appelant, sinon son titre (le 1er titre, sinon la 1re ligne de texte).
    if (!el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby')) {
      const t = el.querySelector('h1, h2, h3, [data-titre-modale]');
      const nom = ((t && t.textContent) || (el.innerText || '').split('\n').find((x) => x.trim()) || '').trim().slice(0, 80);
      if (nom) el.setAttribute('aria-label', nom);
    }
    if (!el.contains(document.activeElement)) {
      const premier = visibles(el)[0];
      if (premier) { try { premier.focus({ preventScroll: true }); } catch (_) {} }
      else { if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1'); try { el.focus({ preventScroll: true }); } catch (_) {} }
    }
    const touche = (e) => {
      if (e.key === 'Escape' && fermer.current) { e.stopPropagation(); e.preventDefault(); fermer.current(); return; }
      if (e.key !== 'Tab') return;
      const xs = visibles(el); if (!xs.length) { e.preventDefault(); return; }
      const a = xs[0], z = xs[xs.length - 1];
      if (e.shiftKey && (document.activeElement === a || !el.contains(document.activeElement))) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && (document.activeElement === z || !el.contains(document.activeElement))) { e.preventDefault(); a.focus(); }
    };
    el.addEventListener('keydown', touche);
    return () => {
      el.removeEventListener('keydown', touche);
      // Rendre le focus : l'écran d'en dessous peut être encore caché une image ou deux (le scanner cache la coque jusqu'à
      // l'image suivante) — on réessaie (10 × 50 ms) tant que le focus n'a pas été posé ailleurs par quelqu'un d'autre.
      if (avant && typeof avant.focus === 'function') {
        // Le bouton redessiné entre-temps (la coque du téléphone remonte ses ronds) : le même, retrouvé par SES attributs data-*.
        const sel = [...(avant.attributes || [])].filter((a) => /^data-[a-z0-9-]+$/.test(a.name)).slice(0, 3).map((a) => `[${a.name}="${String(a.value).replace(/["\\]/g, '')}"]`).join('');
        const leBouton = () => {
          if (avant.isConnected) return avant;
          if (!sel) return null;
          try { return [...document.querySelectorAll(sel)].find((x) => x.getClientRects().length) || null; } catch (_) { return null; }
        };
        let essais = 0;
        const rendre = () => {
          const ici = document.activeElement;
          if (ici && ici !== document.body) return;
          const b = leBouton();
          if (b) { try { b.focus({ preventScroll: true }); } catch (_) {} }
          if ((!b || document.activeElement !== b) && ++essais < 10) setTimeout(rendre, 50);
        };
        setTimeout(rendre, 0);
      }
    };
  }, [actif]);
  return ref;
}
export default useModaleAccessible;

// Le même comportement en composant, pour une fenêtre rendue sous condition au milieu d'un grand écran (aucun crochet à
// poser en tête du composant) : <ModaleAccessible onFermer={f} label="…" style={…} onClick={f}>…</ModaleAccessible>.
export function ModaleAccessible({ onFermer, label = '', children, ...reste }) {
  const ref = useModaleAccessible(onFermer);
  return React.createElement('div', { ref, role: 'dialog', 'aria-modal': 'true', 'aria-label': label || undefined, ...reste }, children);
}
