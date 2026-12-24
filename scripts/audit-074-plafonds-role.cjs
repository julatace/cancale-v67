#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
//  AUDIT 074 — les plafonds de la 068 (`vrm_plafonds_app_data`) jugent bien les écritures d'un NAVIGATEUR
//  (supabase/migrations/074-plafonds-role-appelant.sql). Postgres JETABLE (scripts/_pg-jetable.cjs), jamais la production.
//  La 068 (§2 compteur, §3 déclencheur) est posée telle quelle, puis la 074. Les écritures sont jouées comme PostgREST :
//  `set local role authenticated` + `request.jwt.claim.sub`.
//  `--avant` : sans la 074 ⇒ ROUGE. `--prouve` : la 074 réaffaiblie (test par `current_user`) ⇒ ROUGE.
//  Un upsert en conflit décompte UNE écriture (T7-T10).
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const { demarrer, schemaProd, RACINE } = require('./_pg-jetable.cjs');

const PAYANT = '11111111-1111-4111-8111-111111111111', PROPRIO = '22222222-2222-4222-8222-222222222222', SANS = '33333333-3333-4333-8333-333333333333';
const ROLE_074 = "if coalesce(pg_catalog.current_setting('role', true), '') <> 'authenticated' or u is null then return new; end if;";

function lire068() {
  const f = path.join(RACINE, 'supabase', 'migrations', '068-gratuits-legers.sql');
  if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8');
  for (const ref of ['origin/main', 'origin/claude/train-app-6-23dec']) {
    const r = cp.spawnSync('git', ['show', `${ref}:supabase/migrations/068-gratuits-legers.sql`], { cwd: RACINE, encoding: 'utf8', maxBuffer: 1 << 24 });
    if (r.status === 0 && r.stdout) return r.stdout;
  }
  throw new Error('068 introuvable : audit NON exécuté');
}
function section(s, debut, fin) { const a = s.indexOf(debut), b = s.indexOf(fin, a); if (a < 0 || b < 0) throw new Error('068 : section introuvable ' + debut); return s.slice(a, b); }

