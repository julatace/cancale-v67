// L'app vue par le banc scripts/bancs/fiche-sites.cjs : la base = CE serveur (forme PostgREST), sans clé ; eBay simulé
// (`window.__appelEbay`, chaque appel noté dans `window.__ebayApi`).
export const SUPABASE_URL = '';
export const SB_CONFLICT = 'id';
export const sbAuth = (h) => ({ ...(h || {}) });
export const withOwner = (r) => ({ ...r, owner: 'banc' });
export const appelEbay = async (b) => { (window.__ebayApi = window.__ebayApi || []).push(b); return window.__appelEbay ? window.__appelEbay(b) : { j: { ok: false }, code: 503 }; };
