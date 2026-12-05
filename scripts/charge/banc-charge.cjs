#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC DE CHARGE DE LA BASE — app_data d'aujourd'hui CONTRE le modèle cible (5 déc. 2026, chantier « échelle »)
//
//    node scripts/charge/banc-charge.cjs                       1 000 vendeurs (défaut)
//    VENDEURS=5000 node scripts/charge/banc-charge.cjs         5 000 vendeurs
//    VENDEURS=50 ECHANTILLONS=40 node scripts/charge/banc-charge.cjs     essai rapide
//    JSON=<fichier>                                            résultats en JSON en plus du tableau
//
//  PostgreSQL JETABLE dans le conteneur (initdb dans un dossier temporaire, effacé à la fin). JAMAIS la prod :
//  aucune adresse réseau, aucune clé ; tout est INVENTÉ (le dépôt est public).
//
//  1. `app_data` rebâtie comme en prod : (owner uuid, id text, data jsonb, meta jsonb, updated_at), clé (owner, id),
//     index owner, (owner, id text_pattern_ops), id text_pattern_ops ; la VRAIE fonction `vrm_meta` de la 004 (lue
//     dans supabase/migrations/004-meta-et-rls-rapide.sql) et son déclencheur ; RLS par UNE politique
//     `owner = (select auth.uid())` (036) ; `auth.uid()` comme Supabase (réglage `request.jwt.claim.sub`).
//  2. Des vendeurs INVENTÉS à queue lourde (70 % petits, 25 % moyens, 5 % gros) aux formes réelles :
//     `main`, `harvest_{uid}_listings`, `harvest_{uid}_orders_sold`, `harvest_{uid}_txn_{tx}`,
//     `harvest_{uid}_conv_{c}`, `email_inconnu_*` / `email_sale_*`, `harvest_{uid}_label_{tx}` (PDF en base64).
//  3. Les requêtes RÉELLES de l'app (projections comprises), exécutées sous le rôle `authenticated`, RLS active,
//     pour des vendeurs tirés au hasard (pondérés : les gros sont ceux qui ouvrent l'app le plus) : temps p50/p95/max
//     et OCTETS rendus (la sérialisation texte de la réponse, ce que PostgREST envoie avant compression).
//  4. Le MODÈLE CIBLE bâti à côté (tables `ventes`, `annonces`, `transactions`, `conversations`, `emails`, `colis`
//     sans PDF — le PDF part dans le stockage de fichiers), mêmes RLS, index des requêtes réelles ; mêmes mesures.
//  5. Le coût de la RLS : `owner = auth.uid()` nu contre `owner = (select auth.uid())`.
//  7. Le coût d'un déclencheur `updated_at = now()` sur une grosse et une petite écriture (lot 0-M).
//  6. Le DÉBIT en parallèle (pgbench, 16 clients, 30 s) : ouvertures de l'app par seconde et latence p95, avant / après.
//  Rien n'est comparé à une valeur fixe : le banc RAPPORTE (§6). Il échoue seulement s'il ne peut pas mesurer, ou si
//  le modèle cible ne rend pas EXACTEMENT les mêmes identités que app_data (contrôle d'égalité, la base du plan).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync, execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..', '..');
const VENDEURS = Math.max(10, Number(process.env.VENDEURS || 1000));
const ECH = Math.max(10, Number(process.env.ECHANTILLONS || 300));
const PORT = String(26000 + Math.floor(Math.random() * 3000));

