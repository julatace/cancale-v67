// api/_lib/enligne-widget.js — le nombre « en ligne » du widget et son âge (1er déc., lot garde-fraicheur).
// Pur, sans dépendance : api/widget.js et api/_lib/garde-fraicheur.js l'importent.
// (1er déc., audit des données) « En ligne » du widget : la photo `widget_stats.onlineAt` (jour de Paris où l'app
// l'a compté sur des annonces TOUTES lues). Au-delà de 2 jours, le widget dit « — » et la date ; au-delà de 3,
// c'est un incident (les annonces d'un ou plusieurs comptes ne se lisent plus : `onlineRaison`).
const J = 24 * 3600e3;
export const ENLIGNE_WIDGET_MS = 2 * J, ENLIGNE_INCIDENT_MS = 3 * J;
// `snap` : la donnée `widget_stats`. Rend { online, onlineAt, onlineAge (jours), onlineRaison } — `online: null` = « — ».
export function enLigneWidget(snap, maintenant = Date.now()) {
  const n = snap && typeof snap.online === 'number' && Number.isFinite(snap.online) ? snap.online : null;
  const at = snap && /^\d{4}-\d{2}-\d{2}$/.test(String(snap.onlineAt || '')) ? String(snap.onlineAt) : null;
  const t = at ? Date.parse(at + 'T12:00:00+01:00') : null;            // midi à Paris : l'âge en jours entiers
  const age = t ? Math.max(0, Math.floor((maintenant - t) / J + 0.5)) : null;
  const raison = snap && snap.onlineRaison ? String(snap.onlineRaison).slice(0, 80) : '';
  if (n == null) return { online: null, onlineAt: at, onlineAge: age, onlineRaison: raison || 'pas encore compté' };
  if (!t) return { online: null, onlineAt: null, onlineAge: null, onlineRaison: raison || 'date du compte inconnue' };   // un nombre sans date ne se montre pas
  if (maintenant - t > ENLIGNE_WIDGET_MS) return { online: null, onlineAt: at, onlineAge: age, onlineRaison: raison || `compté le ${at}` };
  return { online: n, onlineAt: at, onlineAge: age, onlineRaison: raison };
}
