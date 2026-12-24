#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
//  AUDIT 073 — les comptes d'achat Kops / V-Tools rangés par l'extension : jamais un compte Vinted relié à un AUTRE compte VRM
//  (supabase/migrations/073-tiers-comptes-relies.sql). Postgres JETABLE (scripts/_pg-jetable.cjs), jamais la production.
//  Les écritures sont jouées COMME LE NAVIGATEUR : `set local role authenticated` + `request.jwt.claim.sub` (RLS 036).
//  Preuves : `--avant` (sans la 073) ⇒ ROUGE ; `--prouve` : chaque mutation de la règle ⇒ ROUGE.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const { demarrer, schemaProd, lireMigration } = require('./_pg-jetable.cjs');

const A = '11111111-1111-4111-8111-111111111111';   // le vendeur qui écrit
const B = '22222222-2222-4222-8222-222222222222';   // un autre compte VRM
const MUTATIONS = [
  ['autre owner ignoré', (s) => s.replace('va.owner <> new.owner', 'false')],
  ['rôle navigateur pris pour current_user', (s) => s.replace("coalesce(current_setting('role', true), '') <> 'authenticated'", "current_user <> 'authenticated'")],
  ['owner de l\'id pas vérifié', (s) => s.replace("if m[1] <> new.owner::text then", 'if false then')],
  ['achats du compte retiré gardés', (s) => s.replace("where not (autres ? coalesce(a.value->>'compte', ''))", 'where true')],
];

function jouer(sqlMigration) {
  const pg = demarrer('vrm-073-');
  const { Q, run } = pg;
  schemaProd(Q);
  Q(`create table public.vinted_accounts (id bigserial primary key, vinted_user_id text, login text, owner uuid);
     alter table public.vinted_accounts enable row level security;
     create policy tout on public.vinted_accounts for all to authenticated using (owner = (select auth.uid()));
     grant select on public.vinted_accounts to authenticated;
     insert into public.vinted_accounts (vinted_user_id, login, owner) values ('900001', 'a_moi', '${A}'), ('900002', 'chez_b', '${B}');`);
  if (sqlMigration) Q(sqlMigration);
  const commeA = (sql) => run(`begin; set local role authenticated; select set_config('request.jwt.claim.sub', '${A}', true); ${sql}; commit;`);
  const id = `harvest_${A}_achats_tiers_t1`;
  const data = {
    type: 'achats_tiers', outil: 't1', v: 1, n: 3, nComptes: 3,
    comptes: { 'id:900001': { pseudo: 'a_moi', id: '900001' }, 'id:900002': { pseudo: 'chez_b', id: '900002' }, 'p:inconnu': { pseudo: 'inconnu', id: '' }, 'id:900003': { pseudo: 'jamais_relie', id: '900003' } },
    achats: { 'tx:111111': { cle: 'tx:111111', tx: '111111', compte: 'a_moi' }, 'tx:222222': { cle: 'tx:222222', tx: '222222', compte: 'chez_b' }, 'tx:333333': { cle: 'tx:333333', tx: '333333', compte: 'jamais_relie' } },
  };
  const lit = (sql) => Q(`set role postgres; ${sql}`);
  const res = [];
  const ok = (nom, cond, detail) => res.push({ nom, ok: !!cond, detail });
  const w1 = commeA(`insert into public.app_data (owner, id, data) values ('${A}', '${id}', '${JSON.stringify(data).replace(/'/g, "''")}'::jsonb)`);
  ok('T1 écriture du navigateur acceptée', w1.ok, w1.err.slice(0, 300));
  const comptes = w1.ok ? JSON.parse(lit(`select data->'comptes' from public.app_data where id = '${id}'`) || '{}') : {};
  const achats = w1.ok ? JSON.parse(lit(`select data->'achats' from public.app_data where id = '${id}'`) || '{}') : {};
  ok('T2 compte relié à un AUTRE compte VRM retiré', !('id:900002' in comptes), Object.keys(comptes).join(','));
  ok('T3 son achat retiré aussi', !('tx:222222' in achats), Object.keys(achats).join(','));
  ok('T4 compte relié au MÊME compte VRM gardé', 'id:900001' in comptes && 'tx:111111' in achats);
  ok('T5 compte inconnu de vinted_accounts gardé (décision du 7 déc.)', 'id:900003' in comptes && 'p:inconnu' in comptes && 'tx:333333' in achats);
  const dit = w1.ok ? lit(`select data->>'retiresAutreVrm' from public.app_data where id = '${id}'`) : '';
  ok('T6 le nombre retiré est écrit (dit)', dit === '1', dit);
  const w2 = commeA(`insert into public.app_data (owner, id, data) values ('${A}', 'harvest_${B}_achats_tiers_t2', '{"comptes":{}}'::jsonb)`);
  ok('T7 ligne qui porte un AUTRE compte VRM refusée', !w2.ok && /vrm_tiers_autre_owner/.test(w2.err), w2.err.slice(0, 200));
  const w3 = run(`set role postgres; insert into public.app_data (owner, id, data) values ('${A}', '${id.replace('t1', 't3')}', '${JSON.stringify(data).replace(/'/g, "''")}'::jsonb)`);
  const c3 = w3.ok ? JSON.parse(lit(`select data->'comptes' from public.app_data where id = '${id.replace('t1', 't3')}'`) || '{}') : {};
  ok('T8 le serveur (hors navigateur) n\'est pas jugé', w3.ok && 'id:900002' in c3);
  const w4 = commeA(`insert into public.app_data (owner, id, data) values ('${A}', 'harvest_900001_listings', '{"x":1}'::jsonb)`);
  ok('T9 une autre ligne n\'est pas touchée', w4.ok, w4.err.slice(0, 200));
  pg.arreter();
  return res;
}

const avant = process.argv.includes('--avant');
const prouve = process.argv.includes('--prouve');
const M = lireMigration('073-tiers-comptes-relies.sql');
if (prouve) {
  let tous = true;
  for (const [nom, f] of MUTATIONS) {
    const m = f(M);
    if (m === M) { console.log(`✗ mutation « ${nom} » ne s'applique pas`); tous = false; continue; }
    const rouges = jouer(m).filter((x) => !x.ok).length;
    console.log(`${rouges ? '✓' : '✗'} mutation « ${nom} » ⇒ ${rouges} rouge(s)`);
    if (!rouges) tous = false;
  }
  process.exit(tous ? 0 : 1);
}
const r = jouer(avant ? null : M);
for (const x of r) console.log(`${x.ok ? '✓' : '✗'} ${x.nom}${x.ok || !x.detail ? '' : ' — ' + x.detail}`);
const rouges = r.filter((x) => !x.ok).length;
console.log(`${r.length - rouges}/${r.length} verts${avant ? ' (SANS la 073)' : ''}`);
process.exit(rouges ? 1 : 0);
