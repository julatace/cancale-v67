// ════════════════════════════════════════════════════════════════════════════
//  MESURE — ce que coûte CHAQUE requête du relevé du 27 déc. 2026 (base saturée à 20:27 UTC), avant et après le lot v18-base.
//      node scripts/mesure-v18-base-sql.cjs [--json]
//  PostgreSQL jetable (scripts/_pg-jetable.cjs), données INVENTÉES à la taille d'un vendeur réel. Jamais la production.
//  Le temps est celui du processeur (tout en mémoire partagée, 3 passages, le meilleur), rôle `authenticated`, RLS active.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const { demarrer, schemaProd, lireMigration } = require('./_pg-jetable.cjs');
const OWNER = '11111111-1111-4111-8111-111111111111', UID = '424242';

// Texte peu compressible (comme de vraies données : photos, identifiants, phrases) : md5 mis bout à bout.
const FN = `create function bruit(g int, n int) returns text language sql immutable as $$ select string_agg(md5(g::text || ':' || i), '') from generate_series(1, greatest(1, n / 32)) i $$;`;
function peupler(Q) {
  Q(FN);
  Q(`
insert into app_data (owner, id, data, updated_at)
select '${OWNER}', 'harvest_' || (424242 + g % 8) || '_conv_' || (900000000 + g), jsonb_build_object('capturedAt', now() - g * interval '9 min', 'type', 'conversation',
  'payload', jsonb_build_object('conversation', jsonb_build_object('id', 900000000 + g, 'opposite_user', jsonb_build_object('id', 7000 + g, 'login', 'acheteur' || g), 'transaction', jsonb_build_object('id', 800000000 + g), 'messages', bruit(g, 4000)))), now() - g * interval '9 min' from generate_series(1, 3000) g;
insert into app_data (owner, id, data, updated_at)
select '${OWNER}', 'harvest_' || (424242 + g % 8) || '_txn_' || (800000000 + g), jsonb_build_object('capturedAt', now() - g * interval '20 min', 'type', 'transaction',
  'payload', jsonb_build_object('transaction', jsonb_build_object('id', 800000000 + g, 'status', case when g % 12 = 0 then 230 else 450 end, 'status_title', 'Commande finalisée', 'user_side', 'seller', 'user_msg_thread_id', 900000000 + g,
  'buyer', jsonb_build_object('id', 7000 + g, 'login', 'acheteur' || g, 'country_code', 'FR'), 'shipment', jsonb_build_object('status', 400, 'status_title', 'Livré', 'status_updated_at', now()), 'reste', bruit(g + 9000, 9000)))), now() - g * interval '20 min' from generate_series(1, 1600) g;
insert into app_data (owner, id, data, updated_at)
select '${OWNER}', 'email_inconnu_' || md5(g::text), jsonb_build_object('receivedAt', to_char(now() - g * interval '3 hours', 'YYYY-MM-DD"T"HH24:MI:SS'), 'subject', case when g % 100 = 0 then null else 'Commande mise à jour ' || g end, 'from', 'no-reply@vinted.fr', 'brut', bruit(g + 20000, 3000)), now() - g * interval '3 hours' from generate_series(1, 2500) g;
insert into app_data (owner, id, data, updated_at)
select '${OWNER}', 'email_track_colissimo_X' || g, jsonb_build_object('receivedAt', to_char(now() - g * interval '8 hours', 'YYYY-MM-DD"T"HH24:MI:SS'), 'suivi', 'X' || g, 'status', 'delivered', 'qrB64', bruit(g + 30000, 9000)), now() - g * interval '8 hours' from generate_series(1, 700) g;
insert into app_data (owner, id, data, updated_at)
select '${OWNER}', 'email_recu_' || g, jsonb_build_object('receivedAt', now(), 'pseudo', 'a' || g), now() from generate_series(1, 200) g;
insert into app_data (owner, id, data, updated_at)
select '${OWNER}', 'photo_empreinte_' || (424242 + g % 8) || '_' || g, jsonb_build_object('at', now() - interval '30 days', 'p', bruit(g + 40000, 6000)), now() - interval '30 days' from generate_series(1, 2500) g;
insert into app_data (owner, id, data, updated_at)
select '${OWNER}', 'photo_marque_' || (424242 + g), jsonb_build_object('capturedAt', now(), 'payload', jsonb_build_object('marques', (select jsonb_object_agg(9000000 + i, md5(i::text)) from generate_series(1, 1500) i), 'sans', (select jsonb_object_agg(9900000 + i, 1766860000000 + i) from generate_series(1, 1500) i), 'lues', bruit(g, 200000))), now() from generate_series(0, 7) g;
insert into app_data (owner, id, data, updated_at)
select '${OWNER}', 'harvest_' || (424242 + g) || '_' || k, jsonb_build_object('capturedAt', now(), 'type', k, 'nItems', 300, 'payload', jsonb_build_object('my_orders',
  (select jsonb_agg(jsonb_build_object('transaction_id', 800000000 + i, 'title', 'Article ' || i, 'status', 'Commande finalisée', 'price', jsonb_build_object('amount', '45.0', 'currency_code', 'EUR'), 'date', now(), 'conversation_id', 900000000 + i, 'photo', jsonb_build_object('url', 'https://images1.vinted.net/t/' || bruit(i, 420)))) from generate_series(1, 300) i))), now()
from generate_series(0, 7) g, unnest(array['orders_sold', 'orders_purchased']) k;
insert into app_data (owner, id, data, updated_at) select '${OWNER}', 'actions_compte_' || (424242 + g) || '_00112233445566' || lpad((g % 3)::text, 2, '0'), jsonb_build_object('uid', '1', 'ts', '[]'::jsonb, 'at', now(), 'ev', bruit(g, 3000)), now() from generate_series(0, 11) g;
insert into app_data (owner, id, data, updated_at) select '${OWNER}', 'vrm_ligne_' || g, jsonb_build_object('at', now() - interval '3 days', 'x', bruit(g, 1500)), now() - interval '3 days' from generate_series(1, 3000) g;`);
  // 15 autres vendeurs, plus petits.
  Q(`insert into app_data (owner, id, data, updated_at) select ('22222222-2222-4222-8222-' || lpad(o::text, 12, '0'))::uuid, 'harvest_' || (500000 + o) || '_txn_' || g, jsonb_build_object('capturedAt', now() - interval '5 days', 'payload', jsonb_build_object('transaction', jsonb_build_object('id', g, 'status', 450, 'r', bruit(g, 3000)))), now() - interval '5 days' from generate_series(1, 15) o, generate_series(1, 800) g;`);
  Q('vacuum analyze app_data;');
}
const O = `owner = '${OWNER}'`;
const NOMBRES = Array.from({ length: 40 }, (_, i) => 800000001 + i * 3);
const tranche = (de, n) => Array.from({ length: n }, (_, i) => `data->'payload'->'my_orders'->${de + i} as o${de + i}`).join(', ');
const SEL_TXN = "id, data->'payload'->'transaction'->>'user_side' as side, data->'payload'->'transaction'->'shipment'->>'status' as ss, data->'payload'->'transaction'->'shipment'->>'status_updated_at' as su, data->>'capturedAt' as cap";
const depuis = "(now() - interval '10 min')";
const iso = `to_char(${depuis}, 'YYYY-MM-DD"T"HH24:MI:SS')`;
const REQUETES = [
  ['ventes, 100 lignes par place (→i)', `select ${tranche(0, 100)} from app_data where id = 'harvest_${UID}_orders_sold' and ${O}`, `select data->'payload'->'my_orders' as o from app_data where id = 'harvest_${UID}_orders_sold' and ${O}`],
  ['… relue sans changement', `select ${tranche(100, 100)} from app_data where id = 'harvest_${UID}_orders_sold' and ${O}`, `select meta->>'capturedAt' as cap from app_data where id = 'harvest_${UID}_orders_sold' and ${O}`],
  ['40 ventes par leur n°', `select ${SEL_TXN} from app_data where (${NOMBRES.map((t) => `id like 'harvest_%_txn_${t}'`).join(' or ')}) and ${O} order by owner, id limit 1000`, `select ${SEL_TXN} from app_data where id like 'harvest_%_txn_%' and meta->>'id' in (${NOMBRES.map((t) => `'${t}'`).join(',')}) and ${O} order by owner, id limit 1000`],
  ['offres : tous les fils d’un compte', `select id, data->>'capturedAt' as cap, data->'payload'->'conversation'->>'id' as cid, data->'payload'->'conversation'->'opposite_user'->>'login' as l, data->'payload'->'conversation'->'messages' as msgs from app_data where id like 'harvest_${UID}_conv_%' and ${O} order by owner, id limit 1000`, `select id, meta->>'capturedAt' as cap, meta->>'rev' as rev from app_data where id like 'harvest\\_${UID}\\_conv\\_%' and ${O} order by owner, id limit 1000`],
  ['conversations d’un compte', `select id, meta->>'capturedAt' as c from app_data where id like 'harvest_${UID}_conv_%' and ${O} order by owner, id limit 1000`, `select id, meta->>'capturedAt' as c from app_data where id like 'harvest\\_${UID}\\_conv\\_%' and ${O} order by owner, id limit 1000`],
  ['e-mails sans sujet', `select id, data->>'subject' as s, data->>'brut' as b from app_data where id like 'email_inconnu_%' and meta->>'subject' is null and (meta->>'receivedAt' >= '2026-01-01' or meta->>'receivedAt' is null) and ${O} order by id limit 200`, `select id, data->>'subject' as s, data->>'brut' as b from app_data where id like 'email_inconnu_%' and meta->>'subject' is null and (meta->>'receivedAt' >= '2026-01-01' or meta->>'receivedAt' is null) and ${O} order by id limit 200`],
  ['reçus par e-mail', `select id, meta->>'pseudo' from app_data where id like 'email_recu_%' and ${O} order by owner, id limit 1000`, `select id, meta->>'pseudo' from app_data where id like 'email_recu_%' and ${O} order by owner, id limit 1000`],
  ['suivis e-mail', `select id, meta from app_data where id like 'email_track_%' and ${O} order by owner, id limit 1000`, `select id, meta from app_data where id like 'email_track_%' and ${O} order by owner, id limit 1000`],
  ['marques des photos', `select id, data->'payload'->'marques' as m from app_data where id like 'photo_marque_%' and ${O} order by owner, id limit 1000`, `select id, data->'payload'->'marques' as m from app_data where id like 'photo\\_marque\\_%' and ${O} order by owner, id limit 1000`],
  ['plafonds d’un compte', `select id, data->'ts' as ts, data->'lec' as lec, data->>'prudence' as pr, data->'jour' as j, data->>'captcha' as cap, data->'so' as so, data->'ta' as ta, data->>'at' as pub from app_data where id like 'actions_compte_${UID}_%' and ${O}`, `select id, data->'ts' as ts, data->'lec' as lec, data->>'prudence' as pr, data->'jour' as j, data->>'captcha' as cap, data->'so' as so, data->'ta' as ta, data->>'at' as pub from app_data where id like 'actions_compte_${UID}_%' and ${O}`],
  ['transactions en cours (statut)', `select meta->>'id' as tx, meta->>'status' as s, data->'payload'->'transaction'->>'user_side' as side, data->'payload'->'transaction'->'buyer'->>'login' as bl from app_data where id like 'harvest_%_txn_%' and meta->>'status' in ('220','230','240','250') and ${O} order by owner, id limit 1000`, null],
  ['veille : lignes écrites depuis 10 min', `select id, updated_at, meta->>'capturedAt' as cap, meta->>'rev' as rev from app_data where ${O} and (updated_at > ${depuis} or meta->>'capturedAt' > ${iso} or meta->>'purgedAt' > ${iso} or meta->>'updatedAt' > ${iso} or meta->>'at' > ${iso} or meta->>'majAt' > ${iso} or meta->>'atMs' > '1766860000000') order by owner, id limit 1000`, `select id, updated_at, meta->>'capturedAt' as cap, meta->>'rev' as rev from app_data where ${O} and updated_at > ${depuis} order by owner, id limit 1000`],
];
function mesurer(P, sql) {
  let ms = Infinity, plan = '';
  for (let i = 0; i < 3; i++) {
    const out = P.Q(`set role authenticated; set request.jwt.claim.sub = '${OWNER}'; explain (analyze, buffers) ${sql};`);
    const t = Number((/Execution Time: ([\d.]+)/.exec(out) || [])[1]), pl = Number((/Planning Time: ([\d.]+)/.exec(out) || [])[1]);
    if (t + pl < ms) { ms = t + pl; plan = out; }
  }
  return { ms: Math.round(ms * 10) / 10, plan };
}
const octets = (P, sql) => Number(P.Q(`select coalesce(sum(length(x::text)), 0) from (${sql}) x`));
module.exports = { peupler, REQUETES, mesurer, octets, OWNER, UID };
if (require.main === module) {
  const P = demarrer('vrm-v18base-', { collation: 'icu' });
  schemaProd(P.Q);
  P.Q("create index app_data_txn_owner on public.app_data (owner) where id like 'harvest_%_txn_%';");
  peupler(P.Q);
  const MIG = process.argv.includes('--migration');
  if (MIG) { for (const s of lireMigration('083-charge-lectures.sql').replace(/^\s*--.*$/gm, '').split(/;\s*\n/).map((x) => x.trim()).filter(Boolean)) P.Q(s + ';'); P.Q('analyze app_data;'); }
  console.log(`| requête | avant (ms) | après (ms) | gain | octets avant → après |\n|---|---|---|---|---|`);
  for (const [nom, av, ap] of REQUETES) {
    const a = mesurer(P, av), b = ap ? mesurer(P, ap) : null;
    if (process.argv.includes('--plans')) console.error(nom, '\n', a.plan.slice(0, 1200), '\n', b ? b.plan.slice(0, 1200) : '');
    console.log(`| ${nom} | ${a.ms} | ${b ? b.ms : '—'} | ${b ? '×' + Math.round(a.ms / Math.max(0.05, b.ms) * 10) / 10 : ''} | ${octets(P, av)} → ${b ? octets(P, ap) : '—'} |`);
  }
  P.arreter();
}
