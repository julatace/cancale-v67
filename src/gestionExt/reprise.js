import { gestesARependre, LIGNE_EXT, CLE_LU } from './deltas.js';

// Reprendre les gestes du panneau : le registre et les réglages de l'app passent à ce qu'IL a posé, une fois (`vrm_gestion_ext_lu`).
export async function reprendreGestesPanneau({ ctx, load, save }) {
  const c = ctx(); if (!c.owner) return [];
  let l; try { const r = await fetch(`${c.url}/rest/v1/app_data?id=eq.${LIGNE_EXT}&owner=eq.${encodeURIComponent(c.owner)}&select=d:data->d,g:data->g`, { headers: c.entetes(), cache: 'no-store' }); if (!r.ok) return []; l = await r.json(); } catch (_) { return []; }
  if (!Array.isArray(l) || !l[0] || ctx().owner !== c.owner) return [];
  const { cles, at } = gestesARependre({ [CLE_LU]: load(CLE_LU, 0), vrm_urssaf_declare: load('vrm_urssaf_declare', {}) }, l[0]), K = Object.keys(cles);
  if (!K.length) return [];
  for (const k of K) save(k, cles[k]);
  save(CLE_LU, at);
  return K;
}
