-- ════════════════════════════════════════════════════════════════════════════
-- 068 — COMMUNAUTÉ : LE PALMARÈS PAR CRITÈRE (18 déc. 2026) — BROUILLON, PAS APPLIQUÉ
-- ════════════════════════════════════════════════════════════════════════════
-- Julien (18 déc.) : « classer les meilleurs vendeurs en termes de mois, de jours,
-- de meilleurs paniers moyens, même en termes d'achat : lequel achète le plus,
-- lequel achète le plus cher en panier moyen ».
--
-- Demande : 018, 019, 020 (en production). NE DEMANDE NI LA 066 NI LA 067 :
-- la sonnerie d'une demande Discord (§5) regarde si la table de la 066 existe
-- et ne rend rien sinon.
--
-- LES SIX CRITÈRES (`vrm_communaute_palmares(p_periode, p_critere, p_groupe)`) :
--   ventes        nombre de ventes Vinted de la période (la règle de la 019) ;
--   vendu         somme des prix de ces ventes, en euros ;
--   panier_vente  vendu ÷ ventes au prix lu ;
--   achats        nombre d'achats Vinted de la période ;
--   depense       somme des prix de ces achats ;
--   panier_achat  dépense ÷ achats au prix lu.
-- LA RÈGLE DE COMPTAGE est celle de la 019 (comptes liés au membre et pas mis de
-- côté, motifs d'annulation écartés, jour de la commande au fuseau de Paris, une
-- transaction une fois), pour les ventes (`_orders_sold`) ET les achats
-- (`_orders_purchased`, même forme mesurée le 18 déc. : `price {amount,
-- currency_code}`, `date`, `transaction_id`).
-- UN PRIX PAS LU N'EST JAMAIS 0 : une commande au prix illisible, négatif ou dans
-- une autre devise compte dans le NOMBRE, pas dans la somme ; elle est rendue
-- dans `manque` (l'écran dit « au moins »). Une moyenne sans aucun prix lu est
-- NULL (« — »), jamais 0 ; un membre à NULL n'a pas de rang.
--
-- OPT-IN, DEUX MARCHES :
--   1. le classement (019) : on n'y figure que si on l'a activé — il ne montre
--      que le NOMBRE DE VENTES, comme avant ;
--   2. « Partager mes montants et mes achats » (`vrm_communaute_partage`) :
--      DÉFAUT NON. Sans lui, un membre n'apparaît dans AUCUN des cinq autres
--      critères ; ils sont comptés dans `masques` (l'écran le dit).
-- Ce que les autres voient : rang, pseudo, ville, pays, la valeur, le nombre,
-- `manque`, le `pid` public — jamais l'identifiant du compte.
-- Dans un groupe (020) : les membres actifs du groupe, la même double marche.
-- « Fermer mon compte » : la ligne de partage part avec la ligne de la carte
-- (clé étrangère en cascade sur `vrm_communaute_profils`).
--
-- Additif et rejouable : `create table if not exists`, `create or replace`.
-- Aucun DROP, aucune suppression.
-- ════════════════════════════════════════════════════════════════════════════
begin;
set local lock_timeout = '3s';

do $$ begin
  if pg_catalog.to_regprocedure('public.vrm_communaute_classement_calc(text,uuid)') is null
     or pg_catalog.to_regclass('public.vrm_communaute_membres') is null then
    raise exception 'vrm_palmares : la 019 et la 020 doivent être installées avant — rien n''est installé';
  end if;
end $$;

-- ── 1. LE PARTAGE DES MONTANTS ET DES ACHATS (défaut : non) ─────────────────
create table if not exists public.vrm_communaute_partage (
  owner uuid primary key references public.vrm_communaute_profils (owner) on delete cascade,
  oui boolean not null default false,
  maj_le timestamptz not null default pg_catalog.now()
);
alter table public.vrm_communaute_partage enable row level security;
alter table public.vrm_communaute_partage force row level security;
revoke all on public.vrm_communaute_partage from public, anon, authenticated, service_role;

create or replace function public.vrm_communaute_partage(p_oui boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid();
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('ok', false, 'raison', 'abonnement'); end if;
  if coalesce(p_oui, false) and not exists (select 1 from public.vrm_communaute_profils p where p.owner = moi and p.classement) then
    return jsonb_build_object('ok', false, 'raison', 'classement-dabord');
  end if;
  if not exists (select 1 from public.vrm_communaute_profils p where p.owner = moi) then
    return jsonb_build_object('ok', false, 'raison', 'invisible');
  end if;
  insert into public.vrm_communaute_partage (owner, oui, maj_le) values (moi, coalesce(p_oui, false), pg_catalog.now())
    on conflict (owner) do update set oui = excluded.oui, maj_le = excluded.maj_le;
  return jsonb_build_object('ok', true, 'partage', coalesce(p_oui, false));
end $$;

-- ── 2. LE PRIX LU D'UNE COMMANDE (NULL = pas lu, jamais 0) ───────────────────
create or replace function public.vrm_palmares_prix(p jsonb)
returns numeric language plpgsql immutable set search_path = '' as $$
declare t text; c text;
begin
  if p is null or pg_catalog.jsonb_typeof(p) = 'null' then return null; end if;
  if pg_catalog.jsonb_typeof(p) = 'object' then
    c := pg_catalog.upper(pg_catalog.btrim(coalesce(p ->> 'currency_code', '')));
    if c <> '' and c <> 'EUR' then return null; end if;
    t := coalesce(p ->> 'amount', p ->> 'value');
  elsif pg_catalog.jsonb_typeof(p) in ('string', 'number') then
    t := p #>> '{}';
  else
    return null;
  end if;
  t := pg_catalog.btrim(coalesce(t, ''));
  if t !~ '^\d{1,7}([.,]\d{1,4})?$' then return null; end if;
  return pg_catalog.replace(t, ',', '.')::numeric;
end $$;

-- ── 3. LE PALMARÈS ──────────────────────────────────────────────────────────
create or replace function public.vrm_communaute_palmares(p_periode text, p_critere text, p_groupe uuid default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  moi uuid := auth.uid();
  per text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_periode, '')));
  cr text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_critere, '')));
  ici timestamp := pg_catalog.now() at time zone 'Europe/Paris';
  d timestamp; f timestamp; deb timestamptz; fin timestamptz;
  sorte text; montants boolean;
  r jsonb;
