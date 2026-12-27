-- ════════════════════════════════════════════════════════════════════════════
-- 069 — LES CRÉATEURS PARTENAIRES (22 décembre 2026)
--       APPLIQUÉE le 26 déc. 2026 : geste de Julien (docs/passation/2026-12-22-partenaires-createurs.md).
--       Règle pure : api/_lib/partenaires-suivi.js et api/_lib/partenaires-regle.js ;
--       lectures/écritures : api/_lib/partenaires.js, api/_lib/partenaires-connect.js.
--       Contrôle : node scripts/audit-partenaires-createurs-sql.cjs (Postgres jetable ; --prouve : mutations).
-- ════════════════════════════════════════════════════════════════════════════
-- Décisions de Julien du 22 déc. :
--   · un créateur a un ACCÈS VRM GRATUIT (tout, comme « Toutes les plateformes »), décidé par le serveur ET par la base :
--     `vrm_acces_pour` (068) gagne une branche, `vrm_partenaire_acces(u)` ;
--   · la règle du premier mois : à l'échéance (rangée par le serveur à la création : création + 1 mois par défaut),
--     sans abonné PAYANT venu par son code (une commission rangée, pas annulée, nette > 0, payée AVANT l'échéance),
--     l'accès s'arrête — la base le fait d'elle-même à l'heure dite, le passage du matin le note et met le code en pause ;
--   · la commission devient un POURCENTAGE (20 %, décision écrite) : un plan annuel peut dépasser 100 € de commission
--     ⇒ le plafond de montant passe à 100 000 € ; 0 seulement pour un partenaire INTERNE (taux 0) ;
--   · le versement automatique par Stripe Connect : un compte Express par bénéficiaire, une ligne par versement
--     préparé (clé d'idempotence unique) — un versement en suspens bloque le suivant, rien n'est retenté en boucle.
-- Ce que cette migration AJOUTE (aucune donnée existante touchée, aucune suppression) :
--   partenaires              type, accès gratuit (compte, échéance, fermeture, préavis), conditions acceptées
--                            (version, date), compte Connect (acct_…, prêt).
--   partenaire_commissions   taux_pourcent, intervalle, frais_centimes (frais Stripe lus, null = pas lus).
--   partenaire_transferts    les versements automatiques (une ligne par clé d'idempotence).
--   parrainage_connect       le compte Express d'un parrain (« les petits », mode virement).
--   parrainage_transferts    leurs versements automatiques.
-- RLS activée ET forcée, aucune policy, aucun droit pour anon ni authenticated ; le serveur sans DELETE.
-- Se rejoue sans erreur. Retour arrière (à la main, si Julien le décide) : recoller `vrm_acces_pour` de la 068,
--   drop function public.vrm_partenaire_acces(uuid) ; les colonnes et tables ajoutées peuvent rester (inertes).
-- ════════════════════════════════════════════════════════════════════════════

-- ── 1. Les partenaires ──────────────────────────────────────────────────────
alter table public.partenaires add column if not exists type text not null default 'createur';
alter table public.partenaires add column if not exists acces_compte uuid;
alter table public.partenaires add column if not exists acces_echeance timestamptz;
alter table public.partenaires add column if not exists acces_ferme_le timestamptz;
alter table public.partenaires add column if not exists acces_raison text;
alter table public.partenaires add column if not exists prevenu_j7_le timestamptz;
alter table public.partenaires add column if not exists prevenu_j0_le timestamptz;
alter table public.partenaires add column if not exists conditions_version text;
alter table public.partenaires add column if not exists conditions_le timestamptz;
alter table public.partenaires add column if not exists connect_compte text;
alter table public.partenaires add column if not exists connect_pret boolean not null default false;
alter table public.partenaires add column if not exists connect_maj timestamptz;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'partenaires_type_valide') then
    alter table public.partenaires add constraint partenaires_type_valide check (type in ('createur', 'interne'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'partenaires_acces_raison_valide') then
    alter table public.partenaires add constraint partenaires_acces_raison_valide check (acces_raison is null or acces_raison in ('premier-mois', 'proprietaire'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'partenaires_ferme_avec_raison') then
    alter table public.partenaires add constraint partenaires_ferme_avec_raison check ((acces_ferme_le is null) = (acces_raison is null));
  end if;
  -- Un code interne n'a ni accès gratuit ni compte de versement.
  if not exists (select 1 from pg_constraint where conname = 'partenaires_interne_sans_acces') then
    alter table public.partenaires add constraint partenaires_interne_sans_acces check (type = 'createur' or (acces_compte is null and acces_echeance is null and connect_compte is null));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'partenaires_connect_forme') then
    alter table public.partenaires add constraint partenaires_connect_forme check (connect_compte is null or connect_compte ~ '^acct_[A-Za-z0-9]+$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'partenaires_conditions_forme') then
    alter table public.partenaires add constraint partenaires_conditions_forme check ((conditions_version is null) = (conditions_le is null) and (conditions_version is null or conditions_version ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'));
  end if;
end $$;
-- Un compte VRM = l'accès d'UN créateur au plus.
create unique index if not exists partenaires_acces_compte_un on public.partenaires (acces_compte) where acces_compte is not null;

-- ── 2. Les commissions : le taux, l'intervalle, les frais Stripe ───────────────
alter table public.partenaire_commissions add column if not exists taux_pourcent smallint;
alter table public.partenaire_commissions add column if not exists intervalle text;
alter table public.partenaire_commissions add column if not exists frais_centimes integer;
alter table public.partenaire_commissions drop constraint if exists partenaire_commissions_montant_centimes_check;
-- Les conditions partenaires (§5) : une commission « soi-même » (même compte, e-mail ou carte) est rangée ANNULÉE,
-- avec sa raison, pour que le partenaire et Julien la voient — jamais due.
alter table public.partenaire_commissions drop constraint if exists partenaire_commissions_annulee_raison_check;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'partenaire_commissions_raison_069') then
    alter table public.partenaire_commissions add constraint partenaire_commissions_raison_069
      check (annulee_raison is null or annulee_raison in ('remboursement', 'litige', 'avoir', 'soi-meme'));
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'partenaire_commissions_montant_borne') then
    alter table public.partenaire_commissions add constraint partenaire_commissions_montant_borne check (montant_centimes between 0 and 10000000);
  end if;
  -- 0 € seulement pour un taux 0 (un partenaire interne) ; un taux rangé est 0 à 50.
  if not exists (select 1 from pg_constraint where conname = 'partenaire_commissions_zero_si_interne') then
    alter table public.partenaire_commissions add constraint partenaire_commissions_zero_si_interne check (montant_centimes > 0 or taux_pourcent = 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'partenaire_commissions_taux_borne') then
    alter table public.partenaire_commissions add constraint partenaire_commissions_taux_borne check (taux_pourcent is null or taux_pourcent between 0 and 50);
  end if;
  -- Jamais plus que le taux de ce qui a été payé (au centime inférieur).
  if not exists (select 1 from pg_constraint where conname = 'partenaire_commissions_selon_taux') then
    alter table public.partenaire_commissions add constraint partenaire_commissions_selon_taux check (taux_pourcent is null or montant_centimes = floor(facture_centimes::numeric * taux_pourcent / 100));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'partenaire_commissions_intervalle_valide') then
    alter table public.partenaire_commissions add constraint partenaire_commissions_intervalle_valide check (intervalle is null or intervalle in ('month', 'year'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'partenaire_commissions_frais_positifs') then
    alter table public.partenaire_commissions add constraint partenaire_commissions_frais_positifs check (frais_centimes is null or frais_centimes >= 0);
  end if;
end $$;

-- ── 3. Les versements automatiques (Stripe Connect) ────────────────────────────
create table if not exists public.partenaire_transferts (
  cle         text primary key check (cle ~ '^vrm-pt-[A-Za-z0-9]{1,32}-[0-9]{1,6}-[0-9]{1,9}$'),
  partenaire  uuid not null references public.partenaires (id),
  centimes    integer not null check (centimes > 0 and centimes <= 10000000),
  mois        jsonb not null,
  etat        text not null check (etat in ('prepare', 'envoye', 'refuse', 'a-verifier', 'abandonne')),
  transfert   text check (transfert is null or transfert ~ '^tr_[A-Za-z0-9]+$'),
  erreur      text check (erreur is null or char_length(erreur) <= 160),
  cree        timestamptz not null default now(),
  maj         timestamptz not null default now(),
  check ((etat = 'envoye') = (transfert is not null))
);
create index if not exists partenaire_transferts_partenaire on public.partenaire_transferts (partenaire);
-- UN versement en suspens au plus par partenaire (deux passages au même instant ne préparent pas deux versements).
create unique index if not exists partenaire_transferts_un_en_suspens on public.partenaire_transferts (partenaire) where etat in ('prepare', 'refuse', 'a-verifier');
-- Le lien versement ⇒ « Versé » du mois (une ligne `partenaire_versements` par mois couvert, marquée de sa clé).
alter table public.partenaire_versements add column if not exists transfert_cle text references public.partenaire_transferts (cle);

create table if not exists public.parrainage_connect (
  parrain         uuid primary key,
  connect_compte  text not null check (connect_compte ~ '^acct_[A-Za-z0-9]+$'),
  connect_pret    boolean not null default false,
  maj             timestamptz not null default now()
);
create table if not exists public.parrainage_transferts (
  cle         text primary key check (cle ~ '^vrm-pr-[A-Za-z0-9]{1,32}-[0-9]{1,6}-[0-9]{1,9}$'),
  parrain     uuid not null,
  centimes    integer not null check (centimes > 0 and centimes <= 10000000),
  mois        jsonb not null,
  etat        text not null check (etat in ('prepare', 'envoye', 'refuse', 'a-verifier', 'abandonne')),
  transfert   text check (transfert is null or transfert ~ '^tr_[A-Za-z0-9]+$'),
  erreur      text check (erreur is null or char_length(erreur) <= 160),
  cree        timestamptz not null default now(),
  maj         timestamptz not null default now(),
  check ((etat = 'envoye') = (transfert is not null))
);
create unique index if not exists parrainage_transferts_un_en_suspens on public.parrainage_transferts (parrain) where etat in ('prepare', 'refuse', 'a-verifier');

alter table public.partenaire_transferts enable row level security;
alter table public.partenaire_transferts force row level security;
alter table public.parrainage_connect enable row level security;
alter table public.parrainage_connect force row level security;
alter table public.parrainage_transferts enable row level security;
alter table public.parrainage_transferts force row level security;
revoke all on public.partenaire_transferts, public.parrainage_connect, public.parrainage_transferts from public, anon, authenticated, service_role;
grant select, insert, update on public.partenaire_transferts to service_role;
grant select, insert, update on public.parrainage_connect to service_role;
grant select, insert, update on public.parrainage_transferts to service_role;

-- ── 4. L'accès gratuit d'un créateur — LA règle de la base ─────────────────────
-- La MÊME condition que `etatAcces` (api/_lib/partenaires-suivi.js) : un créateur, un compte relié, pas fermé, et
-- (avant l'échéance OU un abonné payant venu AVANT l'échéance : commission rangée, pas annulée, nette > 0).
create or replace function public.vrm_partenaire_acces(u uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select u is not null and exists (
    select 1 from public.partenaires p
     where p.acces_compte = u and p.type = 'createur' and p.acces_echeance is not null and p.acces_ferme_le is null
       and (now() < p.acces_echeance
            or exists (select 1 from public.partenaire_commissions c
                        where c.partenaire = p.id and c.annulee_le is null and c.paye_le < p.acces_echeance
                          and c.rembourse_centimes < c.facture_centimes
                          and floor(c.montant_centimes::numeric * (c.facture_centimes - c.rembourse_centimes) / c.facture_centimes) > 0)))
$$;
revoke all on function public.vrm_partenaire_acces(uuid) from public, anon, authenticated;
grant execute on function public.vrm_partenaire_acces(uuid) to service_role;

-- `vrm_acces_pour` : la définition de la 068 (en production), telle quelle, plus la branche du créateur.
create or replace function public.vrm_acces_pour(u uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select (public.vrm_regle_acces(
      coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'abonnement_obligatoire'), '0') = '1',
      u is not null and u::text = coalesce((select r.valeur from public.vrm_reglages r where r.cle = 'proprietaire'), ''),
      (select a.statut from public.abonnements a where a.owner = u),
      (select a.impaye_depuis from public.abonnements a where a.owner = u))
    -- (23 déc., lot essentiel-leger) PAS la clause « Extension = aperçu » de la 063 : la 068 (appliquée en production) l'a
    -- retirée — l'offre à 9,99 € écrit elle-même ses lignes comme les autres offres payantes. La recoller ici refermerait
    -- toute écriture directe d'un abonné à 9,99 € (réglages, numéros, liens) dès l'abonnement obligatoire.
    )
  or (u is not null and exists (select 1 from public.essais_sans_carte e
        where e.owner = u and e.debut <= now() and now() < least(e.fin, e.debut + interval '3 days')))
  or public.vrm_partenaire_acces(u)
$$;
revoke all on function public.vrm_acces_pour(uuid) from public, anon, authenticated;
grant execute on function public.vrm_acces_pour(uuid) to service_role;
