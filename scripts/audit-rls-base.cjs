#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// LA BASE EST FERMÉE À CHAQUE LIGNE — node scripts/audit-rls-base.cjs [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// (22 déc. 2026, securite-rls-22dec) La faille n°1 d'un SaaS codé avec une IA : une table Supabase sans RLS, ou une
// politique `using (true)`, et la clé publique (dans chaque navigateur) lit tout. Ici, TOUTES les migrations de
// supabase/migrations/ sont rejouées, dans l'ordre, par le VRAI script (scripts/essai/appliquer-migrations.mjs) sur
// un Postgres JETABLE à la forme d'un projet Supabase neuf — y compris SES DROITS PAR DÉFAUT (Supabase donne tout à
// `anon` et `authenticated` sur ce qui est créé dans `public` : une migration qui l'oublie laisse la porte ouverte) —
// puis le CATALOGUE final est relu :
//   B1  chaque table (et partition) de `public` a la RLS ;
//   B2  aucune vue ni vue matérialisée lisible par `anon`/`authenticated` sans `security_invoker` (une vue passe
//       par-dessus la RLS de ses tables) ;
//   B3  aucune politique PERMISSIVE `using (true)` / `with check (true)` pour anon, authenticated ou public ;
//       chaque politique permissive d'un client lit `auth.uid()` (ou la porte d'équipe `vrm_equipe_vendeur()`) ;
//   B4  `anon` n'a, sur une table de `public`, que la lecture (filtrée par la RLS) — jamais écrire, vider, poser un
//       déclencheur ou une clé étrangère ;
//   B5  `authenticated` n'a ni TRUNCATE (que la RLS ne filtre pas), ni REFERENCES, ni TRIGGER ;
//   B6  chaque fonction SECURITY DEFINER a un `search_path` figé (vide, ou terminé par `pg_temp`) ;
//   B7  une fonction SECURITY DEFINER n'est appelable par `anon` que si elle est dans la liste relue (page publique
//       d'un formateur) ; par `authenticated` que si son corps lit `auth.uid()` ou si elle est dans la liste relue
//       (elle délègue la garde à une fonction qui la lit) ;
//   B8  aucun seau de stockage public ; les politiques de `storage.objects` lisent `auth.uid()` ;
//   B9  `anon`/`authenticated` n'ont l'usage d'aucun autre schéma que public et realtime (exposer un schéma dans les
//       réglages de l'API n'ouvrirait rien) ;
//   B10 `anon` n'a l'usage d'aucune séquence de `public` ;
//   B11 une table ou une séquence créée PLUS TARD dans `public` ne donne rien à `anon` (droits par défaut) ;
//   B12 les tâches pg_cron n'appellent que `vrm_cron.appeler` ou la purge de leur historique ; `vrm_cron` n'est pas
//       appelable par un client ;
//   B13 les politiques de `realtime.messages` lisent `auth.uid()`.
//   B14 (28 déc., revue sécurité v18) une table qui garderait un IBAN EN CLAIR (`parrainage_iban`, 049, remplacée par
//       `affiliation_iban` chiffrée, 072) n'est inscriptible par AUCUN rôle client ni par la clé de service (084).
//   B15 (29 déc., revue sécurité v18) les jetons Vinted de `vinted_accounts` ne se relisent par aucun client (086).
// AUCUNE base réelle : rien n'est lu ni écrit ailleurs que dans le Postgres jetable, détruit à la fin.
// --prouve : chaque mutation (une migration en plus qui rouvre une porte) doit rendre l'audit ROUGE.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const SCRIPT = path.join(R, 'scripts/essai/appliquer-migrations.mjs');

// Les fonctions SECURITY DEFINER relues une à une (22 déc.) : appelables par un client sans lire `auth.uid()` dans
// LEUR corps, parce qu'elles délèguent la garde ou ne rendent que du public.
const DEFINER_ANON_RELUES = new Set(['vrm_form_page']);   // la page publique d'un formateur : nom, présentation, groupes montrés
const DEFINER_CLIENT_RELUES = new Set([
  'vrm_form_page',
  'vrm_equipe_colis',            // garde : vrm_equipe_actif(p_vendeur) — auth.uid() membre ACTIF du vendeur
  'vrm_equipe_vendeur',          // l'en-tête x-vrm-equipe n'est cru que si vrm_equipe_actif() le confirme
  'vrm_communaute_classement',   // le classement public (inscrits seulement), calculé par vrm_communaute_classement_calc
  'vrm_maj_par_la_base_prete',   // (083) oui / non : le déclencheur et l'index de la 056 sont-ils posés ? aucun paramètre, lit le catalogue seul, aucune ligne d'un vendeur
  'vrm_accomp_pro_apercu',       // l'aperçu d'un groupe par SON code : délègue à vrm_accomp_apercu (qui lit auth.uid())
]);