const candidats = [process.env.PG_BIN];
try { for (const v of fs.readdirSync('/usr/lib/postgresql').sort().reverse()) candidats.push(`/usr/lib/postgresql/${v}/bin`); } catch (_) {}
const BIN = candidats.find((d) => d && ['initdb', 'pg_ctl', 'postgres', 'psql'].every((n) => fs.existsSync(path.join(d, n))));
if (!BIN) { console.error('PostgreSQL absent : banc NON exécuté.'); process.exit(2); }
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-charge-'));
let identite = null;
if (process.getuid && process.getuid() === 0) {
  identite = { uid: Number(execFileSync('id', ['-u', 'postgres'])), gid: Number(execFileSync('id', ['-g', 'postgres'])) };
  fs.chownSync(DIR, identite.uid, identite.gid);
}
const serveur = (cmd, args) => spawnSync(path.join(BIN, cmd), args, { encoding: 'utf8', ...(identite || {}) });
let demarre = false;
const nettoyer = () => { if (demarre) { serveur('pg_ctl', ['-D', DIR + '/data', '-m', 'immediate', 'stop']); demarre = false; } fs.rmSync(DIR, { recursive: true, force: true }); };
process.on('exit', nettoyer); process.on('SIGINT', () => process.exit(130));
const run = (sql) => {
  const r = spawnSync(path.join(BIN, 'psql'), ['-h', DIR, '-p', PORT, '-U', 'postgres', '-d', 'postgres', '-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1'], { input: sql, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error((r.stderr || '').slice(0, 2000));
  return (r.stdout || '').trim();
};
const t0 = Date.now(); const dit = (m) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)} s] ${m}`);

// La VRAIE fonction vrm_meta de la 004 (et son déclencheur), lue dans le dépôt : le banc mesure ce que la prod fait.
function blocMeta() {
  const s = fs.readFileSync(path.join(RACINE, 'supabase', 'migrations', '004-meta-et-rls-rapide.sql'), 'utf8');
  const a = s.indexOf('create or replace function public.vrm_meta(');
  const b = s.indexOf('for each row execute function public.vrm_meta_trigger();');
  if (a < 0 || b < 0) throw new Error('004 : bloc vrm_meta introuvable — le banc ne mesurerait pas la prod');
  return s.slice(a, b) + 'for each row execute function public.vrm_meta_trigger();';
}

// ── 1. La base, comme en prod ───────────────────────────────────────────────
function base() {
  let r = serveur('initdb', ['-D', DIR + '/data', '-U', 'postgres', '--auth=trust', '-E', 'UTF8', '--locale=C', '--no-sync']);
  if (r.status !== 0) throw new Error(r.stderr);
  // Petite machine (proche d'une instance Supabase « Small ») : 256 Mo de tampons, 4 Mo par tri.
  r = serveur('pg_ctl', ['-D', DIR + '/data', '-o', `-p ${PORT} -k ${DIR} -c listen_addresses='' -c fsync=off -c synchronous_commit=off -c full_page_writes=off -c shared_buffers=256MB -c work_mem=4MB -c effective_cache_size=1GB -c max_wal_size=8GB -c jit=off`, '-l', DIR + '/journal', '-w', 'start']);
  if (r.status !== 0) throw new Error(r.stderr); demarre = true;
  run(`
create role anon nologin; create role authenticated nologin;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
create table public.app_data (owner uuid not null, id text not null, data jsonb, updated_at timestamptz default now(), primary key (owner, id));
create index app_data_owner on public.app_data (owner);
create index app_data_owner_id_prefixe on public.app_data (owner, id text_pattern_ops);
create index app_data_id_prefixe on public.app_data (id text_pattern_ops);
${blocMeta()}
alter table public.app_data enable row level security;
create policy tout on public.app_data for all to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
grant select, insert, update, delete on public.app_data to authenticated;
create table public.vendeurs (owner uuid primary key, uid bigint, taille text, poids int);
`);
}

// ── 2. Les vendeurs inventés ────────────────────────────────────────────────
// f = facteur de taille : petit 0,05 · moyen 0,25 · gros 1. Un « gros » ≈ la forme du vendeur le plus actif mesuré en prod
// (5 déc. : ~15 800 lignes, la masse en e-mails, transactions, conversations, bordereaux) : 2 000 ventes, 700 annonces,
// 1 400 transactions, 1 400 conversations, 8 000 e-mails, 160 bordereaux PDF de 20 Ko ≈ 11 000 lignes, ~25 Mo.
function generer() {
  run(`
create function public.txt(n int, graine text) returns text language sql immutable as $$
  select substr(string_agg(md5(graine || g::text), ' '), 1, greatest(n, 0)) from generate_series(1, greatest(1, n / 33 + 1)) g $$;
create function public.gen_vendeur(o uuid, u bigint, f numeric) returns void language plpgsql as $$
declare n_v int := greatest(5, round(2000 * f)); n_a int := greatest(5, round(700 * f)); n_t int := greatest(3, round(1400 * f));
        n_c int := greatest(3, round(1400 * f)); n_e int := greatest(5, round(8000 * f)); n_l int := greatest(1, round(160 * f));
