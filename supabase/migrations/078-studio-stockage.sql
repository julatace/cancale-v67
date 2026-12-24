-- ═══════════════════════════════════════════════════════════════════════════
-- 078 — STUDIO PHOTO : LES NOUVELLES PHOTOS DANS UN SEAU PRIVÉ (24 déc., prop. 45)
-- ═══════════════════════════════════════════════════════════════════════════
-- ✅ APPLIQUÉE le 24 déc. 2026 en production, sur décision explicite de Julien (seau `studio` privé, 4 politiques vérifiés).
--    Ne pas renuméroter ce fichier (le numéro 078 est celui appliqué).
--
-- POURQUOI : mesuré le 24 déc. en lecture seule — `app_data` `studio_photos_*` = 5 lignes, 7,9 Mo, la plus grosse
-- 3,47 Mo : les photos y sont des data-URL dans le JSON (docs/passation/2026-12-10-echelle-base-serveur.md §3.2).
-- Le 24 déc. il n'existe que les seaux `detourage` et `sauvegardes` : aucun seau pour le studio.
--
-- CE QUE ÇA FAIT (rien de destructif, rien n'est déplacé) :
--   · un seau PRIVÉ `studio` (5 Mo par fichier, JPEG/PNG/WebP) ;
--   · quatre politiques « par propriétaire » : un vendeur connecté lit, ajoute, remplace et efface SEULEMENT les
--     fichiers de SON dossier `{son uid}/…` (1er dossier du chemin = auth.uid()). Personne d'autre, jamais l'anonyme.
--
-- EFFET DANS L'APP (src/studioStockage.js) : dès que le seau répond, les NOUVELLES photos du studio y vont ; la ligne
-- garde une référence `stockage:studio/{uid}/{N°}/{fichier}` et une vignette de 240 px. Les anciennes photos restent
-- dans la base, lues comme avant. Tant que cette migration n'est pas appliquée, le studio range dans la base et le dit.
--
-- ⚠️ ORDRE : l'EXTENSION publie aussi les photos du studio (fiche « À publier » sur Vestiaire, vignette du robot). Celle
-- servie le 24 déc. (5.799/5.800) ne sait pas lire une référence `stockage:` : une photo rangée dans le seau serait
-- LAISSÉE DE CÔTÉ par une publication lancée depuis l'extension. N'appliquer qu'APRÈS avoir installé l'extension qui
-- porte `photoStudioStockage` (patch : docs/passation/2026-12-24-studio-stockage-extension.patch, à porter dans le
-- train extension).
--
-- ANNULER (le seau doit être vide, sinon Supabase refuse) :
--   drop policy if exists studio_lecture_vendeur on storage.objects;
--   drop policy if exists studio_ajout_vendeur on storage.objects;
--   drop policy if exists studio_remplacer_vendeur on storage.objects;
--   drop policy if exists studio_effacer_vendeur on storage.objects;
--   delete from storage.buckets where id = 'studio';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('studio', 'studio', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists studio_lecture_vendeur on storage.objects;
create policy studio_lecture_vendeur on storage.objects
  for select to authenticated
  using (bucket_id = 'studio' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists studio_ajout_vendeur on storage.objects;
create policy studio_ajout_vendeur on storage.objects
  for insert to authenticated
  with check (bucket_id = 'studio' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists studio_remplacer_vendeur on storage.objects;
create policy studio_remplacer_vendeur on storage.objects
  for update to authenticated
  using (bucket_id = 'studio' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'studio' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists studio_effacer_vendeur on storage.objects;
create policy studio_effacer_vendeur on storage.objects
  for delete to authenticated
  using (bucket_id = 'studio' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Vérification (doit rendre 1 seau privé et 4 politiques) :
--   select id, public from storage.buckets where id = 'studio';
--   select policyname, cmd from pg_policies where schemaname = 'storage' and policyname like 'studio\_%';
