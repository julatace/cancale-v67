#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
//  AUDIT 087 — le seau `studio` : un plafond par dossier et l'accès exigé (supabase/migrations/087-studio-plafond.sql,
//  29 déc., revue sécurité v18, API4). Postgres JETABLE (scripts/_pg-jetable.cjs) : un `storage` minimal (la table et
//  `storage.foldername` de Supabase, mêmes noms, même forme `metadata->>size`), la 078 TELLE QUELLE, puis la 087.
//  Les envois sont joués sous `authenticated` avec `request.jwt.claim.sub`, comme l'API de stockage.
//  `--avant` : la 078 seule ⇒ ROUGE. `--prouve` : le plafond de nombre, puis l'accès, retirés ⇒ ROUGE.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const { demarrer, lireMigration } = require('./_pg-jetable.cjs');
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', SANS = '33333333-3333-4333-8333-333333333333';

function jouer(m087) {
  const pg = demarrer('vrm-087-');
  const { Q, run } = pg;
  Q(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
     create schema auth; create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
     grant usage on schema auth to anon, authenticated, service_role; grant execute on function auth.uid() to anon, authenticated, service_role;
     create schema storage; grant usage on schema storage to anon, authenticated, service_role;
     create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
     create table storage.objects (id bigserial primary key, bucket_id text, name text, owner uuid default auth.uid(), metadata jsonb, unique (bucket_id, name));
     create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
     grant execute on function storage.foldername(text) to anon, authenticated, service_role;
     alter table storage.objects enable row level security;
     grant select, insert, update, delete on storage.objects to authenticated, service_role; grant usage on sequence storage.objects_id_seq to authenticated;
     create table public.vrm_reglages (cle text primary key, valeur text);
     create table public.payants (u uuid primary key);
     create function public.vrm_acces_pour(u uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.payants p where p.u = vrm_acces_pour.u) $$;
     create function public.vrm_acces_ok() returns boolean language sql stable security definer set search_path = '' as $$ select public.vrm_acces_pour(auth.uid()) $$;
     grant execute on function public.vrm_acces_ok() to authenticated;
     insert into public.payants values ('${A}'), ('${B}');`);
  Q(lireMigration('078-studio-stockage.sql'));
  if (m087) Q(m087);
  const envoyer = (uid, nom, taille = 1000) => run(`begin; set local role authenticated; select set_config('request.jwt.claim.sub', '${uid}', true);
    insert into storage.objects (bucket_id, name, metadata) values ('studio', '${nom}', '{"size": ${taille}}'::jsonb); commit;`);
  const res = [], ok = (nom, c, d) => res.push({ nom, ok: !!c, d });
  let w = envoyer(A, `${A}/12/a.jpg`);
  ok('S1 un vendeur avec accès ajoute une photo dans SON dossier', w.ok, w.err.slice(0, 160));
  w = envoyer(A, `${B}/12/a.jpg`);
  ok('S2 jamais dans le dossier d’un autre', !w.ok, w.err.slice(0, 160));
  w = envoyer(SANS, `${SANS}/1/a.jpg`);
  ok('S3 sans accès (abonnement obligatoire, pas payé) : refusé', !w.ok, w.err.slice(0, 160));
  Q(`insert into storage.objects (bucket_id, name, metadata) select 'studio', '${A}/n/' || g || '.jpg', '{"size": 10}'::jsonb from generate_series(1, 1499) g`);
  w = envoyer(A, `${A}/n/plein.jpg`);
  ok('S4 au-delà de 1 500 fichiers dans son dossier : refusé', !w.ok, w.err.slice(0, 160));
  w = envoyer(B, `${B}/1/b.jpg`);
  ok('S5 … et l’autre vendeur n’en est pas gêné', w.ok, w.err.slice(0, 160));
  Q(`insert into storage.objects (bucket_id, name, metadata) values ('studio', '${B}/gros/x.jpg', '{"size": ${1024 * 1024 * 1024}}'::jsonb)`);
  w = envoyer(B, `${B}/1/c.jpg`);
  ok('S6 au-delà de 1 Go dans son dossier : refusé', !w.ok, w.err.slice(0, 160));
  const fuite = run(`begin; set local role authenticated; select set_config('request.jwt.claim.sub', '${SANS}', true); select public.vrm_studio_place(); commit;`);
  ok('S7 la place se lit pour SOI seulement (un compte vide a de la place, sans rien savoir des autres)', fuite.ok && /^t$/m.test(fuite.out), fuite.err.slice(0, 160) || fuite.out);
  pg.arreter();
  return res;
}

const M = lireMigration('087-studio-plafond.sql');
if (process.argv.includes('--prouve')) {
  let tous = true;
  for (const [nom, de, vers] of [['plafond de nombre retiré', 'select count(*) < 1500 and', 'select true and'], ['accès retiré', '\n    and (select public.vrm_acces_ok()) and (select public.vrm_studio_place()));\n\ndrop policy if exists studio_remplacer', '\n    and (select public.vrm_studio_place()));\n\ndrop policy if exists studio_remplacer']]) {
    if (!M.includes(de)) { console.log(`✗ motif « ${nom} » introuvable dans la 087`); process.exit(1); }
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
console.log(`${res.length - rouges}/${res.length} verts${avant ? ' (078 seule, SANS la 087)' : ''}`);
process.exit(rouges ? 1 : 0);