begin
  if moi is null then return null; end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('acces', false); end if;
  if per = 'jour' then d := pg_catalog.date_trunc('day', ici); f := d + interval '1 day';
  elsif per = 'semaine' then d := pg_catalog.date_trunc('week', ici); f := d + interval '7 days';
  elsif per = 'mois' then d := pg_catalog.date_trunc('month', ici); f := d + interval '1 month';
  elsif per = 'annee' then d := pg_catalog.date_trunc('year', ici); f := d + interval '1 year';
  else return jsonb_build_object('acces', true, 'erreur', 'periode');
  end if;
  if cr not in ('ventes', 'vendu', 'panier_vente', 'achats', 'depense', 'panier_achat') then
    return jsonb_build_object('acces', true, 'erreur', 'critere');
  end if;
  if p_groupe is not null and not exists (select 1 from public.vrm_communaute_membres m join public.vrm_communaute_profils p on p.pid = m.pid
                  where m.groupe = p_groupe and p.owner = moi and m.quitte_le is null) then
    return jsonb_build_object('acces', true, 'erreur', 'groupe');
  end if;
  sorte := case when cr in ('ventes', 'vendu', 'panier_vente') then 'sold' else 'purchased' end;
  montants := cr <> 'ventes';   -- tout critère autre que le nombre de ventes demande le PARTAGE
  deb := d at time zone 'Europe/Paris';
  fin := f at time zone 'Europe/Paris';
  with membres as (
    select p.owner, p.pid, p.pseudo, p.ville, p.pays, p.cree_le,
           coalesce((select s.oui from public.vrm_communaute_partage s where s.owner = p.owner), false) partage
      from public.vrm_communaute_profils p
     where (p.owner = moi or public.vrm_acces_pour(p.owner))
       and case when p_groupe is null then p.classement
                else exists (select 1 from public.vrm_communaute_membres g
                              where g.groupe = p_groupe and g.pid = p.pid and g.quitte_le is null) end
  ), retenus as (
    select m.* from membres m where not montants or m.partage
  ), commandes as (
    select distinct on (m.owner, x.tx) m.owner, x.tx, public.vrm_palmares_prix(x.prix) eur
      from retenus m
      cross join lateral (
        select coalesce(e.v ->> 'transaction_id', e.v ->> 'id') tx,
               public.vrm_communaute_ts(e.v ->> 'date') t,
               coalesce(e.v ->> 'status', '') s,
               e.v -> 'price' prix
          from public.vinted_accounts va
          join public.app_data a on a.owner = m.owner and a.id = 'harvest_' || va.vinted_user_id || '_orders_' || sorte
          cross join lateral pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(a.data -> 'payload' -> 'my_orders') = 'array'
                                                                  then a.data -> 'payload' -> 'my_orders' else '[]'::jsonb end) e(v)
         where va.owner = m.owner
           and not exists (select 1 from public.app_data h
                            where h.owner = m.owner and h.id = 'main'
                              and pg_catalog.jsonb_typeof(h.data -> 'vinted_accounts_hidden') = 'array'
                              and (h.data -> 'vinted_accounts_hidden') ? va.vinted_user_id)
      ) x
     where x.tx is not null and x.t >= deb and x.t < fin
       and x.s !~* '(annul|cancel|refus|rembours|retour|suspend|paiement\s+a\s+[ée]chou|[ée]chec\s+du\s+paiement)'
     order by m.owner, x.tx, public.vrm_palmares_prix(x.prix) nulls last
  ), totaux as (
    select m.*,
           (select pg_catalog.count(*) from commandes c where c.owner = m.owner) nb,
           (select pg_catalog.count(c.eur) from commandes c where c.owner = m.owner) lus,
           (select pg_catalog.sum(c.eur) from commandes c where c.owner = m.owner) somme
      from retenus m
  ), valeurs as (
    select t.*, t.nb - t.lus manque,
           case cr when 'ventes' then t.nb::numeric
                   when 'achats' then t.nb::numeric
                   when 'vendu' then case when t.nb = 0 then 0 when t.lus = 0 then null else pg_catalog.round(t.somme, 2) end
                   when 'depense' then case when t.nb = 0 then 0 when t.lus = 0 then null else pg_catalog.round(t.somme, 2) end
                   else case when t.lus = 0 then null else pg_catalog.round(t.somme / t.lus, 2) end end valeur
      from totaux t
  ), rangs as (
    select v.*, case when v.valeur is null then null
                     else pg_catalog.rank() over (partition by v.valeur is null order by v.valeur desc) end rang
      from valeurs v
  )
  select jsonb_build_object('acces', true, 'periode', per, 'critere', cr, 'debut', deb, 'fin', fin, 'groupe', p_groupe,
      'visible', exists (select 1 from public.vrm_communaute_profils p where p.owner = moi),
      'inscrit', exists (select 1 from public.vrm_communaute_profils p where p.owner = moi and p.classement),
      'partage', coalesce((select s.oui from public.vrm_communaute_partage s where s.owner = moi), false),
      'n', (select pg_catalog.count(*) from rangs),
      'masques', case when montants then (select pg_catalog.count(*) from membres m where not m.partage) else 0 end,
      'moi', (select jsonb_build_object('rang', z.rang, 'valeur', z.valeur, 'nb', z.nb, 'manque', z.manque) from rangs z where z.owner = moi),
      'lignes', coalesce((select jsonb_agg(jsonb_build_object('rang', z.rang, 'pid', z.pid, 'pseudo', z.pseudo, 'ville', z.ville, 'pays', z.pays,
                                   'valeur', z.valeur, 'nb', z.nb, 'manque', z.manque, 'moi', z.owner = moi)
                                   order by z.rang nulls last, z.cree_le, z.pid)
                           from rangs z
                          where (z.rang is null or z.rang <= 100 or z.owner = moi)
                            and not exists (select 1 from public.vrm_communaute_blocages b where b.qui = moi and b.bloque = z.owner)), '[]'::jsonb))
    into r;
  return r;
