#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT DU BROUILLON 066 — « VEUX-TU M'AJOUTER SUR DISCORD ? » (18 déc.)
//  node scripts/audit-demande-discord-sql.cjs            (le contrôle)
//  node scripts/audit-demande-discord-sql.cjs --prouve   (chaque règle réaffaiblie ⇒ ROUGE)
//
//  Le 066 est EXÉCUTÉ sur un Postgres JETABLE (supabase-min + 005-007, 018-020
//  telles quelles : la base de production n'a ni la 046 ni la 047). Identités
//  INVENTÉES. Prouve : une demande ne porte AUCUN texte ; une par personne et par
//  paire ; 10 par 24 h ; seul celui qui la reçoit répond, une fois ; le Discord de
//  l'autre n'est rendu qu'APRÈS le Oui (ni sur la carte, ni avant) ; un Non ne
//  révèle rien ; bloquer ⇒ plus de demande dans aucun sens, refus identique à
//  « introuvable » ; signaler sans texte libre ; la messagerie libre FERMÉE mais
//  l'historique intact ; la fonction de la route réservée à la clé de service ;
//  rejouable ; « Fermer mon compte » détache.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync, execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const M = (f) => path.join(RACINE, 'supabase/migrations', f);
const MIG = path.join(RACINE, 'supabase/brouillons/066-communaute-demande-discord.sql');
const MIN = path.join(__dirname, 'agent-sql/supabase-min.sql');
const SOCLE = ['005-abonnements.sql', '006-acces-abonnement.sql', '007-droits-minimaux.sql'].map(M);
const AVANT = ['018-communaute.sql', '019-communaute-discord-classement.sql', '020-communaute-groupes.sql'].map(M);
const U = {}; for (let i = 1; i <= 30; i++) U['P' + i] = `${String(i).padStart(8, '0')}-3333-4333-8333-333333333333`;
const [A, B, C, D] = [U.P1, U.P2, U.P3, U.P4];
const args = process.argv.slice(2);
const MUTATION = (args.find((a) => a.startsWith('--mutation=')) || '').slice('--mutation='.length);
const PROUVE = args.includes('--prouve');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && d !== '' ? ' — ' + String(d).replace(/\s*\n\s*/g, ' ').slice(0, 300) : '')); };
const essaie = async (nom, f) => { try { return await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.message || e).slice(0, 300)); return undefined; } };
const remplace = (s, avant, apres, nom) => { const n = s.split(avant).length - 1; if (n !== 1) throw new Error('mutation ' + nom + ' : ancre introuvable (' + n + ')'); return s.split(avant).join(apres); };
const MUTATIONS = {
  'paire-deux-fois': (s) => remplace(s, "  if exists (select 1 from public.vrm_communaute_demandes_discord d where d.de = moi and d.a = cible) then\n    return jsonb_build_object('ok', false, 'raison', 'deja');\n  end if;\n", '', 'p1').replace("  constraint vrm_demande_discord_paire unique (de, a)\n", "  constraint vrm_demande_discord_paire check (true)\n"),
  'sans-plafond': (s) => remplace(s, "where d.de = moi and d.cree_le > pg_catalog.now() - interval '24 hours') >= 10 then", "where d.de = moi and d.cree_le > pg_catalog.now() - interval '24 hours') >= 1000 then", 'pl'),
  'repondre-par-autrui': (s) => remplace(s, "   where d.id = p_id and d.a = moi and d.etat = 'attente'", "   where d.id = p_id and d.etat = 'attente'", 'ra'),
  'repondre-deux-fois': (s) => remplace(s, "   where d.id = p_id and d.a = moi and d.etat = 'attente'", "   where d.id = p_id and d.a = moi", 'r2'),
  'discord-avant-oui': (s) => remplace(s, "       where (d.de = moi or d.a = moi) and d.etat = 'oui' and not public.vrm_demande_discord_bloque(d.de, d.a)), '[]'::jsonb),", "       where (d.de = moi or d.a = moi) and not public.vrm_demande_discord_bloque(d.de, d.a)), '[]'::jsonb),", 'dao'),
  'carte-discord': (s) => remplace(s, "                     'discord', case when p.owner = auth.uid() then p.discord end,", "                     'discord', p.discord,", 'cd'),
  'sans-blocage': (s) => remplace(s, "  if public.vrm_demande_discord_bloque(moi, cible) then return jsonb_build_object('ok', false, 'raison', 'introuvable'); end if;\n", '', 'sb'),
  'blocage-trahi': (s) => remplace(s, "  if public.vrm_demande_discord_bloque(moi, cible) then return jsonb_build_object('ok', false, 'raison', 'introuvable'); end if;", "  if public.vrm_demande_discord_bloque(moi, cible) then return jsonb_build_object('ok', false, 'raison', 'bloque'); end if;", 'bt'),
  'ecrire-ouvert': (s) => remplace(s, "revoke all on function public.vrm_communaute_ecrire(uuid, text) from public, anon, authenticated;\n", '', 'eo').replace(/  if pg_catalog\.has_function_privilege\('authenticated', 'public\.vrm_communaute_ecrire[\s\S]*?end if;\n/, ''),
  'ouverts-public': (s) => remplace(s, "grant execute on function public.vrm_communaute_discord_ouverts(uuid) to service_role;", "grant execute on function public.vrm_communaute_discord_ouverts(uuid) to service_role, authenticated;", 'op').replace(/  if pg_catalog\.has_function_privilege\('authenticated', 'public\.vrm_communaute_discord_ouverts[\s\S]*?end if;\n/, ''),
  'texte-libre': (s) => remplace(s, "  if coalesce(p_raison, '') not in ('insulte', 'spam', 'arnaque', 'autre') then return jsonb_build_object('ok', false, 'raison', 'motif'); end if;\n", '', 'tl'),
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
if (!fs.existsSync(MIG)) { console.log('❌ le brouillon 066 est absent : aucune demande Discord, la messagerie libre reste ouverte'); process.exit(1); }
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
const DIR = fs.mkdtempSync(path.join(ROOT ? '/tmp' : os.tmpdir(), 'vrm-demande-discord-sql-'));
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

const rejoindre = (u, pseudo, lat = 45.75, lon = 4.85) => J(u, `select public.vrm_communaute_rejoindre(${lit(pseudo)}, 'Lyon', 'FR', ${lat}, ${lon});`);
const carte = (u) => J(u, 'select public.vrm_communaute_carte();');
const pidDe = (u) => Q(`select pid from public.vrm_communaute_profils where owner = '${u}'`);
const demander = (u, pid) => J(u, `select public.vrm_communaute_discord_demander(${lit(pid)});`);
const repondre = (u, id, oui) => J(u, `select public.vrm_communaute_discord_repondre(${lit(id)}, ${oui});`);
const lire = (u) => J(u, 'select public.vrm_communaute_discord_demandes();');
const bloquer = (u, pid, oui) => J(u, `select public.vrm_communaute_bloquer_pid(${lit(pid)}, ${oui});`);
const signaler = (u, pid, r) => J(u, `select public.vrm_communaute_signaler_pid(${lit(pid)}, ${lit(r)});`);
const discord = (u, d) => J(u, `select public.vrm_communaute_discord(${lit(d)});`);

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
    dit(!/\bdrop\b/i.test(sans) && !/\btruncate\b/i.test(sans), 'aucun DROP ni TRUNCATE dans le 066');
    dit((sans.match(/\bdelete\b/gi) || []).length === 1 && /delete from public\.vrm_communaute_blocages b where b\.qui = moi and b\.bloque = cible;/.test(sans), 'une seule suppression : « Débloquer », par celui qui a bloqué');
    dit(!/(update|delete from|alter table)\s+public\.vrm_communaute_(messages|conversations)\b/i.test(sans), 'le 066 ne touche ni aux messages ni aux conversations d’avant');
    dit(!/\btexte\b|\bmessage\b/i.test((sans.match(/create table if not exists public\.vrm_communaute_demandes_discord[\s\S]*?\);/) || [''])[0]), 'la table des demandes n’a AUCUN champ de texte');
  });
  fraiche('base', 'socle');
  // Avant le 066 : un message libre s'écrit (l'état de la production le 18 déc.).
  await essaie('avant', () => {
    rejoindre(A, 'alice'); rejoindre(B, 'bruno', 45.8, 4.85); rejoindre(C, 'chloe', 48.85, 2.35); rejoindre(D, 'dora');
    const r = enRun(A, `select public.vrm_communaute_ecrire(${lit(pidDe(B))}, 'salut');`);
    dit(r.ok, 'AVANT le 066, un navigateur écrit encore un message libre (le trou mesuré en production)', r.err.slice(0, 100));
  });
  const nMsg = Q('select count(*) from public.vrm_communaute_messages');
  const installe = await essaie('installer', () => {
    const r = run(SQL); dit(r.ok && /ESSAI OK/.test(r.err + r.out), 'le 066 s’installe et dit « ESSAI OK »', r.ok ? '' : r.err.slice(0, 300));
    const r2 = run(SQL); dit(r2.ok, 'rejouable (deuxième passage sans erreur)', r2.ok ? '' : r2.err.slice(0, 200));
    return r.ok;
  });
  if (!installe) { console.log(`\n${ok} vert(s), ${ko} rouge(s).`); process.exit(1); }

  await essaie('messagerie fermée', () => {
    const r = enRun(A, `select public.vrm_communaute_ecrire(${lit(pidDe(B))}, 'encore');`);
    dit(!r.ok && /permission denied/i.test(r.err), 'APRÈS : écrire un message libre est REFUSÉ par la base');
    for (const f of ['vrm_communaute_conversations()']) { const x = enRun(B, `select public.${f};`); dit(!x.ok, `lire les conversations est refusé (${f})`); }
    dit(Q('select count(*) from public.vrm_communaute_messages') === nMsg && nMsg !== '0', 'l’historique des messages est INTACT (rien effacé)', nMsg);
  });
  await essaie('carte sans Discord des autres', () => {
    discord(B, 'bruno.lyon'); discord(A, 'alice_vrm');
    const c = carte(A); const b = c.profils.find((p) => p.pseudo === 'bruno'), moi = c.profils.find((p) => p.moi);
    dit(b && (b.discord === null || b.discord === undefined), 'la carte ne rend PAS le Discord des autres', JSON.stringify(b));
    dit(moi && moi.discord === 'alice_vrm' && c.moi.discord === 'alice_vrm', 'mon propre Discord reste visible pour moi');
  });
  let d1;
  await essaie('demander', () => {
    const r = demander(A, pidDe(B)); d1 = r.id;
    dit(r.ok === true && /^[0-9a-f-]{36}$/.test(String(r.id)), 'Alice demande à Bruno', JSON.stringify(r));
    dit(demander(A, pidDe(B)).raison === 'deja', 'une seule demande par paire (la même ne repart pas)');
    dit(demander(B, pidDe(A)).raison === 'il-a-demande', 'Bruno ne double pas : il doit répondre à celle d’Alice');
    dit(demander(A, pidDe(A)).raison === 'soi', 'pas à soi-même');
    const lb = lire(B);
    dit(lb.recues.length === 1 && lb.recues[0].pseudo === 'alice' && Object.keys(lb.recues[0]).sort().join() === 'id,le,pid,pseudo,ville', 'Bruno voit la demande : pseudo et ville seulement', JSON.stringify(lb.recues[0]));
    dit(!JSON.stringify(lb).includes('alice_vrm') && !JSON.stringify(lb).includes(A), 'AVANT le Oui : ni le Discord d’Alice, ni son compte');
    dit(!JSON.stringify(lire(A)).includes('bruno.lyon'), 'AVANT le Oui : Alice ne voit pas le Discord de Bruno');
    dit(repondre(C, d1, true).raison === 'demande', 'une autre personne ne répond pas à la place de Bruno');
    dit(repondre(A, d1, true).raison === 'demande', 'celle qui demande ne s’accepte pas elle-même');
  });
  await essaie('oui', () => {
    dit(repondre(B, d1, true).etat === 'oui', 'Bruno répond Oui');
    dit(repondre(B, d1, false).raison === 'demande', 'une réponse ne se change pas ensuite');
    const ca = lire(A).contacts, cb = lire(B).contacts;
    dit(ca.length === 1 && ca[0].discord === 'bruno.lyon', 'APRÈS le Oui : Alice voit le Discord de Bruno', JSON.stringify(ca));
    dit(cb.length === 1 && cb[0].discord === 'alice_vrm', 'APRÈS le Oui : Bruno voit le Discord d’Alice', JSON.stringify(cb));
    dit(!JSON.stringify(ca).includes(B), 'le compte de Bruno n’est jamais rendu');
  });
  await essaie('non', () => {
    const r = demander(C, pidDe(A));
    dit(repondre(A, r.id, false).etat === 'non', 'Alice répond Non à Chloé');
    const lc = lire(C);
    dit(lc.contacts.length === 0 && lc.envoyees[0].etat === 'non' && !JSON.stringify(lc).includes('alice_vrm'), 'Non : Chloé ne voit rien d’Alice (seulement l’état)');
    dit(demander(C, pidDe(A)).raison === 'deja', 'après un Non, Chloé ne peut pas redemander');
  });
  await essaie('bloquer', () => {
    const r = demander(D, pidDe(B));
    dit(bloquer(B, pidDe(D), true).bloque === true, 'Bruno bloque Dora');
    dit(lire(B).recues.every((x) => x.pseudo !== 'dora'), 'la demande de Dora disparaît chez Bruno');
    dit(repondre(B, r.id, true).raison === 'demande', 'on ne répond plus à une personne bloquée');
    dit(!carte(B).profils.some((p) => p.pseudo === 'dora'), 'Dora disparaît de la carte de Bruno');
    rejoindre(U.P5, 'emma');
    dit(demander(U.P5, pidDe(B)).ok === true, 'témoin : une autre personne peut demander à Bruno');
    rejoindre(U.P6, 'fred'); bloquer(B, pidDe(U.P6), true);
    dit(demander(U.P6, pidDe(B)).raison === 'introuvable', 'bloquée : le refus est le même que « introuvable » (rien ne trahit le blocage)');
    dit(lire(B).bloques.some((x) => x.pseudo === 'fred'), 'Bruno voit qui il a bloqué (pour débloquer)');
    dit(bloquer(B, pidDe(U.P6), false).bloque === false && demander(U.P6, pidDe(B)).ok === true, 'débloquer rétablit la demande');
  });
  await essaie('plafond 10', () => {
    rejoindre(U.P19, 'gil'); for (let i = 7; i <= 18; i++) rejoindre(U['P' + i], 'p' + i);
    let n = 0, refus = '';
    for (let i = 7; i <= 18; i++) { const r = demander(U.P19, pidDe(U['P' + i])); if (r.ok) n++; else refus = refus || r.raison; }
    dit(n === 10 && refus === 'plafond', '10 demandes par 24 h, la 11e refusée', n + ' ' + refus);
  });
  await essaie('signaler', () => {
    dit(signaler(A, pidDe(C), 'spam').ok === true, 'signaler avec une raison de la liste');
    dit(signaler(A, pidDe(C), 'tu es nul').raison === 'motif', 'aucun texte libre dans un signalement');
    dit(Q(`select count(*) from public.vrm_communaute_signalements where par = '${A}'`) === '1', 'rangé pour le propriétaire (018)');
  });
  await essaie('droits', () => {
    dit(!run(ANON + 'select public.vrm_communaute_discord_demandes();').ok, 'anon : rien');
    const r = enRun(A, `select public.vrm_communaute_discord_ouverts(${lit(A)});`);
    dit(!r.ok, 'la fonction de la route (Discord vérifié des contacts) est refusée aux navigateurs');
    const t = enRun(A, 'select count(*) from public.vrm_communaute_demandes_discord;');
    dit(!t.ok, 'la table n’est pas lisible directement');
    const o = JSON.parse(Q(SERVEUR + `select public.vrm_communaute_discord_ouverts(${lit(A)});`).split('\n').pop());
    dit(Array.isArray(o) && o.length === 1 && o[0].de === B, 'clé de service : les contacts acceptés d’Alice (Bruno)', JSON.stringify(o));
    dit(run(SERVEUR + `select public.vrm_communaute_discord_effacer(${lit(A)});`).ok && Q(`select count(*) from public.vrm_communaute_demandes_discord where de = '${A}' or a = '${A}'`) === '0', '« Fermer mon compte » détache');
  });
  console.log(`\n${ok} vert(s), ${ko} rouge(s).`);
  process.exit(ko ? 1 : 0);
})();
