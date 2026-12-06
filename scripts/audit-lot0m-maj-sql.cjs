#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LOT 0-M — la migration 056 (`updated_at` posé par la base) EXÉCUTÉE sur PostgreSQL jetable (5 déc. 2026)
//
//    node scripts/audit-lot0m-maj-sql.cjs            le dépôt
//    node scripts/audit-lot0m-maj-sql.cjs --prouve   rouge sur origin/main, puis chaque mutation rouge
//
//   M1 l'essai annulé est celui que fabrique scripts/essai-annule.cjs, il passe, il ne laisse RIEN ;
//   M2 la 056 passe, rejouée aussi ;
//   M3 l'heure envoyée par le client est IGNORÉE : insertion, mise à jour, upsert de PostgREST (`on conflict do update`
//      qui recopie l'`updated_at` du client) — toujours l'heure de la base ; une écriture sous RLS (authenticated) aussi ;
//   M4 lire « depuis » : une transaction LONGUE (commencée avant, validée après) porte une heure plus ancienne que la
//      dernière vue — la lecture stricte `> vu` la RATE, la lecture avec chevauchement `>= vu − 10 s` la trouve
//      (la règle écrite dans la 056 et le plan) ;
//   M5 l'index `(owner, updated_at)` est valide et choisi pour « les lignes d'un vendeur depuis » ;
//   M6 la `meta` de la 004 est toujours remplie (les deux déclencheurs cohabitent) ;
//   M7 le marqueur est posé ; aucune ligne existante n'a été réécrite (leurs `updated_at` d'avant restent).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const RACINE = process.env.LOT0M_RACINE || path.join(__dirname, '..');
const { demarrer, schemaProd } = require(path.join(RACINE, 'scripts', '_pg-jetable.cjs'));
const { fabriquer } = require(path.join(RACINE, 'scripts', 'essai-annule.cjs'));
const M056 = path.join(RACINE, 'supabase', 'migrations', '056-updated-at-base.sql');
const ESSAI = path.join(RACINE, 'supabase', 'essais', '056-essai-annule.sql');

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 500) : '')); } };
const A = '11111111-1111-4111-8111-111111111111';

