-- ════════════════════════════════════════════════════════════════════════════
-- 066 (BROUILLON, PAS APPLIQUÉE) — COMMUNAUTÉ : « VEUX-TU M'AJOUTER SUR DISCORD ? »
-- (18 décembre 2026, branche claude/communaute-discord-18dec)
-- ════════════════════════════════════════════════════════════════════════════
-- Julien (18 déc.) : « dans l'onglet communauté, les gens pouvaient se parler.
-- Évite de faire ça. Mets simplement des messages genre "veux-tu m'ajouter sur
-- Discord ?". Et après la personne dit oui ou non. Et après ça propose de
-- s'ajouter sur Discord, si elles habitent à côté. »
--
-- MESURÉ SUR LA VRAIE BASE (18 déc., lecture seule) :
--   · la 018-020 sont appliquées ; la 046 et la 047 (coucous) NE le sont PAS ;
--   · `vrm_communaute_ecrire` est ENCORE exécutable par toute session : l'app ne
--     montre plus de messagerie depuis le 17 nov., mais un appel direct à la base
--     écrit toujours un message libre (2 messages en base, gardés) ;
--   · `vrm_communaute_carte()` rend le pseudo Discord de CHAQUE personne de la
--     carte à tout le monde : une donnée personnelle visible avant tout « oui ».
--
-- CE QUE FAIT CE FICHIER (exige la 018 et la 019 ; rien d'autre) :
--   1. une table `vrm_communaute_demandes_discord` (de, à, état, quand) — AUCUN
--      texte : la demande EST la phrase « Veux-tu m'ajouter sur Discord ? » ;
--      UNE demande par personne et par paire, pour toujours (clé unique) ;
--   2. demander (10 par 24 h glissantes), répondre Oui / Non (seul celui qui la
--      reçoit), lire (reçues en attente, envoyées et leur état, contacts
--      acceptés AVEC le pseudo Discord de l'autre — seulement après le Oui) ;
--   3. bloquer / débloquer une personne de la carte (son pid public) : elle
--      disparaît de ma carte, ses demandes ne m'arrivent plus, elle ne peut plus
--      m'en envoyer (elle reçoit le même refus que « introuvable ») ;
--   4. signaler une personne (raison choisie dans une liste, aucun texte libre),
--      rangé pour le propriétaire (`vrm_communaute_signalements`, 018) ;
--   5. `vrm_communaute_carte()` ne rend PLUS le Discord des autres (le mien
--      seulement) : il ne se voit qu'après un Oui ;
--   6. la messagerie libre est FERMÉE côté base : `vrm_communaute_ecrire`,
--      `_fil`, `_conversations`, `_bloquer(conv)`, `_signaler(conv)` ne sont plus
--      exécutables par les navigateurs. RIEN n'est effacé : les conversations et
--      les messages d'avant restent en base, intacts.
--
-- GARANTIES : RLS activé ET forcé, aucun droit sur la table ; identité tirée du
-- jeton (`auth.uid()`), jamais d'un paramètre ; une personne est désignée par
-- son `pid` PUBLIC de la carte, jamais par son compte ; deux fonctions réservées
-- à la clé de service (le Discord vérifié des contacts acceptés, « Fermer mon
-- compte »). Aucune suppression de données dans ce fichier, sauf le retrait
-- d'un blocage par celui qui l'a posé (son geste « Débloquer »). Rejouable.
--
-- APPLIQUER : Supabase → SQL Editor → coller ce fichier d'un bloc → Run ⇒
-- notice « ESSAI OK : demandes Discord (7 fonctions), messagerie libre fermée ».
-- ════════════════════════════════════════════════════════════════════════════
begin;
set local lock_timeout = '3s';

do $$ begin
  if pg_catalog.to_regclass('public.vrm_communaute_profils') is null
     or pg_catalog.to_regclass('public.vrm_communaute_blocages') is null
     or pg_catalog.to_regclass('public.vrm_communaute_signalements') is null
     or not exists (select 1 from pg_catalog.pg_attribute a where a.attrelid = 'public.vrm_communaute_profils'::regclass and a.attname = 'discord' and not a.attisdropped) then
    raise exception 'vrm_demande_discord_prealable : la 018 (carte) et la 019 (pseudo Discord) doivent être appliquées d''abord — rien n''est installé';
  end if;
end $$;

-- ── 1. LA TABLE : une demande = (de, à, état). Aucun texte. ─────────────────
create table if not exists public.vrm_communaute_demandes_discord (
  id uuid primary key default gen_random_uuid(),
  de uuid not null,
  a uuid not null,
  etat text not null default 'attente',
  cree_le timestamptz not null default now(),
  repondu_le timestamptz,
  constraint vrm_demande_discord_pas_soi check (de <> a),
  constraint vrm_demande_discord_etat check (etat in ('attente', 'oui', 'non')),
  constraint vrm_demande_discord_paire unique (de, a)
);
do $$ declare v text; begin
  select pg_catalog.string_agg(a.attname || ':' || pg_catalog.format_type(a.atttypid, a.atttypmod), ',' order by a.attnum) into v
    from pg_catalog.pg_attribute a where a.attrelid = 'public.vrm_communaute_demandes_discord'::regclass and a.attnum > 0 and not a.attisdropped;
  if v is distinct from 'id:uuid,de:uuid,a:uuid,etat:text,cree_le:timestamp with time zone,repondu_le:timestamp with time zone' then
    raise exception 'vrm_demande_discord_forme : la table existe sous une autre forme (%) — rien n''est installé', v;
  end if;
end $$;
create index if not exists vrm_demande_discord_a on public.vrm_communaute_demandes_discord (a, etat);
create index if not exists vrm_demande_discord_de on public.vrm_communaute_demandes_discord (de, cree_le);
alter table public.vrm_communaute_demandes_discord enable row level security;
alter table public.vrm_communaute_demandes_discord force row level security;
revoke all on public.vrm_communaute_demandes_discord from public, anon, authenticated, service_role;

-- ── 2. AIDE : l'un des deux a bloqué l'autre ────────────────────────────────
create or replace function public.vrm_demande_discord_bloque(p_x uuid, p_y uuid)
returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from public.vrm_communaute_blocages b
                  where (b.qui = p_x and b.bloque = p_y) or (b.qui = p_y and b.bloque = p_x))
$$;

-- ── 3. DEMANDER « Veux-tu m'ajouter sur Discord ? » (son pid public) ─────────
create or replace function public.vrm_communaute_discord_demander(p_pid uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); cible uuid; nouveau uuid;
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('ok', false, 'raison', 'abonnement'); end if;
  if not exists (select 1 from public.vrm_communaute_profils p where p.owner = moi) then
    return jsonb_build_object('ok', false, 'raison', 'invisible');
  end if;
  select p.owner into cible from public.vrm_communaute_profils p where p.pid = p_pid and public.vrm_acces_pour(p.owner);
  if cible is null then return jsonb_build_object('ok', false, 'raison', 'introuvable'); end if;
  if cible = moi then return jsonb_build_object('ok', false, 'raison', 'soi'); end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vrm_demande_discord_de'), pg_catalog.hashtext(moi::text));
  -- Bloqué dans un sens ou l'autre : le MÊME refus que « introuvable » (rien ne trahit le blocage).
  if public.vrm_demande_discord_bloque(moi, cible) then return jsonb_build_object('ok', false, 'raison', 'introuvable'); end if;
  if exists (select 1 from public.vrm_communaute_demandes_discord d where d.de = moi and d.a = cible) then
    return jsonb_build_object('ok', false, 'raison', 'deja');
  end if;
  if exists (select 1 from public.vrm_communaute_demandes_discord d where d.de = cible and d.a = moi) then
    return jsonb_build_object('ok', false, 'raison', 'il-a-demande');
  end if;
  if (select pg_catalog.count(*) from public.vrm_communaute_demandes_discord d
       where d.de = moi and d.cree_le > pg_catalog.now() - interval '24 hours') >= 10 then
    return jsonb_build_object('ok', false, 'raison', 'plafond');
  end if;
  insert into public.vrm_communaute_demandes_discord (de, a) values (moi, cible) returning id into nouveau;
  return jsonb_build_object('ok', true, 'id', nouveau);
end $$;

-- ── 4. RÉPONDRE Oui / Non — seul celui qui l'a REÇUE, une fois ──────────────
create or replace function public.vrm_communaute_discord_repondre(p_id uuid, p_oui boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); n int;
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('ok', false, 'raison', 'abonnement'); end if;
  if p_oui is null then return jsonb_build_object('ok', false, 'raison', 'reponse'); end if;
  update public.vrm_communaute_demandes_discord d
     set etat = case when p_oui then 'oui' else 'non' end, repondu_le = pg_catalog.now()
   where d.id = p_id and d.a = moi and d.etat = 'attente'
     and not public.vrm_demande_discord_bloque(d.de, d.a);
  get diagnostics n = row_count;
  if n = 0 then return jsonb_build_object('ok', false, 'raison', 'demande'); end if;
  return jsonb_build_object('ok', true, 'etat', case when p_oui then 'oui' else 'non' end);
end $$;

-- ── 5. LIRE : reçues (en attente), envoyées (état), contacts (Discord APRÈS le Oui) ──
create or replace function public.vrm_communaute_discord_demandes()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare moi uuid := auth.uid();
begin
  if moi is null then return null; end if;
  if not public.vrm_acces_pour(moi) then return jsonb_build_object('acces', false); end if;
  return jsonb_build_object('acces', true, 'plafond', 10,
    'envoyees24h', (select pg_catalog.count(*) from public.vrm_communaute_demandes_discord d
                     where d.de = moi and d.cree_le > pg_catalog.now() - interval '24 hours'),
    -- Celui qui demande : son pseudo et sa ville de la carte (déjà publics), rien d'autre.
    'recues', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'pid', p.pid, 'pseudo', p.pseudo, 'ville', p.ville, 'le', d.cree_le) order by d.cree_le desc, d.id)
        from public.vrm_communaute_demandes_discord d join public.vrm_communaute_profils p on p.owner = d.de
       where d.a = moi and d.etat = 'attente' and not public.vrm_demande_discord_bloque(d.de, moi)), '[]'::jsonb),
    'envoyees', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'pid', p.pid, 'pseudo', p.pseudo, 'etat', d.etat, 'le', d.cree_le) order by d.cree_le desc, d.id)
        from public.vrm_communaute_demandes_discord d join public.vrm_communaute_profils p on p.owner = d.a
       where d.de = moi and d.etat <> 'oui' and not public.vrm_demande_discord_bloque(d.a, moi)), '[]'::jsonb),
    -- Après le Oui, CHACUN voit le Discord de l'autre (null : il ne l'a pas encore mis).
    'contacts', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'pid', p.pid, 'pseudo', p.pseudo, 'ville', p.ville, 'discord', p.discord, 'le', d.repondu_le) order by d.repondu_le desc, d.id)
        from public.vrm_communaute_demandes_discord d
        join public.vrm_communaute_profils p on p.owner = case when d.de = moi then d.a else d.de end
       where (d.de = moi or d.a = moi) and d.etat = 'oui' and not public.vrm_demande_discord_bloque(d.de, d.a)), '[]'::jsonb),
    'bloques', coalesce((select jsonb_agg(jsonb_build_object('pid', p.pid, 'pseudo', p.pseudo) order by b.le desc)
        from public.vrm_communaute_blocages b join public.vrm_communaute_profils p on p.owner = b.bloque
       where b.qui = moi), '[]'::jsonb),
    -- Les pid à qui un geste a déjà eu lieu (le bouton dit « Demandé » ou « Répondre »).
    'deja', coalesce((select jsonb_agg(distinct p.pid) from public.vrm_communaute_demandes_discord d
        join public.vrm_communaute_profils p on p.owner = case when d.de = moi then d.a else d.de end
       where d.de = moi or d.a = moi), '[]'::jsonb));
