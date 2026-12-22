// ── src/plateformes/choix.js — LA PRÉSENCE CHOISIE PAR ÉCRAN (22 déc. 2026) ──────────────────────────────────────────────────
// « Sur ce site, même ailleurs » ou « Uniquement sur ce site », et la case de « Où sont mes articles » ouverte. Une commodité de
// CE lecteur (localStorage, try/catch : un navigateur sans stockage marche, rien n'est retenu) — jamais une donnée. Le choix du
// SITE lui-même reste celui de toujours (src/natif/FiltrePlateformes.jsx `useFiltreSites`, retenu par écran et pour le compte).
import React from 'react';

export const PRESENCE_DEFAUT = Object.freeze({ mode: 'aussi', cas: '' });
const cle = (ecran) => 'vrm_presence_' + ecran;
const propre = (v) => ({ mode: v && v.mode === 'seul' ? 'seul' : 'aussi', cas: v && typeof v.cas === 'string' && /^[a-z+]{3,60}$/.test(v.cas) ? v.cas : '' });
export function lirePresence(ecran) { try { return propre(JSON.parse(localStorage.getItem(cle(ecran)) || 'null')); } catch (_) { return { ...PRESENCE_DEFAUT }; } }
const EVT = 'vrm:presence';
export function usePresence(ecran) {
  const [v, setV] = React.useState(() => lirePresence(ecran));
  React.useEffect(() => {
    const f = (e) => { if (e && e.detail === ecran) setV(lirePresence(ecran)); };
    window.addEventListener(EVT, f);
    return () => window.removeEventListener(EVT, f);
  }, [ecran]);
  const poser = React.useCallback((p) => {
    const n = propre({ ...lirePresence(ecran), ...(p || {}) });
    setV(n);
    try { localStorage.setItem(cle(ecran), JSON.stringify(n)); } catch (_) { /* rien : le choix vit le temps de la page */ }
    try { window.dispatchEvent(new CustomEvent(EVT, { detail: ecran })); } catch (_) { /* rien */ }
  }, [ecran]);
  return [v, poser];
}
