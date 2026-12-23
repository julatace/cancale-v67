# Sécurité — état réel, sans enjolivure

Ce document dit ce qui protège les données **aujourd'hui** et ce qui ne les
protège pas. Il est écrit pour qu'on puisse le montrer à quelqu'un qui envisage
de louer l'outil — donc sans rien arrondir.

---

## 1. L'état réel au 10 décembre 2026 (mesuré sur la base, lecture seule)

> Ce paragraphe remplace celui de septembre (« RLS DÉSACTIVÉ »), qui n'est plus vrai.
> Le détail, les preuves et les gestes : `docs/passation/2026-12-10-securite-milliers.md`.

| | état |
|---|---|
| dépôt GitHub `julatace/cancale-v67` | **public** (rien de secret dedans : vérifié par motifs ; la clé `anon` est faite pour être publique) |
| RLS | **active sur toutes les tables** ; `app_data` et `vinted_accounts` : chaque vendeur ne lit et n'écrit que SES lignes (clé `(owner, id)`), la clé publique seule ne lit rien |
| tables du serveur seul | 37 tables sans aucune politique : seule la clé de service y touche |
| clé de service | uniquement dans les fonctions `api/` (Vercel) ; chaque lecture est cadrée par vendeur |
| double vérification (TOTP) | renforcement côté base prévu : brouillon 059, NON appliqué (préalable : l'extension) |
| jetons eBay | écrits et lus par le serveur seul (014 ; 058 appliquée le 10 déc.) |
| liaison d'un compte Vinted | preuve exigée par la base (029, appliquée le 10 déc.) |
| connexion (16 déc.) | anti-robot Turnstile sur les six portes ; mot de passe 10 signes, lettres et chiffres ; « Se déconnecter » ferme la session chez Supabase ; aucune réponse ne dit si une adresse a un compte ; réglages Supabase à poser : `docs/passation/2026-12-16-securite-connexion.md` §4 |
| historique du dépôt (16 déc.) | parcouru (20 071 commits) pour les motifs de clés : seulement des valeurs de banc inventées |

Ce qui reste à faire avant d'ouvrir à des milliers de vendeurs est listé, dans l'ordre, au §4 de
`docs/passation/2026-12-10-securite-milliers.md`.

---

## 2. Ce qui a été retiré du code source

| ce qui traînait | pourquoi c'était grave | état |
|---|---|---|
| **clé privée VAPID** (`ayc_z_…`) | un **vrai secret** : elle permet d'envoyer une notification sur les téléphones du vendeur | **retirée, paire régénérée**, la nouvelle privée vit en variable d'environnement, sans aucun repli |
| email personnel du vendeur | donnée personnelle dans un dépôt ouvert | remplacé par `PUSH_CONTACT` |
| **nom + email + adresse postale d'une vraie cliente** | donnée personnelle d'un **tiers**, publiée | remplacés par des exemples neutres |
| raison sociale + adresse + **SIRET** du vendeur | donnée personnelle, et surtout : un nouveau vendeur ouvrait l'app avec l'entreprise de quelqu'un d'autre pré-remplie sur ses factures | défaut **vide** (`ENTREPRISE_VIDE`), chacun saisit la sienne |

Un contrôle automatique (`scripts/audit-secrets.cjs`) refuse désormais toute
réapparition : il échoue si une clé privée, un email personnel, un SIRET ou une
adresse postale revient dans le code.

---

## 3. Ce qui NE PEUT PAS être un secret (et pourquoi on ne fait pas semblant)

`SUPABASE_URL`, la clé anon et l'URL du script de factures sont **livrées au
navigateur**. Les déplacer dans une variable d'environnement les retire du
dépôt, pas du bundle : n'importe quel visiteur peut encore les lire dans les
outils de développement.

➡️ Les cacher donnerait un **faux sentiment de sécurité**. Ce qui les rend
inoffensives, c'est RLS (§1), active sur toutes les tables depuis octobre.

---

## 4. Ce qui est déjà en place et qui tient

- **`sbAuth()`** — point de passage unique de tous les appels Supabase côté app.
  Aucun `Authorization: Bearer <clé>` écrit à la main ailleurs.
- **`withOwner()`** — toute ligne écrite porte son propriétaire (quand la base
  saura le lire) et son horodatage.
- **`duVendeur()`** (`api/_lib/owner.js`) — la clé de service contourne RLS,
  donc **chaque lecture serveur est cadrée** par vendeur, et seulement si la
  colonne existe.
- **`AsyncLocalStorage`** — le propriétaire résolu d'un email vit dans le
  contexte de la requête, jamais dans une variable de module : deux emails
  traités en parallèle ne peuvent pas se mélanger.
- **Attribution des emails par l'adresse de RÉCEPTION**, jamais par le contenu —
  l'expéditeur et le sujet sont écrits par n'importe qui.
- **`api/widget.js`** exige un jeton, comparé en **temps constant**.
- **Le pont app ↔ extension** vérifie l'origine avant d'accepter une session.
- **OAuth en PKCE**, jamais en implicite (le jeton ne passe pas par l'URL).

- **Pilotage de l'extension (23 déc.)** — `api/_lib/pilotage-extension.js` : les portes publiques
  (`?mode=config-extension`, champ `coupees` ; `&quoi=pilotage`) ne disent que des codes de fonction coupés et des
  numéros de version (aucune donnée d'un vendeur) ; la liste lue par l'extension est TOUJOURS signée par la clé de la
  configuration distante (sans clé, aucune liste) ; une coupure ne peut que COUPER (jamais allumer, monter un plafond
  ou viser un autre hôte). L'Administration (`?mode=pilotage&quoi=extension`) est
  réservée au propriétaire de l'installation (403 sinon), chaque geste journalisé. Les signaux de panne
  (`?mode=rapport-extension&quoi=panne`, session exigée) sont ANONYMES : liste blanche stricte (fonction, version, type,
  champ technique, nombre ; tout le lot refusé au moindre identifiant de 4 chiffres ou « @ »), vendeur réduit à une
  empreinte HMAC à clé secrète, 30 lignes par vendeur et par heure (serveur ET base), 30 jours. Table `vrm_ext_pannes`
  (migration 070) : RLS sans politique, clé de service seule.

---

## 5. Avant d'ouvrir l'outil à d'autres vendeurs

Le tableau de septembre (RLS, clé de service, `MULTI_USER`) est fait. Ce qui reste, dans l'ordre
(029 et 058 appliquées le 10 déc. ; réglages d'authentification Supabase, rotation des clés, pare-feu) :
`docs/passation/2026-12-10-securite-milliers.md` §4.