async function executer(collation) {
  for (const f of [M056, ESSAI]) if (!fs.existsSync(f)) { dit(false, `${path.relative(RACINE, f)} existe`); return; }
  const pg = demarrer('vrm-lot0m-', { collation }); const { Q, run } = pg;
  try {
    if (pg.icu) dit(Q(`select datlocprovider::text || ' ' || daticulocale || ' ' || pg_encoding_to_char(encoding) from pg_database where datname = current_database()`) === 'i en-US UTF8', 'base ICU en-US UTF8, la forme de la vraie base');
    schemaProd(Q);
    Q(`insert into app_data (owner, id, data, updated_at) select '${A}', 'ancienne_' || g, '{"capturedAt":"2026-01-01"}', '2026-01-01' from generate_series(1, 2000) g;
       insert into app_data (owner, id, data, updated_at) select ('00000000-0000-4000-8000-' || lpad((g % 40)::text, 12, '0'))::uuid, 'v_' || g, '{}', now() - (g || ' minutes')::interval from generate_series(1, 20000) g;
       analyze app_data;`);
    const anciennes = () => Q(`select md5(string_agg(id || updated_at::text, '|' order by id)) from app_data where owner = '${A}' and id like 'ancienne\\_%'`);
    const avant = anciennes();

    // M1
    dit(fs.readFileSync(ESSAI, 'utf8') === fabriquer(M056).contenu, 'M1 l’essai annulé est exactement celui que fabrique scripts/essai-annule.cjs depuis la 056');
    const e = run(fs.readFileSync(ESSAI, 'utf8'));
    dit(e.ok && /\btrue\b/.test(e.out), 'M1 l’essai annulé passe (l’heure du client y est déjà ignorée)', e.err || e.out);
    dit(Q(`select (select count(*) from pg_trigger where tgname = 'vrm_maj_par_la_base') + (select count(*) from pg_class where relname = 'app_data_owner_maj') + (select count(*) from app_data where id in ('app_data_maj_fiable','essai_056_horloge'))`) === '0',
      'M1 après ROLLBACK : ni déclencheur, ni index, ni marqueur, ni ligne d’essai');

    // M2
    const r1 = run(fs.readFileSync(M056, 'utf8')); dit(r1.ok, 'M2 la 056 passe', r1.err);
    const r2 = run(fs.readFileSync(M056, 'utf8')); dit(r2.ok, 'M2 la 056 rejouée passe aussi', r2.err);
    if (!r1.ok) return;

    // M3
    const recent = (id) => Q(`select (updated_at > now() - interval '1 minute')::text from app_data where owner = '${A}' and id = '${id}'`);
    Q(`insert into app_data (owner, id, data, updated_at) values ('${A}', 'x1', '{}', '2001-01-01')`);
    dit(recent('x1') === 'true', 'M3 insertion avec une heure du client (2001) : l’heure de la base est gardée');
    Q(`insert into app_data (owner, id, data, updated_at) values ('${A}', 'x2', '{}', now()); update app_data set updated_at = '2001-01-01', data = '{"a":1}' where owner = '${A}' and id = 'x2'`);
    dit(recent('x2') === 'true', 'M3 mise à jour qui impose 2001 : l’heure de la base');
    Q(`insert into app_data (owner, id, data, updated_at) values ('${A}', 'x2', '{"b":2}', '2001-01-01') on conflict (owner, id) do update set data = excluded.data, updated_at = excluded.updated_at`);
    dit(recent('x2') === 'true', 'M3 upsert à la PostgREST (`merge-duplicates` recopie l’updated_at du client) : l’heure de la base');
    const rls = run(`select set_config('request.jwt.claim.sub', '${A}', false); set role authenticated;
      insert into app_data (owner, id, data, updated_at) values ('${A}', 'x3', '{}', '2001-01-01'); reset role;
      select (updated_at > now() - interval '1 minute')::text from app_data where owner = '${A}' and id = 'x3';`);
    dit(rls.ok && rls.out.split('\n').pop() === 'true', 'M3 sous RLS (authenticated), même chose', rls.err);

    // M4 — la transaction longue : commencée AVANT, validée APRÈS une écriture plus récente.
    const lente = new Promise((res) => {
      const p = cp.spawn(path.join(pg.BIN, 'psql'), ['-h', pg.DIR, '-p', pg.PORT, '-U', 'postgres', '-d', 'postgres', '-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1']);
      let err = ''; p.stderr.on('data', (d) => { err += d; });
      p.on('close', (code) => res({ code, err }));
      p.stdin.end(`begin; insert into app_data (owner, id, data) values ('${A}', 'longue', '{}'); select pg_sleep(2); commit;`);
    });
    await new Promise((r) => setTimeout(r, 600));            // la longue a commencé (son now() est figé)
    Q(`insert into app_data (owner, id, data) values ('${A}', 'courte', '{}')`);
    const vu = Q(`select max(updated_at) from app_data where owner = '${A}'`);   // le lecteur passe : il a vu « courte »
    const fin = await lente;
    dit(fin.code === 0, 'M4 la transaction longue est validée', fin.err);
    const strict = Q(`select count(*) from app_data where owner = '${A}' and id = 'longue' and updated_at > '${vu}'`);
    const chev = Q(`select count(*) from app_data where owner = '${A}' and id = 'longue' and updated_at >= '${vu}'::timestamptz - interval '10 seconds'`);
    dit(strict === '0' && chev === '1', 'M4 la lecture stricte `> vu` rate la transaction longue ; avec chevauchement de 10 s elle la trouve (règle de lecture prouvée)', `strict ${strict} · chevauchement ${chev}`);

    // M5
    dit(Q(`select indisvalid::text || ' ' || pg_get_indexdef(i.indexrelid) from pg_index i join pg_class c on c.oid = i.indexrelid where c.relname = 'app_data_owner_maj'`)
      === 'true CREATE INDEX app_data_owner_maj ON public.app_data USING btree (owner, updated_at)', 'M5 index valide, exactement (owner, updated_at) — le vendeur d’abord');
    const plan = Q(`explain (costs off) select id from app_data where owner = '00000000-0000-4000-8000-000000000007' and updated_at >= now() - interval '30 minutes'`);
    dit(/app_data_owner_maj/.test(plan), 'M5 l’index est choisi pour « les lignes d’un vendeur depuis »', plan);

    // M6
    Q(`insert into app_data (owner, id, data) values ('${A}', 'harvest_9_txn_1', '{"payload":{"transaction":{"id":1,"status":450}}}')`);
    dit(Q(`select meta->>'status' from app_data where owner = '${A}' and id = 'harvest_9_txn_1'`) === '450', 'M6 la meta de la 004 est toujours posée');

    // M7
    dit(Q(`select (data->>'version') from app_data where owner = '00000000-0000-0000-0000-000000000000' and id = 'app_data_maj_fiable'`) === '1', 'M7 le marqueur est posé (version 1)');
    dit(anciennes() === avant, 'M7 aucune ligne existante réécrite : les updated_at d’avant restent');
  } finally { pg.arreter(); }
}

