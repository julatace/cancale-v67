# Toutes les demandes de Julien, 21 → 23 décembre 2026

Écrit dans la nuit du 23 au 24 déc. à la demande de Julien : « remets dedans toutes les demandes que je t'ai faites
depuis 3 jours ». Ses phrases sont citées courtes et nettoyées (fautes de dictée corrigées, sens gardé). Rien de privé
ici : ni adresse, ni compte, ni montant de ses ventes, ni lien vers un fichier qu'il a envoyé.

À lire avec : `2026-12-23-nuit-en-cours.md` (le travail en cours, branche par branche), `2026-12-22-passation-geante.md`
(branche `claude/amazing-lovelace-xd7obl`, jamais fusionnée : la journée du 22 au matin) et `2026-12-21-passation-generale.md`.

## Comment lire l'ÉTAT

| mot | sens |
|---|---|
| **EN LIGNE** | sur `main`, donc sur https://vrm.center (extension servie : 5.780.0) |
| **TRAIN APP 6** | branche `claude/train-app-6-23dec`, PR #2415, pas fusionnée (le train app 7 la contient) |
| **TRAIN APP 7** | branche `claude/train-app-7-23dec`, PR #2418 (brouillon), pas fusionnée |
| **TRAIN EXT 17** | branche `claude/train-ext-17-23dec`, PR #2417, extension 5.790.0, pas fusionnée |
| **TRAIN EXT 18** | pas encore assemblé : branches 5.791 → 5.798 listées dans `2026-12-23-nuit-en-cours.md` |
| **BRANCHE x** | travail poussé sur `claude/x`, dans aucun train |
| **EN COURS** | un chantier tournait à 23 h UTC le 23 déc. |
| **PAS COMMENCÉ** | demandé, aucun code trouvé |
| **REMPLACÉ** | une décision plus récente l'emporte : elle est nommée |

Règle : **quand deux demandes se contredisent, la plus récente gagne.** Les contradictions connues sont dites en clair.

---

## 1. Offres et prix

### La grille (l'histoire, la plus récente en bas)
| date | sa phrase | décision | état |
|---|---|---|---|
| 21 déc. | « Gratuit : un seul compte Vinted… 5 comptes Vinted pour 10 €… après c'est autant qu'on veut » ; « on n'a pas d'option à 15 € » | Gratuit · Extension 10 € · Tout VRM 20 € (`2026-12-21-offres-finales.md`) | **REMPLACÉ** par le 22 déc. |
| 21 déc. | « tu peux aller sur VRM, mais tout sera flouté, ça montrera pas les vraies informations » | sans l'app complète : rien de réel lisible, Aujourd'hui compris (`2026-12-21-apercu-tout-flou.md`) | **EN LIGNE** ; nuancé le 23 (voir « le détail, pas la somme ») |
| 22 déc. | grille 9,99 / 19,99 / 24,99 € | Gratuit · 9,99 € (`extension`, une plateforme, sans IA) · 19,99 € (`pro`, une plateforme avec IA, CRM, Kops) · 24,99 € (`illimite`, Vinted ET eBay) ; an 99,99 / 199,99 / 249,99 ; −30 % à vie aux 20 premiers, −10 % du 21e au 100e (`2026-12-22-gratuits-legers.md`) | **TRAIN APP 6** ; migrations 063 et 068 **appliquées** par Julien le 23 déc. |
| 23 déc. 04 h 52 | « oui CRM et Kops pour les 19,99, et oui pour la limite de 5 comptes » | CRM et Kops dès 19,99 € ; 5 comptes Vinted à 9,99 € | **TRAIN APP 7** |
| 23 déc. 14 h 26 | « c'est à partir de 19,99 la compta » ; « 9,99 c'est toutes les automatisations de VRM sans IA » | totaux, analyses, compta dès 19,99 € (`OFFRE_MINIMALE.compta`) | **TRAIN APP 7** (`2026-12-23-achats-sans-kops.md`) |
| 23 déc. 14 h 27 | « tu peux voir tes achats et tes ventes, mais pas la somme… ça relève de la comptabilité » | Gratuit et 9,99 € : le DÉTAIL net (ventes, achats, codes, litiges), aucune somme ni analyse (gabarit) | **TRAIN APP 7** |
| 23 déc. 20 h 44 | « pour l'extension à 10 balles, on n'aurait pas de stock… tu floutes le stock, tu ne donnes même pas l'accès » | 9,99 € : Stock fermé (`EcranStockFerme`), toucher ⇒ l'offre au-dessus | **BRANCHE essentiel-leger** (5.796) |
| 23 déc. 20 h 46 | « à 10 balles : vente, achat, messages aux favoris, messages classiques… juste pas la partie CRM, la compta » ; « imprimer un bordereau » avec SON numéro (titre ou description) ; « les codes de retrait, tout ça doit être là » | 9,99 € = automatisations + détail + bordereaux à SON numéro (« Où est mon numéro » : SA règle, aperçu avant) | **BRANCHE essentiel-leger** ; une partie dans **TRAIN APP 7** |
| 23 déc. 20 h 48 | « on garde tout… garder que 12 mois c'est pas énorme » | aucun historique coupé à 12 mois | décision prise, rien à coder |
| 23 déc. 20 h 49 | « sois plus précis sur toutes les fonctionnalités : implémentées, pas implémentées, limitées, restreintes » | tableau détaillé des offres | **EN COURS** (offres-v3, voir §1 « tableau ») |
| 23 déc. 20 h 54 | « une offre eBay à 9,99 avec toutes les automatisations sans IA… 19,99 l'IA… 24,99 tout VRM. C'est commun aux deux » | même grille pour Vinted et eBay | **TRAIN APP 7** (`plateformeDansOffre`) ; eBay encore « Bientôt » à la vente, ouverture voulue le 24 déc. |
| 23 déc. 20 h 56 | « fais des annonces gratuites… 10 annonces par mois générées de A à Z par l'IA » | 10 annonces IA offertes par mois à 9,99 € (abonné PAYÉ, jamais pendant l'essai), aucune réponse IA | **BRANCHE essentiel-leger** |
| 23 déc. 21 h 25 | « à 19,99 aussi le filigrane… ça fait partie du CRM » | filigrane dès 19,99 € (Vinted ET eBay) | **TRAIN APP 7** (`2026-12-23-ebay-complet.md`) |
| 23 déc. 21 h 40 | « l'offre à 9,99 reprend l'envoi aux personnes qui regardent l'annonce, les offres, les prix planchers, les republications, la gestion des ventes ; l'IA à partir de 19,99 » | eBay 9,99 € sans IA ; tout ce qui aide à publier eBay par l'IA = 19,99 € | **TRAIN APP 7** (`2026-12-23-ebay-publier-ia.md`) |

