-- ════════════════════════════════════════════════════════════════════════════
-- 5 déc. 2026 — Les quarantaines « expéditeur non authentifié par Gmail (boîte collective) » d'AVANT #1772
-- n'ont aucune adresse (personne ne pouvait les réclamer). On leur rend leurs adresses CANDIDATES, lues
-- dans le `To` gardé (les seules qui figurent dans la ligne), et la marque `nonAuthentifie` : seul le
-- vendeur qui a PROUVÉ l'adresse les réclame, sur SON clic confirmé (api/email-rattacher.js : 409 sans
-- `confirmeNonAuthentifie`). Rien n'est attribué ici, rien n'est rejoué, rien n'est effacé.
-- À appliquer APRÈS le déploiement de #1772 (sinon le rattrapage automatique, qui ne connaît pas encore la
-- marque, les rejouerait seul). Lignes NEUTRES seulement ; la boîte collective n'est jamais une adresse candidate.
-- ESSAI ANNULÉ tel quel (ROLLBACK à la fin) ; pour appliquer, remplacer la dernière ligne par `commit;`.
-- Banc : node scripts/audit-quarantaines-non-signees.cjs
-- ════════════════════════════════════════════════════════════════════════════
begin;

-- Avant : combien, et leur forme (aucun contenu).
select count(*) as a_rendre
  from public.app_data
 where owner = '00000000-0000-0000-0000-000000000000' and id like 'email\_quarantaine\_%'
   and data->>'raison' = 'expéditeur non authentifié par Gmail (boîte collective)'
   and data->>'supprime' is null and coalesce(jsonb_array_length(data->'adresses'), 0) = 0;

with cibles as (
  select id, data from public.app_data
   where owner = '00000000-0000-0000-0000-000000000000' and id like 'email\_quarantaine\_%'
     and data->>'raison' = 'expéditeur non authentifié par Gmail (boîte collective)'
     and data->>'supprime' is null and coalesce(jsonb_array_length(data->'adresses'), 0) = 0
), adresses as (
  select c.id, coalesce(jsonb_agg(distinct a.adr) filter (where a.adr is not null), '[]'::jsonb) as adr
    from cibles c
    left join lateral (
      select lower(m[1]) as adr
        from regexp_matches(coalesce(c.data->>'to', ''), '([A-Za-z0-9._%+=-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})', 'g') as m
       -- jamais la boîte collective (vrm.exemple00@gmail.com, points et étiquette « + » compris)
       where not (lower(split_part(m[1], '@', 2)) in ('gmail.com', 'googlemail.com')
                  and replace(split_part(lower(split_part(m[1], '@', 1)), '+', 1), '.', '') = 'vrmexemple00')
    ) a on true
   group by c.id
)
update public.app_data d
   set data = d.data || jsonb_build_object('adresses', a.adr, 'destinataires', a.adr::text, 'nonAuthentifie', true)
  from adresses a
 where d.owner = '00000000-0000-0000-0000-000000000000' and d.id = a.id and jsonb_array_length(a.adr) > 0
returning d.id, jsonb_array_length(a.adr) as nb_adresses;

-- Après : celles qui n'ont toujours aucune adresse (un `To` sans adresse lisible) restent à personne.
select count(*) filter (where data->>'nonAuthentifie' = 'true') as rendues,
       count(*) filter (where coalesce(jsonb_array_length(data->'adresses'), 0) = 0) as sans_adresse
  from public.app_data
 where owner = '00000000-0000-0000-0000-000000000000' and id like 'email\_quarantaine\_%'
   and data->>'raison' = 'expéditeur non authentifié par Gmail (boîte collective)' and data->>'supprime' is null;

rollback;
