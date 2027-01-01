#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
//  AUDIT 088 — le compte propriétaire n'écrit et ne lit qu'en double vérification (aal2)
//  (supabase/migrations/088-proprietaire-double-verification.sql, 29 déc., revue sécurité v18). Postgres JETABLE :
//  le schéma de production (scripts/_pg-jetable.cjs), `vrm_reglages` fermé comme en 006, `auth.jwt()` lu des claims,
//  puis la 088. `--avant` : sans la 088 ⇒ ROUGE. `--prouve` : la condition aal2 retirée ⇒ ROUGE.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const { demarrer, schemaProd, lireMigration } = require('./_pg-jetable.cjs');
const PROPRIO = '22222222-2222-4222-8222-222222222222', VENDEUR = '11111111-1111-4111-8111-111111111111';

function jouer(m088) {
  const pg = demarrer('vrm-088-');
  const { Q, run } = pg;
  schemaProd(Q);
  Q(`create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
     grant execute on function auth.jwt() to anon, authenticated, service_role;
     create table public.vrm_reglages (cle text primary key, valeur text not null);
     alter table public.vrm_reglages enable row level security; alter table public.vrm_reglages force row level security;
     revoke all on public.vrm_reglages from anon, authenticated;
     insert into public.vrm_reglages values ('proprietaire', '${PROPRIO}');
     create table public.vinted_accounts (id bigserial primary key, owner uuid default auth.uid(), vinted_user_id text);
     alter table public.vinted_accounts enable row level security;
     create policy chacun on public.vinted_accounts for all to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
     grant select, insert, update, delete on public.vinted_accounts to authenticated; grant usage on sequence public.vinted_accounts_id_seq to authenticated;
     insert into public.app_data (owner, id, data) values ('${PROPRIO}', 'main', '{}'), ('${VENDEUR}', 'main', '{}');`);
  if (m088) Q(m088);
  const sous = (uid, aal, sql) => run(`begin; set local role authenticated; select set_config('request.jwt.claim.sub', '${uid}', true);
    select set_config('request.jwt.claims', '${JSON.stringify({ sub: uid, aal })}', true); ${sql}; commit;`);
  const res = [], ok = (nom, c, d) => res.push({ nom, ok: !!c, d });
  let w = sous(PROPRIO, 'aal1', `select count(*) from public.app_data`);
  ok('P1 le propriétaire en aal1 (mot de passe seul) ne lit rien', w.ok && w.out.split('\n').pop() === '0', w.err.slice(0, 160) || w.out);
  w = sous(PROPRIO, 'aal1', `insert into public.app_data (owner, id, data) values ('${PROPRIO}', 'x', '{}')`);
  ok('P2 … et n’écrit rien', !w.ok, w.err.slice(0, 160));
  w = sous(PROPRIO, 'aal1', `insert into public.vinted_accounts (vinted_user_id) values ('9')`);
  ok('P3 … ni dans vinted_accounts', !w.ok, w.err.slice(0, 160));
  w = sous(PROPRIO, 'aal2', `insert into public.app_data (owner, id, data) values ('${PROPRIO}', 'y', '{}'); select count(*) from public.app_data`);
  ok('P4 en aal2 (le code de l’application), il lit et écrit', w.ok && w.out.split('\n').pop() === '2', w.err.slice(0, 160) || w.out);
  w = sous(VENDEUR, 'aal1', `insert into public.app_data (owner, id, data) values ('${VENDEUR}', 'z', '{}'); select count(*) from public.app_data`);
  ok('P5 un autre vendeur en aal1 ne change rien', w.ok && w.out.split('\n').pop() === '2', w.err.slice(0, 160) || w.out);
  w = run(`select count(*) from public.app_data where owner = '${PROPRIO}'`);
  ok('P6 le serveur (hors rôle client) lit toujours', w.ok && w.out === '2', w.err.slice(0, 160) || w.out);
  pg.arreter();
  return res;
}
const M = lireMigration('088-proprietaire-double-verification.sql');
if (process.argv.includes('--prouve')) {
  const m = M.split("coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'").join('true');
  const r = jouer(m); const rouges = r.filter((x) => !x.ok).length; for (const x of r) if (!x.ok) console.log('  rouge : ' + x.nom);
  console.log(`${rouges ? '✓' : '✗'} mutation « aal2 retiré » ⇒ ${rouges} rouge(s)`);
  process.exit(rouges ? 0 : 1);
}
const avant = process.argv.includes('--avant');
const res = jouer(avant ? null : M);
for (const x of res) console.log(`${x.ok ? '✓' : '✗'} ${x.nom}${x.ok || !x.d ? '' : ' — ' + x.d}`);
const rouges = res.filter((x) => !x.ok).length;
console.log(`${res.length - rouges}/${res.length} verts${avant ? ' (SANS la 088)' : ''}`);
process.exit(rouges ? 1 : 0);
