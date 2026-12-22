# 22 déc. 2026 — Audit complet de VRM (lecture seule)

Demande de Julien : « lance des agents qualifiés dans chaque domaine… tous les défauts de l'application, visuel,
technique, absolument tout ». Huit regards, l'un après l'autre, **sans rien changer au code ni à la base** :
clés et secrets, paiement, extension, chiffres, visuel, parcours d'un nouveau client, vitesse, sécurité serveur.

- Base de l'audit : `main` = `102877e12e` (en ligne, extension 5.747.0), plus les branches poussées et pas encore
  fusionnées (relevé du 22 déc. vers 11 h UTC). Un défaut déjà réglé dans une branche est noté
  « corrigé dans `<branche>` ».
- Dépôt PUBLIC : les points de sécurité ou de confidentialité **non corrigés** ne sont pas décrits ici
  (« détail transmis » = donné à la session qui a commandé l'audit, hors du dépôt).
- La machine était très chargée pendant l'audit (plusieurs builds d'autres sessions, 15 Go de mémoire pleins) :
  deux audits et deux bancs ont été tués avant la fin. C'est dit à chaque fois ; un « pas fini » n'est ni un rouge
  ni un vert.

---

## A. AVANT DE VENDRE (bloque l'encaissement ou trompe le client)

| # | défaut | où | geste |
|---|---|---|---|
| A1 | **Le paiement est fermé** : `telephone` et `mediateur` sont vides ; le serveur refuse d'ouvrir le paiement tant qu'un champ obligatoire manque (c'est voulu). | `public/legal/editeur.js:21`, `:23` | Julien : donner son numéro et choisir un médiateur de la consommation agréé (adhésion payante), puis une session les pose. |
| A2 | **Les prix en ligne ne sont pas ceux décidés.** `main` vend encore Gratuit / 10 € / **15 €** / 20 € (CGV, app, accueil). Décision finale : Gratuit / Extension 10 € / Tout VRM 20 €. | `api/_lib/plan-offres.js:16-18`, `public/legal/cgv.html:19` et `:27`, `src/abonnement/OffresVitrine.jsx:19` | **Corrigé dans `claude/offres-finales-21dec`**, contenu dans `claude/train-ext-11-22dec` (CGV à 10 € / 20 € vérifiées). Mettre ce train en ligne. |
| A3 | **Les 4 prix Stripe n'existent pas encore** (`vrm_extension_mensuel` 10 €, `vrm_extension_annuel` 100 €, `vrm_toutes_mensuel` 20 €, `vrm_toutes_annuel` 200 €), ni `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET`. | `api/_lib/plan-regle.js:62-67` | Julien, dans Stripe, APRÈS la mise en ligne du train ext 11 (sinon les clés ne correspondent pas aux CGV). |
| A4 | **Six défauts d'abonnement corrigés mais dans AUCUN train** (même offre vue par l'app et l'extension, impayé de plus de 14 jours, baisse d'offre, ordre des messages de Stripe, etc.). | branche `claude/abonnement-bout-en-bout-22dec` (+28 commits, banc `audit-abonnement-cycle.cjs`, 12 scénarios) | La faire entrer dans le prochain train app **avant** d'ouvrir le paiement. |
| A5 | **Un nouveau client ne reçoit aucun e-mail** tant que le SMTP personnalisé n'est pas allumé dans Supabase (sans lui, Supabase n'écrit qu'aux membres de l'équipe du projet). Pas d'e-mail ⇒ pas de confirmation ⇒ pas de compte. | `docs/passation/2026-12-18-inscription-connexion.md` §4 | Julien : Supabase → Authentication → SMTP (Brevo), limite 100/h, puis recoller les 12 modèles (`docs/emails/supabase/LISEZMOI.md`). |
| A6 | **L'extension n'est pas sur le Chrome Web Store** : un client doit télécharger un zip, activer le mode développeur et charger un dossier. C'est le plus gros frein du parcours (et Chrome affiche un avertissement à chaque démarrage). | `src/extensionLien.js:9`, `docs/web-store/LISEZMOI.md` | Julien : compte développeur (5 $), envoyer `VRM-extension-webstore.zip` en « non répertoriée », donner l'adresse de la fiche à une session. |
| A7 | **Lancement « Vinted seul » pas en ligne** : sur `main`, un client voit encore Leboncoin, Vestiaire et eBay comme ouverts, alors que Julien veut « Bientôt » pour eux. | — | **Corrigé dans `claude/vinted-seul-22dec`** (+26), qui n'est dans AUCUN train (repris dans `ebay-niveau-22dec` et `lbc-vc-niveau-22dec`, pas fusionnées non plus). Le mettre dans le train app 4. |
| A8 | **L'Administration ne s'ouvre pas sur son compte principal.** | — | **Corrigé dans `claude/admin-visible-22dec`** (lecture du propriétaire réessayée, entrée dans le menu ⋯), dans AUCUN train. Le fusionner puis le vérifier avec lui. |
| A9 | **Migrations attendues** : 063 (offres) et la migration des comptes par offre ne sont pas appliquées ; sans elles, la limite « 5 comptes » de l'offre à 10 € n'est pas tenue par le serveur (le code est sûr sans elles : rien n'est bridé, mais rien n'est limité non plus). | `supabase/migrations/063-offres-gratuit-extension.sql` | Julien, sur l'accord d'une session et avec le pas à pas, au moment d'ouvrir le paiement. |
| A10 | **Deux migrations portent le même numéro 064** : `064-comptes-offre.sql` (train ext 11, offres) et `064-droits-restants.sql` (train app 4, sécurité). Le second train fusionné aura deux 064 : risque d'en appliquer une seule, ou dans le mauvais ordre. | `supabase/migrations/` des deux trains ; `design-final-22dec` ajoute une 065 | Renommer l'une en 065 (et décaler `065-places-liberer` en 066) dans le train qui fusionne en second. |
| A11 | **2 points de sécurité / confidentialité, détail transmis.** | — | Voir le rapport remis hors du dépôt. |

