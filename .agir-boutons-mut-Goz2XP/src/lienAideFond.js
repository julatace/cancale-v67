// ── LE LIEN DE L'AIDE : CE QUI VIT DANS LE MORCEAU APP (2 déc., main-vert) ───────────────────────────────────────────
// Sorti de src/LienAide.jsx (sans rien changer) pour que la page de l'aide et le réglage — l'interface — se chargent À LA
// DEMANDE (budget de vitesse) : l'app n'a besoin au démarrage que de lire le jeton de l'adresse, et la coque que de
// renvoyer la photo des colis tant qu'un lien est actif (`useLienAideAJour`). Le reste : src/LienAide.jsx.
import React from 'react';
import { projectionLienAide } from './lienAideProjection.js';
import { lirePhoto } from './journeeHorsLigne.js';
import { stockageCoffre, attendreCoffre } from './coffreHorsLigne.js';   // (1er déc., lot retraits-hors-ligne) la photo chiffrée

export const ROUTE = '/api/compte?mode=lien-aide';
export const PARAM_AIDE = 'aide';
export const CLE_ACTIFS = 'vrm_lien_aide_actifs';   // sur cet appareil : [{ id, exp }] — de quoi savoir s'il faut renvoyer la photo
export const appel = async (methode, corps, entetes = {}, q = '') => {
  try {
    const r = await fetch(ROUTE + q, { method: methode, headers: { ...(corps ? { 'Content-Type': 'application/json' } : {}), ...entetes }, ...(corps ? { body: JSON.stringify(corps) } : {}), cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    return { status: r.status, j: j || {} };
  } catch (_) { return { status: 0, j: {} }; }
};
export const lireActifs = () => { try { const l = JSON.parse(localStorage.getItem(CLE_ACTIFS) || '[]'); return Array.isArray(l) ? l.filter((x) => x && x.id && Number(x.exp) > Date.now()) : []; } catch (_) { return []; } };
export const ecrireActifs = (l) => { try { localStorage.setItem(CLE_ACTIFS, JSON.stringify(l)); } catch (_) {} };

export function useLienAideAJour(uid, entetes) {
  React.useEffect(() => {
    if (!uid) return undefined;
    let dernier = '';
    const envoyer = async () => {
      const actifs = lireActifs();
      if (!actifs.length) return;
      await attendreCoffre(uid);
      const photo = lirePhoto(uid, stockageCoffre(uid));
      if (!photo) return;
      const proj = projectionLienAide(photo);
      const sig = JSON.stringify(proj);
      if (sig === dernier) return;
      dernier = sig;
      for (const a of actifs) await appel('POST', { action: 'maj', id: a.id, projection: proj }, entetes());
    };
    const t = setInterval(envoyer, 5 * 60000);
    const f = () => { setTimeout(envoyer, 1500); };
    window.addEventListener('vrm:save', f);
    envoyer();
    return () => { clearInterval(t); window.removeEventListener('vrm:save', f); };
  }, [uid, entetes]);
}

export function jetonAideDeLAdresse() {
  try { const v = new URL(window.location.href).searchParams.get(PARAM_AIDE); return v && /^[A-Za-z0-9_-]{22}\.\d{13}\.[A-Za-z0-9_-]{43}$/.test(v) ? v : ''; } catch (_) { return ''; }
}

