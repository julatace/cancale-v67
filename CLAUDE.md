# VRM — dossier de passation

**Lis ce fichier en entier avant de coder. Il est court exprès : il doit rester sous 60 Ko** (`wc -c CLAUDE.md` ; au-delà, déplacer tel quel le détail le plus ancien de §9 dans `docs/passation/`).
Le 31 octobre 2026 il pesait 1,36 Mo et étouffait chaque session : tout l'historique
détaillé (chaque chantier, chaque mesure, chaque revue, chaque preuve) a été
**déplacé tel quel**, sans rien réécrire, dans les fichiers ci-dessous. Ici ne restent
que les règles, les décisions et l'état actuel. Avant de toucher un sujet, **ouvre son
historique** (`grep` y marche très bien) : c'est là qu'est le « pourquoi ».

## Où est l'historique

| sujet | fichier |
|---|---|
| eBay (connexion, publication, règle d'offre, planificateur, agent, après-vente, multi-sites) | `docs/passation/historique-ebay.md` |
| Leboncoin (publication, sans booster, comptes, « à retirer », pause, suppression) | `docs/passation/historique-leboncoin.md` |
| Vestiaire Collective | `docs/passation/historique-vestiaire.md` |
| Vinted et l'extension (capture, pont, session, republication, navigateurs, versions) | `docs/passation/historique-vinted-extension.md` |
| Favoris, messages, offres | `docs/passation/historique-favoris-messages.md` |
| Colis, bordereaux, codes de retrait, suivi transporteur | `docs/passation/historique-colis-retraits.md` |
| Compta, URSSAF, bénéfice, DAC7, abonnement Stripe, CGV | `docs/passation/historique-compta-urssaf-abonnement.md` |
| Numéros de rangement (doublons, migration 013, panne de `main`, 017) | `docs/passation/historique-numeros.md` |
| Sécurité, base, routes serveur, emails, pannes, notifications, CSP, MFA | `docs/passation/historique-securite-base-serveur.md` |
| Interface, écrans, Stock 3D, photos, Ma journée, vitesse | `docs/passation/historique-interface-stock.md` |
| Communauté, Discord, mode équipe (016), Organisation | `docs/passation/historique-communaute-equipe.md` |
| Le reste | `docs/passation/historique-divers.md` |
| Les §1-4 et §6 complets d'avant l'allègement | `docs/passation/historique-regles-de-base.md` |
| Les sessions de juillet à septembre, en entier | `docs/journal-2026.md` |
| Passations datées (20 oct. → 30 oct.) | `docs/passation/*.md`, `docs/passation/README.md` |

⚠️ Le classement par thème a été fait automatiquement (mots du titre) : un paragraphe
peut être rangé dans un thème voisin. **Cherche dans tous les `historique-*.md`.**

⚠️ **Règle pour la suite** : une nouvelle session écrit son récit détaillé dans
l'historique du thème (ou un `docs/passation/AAAA-MM-JJ-*.md`) et n'ajoute ici
qu'**une ligne** dans « État actuel » (date · décision · où est le détail · geste de
Julien). Ne recolle jamais un long récit dans ce fichier.

---

## 1. Le projet en dix lignes

Julien revend des sneakers d'occasion sur Vinted (plusieurs comptes). **VRM** est
son outil de gestion : annonces, ventes, achats, colis, numéros de rangement,
comptabilité. Il n'est **pas développeur** et pilote tout par des sessions Claude.

| pièce | où | quoi |
|---|---|---|
| **App** | `src/App.jsx` — un seul fichier, ~22 000 lignes | React + Vite, styles en ligne |
| **Extension Chrome** | `vinted-sync-extension/` | capte les données Vinted depuis SON navigateur |
| **Serverless** | `api/*.js` | emails entrants, widget iPhone, notifications push, IA |
| **Données** | Supabase `app_data` (clé-valeur JSONB) + `vinted_accounts` | pas de vrai schéma relationnel |
| **Prod** | https://vrm.center (Vercel, auto-déployé sur `main`) | |
| **Dépôt** | `julatace/cancale-v67`, **PUBLIC** ⚠️ | une branche `claude/…` par session, fusionnée par PR (en cours : `claude/chantiers-2nov`) |

---

## 2. Les règles de Julien — permanentes, jamais à re-négocier

1. **Pousse à chaque modification.** Aucun travail ne reste en local : une session
   qui perd son conteneur perd tout, et la suivante le refait à l'envers.
   **Les branches d'agents aussi**, à chaque commit (7 chantiers perdus le 2 nov.).
2. **Déploie toi-même** (autorisation donnée le 5 septembre) : ouvrir une PR
   depuis la branche et la merger. Ne plus lui demander.
3. **N'invente jamais de données.** Aucune ligne de test dans la base de
   production. Les bancs servent des copies.
4. **« Même avec 50 articles identiques, tu ne dois pas pouvoir te tromper »** —
   aucun rapprochement par ressemblance (titre, marque, taille). Voir §5.
5. **Les prix d'achat ne se devinent jamais.** Depuis le 19 nov. (sa décision « 2 oui ») le montant du REÇU d'un achat relié par identité se pose seul (`src/prixAchatRecu.js`) ; un lot reste à saisir, une saisie n'est jamais écrasée.
6. **L'extension se livre en zip qui se dézippe en UN dossier.**
7. **Il n'est pas développeur** : une alerte qui ne dit pas quoi faire ne sert à
   rien ; un chiffre qu'on ne peut pas vérifier est invendable.