---

## B. IMPORTANT (à faire dans les jours qui suivent)

### Paiement, offres, parrainage
| # | défaut | où | geste |
|---|---|---|---|
| B1 | `CLAUDE.md` §3 « Offres » dit encore 20 déc. (10/15/20) sur `main`. | `CLAUDE.md:125` | Corrigé dans `train-ext-11-22dec` (ligne du 21 déc.). |
| B2 | Une carte de `main` parle encore de « 25,00 € » (ancienne offre Pro) dans les commentaires et les bancs des cartes Solo/Pro. | `src/abonnement/PlansSoloPro.jsx:34` | Vérifier que le train ext 11 retire bien `PlansSoloPro` de l'écran ; sinon le retirer. |
| B3 | **Parrainage : le « J'ai versé » n'est pas atomique.** Le serveur relit le reste dû puis écrit : deux clics au même instant (deux onglets) peuvent noter deux versements. Julien a demandé « ne jamais payer deux fois », testé à deux onglets. | `claude/parrainage-julien-22dec` : `api/_lib/parrainage-gains.js:435-440` | Écrire le versement par une fonction SQL qui vérifie et écrit en une fois (ou une ligne de demande `RET-xxxx` unique dont l'état passe « ouverte » → « versée » par comparer-et-échanger), puis un banc qui envoie deux « Versé » en parallèle. |
| B4 | Parrainage : la **demande de retrait** (ligne unique `RET-0042`, montant figé, une seule ouverte, libellé de virement) et le choix **« Payer mon abonnement avec »** demandés le 22 déc. ne sont pas encore construits ; la référence actuelle (`VRM P-CODE-n`) dépend du nombre de versements, donc deux versements simultanés auraient la même. | même branche, `api/_lib/parrainage-regle.js` (`referenceVirement`) | Finir selon `2026-12-22-passation-complete.md` §0.2 ; le programme reste éteint (`vrm_reglages.parrainage = '0'`) tant que ce n'est pas fait. |
| B5 | Parrainage : la règle dans le code dit « 1 semaine offerte » au parrain abonné et −10 % au filleul ; la décision finale est **20 % de chaque paiement**, retrait dès 50 €. Le 20 % et les 50 € y sont ; la semaine offerte en plus est à confirmer avec Julien. | `api/_lib/parrainage-regle.js:56-59` | Lui poser la question en une phrase. |
| B6 | Aucune fonction « répondre à tous » n'existe dans le code (ni l'app ni l'extension) ; si elle fait partie de ce qui a été promis pour l'offre à 10 €, la promesse est fausse. La phrase de l'offre (train ext 11) ne la promet pas. | `api/_lib/plan-offres.js` (train ext 11) | Demander à Julien ce qu'il entend par « répondre à tous » (réponses rapides ? relances ?) avant de l'écrire où que ce soit. |

### Trains et branches
| # | défaut | où | geste |
|---|---|---|---|
| B7 | **Beaucoup de travail fini n'est dans aucun train** : `design-final-22dec` (+106), `publication-programmee-22dec` (+47), `parcours-inconnu-22dec` (+38), `accueil-iphone-22dec` (+36), `nouveau-fin-22dec` (+31), `emails-signaler-21dec` (+28), `ebay-niveau-22dec` (+27), `lbc-vc-niveau-22dec` (+26), `landing-seo-21dec` (+24), `lancement-secours-22dec`, `bilan-vacances-22dec`, `erreurs-rgpd-22dec`, `admin-stats-22dec`, `ia-categories-22dec`, `cloud-annonces-22dec`, `recherche-unique-22dec`. | `git branch -r` | Les répartir entre train app 4 et train ext 11 (celles qui touchent `vinted-sync-extension/` vont dans l'extension, par numéro de version). |
| B8 | `detecteur-vinted-22dec` modifie l'extension sans monter sa version (5.747.0). | `vinted-sync-extension/manifest.json` de la branche | Sans gravité tant qu'elle passe par le train ext 11 (5.761.0) ; ne jamais la fusionner seule. |

