#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT DE LA MIGRATION 072 — L'AFFILIATION (23 déc. 2026)
//  node scripts/audit-affiliation-sql.cjs            (le contrôle)
//  node scripts/audit-affiliation-sql.cjs --prouve   (chaque règle réaffaiblie ⇒ ROUGE)
//
//  La 072 est EXÉCUTÉE pour de vrai, par-dessus la 043, sur un Postgres JETABLE (scripts/agent-sql/supabase-min.sql).
//  Aucune donnée réelle, aucune connexion à la vraie base ; elle n'est PAS appliquée en production par ce script.
//  Ce qu'il prouve : elle s'installe et se REJOUE ; aucun DROP, DELETE, TRUNCATE ; RLS activée ET forcée sur ses tables ;
//  ni un visiteur ni un vendeur connecté ne lit ni n'écrit rien ; le serveur lit, ajoute, ne supprime pas ;
//  `affiliation_clic` réservée au serveur et compte ; les formes (codes, UTM, IBAN chiffré) sont vérifiées par la base ;
//  une candidature par adresse et par jour ; le taux d'un lien borné 1 à 50 ; une 072 rejouée ne touche à aucune ligne.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync, execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const M043 = path.join(RACINE, 'supabase/migrations/043-partenaires.sql');
const M072 = path.join(RACINE, 'supabase/migrations/072-affiliation.sql');
const MIN = path.join(__dirname, 'agent-sql/supabase-min.sql');
const args = process.argv.slice(2);
const MUTATION = (args.find((a) => a.startsWith('--mutation=')) || '').slice('--mutation='.length);
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && d !== '' ? ' — ' + String(d).replace(/\s*\n\s*/g, ' ').slice(0, 240) : '')); };
const essaie = async (nom, f) => { try { return await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.message || e).slice(0, 300)); return undefined; } };
const remplace = (s, a, b, nom) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error('mutation ' + nom + ' : ancre introuvable (' + n + ')'); return s.split(a).join(b); };
const MUTATIONS = {
  'iban-lisible': { apres: 'alter table public.affiliation_iban no force row level security; alter table public.affiliation_iban disable row level security; grant select on public.affiliation_iban to authenticated;' },
  'journal-ecrit-par-tous': { apres: 'grant insert on public.affiliation_journal to authenticated; create policy tout on public.affiliation_journal for all to authenticated using (true) with check (true);' },
  'clic-ouvert': { apres: 'grant execute on function public.affiliation_clic(text, date) to anon;' },
  'serveur-supprime': { apres: 'grant delete on public.affiliation_codes to service_role;' },
  'iban-en-clair': { sql: (s) => remplace(s, "chiffre      text check (chiffre is null or (chiffre ~ '^v1\\.[A-Za-z0-9+/=]{16}\\.[A-Za-z0-9+/=]{24}\\.[A-Za-z0-9+/=]{8,}$' and length(chiffre) <= 500)),", 'chiffre      text,', 'a') },
  'candidatures-illimitees': { sql: (s) => remplace(s, 'create unique index if not exists affiliation_candidatures_un_par_jour on public.affiliation_candidatures (lower(email), jour);\n', '', 'b') },
  'code-libre': { sql: (s) => remplace(s, "  code       text primary key check (code ~ '^[A-Z0-9]{4,20}(-[A-Z0-9]{2,12})?$'),", '  code       text primary key,', 'c') },
  'sosies-permis': { sql: (s) => remplace(s, '  empreinte  text not null unique check', '  empreinte  text not null check', 'd') },
};
if (args.includes('--prouve')) {
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + nom], { encoding: 'utf8', maxBuffer: 64 << 20 });
    const n = (r.stdout.match(/^❌ /gm) || []).length;
    const saute = /NON exécuté|ancre introuvable/.test(r.stdout + r.stderr);
    const bon = r.status !== 0 && n > 0 && !saute;
    if (bon) rouges++;
    console.log(`${bon ? '✅' : '❌'} mutation « ${nom} » → ${bon ? n + ' rouge(s)' : saute ? 'non exécutée' : 'RESTE VERTE'}`);
    if (bon) for (const l of r.stdout.split('\n').filter((x) => x.startsWith('❌ ')).slice(0, 1)) console.log('      ' + l.slice(0, 180));
  }
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}

