// ═══════════════════════════════════════════════════════════════════════════
// RETIRER DE L'ÉCRAN VERROUILLÉ CE QUI EST RÉGLÉ (24 déc. 2026, proposition 264)
// ═══════════════════════════════════════════════════════════════════════════
// Avant : une notification ne se fermait que lorsqu'une autre du même groupe la remplaçait ; l'écran verrouillé gardait de
// vieilles alertes déjà réglées, et le vendeur finissait par ne plus le croire. Désormais, quand VRM est ouvert sur un
// appareil (ouverture, retour sur l'app, une entrée lue), il retire de CET appareil :
//   · une notification LUE dans la cloche de VRM (le même « lu » que la cloche : `push_journal_lu`, src/journalNotifs.js) ;
//   · une notification dont l'ÉCHÉANCE est passée (date limite d'envoi, de retrait, offre expirée : `ech`, posée par le
//     serveur, api/_lib/push.js) — il n'y a plus rien à faire à son sujet.
// Une notification sans n° de cloche (ancienne, ou résumé sans entrée) et sans échéance n'est JAMAIS retirée : « pas su »
// ne vaut pas « réglé » (CLAUDE.md §5). Une lecture ratée du « lu » ne retire que les échéances passées.
// Le service worker pose `data.seq` et `data.ech` (public/sw.js) ; la page les lit par `registration.getNotifications()`.
// JS pur pour la décision (`aFermer`) : scripts/audit-propositions-251.cjs l'exécute et la mute.
// ═══════════════════════════════════════════════════════════════════════════
import { estLue } from './journalNotifs.js';

// `notifs` : les notifications affichées (objets `Notification`, ou { data }) ; `lu` : { luJusqua, lus } · {} · null (pas su).
// Rend celles à fermer.
export function aFermer(notifs, { lu = null, maintenant = Date.now() } = {}) {
  const out = [];
  for (const n of Array.isArray(notifs) ? notifs : []) {
    const d = n && n.data && typeof n.data === 'object' ? n.data : {};
    const seq = Number.isSafeInteger(d.seq) && d.seq > 0 ? d.seq : null;
    const ech = Number.isSafeInteger(d.ech) && d.ech > 0 ? d.ech : null;
    const lue = seq !== null && lu && typeof lu === 'object' && estLue({ seq }, lu);
    const echue = ech !== null && ech < maintenant;
    if (lue || echue) out.push(n);
  }
  return out;
}

// Ferme sur CET appareil ce que `aFermer` désigne. `lireLu` : () => Promise<lu|null>. Rend le nombre fermé (0 si rien).
// Le « lu » n'est relu que s'il y a au moins une notification affichée (aucune lecture pour rien).
export async function fermerNotifsReglees(lireLu, { maintenant = Date.now() } = {}) {
  try {
    if (typeof navigator === 'undefined' || !navigator.serviceWorker || !navigator.serviceWorker.getRegistration) return 0;
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg || typeof reg.getNotifications !== 'function') return 0;
    const affichees = await reg.getNotifications();
    if (!affichees || !affichees.length) return 0;
    let lu = null;
    try { lu = typeof lireLu === 'function' ? await lireLu() : null; } catch (_) { lu = null; }
    const l = aFermer(affichees, { lu, maintenant });
    for (const n of l) { try { n.close(); } catch (_) {} }
    return l.length;
  } catch (_) { return 0; }
}
