-- Contrôles de l'essai annulé de la 054 (lecture seule, agrégats seulement — aucun contenu de ligne).
-- 1. Les familles et leur nombre de lignes (la règle sur les vrais identifiants).
select public.vrm_famille(id) as famille, count(*) as lignes
  from public.app_data group by 1 order by 2 desc limit 40;
-- 2. Aucune ligne sans famille (une famille vide = un identifiant que la règle ne sait pas lire : à regarder).
select count(*) as sans_famille from public.app_data where coalesce(public.vrm_famille(id), '') = '';
-- 3. L'index est bien choisi par le planificateur pour le balayage des transactions.
explain (costs off) select id from public.app_data a where public.famille(a) = 'harvest_txn';
-- 4. Même ensemble de lignes par l'ancien filtre et par la famille (doit rendre 0 et 0).
select count(*) as seulement_ancien from (
  select owner, id from public.app_data where id like 'harvest\_%\_txn\_%'
  except select owner, id from public.app_data a where public.famille(a) = 'harvest_txn') x;
select count(*) as seulement_famille from (
  select owner, id from public.app_data a where public.famille(a) = 'harvest_txn'
  except select owner, id from public.app_data where id like 'harvest\_%\_txn\_%') x;
