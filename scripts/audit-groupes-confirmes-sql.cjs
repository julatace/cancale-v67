#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT DU BROUILLON 067 — LE CRÉATEUR CONFIRME CHAQUE ENTRÉE DANS UN GROUPE (18 déc.)
//  node scripts/audit-groupes-confirmes-sql.cjs            (le contrôle)
//  node scripts/audit-groupes-confirmes-sql.cjs --prouve   (chaque règle réaffaiblie ⇒ ROUGE)
//  Exécuté sur un Postgres JETABLE (supabase-min + 005-007, 018-020, 025, 051). Identités
//  INVENTÉES. Prouve : AVANT, un code fait entrer (le trou mesuré) ; APRÈS, un code dépose
//  une DEMANDE, on n'est membre qu'après le Oui du créateur ; seul le créateur décide et
//  retire ; un refus bloque 30 jours ; 10 demandes par 24 h ; un groupe « pro » ne peut
//  plus être « public » ; rejouable ; aucun membre existant retiré.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync, execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const M = (f) => path.join(RACINE, 'supabase/migrations', f);
const MIG = path.join(RACINE, 'supabase/brouillons/067-communaute-groupes-confirmes.sql');
const MIN = path.join(__dirname, 'agent-sql/supabase-min.sql');
const SOCLE = ['005-abonnements.sql', '006-acces-abonnement.sql', '007-droits-minimaux.sql'].map(M);
const AVANT = ['018-communaute.sql', '019-communaute-discord-classement.sql', '020-communaute-groupes.sql', '025-communaute-accompagnement.sql', '051-communaute-groupes-pro.sql'].map(M);
const U = {}; for (let i = 1; i <= 30; i++) U['P' + i] = `${String(i).padStart(8, '0')}-4444-4444-8444-444444444444`;
const [A, B, C, D] = [U.P1, U.P2, U.P3, U.P4];
const args = process.argv.slice(2);
const MUTATION = (args.find((a) => a.startsWith('--mutation=')) || '').slice('--mutation='.length);
const PROUVE = args.includes('--prouve');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && d !== '' ? ' — ' + String(d).replace(/\s*\n\s*/g, ' ').slice(0, 300) : '')); };
const essaie = async (nom, f) => { try { return await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.message || e).slice(0, 300)); return undefined; } };
const remplace = (s, avant, apres, nom) => { const n = s.split(avant).length - 1; if (n !== 1) throw new Error('mutation ' + nom + ' : ancre introuvable (' + n + ')'); return s.split(avant).join(apres); };
const MUTATIONS = {
  'code-fait-entrer': (s) => remplace(s, "  -- AUCUNE ligne dans vrm_communaute_membres : on n'est pas membre avant le Oui du créateur.\n", "  insert into public.vrm_communaute_membres (groupe, pid) values (gr.id, mp) on conflict do nothing;\n", 'cfe').replace(/  if pg_catalog\.strpos\(pg_catalog\.pg_get_functiondef\('public\.vrm_communaute_groupe_rejoindre[\s\S]*?end if;\n/, ''),
  'decider-par-autrui': (s) => remplace(s, "  if not public.vrm_groupe_est_createur(p_groupe, moi) then return jsonb_build_object('ok', false, 'raison', 'pas-createur'); end if;\n  if p_oui is null", "  if p_oui is null", 'dpa'),
  'retirer-par-autrui': (s) => remplace(s, "  if not public.vrm_groupe_est_createur(p_groupe, moi) then return jsonb_build_object('ok', false, 'raison', 'pas-createur'); end if;\n  if exists", "  if exists", 'rpa'),
  'refus-oublie': (s) => remplace(s, "  if d.etat = 'refuse' and d.decide_le > pg_catalog.now() - interval '30 days' then", "  if false then", 'ro'),
  'sans-plafond': (s) => remplace(s, "x.demande_le > pg_catalog.now() - interval '24 hours') >= 10 then", "x.demande_le > pg_catalog.now() - interval '24 hours') >= 1000 then", 'sp'),
  'pro-public': (s) => remplace(s, "begin new.visibilite := 'invitation'; return new; end", "begin return new; end", 'pp'),
};
if (PROUVE) {
  const noms = Object.keys(MUTATIONS); let rouges = 0;
  for (const nom of noms) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + nom], { encoding: 'utf8', maxBuffer: 64 << 20 });
    const n = (r.stdout.match(/^❌ /gm) || []).length, sautee = /NON exécuté|ancre introuvable/.test(r.stdout + r.stderr);
    const bon = r.status !== 0 && n > 0 && !sautee; if (bon) rouges++;
    console.log(`${bon ? '✅' : '❌'} mutation « ${nom} » → ${bon ? n + ' contrôle(s) au rouge' : (sautee ? 'audit non exécuté ou ancre introuvable' : 'RESTE VERTE')}`);
  }
  console.log(`\n${rouges}/${noms.length} mutations attrapées.`); process.exit(rouges === noms.length ? 0 : 1);
}
if (!fs.existsSync(MIG)) { console.log('❌ le brouillon 067 est absent : un code de groupe fait toujours entrer sans le créateur'); process.exit(1); }
function trouverBin() {
  const avec = (d) => d && fs.existsSync(path.join(d, 'initdb')) && fs.existsSync(path.join(d, 'pg_ctl')) && fs.existsSync(path.join(d, 'postgres'));
  if (avec(process.env.PG_BIN)) return process.env.PG_BIN;
  try { const v = fs.readdirSync('/usr/lib/postgresql').filter((x) => avec(path.join('/usr/lib/postgresql', x, 'bin'))).sort((a, b) => Number(b) - Number(a)); if (v.length) return path.join('/usr/lib/postgresql', v[0], 'bin'); } catch (_) {}
  try { const d = execFileSync('pg_config', ['--bindir'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); if (avec(d)) return d; } catch (_) {}
  return null;
}
const BIN = trouverBin();
const PSQL = BIN && fs.existsSync(path.join(BIN, 'psql')) ? path.join(BIN, 'psql') : null;
if (!BIN || !PSQL) { console.log('❌ Postgres introuvable (initdb, pg_ctl, postgres, psql) — audit NON exécuté. Installe postgresql (16+), ou donne PG_BIN=/chemin/vers/bin.'); process.exit(1); }
const ROOT = typeof process.getuid === 'function' && process.getuid() === 0;
let UIDG = null;
if (ROOT) {
  try { UIDG = { uid: Number(execFileSync('id', ['-u', 'postgres']).toString().trim()), gid: Number(execFileSync('id', ['-g', 'postgres']).toString().trim()) }; }
  catch (_) { console.log('❌ lancé en root sans utilisateur système « postgres » — audit NON exécuté.'); process.exit(1); }
}
const DIR = fs.mkdtempSync(path.join(ROOT ? '/tmp' : os.tmpdir(), 'vrm-groupes-confirmes-sql-'));
if (ROOT) fs.chownSync(DIR, UIDG.uid, UIDG.gid);
const PORT = String(60432 + (process.pid % 2000));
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
const argsPsql = (role, db) => ['-h', DIR, '-p', PORT, '-U', role, '-d', db, '-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', '-f', '-'];
let DB = 'postgres';
const run = (sql, o = {}) => {
  const r = spawnSync(PSQL, argsPsql(o.role || 'postgres', o.db || DB), { input: sql, encoding: 'utf8', maxBuffer: 64 << 20 });
  return { ok: r.status === 0, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() };
};
const Q = (sql, o = {}) => { const r = run(sql, o); if (!r.ok) throw new Error(r.err.slice(0, 400)); return r.out; };
const ADM = (sql) => Q(sql, { role: 'supabase_admin' });
const comme = (u) => `set role authenticated; set "request.jwt.claims" = '{"sub":"${u}","role":"authenticated"}';\n`;
const ANON = `set role anon; set "request.jwt.claims" = '{"role":"anon"}';\n`;
const SERVEUR = `set role service_role; set "request.jwt.claims" = '{"role":"service_role"}';\n`;
const enRun = (u, sql) => run(comme(u) + sql);
const J = (u, sql) => { const r = enRun(u, sql); if (!r.ok) throw new Error(r.err.slice(0, 300)); return JSON.parse(r.out.split('\n').filter(Boolean).pop() || 'null'); };
const fraiche = (nom, modele) => { ADM(`drop database if exists ${nom}`); Q(`create database ${nom} template ${modele} owner postgres`, { db: 'postgres', role: 'supabase_admin' }); DB = nom; };
const lit = (x) => x === null ? 'null' : "'" + String(x).replace(/'/g, "''") + "'";
const jb = (o) => o === null ? 'null' : lit(JSON.stringify(o)) + '::jsonb';

const rejoindre = (u, pseudo) => J(u, `select public.vrm_communaute_rejoindre(${lit(pseudo)}, 'Lyon', 'FR', 45.75, 4.85);`);
const pidDe = (u) => Q(`select pid from public.vrm_communaute_profils where owner = '${u}'`);
const creer = (u, nom) => J(u, `select public.vrm_communaute_groupe_creer(${lit(nom)});`);
const entrer = (u, code) => J(u, `select public.vrm_communaute_groupe_rejoindre(${lit(code)});`);
const membre = (g, u) => Q(`select count(*) from public.vrm_communaute_membres where groupe = '${g}' and pid = (select pid from public.vrm_communaute_profils where owner = '${u}') and quitte_le is null`) === '1';
const decider = (u, g, pid, oui) => J(u, `select public.vrm_communaute_groupe_decider(${lit(g)}, ${lit(pid)}, ${oui});`);
const retirer = (u, g, pid) => J(u, `select public.vrm_communaute_groupe_retirer(${lit(g)}, ${lit(pid)});`);

(async () => {
  console.log(`(Postgres jetable dans ${DIR}${MUTATION ? ' · MUTATION « ' + MUTATION + ' »' : ''})\n`);
  let SQL = fs.readFileSync(MIG, 'utf8');
  if (MUTATION && !MUTATIONS[MUTATION]) { console.log('❌ mutation inconnue — audit NON exécuté'); process.exit(1); }
  try { if (MUTATION) SQL = MUTATIONS[MUTATION](SQL); } catch (e) { console.log('❌ ' + e.message + ' — audit NON exécuté'); process.exit(1); }
  const socleOk = await essaie('socle', () => {
    Q(`do $$ begin if not exists (select 1 from pg_roles where rolname = 'postgres') then create role postgres login nosuperuser bypassrls inherit; end if; end $$;\ncreate database socle owner postgres;`, { role: 'supabase_admin', db: 'postgres' });
    DB = 'socle';
    ADM(fs.readFileSync(MIN, 'utf8'));
    ADM('alter table auth.users add column if not exists email text;');
    ADM('insert into auth.users (id) values ' + Object.values(U).map((u) => `('${u}')`).join(', ') + ';');
    for (const f of SOCLE) Q(fs.readFileSync(f, 'utf8'));
    for (const f of AVANT) Q(fs.readFileSync(f, 'utf8'));
    return true;
  });
  if (!socleOk) { console.log('\n❌ socle impossible — audit NON exécuté'); process.exit(1); }
  await essaie('le fichier', () => {
    const sans = fs.readFileSync(MIG, 'utf8').replace(/--[^\n]*/g, '');
    dit(!/\bdrop\b/i.test(sans) && !/\btruncate\b/i.test(sans) && !/\bdelete\b/i.test(sans), 'aucune suppression dans le 067');
  });
  fraiche('base', 'socle');
  let g1, code1;
  await essaie('avant', () => {
    rejoindre(A, 'alice'); rejoindre(B, 'bruno'); rejoindre(C, 'chloe'); rejoindre(D, 'dora');
    const g = creer(A, 'Les Lyonnais'); g1 = g.id; code1 = g.code;
    const r = entrer(D, code1);
    dit(r.ok === true && membre(g1, D), 'AVANT le 067 : un simple code fait entrer Dora (le trou mesuré en production)');
  });
  const installe = await essaie('installer', () => {
    const r = run(SQL); dit(r.ok && /ESSAI OK/.test(r.err + r.out), 'le 067 s’installe et dit « ESSAI OK »', r.ok ? '' : r.err.slice(0, 300));
    const r2 = run(SQL); dit(r2.ok, 'rejouable', r2.ok ? '' : r2.err.slice(0, 200));
    return r.ok;
  });
  if (!installe) { console.log(`\n${ok} vert(s), ${ko} rouge(s).`); process.exit(1); }
  await essaie('code = demande', () => {
    dit(membre(g1, D), 'Dora, entrée avant, reste membre (personne n’est retiré)');
    const r = entrer(B, code1);
    dit(r.ok === true && r.statut === 'attente', 'APRÈS : le code dépose une DEMANDE « en attente »', JSON.stringify(r));
    dit(!membre(g1, B), 'Bruno n’est PAS membre avant le Oui');
    dit(entrer(B, code1).deja === true && !membre(g1, B), 'retaper le code ne fait toujours pas entrer');
    const at = J(A, 'select public.vrm_communaute_groupe_attente();');
    dit(at.demandes.length === 1 && at.demandes[0].pseudo === 'bruno' && !JSON.stringify(at).includes(B), 'Alice (créatrice) voit la demande : pseudo et ville, aucun compte');
    dit(J(C, 'select public.vrm_communaute_groupe_attente();').demandes.length === 0, 'Chloé (pas créatrice) ne voit rien');
    const mes = J(B, 'select public.vrm_communaute_groupe_mes_demandes();');
    dit(mes.length === 1 && mes[0].etat === 'attente' && mes[0].nom === 'Les Lyonnais', 'Bruno voit sa demande « en attente »');
  });
  await essaie('decider', () => {
    dit(decider(C, g1, pidDe(B), true).raison === 'pas-createur' && !membre(g1, B), 'Chloé ne peut pas faire entrer Bruno');
    dit(decider(B, g1, pidDe(B), true).raison === 'pas-createur' && !membre(g1, B), 'Bruno ne peut pas s’accepter lui-même');
    dit(decider(A, g1, pidDe(B), true).ok === true && membre(g1, B), 'Alice dit Oui : Bruno est membre');
    entrer(C, code1);
    dit(decider(A, g1, pidDe(C), false).statut === 'refuse' && !membre(g1, C), 'Alice dit Non à Chloé');
    dit(entrer(C, code1).raison === 'refuse-recemment', 'Chloé refusée ne peut pas redemander pendant 30 jours');
  });
  await essaie('retirer', () => {
    dit(retirer(B, g1, pidDe(D)).raison === 'pas-createur' && membre(g1, D), 'un membre ne retire personne');
    dit(retirer(A, g1, pidDe(D)).retire === true && !membre(g1, D), 'la créatrice retire Dora');
    dit(retirer(A, g1, pidDe(A)).raison === 'soi' && membre(g1, A), 'la créatrice ne se retire pas elle-même');
  });
  await essaie('plafond', () => {
    for (let i = 5; i <= 16; i++) rejoindre(U['P' + i], 'p' + i);
    const codes = []; for (let i = 5; i <= 16; i++) codes.push(creer(U['P' + i], 'Groupe ' + i).code);
    rejoindre(U.P20, 'emma'); let n = 0, refus = '';
    for (const c of codes) { const r = entrer(U.P20, c); if (r.ok) n++; else refus = refus || r.raison; }
    dit(n === 10 && refus === 'plafond-demandes', '10 demandes par 24 h, la 11e refusée', n + ' ' + refus);
  });
  await essaie('pro', () => {
    const g = J(A, `select public.vrm_accomp_pro_creer('Coaching', '', 'Alice', 'public', '');`);
    const v = Q(`select visibilite from public.vrm_accomp_pro_groupes where groupe = '${g.id}'`);
    dit(v === 'invitation', 'groupe « pro » demandé en public : il reste « sur invitation »', JSON.stringify(g) + ' ' + v);
    const r = J(B, `select public.vrm_accomp_pro_demander(${lit(g.code)}, 'Bruno', 'rien');`);
    dit(r.statut === 'attente', 'groupe « pro » : le lien seul ne fait pas entrer, la demande attend', JSON.stringify(r));
  });
  await essaie('droits', () => {
    dit(!run(ANON + 'select public.vrm_communaute_groupe_attente();').ok, 'anon : rien');
    dit(!enRun(A, 'select count(*) from public.vrm_communaute_groupe_demandes;').ok, 'la table n’est pas lisible directement');
  });
  console.log(`\n${ok} vert(s), ${ko} rouge(s).`);
  process.exit(ko ? 1 : 0);
})();
