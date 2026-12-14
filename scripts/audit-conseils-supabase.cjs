#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  057 — LES CONSEILS DE SUPABASE, la migration EXÉCUTÉE sur PostgreSQL jetable (7 déc. 2026)
//
//    node scripts/audit-conseils-supabase.cjs            le dépôt
//    node scripts/audit-conseils-supabase.cjs --prouve   rouge sur origin/main, puis chaque mutation rouge
//
//  Récit et verdict de chaque conseil : docs/passation/2026-12-07-couts-limites.md §1.
//  Base jetable de la forme de la prod (scripts/_pg-jetable.cjs) + les droits par défaut de Supabase (toute fonction
//  créée dans `public` est exécutable par anon, authenticated, service_role ET PUBLIC — relevé en prod le 7 déc.), la
//  vraie 054 (famille) et les 4 autres fonctions relevées exécutables par anon (corps sans importance ici : seuls leurs
//  DROITS sont jugés ; signatures exactes de la prod). 20 000 lignes de volume. Il juge :
//   C1 l'état d'avant est celui de la prod : anon exécute les 8 fonctions (sinon on teste une fiction) ;
//   C2 l'essai annulé est celui que fabrique scripts/essai-annule.cjs, il passe et ne garde rien ;
//   C3 la 057 passe, puis rejouée une seconde fois aussi ;
//   C4 plus AUCUNE fonction de `public` exécutable par anon ; un appel sans compte est refusé (42501) ;
//   C5 authenticated et service_role gardent les 8 ;
//   C6 un vendeur connecté écrit encore : le déclencheur remplit `meta` (vrm_meta appelée sous SON rôle) ;
//   C7 `famille(app_data)` reste dépliable : sans `SET`, et le filtre `famille like …` tel que PostgREST l'écrit
//      prend l'index `app_data_famille_owner` (corriger le conseil « search_path mutable » le casserait) ;
//   C8 la 057 ne touche aucune donnée : aucun drop / delete / update / truncate / alter table ; app_data identique ;
//   C9 sur une base où une des fonctions n'existe pas, la 057 passe quand même.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const RACINE = process.env.CONSEILS_RACINE || path.join(__dirname, '..');
const { demarrer, schemaProd } = require(path.join(RACINE, 'scripts', '_pg-jetable.cjs'));
const { fabriquer } = require(path.join(RACINE, 'scripts', 'essai-annule.cjs'));
const M057 = path.join(RACINE, 'supabase', 'migrations', '057-conseils-supabase.sql');
const M054 = path.join(RACINE, 'supabase', 'migrations', '054-famille-index.sql');
const ESSAI = path.join(RACINE, 'supabase', 'essais', '057-essai-annule.sql');

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 400) : '')); } };
const A = '11111111-1111-4111-8111-111111111111';
const HUIT = ['vrm_meta', 'vrm_meta_trigger', 'vrm_famille', 'famille', 'vrm_cle_num', 'vrm_nums_garage', 'vrm_ebay_ids', 'vrm_regle_acces'];
const LISTE = HUIT.map((n) => `'${n}'`).join(',');

// Les droits par défaut de Supabase, puis les fonctions telles que la prod les porte.
function base(Q, run, { sansEbay = false } = {}) {
  schemaProd(Q);
  Q(`grant usage on schema public to anon, authenticated, service_role;
     grant execute on all functions in schema public to public, anon, authenticated, service_role;
     alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
     grant select on public.app_data to anon;
     create policy vrm_anon_ferme on public.app_data as restrictive for all to anon using (false) with check (false);`);
  const r = run(fs.readFileSync(M054, 'utf8'));
  if (!r.ok) throw new Error('054 : ' + r.err);
  Q(`create function public.vrm_cle_num(v jsonb) returns text language sql immutable set search_path = '' as $$ select v::text $$;
     create function public.vrm_nums_garage(d jsonb) returns jsonb language sql immutable set search_path = '' as $$ select d $$;
     create function public.vrm_regle_acces(a boolean, b boolean, s text, t timestamp with time zone) returns boolean
       language sql stable set search_path = '' as $$ select a $$;
     ${sansEbay ? '' : `create function public.vrm_ebay_ids(i text, d jsonb) returns text[] language sql immutable set search_path = '' as $$ select array[i] $$;`}`);
}

const anonPeut = (Q) => Q(`select coalesce(string_agg(proname, ',' order by proname), '') from pg_proc where pronamespace = 'public'::regnamespace and has_function_privilege('anon', oid, 'EXECUTE')`);
const roleGarde = (Q, role) => Q(`select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname in (${LISTE}) and has_function_privilege('${role}', oid, 'EXECUTE')`);

