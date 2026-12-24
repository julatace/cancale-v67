// ═══════════════════════════════════════════════════════════════════════════
// « GARDE LES DONNÉES DE VRM » — LE STOCKAGE PERSISTANT DU NAVIGATEUR (24 déc. 2026, proposition 268)
// ═══════════════════════════════════════════════════════════════════════════
// Safari efface le stockage d'un site inutilisé depuis 7 jours ; Chrome et Firefox peuvent le vider quand le disque se
// remplit. L'ouverture instantanée et la copie hors ligne (codes de retrait chiffrés, bordereaux du jour,
// src/coffreHorsLigne.js) disparaissent alors juste quand on en a besoin au relais. Les données du NUAGE ne sont jamais
// touchées : seule la copie de CET appareil est en jeu.
// Ce module :
//   · demande au navigateur de GARDER ce stockage (`navigator.storage.persist()`), UNE fois par appareil, après la
//     connexion (Firefox pose alors sa question une seule fois ; Chrome et Safari décident seuls) — jamais une question
//     récurrente (CLAUDE.md §2.10) ; déjà gardé ⇒ aucune demande (`persisted()` ne demande rien) ;
//   · publie l'état pour « Tout va bien ? » : 'oui' (gardé) · 'non' (le navigateur peut l'effacer) · 'absent' (navigateur
//     sans cette fonction) · null (pas su). Trois états, jamais « oui » deviné (§5).
// « Tout va bien ? » dit 'non' en une rangée NEUTRE (à savoir, pas un reproche) avec le geste qui aide : installer VRM
// sur l'écran d'accueil (une app installée garde ses données) — `pointStockage`.
// JS pur pour la règle (`etatDe`, `pointStockage`) : scripts/audit-propositions-251.cjs l'exécute et la mute.
// ═══════════════════════════════════════════════════════════════════════════

export const CLE_DEMANDE_PERSIST = 'vrm_persist_demande';
export const EVT_STOCKAGE = 'vrm:stockage-persistant';

// La réponse du navigateur → l'état publié.
export function etatDe({ api = true, persiste = undefined } = {}) {
  if (!api) return 'absent';
  if (persiste === true) return 'oui';
  if (persiste === false) return 'non';
  return null;
}

// Le point de « Tout va bien ? » (src/toutVaBienPoints.js) : seulement quand le navigateur PEUT effacer la copie ('non').
// `installee` : VRM tourne déjà comme app installée (écran d'accueil) — le geste « installer » ne se propose plus.
export function pointStockage(etat, { installee = false } = {}) {
  if (etat !== 'non') return null;
  return { cle: 'stockage', type: 'stockage', geste: installee ? 'redemander' : 'installer', ton: 'neutre' };
}

let etatCourant = undefined;   // undefined : pas encore regardé
export const etatStockage = () => etatCourant;
function publier(e) {
  etatCourant = e;
  try { window.dispatchEvent(new CustomEvent(EVT_STOCKAGE, { detail: e })); } catch (_) {}
}

// Après la connexion. `forcer` : SON toucher (« Redemander » dans Tout va bien ?) — la demande part même si elle a déjà
// été faite sur cet appareil.
export async function demanderPersistance({ forcer = false, stockage = null } = {}) {
  const st = stockage || (() => { try { return window.localStorage; } catch (_) { return null; } })();
  const S = typeof navigator !== 'undefined' ? navigator.storage : null;
  if (!S || typeof S.persisted !== 'function') { publier(etatDe({ api: false })); return etatCourant; }
  let persiste;
  try { persiste = await S.persisted(); } catch (_) { persiste = undefined; }
  if (persiste !== true && typeof S.persist === 'function') {
    let deja = false;
    try { deja = !!(st && st.getItem(CLE_DEMANDE_PERSIST)); } catch (_) {}
    if (forcer || !deja) {
      try { if (st) st.setItem(CLE_DEMANDE_PERSIST, new Date().toISOString()); } catch (_) {}
      try { persiste = await S.persist(); } catch (_) { persiste = undefined; }
    }
  }
  publier(etatDe({ api: true, persiste }));
  return etatCourant;
}

// Le crochet de l'écran : l'état publié, suivi.
export function suivreStockage(f) {
  const h = (e) => f(e && 'detail' in e ? e.detail : etatCourant);
  try { window.addEventListener(EVT_STOCKAGE, h); } catch (_) {}
  return () => { try { window.removeEventListener(EVT_STOCKAGE, h); } catch (_) {} };
}
