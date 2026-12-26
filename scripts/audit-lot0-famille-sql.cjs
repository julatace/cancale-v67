#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LOT 0 — la migration 054 (famille d'une ligne, index) EXÉCUTÉE sur PostgreSQL jetable (5 déc. 2026)
//
//    node scripts/audit-lot0-famille-sql.cjs            le dépôt
//    node scripts/audit-lot0-famille-sql.cjs --prouve   rouge sur origin/main, puis chaque mutation rouge
//
//  Base jetable de la forme de la prod (scripts/_pg-jetable.cjs : app_data, vraie meta de la 004, RLS de la 036), des
//  identifiants INVENTÉS de toutes les familles relevées (inventaire du 5 déc. + les balayages de colis de R6) et
//  20 000 lignes de volume (le planificateur doit choisir l'index pour de bon). Il juge :
//   F1 la règle : `vrm_famille(id)` rend la famille attendue pour chaque forme d'identifiant ;
//   F2 l'essai annulé (supabase/essais/054-essai-annule.sql) est celui que fabrique scripts/essai-annule.cjs, il
//      passe jusqu'au bout et ne laisse RIEN (fonction et index absents après) ;
//   F3 la 048 puis la 054 passent, et la 054 rejouée une seconde fois aussi (rejouable sans effet) ;
//   F4 les trois index existent et sont valides ;
//   F5 le planificateur les choisit (EXPLAIN) pour les balayages réels : famille seule, famille + meta->>'id',
//      famille + meta->>'status', et `famille(app_data)` telle que PostgREST l'écrit ;
//   F6 contrôle d'égalité : pour chaque famille balayée par les passages, les MÊMES lignes par l'ancien filtre
//      (`id like …`, échappé) et par la famille ;
//   F7 RLS : un vendeur qui filtre par famille ne voit que SES lignes ;
//   F8 `app_data` identique avant / après (aucune ligne touchée).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const RACINE = process.env.LOT0_RACINE || path.join(__dirname, '..');
const { demarrer, schemaProd } = require(path.join(RACINE, 'scripts', '_pg-jetable.cjs'));
const { fabriquer } = require(path.join(RACINE, 'scripts', 'essai-annule.cjs'));
const M054 = path.join(RACINE, 'supabase', 'migrations', '054-famille-index.sql');
const M048 = path.join(RACINE, 'supabase', 'migrations', '048-capacite-3000.sql');
const ESSAI = path.join(RACINE, 'supabase', 'essais', '054-essai-annule.sql');

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 400) : '')); } };
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';

// Les formes d'identifiants (inventées) et la famille attendue.
const FORMES = [
  ['harvest_3900000010_txn_14000123456', 'harvest_txn'], ['harvest_3900000010_label_14000123456', 'harvest_label'],
  ['harvest_3900000010_suivi_14000123456', 'harvest_suivi'], ['harvest_3900000010_conv_19000555', 'harvest_conv'],
  ['harvest_3900000010_orders_sold', 'harvest_orders_sold'], ['harvest_3900000010_orders_purchased', 'harvest_orders_purchased'],
  ['harvest_3900000010_listings', 'harvest_listings'], ['harvest_3900000010_inbox', 'harvest_inbox'],
  ['harvest_3900000010_releve_2026', 'harvest_releve'], ['harvest_3900000010_retour_14000123456', 'harvest_retour'],
  ['email_bord_14000123456', 'email_bord'], ['email_bordretour_14000123456', 'email_bordretour'],
  ['email_retourdemande_ab12cd', 'email_retourdemande'], ['email_track_colissimo_6A12345678901', 'email_track'],
  ['email_track_mondialrelay_ZX9', 'email_track'], ['email_track_chronopost', 'email_track'],
  ['email_inconnu_9f86d081884c7d659a2feaa0c55ad015', 'email_inconnu'], ['email_sale_1700000000', 'email_sale'],
  ['colis_suivi_6A12345', 'colis_suivi'], ['plantage_1764000000000', 'plantage'], ['main', 'main'],
  ['vrm_email_preuve_' + 'a1'.repeat(20), 'vrm_email_preuve'], ['vrm_email_owners', 'vrm_email_owners'],
  ['vrm_reglages_auto', 'vrm_reglages_auto'], ['coffre_3900000010_5512', 'coffre'], ['cmd_dist_1764000000', 'cmd_dist'],
  ['lbc_listings', 'lbc_listings'], ['vc_ventes', 'vc_ventes'], ['presence_9f86d081884c7d65', 'presence'],
  ['actions_compte_3900000010_2026-12-05', 'actions_compte'], ['ebay_orders_0123456789abcdef', 'ebay_orders'],
  ['ebay_orders', 'ebay_orders'], ['moderation_vinted_3900000010', 'moderation_vinted'], ['transp_mr_6A12', 'transp_mr'],
];
// Les balayages réels (api/ship-reminders.js) : l'ancien filtre (échappé) et la famille qui le remplace.
const BALAYAGES = [
  ['harvest_txn', "id like 'harvest\\_%\\_txn\\_%'"], ['email_track', "id like 'email\\_track\\_%'"],
  ['email_bord', "id like 'email\\_bord\\_%'"], ['harvest_suivi', "id like 'harvest\\_%\\_suivi\\_%'"],
  ['colis_suivi', "id like 'colis\\_suivi\\_%'"], ['email_bordretour', "id like 'email\\_bordretour\\_%'"],
  ['email_retourdemande', "id like 'email\\_retourdemande\\_%'"], ['plantage', "id like 'plantage\\_%'"],
];

