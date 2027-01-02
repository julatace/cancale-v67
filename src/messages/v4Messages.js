// ── src/messages/v4Messages.js — Messages, Favoris, E-mails et Retours au dessin v4 (9 déc., maquettes 19–22 et 46 validées) ──
// Julien : « fais exactement ça », « enlève les textes de merde », « que le chargement ne fasse pas bouger les boutons ».
// `useTelephoneV4()` : vrai au téléphone (≤ 759 px, la même limite que src/natif/v4.css) — l'écran y montre SEULEMENT ce que la
// maquette montre ; le reste d'hier passe dans la feuille du « ⋯ » (rien n'est perdu). À l'ordinateur, rien ne change.
import React from 'react';
import { zoneAuDessusDuClavier, suivreClavier } from '../clavierVisible.js';
import { MQ_TELEPHONE } from '../coque.js';   // (17 déc., tablette) LA règle de coque, src/coque.js
// (10 déc., budget de vitesse) La feuille de la liste (src/natif/v4-messages.css) n'est plus importée ici (ce module part au
// démarrage, par Agir et Comptabilité) : l'écran FilsTous, chargé à la demande, l'importe et elle arrive AVEC lui. Celle d'une
// conversation (src/natif/v4-conversation.css) se demande à l'ouverture ; `AvecCssConversationV4` attend qu'elle soit là pour
// dessiner la conversation (aucun éclair sans style, rien ne bouge). Une seule promesse ; ratée, la suivante réessaie.
let promesseConv = null, convPret = false;
export function chargerCssConversationV4() {
  // (23 déc., messages-design) + la conversation plus claire (src/messages/messages-clair-conv.css), APRÈS la v4 (même couche).
  if (!promesseConv) promesseConv = import('../natif/v4-conversation.css').then(() => import('./messages-clair-conv.css')).then(() => { convPret = true; }, () => { promesseConv = null; convPret = true; });
  return promesseConv;
}
// (23 déc., messages-design) Le CLAVIER de l'iPhone réduit la zone visible (`visualViewport`), pas la fenêtre : tant qu'une
// conversation est montée, sa hauteur et son décalage sont posés sur la racine (`--vrm-vv-h`, `--vrm-vv-y`) ; le panneau du téléphone
// les suit (messages-clair-conv.css) — le champ reste au-dessus du clavier, rien n'est masqué. Plusieurs conversations : un compteur.
let vvMontees = 0, vvArret = null;
function suivreZoneVisible() {
  vvMontees += 1;
  if (vvMontees > 1 || typeof window === 'undefined') return;
  // (2 janv.) SEULEMENT tant que le clavier est là (src/clavierVisible.js) ; sinon la conversation prend tout l'écran (100dvh).
  const racine = document.documentElement;
  const oter = () => { racine.style.removeProperty('--vrm-vv-h'); racine.style.removeProperty('--vrm-vv-y'); };
  const arreter = suivreClavier(() => { const z = zoneAuDessusDuClavier(); if (!z) { oter(); return; } racine.style.setProperty('--vrm-vv-h', z.h + 'px'); racine.style.setProperty('--vrm-vv-y', z.y + 'px'); });
  vvArret = () => { arreter(); oter(); };
}
function lacherZoneVisible() { vvMontees = Math.max(0, vvMontees - 1); if (!vvMontees && vvArret) { vvArret(); vvArret = null; } }
export function AvecCssConversationV4({ children }) {
  React.useEffect(() => { suivreZoneVisible(); return lacherZoneVisible; }, []);
  const [pret, poserPret] = React.useState(convPret);
  React.useEffect(() => { if (pret) return undefined; let vivant = true; chargerCssConversationV4().then(() => { if (vivant) poserPret(true); }); return () => { vivant = false; }; }, [pret]);
  return pret ? children : null;
}

const REQUETE = MQ_TELEPHONE;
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
