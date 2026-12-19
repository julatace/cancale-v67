#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT DU BROUILLON 068 — LE PALMARÈS PAR CRITÈRE (18 déc.)
//  node scripts/audit-palmares-sql.cjs            (le contrôle)
//  node scripts/audit-palmares-sql.cjs --prouve   (chaque règle réaffaiblie ⇒ ROUGE)
//
//  Le 068 est EXÉCUTÉ sur un Postgres JETABLE (supabase-min + 005-007, 018-020
//  telles quelles, SANS la 066 ni la 067, puis avec la 066). Identités et
//  commandes INVENTÉES. Prouve : six critères comptés PAR LA BASE ; un prix pas
//  lu (illisible, autre devise) n'est jamais 0 et se dit dans `manque` ; une
//  moyenne sans prix lu est NULL ; les annulées et les comptes mis de côté ne
//  comptent pas ; hors période rien ; montants et achats SEULEMENT après le
//  partage (défaut non, classement d'abord) ; groupe = ses membres ; la
//  sonnerie d'une demande Discord réservée à la clé de service et muette sans
//  la 066 ; « Quitter la carte » emporte le partage ; rejouable.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync, execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const M = (f) => path.join(RACINE, 'supabase/migrations', f);
const MIG = path.join(RACINE, 'supabase/brouillons/068-communaute-palmares.sql');
const MIG066 = path.join(RACINE, 'supabase/brouillons/066-communaute-demande-discord.sql');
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
  'sans-partage': (s) => remplace(s, '    select m.* from membres m where not montants or m.partage', '    select m.* from membres m', 'sp'),
  'prix-zero': (s) => remplace(s, "  if t !~ '^\\d{1,7}([.,]\\d{1,4})?$' then return null; end if;", "  if t !~ '^\\d{1,7}([.,]\\d{1,4})?$' then return 0; end if;", 'pz'),
  'devise-convertie': (s) => remplace(s, "    if c <> '' and c <> 'EUR' then return null; end if;\n", '', 'dc'),
  'annulees-comptees': (s) => remplace(s, "       and x.s !~* '(annul|cancel|refus|rembours|retour|suspend|paiement\\s+a\\s+[ée]chou|[ée]chec\\s+du\\s+paiement)'\n", '', 'ac'),
  'moyenne-zero': (s) => remplace(s, "                   else case when t.lus = 0 then null else pg_catalog.round(t.somme / t.lus, 2) end end valeur", "                   else case when t.lus = 0 then 0 else pg_catalog.round(t.somme / t.lus, 2) end end valeur", 'mz'),
  'sonner-ouvert': (s) => remplace(s, 'grant execute on function public.vrm_communaute_discord_a_sonner(uuid, uuid) to service_role;', 'grant execute on function public.vrm_communaute_discord_a_sonner(uuid, uuid) to service_role, authenticated;', 'so').replace(/  if pg_catalog\.has_function_privilege\('authenticated', 'public\.vrm_communaute_discord_a_sonner[\s\S]*?end if;\n/, ''),
  'partage-sans-classement': (s) => remplace(s, "  if coalesce(p_oui, false) and not exists (select 1 from public.vrm_communaute_profils p where p.owner = moi and p.classement) then", "  if false then", 'psc'),
  'sonner-autrui': (s) => remplace(s, "            where d.id = $1 and d.de = $2 and d.etat", "            where d.id = $1 and d.etat", 'sa'),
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
if (!fs.existsSync(MIG)) { console.log('❌ le brouillon 068 est absent : aucun palmarès'); process.exit(1); }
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
const DIR = fs.mkdtempSync(path.join(ROOT ? '/tmp' : os.tmpdir(), 'vrm-palmares-sql-'));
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

// ── Les données INVENTÉES ───────────────────────────────────────────────────
const maintenant = () => new Date(Date.now() - 5 * 60e3).toISOString();
const cmd = (tx, prix, status = 'Commande finalisée', date = maintenant()) => ({ transaction_id: tx, date, status, price: prix });
const eur = (a) => ({ amount: String(a), currency_code: 'EUR' });
const poser = (u, uid, sorte, orders) => {
  Q(`insert into public.vinted_accounts (vinted_user_id, login, owner) select '${uid}', 'compte_${uid}', '${u}' where not exists (select 1 from public.vinted_accounts where vinted_user_id = '${uid}');
     insert into public.app_data (owner, id, data) values ('${u}', 'harvest_${uid}_orders_${sorte}', ${jb({ payload: { my_orders: orders } })})
       on conflict (owner, id) do update set data = excluded.data;`);
};
const pal = (u, per, cr, g = null) => J(u, `select public.vrm_communaute_palmares(${lit(per)}, ${lit(cr)}, ${g ? lit(g) + '::uuid' : 'null'});`);
const partage = (u, oui) => J(u, `select public.vrm_communaute_partage(${oui});`);
const inscrire = (u) => J(u, 'select public.vrm_communaute_classement_inscrire(true);');
const ligne = (p, pid) => (p && p.lignes || []).find((l) => l.pid === pid);
const val = (p, pid) => { const l = ligne(p, pid); return l ? (l.valeur === null ? null : Number(l.valeur)) : undefined; };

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
    dit(!/\bdrop\b/i.test(sans) && !/\btruncate\b/i.test(sans) && !/\bdelete\s+from\b/i.test(sans), 'aucun DROP, TRUNCATE ni DELETE FROM dans le 068');
    dit(!/vrm_communaute_demandes_discord d\s/.test(sans.replace(/execute '[\s\S]*?'\s*\n\s*into/, '')), 'la table de la 066 n’est lue que dans un EXECUTE (le 068 s’installe sans la 066)');
  });
  fraiche('base', 'socle');
  const installe = run(SQL);
  dit(installe.ok && /ESSAI OK/.test(installe.err + installe.out), 'le 068 s’installe SANS la 066 ni la 067 (essai OK)', installe.err.slice(-300));
  if (!installe.ok) { console.log(`\n${ok} vert(s), ${ko} rouge(s).`); process.exit(1); }
  const rejoue = run(SQL);
  dit(rejoue.ok, 'rejouable (une deuxième fois sans erreur)', rejoue.err.slice(-200));

  await essaie('le prix lu', () => {
    const p = (x) => { const r = Q(`select public.vrm_palmares_prix(${jb(x)});`); return r === '' ? null : Number(r); };
    dit(p(eur('12,5')) === 12.5 && p(eur('30')) === 30, 'un prix en euros se lit (« 12,5 », « 30 »)');
    dit(p({ amount: '20', currency_code: 'USD' }) === null, 'une autre devise n’est PAS lue (jamais convertie)');
    dit(p(eur('-3')) === null && p({}) === null && p(eur('abc')) === null && p(null) === null, 'négatif, vide, illisible : pas lu (NULL), jamais 0');
  });

  // A, B, C, D sur la carte ; A, B, C au classement ; D non.
  for (const [u, n] of [[A, 'alice'], [B, 'bruno'], [C, 'carla'], [D, 'dora']]) rejoindre(u, n);
  for (const u of [A, B, C]) inscrire(u);
  const [pA, pB, pC, pD] = [A, B, C, D].map(pidDe);
  poser(A, '101', 'sold', [cmd('a1', eur(50)), cmd('a1', eur(50)), cmd('a2', eur(30)), cmd('a3', eur(100), 'Commande annulée'), cmd('a4', eur(999), 'Commande finalisée', '2020-01-15T10:00:00+01:00')]);
  poser(B, '201', 'sold', [cmd('b1', { amount: '20', currency_code: 'USD' }), cmd('b2', eur(100))]);
  poser(C, '301', 'sold', [cmd('c1', null)]);
  poser(D, '401', 'sold', [cmd('d1', eur(500))]);
  poser(A, '101', 'purchased', [cmd('pa1', eur(10)), cmd('pa2', eur(20))]);
  poser(B, '201', 'purchased', [cmd('pb1', eur(200))]);

  await essaie('le nombre de ventes', () => {
    const v = pal(A, 'mois', 'ventes');
    dit(val(v, pA) === 2, 'Alice : 2 ventes (doublon compté une fois, annulée et hors période écartées)', JSON.stringify(ligne(v, pA)));
    dit(val(v, pB) === 2 && val(v, pC) === 1, 'Bruno 2 (devise étrangère comptée dans le NOMBRE), Carla 1');
    dit(!ligne(v, pD) && v.n === 3, 'Dora (pas au classement) n’y est pas', v.n);
    dit(ligne(v, pA).rang === 1 && ligne(v, pB).rang === 1 && ligne(v, pC).rang === 3, 'ex æquo au même rang');
    dit(v.masques === 0, 'le nombre de ventes ne demande pas le partage');
    const x = pal(A, 'decennie', 'ventes'), y = pal(A, 'mois', 'beaute');
    dit(x && x.erreur === 'periode' && y && y.erreur === 'critere', 'période ou critère inconnus : refusés');
  });

  await essaie('le partage', () => {
    const avant = pal(A, 'mois', 'vendu');
    dit(avant.lignes.length === 0 && avant.masques === 3 && avant.partage === false, 'SANS partage : aucun montant montré (défaut non)', JSON.stringify(avant).slice(0, 200));
    const d = partage(D, true);
    dit(d && d.ok === false && d.raison === 'classement-dabord', 'partager demande d’être au classement d’abord', JSON.stringify(d));
    dit(partage(A, true).ok === true && partage(B, true).ok === true, 'Alice et Bruno partagent');
    const anon = run(ANON + "select public.vrm_communaute_palmares('mois', 'vendu', null);");
    dit(!anon.ok, 'un visiteur sans session ne lit pas le palmarès');
  });

  await essaie('les montants', () => {
    const v = pal(C, 'mois', 'vendu');
    dit(val(v, pA) === 80, 'Alice : 80 € vendus (50 + 30)', val(v, pA));
    dit(val(v, pB) === 100 && ligne(v, pB).manque === 1, 'Bruno : 100 € et 1 vente au prix pas lu (manque = 1, « au moins »)', JSON.stringify(ligne(v, pB)));
    dit(ligne(v, pB).rang === 1 && ligne(v, pA).rang === 2, 'Bruno devant Alice');
    dit(!ligne(v, pC) && v.masques === 1, 'Carla (sans partage) n’est dans aucun montant, comptée dans « masqués »', v.masques);
    const pv = pal(A, 'mois', 'panier_vente');
    dit(val(pv, pA) === 40 && val(pv, pB) === 100, 'panier moyen de vente : Alice 40 €, Bruno 100 € (sur les prix lus)', JSON.stringify(pv.lignes));
    const de = pal(A, 'mois', 'depense'), ac = pal(A, 'mois', 'achats'), pa = pal(A, 'mois', 'panier_achat');
    dit(val(de, pB) === 200 && val(de, pA) === 30 && ligne(de, pB).rang === 1, 'dépense : Bruno 200 €, Alice 30 €');
    dit(val(ac, pA) === 2 && val(ac, pB) === 1 && ligne(ac, pA).rang === 1, 'achats : Alice 2, Bruno 1');
    dit(val(pa, pB) === 200 && val(pa, pA) === 15, 'panier moyen d’achat : Bruno 200 €, Alice 15 €');
    partage(C, true);
    const c = pal(A, 'mois', 'vendu'), cp = pal(A, 'mois', 'panier_vente');
    dit(ligne(c, pC) && val(c, pC) === null && ligne(c, pC).rang === null, 'Carla, un seul prix pas lu : vendu « — » (NULL), sans rang — jamais 0', JSON.stringify(ligne(c, pC)));
    dit(val(cp, pC) === null, 'sa moyenne : « — » (NULL), jamais 0');
    const j = pal(A, 'annee', 'vendu');
    dit(val(j, pA) === 80, 'l’année : la vente de 2020 n’entre pas', val(j, pA));
  });

  await essaie('le groupe', () => {
    const g = J(D, "select public.vrm_communaute_groupe_creer('Les voisins');");
    J(A, `select public.vrm_communaute_groupe_rejoindre(${lit(g.code)});`);
    const v = pal(A, 'mois', 'ventes', g.id);
    dit(ligne(v, pD) && ligne(v, pA) && !ligne(v, pB), 'dans un groupe : ses membres seulement (Dora y est, Bruno non)', JSON.stringify(v.lignes && v.lignes.map((l) => l.pseudo)));
    const m = pal(A, 'mois', 'vendu', g.id);
    dit(!ligne(m, pD) && ligne(m, pA), 'les montants d’un groupe : seulement ceux qui partagent');
    const x = pal(B, 'mois', 'ventes', g.id);
    dit(x && x.erreur === 'groupe', 'hors du groupe : refusé', JSON.stringify(x));
  });

  await essaie('compte mis de côté', () => {
    Q(`insert into public.app_data (owner, id, data) values ('${A}', 'main', ${jb({ vinted_accounts_hidden: ['101'] })}) on conflict (owner, id) do update set data = excluded.data;`);
    const v = pal(B, 'mois', 'ventes');
    dit(val(v, pA) === 0, 'un compte mis de côté dans l’app ne compte pas', val(v, pA));
  });

  await essaie('la sonnerie', () => {
    const r0 = run(SERVEUR + `select public.vrm_communaute_discord_a_sonner('${U.P9}', '${A}');`);
    dit(r0.ok && r0.out === '', 'sans la 066 : la sonnerie ne rend rien (et ne casse pas)', r0.err || r0.out);
    const r1 = run(comme(A) + `select public.vrm_communaute_discord_a_sonner('${U.P9}', '${A}');`);
    dit(!r1.ok, 'un membre ne peut PAS appeler la sonnerie (clé de service seulement)');
    const i = run(fs.readFileSync(MIG066, 'utf8'));
    dit(i.ok, 'la 066 s’installe après le 068', i.err.slice(-200));
    const d = demander(B, pC);
    dit(d && d.ok && d.id, 'Bruno demande à Carla', JSON.stringify(d));
    const s = JSON.parse(Q(SERVEUR + `select public.vrm_communaute_discord_a_sonner('${d.id}', '${B}');`).split('\n').pop() || 'null');
    dit(s && s.a === C, 'la sonnerie vise Carla (celle qui reçoit)', JSON.stringify(s));
    const autre = Q(SERVEUR + `select public.vrm_communaute_discord_a_sonner('${d.id}', '${A}');`).split('\n').pop();
    dit(autre === '', 'avec une autre identité que celle qui a demandé : rien', autre);
  });

  await essaie('quitter la carte', () => {
    Q(comme(B) + 'select public.vrm_communaute_quitter();');
    dit(Q(`select count(*) from public.vrm_communaute_partage where owner = '${B}'`) === '0', '« Quitter la carte » emporte le partage');
  });

  console.log(`\n${ok} vert(s), ${ko} rouge(s).`);
  process.exit(ko ? 1 : 0);
})();
