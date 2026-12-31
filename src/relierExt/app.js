// (31 déc., v18-relier-ext) L'app REPREND les liens posés dans le panneau de l'extension (`vrm_liens_ext`, src/relierExt/deltas.js) :
// par SES écritures (`_ecrivainVrm`, `ecrireOps` : tout relu d'abord, une lecture ratée n'écrit rien), puis la date du dernier lien
// repris (`vrm_liens_ext_lu`, dans `main`) — un lien repris ne revient jamais. Module chargé à la demande.
import { AUTH, SUPABASE_URL, isCloudReady, load, save, sbAuth, _ecrivainVrm, emettreClesRelues } from '../App.jsx';
import { ecrireOps } from '../gesteAnnulable.js';
import { LIGNE_LIENS_EXT, CLE_LIENS_LU, liensARependre } from './deltas.js';

export async function reprendreLiensPanneau({ owner, lireLigne, lire, ecrire, lu, poserLu }) {
  if (!owner) return { ecrit: 0 };
  let l; try { l = await lireLigne(); } catch (_) { l = undefined; }
  if (!Array.isArray(l) || !l[0] || !l[0].l) return { ecrit: 0 };
  const cles = ['vinted_annonce_numeros', 'vinted_sale_overrides', 'vrm_fiches_neuves'], v = {};
  for (const k of cles) { let x; try { x = await lire(k); } catch (_) { x = undefined; } if (x === undefined) return { ecrit: 0, raison: 'lecture' }; v[k] = x || {}; }
  const r = liensARependre({ lu, fiches: v.vinted_annonce_numeros, ventes: v.vinted_sale_overrides, neuves: v.vrm_fiches_neuves }, { l: l[0].l });
  if (!(r.at > (Number(lu) || 0))) return { ecrit: 0 };
  if (r.ops.length) { const w = await ecrireOps({ ops: r.ops, sens: 'apres', lire, ecrire }); if (!w || w.ok === false || !w.ecrit) return { ecrit: 0, raison: 'ecriture' }; }
  poserLu(r.at);
  return { ecrit: r.ops.length, cles: [...new Set(r.ops.map((o) => o.k))] };
}
let _enVol = null;
export const reprendreLiensExt = () => _enVol || (_enVol = (async () => {
  if (!isCloudReady()) return { ecrit: 0 };
  const owner = (AUTH.user && AUTH.user.id) || '';
  const r = await reprendreLiensPanneau({ owner, lu: Number(load(CLE_LIENS_LU, 0)) || 0, poserLu: (at) => save(CLE_LIENS_LU, at),
    lireLigne: async () => { const x = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${LIGNE_LIENS_EXT}&owner=eq.${encodeURIComponent(owner)}&select=l:data->l`, { headers: sbAuth(), cache: 'no-store' }); return x.ok ? x.json() : undefined; },
    lire: (k) => _ecrivainVrm.lire(k), ecrire: (k, val) => _ecrivainVrm.ecrire(k, val) });
  if (r.ecrit) { try { emettreClesRelues(r.cles); } catch (_) {} }
  return r;
})().catch(() => ({ ecrit: 0 })).finally(() => { _enVol = null; }));