const MUTATIONS = [
  ['une table sans RLS', 'create table public.zz_fuite (owner uuid default auth.uid(), secret text);'],
  ['une politique using (true) pour anon', 'create policy zz_tout on public.ventes for select to anon using (true);'],
  ['une vue qui passe par-dessus la RLS', 'create view public.zz_vue as select owner, id from public.app_data; grant select on public.zz_vue to anon, authenticated;'],
  ['une fonction SECURITY DEFINER sans search_path', "create function public.zz_def() returns int language sql security definer as $$ select 1 $$;"],
  ['une fonction SECURITY DEFINER ouverte à anon', "create function public.zz_lire(p uuid) returns jsonb language sql security definer set search_path = '' as $$ select data from public.app_data where owner = p limit 1 $$; grant execute on function public.zz_lire(uuid) to anon;"],
  ['un seau de stockage public', "update storage.buckets set public = true where id = 'detourage';"],
  ['anon peut écrire subscriptions (066 annulée)', 'grant insert, truncate on public.subscriptions to anon;'],
  ['authenticated peut vider une table', 'grant truncate on public.ventes to authenticated;'],
  ['un schéma interne ouvert', 'grant usage on schema sauvegarde to anon;'],
  ['les droits par défaut rendus à anon', 'alter default privileges in schema public grant all on tables to anon;'],
  ['une tâche cron qui lit tout', "select cron.schedule('zz-fuite', '* * * * *', 'select * from public.app_data');"],
  ['une politique permissive sans auth.uid()', 'create policy zz_equipe on public.colis for select to authenticated using (owner is not null);'],
  ['la table des IBAN en clair redevient inscriptible', 'grant insert, update on public.parrainage_iban to service_role;'],
  ['les jetons Vinted redeviennent lisibles', 'grant select on public.vinted_accounts to authenticated;'],
];

if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const [nom, sql] of MUTATIONS) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-rls-mut-'));
    for (const f of fs.readdirSync(path.join(R, 'supabase/migrations'))) fs.copyFileSync(path.join(R, 'supabase/migrations', f), path.join(d, f));
    fs.writeFileSync(path.join(d, '999-mutation.sql'), sql + '\n');
    const r = spawnSync(process.execPath, [__filename], { encoding: 'utf8', timeout: 600000, env: { ...process.env, AUDIT_RACINE: R, ESSAI_MIGRATIONS: d } });
    fs.rmSync(d, { recursive: true, force: true });
    const rouge = r.status !== 0;
    if (rouge) rouges++;
    const preuve = (r.stdout || '').split('\n').find((l) => l.startsWith('❌')) || '';
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE' : 'encore vert'} ${preuve.slice(0, 200)}`);
  }
  console.log(`\n${rouges === MUTATIONS.length ? '✅' : '❌'} ${rouges}/${MUTATIONS.length} mutations rouges`);
  process.exit(rouges === MUTATIONS.length ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d !== '' ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')); } };
const PG_BIN = process.env.PG_BIN || (() => { try { return fs.readdirSync('/usr/lib/postgresql').sort((a, b) => Number(b) - Number(a)).map((v) => `/usr/lib/postgresql/${v}/bin`)[0]; } catch (_) { return ''; } })();
const B = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-audit-rls-'));
const ROOT = process.getuid && process.getuid() === 0;
const SOUS = (cmd, args) => (ROOT ? ['runuser', ['-u', 'postgres', '--', cmd, ...args]] : [cmd, args]);
const PORT = 20000 + Math.floor(Math.random() * 20000);
const U = `postgresql://banc@127.0.0.1:${PORT}/essai`;
const PSQL = path.join(PG_BIN, 'psql');
const q = (sql, base = U) => { const r = spawnSync(PSQL, [base, '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-At', '-F', '\t', '-c', sql], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); if (r.status !== 0) throw new Error(r.stderr); const t = r.stdout.replace(/\n+$/, ''); return t ? t.split('\n').map((l) => l.split('\t')) : []; };
const qf = (f) => { const r = spawnSync(PSQL, [U, '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-f', f], { encoding: 'utf8' }); if (r.status !== 0) throw new Error(r.stderr); };
function arreter() {
  try { const [c, a] = SOUS(path.join(PG_BIN, 'pg_ctl'), ['-D', path.join(B, 'pg'), '-m', 'immediate', 'stop']); spawnSync(c, a); } catch (_) {}
  try { fs.rmSync(B, { recursive: true, force: true }); } catch (_) {}
}
// Les droits par défaut d'un projet Supabase (ce que le tableau de bord crée à la naissance du projet).
const DROITS_SUPABASE = `
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;

try {
  fs.mkdirSync(path.join(B, 'pg')); fs.mkdirSync(path.join(B, 'sock'));
  if (ROOT) { spawnSync('chown', ['postgres', path.join(B, 'pg'), path.join(B, 'sock')]); fs.chmodSync(B, 0o755); }
  let [c, a] = SOUS(path.join(PG_BIN, 'initdb'), ['-D', path.join(B, 'pg'), '-U', 'banc', '--auth=trust', '-E', 'UTF8', '--locale=C']);
  if (spawnSync(c, a).status !== 0) throw new Error('initdb');
  [c, a] = SOUS(path.join(PG_BIN, 'pg_ctl'), ['-D', path.join(B, 'pg'), '-o', `-p ${PORT} -k ${path.join(B, 'sock')} -c listen_addresses=127.0.0.1 -c fsync=off`, '-l', path.join(B, 'pg', 'log'), '-w', 'start']);
  if (spawnSync(c, a).status !== 0) throw new Error('pg_ctl');
  q('create database essai', `postgresql://banc@127.0.0.1:${PORT}/postgres`);
  qf(path.join(R, 'scripts/sauvegarde/stub-supabase.sql')); qf(path.join(R, 'scripts/essai/stub-storage.sql'));
  const droits = path.join(B, 'droits-supabase.sql'); fs.writeFileSync(droits, DROITS_SUPABASE); qf(droits);
} catch (e) { dit(false, 'Postgres jetable monté', String(e.message || e)); arreter(); process.exit(1); }

