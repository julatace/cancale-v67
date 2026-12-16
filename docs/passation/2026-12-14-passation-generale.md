# Passation générale — 14 décembre 2026 (matin)

À lire après `CLAUDE.md`. Récit de la session du 13 au 14 déc. : ce qui est en ligne, ce qui attend sur une
branche, ce qui bloque, et les gestes de Julien.

## 1. 🔴 Urgence : vrm.center est ÉTEINT par Vercel

- Depuis la nuit du 13 au 14 déc., toute adresse de vrm.center (pages et `api/*`) répond
  **`402 Payment Required — DEPLOYMENT_DISABLED`** (vérifié par l'outil Vercel, `/api/sante`).
- Ni le code ni la base n'y sont pour rien : Supabase `ACTIVE_HEALTHY`, aucune erreur d'exécution, aucun journal
  depuis la coupure (les requêtes n'atteignent plus les fonctions).
- L'équipe Vercel du projet est **en Pro depuis le 12 déc.** (facturation au jour, période jusqu'au 12 janv.).
  Le compte utilisateur, lui, est encore marqué « hobby », avec un essai Pro disponible.
  Causes probables : **paiement refusé** (carte absente, expirée ou refusée) ou **plafond de dépense atteint**
  (Spend Management met le site en pause).
- `unpause_project` a été essayé depuis la session : sans effet. Le blocage est sur le compte, pas sur le projet.
- **Geste de Julien (seul possible)** : se connecter à vercel.com avec l'adresse e-mail du compte Vercel
  (« Continue with Email », ou « Continue with GitHub »), puis Settings → Billing : payer la facture ou changer la
  carte, ou relever le plafond puis « Resume ». Le site revient en 1 à 2 min. Il a dit le 14 déc. ne pas avoir
  accès : il faut retrouver qui a la boîte de cette adresse.
- **Après le retour** : regarder Usage (ce qui a le plus consommé) et réduire la fréquence des appels de l'app et
  de l'extension au serveur si besoin.

## 2. En ligne avant la coupure (mergé sur `main`)

| PR | quoi | détail |
|---|---|---|
| #2062 | Pop-up en île aux couleurs du thème ; carte « à retirer ailleurs » arrivée pendant la visite : EN HAUT, opaque, effacée après 10 s | `2026-12-13-ile-retour.md`, banc `retrait-guide` R7 |
| #2063 | Vente annulée dès l'e-mail Vinted « Commande mise à jour » qui CONSTATE l'annulation (identité = conversation du lien, jamais le titre ; l'état le plus frais gagne) | `2026-12-13-annulation-email.md`, `audit-annulation-email` |

## 3. Prêt sur des branches, PAS en ligne

Tout est rassemblé (vrais merges) sur **`claude/integration-14dec`** par un agent d'intégration (en cours au moment
de l'écriture : vérifier son dernier commit et ses audits avant d'ouvrir la PR).