function executer() {
  for (const f of [M057, M054, ESSAI]) if (!fs.existsSync(f)) { dit(false, `${path.relative(RACINE, f)} existe`); return; }
  const sql057 = fs.readFileSync(M057, 'utf8');

  // C8 statique — hors commentaires, aucune instruction qui touche une donnée ou une structure.
  const code = sql057.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
  const interdit = /\b(drop|delete|truncate|update\s+public|insert\s+into|alter\s+table|create\s+policy)\b/i.exec(code);
  dit(!interdit, 'C8 la 057 ne porte ni drop, ni delete, ni update, ni truncate, ni alter table, ni politique', interdit && interdit[0]);

  const pg = demarrer('vrm-057-', { collation: 'icu' }); const { Q, run } = pg;
  try {
    base(Q, run);
    Q(`insert into app_data (owner, id, data)
       select ('00000000-0000-4000-8000-' || lpad((g % 50)::text, 12, '0'))::uuid,
              (array['harvest_31757_txn_','harvest_31757_conv_','email_inconnu_','email_track_colissimo_','cmd_dist_','email_bord_'])[1 + g % 6] || g,
              jsonb_build_object('status', (array['available','delivered','info'])[1 + g % 3])
         from generate_series(1, 20000) g;
       analyze app_data;`);
    const empreinte = () => Q(`select md5(string_agg(owner::text || id || coalesce(data::text,'') || coalesce(meta::text,''), '|' order by owner, id)) from app_data`);
    const avant = empreinte();

    // C1 — l'état d'avant = la prod.
    dit(anonPeut(Q) === [...HUIT].sort().join(','), 'C1 avant la 057, anon exécute les 8 fonctions (comme la prod le 7 déc.)', anonPeut(Q));

    // C2 — l'essai annulé.
    dit(fs.readFileSync(ESSAI, 'utf8') === fabriquer(M057).contenu, 'C2 l’essai annulé est exactement celui que fabrique scripts/essai-annule.cjs depuis la 057');
    const e = run(fs.readFileSync(ESSAI, 'utf8'));
    dit(e.ok, 'C2 l’essai annulé passe jusqu’au bout (contrôles compris)', e.err);
    dit(anonPeut(Q) === [...HUIT].sort().join(','), 'C2 après ROLLBACK : les droits sont ceux d’avant (rien gardé)');

    // C3 — la 057, puis rejouée.
    const r1 = run(sql057); dit(r1.ok, 'C3 la 057 passe', r1.err);
    const r2 = run(sql057); dit(r2.ok, 'C3 la 057 rejouée une seconde fois passe aussi', r2.err);

    // C4 — anon.
    dit(anonPeut(Q) === '', 'C4 plus aucune fonction de public exécutable par anon', anonPeut(Q));
    const refus = run(`set role anon; select public.vrm_regle_acces(true, true, 'x', now());`);
    dit(!refus.ok && /permission denied/i.test(refus.err), 'C4 un appel sans compte (anon) est refusé', refus.err || refus.out);
    const refusF = run(`set role anon; select public.famille(a) from public.app_data a limit 1;`);
    dit(!refusF.ok && /permission denied/i.test(refusF.err), 'C4 la colonne calculée famille est refusée à anon', refusF.err || refusF.out);

    // C4 bis — la sonde de schéma sans compte (api/_lib/session.js, `select=owner&limit=1` sous la clé publique) reste
    // une lecture qui RÉUSSIT (RLS rend 0 ligne) : la 057 ne retire pas le SELECT d'anon (007).
    const sonde = run(`set role anon; select count(*) from (select owner from public.app_data limit 1) x;`);
    dit(sonde.ok && sonde.out.trim() === '0', 'C4 la sonde de schéma sans compte passe toujours (0 ligne, aucune erreur)', sonde.err || sonde.out);

    // C5 — authenticated et service_role gardent.
    dit(roleGarde(Q, 'authenticated') === '8', 'C5 authenticated garde les 8', roleGarde(Q, 'authenticated'));
    dit(roleGarde(Q, 'service_role') === '8', 'C5 service_role garde les 8', roleGarde(Q, 'service_role'));

    // C6 — une écriture d'un vendeur connecté : le déclencheur remplit meta.
    const ecrit = run(`select set_config('request.jwt.claim.sub', '${A}', false); set role authenticated;
      insert into public.app_data (owner, id, data) values ('${A}', 'harvest_31757_txn_999', '{"capturedAt":"2026-12-07","status":"x"}');
      select meta is not null from public.app_data where owner = '${A}' and id = 'harvest_31757_txn_999';
      select count(*) from public.app_data where public.famille(app_data) = 'harvest_txn' and owner = '${A}';`);
    dit(ecrit.ok && /^t\n1$/m.test(ecrit.out.split('\n').slice(-2).join('\n')), 'C6 un vendeur connecté écrit, meta remplie, famille lisible', ecrit.err || ecrit.out);
    Q(`delete from public.app_data where owner = '${A}' and id = 'harvest_31757_txn_999'`);

    // C7 — famille dépliable : sans SET, et l'index sert le filtre de PostgREST.
    dit(Q(`select (proconfig is null)::text from pg_proc where oid = to_regprocedure('public.famille(public.app_data)')`) === 'true', 'C7 famille(app_data) sans SET (dépliable par le planificateur)');
    const plan = Q(`set enable_seqscan = off; set role service_role;
      explain (costs off) select id from public.app_data where public.famille(app_data) like 'harvest\\_txn%';`);
    dit(/app_data_famille_owner/.test(plan), 'C7 le filtre famille like … (PostgREST) prend l’index app_data_famille_owner', plan.replace(/\n/g, ' | '));

    // C8 dynamique — aucune ligne touchée.
    dit(empreinte() === avant, 'C8 app_data identique avant / après');
  } finally { pg.arreter(); }

  // C9 — une base où vrm_ebay_ids n'existe pas.
  const pg2 = demarrer('vrm-057b-', { collation: 'icu' });
  try {
    base(pg2.Q, pg2.run, { sansEbay: true });
    const r = pg2.run(sql057);
    dit(r.ok && anonPeut(pg2.Q) === '', 'C9 une fonction absente est sautée : la 057 passe et ferme les 7 autres', r.err || anonPeut(pg2.Q));
  } finally { pg2.arreter(); }
}

