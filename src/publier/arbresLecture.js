// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// LIRE LES ARBRES DE CATÉGORIES RANGÉS (16 déc., fiche-sites) — chaque site, avec SA date de lecture.
//   · Vinted    : `vinted_catalogue` (`data->>at`, `data->>corps`), capté par l'extension sur vinted.fr ;
//   · Leboncoin : `lbc_catalogue` — l'endpoint `fdata` seulement (l'`index` d'abord : sa clé, sa date, s'il a été coupé) ;
//   · Vestiaire : `vc_catalogue.deposit_catalog` (`at`, `corps`), capté sur SA page « Vendre » ;
//   · eBay      : `ebay_categories` (rangée par VRM après SON « Charger les catégories d'eBay » : la Taxonomy API, côté serveur).
// Jamais `select=data` sur ces lignes lourdes (§4.4) : on projette. Une lecture ratée ⇒ null (« pas su ») ; une ligne absente
// ⇒ { jamais: true } (le site n'a jamais été ouvert : la phrase de CE site le dit) — jamais une liste inventée.
// Lu à la demande (la feuille s'ouvre), gardé en mémoire le temps de la session.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { arbreDe } from './arbres.js';

const app = () => import('../App.jsx');
const memo = {};
async function base(M) {
  let A = {};
  try { A = await app(); } catch (_) { A = {}; }
  const m = { ...A, ...(M || {}) };
  return { url: m.SUPABASE_URL || '', auth: typeof m.sbAuth === 'function' ? m.sbAuth : () => ({}), withOwner: typeof m.withOwner === 'function' ? m.withOwner : (r) => r,
    conflit: m.SB_CONFLICT || 'id', appelEbay: typeof m.appelEbay === 'function' ? m.appelEbay : null };
}
async function lire(B, q) {
  try { const r = await fetch(`${B.url}/rest/v1/app_data?${q}`, { headers: B.auth() }); if (!r.ok) return null; const j = await r.json(); return Array.isArray(j) ? j : null; } catch (_) { return null; }
}
// Rend { arbre, at } · { jamais: true } · null.
async function lireBrut(site, B) {
  if (site === 'vinted') {
    const l = await lire(B, 'id=eq.vinted_catalogue&select=at:data->>at,c:data->>corps');
    if (!l) return null; if (!l[0] || !l[0].c) return { jamais: true };
    return { brut: l[0].c, at: String(l[0].at || '') };
  }
  if (site === 'leboncoin') {
    const ix = await lire(B, 'id=eq.lbc_catalogue&select=index:data->index');
    if (!ix) return null;
    const index = ix[0] && ix[0].index && typeof ix[0].index === 'object' ? ix[0].index : null;
    const cle = index ? Object.keys(index).filter((k) => /fdata/.test(k) && /^[A-Za-z0-9_]{1,90}$/.test(k) && !(index[k] && index[k].coupe)).sort((a, b) => String((index[b] || {}).at || '').localeCompare(String((index[a] || {}).at || '')))[0] : '';
    if (!cle) return { jamais: true };
    const l = await lire(B, `id=eq.lbc_catalogue&select=at:data->${cle}->>at,c:data->${cle}->>corps`);
    if (!l) return null; if (!l[0] || !l[0].c) return { jamais: true };
    return { brut: l[0].c, at: String(l[0].at || '') };
  }
  if (site === 'vestiaire') {
    const l = await lire(B, 'id=eq.vc_catalogue&select=at:data->deposit_catalog->>at,c:data->deposit_catalog->>corps');
    if (!l) return null; if (!l[0] || !l[0].c) return { jamais: true };
    return { brut: l[0].c, at: String(l[0].at || '') };
  }
  if (site === 'ebay') {
    const l = await lire(B, 'id=eq.ebay_categories&select=at:data->>at,racine:data->>racine,noeuds:data->noeuds');
    if (!l) return null; if (!l[0] || !Array.isArray(l[0].noeuds)) return { jamais: true };
    return { brut: { racine: l[0].racine, noeuds: l[0].noeuds }, at: String(l[0].at || '') };
  }
  return null;
}
// L'arbre d'un site : { arbre, at } · { jamais: true } · { illisible: true } (une forme que VRM ne connaît pas) · null.
export async function lireArbreSite(site, M, { forcer = false } = {}) {
  if (!forcer && memo[site] && memo[site].arbre) return memo[site];
  const B = await base(M);
  const x = await lireBrut(site, B);
  if (!x || x.jamais) return x;
  const arbre = arbreDe(site, x.brut);
  const r = arbre ? { arbre, at: x.at } : { illisible: true };
  if (arbre) memo[site] = r;
  return r;
}
// eBay : SON clic « Charger les catégories d'eBay » — la route lit la Taxonomy API, l'app range la forme compacte.
// Rend { arbre, at } · { erreur } (la phrase de la route, ou '').
export async function chargerArbreEbay(M) {
  const B = await base(M);
  if (!B.appelEbay) return { erreur: '' };
  let r = null; try { r = await B.appelEbay({ action: 'categories' }); } catch (_) { r = null; }
  const j = r && r.j;
  if (!j || j.ok !== true || !Array.isArray(j.noeuds)) return { erreur: (j && j.error) || '' };
  const data = { at: new Date().toISOString(), arbre: String(j.arbre || ''), marche: String(j.marche || ''), version: String(j.version || ''), racine: String(j.racine || ''), noeuds: j.noeuds };
  const arbre = arbreDe('ebay', data);
  if (!arbre) return { erreur: '' };
  try {
    const w = await fetch(`${B.url}/rest/v1/app_data?on_conflict=${B.conflit}`, { method: 'POST', headers: B.auth({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify([B.withOwner({ id: 'ebay_categories', data })]) });
    // Rangé ou non, l'arbre LU sert tout de suite (la prochaine session le relira chez eBay si l'écriture a raté).
    void w;
  } catch (_) {}
  memo.ebay = { arbre, at: data.at };
  return memo.ebay;
}
// Leboncoin : les formulaires de dépôt appris (`lbc_formulaires`, { [id de catégorie]: { at, champs } }). null = pas su.
export async function lireFormulairesLbc(M) {
  if (memo.formulaires !== undefined && memo.formulaires !== null) return memo.formulaires;
  const B = await base(M);
  const l = await lire(B, 'id=eq.lbc_formulaires&select=f:data');
  if (!l) return null;
  memo.formulaires = (l[0] && l[0].f && typeof l[0].f === 'object') ? l[0].f : {};
  return memo.formulaires;
}
// eBay : les caractéristiques de LA catégorie (la route `parametres`, lecture seule). [] lues · null pas su.
const aspectsMemo = {}, etatsMemo = {};
export async function lireAspectsEbay(M, categoryId) {
  const id = String(categoryId || '');
  if (!/^\d{1,9}$/.test(id)) return null;
  if (aspectsMemo[id]) return aspectsMemo[id];
  const B = await base(M);
  if (!B.appelEbay) return null;
  let r = null; try { r = await B.appelEbay({ action: 'parametres', categoryId: id }); } catch (_) { r = null; }
  const a = r && r.j && r.j.ok !== false && Array.isArray(r.j.aspects) ? r.j.aspects : null;
  if (a) aspectsMemo[id] = a;
  const c = a && r.j.conditions && Array.isArray(r.j.conditions.etats) ? r.j.conditions.etats.map((x) => ({ id: String(x.id), label: String(x.label || x.id) })) : null;
  if (c) etatsMemo[id] = c;
  return a;
}
// (1er janv. 2027, v22-vers-ebay) Les ÉTATS que LA catégorie accepte, lus par la même demande : [{ id, label }] · null (pas su).
export async function lireEtatsEbay(M, categoryId) { await lireAspectsEbay(M, categoryId); return etatsMemo[String(categoryId || '')] || null; }
export const __oublierArbres = () => { for (const k of Object.keys(memo)) delete memo[k]; for (const k of Object.keys(aspectsMemo)) delete aspectsMemo[k]; for (const k of Object.keys(etatsMemo)) delete etatsMemo[k]; };
