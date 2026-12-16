// ── LA FICHE PRÉPARÉE DANS LE PANNEAU, REPLIÉE DANS VRM (15 déc., ext. 5.666.0 `publierpret`) ───────────────────────
// La règle est src/publier/pretRobot.js. Le panneau de l'extension n'écrit jamais `main` : ce qu'il change sur une fiche
// « En attente » entre dans la ligne dédiée `vrm_fiches_modifs` (champ par champ, daté). Ici l'app REPLIE ces champs dans
// SA fiche (`vrm_fiches_neuves`) quand ils sont plus récents que SA dernière saisie (`majChamps`), puis les retire de la
// ligne (comparer-et-échanger, seulement ceux qui n'ont pas bougé depuis). Avant comme après le repli, la fiche vue est la
// même (`prFicheEffective`) : jamais deux vérités. Une lecture ratée ne replie rien et n'efface rien.
import { PR_ID, prLigne, prReplie, prRetirer } from './pretRobot.js';

const proprio = (M) => (M && M.AUTH && M.AUTH.user && M.AUTH.user.id) || '';
const filtreDe = (M) => { const o = proprio(M); return o ? `&owner=eq.${encodeURIComponent(o)}` : ''; };

// La ligne (projetée : `data->fiches`) — null : pas su.
export async function lireModifsFiches(M) {
  if (M && typeof M.lireModifsFiches === 'function') { try { const x = await M.lireModifsFiches(); return x == null ? null : prLigne(x); } catch (_) { return null; } }   // le banc
  if (!M || !M.SUPABASE_URL || typeof M.sbAuth !== 'function' || !proprio(M)) return null;
  try {
    const r = await fetch(`${M.SUPABASE_URL}/rest/v1/app_data?id=eq.${PR_ID}${filtreDe(M)}&select=fiches:data->fiches`, { headers: M.sbAuth(), cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? prLigne({ fiches: j[0] && j[0].fiches }) : null;
  } catch (_) { return null; }
}

async function retirerDeLaLigne(M, faits) {
  if (M && typeof M.retirerModifsFiches === 'function') return M.retirerModifsFiches(faits);   // le banc
  const { modifierLigneCas } = await import('../ligneCas.js');
  return modifierLigneCas({ base: M.SUPABASE_URL, id: PR_ID, filtre: filtreDe(M), entetes: (x) => M.sbAuth(x), estampille: (o) => (typeof M.withOwner === 'function' ? M.withOwner(o) : o),
    modifier: (actuel) => { let L = prLigne(actuel); for (const [id, e] of Object.entries(faits)) L = prRetirer(L, id, e); return { ...(actuel || {}), v: 1, fiches: L.fiches, at: Date.now() }; } });
}

let _enVol = null;
// Replie ce que le panneau a préparé. Rend le nombre de fiches changées (0 : rien), ou null (pas su).
export function replierModifsFiches(M) {
  if (_enVol) return _enVol;
  _enVol = (async () => {
    if (!M || typeof M.load !== 'function' || typeof M.modifierArticleEnAttente !== 'function') return null;
    const L = await lireModifsFiches(M);
    if (!L) return null;
    const ids = Object.keys(L.fiches);
    if (!ids.length) return 0;
    const fiches = M.load('vrm_fiches_neuves', {}) || {};
    let n = 0; const faits = {};
    for (const id of ids) {
      const f = fiches[id];
      if (!f) continue;   // la fiche n'est pas (encore) sur cet appareil : rien n'est perdu, l'entrée reste
      const { patch, retirer } = prReplie(f, L.fiches[id]);
      if (Object.keys(patch).length) { if (M.modifierArticleEnAttente(id, patch)) n++; else continue; }
      faits[id] = Object.fromEntries(retirer.map((k) => [k, L.fiches[id][k]]));
    }
    // La fiche part en base au bout de ~500 ms (`save`) : l'entrée n'est retirée qu'après (l'extension ne voit jamais un trou).
    if (Object.keys(faits).length) { if (n) await new Promise((ok) => setTimeout(ok, Number(M.delaiRepli) >= 0 ? Number(M.delaiRepli) : 2000)); try { await retirerDeLaLigne(M, faits); } catch (_) {} }
    return n;
  })().finally(() => { _enVol = null; });
  return _enVol;
}
