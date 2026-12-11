#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// LA PURGE NOCTURNE DU JOURNAL DES ÉCRITURES (migration 060) — node scripts/audit-journal-purge.cjs [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// (10 déc. 2026, lot « echelle-base-serveur ») Jamais la vraie base : un PostgreSQL JETABLE (scripts/_pg-jetable.cjs)
// et des lignes de journal INVENTÉES (le journal ne porte aucun contenu de vendeur).
//   S  la FONCTION SQL de la 060 : rejouable ; clé de service seule ; retire tout ce qui a plus de 90 jours et RIEN
//      d'autre (comptes exacts, aucune ligne près de la borne) ; `app_data` intacte ; s'arrête au budget (réglage
//      `vrm.purge_budget_ms`, qui ne peut que RACCOURCIR les 4 s) et dit `reste` ; un trou de 60 jours ne coûte rien.
//   R  la VRAIE route api/ship-reminders.js?moment=sauvegarde, exécutée (CLAUDE.md §4.10) : l'appel RPC part avec la
//      clé de service vers la fonction (traduit en SQL sur la base jetable, rôle service_role), se répète tant qu'il en
//      reste, la réponse dit `journal` ; 060 absente (404) ⇒ `installee: false`, le passage n'échoue pas pour autant ;
//      une erreur ⇒ on s'arrête (jamais de boucle sur une erreur).
// `--prouve` : chaque mutation doit rendre cet audit ROUGE (et l'arbre d'avant aussi : AUDIT_RACINE=<arbre>).
'use strict';
const fs = require('fs'), path = require('path');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
const MIG = 'supabase/migrations/060-journal-purge-nuit.sql';
const MOD = 'api/_lib/purge-journal.js';

if (process.argv.includes('--prouve')) {
  const { spawnSync } = require('child_process');
  const MUTS = [
    ['plus de budget de temps', MIG, 'exit when bas >= limite or clock_timestamp() - debut > budget;', 'exit when bas >= limite;'],
    ['90 jours devenus 30', MIG, "limite timestamptz := now() - interval '90 days';", "limite timestamptz := now() - interval '30 days';"],
    ['anon peut purger', MIG, 'revoke all on function public.vrm_purger_journal_nuit() from public, anon, authenticated;', 'revoke all on function public.vrm_purger_journal_nuit() from authenticated;'],
    ['le budget peut être allongé', MIG, 'least(4000, greatest(1,', 'least(400000, greatest(1,'],
    ['la tranche déborde la borne', MIG, 'haut := least(bas + interval \'1 hour\', limite);', 'haut := bas + interval \'1 hour\';'],
    ['un seul appel par nuit', MOD, 'reste = j.reste === true && n > 0;', 'reste = false;'],
    ['on boucle sur une erreur', MOD, "if (!r.ok) return { fait: false, installee: true, raison: `HTTP ${r.status}`, retires, appels };", 'if (!r.ok) continue;'],
    ['404 fait échouer', MOD, 'return appels === 1 ? { fait: false, installee: false, retires: 0, appels }', 'throw new Error("404"); return appels === 1 ? { fait: false, installee: false, retires: 0, appels }'],
    ['la route ne purge plus', 'api/ship-reminders.js', 'journal = await purgerJournalNuit(', 'journal = await (async () => ({ fait: false }))('],
  ];
  let rouges = 0;
  for (const [nom, rel, avant, apres] of MUTS) {
    const f = path.join(RACINE, rel), orig = fs.readFileSync(f, 'utf8');
    if (!orig.includes(avant)) { console.log(`❌ mutation « ${nom} » : motif introuvable`); continue; }
    fs.writeFileSync(f, orig.replace(avant, apres));
    let r;
    try { r = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, AUDIT_RACINE: RACINE }, timeout: 600000 }); } finally { fs.writeFileSync(f, orig); }
    const rouge = r.status !== 0;
    if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE' : 'reste vert'}`);
  }
  console.log(`\n${rouges}/${MUTS.length} mutations rougissent l'audit`);
  process.exit(rouges === MUTS.length ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, l, d) => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String((e && e.stack) || e).slice(0, 600)); } };

