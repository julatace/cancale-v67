#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT DU BROUILLON 070 — PARTAGER SES VENTES ET SES ACHATS AVEC LE PROPRIÉTAIRE
//  DU GROUPE (19 déc. 2026)
//  node scripts/audit-groupe-partage.cjs            (le contrôle)
//  node scripts/audit-groupe-partage.cjs --prouve   (chaque règle réaffaiblie ⇒ ROUGE)
//
//  Le 070 est EXÉCUTÉ sur un Postgres JETABLE (supabase-min + 005-007, 018-020,
//  025 telles quelles). Membres, groupes, ventes et achats INVENTÉS. Puis la VRAIE
//  route (api/_lib/groupe-partage.js) est jouée contre CETTE base (un faux `fetch`
//  qui exécute chaque appel `/rest/v1/rpc/…` dans Postgres avec le rôle du jeton).
//  Cas : consentement donné · refusé · arrêté · parti du groupe · non-membre ·
//  propriétaire d'un autre groupe · propriétaire changé · champs interdits absents ·
//  marques et champs masqués absents des lignes ET des totaux · portée « totaux ».
//  Chaque barrière est prouvée SEULE : la base (appel direct à la clé de service) et
//  la route (une ligne piégée donnée à `projeterMembre`).
// ════════════════════════════════════════════════════════════════════════════
process.env.TZ = 'Europe/Paris';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync, execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const M = (f) => path.join(RACINE, 'supabase/migrations', f);
const MIG = path.join(RACINE, 'supabase/brouillons/070-groupe-partage.sql');
const MIN = path.join(__dirname, 'agent-sql/supabase-min.sql');
const SOCLE = ['005-abonnements.sql', '006-acces-abonnement.sql', '007-droits-minimaux.sql'].map(M);
const AVANT = ['018-communaute.sql', '019-communaute-discord-classement.sql', '020-communaute-groupes.sql', '025-communaute-accompagnement.sql'].map(M);
const MODULE = path.join(RACINE, 'src/communaute/partageGroupe.js');
const ROUTE = path.join(RACINE, 'api/_lib/groupe-partage.js');
const U = {}; for (let i = 1; i <= 12; i++) U['P' + i] = `${String(i).padStart(8, '0')}-4444-4444-8444-444444444444`;
const [O, O2, M1, M2, M3, M4, X, M5, M6] = [U.P1, U.P2, U.P3, U.P4, U.P5, U.P6, U.P7, U.P8, U.P9];
const args = process.argv.slice(2);
const MUTATION = (args.find((a) => a.startsWith('--mutation=')) || '').slice('--mutation='.length);
const PROUVE = args.includes('--prouve');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && d !== '' ? ' — ' + String(d).replace(/\s*\n\s*/g, ' ').slice(0, 300) : '')); };
const essaie = async (nom, f) => { try { return await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.message || e).slice(0, 300)); return undefined; } };
const remplace = (s, avant, apres, nom) => { const n = s.split(avant).length - 1; if (n !== 1) throw new Error('mutation ' + nom + ' : ancre introuvable (' + n + ')'); return s.split(avant).join(apres); };
// Chaque mutation : { sql?, module?, route? } — le texte réaffaibli.
const MUTATIONS = {
  'sans-consentement': { sql: (s) => remplace(s, "     where c.groupe = p_groupe and c.membre = p_membre\n       and c.decision = 'autorise'\n", "     where c.groupe = p_groupe and c.membre = p_membre\n", 'sc') },
  'proprietaire-ignore': { sql: (s) => remplace(s, "       and c.proprietaire = g.cree_par\n       and g.ferme_le is null\n       and m.statut = 'accepte')", "       and g.ferme_le is null\n       and m.statut = 'accepte')", 'pi').replace("    update public.vrm_gp_consentements c set decision = 'arrete', decide_le = pg_catalog.now()\n     where c.groupe = new.id and c.decision = 'autorise';\n", '') },
  'non-proprietaire': { sql: (s) => remplace(s, "  if g.cree_par is distinct from p_demandeur then return jsonb_build_object('ok', false, 'raison', 'pas-proprietaire'); end if;\n", '', 'np') },
  'sortie-gardee': { sql: (s) => remplace(s, "       and m.statut = 'accepte')\n$$;", "       and m.statut in ('accepte', 'parti', 'retire'))\n$$;", 'sg').replace("               where m.groupe = p_groupe and m.statut = 'accepte' and m.owner <> p_demandeur\n               order by", "               where m.groupe = p_groupe and m.statut in ('accepte', 'parti') and m.owner <> p_demandeur\n               order by").replace("    update public.vrm_gp_consentements y set decision = 'arrete', decide_le = pg_catalog.now()\n     where y.groupe = old.groupe", "    update public.vrm_gp_consentements y set decide_le = pg_catalog.now()\n     where y.groupe = old.groupe") },
  'champ-interdit-base': { sql: (s) => remplace(s, "  r := jsonb_build_object('t', t,", "  r := jsonb_build_object('acheteur', x ->> 'acheteur', 't', t,", 'cib') },
  'champs-ignores-base': { sql: (s) => remplace(s, "                || case when 'article' = any(p_champs) then array['a'] else '{}'::text[] end)", "                || '{}'::text[])", 'cig').replace("                || case when 'prix_achat' = any(p_champs) then (case when p_achat then array['p'] else array['c'] end) else '{}'::text[] end\n", '') },
  'marques-ignorees': { sql: (s) => remplace(s, "   where not exists (\n           select 1 from pg_catalog.unnest(coalesce(p_marques, '{}'::text[])) mq", "   where true or not exists (\n           select 1 from pg_catalog.unnest(coalesce(p_marques, '{}'::text[])) mq", 'mi') },
  'portee-elargie': { module: (s) => remplace(s, "  if (portee === 'liste') { out.ventes", "  if (true) { out.ventes", 'pe') },
  'champ-interdit-route': { module: (s) => remplace(s, "export const CLES_VENTE = ['t', 's', 'a', 'm', 'p', 'c'];", "export const CLES_VENTE = ['t', 's', 'a', 'm', 'p', 'c', 'acheteur'];", 'cir') },
  'champs-ignores-route': { module: (s) => remplace(s, "  const Vm = sansChamps(V, false), Am = sansChamps(A, true);", "  const Vm = V, Am = A;", 'cigr') },
  'identite-du-corps': { route: (s) => remplace(s, "{ p_demandeur: utilisateur.id, p_groupe", "{ p_demandeur: c.demandeur || utilisateur.id, p_groupe", 'idc') },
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
if (!fs.existsSync(MIG)) { console.log('❌ le brouillon 070 est absent'); process.exit(1); }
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
const DIR = fs.mkdtempSync(path.join(ROOT ? '/tmp' : os.tmpdir(), 'vrm-groupe-partage-'));
if (ROOT) fs.chownSync(DIR, UIDG.uid, UIDG.gid);
const PORT = String(58432 + (process.pid % 2000));
const serveur = (cmd, a) => spawnSync(path.join(BIN, cmd), a, { encoding: 'utf8', ...(UIDG || {}) });
let demarre = false;
const copies = [];
const arreter = () => {
  if (demarre) { serveur('pg_ctl', ['-D', DIR + '/data', '-m', 'immediate', 'stop']); demarre = false; }
  try { fs.rmSync(DIR, { recursive: true, force: true }); } catch (_) {}
  for (const f of copies.splice(0)) { try { fs.rmSync(f, { force: true }); } catch (_) {} }
};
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
const J = (u, sql) => { const r = run((u === 'service' ? SERVEUR : comme(u)) + sql); if (!r.ok) throw new Error(r.err.slice(0, 300)); return JSON.parse(r.out.split('\n').filter(Boolean).pop() || 'null'); };
const lit = (x) => x === null || x === undefined ? 'null' : "'" + String(x).replace(/'/g, "''") + "'";
const jb = (o) => o === null || o === undefined ? 'null' : lit(JSON.stringify(o)) + '::jsonb';
const arr = (a) => a == null ? 'null' : `array[${a.map(lit).join(',')}]::text[]`;

// ── LES DONNÉES INVENTÉES ───────────────────────────────────────────────────
const MAINTENANT = new Date('2026-12-15T12:00:00+01:00').getTime();
const T = (iso) => new Date(iso + 'T12:00:00+01:00').getTime();
const VENTES_M1 = [
  { t: T('2026-12-10'), s: 'Vinted', a: 'Nike Air Max 90 blanche', m: 'Nike', p: 120, c: 60, l: T('2026-12-01'), acheteur: 'kevin_75', adresse: '12 rue des Lilas', suivi: '6A123456789', email: 'kevin@exemple.fr', message: 'merci', code: '482913', iban: 'FR7612345' },
  { t: T('2026-12-11'), s: 'eBay', a: 'Samba OG noire', m: 'Adidas', p: 200, c: 90, l: T('2026-12-02') },
  { t: T('2026-12-12'), s: 'Leboncoin', a: 'Nike Dunk Low panda', m: 'Nike', p: 80, c: 50, l: T('2026-12-05') },
  { t: T('2026-11-10'), s: 'Vinted', a: 'New Balance 550', m: 'New Balance', p: 100, c: 40, l: T('2026-11-01') },
];
const ACHATS_M1 = [
  { t: T('2026-12-03'), s: 'Vinted', a: 'Nike Dunk Low', m: '', p: 50, vendeur: 'lea_31', suivi: '1Z999' },
  { t: T('2026-12-04'), s: 'Vinted', a: 'adidas Samba', m: '', p: 30 },
];
const vente = (t, p, m = 'Nike') => ({ t: T(t), s: 'Vinted', a: m + ' modèle', m, p, c: 40, l: T('2026-11-20') });

let Mod = null, Route = null;
// Le faux PostgREST : chaque `/rest/v1/rpc/<nom>` est EXÉCUTÉ dans Postgres, avec le rôle du jeton.
const TYPES = { p_groupe: 'uuid', p_autorise: 'boolean', p_portee: 'text', p_marques: 'text[]', p_champs: 'text[]', p_version: 'text', p_ventes: 'jsonb', p_achats: 'jsonb', p_demandeur: 'uuid', p_page: 'integer' };
const appels = [];
globalThis.fetch = async (url, o = {}) => {
  const m = /\/rest\/v1\/rpc\/([a-z_]+)$/.exec(String(url));
  const h = o.headers || {};
  const auth = String(h.Authorization || h.authorization || '');
  const qui = /^Bearer u:/.test(auth) ? auth.slice(9) : (h.apikey === 'service-test' && !auth ? 'service' : null);
  appels.push({ nom: m && m[1], qui });
  if (!m || !qui) return new Response('{"message":"refusé"}', { status: 401 });
  const a = JSON.parse(o.body || '{}');
  const liste = Object.entries(a).map(([k, v]) => `${k} => ${TYPES[k] === 'jsonb' ? jb(v) : TYPES[k] === 'text[]' ? arr(v) : v === null ? 'null' : lit(v) + '::' + TYPES[k]}`).join(', ');
  const r = run((qui === 'service' ? SERVEUR : comme(qui)) + `select public.${m[1]}(${liste});`);
  if (!r.ok) return new Response(JSON.stringify({ message: r.err.slice(0, 200), code: /does not exist/.test(r.err) ? 'PGRST202' : '42501' }), { status: /does not exist/.test(r.err) ? 404 : 403 });
  return new Response(r.out.split('\n').filter(Boolean).pop() || 'null', { status: 200 });
};
const route = async (u, action, corps = {}) => {
  let code = 0, json = null;
  const res = { status(c) { code = c; return this; }, json(j) { json = j; return this; } };
  await Route.routeGroupePartage({ method: 'POST' }, res, { corps: { action, ...corps }, qui: { apikey: 'anon', Authorization: 'Bearer u:' + u }, action, utilisateur: { id: u }, service: 'service-test', maintenant: MAINTENANT });
  return { code, json };
};
const tout = (o) => JSON.stringify(o);
const INTERDITS = ['acheteur', 'vendeur', 'adresse', 'suivi', 'email', 'message', 'code', 'iban', 'kevin', 'lea_31', 'Lilas', '6A123456789', '1Z999', '482913', 'FR7612345'];

(async () => {
  console.log(`(Postgres jetable dans ${DIR}${MUTATION ? ' · MUTATION « ' + MUTATION + ' »' : ''})\n`);
  const mut = MUTATION ? MUTATIONS[MUTATION] : null;
  if (MUTATION && !mut) { console.log('❌ mutation inconnue — audit NON exécuté'); process.exit(1); }
  let SQL = fs.readFileSync(MIG, 'utf8');
  try {
    if (mut && mut.sql) SQL = mut.sql(SQL);
    // Le module et la route : la version mutée est écrite À CÔTÉ (mêmes imports relatifs), effacée en sortant.
    let modChemin = MODULE, routeChemin = ROUTE;
    if (mut && (mut.module || mut.route)) {
      const suf = '.mut-' + process.pid + '.js';
      if (mut.module) { modChemin = MODULE.replace(/\.js$/, suf); fs.writeFileSync(modChemin, mut.module(fs.readFileSync(MODULE, 'utf8'))); copies.push(modChemin); }
      routeChemin = ROUTE.replace(/\.js$/, suf);
      let r = fs.readFileSync(ROUTE, 'utf8');
      if (mut.route) r = mut.route(r);
      if (mut.module) r = remplace(r, "'../../src/communaute/partageGroupe.js'", `'../../src/communaute/${path.basename(modChemin)}'`, 'imp');
      fs.writeFileSync(routeChemin, r); copies.push(routeChemin);
    }
    Mod = await import(pathToFileURL(modChemin).href);
    Route = await import(pathToFileURL(routeChemin).href);
  } catch (e) { console.log('❌ ' + e.message + ' — audit NON exécuté'); process.exit(1); }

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
    const sans = SQL.replace(/--[^\n]*/g, '');
    dit(!/\bdrop\b|\btruncate\b|\bdelete\s+from\b/i.test(sans), 'le 070 ne contient AUCUNE suppression (il se colle d\'un bloc)');
    dit(!/app_data|vinted_accounts|harvest_/i.test(sans), 'le 070 ne lit AUCUNE donnée du membre : seulement ce que son app publie après « Autoriser »');
    dit(/'2026-12-19'/.test(SQL) && Mod.VERSION_TEXTE === '2026-12-19', "la version du texte est LA MÊME dans la base et l'app");
  });
  const r0 = run(SQL);
  dit(r0.ok && /ESSAI OK/.test(r0.err + r0.out), 'le 070 s’installe sur la 025 (essai OK)', r0.ok ? '' : r0.err.slice(-300));
  if (!r0.ok) process.exit(1);
  const r1 = run(SQL);
  dit(r1.ok, 'le 070 est rejouable (collé deux fois)', r1.ok ? '' : r1.err.slice(-200));

  // ── Les groupes et les membres inventés ──
  const creer = (u, nom, q) => J(u, `select public.vrm_accomp_creer(${lit(nom)}, '', ${lit(q)});`);
  const G = creer(O, 'Atelier Sneakers', 'Coach Karim'), G2 = creer(O2, 'Autre groupe', 'Coach Lina');
  const entrer = (u, code, nom) => J(u, `select public.vrm_accomp_demander(${lit(code)}, ${lit(nom)}, 'rien');`);
  const accepter = (owner, id) => J(owner, `select public.vrm_accomp_decider(${lit(id)}, true);`);
  const adh = {};
  for (const [u, nom] of [[M1, 'Inès'], [M2, 'Hugo'], [M3, 'Sacha'], [M4, 'Nora'], [M5, 'Yanis'], [M6, 'Lou']]) { adh[u] = entrer(u, G.code, nom).id; accepter(O, adh[u]); }
  const etat = (u, g = G.id) => J(u, `select public.vrm_gp_etat(${lit(g)});`);
  const decider = (u, oui, o = {}) => J(u, `select public.vrm_gp_decider(${lit(o.g || G.id)}, ${oui}, ${lit(o.portee || 'liste')}, ${arr(o.marques || [])}, ${arr(o.champs || [])}, ${lit(o.version || '2026-12-19')});`);
  const publier = (u, v, a) => J(u, `select public.vrm_gp_publier(${jb(v)}, ${jb(a)});`);
  const lireP = (dem, g = G.id) => J('service', `select public.vrm_gp_lire_proprietaire(${lit(dem)}, ${lit(g)}, 0);`);
  const membreDe = (d, u) => (d && d.membres || []).find((m) => m.id === adh[u]);

  await essaie('la question', () => {
    const e = etat(M1);
    dit(e.ok && e.a_demander === true && e.proprietaire_nom === 'Coach Karim' && e.actif === false, 'à l’entrée : la question est posée, le propriétaire est NOMMÉ (son nom public), rien n’est partagé', tout(e));
    dit(etat(O).proprietaire === true, 'le propriétaire n’a pas de question pour son propre groupe');
    const v = decider(M1, true, { version: '2025-01-01' });
    dit(v.ok === false && v.raison === 'version', 'un texte d’une autre version ne vaut pas consentement', tout(v));
    const p = publier(M1, VENTES_M1, ACHATS_M1);
    dit(p.ok === false && p.raison === 'rien-a-partager', 'avant « Autoriser » : la publication est REFUSÉE', tout(p));
  });

  await essaie('consentement donné', () => {
    const d = decider(M1, true, { marques: ['Adidas'], champs: ['prix_achat', 'site'] });
    dit(d.ok && d.decision === 'autorise', 'Inès autorise (Adidas masquée, prix d’achat et site masqués)', tout(d));
    const prop = Q(`select proprietaire from public.vrm_gp_consentements where membre = '${M1}'`);
    dit(prop === O, 'le propriétaire du consentement est tiré du GROUPE par la base', prop);
    const jr = Q(`select evenement || ':' || version from public.vrm_gp_journal where membre = '${M1}' order by id desc limit 1`);
    dit(jr === 'autorise:2026-12-19', 'le choix est écrit dans le journal, avec la version du texte', jr);
    const p = publier(M1, VENTES_M1, ACHATS_M1);
    dit(p.ok && p.ventes === 4 && p.achats === 2, 'après « Autoriser » : la publication est rangée', tout(p));
    const brut = Q(`select ventes::text || achats::text from public.vrm_gp_publications where membre = '${M1}'`);
    dit(!INTERDITS.some((k) => brut.includes(k)), 'la base ne GARDE aucun champ interdit (acheteur, adresse, suivi, e-mail, message, code, banque)', INTERDITS.filter((k) => brut.includes(k)).join(', '));
    const L = lireP(O);
    const m = membreDe(L, M1);
    dit(L.ok && m && m.partage === true, 'le propriétaire voit Inès', tout(L).slice(0, 200));
    const s = tout(m);
    dit(m && Array.isArray(m.ventes) && m.ventes.length === 3 && !/adidas|samba/i.test(s), 'la marque masquée n’apparaît dans AUCUNE ligne (vente lue « Adidas », achat au titre « adidas Samba »)', s.slice(0, 300));
    dit(m && m.ventes.every((x) => !('c' in x) && !('s' in x)) && m.achats.every((x) => !('p' in x) && !('s' in x)), 'les champs masqués sont RETIRÉS de chaque ligne (prix d’achat, site)', s.slice(0, 200));
    dit(m && m.ventes.every((x) => 'p' in x && 'a' in x && 't' in x), 'ce qui est permis reste (article, prix de vente, date)');
    dit(!INTERDITS.some((k) => s.includes(k)), 'aucun champ interdit dans la lecture du propriétaire');
    dit(m && m.marques_masquees === 1 && !('marques' in m), 'le propriétaire sait QU’une marque est masquée, jamais laquelle', tout(m && { n: m.marques_masquees, k: Object.keys(m) }));
  });

  await essaie('refusé · arrêté · parti', () => {
    decider(M2, false);
    publier(M3, [vente('2026-12-09', 70)], []);   // refusé : rien d'autorisé
    decider(M3, true); publier(M3, [vente('2026-12-09', 70)], []);
    const avant = membreDe(lireP(O), M3);
    dit(avant && avant.partage === true && avant.ventes.length === 1, 'Sacha autorise : visible');
    const a = J(M3, `select public.vrm_gp_arreter(${lit(G.id)});`);
    const apres = membreDe(lireP(O), M3);
    dit(a.ok && apres && apres.partage === false && !('ventes' in apres), '« Arrêter le partage » : coupé TOUT DE SUITE (« Ne partage pas », aucune ligne)', tout(apres));
    dit(Q(`select coalesce(ventes::text, 'null') from public.vrm_gp_publications where membre = '${M3}'`) === 'null', 'et ce qu’il avait publié est effacé');
    const h = membreDe(lireP(O), M2);
    dit(h && h.partage === false && Object.keys(h).sort().join() === 'id,nom,partage', 'Hugo a refusé : « Ne partage pas », rien d’autre (ni chiffre ni ligne)', tout(h));
    decider(M4, true); publier(M4, [vente('2026-12-09', 90)], []);
    J(M4, `select public.vrm_accomp_quitter(${lit(adh[M4])});`);
    const L = lireP(O);
    dit(!membreDe(L, M4), 'Nora a quitté le groupe : elle n’apparaît plus', tout(L.membres.map((m) => m.nom)));
    dit(Q(`select decision from public.vrm_gp_consentements where membre = '${M4}'`) === 'arrete', 'quitter le groupe ARRÊTE le consentement (journal : sortie)');
    dit(Q(`select coalesce(ventes::text, 'null') from public.vrm_gp_publications where membre = '${M4}'`) === 'null', 'et efface ce qu’elle avait publié');
    // Revenir ne rend RIEN visible : la question est reposée.
    const re = entrer(M4, G.code, 'Nora'); accepter(O, re.id);
    const e = etat(M4);
    dit(e.actif === false && membreDe(lireP(O), M4) === undefined ? true : (membreDe(lireP(O), M4) || {}).partage === false, 'revenue dans le groupe : toujours « Ne partage pas » tant qu’elle n’a pas réautorisé', tout(e));
  });

  await essaie('non-membre · autre propriétaire · accès direct', () => {
    const e = etat(X);
    dit(e.ok === false && e.raison === 'pas-membre', 'un non-membre n’a ni question ni état', tout(e));
    const d = decider(X, true);
    dit(d.ok === false && d.raison === 'pas-membre', 'un non-membre ne peut pas « autoriser » un groupe', tout(d));
    const L = lireP(O2);
    dit(L.ok === false && L.raison === 'pas-proprietaire', 'le propriétaire d’un AUTRE groupe ne lit rien de celui-ci', tout(L));
    const L2 = lireP(M1);
    dit(L2.ok === false && L2.raison === 'pas-proprietaire', 'un membre ne lit pas les autres membres', tout(L2));
    const directe = run(comme(O) + `select public.vrm_gp_lire_proprietaire('${O}', '${G.id}', 0);`);
    dit(!directe.ok && /permission denied/.test(directe.err), 'la lecture du propriétaire est INTERDITE à une session (seule la route, à la clé de service)', directe.err.slice(0, 120));
    for (const t of ['vrm_gp_consentements', 'vrm_gp_publications', 'vrm_gp_journal']) {
      const s = run(comme(O) + `select count(*) from public.${t};`), a = run(ANON + `select count(*) from public.${t};`);
      dit(!s.ok && !a.ok, `table ${t} : aucune lecture directe (session ni anonyme)`);
    }
  });

  await essaie('propriétaire changé', () => {
    decider(M6, true); publier(M6, [vente('2026-12-09', 55)], []);
    dit((membreDe(lireP(O), M6) || {}).partage === true, 'Lou autorise : visible par Coach Karim');
    ADM(`update public.vrm_accomp_groupes set cree_par = '${O2}' where id = '${G.id}';`);
    const L = lireP(O2);
    const lou = membreDe(L, M6);
    dit(L.ok && lou && lou.partage === false && !('ventes' in lou), 'le NOUVEAU propriétaire ne voit rien : le consentement était donné à l’ancien', tout(lou));
    dit(lireP(O).ok === false, 'l’ancien propriétaire ne lit plus rien');
    const e = etat(M6);
    dit(e.a_demander === true && e.actif === false, 'la question est reposée au membre', tout(e));
    dit(Q(`select coalesce(ventes::text, 'null') from public.vrm_gp_publications where membre = '${M6}'`) === 'null', 'ce qu’il avait publié pour l’ancien est effacé');
    ADM(`update public.vrm_accomp_groupes set cree_par = '${O}' where id = '${G.id}';`);
    dit((membreDe(lireP(O), M6) || {}).partage === false, 'même rendu à l’ancien propriétaire : rien sans un nouveau « Autoriser »');
  });

  // ── LA ROUTE (le vrai fichier, contre CETTE base) ─────────────────────────
  await essaie('la route', async () => {
    const re = await route(M1, 'partage-decider', { groupe: G.id, autorise: true, portee: 'liste', marques: ['Adidas'], champs: ['prix_achat', 'site'], version: '2026-12-19' });
    dit(re.code === 200 && re.json.decision === 'autorise', 'partage-decider par la route : Inès réautorise (le changement de propriétaire avait tout arrêté)', tout(re));
    const ri = await route(M1, 'partage-publier', { ventes: VENTES_M1, achats: ACHATS_M1 });
    dit(ri.code === 200 && ri.json.ventes === 4, 'partage-publier : ses ventes repartent', tout(ri));
    decider(M5, true, { portee: 'totaux' });
    const rp = await route(M5, 'partage-publier', { ventes: [vente('2026-12-08', 150, 'Asics'), vente('2026-12-13', 50, 'Asics')], achats: [] });
    dit(rp.code === 200 && rp.json.ventes === 2, 'partage-publier : rangé', tout(rp));
    const e = await route(M1, 'partage-etat', { groupe: G.id });
    dit(e.code === 200 && e.json.proprietaireNom === 'Coach Karim' && e.json.actif === true, 'partage-etat : le propriétaire nommé, partage actif', tout(e.json));
    const r = await route(O, 'partage-membres', { groupe: G.id });
    dit(r.code === 200 && r.json.ok, 'partage-membres : le propriétaire lit', tout(r.json).slice(0, 200));
    const s = tout(r.json);
    dit(!INTERDITS.some((k) => s.includes(k)) && !/"l":/.test(s), 'la route ne rend AUCUN champ interdit (ni la date de mise en ligne brute)', INTERDITS.filter((k) => s.includes(k)).join(','));
    const ines = r.json.membres.find((m) => m.id === adh[M1]);
    dit(ines && !/adidas|samba/i.test(tout(ines)), 'la marque masquée est absente de la réponse ENTIÈRE (lignes et totaux)');
    const pm = ines && ines.progression.mois;
    dit(pm && pm.ventes.n === 2 && pm.ventes.ca.valeur === 200, 'totaux du mois HORS marque masquée : 2 ventes, 200 € (l’Adidas à 200 € n’y est pas)', tout(pm && pm.ventes.ca));
    dit(pm && pm.ventes.benefice.brut === null && pm.ventes.benefice.k === 0, 'prix d’achat masqué ⇒ marge « — » (null), jamais 0', tout(pm && pm.ventes.benefice));
    dit(pm && pm.achats.n === 1 && pm.achats.depense.valeur === null, 'prix payé masqué ⇒ dépensé « — » (null), 1 achat (l’adidas masqué hors total)', tout(pm && pm.achats));
    dit(pm && pm.tendance.ca === 100 && pm.tendance.ventes === 100, 'tendance contre le mois d’avant à date égale : +100 %', tout(pm && pm.tendance));
    dit(pm && pm.ventes.delai.k === 2, 'le délai de vente est calculé (mise en ligne publiée) sans que la date sorte', tout(pm && pm.ventes.delai));
    const yanis = r.json.membres.find((m) => m.id === adh[M5]);
    dit(yanis && yanis.portee === 'totaux' && !('ventes' in yanis) && !('achats' in yanis) && yanis.progression.mois.ventes.n === 2, 'portée « totaux seulement » : les chiffres, AUCUNE liste', tout(yanis && Object.keys(yanis)));
    const hugo = r.json.membres.find((m) => m.id === adh[M2]);
    dit(hugo && hugo.partage === false && !('progression' in hugo), 'refus : « Ne partage pas », aucun chiffre');
    dit(r.json.partagent === 2, 'le compte « partagent » : Inès et Yanis', String(r.json.partagent));
    const autre = await route(O2, 'partage-membres', { groupe: G.id, demandeur: O });
    dit(autre.code === 404 && !autre.json.membres, 'un autre propriétaire (même en glissant l’identité du vrai dans le corps) : 404, rien', tout(autre));
    const mem = await route(M1, 'partage-membres', { groupe: G.id, demandeur: O });
    dit(mem.code === 404 && !mem.json.membres, 'un membre : 404, rien');
    const nm = await route(X, 'partage-decider', { groupe: G.id, autorise: true, portee: 'liste', marques: [], champs: [], version: '2026-12-19' });
    dit(nm.code === 404, 'un non-membre ne peut rien décider', tout(nm));
    const bad = await route(M1, 'partage-decider', { groupe: G.id, autorise: true, portee: 'liste', marques: [], champs: ['acheteur'], version: '2026-12-19' });
    dit(bad.code === 400, 'un champ inconnu ne s’ajoute pas au consentement', tout(bad));
    const ar = await route(M1, 'partage-arreter', { groupe: G.id });
    const apres = await route(O, 'partage-membres', { groupe: G.id });
    const ines2 = apres.json.membres.find((m) => m.id === adh[M1]);
    dit(ar.code === 200 && ines2 && ines2.partage === false && !('progression' in ines2), 'partage-arreter par la route : le propriétaire ne voit plus rien à l’appel suivant', tout(ines2));
    dit(appels.filter((a) => a.nom === 'vrm_gp_lire_proprietaire').every((a) => a.qui === 'service'), 'la lecture du propriétaire part à la clé de service, les gestes du membre avec SON jeton');
    dit(appels.filter((a) => a.nom !== 'vrm_gp_lire_proprietaire').every((a) => a.qui && a.qui !== 'service'), 'aucun geste du membre à la clé de service');
  });

  // ── LA SECONDE BARRIÈRE, SEULE : une ligne piégée donnée à la projection ──
  await essaie('projection seule', () => {
    const piege = { id: 'a', nom: 'Piège', partage: true, portee: 'liste', champs: ['article'], marques_masquees: 0,
      ventes: [{ t: T('2026-12-10'), s: 'Vinted', a: 'Nike secret', m: 'Nike', p: 100, c: 50, l: T('2026-12-01'), acheteur: 'kevin_75', suivi: '6A123456789' }],
      achats: [{ t: T('2026-12-03'), s: 'Vinted', a: 'Nike', p: 50, vendeur: 'lea_31' }] };
    const p = Mod.projeterMembre(piege, MAINTENANT);
    const s = tout(p);
    dit(!INTERDITS.some((k) => s.includes(k)) && !/"l":/.test(s), 'projeterMembre : les champs interdits d’une ligne sont jetés (liste blanche)', s.slice(0, 200));
    dit(p.ventes.every((x) => !('a' in x)) && !/secret/.test(s), 'projeterMembre : un champ masqué par le membre est retiré même si la base l’avait laissé');
    const t = Mod.projeterMembre({ ...piege, portee: 'totaux' }, MAINTENANT);
    dit(!('ventes' in t) && !('achats' in t) && t.progression.mois.ventes.n === 1, 'projeterMembre : portée « totaux » ⇒ aucune ligne');
    const n = Mod.projeterMembre({ id: 'b', nom: 'Non', partage: false, ventes: piege.ventes }, MAINTENANT);
    dit(Object.keys(n).sort().join() === 'id,nom,partage', 'projeterMembre : « ne partage pas » ⇒ id, nom, rien d’autre');
    const vide = Mod.progression(null, null, 'mois', MAINTENANT);
    dit(vide === null, 'progression : rien de publié ⇒ null (« — »), jamais 0');
    const partiel = Mod.progression([{ t: T('2026-12-10'), p: 10 }, { t: T('2026-12-11') }], [], 'mois', MAINTENANT);
    dit(partiel.ventes.ca.partiel === true && partiel.ventes.ca.valeur === 10 && partiel.tendance.ca === null, 'un prix pas lu ⇒ « au moins 10 € », et pas de tendance sur un minimum');
    const pub = Mod.ventesAPublier([{ plateforme: 'Vinted', ts: T('2026-12-10'), eur: 80, achat: null, titre: 'Nike', marqueLue: 'Nike', acheteur: 'kevin_75', pays: 'FR', compte: 'moncompte', numero: '12', enLigne: T('2026-12-01') }]);
    dit(pub.length === 1 && Object.keys(pub[0]).sort().join() === 'a,l,m,p,s,t', 'l’app du membre ne publie que t, s, a, m, p, c, l (ni acheteur, ni pays, ni compte, ni N°)', tout(pub));
  });

  console.log(`\n${ok} vert(s), ${ko} rouge(s).`);
  arreter();
  process.exit(ko ? 1 : 0);
})();