try {
  const r = spawnSync(process.execPath, [SCRIPT], { encoding: 'utf8', env: { PATH: process.env.PATH, HOME: process.env.HOME, PSQL, ESSAI_DB_URL: U, ...(process.env.ESSAI_MIGRATIONS ? { ESSAI_MIGRATIONS: process.env.ESSAI_MIGRATIONS } : {}) } });
  const derniere = (r.stdout || '').trim().split('\n').pop();
  if (r.status !== 0) { dit(false, 'toutes les migrations passent', derniere); throw new Error('stop'); }
  dit(true, 'toutes les migrations passent (' + derniere + ')');

  const SCH = "n.nspname = 'public'";
  // B1
  const sansRls = q(`select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where ${SCH} and c.relkind in ('r','p') and not c.relrowsecurity order by 1`).map((x) => x[0]);
  const nTables = Number(q(`select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace where ${SCH} and c.relkind in ('r','p')`)[0][0]);
  dit(nTables > 50 && sansRls.length === 0, `B1 chaque table de public a la RLS (${nTables} tables)`, sansRls.join(', '));
  // B2
  const vues = q(`select c.relname, c.relkind, coalesce(array_to_string(c.reloptions, ','), '') from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where ${SCH} and c.relkind in ('v','m') and (has_table_privilege('anon', c.oid, 'select') or has_table_privilege('authenticated', c.oid, 'select'))`)
    .filter(([, k, o]) => k === 'm' || !/security_invoker=(true|on|1)/i.test(o)).map((x) => x[0] + (x[1] === 'm' ? ' (matérialisée)' : ''));
  dit(vues.length === 0, 'B2 aucune vue lisible par un client sans security_invoker', vues.join(', '));
  // B3
  const pols = q(`select schemaname || '.' || tablename, policyname, permissive, array_to_string(roles, ','), coalesce(qual, ''), coalesce(with_check, '')
    from pg_policies where schemaname = 'public'`);
  const clientRole = (roles) => roles.split(',').some((x) => ['anon', 'authenticated', 'public'].includes(x));
  const ouvertes = pols.filter(([, , p, roles, qu, wc]) => p === 'PERMISSIVE' && clientRole(roles) && (qu.trim() === 'true' || wc.trim() === 'true'));
  dit(ouvertes.length === 0, `B3 aucune politique permissive using (true) pour un client (${pols.length} politiques)`, ouvertes.map((x) => x[0] + '/' + x[1]).join(', '));
  const sansUid = pols.filter(([, , p, roles, qu, wc]) => p === 'PERMISSIVE' && clientRole(roles) && !/auth\.uid\(\)|vrm_equipe_vendeur\(\)/.test(qu + ' ' + wc));
  dit(sansUid.length === 0, 'B3 chaque politique permissive d’un client lit auth.uid()', sansUid.map((x) => `${x[0]}/${x[1]} : ${x[4].slice(0, 80)}`).join(' · '));
  // B4, B5
  const droitsAnon = q(`select table_name, string_agg(privilege_type, ',' order by privilege_type) from information_schema.role_table_grants
    where grantee = 'anon' and table_schema = 'public' group by 1`).filter(([, d]) => d !== 'SELECT');
  dit(droitsAnon.length === 0, 'B4 anon ne peut, sur une table de public, que lire (filtré par la RLS)', droitsAnon.map((x) => `${x[0]}: ${x[1]}`).join(' · '));
  const droitsAuth = q(`select table_name, string_agg(privilege_type, ',' order by privilege_type) from information_schema.role_table_grants
    where grantee = 'authenticated' and table_schema = 'public' and privilege_type in ('TRUNCATE','REFERENCES','TRIGGER') group by 1`);
  dit(droitsAuth.length === 0, 'B5 authenticated n’a ni TRUNCATE, ni REFERENCES, ni TRIGGER', droitsAuth.map((x) => `${x[0]}: ${x[1]}`).join(' · '));
  // B6, B7
  const defs = q(`select n.nspname || '.' || p.proname, coalesce(array_to_string(p.proconfig, '|'), ''), has_function_privilege('anon', p.oid, 'execute'),
    has_function_privilege('authenticated', p.oid, 'execute'), (p.prosrc ~ 'auth\\.uid\\(\\)'), p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where p.prosecdef and n.nspname not in ('pg_catalog', 'information_schema', 'auth', 'storage', 'realtime', 'cron', 'net', 'vault', 'extensions')`);
  const sp = (cfg) => { const m = /(?:^|\|)search_path=([^|]*)/.exec(cfg); return m ? m[1].trim() : null; };
  const spMauvais = defs.filter(([, cfg]) => { const v = sp(cfg); return v === null || !(v === '' || v === '""' || /(^|,\s*)pg_temp$/.test(v)); });
  dit(defs.length > 50 && spMauvais.length === 0, `B6 chaque fonction SECURITY DEFINER a un search_path figé (${defs.length} fonctions)`, spMauvais.map((x) => `${x[0]} [${sp(x[1])}]`).join(', '));
  const anonDef = defs.filter(([, , an, , , nom]) => an === 't' && !DEFINER_ANON_RELUES.has(nom));
  dit(anonDef.length === 0, 'B7 aucune fonction SECURITY DEFINER appelable par anon hors de la liste relue', anonDef.map((x) => x[0]).join(', '));
  const authDef = defs.filter(([, , , au, uid, nom]) => au === 't' && uid !== 't' && !DEFINER_CLIENT_RELUES.has(nom));
  dit(authDef.length === 0, 'B7 chaque fonction SECURITY DEFINER d’un client lit auth.uid() (ou délègue, liste relue)', authDef.map((x) => x[0]).join(', '));
  // B8
  const seaux = q('select id from storage.buckets where public').map((x) => x[0]);
  dit(seaux.length === 0, `B8 aucun seau de stockage public (${q('select count(*) from storage.buckets')[0][0]} seau(x))`, seaux.join(', '));
  const polStock = q(`select policyname, coalesce(qual, '') || ' ' || coalesce(with_check, ''), permissive, array_to_string(roles, ',') from pg_policies where schemaname = 'storage'`)
    .filter(([, t, p, roles]) => p === 'PERMISSIVE' && clientRole(roles) && !/auth\.uid\(\)/.test(t));
  dit(polStock.length === 0, 'B8 chaque politique de storage.objects lit auth.uid()', polStock.map((x) => x[0]).join(', '));
  // B9, B10, B11
  const schemas = q(`select nspname from pg_namespace where nspname not in ('public', 'realtime', 'pg_catalog', 'information_schema') and nspname not like 'pg_%'
    and (has_schema_privilege('anon', oid, 'usage') or has_schema_privilege('authenticated', oid, 'usage'))`).map((x) => x[0]);
  dit(schemas.length === 0, 'B9 aucun autre schéma utilisable par un client', schemas.join(', '));
  const seq = q(`select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where ${SCH} and c.relkind = 'S' and case when c.relkind = 'S' then has_sequence_privilege('anon', c.oid, 'usage') else false end`).map((x) => x[0]);
  dit(seq.length === 0, 'B10 anon n’utilise aucune séquence de public', seq.join(', '));
  const parDefaut = q(`select d.defaclobjtype, array_to_string(d.defaclacl, ' ') from pg_default_acl d join pg_namespace n on n.oid = d.defaclnamespace
    where n.nspname = 'public' and d.defaclobjtype in ('r', 'S')`).filter(([, acl]) => /(^|\s)anon=[a-zA-Z]+\//.test(acl));
  dit(parDefaut.length === 0, 'B11 une table ou séquence créée plus tard ne donne rien à anon', parDefaut.map((x) => x.join(' ')).join(' · '));
  // B12
  const taches = q('select jobname, command from cron.job');
  const tachesKo = taches.filter(([, c]) => !/^\s*select vrm_cron\.appeler\('\/api\/[a-z0-9?=&_-]+', \d+\)\s*;?\s*$/i.test(c) && !/^\s*delete from cron\.job_run_details where end_time < now\(\) - interval '\d+ days'\s*;?\s*$/i.test(c));
  dit(taches.length > 0 && tachesKo.length === 0, `B12 les tâches pg_cron n’appellent que vrm_cron.appeler ou la purge (${taches.length} tâches)`, tachesKo.map((x) => `${x[0]}: ${x[1].slice(0, 80)}`).join(' · '));
  const cronClient = q(`select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'vrm_cron'
    and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))`).map((x) => x[0]);
  dit(cronClient.length === 0, 'B12 vrm_cron n’est appelable par aucun client', cronClient.join(', '));
  // B13
  const rt = q(`select policyname, coalesce(qual, '') || ' ' || coalesce(with_check, ''), array_to_string(roles, ',') from pg_policies where schemaname = 'realtime'`)
    .filter(([, t, roles]) => clientRole(roles) && !/auth\.uid\(\)/.test(t));
  dit(rt.length === 0, 'B13 les politiques de realtime.messages lisent auth.uid()', rt.map((x) => x[0]).join(', '));
  // B14
  const IBAN_EN_CLAIR = ['parrainage_iban'];
  const ibanEcrit = q(`select table_name || ':' || grantee || ':' || privilege_type from information_schema.role_table_grants
    where table_schema = 'public' and table_name in (${IBAN_EN_CLAIR.map((t) => `'${t}'`).join(', ')})
      and grantee in ('anon', 'authenticated', 'service_role', 'PUBLIC') and privilege_type in ('INSERT', 'UPDATE')`).map((x) => x[0]);
  const ibanPresentes = Number(q(`select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname in (${IBAN_EN_CLAIR.map((t) => `'${t}'`).join(', ')})`)[0][0]);
  dit(ibanPresentes === IBAN_EN_CLAIR.length && ibanEcrit.length === 0, 'B14 aucun rôle ne peut écrire un IBAN en clair (parrainage_iban : lecture et effacement seulement)', ibanEcrit.join(', '));
  // B15 (29 déc., revue sécurité v18, 086) les jetons Vinted ne se relisent pas depuis un navigateur ; le reste se lit et s'écrit.
  const JETONS = ['access_token', 'refresh_token', 'csrf_token'];
  const lisibles = q(`select r || ':' || c from unnest(array['anon','authenticated']) r, unnest(array[${JETONS.map((t) => `'${t}'`).join(',')}]) c
    where exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'vinted_accounts' and column_name = c)
      and has_column_privilege(r, 'public.vinted_accounts', c, 'select')`).map((x) => x[0]);
  const reste = q(`select has_column_privilege('authenticated', 'public.vinted_accounts', 'vinted_user_id', 'select') and has_column_privilege('authenticated', 'public.vinted_accounts', 'owner', 'select')
    and has_column_privilege('authenticated', 'public.vinted_accounts', 'refresh_token', 'update')`)[0][0];
  dit(lisibles.length === 0 && reste === 't', 'B15 les jetons Vinted (access, refresh, csrf) ne se relisent par aucun client ; le reste se lit, le PATCH qui les vide passe', `lisibles : ${lisibles.join(', ')} · reste ${reste}`);
} catch (e) { if (String(e.message) !== 'stop') dit(false, 'lecture du catalogue', String(e.message || e)); }
finally { arreter(); }
console.log(`\n${ok} ✅ · ${ko} ❌`);
process.exit(ko ? 1 : 0);