### Sécurité (déjà corrigé dans une branche)
| # | défaut | où | geste |
|---|---|---|---|
| B9 | « Signaler un problème » : 5 par heure mais pas de plafond par jour sur `main`. | `api/_lib/signalement.js` | Corrigé dans `securite-rls-22dec` (10 par jour), contenu dans `train-app-4-22dec`. |
| B10 | Droits en trop sur de vieilles tables et une séquence (la RLS les bloquait déjà). | `supabase/migrations/064-droits-restants.sql` (train app 4) | Julien l'applique après la fusion (attention au numéro, A10). |
| B11 | Gestes Supabase de vérification (Security Advisor, seaux privés, schémas exposés, alerte d'égress). | `docs/passation/2026-12-22-securite-rls.md` §4 | Julien, 5 minutes. |

### Visuel (design « comme Vintex »)
| # | défaut | où | geste |
|---|---|---|---|
| B12 | « Relier mon compte eBay » n'a pas l'encre du bouton plein (banc `bouton-plein` B3, rouge sur le build du train app 4). | écran eBay, 1512 sombre | Lui donner `--n-plein` / `--n-sur-plein`. |
| B13 | Annonces « Tous / En ligne / Brouillons / Toutes » et Ventes « Tous / En cours / Terminées » sont encore des capsules à bord (pas des tuiles + une diode). | captures 390 sombre de l'audit (build train app 4) | Passer en tuiles + diode, écran par écran, avec un banc qui échoue avant (liste du 21 déc.). |
| B14 | Ventes au téléphone : une puce « Tous » puis le mot « Toutes » juste dessous disent deux fois la même chose ; le bouton « Imprimer les bordereaux » grisé occupe toute la largeur et ressemble à un second bouton plein. | `src/natif/ecrans/Ventes.jsx` (capture `ventes` 390 sombre) | Retirer le mot redit ; un bouton éteint en `.sb-touche`, pas en forme pleine. |
| B15 | **Le banc `design-passe` ne charge plus ses données** : sur le build du train app 4, Ventes affiche « Je n'ai pas pu lire tes données » et les autres écrans restent en squelettes ; il ne juge donc plus rien de réel. `puces-egales` ne trouve plus ses rangées (« P0 : 0 rangée »). | `scripts/bancs/design-passe.cjs`, `scripts/bancs/puces-egales.cjs` | Mettre leur fausse base à la forme d'aujourd'hui, puis refaire la passe visuelle 390/1512 sur une machine libre. |

### Chiffres
| # | défaut | où | geste |
|---|---|---|---|
| B16 | Audits des règles §5 **verts** sur `main` : `audit-urssaf`, `audit-benefice` (53), `audit-preuve-vente` (94), `audit-identite`. Reste ouvert (passation du 22 déc. §5) : la note URSSAF perdue au repli des notifications. | `docs/passation/2026-12-22-passation-complete.md` §5 q.7 | Demander à Julien s'il la veut de retour. |
| B17 | L'e-mail Vinted « Ton colis a été livré dans le Point Relais » compte encore comme une arrivée (alors que « Ton colis a été livré » n'en est plus une, décision de Julien). | `api/_lib/achat-arrive-relais.js` | Lui demander si la même décision s'applique. |

