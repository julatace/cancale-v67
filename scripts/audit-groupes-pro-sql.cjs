#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT DE LA MIGRATION 051 — LES GROUPES PRO (1er décembre 2026)
//  node scripts/audit-groupes-pro-sql.cjs              (le contrôle)
//  node scripts/audit-groupes-pro-sql.cjs --prouve     (chaque règle réaffaiblie ⇒ ROUGE)
//  node scripts/audit-groupes-pro-sql.cjs --mutation=nom
//  node scripts/audit-groupes-pro-sql.cjs --forme      (imprime l'empreinte des tables)
//
//  La 051 est EXÉCUTÉE pour de vrai sur un Postgres JETABLE qui imite la production
//  (supabase-min + 005-007 + 018-020 + 025 telles quelles). Aucune donnée réelle :
//  des identités et des chiffres INVENTÉS, dont un groupe de 2 000 membres.
//
//  Ce qu'il prouve : la 025 reste identique ; rien n'est lisible en direct ; public ⇒
//  entrée directe, invitation ⇒ attente ; propriétaire / coach / membre (le coach
//  valide et retire, ne nomme pas, ne règle pas, ne retire pas un coach) ; la liste
//  des membres est paginée, cherchée, filtrée, réservée à l'équipe, sans compte ;
//  perf rangée et rendue au niveau « chiffres » seulement, EFFACÉE quand on révoque
//  PAR LA 025 (déclencheurs) ; classement : « pas su » = null, jamais 0 ; un membre
//  ne voit que ceux qui ont allumé « classement » ; analyses agrégées, aucune ligne
//  sous 3 vendeurs, médianes recalculées à la main, aucun nom ; « Fermer mon compte » ;
//  2 000 membres : page, recherche et classement mesurés.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync, execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const M = (f) => path.join(RACINE, 'supabase/migrations', f);
const MIG = M('051-communaute-groupes-pro.sql');
const MIN = path.join(__dirname, 'agent-sql/supabase-min.sql');
const SOCLE = ['005-abonnements.sql', '006-acces-abonnement.sql', '007-droits-minimaux.sql'].map(M);
const AVANT = ['018-communaute.sql', '019-communaute-discord-classement.sql', '020-communaute-groupes.sql'].map(M);
const U = { A: '11111111-1111-1111-1111-111111111111', B: '22222222-2222-2222-2222-222222222222',
  C: '33333333-3333-3333-3333-333333333333', D: '44444444-4444-4444-4444-444444444444', E: '55555555-5555-5555-5555-555555555555' };

const args = process.argv.slice(2);
const MUTATION = (args.find((a) => a.startsWith('--mutation=')) || '').slice('--mutation='.length);
const PROUVE = args.includes('--prouve');
const FORME = args.includes('--forme');

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && d !== '' ? ' — ' + String(d).replace(/\s*\n\s*/g, ' ').slice(0, 300) : '')); };
const essaie = async (nom, f) => { try { return await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.message || e).slice(0, 300)); return undefined; } };
const remplace = (s, avant, apres, nom) => {
  const n = s.split(avant).length - 1;
  if (n !== 1) throw new Error('mutation ' + nom + ' : ancre introuvable (' + n + ' occurrence(s))');
  return s.split(avant).join(apres);
};


