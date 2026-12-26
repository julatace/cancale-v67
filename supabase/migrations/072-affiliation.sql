-- ════════════════════════════════════════════════════════════════════════════
-- 072 — L'AFFILIATION : SOURCES, CODES CHOISIS, SOUS-CODES, CLICS, TAUX PAR LIEN, ACCÈS DÉLÉGUÉ (23 décembre 2026)
--       APPLIQUÉE le 26 déc. 2026. Accord de Julien du 23 déc. (« j'accepte tout ») : appliquée par la session
--       coordinatrice, juste avant la mise en ligne du train qui porte son code. Récit :
--       docs/passation/2026-12-23-affiliation.md. Règles : api/_lib/affiliation.js, api/_lib/affiliation-reglages.js.
-- ════════════════════════════════════════════════════════════════════════════
-- Ce que cette migration AJOUTE (rien d'autre) : six tables, une fonction, une colonne facultative.
--   affiliation_attributions  d'où vient un compte, rangé UNE fois à l'inscription (clé primaire = le compte) :
--                             les UTM du premier passage et le PREMIER lien suivi (code exact, sous-code compris).
--                             Jamais écrasé (insertion « ignore-duplicates »).
--   affiliation_codes         les codes CHOISIS (« SNEAKERJULES ») et les sous-codes par canal (« COCO-TIKTOK ») :
--                             un code ⇒ un parrain ou un créateur. Un ancien code reste valable (alias) : il n'est
--                             jamais supprimé, ni réattribué. `empreinte` (le code ramené à ses caractères
--                             confondables : O/0, I/L/1, S/5…) est UNIQUE : deux codes qui se ressemblent sont refusés.
--   affiliation_clics         un NOMBRE par code et par jour (aucune adresse, aucun appareil, aucun identifiant).
--   affiliation_delegues      les comptes VRM à qui Julien confie « Gestion du parrainage » (révocable : `revoque_le`).
--   affiliation_candidatures  les candidatures « Devenir créateur VRM » (une par adresse et par jour au plus).
--   affiliation_iban          ⚠️ DONNÉE SENSIBLE : l'IBAN d'un bénéficiaire, CHIFFRÉ par le serveur (AES-256-GCM, clé
--                             `AFFILIATION_IBAN_CLE` hors base) ; la base ne voit jamais l'IBAN en clair (4 derniers signes
--                             seulement, pour l'écran). Retirer = vider `chiffre` (aucune suppression).
--   affiliation_journal       qui a fait quoi dans le tableau de bord d'affiliation (lu par Julien seul).
--   affiliation_clic()        +1 atomique, appelée par le serveur seul.
--   partenaires.pourcentage   le taux d'UN lien créateur (1 à 50 ; vide = le taux commun). Ajoutée seulement si la
--                             table `partenaires` (043) existe déjà.
-- Aucun DROP, aucun DELETE, aucune donnée existante touchée. Se rejoue sans erreur (if not exists partout).
-- RLS activée ET forcée, aucune policy, aucun droit pour anon ni authenticated : seul le serveur (clé de service)
-- lit et écrit, sans droit de suppression.
-- Retour arrière (à la main, si Julien le décide) : supprimer les six tables, la fonction et la colonne.
-- ════════════════════════════════════════════════════════════════════════════

create table if not exists public.affiliation_attributions (
  owner         uuid primary key,
  utm_source    text check (utm_source is null or utm_source ~ '^[a-z0-9._-]{1,40}$'),
  utm_medium    text check (utm_medium is null or utm_medium ~ '^[a-z0-9._-]{1,40}$'),
  utm_campaign  text check (utm_campaign is null or utm_campaign ~ '^[a-z0-9._-]{1,40}$'),
  utm_content   text check (utm_content is null or utm_content ~ '^[a-z0-9._-]{1,40}$'),
  utm_term      text check (utm_term is null or utm_term ~ '^[a-z0-9._-]{1,40}$'),
  lien_sorte    text check (lien_sorte is null or lien_sorte in ('parrain', 'partenaire')),
  lien_code     text check (lien_code is null or lien_code ~ '^[A-Z0-9]{3,20}(-[A-Z0-9]{2,12})?$'),
  arrive_le     timestamptz,
  cree          timestamptz not null default now()
);
create index if not exists affiliation_attributions_source on public.affiliation_attributions (utm_source);
create index if not exists affiliation_attributions_code on public.affiliation_attributions (lien_code);

create table if not exists public.affiliation_codes (
  code       text primary key check (code ~ '^[A-Z0-9]{4,20}(-[A-Z0-9]{2,12})?$'),
  empreinte  text not null unique check (empreinte ~ '^[A-Z0-9-]{4,33}$'),
  sorte      text not null check (sorte in ('parrain', 'partenaire')),
  cible      text not null check (cible ~ '^[0-9a-f-]{36}$'),
  canal      text check (canal is null or canal ~ '^[A-Z0-9]{2,12}$'),
  principal  boolean not null default false,
  par        text not null default 'lui' check (par in ('lui', 'admin', 'delegue')),
  cree       timestamptz not null default now()
);
create index if not exists affiliation_codes_cible on public.affiliation_codes (sorte, cible);

create table if not exists public.affiliation_clics (
  code  text not null check (code ~ '^[A-Z0-9]{3,20}(-[A-Z0-9]{2,12})?$'),
  jour  date not null,
  n     integer not null default 0 check (n >= 0),
  primary key (code, jour)
);
create or replace function public.affiliation_clic(p_code text, p_jour date)
returns void language sql security invoker set search_path = public as $$
  insert into public.affiliation_clics (code, jour, n) values (p_code, p_jour, 1)
  on conflict (code, jour) do update set n = public.affiliation_clics.n + 1;
$$;

create table if not exists public.affiliation_delegues (
  owner       uuid primary key,
  ajoute_le   timestamptz not null default now(),
  revoque_le  timestamptz
);

create table if not exists public.affiliation_journal (
  id      bigint generated always as identity primary key,
  acteur  uuid not null,
  role    text not null check (role in ('proprietaire', 'delegue')),
  action  text not null check (action ~ '^[a-z-]{2,32}$'),
  cible   text check (cible is null or char_length(cible) <= 80),
  le      timestamptz not null default now()
);
create index if not exists affiliation_journal_le on public.affiliation_journal (le desc);

-- (23 déc.) Les CANDIDATURES « Devenir créateur VRM » (page publique /createurs) : lues par Julien (et le délégué)
-- dans le tableau de bord. Une adresse e-mail = une candidature par jour au plus (index unique sur le jour, heure de Paris).
create table if not exists public.affiliation_candidatures (
  id                 uuid primary key default gen_random_uuid(),
  nom                text not null check (char_length(nom) between 2 and 60),
  email              text not null check (char_length(email) between 6 and 160 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  reseaux            text not null check (char_length(reseaux) between 3 and 600),
  audience           text check (audience is null or audience in ('moins-1k', '1k-10k', '10k-50k', '50k-200k', 'plus-200k')),
  langue             text not null check (langue in ('fr', 'en', 'es', 'it', 'de')),
  reglement_version  text not null check (reglement_version ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  jour               date not null,
  etat               text not null default 'nouvelle' check (etat in ('nouvelle', 'acceptee', 'refusee')),
  traite_le          timestamptz,
  traite_par         uuid,
  partenaire         uuid,
  cree               timestamptz not null default now()
);
create unique index if not exists affiliation_candidatures_un_par_jour on public.affiliation_candidatures (lower(email), jour);
create index if not exists affiliation_candidatures_etat on public.affiliation_candidatures (etat, cree desc);

-- Le taux d'un lien créateur : seulement si la table des partenaires existe (043).
do $$
begin
  if to_regclass('public.partenaires') is not null then
    alter table public.partenaires add column if not exists pourcentage smallint;
    if not exists (select 1 from pg_constraint where conname = 'partenaires_pourcentage_borne') then
      alter table public.partenaires add constraint partenaires_pourcentage_borne check (pourcentage is null or pourcentage between 1 and 50);
    end if;
  end if;
end $$;

-- ── Fermées à tout navigateur ───────────────────────────────────────────────
create table if not exists public.affiliation_iban (
  beneficiaire text primary key check (beneficiaire ~ '^(pr|pt)-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'),
  chiffre      text check (chiffre is null or (chiffre ~ '^v1\.[A-Za-z0-9+/=]{16}\.[A-Za-z0-9+/=]{24}\.[A-Za-z0-9+/=]{8,}$' and length(chiffre) <= 500)),
  pays         text check (pays is null or pays ~ '^[A-Z]{2}$'),
  fin4         text check (fin4 is null or fin4 ~ '^[A-Z0-9]{4}$'),
  maj          timestamptz not null default now(),
  check ((chiffre is null) = (fin4 is null))
);
alter table public.affiliation_attributions enable row level security;
alter table public.affiliation_attributions force row level security;
alter table public.affiliation_codes enable row level security;
alter table public.affiliation_codes force row level security;
alter table public.affiliation_clics enable row level security;
alter table public.affiliation_clics force row level security;
alter table public.affiliation_delegues enable row level security;
alter table public.affiliation_delegues force row level security;
alter table public.affiliation_journal enable row level security;
alter table public.affiliation_journal force row level security;
alter table public.affiliation_candidatures enable row level security;
alter table public.affiliation_candidatures force row level security;
alter table public.affiliation_iban enable row level security;
alter table public.affiliation_iban force row level security;
revoke all on public.affiliation_attributions, public.affiliation_codes, public.affiliation_clics,
  public.affiliation_delegues, public.affiliation_journal, public.affiliation_candidatures, public.affiliation_iban from public, anon, authenticated, service_role;
revoke all on function public.affiliation_clic(text, date) from public, anon, authenticated;
grant execute on function public.affiliation_clic(text, date) to service_role;
-- Le serveur : lire et ajouter ; un code se marque « principal », un délégué « révoqué » (update) ; rien ne se supprime.
grant select, insert on public.affiliation_attributions to service_role;
grant select, insert, update on public.affiliation_codes to service_role;
grant select, insert, update on public.affiliation_clics to service_role;
grant select, insert, update on public.affiliation_delegues to service_role;
grant select, insert on public.affiliation_journal to service_role;
grant select, insert, update on public.affiliation_candidatures to service_role;
grant select, insert, update on public.affiliation_iban to service_role;
