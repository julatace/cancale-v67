// « TOUT ARRÊTER » à l'écran (1er janv. 2027) : l'état commun et SON toucher. Règle : src/arretTout.js.
import React from 'react';
import { load, save, vmrCmd, onCloudReady } from './App.jsx';
import { CLE_DISCRETION } from './discretion.js';
import { CLE_SECURITE } from './securiteComptes.js';
import { useLignesActions } from './JaugeActions.jsx';
import { etatArret, arretEcrit, lignesArret, noterLignesArret } from './arretTout.js';

const cle = (k) => { const v = load(k, null); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; };
export const etatArretLu = (rows) => etatArret({ discretion: cle(CLE_DISCRETION), securite: cle(CLE_SECURITE), rows: Array.isArray(rows) ? rows : lignesArret() });

// Le SEUL endroit de l'app qui pose ou lève « Tout arrêter ». Rend la réponse de l'extension d'ici (null : pas d'extension).
export async function poserArretTout(on, { vacances = false, rows = null } = {}) {
  const w = arretEcrit({ discretion: cle(CLE_DISCRETION), securite: cle(CLE_SECURITE), rows: Array.isArray(rows) ? rows : lignesArret() }, on, { vacances });
  save(CLE_SECURITE, w.securite); save(CLE_DISCRETION, w.discretion);
  try { return await vmrCmd({ cmd: 'toutArreter', on: on === true }); } catch (_) { return null; }
}

export function useArretTout() {
  const [rows] = useLignesActions('', true);
  React.useEffect(() => { if (noterLignesArret(rows)) try { window.dispatchEvent(new Event('vrm:arret')); } catch (_) {} }, [rows]);
  const [, redire] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => {
    const f = (e) => { const k = e && e.detail && e.detail.k; if (!k || k === CLE_DISCRETION || k === CLE_SECURITE) redire(); };
    window.addEventListener('vrm:save', f);
    const fin = onCloudReady(redire);
    return () => { window.removeEventListener('vrm:save', f); if (typeof fin === 'function') fin(); };
  }, []);
  const poser = React.useCallback((on, o) => poserArretTout(on, o), []);
  return [etatArretLu(rows), poser];
}
