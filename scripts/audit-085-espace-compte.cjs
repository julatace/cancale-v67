#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
//  AUDIT 085 — un plafond d'espace PAR COMPTE sur app_data (supabase/migrations/085-espace-par-compte.sql, 29 déc.,
//  revue sécurité v18, API4). Postgres JETABLE (scripts/_pg-jetable.cjs), jamais la production. La 068 (§2-3) puis la
//  074 sont posées telles quelles, puis la 085. Les écritures sont jouées comme PostgREST (`set local role authenticated`).
//  `--avant` : sans la 085 ⇒ ROUGE. `--prouve` : le plafond de lignes, puis celui d'octets, retirés ⇒ ROUGE.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { demarrer, schemaProd, RACINE } = require('./_pg-jetable.cjs');
const PAYANT = '11111111-1111-4111-8111-111111111111', PROPRIO = '22222222-2222-4222-8222-222222222222', NEUTRE = '00000000-0000-0000-0000-000000000000';
const lireM = (n) => fs.readFileSync(path.join(RACINE, 'supabase', 'migrations', n), 'utf8');
function section(s, debut, fin) { const a = s.indexOf(debut), b = s.indexOf(fin, a); if (a < 0 || b < 0) throw new Error('068 : section introuvable ' + debut); return s.slice(a, b); }

function jouer(m085) {
  const pg = demarrer('vrm-085-');
  const { Q, run } = pg;
  schemaProd(Q);
  Q(`create table public.vrm_reglages (cle text primary key, valeur text);
     insert into public.vrm_reglages values ('proprietaire', '${PROPRIO}');
     create function public.vrm_acces_pour(u uuid) returns boolean language sql stable as $$ select u is not null $$;`);
  Q(section(lireM('068-gratuits-legers.sql'), '-- ── 2. Le compteur', '-- ── 4. L'));
  Q(lireM('074-plafonds-role-appelant.sql'));
  // Une ligne d'avant la 085 : le remplissage doit la compter.
  Q(`set role postgres; insert into public.app_data (owner, id, data) values ('${PAYANT}', 'ancienne', '{"x":1}'::jsonb)`);
  if (m085) Q(m085);
  const ecrire = (uid, id, data = `'{"x":1}'::jsonb`, extra = '') => run(`begin; set local role authenticated; select set_config('request.jwt.claim.sub', '${uid}', true);
    insert into public.app_data (owner, id, data) values ('${uid}', '${id}', ${data}) ${extra}; commit;`);
  const cpt = (uid) => { try { const t = Q(`set role postgres; select coalesce((select lignes || ':' || octets from public.vrm_espace_compte where owner = '${uid}'), '')`); return String(t).trim(); } catch (_) { return ''; } };
  const res = [], ok = (nom, c, d) => res.push({ nom, ok: !!c, d });
  ok('E1 le remplissage compte les lignes d’avant', /^1:\d+$/.test(cpt(PAYANT)), cpt(PAYANT));
  let w = ecrire(PAYANT, 'a1');
  ok('E2 une écriture de navigateur ajoute une ligne au compteur', w.ok && /^2:\d+$/.test(cpt(PAYANT)), `${w.err.slice(0, 160)} ${cpt(PAYANT)}`);
  run(`set role postgres; update public.vrm_espace_compte set lignes = 20000 where owner = '${PAYANT}'`);
  w = ecrire(PAYANT, 'a2');
  ok('E3 au-delà de 20 000 lignes : une ligne NEUVE est refusée (vrm_plafond_espace)', !w.ok && /vrm_plafond_espace/.test(w.err), w.err.slice(0, 200));
  w = ecrire(PAYANT, 'a1', `'{"x":2}'::jsonb`, 'on conflict (owner, id) do update set data = excluded.data');
  ok('E4 … mais une ligne qui existe déjà se modifie toujours', w.ok, w.err.slice(0, 200));
  run(`set role postgres; update public.vrm_espace_compte set lignes = 10, octets = ${512 * 1024 * 1024 - 1000} where owner = '${PAYANT}'`);
  w = ecrire(PAYANT, 'gros', `jsonb_build_object('x', repeat(md5(random()::text), 400))`);
  ok('E5 au-delà de 512 Mo : refus dit (vrm_plafond_espace)', !w.ok && /vrm_plafond_espace/.test(w.err), w.err.slice(0, 200));
  run(`set role postgres; update public.vrm_espace_compte set lignes = 20000, octets = ${600 * 1024 * 1024} where owner = '${PROPRIO}'`);
  w = ecrire(PROPRIO, 'p1');
  ok('E6 le propriétaire de l’installation reste libre', w.ok, w.err.slice(0, 200));
  w = run(`set role postgres; insert into public.app_data (owner, id, data) values ('${PAYANT}', 'serveur', '{}'::jsonb)`);
  ok('E7 le serveur (hors navigateur) reste libre', w.ok, w.err.slice(0, 200));
  Q(`set role postgres; insert into public.app_data (owner, id, data) values ('${NEUTRE}', 'email_x', '{}'::jsonb)`);
  ok('E8 le propriétaire neutre n’a pas de compteur (aucun point chaud)', cpt(NEUTRE) === '');
  run(`set role postgres; update public.vrm_espace_compte set lignes = 5, octets = 5000 where owner = '${PAYANT}'`);
  Q(`set role postgres; delete from public.app_data where owner = '${PAYANT}' and id = 'serveur'`);
  ok('E9 une suppression retire sa ligne du compteur', /^4:\d+$/.test(cpt(PAYANT)), cpt(PAYANT));
  pg.arreter();
  return res;
}

const M = lireM('085-espace-par-compte.sql');
if (process.argv.includes('--prouve')) {
  const LIGNES = "(tg_op = 'INSERT' and coalesce(l, 0) >= 20000)", OCTETS = 'coalesce(o, 0) - avant + pg_catalog.pg_column_size(new.data) > 512::bigint * 1024 * 1024';
  let tous = true;
  for (const [nom, de, vers] of [['plafond de lignes retiré', LIGNES, 'false'], ['plafond d’octets retiré', OCTETS, 'false']]) {
    if (!M.includes(de)) { console.log(`✗ motif « ${nom} » introuvable dans la 085`); process.exit(1); }
    const rouges = jouer(M.replace(de, vers)).filter((x) => !x.ok).length;
    console.log(`${rouges ? '✓' : '✗'} mutation « ${nom} » ⇒ ${rouges} rouge(s)`);
    if (!rouges) tous = false;
  }
  process.exit(tous ? 0 : 1);
}
const avant = process.argv.includes('--avant');
const res = jouer(avant ? null : M);
for (const x of res) console.log(`${x.ok ? '✓' : '✗'} ${x.nom}${x.ok || !x.d ? '' : ' — ' + x.d}`);
const rouges = res.filter((x) => !x.ok).length;
console.log(`${res.length - rouges}/${res.length} verts${avant ? ' (074 seule, SANS la 085)' : ''}`);
process.exit(rouges ? 1 : 0);