begin
  insert into app_data (owner, id, data) values
  (o, 'main', jsonb_build_object('vinted_annonce_numeros', (select jsonb_object_agg((u * 100000 + g)::text, jsonb_build_object('numero', g::text, 'accountId', u::text, 'min', 30 + g % 50)) from generate_series(1, n_a) g),
     'vinted_buyprice_by_num', (select jsonb_object_agg(g::text, 20 + g % 80) from generate_series(1, n_a) g), 'vrm_compta', jsonb_build_object('regime', 'micro', 'notes', txt(2000, o::text)))),
  (o, 'harvest_' || u || '_listings', jsonb_build_object('capturedAt', now() - interval '20 min', 'complet', true, 'nItems', n_a, 'payload', jsonb_build_object('items',
     (select jsonb_agg(jsonb_build_object('id', u * 100000 + g, 'title', 'Paire ' || g, 'price', jsonb_build_object('amount', (40 + g % 90)::text), 'status', 'on_sale',
        'favourite_count', g % 17, 'view_count', g % 300, 'photos', jsonb_build_array(jsonb_build_object('url', 'https://images1.vinted.net/t/' || md5(o::text || g) || '.webp')),
        'description', txt(500, o::text || 'a' || g))) from generate_series(1, n_a) g)))),
  (o, 'harvest_' || u || '_orders_sold', jsonb_build_object('capturedAt', now() - interval '10 min', 'complet', true, 'nItems', n_v, 'payload', jsonb_build_object('my_orders',
     (select jsonb_agg(jsonb_build_object('transaction_id', u * 1000000 + g, 'conversation_id', u * 1000000 + 500000 + g, 'item_id', u * 100000 + g % n_a,
        'title', 'Paire ' || g, 'price', jsonb_build_object('amount', (40 + g % 90)::text), 'date', (now() - (g || ' hours')::interval)::text,
        'status', case when g % 10 = 0 then 'Commande annulée' when g < 15 then 'Envoie le colis' else 'La commande est finalisée.' end,
        'transaction_user_status', case when g < 15 then 'needs_action' else 'completed' end, 'photo', jsonb_build_object('url', 'https://images1.vinted.net/t/' || md5(o::text || g) || '.webp'),
        'filler', txt(420, o::text || 'v' || g))) from generate_series(1, n_v) g))));
  insert into app_data (owner, id, data) select o, 'harvest_' || u || '_txn_' || (u * 1000000 + g), jsonb_build_object('capturedAt', now(), 'payload', jsonb_build_object('transaction', jsonb_build_object(
      'id', u * 1000000 + g, 'item_id', u * 100000 + g % n_a, 'status', case when g < 15 then 230 else 450 end, 'status_title', case when g < 15 then 'Envoie le colis' else 'Commande finalisée' end,
      'status_updated_at', (now() - (g || ' hours')::interval)::text, 'shipment', jsonb_build_object('status_title', 'Livré', 'tracking_code', 'TR' || u || g), 'detail', txt(3500, o::text || 't' || g))))
    from generate_series(1, n_t) g;
  insert into app_data (owner, id, data) select o, 'harvest_' || u || '_conv_' || (u * 1000000 + 500000 + g), jsonb_build_object('capturedAt', now() - (g || ' minutes')::interval, 'payload', jsonb_build_object('conversation', jsonb_build_object(
      'id', u * 1000000 + 500000 + g, 'updated_at', (now() - (g || ' minutes')::interval)::text, 'opposite_user', jsonb_build_object('id', 900000 + g, 'login', 'acheteur_' || g, 'feedback_reputation', 0.9),
      'messages', jsonb_build_array(jsonb_build_object('body', txt(800, o::text || 'm1' || g)), jsonb_build_object('body', txt(800, o::text || 'm2' || g)), jsonb_build_object('body', txt(600, o::text || 'm3' || g))))))
    from generate_series(1, n_c) g;
  insert into app_data (owner, id, data) select o, case when g % 3 = 0 then 'email_inconnu_' else 'email_sale_' end || md5(o::text || 'e' || g),
      jsonb_build_object('receivedAt', (now() - (g * 3 || ' hours')::interval)::text, 'subject', case when g % 7 = 0 then 'Action requise : un problème signalé' else 'Tu as vendu un article' end,
        'type', 'vente', 'account', u::text, 'brut', txt(1000, o::text || 'b' || g)) from generate_series(1, n_e) g;
  insert into app_data (owner, id, data) select o, 'harvest_' || u || '_label_' || (u * 1000000 + g), jsonb_build_object('uid', u::text, 'tx', (u * 1000000 + g)::text, 'pdfB64', txt(20000, o::text || 'p' || g))
    from generate_series(1, n_l) g;
end $$;`);
  // Les vendeurs, par paquets (un paquet = une transaction : la base reste petite en mémoire).
  run(`insert into vendeurs select gen_random_uuid(), 3000000000 + g, t, case t when 'gros' then 10 when 'moyen' then 3 else 1 end
       from (select g, case when g % 20 = 0 then 'gros' when g % 4 = 0 then 'moyen' else 'petit' end t from generate_series(1, ${VENDEURS}) g) s;`);
  const PAQ = 50;
  for (let i = 0; i < VENDEURS; i += PAQ) {
    run(`select gen_vendeur(owner, uid, case taille when 'gros' then 1 when 'moyen' then 0.25 else 0.05 end) from vendeurs where uid > 3000000000 + ${i} and uid <= 3000000000 + ${i + PAQ};`);   // jamais OFFSET : il évaluerait aussi les lignes sautées
    if ((i / PAQ) % 10 === 0) dit(`vendeurs ${Math.min(i + PAQ, VENDEURS)} / ${VENDEURS}`);
  }
  run('vacuum analyze app_data; vacuum analyze vendeurs;');
}

// ── 4. Le modèle cible, bâti depuis app_data (comme la recopie de la 038) ───
function cible() {
  run(`
create table public.ventes (owner uuid not null, plateforme text not null default 'vinted', compte text not null, transaction_id bigint not null,
  conversation_id bigint, item_id bigint, titre text, prix_cents int, vendu_le timestamptz, etat text, a_expedier boolean, photo text,
  primary key (owner, plateforme, compte, transaction_id));
