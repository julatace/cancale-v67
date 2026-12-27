-- 081 — UN LIEN RELIÉ NE SORT JAMAIS DE LA BASE (26 déc. 2026, lot ro-relier) — APPLIQUÉE le 27 déc. 2026E
-- La ligne `vrm_liens_figes` (une par vendeur, src/relier/lienFige.js) est append-only côté app : délier pose une date, rien n'est
-- retiré. Ce garde le tient aussi en base : une écriture (ancien onglet, copie partielle, script) qui retirerait une entrée ou un
-- moment la voit REMISE — jamais un refus, le vendeur ne voit aucune erreur. Un effacement voulu par le vendeur (compte supprimé :
-- DELETE) reste possible. Aucune donnée n'est modifiée par cette migration ; sans elle, l'app tient déjà la règle.
-- Annuler : drop trigger vrm_liens_figes_garde on public.app_data; drop function public.vrm_liens_figes_garde();
create or replace function public.vrm_liens_figes_garde() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare k text; av jsonb; ap jsonb;
begin
  if jsonb_typeof(old.data->'l') is distinct from 'object' then return new; end if;
  if new.data ? 'supprime' then return new; end if;   -- « Supprimer mes données » : son geste
  if jsonb_typeof(new.data->'l') is distinct from 'object' then new.data := coalesce(new.data, '{}'::jsonb) || jsonb_build_object('l', '{}'::jsonb); end if;
  for k, av in select * from jsonb_each(old.data->'l') loop
    ap := new.data->'l'->k;
    if ap is null then new.data := jsonb_set(new.data, array['l', k], av, true);
    elsif jsonb_typeof(av->'p') = 'object' and not (coalesce(ap->'p', '{}'::jsonb) @> (av->'p')) then
      -- les moments manquants reviennent ; un moment déjà là garde sa première copie
      new.data := jsonb_set(new.data, array['l', k, 'p'], coalesce(ap->'p', '{}'::jsonb) || (av->'p'), true);
    end if;
  end loop;
  return new;
end $$;
drop trigger if exists vrm_liens_figes_garde on public.app_data;
create trigger vrm_liens_figes_garde before update on public.app_data
  for each row when (old.id = 'vrm_liens_figes') execute function public.vrm_liens_figes_garde();
