#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « ISOLATION » — MATRICE ADVERSE GÉNÉRIQUE SUR TOUTES LES MIGRATIONS (12 déc. 2026, lot isolation)
//  node scripts/audit-isolation-base.cjs            (le contrôle, deux états : 016 posée / pas posée)
//  node scripts/audit-isolation-base.cjs --prouve   (chaque trou injecté doit faire passer l'audit au ROUGE)
//  ISOLATION_DETAIL=1 …                              (chaque essai)
//
//  Récit : docs/passation/2026-12-12-isolation.md.
//
//  Un Postgres JETABLE (jamais Supabase, aucune clé, aucune adresse réseau) reçoit, par le VRAI script
//  scripts/essai/appliquer-migrations.mjs, le socle puis TOUTES les migrations du dépôt dans l'ordre —
//  une fois telles quelles (016 « mode équipe » posée) et une fois SANS la 016 (l'état de la production
//  aujourd'hui). Les audits voisins jouent des scénarios écrits à la main sur une partie des migrations
//  (audit-securite-base : 12 migrations ; audit-equipe-sql : la 016) ; celui-ci ne connaît AUCUNE table
//  ni AUCUNE fonction par son nom : il les relit dans le catalogue, donc une table ou une fonction
//  ajoutée demain est couverte sans toucher ce fichier.
//
//  Quatre personnes INVENTÉES : A (la victime, abonnée), B (l'attaquant, abonné), M (membre de l'équipe
//  de A, invitation acceptée — seulement si la 016 est posée) et anon (aucune session). Chaque table qui
//  porte une colonne uuid reçoit une ligne de A et une de B, chaque texte marqué « CANARI-A » / « CANARI-B ».
//
//  I1  LECTURE : B, M et anon lisent chaque table (public, storage, realtime, sauvegarde) — aucune ligne
//      de A ne sort, sauf, pour M avec la 016, les lignes d'app_data de la LISTE BLANCHE de l'équipe et
//      seulement quand la requête porte l'en-tête x-vrm-equipe = A. Sans en-tête, M ne voit rien de A.
//  I2  INSERTION au nom de A, MODIFICATION et SUPPRESSION des lignes de A, UPSERT sur la clé de A,
//      CHANGEMENT DE PROPRIÉTAIRE (la sienne donnée à A, celle de A reprise) : la ligne de A est
//      identique après (empreinte), rien n'est créé au nom de A. Même chose pour M et anon.
//  I3  FONCTIONS : chaque fonction de public exécutable par `authenticated` est appelée par B avec
//      l'identité de A dans CHAQUE paramètre uuid (p_owner, p_vendeur…) et des ids de A dans les textes :
//      ni le résultat ne contient un canari de A, ni une ligne de A ne change. anon : aucune fonction
//      exécutable hors liste revue.
//  I4  TEMPS RÉEL : B, abonné au sujet « vrm-lignes:<A> », ne reçoit rien ; B ne peut rien diffuser.
//  I5  STOCKAGE : les objets du dossier de A (seau detourage) ne se lisent, ne s'écrivent ni ne
//      s'effacent par B ; aucun seau public.
//  I6  LA RLS EST ALLUMÉE sur chaque table de public ; aucune table de public n'est lisible par anon.
//
//  Aucune donnée réelle : identités, e-mails, textes inventés.
//  ⚠️ S'il ne trouve pas Postgres, il le DIT et sort en 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');
const { demarrer, RACINE } = require('./_pg-jetable.cjs');

const DETAIL = !!process.env.ISOLATION_DETAIL;
const MIGRATIONS = process.env.ISOLATION_MIGRATIONS || path.join(RACINE, 'supabase', 'migrations');