(async () => {
  console.log('Lot 0-M — 056 updated_at posé par la base, PostgreSQL jetable');
  // Deux passes : en C, et en ICU en-US UTF8 comme la vraie base (mesuré le 5 déc. : datlocprovider = i, en_US.UTF-8).
  for (const collation of ['c', 'icu']) {
    console.log(`\n── base en ${collation === 'icu' ? 'ICU en-US (comme la prod)' : 'C'}`);
    try { await executer(collation); } catch (e) { dit(false, `a levé (${collation})`, e.stack || e.message); }
  }
  console.log(`\n${ok} ✅  ${ko} ❌`);
  if (process.argv.includes('--prouve')) prouver();
  process.exit(ko ? 1 : 0);
})();

function prouver() {
  const lancer = (racine) => { try { cp.execFileSync(process.execPath, [path.join(racine, 'scripts', 'audit-lot0m-maj-sql.cjs')], { env: Object.assign({}, process.env, { LOT0M_RACINE: racine }), stdio: 'pipe' }); return 0; } catch (e) { return e.status || 1; } };
  const copie = () => { const t = fs.mkdtempSync(path.join(os.tmpdir(), 'lot0m-m-')); for (const d of ['scripts', 'supabase']) cp.execSync(`cp -r "${path.join(RACINE, d)}" "${t}/${d}"`); return t; };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lot0m-avant-'));
  cp.execSync(`git -C "${RACINE}" archive origin/main | tar -x -C "${tmp}"`);
  for (const f of ['scripts/audit-lot0m-maj-sql.cjs', 'scripts/_pg-jetable.cjs', 'scripts/essai-annule.cjs']) fs.copyFileSync(path.join(RACINE, f), path.join(tmp, f));
  const avant = lancer(tmp);
  console.log(avant ? '🔴 sur origin/main : rouge (attendu : la 056 n’existe pas)' : '⚠️ sur origin/main : VERT — l’audit ne prouve rien');
  let rate = avant ? 0 : 1;
  const F = 'supabase/migrations/056-updated-at-base.sql';
  const MUT = [
    ['l’heure du client gagne', F, 'new.updated_at := now();', 'new.updated_at := coalesce(new.updated_at, now());'],
    ['déclencheur à l’insertion seulement', F, 'before insert or update on public.app_data', 'before insert on public.app_data'],
    ['index sans owner', F, 'on public.app_data (owner, updated_at);', 'on public.app_data (updated_at);'],
    ['migration pas rejouable', F, 'create index concurrently if not exists app_data_owner_maj', 'create index concurrently app_data_owner_maj'],
  ];
  for (const [nom, fic, de, vers] of MUT) {
    const t = copie(); const f = path.join(t, fic); const s = fs.readFileSync(f, 'utf8');
    if (!s.includes(de)) { console.log(`⚠️ mutation « ${nom} » : motif introuvable`); rate++; continue; }
    fs.writeFileSync(f, s.split(de).join(vers));
    cp.execFileSync(process.execPath, [path.join(t, 'scripts', 'essai-annule.cjs'), f]);
    const r = lancer(t);
    console.log(r ? `🔴 mutation « ${nom} » : rouge (attendu)` : `⚠️ mutation « ${nom} » : VERTE`);
    if (!r) rate++;
    fs.rmSync(t, { recursive: true, force: true });
  }
  if (rate) process.exit(1);
}