const MUTATIONS = {
  // L'équipe voit la perf d'un membre qui ne partage RIEN.
  'perf-sans-partage': { sql: (s) => remplace(s, "      || case when m.statut = 'accepte' and public.vrm_accomp_niveau(m.partage) >= 1\n              then jsonb_build_object('perf'", "      || case when m.statut = 'accepte'\n              then jsonb_build_object('perf'", 'psp') },
  // Un membre voit tout le monde au classement (vitrine ignorée).
  'membre-voit-tous': { sql: (s) => remplace(remplace(s, "and (m.owner = p_uid or exists (select 1 from public.vrm_accomp_pro_vitrine v where v.membre = m.id and v.classement))", "and true", 'mvt'),
    "and (r in ('proprietaire', 'coach') or m.owner = moi or coalesce(v.classement, false))", 'and true', 'mvt2') },
  // Une marque montrée dès 1 vendeur.
  'analyses-un-vendeur': { sql: (s) => remplace(s, "from (select * from parcle where vendeurs >= 3 order by n desc, cle limit 50) p", "from (select * from parcle where vendeurs >= 1 order by n desc, cle limit 50) p", 'auv') },
  // Sans déclencheur : révoquer par la 025 laisse la perf en base.
  'sans-declencheur': { sql: (s) => remplace(s, "    create trigger vrm_accomp_pro_t_membre after update on public.vrm_accomp_membres\n      for each row execute function public.vrm_accomp_pro_t_membre();\n", "    null;\n", 'sd') },
  // Un coach retire un autre coach.
  'coach-retire-coach': { sql: (s) => remplace(s, "  if r = 'coach' and public.vrm_accomp_pro_role_membre(m.id) = 'coach' then return jsonb_build_object('ok', false, 'raison', 'pas-proprietaire'); end if;\n", '', 'crc') },
  // « Pas su » rendu 0 (ventes jamais null).
  'pas-su-zero': { sql: (s) => remplace(s, "        'ventes', case when (s.chiffres ->> 'ventes') = 'true' then coalesce((public.vrm_accomp_pro_periode(s.chiffres, p_cle) ->> 0)::bigint, 0) end,", "        'ventes', coalesce((public.vrm_accomp_pro_periode(s.chiffres, p_cle) ->> 0)::bigint, 0),", 'psz') },
  // Un coach nomme des coachs.
  'coach-nomme': { sql: (s) => remplace(s, "  if m.id is null or public.vrm_accomp_pro_role_de(m.groupe, moi) is distinct from 'proprietaire' then return jsonb_build_object('ok', false, 'raison', 'pas-proprietaire'); end if;\n  if m.statut <> 'accepte' then return jsonb_build_object('ok', false, 'raison', 'etat'); end if;\n  if p_role", "  if m.id is null or not public.vrm_accomp_pro_equipe(m.groupe, moi) then return jsonb_build_object('ok', false, 'raison', 'pas-proprietaire'); end if;\n  if m.statut <> 'accepte' then return jsonb_build_object('ok', false, 'raison', 'etat'); end if;\n  if p_role", 'cn') },
  // Un membre lit la liste des membres.
  'membre-lit-liste': { sql: (s) => remplace(s, "  if not public.vrm_accomp_pro_equipe(p_groupe, moi) then return jsonb_build_object('acces', true, 'erreur', 'pas-equipe'); end if;\n  if f not in", "  if public.vrm_accomp_pro_role_de(p_groupe, moi) is null then return jsonb_build_object('acces', true, 'erreur', 'pas-equipe'); end if;\n  if f not in", 'mll') },
  // Groupe public = toujours en attente (le choix de l'entrée ignoré).
  'public-en-attente': { sql: (s) => remplace(s, "    st := 'accepte';\n", "    st := 'attente';\n", 'pea') },
  // Les analyses rangées sans « analyses » allumé.
  'analyses-sans-accord': { sql: (s) => remplace(s, "  an := case when a then p_analyses end;", "  an := p_analyses; a := true;", 'asa') },
  // La table des partages pro lisible par un navigateur.
  'partages-lisibles': { apres: 'grant select on public.vrm_accomp_pro_partages to authenticated; alter table public.vrm_accomp_pro_partages no force row level security; alter table public.vrm_accomp_pro_partages disable row level security;' },
};

if (PROUVE) {
  const noms = Object.keys(MUTATIONS);
  let rouges = 0;
  for (const nom of noms) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + nom], { encoding: 'utf8', maxBuffer: 64 << 20 });
    const n = (r.stdout.match(/^❌ /gm) || []).length;
    const sautee = /NON exécuté|ancre introuvable/.test(r.stdout + r.stderr);
    const bon = r.status !== 0 && n > 0 && !sautee;
    if (bon) rouges++;
    console.log(`${bon ? '✅' : '❌'} mutation « ${nom} » → ${bon ? n + ' contrôle(s) au rouge' : (sautee ? 'audit non exécuté ou ancre introuvable' : 'RESTE VERTE : le contrôle ne mord pas')}`);
    if (bon) for (const l of r.stdout.split('\n').filter((x) => x.startsWith('❌ ')).slice(0, 2)) console.log('      ' + l.slice(0, 200));
  }
  console.log(`\n${rouges}/${noms.length} mutations attrapées.`);
  process.exit(rouges === noms.length ? 0 : 1);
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
if (!BIN || !PSQL) { console.log('❌ Postgres introuvable (initdb, pg_ctl, postgres, psql) — audit NON exécuté. Installe postgresql (16+), ou donne PG_BIN=/chemin/vers/bin.'); process.exit(1); }
const ROOT = typeof process.getuid === 'function' && process.getuid() === 0;
let UIDG = null;
if (ROOT) {
  try { UIDG = { uid: Number(execFileSync('id', ['-u', 'postgres']).toString().trim()), gid: Number(execFileSync('id', ['-g', 'postgres']).toString().trim()) }; }
  catch (_) { console.log('❌ lancé en root sans utilisateur système « postgres » — audit NON exécuté.'); process.exit(1); }
}
const DIR = fs.mkdtempSync(path.join(ROOT ? '/tmp' : os.tmpdir(), 'vrm-groupes-pro-sql-'));
if (ROOT) fs.chownSync(DIR, UIDG.uid, UIDG.gid);
const PORT = String(58432 + (process.pid % 2000));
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