function executer() {
  for (const f of [M054, M048, ESSAI]) if (!fs.existsSync(f)) { dit(false, `${path.relative(RACINE, f)} existe`); return; }
  const pg = demarrer('vrm-lot0-', { collation: 'icu' }); const { Q, run } = pg;
  try {
    if (pg.icu) dit(Q(`select datlocprovider::text || ' ' || daticulocale || ' ' || pg_encoding_to_char(encoding) from pg_database where datname = current_database()`) === 'i en-US UTF8', 'base ICU en-US UTF8, la forme de la vraie base');
    schemaProd(Q);
    // Les formes, chez deux vendeurs, + 20 000 lignes de volume (familles mêlées, 50 vendeurs).
    const vals = FORMES.flatMap(([id]) => [`('${A}','${id}','{"capturedAt":"2026-12-05"}')`, `('${B}','${id}','{"capturedAt":"2026-12-05"}')`]);
    Q(`insert into app_data (owner, id, data) values ${vals.join(',')};`);
    Q(`insert into app_data (owner, id, data)
       select ('00000000-0000-4000-8000-' || lpad((g % 50)::text, 12, '0'))::uuid,
              (array['harvest_31757_txn_','harvest_31757_conv_','email_inconnu_','email_track_colissimo_','harvest_31757_label_','cmd_dist_','email_bord_','email_bordereau_'])[1 + g % 8] || g,
              jsonb_build_object('payload', jsonb_build_object('transaction', jsonb_build_object('id', g, 'status', 230 + g % 3)), 'status', (array['available','delivered','info'])[1 + g % 3])
         from generate_series(1, 20000) g;
       analyze app_data;`);
    const empreinte = () => Q(`select md5(string_agg(owner::text || id || coalesce(data::text,'') || coalesce(meta::text,''), '|' order by owner, id)) from app_data`);
    const avant = empreinte();

    // F2 — l'essai annulé : fabriqué depuis la migration, passe, ne laisse rien.
    const fab = fabriquer(M054).contenu;
    dit(fs.readFileSync(ESSAI, 'utf8') === fab, 'F2 l’essai annulé est exactement celui que fabrique scripts/essai-annule.cjs depuis la 054');
    const e = run(fs.readFileSync(ESSAI, 'utf8'));
    dit(e.ok, 'F2 l’essai annulé passe jusqu’au bout (contrôles compris)', e.err);
    dit(Q(`select count(*) from pg_proc where proname in ('vrm_famille','famille')`) === '0' && Q(`select count(*) from pg_class where relname like 'app\\_data\\_famille\\_%'`) === '0',
      'F2 après ROLLBACK : ni fonction ni index (rien gardé)');

    // F3 — 048 puis 054, et 054 rejouée.
    const r48 = run(fs.readFileSync(M048, 'utf8')); dit(r48.ok, 'F3 la 048 passe (rejouable, prérequis du lot 0)', r48.err);
    const r1 = run(fs.readFileSync(M054, 'utf8')); dit(r1.ok, 'F3 la 054 passe (index posés sans transaction, concurrently)', r1.err);
    const r2 = run(fs.readFileSync(M054, 'utf8')); dit(r2.ok, 'F3 la 054 rejouée une seconde fois passe aussi', r2.err);
    if (!r1.ok) return;

    // F1 — la règle.
    const faux = [];
    for (const [id, attendu] of FORMES) { const v = Q(`select public.vrm_famille('${id}')`); if (v !== attendu) faux.push(`${id} → ${v} (attendu ${attendu})`); }
    dit(!faux.length, `F1 la famille de chacune des ${FORMES.length} formes d’identifiant`, faux.join(' · '));
    dit(Q(`select coalesce(public.vrm_famille(null), 'NUL') || '|' || coalesce(public.vrm_famille(''), 'NUL') || '|' || public.vrm_famille('123_abc')`) === 'NUL|NUL|',
      'F1 id nul ou vide ⇒ nul ; id sans mot lisible ⇒ famille vide (jamais une famille inventée)');

    // F4 — index valides.
    const idx = Q(`select string_agg(c.relname || ':' || i.indisvalid, ',' order by c.relname) from pg_index i join pg_class c on c.oid = i.indexrelid where c.relname like 'app\\_data\\_famille\\_%'`);
    dit(idx === 'app_data_famille_meta_id:true,app_data_famille_meta_status:true,app_data_famille_owner:true', 'F4 les trois index existent et sont valides', idx);

    // F5 — le planificateur les choisit (comme la clé de service de `api/`, RLS contournée).
    const plan = (sql) => Q(`set role service_role; explain (costs off) ${sql}; reset role;`);
    const p1 = plan(`select id from app_data a where public.famille(a) = 'harvest_txn'`);
    dit(/app_data_famille_(owner|meta_id|meta_status)/.test(p1), 'F5 `famille(app_data) = …` (la forme de PostgREST) passe par un index famille', p1);
    const p2 = plan(`select id from app_data a where public.famille(a) = 'harvest_txn' and meta->>'id' in ('17','23')`);
    dit(/app_data_famille_meta_id/.test(p2), 'F5 famille + meta->>id (transactions par leur n°) : index meta_id', p2);
    const p3 = plan(`select id from app_data a where public.famille(a) = 'email_track' and meta->>'status' in ('available','delivered')`);
    dit(/app_data_famille_meta_status/.test(p3), 'F5 famille + meta->>status (suivis à tel état) : index meta_status', p3);
    const p4 = plan(`select id from app_data where public.vrm_famille(id) = 'cmd_dist' and owner = '${A}'`);
    dit(/app_data_famille_owner|app_data_pkey|app_data_owner/.test(p4) && !/Seq Scan/.test(p4), 'F5 famille + owner : pas de lecture de toute la table', p4);
    // Demande de R6 (#1753, lot 7) : ses balayages ajoutent `famille=like.<préfixe>*` à l'`id=like.` d'origine. Base en
    // collation ICU (pas C, comme la prod) : sans `text_pattern_ops` sur l'expression, ce LIKE ne prend plus l'index.
    dit(Q(`select datlocprovider from pg_database where datname = current_database()`) === 'i', 'F5 la base du banc ne trie pas en C (ICU), comme la prod : le LIKE y est jugé pour de vrai');
    const p5 = plan(`select id from app_data where public.vrm_famille(id) like 'email\\_bord%' and id like 'email_bord_%'`);
    dit(/Index Cond: \(\(vrm_famille\(id\) ~>=~ 'email_bord'::text\) AND \(vrm_famille\(id\) ~<~ 'email_bore'::text\)\)/.test(p5) && /app_data_famille_owner/.test(p5),
      'F5 R6 : `vrm_famille(id) LIKE \'email\\_bord%\' AND id LIKE \'email_bord_%\'` borné par app_data_famille_owner sur « email_bord »', p5);
    const p6 = plan(`select id from app_data a where public.famille(a) like 'email_bord%' and id like 'email_bord_%'`);
    dit(/app_data_famille_owner/.test(p6) && !/Seq Scan/.test(p6), 'F5 R6 : la forme de PostgREST (`famille=like.email_bord*`, `_` non échappé) prend aussi l’index (bornée sur « email » seulement)', p6);

    // F6 — égalité ancien filtre / famille, pour chaque balayage.
    const ecarts = [];
    for (const [fam, ancien] of BALAYAGES) {
      const d = Q(`select (select count(*) from (select owner, id from app_data where ${ancien} except select owner, id from app_data a where public.famille(a) = '${fam}') x)
                    || '/' || (select count(*) from (select owner, id from app_data a where public.famille(a) = '${fam}' except select owner, id from app_data where ${ancien}) y)
                    || '/' || (select count(*) from app_data a where public.famille(a) = '${fam}')`);
      const [x, y, n] = d.split('/').map(Number);
      if (x || y || !n) ecarts.push(`${fam} : ${x} seulement ancien, ${y} seulement famille, ${n} lignes`);
    }
    dit(!ecarts.length, `F6 mêmes lignes par l’ancien filtre et par la famille (${BALAYAGES.length} balayages)`, ecarts.join(' · '));

    // F7 — RLS.
    const vus = Q(`select set_config('request.jwt.claim.sub', '${A}', false); set role authenticated;
                   select string_agg(distinct owner::text, ',') from app_data a where public.famille(a) = 'harvest_txn'; reset role;`).split('\n').pop();
    dit(vus === A, 'F7 un vendeur qui filtre par famille ne voit que SES lignes (RLS)', vus);

    // F8 — rien touché.
    dit(empreinte() === avant, 'F8 app_data identique avant / après (aucune ligne, aucune meta touchée)');
  } finally { pg.arreter(); }
}