end $$;

-- ── 4. QUI SONNER POUR UNE DEMANDE DISCORD (clé de service seulement) ────────
-- La route l'appelle APRÈS une demande réussie, avec l'identité VÉRIFIÉE de
-- celui qui demande. Rend `{a}` (celui qui la reçoit) seulement pour une demande
-- de lui, en attente, de moins de 2 minutes ; rien sans la table de la 066.
create or replace function public.vrm_communaute_discord_a_sonner(p_demande uuid, p_de uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare cible uuid;
begin
  if p_demande is null or p_de is null or pg_catalog.to_regclass('public.vrm_communaute_demandes_discord') is null then return null; end if;
  execute 'select d.a from public.vrm_communaute_demandes_discord d
            where d.id = $1 and d.de = $2 and d.etat = ''attente'' and d.cree_le > pg_catalog.now() - interval ''2 minutes'''
     into cible using p_demande, p_de;
  if cible is null or cible = p_de then return null; end if;
  return jsonb_build_object('a', cible);
end $$;

revoke all on function public.vrm_communaute_partage(boolean) from public, anon, authenticated, service_role;
revoke all on function public.vrm_palmares_prix(jsonb) from public, anon, authenticated, service_role;
revoke all on function public.vrm_communaute_palmares(text, text, uuid) from public, anon, authenticated, service_role;
revoke all on function public.vrm_communaute_discord_a_sonner(uuid, uuid) from public, anon, authenticated, service_role;
grant execute on function public.vrm_communaute_partage(boolean) to authenticated;
grant execute on function public.vrm_communaute_palmares(text, text, uuid) to authenticated;
grant execute on function public.vrm_communaute_discord_a_sonner(uuid, uuid) to service_role;

-- ── 5. ESSAI ─────────────────────────────────────────────────────────────────
do $$ begin
  if pg_catalog.has_function_privilege('authenticated', 'public.vrm_communaute_discord_a_sonner(uuid, uuid)', 'execute')
     or pg_catalog.has_function_privilege('anon', 'public.vrm_communaute_palmares(text, text, uuid)', 'execute') then
    raise exception 'vrm_palmares : droits trop larges — rien n''est installé';
  end if;
  raise notice 'ESSAI OK : palmarès (6 critères, partage des montants opt-in), sonnerie des demandes Discord';
end $$;

commit;