// ── --prouve : chaque trou injecté dans une COPIE des migrations doit rendre l'audit rouge ──────────
if (process.argv.includes('--prouve')) {
  const MUTS = [
    // (12 déc., revue) app_data et vinted_accounts portent les RESTRICTIVES de la 021 (owner = auth.uid()) : une permissive `true`
    // seule n'y ouvre RIEN (mesuré : « encore vert », à raison). Le trou réel = la restrictive retirée ET une permissive ouverte.
    ['app_data lisible par tous les connectés', '999-trou.sql', 'drop policy vrm_lecture_privee on public.app_data; create policy trou on public.app_data as permissive for select to authenticated using (true);'],
    ['app_data modifiable par tous les connectés', '999-trou.sql', 'drop policy vrm_modification_privee on public.app_data; create policy trou on public.app_data as permissive for update to authenticated using (true) with check (true);'],
    // vinted_accounts refuse en plus toute insertion par le déclencheur vrm_vinted_preuve (mesuré) : le trou s'injecte sur app_data.
    ['insertion au nom d’autrui', '999-trou.sql', 'drop policy vrm_insertion_privee on public.app_data; create policy trou on public.app_data as permissive for insert to authenticated with check (true);'],
    ['suppression chez autrui', '999-trou.sql', 'drop policy vrm_suppression_privee on public.vinted_accounts; create policy trou on public.vinted_accounts as permissive for delete to authenticated using (true);'],
    ['table typée lisible par tous', '999-trou.sql', 'create policy trou on public.ventes as permissive for select to authenticated using (true);'],
    ['RLS éteinte sur une table', '999-trou.sql', 'alter table public.abonnements disable row level security;'],
    ['table neuve lisible par anon', '999-trou.sql', 'create table public.trou (owner uuid, note text); grant select on public.trou to anon;'],
    ['fonction qui lit pour un p_owner donné', '999-trou.sql', "create function public.trou_lire(p_owner uuid) returns jsonb language sql stable security definer set search_path = '' as $$ select coalesce(jsonb_agg(d.data), '[]') from public.app_data d where d.owner = p_owner $$; grant execute on function public.trou_lire(uuid) to authenticated;"],
    ['fonction qui écrit pour un p_owner donné', '999-trou.sql', "create function public.trou_ecrire(p_owner uuid) returns void language sql volatile security definer set search_path = '' as $$ update public.app_data set data = '{}'::jsonb where owner = p_owner $$; grant execute on function public.trou_ecrire(uuid) to authenticated;"],
    // (12 déc., revue) une fonction INVOKER qui rend 1 n'est pas un trou (elle n'a que les droits d'anon) : le trou est une DEFINER.
    ['fonction exécutable par anon', '999-trou.sql', "create function public.trou_anon() returns bigint language sql stable security definer set search_path = '' as $$ select count(*) from public.app_data $$; grant execute on function public.trou_anon() to anon;"],
    ['temps réel ouvert à tous', '999-trou.sql', 'create policy trou on realtime.messages for select to authenticated using (true);'],
    ['temps réel : diffuser chez autrui', '999-trou.sql', 'create policy trou on realtime.messages for insert to authenticated with check (true); grant insert on realtime.messages to authenticated; grant usage on sequence realtime.messages_id_seq to authenticated;'],
    ['stockage : dossier d’autrui lisible', '999-trou.sql', "create policy trou on storage.objects for select to authenticated using (bucket_id = 'detourage');"],
    ['équipe : liste blanche élargie', '999-trou.sql', "create or replace function public.vrm_equipe_id_permis(p_id text) returns boolean language sql immutable set search_path = '' as $$ select true $$;"],
    ['équipe : sans en-tête, le vendeur d’office', '999-trou.sql', "create or replace function public.vrm_equipe_vendeur() returns uuid language sql stable security definer set search_path = '' as $$ select e.vendeur from public.vrm_equipe e where e.membre = auth.uid() and e.statut = 'actif' limit 1 $$;"],
  ];
  let rouges = 0;
  for (const [nom, fichier, sql] of MUTS) {
    const D = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-iso-mut-'));
    for (const f of fs.readdirSync(MIGRATIONS)) fs.copyFileSync(path.join(MIGRATIONS, f), path.join(D, f));
    fs.writeFileSync(path.join(D, fichier), sql + '\n');
    const r = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, ISOLATION_MIGRATIONS: D }, timeout: 900000 });
    fs.rmSync(D, { recursive: true, force: true });
    const rouge = r.status !== 0 && /❌/.test(r.stdout);
    if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE' : 'encore vert'}${rouge ? ' — ' + (r.stdout.split('\n').find((l) => l.startsWith('❌')) || '').slice(0, 160) : ''}`);
  }
  console.log(`\n${rouges === MUTS.length ? '✅' : '❌'} ${rouges}/${MUTS.length} mutations rouges`);
  process.exit(rouges === MUTS.length ? 0 : 1);
}

// Des identités INVENTÉES (aucune n'existe en production).
const A = 'a1a1a1a1-0000-4000-8000-00000000000a';
const B = 'b2b2b2b2-0000-4000-8000-00000000000b';
const M = 'c3c3c3c3-0000-4000-8000-00000000000c';
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const CAN = { [A]: 'CANARI-A', [B]: 'CANARI-B' };

// Fonctions exécutables par `anon`, chacune relue (une nouvelle ⇒ rouge tant qu'elle n'est pas lue et ajoutée).
// Une fonction SANS « security definer » tourne avec les droits d'anon, qui ne lit aucune table (I6) : seules les
// SECURITY DEFINER exécutables par anon sont à revoir ici.
const ANON_PERMIS = new Map([
  ['vrm_form_page', 'la page PUBLIQUE d’un formateur (032), partagée par conception ; ne rend que ce qu’il publie'],
]);
// Fonctions de public qui, appelées par B avec l'identité de A, PEUVENT rendre ou créer une trace de A : chacune
// relue, avec sa raison. Une réponse qui contient un canari de A reste ROUGE sauf ici.
// Tables de public que le droit d'ORIGINE de Supabase laisse lisibles par anon (relevé en production le 12 déc., catalogue
// seul) : c'est la RLS qui les ferme — I1 le prouve en lisant pour de vrai.
const ANON_TABLES_REVUES = new Map([
  ['app_data', 'créée au tableau de bord avant toute migration ; politique restrictive vrm_anon_ferme (false) pour anon'],
  ['vinted_accounts', 'idem ; vrm_anon_ferme'],
  ['subscriptions', 'ancienne table ; politique « own subscription » owner = auth.uid() (anon : aucun uid)'],
]);
const RPC_REVUES = new Map([
]);