**Contradiction sur l'essai** : le 22 déc. « essai 3 j sur toutes les offres » ; le 23 déc. 19 h 34 il répond « Non, c'est
gratuit 3 jours » ; la branche essentiel-leger a posé l'essai sur 9,99 € et 19,99 € seulement (`PLANS_ESSAI`). **À lui faire
confirmer en une phrase** ; en attendant, ne rien changer au code.
**Tranché le 24 déc. (Julien : « Toutes les offres »)** : essai sur 9,99, 19,99 et 24,99 € — `2026-12-24-essai-toutes-offres.md`.

### Autour de l'abonnement
| date | sa phrase | décision | état |
|---|---|---|---|
| 23 déc. 15 h 49 | « gérer son abonnement, upgrader, descendre… si je redescends à 10 €, je dois perdre les fonctionnalités » | changer d'offre (portail Stripe, calendrier), perte des droits à la descente | **TRAIN APP 7** (`2026-12-23-lancement.md`) ; reste : garder le coupon à vie à la descente (commit 0e194f7f26 sur `claude/lancement-23dec`, **pas encore** dans le train) |
| 23 déc. 20 h 46 | « il faudra mettre en place le prorata » | prorata Stripe à la montée | **TRAIN APP 7** (changer d'offre) — à vérifier sur un vrai paiement test |
| 23 déc. 17 h 27 | « un abonné à 9,99 qui prend les 3 jours d'essai à 19,99 ou 24,99, comment ça se passe s'il revient ? » | réponse écrite dans `2026-12-23-accueil-parcours.md` ; « ceux qui avaient une place la gardent » (23 déc.) | **TRAIN APP 7** (CGV v7) |
| 23 déc. | pause « Oui, 1 à 3 mois » ; prix gelé « Oui » | pause proposée en résiliant, une par 6 mois ; « ton prix est gelé tant que tu restes abonné » | **TRAIN APP 7** (`2026-12-23-pause-prix-gele.md`) |
| 23 déc. 16 h 04 | « que tout puisse se faire directement depuis l'extension pour les 9,99… le paiement, absolument tout » | payer, changer d'offre, créer son compte depuis le panneau | **BRANCHE ext-autonome** (5.792) + **TRAIN APP 7** ; à vérifier de bout en bout |
| 23 déc. 16 h 56 | « la création de compte doit être possible depuis l'extension » | idem | idem |
| 23 déc. 17 h 00 | « un compte Vinted par compte VRM… quelqu'un ne peut pas créer plein de comptes VRM pour les abonnements gratuits » | un compte Vinted relié à un compte VRM ne sert à aucun autre (403 `compte-autre`), quotas comptés aussi par compte Vinted | **TRAIN APP 7** ; reste : les lignes de capture brutes (Kops, V-Tools) pas encore confrontées au registre |
| 23 déc. 15 h 43 | « un mode gratuit, 9,99, 19,99 et 24,99 pour voir le site selon les offres… que sur mon compte administrateur » | « Voir comme » (propriétaire seul) | **TRAIN APP 7** (`2026-12-23-voir-comme.md`) ; reste : le même choix dans le panneau de l'extension |
| 23 déc. 16 h 54 | « tu ne peux pas mettre Kops dans les propositions… mets "possibilité de lecture d'achat sur les différents bots" ; détaille beaucoup plus les options ; améliore le graphisme » | tableau des offres sans nom de bot en option, détaillé | **EN COURS** (offres-v3 dans TRAIN APP 7 ; galerie photos à corriger, voir le fichier de nuit) |
| 23 déc. 19 h 20 | « analyse 100 sites, leur offre, comment ils se positionnent… pour que l'utilisateur paye tous les mois sans se dire qu'il s'est fait avoir » | refonte de la page des offres inspirée des meilleurs | **EN COURS** (offres-v3) |
| 23 déc. 17 h 26 | « de temps en temps, "bravo pour ta vente" puis un pop-up Dynamic Island pour passer à l'abonnement supérieur » | « Bravo pour ta vente » dans le panneau | **BRANCHE ext-bravo-bilan** (5.791, train ext 18) |
| 23 déc. 17 h 27 | « dans la semaine, tu dis une fois le chiffre d'affaires de la semaine, et "si tu veux en savoir plus, prends l'abonnement à 19" » | « Ta semaine avec VRM » le lundi — **exception voulue** à « pas de somme sous 19,99 » | **BRANCHE ext-bravo-bilan** |
| 23 déc. 17 h 23 | « quand il passe à 19,99, on va tout recalculer depuis le début… l'extension captera tout… accompagner l'utilisateur, avec une animation du robot » ; « ce sera mesuré, et ça dira selon le risque le temps que ça prendrait » | rattrapage guidé à la montée en 19,99 € | **PAS COMMENCÉ** (dépend des « drapeaux sous 19,99 € », à trancher, voir ext-autonome) |
| 23 déc. 17 h 21 | « pour un abonnement à 10 euros, limite ça sert à rien que l'extension envoie les données à VRM » | flux hors offre non envoyés (`FLUX_HORS_OFFRE`) ; migration 073 « flux légers » écrite | **BRANCHE essentiel-leger** ; la 073 n'est PAS appliquée |

### Lancement, clients, parrainage
| date | sa phrase | décision | état |
|---|---|---|---|
| 23 déc. 13 h 28 | « je voudrais avoir mon premier client ce soir » ; 13 h 29 « tu fais les deux, si ça ne nuit pas à l'application » | ouvrir aux clients au plus vite | Stripe en mode réel = **geste de Julien** (voir fichier de nuit) |
| 23 déc. 15 h 04–15 h 21 | lien spécial pour les créateurs ; 20 % à chaque paiement pour tout parrain, déductible ou en argent ; créateur payé dès 50 €, virements ; accès gratuit du créateur s'il ramène au moins un client au bout d'un mois ; « j'accepte tout » | affiliation : 20 % HT, dû à 30 j, premier lien 60 j, créateur accepté = accès offert (24,99 € dès son ouverture, 19,99 € d'ici là) | **TRAIN APP 7** (`2026-12-23-affiliation.md`) ; migration **072 à appliquer juste avant l'ouverture** + réglage `AFFILIATION_IBAN_CLE` |
| 23 déc. 15 h 15 | « un beau tableau de bord avec une barre de recherche… que la personne puisse créer son propre code de parrainage » | recherche, codes choisis | **TRAIN APP 7** |
| 23 déc. 15 h 17 | « un classement visible, oh non, peut-être pas » | **pas de classement visible** aux créateurs (Julien seul le voit) | **TRAIN APP 7** |
| 23 déc. 15 h 18 | « que mon pote puisse comprendre absolument tout, si je lui donne un accès à mon parrainage » | accès délégué (liste blanche, journal, jamais l'IBAN) | **TRAIN APP 7** ; reste : visite guidée du tableau de bord, kit créateur avec QR, champ « J'ai un code » au paiement |
| 23 déc. 15 h 34 | « il y a des frais, c'est combien ? » puis « on part sur ça » | frais de virement à la charge de VRM (`fraisACharge='vrm'`) | **TRAIN APP 7** |
| 22 déc. | parrainage « vraiment bien », récompense au paiement réel | remplacé par l'affiliation du 23 | **REMPLACÉ** par le 23 déc. |

---

## 2. IA

| date | sa phrase | décision | état |
|---|---|---|---|
| 22 déc. | « je ne veux pas avoir à mettre de clé » (28 nov.) puis, 22 déc., l'IA en ligne de VRM pour les offres payées | exception : IA en ligne sur la clé de VRM pour 19,99 € et 24,99 € seulement, derrière le verdict « PRÊT » ; tout le reste sans clé | **EN LIGNE** (`2026-12-22-ia-en-ligne.md`) ; 23 déc. 04 h 52 « on garde pour 19 et 24 » confirmé |
| 22 déc. | « c'est bien d'utiliser l'IA gratuite de Google, c'est elle qui doit faire toutes les catégories » | l'IA de Chrome remplit tout à la publication (catégorie jusqu'à la feuille, marque, attributs), jamais le prix | **TRAIN APP 6** (`2026-12-22-ia-categories.md`) |
| 22 déc. | « que l'IA du navigateur puisse répondre aux acheteurs… négociation en paliers… une conversation par acheteur » | réponses IA aux acheteurs | **EN LIGNE** (`2026-12-22-ia-reponses.md`) |
| 22 déc. | « relier les achats avec un peu d'IA, que ça me coûte le moins possible » | IA seulement sur Chrome d'ordinateur, 0 € | **TRAIN APP 6** (`2026-12-22-achats-ia.md`) |
| 22 déc. | « le robot devient l'IA du site, il vient donner des conseils » | robot conseiller (dictée vocale annulée : « pas forcément incroyable ») | **TRAIN APP 6** (`2026-12-22-robot-ia.md`) |
| 22 déc. 18 h | « je veux que l'IA donne un prix cohérent… toute la publication peut être 100 % autonome » | prix proposé (SES ventes, sinon achat × SA marge, sinon estimation « à vérifier ») ; « Publier tout seul » éteint, dès 20 € | **TRAIN APP 6** |
| 23 déc. 04 h 53 | « regarde le fournisseur d'IA de Bleam » | étude faite dans la session (aucun code) | fait |
| 23 déc. 11 h 06–11 h 17 | accord pour la migration 067 ; facturation Google en payant, recharge automatique posée | 067 (IA en ligne) **accord donné** ; vérifier si elle est appliquée (`list_migrations`) ; IA en ligne attend `IA_EN_LIGNE_PALIER=payant` + « Tester l'IA » = PRÊT dans l'Administration | **geste de Julien** |
| 23 déc. 13 h 20 / 19 h 59 | « est-ce que je peux tester l'extension avec l'IA ? » ; « j'ai envie de tester l'extension avec l'IA » | — | attend la mise en ligne du train ext 17 + l'IA en ligne prête |
| 23 déc. 21 h 03 | « VRM va bien écouter l'IA… pas trop coûteux… pour les réponses, que l'IA analyse bien et réponde bien » | banc qualité de l'IA (`2026-12-22-ia-qualite.md`, `ia-banc-prod.md`), économies de jetons | **TRAIN APP 6** ; « économies IA » : **EN COURS** (train ext 18) |
| 23 déc. 21 h 04 | « pour le prix minimum, ce n'est pas à l'IA de refuser, c'est à VRM ; l'IA regarde selon l'écart » | la RÈGLE décide (accepter / refuser / palier), l'IA rédige seulement | règle déjà ainsi (`src/reponseAcheteur.js`) ; à garder |
| 23 déc. 21 h 05 | « un prix d'achat + 10 %, non, tu enlèves totalement cette règle » | **plus jamais** de plancher « achat + 10 % » | **EN COURS** : branche `claude/sans-achat-10-23dec` (prix de référence serveur, extension 5.797) ; retirer aussi le plancher interne de `prixDepart` |
| 23 déc. 21 h 06 | « s'il n'y a pas de prix minimum, elle n'accepte pas et ne refuse pas, c'est pas possible » ; « un seuil par défaut, ou "attention, tu n'as pas rempli ton prix minimum" » ; « je ne veux pas mettre de prix minimum, je fais une règle générale » | sans prix mini : SA règle générale, sinon l'avertissement ; jamais le silence | **EN COURS** (sans-achat-10 : « la file des favoris a SA règle générale ») |
| 23 déc. 21 h 05 | « une question qui pourrait économiser des jetons » | — | économies IA, **EN COURS** |
| 23 déc. 21 h 39 | « à 19,99 c'est l'IA qui doit tout faire : le titre à partir de la photo, la description, toutes les catégories, le prix, tout » | publication eBay et Vinted par l'IA à 19,99 € | **TRAIN APP 7** (eBay) ; Vinted : **TRAIN APP 6** + article-pilote |
| 23 déc. 13 h 33 | « eBay accepte l'IA ? elle marche parfaitement pour eBay ? » | IA eBay = 19,99 € | **TRAIN APP 7** |

