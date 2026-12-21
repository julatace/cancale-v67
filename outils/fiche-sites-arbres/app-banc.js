// L'app vue par le banc scripts/bancs/fiche-sites.cjs : la base = CE serveur (forme PostgREST), sans clé ; eBay simulé
// (`window.__appelEbay`, chaque appel noté dans `window.__ebayApi`).
export const SUPABASE_URL = '';
export const SB_CONFLICT = 'id';
export const sbAuth = (h) => ({ ...(h || {}) });
export const withOwner = (r) => ({ ...r, owner: 'banc' });
export const appelEbay = async (b) => { (window.__ebayApi = window.__ebayApi || []).push(b); return window.__appelEbay ? window.__appelEbay(b) : { j: { ok: false }, code: 503 }; };
// (20 déc., catalogue-vinted) L'extension vue par le banc : `window.__extSait(quoi)` (absente sinon) et `window.__vmrCmd(m)`
// (chaque commande notée dans `window.__cmds`) — la recherche de marques rejouée par l'extension sur SA frappe.
export const extSait = (k) => (window.__extSait ? window.__extSait(k) : 'absente');
export const vmrCmd = async (m) => { (window.__cmds = window.__cmds || []).push(m); return window.__vmrCmd ? window.__vmrCmd(m) : null; };
