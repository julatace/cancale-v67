// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// LIRE LES VRAIS CHOIX DE VINTED (20 déc., catalogue-vinted) — ce que l'extension a capté de SA page vinted.fr :
//   · `vinted_catalogue_marques` : les marques vues (la liste grandit ; jamais dite complète), et si la recherche est apprise ;
//   · `vinted_champs_{catégorie}` : le schéma d'UNE catégorie (chaque attribut, obligatoire ou non, SES valeurs) ;
//   · `vinted_listes.couleurs` : la liste des couleurs de Vinted (5.409).
// Trois états partout : { … } lu · { jamais: true } (rien de capté : la fiche dit quel site ouvrir) · null (lecture ratée, « pas su »).
// Projections seulement (§4.4) ; les marques ne sont relues que si leur date a changé (gardées sur l'appareil).
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const app = () => import('../App.jsx');
const CLE_MARQUES = 'vrm_vinted_marques';
async function base(M) {
  let A = {}; try { A = await app(); } catch (_) { A = {}; }
  const m = { ...A, ...(M || {}) };
  return { url: m.SUPABASE_URL || '', auth: typeof m.sbAuth === 'function' ? m.sbAuth : () => ({}), vmrCmd: typeof m.vmrCmd === 'function' ? m.vmrCmd : null, extSait: typeof m.extSait === 'function' ? m.extSait : null };
}
async function lire(B, q) {
  try { const r = await fetch(`${B.url}/rest/v1/app_data?${q}`, { headers: B.auth() }); if (!r.ok) return null; const j = await r.json(); return Array.isArray(j) ? j : null; } catch (_) { return null; }
}
let _marques = null;
export async function lireMarquesVinted(M, { forcer = false } = {}) {
  const B = await base(M);
  const l = await lire(B, 'id=eq.vinted_catalogue_marques&select=at:data->>at,n:data->>n,a:data->adresse');
  if (!l) return _marques || null;
  if (!l[0] || !l[0].at) return { jamais: true };
  const at = String(l[0].at), appris = !!(l[0].a && l[0].a.chemin);
  if (!forcer && _marques && _marques.at === at) return { ..._marques, appris };
  let garde = null; try { garde = JSON.parse(localStorage.getItem(CLE_MARQUES) || 'null'); } catch (_) { garde = null; }
  if (!forcer && garde && garde.at === at && garde.marques && typeof garde.marques === 'object') return (_marques = { marques: garde.marques, n: Object.keys(garde.marques).length, at, appris });
  const l2 = await lire(B, 'id=eq.vinted_catalogue_marques&select=m:data->marques');
  if (!l2) return _marques || null;
  const marques = l2[0] && l2[0].m && typeof l2[0].m === 'object' && !Array.isArray(l2[0].m) ? l2[0].m : {};
  try { localStorage.setItem(CLE_MARQUES, JSON.stringify({ at, marques })); } catch (_) {}
  return (_marques = { marques, n: Object.keys(marques).length, at, appris });
}
const _champs = {};
export async function lireChampsVinted(M, catalogId) {
  const id = String(catalogId || '');
  if (!/^\d{1,9}$/.test(id)) return null;
  if (_champs[id]) return _champs[id];
  const B = await base(M);
  const l = await lire(B, `id=eq.vinted_champs_${id}&select=at:data->>at,c:data->champs`);
  if (!l) return null;
  if (!l[0] || !Array.isArray(l[0].c)) return { jamais: true };
  return (_champs[id] = { champs: l[0].c, at: String(l[0].at || '') });
}
export async function lireCouleursVinted(M) {
  const B = await base(M);
  const l = await lire(B, 'id=eq.vinted_listes&select=c:data->couleurs');
  if (!l) return null;
  return l[0] && l[0].c && typeof l[0].c === 'object' && !Array.isArray(l[0].c) ? l[0].c : {};
}
// SA frappe : la recherche apprise, rejouée par l'extension (budget de lecture). Rend { marques: [{ id, t }] } · { raison } · null.
export async function chercherMarquesExtension(M, q) {
  const B = await base(M);
  if (!B.vmrCmd || !B.extSait || B.extSait('cataloguechamps') !== 'ok') return null;
  let r = null; try { r = await B.vmrCmd({ cmd: 'marquesVintedChercher', q: String(q || '').slice(0, 40) }, 30000); } catch (_) { r = null; }
  if (!r) return null;
  if (r.accepte && Array.isArray(r.marques)) return { marques: r.marques.filter((x) => x && Number(x.id) > 0 && typeof x.t === 'string') };
  return { raison: String(r.raison || ''), code: String(r.code || '') };
}
export const __oublierCatalogueVinted = () => { _marques = null; for (const k of Object.keys(_champs)) delete _champs[k]; };