(async () => {
  if (!fs.existsSync(path.join(RACINE, MIG))) { dit(false, 'la migration 060 existe', MIG); console.log(`\n${ok} OK, ${ko} KO`); process.exit(1); }
  const { demarrer, schemaProd } = require(path.join(__dirname, '_pg-jetable.cjs'));
  let pg;
  try { pg = demarrer('vrm-purge-journal-'); } catch (e) { console.error('PostgreSQL absent : audit NON exécuté — ' + e.message); process.exit(1); }
  const { Q, run } = pg;
  const SQL060 = fs.readFileSync(path.join(RACINE, MIG), 'utf8');
  const appliquer = () => Q(SQL060);   // psql : chaque instruction à part (`concurrently` hors transaction, comme l'éditeur ligne à ligne)
  const appelService = (budgetMs) => JSON.parse(Q(`set role service_role; ${budgetMs ? `set vrm.purge_budget_ms = '${budgetMs}';` : ''} select public.vrm_purger_journal_nuit()::text;`).split('\n').pop());
  const N = (sql) => Number(Q(sql));

  // ── S. la fonction SQL ─────────────────────────────────────────────────────
  console.log('── S. la fonction SQL de la 060 (PostgreSQL jetable, lignes inventées)');
  await essaie('S', async () => {
    schemaProd(Q);
    Q(`alter table sauvegarde.journal_ecritures add column role text, add column uid uuid, add column tbl text, add column row_id text, add column agent text;
       create index journal_ecritures_at_brin on sauvegarde.journal_ecritures using brin (at);
       insert into public.app_data(owner, id, data) select ('00000000-0000-4000-8000-' || lpad((g % 50)::text, 12, '0'))::uuid, 'coffre_' || g, jsonb_build_object('n', g) from generate_series(1, 3000) g;
       -- 200 jours de journal, 300 lignes par jour, jamais à moins de 6 h de la borne des 90 jours (aucune ambiguïté).
       insert into sauvegarde.journal_ecritures(at, op, tbl, row_id) select now() - make_interval(days => d) - make_interval(hours => 6 + (g % 12)), 'UPDATE', 'app_data', 'x|coffre_' || g
         from generate_series(0, 199) d, generate_series(1, 300) g;
       -- Et une heure SERRÉE juste après la borne (une ligne toutes les 10 s, de +10 s à +1 h) : une tranche qui déborderait
       -- la borne des 90 jours en emporterait (rien ne doit être retiré à moins de 90 jours).
       insert into sauvegarde.journal_ecritures(at, op) select now() - interval '90 days' + interval '2 minutes' + make_interval(secs => 10 * g), 'UPDATE' from generate_series(1, 360) g;`);
    const avantVieux = N("select count(*) from sauvegarde.journal_ecritures where at < now() - interval '90 days'");
    const avantRecents = N("select count(*) from sauvegarde.journal_ecritures where at >= now() - interval '90 days'");
    const empreinteApp = Q("select md5(string_agg(owner::text || id || data::text, ',' order by owner, id)) from public.app_data");
    appliquer();
    let rejoue = true; try { appliquer(); } catch (e) { rejoue = false; }
    dit(rejoue, 'S1 la 060 se rejoue (deux fois de suite sans erreur)');
    dit(Q("select indexdef from pg_indexes where schemaname='sauvegarde' and indexname='journal_ecritures_at'").includes('btree (at)'), 'S1 l’index b-tree sur `at` est posé');
    dit(Q("select has_function_privilege('anon', 'public.vrm_purger_journal_nuit()', 'EXECUTE')") === 'f'
      && Q("select has_function_privilege('authenticated', 'public.vrm_purger_journal_nuit()', 'EXECUTE')") === 'f'
      && Q("select has_function_privilege('service_role', 'public.vrm_purger_journal_nuit()', 'EXECUTE')") === 't', 'S2 exécutable par la clé de service SEULE (ni anon, ni un vendeur connecté)');
    const parAnon = run("set role anon; select public.vrm_purger_journal_nuit();");
    dit(!parAnon.ok && /permission denied/i.test(parAnon.err), 'S2 anon qui l’appelle : refusé', parAnon.err.slice(0, 120));
    // Budget raccourci à 1 ms : un appel ne fait qu'une tranche, et dit qu'il en reste.
    const court = appelService(1);
    dit(court.reste === true && court.retires > 0 && court.retires <= 300 * 2, 'S3 budget épuisé ⇒ s’arrête après une tranche et dit `reste: true`', court);
    // Jusqu'au bout, comme le serveur (au plus 12 appels) — ici sans budget raccourci.
    let total = court.retires, appels = 0, r = { reste: true };
    while (r.reste && appels < 12) { r = appelService(); total += r.retires; appels++; }
    dit(r.reste === false && appels <= 2, 'S4 sans budget raccourci : tout est fait en un ou deux appels', { appels, r });
    dit(total === avantVieux, 'S4 le compte rendu = les lignes de plus de 90 jours', { total, avantVieux });
    dit(N("select count(*) from sauvegarde.journal_ecritures where at < now() - interval '90 days'") === 0, 'S5 plus aucune ligne de plus de 90 jours');
    dit(N("select count(*) from sauvegarde.journal_ecritures where at >= now() - interval '90 days'") === avantRecents, 'S5 TOUTES les lignes de moins de 90 jours sont restées', avantRecents);
    dit(Q("select md5(string_agg(owner::text || id || data::text, ',' order by owner, id)) from public.app_data") === empreinteApp, 'S6 `app_data` intacte (empreinte identique)');
    const rien = appelService();
    dit(rien.retires === 0 && rien.reste === false, 'S7 rappelée : rien à faire, le dit', rien);
    // Un trou de 60 jours entre deux paquets vieux : franchi par `min(at)` (aucune tranche vide parcourue une à une).
    Q(`insert into sauvegarde.journal_ecritures(at, op) select now() - interval '400 days' - make_interval(mins => g), 'UPDATE' from generate_series(1, 50) g;
       insert into sauvegarde.journal_ecritures(at, op) select now() - interval '100 days' - make_interval(mins => g), 'UPDATE' from generate_series(1, 50) g;`);
    let t = 0, a2 = 0, r2 = { reste: true };
    while (r2.reste && a2 < 12) { r2 = appelService(); t += r2.retires; a2++; }
    dit(t === 100 && r2.reste === false, 'S8 deux paquets séparés par 300 jours : retirés tous les deux', { t, a2, r2 });
    // Le réglage ne peut pas ALLONGER le budget (il est borné à 4 s).
    const def = Q("select pg_get_functiondef('public.vrm_purger_journal_nuit()'::regprocedure)");
    dit(/least\(\s*4000\s*,/.test(def), 'S9 `vrm.purge_budget_ms` ne peut que raccourcir les 4 s');
    dit(/interval '90 days'/.test(def) && !/current_setting\([^)]*jours/i.test(def), 'S9 les 90 jours sont écrits en dur (aucun réglage ne les raccourcit)');
  });

  // ── R. la vraie route ──────────────────────────────────────────────────────
  console.log('── R. la route ?moment=sauvegarde (exécutée ; la RPC traduite en SQL, rôle service_role)');
  await essaie('R', async () => {
    Q(`insert into sauvegarde.journal_ecritures(at, op) select now() - interval '95 days' - make_interval(mins => g), 'UPDATE' from generate_series(1, 2000) g;`);
    process.env.SUPABASE_URL = 'https://banc.invalid';
    process.env.SUPABASE_SERVICE_KEY = 'cle-de-service-de-banc-inventee-0123456789';
    process.env.CRON_SECRET = 'cle-banc-cron';
    delete process.env.SAUVEGARDE_CLE;
    const appelsRpc = [];
    let modeRpc = 'sql';
    globalThis.fetch = async (url, o = {}) => {
      const s = String(url);
      if (s.includes('/rest/v1/rpc/vrm_purger_journal_nuit')) {
        const h = Object.fromEntries(Object.entries(o.headers || {}).map(([k, v]) => [k.toLowerCase(), String(v)]));
        appelsRpc.push({ methode: o.method, cle: h.apikey || '', auth: h.authorization || '' });
        if (modeRpc === '404') return new Response(JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }), { status: 404 });
        if (modeRpc === '500') return new Response(JSON.stringify({ message: 'panne inventée' }), { status: 500 });
        // Budget raccourci : la route doit rappeler tant qu'il en reste.
        const j = JSON.parse(Q(`set role service_role; set vrm.purge_budget_ms = '1'; select public.vrm_purger_journal_nuit()::text;`).split('\n').pop());
        return new Response(JSON.stringify(j), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      // Tout le reste (lecture des vendeurs, Storage) : panne ⇒ l'export du jour ne se fait pas (503), c'est voulu ici.
      return new Response(JSON.stringify({ message: 'hors banc' }), { status: 500 });
    };
    const SR = await import('file://' + path.join(RACINE, 'api/ship-reminders.js'));
    const faireRes = () => { const x = { code: null, corps: null }; x.status = (c) => { x.code = c; return x; }; x.json = (b) => { x.corps = b; return x; }; x.setHeader = () => {}; x.end = () => x; return x; };
    const appel = async () => { const res = faireRes(); await SR.default({ method: 'GET', query: { moment: 'sauvegarde' }, headers: { authorization: 'Bearer cle-banc-cron' } }, res); return res; };
    const r1 = await appel();
    const j1 = r1.corps && r1.corps.journal;
    dit(!!j1 && j1.fait === true && j1.installee === true, 'R1 la route appelle la purge et dit son issue (`journal`)', r1.corps);
    dit(appelsRpc.length >= 2 && appelsRpc.length <= 12, 'R1 rappelée tant qu’il en reste, au plus 12 fois', appelsRpc.length);
    dit(appelsRpc.every((a) => a.methode === 'POST' && a.cle.includes('cle-de-service-de-banc')), 'R1 chaque appel part en POST avec la clé de SERVICE');
    dit(j1 && j1.retires === 2000 - N("select count(*) from sauvegarde.journal_ecritures where at < now() - interval '90 days'"), 'R1 le nombre dit = les lignes réellement retirées', j1);
    dit(r1.code === 503, 'R1 le statut reste celui de l’EXPORT des vendeurs (ici en panne : 503), pas celui de la purge', r1.code);
    appelsRpc.length = 0; modeRpc = '404';
    const r2 = await appel();
    dit(r2.corps && r2.corps.journal && r2.corps.journal.installee === false && appelsRpc.length === 1, 'R2 060 pas appliquée (404) : dit `installee: false`, un seul appel, rien ne lève', r2.corps && r2.corps.journal);
    appelsRpc.length = 0; modeRpc = '500';
    const r3 = await appel();
    dit(r3.corps && r3.corps.journal && r3.corps.journal.fait === false && appelsRpc.length === 1, 'R3 erreur 500 : on s’arrête au premier appel (jamais de boucle sur une erreur)', { j: r3.corps && r3.corps.journal, n: appelsRpc.length });
  });

  console.log(`\n${ok} OK, ${ko} KO`);
  process.exit(ko ? 1 : 0);
})();