const lireP = (u) => J(u, 'select public.vrm_accomp_pro_lire();');
const creerP = (u, nom, d, q, vis, reg) => J(u, `select public.vrm_accomp_pro_creer(${lit(nom)}, ${lit(d)}, ${lit(q)}, ${lit(vis)}, ${lit(reg)});`);
const reglages = (u, g, nom, d, vis, reg) => J(u, `select public.vrm_accomp_pro_reglages(${lit(g)}, ${lit(nom)}, ${lit(d)}, ${lit(vis)}, ${lit(reg)});`);
const apercuP = (u, c) => J(u, `select public.vrm_accomp_pro_apercu(${lit(c)});`);
const demanderP = (u, c, nom, p) => J(u, `select public.vrm_accomp_pro_demander(${lit(c)}, ${lit(nom)}, ${p === undefined ? 'null' : lit(p)});`);
const deciderP = (u, m, oui) => J(u, `select public.vrm_accomp_pro_decider(${lit(m)}, ${oui});`);
const retirerP = (u, m) => J(u, `select public.vrm_accomp_pro_retirer(${lit(m)});`);
const role = (u, m, r) => J(u, `select public.vrm_accomp_pro_role(${lit(m)}, ${lit(r)});`);
const membres = (u, g, q = '', f = 'tous', tri = 'recent', page = 0, taille = 50) => J(u, `select public.vrm_accomp_pro_membres(${lit(g)}, ${lit(q)}, ${lit(f)}, ${lit(tri)}, ${page}, ${taille});`);
const vueP = (u, m) => J(u, `select public.vrm_accomp_pro_vue(${lit(m)});`);
const voitP = (u, a) => J(u, `select public.vrm_accomp_pro_ce_que_voit(${lit(a)});`);
const vitrine = (u, a, c, an) => J(u, `select public.vrm_accomp_pro_vitrine(${lit(a)}, ${c}, ${an});`);
const publierP = (u, pe, an) => J(u, `select public.vrm_accomp_pro_publier(${jb(pe)}, ${jb(an)});`);
const publier = (u, ch, de) => J(u, `select public.vrm_accomp_publier(${jb(ch)}, ${jb(de)});`);
const partage = (u, m, p) => J(u, `select public.vrm_accomp_partage(${lit(m)}, ${lit(p)});`);
const quitter = (u, m) => J(u, `select public.vrm_accomp_quitter(${lit(m)});`);
const classement = (u, g, cle) => J(u, `select public.vrm_accomp_pro_classement(${lit(g)}, ${lit(cle)});`);
const courbes = (u, g, cles, ids) => J(u, `select public.vrm_accomp_pro_courbes(${lit(g)}, array[${cles.map(lit).join(',')}]::text[], array[${ids.map(lit).join(',')}]::uuid[]);`);
const analyses = (u, g, axe, d, f) => J(u, `select public.vrm_accomp_pro_analyses(${lit(g)}, ${lit(axe)}, ${d}, ${f});`);

// Des chiffres INVENTÉS (la forme de la 025) et une perf (la forme de la 051).
const CH = (n, c) => ({ v: 1, ventes: true, achats: true, semaines: { '2026-W48': [n, c, 0, 0] }, mois: { '2026-11': [n, c, 0, 0], '2026-10': [2, 9000, 0, 0] }, at: 1796000000000 });
const PERF = { v: 1, semaines: { '2026-W48': [2, 10000, 6000, 3, 45] }, mois: { '2026-11': [2, 10000, 6000, 3, 45] }, annees: { '2026': [5, 25000, 15000, 6, 52] }, at: 1796000000000 };
const J0 = 20400; // un jour inventé (jours depuis 1970)
const ligne = (j, mq, mo, prix, d) => [J0 + j, mq.toLowerCase(), mq, mo ? mq.toLowerCase() + '|' + mo.toLowerCase() : '', mo ? mq + ' ' + mo : '', prix, d];