create index ventes_owner_date on public.ventes (owner, vendu_le desc);
create index ventes_owner_item on public.ventes (owner, item_id);
create index ventes_a_expedier on public.ventes (owner) where a_expedier;
create table public.annonces (owner uuid not null, plateforme text not null default 'vinted', compte text not null, annonce_id bigint not null,
  titre text, prix_cents int, statut text, favoris int, vues int, photo text, description text, lu_le timestamptz,
  primary key (owner, plateforme, compte, annonce_id));
create table public.transactions (owner uuid not null, compte text not null, transaction_id bigint not null, item_id bigint, statut int,
  statut_titre text, statut_maj timestamptz, envoi_titre text, suivi text, detail jsonb, primary key (owner, compte, transaction_id));
create index transactions_owner_statut on public.transactions (owner, statut);
create table public.conversations (owner uuid not null, compte text not null, conversation_id bigint not null, acheteur_id bigint, acheteur text,
  maj timestamptz, apercu text, messages jsonb, primary key (owner, compte, conversation_id));
create index conversations_owner_maj on public.conversations (owner, maj desc);
create table public.emails (owner uuid not null, source text not null, sorte text, recu_le timestamptz, sujet text, compte text, brut text,
  primary key (owner, source));
create index emails_owner_recu on public.emails (owner, recu_le desc);
create index emails_owner_sorte_recu on public.emails (owner, sorte, recu_le desc);
create table public.colis (owner uuid not null, source text not null, transaction_id bigint, pdf_chemin text, pdf_octets int,
  primary key (owner, source));
create index colis_owner_tx on public.colis (owner, transaction_id);
do $$ declare t text; begin foreach t in array array['ventes','annonces','transactions','conversations','emails','colis'] loop
  execute format('alter table public.%I enable row level security', t);
  execute format('create policy lecture on public.%I for select to authenticated using (owner = (select auth.uid()))', t);
  execute format('grant select on public.%I to authenticated', t);
end loop; end $$;

insert into ventes select a.owner, 'vinted', split_part(a.id, '_', 2), (o->>'transaction_id')::bigint, (o->>'conversation_id')::bigint, (o->>'item_id')::bigint,
  o->>'title', round((o->'price'->>'amount')::numeric * 100)::int, (o->>'date')::timestamptz, o->>'status', o->>'transaction_user_status' = 'needs_action', o->'photo'->>'url'
  from app_data a, jsonb_array_elements(a.data->'payload'->'my_orders') o where a.id like 'harvest\\_%\\_orders\\_sold';
insert into annonces select a.owner, 'vinted', split_part(a.id, '_', 2), (i->>'id')::bigint, i->>'title', round((i->'price'->>'amount')::numeric * 100)::int, i->>'status',
  (i->>'favourite_count')::int, (i->>'view_count')::int, i->'photos'->0->>'url', i->>'description', (a.data->>'capturedAt')::timestamptz
  from app_data a, jsonb_array_elements(a.data->'payload'->'items') i where a.id like 'harvest\\_%\\_listings';
insert into transactions select owner, split_part(id, '_', 2), (meta->>'id')::bigint, (meta->>'item_id')::bigint, (meta->>'status')::int, meta->>'status_title',
  (meta->>'status_updated_at')::timestamptz, meta->>'ship_status_title', data->'payload'->'transaction'->'shipment'->>'tracking_code', data->'payload'->'transaction'
  from app_data where id like 'harvest\\_%\\_txn\\_%';
insert into conversations select owner, split_part(id, '_', 2), (data->'payload'->'conversation'->>'id')::bigint, (data->'payload'->'conversation'->'opposite_user'->>'id')::bigint,
  data->'payload'->'conversation'->'opposite_user'->>'login', (data->'payload'->'conversation'->>'updated_at')::timestamptz,
  left(data->'payload'->'conversation'->'messages'->-1->>'body', 140), data->'payload'->'conversation'->'messages'
  from app_data where id like 'harvest\\_%\\_conv\\_%';
insert into emails select owner, id, split_part(id, '_', 2), (data->>'receivedAt')::timestamptz, data->>'subject', data->>'account', data->>'brut'
  from app_data where id like 'email\\_%';
insert into colis select owner, id, (meta->>'tx')::bigint, 'bordereaux/' || owner || '/' || (meta->>'tx') || '.pdf', octet_length(data->>'pdfB64') * 3 / 4
  from app_data where id like 'harvest\\_%\\_label\\_%';