end $$;

-- ── 6. BLOQUER / DÉBLOQUER quelqu'un de la carte (son pid public) ────────────
create or replace function public.vrm_communaute_bloquer_pid(p_pid uuid, p_oui boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); cible uuid;
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  select p.owner into cible from public.vrm_communaute_profils p where p.pid = p_pid;
  if cible is null then return jsonb_build_object('ok', false, 'raison', 'introuvable'); end if;
  if cible = moi then return jsonb_build_object('ok', false, 'raison', 'soi'); end if;
  if coalesce(p_oui, true) then
    insert into public.vrm_communaute_blocages (qui, bloque) values (moi, cible) on conflict do nothing;
  else
    delete from public.vrm_communaute_blocages b where b.qui = moi and b.bloque = cible;
  end if;
  return jsonb_build_object('ok', true, 'bloque', coalesce(p_oui, true));
end $$;

-- ── 7. SIGNALER quelqu'un (raison choisie, aucun texte libre) ───────────────
create or replace function public.vrm_communaute_signaler_pid(p_pid uuid, p_raison text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); cible uuid; ps text;
begin
  if moi is null then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  if coalesce(p_raison, '') not in ('insulte', 'spam', 'arnaque', 'autre') then return jsonb_build_object('ok', false, 'raison', 'motif'); end if;
  select p.owner, p.pseudo into cible, ps from public.vrm_communaute_profils p where p.pid = p_pid;
  if cible is null then return jsonb_build_object('ok', false, 'raison', 'introuvable'); end if;
  if cible = moi then return jsonb_build_object('ok', false, 'raison', 'soi'); end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vrm_signaler_pid'), pg_catalog.hashtext(moi::text));
  if (select pg_catalog.count(*) from public.vrm_communaute_signalements s where s.par = moi and s.le > pg_catalog.now() - interval '24 hours') >= 20 then
    return jsonb_build_object('ok', false, 'raison', 'plafond');
  end if;
  if exists (select 1 from public.vrm_communaute_signalements s where s.par = moi and s.contre = cible and s.le > pg_catalog.now() - interval '24 hours') then
    return jsonb_build_object('ok', true, 'deja', true, 'pseudo', ps);
  end if;
  insert into public.vrm_communaute_signalements (par, contre, conv, raison) values (moi, cible, null, p_raison);
  return jsonb_build_object('ok', true, 'pseudo', ps);