(async () => {
  console.log('Lot 0 — 054 famille et index, PostgreSQL jetable');
  try { executer(); } catch (e) { dit(false, 'a levé', e.stack || e.message); }
  console.log(`\n${ok} ✅  ${ko} ❌`);
  if (process.argv.includes('--prouve')) prouver();
  process.exit(ko ? 1 : 0);
})();

function prouver() {
  const lancer = (racine) => { try { cp.execFileSync(process.execPath, [path.join(racine, 'scripts', 'audit-lot0-famille-sql.cjs')], { env: Object.assign({}, process.env, { LOT0_RACINE: racine }), stdio: 'pipe' }); return 0; } catch (e) { return e.status || 1; } };
  const copie = () => { const t = fs.mkdtempSync(path.join(os.tmpdir(), 'lot0-m-')); for (const d of ['scripts', 'supabase']) cp.execSync(`cp -r "${path.join(RACINE, d)}" "${t}/${d}"`); return t; };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lot0-avant-'));
  cp.execSync(`git -C "${RACINE}" archive origin/main | tar -x -C "${tmp}"`);
  for (const f of ['scripts/audit-lot0-famille-sql.cjs', 'scripts/_pg-jetable.cjs', 'scripts/essai-annule.cjs']) fs.copyFileSync(path.join(RACINE, f), path.join(tmp, f));
  const avant = lancer(tmp);
  console.log(avant ? '🔴 sur origin/main : rouge (attendu : la 054 n’existe pas)' : '⚠️ sur origin/main : VERT — l’audit ne prouve rien');
  let rate = avant ? 0 : 1;
  const MUT = [
    ['le n° de compte compté dans la famille', 'supabase/migrations/054-famille-index.sql', "if t[1] = 'harvest' and coalesce(t[2], '') ~ '^[0-9]+$' then r := array['harvest']; i := 3; end if;", ''],
    ['email_track par transporteur', 'supabase/migrations/054-famille-index.sql', "if r[1] = 'email' and r[2] = 'track' then return 'email_track'; end if;", ''],
    ['index sur une autre expression', 'supabase/migrations/054-famille-index.sql', 'on public.app_data (public.vrm_famille(id), (meta->>\'id\'));', 'on public.app_data (lower(id), (meta->>\'id\'));'],
    ['migration pas rejouable', 'supabase/migrations/054-famille-index.sql', 'create index concurrently if not exists app_data_famille_owner', 'create index concurrently app_data_famille_owner'],
    ['index famille sans text_pattern_ops (LIKE de R6)', 'supabase/migrations/054-famille-index.sql', 'public.vrm_famille(id) text_pattern_ops', 'public.vrm_famille(id)'],
    ['essai modifié à la main', 'supabase/essais/054-essai-annule.sql', 'rollback;', 'commit;'],
  ];
  for (const [nom, fic, de, vers] of MUT) {
    const t = copie(); const f = path.join(t, fic); const s = fs.readFileSync(f, 'utf8');
    if (!s.includes(de)) { console.log(`⚠️ mutation « ${nom} » : motif introuvable`); rate++; continue; }
    fs.writeFileSync(f, s.split(de).join(vers));
    // L'essai annulé est refabriqué depuis la migration mutée : la mutation doit rougir pour SA raison, pas parce que
    // l'essai ne correspond plus (sauf la mutation qui vise l'essai lui-même).
    if (/migrations/.test(fic)) cp.execFileSync(process.execPath, [path.join(t, 'scripts', 'essai-annule.cjs'), f]);
    const r = lancer(t);
    if (r && process.env.LOT0_DETAIL) { try { cp.execFileSync(process.execPath, [path.join(t, 'scripts', 'audit-lot0-famille-sql.cjs')], { env: Object.assign({}, process.env, { LOT0_RACINE: t }), encoding: 'utf8' }); } catch (e) { console.log(String(e.stdout).split('\n').filter(l => l.includes('❌')).join('\n')); } }
    console.log(r ? `🔴 mutation « ${nom} » : rouge (attendu)` : `⚠️ mutation « ${nom} » : VERTE`);
    if (!r) rate++;
    fs.rmSync(t, { recursive: true, force: true });
  }
  if (rate) process.exit(1);
}
