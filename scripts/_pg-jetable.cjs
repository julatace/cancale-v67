// ════════════════════════════════════════════════════════════════════════════
//  POSTGRESQL JETABLE pour les audits SQL des lots de l'échelle de la base (5 déc. 2026)
//
//  `demarrer()` : initdb dans un dossier temporaire, serveur sur une socket locale (aucune adresse réseau), effacé à la
//  sortie du processus. JAMAIS la production : aucune clé, aucune URL.
//  `schemaProd(Q)` : `app_data` telle que la prod la porte — (owner, id, data, updated_at), clé (owner, id), index
//  owner, (owner, id text_pattern_ops), id text_pattern_ops ; la VRAIE `vrm_meta` de la 004 et son déclencheur ;
//  UNE politique `owner = (select auth.uid())` (036) ; rôles anon / authenticated / service_role ; `auth.uid()` comme
//  Supabase ; le schéma `sauvegarde` et son journal (pour la 048).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync, execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..');

// `opts.collation` : 'c' (défaut) ou 'icu' — une base qui ne trie PAS en C, comme la prod (ICU en-US, mesuré le 5 déc. : datlocprovider = i) : un index
// sans `text_pattern_ops` n'y sert plus un `LIKE 'préfixe%'` (en C, il le sert toujours : un banc en C ne le verrait pas).
function demarrer(prefixe = 'vrm-pg-', opts = {}) {
  const candidats = [process.env.PG_BIN];
  try { for (const v of fs.readdirSync('/usr/lib/postgresql').sort().reverse()) candidats.push(`/usr/lib/postgresql/${v}/bin`); } catch (_) {}
  const BIN = candidats.find((d) => d && ['initdb', 'pg_ctl', 'postgres', 'psql'].every((n) => fs.existsSync(path.join(d, n))));
  if (!BIN) throw new Error('PostgreSQL absent : audit NON exécuté (PG_BIN requis)');
  let identite = {};
  if (process.getuid && process.getuid() === 0) identite = { uid: Number(execFileSync('id', ['-u', 'postgres'])), gid: Number(execFileSync('id', ['-g', 'postgres'])) };
  const DIR = fs.mkdtempSync(path.join(os.tmpdir(), prefixe));
  if (identite.uid !== undefined) fs.chownSync(DIR, identite.uid, identite.gid);
  const PORT = String(30000 + Math.floor(Math.random() * 20000));
  const serveur = (n, args) => spawnSync(path.join(BIN, n), args, { encoding: 'utf8', ...identite });
  let demarre = false;
  const arreter = () => { if (demarre) { serveur('pg_ctl', ['-D', DIR + '/data', '-m', 'immediate', 'stop']); demarre = false; } fs.rmSync(DIR, { recursive: true, force: true }); };
  process.on('exit', arreter);
  let r = serveur('initdb', ['-D', DIR + '/data', '-U', 'postgres', '--auth=trust', '-E', 'UTF8', '--no-sync'].concat(opts.collation === 'icu'
    ? ['--locale-provider=icu', '--icu-locale=en-US', '--locale=C.UTF-8'] : ['--locale=C']));
  if (r.status !== 0) throw new Error(r.stderr);
  r = serveur('pg_ctl', ['-D', DIR + '/data', '-o', `-p ${PORT} -k ${DIR} -c listen_addresses='' -c fsync=off -c synchronous_commit=off -c shared_buffers=128MB -c jit=off`, '-l', DIR + '/journal', '-w', 'start']);
  if (r.status !== 0) throw new Error(r.stderr);
  demarre = true;
  // `run` rend { ok, out, err } ; `Q` lève sur une erreur. `autocommit` : chaque instruction séparée (CONCURRENTLY).
  const run = (sql, opts = {}) => {
    const args = ['-h', DIR, '-p', PORT, '-U', 'postgres', '-d', 'postgres', '-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1'];
    const res = spawnSync(path.join(BIN, 'psql'), args, { input: sql, encoding: 'utf8', maxBuffer: 1 << 28 });
    return { ok: res.status === 0, out: (res.stdout || '').trim(), err: res.stderr || '' };
  };
  const Q = (sql) => { const x = run(sql); if (!x.ok) throw new Error(x.err.slice(0, 2500)); return x.out; };
  return { BIN, DIR, PORT, run, Q, arreter, icu: opts.collation === 'icu' };
}

const lireMigration = (f) => fs.readFileSync(path.join(RACINE, 'supabase', 'migrations', f), 'utf8');

function schemaProd(Q) {
  const M004 = lireMigration('004-meta-et-rls-rapide.sql');
  const a = M004.indexOf('create or replace function public.vrm_meta(');
  const b = M004.indexOf('for each row execute function public.vrm_meta_trigger();');
  if (a < 0 || b < 0) throw new Error('004 : bloc vrm_meta introuvable');
  Q(`
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role; grant execute on function auth.uid() to anon, authenticated, service_role;
create table public.app_data (owner uuid not null, id text not null, data jsonb, updated_at timestamptz default now(), primary key (owner, id));
create index app_data_owner on public.app_data (owner);
create index app_data_owner_id_prefixe on public.app_data (owner, id text_pattern_ops);
create index app_data_id_prefixe on public.app_data (id text_pattern_ops);
${M004.slice(a, b)}for each row execute function public.vrm_meta_trigger();
alter table public.app_data enable row level security;
create policy tout on public.app_data for all to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
grant select, insert, update, delete on public.app_data to authenticated, service_role;
create schema sauvegarde;
create table sauvegarde.journal_ecritures (id bigserial primary key, at timestamptz default now(), owner uuid, ligne text, op text);
`);
}

module.exports = { demarrer, schemaProd, lireMigration, RACINE };