end $$;

-- ── 8. RÉSERVÉ À LA ROUTE DE VRM (clé de service) ───────────────────────────
-- Les contacts acceptés de p_a : { id de la demande, de = l'AUTRE compte } — la route
-- y ajoute le profil Discord VÉRIFIÉ (relié par « Se connecter avec Discord ») pour
-- le bouton « Ouvrir dans Discord ». Jamais rendu au navigateur tel quel.
create or replace function public.vrm_communaute_discord_ouverts(p_a uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'de', case when d.de = p_a then d.a else d.de end)), '[]'::jsonb)
    from public.vrm_communaute_demandes_discord d
   where (d.de = p_a or d.a = p_a) and d.etat = 'oui' and not public.vrm_demande_discord_bloque(d.de, d.a)
$$;
-- « Fermer mon compte » : les demandes sont DÉTACHÉES (le compte remplacé par un
-- identifiant au hasard), jamais effacées.
create or replace function public.vrm_communaute_discord_effacer(p_owner uuid)
returns integer language plpgsql volatile security definer set search_path = '' as $$
declare n integer := 0; k integer;
begin
  if p_owner is null then return 0; end if;
  update public.vrm_communaute_demandes_discord d set de = pg_catalog.gen_random_uuid() where d.de = p_owner; get diagnostics k = row_count; n := n + k;
  update public.vrm_communaute_demandes_discord d set a = pg_catalog.gen_random_uuid() where d.a = p_owner; get diagnostics k = row_count; n := n + k;
  return n;
