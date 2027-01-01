// ── LA NOTIFICATION TOUCHÉE N'EST JAMAIS PERDUE (31 déc. 2026, v19) ─────────────────────────────────────────────────────────
// Le service worker (public/sw.js) dit à l'app ouverte où aller par un message. Un message part sans accusé : l'app en train de
// s'ouvrir (écran pas encore posé), ou rechargée par le téléphone au retour de l'arrière-plan, ne l'entendait pas — la notification
// menait à Aujourd'hui. Il range donc AUSSI l'adresse ici (un cache d'une seule entrée, sur cet appareil ; `vrm-hl-*` : gardé par une mise à jour) ; l'app la prend une fois :
// au montage, au retour à l'écran, ou jamais si le message est bien arrivé. Deux minutes au plus ; rien de sensible (une adresse
// `/?tab=…&cible=…`, api/_lib/lien-notif.js). Les deux noms sont les mêmes dans public/sw.js (audit-notif-attente).
export const CACHE_NOTIF = 'vrm-hl-notif';
export const CLE_NOTIF = '/__vrm_notif_attente__';
export const NOTIF_FRAIS_MS = 2 * 60000;

let derniere = '';   // le jeton de la dernière prise (message reçu ou entrée lue) : jamais deux fois la même
// L'app a reçu le message `jeton` : l'entrée est retirée. Rend false si ce jeton est déjà traité.
export function notifRecue(jeton, caches_ = globalThis.caches) {
  if (jeton && jeton === derniere) return false;
  if (jeton) derniere = jeton;
  effacerNotif(caches_);
  return true;
}
export function effacerNotif(caches_ = globalThis.caches) { try { if (caches_) caches_.delete(CACHE_NOTIF).catch(() => {}); } catch (_) { /* pas de cache : rien à retirer */ } }
// L'adresse en attente, une fois ; '' si rien, trop vieux, déjà traité ou d'un autre site.
export async function prendreNotif(maintenant = Date.now(), caches_ = globalThis.caches, origine = globalThis.location && globalThis.location.origin) {
  try {
    if (!caches_) return '';
    const r = await (await caches_.open(CACHE_NOTIF)).match(CLE_NOTIF);
    if (!r) return '';
    const d = await r.json();
    if (d && d.jeton && d.jeton === derniere) return '';
    effacerNotif(caches_);
    const age = maintenant - Number(d && d.at);
    if (!(age >= 0 && age < NOTIF_FRAIS_MS)) return '';
    const u = new URL(String(d.url || ''), origine);
    if (u.origin !== origine || u.pathname !== '/' || !u.search) return '';
    if (d.jeton) derniere = d.jeton;
    return u.pathname + u.search;
  } catch (_) { return ''; }
}