### Parcours d'un nouveau client
| # | défaut | où | geste |
|---|---|---|---|
| B18 | Le code de parrainage ne se tape pas à l'inscription sur `main` (seulement par lien). | `src/ecrans/Connexion.jsx` | Corrigé dans `parrainage-julien-22dec` (champ facultatif), dans aucun train. |
| B19 | Sans réseau, l'app reste sur l'écran de chargement. | — | En cours dans `claude/hors-ligne-22dec`. |
| B20 | Premier lancement guidé (« Étape N sur 4 ») et refonte du parcours : pas en ligne. | — | `premier-lancement-21dec` est dans le train ext 11 ; `parcours-inconnu-22dec` dans aucun train. |

---

## C. PLUS TARD

| # | défaut | où | geste |
|---|---|---|---|
| C1 | **Poids de l'app** (build du train app 4) : le morceau principal `App` pèse 3,2 Mo (1,0 Mo compressé) ; le dictionnaire `fr-reste` 1,4 Mo (405 Ko compressé) ; chaque autre langue ~1,6 Mo alors que le choix de langue est caché ; carte `maplibre-gl` 1 Mo. 30 Mo de JS au total dans `dist/assets`. | `dist/assets/App-*.js`, `fr-reste-*.js` | Vérifier par `budget-vitesse` sur une machine libre (pas lancé : machine saturée) ; découper `App` (écrans à la demande), ne charger `fr-reste` que pour l'écran qui en a besoin. |
| C2 | `audit-coherence` (tué par manque de mémoire) et `audit-traduction` (coupé à 5 min) n'ont pas pu finir pendant l'audit ; ils passent en CI. | `scripts/audit-coherence.cjs`, `scripts/audit-traduction.cjs` | Rien, sauf s'ils sont rouges dans la CI du prochain train. |
| C3 | 1 510 images sont dans le dépôt public (captures de revue, d'audit, visuels). Une seule a été relue image par image pendant cet audit. | `docs/captures-revue/`, `docs/audits/`, racine | Une session relit les captures hors `public/` et `src/` et retire celles qui montrent une vraie donnée. |
| C4 | Fichiers de travail oubliés à la racine : `dbg.png` (capture vide), `.colisprobe.cjs` (essai ponctuel). | racine du dépôt | Les retirer. |
| C5 | Résiliation en 5 touches ; un lien direct « Résilier mon abonnement » dans le pied des pages légales est conseillé. | `docs/passation/2026-12-21-securite-conformite.md`, geste 3 | Accord de Julien (texte légal). |
| C6 | Messages Kops : texte complet ou aperçu seul ? `audit-kops-capte` interdit aujourd'hui les corps de message. | passation du 22 déc. §5 q.5 | Lui demander. |

---

## Ce qui a été vérifié et qui est bon

- **Clés et secrets** : historique complet de `main` (22 587 commits) et toutes les branches depuis le 19 déc. relus
  par motifs (Stripe, Supabase `service_role`, AWS, GitHub, Google, Brevo, SendGrid, Resend, clés privées) : seulement
  des faux de banc et de la documentation. La seule clé écrite dans le code est la clé publique `anon` (normal).
  `audit-secrets` vert.
- **Routes serveur** : `audit-routes-auth` (train app 4) rejoué en local : 1 128 appels, 12 fonctions, sans jeton,
  jeton forgé, compte A qui demande B ⇒ **0 défaut**. Rien n'a été envoyé à la production.
- **Paiement** : `audit-abonnement` (105), `audit-plans-solo-pro` (73), `audit-lancement` (35), `audit-csp` verts sur `main`.
- **Extension** : `audit-extension-zip` vert (le zip servi est celui du code) ; `audit-fonctions-api` vert (12 fonctions) ;
  versions du train ext 11 cohérentes (manifeste = `extension-version.json` = 5.761.0).
- **Textes** : `audit-article-pas-paire` et `audit-sans-concurrents` verts.
- **Production** : les contrôles de `main` après la mise en ligne du 22 déc. sont verts (parcours critiques,
  « comme un vrai client », contrôle de production, sauvegarde quotidienne).
