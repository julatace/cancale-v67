// ═══════════════════════════════════════════════════════════════════════════
// LA PURGE NOCTURNE DU JOURNAL DES ÉCRITURES (10 déc. 2026, lot « echelle-base-serveur »)
// ═══════════════════════════════════════════════════════════════════════════
// `sauvegarde.journal_ecritures` reçoit UNE ligne par écriture dans `app_data` / `vinted_accounts`
// (déclencheur `vrm_noter_ecriture`). Personne ne la vidait : la purge de la 048 vit dans le schéma
// `sauvegarde`, que l'API n'expose pas, et la base n'a pas de pg_cron. Mesuré le 10 déc. : 400 000 lignes,
// 60 Mo, rien de retiré depuis le 30 sept. ; à 1 000 vendeurs actifs ≈ 1,4 M de lignes PAR JOUR.
// La migration 060 donne `public.vrm_purger_journal_nuit()` (clé de service seule, > 90 jours, ≤ 4 s par
// appel) ; ce module l'appelle depuis le passage « sauvegarde » de la nuit (api/ship-reminders.js), tant
// qu'il en reste, au plus `max` fois.
//
// Trois issues, toujours dites, jamais d'exception :
//   • { fait: true, installee: true, retires, reste, appels }  — la purge a tourné ;
//   • { fait: false, installee: false }                        — 060 pas appliquée (404) : rien n'est fait,
//     le passage « sauvegarde » N'ÉCHOUE PAS pour autant (l'export des vendeurs ne dépend pas de ceci) ;
//   • { fait: false, installee: true|null, raison, retires }   — un appel a raté : on s'arrête là (on ne
//     boucle jamais sur une erreur) ; ce qui a déjà été retiré est compté.
// Le délai (90 jours) est écrit dans la FONCTION SQL : ce module ne peut pas le raccourcir.
// Tenu par scripts/audit-journal-purge.cjs (exécute ce module contre une fausse API, et la fonction SQL sur
// un PostgreSQL jetable).
// ═══════════════════════════════════════════════════════════════════════════

export const RPC_PURGE_JOURNAL = 'vrm_purger_journal_nuit';
export const APPELS_MAX = 12;

export async function purgerJournalNuit({ url, entetes, fetcher, max = APPELS_MAX } = {}) {
  if (!url || typeof fetcher !== 'function') return { fait: false, installee: null, raison: 'pas de base', retires: 0, appels: 0 };
  let retires = 0, appels = 0, reste = true;
  while (reste && appels < max) {
    appels++;
    let r;
    try {
      r = await fetcher(`${url}/rest/v1/rpc/${RPC_PURGE_JOURNAL}`, {
        method: 'POST',
        headers: { ...(entetes || {}), 'Content-Type': 'application/json' },
        body: '{}',
      });
    } catch (e) {
      return { fait: false, installee: null, raison: 'injoignable', retires, appels };
    }
    if (!r || r.status === 404) {
      // PGRST202 : la fonction n'existe pas (060 pas appliquée). Rien n'est fait, et c'est dit.
      return appels === 1 ? { fait: false, installee: false, retires: 0, appels } : { fait: false, installee: null, raison: 'disparue', retires, appels };
    }
    if (!r.ok) return { fait: false, installee: true, raison: `HTTP ${r.status}`, retires, appels };
    let j;
    try { j = await r.json(); } catch (_) { return { fait: false, installee: true, raison: 'réponse illisible', retires, appels }; }
    const n = Number(j && j.retires);
    if (!j || typeof j !== 'object' || !Number.isFinite(n) || n < 0) return { fait: false, installee: true, raison: 'réponse illisible', retires, appels };
    retires += n;
    reste = j.reste === true && n > 0;
  }
  return { fait: true, installee: true, retires, reste, appels };
}