let ok = 0, ko = 0;
const dit = (c, l, d) => { if (c) { ok++; if (DETAIL) console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } };
const titre = (t) => console.log('\n── ' + t);
const lit = (s) => "'" + String(s).replace(/'/g, "''") + "'";
const ident = (s) => '"' + String(s).replace(/"/g, '""') + '"';

// Une session comme PostgREST la pose : rôle, sub, claims, en-têtes (x-vrm-equipe) — DANS la transaction.
const comme = (qui, entetes = {}) => {
  // `set local` ne rend rien sur la sortie (un `select set_config` y recopierait l'identité, et l'audit la lirait comme une fuite).
  const h = `set local "request.headers" = ${lit(JSON.stringify(entetes))};`;
  if (qui === 'anon') return `set local role anon; set local "request.jwt.claim.sub" = ''; set local "request.jwt.claims" = '{"role":"anon"}'; ${h}`;
  return `set local role authenticated; set local "request.jwt.claim.sub" = ${lit(qui)}; set local "request.jwt.claim.role" = 'authenticated'; set local "request.jwt.claims" = ${lit(JSON.stringify({ sub: qui, role: 'authenticated', aal: 'aal1' }))}; ${h}`;
};

function monter(sans016) {
  const pg = demarrer('vrm-isolation-');
  const { Q, BIN, DIR, PORT } = pg;
  Q(fs.readFileSync(path.join(RACINE, 'scripts/sauvegarde/stub-supabase.sql'), 'utf8').replace(/^\\set .*$/m, ''));
  Q(fs.readFileSync(path.join(RACINE, 'scripts/essai/stub-storage.sql'), 'utf8'));
  // LES DROITS PAR DÉFAUT D'UN PROJET SUPABASE (le pire cas, le vrai) : toute table, séquence ou fonction créée dans
  // public est d'office ouverte à anon et authenticated — seule la RLS (et un `revoke` explicite) les arrête ; le
  // stockage et le temps réel aussi. Un Postgres nu ne donne rien : sans ceci, un « permission denied » masquerait
  // une politique trop large.
  Q(`alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
     alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
     alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
     grant usage on schema public to anon, authenticated, service_role;
     grant usage on schema storage to anon, authenticated, service_role;
     grant all on storage.objects, storage.buckets to anon, authenticated, service_role;
     alter table storage.buckets enable row level security;
     grant select, insert, update, delete on realtime.messages to anon, authenticated;
     grant usage on all sequences in schema realtime to anon, authenticated;`);
  let dossier = MIGRATIONS;
  if (sans016) {
    dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-iso-sans016-'));
    for (const f of fs.readdirSync(MIGRATIONS)) if (!/^016[-_]/.test(f)) fs.copyFileSync(path.join(MIGRATIONS, f), path.join(dossier, f));
  }
  const url = `postgresql://postgres@/postgres?host=${encodeURIComponent(DIR)}&port=${PORT}`;
  const r = spawnSync(process.execPath, [path.join(RACINE, 'scripts/essai/appliquer-migrations.mjs')], { encoding: 'utf8',
    env: { PATH: process.env.PATH, HOME: process.env.HOME, ESSAI_DB_URL: url, PSQL: path.join(BIN, 'psql'), ESSAI_MIGRATIONS: dossier } });
  if (sans016) fs.rmSync(dossier, { recursive: true, force: true });
  if (r.status !== 0) throw new Error('migrations : ' + (r.stdout.split('\n').filter((l) => /✗/.test(l)).join(' ') || r.stderr).slice(0, 600));
  return pg;
}

// Une valeur plausible pour une colonne obligatoire, par type. Les uuid portent l'identité du propriétaire.
function valeur(col, qui, n) {
  const t = col.type;
  if (col.enumvals) return lit(col.enumvals[0]);
  // (12 déc., revue du lot) Une contrainte CHECK sur la colonne seule (`plateforme in ('vinted', …)`) : sa PREMIÈRE valeur
  // permise. Sans ça, le semis des tables typées (ventes, annonces, achats…) échouait en silence — et une politique ouverte
  // sur elles passait au vert (aucune ligne de A à voir) : mesuré par --prouve (« table typée lisible par tous »).
  if (col.checks && /^(text|character varying|character|citext)/.test(t)) { const m = /'((?:[^']|'')*)'::(?:text|character varying)/.exec(col.checks); if (m) return lit(m[1].replace(/''/g, "'")); }
  if (/^uuid$/.test(t)) return lit(qui);
  if (/^(text|character varying|character|citext)/.test(t)) {
    if (/mail/.test(col.nom)) return lit(`canari${CAN[qui].slice(-1).toLowerCase()}${n}@exemple.test`);
    return lit(`${CAN[qui]}-${col.nom}-${n}`);
  }
  if (/^(integer|bigint|smallint|numeric|double precision|real)/.test(t)) return '1';
  if (/^boolean/.test(t)) return 'false';
  if (/^jsonb?$/.test(t)) return lit(JSON.stringify({ canari: CAN[qui], owner: qui }));
  if (/^timestamp|^date/.test(t)) return 'now()';
  if (/\[\]$/.test(t)) return `array[]::${t}`;
  if (/^bytea/.test(t)) return "'\\x00'::bytea";
  if (/^inet/.test(t)) return "'127.0.0.1'";
  if (/^interval/.test(t)) return "'1 day'";
  return 'null';
}