vacuum analyze ventes; vacuum analyze annonces; vacuum analyze transactions; vacuum analyze conversations; vacuum analyze emails; vacuum analyze colis;`);
}

// ── Contrôle d'égalité ancien / nouveau (la règle du plan : la bascule n'a lieu que si les identités sont les mêmes) ──
function egalite() {
  const q = (s) => run(s);
  const r = {
    ventes: q(`select (select count(*) from app_data a, jsonb_array_elements(a.data->'payload'->'my_orders') o where a.id like 'harvest\\_%\\_orders\\_sold') = (select count(*) from ventes)
      and not exists (select a.owner, (o->>'transaction_id')::bigint from app_data a, jsonb_array_elements(a.data->'payload'->'my_orders') o where a.id like 'harvest\\_%\\_orders\\_sold'
                      except select owner, transaction_id from ventes)`),
    annonces: q(`select not exists (select a.owner, (i->>'id')::bigint from app_data a, jsonb_array_elements(a.data->'payload'->'items') i where a.id like 'harvest\\_%\\_listings' except select owner, annonce_id from annonces)
      and (select count(*) from annonces) = (select count(*) from app_data a, jsonb_array_elements(a.data->'payload'->'items') i where a.id like 'harvest\\_%\\_listings')`),
    transactions: q(`select (select count(*) from app_data where id like 'harvest\\_%\\_txn\\_%') = (select count(*) from transactions)`),
    sommes: q(`select (select sum(round((o->'price'->>'amount')::numeric * 100)) from app_data a, jsonb_array_elements(a.data->'payload'->'my_orders') o where a.id like 'harvest\\_%\\_orders\\_sold') = (select sum(prix_cents) from ventes)`),
  };
  return r;
}

// ── 3. Les mesures : chaque requête sous le rôle authenticated, RLS active, pour ECH vendeurs tirés au hasard ──
// %U = uid Vinted du vendeur ; %M = un mois ; %T = un n° de transaction de ce vendeur.
const REQUETES = {
  avant: [
    ['ouverture · main projetée', `select vinted_annonce_numeros:data->'vinted_annonce_numeros', vinted_buyprice_by_num:data->'vinted_buyprice_by_num' from app_data where id = 'main'`],
    ['Ventes · la liste entière', `select id, orders:data->'payload'->'my_orders', cap:data->>'capturedAt' from app_data where id like 'harvest\\_%\\_orders\\_sold'`],
    ['Ventes · une vente par son n°', `select o from app_data a, jsonb_array_elements(a.data->'payload'->'my_orders') o where a.id = 'harvest_%U_orders_sold' and (o->>'transaction_id')::bigint = %T`],
    ['Ventes · combien ce mois', `select count(*) from app_data a, jsonb_array_elements(a.data->'payload'->'my_orders') o where a.id like 'harvest\\_%\\_orders\\_sold' and (o->>'date')::timestamptz >= date_trunc('month', now())`],
    ['Annonces · la liste entière', `select id, items:data->'payload'->'items', cap:data->>'capturedAt' from app_data where id like 'harvest\\_%\\_listings'`],
    ['À expédier · transactions (meta)', `select id, st:meta->>'status', t:meta->>'status_title' from app_data where id like 'harvest\\_%\\_txn\\_%' and meta->>'status' = '230'`],
    ['Messages · 40 conversations', `select id, cap:data->>'capturedAt', c:data->'payload'->'conversation'->'opposite_user', m:data->'payload'->'conversation'->'messages'->-1 from app_data where id like 'harvest\\_%\\_conv\\_%' order by data->>'capturedAt' desc limit 40`],
    ['Litiges · e-mails 90 j (meta)', `select id, r:meta->>'receivedAt', s:meta->>'subject' from app_data where (id like 'email\\_inconnu\\_%' or id like 'email\\_sale\\_%') and meta->>'receivedAt' >= (now() - interval '90 days')::text and meta->>'subject' ~ 'probl'`],
    ['Colis · bordereaux prêts (meta)', `select id, tx:meta->>'tx', pdf:meta->>'_pdf' from app_data where id like 'harvest\\_%\\_label\\_%'`],
  ],
  apres: [
    ['ouverture · main projetée', `select vinted_annonce_numeros:data->'vinted_annonce_numeros', vinted_buyprice_by_num:data->'vinted_buyprice_by_num' from app_data where id = 'main'`],
    ['Ventes · la liste entière', `select transaction_id, item_id, titre, prix_cents, vendu_le, etat, photo from ventes order by vendu_le desc limit 50`],
    ['Ventes · une vente par son n°', `select * from ventes where plateforme = 'vinted' and compte = '%U' and transaction_id = %T`],
    ['Ventes · combien ce mois', `select count(*) from ventes where vendu_le >= date_trunc('month', now())`],
    ['Annonces · la liste entière', `select annonce_id, titre, prix_cents, statut, favoris, vues, photo from annonces order by annonce_id desc limit 60`],
    ['À expédier · transactions (meta)', `select transaction_id, statut, statut_titre from transactions where statut = 230`],
    ['Messages · 40 conversations', `select conversation_id, acheteur_id, acheteur, maj, apercu from conversations order by maj desc limit 40`],
    ['Litiges · e-mails 90 j (meta)', `select source, recu_le, sujet from emails where sorte in ('inconnu','sale') and recu_le >= now() - interval '90 days' and sujet ~ 'probl'`],
    ['Colis · bordereaux prêts (meta)', `select source, transaction_id, pdf_chemin from colis`],
  ],
};
// La sorte d'écriture la plus courante de l'extension : UNE vente de plus dans la liste.
const ECRITURES = {
  avant: ['Écrire · une vente de plus', `update app_data set data = jsonb_set(data, '{payload,my_orders}', (data->'payload'->'my_orders') || jsonb_build_array(jsonb_build_object('transaction_id', %T + 9000000, 'title', 'Nouvelle', 'price', jsonb_build_object('amount', '55.0'), 'date', now()::text))) where id = 'harvest_%U_orders_sold'`],
  apres: ['Écrire · une vente de plus', `insert into ventes (owner, compte, transaction_id, titre, prix_cents, vendu_le) values (auth.uid(), '%U', %T + 9000000, 'Nouvelle', 5500, now()) on conflict do nothing`],
};

function mesurer(cote) {
  // `alias:expr` (forme PostgREST, celle de l'app) ⇒ `expr as alias` (SQL).
  const enSql = (q) => q.replace(/\b([a-z_]+):((?:data|meta)(?:->>?'[^']*'|->-?\d+)+)/g, '$2 as $1');
  const liste = REQUETES[cote].concat([ECRITURES[cote]]).map(([n, q]) => [n, enSql(q)]);
  // Pour les écritures sur les tables cibles, la RLS doit permettre l'insertion de SA ligne (le modèle cible écrit
  // directement les tables une fois la bascule faite : politique d'insertion `with check (owner = (select auth.uid()))`).
  if (cote === 'apres') run(`create policy ecriture on ventes for insert to authenticated with check (owner = (select auth.uid())); grant insert on ventes to authenticated;`);
  const sql = `
