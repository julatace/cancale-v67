// src/notifications/ouvrir.js — (20 déc.) ouvrir l'écran « Tes notifications » d'où qu'on soit.
// `mode` : 'accueil' (il vient d'accepter les notifications : « Terminé » en bas) · 'reglages' (Réglages → Notifications).
// L'écran est monté une fois dans l'app (`ChoixNotifsHote`, src/notifications/ChoixNotifs.jsx) et écoute cet événement.
export const EVT_CHOIX_NOTIFS = 'vrm:choix-notifs';
export function ouvrirChoixNotifs(mode = 'reglages') {
  try { window.dispatchEvent(new CustomEvent(EVT_CHOIX_NOTIFS, { detail: { mode: mode === 'accueil' ? 'accueil' : 'reglages' } })); } catch (_) {}
}
// (21 déc.) « Tes notifications » a écrit `push_prefs` : le résumé de Réglages → Notifications se relit (le même nombre).
export const EVT_PREFS_NOTIFS = 'vrm:push-prefs-ecrites';
export function direPrefsNotifsEcrites() {
  try { window.dispatchEvent(new CustomEvent(EVT_PREFS_NOTIFS)); } catch (_) {}
}
