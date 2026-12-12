-- ════════════════════════════════════════════════════════════════════════════
-- 062 — L'ACCÈS OFFERT AUX TESTEURS (12 décembre 2026)
--       ÉCRITE, PAS APPLIQUÉE : geste de Julien (pas à pas dans
--       docs/passation/2026-12-12-beta-testeurs.md §4).
-- ════════════════════════════════════════════════════════════════════════════
-- Julien (12 déc.) : Stripe sera branché PLUS TARD, des testeurs utilisent VRM
-- maintenant. Il doit pouvoir leur offrir l'accès complet (niveau Pro) jusqu'à
-- une date, et le leur retirer, lui-même, sans terminal.
--
-- ⚠️ POURQUOI UNE TABLE À PART (comme `abonnements`, 005) : un vendeur ÉCRIT ses
--    lignes de app_data. Un drapeau « offert » rangé là, il se le poserait depuis
--    la console du navigateur. Ici : RLS activée ET forcée, AUCUNE politique,
--    aucun droit pour anon ni authenticated ⇒ ni lecture ni écriture depuis un
--    navigateur. Seule la clé de service (api/compte.js `mode=acces-offerts`,
--    après avoir vérifié que la session est celle du PROPRIÉTAIRE) appelle les
--    trois fonctions ci-dessous, réservées à `service_role`.
--
-- ⚠️ LA RÈGLE D'ACCÈS RESTE EN UN SEUL ENDROIT (006, `vrm_acces_pour`) : on y
--    AJOUTE une source — « un accès offert, non retiré, pas encore échu » — à
--    côté de Stripe. Tout ce qui lit la règle suit sans autre changement :
--    la base (politiques restrictives `abonnement_requis`), l'app (`vrm_acces`),
--    le serveur (notifications, widget) et l'extension (`rpc/vrm_acces`).
--    Échu ou retiré ⇒ la règle redevient celle de tout le monde (l'aperçu si
--    l'abonnement est obligatoire). Rien n'est supprimé, ni ici ni ailleurs.
--
-- ⚠️ Un accès se donne à un COMPTE VRM existant (son identifiant), jamais à une
--    adresse en attente : tant que la confirmation des e-mails n'est pas
--    obligatoire chez Supabase, n'importe qui pourrait s'inscrire avec
--    l'adresse d'un testeur avant lui.
--
-- Additif : une table neuve, trois fonctions neuves, `vrm_acces_pour` et
-- `vrm_acces` réécrites À L'IDENTIQUE plus la nouvelle source (lecture comprise,
-- 027). Aucune donnée existante touchée, aucun DROP. Se rejoue sans erreur.
-- Retour arrière : réappliquer `vrm_acces_pour` de la 006 et `vrm_acces` de la
-- 027 (la table peut rester, elle ne sert plus à rien).
-- ════════════════════════════════════════════════════════════════════════════

create table if not exists public.acces_offerts (
  owner      uuid primary key references auth.users(id) on delete cascade,
  jusqu_au   timestamptz not null,                 -- l'accès vaut jusqu'à cet instant (exclu)
  note       text check (note is null or char_length(note) <= 80),
  offert_le  timestamptz not null default now(),
  revoque_le timestamptz                           -- non nul = retiré par Julien
);

alter table public.acces_offerts enable row level security;
alter table public.acces_offerts force row level security;
revoke all on public.acces_offerts from public, anon, authenticated;

-- ── LA RÈGLE (006), avec la source « offert » ────────────────────────────────
create or replace function public.vrm_acces_pour(u uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.vrm_regle_acces(
    coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'abonnement_obligatoire'), '0') = '1',
    u is not null and u::text = coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'proprietaire'), ''),
    (select a.statut from public.abonnements a where a.owner = u),
    (select a.impaye_depuis from public.abonnements a where a.owner = u))
  or exists (select 1 from public.acces_offerts o
              where o.owner = u and o.revoque_le is null and o.jusqu_au > now())
$$;
revoke all on function public.vrm_acces_pour(uuid) from public, anon, authenticated;
grant execute on function public.vrm_acces_pour(uuid) to service_role;