create temp table if not exists res (cote text, nom text, ms float8, octets bigint, lignes bigint);
do $$
declare v record; q text; t timestamptz; ecoule float8; o bigint; n bigint; tx bigint; nom text; gabarit text;
  liste text[][] := array[${liste.map(([n, q]) => `array[${pgLit(n)}, ${pgLit(q)}]`).join(',')}];
  res_ms float8[]; res_o bigint[]; res_n bigint[]; res_nom text[];
begin
  for v in select owner, uid from vendeurs, generate_series(1, poids) order by random() limit ${ECH} loop
    tx := v.uid * 1000000 + 1 + floor(random() * 3)::int;
    perform set_config('request.jwt.claim.sub', v.owner::text, true);
    for i in 1 .. array_length(liste, 1) loop
      nom := liste[i][1]; gabarit := replace(replace(liste[i][2], '%U', v.uid::text), '%T', tx::text);
      execute 'set local role authenticated';
      t := clock_timestamp();
      if gabarit ~* '^\\s*(update|insert)' then
        -- L'écriture est mesurée puis ANNULÉE (sous-transaction) : chaque mesure part du même état.
        begin
          execute gabarit; get diagnostics n = row_count; o := 0; ecoule := extract(epoch from clock_timestamp() - t) * 1000;
          raise exception using errcode = 'P0001', message = 'annule';
        exception when sqlstate 'P0001' then null;
        end;
      else
        execute 'select coalesce(sum(octet_length(x::text)), 0), count(*) from (' || gabarit || ') x' into o, n;
        ecoule := extract(epoch from clock_timestamp() - t) * 1000;
      end if;
      res_ms := res_ms || ecoule;
      execute 'reset role';
      res_o := res_o || o; res_n := res_n || n; res_nom := res_nom || nom;
    end loop;
  end loop;
  insert into res select ${pgLit(cote)}, unnest(res_nom), unnest(res_ms), unnest(res_o), unnest(res_n);
end $$;
select json_agg(r) from (select nom, count(*) n, round(percentile_cont(0.5) within group (order by ms)::numeric, 2) p50,
  round(percentile_cont(0.95) within group (order by ms)::numeric, 2) p95, round(max(ms)::numeric, 1) mx,
  round(avg(octets)) octets_moy, max(octets) octets_max, round(avg(lignes)) lignes_moy
  from res where cote = ${pgLit(cote)} group by nom order by min(ctid)) r;`;
  return JSON.parse(run(sql) || '[]');
}
const pgLit = (s) => "'" + String(s).replace(/'/g, "''") + "'";

// ── 5. Le coût de la RLS : auth.uid() nu contre (select auth.uid()) ──
function coutRls() {
  const une = (pol) => {
    run(`drop policy if exists tout on app_data; create policy tout on app_data for all to authenticated using (${pol}) with check (${pol});`);
    return JSON.parse(run(`
do $$ declare v record; t timestamptz; o bigint; ms float8[]; begin
  for v in select owner from vendeurs order by random() limit ${Math.min(ECH, 100)} loop
    perform set_config('request.jwt.claim.sub', v.owner::text, true);
    execute 'set local role authenticated'; t := clock_timestamp();
    execute $q$select count(*) from app_data where id like 'email\\_%' and meta->>'receivedAt' >= (now() - interval '30 days')::text$q$ into o;
    ms := ms || (extract(epoch from clock_timestamp() - t) * 1000)::float8; execute 'reset role';
  end loop;
  create temp table if not exists rls (pol text, ms float8); insert into rls select ${pgLit(pol)}, unnest(ms);