8. ⚠️ **22 déc. (Julien : « elle peut acheter, mais si le vendeur a renseigné qu'il voulait l'acheter ») : achat d'étiquette PERMIS si le vendeur l'active** (éteint par défaut), route officielle eBay (Logistics), prix exact vu puis SON toucher, jamais deux fois par commande (`api/_lib/ebay-etiquette-achat.js`, `audit-ebay-etiquette-achat`) ; jamais d'agrégateur, jamais « livraison gratuite ». Le reste de ce point vaut sans le réglage.
   **Sur eBay, c'est l'acheteur qui paie le bordereau** (11 octobre, mot pour
   mot : « pour ebay on est d'accord c'est l'acheteur qui paye le bordereau »).
   Son compte est en livraison gérée par eBay : l'acheteur paie le port à eBay,
   eBay fournit l'étiquette prépayée. VRM n'achète **jamais** une étiquette avec
   son argent, ne pose **jamais** « livraison gratuite », et le port n'est ni une
   recette ni une charge dans sa compta. L'achat d'étiquettes chez un agrégateur
   (chantier K14 de l'agent eBay) est **gelé** pour lui.
   ⚠️ **22 déc. (Julien : « elle peut acheter, mais si le vendeur a renseigné qu'il voulait l'acheter »)** : un vendeur QUI L'ACTIVE (éteint par défaut) peut acheter l'étiquette par la route officielle d'eBay, prix exact vu puis SON toucher, jamais deux fois par commande (`api/_lib/ebay-etiquette-achat.js`, `audit-ebay-etiquette-achat`) ; pour le compte de Julien, l'acheteur paie toujours le bordereau.
9. **Aucune fonction payante à l'usage ne tourne sur SA clé pour les autres**
   (11 octobre : « trouve une solution sans IA ou avec leur clé API mais pas la
   mienne »). Traduction, détourage, IA, lecture d'image : d'abord **sans IA**
   (ce que le navigateur fait seul : reconnaissance vocale, traducteur intégré à
   Chrome, modèle local dans la page) ; sinon **la clé du vendeur**, collée par
   lui, rangée côté serveur, jamais relue par le navigateur. Une fonction qui
   n'a ni l'un ni l'autre se tait et dit pourquoi — jamais un repli sur sa clé.
   ⚠️ **28 nov. (« je ne veux pas avoir à mettre de clé, ni pour moi ni pour les utilisateurs ») : AUCUNE clé IA** —
   l'IA du navigateur (`src/iaNavigateur.js`), sinon les règles ; ni clé ni IA serveur (`audit-ia-sans-cle`).
   ⚠️ **22 déc. (décision finale) : UNE exception, l'IA EN LIGNE de Tout VRM / Illimité PAYÉS**, clé de VRM dans `IA_EN_LIGNE_CLE` (Vercel), gardes serveur (`audit-ia-en-ligne`).
   ⚠️ **23 déc. (Julien : « on garde pour 19 et 24 ») : IA en ligne sur la clé de VRM pour pro/illimite seulement, derrière le verdict PRÊT ; tout le reste sans clé** (`audit-ia-sans-cle` F).
10. **« L'outil doit être pratique, pas chiant »** (19 nov.) : pas de carte de reproche récurrente, pas de
    confirmation sans risque, pas d'étape à la main que l'extension sait faire, ce qui est certain se remplit seul,
    1 à 2 touchers par geste courant.
11. **« Vinted n'est pas la plateforme principale des autres vendeurs »** (19 nov.) : l'objet central est
    l'ARTICLE ; chaque site (Vinted, Leboncoin, eBay, Vestiaire) a les mêmes informations et les mêmes gestes.

---

## 3. Ce qui est refusé — et les nuances qui comptent

Chaque refus a une raison technique ou une décision de Julien. Détail complet :
`docs/passation/historique-regles-de-base.md` (§3 d'origine).

| sujet | état aujourd'hui |
|---|---|
| **Republication** | ⚠️⚠️ **7 déc. (Julien : « tu fais tout comme Vintex, tu ajoutes juste le délai aléatoire, mais tu fais tout comme les fonctionnalités etc. »)** : PAR DÉFAUT les requêtes de la page vinted.fr, la séquence de Vintex (attributs → photos → brouillon → suppression → après SON délai, 15 min par défaut, completion → dressing relu ; « fait » VU), délais mesurés tirés au hasard ; options de Vintex (photos pour toutes, titre, prix, cloud, publier auto + délai) ; formulaire en réserve (`vrmRepubChemin`) ; remplace ce qui suit où ça le contredit (`2026-12-07-republier-vintex.md`). Refusée : une republication **à l'aveugle** (délais aléatoires sans qu'il la lance). **Permis et livré** : l'atelier « Republier » (Annonces → Actions) — C'EST LUI qui choisit les paires, l'ordre, l'espacement (fixe ou aléatoire, son choix) et qui lance. L'ordre est **coffre → brouillon → suppression → mise en ligne** (5.277, 29 oct., « comme Vintex » ; reconfirmé par Julien le 17 nov.) ; ⚠️ **ne pas inverser (supprimer avant le brouillon)**. Depuis le 29 oct. (5.277), tout part **de l'onglet vinted.fr** comme Vintex (`vintedPage`, aucun `Authorization`), sans onglet Vinted rien n'est envoyé ; pauses mesurées ; mise en ligne planifiée +1–3 min (5.279) ; ⚠️ 23 déc. (Julien : « 30 par défaut ») : `REPUB_PAR_JOUR` **30**/compte, 50 au plus par SA cadence confirmée. ⚠️ `completionSecoursPhotos`, `photosNeuvesBrouillon`, `secoursTaille` sont **RETIRÉS, ne pas les remettre** (un refus s'arrête et dit le geste). ⚠️ Le réglage photo **par annonce** et « Varier » sont retirés (un réglage pour toutes, une photo affichée par annonce) : ne pas les remettre. ⚠️ lettre au hasard RETIRÉE le 1er déc., sa décision. **Ne pas re-refuser l'atelier** sur la ligne « refusé ». |
| **Accepter une offre automatiquement — Vinted** | Retiré le 5 oct., puis **RÉTABLI le 27 oct. sur sa décision** : moteur `autoAccepterOffres`, **éteint par défaut**, offre ≥ prix mini posé à côté du N° ; refus auto sous un seuil `refuse` avec SON message (vide par défaut) ; délai **aléatoire** 3–20 min (5.273). ⚠️ Il a **démenti** la théorie « l'acceptation auto a fait bloquer leax5723 » : **ne jamais re-régler l'espacement en fixe ni ré-interdire le moteur sur cette théorie**. Garde-fous jamais retirés : `garde`, plafond horaire, pause 429/403, une requête à la fois, chaque offre une fois (`audit-moteur-offres.cjs`). |
| **Accepter une offre — eBay** | Permis sous UNE forme : le seuil natif d'eBay (`BestOfferAutoAcceptPrice`) posé sur son clic, avec confirmation « une offre acceptée vend la paire ». C'est eBay qui accepte, VRM n'appelle aucune route d'acceptation (`audit-offres-auto.cjs` §5). ⚠️ 28 nov. (« fais pareil pour eBay ») : **automatismes eBay PERMIS, éteints par défaut** (Paramètres → eBay automatismes) : baisse par règle, offre aux observateurs, contre-offre par paliers (Action **Counter** seule, jamais Accept/Decline), remise en vente des invendus (paire prouvée chez lui, sans frais par défaut) ; plancher jamais franchi (voir « Baisse de prix par règle », `api/_lib/ebay-automatismes.js`). |
| **Piloter souris / clavier** | ⚠️ 20 nov. soir (Julien : « on fait absolument tout comme Bleam ») : **PERMIS** pour la republication par le formulaire de Vinted (`recreerParFormulaire`, `vrm-formulaire.js`) et la séquence des favoris (`sequenceFavoriBleam`) — clics de l'extension `isTrusted:false` ASSUMÉS (prévenu une fois du risque). **REFUSÉ** : tout maquillage (isTrusted, debugger/CDP, souris inventée), photos « anti-doublon », empreinte/IP par compte (Bleam Cloud). Écran plein `avecActionPlein` pendant tout le travail. `2026-11-20-comme-bleam.md`, `2026-11-20-bleam-suite.md`. |
| **Modifier les photos pour tromper / changer de compte** | Refusé : Vinted relie les comptes par appareil, navigateur, adresse, paiement. (Les réglages photo de Republier servent la présentation, pas à tromper.) 23 déc. : duplication d'une annonce avec photos et texte retouchés pour garder deux annonces du même article en ligne — refusée (détection de doublon contournée) ; aucun Dupliquer livré (Julien : « on ne met pas ça en place »). |
| **Supprimer une annonce Vinted automatiquement** | Refusé (irréversible). Supprimer passe toujours par son clic (Republier, ou Leboncoin « Supprimer », confirmé). 22 déc. (« Oui jusqu'à 10 ») : une confirmation peut couvrir jusqu'à 10 annonces cochées par lui, exécutées une par une, arrêt au premier signal ; jamais sans son clic. |
| **Baisse de prix par règle** | ⚠️ 19 nov. (« 1 oui ») : **PERMIS**, éteinte par défaut, un réglage par compte (−5/−10/−15 % après 7/14/30 j sans vente), appliquée par l'extension dans ses plafonds (45/h, réserve 5, prudence, arrêt au captcha), au journal. ⚠️ **23 déc. (« Prix d'achat plus 10 %, tu enlèves totalement cette règle »)** : plancher de TOUT geste auto sur un prix = prix mini, sinon SA règle générale (% du prix, éteinte par défaut, `src/plancherPrix.js`), sinon rien et VRM le dit sur l'article. |
| **Vendue ailleurs ⇒ retirée partout** | ⚠️ 9 déc. (« si tu es sûr que c'est exactement le même article ») : Leboncoin en PAUSE seul (réglage, allumé par défaut), eBay quantité 0 si « en rupture » vérifié sinon fin, fin définitive/remise sur SON clic ; pas sûr ⇒ rien d'auto, dit ; feuille « Retirée partout » (`2026-12-09-retirer-partout.md`). 19 nov. (« 3 oui ») : vente PROUVÉE sur un autre site ⇒ l'annonce Vinted est MASQUÉE (réversible) par l'extension, compte de l'onglet, dans les plafonds, geste rejoué seulement s'il a été appris ; vente annulée ⇒ démasquée. La SUPPRESSION reste son toucher (`masquerAilleursTick`). |
| **Prix d'achat** | ⚠️ 19 nov. (« 2 oui », remplace l'ancien §2.5) : le montant du REÇU de CET achat (par identité) se pose seul ; jamais deviné, un lot jamais divisé, une saisie jamais écrasée (`src/prixAchatRecu.js`). |
| **Gestes d'envoi** | ⚠️ 19 nov. (« 4 oui ») : « Préparer mes colis », « Je dépose », la tournée et « Emballer » sont **RETIRÉS** ; le dépôt est constaté par le suivi du transporteur ; « Imprimer N bordereaux » depuis Aujourd'hui. Ne pas les remettre. |
| **Messages aux favoris** | **Permis sur sa demande** (24 oct., refait « comme Vintex » le 29 oct., 5.280-5.281) : sur son clic, file serveur à autorisation unique, offre Vinted réelle, rythme « comme Vintex ». ⚠️ Le plafond de 10 messages/60 min de la file est **RETIRÉ (sa décision)** ; reste le plafond d'actions de l'extension. ⚠️ 19 nov. (« on garde toujours le temps aléatoire ») : rythme **au hasard 20 à 60 s** (21 nov., 5.419, sa demande ; 40 à 90 s avant) entre deux messages par défaut (jamais deux fois le même temps), « Plus prudent » 2 à 4 min, plus le temps d'écriture ; plafonds inchangés (15/h, 50/h, jour, prudence) — `api/_lib/favoris-file.js` `delaiRythme`. Leboncoin : il ne dit pas QUI a mis en favori, VRM n'écrit à personne. **Vestiaire (28 nov., « fais-le toi-même dans l'extension »)** : message + offre facultative aux « j'aime », même gardes, sur son clic (`2026-11-28-vestiaire-favoris.md`). |
| **Acheteurs (CRM eBay)** | 28 nov. : PERMIS sur eBay — fiche par IDENTIFIANT, automatismes éteints, exclusions ; segments, offres aux anciens : refusés. |
| **Plafond d'actions** | ⚠️⚠️ **50 actions/heure/compte PAR DÉFAUT (sa décision du 29 oct.), et depuis le 20 nov. (« vas-y fais ») SA CADENCE PAR COMPTE**, réglée dans Paramètres du panneau de l'extension (5.410, `vinted_cadence`) : favoris/h 15 par défaut (1–15 depuis le 22 nov., 5.437 : « 15 par heure, la limite de Vinted »), actions/h 50 par défaut (10–100), plafond du jour réglable (déf. Discrétion), pause entre messages 20–60 s par défaut (5.419), réglable de 20 s à 4 min, **toujours au hasard** ; plus vite ⇒ confirmation. `RESERVE_GESTES` = 5 reste ; une republication réserve ses 3 gestes. **Ne PAS changer les défauts sans qu'il le demande.** NON réglables : arrêt au captcha + prudence, pause 403/429, un compte à la fois, une requête à la fois, compte de l'onglet. ⚠️ **24 nov. (Julien : « faire absolument tout si l'extension est connectée ») : l'app agit par `peutAgir` (commande pour CET article, exécutée par l'extension, confirmations gardées) ; pas connectée ⇒ lecture seule ou panneau** (remplace le 20 nov. ; `audit-actions-app`). ⚠️ **19 déc. (Julien : « je veux juste que l'extension capte tout, je sais pas pourquoi tu as limité »)** : un dressing se lit JUSQU'AU BOUT (aucun plafond de pages, 1000 = garde-fou), un dressing entier = UNE lecture (budget avant la 1re page seulement ; la relecture au retour sur Vinted hors budget), sur Orion rangé d'abord ; une page vue en passant n'écrase jamais un dressing rangé ; une lecture partielle n'est jamais dite complète. Budget de LECTURE séparé (20/h ; 40/h pour le compte d'un profil en « veille rapide » du mode ordinateur allumé, décision du 28 nov.). |
| **Double vérification par SMS** | ⛔ Refusée le 22 oct. : **payant** (75 $/mois + chaque SMS). La méthode reste l'app d'authentification (TOTP, gratuite) + un second appareil de secours. Clés d'accès (passkey) : expérimentales chez Supabase, ne pas livrer. Jamais d'invitation forcée au démarrage (retirée à sa demande, 21 oct.). |
| **Téléphone (vérification par SMS à l'inscription)** | Pas fait exprès (§2.9, payant sur sa clé). |
| **International** | ⚠️ **11 nov. (Julien) — VRM se TRADUIT en anglais, espagnol, italien, allemand, compta comprise** : TEXTES seulement, par `tr()` (`src/i18n/`, langue = Paramètres → Langue, `vrm_langue`) ; aucune règle de calcul ne change (compta par pays : lot d'étude `fiscalite-pays`). L'argent reste en euros (une commande en GBP/USD est écartée et dite, jamais convertie, sauf un compte eBay £/$ : SA devise, 23 déc.). Écrans traduits et ce qui reste en français : `2026-11-11-traduction.md`, `2026-11-13-integration-traduction.md`. ⚠️ **18 déc. (lancement, sa décision) : le CHOIX de la langue est CACHÉ, VRM s'ouvre en français** (`CHOIX_LANGUE_OUVERT = false`, `src/i18n/index.js`) ; les textes restent traduits, rouvrir = passer à `true`. ⚠️ **23 déc. (« toutes les langues que tu peux ») : rouvrir quand les 5 sont complètes** (`audit-langues-pretes`, 8 908 restes) ; CGV en français « fait foi » · `2026-12-23-international-ebay.md`. |
| **IA à la publication** | ⚠️ **22 déc. : l'IA gratuite de Chrome remplit tout à la publication** : Gemini Nano CHOISIT dans les listes de Vinted (catégorie jusqu'à la feuille, marque, attributs obligatoires ; contrainte + revérifié), « à vérifier », un champ tapé jamais réécrit, prix jamais ; sans elle : le geste + les règles ; ni serveur ni clé (`audit-ia-publier`). |
| **Détourage** | ⚠️⚠️ **21 déc. (Julien : « en gros, je vais pouvoir faire ça sur VRM ») : « Fond propre » PERMIS dans Publier en série, toutes plateformes**, éteint par défaut (allumé ⇒ « Studio »), U²-Net LOCAL, original gardé, aucune vue générée (`src/serie/`). ⚠️ **18 déc. (Julien : « si ça demande encore une clé Photoroom, on enlève Photoroom ») : AUCUNE clé ni service tiers ; détourage LOCAL du Studio photo, pour TOUS les sites** (remplace « Vestiaire seul » du 17 oct.) ; tuto la 1re fois, SON choix oui/non rangé (`vrm_studio_detourage`), SON fond (couleur, image importée), original gardé ; `audit-photoroom-cle` refuse le retour · `2026-12-18-sans-cle-detourage.md`. |
| **Palette** | ⚠️ **21 déc. : écran des offres seul (Abonnement, cartes de /tarifs et de l’accueil), accent dégradé cyan→vert à la VTools, décision de Julien** (portée `[data-offres-vtools]`, `src/abonnement/choixForfait.css`, audit-offres-finales V2). ⚠️⚠️ **10 déc. : à l'ordinateur, sombre = le noir du v4 du téléphone, décision de Julien** (`src/natif/v4-ordinateur.css` ; page #0B0B0D, cartes #17171A). ⚠️ **5 déc. : sombre = ardoise, vert = hausse seule**. ⚠️⚠️ **25 nov. soir (Julien : « mets en mode sombre ») : sans choix posé, VRM s'ouvre en SOMBRE** (`APPARENCE_PAR_DEFAUT`, `src/apparence.js` = `public/demarrage-theme.js`) ; un choix posé ne change jamais, « Clair » (gris moyen) au choix. ⚠️⚠️ **23 nov. (Julien : « j'aime pas le noir, je veux du gris clair », « pas d'orange ») : GRIS CLAIR ÉTAGÉ par défaut** (page #DFE1E5, cartes presque blanches, accent ardoise #3D4B5B rare), aucun aplat noir, aucun orange ; gris foncé de vrm.center = mode sombre optionnel. ⚠️⚠️ **22 nov. (Julien : « j'aime bien en noir ») : l'ACCENT EST L'ENCRE NOIRE** (#16181D, nuit #F4F4F5 ; héros d'Aujourd'hui à l'encre, vert seulement pour un écart positif, ambre = geste) — `2026-11-22-style-clarte.md`. ⚠️ 19 nov. (Julien : « drastique, nouveau, totalement différent ») : **« VRM natif »**, le SEUL design (`docs/design/NATIF.md`, `src/natif/`, jetons `--n-*`) : structure d'une app iOS/macOS (grands titres, listes groupées, 5 onglets égaux en bas, feuilles, trois volets à l'ordinateur), clair/sombre par `vinted_dark`, accent `#0068D6` rare, ambre = geste à faire. Plus de réglage « Style » ni d'« Ancien design » ; le « Verre dépoli » (15 nov.) est remplacé. Violet **REFUSÉ**, rouge = doublon de N° seulement. ⚠️⚠️ **23 nov. (Julien : « le gris de l'écran d'accueil ») : le gris-ardoise de vrm.center est l'apparence PAR DÉFAUT** (sans choix posé : nuit #1C1C20 en dégradé, cartes #2A2A2F, texte blanc, héros ardoise #3D4B5B ; « Clair » reste au choix dans Apparence ; banc `contraste-gris`). |
| **Prix proposé, publier seul** | ⚠️ 22 déc. 18 h (Julien : « je veux que l'IA donne un prix cohérent… toute la publication peut être 100 % autonome ») : SES ventes, sinon achat × SA marge, sinon estimation « à vérifier » ; jamais sous le plancher ; « Publier tout seul » par compte, éteint, dès 20 € (`audit-publier-seul`). |
| **Sans abonnement** | ⚠️⚠️ 21 déc. (Julien : « tu peux aller sur VRM, mais en gros, tout sera flouté, quoi. Ça montrera pas les vraies informations ») : Gratuit, Extension, expiré, impayé — **rien de réel lisible** : aucune ligne (les 3 premières non plus), montant, chiffre, code de retrait, titre d'article, nombre d'onglet, Aujourd'hui compris ; nets : titres sans chiffre, la carte ; `inert`, ni action, ni export, ni écriture. Remplace l'extrait du 8 nov. Gardé (20 déc., CGV) : résilié, l'ancien daté avant la fin reste net ; export RGPD ouvert (`src/abonnement/apercu.js`, bancs `abonnement-propre`, `apercu-cache-cache`). |
| **Ventes masquées** | ⚠️ 29 oct. : **on ne peut plus masquer une vente** (« on ne doit plus pouvoir les masquer ») ; `vinted_sales_hidden` n'est plus lu nulle part. Les ACHATS masqués restent. |
| **Bloc « offres à trancher » des emails dans Messages** | Retiré le 24 oct. sur sa demande (moyennes par modèle et liens génériques compris). Ne pas le rétablir. Les offres dans les conversations restent. |
| **Offres** | ⚠️⚠️ 23 déc. (Julien) : **Gratuit** (Vinted, quotas, gestes à la main permis, détail/messages/bordereaux nets) · **Essentiel 9,99 €** (Vinted OU eBay, 5 comptes, automatisations illimitées, SON N° au bordereau par SA règle, 10 annonces IA offertes/mois ; ni Stock, numérotation VRM, achats reliés, compta, CRM, autre IA ; porte-monnaie/relevés non envoyés) · **Tout VRM 19,99 €** (Vinted ou eBay, tout) · **Tout VRM 2 plateformes 24,99 €** (Bientôt) ; essai 3 j sur 9,99/19,99 seulement ; chaque geste décidé par le SERVEUR ; abonnés d'avant jamais bridés — `2026-12-23-essentiel-leger.md` (remplace le 20 déc.). |
| **Affiliation** | 23 déc. : 20 % HT par paiement, dû à 30 j, premier lien 60 j ; créateur payé en argent, accès offert durable dès 1 client/mois ; Julien vire sur IBAN chiffré ; réglages `api/_lib/affiliation-reglages.js` (`2026-12-23-affiliation.md`). |
| **Messages, comptes** | 12 nov. (Julien) : comptes SÉPARÉS — compte de l'onglet d'abord, puis chaque autre compte ; du plus récent au plus ancien DANS chaque groupe. Ne pas mélanger. |
| **403 de Vinted** | 12 nov. : l'extension garde la pause sur TOUT 403. |
| **Alerte « compte modéré »** | ⚠️ 17 déc. (Julien : « Arrête la modération ça me soule ») : alerte "compte modéré" RETIRÉE (ni ligne, ni notification, ni arrêt ; `ALERTE_MODERATION=false`, `audit-sans-moderation`) ; is_hidden reste un état discret ; captcha/403/429/prudence inchangés. |
| **Discrétion** | 12 nov. VALIDÉ : temps d'écriture et messages variés, plafond par jour en plus des 50/h, rythme irrégulier, attente après l'ouverture de Vinted, jamais deux comptes à la fois sur un ordinateur ni la même action partout au même moment, compte neuf en douceur, offres selon l’heure, republication par petits groupes, baisses irrégulières, arrêt + alerte au 1er captcha, santé du compte. REFUSÉ : blocage auto la nuit, étalement des messages aux favoris sur la journée. « X € conseillé » gardé mais mesuré. Mode prudence : la relecture des ventes à chaque visite RESTE ; historique complet ⇒ seulement le nouveau. |
| **Agir depuis l'app** | ⚠️ 24 nov. : « tout faire si l’extension est connectée, sinon on voit sans agir ». Porte `peutAgir` (`src/agir/`) : extension connectée à CE compte VRM, CE compte vendeur dans un onglet (ici ou son ordinateur allumé), à jour, ni dépassée ni arrêtée ; « pas su » ⇒ lecture seule. Bouton éteint visible + raison, rien n'envoyé. 28 nov. : accepter (confirmé), contre-offre (plancher sauf SA case + confirmation), envoyer — `src/agir/Agir.jsx` ; sinon le panneau sur CETTE conversation (`audit-actions-app` §M). |
| **Leboncoin, Vestiaire** | 23 déc. (« il vaut mieux les garder fermés… On laisse le bouton, mais on met Arrive bientôt ») : fermés aux clients (22 déc.) ; bouton gardé au Menu et dans la colonne, « Arrive bientôt », ouvre l'écran Bientôt ; jamais payables (checkout refusé) ; anciens abonnés jamais bridés (`audit-sites-bientot`). |
| **Onglets de site** | ⚠️⚠️ 23 déc. (Julien : « comme sur Boursorama, mais avec les onglets : un onglet Ma journée, Vinted, eBay, Stock, Argent » ; « quand on clique dessus, on a annonces, achats, ventes, […] remplacé par les onglets » ; « pour revenir […] une petite flèche en haut à gauche » ; « Vas-y, c'est incroyable ») : niveau 1 = Ma journée · les sites PROUVÉS · Stock · Argent ; toucher un site REMPLACE la barre par la sienne (Vinted : Annonces · Ventes · Achats · Messages · Favoris et offres ; eBay : Annonces · Commandes · Messages · Offres · Retours et litiges), « ‹ », glisser du bord et retour ⇒ niveau 1, dernier onglet gardé ; chaque onglet = l'écran commun FILTRÉ (aucune liste recopiée) ; rond Messages retiré dès qu'un onglet Messages est visible ; SES barres 3 à 5 (`vrm_barres`, téléphone ≠ ordinateur) ; réglages PAR SITE, chacun à un seul endroit (`audit-reglages-sites`) ; remplace le 19 déc. (`src/navigation/`, `2026-12-23-navigation-sites.md`, banc `navigation-sites`). |

| **Plateformes ouvertes** | ⚠️ 24 déc. (Julien : « il faut qu'eBay arrive demain », puis par écrit « Oui, ouvre eBay ») : `PLATEFORMES_POUR_TOUS = ['vinted','ebay']` ; Leboncoin et Vestiaire « Bientôt » ; textes `@ebayOuvert` de la même source (`2026-12-24-ebay-lancement.md`). |
| **Évaluer l'acheteur, relances prédéfinies** | ⚠️ 19 déc. (Julien : « quand il y a une vente finalisée, peut-être faire une évaluation ») : le refus du 11 oct. visait une CARTE DE RAPPEL ; VRM laisse maintenant l'évaluation lui-même — règle « avis », éteinte par défaut, vente PROUVÉE finalisée, une par vente, sur SON toucher ou automatique. Même écran : offre sans achat, merci après l'argent reçu (jamais si SA facture est partie), « toujours disponible ? » (`2026-12-19-relances-offres.md`). |

**Refusé par Julien le 28 nov.** (rien d'implémenté) : Depop, Grailed, Wallapop, Wethenew ; hausse de prix auto sur favoris ; vente sur StockX.

**Refusé par Julien le 11 octobre (son choix) — ne pas reproposer** : « imprimer la
journée » triée par emplacement ; étiquettes de carton avec QR ; alerte « achat jamais arrivé » ; alerte « argent bloqué » ; rappel des
messages sans réponse depuis 24 h ; rappel des évaluations à laisser ; sauvegarde
hebdomadaire envoyée chez lui ; widget iPhone enrichi ; badge « bonne affaire » ;
saisonnalité (⚠️ 22 déc. : LEVÉ pour le robot seul — un conseil mesuré sur SES ventes, `saisonDe` : ≥ 15 ventes, ≥ 1 an, écart ≥ 60 %) ; photo d'étiquette → fiche ; acheteurs fidèles (sauf fiche eBay, §3).

**Retenu le 11 octobre** : la liste, déplacée telle quelle dans `historique-divers.md` (fin, « Retenu le 11 octobre »).

**Ce qui EST autorisé et automatique** : générer un bordereau et récupérer son PDF, et
toute **lecture** sur ses propres données.

**Garde-fous de l'extension, à ne jamais retirer** : agir uniquement au nom du **compte
connecté dans l'onglet** (`garde` / `gardeStricte`), plafond de **50 actions/heure par
compte**, plafond par visite, requêtes Vinted **une par une** (`requeteVinted`,
`avecVinted`), pause posée sur un 429/403 (`vrmPauseVinted`).

---
## 4. Les lois du code — chacune a coûté cher

1. **Une liste vide n'est jamais une réponse.** Session expirée, page pas ouverte,
   appel refusé → `[]`, pas une erreur.
2. **Une capture partielle ne doit jamais écraser une capture complète**
   (`listePlusRiche`). Le compteur se lit **en scalaire** (`select=n:data->>nItems`).
3. **`updated_at` ment** : la table n'a aucun trigger, la colonne garde la date de
   **création**. Utiliser `harvestTs(row)` (lit `data.capturedAt`). Toute écriture
   passe par `withOwner`, qui estampille `updated_at`.
4. **Jamais `select=data` sur une ligne lourde** (bordereaux avec PDF, commandes).
   Projeter les scalaires. Un `select=data` sur le widget a crevé le quota d'égress
   (5,7 Go). Quand tu corriges ça côté app, **vérifie aussitôt les `api/*.js`** :
   ils ont leur propre code de lecture.
5. **Supabase plafonne une réponse à 1 000 lignes sans le dire.** Utiliser
   `lireTout(query)` (pagination par en-tête `Range`).
6. **Piège TDZ** : un `useMemo` s'exécute immédiatement — il doit être placé
   **après** tout ce qu'il lit, sinon écran blanc au premier rendu.
7. **`( {/* … */} )` n'est pas un commentaire, c'est un objet vide** → React
   error #31, écran en erreur.
8. **Un helper n'est utilisable que dans la fonction où il est déclaré**
   (`background.js` en particulier). `node --check` ne le voit pas.
9. **Dans un service worker MV3, aucun tampon ne survit à 30 s en variable de
   module.** Chrome tue le worker. Utiliser `chrome.storage.local`.
10. **Une fonction serverless n'est vérifiée que si un banc l'EXÉCUTE.**
    `npm run build` ne compile pas `api/`.
11. **Une découpe par numéros de ligne se vérifie sur ce qui RESTE.** Deux écrans
    entiers ont disparu comme ça, sans qu'aucune erreur soit levée.
    ⚠️ **Et un composant jamais rendu ne lève rien non plus** (le tiroir `Nav`, retiré le
    7 sept. : récit dans `historique-regles-de-base.md`). **Avant de « corriger » une
    navigation, vérifier qu'elle est rendue** (`grep -c '<Nom'`) et compter les écrans
    montés (`tab===`) avant ET après la coupe.
12. **`-0 < 0` est faux en JavaScript** (calcul de délais).

---

## 5. Les règles métier intouchables

Chaque règle ci-dessous a son récit (mesures, défauts, preuves) dans l'historique du
thème. Ce qui suit est ce qu'il faut savoir pour ne rien casser.

### L'identité d'une paire
**Jamais par titre, jamais par ressemblance.** Dans l'ordre :
1. **identifiant d'annonce Vinted** — `transaction_id` → détail de transaction →
   `item_id` (`identiteAnnonce`) ;
2. **photo** (`entryKeyByPhoto` : fichier exact, puis dossier **non ambigu** ;
   `jumellesParPhoto` : deux fiches au même fichier = la même paire) ;
3. **n° de transaction**, **n° de suivi**, **code de retrait**, **SKU `VRM-{n°}`**
   (eBay), **référence VRM / lien posé à la main** (Leboncoin) — des identités elles aussi.

Mesuré : 22 % des ventes portent un titre en double ; le titre désignait la
**mauvaise** annonce dans des cas réels. **Mieux vaut un blanc qu'un faux** — un
numéro faux ne se voit pas, il envoie la mauvaise chaussure.
`scripts/audit-identite.cjs` pose 50 paires identiques et vérifie qu'aucune règle
n'en désigne une. Une proposition (suggestion de paire, d'achat) peut utiliser la
ressemblance ; **c'est toujours SON clic qui relie** (et une marque différente ou
aucun mot de modèle commun écarte la suggestion).

- **« Vendue » se PROUVE** : transaction avec un état de commande (`status_title`
  non vide) qui ne la fait pas revenir (`PAS_UNE_VENTE` : annulée, retour,
  suspendue, paiement échoué), ou bordereau `label_{tx}` d'une vente lue du même
  compte. Une conversation (statut 1, titre vide) n'est PAS une vente. L'état le plus
  frais gagne (liste des ventes relue après la transaction). Jamais déduite d'une
  ABSENCE (une annonce en pause n'est pas vendue). Bloc partagé
  `<preuve-vente-regle>`, même texte dans l'app et l'extension.
- **« En ligne »** : la lecture COMPLÈTE la plus récente du dressing fait foi
  (`<enligne-regle>`, app = extension) ; plus de 24 h ⇒ « à confirmer » (hors totaux,
  rien supprimé) ; masquée par Vinted (`is_hidden`) = toujours chez lui (comptée
  parmi les paires présentes, `annoncesPresentes`), pas « en ligne ».

### Les numéros de rangement
- **Un numéro n'est JAMAIS réattribué** (il est écrit sur un carton réel). Le pool
  est append-only ; `freedNums` a été supprimé — **ne pas le réintroduire**.
- Le compteur qui monte haut est **normal** (paires passées). **Ne pas « corriger »**.
  « Renuméroter à la suite » n'est plus proposé nulle part.
- `prochainLibre` part du plus haut, **jamais d'un trou** (un trou peut être écrit sur
  un carton).
- **Rien ne change un numéro tout seul**, sauf : (a) une annonce **sans** numéro en
  reçoit un ; (b) ⚠️ **les doublons se règlent seuls (décision de Julien du
  20 oct.)** : `doublonsAReattribuer` — une vente à poster garde le N°, sinon le N°
  saisi à la main puis le plus ancien ; garage ou vente annulée en jeu ⇒ rien n'est
  deviné ; « pas su » ne change rien ; ⚠️ **11 déc. (Julien : « les numéros existent
  toujours bien sûr mais pas la suggestion de les écrire »)** : AUCUNE invitation à écrire un N° (carte, « C'est écrit », N°
  proposé), doublons compris ; un N° changé se lit dans la fiche d'un article PRÉSENT non vendu (`audit-numeros-sans-suggestion`) ; (c) une paire **republiée** garde le N°
  de l'ancienne (`src/repriseNumero.js`, par identité).
- **Deux paires présentes sous le même numéro** est le seul risque irréversible :
  c'est le seul endroit où le **rouge** est justifié.
- **Numéros à lettres** (B125…) : une identité `cleNum` (majuscules, sans espace,
  « 007 » = « 7 », « B007 » = « B7 » — 2 déc.), la même dans l'app et l'extension. « B » est l'archive (013) :
  jamais une série de nouveaux numéros.
- ⚠️⚠️ **Remise à zéro du 11 octobre (migration 013, appliquée)** : tout ce qui a été
  mis en ligne avant le 9 oct. est passé en « B + l'ancien », les nouvelles annonces
  repartent de 1. **Un ancien numéro ne se redonne JAMAIS** (ni « B230 » ni « 230 »).
  Un « 230 » écrit AVANT la coupure (SKU eBay, référence Leboncoin) désigne l'ANCIENNE
  paire (`numeroExterne`, carte PAR ANNONCE `ebayAnnonces`/`lbcAnnonces`). Le marqueur
  `main.vrm_numerotation` n'est écrit que par le serveur. Garde-fous en base :
  `vrm_pool_retreci`, `vrm_numeros_perimes`, `vrm_fiche_perdue`…
- ⚠️ **Aucune migration de données ne s'arme sur un drapeau du `localStorage`** (il ne
  survit ni à une déconnexion ni à un autre appareil) : elle appartient au serveur
  (SQL), une fois, avec une sauvegarde. (Trois migrations d'août ont renuméroté des
  cartons à la reconnexion — retirées.)
- **Le chargement FUSIONNE** les numéros de l'appareil et du nuage
  (`fusionNumerosAuChargement`, 18 oct.) : la panne de `main` du 11 au 18 oct. avait
  fait renuméroter 36 paires. Après le bloc « Recharger », les fiches ne fusionnent pas
  (`vrm_recharge_sans_fiches`).
- Impression : tamponner un N° « à vérifier sur son carton » ou porté par deux fiches
  DEMANDE d'abord (`confirmerNumerosAVerifier`).

### Les chiffres
- **Le chiffre faux est la porte pour le corriger** (« Coût d'achat · 1/184
  renseigné » ouvre la saisie en série).
- **Un total partiel qui se présente comme complet est pire qu'un total absent** : on
  somme ce qu'on connaît et on affiche la couverture à côté (« au moins », « sur N »),
  le manque NOMMÉ. Vaut pour le bénéfice, l'argent en attente, l'URSSAF, les colis.
- ⚠️ **La fiabilité (19 déc.) ne s'AFFICHE pas** : verdict par notion (`src/fiabilite/verdict.js`, codes fermés), invariants des publications ⇒ « — » ; le compte rendu va dans la ligne `vrm_fiabilite` du vendeur (`withOwner`, 30 j, hors SYNC_KEYS), lue par l'Administration seule (`audit-fiabilite`).
- **« Pas su » ne vaut pas « oui », et « rien lu » ne vaut pas « rien »** : une lecture
  ratée rend `null` (jamais `[]` ni `0`) et l'écran dit « — » avec la raison. Trois
  états partout : `undefined` en cours · `null` pas su · valeur lue.
- **Une seule règle par notion, un seul propriétaire (§11)** : un écran publie
  (`vinted_nums_physiques`, `vinted_urssaf_mois`, `vrm_benefice_jours`,
  `vrm_colis_aposter`, `vrm_colis_retirer`, `widget_stats`…), les autres consomment.
  Le serveur qui a besoin d'une règle de l'app en porte une **copie refabriquée par
  script** (ex. `api/_lib/ventes-regle.js` par `audit-bilan-semaine.cjs --recopie`,
  `api/_lib/urssaf-regle.js`) — jamais modifiée à la main.
- **La phrase qui explique un chiffre vient de la même source que lui.**
- **Vendu ≠ reçu** : VENDU = `ventesFaites` (date de vente, toutes plateformes) ;
  REÇU = `ventesDeclarables` (date de VERSEMENT). Un `0,00 €` qui veut dire « on ne
  sait pas » s'écrit `—`. « Au moins 0,00 € » ne se dit jamais.
- ⚠️ **LE CA DÉCLARÉ EST DATÉ AU JOUR DU VERSEMENT** (redemandé par Julien le
  3 oct.) : transaction « Commande finalisée » (450). Sans date de versement, une
  vente n'est dans AUCUN mois (« à dater », dite). Leboncoin : date de vente (relevée
  par l'extension ou datée à la main, `vrm_lbc_dates` ; une date lue gagne toujours).
  eBay : « l'argent que tu reçois » = `totalDueSeller − totalMarketplaceFee`
  (`montantRecuEbay`), frais inconnus ou autre devise ⇒ écartée et dite.
- Bilan et CA déclaré = **les comptes sélectionnés** ; un compte exclu n'entre dans
  aucun total. **Ne plus lui parler des comptes retirés** (sa demande).
- Le registre « J'ai déclaré ce mois » (`vrm_urssaf_declare`) n'est écrit que sur
  SON clic ; une vente déclarée compte dans le mois de sa déclaration, plus ailleurs.
- **Jamais « encaissé »** à l'écran (l'URSSAF parle de recettes encaissées, l'app ne
  les connaît pas tous) — `audit-urssaf` l'interdit. Taux micro achat-revente par
  défaut **12,4 %** ; le régime n'est jamais deviné (`null` = pas choisi).
- Statut fiscal, seuils 2026 vérifiés (plafond 203 100 €, TVA 85 000 € / 93 500 €),
  DAC7 (30 ventes ou plus de 2 000 €) : historique compta.

### L'argent sur eBay (§2.8)
VRM n'achète une étiquette que pour un vendeur qui l'a ACTIVÉ (22 déc., §2.8 : éteint par défaut, prix vu + SON toucher, une par commande ; jamais pour Julien), ne pose **jamais** « livraison gratuite »
(`livraisonDe`), et le prix envoyé est le prix vu (`prixLu`, `prixVu` relu chez eBay).

### Les emails
- **C'est l'adresse de RÉCEPTION qui décide** à quel vendeur appartient un email —
  jamais l'expéditeur, le sujet ou le corps. Le vendeur d'une adresse est celui de la
  LIGNE du registre (colonne `owner`), jamais un champ écrit par le navigateur.
- Base cloisonnée : une adresse ne vaut que **PROUVÉE** (lien envoyé à l'adresse,
  cliqué depuis la session du vendeur, `api/_lib/preuve-adresse.js`) ; le
  propriétaire de l'installation garde ses adresses déclarées. Non attribuable ⇒
  **quarantaine au propriétaire NEUTRE** (`00000000-…`), plus réclamable (20 déc.) — jamais
  donné au hasard.
- **On ne jette aucun email** : ce qu'aucune règle ne reconnaît est conservé.
- Une écriture ratée ⇒ la route répond **503** (le service de réception rejoue) —
  jamais 200 sur un email pas rangé.
- Le classement d'un colis se lit **sur le SUJET d'abord** ; un retour se juge phrase
  par phrase (une condition « s'il n'est pas retiré… » ne constate rien).
- **Colis (21 déc.)** : à retirer = un n° de suivi (ou code + transaction) ; sans n°,
  pas de carte ; n° à plusieurs achats : une carte, « Relier ».

### Colis et retraits (le résumé — tout le reste : historique colis)
- « Prêt à imprimer » est porté par la ligne (`pret`) ; Colis se range sur ce qu'il PEUT faire (prêts · en attente · partis).
- « À expédier » : une règle (`aExpedier`, la même dans l'app, l'extension et `api/widget.js`) sur le champ machine `transaction_user_status`. ⚠️ Sur un ACHAT, `needs_action` veut dire « une action », PAS « à retirer » (« Commande livrée ! » et « non réclamée » le portent) : seul le statut « au point relais » (`isAtRelayStatus`) compte.
- **À retirer** = preuve d'arrivée ET aucune fin prouvée par AUCUNE identité du colis (son n°, le n° de SA commande, son code de retrait) ; une moitié Vinted sans identité au point d'un colis du transporteur est « peut-être en double », jamais comptée (`src/retraitPreuves.js`, `regrouperArrivees`). Un point = une carte. Kops « au point » = arrivée (Julien, 21 déc.).
- Date limite : celle de l'email du bordereau (heure de Paris) ; vente + 7 j n'est qu'une **estimation** (un plancher), jamais « en retard ». Règle : `api/_lib/limite-envoi.js`.
- Retrait : date limite et lieu LUS dans l'email (`api/_lib/retrait-colis.js`), sinon la garde du transporteur ; au-delà ⇒ « à vérifier ». Un retiré reste retiré (`api/_lib/suivi-colis.js`, par n° de suivi). La photo du code à côté d'un colis : mesurée impossible (aucune identité commune) — ne pas réessayer sans identité neuve.
- Le reçu d'achat dit qui achète et qu'il n'est pas la facture de Vinted ; un achat se
  relie à son reçu par SON n° de transaction seulement.

### Lectures et écritures (le résumé)
- Jamais `select=data` sur une ligne lourde (bordereaux, transactions, `main`) :
  projeter, ou lire `meta->>` (colonne remplie par un déclencheur, migration 004).
- Lire-fusionner-réécrire : **une lecture ratée n'écrit RIEN** (sinon elle efface tout
  ce qu'on n'a pas relu). Le cas qui détruit est « lecture KO, écriture OK » — c'est
  celui qu'un banc doit servir. Écritures concurrentes : comparer-et-échanger sur
  `data.rev` (`modifierDonnee`, `modifierCas`).
- L'extension n'écrit **jamais** la ligne `main` ; elle a ses lignes dédiées.
- Les effets de données ne partent qu'**après la session** (`AppCoeur` monte avec la
  session ; **ne jamais remettre un effet de données dans `App`**).
- Toute donnée synchronisée lue au montage passe par `onCloudReady` et ne remplace que
  ce qui est resté VIDE (ou au défaut).
- Base injoignable : la coque dit la panne UNE fois (`BaseInjoignable`), jamais « tout
  est à jour ».

### Le panneau « Sécurité des données » (Réglages)
Seul endroit où le vocabulaire technique est assumé (gestes qui n'appartiennent qu'à
lui) : ne pas le « simplifier ». Une sonde qui n'a pas répondu n'est **pas** une
alerte, ni un feu vert.

### Le mode équipe : migration 016 — résumé (détail : historique communauté-équipe)
L'aide invité voit les colis à expédier et à retirer, les codes de retrait, imprime
les bordereaux, rien d'autre (liste blanche d'`id`, projection sans montant, en-tête
`x-vrm-equipe` exigé). ⚠️ Appliquer la 016 **met en service une écriture du membre
hors RLS** : la route Organisation (`/api/compte?mode=operations`, clé de service)
réécrit `vrm_operations_v1` du vendeur quand `vrm_equipe_lister` rend `membre_de`.
Bornes tenues par `src/operations/metier.js` : `mission.etat` et `mission.etape`
seulement, sur SES missions, jamais valider ; accès du vendeur fermé ⇒ rien.
`audit-equipe-ecriture-membre.cjs` exige que cette section nomme ce chemin.
**État** : 016 retouchée pour la 021 et essayée (annulée) sur la vraie base le 22 oct.,
**pas encore appliquée** ; 20 déc. : mis de côté (« Bientôt », `src/modeEquipe.js`).

---

## 6. Comment on vérifie

**Mesurer la vraie base AVANT de coder** (lecture seule). La moitié des « bugs » venait
d'un script qui lisait le mauvais champ : vérifier le **nom** et la **forme** (le prix
Vinted est un **objet** `{amount}` ; les données vivent sous `data.payload`).

| outil | quoi |
|---|---|
| `npm run build` | compile — ne voit ni les variables absentes ni le rendu, ni `api/` |
| `node scripts/audit-*.cjs` | ~160 audits ; ceux qui touchent l'extension EXÉCUTENT le vrai `background.js` (`scripts/_fond-vm.cjs`) |
| `scripts/bancs/*.cjs` | ~180 bancs de rendu (390 px tactile et 1512 px) — `scripts/bancs/README.md`. ⚠️ Les fixtures réelles (`fx/`) ne montent **jamais** dans le dépôt (public). |

**Règles de preuve :**
1. **Un contrôle doit ÉCHOUER sur le code d'avant** : `git archive <avant> | tar -x -C
   <dossier>`, copier le banc DEDANS et le lancer DEPUIS cet arbre. Et le prouver aussi
   par **mutation** (réaffaiblir la règle ⇒ rouge) : « la fonction n'existait pas »
   n'est pas une preuve. Un contrôle qui ne peut pas échouer est pire qu'absent.
2. **Regarder la capture d'écran fait partie du test** (un écran tombé sur le
   garde-fou passe tous les contrôles ; un défaut de canvas ne se voit pas dans le DOM).
3. **Servir la vraie FORME** : projection `select=`, `meta->>`, filtres, URL décodée,
   bon ordre de grandeur (PDF), `Range`. Un banc qui sert une autre forme mesure une fiction.
4. **Juger la RÈGLE, pas son orthographe** (data-* et nombres rendus, jamais un libellé ;
   commentaires retirés avant de chercher). **Un banc ne meurt pas, il rapporte.**
5. Un geste « pendant » se joue sur une requête TENUE, jamais sur un délai fixe.
6. Playwright prend la DERNIÈRE route enregistrée en premier.
7. Chemins des bancs déduits de `__dirname` (jamais un chemin absolu).
8. Dans un worktree dont `node_modules` est un lien, poser la porte de banc
   (`_porte-banc.cjs`) sur le playwright du chemin absolu ; un banc rouge en masse ⇒
   regarder d'abord la capture (écran de connexion ?) et `df -h /` (disque plein).

⚠️ **Canal test (22 déc.)** : une nouveauté risquée part « en test » (`src/canal/enTest.js`, `enTest(id, compte)`, extension `enTestExt`), Julien la valide pour tous dans Administration ; sécurité, données et numéros partent directement à tous · `docs/passation/2026-12-22-canal-test.md`.
⚠️ **CI (24 nov.)** : les bancs d'une part tournent 3 à la fois (`BANCS_PARALLELE`, chacun son port et son navigateur) ; un banc long se coupe en morceaux de SA variable (`ventes-e2@SCENARIOS=jeu,exclu`, `accessibilite@BANC_LARGEUR=390`, `budget-vitesse@ECRANS=…`) ; avant de toucher un workflow, `python3 -I scripts/ci-controles.py --diff origin/main` doit dire « identiques » (rien de retiré, rien de rendu non bloquant). Récit : `docs/passation/2026-11-24-ci-rapide.md`.
⚠️⚠️ **Plusieurs sessions mergent sur `main` en même temps** : amener `main` par un
**vrai `git merge origin/main`**, jamais `-s ours` ; après, `git diff origin/main --stat`
ne montre que ses fichiers. **Commiter AVANT toute manipulation de branche.** Une
version d'extension publiée ne change jamais de contenu : deux contenus, deux numéros
(`audit-extension-zip`, `_versions-publiees.cjs`). Après toute modification de
`vinted-sync-extension/`, monter la version (`CODE_VERSION`, manifeste,
`EXT_ATTENDUE`) et régénérer le zip (`public/VRM-extension.zip`, un seul dossier).
⚠️ Vercel gratuit : 100 déploiements / 24 h — les branches `claude/**` ne se
déploient pas (`vercel.json`) ; ne jamais « promouvoir » une prévisualisation.
⚠️ Plan Hobby : **12 fonctions** `api/` au plus (`audit-fonctions-api.cjs`).
⚠️ L'outil SQL attend une confirmation humaine pour tout `DROP`/`DELETE`.

---

## 7. Le visuel

> ⚠️ **22 nov. : l'accent est l'ENCRE NOIRE** (décision de Julien, « en noir » ; détail `docs/passation/2026-11-22-style-clarte.md`).
>
> **UNE SEULE couleur d'accent, et elle est RARE.** Tout le reste est neutre. Un
> chiffre ne porte une couleur que s'il y a vraiment quelque chose à rattraper ;
> **pas d'orange** (23 nov.) : un geste à faire = gras + l'accent ardoise ; **rouge** seulement pour deux paires sous un N°.

- ⚠️ 23 déc. (Julien) : touches sauge/glacier/sable, jamais un aplat (`src/natif/touches-couleur.css`) ; mouvement 200–300 ms, sortie 70 % (`mouvement-v5.css`).
- **VRM natif** (19 nov., remplace « Verre dépoli ») : `src/natif/` (jetons `--n-*`, couche `@layer vrm-natif`, composants `Page`, `Groupe`, `Rangee`, `BarreOnglets`…), contrat `docs/design/NATIF.md`, mode d'emploi `docs/design/NATIF-composants.md` ; apparence par défaut = le gris de vrm.center (23 nov., `src/apparence.js`), « Clair » au choix. Une règle sur la racine (html, body, `.vrm-app-shell`, `.vrm-main`) ne s'écrit plus en `:has(...)` : un drapeau `data-vrm-dN` posé par `src/drapeauxRacine.js` (`node scripts/alleger-has.cjs`, banc `drapeaux-justes`).
- **Quatre formes de bouton, aucune autre** : `.sb-btn-plein` (rond d'encre, **UN par écran** au plus),
  `.sb-touche`, `.sb-rond`, `.sb-lien` ; une rangée ou une tuile entière se touche. Aucun bouton inutile
  (navigation seule, doublon, explication, état) ; actif = enfoncé + diode. Matières : porcelaine
  (tuiles), verre (barres, plan de liste), plaque gravée (N°). Gestes globaux : le disque « + »
  (`audit-studio`, banc `studio-coque`). Cibles au doigt **44 px** affichés.
- ⚠️ **« Trop de texte, pas assez de beaux boutons » (23 nov.)** : une phrase visible par bloc (≤ 8 mots), le reste sous « Pourquoi ? » ; une action = un bouton icône + verbe court (`Actions`/`Pourquoi`, `src/natif/Actions.jsx`), en rangée ou grille ; banc `textes-visibles`.
- Une même phrase sur chaque ligne est UNE phrase (dans l'en-tête du groupe) ; le même
  nombre ne s'écrit jamais deux fois sur un écran ; pas de « n/d ».
- Un nom d'icône absent de `ICON_PATHS` ne dessine rien sans erreur (`audit-icones`).
- On dit « article », jamais « paire » dans un texte visible — décision du 11 déc. ; `audit-article-pas-paire`.
- **Tout nouveau texte visible passe par `tr()`** (`src/i18n/`, clé d'abord dans `fr.js` puis en/es/it/de ; `audit-traduction`, méthode : `docs/passation/2026-11-11-traduction.md`).
- « Quoi de neuf » : chaque lot visible ajoute sa ligne dans `src/nouveautes.js` (titre ≤ 8 mots, écran cible ; `audit-quoi-de-neuf`).
- Sur ordinateur, les actions du haut sont une île flottante : tout ce qu'un écran pose
  sur sa ligne de titre passe par le slot `right` de `ScreenHead`.
- Sur iPhone, `-webkit-overflow-scrolling: touch` sur un conteneur crée un contexte
  d'empilement : **ne jamais le remettre sur un conteneur qui peut contenir une
  feuille** ; les feuilles et confirmations passent par un portail (`Z_CONFIRMATION`,
  `Z_MESSAGES`). Toute feuille plein écran porte `FermeAuRetour`.

---

## 8. Ce que sait faire l'extension dépend de SA version — `EXT_CAPACITES`

⚠️ **La vérité est `EXT_CAPACITES` dans `src/App.jsx`** (vérifiée par `audit-coherence`) ; cette table la recopie.
⚠️⚠️ **5 déc. (Julien : « fais comme Vintex ») : les messages aux favoris repartent par les REQUÊTES DE LA PAGE vinted.fr (5.549.0, le chemin 5.455–5.475 remis par défaut ; liste blanche de 3 écritures `ECRITURES_FAVORI`, jeton de la page sinon rien ne part, « envoyé » seulement relu ; les clics restent en réserve `vrmFavorisChemin='interface'`) — remplace « aucune requête » de `favorispage` pour les favoris seulement ; banc `audit-favoris-requetes-vintex`.**
⚠️⚠️ **7 déc. (Julien : « tu fais tout comme Vintex, tu ajoutes juste le délai aléatoire ») : MODIFIER une annonce part par les REQUÊTES DE LA PAGE vinted.fr comme Vintex** (lu → attributs → relu → PUT en place → relu, délais au hasard ; liste blanche de 2 écritures `ECRITURES_MODIF`, corps bâti sur l'annonce relue, seuls SES champs changés ; formulaire en réserve `vrmModifChemin='interface'`) — remplace `toutinterface` pour ce geste seul ; ni coffre ni question de la garde de prix ; jamais supprimer ni créer ; `audit-modifier-annonce-vintex`.
L'app tient **une table**, chaque capacité portant **la version où elle est arrivée**
(jamais la dernière publiée). `extSait(quoi)` rend **trois états** : `absente` ·
`retard` · `ok` ; une extension muette compte comme `retard`. **« Pas su » ne vaut pas
« oui ».** Une promesse ne se fait qu'à une extension de CE navigateur, à jour,
connectée à CE compte VRM, seule, au code à jour. `audit-coherence.cjs` vérifie que
chaque fonction existe et que chaque seuil est au-dessus de toute version publiée
sans la fonction.

| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| `accordjetons` | `accordJetons` | **5.706.0** (19 déc.) | aucun jeton Vinted ne part sans SON accord (carte du logo, fenêtre de l'extension) ; « non » ⇒ jetons à null |
| … | … | … | les capacités plus anciennes (`robotjournal` 5.670 et avant) : leur liste, telle quelle, dans `docs/passation/historique-vinted-extension.md` (« Liste des capacités déplacées de §8, 23 déc. ») — `EXT_CAPACITES` reste la vérité |

---

## 9. État actuel et décisions récentes
- **24 déc. · E-mails non vitaux en FILE (passage `groupe`, 8–21 h), budget du jour `VRM_MAILS_BUDGET_JOUR` (200), 1 par jour et 3 par semaine et par personne, regroupés ; vitaux toujours ; compteur muet ⇒ rien** · `2026-12-24-emails-frequence.md` · `audit-mails-lissage` · geste : aucun.
- **24 déc. · Arrivée d'un client (arrivee-client-24dec)** : SA décision (54, 64, 66, 77, 78, 97) : 1re lecture complète dite une fois, navigateurs intégrés ⇒ « ouvre dans Safari / Chrome », bienvenue selon le site choisi (3 astuces extension), photo dans la notification de vente, « préviens-moi » Leboncoin / Vestiaire, lettre mensuelle OPT-IN ; e-mails par `envoyerCycle` (accroche `deps.lissage`). `2026-12-24-arrivee-client.md`. Geste : aucun.
- **24 déc. · Charge : frein par vendeur sur les routes coûteuses (429 qui dit quand réessayer, jamais un webhook) ; l'extension espace ses relectures au calme (539 → 219 req/h, porte de fraîcheur avant tout geste auto) ; plan et script du test à 1 000 vendeurs (projet de TEST seul)** · `2026-12-24-charge.md` · geste : le test sur un projet de test ; extension au train.
- **24 déc. · « Erreurs du jour » (props 49-50) : en tête de l'Administration, les erreurs des clients sur 24 h par cause (app, extension, lectures, demandes), vendeurs touchés en identifiant court, 1re/dernière fois, geste ; e-mails du jour / 300 ; résumé push chaque matin (7 premiers matins toujours)** · `2026-12-24-erreurs-du-jour.md` · geste : aucun.
- **24 déc. · Support, suite (support-24dec)** : SA décision (propositions 55-59, 75, 100) : réponse dans VRM (« Mes demandes », scellée chez le client), délai 24 h / 48 h le week-end, fiche d'aide qui répond déjà, réponses types, traduction par Chrome, accès du support 30 min en LECTURE SEULE (accord du client, journal visible, révocable, aucune écriture), boîte à idées ; `mode=aide` et `mode=idees` d'`api/compte.js`, aucune fonction ni migration. `2026-12-24-support.md`. Geste : aucun.
- **24 déc. · Comptes et confiance (comptes-confiance-24dec)** : import reconnu par lien/n° d'annonce (prix d'achat vide complété au N°), e-mail de connexion en attente dit, pannes par e-mail (opt-in, désinscription en un clic), économiseur de données, security.txt + /securite, autorisations de l'extension sur /confiance lues dans le manifeste. `2026-12-24-comptes-confiance.md`. Geste : « Secure email change » dans Supabase.
- **24 déc. · Essai de 3 jours sur TOUTES les offres (9,99, 19,99, 24,99 €), décision de Julien** · `PLANS_ESSAI` ; CGV art. essai encore « 24,99 sans essai » (à monter) · `2026-12-24-essai-toutes-offres.md` · Geste : aucun.
- **24 déc. · Prix garanti à vie des abonnés du lancement (« Oui, fais-le ») : marque `vrm_prix_garanti` posée par le serveur au paiement, jamais migrée (`api/_lib/prix-garanti.js`), résilier puis se réabonner la perd ; fin du lancement = `VRM_LANCEMENT_FIN`** · `2026-12-24-prix-garanti.md` · `audit-prix-garanti` · geste : clause CGV à faire relire.
- **24 déc. · Rétractation et résiliation, CGV v10 (retractation-24dec)** : SA décision « pas de remboursement, on résilie en fin de période » : case Stripe exigée = accès immédiat + part non écoulée dans les 14 jours (L221-25, aucune case « je renonce », inopérante) + ensuite sans remboursement ; plus de paiement sans la case (repli retiré) ; preuve au webhook (migration 077) ; reçu du 1er paiement ; CGV v10 = + essai sur les 3 offres + prix garanti du lancement. `2026-12-24-retractation.md`. Geste : faire relire par un juriste ; adresse des CGV dans Stripe ; migration 077.
- **24 déc. · Monter, descendre, rester (abonnement-montee-24dec)** : offre du dessous en résiliant, faits lus de l'offre du dessus, essai du dessus 3 j une fois, annuel après 2 factures, mention TVA à côté de chaque prix, prolongation d'essai (077 écrite). `2026-12-24-abonnement-montee.md`. Geste : appliquer la 077.
- **24 déc. · Deux offres à chaque prix, Vinted et eBay (offres-par-site-24dec)** : SA phrase « 2 offres à 10 € et 2 à 19,99 €, une pour Vinted et une pour eBay » ; un prix Stripe par niveau, le SITE choisi au paiement (`siteAuPaiement`, jamais deviné), écrit sur l'abonnement et relu par le serveur ; ext. 5.800.0 (version Vinted). `2026-12-24-offres-par-site.md`. Geste : aucun.
- **24 déc. · 9,99 € Vinted = l'extension seule ; 9,99 € eBay = app restreinte (essentiel-extension-24dec)** : Julien « on va partir là-dessus », « eBay garde l'app », « on met rien » ; onglet fermé ⇒ l'île « Passer à 19,99 € », écran non monté (`porteeApp`, plan-regle.js) ; remplace l'Essentiel allégé du 23 déc. `2026-12-24-essentiel-extension.md`. Geste : CGV à réécrire avant d'ouvrir le paiement.
- **24 déc. · Passage à 19,99 € : le serveur dit le passage UNE fois (`passageCalculs`, marque `vrm_passage_calculs`), l'app se remonte et le robot refait les calculs étape par étape (lignes publiées, « — » sinon)** · `2026-12-24-passage-1999.md` · audit `audit-passage-calculs`, banc `passage-calculs` · geste : aucun.
- **24 déc. · Fin de l'essai : île « 240 € de ventes pendant ton essai » (ventesFaites, veille/jour, une fois ; pas su ⇒ rien) ; `apercuApp` neutre pour l'extension à 9,99 € Vinted (formes fixes)** — `2026-12-24-fin-essai-apercu-extension.md`. Geste : aucun (panneau : train extension).
- **24 déc. · Créateurs : « J'ai un code » au paiement (créateur ou parrain, vérifié par le serveur, routes existantes), kit (QR local, PNG, 3 textes), visite de sa page (5 étapes, une fois)** · `2026-12-24-createur-kit.md` · geste : aucun.
- **24 déc. · Vitrine en cinq langues (props 79-80, 88, 90-96)** : CGV/CGU/confidentialité traduites (le français fait foi, page périmée = le dit, `audit-legal-traductions`), /en /es /it /de + calculateur, « VRM ou un autre outil ? », kit créateur (statiques, `src/seo/vitrine.js`), compteur public, avis public (liens vides), cas client vide, codes par vidéo · `2026-12-24-vitrine-langues.md` · geste : Search Console/Bing, liens d'avis.
- **24 déc. · IA en ligne moins chère (ia-jetons)** : réponses identiques en mémoire (même vendeur), choix sur flash-lite si banc PRÊT, sortie au besoin ; consignes inchangées. `2026-12-24-ia-jetons.md`. Geste : aucun.
- **24 déc. · IA : SES annonces vendues (même catégorie, 3 au plus, faits masqués) donnent le style des descriptions ; banc « usage par usage » Chrome / en ligne ; taille en lettres et état accordé inventés refusés** · `2026-12-24-ia-chrome-qualite.md` · `audit-ia-exemples-vendus` · geste : lancer `chrome.html` sur son Chrome.
- **24 déc. · Messages aux favoris : à 19,99 € et plus écrits par l'IA pour CE favori (faits de l'article, aucun prix sauf {prix_offre}, cache par article, repli = SON modèle), à 9,99 € le modèle ; file, 15/h, rythme inchangés** · `2026-12-24-favoris-ia.md` · geste : aucun (branchement dans le train extension).
- **24 déc. · eBay Europe (67-71, ebay-europe-24dec)** : retirée PAR eBay (AdminEnded seul) et évaluations négatives dans Ma journée, réponse sur SON clic ; GPSR par marque ; frais eBay hors vente dans le bénéfice (« — » si pas lus) ; jeton eBay chiffré. `2026-12-24-ebay-europe.md`. Geste : poser `EBAY_JETON_CLE` sur Vercel.
- **24 déc. · Quota eBay de tout VRM compté (ebay-quota-24dec)** : chaque appel eBay compté par jour et par API (ligne neutre `ebay_tokens_quota_app`, aucune migration), plafond réel lu chez eBay ; près du plafond les relectures auto ralentissent ; « Tout va bien ? », robot et fraîcheur le disent. `2026-12-24-ebay-quota.md`. Geste : aucun (Growth Check eBay si 5 000 Trading/jour ne suffisent pas).
- **24 déc. · eBay : « Répondre » ouvre CE retour / litige dans VRM ; litige de paiement accepté sans pièce (confirmé) ; « en direct » à la connexion ; transporteur ajouté, pays exclus** · `2026-12-24-ebay-litiges.md` · Geste : aucun.
- **24 déc. · Premier résultat aussi sur eBay (proposition 51)** : eBay seul ⇒ le même moment (en ligne, à expédier, offres, N° VRM) lu sur les lignes eBay importées, rien avant la fin de l'import ; Vinted + eBay ⇒ les deux, réunis par identité · `2026-12-24-premier-resultat-ebay.md` · Geste : aucun.
- **24 déc. · eBay OUVERT à tous (ebay-ouvert-24dec)** : SA décision « Oui, ouvre eBay » ; pages publiques aux vrais prix (année 99,99/199,99/249,99 €, 24,99 € jamais « 0 € ») ; aide « Premiers pas sur eBay » (`/aide/ebay`). `2026-12-24-ebay-lancement.md` §8. Geste : Growth Check eBay, prix Stripe.
- **24 déc. · Compta juste (152, 153, 155, 156, 158, 161, 167)** : date de début, ACRE datée qui remonte seule, taux par période, prorata 1re année, ventes UE / 10 000 €, prix d'achat suspect, écart d'inventaire en €. `2026-12-24-compta-juste.md`. Geste : poser sa date de début.
- **24 déc. · Compte bloqué / restreint / suspendu : « Republier mes N annonces sur <autre compte> »** (carte de la coque + dossier En attente ⇒ la reprise pré-remplie ; aucun autre compte ⇒ pas de geste ; N° et photos d'origine gardés) · `2026-12-24-compte-bloque-republier.md` · geste : aucun.
- **24 déc. · Un compte Vinted = un compte VRM, aussi pour Kops / V-Tools / Souk** : route `lignes-tiers` (porte des gestes par compte, `verdictCompteVinted`) ; l'extension doit y passer · `2026-12-24-compte-unique-tiers.md` · geste : aucun (extension à suivre).
- **24 déc. · Vinted sans « meilleure heure » ni « délai de vente par site » dans l'app (Programmer, Republier, Mes chiffres, fiche, Publier ailleurs, Argent), sa décision du 23 déc.** · `2026-12-24-sans-meilleure-heure.md` · `audit-sans-meilleure-heure-ebay` V/D/L · geste : aucun.
- **24 déc. · Statistiques : #2348 + #2379 fusionnées dans le train ; grille 3 + 2, « En bref » sans la période redite (aussi à l'ordinateur), pas de « Ventes » en double** · `2026-12-20-argent-stats.md` (24 déc.) · banc `argent-stats-comparees` · geste : aucun.
- **24 déc. · « Nouveau » lumineux (revue-design-3)** : SA demande (« une vraie surbrillance », puis « lumineuse ») : lumière = teal (`--n-teal`, cyan #6ED6D6 la nuit), halo 18 px + anneau net + teinte 12 % posés sur l'hôte par MarqueNouveau ; liste/tableau : barre lumineuse + teinte ; pastille avec éclat (une pulsation) ; `audit-nouveau-entoure`, banc `nouveau-entoure`. `2026-12-24-revue-design-3.md`. Geste : aucun.
- **24 déc. · Onglet actif sur une capsule (onglet-actif-24dec)** : « barre des onglets sans distinction » ⇒ capsule neutre derrière l'onglet actif (`--n-v3-onglet-actif`, `src/natif/v4.css`), même aplat dans la colonne de l'ordinateur ; banc `onglet-actif`. Détail : `historique-interface-stock.md`. Geste : aucun.
- **24 déc. · « Vinted a changé une page » sur Aujourd'hui = fausse alerte (bulle-forme-24dec)** : la vigie prenait le 404 connu de `my_orders` (remplacée par escrow-orders) pour un changement ; un écart de lecture ne flotte plus jamais, il est dit à sa place avec son effet et sa date, seulement s'il casse vraiment une lecture. `2026-12-24-bulle-forme.md`. Geste : aucun.
- **24 déc. · Arrivée d'un bordereau : un MODÈLE par transporteur, données floutées (bordereau-modele-24dec)** : SA décision (« pas le vrai, un modèle », « tous les transporteurs », Mondial Relay = InPost) ; jamais le PDF lu. `2026-12-24-bordereau-modele.md`. Geste : aucun.
- **24 déc. · Vieilles PR du 17 déc. : #2176 (panne dite une fois, 429/quota) et #2173 (accessibilité) fusionnées ; #2214 et #2180 dépassées, leurs correctifs reportés (taille « 36,5 », « Moi » ≠ pseudo, « Compte Leboncoin 1 »)** · `2026-12-24-vieilles-pr-a.md` · geste : aucun.
- **24 déc. · #2158 (accompagnement-app, 17 déc.) : DÉPASSÉE pour l'essentiel** (Premiers pas « Tes premiers gestes » et étape « écran d'accueil » ⇒ parcours de démarrage du 23 déc. `src/parcoursEssai/`, Installer VRM après le 1er geste `src/aideInstallation.js`) ; reportés : le « ? » des onglets (`data-v3-aide`) et l'extension à mettre à jour jamais « Fait » · geste : aucun.
- **24 déc. · Report de #2167 (contient #2153, 17 déc.) : Statistiques sur les QUATRE sites (en ligne `src/enLigneSites.js`, vues/favoris et comptes par site, marque LUE `src/marqueLue.js`, `ebay_marques`), courbe sous « Vendu » et « 12 mois » ; le téléphone garde Statistiques « comme Ma journée » (18 déc.)** · `2026-12-17-stats-tous-sites.md` · geste : aucun.
- **24 déc. · Report de #2165 (urssaf-accompagne, 17 déc.) : Argent → Déclarer = UN guide en 5 étapes (montant + case BIC + Copier, ce qui manque, cotisations, où, « J'ai déclaré ») ; hors de France le pays reste (DeclarerPays) ; le précompte eBay dit sous le montant** · `2026-12-17-urssaf-accompagne.md` · geste : aucun.
- **24 déc. · Report de #2154 (places-fixes, 17 déc.) : « À envoyer · 18 · 612 € » sur Ventes et Ma journée (`montantAExpedier`, jamais ≥, compte pas lu ⇒ pas de montant) ; la pilule noire était déjà réglée le 18 déc.** · `2026-12-17-places-fixes-icones.md` · geste : aucun.
- **24 déc. · Vieilles PR reportées (vieilles-pr-c-24dec)** : #2014 (Annonces sans la borne de 8 s), #2016 (données personnelles retirées du dépôt, coffre à clé dédiée `VRM_COFFRE_CLE`, boîte collective en configuration), #2103 (Ventes iPhone : N° Vinted, Suspendue en litiges), #2142 (Favoris toujours ouvert, île qui se tait) fusionnées par vrai merge ; détourage à clé laissé retiré · `historique-divers.md` (fin) · geste : propriété `VRM_BOITE_COLLECTIVE` en recollant le script Gmail.
- **24 déc. · eBay prêt pour le lancement : automatismes après la vente (éteints, plancher), Gérer, brouillons, feuille d'essai en 9 étapes ; ouverture à tous sur `claude/ebay-ouverture-24dec`** · `2026-12-24-ebay-lancement.md` · geste : suivre la feuille d'essai.
- **23 déc. · « Nouveau » entre appareils : le nombre du menu recalculé sur le registre du nuage (vu au téléphone ⇒ éteint à l'ordinateur, capté pendant l'absence ⇒ allumé par le journal, nuage illisible ⇒ rien) ; offres et favoris envoyés marqués ; la feuille « Depuis ta dernière visite » reste retirée** · `2026-12-23-nouveau-partout.md` · banc `nouveau-deux-appareils` · geste : aucun.
- **23 déc. · Navigation « comme Boursorama » : niveau 1 Ma journée · sites · Stock · Argent, un espace par site (sa barre, ‹), réglages par site** · `2026-12-23-navigation-sites.md` · geste : aucun.
- **24 déc. · Pop-ups en île au téléphone (sous le titre depuis le 14 déc.) ; retour d'action dans l'île** · `2026-12-24-ile-en-haut.md` · geste : aucun.
- **23 déc. · Créer : question du prix (aucun envoi sans oui), 12 oui ⇒ « Ne plus demander ? », saisie intouchable, détourage** · `2026-12-23-article-pilote.md`
- **23 déc. · eBay finitions : « Prévues » publiées par le serveur (`moment=ebayprevues`, notifications « En ligne » / « Pas publiée »), « délai de vente par site » et « meilleure heure » RETIRÉS, saisies de Gérer en feuille** · `2026-12-23-finitions-ebay.md` · geste : relire et appliquer la 075 (`075-prevues-ebay-cron.sql`).
- **23 déc. · eBay : N° VRM + filigrane dès 19,99 € (CGV v9) ; N° d'une annonce eBay gardé / repris par le filigrane / neuf + SKU, liaison qui propose le N° de l'achat relié ; ventes eBay par pays (constat) ; programmer depuis Nouvel article (eBay si gratuit, sinon VRM)** · `2026-12-23-ebay-complet.md` · geste : aucun.
- **23 déc. · eBay : prix par pays + .co.uk en £ saisies ; note de qualité, titre (19,99) ; envoi hors UE expliqué** · `2026-12-23-ebay-innov.md` · geste : aucun.
- **22 déc. · Canal test** : nouveautés risquées « en test » (registre `src/canal/enTest.js`, porte `enTest`), testeurs côté serveur, « Valider pour tous » sans déploiement ; ext. 5.799.0 + paquet test 5.799.900 (fusionné le 24 déc.) · `2026-12-22-canal-test.md` · geste : retirer l'essai après l'avoir vu.
- **22 déc. · iPhone : installer en 3 étapes (aussi hors de Safari), fiche au pouce, film d'accueil 30 s sur SON toucher (fusionnés le 24 déc. ; bloc IA « pas sur téléphone » écarté)** · `2026-12-22-accueil-iphone.md` · geste : glisser ailleurs ?
- **22 déc. · Erreurs vues avant les clients** (`mode=erreurs`, re-nettoyées par le serveur, par signature, 200/j/vendeur ; Administration → « Erreurs récentes », JAMAIS d'e-mail ; ext. 5.748 `erreursjournal`) ; export RGPD : les PDF en entier (`pieces/`) · `2026-12-22-erreurs-rgpd.md` · geste : extension 5.748.
- **22 déc. · Finitions + décision de Julien (19 h) : l'EXTENSION est la source des notifications (le flux de Vinted, type par type, éteint), l'e-mail n'est que le SECOURS si elle est éteinte (ventes comprises), une identité = une notification, lignes sobres** (fusionné le 24 déc. dans le train 7 sans sa « question à une semaine », doublon de celle du lot admin-stats) · `2026-12-22-finitions.md` · geste : allumer les types voulus.
- **22 déc. · eBay** · À prévoir S1 2027 : migration Trading → Listing API / Account v2 (Trading arrêtée le 30/06/2027, developer.ebay.com) · `2026-12-22-ebay-complet.md`
- **22 déc. · Un seul point dans l'app = « Nouveau » (non lu = gras, Messages, conversations des sites, e-mails) ; retours et litiges marqués à leur heure de capture lue (fusionné le 24 déc. ; menu, Achats, bordereau = ceux du train)** · `2026-12-21-nouveautes-surbrillance.md` · geste : aucun.
- **21 déc. · E-mails d’abonnement (offre changée, bienvenue payée, sans doublon) ; « Signaler » : capture réelle sur case DÉCOCHÉE par défaut (8 nov.), copie chez soi, e-mail, 10/jour ; pseudos entiers dans Messages** · `2026-12-21-emails-signaler.md` · geste : `RELANCES_SMTP_*`.
- **20 déc. · Ventes plus vite : la racine (thème, zoom, île, clavier, barre du bas) posée AVANT le grand rendu** (plus 4-5 recalculs de style de tout l'écran), banc `ouverture` 13 (vagues de lecture, rouge si en série) ; 3 s pas atteintes, où part le temps · `2026-12-20-ventes-3s.md` · geste : aucun.
- **19 déc. · Le Stock ne propose plus les vendus** : preuve lue par le Stock (plus `vrm_stock_vendus` de l'appareil) ; « À expédier » avec SA case, expédié ⇒ sorti seul (animé, un toast), « Depuis ta dernière visite » en une ligne · `historique-interface-stock.md` (fin) · geste : aucun.

Une ligne par chantier ou décision, le plus récent d'abord (les lignes du 17 au 22 nov. : `historique-divers.md`, fin). Détail : le fichier
d'historique du thème (cherche le titre ou la date).

**Extension servie : 5.799.0** (24 déc., train app 7 ; 5.790 = train ext 17 ; 5.780 = train ext 16 ; 5.772–5.779, 5.781–5.789, 5.791–5.798 jamais servies ; 5.771 et avant : `historique-divers.md`, « Extension servie — 5.771 »). **À lire en premier : `docs/passation/2026-12-23-nuit-en-cours.md`** (23 déc. nuit : trains, branches, migrations, gestes) puis `2026-12-23-demandes-julien.md` (ses demandes des 21–23 déc. et leur état) ; les plus anciennes : `historique-divers.md`, « À lire en premier ». **Production** : https://vrm.center,
vérifier par `curl https://vrm.center/api/sante`.

### Gestes encore attendus de Julien
- Affiliation : appliquer la 072, poser `AFFILIATION_IBAN_CLE` sur Vercel (`2026-12-23-affiliation.md`).
- Appliquer la migration 066 (`066-droits-restants.sql`), puis le Security Advisor (`2026-12-22-securite-rls.md`).
- Installer l’extension **5.799.0** (24 déc., train app 7 ; avant : `historique-divers.md`, « Installer l’extension — 5.771 » ; remplacer le dossier, ⟳ dans CHAQUE Chrome ; Orion : `VRM-Orion-dossier.zip`).
- Remplir `public/legal/editeur.js` (10 champs) ET `src/contact.js` : **tant qu'ils sont
  vides, personne ne peut payer** ; faire relire CGV et formulaire de rétractation.


---

## 10. Chemins utiles

```
src/App.jsx                     l'app (grep avant de lire — le fichier est énorme)
src/ecrans/*.jsx                écrans découpés d'App.jsx, chargés à la demande (scripts/decouper-app.cjs ; audits : scripts/_source-app.cjs)
vinted-sync-extension/          background.js · inject.js · content.js · bridge.js · lbc*.js · vc*.js
api/                            12 fonctions : email-inbound · push · widget · ship-reminders · ai · ebay · compte · relais …
api/_lib/                       règles partagées serveur (copies refabriquées des règles de l'app)
supabase/migrations/            013 numéros · 014 agent · 016 équipe · 017 garde rapide · 018-020 communauté · 021
scripts/audit-*.cjs             les audits
scripts/bancs/                  les bancs (README : comment les lancer)
docs/passation/                 passations datées et historiques par thème
docs/journal-2026.md            l'historique de juillet à septembre
SECURITE.md · .env.example      ce qui doit rester hors du dépôt
```

Chromium du banc : `/opt/pw-browsers/chromium` (lien stable),
`--use-angle=swiftshader --no-sandbox`.