(async () => {
  console.log(`(Postgres jetable dans ${DIR}${MUTATION ? ' · MUTATION « ' + MUTATION + ' »' : ''})\n`);
  let SQL = fs.readFileSync(MIG, 'utf8');
  const mut = MUTATION ? MUTATIONS[MUTATION] : null;
  if (MUTATION && !mut) { console.log('❌ mutation inconnue — audit NON exécuté'); process.exit(1); }
  try { if (mut && mut.sql) SQL = mut.sql(SQL); } catch (e) { console.log('❌ ' + e.message + ' — audit NON exécuté'); process.exit(1); }

  const socleOk = await essaie('préparer le socle (rôles, 005-007, 018-020)', () => {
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

  await essaie('sans la 025', () => {
    fraiche('sans', 'socle');
    const r = run(SQL);
    dit(!r.ok && /vrm_accomp_pro_prealable/.test(r.err), 'sans la 025, la 051 REFUSE et le dit', r.ok ? 'installée quand même' : r.err.slice(0, 160));
    dit(Q("select count(*) from pg_class where relname like 'vrm\\_accomp\\_pro\\_%'") === '0', "et rien n'est installé");
  });

  await essaie('socle 025', () => { DB = 'socle'; Q(fs.readFileSync(M('025-communaute-accompagnement.sql'), 'utf8')); return true; });

  if (FORME) {
    fraiche('forme', 'socle');
    const s = fs.readFileSync(MIG, 'utf8').replace(/  if v is distinct from '[^']+' then/, "  raise notice 'FORME=%', v; if false then");
    const r = run(s);
    console.log((r.err.match(/FORME=([0-9a-f]{32})/) || [])[1] || r.err);
    process.exit(0);
  }

  await essaie('le fichier', () => {
    const brut = fs.readFileSync(MIG, 'utf8');
    const sansComm = brut.replace(/--[^\n]*/g, '');
    dit(!/\bdelete\b/i.test(sansComm) && !/\bdrop\b/i.test(sansComm) && !/\btruncate\b/i.test(sansComm), 'la 051 ne contient AUCUNE suppression (elle se colle d\'un bloc)');
    dit(!/app_data|vinted_accounts|harvest_/i.test(sansComm), 'la 051 ne lit AUCUNE donnée du membre : seulement ce que son app publie');
    dit(!/@@FORME@@/.test(brut), "l'empreinte des tables est posée (pas un gabarit)");
  });

  fraiche('base', 'socle');
  const empreinte025 = () => Q("select md5(string_agg(pg_get_functiondef(p.oid), '' order by p.proname)) from pg_proc p where p.proname like 'vrm\\_accomp\\_%' and p.proname not like 'vrm\\_accomp\\_pro\\_%'");
  const avant025 = empreinte025();
  const installe = await essaie('installation', () => {
    const r = run(SQL);
    if (!r.ok) throw new Error(r.err);
    const r2 = run(SQL);
    dit(r2.ok, 'la 051 se rejoue sans erreur (idempotente)', r2.err);
    dit(empreinte025() === avant025, 'les 22 fonctions de la 025 sont IDENTIQUES avant et après (la 051 ne la change pas)');
    dit(Q("select count(*) from pg_trigger where tgname like 'vrm_accomp_pro_t_%'") === '2', 'deux déclencheurs posés (une fois, même rejouée)');
    if (mut && mut.apres) ADM(mut.apres);
    return true;
  });
  if (!installe) { console.log(`\n${ok} vert(s), ${ko} rouge(s).`); process.exit(1); }

  await essaie('droits', () => {
    for (const t of ['vrm_accomp_pro_groupes', 'vrm_accomp_pro_roles', 'vrm_accomp_pro_vitrine', 'vrm_accomp_pro_partages']) {
      const r = enRun(U.A, `select count(*) from public.${t};`);
      dit(!r.ok, `un navigateur connecté ne lit pas ${t} en direct`, r.ok ? 'lu : ' + r.out : '');
      dit(Q(`select relforcerowsecurity and relrowsecurity from pg_class where relname = '${t}'`) === 't', `${t} : RLS activé et forcé`);
    }
    dit(!run(ANON + 'select public.vrm_accomp_pro_lire();').ok, "anon n'exécute aucune fonction des groupes pro");
    dit(!run(SERVEUR + 'select public.vrm_accomp_pro_lire();').ok, 'la clé de service ne lit pas les groupes (seul « effacer » lui est permis)');
    for (const f of [`vrm_accomp_pro_elaguer('${U.B}')`, `vrm_accomp_pro_role_de('${U.B}', '${U.B}')`, `vrm_accomp_pro_visible('${U.B}', '${U.B}', '${U.B}')`]) {
      const r = enRun(U.A, `select public.${f};`);
      dit(!r.ok, `${f.split('(')[0]} (aide interne) n'est exécutable par personne`, r.ok ? r.out : '');
    }
  });

  let pub, inv, mB, mC, mD, mE;
  await essaie('créer : visibilité, règles, propriétaire', () => {
    dit(creerP(U.A, 'Académie', '', 'Julien', 'secret', '').raison === 'visibilite', 'une visibilité inconnue est refusée');
    dit(creerP(U.A, 'Académie', '', 'Julien', 'public', 'a <script>').raison === 'regles', 'des règles avec « < » sont refusées');
    dit(creerP(U.A, 'Académie', '', 'Julien', 'public', 'x'.repeat(2001)).raison === 'regles', 'des règles de plus de 2 000 caractères sont refusées');
    dit(Q('select count(*) from public.vrm_accomp_groupes') === '0', "un refus n'a rien créé (aucun groupe à moitié)");
    pub = creerP(U.A, 'Académie ouverte', 'Le groupe ouvert.', 'Julien', 'public', '1. Respect. 2. Pas de spam.');
    inv = creerP(U.A, 'Cercle privé', '', 'Julien', 'invitation', '');
    dit(pub.ok && inv.ok && /^[A-HJ-NP-Z2-9]{8}$/.test(pub.code), 'créer rend un code', JSON.stringify(pub));
    const l = lireP(U.A);
    const g = l.equipe.find((x) => x.id === pub.id);
    dit(g && g.role === 'proprietaire' && g.visibilite === 'public' && g.regles === '1. Respect. 2. Pas de spam.' && g.plafond === 5000 && g.membres === 0, 'le propriétaire lit son groupe : rôle, visibilité, règles, plafond 5 000', JSON.stringify(g));
    dit(!('membres_liste' in g) && !Array.isArray(g.membres), 'la lecture ne rend que des COMPTES (jamais la liste des membres)');
    const ap = apercuP(U.B, pub.code);
    dit(ap.ok && ap.visibilite === 'public' && ap.regles.startsWith('1. Respect'), "l'aperçu dit l'entrée et les règles AVANT de demander", JSON.stringify(ap));
  });

  await essaie('entrer : public tout de suite, sur invitation en attente', () => {
    const d = demanderP(U.B, pub.code, 'Bea', undefined);
    dit(d.ok && d.statut === 'accepte', 'groupe public : le lien suffit, on entre tout de suite', JSON.stringify(d));
    mB = d.id;
    dit(lireP(U.B).rejoints[0].partage === 'rien', 'partage RIEN par défaut, même en entrant tout de suite');
    const dc = demanderP(U.C, inv.code, 'Cam', 'chiffres');
    dit(dc.ok && dc.statut === 'attente', 'groupe sur invitation : la demande attend', JSON.stringify(dc));
    mC = dc.id;
    mD = demanderP(U.D, inv.code, 'Dan', 'chiffres').id;
    mE = demanderP(U.E, inv.code, 'Eve', 'rien').id;
  });

  await essaie('rôles : coach', () => {
    dit(deciderP(U.D, mC, true).raison === 'pas-equipe', 'une personne en attente ne valide rien');
    dit(role(U.A, mC, 'coach').raison === 'etat', "on ne nomme pas coach quelqu'un qui n'est pas encore membre");
    dit(deciderP(U.A, mC, true).statut === 'accepte', 'le propriétaire accepte');
    dit(role(U.C, mC, 'coach').raison === 'pas-proprietaire', 'un membre ne se nomme pas coach lui-même');
    dit(role(U.A, mC, 'coach').ok === true, 'le propriétaire nomme un coach');
    dit(lireP(U.C).equipe.some((g) => g.id === inv.id && g.role === 'coach'), 'le coach voit le groupe dans son équipe (rôle coach)');
    dit(deciderP(U.C, mD, true).statut === 'accepte', 'le coach valide une demande');
    dit(role(U.C, mD, 'coach').raison === 'pas-proprietaire', 'le coach ne nomme pas de coach');
    dit(reglages(U.C, inv.id, 'Cercle', '', 'public', '').raison === 'pas-proprietaire', 'le coach ne change pas les réglages');
    dit(reglages(U.A, inv.id, 'Cercle privé', '', 'invitation', 'Règle unique.').ok === true, 'le propriétaire change les réglages');
    role(U.A, mD, 'coach');
    dit(retirerP(U.C, mD).raison === 'pas-proprietaire', 'un coach ne retire pas un autre coach');
    dit(retirerP(U.C, mC).raison === 'soi', 'on ne se retire pas soi-même (on quitte)');
    role(U.A, mD, 'membre');
    dit(lireP(U.D).rejoints.find((r) => r.groupe === inv.id).role === 'membre', 'le propriétaire retire le rôle de coach');
  });

  await essaie('membres paginés', () => {
    const p = membres(U.A, inv.id);
    dit(p.total === 3 && p.lignes.length === 3 && p.compte.accepte === 2 && p.compte.attente === 1 && p.compte.coachs === 1, 'la page compte les membres, les demandes, les coachs', JSON.stringify(p.compte));
    dit(p.lignes[0].statut === 'attente', 'les demandes en attente viennent en premier');
    dit(membres(U.A, inv.id, 'cA').total === 1, 'la recherche trouve par le nom (sans majuscules)');
    dit(membres(U.A, inv.id, '', 'coachs').lignes.map((x) => x.nom).join() === 'Cam', 'le filtre « coachs »');
    dit(membres(U.C, inv.id).total === 3, "le coach lit la liste");
    dit(membres(U.D, inv.id).erreur === 'pas-equipe', "un membre ne lit PAS la liste des autres membres");
    dit(!JSON.stringify(p).includes(U.C) && !JSON.stringify(p).includes(U.D), 'jamais le compte d\'un membre');
    const p2 = membres(U.A, inv.id, '', 'tous', 'nom', 1, 2);
    dit(p2.lignes.length === 1 && p2.page === 1 && p2.taille === 2, 'la page 2 (taille 2) rend la suite', JSON.stringify(p2.lignes));
    const tr = membres(U.A, inv.id, '', 'accepte', 'nom');
    dit(tr.lignes.every((x) => x.actif_le === null), "« actif » n'est rendu que pour qui partage ses chiffres et les a publiés (sinon null, pas « inactif »)");
  });

  await essaie('partage, perf et déclencheurs', () => {
    dit(publierP(U.E, PERF, null).raison === 'rien-a-partager', 'qui ne partage rien ne publie rien');
    dit(publierP(U.D, { ...PERF, intrus: 1 }, null).raison === 'forme', 'une forme inconnue est refusée');
    dit(publierP(U.D, { ...PERF, mois: { '2026-11': [1, 2, 3, 4] } }, null).raison === 'forme', 'quatre cases au lieu de cinq : refusé');
    publier(U.D, CH(4, 20000), null);
    const r = publierP(U.D, PERF, null);
    dit(r.ok && r.perf === true, 'au niveau « chiffres », la perf est rangée', JSON.stringify(r));
    let v = vueP(U.A, mD).vue;
    dit(v && v.perf && v.perf.mois['2026-11'][1] === 10000, "l'équipe voit la perf (le propriétaire)");
    dit(vueP(U.C, mD).vue.perf !== undefined, 'le coach voit la même vue');
    dit(JSON.stringify(voitP(U.D, mD).vue) === JSON.stringify(vueP(U.A, mD).vue), 'le membre voit EXACTEMENT ce que voit l\'équipe');
    dit(vueP(U.B, mD).erreur === 'pas-equipe', "un autre membre ne voit pas la vue");
    // Révoquer par la fonction de la 025 : le déclencheur doit effacer la perf.
    partage(U.D, mD, 'rien');
    dit(Q(`select count(*) from public.vrm_accomp_pro_partages where owner = '${U.D}' and perf is not null`) === '0', 'révoquer (par la 025) EFFACE la perf de la base (déclencheur)');
    v = vueP(U.A, mD).vue;
    dit(v && !('perf' in v), "et l'équipe ne la voit plus");
    partage(U.D, mD, 'chiffres'); publier(U.D, CH(4, 20000), null); publierP(U.D, PERF, null);
  });

  await essaie('classement : qui voit qui, pas su ≠ 0', () => {
    const cC = partage(U.C, mC, 'chiffres');
    let k = classement(U.A, inv.id, '2026-11');
    const lD = k.lignes.find((x) => x.nom === 'Dan'), lC = k.lignes.find((x) => x.nom === 'Cam');
    dit(lD && lD.ventes === 4 && lD.ca === 20000 && lD.perf[0] === 2 && lD.perf[4] === 45, 'le propriétaire voit ventes, vendu et perf du mois', JSON.stringify(lD));
    dit(lC && lC.ventes === null && lC.perf === null, "un membre qui partage mais n'a RIEN publié ⇒ null (pas su), jamais 0", JSON.stringify(lC));
    dit(k.membres === 2 && k.partagent === 2, 'la couverture : 2 membres, 2 partagent');
    dit(classement(U.A, inv.id, '2026-09').lignes.find((x) => x.nom === 'Dan').ventes === 0, 'une période publiée sans vente ⇒ 0 CONNU (la moitié ventes est publiée)');
    const an = classement(U.A, inv.id, '2026').lignes.find((x) => x.nom === 'Dan');
    dit(an.ventes === 6 && an.ca === 29000 && an.perf[0] === 5, "l'année = la somme des mois (ventes 4 + 2, vendu 200 + 90 €), la perf de l'année telle que publiée", JSON.stringify(an));
    // Un membre ne voit que ceux qui ont allumé « classement » (et lui-même).
    k = classement(U.D, inv.id, '2026-11');
    dit(k.lignes.length === 1 && k.lignes[0].moi === true, "un membre ne voit au classement que lui-même tant que personne n'a allumé « classement »", JSON.stringify(k.lignes.map((x) => x.nom)));
    vitrine(U.C, mC, true, false);
    k = classement(U.D, inv.id, '2026-11');
    dit(k.lignes.map((x) => x.nom).sort().join() === 'Cam,Dan', 'Cam allume « classement » : Dan le voit');
    dit(classement(U.B, inv.id, '2026-11').erreur === 'pas-membre', "quelqu'un d'un autre groupe ne voit rien");
    dit(classement(U.E, inv.id, '2026-11').erreur === 'pas-membre', 'une personne en attente ne voit rien');
    dit(classement(U.A, inv.id, '2026-11').lignes.every((x) => x.nom !== 'Eve'), 'une personne en attente n\'est jamais au classement');
    dit(!JSON.stringify(classement(U.A, inv.id, '2026-11')).includes(U.D), "le classement ne rend jamais un compte");
  });

  await essaie('analyses : agrégées, 3 vendeurs au moins', () => {
    const AN = (rows) => ({ v: 1, l: rows, at: 1796000000000 });
    // Sans « analyses » allumé : rien n'est rangé.
    publierP(U.D, null, AN([ligne(1, 'Nike', 'Dunk Low', 9000, 50)]));
    dit(Q(`select count(*) from public.vrm_accomp_pro_partages where owner = '${U.D}' and analyses is not null`) === '0', "sans « analyses » allumé, les ventes envoyées ne sont PAS rangées");
    dit(publierP(U.D, null, { v: 1, l: [[1, 'a', 'b', 'c', 'd', -5, null]] }).raison !== 'ok', 'garde-fou de forme présent');
    vitrine(U.D, mD, false, true); vitrine(U.C, mC, true, true);
    publierP(U.D, null, AN([ligne(1, 'Nike', 'Dunk Low', 9000, 50), ligne(2, 'Nike', 'Dunk Low', 11000, 70), ligne(3, 'Asics', '', 8000, null)]));
    publierP(U.C, null, AN([ligne(1, 'Nike', 'Dunk Low', 10000, 30)]));
    let a = analyses(U.A, inv.id, 'marque', J0, J0 + 30);
    dit(a.contributeurs === 2 && a.lignes.length === 0 && a.masquees === 4 && a.ventes === 4, 'à 2 vendeurs, AUCUNE ligne : les 4 ventes sont comptées « masquées »', JSON.stringify(a));
    // Un 3e vendeur (accepté dans le groupe) fait apparaître Nike.
    const dB = demanderP(U.B, inv.code, 'Bea', 'rien'); deciderP(U.A, dB.id, true); vitrine(U.B, dB.id, false, true);
    publierP(U.B, null, AN([ligne(5, 'Nike', 'Dunk Low', 12000, 90), ligne(40, 'Nike', 'Dunk Low', 1, 1)]));
    a = analyses(U.D, inv.id, 'marque', J0, J0 + 30);
    const nike = a.lignes.find((x) => x.cle === 'nike');
    // À la main : prix Nike de la période = 9000, 11000, 10000, 12000 ⇒ médiane 10500 ; p25 = 9750 ; p75 = 11250 ;
    // délais 50, 70, 30, 90 ⇒ médiane 60 (6,0 j) ; 3 vendeurs ; la vente du jour 40 est hors période.
    dit(nike && nike.ventes === 4 && nike.vendeurs === 3 && nike.prix === 10500 && nike.p25 === 9750 && nike.p75 === 11250 && nike.delai === 60 && nike.n_delai === 4,
      'Nike : 4 ventes, 3 vendeurs, prix médian 105 €, délai médian 6,0 j (recalculés à la main)', JSON.stringify(nike));
    dit(a.masquees === 1 && !a.lignes.some((x) => x.cle === 'asics'), 'Asics (1 vendeur) n\'est pas montrée, sa vente est comptée « masquée »');
    const mo = analyses(U.A, inv.id, 'modele', J0, J0 + 30);
    dit(mo.sans === 1 && mo.lignes.length === 1 && mo.lignes[0].nom === 'Nike Dunk Low', 'par modèle : la vente sans modèle reconnu est dans « sans », jamais devinée', JSON.stringify(mo));
    dit(!/Dan|Cam|Bea/.test(JSON.stringify(a)), "les analyses ne rendent AUCUN nom de membre");
    // Éteindre « analyses » efface ses ventes de la base.
    vitrine(U.B, dB.id, false, false);
    dit(Q(`select count(*) from public.vrm_accomp_pro_partages where owner = '${U.B}' and analyses is not null`) === '0', 'éteindre « analyses » EFFACE ses ventes de la base');
    dit(analyses(U.A, inv.id, 'marque', J0, J0 + 30).lignes.length === 0, 'et Nike repasse sous 3 vendeurs : plus montrée');
  });

  await essaie('sorties : retrait, départ, groupe fermé', () => {
    retirerP(U.A, mC);
    dit(Q(`select coalesce(role, '-') from public.vrm_accomp_pro_roles where membre = '${mC}'`) === '-', 'un coach retiré perd son rôle (déclencheur)');
    dit(Q(`select classement or analyses from public.vrm_accomp_pro_vitrine where membre = '${mC}'`) === 'f', 'et sa vitrine est éteinte');
    dit(Q(`select count(*) from public.vrm_accomp_pro_partages where owner = '${U.C}' and (perf is not null or analyses is not null)`) === '0', 'et ce qu\'il partageait est effacé');
    quitter(U.D, mD);
    dit(Q(`select count(*) from public.vrm_accomp_pro_partages where owner = '${U.D}' and (perf is not null or analyses is not null)`) === '0', 'partir (par la 025) efface perf et analyses');
  });

  await essaie('fermer mon compte', () => {
    const g = creerP(U.A, 'Dernier', '', 'Julien', 'public', '');
    const d = demanderP(U.E, g.code, 'Eve', 'chiffres'); vitrine(U.E, d.id, true, true);
    publier(U.E, CH(1, 100), null); publierP(U.E, PERF, { v: 1, l: [ligne(1, 'Nike', 'Dunk Low', 100, 1)] });
    const r = run(SERVEUR + `select public.vrm_accomp_pro_effacer(${lit(U.E)});`);
    dit(r.ok && Q(`select count(*) from public.vrm_accomp_pro_partages where owner = '${U.E}'`) === '0', '« Fermer mon compte » (clé de service) détache et vide ses ajouts', r.err);
    dit(!run(comme(U.A) + `select public.vrm_accomp_pro_effacer(${lit(U.B)});`).ok, "un navigateur n'efface personne");
  });

  await essaie('2 000 membres : vitesse et justesse', () => {
    const g = creerP(U.A, 'Académie 2000', '', 'Julien', 'public', '');
    // 2 000 comptes inventés, acceptés ; 1 sur 2 partage ses chiffres (ventes = i % 37), 1 sur 4 allume le classement.
    ADM(`insert into auth.users (id) select ('00000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid from generate_series(1, 2000) i;
         insert into public.vrm_accomp_membres (groupe, owner, nom, statut, partage, decide_le)
           select '${g.id}', ('00000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid, 'Membre ' || i, 'accepte', case when i % 2 = 0 then 'chiffres' else 'rien' end, now() - (i || ' minutes')::interval
             from generate_series(1, 2000) i;
         insert into public.vrm_accomp_partages (owner, chiffres, chiffres_le)
           select ('00000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid,
                  jsonb_build_object('v', 1, 'ventes', true, 'achats', true, 'semaines', '{}'::jsonb, 'mois', jsonb_build_object('2026-11', jsonb_build_array(i % 37, (i % 37) * 4500, 0, 0)), 'at', 1796000000000), now()
             from generate_series(2, 2000, 2) i;
         insert into public.vrm_accomp_pro_vitrine (membre, classement) select m.id, true from public.vrm_accomp_membres m where m.groupe = '${g.id}' and (substr(m.nom, 8))::int % 4 = 0;`);
    let t0 = Date.now();
    const p = membres(U.A, g.id, '', 'tous', 'recent', 0, 50);
    const tPage = Date.now() - t0;
    dit(p.total === 2000 && p.lignes.length === 50 && p.compte.partagent === 1000, 'la page des membres : 2 000 au total, 50 rendus, 1 000 partagent', JSON.stringify(p.compte));
    t0 = Date.now();
    const q = membres(U.A, g.id, 'membre 1999');
    const tCherche = Date.now() - t0;
    dit(q.total === 1 && q.lignes[0].nom === 'Membre 1999', 'chercher « Membre 1999 » parmi 2 000 le trouve');
    t0 = Date.now();
    const k = classement(U.A, g.id, '2026-11');
    const tClass = Date.now() - t0;
    dit(k.lignes.length === 1000 && k.membres === 2000 && k.partagent === 1000, 'le classement du propriétaire : les 1 000 qui partagent, sur 2 000');
    const top = k.lignes.slice().sort((a, b) => b.ventes - a.ventes)[0];
    dit(top.ventes === 36, 'le meilleur a 36 ventes (i % 37, recalculé à la main)', JSON.stringify(top));
    const km = classement('00000000-0000-4000-8000-000000000008', g.id, '2026-11');
    dit(km.lignes.length === 500, "un membre voit les 500 qui ont allumé « classement » (pairs ET multiples de 4), jamais les 500 autres", String(km.lignes.length));
    const ids = k.lignes.slice(0, 3).map((x) => x.id);
    const c = courbes(U.A, g.id, ['2026-10', '2026-11'], ids);
    dit(c.series.length === 3 && c.mediane[1] && c.mediane[1][2] === 1000, 'les courbes : 3 séries, la médiane du groupe sur les 1 000 qui partagent', JSON.stringify(c.mediane));
    console.log(`   (mesuré : page ${tPage} ms · recherche ${tCherche} ms · classement ${tClass} ms)`);
    dit(tPage < 1500 && tCherche < 1500 && tClass < 4000, `2 000 membres : page < 1,5 s, recherche < 1,5 s, classement < 4 s (Postgres jetable)`, `${tPage} / ${tCherche} / ${tClass} ms`);
  });

  console.log(`\n${ok} vert(s), ${ko} rouge(s).`);
  process.exit(ko ? 1 : 0);
})();
