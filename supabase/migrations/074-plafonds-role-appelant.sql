-- ═══════════════════════════════════════════════════════════════════════════
-- 074 — CORRECTIF DES PLAFONDS DE LA 068 : le test du rôle de l'appelant (23 décembre 2026)
--       ÉCRITE, PAS APPLIQUÉE (geste de Julien ou du coordinateur : Supabase → SQL Editor → coller ce fichier → Run).
--       Banc : scripts/audit-074-plafonds-role.cjs (Postgres jetable, la 068 puis la 074).
-- ═══════════════════════════════════════════════════════════════════════════
-- EN CLAIR :
--   `vrm_plafonds_app_data()` (068, §3) ne juge que les écritures d'un navigateur. Elle reconnaît maintenant le
--   navigateur par le réglage `role` de la transaction (`current_setting('role', true) = 'authenticated'`, ce que pose
--   PostgREST). Le reste de la fonction est recopié tel quel de la 068 (mêmes nombres : 16 Mo, 3 000 écritures/heure ;
--   propriétaire de l'installation, serveur et comptes sans accès toujours libres) ; le déclencheur n'est pas touché.
--   Et UN décompte par écriture réelle : un upsert en conflit passait par BEFORE INSERT puis BEFORE UPDATE et comptait
--   pour deux (mesuré au banc) ; la branche INSERT laisse passer quand la ligne existe déjà, la branche UPDATE juge.
--   C'est une correction du comptage, pas une hausse : le plafond reste 3 000 écritures par heure.
--   Une seule instruction : `create or replace function`. Ni DROP, ni DELETE ; rejouable ; aucune donnée touchée.
-- ANNULER : recoller la §3 de 068-gratuits-legers.sql (la fonction seule).
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function public.vrm_plafonds_app_data()
returns trigger language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); v int;
begin
  -- Le rôle de l'APPELANT (PostgREST pose `set local role authenticated`) : dans une fonction SECURITY DEFINER,
  -- `current_user` vaut le propriétaire de la fonction, jamais `authenticated`.
  if coalesce(pg_catalog.current_setting('role', true), '') <> 'authenticated' or u is null then return new; end if;   -- serveur, migrations : libres
  if u::text = coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'proprietaire'), '') then return new; end if;
  if not public.vrm_acces_pour(u) then return new; end if;                                  -- la RLS refusera de toute façon
  -- UN décompte par écriture réelle : un upsert en conflit (insert … on conflict do update) passe par BEFORE INSERT
  -- PUIS BEFORE UPDATE ; la ligne existe déjà ⇒ la branche INSERT laisse passer, la branche UPDATE juge (taille, débit).
  if tg_op = 'INSERT' and exists (select 1 from public.app_data a where a.owner = new.owner and a.id = new.id) then return new; end if;
  if pg_catalog.octet_length(new.data::text) > 16 * 1024 * 1024 then
    raise exception using errcode = 'P0001', message = 'vrm_plafond_taille',
      detail = 'Cette ligne dépasse 16 Mo : elle n''a pas été enregistrée, celle d''avant reste.',
      hint = 'Rien n''est perdu : l''extension la garde et la relira chez Vinted. Écris au support si ça revient.';
  end if;
  v := public.vrm_ecritures_prendre(u, 1, 3000);
  if v < 0 then
    raise exception using errcode = 'P0001', message = 'vrm_plafond_ecritures',
      detail = 'Plus de 3 000 enregistrements dans l''heure : celui-ci attend.',
      hint = 'Rien n''est perdu : l''extension renverra dans un moment.';
  end if;
  return new;
end $$;
revoke all on function public.vrm_plafonds_app_data() from public, anon, authenticated;