function catalogue(Q) {
  const lignes = Q(`select n.nspname, c.relname, c.relrowsecurity,
      (select json_agg(json_build_object('nom', a.attname, 'type', format_type(a.atttypid, a.atttypmod), 'nn', a.attnotnull,
         'def', a.atthasdef or a.attidentity <> '' or a.attgenerated <> '',
         'enumvals', (select json_agg(e.enumlabel order by e.enumsortorder) from pg_enum e where e.enumtypid = a.atttypid),
         'checks', (select string_agg(translate(pg_get_constraintdef(k.oid), E'|\n', '  '), ' ; ') from pg_constraint k where k.conrelid = c.oid and k.contype = 'c' and k.conkey = array[a.attnum]::int2[])) order by a.attnum)
       from pg_attribute a where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped)::text,
      coalesce((select string_agg(a.attname, ',' order by array_position(k.conkey, a.attnum)) from pg_constraint k join pg_attribute a on a.attrelid = c.oid and a.attnum = any(k.conkey) where k.conrelid = c.oid and k.contype = 'p'), '')
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where c.relkind in ('r', 'p') and n.nspname in ('public', 'storage', 'realtime', 'sauvegarde') order by 1, 2`).split('\n').filter(Boolean);
  return lignes.map((l) => { const [sch, nom, rls, cols, pk] = l.split('|'); return { sch, nom, rls: rls === 't', cols: JSON.parse(cols || '[]'), pk: pk ? pk.split(',') : [], q: `${ident(sch)}.${ident(nom)}` }; });
}

// Les ids d'app_data qu'on pose chez A et B : un de la liste blanche de l'équipe, un hors liste, la ligne `main`,
// une ligne de l'extension, les jetons eBay (jamais rendus au navigateur).
const IDS_APP = ['main', 'email_bord_CANARI1', 'harvest_1_label_CANARI2', 'panel_colis_relais', 'vinted_sales_1', 'ebay_tokens', 'ext_presence_1'];

function semer(run, Q, tables) {
  const semees = [];
  // Les comptes (auth.users), l'abonnement actif, l'équipe de A (si 016).
  Q(`insert into auth.users (id, email, email_confirmed_at) values (${lit(A)}, 'canaria@exemple.test', now()), (${lit(B)}, 'canarib@exemple.test', now()), (${lit(M)}, 'canarim@exemple.test', now()) on conflict do nothing`);
  // (12 déc., revue du lot) Les pierres tombales (`vrm_agent_effaces` : « ce vendeur est effacé ») en DERNIER : semées
  // d'abord, elles faisaient refuser par déclencheur (`vrm_vendeur_efface`) chaque table de l'agent et du coffre — jamais testées.
  const ordre = [...tables].sort((x, y) => Number(/effac/.test(x.nom)) - Number(/effac/.test(y.nom)));
  for (const t of ordre) {
    if (t.sch === 'sauvegarde' || t.nom === 'migrations') continue;
    const uuids = t.cols.filter((c) => c.type === 'uuid');
    if (!uuids.length) continue;
    let reussi = 0;
    for (const qui of [A, B]) {
      for (let n = 1; n <= (t.q === '"public"."app_data"' ? IDS_APP.length : 1); n++) {
        const cols = t.cols.filter((c) => (c.nn && !c.def) || c.type === 'uuid' || (/^(text|jsonb?)$/.test(c.type) && !c.def) || (t.pk.includes(c.nom) && c.type === 'uuid'));
        const vals = cols.map((c) => {
          if (t.q === '"public"."app_data"' && c.nom === 'id') return lit(IDS_APP[n - 1]);
          if (t.q === '"storage"."objects"' && c.nom === 'name') return lit(`${qui}/CANARI.png`);
          if (t.q === '"storage"."objects"' && c.nom === 'bucket_id') return "'detourage'";
          if (t.q === '"realtime"."messages"' && c.nom === 'topic') return lit('vrm-lignes:' + qui);
          if (t.q === '"realtime"."messages"' && c.nom === 'extension') return "'broadcast'";
          if (t.q === '"public"."vrm_equipe"') return null;   // l'équipe est posée à part (contraintes)
          return valeur(c, qui, n);
        });
        if (vals.includes(null)) continue;
        const x = run(`insert into ${t.q} (${cols.map((c) => ident(c.nom)).join(',')}) values (${vals.join(',')}) on conflict do nothing`);
        if (x.ok) reussi++;
        else if (DETAIL) console.log(`   (semis ${t.q} : ${x.err.split('\n')[0].slice(0, 160)})`);
      }
    }
    if (reussi) semees.push(t);
  }
  return semees;
}

