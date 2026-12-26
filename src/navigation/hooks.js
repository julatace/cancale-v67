// ── src/navigation/hooks.js — les lecteurs React des espaces (23 déc. 2026, navigation « comme Boursorama ») ─────────────────────
// · useSitesN1()      les sites du niveau 1 (prouvés ET ouverts : `contexteOnglets().sites`, posé par App.jsx `useSitesBarre`) ;
//                     null = pas su (aucun espace : rien n'est promis sans preuve).
// · useBarres(o)      SA barre (`vrm_barres`, réglage du compte synchronisé) : { brut, poser({ appareil, barre, ids }) } — le même
//                     chemin que src/ongletsChoix.js `useOngletsChoix` (mémoire de la page, `vrm:save`, `storage`, `onCloudReady`).
// · useEspacePage()   l'espace posé par la coque (`vrm:espace`) — pour les lecteurs hors de la coque (tête, rond Messages).
import React from 'react';
import { contexteOnglets } from '../ongletsChoix.js';
import { CLE_BARRES, barresPlusRecentes, poserBarre, lireEspacePage } from './espaces.js';

export function useSitesN1() {
  const [s, setS] = React.useState(() => contexteOnglets().sites);
  React.useEffect(() => { const f = () => setS(contexteOnglets().sites); f(); window.addEventListener('vrm:onglets-contexte', f); return () => window.removeEventListener('vrm:onglets-contexte', f); }, []);
  return s;
}

// (23 déc.) Les sites déjà prouvés pendant que d'autres lectures ne sont pas revenues (`auMoins`, src/ongletsChoix.js).
export function useSitesAuMoins() {
  const [s, setS] = React.useState(() => contexteOnglets().auMoins);
  React.useEffect(() => { const f = () => setS(contexteOnglets().auMoins); f(); window.addEventListener('vrm:onglets-contexte', f); return () => window.removeEventListener('vrm:onglets-contexte', f); }, []);
  return s;
}
let memoire = null;
export function useBarres(o) {
  const lire = React.useCallback(() => { let v = null; try { v = o ? o.load(CLE_BARRES, null) : null; } catch (_) { v = null; } return barresPlusRecentes(memoire, v); }, [o]);
  const [brut, setBrut] = React.useState(lire);
  const ref = React.useRef(brut); ref.current = brut;
  const relire = React.useCallback(() => setBrut((cur) => barresPlusRecentes(cur, lire())), [lire]);
  React.useEffect(() => (o && o.onCloudReady ? o.onCloudReady(relire) : undefined), [o, relire]);
  React.useEffect(() => {
    const f = (e) => { if (!e || !e.detail || e.detail.k === CLE_BARRES) relire(); };
    const g = (e) => { if (!e || e.key == null || String(e.key).endsWith(CLE_BARRES)) relire(); };
    window.addEventListener('vrm:save', f); window.addEventListener('storage', g); window.addEventListener('vrm:barres', relire);
    return () => { window.removeEventListener('vrm:save', f); window.removeEventListener('storage', g); window.removeEventListener('vrm:barres', relire); };
  }, [relire]);
  const poser = React.useCallback(({ appareil, barre, ids, sites }) => {
    if (!o) return;
    const r = poserBarre(barresPlusRecentes(ref.current, lire()), { appareil, barre, ids, sites });
    ref.current = r; memoire = r; setBrut(r);
    try { o.save(CLE_BARRES, r); } catch (_) { /* l'écriture ratée garde le choix à l'écran ; il repartira au prochain geste */ }
    try { window.dispatchEvent(new Event('vrm:barres')); } catch (_) { /* rien */ }
  }, [o, lire]);
  return { brut, poser };
}

export function useEspacePage() {
  const [p, setP] = React.useState(lireEspacePage);
  React.useEffect(() => { const f = () => setP(lireEspacePage()); f(); window.addEventListener('vrm:espace', f); return () => window.removeEventListener('vrm:espace', f); }, []);
  return p;
}