---

## 3. Extension

| date | sa phrase | décision | état |
|---|---|---|---|
| 21 déc. | « un onglet Achats dédié, avec déjà tous les achats des comptes » | onglet Achats du panneau | **EN LIGNE** (5.744+) |
| 21 déc. | « on capte absolument tout de Kops, les points relais » | Kops lu en entier, aucune action chez Kops | **EN LIGNE** |
| 21 déc. | « mets en place V-Tools et Souk… l'extension doit reconnaître que c'est sur V-Tools, sur Souk » | lus comme Kops, à 19,99 € et plus | **EN LIGNE** |
| 23 déc. 14 h 25 | « Kops, V-Tools, Souk… tous les bots ; l'extension doit reconnaître absolument tout et scraper intelligemment » ; 14 h 35 « tous les bots doivent être tracés et détectés » | tous les bots, tous les comptes, bots inconnus repérés | **TRAIN EXT 17** (5.785, `2026-12-23-ext-bots.md`) |
| 23 déc. 08 h 23–08 h 26 | « tu dois être sûr que tout fonctionne, elle doit s'adapter si elle rencontre des problèmes » ; « envisage tous les cas de figure » | pannes de l'extension, aucune action en double | **EN LIGNE** (5.773–5.780) |
| 23 déc. 08 h 43 | « lance les 8 idées » | extension solide, conseils, gestes, pilotage à distance | **EN LIGNE** (5.774–5.778) ; pilotage côté serveur (migration 070) **TRAIN APP 7** |
| 23 déc. 09 h 05 | « l'abonnement à 10 €, il n'y a que l'extension… regarde les concurrents… tout doit être irréprochable » | extension pratique (« Prête ✓ », deux copies, zip Web Store) | **EN LIGNE** (5.775) |
| 23 déc. 11 h 20 | « tout est bien sauf 8, et je veux que la publication soit parfaite » | publication relue champ par champ ; idées 1–4 « mesurer et protéger » ; **idée 8 refusée** | **EN LIGNE** (5.780) + **TRAIN EXT 17** (5.779) |
| 23 déc. 11 h 18 | « dans l'extension, un bouton pour l'abonnement à 20 € qui répond à tous les messages ? » | réponses IA = offre avec IA | partiellement (porte « IA hors offre » dans **TRAIN APP 7**) |
| 23 déc. 13 h 06 / 21 h 43 | « vas-y fais tout » (idées 4 lots : accueil, réponses, lots, vacances, qualité des annonces) | 5.782–5.783 | **TRAIN EXT 17** |
| 23 déc. 14 h 46 | « l'extension est capable de mettre en brouillon toute seule ? de lire les brouillons… "en vérification" n'est pas "masqué" » | état « En vérification par Vinted », brouillons lus, passer brouillon ⇄ annonce | **TRAIN EXT 17** (5.786, `2026-12-23-en-verification.md`) |
| 23 déc. 14 h 52–14 h 56 | « les photos modifiées, la description légèrement, à chaque duplication » puis « non… on fait ce que je t'ai demandé » ; « tu peux faire une duplication en brouillon » ; « non, on ne met pas ça en place » | **duplication avec photos/description modifiées : NON** (il l'a retirée lui-même) ; reste permis : la duplication en brouillon | rien de plus à coder ; ⚠️ cohérent avec le refus §3 de CLAUDE.md (photos « anti-doublon ») |
| 23 déc. 16 h 04 | « je ne sais pas pourquoi l'extension parle d'eBay : l'extension ne va pas dans eBay, c'est l'application » | l'accès eBay de l'extension devient facultatif, eBay se présente comme une affaire de l'app | **EN LIGNE**/**TRAIN EXT 17** (5.783 `ebayoptionnel`) |
| 23 déc. 16 h 41 | « quand ton compte est bloqué, propose de republier toutes les annonces qui étaient en ligne sur un autre compte » | republier ailleurs après un blocage | **PAS COMMENCÉ** (s'appuie sur le Cloud d'annonces, EN LIGNE) |
| 23 déc. 17 h 20 | « une extension qui marche limite indépendamment de l'application… que depuis l'extension on puisse tout commander » | panneau autonome, « À distance » à 9,99 € | **BRANCHE ext-autonome** (5.792) + `claude/a-distance-serveur-23dec` dans **TRAIN APP 7** |
| 23 déc. 21 h 13 | « si on la connecte à Vestiaire ou Leboncoin, le robot met "J'arrive bientôt", qu'on puisse quand même se connecter » | accès Leboncoin/Vestiaire facultatifs + « J'arrive bientôt » | **BRANCHE ext-lbcvc-optionnel** (5.793) |
| 23 déc. 21 h 17 | « améliore le design de l'extension, de beaux boutons, en accord avec VRM » | Paramètres en cartes, teintes de l'app jamais en aplat, logo Leboncoin = « lbc » monochrome | **EN COURS** : `claude/ext-design-23dec` (5.798, bancs en cours) |
| 23 déc. 14 h 28 | « ça me demande encore » (compte pro) et « Orion ne veut pas installer l'extension » | une question répondue ne revient jamais ; paquet Orion à réessayer | **TRAIN APP 7** (`2026-12-23-questions-une-fois-orion.md`) ; Orion : **geste de Julien** (message exact d'Orion à envoyer) |
| 23 déc. 15 h 03 | « je vais mettre sur le Chrome Web Store… prépare le tuto quand même » | fiche et pas à pas Web Store | `docs/web-store/LISEZMOI.md` (EN LIGNE) ; zip Web Store refait par le train ext 17 ; compte développeur = **geste de Julien** |
| 23 déc. 16 h 04 | « ce soir l'extension doit être publiable sur le Chrome Web Store » | — | dépend du train ext 17 vert + compte développeur |

---

## 4. eBay

eBay s'ouvre aux clients **le 24 déc.** (23 déc. 22 h 59 : « il faut qu'eBay arrive demain, c'est impératif »). Avant cela
eBay était « Bientôt » pour les clients (décision du 22 déc. : lancement Vinted seul), Julien gardait les quatre sites.

| date | sa phrase | décision | état |
|---|---|---|---|
| 22 déc. | « plus jamais besoin d'aller sur eBay » ; « des statistiques de ouf sur eBay… pareil, mais en mieux » ; prix eBay « c'est un choix du vendeur » | eBay fini, plus, poli, stats, grille ; prix eBay par compte (même prix / même net / + X % / à chaque fois) | **EN LIGNE** (train eBay #2405) |
| 22 déc. | « sur eBay, on va avoir les prélèvements à la source à partir de janvier » | précompte URSSAF des comptes pro | **EN LIGNE** |
| 23 déc. 13 h 33 | « une personne qui fait du dropshipping sur eBay va pouvoir l'utiliser convenablement ? » ; un Allemand, un Américain, sa fiscalité ? | international eBay (compte £/$ dans SA devise) | **TRAIN APP 7** (`2026-12-23-international-ebay.md`) |
| 23 déc. 13 h 58 | « les vendeurs eBay sont parfaitement au point ? la meilleure architecture pour Vinted et eBay… distinguer les deux, peut-être changer de couleur » | audit honnête (« non, pas parfaitement au point ») + trois architectures | **TRAIN APP 7** (`2026-12-23-vinted-ebay-archi.md`) ; la navigation « comme Boursorama » l'emporte (§9) |
| 23 déc. 14 h 19 | « regarde ce design de merde d'eBay… améliore les designs de partout » | passage design | **TRAIN APP 7** (`2026-12-23-design-partout.md`) ; restes listés là (§6) |
| 23 déc. 14 h 20–14 h 21 | « publier en même temps sur eBay et Vinted… si ce n'est pas bon sur Vinted, je publie quand même sur eBay… attendre pour Vinted si l'extension n'est pas connectée » ; « voir le déroulé pour les deux, le côté Vinted, le côté eBay » | « Publier sur 2 sites », formulaire à deux colonnes | **TRAIN APP 7** (`2026-12-23-publier-deux-sites.md`) |
| 23 déc. 15 h 27 | « voir l'annonce qui part d'eBay aller vers Vinted, vraiment visuellement » | animation du passage d'un site à l'autre | **TRAIN APP 7** (archi) — à vérifier sur capture |
| 23 déc. 21 h 25 | « que les vendeurs eBay puissent tout faire depuis VRM, de la création du compte à tout… regarde des vidéos de vendeurs eBay » | parcours vendeur eBay complet (démarrage en 3 étapes, import de TOUTES les annonces) | **TRAIN APP 7** (`2026-12-23-ebay-bases.md`) |
| 23 déc. 21 h 25 | « est-ce qu'il y a le numéro d'étiquetage sur eBay ? » ; annonce venue de Vinted avec filigrane ⇒ VRM reconnaît et donne le même N° ; annonce eBay publiée sans Vinted ⇒ un N° tout seul ; relier ensuite, « celle qui prend le numéro de l'autre, c'est celle où il y a un achat relié » | N° d'étiquetage eBay, filigrane reconnu (19,99 €) | **TRAIN APP 7** (`2026-12-23-ebay-complet.md`) ; ⚠️ choix de l'agent à confirmer : vendeur qui a AUSSI Vinted ⇒ seules les annonces eBay mises en ligne depuis le 24 déc. reçoivent un N° neuf seules |
| 23 déc. 21 h 25 | « tu peux voir la répartition par pays… mais ce n'est pas forcément intéressant » | ventes par pays = un constat, pas un conseil | **TRAIN APP 7** |
| 23 déc. 21 h 27–21 h 28 | publication programmée eBay : « VRM met en brouillon ? ou il le crée le jour J ? » ; « autant que ce soit VRM qui le fasse si eBay facture la programmation » | VRM publie lui-même à l'heure (pas la programmation payante d'eBay) : horloge serveur des « Prévues » | **EN COURS** : `claude/finitions-ebay-23dec` (migration **075** pg_cron écrite, **NON appliquée**, à relire) |
| 23 déc. 21 h 29–21 h 37 | « fais tout, bombarde eBay » ; « tout ce qu'il y a sur Vinted, mais pour eBay, comme les bordereaux à la suite » ; « 20–30, même 50 propositions ; je te dirai celles que je ne veux pas » | eBay huit chantiers, parité, innov | **TRAIN APP 7** (`ebay-huit`, `ebay-parite`, `ebay-innov`) |
| 23 déc. 21 h 34 | « tout sauf ce qui est en rapport avec les paires de chaussures » | eBay pour des ARTICLES de toute sorte ; idée 11 d'ebay-innov **retirée** | fait |
| 23 déc. 21 h 36 | « comme les messages, comme absolument tout » ; « le passage d'eBay vers Vinted, c'est quoi ? » | messages eBay, eBay → Vinted | **TRAIN APP 7** |
| 23 déc. 21 h 40 | « les ventes d'un colis, le numéro 19, tu ne le fais pas » | proposition n° 19 (ventes d'un colis) **refusée** | à ne pas faire |
| 23 déc. 21 h 41 | « encore 20 améliorations parfaites qui rendraient eBay utilisable, parce que là ce n'était pas utilisable » ; « tu fais tout » | eBay gestion (sommes de l'argent eBay fermées à 9,99 € côté serveur) | **TRAIN APP 7** (`claude/ebay-gestion-23dec`) |
| 23 déc. 22 h 05 | « qu'un gars qui publie une annonce sur VRM puisse voir toutes les photos… comme sur les plateformes » | galerie photos de l'annonce | **TRAIN APP 7** (offres-v3) ; ⚠️ Échap et points d'index à 22 px **à corriger** |
| 23 déc. 22 h 59 | « liste tout ce qui me manque… compare avec l'application eBay, tout ce qu'il y a et tout ce qui manque dans VRM, et tu fais tout ; ajoute des automatisations, plein de choses » | tableau d'écarts avec l'app eBay / Seller Hub, automatisations éteintes par défaut, feuille d'essai réel | **EN COURS** : chantier `ebay-lancement` (aucune branche poussée à 23 h) |
| 23 déc. 23 h 01 | « si tu peux, mets tout en ligne ; au pire je te redirai demain ce que je vais modifier » | ordre de mise en ligne : #2417 → #2415 → #2418 → train ext 18 | **EN COURS** |

Retirés le 23 déc. (décision de Julien, ne JAMAIS refaire) : la « meilleure heure » de publication (eBay et Vinted) et
l'écran « délai de vente par site » ; toute suggestion « où / quand ça se vend le mieux ».

---

## 5. Vinted

| date | sa phrase | décision | état |
|---|---|---|---|
| 21 déc. | « une vente où on a accepté l'offre… au moins 12 heures » ; « une règle que la personne peut mettre dans VRM, beaucoup plus personnalisable » ; « générer le bordereau automatiquement dès qu'il y a une vente » | automatismes réglables (relance offre acceptée non payée, 12 h minimum) | **EN LIGNE** (`2026-12-21-automatismes-perso.md`) |
| 21 déc. | « relier une vente à un achat Kops » | relier vente ↔ achat Kops, sur SON toucher | **EN LIGNE** |
| 21 déc. | colis à retirer : « si tu ne les as plus, tu les dégages » ; « seulement les trucs où il y a des numéros » ; « un anneau comme Kops » ; connecter l'e-mail est « primordial » | « À retirer » = un n° de suivi ; rond de délai | **EN LIGNE** |
| 21 déc. | « je vise le code-barres d'un colis, VRM me montre l'article » | scanner de colis | **EN LIGNE** |
| 22 déc. | « on attend que l'extension soit connectée, ou on publie à la main » ; « à intervalle de 1 à 2 minutes » ; « un petit calendrier, un jour et une plage horaire » | publication programmée (compte choisi, « À la suite » par défaut) | **EN LIGNE** (`2026-12-22-publication-programmee.md`) |
| 22 déc. | Cloud d'annonces et « Remettre en vente quand vendu » | Cloud = le coffre de l'extension | **EN LIGNE** (`2026-12-22-cloud-annonces.md`) |
| 22 déc. | « regarde ce que les concurrents proposent de plus que nous » | neuf manques construits ; suppression en série décidée par écrit | **EN LIGNE** (`2026-12-22-concurrents-vinted.md`) |
| 22 déc. | « que l'extension capte bien tout, que le robot envoie bien des messages quand il faut, que tout soit intelligent » | extension vérifiée | **EN LIGNE** (`2026-12-22-extension-verifiee.md`) |
| 22 déc. | « description, titre, absolument tout doit correspondre parfaitement à une annonce Vinted » ; « préparer sur le téléphone, elle se publie dès que l'extension est connectée » | annonce Vinted complète | **TRAIN APP 6** (`2026-12-22-annonce-complete.md`) |
| 23 déc. | « Oui, pays en euros » ; « 30 par défaut » (republications par jour) | Vinted des pays en euros ; 30 republications/jour/compte par défaut | **EN LIGNE** (5.776) |
| 23 déc. 13 h 26 | « répondre sur l'iPhone directement aux conversations, avec toutes les fonctions : accepter l'offre, faire une offre… tout » | Messages complets (envoyer une photo, accepter, refuser, faire une offre) | **TRAIN APP 7** (`2026-12-23-messages-complet.md`) ; « + photo » attend la capacité `photomessage` de l'extension |
| 23 déc. 14 h 15–14 h 17 | « les suggestions ne sont pas ouf » ; « des filtres par plateforme et par compte » ; « les messages n'apparaissent que dans Ma journée… un onglet qui reste tout le temps » | Messages partout, filtres plateforme/compte, écran plus clair | **TRAIN APP 7** (`messages-complet`, `messages-design`) |
| 23 déc. 15 h 27 | « tu retires le truc message s'il y a déjà l'onglet en bas » | pas de double entrée Messages | **BRANCHE navigation-sites** |

---

## 6. Leboncoin et Vestiaire

| date | sa phrase | décision | état |
|---|---|---|---|
| 22 déc. | lancement Vinted seul ; Leboncoin, Vestiaire, eBay « pas encore au niveau » | fermés aux clients, Julien garde les quatre | **EN LIGNE** |
| 23 déc. 14 h 14 | « il vaut mieux les garder fermés ; on laisse le bouton, mais on met "Arrive bientôt" » | bouton gardé, « Arrive bientôt », jamais payable | **TRAIN APP 7** (`audit-sites-bientot`) |
| 23 déc. 14 h 17 | « Leboncoin, on ne s'en occupe pas tout de suite. Vinted et eBay » | priorité Vinted et eBay | décision |
| 23 déc. 19 h 40 | « tu ne peux pas mettre le logo de Leboncoin » | jamais le vrai logo Leboncoin : le mot « lbc » monochrome de l'app | **BRANCHE ext-design** (5.798) ; ⚠️ remplace, pour Leboncoin, l'exception « vrais logos des plateformes » du 22 déc. |
| 23 déc. 21 h 13 | « J'arrive bientôt » dans l'extension | voir §3 | **BRANCHE ext-lbcvc-optionnel** |
| 21 déc. | photos retouchées dans VRM pour republier sur Leboncoin | plan photo de Republier valable sur Leboncoin | **EN LIGNE** |

---

## 7. Automatisations

| date | sa phrase | décision | état |
|---|---|---|---|
| 21–22 déc. | prix minimum à côté du prix, règle générale + exceptions, contre-offre par paliers, réponses par l'IA du navigateur | offres automatiques par annonce, sur le moteur existant | **EN LIGNE** pour l'essentiel (moteur `autoAccepterOffres`, réponses IA) |
| 22 déc. | « des statistiques sur le taux de republication, les messages aux favoris… » | « Mes automatismes » dans Mes chiffres | **TRAIN APP 6** (`2026-12-22-stats-automatismes.md`) |
| 23 déc. 21 h 08 | « quand VRM répond à une offre, la personne doit être notifiée » | notification « Ce que VRM a fait seul » (offre acceptée, refusée, contre-offre, réponse ; séries de republication ; baisse par règle ; moteur eBay) | **BRANCHE ext-bravo-bilan** (5.791) |
| 23 déc. 21 h 18 | « l'automatisation des choses simples doit être compréhensible… que visuellement on comprenne tout, qu'on fasse toutes les automatisations comme on veut » | écran Automatisations en cartes | **EN COURS** : `claude/parametres-coherence-23dec` (app) et `claude/ext-design-23dec` (panneau) |
| 23 déc. 22 h 59 | « ajoute des automatisations, plein de choses » (eBay) | automatisations eBay, éteintes par défaut | **EN COURS** (ebay-lancement) |
| 23 déc. | mode vacances | « Tout en pause » ; bordereau permis en mode vacances | « Tout en pause » **EN LIGNE** ; pause-vacances et bordereau : **TRAIN EXT 17** / train ext 18 |

Rappel des règles permanentes : toute automatisation nouvelle est **éteinte par défaut** ; les garde-fous de CLAUDE.md §3
(plafonds, captcha, une requête à la fois, compte de l'onglet) ne bougent pas.

---

## 8. Notifications

| date | sa phrase | décision | état |
|---|---|---|---|
| 22 déc. | « jamais d'e-mail d'alerte » (« la même 4–5 fois, c'est débile ») | erreurs dans l'Administration seulement | **EN LIGNE** |
| 22 déc. | notifications utiles seulement (vente, colis à retirer, offre), choisies, jamais en double | idée acceptée « lance tout » | **BRANCHE finitions-22dec** (orpheline, voir fichier de nuit) |
| 23 déc. 21 h 08 | notifié quand VRM agit seul | voir §7 | **BRANCHE ext-bravo-bilan** |
| 23 déc. | eBay : notification avant la date d'envoi (24 h, 4 h) | | **TRAIN APP 7** (`ebay-huit`) |
| 23 déc. | eBay : notification « mise en ligne » / « pas publiée » des Prévues | | **EN COURS** (finitions-ebay) |
| 23 déc. 14 h 57–14 h 58 | « des messages répétitifs de merde, c'est pas normal » ; « avec le compte pro, c'est une fois, pas tout le temps… pourquoi tous les 30 jours ? » ; « tout doit être personnalisable » | une question s'affiche une fois par sujet, quel que soit le choix ; aucun retour à 30 jours | **TRAIN APP 7** |
| 23 déc. 15 h 00 | « tous les mails envoyés dans la langue de l'utilisateur » ; « un Espagnol, un Allemand doit recevoir ce message s'il a un compte pro » | e-mails dans la langue du client | **TRAIN APP 7** (lancement, affiliation) — à vérifier partout |
| 23 déc. 20 h 53 | « je l'éteins sur le téléphone, je rallume sur l'ordinateur une heure après : toutes les nouvelles choses (codes de retrait, messages, annonces, ventes, achats) en surbrillance » | « Nouveau » partout, d'un appareil à l'autre | « Nouveau » **EN LIGNE** (21 déc.) ; d'un appareil à l'autre : **BRANCHE nouveau-partout** |

---

## 9. Design et navigation

| date | sa phrase | décision | état |
|---|---|---|---|
| 21 déc. | plus aucune pastille blanche ni capsule ; un bouton plein par écran, rayon 12 ; vert = hausse, rouge = doublon de N° | règles de design | **EN LIGNE** |
| 21 déc. | « fais une belle animation, le robot tourne autour de l'écran et explose en confettis » | fête du robot à chaque vente prouvée | **EN LIGNE** |
| 22 déc. | « un seul jeu d'onglets avec un choix de plateforme… très visuel » ; « on ne sait pas ce qui est posté uniquement sur eBay » | choix de plateforme visuel | **BRANCHE plateformes-visuel-22dec** (orpheline) ; **REMPLACÉ** par les espaces de site du 23 déc. |
| 23 déc. 15 h 24–15 h 28 | « comme sur Boursorama, avec les onglets : Ma journée, Vinted, eBay, Stock, Argent… dans Vinted et eBay, annonces, achats, ventes » ; « personnaliser comme on veut la barre » ; « mettre l'agent IA que sur les messages eBay et pas sur Vinted » | espaces de site, barre personnalisable (téléphone et ordinateur séparés), réglages par site | **BRANCHE navigation-sites** (étapes 1–4 faites ; deux catalogues de barre à réconcilier) ; remplace la ligne §3 « Onglets de site » du 19 déc. |
| 23 déc. 21 h 15 | « un onglet Admin… la possibilité de le mettre dans la barre pour moi » | « Admin » ajoutable à SA barre, propriétaire seul (serveur) | **BRANCHE navigation-sites** + `parametres-coherence` (Administration en sections) |
| 23 déc. 13 h 24 | « une animation avec le robot qui remplit tout, en continuité… qu'on voie toutes les photos… interrompre puis reprendre » ; « sois tolérant sur les états » | « Créer une annonce » animé ; état « Très bon état » par défaut, jamais de défaut inventé | **TRAIN APP 7** (`2026-12-23-nouvel-article-anime.md`) + `claude/article-pilote-23dec` |
| 23 déc. 14 h 11–14 h 14 | « plutôt "créer une annonce", avec des photos de la galerie, à prendre, ou déjà prises dans VRM » ; « Studio n'apparaît que quand je fais Annuler » | renommé « Créer une annonce », trois sources de photos, Studio d'abord | **TRAIN APP 7** |
| 23 déc. 15 h 30 | « revois la refonte des annonces sur iPhone… sur ordinateur c'est parfait » | annonces iPhone refaites | **TRAIN APP 7** (offres-v3 / design) — à montrer |
| 23 déc. 18 h 09–19 h 17 | « tu ne respectes pas le style actuel de VRM, c'est trop brouillon » ; « ça manque de couleurs » ; « nul les couleurs et le wallet » ; « je n'aime rien de ce que tu as montré » | maquettes refusées ; touches de couleur sauge / glacier / sable, jamais en aplat ; **pas de Wallet** | **TRAIN APP 7** (`touches-couleur.css`) |
| 23 déc. 19 h 19–19 h 21 | « regarde des études sur les couleurs… les meilleures combinaisons » ; « le même design que sur ordi : en longueur, fin, informations clés, sélectionner pour agir » ; « Ma journée, c'est le meilleur, inspire-t'en » | téléphone en listes fines + sélection | **TRAIN APP 7** (offres-v3) |
| 23 déc. 19 h 56 | « le 37 jours, je n'aime pas » ; « enlève le 47 favoris, mets-le en filtre » ; « plein de petits blocs séparés, un trait entre chaque » ; « le glisser vers la droite, non, mieux de sélectionner » | lignes d'annonces séparées, favoris en filtre, sélection plutôt que glisser | **TRAIN APP 7** (offres-v3) |
| 23 déc. 19 h 58 | « voir les favoris de l'article dans ses statistiques, mais pas pour leur envoyer des messages » | favoris d'un article = statistique | **TRAIN APP 7** |
| 23 déc. 19 h 59 | « le temps d'une animation depuis le bouton : sortir plus vite, fermer pareil » | mouvement 200–300 ms, sortie à 70 % | **TRAIN APP 7** (`mouvement-v5.css`) |
| 23 déc. 20 h 12 | « c'est parfait, applique ; améliore ce que tu peux, mais ne me montre pas et applique » | | **TRAIN APP 7** |
| 23 déc. 21 h 25 | « vérifie sur Samsung surtout » | bancs à 360 × 780 | ajoutés aux bancs eBay et galerie ; à généraliser |
| 23 déc. 21 h 14–21 h 16 | « trouve des bugs… cohérence entre les boutons des paramètres » ; « les paramètres ne sont pas très clairs » ; « tout cohérent » | Paramètres cohérents (catégorie « Prix et offres », même action = même mot dans 5 langues) | **EN COURS** : `claude/parametres-coherence-23dec` ; chasse aux bugs **TRAIN APP 7** |
| 23 déc. 21 h 19 | « tu vas me mettre tes meilleurs agents d'audit » | auditeur qualité (priorité parcours eBay) | **EN COURS** |
| 23 déc. 15 h 38 | « des choses commencées pas finies, pas dans l'application… pour alléger… ce qui ne sert à rien, dégagé » | compta allégée, nettoyage | **TRAIN APP 6** (`compta-allegee`) ; nettoyage général **PAS COMMENCÉ** au-delà |

---

## 10. Administration et Paramètres

| date | sa phrase | décision | état |
|---|---|---|---|
| 22 déc. | il ne voyait pas l'Administration | corrigé (« pas su » réessaie) | **EN LIGNE** (`2026-12-22-admin-visible.md`) |
| 22 déc. | « toutes les statistiques possibles et imaginables », coûts, simulateur d'abonnés | statistiques de l'Administration | **EN LIGNE** (`2026-12-22-admin-stats.md`) ; mesure d'usage attend la migration 062 |
| 23 déc. 21 h 15 | onglet Admin | voir §9 | **BRANCHE navigation-sites** |
| 23 déc. 15 h 43 | « Voir comme » | voir §1 | **TRAIN APP 7** |
| 23 déc. | pilotage de l'extension chez les clients (couper une fonction, version d'abord pour lui, revenir à la version d'avant) | Administration → « Extension chez les clients » | **TRAIN APP 7** ; migration **070** : accord donné, à appliquer quand ce lot est en ligne |

---

## 11. Argent, statistiques, compta

| date | sa phrase | décision | état |
|---|---|---|---|
| 22 déc. | « VRM doit être PARFAIT pour la France, le Royaume-Uni, l'Allemagne, l'Espagne, l'Italie » | étude fiscalité par pays (rien ne change dans les calculs) | **EN LIGNE** |
| 22 déc. | photo du ticket de caisse ⇒ prix d'achat proposés | | **TRAIN APP 6** |
| 22 déc. | bilan du mois partageable | | **EN LIGNE** |
| 23 déc. 21 h 25 | « améliore l'onglet Argent… parfaitement perceptible, très visuel » ; « à −20 € la différence n'est pas flagrante sur le CRM : paniers moyens, stocks, rotation de stock… bien encadré » | analyses poussées dès 19,99 € ; aucune suggestion « où / quand ça se vend le mieux » | **TRAIN APP 7** (`claude/argent-analyses-23dec`) |
| 23 déc. 15 h 00 | « toutes les langues que tu peux » | 5 langues complètes en clés ; 8 908 textes encore en dur ⇒ choix de langue toujours fermé | **TRAIN APP 7** (bascule prête, PAS ouverte) |

---

## 12. Photos

| date | sa phrase | décision | état |
|---|---|---|---|
| 21 déc. | « en gros, je vais pouvoir faire ça sur VRM » (fond propre) | détourage local, éteint par défaut | **EN LIGNE** |
| 23 déc. 13 h 22 | « mes photos de l'iPhone dans VRM, et VRM s'occupe de tout : filigrane, titre, description, hashtags, catégorie » | parcours complet de publication | **TRAIN APP 6/7** + article-pilote |
| 23 déc. 13 h 25 | « plein de photos en vrac… l'IA les divise par article… et ça publie tout » | « Photos en vrac » : VRM propose les articles, il valide | **BRANCHE photos-en-vrac** (fini, 708538e3fe, à fusionner ; vérifier l'heure EXIF sur un vrai iPhone) |
| 23 déc. 20 h 57 | « du détourage si tu as envie, en option, jusqu'à la publication avec la gestion du prix » | annonce IA de A à Z, détourage au choix | **TRAIN APP 7** + article-pilote |
| 23 déc. 20 h 59–21 h 00 | « à terme sans accord, full auto, sauf pour le prix : "Est-ce que tu es d'accord avec ces prix ?" » ; « intervenir à tout moment, l'IA continue comme si de rien n'était » ; « au bout de 10–15 publications, proposer d'enlever la question du prix » | question du prix (« Oui, X € »), reprise après une modification, question retirée après 10–15 oui | **BRANCHE article-pilote** (ca28b4ea74) |
| 23 déc. 22 h 05 | voir toutes les photos d'une annonce | voir §4 (galerie) | **TRAIN APP 7**, retouches à faire |

---

## 13. Numéros (étiquetage)

| date | sa phrase | décision | état |
|---|---|---|---|
| 22 déc. | « on met l'étiquetage de la personne : SON numéro (titre, description ou dernière photo), pour toutes les offres payantes » ; « l'extension à 10 € n'aura pas le filigrane » | SON numéro à 9,99 € ; N° VRM et filigrane à 19,99 € | **BRANCHE etiquetage-app-23dec** (orpheline) + **BRANCHE essentiel-leger** (« Où est mon numéro ») |
| 22 déc. | « l'appli reconnaît les filigranes, mais une annonce postée sur Vinted n'a pas été reconnue » | filigrane lu après un N° neuf | **TRAIN APP 6** |
| 23 déc. 21 h 25 | N° d'étiquetage sur eBay | voir §4 | **TRAIN APP 7** |

Rappel : aucune invitation à écrire un N° (11 déc.) ; un N° n'est jamais réattribué.

---

## 14. Sécurité

| date | sa phrase | décision | état |
|---|---|---|---|
| 22 déc. | vidéo « les trois failles des SaaS faits par IA » | base fermée, routes fermées, limites de débit | **EN LIGNE** ; migration **066** « droits restants » = **geste de Julien** |
| 22 déc. | audit légal, RGPD (exporter / supprimer en un geste) | | **TRAIN APP 6** (`2026-12-22-audit-legal.md`) |
| 23 déc. 18 h 04 | « c'est normal qu'il y ait un doublon sur les e-mails, j'ai une adresse de transfert ; ne t'en occupe pas » | le doublon d'e-mails n'est PAS une panne | rien à faire |

---

## 15. Vidéos et réseaux

| date | sa phrase | décision | état |
|---|---|---|---|
| 23 déc. 13 h 33 | « 25 vidéos par jour, 5 dans chaque langue, sur chaque plateforme, presque en automatique » ; « chaque fois un compte TikTok différent » | stratégie vidéos | **BRANCHE strategie-videos-23dec** (étude) |
| 23 déc. 13 h 45–13 h 55 | des vidéos « comme ce modèle », VRM sur téléphone et ordinateur, « la voix doit être parfaite », « on doit vraiment voir l'écran de VRM avec des actions » | | — |
| 23 déc. 15 h 01 | « fais les vidéos une fois que tout est fini, d'une traite » (sauf les 3 demandées) ; 15 h 32 « fais juste une seule » | | une vidéo faite |
| 23 déc. 15 h 39–15 h 40 | « la vidéo n'est pas du tout top… pas de hook… tu n'as pas respecté le modèle » ; « ne fais pas d'autres vidéos » | **aucune vidéo de plus** ; la prochaine fois, respecter le modèle à la lettre (`2026-12-23-videos.md`) | **ARRÊTÉ** par Julien |
| 23 déc. 14 h 02–14 h 06 | une deuxième clé (voix) : « oublie la clé que je t'ai donnée » ; « un endroit pour copier la clé » | jamais de clé dans le chat : réglage d'environnement ou formulaire sécurisé | à reprendre seulement s'il relance les vidéos |

---

## 16. Parcours d'un nouveau client

| date | sa phrase | décision | état |
|---|---|---|---|
| 21 déc. | « on n'est pas du tout accompagné… on ne sait pas quand l'IA intervient » | premier lancement en étapes | **EN LIGNE** |
| 22 déc. | « la première demi-heure d'un nouveau client refaite comme un inconnu » ; « donner un premier résultat avant l'offre » | « Ton premier résultat » avant l'offre ; guides « la première fois » | **TRAIN APP 6** |
| 23 déc. 16 h 56 | « le site en premier, avec toutes les explications, les animations, le lien pour s'inscrire » ; « comme Duolingo, au bout d'une heure, c'est fini » | page d'accueil qui explique | **TRAIN APP 7** (`2026-12-23-accueil-parcours.md`) |
| 23 déc. 16 h 59 | « on ne va peut-être pas faire le parcours Duolingo, vu que les 3 jours d'essai sont là » ; « un parcours dès le début, intégré aux 3 jours » ; « la personne crée le compte d'abord, pour le suivi » | **Duolingo REMPLACÉ** par un parcours intégré à l'essai ; compte créé d'abord | **TRAIN APP 7** |

---

## 17. Refus et « ne jamais refaire » (décisions de Julien, 21–23 déc.)

- Suggestions « où / quand ça se vend le mieux », « meilleure heure », « délai de vente par site » : **retirées**.
- Plancher « prix d'achat + 10 % » : **retiré partout** (« tu enlèves totalement cette règle »).
- Dire « paire » dans un texte visible : jamais (« article »).
- Duplication avec photos et description légèrement modifiées : **non** (il l'a retirée lui-même le 23 déc. 14 h 56).
- Idée 8 de la série « mesurer et protéger » de l'extension : **non** (« tout est bien sauf 8 »).
- Proposition eBay n° 19 (ventes d'un colis) : **non**. Idée 11 d'ebay-innov : retirée. Tout ce qui est propre aux chaussures : non.
- Parcours « façon Duolingo » coupé au bout d'une heure : **abandonné**.
- Classement visible des créateurs : **non**.
- Apple Wallet : pas maintenant (21 déc.), puis « nul le wallet » (23 déc.).
- Résumé du matin : non (seul celui du dimanche).
- Vrai logo Leboncoin : **non** (23 déc.).
- Nouvelles vidéos : **arrêtées** tant qu'il ne relance pas.
- Questions qui reviennent (compte pro tous les 30 jours…) : **une fois par sujet**, jamais de rappel.
- E-mails d'alerte d'erreur : jamais.
- Nom d'un concurrent dans un texte visible (Vintex, Bleam…) : jamais (Kops, V-Tools, Souk restent : outils connectés).
- Kops (ou un autre bot) présenté comme une « option » dans le tableau des offres : non ; parler de « lecture des achats
  sur les différents bots ».

## 18. Questions encore ouvertes pour Julien

1. Essai de 3 jours : sur toutes les offres ou seulement 9,99 € et 19,99 € (voir §1) ?
2. Ce que l'extension envoie à VRM sous 19,99 € (les « drapeaux », `2026-12-23-ext-autonome.md`) ; migrations 073 et 074.
3. Numéro eBay pour un vendeur qui a aussi Vinted : seulement les annonces publiées depuis le 24 déc. (choix de l'agent) ?
4. Gratuit : rouvrir l'historique pour « voir tous ses achats » (aujourd'hui `historique: false`) ?
5. Les questions du 21–22 déc. encore sans réponse : `2026-12-21-passation-generale.md` §5 et la passation géante §4.
