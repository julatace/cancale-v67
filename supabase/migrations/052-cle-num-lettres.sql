-- ════════════════════════════════════════════════════════════════════════════
-- 052 — « B007 » = « B7 » DANS LA CLÉ D'UN NUMÉRO CÔTÉ BASE (2 décembre 2026)
--       ÉCRITE, PAS APPLIQUÉE : geste de Julien (facultatif, docs/passation/2026-12-02-clenum-lettres.md).
-- ════════════════════════════════════════════════════════════════════════════
-- Décision de Julien (2 déc., « oui, fais tout bien ») : un numéro à lettres se lit
-- PRÉFIXE de lettres + partie numérique SANS zéros en tête (« B007 » = « b 07 » =
-- « B7 »), comme « 007 » = « 7 » ; un numéro sans chiffres reste tel quel.
-- `cleNum` de l'app, de l'extension (5.489.0) et du serveur suit déjà cette règle
-- (scripts/audit-numeros-clenum.cjs) ; cette migration aligne la copie SQL
-- (`vrm_cle_num`, migration 013) qu'appellent les garde-fous (vrm_garde_numeros…).
--
-- Ce qu'elle CHANGE : le corps d'une fonction pure (aucune donnée lue ni écrite,
-- aucune suppression). Mesuré le 2 déc. en lecture seule sur la vraie base : AUCUN
-- numéro à lettres avec des zéros en tête, aucun doublon créé par la règle — la
-- fonction rend donc la même chose qu'avant sur toutes les données existantes.
-- Vérifiée par un SELECT (lecture seule) sur : B007→B7, b 07→B7, B-007→B7, AB012→AB12,
-- B000→B0, B0→B0, B→B, B07X→B07X, 007→7, 00→0, 0→0.
create or replace function public.vrm_cle_num(v jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when v is null or jsonb_typeof(v) not in ('string', 'number') then null
    else (select case when s ~ '^[0-9]+$' then coalesce(nullif(ltrim(s, '0'), ''), '0')
                      when s ~ '^[A-Z]+0+[0-9]+$' then regexp_replace(s, '^([A-Z]+)0+([0-9])', '\1\2')
                      else s end
            from (select upper(regexp_replace(btrim(v #>> '{}'), '[\s\-_.]', '', 'g')) s) z)
  end
$$;