end $$;
select json_build_object('p50', round(percentile_cont(0.5) within group (order by ms)::numeric, 2), 'p95', round(percentile_cont(0.95) within group (order by ms)::numeric, 2)) from rls where pol = ${pgLit(pol)};`));
  };
  const nu = une('owner = auth.uid()');
  const sel = une('owner = (select auth.uid())');
  return { 'owner = auth.uid()': nu, 'owner = (select auth.uid())': sel };
}

// ── 6. Le DÉBIT : 16 clients en parallèle, chacun rejoue une « ouverture de l'app » (5 lectures) pour un vendeur tiré
//    au hasard, sous le rôle authenticated et la RLS ; pgbench, 30 s par côté. Rend les ouvertures/s, les lectures/s et
//    la latence p50/p95 d'une ouverture (journal par transaction de pgbench).
const OUVERTURE = {
  avant: [REQUETES.avant[0][1], REQUETES.avant[1][1], REQUETES.avant[4][1], REQUETES.avant[5][1], REQUETES.avant[6][1]],
  apres: [REQUETES.apres[0][1], REQUETES.apres[1][1], REQUETES.apres[4][1], REQUETES.apres[5][1], REQUETES.apres[6][1]],
};
function debit(cote) {
  const DUREE = Number(process.env.DEBIT_S || 30), CLIENTS = Number(process.env.DEBIT_CLIENTS || 16);
  const enSql = (q) => q.replace(/\b([a-z_]+):((?:data|meta)(?:->>?'[^']*'|->-?\d+)+)/g, '$2 as $1');
  const script = [`\\set k random(1, ${VENDEURS})`,
    `select set_config('request.jwt.claim.sub', (select owner::text from vendeurs where uid = 3000000000 + :k), false);`,
    'set role authenticated;', ...OUVERTURE[cote].map((q) => enSql(q) + ';'), 'reset role;'].join('\n');
  const f = path.join(DIR, `ouverture-${cote}.sql`); fs.writeFileSync(f, script);
  const journal = path.join(DIR, `journal-${cote}`);
  if (identite) { fs.chownSync(f, identite.uid, identite.gid); }
  const r = spawnSync(path.join(BIN, 'pgbench'), ['-h', DIR, '-p', PORT, '-U', 'postgres', '-n', '-c', String(CLIENTS), '-j', '4', '-T', String(DUREE),
    '-f', f, '-l', '--log-prefix', journal, 'postgres'], { encoding: 'utf8', cwd: DIR, maxBuffer: 1 << 26, ...(identite || {}) });
  if (r.status !== 0) throw new Error('pgbench : ' + (r.stderr || '').slice(0, 1500));
  const tps = Number((/tps = ([\d.]+)/.exec(r.stdout) || [])[1]);
  const lat = [];
  for (const nom of fs.readdirSync(DIR)) if (nom.startsWith(path.basename(journal))) {
    for (const l of fs.readFileSync(path.join(DIR, nom), 'utf8').split('\n')) { const c = l.split(' '); if (c.length > 3) lat.push(Number(c[2]) / 1000); }
  }
  lat.sort((x, y) => x - y);
  const q = (p) => (lat.length ? Math.round(lat[Math.min(lat.length - 1, Math.floor(p * lat.length))] * 100) / 100 : null);
  return { clients: CLIENTS, secondes: DUREE, ouvertures_s: Math.round(tps), lectures_s: Math.round(tps * OUVERTURE[cote].length), p50_ms: q(0.5), p95_ms: q(0.95), p99_ms: q(0.99) };
}

// ── 7. Le coût d'un déclencheur AVANT écriture qui pose `updated_at = now()` (demande R6/F8, lot 0-M) : la même
//    écriture mesurée N fois sans puis avec le déclencheur, sur une GROSSE ligne (une vente de plus dans la liste) et
//    sur une PETITE ligne (un état de quelques octets). Chaque écriture est annulée (sous-transaction).
function coutMaj() {
  const N = Number(process.env.MAJ_N || 300);
  const mesure = () => JSON.parse(run(`
do $$ declare v record; t timestamptz; g float8[]; p float8[]; e float8; begin
  for v in select owner, uid from vendeurs where taille = 'gros' order by random() limit ${N} loop
    begin
      t := clock_timestamp();
      update app_data set data = jsonb_set(data, '{payload,my_orders}', (data->'payload'->'my_orders') || '[{"transaction_id":1}]'::jsonb) where owner = v.owner and id = 'harvest_' || v.uid || '_orders_sold';
      e := extract(epoch from clock_timestamp() - t) * 1000; g := g || e;
      t := clock_timestamp();
      insert into app_data (owner, id, data) values (v.owner, 'presence_banc', '{"at":1}') on conflict (owner, id) do update set data = excluded.data;
      e := extract(epoch from clock_timestamp() - t) * 1000; p := p || e;
      raise exception using errcode = 'P0001', message = 'annule';
    exception when sqlstate 'P0001' then null; end;
  end loop;
  create temp table if not exists cm (sorte text, ms float8); delete from cm; insert into cm select 'grosse', unnest(g); insert into cm select 'petite', unnest(p);