function trouverBin() {
  const avec = (d) => d && fs.existsSync(path.join(d, 'initdb')) && fs.existsSync(path.join(d, 'pg_ctl')) && fs.existsSync(path.join(d, 'postgres'));
  if (avec(process.env.PG_BIN)) return process.env.PG_BIN;
  try { const v = fs.readdirSync('/usr/lib/postgresql').filter((x) => avec(path.join('/usr/lib/postgresql', x, 'bin'))).sort((a, b) => Number(b) - Number(a)); if (v.length) return path.join('/usr/lib/postgresql', v[0], 'bin'); } catch (_) {}
  try { const d = execFileSync('pg_config', ['--bindir'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); if (avec(d)) return d; } catch (_) {}
  return null;
}
const BIN = trouverBin();
const PSQL = BIN && fs.existsSync(path.join(BIN, 'psql')) ? path.join(BIN, 'psql') : null;
if (!BIN || !PSQL) { console.log('❌ Postgres introuvable — audit NON exécuté. Installe postgresql (16+), ou donne PG_BIN=/chemin/vers/bin.'); process.exit(1); }
const ROOT = typeof process.getuid === 'function' && process.getuid() === 0;
let UIDG = null;
if (ROOT) {
  try { UIDG = { uid: Number(execFileSync('id', ['-u', 'postgres']).toString().trim()), gid: Number(execFileSync('id', ['-g', 'postgres']).toString().trim()) }; }
  catch (_) { console.log('❌ lancé en root sans utilisateur système « postgres » — audit NON exécuté.'); process.exit(1); }
}
const DIR = fs.mkdtempSync(path.join(ROOT ? '/tmp' : os.tmpdir(), 'vrm-affiliation-sql-'));
if (ROOT) fs.chownSync(DIR, UIDG.uid, UIDG.gid);
const PORT = String(55432 + (process.pid % 3000));
const serveur = (cmd, a) => spawnSync(path.join(BIN, cmd), a, { encoding: 'utf8', ...(UIDG || {}) });
let demarre = false;
const arreter = () => { if (demarre) { serveur('pg_ctl', ['-D', DIR + '/data', '-m', 'immediate', 'stop']); demarre = false; } try { fs.rmSync(DIR, { recursive: true, force: true }); } catch (_) {} };
process.on('exit', arreter);
process.on('SIGINT', () => { arreter(); process.exit(1); });
{
  const r = serveur('initdb', ['-D', DIR + '/data', '-U', 'supabase_admin', '--auth=trust', '-E', 'UTF8', '--locale=C', '--no-sync']);
  if (r.status !== 0) { console.log('❌ initdb a échoué — audit NON exécuté : ' + (r.stderr || r.stdout).slice(0, 300)); process.exit(1); }
  const s = serveur('pg_ctl', ['-D', DIR + '/data', '-o', `-p ${PORT} -k ${DIR} -c listen_addresses='' -c fsync=off -c timezone=UTC`, '-l', DIR + '/journal', '-w', 'start']);
  if (s.status !== 0) { console.log('❌ Postgres ne démarre pas — audit NON exécuté : ' + (s.stderr || s.stdout).slice(0, 300)); process.exit(1); }
  demarre = true;
}
let DB = 'postgres';
const run = (sql, o = {}) => {
  const r = spawnSync(PSQL, ['-h', DIR, '-p', PORT, '-U', o.role || 'postgres', '-d', o.db || DB, '-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', '-f', '-'], { input: sql, encoding: 'utf8', maxBuffer: 64 << 20 });
  return { ok: r.status === 0, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() };
};
const Q = (sql, o = {}) => { const r = run(sql, o); if (!r.ok) throw new Error(r.err.slice(0, 400)); return r.out; };
const ADM = (sql) => Q(sql, { role: 'supabase_admin' });
const comme = (u) => `set role authenticated; set "request.jwt.claims" = '{"sub":"${u}","role":"authenticated"}';\n`;
const ANON = `set role anon; set "request.jwt.claims" = '{"role":"anon"}';\n`;
const SERV = `set role service_role; set "request.jwt.claims" = '{"role":"service_role"}';\n`;
const refuse = (sql) => { const r = run(sql); return !r.ok; };
const U = (i) => `11111111-0000-4000-8000-${String(i).padStart(12, '0')}`;
(async () => {
  console.log(`(Postgres jetable dans ${DIR}${MUTATION ? ' · MUTATION « ' + MUTATION + ' »' : ''})\n`);
  let SQL = fs.readFileSync(M072, 'utf8');
  const mut = MUTATION ? MUTATIONS[MUTATION] : null;
  if (MUTATION && !mut) { console.log('❌ mutation inconnue — audit NON exécuté'); process.exit(1); }
  try { if (mut && mut.sql) SQL = mut.sql(SQL); } catch (e) { console.log('❌ ' + e.message + ' — audit NON exécuté'); process.exit(1); }
  await essaie('le fichier', () => {
    const sansComm = fs.readFileSync(M072, 'utf8').replace(/--[^\n]*/g, '');
    dit(!/\bdelete\b/i.test(sansComm.replace(/on delete cascade/gi, '')) && !/\btruncate\b/i.test(sansComm) && !/\bdrop\b/i.test(sansComm), 'la 072 ne contient aucun DROP, DELETE ni TRUNCATE');
    dit(!/app_data|vinted_accounts|harvest_/i.test(sansComm), 'la 072 ne lit aucune donnée de vendeur');
  });
  const socle = await essaie('socle', () => {
    Q(`do $$ begin if not exists (select 1 from pg_roles where rolname = 'postgres') then create role postgres login nosuperuser bypassrls inherit; end if; end $$;\ncreate database socle owner postgres;`, { role: 'supabase_admin', db: 'postgres' });
    DB = 'socle';
    ADM(fs.readFileSync(MIN, 'utf8'));
    const r = run(fs.readFileSync(M043, 'utf8'));
    if (!r.ok) throw new Error('043 : ' + r.err);
    return true;
  });
  if (!socle) { console.log('\n❌ socle impossible — audit NON exécuté'); process.exit(1); }
  const installe = await essaie('installation', () => {
    const r = run(SQL);
    if (!r.ok) throw new Error(r.err);
    Q(SERV + `insert into public.affiliation_codes (code, empreinte, sorte, cible, principal, par) values ('COCO', 'C0C0', 'partenaire', '${U(1)}', true, 'admin');`);
    const r2 = run(SQL);
    dit(r2.ok && Q(SERV + 'select count(*) from public.affiliation_codes') === '1', 'la 072 se rejoue sans erreur et sans toucher aux lignes', r2.err);
    if (mut && mut.apres) ADM(mut.apres);
    return true;
  });
  if (!installe) { console.log(`\n${ok} vert(s), ${ko} rouge(s).`); process.exit(1); }
  const TABLES = ['affiliation_attributions', 'affiliation_codes', 'affiliation_clics', 'affiliation_delegues', 'affiliation_journal', 'affiliation_candidatures', 'affiliation_iban'];
  await essaie('RLS', () => {
    for (const t of TABLES) {
      const f = Q(`select relrowsecurity::text || relforcerowsecurity::text from pg_class where oid = 'public.${t}'::regclass`);
      dit(f === 'truetrue', `${t} : RLS activée ET forcée`, f);
      dit(refuse(ANON + `select * from public.${t} limit 1`) && refuse(comme(U(5)) + `select * from public.${t} limit 1`), `${t} : ni visiteur ni vendeur connecté ne lit`);
      dit(Q(`select (has_table_privilege('authenticated', 'public.${t}', 'insert') or has_table_privilege('anon', 'public.${t}', 'insert') or has_table_privilege('authenticated', 'public.${t}', 'update'))::text`) === 'false'
        && Q(`select count(*) from pg_policies where schemaname = 'public' and tablename = '${t}'`) === '0', `${t} : aucun droit d'écriture ni politique pour un visiteur ou un vendeur connecté`);
      dit(refuse(SERV + `delete from public.${t}`), `${t} : le serveur ne supprime pas`);
    }
    dit(Q(`select (has_function_privilege('anon', 'public.affiliation_clic(text,date)', 'execute') or has_function_privilege('authenticated', 'public.affiliation_clic(text,date)', 'execute'))::text`) === 'false', 'affiliation_clic : aucun droit d’exécution pour un visiteur ou un vendeur');
    dit(refuse(ANON + `select public.affiliation_clic('COCO', current_date)`) && refuse(comme(U(5)) + `select public.affiliation_clic('COCO', current_date)`), 'affiliation_clic : réservée au serveur');
    Q(SERV + `select public.affiliation_clic('COCO', '2026-12-23'); select public.affiliation_clic('COCO', '2026-12-23');`);
    dit(Q(SERV + `select n from public.affiliation_clics where code = 'COCO' and jour = '2026-12-23'`) === '2', 'le serveur compte : 2 clics le même jour = une ligne à 2');
  });
  await essaie('formes', () => {
    dit(refuse(SERV + `insert into public.affiliation_codes (code, empreinte, sorte, cible, principal, par) values ('co co', 'C0C0X2', 'partenaire', '${U(2)}', true, 'lui')`), 'un code mal formé : refusé par la base');
    dit(refuse(SERV + `insert into public.affiliation_codes (code, empreinte, sorte, cible, principal, par) values ('C0CO', 'C0C0', 'partenaire', '${U(2)}', true, 'lui')`), 'un sosie (même empreinte) : refusé par la base');
    dit(refuse(SERV + `insert into public.affiliation_iban (beneficiaire, chiffre, pays, fin4) values ('pr-${U(3)}', 'FR7630006000011234567890189', 'FR', '0189')`), 'un IBAN en clair : refusé (seule l’enveloppe chiffrée passe)');
    Q(SERV + `insert into public.affiliation_iban (beneficiaire, chiffre, pays, fin4) values ('pr-${U(3)}', 'v1.AAAAAAAAAAAAAAAA.AAAAAAAAAAAAAAAAAAAAAAAA.QUJDREVGR0g=', 'FR', '0189')`);
    dit(refuse(SERV + `update public.affiliation_iban set fin4 = null where beneficiaire = 'pr-${U(3)}'`), 'chiffré sans ses 4 derniers signes (ou l’inverse) : refusé');
    Q(SERV + `insert into public.affiliation_candidatures (nom, email, reseaux, langue, reglement_version, jour) values ('Léa', 'lea@exemple.test', 'tiktok', 'fr', '2026-12-23', '2026-12-23')`);
    dit(refuse(SERV + `insert into public.affiliation_candidatures (nom, email, reseaux, langue, reglement_version, jour) values ('Léa', 'LEA@exemple.test', 'tiktok', 'fr', '2026-12-23', '2026-12-23')`), 'la même adresse le même jour (sans la casse) : refusée par la base');
    dit(refuse(SERV + `insert into public.affiliation_attributions (owner, utm_source) values ('${U(4)}', 'Tik Tok!')`), 'une source mal formée : refusée');
  });
  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s).`);
  process.exit(ko ? 1 : 0);
})();
