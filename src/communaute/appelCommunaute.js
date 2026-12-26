// L'appel à la route de la communauté (api/_lib/communaute.js) hors de son écran : l'étape d'arrivée et Paramètres.
import { tr } from '../i18n/index.js';
export async function appelerCommunaute(headers, corps) {
  const pasSu = { ok: false, erreur: 'pas-su', message: tr('cmc.pasSu') };
  try {
    const r = await fetch('/api/compte?mode=communaute', corps
      ? { method: 'POST', headers: { ...headers(), 'Content-Type': 'application/json' }, body: JSON.stringify(corps) }
      : { headers: headers(), cache: 'no-store' });
    const j = await r.json().catch(() => null);
    return j && typeof j === 'object' ? { ...j, status: r.status } : pasSu;
  } catch (_) { return pasSu; }
}
