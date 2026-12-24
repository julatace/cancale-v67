# Test d'intrusion de VRM — périmètre et règles d'engagement (24 déc. 2026, proposition 87)

> Document à remettre au prestataire **avec** une lettre d'autorisation signée par Julien (§8). Il ne contient
> **aucun secret** : ni clé, ni mot de passe, ni donnée de client. Les accès de test se donnent à part, par un
> canal privé, le jour du lancement, et sont **révoqués** à la fin.
> Le dépôt est public (`julatace/cancale-v67`) : le testeur peut le lire (test « boîte grise »).

## 1. Ce qu'est VRM, en trois lignes
Outil de gestion pour revendeurs de seconde main : une app web (React, servie par Vercel), des fonctions
serverless (`api/*.js`, Node), une base Supabase (Postgres + Auth, accès direct du navigateur protégé par RLS),
une extension de navigateur (Manifest V3) qui lit les comptes de revente du vendeur et exécute ses gestes,
un paiement Stripe (Checkout + webhook).

## 2. Environnement de test — PAS la production
Règle de Julien : **aucune donnée de test dans la base de production.** Le test se fait sur une **recette** :
- un projet Supabase **séparé** (schéma refait depuis `supabase/migrations/`, aucune donnée réelle) ;
- un déploiement Vercel de **prévisualisation** branché sur ce projet (variables propres à la recette) ;
- Stripe en **mode test** (clés `sk_test_…`, cartes de test) ;
- l'extension chargée « non empaquetée », pointée vers la recette.
Sur la production (https://vrm.center), seules les vérifications **passives** sont permises : en-têtes HTTP,
TLS, DNS, fichiers publics (`/.well-known/`, `/legal/`, `/aide/`). Aucune création de compte, aucune requête
d'écriture, aucun balayage automatisé.

## 3. Dans le périmètre (sur la recette)
| zone | ce qu'on veut savoir |
|---|---|
| **Authentification** (Supabase Auth via l'app) : inscription, connexion, mot de passe oublié, lien magique / code, double vérification TOTP, déconnexion, anti-robot | prise de compte, contournement de la double vérification, énumération d'adresses, jetons de récupération réutilisables, fixation de session |
| **Cloisonnement des données** (PostgREST + RLS) avec la clé publique `anon` et un jeton de vendeur A | lire / écrire / supprimer une ligne du vendeur B (`app_data`, `vinted_accounts`, tables de messages, colis, abonnements…), appeler une fonction RPC hors de son rôle |
| **Fonctions RPC `SECURITY DEFINER`** : le conseiller de Supabase (24 déc.) en liste **53** appelables par tout vendeur connecté (`/rest/v1/rpc/vrm_accomp_*`, `vrm_communaute_*`, `vrm_acces*`…) | chacune vérifie-t-elle QUI l'appelle (`auth.uid()`) avant de lire ou d'écrire pour un groupe, un membre, une adhésion passés en paramètre ? |
| **Fonctions `api/`** : `compte`, `ai`, `ebay`, `email-inbound`, `email-rattacher`, `push`, `relais`, `ship-reminders`, `vinted-connect`, `vinted-proxy`, `vinted-refresh`, `widget` | contrôle d'accès de chaque `mode=…`, IDOR (identifiant d'un autre vendeur), injection, SSRF (`vinted-proxy`, `relais`), contournement des secrets d'appel (webhook Stripe signé, e-mails entrants, crons), limites de débit |
| **Liens partagés** : `/f/<jeton>` (facture), `/c/<jeton>` (comptable), `/a/<jeton>` (aidant, mode équipe), `/catalogue/<jeton>`, `/pa/<jeton>` (espace partenaire), `/r/<code>` (parrainage) | jetons devinables ou énumérables, accès au-delà de ce que le lien promet, lien révoqué encore valable |
| **Mode équipe** (en-tête `x-vrm-equipe`) | un membre invité qui lit des montants, écrit hors de ses missions, garde l'accès après retrait |
| **Abonnement** | obtenir les fonctions payantes sans payer (manipulation du client, rejeu de webhook, essai répété), changer l'offre d'un autre |
| **App web** | XSS (stockée via titres d'annonces, messages, noms de fichiers, e-mails entrants rendus), CSP, détournement de clic, redirections ouvertes (`/?parrain=`, `/?p=`…), fuite de jetons dans l'URL ou le `Referer` |
| **Extension** (code dans `vinted-sync-extension/`) | une page web quelconque qui commande l'extension (pont `bridge.js`, messages `postMessage`, `externally_connectable`), lecture de la session VRM par un autre site, exécution de code venu du serveur, sortie des plafonds d'actions |
| **E-mails entrants** | attribuer un e-mail au mauvais vendeur, faire prouver une adresse qui n'est pas à soi |

## 4. Hors périmètre — interdit
- **Les sites tiers** : Vinted, Leboncoin, eBay, Vestiaire Collective, transporteurs, Stripe, Supabase, Vercel,
  GitHub, Google, Cloudflare (Turnstile). On teste **la façon dont VRM les utilise**, jamais leurs serveurs.
  (Supabase et Vercel ont leurs propres règles : pas de test de leur infrastructure.)
- Les comptes de revente réels de quiconque ; utiliser uniquement des comptes de test créés pour l'occasion.
- Déni de service, tests de charge, saturation de quotas (Vercel gratuit : 100 déploiements / 24 h ; e-mails).
- Ingénierie sociale envers Julien, ses clients ou ses prestataires ; accès physique.
- Toute action sur https://vrm.center autre que passive (§2).
- Conserver des données au-delà de la mission.

## 5. Règles d'engagement
- Fenêtre : dates et heures convenues par écrit ; Julien joignable pendant la fenêtre (contact donné à part).
- Une faille **critique** (prise de compte, lecture des données d'un autre vendeur, exécution de code) se
  signale **dans les 24 h**, sans attendre le rapport.
- Si une donnée réelle apparaît malgré tout (erreur de configuration de la recette) : arrêter, prévenir, ne
  rien copier.
- Automatisation : outils de balayage permis sur la recette seulement, avec un débit raisonnable.
- Fin de mission : comptes de test supprimés, jetons révoqués, projet de recette détruit ou réinitialisé.

## 6. Ce qui est remis au testeur (à part, jamais dans ce fichier)
- l'adresse de la recette et sa clé publique `anon` ;
- deux comptes vendeur de test (A et B) + un compte « membre d'équipe » ;
- l'extension de la version en cours (zip) ;
- un accès en lecture aux journaux de la recette si demandé.
**Jamais** : la clé de service Supabase, les clés Stripe de production, `EMAIL_INBOUND_SECRET`, un jeton
d'administrateur, un accès à la production.

## 7. Rapport attendu
- Chaque constat : description, étapes pour le reproduire, impact, gravité (CVSS 3.1 ou 4.0), correction
  proposée ;
- un résumé lisible par un non-développeur (Julien) : « ce qui est grave, ce qui peut attendre » ;
- une **contre-vérification** gratuite ou incluse après correction.

## 8. Lettre d'autorisation (à signer par Julien)
« Je soussigné(e) …, éditeur de VRM (…, SIRET …), autorise … à mener un test d'intrusion du … au …, sur le
périmètre décrit dans le document « Test d'intrusion de VRM — périmètre et règles d'engagement » du 24 déc.
2026, et sur lui seul. Fait à …, le … »

## 9. Comment trouver le prestataire
- Plateformes françaises de tests et de prime aux bogues (programme privé, paiement par faille) ou un
  indépendant certifié (OSCP, OSWE) ; pour un service de cette taille, un test applicatif de **3 à 5 jours**
  suffit en général.
- Demander : une référence de mission web + Supabase/PostgREST ou Firebase, une assurance responsabilité
  civile professionnelle, un accord de confidentialité.
- À lire avant : `SECURITE.md` (état réel), `docs/passation/2026-12-10-securite-milliers.md` (ce qui reste).