| branche | contenu |
|---|---|
| `claude/fix-ci-budget-13dec` | budget-vitesse et pannes-balayage (rouges de la PR #2061) |
| `claude/fix-achats-iphone-13dec` | changer d'onglet ramène en haut ; « 0 » de l'onglet choisi lisible |
| `claude/fix-lignes-prix-13dec` | banc S11 : juge le texte peint (l'app n'avait pas de chevauchement) |
| `claude/fix-messages-13dec` | Messages iPhone : la ligne « en cours de lecture » ne masque plus |
| `claude/fix-chargement-journee-13dec` | Ma journée en chargement |
| `claude/fix-cibles-entete-13dec` | cibles sous l'en-tête, focus rendu |
| `claude/fix-liens-13dec` | liens entre écrans (Quoi de neuf, contrôle de nuit, Paramètres, aides), audit `liens-ecrans` |
| `claude/fix-reglages-13dec` | 9 constats de Paramètres |
| `claude/fix-chiffres-13dec` | constats 15–22 (chiffres incohérents) — relancé, vérifier qu'il est fini |
| `claude/sortir-parametres-13dec` | PR #2061 ouverte : boucle Menu ↔ Paramètres, « Enregistrement… » après un geste |
| `claude/espace-site-13dec` | onglet Vinted / Leboncoin / Vestiaire = un espace complet ; navigation (constats 1–7, 12–14, 23, K4–K6) |
| `claude/stats-journee-13dec` | Ma journée : indicateurs jour · semaine · mois ; à l'ordinateur CA et ventes une seule fois ; Top marque taille normale |
| `claude/stats-achats-13dec` | Statistiques d'achats (Achats → ⋯, Argent → Statistiques) |
| `claude/compta-estimation-13dec` | Compta : « 2025 · 12 ventes datées sur 67 », année estimée au mois de vente ; URSSAF reste strict (« + X € estimés » à côté) |
| `claude/ventes-relais-13dec` | Achats téléphone : 4 cases sur la largeur, logo du transporteur à retirer ; refonte ordinateur |
| `claude/extension-sobre-13dec` | extension 5.646.0 : panneau sobre |

Captures montrées à Julien : stats Ma journée, stats d'achats, Achats en cours / finalisés / annulés, Compta
estimation. Il a dit « Faut tt » (tout mettre en ligne) le 14 déc.

**Pour livrer, une fois Vercel rallumé** : PR de `claude/integration-14dec` vers `main`, CI verte (les deux
contrôles « non bloquants » WebKit et Vitesse étaient déjà rouges sur main), merge, vérifier le déploiement
(outil Vercel `list_deployments`, puis `/api/sante`), fermer la PR #2061 comme remplacée. Puis : ligne CLAUDE.md §9
par lot si l'intégration ne les a pas, et dire à Julien de réinstaller l'extension (5.646.0 ou plus).

## 4. Constats et décisions de la session

- **Compta d'un ami « vide pour l'année dernière »** : mesuré, ses 214 ventes sont captées (67 de 2025), mais le
  CA est daté au VERSEMENT, lu une vente à la fois (20/h, la plus récente d'abord) : 8 lues sur 214 au moment de la
  mesure. Décision de Julien : dire où en est la lecture ET estimer l'année au mois de vente (branche
  compta-estimation).
- **Annulation par e-mail** : décision de Julien (« je veux que ça soit mis à jour avant de capter sur Vinted »).
  Remplace, pour une annulation CONSTATÉE, la règle « Commande mise à jour = sans action ». Non relus : les e-mails
  reçus avant ; non lu par le widget, les rappels serveur et l'extension (ils suivent la lecture Vinted).
- **Pop-up** : « en haut et noir » (sa demande) → en haut, opaque, couleurs du thème.
- Contrôles déjà rouges sur `main` (pas des régressions) : Nuit chromium/webkit, `sauvegarde` (secrets GitHub
  `SUPABASE_DB_URL`, `SAUVEGARDE_PHRASE` non posés), `comptes-et-reception`, WebKit et Vitesse non bloquants ;
  `onglets-v3` (décalage 0,0002) et `pannes-balayage` (garde réseau, `src/tempsReel.js`) instables.

## 5. Questions laissées à Julien

- Les bêta-testeurs : accès gratuit, ou bloqués sur l'aperçu flouté sans abonnement ?
- Menu « Statut » des Ventes dans l'extension : il recoupe les filtres (gardé pour Livrée / Annulée / Pas su).
- Achats téléphone : la tête collante prend 270 px sur 659 ; ne coller que les onglets ?

## 6. Gestes de Julien

1. **Rallumer Vercel** (§1) — bloquant pour tout le reste.
2. Après la livraison : réinstaller l'extension (remplacer le dossier, ⟳ dans chaque Chrome).
3. Les gestes plus anciens restent dans CLAUDE.md §9 « Gestes encore attendus de Julien ».