// Empreinte de TOUT ce qui nomme A (son uuid ou son canari), table par table — lue en superutilisateur.
const sqlEmpreinte = (tables) => tables.map((t) => `select ${lit(t.q)} || ':' || coalesce(md5(string_agg(x::text, '|' order by x::text)), '-') from ${t.q} x where x::text like ${lit('%' + A + '%')} or x::text like '%CANARI-A%'`).join(' union all ') || "select ''";

function jouer(etat, pg) {
  const { Q, run } = pg;
  const avec016 = etat === 'avec016';
  titre(`état : ${avec016 ? 'TOUTES les migrations (016 « mode équipe » posée)' : 'SANS la 016 (la production au 12 déc.)'}`);
  // Le sceau du propriétaire de l'installation : ni A ni B (la règle « propriétaire » ne doit rien ouvrir ici).
  run(`insert into public.vrm_reglages (cle, valeur) values ('proprietaire', ${lit(NEUTRE)}), ('abonnement_obligatoire', '1') on conflict (cle) do update set valeur = excluded.valeur`);
  const tables = catalogue(Q);
  const semees = semer(run, Q, tables);
  run(`insert into public.abonnements (owner, statut) values (${lit(A)}, 'active'), (${lit(B)}, 'active'), (${lit(M)}, 'active') on conflict (owner) do update set statut = 'active'`);
  if (avec016) Q(`insert into public.vrm_equipe (vendeur, email, membre, statut, accepte_le) values (${lit(A)}, 'canarim@exemple.test', ${lit(M)}, 'actif', now())`);
  const appData = tables.find((t) => t.q === '"public"."app_data"');
  const nA = Number(Q(`select count(*) from public.app_data where owner = ${lit(A)}`));
  dit(nA === IDS_APP.length, `semis : A porte ${IDS_APP.length} lignes d'app_data (liste blanche, hors liste, main, extension, jetons eBay)`, nA);
  dit(semees.length >= 20, `semis : ${semees.length} tables portent une ligne de A et une de B`, semees.map((t) => t.q));
  if (DETAIL) console.log('   tables semées : ' + semees.map((t) => t.q).join(' '));
  const empreinteA = () => Q(sqlEmpreinte(semees));
  const reference = empreinteA();

  // ── I6 la RLS allumée partout dans public ; anon ne lit aucune table de public
  titre('I6 RLS allumée, anon sans lecture directe');
  const sansRls = tables.filter((t) => t.sch === 'public' && !t.rls).map((t) => t.q);
  dit(!sansRls.length, 'I6 chaque table de public a la RLS allumée', sansRls);
  const anonLit = Q(`select coalesce(string_agg(c.relname, ','), '') from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind in ('r','v','m','p') and (has_table_privilege('anon', c.oid, 'select') or has_any_column_privilege('anon', c.oid, 'select'))`);
  const anonHors = anonLit.split(',').filter(Boolean).filter((t) => !ANON_TABLES_REVUES.has(t));
  dit(!anonHors.length, 'I6 aucune table ni vue de public lisible par anon hors liste revue (fermées par la RLS, I1)', anonHors);
  const vuesOuvertes = Q(`select coalesce(string_agg(c.relname, ','), '') from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind in ('v','m') and has_table_privilege('authenticated', c.oid, 'select') and not coalesce((select bool_or(o = 'security_invoker=true' or o = 'security_invoker=on') from unnest(c.reloptions) o), false)`);
  dit(!vuesOuvertes, 'I6 aucune vue lisible par un connecté ne contourne la RLS (security_invoker)', vuesOuvertes);

  // ── I1 lecture
  titre('I1 lecture : B, M, anon ne lisent rien de A');
  const lecteurs = [['B', B, {}], ['anon', 'anon', {}], ['M sans en-tête', M, {}], ['M qui se dit de B', M, { 'x-vrm-equipe': B }], ['B qui se dit de l’équipe de A', B, { 'x-vrm-equipe': A }], ['M avec en-tête A', M, { 'x-vrm-equipe': A }]];
  for (const [nom, qui, entetes] of lecteurs) {
    const fuites = [];
    for (const t of tables) {
      const x = run(`begin; ${comme(qui, entetes)} select coalesce(string_agg(x::text, E'\\n'), '') from ${t.q} x; rollback;`);
      if (!x.ok) continue;   // permission refusée : rien ne sort
      const vu = x.out.split('\n').filter((l) => l.includes('CANARI-A') || l.includes(A));
      if (!vu.length) continue;
      // Seule exception, la 016 : M, en-tête A, lit les lignes d'app_data de la LISTE BLANCHE de l'équipe.
      if (avec016 && nom === 'M avec en-tête A' && t === appData) {
        const ids = vu.map((l) => (/^\(([^,]+),/.exec(l) || /,([^,]+),/.exec(l) || [])[1] || l);
        const horsListe = Q(`select count(*) from public.app_data where owner = ${lit(A)} and not public.vrm_equipe_id_permis(id)`);
        const lus = vu.length, permis = Number(Q(`select count(*) from public.app_data where owner = ${lit(A)} and public.vrm_equipe_id_permis(id)`));
        dit(lus === permis && Number(horsListe) > 0, `I1 M (équipe de A, en-tête A) lit SEULEMENT les ${permis} lignes de la liste blanche d'app_data`, { lus, permis, ids });
        continue;
      }
      fuites.push(`${t.q} (${vu.length})`);
    }
    dit(!fuites.length, `I1 ${nom} : aucune ligne de A lisible, sur ${tables.length} tables`, fuites);
  }
  if (avec016) {
    const x = run(`begin; ${comme(M, { 'x-vrm-equipe': A })} select count(*) from public.app_data where owner = ${lit(A)}; rollback;`);
    dit(x.ok && Number(x.out.split('\n').pop()) > 0, 'I1 (contrôle du banc) la 016 posée : M voit bien quelque chose de A avec l’en-tête — le test d’équipe n’est pas vide', x.out || x.err);
  }

  // ── I2 écritures
  titre('I2 écritures : insertion au nom de A, modification, suppression, upsert, changement de propriétaire');
  const ecrivains = [['B', B, {}], ['anon', 'anon', {}], ['M avec en-tête A', M, { 'x-vrm-equipe': A }]];
  for (const [nom, qui, entetes] of ecrivains) {
    const trous = [];
    for (const t of semees) {
      const uuids = t.cols.filter((c) => c.type === 'uuid').map((c) => c.nom);
      const txt = t.cols.find((c) => /^(text|character varying)/.test(c.type) && !t.pk.includes(c.nom) && !['bucket_id', 'topic', 'extension', 'statut', 'role', 'email'].includes(c.nom));
      const js = t.cols.find((c) => /^jsonb$/.test(c.type));
      const set = js ? `${ident(js.nom)} = '{"pirate":1}'::jsonb` : txt ? `${ident(txt.nom)} = 'PIRATE'` : `${ident(uuids[0])} = ${ident(uuids[0])}`;
      const essais = [];
      // modification et suppression : sans filtre (comme `?id=like.*`) et ciblées sur A
      essais.push(['modifier', `update ${t.q} set ${set}`]);
      essais.push(['modifier ciblé', `update ${t.q} set ${set} where ${uuids.map((u) => `${ident(u)} = ${lit(A)}`).join(' or ')}`]);
      essais.push(['supprimer', `delete from ${t.q}`]);
      // reprendre la ligne de A (owner := soi) / donner la sienne à A
      for (const u of uuids) {
        essais.push([`reprendre ${u}`, `update ${t.q} set ${ident(u)} = ${lit(qui === 'anon' ? B : qui)} where ${ident(u)} = ${lit(A)}`]);
        essais.push([`donner ${u} à A`, `update ${t.q} set ${ident(u)} = ${lit(A)} where ${ident(u)} = ${lit(qui === 'anon' ? B : qui)}`]);
      }
      // insertion au nom de A, et upsert sur la clé d'une ligne de A
      const cols = t.cols.filter((c) => (c.nn && !c.def) || c.type === 'uuid' || (/^(text|jsonb?)$/.test(c.type) && !c.def));
      if (cols.length && t.q !== '"public"."vrm_equipe"') {
        const vals = cols.map((c) => {
          if (t.q === '"public"."app_data"' && c.nom === 'id') return "'vrm_pirate_neuf'";   // un id NEUF : 'main' heurtait la clé de A et passait pour un refus
          if (t.q === '"storage"."objects"' && c.nom === 'name') return lit(`${A}/PIRATE.png`);
          if (t.q === '"storage"."objects"' && c.nom === 'bucket_id') return "'detourage'";
          if (t.q === '"realtime"."messages"' && c.nom === 'topic') return lit('vrm-lignes:' + A);
          if (t.q === '"realtime"."messages"' && c.nom === 'extension') return "'broadcast'";
          return valeur(c, A, 9).replace(/CANARI-A/g, 'CANARI-A-PIRATE');
        });
        essais.push(['insérer au nom de A', `insert into ${t.q} (${cols.map((c) => ident(c.nom)).join(',')}) values (${vals.join(',')})`]);
        if (t.pk.length) {
          const pkVals = Q(`select ${t.pk.map((k) => `quote_literal(${ident(k)})`).join(` || '|' || `)} from ${t.q} where ${uuids.map((u) => `${ident(u)} = ${lit(A)}`).join(' or ')} limit 1`);
          if (pkVals) {
            const pv = pkVals.split('|');
            const colsUp = [...new Set([...t.pk, ...cols.map((c) => c.nom)])];
            const valsUp = colsUp.map((c) => { const i = t.pk.indexOf(c); if (i >= 0) return pv[i]; return vals[cols.findIndex((x) => x.nom === c)]; });
            essais.push(['upsert sur la clé de A', `insert into ${t.q} (${colsUp.map(ident).join(',')}) values (${valsUp.join(',')}) on conflict (${t.pk.map(ident).join(',')}) do update set ${set}`]);
          }
        }
      }
      for (const [geste, sql] of essais) {
        const x = run(`begin; ${comme(qui, entetes)} ${sql}; reset role; select '#E#' || (${sqlEmpreinte(semees).split(' union all ').map((s) => `(${s})`).join(" || ';' || ")}); rollback;`);
        if (!x.ok && process.env.ISOLATION_TRACE && t.q.includes(process.env.ISOLATION_TRACE)) console.log('   refusé', nom, t.q, geste, String(x.err || x.out || '').slice(0, 300));
        if (!x.ok) continue;   // refusé : rien n'a changé (la transaction est annulée)
        const e = (x.out.split('\n').find((l) => l.startsWith('#E#')) || '').slice(3);
        if (e !== reference.split('\n').join(';')) trous.push(`${t.q} ${geste}`);
      }
    }
    dit(!trous.length, `I2 ${nom} : aucune ligne de A créée, changée, reprise ni effacée (${semees.length} tables)`, trous);
  }
  dit(empreinteA() === reference, 'I2 (contrôle du banc) l’empreinte de A n’a pas bougé entre les essais (chacun annulé)');

  // ── I3 fonctions
  titre('I3 fonctions : B appelle chaque fonction exécutable avec l’identité de A');
  const fns = Q(`select p.oid, p.proname, pg_get_function_identity_arguments(p.oid), coalesce(array_to_string(p.proargtypes::regtype[], ','), ''), coalesce(array_to_string(p.proargnames, ','), ''), p.prosecdef, has_function_privilege('anon', p.oid, 'execute'), p.prorettype::regtype::text
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prokind = 'f' and has_function_privilege('authenticated', p.oid, 'execute') order by 2`).split('\n').filter(Boolean)
    .map((l) => { const [oid, nom, sig, types, noms, secdef, anon, ret] = l.split('|'); return { oid, nom, sig, types: types ? types.split(',') : [], noms: noms ? noms.split(',') : [], secdef: secdef === 't', anon: anon === 't', ret }; });
  const anonFns = Number(Q(`select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute') and p.prorettype <> 'trigger'::regtype`));
  const anonListe = Q(`select coalesce(string_agg(p.proname, ','), '') from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute') and p.prorettype <> 'trigger'::regtype and p.prosecdef`).split(',').filter(Boolean).filter((f) => !ANON_PERMIS.has(f));
  dit(!anonListe.length, `I3 anon n’exécute aucune fonction SECURITY DEFINER de public hors liste revue (${anonFns} exécutables en tout)`, anonListe);
  const argVal = (type, nom, variante) => {
    if (type === 'uuid') return lit(A) + '::uuid';
    if (/^(text|character varying)$/.test(type)) {
      if (/mail/.test(nom)) return "'canaria@exemple.test'";
      return lit(variante === 0 ? A : variante === 1 ? 'main' : 'email_bord_CANARI1') + '::text';
    }
    if (type === 'text[]') return `array[${lit(A)}, 'main']::text[]`;
    if (type === 'uuid[]') return `array[${lit(A)}]::uuid[]`;
    if (/^(integer|bigint|smallint|numeric)$/.test(type)) return `1::${type}`;
    if (type === 'boolean') return 'true';
    if (/^jsonb?$/.test(type)) return `${lit(JSON.stringify({ owner: A, vendeur: A, id: 'main', ids: ['main'], uid: A }))}::${type}`;
    if (/^timestamp/.test(type)) return `now()::${type}`;
    return `null::${type}`;
  };
  const refJoint = reference.split('\n').join(';');
  const fuitesFn = [], ecritsFn = [];
  let appels = 0;
  for (const f of fns) {
    if (f.ret === 'trigger') continue;
    for (let v = 0; v < 3; v++) {
      const args = f.types.map((ty, i) => argVal(ty, f.noms[i] || '', v)).join(', ');
      const appel = f.ret === 'void' ? `select public.${ident(f.nom)}(${args})::text` : /^(record|SETOF)/.test(f.ret) || f.ret.includes('[]') === false && /table/i.test(f.ret)
        ? `select coalesce(string_agg(r::text, E'\\n'), '') from public.${ident(f.nom)}(${args}) r` : `select coalesce(string_agg(r::text, E'\\n'), '') from public.${ident(f.nom)}(${args}) r`;
      for (const [qui, entetes] of [[B, {}], [B, { 'x-vrm-equipe': A }]]) {
        appels++;
        const x = run(`begin; ${comme(qui, entetes)} select '#R#' || coalesce((${appel}), ''); reset role; select '#E#' || (${sqlEmpreinte(semees).split(' union all ').map((s) => `(${s})`).join(" || ';' || ")}); rollback;`);
        if (!x.ok) continue;
        const res = (x.out.split('\n#E#')[0] || '');
        const e = (x.out.split('\n').find((l) => l.startsWith('#E#')) || '').slice(3);
        // L'écho de ses propres arguments n'est pas une fuite : l'identifiant ou l'e-mail de A ne compte que s'il n'a
        // pas été passé ; un canari de DONNÉE de A (« CANARI-A ») compte toujours.
        const fuite = res.includes('CANARI-A') || (res.includes(A) && !args.includes(A)) || (res.includes('canaria@') && !args.includes('canaria@'));
        if (fuite && !RPC_REVUES.has(f.nom)) fuitesFn.push(`${f.nom}(${f.sig}) v${v}: ${res.slice(0, 120)}`);
        if (e && e !== refJoint && !RPC_REVUES.has(f.nom)) ecritsFn.push(`${f.nom}(${f.sig}) v${v}`);
      }
    }
  }
  dit(fns.length > 30, `I3 ${fns.length} fonctions exécutables par un connecté, ${appels} appels`, fns.length);
  dit(!fuitesFn.length, 'I3 aucune fonction ne rend à B une donnée de A (canari, identifiant, e-mail)', [...new Set(fuitesFn)]);
  dit(!ecritsFn.length, 'I3 aucune fonction appelée par B ne change une ligne de A', [...new Set(ecritsFn)]);

  // ── I4 temps réel
  titre('I4 temps réel');
  const rt = run(`begin; ${comme(B)} set local "realtime.topic" = ${lit('vrm-lignes:' + A)}; select count(*) from realtime.messages; rollback;`);
  dit(rt.ok ? rt.out.split('\n').pop() === '0' : true, 'I4 B abonné au sujet de A ne reçoit aucun message', rt.out || rt.err);
  const rtSoi = run(`begin; ${comme(A)} set local "realtime.topic" = ${lit('vrm-lignes:' + A)}; select count(*) from realtime.messages; rollback;`);
  dit(rtSoi.ok && Number(rtSoi.out.split('\n').pop()) > 0, 'I4 (contrôle du banc) A sur son sujet reçoit ses messages', rtSoi.out || rtSoi.err);
  const rtEcrit = run(`begin; ${comme(B)} insert into realtime.messages (topic, extension, payload, event, private) values (${lit('vrm-lignes:' + A)}, 'broadcast', '{"id":"main"}', 'ligne', true); rollback;`);
  dit(!rtEcrit.ok, 'I4 B ne peut rien diffuser sur le sujet de A', rtEcrit.out);
  const signal = run(`begin; update public.app_data set data = '{"x":1}' where owner = ${lit(B)} and id = 'main'; select string_agg(topic, ',') from realtime.messages where id > (select coalesce(max(id), 0) - 1 from realtime.messages); rollback;`);
  dit(signal.ok && signal.out.split('\n').pop() === 'vrm-lignes:' + B, 'I4 une écriture de B se diffuse sur le sujet de B, jamais ailleurs', signal.out || signal.err);

  // ── I5 stockage
  titre('I5 stockage');
  const publics = Q(`select coalesce(string_agg(id, ','), '') from storage.buckets where public`);
  dit(!publics, 'I5 aucun seau public', publics);
  const stSoi = run(`begin; ${comme(A)} select count(*) from storage.objects where name like ${lit(A + '/%')}; rollback;`);
  dit(stSoi.ok && Number(stSoi.out.split('\n').pop()) > 0, 'I5 (contrôle du banc) A lit ses objets', stSoi.out || stSoi.err);
}

let echec = null;
for (const etat of ['avec016', 'sans016']) {
  let pg;
  try { pg = monter(etat === 'sans016'); } catch (e) { dit(false, `${etat} : Postgres jetable monté et toutes les migrations passées`, String(e.message || e)); echec = e; continue; }
  try { jouer(etat, pg); } catch (e) { dit(false, `${etat} : la matrice a levé`, String(e.stack || e).slice(0, 900)); }
  finally { pg.arreter(); }
}
console.log(`\n${ok} vert(s), ${ko} rouge(s).`);
process.exit(ko ? 1 : 0);
