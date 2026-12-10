// ════════════════════════════════════════════════════════════════════════════
//  audit-mfa-base-sql — le brouillon 059 (double vérification tenue par la base)
//  exécuté sur un PostgreSQL JETABLE (10 déc. 2026, lot securite-milliers ; faille
//  H3 de docs/passation/2026-12-10-securite-milliers.md). Jamais la production.
//
//  Trois vendeurs inventés : M (facteur TOTP VÉRIFIÉ), N (facteur NON vérifié),
//  S (aucun facteur). On vérifie :
//   · avant le 059 : M lit ses lignes avec un jeton `aal1` (le défaut reproduit) ;
//   · après : M en `aal1` ne lit, n'écrit, ne supprime RIEN ; M en `aal2` : tout ;
//     N et S en `aal1` : rien ne change ; le cloisonnement reste entier ; la clé
//     de service lit tout ; rejouable.
//  Mutation : MIGRATION=<fichier> remplace le brouillon (ex. un fichier vide ⇒ rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const { demarrer, schemaProd, RACINE } = require('./_pg-jetable.cjs');

const FICHIER = process.env.MIGRATION || path.join(RACINE, 'supabase', 'brouillons', '059-double-verification-cote-base.sql');
const M = '11111111-1111-4111-8111-111111111111';
const N = '22222222-2222-4222-8222-222222222222';
const S = '33333333-3333-4333-8333-333333333333';
let ok = 0, ko = 0;
const dit = (c, n) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${n}`); };
const comme = (u, aal) => `set role authenticated; set "request.jwt.claim.sub" = '${u}'; set "request.jwt.claims" = '{"sub":"${u}","aal":"${aal}"}';`;

let pg;
try { pg = demarrer('vrm-mfa-base-'); } catch (e) { console.error(String(e.message || e)); process.exit(1); }
const { Q, run } = pg;
try {
  schemaProd(Q);
  Q(`create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
     grant execute on function auth.jwt() to anon, authenticated, service_role;
     create table auth.mfa_factors (id uuid primary key default gen_random_uuid(), user_id uuid not null, factor_type text, status text);
     revoke all on auth.mfa_factors from anon, authenticated;
     create table public.vinted_accounts (owner uuid not null, vinted_user_id text not null, access_token text, primary key (owner, vinted_user_id));
     alter table public.vinted_accounts enable row level security;
     create policy tout on public.vinted_accounts for all to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
     grant usage on schema public to anon, authenticated, service_role;
     grant select, insert, update, delete on public.vinted_accounts to authenticated, service_role;
     insert into auth.mfa_factors (user_id, factor_type, status) values ('${M}', 'totp', 'verified'), ('${N}', 'totp', 'unverified');`);
  for (const [u, nom] of [[M, 'M'], [N, 'N'], [S, 'S']]) {
    Q(`insert into public.app_data (owner, id, data) values ('${u}', 'main', '{"vendeur":"${nom}"}'), ('${u}', 'vinted_sales', '{"n":3}');
       insert into public.vinted_accounts values ('${u}', '9${nom.charCodeAt(0)}', 'jeton-invente-${nom}');`);
  }

  const avant = Q(comme(M, 'aal1') + `select count(*) from public.app_data`);
  if (avant !== '2') { console.error('Banc mal servi : M ne lit pas ses lignes en aal1 AVANT le 059 (' + avant + ').'); process.exit(1); }
  console.log('ℹ️  avant le 059 : M (double vérification active) lit ses 2 lignes avec un jeton aal1 (défaut reproduit)');

  const sql = fs.readFileSync(FICHIER, 'utf8');
  const r1 = run(sql), r2 = run(sql);
  dit(r1.ok && r2.ok, 'brouillon 059 applicable deux fois' + (r1.ok && r2.ok ? '' : ' — ' + (r1.err || r2.err).slice(0, 200)));

  const m1 = comme(M, 'aal1'), m2 = comme(M, 'aal2');
  dit(Q(m1 + `select count(*) from public.app_data`) === '0', 'M en aal1 : aucune ligne app_data lisible');
  dit(Q(m1 + `select count(*) from public.vinted_accounts`) === '0', 'M en aal1 : aucun compte Vinted (jetons) lisible');
  dit(!run(m1 + `insert into public.app_data (owner, id, data) values ('${M}', 'pirate', '{}')`).ok, 'M en aal1 : insertion refusée');
  dit(Q(m1 + `with x as (update public.app_data set data = '{}' returning 1) select count(*) from x`) === '0', 'M en aal1 : modification sans effet');
  dit(Q(m1 + `with x as (delete from public.app_data returning 1) select count(*) from x`) === '0', 'M en aal1 : suppression sans effet');
  dit(Q(m2 + `select count(*) from public.app_data`) === '2', 'M en aal2 : ses 2 lignes lisibles');
  dit(Q(m2 + `select count(*) from public.vinted_accounts`) === '1', 'M en aal2 : son compte Vinted lisible');
  dit(run(m2 + `update public.app_data set data = '{"ok":true}' where id = 'main';`).ok && Q(m2 + `select data->>'ok' from public.app_data where id = 'main'`) === 'true', 'M en aal2 : il modifie ses lignes');
  dit(Q(comme(N, 'aal1') + `select count(*) from public.app_data`) === '2', 'N (facteur non vérifié) en aal1 : rien ne change');
  dit(Q(comme(S, 'aal1') + `select count(*) from public.app_data`) === '2', 'S (aucun facteur) en aal1 : rien ne change');
  dit(Q(comme(S, 'aal1') + `select count(*) from public.app_data where owner <> '${S}'`) === '0', 'S : toujours aucune ligne d’un autre vendeur');
  dit(Q(m2 + `select count(*) from public.app_data where owner <> '${M}'`) === '0', 'M en aal2 : toujours aucune ligne d’un autre vendeur');
  dit(Q(`set role service_role; select count(*) from public.app_data`) === '6', 'clé de service : lit toutes les lignes');
  dit(!run(`set role authenticated; select count(*) from auth.mfa_factors`).ok, 'un vendeur ne lit pas la table des facteurs (la fonction est SECURITY DEFINER)');
} catch (e) {
  ko++;
  console.log('❌ exception : ' + String(e.message || e).slice(0, 400));
}
console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
process.exit(ko ? 1 : 0);
