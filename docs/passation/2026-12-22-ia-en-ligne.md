# 22 déc. 2026 — L'IA en ligne et l'offre Illimité (branche `claude/pack-ia-22dec`)

## La décision (Julien, 22 déc., décision finale — remplace les « packs IA » et les paliers 200/500/1000)

| offre | prix | IA en ligne | affiché |
|---|---|---|---|
| Gratuit | 0 € | aucune | — |
| Extension | 10 € | aucune (l'IA de Chrome seulement) | — |
| Tout VRM (`pro`, inchangé) | 20 € | **25 annonces + 500 réponses / mois** | « Annonces 12/25 », « Réponses 40/500 » |
| **Illimité (`illimite`, NOUVEAU plan)** | **25 €** | sans limite affichée ; **plafond de sécurité CACHÉ : 2 000 annonces, 20 000 réponses / mois** | « IA en ligne : illimitée », aucun nombre |
| essai de 3 jours (sans carte, ou Stripe `trialing`) | 0 € | **0** | « Comprise dans Tout VRM et Illimité » |

- L'IA de Chrome reste gratuite et illimitée partout (`src/iaNavigateur.js`).
- Au-delà du plafond caché d'Illimité : « Usage inhabituel : contacte-nous. Rien de plus ne te sera facturé. » ; l'Administration
  (propriétaire seul, Paramètres → Abonnement) compte les comptes concernés.
- Un plafond de dépense GLOBAL (toute l'installation, `IA_PLAFOND_GLOBAL_CENTIMES` = 200 €/mois) arrête tout ; l'Administration dit
  « arrêtée ».
- **Illimité est un NOUVEAU plan** (`illimite`), pas un renommage : Tout VRM garde l'id `pro`, son prix et ses abonnés.
- Les packs (`pack-ia.js`, `ia_pack_abonnements`, paliers, prix `vrm_pack_*`) ont été **supprimés** avant tout commit sur la base
  du train ext 11 ; rien n'en reste.

## Ce qui est livré

| pièce | fichier |
|---|---|
| Règle (nombres, droits, coût, période) | `api/_lib/plan-offres.js` (`IA_EN_LIGNE`, `PRIX_ILLIMITE_CENTIMES`), `api/_lib/plan-regle.js` (`droitsIa`, `abonnementPaye`, `IA_BORNES`, `IA_TARIF`, `coutReserveMicro`, `coutReelMicro`, `IA_PLAFOND_GLOBAL_CENTIMES`) |
| Route | `api/ai.js?mode=en-ligne` (POST) → `api/_lib/ia-en-ligne.js` `routeIaEnLigne` ; les autres modes restent 410 ; toujours 12 fonctions |
| Base | `supabase/migrations/067-ia-en-ligne.sql` — **PROPOSÉE, PAS APPLIQUÉE** |
| Paiement | `api/compte.js` : `PRIX_ILLIMITE_CGV`, `lirePrixIllimite`, `offreIllimite`, annuel, checkout et changement d'offre par SON prix (jamais celui de Tout VRM), offre exposée dans `abonnement()` ; `CGV_VERSION = '2026-12-22'` ; `planDeLAbonnement` n'accepte `illimite` que pour des CGV ≥ 2026-12-22 |
| Interface de l'app | `src/iaEnLigne.js` (forme de l'API Prompt de Chrome, `genererAnnonce`, `validerAnnonce`), `src/iaNavigateur.js` `choisirMoteur`, `src/abonnement/IaEnLigneCompteur.jsx` (monté dans Paramètres → Abonnement) |
| Vitrine | carte et colonne Illimité (`OFFRES_VENDUES`), ligne « IA en ligne » du tableau, /tarifs, textes 5 langues, « Quoi de neuf » `ia-en-ligne` |
| Légal | `public/legal/cgv.html` (Illimité, IA en ligne, « usage raisonnable » ~2 000 / 20 000, rien facturé en plus), `confidentialite.html` (Google, API Gemini, niveau payant, sans entraînement, 55 jours) |
| Audits | `audit-ia-sans-cle` resserré (section E + B exécuté), `audit-ia-en-ligne` (nouveau, exécute la route ; vraie 067 sur Postgres jetable), offres/lancement/accueil/traduction mis à jour |

## Les gardes (toutes côté serveur, dans cet ordre)

1. session (pas sue ⇒ 503, absente ⇒ 401) ; 2. clé posée (sinon « pas branché ») ; 3. demande bornée (6 images ≤ 400 Ko
JPEG/PNG/WebP vérifiées par leurs octets, aucune image pour une réponse, 24 000 caractères, contexte ≤ 8 000, mémoire ≤ 4 000,
schéma objet) ; 4. débit en mémoire (20/min, 400/h) ; 5. **abonnement LU en base** (`abonnements` : plan, statut `active`, fin
future — rien du navigateur, ni l'essai) ; illisible ⇒ 503, **aucun appel** ; 6. `vrm_ia_prendre` (verrou par vendeur puis
verrou global) : débit par minute, génération, **crédit pris AVANT l'appel**, budget du compte, plafond global — n'écrit rien tant
qu'une garde refuse ; réponse illisible ⇒ 503, aucun appel ; 7. appel au fournisseur avec un délai de 25 s ; 8. panne ⇒ crédit
rendu (`vrm_ia_rendre`), la dépense réservée reste comptée (borne haute) ; succès ⇒ dépense ramenée au réel (`vrm_ia_regler`).

Crédits : une génération d'annonce = 1 crédit pour les 3 premières générations d'un même article dans le mois (publiée par
l'extension, à la main ou pas du tout) ; une génération = jusqu'à 30 demandes (la catégorie cran par cran) ; une réponse = 1.

Budget par compte (caché, protège l'installation) : Tout VRM 1,50 €/mois, Illimité 20 €/mois ; au-delà : « usage inhabituel ».

## Le fournisseur, la confidentialité

- Google, API Gemini, modèle par défaut `gemini-2.5-flash` (`IA_EN_LIGNE_MODELE` pour en changer), JSON contraint
  (`responseJsonSchema`), `thinkingBudget: 0`, images en résolution moyenne, réduites à 768 px par l'app.
- **Aucun entraînement** : au niveau PAYANT (compte Google Cloud avec facturation), Google n'utilise ni les requêtes ni les
  réponses pour améliorer ses produits ; il les garde 55 jours pour détecter les abus seulement. Sources (lues le 22 déc. 2026) :
  conditions de l'API Gemini, « Paid Services » — https://ai.google.dev/gemini-api/terms (archive :
  https://ai.google.dev/gemini-api/terms-archive/terms_12_18_25) ; surveillance des abus —
  https://ai.google.dev/gemini-api/docs/usage-policies. ⚠️ Le niveau GRATUIT d'AI Studio, lui, sert à entraîner : la clé doit
  venir d'un projet AVEC facturation.
- VRM n'écrit aucun contenu dans ses journaux (seulement le code HTTP du fournisseur) ; la base ne garde que des NOMBRES
  (compteurs, générations, dépense).

## Coûts estimés (source : https://cloud.google.com/vertex-ai/generative-ai/pricing, lue le 22 déc. 2026 ; 1 $ compté 1 €, borne haute)

Gemini 2.5 Flash : 0,30 $ / million de jetons en entrée (texte, image), 2,50 $ / million en sortie ; une image 1024² ≈ 1 290 jetons.

| geste | jetons (ordre de grandeur) | coût |
|---|---|---|
| une annonce (3–4 photos 768 px + consigne + catalogue, ~600 jetons en sortie) | ~6 000 entrée + 600 sortie | **≈ 0,003 €** en une demande ; **≈ 0,006 €** avec la catégorie cran par cran |
| une réponse à un acheteur (contexte + mémoire + message) | ~1 200 entrée + 150 sortie | **≈ 0,00075 €** |
| la plus grosse demande permise (6 images, 24 000 caractères, 2 048 en sortie) — ce que la base réserve | | 0,0146 € |

Par mois : Tout VRM au maximum ≈ 25 × 0,006 + 500 × 0,00075 ≈ **0,53 €** (sur 20 €) ; Illimité, un gros vendeur (300 annonces,
3 000 réponses) ≈ 4 € ; au plafond caché ≈ 27 €, mais le budget du compte arrête à **20 €** (sur 25 €, ~24,40 € après Stripe).

## Pour les trois branches en cours (ne pas toucher leurs fichiers ici)

- `claude/ia-categories-22dec` (`categoriePropose`, descente cran par cran) et `claude/annonce-complete-22dec` (`iaPublier`,
  `iaToutRemplir`) : elles parlent à un objet « API Prompt » (`api.create()` → `session.prompt(entree, { responseConstraint })`).
  Brancher : `const moteur = choisirMoteur({ etatChrome, enLigne: await etatEnLigne({ entetes: enTeteSession }) })` ; si
  `'en-ligne'` : `api = apiEnLigne({ sorte: 'annonce', article: <id stable de l'article>, entetes: enTeteSession })`, à passer à
  la place de `LanguageModel`. UNE session = UNE génération (garder la même session pour toute la descente d'un article). Leur
  validation (valeurs du catalogue, « n'invente rien ») s'applique telle quelle. Pour tout d'un coup : `genererAnnonce()`
  (titre, description, hashtags, motsCles 5–10, categorie, marque, taille, etat, couleurs, matiere, retouches), déjà validé par
  `validerAnnonce` ; à donner aussi à qui publie à la main (copier).
- `claude/ia-reponses-22dec` (`reponseAcheteur`, `construireContexte()`, `memoireVendeur()`) : `apiEnLigne({ sorte: 'reponse',
  article: <id de la conversation>, contexte: construireContexte(...), memoire: memoireVendeur(...), entetes })`. La route ajoute
  ces deux blocs au texte, étiquetés, bornés (8 000 / 4 000 caractères, sinon 400) et comptés dans le coût — rien d'autre. Leur
  filtre et le plancher intouchable restent la dernière porte. Tant que leur branche n'est pas fusionnée : ne rien passer
  (`contexte`/`memoire` facultatifs).

## Gestes de Julien (dans cet ordre)

1. Google Cloud : un projet AVEC facturation (niveau payant), activer l'API Gemini (« Generative Language API »), créer une clé
   d'API restreinte à cette API ; mettre une alerte de budget (ex. 50 €) dans la facturation Google.
2. Vercel → Settings → Environment Variables : `IA_EN_LIGNE_CLE` = la clé (Production) ; facultatif `IA_EN_LIGNE_MODELE`.
   Sans elle, la route dit « pas branchée » et rien ne part.
3. Supabase → SQL Editor : coller `supabase/migrations/067-ia-en-ligne.sql` → Run (AVANT les prix Stripe).
4. Stripe → Produits : prix **`vrm_illimite_mensuel` = 25,00 € / mois** (obligatoire pour ouvrir Illimité) ; **`vrm_illimite_annuel`
   = 250,00 € / an** (10 mois, comme les autres — **à confirmer** par Julien). Tant qu'ils n'existent pas, la carte dit
   « Paiement pas encore ouvert ».
5. Faire relire les CGV (article 2 : Illimité, IA en ligne, usage raisonnable) et la politique de confidentialité (Google).
6. Confirmer les constantes : budget Tout VRM 1,50 €, Illimité 20 €, plafond global 200 €/mois (`api/_lib/plan-offres.js`,
   `plan-regle.js`).

## Ce qui reste à faire (hors de cette branche)

- ⚠️ **L'extension** (prochain train d'extension, avec SA version et SON zip — pas fait ici pour ne pas croiser le train en
  cours) : traiter `illimite` comme `pro` dans `vinted-sync-extension/background.js` — `OFFRE_PLANS` (l. ~46794),
  `kopsDansOffre` (`plan === 'pro'`, deux copies), `offreDeReponse` (`filigrane` / `numerosVrm` : `plan === 'pro'`). Sans ça,
  un abonné Illimité verrait dans le PANNEAU de l'extension l'offre « pas sue » et Kops caché (l'app et le serveur, eux, le
  traitent déjà comme Tout VRM : `droitsDuPlan('illimite')`, `plateformeDansOffre`). Aucun abonné Illimité ne peut exister
  avant que Julien crée le prix Stripe : faire ce lot AVANT.

- Brancher les trois modules ci-dessus sur `apiEnLigne` (leurs branches).
- Le budget « 20 € » d'Illimité est un garde-fou : s'il est souvent atteint, monter le prix ou baisser le plafond caché.
