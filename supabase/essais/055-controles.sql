-- Contrôles de l'essai annulé de la 055 (lecture seule, agrégats — aucune adresse affichée).
-- 1. La collation ICU existe (sans elle, `lower` ne mettrait pas « É » en minuscule comme le serveur).
select count(*) as collation_icu from pg_collation where collname = 'und-x-icu';
-- 2. Ce que la table contient après le remplissage.
select count(*) as lignes, count(distinct owner) as vendeurs, count(*) filter (where prouvee) as prouvees from public.email_adresses;
-- 3. Les adresses réclamées par plusieurs vendeurs (la route les mettra en quarantaine) : leur nombre seulement.
select count(*) as adresses_a_plusieurs from (select adresse from public.email_adresses group by adresse having count(*) > 1) x;
-- 4. Chaque vendeur qui a un registre a été recalculé : nombre de vendeurs du registre sans aucune ligne (adresses toutes
--    invalides, ou registre vide) — à regarder s'il n'est pas petit.
select count(*) as registres_sans_ligne from public.app_data r
 where r.id = 'vrm_email_owners' and not exists (select 1 from public.email_adresses e where e.owner = r.owner);
-- 5. Le marqueur est posé.
select count(*) as marqueur from public.app_data where owner = '00000000-0000-0000-0000-000000000000' and id = 'email_adresses_pret';
