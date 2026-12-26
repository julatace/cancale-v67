// ════════════════════════════════════════════════════════════════════════════
//  « PREMIÈRE LECTURE FINIE » (24 déc., lot arrivee-client — 54, validé par Julien : « prévenir quand la première lecture
//  complète est finie, une seule fois, avec une notification si elle est permise »)
// ════════════════════════════════════════════════════════════════════════════
// La preuve : une lecture COMPLÈTE d'un dressing (`listings.complets[uid] === true`, la règle <enligne-regle> de toujours) —
// jamais une lecture partielle, jamais « des annonces sont là ». Dite UNE fois par compte VRM (`CLE_PREMIERE_LECTURE`,
// SYNC_KEYS : un autre appareil ne la redit pas), seulement à un compte NOUVEAU (inscrit depuis moins de 14 jours), jamais
// au propriétaire de l'installation ni dans l'exemple. Une île (src/natif/ile.js) ; et, si les notifications sont PERMISES et
// l'onglet caché, une notification du système (le service worker) — jamais une demande de permission ici.
// Module PUR, sauf `direPremiereLecture` (le geste).
export const CLE_PREMIERE_LECTURE = 'vrm_premiere_lecture_dite';
export const JOURS_NOUVEAU = 14;

// Une lecture complète d'au moins un compte : true · false (lu, aucune complète) · null (pas su).
export function lectureCompleteDe(listings) {
  if (!listings || typeof listings !== 'object' || !listings.complets || typeof listings.complets !== 'object') return null;
  return Object.values(listings.complets).some((v) => v === true);
}
export function premiereLectureADire({ complete, dite, proprietaire, inscritLe, exemple = false, pret = true, maintenant = Date.now() } = {}) {
  if (!pret || exemple || proprietaire !== false || complete !== true) return false;
  if (dite && typeof dite === 'object' && dite.at) return false;
  const t = Date.parse(String(inscritLe || ''));
  if (!Number.isFinite(t) || maintenant - t > JOURS_NOUVEAU * 864e5 || t > maintenant + 6e4) return false;
  return true;
}
// Le geste : l'île, puis la notification du système si elle est permise ET que l'onglet est caché. Rend la valeur à ranger.
export function direPremiereLecture({ montrerIle, textes, ouvrir, doc = (typeof document !== 'undefined' ? document : null), nav = (typeof navigator !== 'undefined' ? navigator : null), Notif = (typeof Notification !== 'undefined' ? Notification : null), maintenant = Date.now() }) {
  try { montrerIle({ cle: 'premiere-lecture', t0: textes.t0, t1: textes.t1, icone: 'check', duree: 7000, ouvrir, attrs: { 'data-premiere-lecture': '' } }); } catch (_) { /* rien */ }
  let notif = false;
  try {
    if (Notif && Notif.permission === 'granted' && doc && doc.visibilityState === 'hidden' && nav && nav.serviceWorker && nav.serviceWorker.ready) {
      notif = true;
      nav.serviceWorker.ready.then((r) => r.showNotification(textes.titre, { body: textes.corps, tag: 'vrm-premiere-lecture', icon: '/vrm-icon-v5-192.png', badge: '/vrm-badge-96.png', data: { url: '/?tab=annonces' } })).catch(() => {});
    }
  } catch (_) { notif = false; }
  return { at: new Date(maintenant).toISOString(), notif };
}