end $$;

-- ── 9. LA CARTE : le Discord des AUTRES n'est plus rendu (seulement le mien) ─
-- Même définition que la 020 (relue sur la vraie base le 18 déc.), une seule
-- différence : `'discord', case when p.owner = auth.uid() then p.discord end`.
create or replace function public.vrm_communaute_carte()
returns jsonb language sql stable security definer set search_path = '' as $$
  select case
    when auth.uid() is null then null
    when not public.vrm_acces_pour(auth.uid()) then jsonb_build_object('acces', false)
    else jsonb_build_object('acces', true,
      'moi', (select jsonb_build_object('pid', p.pid, 'pseudo', p.pseudo, 'ville', p.ville, 'pays', p.pays, 'lat', p.lat, 'lon', p.lon, 'depuis', p.cree_le,
                                        'discord', p.discord, 'classement', p.classement)
                from public.vrm_communaute_profils p where p.owner = auth.uid()),
      'profils', coalesce((select jsonb_agg(jsonb_build_object('pid', p.pid, 'pseudo', p.pseudo, 'ville', p.ville, 'pays', p.pays,
                     'lat', p.lat, 'lon', p.lon, 'moi', p.owner = auth.uid(),
                     'discord', case when p.owner = auth.uid() then p.discord end,
                     'premier', not exists (select 1 from public.vrm_communaute_profils q
                                             where q.pays = p.pays and pg_catalog.lower(q.ville) = pg_catalog.lower(p.ville)
                                               and (q.cree_le < p.cree_le or (q.cree_le = p.cree_le and q.pid < p.pid))))
                     order by p.cree_le, p.pid)
                   from public.vrm_communaute_profils p
                  where (p.owner = auth.uid() or public.vrm_acces_pour(p.owner))
                    and not exists (select 1 from public.vrm_communaute_blocages b where b.qui = auth.uid() and b.bloque = p.owner)), '[]'::jsonb),
      'groupes', coalesce((select jsonb_agg(jsonb_build_object('id', gr.id, 'nom', gr.nom, 'code', gr.code, 'createur', gr.cree_par is not distinct from m.pid,
                     'membres', coalesce((select jsonb_agg(p.pid order by p.cree_le, p.pid)
                                            from public.vrm_communaute_membres g join public.vrm_communaute_profils p on p.pid = g.pid
                                           where g.groupe = gr.id and g.quitte_le is null
                                             and (p.owner = auth.uid() or public.vrm_acces_pour(p.owner))
                                             and not exists (select 1 from public.vrm_communaute_blocages b where b.qui = auth.uid() and b.bloque = p.owner)), '[]'::jsonb))
                     order by m.rejoint_le, gr.id)
                   from public.vrm_communaute_membres m join public.vrm_communaute_groupes gr on gr.id = m.groupe
                  where m.pid = (select q.pid from public.vrm_communaute_profils q where q.owner = auth.uid()) and m.quitte_le is null), '[]'::jsonb))
  end
