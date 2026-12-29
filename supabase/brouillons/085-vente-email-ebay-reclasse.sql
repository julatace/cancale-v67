-- 085 — UNE « VENTE eBAY PAR E-MAIL » QUI N'EN ÉTAIT PAS UNE (28 déc. 2026, lot mail-ebay) — PAS APPLIQUÉE (brouillon)
--
-- En clair : le 28 déc. à 12:40 (heure de Paris), eBay a envoyé un conseil « Cet objet n'a pas encore été vendu ? Voici
-- quelques idées ». VRM l'a lu comme une vente (le mot « vendu ») et l'a rangée « À expédier · Vente eBay · — ».
-- Le code corrigé (api/_lib/vente-email-classeur.js, api/_lib/ventes-email-sites.js) ne la montre DÉJÀ plus comme une vente :
-- sans montant, sans article et sans n° de commande, elle passe « à vérifier », hors de tout total. Cette réparation n'est
-- donc PAS nécessaire pour l'écran ; elle range seulement la ligne en base pour qu'elle ne dise plus « vente ».
--
-- Ce qu'elle change : les lignes `vente_email_ebay_*` « sûres » SANS n° de commande, SANS titre et SANS aucun montant —
-- mesuré le 28 déc. : 1 ligne (la seule vente eBay par e-mail en base). Elle n'efface rien : la ligne reste, marquée
-- « pas une vente » (`vente: false`, `issue: 'exclu'`) avec la raison et la date. Aucun e-mail n'est touché.
--
-- Avant d'appliquer, compter (doit rendre 1) :
--   select count(*) from public.app_data where id like 'vente\_email\_ebay\_%' and data->>'issue' = 'sure'
--     and coalesce(data->>'commande', '') = '' and coalesce(data->>'titre', '') = ''
--     and coalesce(data->'montant'->>'net', 'null') = 'null' and coalesce(data->'montant'->>'prix', 'null') = 'null'
--     and coalesce(data->'montant'->>'total', 'null') = 'null';
-- Annuler : update … set data = (data - 'reclasse') || jsonb_build_object('vente', true, 'issue', 'sure') where data ? 'reclasse';
update public.app_data
set data = data || jsonb_build_object(
      'vente', false,
      'issue', 'exclu',
      'reclasse', jsonb_build_object('le', '2026-12-28', 'raison', 'conseil eBay « pas encore vendu » : pas une vente'),
      'rev', case when jsonb_typeof(data->'rev') = 'number' then (data->>'rev')::bigint + 1 else 1 end
    ),
    updated_at = now()
where id like 'vente\_email\_ebay\_%'
  and data->>'issue' = 'sure'
  and coalesce(data->>'commande', '') = ''
  and coalesce(data->>'titre', '') = ''
  and coalesce(data->'montant'->>'net', 'null') = 'null'
  and coalesce(data->'montant'->>'prix', 'null') = 'null'
  and coalesce(data->'montant'->>'total', 'null') = 'null';
