// ── src/messages/v4Messages.js — Messages, Favoris, E-mails et Retours au dessin v4 (9 déc., maquettes 19–22 et 46 validées) ──
// Julien : « fais exactement ça », « enlève les textes de merde », « que le chargement ne fasse pas bouger les boutons ».
// `useTelephoneV4()` : vrai au téléphone (≤ 759 px, la même limite que src/natif/v4.css) — l'écran y montre SEULEMENT ce que la
// maquette montre ; le reste d'hier passe dans la feuille du « ⋯ » (rien n'est perdu). À l'ordinateur, rien ne change.
import React from 'react';
import '../natif/v4-messages.css';

const REQUETE = '(max-width: 759px)';
const abonner = (fn) => { try { const m = window.matchMedia(REQUETE); m.addEventListener('change', fn); return () => m.removeEventListener('change', fn); } catch (_) { return () => {}; } };
const lire = () => { try { return window.matchMedia(REQUETE).matches; } catch (_) { return false; } };
export function useTelephoneV4() { return React.useSyncExternalStore(abonner, lire, () => false); }

// Une vue poussée DANS un onglet (Favoris dans Messages) : son titre dans la barre (`vrm:titre-v3`), le rond de retour la referme
// (`vrm:v4-retour`, annulé), le « ⋯ » ouvre SA feuille (`vrm:v4-plus`, annulé). `actif` faux : rien n'est pris.
export function useVuePousseeV4({ actif, tab, titre, onRetour, onPlus }) {
  const ref = React.useRef({ onRetour, onPlus });
  ref.current = { onRetour, onPlus };
  React.useEffect(() => {
    if (!actif) return undefined;
    try { window.dispatchEvent(new CustomEvent('vrm:titre-v3', { detail: { tab, titre } })); } catch (_) {}
    const r = (e) => { if (e && e.detail && e.detail.tab === tab && !e.defaultPrevented && ref.current.onRetour) { e.preventDefault(); ref.current.onRetour(); } };
    const p = (e) => { if (e && e.detail && e.detail.tab === tab && !e.defaultPrevented && ref.current.onPlus) { e.preventDefault(); ref.current.onPlus(); } };
    window.addEventListener('vrm:v4-retour', r); window.addEventListener('vrm:v4-plus', p, true);
    return () => {
      window.removeEventListener('vrm:v4-retour', r); window.removeEventListener('vrm:v4-plus', p, true);
      try { window.dispatchEvent(new CustomEvent('vrm:titre-v3', { detail: null })); } catch (_) {}
    };
  }, [actif, tab, titre]);
}