end $$;
select json_object_agg(sorte, json_build_object('p50', p50, 'p95', p95)) from (select sorte, round(percentile_cont(0.5) within group (order by ms)::numeric, 3) p50,
  round(percentile_cont(0.95) within group (order by ms)::numeric, 3) p95 from cm group by sorte) x;`));
  const sans = mesure();
  run(`create function public.vrm_maj_now() returns trigger language plpgsql as $f$ begin new.updated_at := now(); return new; end $f$;
       create trigger vrm_maj_now before insert or update on public.app_data for each row execute function public.vrm_maj_now();`);
  const avec = mesure();
  run(`drop trigger vrm_maj_now on public.app_data;`);
  return { sans, avec };
}

function tailles() {
  return JSON.parse(run(`select json_object_agg(t, mo) from (select c.relname t, round(pg_total_relation_size(c.oid) / 1e6, 1) mo from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and c.relname in ('app_data','ventes','annonces','transactions','conversations','emails','colis')) x`));
}

// ── Déroulé ──
try {
  dit(`PostgreSQL ${path.basename(path.dirname(BIN))} jetable ; ${VENDEURS} vendeurs inventés ; ${ECH} ouvertures mesurées par côté`);
  base(); dit('app_data comme en prod (004 meta, RLS 036)');
  generer();
  const lignes = run(`select count(*) from app_data`); const tAvant = tailles();
  dit(`app_data : ${lignes} lignes, ${tAvant.app_data} Mo`);
  const avant = mesurer('avant'); dit('mesures app_data faites');
  cible(); const tApres = tailles(); dit('modèle cible bâti');
  const eg = egalite();
  const apres = mesurer('apres'); dit('mesures modèle cible faites');
  const rls = coutRls(); dit('coût de la RLS mesuré');
  const deb = { avant: debit('avant'), apres: debit('apres') }; dit('débit mesuré (pgbench)');
  const maj = coutMaj(); dit('coût du déclencheur updated_at = now() mesuré');
  console.log(`\n══ ${VENDEURS} vendeurs · ${lignes} lignes app_data · ${ECH} ouvertures par côté (gros vendeurs ×10) ══`);
  console.log('Tailles (Mo, index compris) :', JSON.stringify(tApres));
  console.log('Égalité ancien / nouveau :', JSON.stringify(eg));
  console.log('\n| requête | app_data p50 / p95 ms | octets moy. (max) | cible p50 / p95 ms | octets moy. (max) |');
  console.log('|---|---|---|---|---|');
  for (const a of avant) {
    const b = apres.find((x) => x.nom === a.nom) || {};
    const ko = (x) => (x == null ? '—' : x >= 1e6 ? (x / 1e6).toFixed(2) + ' Mo' : (x / 1e3).toFixed(1) + ' Ko');
    console.log(`| ${a.nom} | ${a.p50} / ${a.p95} | ${ko(a.octets_moy)} (${ko(a.octets_max)}) | ${b.p50} / ${b.p95} | ${ko(b.octets_moy)} (${ko(b.octets_max)}) |`);
  }
  console.log('\nRLS (e-mails 30 j, p50 / p95 ms) :', JSON.stringify(rls));
  console.log('\nDéclencheur updated_at = now() (ms, écriture annulée) : sans', JSON.stringify(maj.sans), '· avec', JSON.stringify(maj.avec));
  console.log(`\nDébit (${deb.avant.clients} clients, ${deb.avant.secondes} s, une « ouverture » = 5 lectures) :`);
  for (const c of ['avant', 'apres']) console.log(`  ${c === 'avant' ? 'app_data   ' : 'modèle cible'} : ${deb[c].ouvertures_s} ouvertures/s = ${deb[c].lectures_s} lectures/s · ouverture p50 ${deb[c].p50_ms} ms · p95 ${deb[c].p95_ms} ms · p99 ${deb[c].p99_ms} ms`);
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify({ vendeurs: VENDEURS, echantillons: ECH, lignes: Number(lignes), tailles: tApres, egalite: eg, avant, apres, rls, debit: deb, declencheur_maj: maj }, null, 1));
  const faux = Object.entries(eg).filter(([, v]) => v !== 't');
  if (faux.length) { console.log('\n❌ le modèle cible ne rend pas les mêmes identités :', faux.map(([k]) => k).join(', ')); process.exitCode = 1; }
  else console.log('\n✅ modèle cible : mêmes identités, mêmes sommes au centime que app_data');
  dit('fini');
} catch (e) { console.error(e.message || e); process.exitCode = 2; }
