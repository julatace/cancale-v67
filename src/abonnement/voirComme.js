// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// « VOIR COMME » — côté app (23 déc., Julien : « mettre un mode gratuit, 9,99, 19,99 et 24,99, comme ça je vois comment
// le site est en fonction de toutes les offres, pour voir s'il y a pas de bug » ; « on est que sur mon compte
// administrateur »). La règle et la vérification sont au SERVEUR (api/_lib/voir-comme.js) : l'app ne fait que porter la
// vue choisie dans l'en-tête `x-vrm-voir-comme` de ses appels à /api/, puis montre ce que le serveur répond.
//   · rangée sur CET appareil (`vrm_voir_comme`), liée au compte de la session : une autre session ou la déconnexion
//     l'arrêtent ; elle s'arrête seule après 2 h ;
//   · un compte qui n'est pas le propriétaire et la pose ⇒ le serveur refuse (403) : la vue est retirée ici aussi.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
export const CLE_VOIR_COMME = 'vrm_voir_comme';
export const ENTETE_VOIR_COMME = 'x-vrm-voir-comme';
export const DUREE_VOIR_COMME_MS = 2 * 3600 * 1000;
// L'ordre du sélecteur (mêmes ids que VUES_VOIR_COMME du serveur ; audit-voir-comme les compare).
export const VUES_VOIR_COMME = Object.freeze(['gratuit', 'extension', 'pro', 'illimite', 'createur', 'ancien']);

const uidSession = () => {
  try { const s = JSON.parse(localStorage.getItem('vrm_session') || 'null'); return (s && s.user && s.user.id) ? String(s.user.id) : ''; } catch (_) { return ''; }
};
const effacer = () => { try { localStorage.removeItem(CLE_VOIR_COMME); } catch (_) {} };

// La vue active, ou `null`. Expirée, d'un autre compte ou sans session ⇒ retirée.
export function vueVoirComme(maintenant = Date.now()) {
  let v = null;
  try { v = JSON.parse(localStorage.getItem(CLE_VOIR_COMME) || 'null'); } catch (_) { v = null; }
  if (!v || typeof v !== 'object') return null;
  const uid = uidSession();
  if (!VUES_VOIR_COMME.includes(v.vue) || !uid || v.uid !== uid || !(Number(v.jusqua) > maintenant)) { effacer(); return null; }
  return v.vue;
}
// (31 déc., Julien : « je vois mon chiffre d'affaires, mes bénéfices, absolument tout ») CE QUI EST GARDÉ SUR L'APPAREIL n'est pas à cette
// vue : les copies d'écran et l'offre retenue sont celles du propriétaire. `cleVue(uid)` = le nom sous lequel la vue range les siennes ;
// `vueSansCopie()` = aucune copie n'est montrée ni prise pendant la vue (src/copieEcran.js, src/instantaneEcran.js, src/main.jsx).
export const cleVue = (uid) => { const v = vueVoirComme(); return v ? String(uid || '') + '~' + v : String(uid || ''); };
export const vueSansCopie = () => vueVoirComme() !== null;
// Fin de la vue (ms) ou null.
export function finVoirComme() {
  try { const v = JSON.parse(localStorage.getItem(CLE_VOIR_COMME) || 'null'); return vueVoirComme() && v ? Number(v.jusqua) : null; } catch (_) { return null; }
}

const recharger = () => { try { window.location.replace(window.location.pathname); } catch (_) {} };
// Poser la vue (propriétaire, depuis l'Administration, Paramètres → Avancé). Tout se relit : la page repart.
export function poserVoirComme(vue, { rechargerPage = true, maintenant = Date.now() } = {}) {
  const uid = uidSession();
  if (!VUES_VOIR_COMME.includes(vue) || !uid) return false;
  try { localStorage.setItem(CLE_VOIR_COMME, JSON.stringify({ vue, uid, jusqua: maintenant + DUREE_VOIR_COMME_MS })); } catch (_) { return false; }
  if (rechargerPage) recharger();
  return true;
}
export function quitterVoirComme({ rechargerPage = true } = {}) {
  effacer();
  if (rechargerPage) recharger();
}

// L'en-tête à poser sur un appel à NOTRE serveur (même origine, /api/). Rien sinon.
const versNotreApi = (url) => {
  try { const u = new URL(url, window.location.origin); return u.origin === window.location.origin && u.pathname.startsWith('/api/'); } catch (_) { return false; }
};
export function installerVoirComme() {
  if (typeof window === 'undefined' || window.__vrmVoirComme) return;
  window.__vrmVoirComme = true;
  const avant = window.fetch;
  if (typeof avant !== 'function') return;
  window.fetch = function fetchVoirComme(input, init) {
    const vue = vueVoirComme();
    if (!vue) return avant.call(this, input, init);
    const url = typeof input === 'string' ? input : (input && input.url) || String(input || '');
    if (!versNotreApi(url)) return avant.call(this, input, init);
    const h = new Headers((init && init.headers) || (input && typeof input === 'object' && input.headers) || undefined);
    h.set(ENTETE_VOIR_COMME, vue);
    const p = avant.call(this, input, { ...(init || {}), headers: h });
    // Le serveur refuse la vue (pas le propriétaire) ⇒ elle est retirée de cet appareil.
    return p.then((r) => { if (r && r.status === 403) { r.clone().json().then((j) => { if (j && j.raison === 'voir-comme') { effacer(); recharger(); } }).catch(() => {}); } return r; });
  };
  // La fin des 2 h, même sans aucun geste : la page repart sur le compte du propriétaire.
  const fin = finVoirComme();
  if (fin) setTimeout(() => { if (!vueVoirComme()) recharger(); }, Math.max(1000, fin - Date.now() + 500));
  // Une autre fenêtre change la vue ⇒ celle-ci suit.
  window.addEventListener('storage', (e) => { if (e && (e.key === CLE_VOIR_COMME || e.key === 'vrm_session')) { if (e.key === CLE_VOIR_COMME) recharger(); else if (!uidSession()) effacer(); } });
}
