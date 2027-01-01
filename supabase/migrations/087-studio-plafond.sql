-- ════════════════════════════════════════════════════════════════════════════
-- 087 — STUDIO PHOTO : UN PLAFOND PAR DOSSIER, ET L'ACCÈS EXIGÉ (29 déc., revue sécurité v18 — API4)
-- ════════════════════════════════════════════════════════════════════════════
-- ⚠️ PROPOSÉE, PAS APPLIQUÉE. Supabase → SQL Editor → coller ce fichier → Run, à une heure calme (geste de Julien).
--
-- EN CLAIR. Les politiques de la 078 laissent tout compte connecté téléverser dans `studio/<son uid>/…` autant de
-- fichiers qu'il veut (5 Mo chacun) : un compte créé à la volée remplit le stockage du projet. Cette migration remplace
-- les politiques d'AJOUT et de REMPLACEMENT (lecture et effacement ne changent pas) :
--   · `vrm_acces_ok()` exigé (la même porte que app_data : sans abonnement quand il est obligatoire, rien ne s'ajoute) ;
--   · au plus 1 500 fichiers et 1 Go dans SON dossier (`vrm_studio_place()`, lue sous le propriétaire de la fonction :
--     elle ne compte QUE le dossier de l'appelant, jamais celui d'un autre, et ne rend qu'un oui/non).
-- Au-delà, Supabase refuse l'envoi (403) et l'app range la photo dans la base comme avant le seau (src/studioStockage.js).
-- Prouvé sur un Postgres jetable : node scripts/audit-087-studio-plafond.cjs (--avant : la 078 seule ⇒ ROUGE ;
-- --prouve : le plafond retiré ⇒ ROUGE).
--
-- ANNULER : rejouer les deux `create policy` de la 078 (studio_ajout_vendeur, studio_remplacer_vendeur) ;
--   drop function if exists public.vrm_studio_place();
-- ════════════════════════════════════════════════════════════════════════════

set lock_timeout = '3s';

begin;

create or replace function public.vrm_studio_place()
returns boolean language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is not null and (
    select count(*) < 1500 and coalesce(sum(coalesce((o.metadata ->> 'size')::bigint, 0)), 0) < 1024::bigint * 1024 * 1024
      from storage.objects o
     where o.bucket_id = 'studio' and (storage.foldername(o.name))[1] = (select auth.uid())::text)
$$;
revoke all on function public.vrm_studio_place() from public, anon;
grant execute on function public.vrm_studio_place() to authenticated, service_role;

drop policy if exists studio_ajout_vendeur on storage.objects;
create policy studio_ajout_vendeur on storage.objects
  for insert to authenticated
  with check (bucket_id = 'studio' and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.vrm_acces_ok()) and (select public.vrm_studio_place()));

drop policy if exists studio_remplacer_vendeur on storage.objects;
create policy studio_remplacer_vendeur on storage.objects
  for update to authenticated
  using (bucket_id = 'studio' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'studio' and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.vrm_acces_ok()) and (select public.vrm_studio_place()));

commit;
