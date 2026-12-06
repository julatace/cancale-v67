-- Contrôles de l'essai annulé de la 053 (tout est annulé à la fin ; agrégats seulement).
-- 1. Un lot de remplissage (500 lignes d'app_data), pour voir la recopie tourner sur les vraies formes.
select * from public.vrm_tables_remplir(500);
-- 2. La couverture par famille : lignes, recopiées, en écart (forme inconnue, erreur), sans identité.
select * from public.vrm_tables_couverture();
-- 3. Les écarts par raison (aucun « erreur » attendu ; « forme » et « sans_identite » sont comptés, jamais perdus).
select raison, count(*) from public.vrm_projection_ecarts group by raison order by 2 desc;