(async () => {
  console.log('057 — conseils de Supabase, PostgreSQL jetable');
  try { executer(); } catch (e) { dit(false, 'a levé', e.stack || e.message); }
  console.log(`\n${ok} ✅  ${ko} ❌`);
  if (process.argv.includes('--prouve')) prouver();
  process.exit(ko ? 1 : 0);
})();

function prouver() {
  const SCRIPT = 'scripts/audit-conseils-supabase.cjs';
  const lancer = (racine) => { try { cp.execFileSync(process.execPath, [path.join(racine, SCRIPT)], { env: Object.assign({}, process.env, { CONSEILS_RACINE: racine }), stdio: 'pipe' }); return 0; } catch (e) { return e.status || 1; } };
  const copie = () => {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'conseils-m-'));
    fs.mkdirSync(path.join(t, 'scripts')); fs.mkdirSync(path.join(t, 'supabase'));
    for (const f of [SCRIPT, 'scripts/_pg-jetable.cjs', 'scripts/essai-annule.cjs']) fs.copyFileSync(path.join(RACINE, f), path.join(t, f));
    for (const d of ['migrations', 'essais']) cp.execSync(`cp -r "${path.join(RACINE, 'supabase', d)}" "${t}/supabase/${d}"`);
    return t;
  };
  const base = process.env.CONSEILS_AVANT || 'origin/main';
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'conseils-avant-'));
  cp.execSync(`git -C "${RACINE}" archive ${base} scripts/_pg-jetable.cjs scripts/essai-annule.cjs supabase | tar -x -C "${tmp}"`);
  fs.copyFileSync(path.join(RACINE, SCRIPT), path.join(tmp, SCRIPT));
  const avant = lancer(tmp);
  console.log(avant ? `🔴 sur ${base} : rouge (attendu : la 057 n’existe pas)` : `⚠️ sur ${base} : VERT — l’audit ne prouve rien`);
  let rate = avant ? 0 : 1;
  fs.rmSync(tmp, { recursive: true, force: true });
  const F = 'supabase/migrations/057-conseils-supabase.sql';
  const MUT = [
    ['anon garde le droit', F, "revoke execute on function %s from public, anon'", "revoke execute on function %s from public'"],
    ['PUBLIC garde le droit (anon en hérite)', F, "revoke execute on function %s from public, anon'", "revoke execute on function %s from anon'"],
    ['une fonction oubliée', F, "    'public.vrm_regle_acces(boolean, boolean, text, timestamp with time zone)'", "    'public.vrm_rien()'"],
    ['le vendeur perd vrm_meta (écriture cassée)', F, "grant execute on function %s to authenticated, service_role'", "revoke execute on function %s from authenticated'"],
    ['famille-search-path (le conseil suivi à la lettre)', F, '\ncommit;', "\nalter function public.famille(public.app_data) set search_path = '';\ncommit;"],
    ['une fonction absente fait échouer', F, '    continue when f is null;\n', ''],
    ['essai modifié à la main', 'supabase/essais/057-essai-annule.sql', 'rollback;', 'commit;'],
  ];
  for (const [nom, fic, de, vers] of MUT) {
    const t = copie(); const f = path.join(t, fic); const s = fs.readFileSync(f, 'utf8');
    if (!s.includes(de)) { console.log(`⚠️ mutation « ${nom} » : motif introuvable`); rate++; continue; }
    fs.writeFileSync(f, s.split(de).join(vers));
    if (/migrations/.test(fic)) cp.execFileSync(process.execPath, [path.join(t, 'scripts', 'essai-annule.cjs'), f], { stdio: 'pipe' });
    const r = lancer(t);
    console.log(r ? `🔴 mutation « ${nom} » : rouge (attendu)` : `⚠️ mutation « ${nom} » : VERTE`);
    if (!r) rate++;
    fs.rmSync(t, { recursive: true, force: true });
  }
  if (rate) process.exit(1);
}