function jouer(m074) {
  const M068 = lire068();
  const pg = demarrer('vrm-074-');
  const { Q, run } = pg;
  schemaProd(Q);
  Q(`create table public.vrm_reglages (cle text primary key, valeur text);
     insert into public.vrm_reglages values ('proprietaire', '${PROPRIO}');
     create function public.vrm_acces_pour(u uuid) returns boolean language sql stable as $$ select u is not null and u <> '${SANS}'::uuid $$;`);
  Q(section(M068, '-- ── 2. Le compteur', '-- ── 4. L'));
  if (m074) Q(m074);
  const ecrire = (uid, id, extra = '') => run(`begin; set local role authenticated; select set_config('request.jwt.claim.sub', '${uid}', true);
    insert into public.app_data (owner, id, data) values ('${uid}', '${id}', '{"x":1}'::jsonb) ${extra}; commit;`);
  const compte = (uid) => Number(Q(`set role postgres; select coalesce(sum(n), 0) from public.vrm_ecritures_heure where owner = '${uid}'`));
  const res = [], ok = (nom, c, d) => res.push({ nom, ok: !!c, d });
  let w = ecrire(PAYANT, 'a1');
  ok('T1 une écriture de navigateur d’un payant est décomptée', w.ok && compte(PAYANT) === 1, `${w.err.slice(0, 200)} n=${compte(PAYANT)}`);
  w = ecrire(PROPRIO, 'a1');
  ok('T2 le propriétaire de l’installation : libre, rien décompté', w.ok && compte(PROPRIO) === 0);
  w = ecrire(SANS, 'a1');
  ok('T3 un compte sans accès : le déclencheur le laisse à la RLS, rien décompté', w.ok && compte(SANS) === 0, w.err.slice(0, 200));
  Q(`set role postgres; insert into public.app_data (owner, id, data) values ('${PAYANT}', 'serveur', '{}'::jsonb)`);
  ok('T4 le serveur (hors navigateur) : libre, rien décompté', compte(PAYANT) === 1);
  Q(`set role postgres; update public.vrm_ecritures_heure set n = 3000 where owner = '${PAYANT}'`);
  w = ecrire(PAYANT, 'a2');
  ok('T5 au-delà de 3 000 écritures dans l’heure : refus dit (vrm_plafond_ecritures)', !w.ok && /vrm_plafond_ecritures/.test(w.err), w.err.slice(0, 200));
  Q(`set role postgres; delete from public.vrm_ecritures_heure`);
  const gros = run(`begin; set local role authenticated; select set_config('request.jwt.claim.sub', '${PAYANT}', true);
    insert into public.app_data (owner, id, data) values ('${PAYANT}', 'gros', jsonb_build_object('x', repeat('a', 17 * 1024 * 1024))); commit;`);
  ok('T6 une ligne de plus de 16 Mo : refus dit (vrm_plafond_taille), rien écrit', !gros.ok && /vrm_plafond_taille/.test(gros.err), gros.err.slice(0, 200));
  Q(`set role postgres; delete from public.vrm_ecritures_heure`);
  ecrire(PAYANT, 'a1', `on conflict (owner, id) do update set data = excluded.data`);
  const parUpsert = compte(PAYANT);
  ok('T7 un upsert en conflit (insert … on conflict do update) décompte UNE écriture', parUpsert === 1, `n=${parUpsert}`);
  ecrire(PAYANT, 'neuve', `on conflict (owner, id) do update set data = excluded.data`);
  ok('T8 un upsert sur une ligne neuve décompte UNE écriture', compte(PAYANT) === 2, `n=${compte(PAYANT)}`);
  Q(`set role postgres; update public.vrm_ecritures_heure set n = 3000 where owner = '${PAYANT}'`);
  const w9 = ecrire(PAYANT, 'a1', `on conflict (owner, id) do update set data = excluded.data`);
  ok('T9 un upsert en conflit au-delà du plafond reste refusé (la branche UPDATE juge)', !w9.ok && /vrm_plafond_ecritures/.test(w9.err), w9.err.slice(0, 200));
  Q(`set role postgres; delete from public.vrm_ecritures_heure`);
  const g2 = run(`begin; set local role authenticated; select set_config('request.jwt.claim.sub', '${PAYANT}', true);
    insert into public.app_data (owner, id, data) values ('${PAYANT}', 'a1', jsonb_build_object('x', repeat('a', 17 * 1024 * 1024))) on conflict (owner, id) do update set data = excluded.data; commit;`);
  ok('T10 un upsert en conflit de plus de 16 Mo reste refusé', !g2.ok && /vrm_plafond_taille/.test(g2.err), g2.err.slice(0, 200));
  pg.arreter();
  return { res, parUpsert };
}

const M = fs.readFileSync(path.join(RACINE, 'supabase', 'migrations', '074-plafonds-role-appelant.sql'), 'utf8');
if (process.argv.includes('--prouve')) {
  if (!M.includes(ROLE_074)) { console.log('✗ motif du test de rôle introuvable dans la 074'); process.exit(1); }
  const UNE = "  if tg_op = 'INSERT' and exists (select 1 from public.app_data a where a.owner = new.owner and a.id = new.id) then return new; end if;\n";
  if (!M.includes(UNE)) { console.log('✗ motif du décompte unique introuvable dans la 074'); process.exit(1); }
  let tous = true;
  for (const [nom, mute] of [['test par current_user', M.replace(ROLE_074, "if current_user <> 'authenticated' or u is null then return new; end if;")], ['upsert décompté deux fois', M.replace(UNE, '')]]) {
    const rouges = jouer(mute).res.filter((x) => !x.ok).length;
    console.log(`${rouges ? '✓' : '✗'} mutation « ${nom} » ⇒ ${rouges} rouge(s)`);
    if (!rouges) tous = false;
  }
  process.exit(tous ? 0 : 1);
}
const avant = process.argv.includes('--avant');
const { res, parUpsert } = jouer(avant ? null : M);
for (const x of res) console.log(`${x.ok ? '✓' : '✗'} ${x.nom}${x.ok || !x.d ? '' : ' — ' + x.d}`);
const rouges = res.filter((x) => !x.ok).length;
console.log(`${res.length - rouges}/${res.length} verts${avant ? ' (068 seule, SANS la 074)' : ''}`);
process.exit(rouges ? 1 : 0);