$$;

-- ── 10. LES DROITS ───────────────────────────────────────────────────────────
revoke all on function public.vrm_demande_discord_bloque(uuid, uuid) from public, anon, authenticated, service_role;
revoke all on function public.vrm_communaute_discord_demander(uuid) from public, anon, authenticated, service_role;
revoke all on function public.vrm_communaute_discord_repondre(uuid, boolean) from public, anon, authenticated, service_role;
revoke all on function public.vrm_communaute_discord_demandes() from public, anon, authenticated, service_role;
revoke all on function public.vrm_communaute_bloquer_pid(uuid, boolean) from public, anon, authenticated, service_role;
revoke all on function public.vrm_communaute_signaler_pid(uuid, text) from public, anon, authenticated, service_role;
revoke all on function public.vrm_communaute_discord_ouverts(uuid) from public, anon, authenticated, service_role;
revoke all on function public.vrm_communaute_discord_effacer(uuid) from public, anon, authenticated, service_role;
grant execute on function public.vrm_communaute_discord_demander(uuid) to authenticated;
grant execute on function public.vrm_communaute_discord_repondre(uuid, boolean) to authenticated;
grant execute on function public.vrm_communaute_discord_demandes() to authenticated;
grant execute on function public.vrm_communaute_bloquer_pid(uuid, boolean) to authenticated;
grant execute on function public.vrm_communaute_signaler_pid(uuid, text) to authenticated;
grant execute on function public.vrm_communaute_discord_ouverts(uuid) to service_role;
grant execute on function public.vrm_communaute_discord_effacer(uuid) to service_role;
-- La messagerie libre (018) est FERMÉE : plus aucun navigateur n'écrit ni ne lit
-- un message. L'historique reste en base, intact (aucune ligne touchée).
revoke all on function public.vrm_communaute_ecrire(uuid, text) from public, anon, authenticated;
revoke all on function public.vrm_communaute_fil(uuid) from public, anon, authenticated;
revoke all on function public.vrm_communaute_conversations() from public, anon, authenticated;
revoke all on function public.vrm_communaute_bloquer(uuid, boolean) from public, anon, authenticated;
revoke all on function public.vrm_communaute_signaler(uuid, text) from public, anon, authenticated;

-- ── 11. L'ESSAI ──────────────────────────────────────────────────────────────
do $e$ declare n int; begin
  select pg_catalog.count(*) into n from pg_catalog.pg_proc p join pg_catalog.pg_namespace s on s.oid = p.pronamespace
   where s.nspname = 'public' and p.proname in ('vrm_communaute_discord_demander', 'vrm_communaute_discord_repondre', 'vrm_communaute_discord_demandes',
     'vrm_communaute_bloquer_pid', 'vrm_communaute_signaler_pid', 'vrm_communaute_discord_ouverts', 'vrm_communaute_discord_effacer');
  if n <> 7 then raise exception 'vrm_demande_discord_essai : % fonctions sur 7', n; end if;
  if pg_catalog.has_function_privilege('authenticated', 'public.vrm_communaute_ecrire(uuid, text)', 'execute') then
    raise exception 'vrm_demande_discord_essai : un navigateur peut encore écrire un message libre';
  end if;
  if pg_catalog.has_function_privilege('authenticated', 'public.vrm_communaute_discord_ouverts(uuid)', 'execute') then
    raise exception 'vrm_demande_discord_essai : la fonction de la route est ouverte aux navigateurs';
  end if;
  raise notice 'ESSAI OK : demandes Discord (7 fonctions), messagerie libre fermée, l''historique gardé';
end $e$;

commit;