-- Ce que l'app et l'extension lisent (027 + `offert_jusqu_au` : SA date, à lui seul).
create or replace function public.vrm_acces()
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'obligatoire', coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'abonnement_obligatoire'), '0') = '1',
    'proprietaire', auth.uid() is not null and auth.uid()::text = coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'proprietaire'), ''),
    'acces', public.vrm_acces_pour(auth.uid()),
    'lecture', true,
    'offert_jusqu_au', (select o.jusqu_au from public.acces_offerts o
                         where o.owner = auth.uid() and o.revoque_le is null and o.jusqu_au > now()))
$$;
revoke all on function public.vrm_acces() from public, anon;
grant execute on function public.vrm_acces() to authenticated, service_role;

-- ── LES GESTES DE JULIEN (clé de service seule) ──────────────────────────────
-- Offrir (ou prolonger, ou rendre après un retrait) : l'adresse d'un compte VRM
-- EXISTANT. Rend { ok, raison? }. Raisons : adresse · date · inconnu · proprietaire.
create or replace function public.vrm_offrir_acces(p_email text, p_jusqu_au timestamptz, p_note text default null)
returns json language plpgsql volatile security definer set search_path = '' as $$
declare
  e text := lower(btrim(coalesce(p_email, '')));
  n integer;
  u uuid;
begin
  if e = '' or char_length(e) > 254 or position('@' in e) < 2 then
    return json_build_object('ok', false, 'raison', 'adresse');
  end if;
  if p_jusqu_au is null or p_jusqu_au <= now() or p_jusqu_au > now() + interval '400 days' then
    return json_build_object('ok', false, 'raison', 'date');
  end if;
  select count(*), min(x.id::text)::uuid into n, u from auth.users x where lower(x.email) = e;
  if n <> 1 then
    return json_build_object('ok', false, 'raison', 'inconnu');
  end if;
  if u::text = coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'proprietaire'), '') then
    return json_build_object('ok', false, 'raison', 'proprietaire');
  end if;
  insert into public.acces_offerts (owner, jusqu_au, note, offert_le, revoque_le)
  values (u, p_jusqu_au, nullif(left(btrim(coalesce(p_note, '')), 80), ''), now(), null)
  on conflict (owner) do update
    set jusqu_au = excluded.jusqu_au, note = excluded.note, offert_le = now(), revoque_le = null;
  return json_build_object('ok', true, 'owner', u);
end $$;

-- Retirer : l'accès s'arrête tout de suite ; la ligne reste (date du retrait).
create or replace function public.vrm_retirer_acces(p_owner uuid)
returns json language sql volatile security definer set search_path = '' as $$
  with m as (
    update public.acces_offerts set revoque_le = now()
     where owner = p_owner and revoque_le is null
    returning owner)
  select json_build_object('ok', true, 'retire', (select count(*) from m))
$$;

-- La liste de Julien : chaque testeur, son adresse (il l'a tapée), sa date, son état.
create or replace function public.vrm_acces_offerts_liste()
returns table (owner uuid, email text, jusqu_au timestamptz, note text, offert_le timestamptz, revoque_le timestamptz, actif boolean)
language sql stable security definer set search_path = '' as $$
  select o.owner, x.email::text, o.jusqu_au, o.note, o.offert_le, o.revoque_le,
         (o.revoque_le is null and o.jusqu_au > now())
    from public.acces_offerts o
    left join auth.users x on x.id = o.owner
   order by (o.revoque_le is null and o.jusqu_au > now()) desc, o.jusqu_au desc
   limit 500
$$;

revoke all on function public.vrm_offrir_acces(text, timestamptz, text) from public, anon, authenticated;
revoke all on function public.vrm_retirer_acces(uuid) from public, anon, authenticated;
revoke all on function public.vrm_acces_offerts_liste() from public, anon, authenticated;
grant execute on function public.vrm_offrir_acces(text, timestamptz, text) to service_role;
grant execute on function public.vrm_retirer_acces(uuid) to service_role;
grant execute on function public.vrm_acces_offerts_liste() to service_role;

-- PostgREST relit le schéma (sinon les fonctions restent « inconnues » quelques minutes).
notify pgrst, 'reload schema';
