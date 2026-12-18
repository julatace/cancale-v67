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
8. **Sur eBay, c'est l'acheteur qui paie le bordereau** (11 octobre, mot pour
   mot : « pour ebay on est d'accord c'est l'acheteur qui paye le bordereau »).
   Son compte est en livraison gérée par eBay : l'acheteur paie le port à eBay,
   eBay fournit l'étiquette prépayée. VRM n'achète **jamais** une étiquette avec
   son argent, ne pose **jamais** « livraison gratuite », et le port n'est ni une
   recette ni une charge dans sa compta. L'achat d'étiquettes chez un agrégateur
   (chantier K14 de l'agent eBay) est **gelé** pour lui.
9. **Aucune fonction payante à l'usage ne tourne sur SA clé pour les autres**
   (11 octobre : « trouve une solution sans IA ou avec leur clé API mais pas la
   mienne »). Traduction, détourage, IA, lecture d'image : d'abord **sans IA**
   (ce que le navigateur fait seul : reconnaissance vocale, traducteur intégré à
   Chrome, modèle local dans la page) ; sinon **la clé du vendeur**, collée par
   lui, rangée côté serveur, jamais relue par le navigateur. Une fonction qui
   n'a ni l'un ni l'autre se tait et dit pourquoi — jamais un repli sur sa clé.
   ⚠️ **28 nov. (« je ne veux pas avoir à mettre de clé, ni pour moi ni pour les utilisateurs ») : AUCUNE clé IA** —
   l'IA du navigateur (`src/iaNavigateur.js`), sinon les règles ; ni clé ni IA serveur (`audit-ia-sans-cle`).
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
| **Republication** | ⚠️⚠️ **7 déc. (Julien : « tu fais tout comme Vintex, tu ajoutes juste le délai aléatoire, mais tu fais tout comme les fonctionnalités etc. »)** : PAR DÉFAUT les requêtes de la page vinted.fr, la séquence de Vintex (attributs → photos → brouillon → suppression → après SON délai, 15 min par défaut, completion → dressing relu ; « fait » VU), délais mesurés tirés au hasard ; options de Vintex (photos pour toutes, titre, prix, cloud, publier auto + délai) ; formulaire en réserve (`vrmRepubChemin`) ; remplace ce qui suit où ça le contredit (`2026-12-07-republier-vintex.md`). Refusée : une republication **à l'aveugle** (délais aléatoires sans qu'il la lance). **Permis et livré** : l'atelier « Republier » (Annonces → Actions) — C'EST LUI qui choisit les paires, l'ordre, l'espacement (fixe ou aléatoire, son choix) et qui lance. L'ordre est **coffre → brouillon → suppression → mise en ligne** (5.277, 29 oct., « comme Vintex » ; reconfirmé par Julien le 17 nov.) ; ⚠️ **ne pas inverser (supprimer avant le brouillon)**. Depuis le 29 oct. (5.277), tout part **de l'onglet vinted.fr** comme Vintex (`vintedPage`, aucun `Authorization`), sans onglet Vinted rien n'est envoyé ; pauses mesurées ; mise en ligne planifiée +1–3 min (5.279) ; `REPUB_PAR_JOUR` 50. ⚠️ `completionSecoursPhotos`, `photosNeuvesBrouillon`, `secoursTaille` sont **RETIRÉS, ne pas les remettre** (un refus s'arrête et dit le geste). ⚠️ Le réglage photo **par annonce** et « Varier » sont retirés (un réglage pour toutes, une photo affichée par annonce) : ne pas les remettre. ⚠️ lettre au hasard RETIRÉE le 1er déc., sa décision. **Ne pas re-refuser l'atelier** sur la ligne « refusé ». |
| **Accepter une offre automatiquement — Vinted** | Retiré le 5 oct., puis **RÉTABLI le 27 oct. sur sa décision** : moteur `autoAccepterOffres`, **éteint par défaut**, offre ≥ prix mini posé à côté du N° ; refus auto sous un seuil `refuse` avec SON message (vide par défaut) ; délai **aléatoire** 3–20 min (5.273). ⚠️ Il a **démenti** la théorie « l'acceptation auto a fait bloquer vanessa5723 » : **ne jamais re-régler l'espacement en fixe ni ré-interdire le moteur sur cette théorie**. Garde-fous jamais retirés : `garde`, plafond horaire, pause 429/403, une requête à la fois, chaque offre une fois (`audit-moteur-offres.cjs`). |
| **Accepter une offre — eBay** | Permis sous UNE forme : le seuil natif d'eBay (`BestOfferAutoAcceptPrice`) posé sur son clic, avec confirmation « une offre acceptée vend la paire ». C'est eBay qui accepte, VRM n'appelle aucune route d'acceptation (`audit-offres-auto.cjs` §5). ⚠️ 28 nov. (« fais pareil pour eBay ») : **automatismes eBay PERMIS, éteints par défaut** (Paramètres → eBay automatismes) : baisse par règle, offre aux observateurs, contre-offre par paliers (Action **Counter** seule, jamais Accept/Decline), remise en vente des invendus (paire prouvée chez lui, sans frais par défaut) ; plancher prix mini / achat + 10 % jamais franchi (`api/_lib/ebay-automatismes.js`). |
| **Piloter souris / clavier** | ⚠️ 20 nov. soir (Julien : « on fait absolument tout comme Bleam ») : **PERMIS** pour la republication par le formulaire de Vinted (`recreerParFormulaire`, `vrm-formulaire.js`) et la séquence des favoris (`sequenceFavoriBleam`) — clics de l'extension `isTrusted:false` ASSUMÉS (prévenu une fois du risque). **REFUSÉ** : tout maquillage (isTrusted, debugger/CDP, souris inventée), photos « anti-doublon », empreinte/IP par compte (Bleam Cloud). Écran plein `avecActionPlein` pendant tout le travail. `2026-11-20-comme-bleam.md`, `2026-11-20-bleam-suite.md`. |
| **Modifier les photos pour tromper / changer de compte** | Refusé : Vinted relie les comptes par appareil, navigateur, adresse, paiement. (Les réglages photo de Republier servent la présentation, pas à tromper.) |
| **Supprimer une annonce Vinted automatiquement** | Refusé (irréversible). Supprimer passe toujours par son clic (Republier, ou Leboncoin « Supprimer », confirmé). |
| **Baisse de prix par règle** | ⚠️ 19 nov. (« 1 oui ») : **PERMIS**, éteinte par défaut, un réglage par compte (−5/−10/−15 % après 7/14/30 j sans vente), appliquée par l'extension dans ses plafonds (45/h, réserve 5, prudence, arrêt au captcha), au journal. **Plancher** : prix mini, sinon achat + 10 % ; ni l'un ni l'autre ⇒ aucune baisse (`src/reglesAuto.js`, `regleBaisseTick`). |
| **Vendue ailleurs ⇒ retirée partout** | ⚠️ 9 déc. (« si tu es sûr que c'est exactement le même article ») : Leboncoin en PAUSE seul (réglage, allumé par défaut), eBay quantité 0 si « en rupture » vérifié sinon fin, fin définitive/remise sur SON clic ; pas sûr ⇒ rien d'auto, dit ; feuille « Retirée partout » (`2026-12-09-retirer-partout.md`). 19 nov. (« 3 oui ») : vente PROUVÉE sur un autre site ⇒ l'annonce Vinted est MASQUÉE (réversible) par l'extension, compte de l'onglet, dans les plafonds, geste rejoué seulement s'il a été appris ; vente annulée ⇒ démasquée. La SUPPRESSION reste son toucher (`masquerAilleursTick`). |
| **Prix d'achat** | ⚠️ 19 nov. (« 2 oui », remplace l'ancien §2.5) : le montant du REÇU de CET achat (par identité) se pose seul ; jamais deviné, un lot jamais divisé, une saisie jamais écrasée (`src/prixAchatRecu.js`). |
| **Gestes d'envoi** | ⚠️ 19 nov. (« 4 oui ») : « Préparer mes colis », « Je dépose », la tournée et « Emballer » sont **RETIRÉS** ; le dépôt est constaté par le suivi du transporteur ; « Imprimer N bordereaux » depuis Aujourd'hui. Ne pas les remettre. |
| **Messages aux favoris** | **Permis sur sa demande** (24 oct., refait « comme Vintex » le 29 oct., 5.280-5.281) : sur son clic, file serveur à autorisation unique, offre Vinted réelle, rythme « comme Vintex ». ⚠️ Le plafond de 10 messages/60 min de la file est **RETIRÉ (sa décision)** ; reste le plafond d'actions de l'extension. ⚠️ 19 nov. (« on garde toujours le temps aléatoire ») : rythme **au hasard 20 à 60 s** (21 nov., 5.419, sa demande ; 40 à 90 s avant) entre deux messages par défaut (jamais deux fois le même temps), « Plus prudent » 2 à 4 min, plus le temps d'écriture ; plafonds inchangés (15/h, 50/h, jour, prudence) — `api/_lib/favoris-file.js` `delaiRythme`. Leboncoin : il ne dit pas QUI a mis en favori, VRM n'écrit à personne. **Vestiaire (28 nov., « fais-le toi-même dans l'extension »)** : message + offre facultative aux « j'aime », même gardes, sur son clic (`2026-11-28-vestiaire-favoris.md`). |
| **Acheteurs (CRM eBay)** | 28 nov. : PERMIS sur eBay — fiche par IDENTIFIANT, automatismes éteints, exclusions ; segments, offres aux anciens : refusés. |
| **Plafond d'actions** | ⚠️⚠️ **50 actions/heure/compte PAR DÉFAUT (sa décision du 29 oct.), et depuis le 20 nov. (« vas-y fais ») SA CADENCE PAR COMPTE**, réglée dans Paramètres du panneau de l'extension (5.410, `vinted_cadence`) : favoris/h 15 par défaut (1–15 depuis le 22 nov., 5.437 : « 15 par heure, la limite de Vinted »), actions/h 50 par défaut (10–100), plafond du jour réglable (déf. Discrétion), pause entre messages 20–60 s par défaut (5.419), réglable de 20 s à 4 min, **toujours au hasard** ; plus vite ⇒ confirmation. `RESERVE_GESTES` = 5 reste ; une republication réserve ses 3 gestes. **Ne PAS changer les défauts sans qu'il le demande.** NON réglables : arrêt au captcha + prudence, pause 403/429, un compte à la fois, une requête à la fois, compte de l'onglet. ⚠️ **24 nov. (Julien : « faire absolument tout si l'extension est connectée ») : l'app agit par `peutAgir` (commande pour CET article, exécutée par l'extension, confirmations gardées) ; pas connectée ⇒ lecture seule ou panneau** (remplace le 20 nov. ; `audit-actions-app`). Budget de LECTURE séparé (20/h ; 40/h pour le compte d'un profil en « veille rapide » du mode ordinateur allumé, décision du 28 nov.). |
| **Double vérification par SMS** | ⛔ Refusée le 22 oct. : **payant** (75 $/mois + chaque SMS). La méthode reste l'app d'authentification (TOTP, gratuite) + un second appareil de secours. Clés d'accès (passkey) : expérimentales chez Supabase, ne pas livrer. Jamais d'invitation forcée au démarrage (retirée à sa demande, 21 oct.). |
| **Téléphone (vérification par SMS à l'inscription)** | Pas fait exprès (§2.9, payant sur sa clé). |
| **International** | ⚠️ **11 nov. : décision de Julien du 11 nov. — VRM se TRADUIT en anglais, espagnol, italien, allemand, compta comprise** (remplace le refus du 28 oct.) : les TEXTES seulement, par `tr()` (`src/i18n/`, langue = Paramètres → Langue, `vrm_langue`) ; aucune règle de calcul ne change (compta par pays : lot d'étude `fiscalite-pays`). L'argent reste en euros (une commande en GBP/USD est écartée et dite, jamais convertie). Écrans traduits et ce qui reste en français : `2026-11-11-traduction.md`, `2026-11-13-integration-traduction.md`. |
| **Détourage** | ⚠️ **18 déc. (Julien : « si ça demande encore une clé Photoroom, on enlève Photoroom ») : AUCUNE clé ni service tiers ; détourage LOCAL du Studio photo, pour TOUS les sites** (remplace « Vestiaire seul » du 17 oct.) ; tuto la 1re fois, SON choix oui/non rangé (`vrm_studio_detourage`), SON fond (couleur, image importée), original gardé ; `audit-photoroom-cle` refuse le retour · `2026-12-18-sans-cle-detourage.md`. |
| **Palette** | ⚠️⚠️ **10 déc. : à l'ordinateur, sombre = le noir du v4 du téléphone, décision de Julien** (`src/natif/v4-ordinateur.css` ; page #0B0B0D, cartes #17171A). ⚠️ **5 déc. : sombre = ardoise, vert = hausse seule**. ⚠️⚠️ **25 nov. soir (Julien : « mets en mode sombre ») : sans choix posé, VRM s'ouvre en SOMBRE** (`APPARENCE_PAR_DEFAUT`, `src/apparence.js` = `public/demarrage-theme.js`) ; un choix posé ne change jamais, « Clair » (gris moyen) au choix. ⚠️⚠️ **23 nov. (Julien : « j'aime pas le noir, je veux du gris clair », « pas d'orange ») : GRIS CLAIR ÉTAGÉ par défaut** (page #DFE1E5, cartes presque blanches, accent ardoise #3D4B5B rare), aucun aplat noir, aucun orange ; gris foncé de vrm.center = mode sombre optionnel. ⚠️⚠️ **22 nov. (Julien : « j'aime bien en noir ») : l'ACCENT EST L'ENCRE NOIRE** (#16181D, nuit #F4F4F5 ; héros d'Aujourd'hui à l'encre, vert seulement pour un écart positif, ambre = geste) — `2026-11-22-style-clarte.md`. ⚠️ 19 nov. (Julien : « drastique, nouveau, totalement différent ») : **« VRM natif »**, le SEUL design (`docs/design/NATIF.md`, `src/natif/`, jetons `--n-*`) : structure d'une app iOS/macOS (grands titres, listes groupées, 5 onglets égaux en bas, feuilles, trois volets à l'ordinateur), clair/sombre par `vinted_dark`, accent `#0068D6` rare, ambre = geste à faire. Plus de réglage « Style » ni d'« Ancien design » ; le « Verre dépoli » (15 nov.) est remplacé. Violet **REFUSÉ**, rouge = doublon de N° seulement. ⚠️⚠️ **23 nov. (Julien : « le gris de l'écran d'accueil ») : le gris-ardoise de vrm.center est l'apparence PAR DÉFAUT** (sans choix posé : nuit #1C1C20 en dégradé, cartes #2A2A2F, texte blanc, héros ardoise #3D4B5B ; « Clair » reste au choix dans Apparence ; banc `contraste-gris`). |
| **Sans abonnement** | ⛔ 8 nov. (Julien) : ni la lecture seule complète, ni la porte qui cache tout — **un extrait net (titres, 3 premières lignes de chaque liste), le reste flouté, `inert`, aucune action ni export, aucune écriture** ; rien n'est supprimé. Ne pas rendre le reste lisible (`src/abonnement/apercu.js`, banc `abonnement-propre`). |
| **Ventes masquées** | ⚠️ 29 oct. : **on ne peut plus masquer une vente** (« on ne doit plus pouvoir les masquer ») ; `vinted_sales_hidden` n'est plus lu nulle part. Les ACHATS masqués restent. |
| **Saisie « N° + Entrée »** | Retirée de Ventes, Colis, Annonces, Leboncoin, eBay (29 oct.) ; la loupe « Tout sur le N° » et la saisie du Stock restent. |
| **Bloc « offres à trancher » des emails dans Messages** | Retiré le 24 oct. sur sa demande (moyennes par modèle et liens génériques compris). Ne pas le rétablir. Les offres dans les conversations restent. |
| **Offres** | ⚠️ 10 nov. (Julien) : **Solo 16,99 € = 1 compte vendeur par plateforme** (+ comptes d'achat illimités) · **Pro 19,99 € = comptes vendeurs ILLIMITÉS** — ne pas remettre la limite des 10 (lot BO annulé, `2026-11-10-pro-illimite.md`). |
| **Messages, comptes** | 12 nov. (Julien) : comptes SÉPARÉS — compte de l'onglet d'abord, puis chaque autre compte ; du plus récent au plus ancien DANS chaque groupe. Ne pas mélanger. |
| **403 de Vinted** | 12 nov. : l'extension garde la pause sur TOUT 403. |
| **Alerte « compte modéré »** | ⚠️ 17 déc. (Julien : « Arrête la modération ça me soule ») : alerte "compte modéré" RETIRÉE (ni ligne, ni notification, ni arrêt ; `ALERTE_MODERATION=false`, `audit-sans-moderation`) ; is_hidden reste un état discret ; captcha/403/429/prudence inchangés. |
| **Discrétion** | 12 nov. VALIDÉ : temps d'écriture et messages variés, plafond par jour en plus des 50/h, rythme irrégulier, attente après l'ouverture de Vinted, jamais deux comptes à la fois sur un ordinateur ni la même action partout au même moment, compte neuf en douceur, offres selon l’heure, republication par petits groupes, baisses irrégulières, arrêt + alerte au 1er captcha, santé du compte. REFUSÉ : blocage auto la nuit, étalement des messages aux favoris sur la journée. « X € conseillé » gardé mais mesuré. Mode prudence : la relecture des ventes à chaque visite RESTE ; historique complet ⇒ seulement le nouveau. |
| **Agir depuis l'app** | ⚠️ 24 nov. : « tout faire si l’extension est connectée, sinon on voit sans agir ». Porte `peutAgir` (`src/agir/`) : extension connectée à CE compte VRM, CE compte vendeur dans un onglet (ici ou son ordinateur allumé), à jour, ni dépassée ni arrêtée ; « pas su » ⇒ lecture seule. Bouton éteint visible + raison, rien n'envoyé. 28 nov. : accepter (confirmé), contre-offre (plancher sauf SA case + confirmation), envoyer — `src/agir/Agir.jsx` ; sinon le panneau sur CETTE conversation (`audit-actions-app` §M). |
| **Organisation** | Retirée du menu le 29 oct. (inutilisée) ; l'écran reste joignable par Réglages → Stock et rangement → Organisation. |

**Refusé par Julien le 28 nov.** (rien d'implémenté) : Depop, Grailed, Wallapop, Wethenew ; hausse de prix auto sur favoris ; vente sur StockX.

**Refusé par Julien le 11 octobre (son choix) — ne pas reproposer** : « imprimer la
journée » triée par emplacement ; étiquettes de carton avec QR ; prix conseillé à la
mise en ligne ; alerte « achat jamais arrivé » ; alerte « argent bloqué » ; rappel des
messages sans réponse depuis 24 h ; rappel des évaluations à laisser ; sauvegarde
hebdomadaire envoyée chez lui ; widget iPhone enrichi ; badge « bonne affaire » ;
saisonnalité ; photo d'étiquette → fiche ; acheteurs fidèles (sauf fiche eBay, §3).

**Retenu le 11 octobre (à construire, plusieurs faits depuis — voir « État actuel »)** :
prix d'achat au numérotage · double vente app fermée · rappel URSSAF · fiche
« republier » · app plus rapide · page « tout va bien ? » · codes de retrait hors ligne
· rappel la veille au soir · fiche prête à l'arrivée d'un achat · plan des paires qui
dorment · bénéfice réel · récap comptable · réponses rapides · double vérification ·
achats à vérifier avant la date limite · retour → stock · favoris sans vente · boost
rentable ? · compte qui vend le mieux · ce qui part vite · studio photo + détourage ·
saisie vocale · traduction des messages · mode équipe — les fonctions payantes selon §2.9.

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
VRM n'achète **jamais** une étiquette, ne pose **jamais** « livraison gratuite »
(`livraisonDe`), et le prix envoyé est le prix vu (`prixLu`, `prixVu` relu chez eBay).

### Les emails
- **C'est l'adresse de RÉCEPTION qui décide** à quel vendeur appartient un email —
  jamais l'expéditeur, le sujet ou le corps. Le vendeur d'une adresse est celui de la
  LIGNE du registre (colonne `owner`), jamais un champ écrit par le navigateur.
- Base cloisonnée : une adresse ne vaut que **PROUVÉE** (lien envoyé à l'adresse,
  cliqué depuis la session du vendeur, `api/_lib/preuve-adresse.js`) ; le
  propriétaire de l'installation garde ses adresses déclarées. Non attribuable ⇒
  **quarantaine au propriétaire NEUTRE** (`00000000-…`), réclamable ensuite — jamais
  donné au hasard.
- **On ne jette aucun email** : ce qu'aucune règle ne reconnaît est conservé.
- Une écriture ratée ⇒ la route répond **503** (le service de réception rejoue) —
  jamais 200 sur un email pas rangé.
- Le classement d'un colis se lit **sur le SUJET d'abord** ; un retour se juge phrase
  par phrase (une condition « s'il n'est pas retiré… » ne constate rien).
- **Un colis caché est un colis perdu** : on n'écarte jamais un colis en silence ; un
  colis douteux va dans « à vérifier », visible avec son code, jamais « perdu ».

### Colis et retraits (le résumé — tout le reste : historique colis)
- « Prêt à imprimer » est porté par la ligne (`pret`) ; Colis se range sur ce qu'il
  PEUT faire (prêts · en attente · partis).
- « À expédier » : une règle (`aExpedier`, la même dans l'app, l'extension et
  `api/widget.js`) sur le champ machine `transaction_user_status`. ⚠️ Sur un ACHAT,
  `needs_action` veut dire « une action », PAS « à retirer » (« Commande livrée ! » et « non
  réclamée » le portent) : seul le statut « au point relais » (`isAtRelayStatus`) compte.
- **À retirer** = preuve d'arrivée ET aucune fin prouvée par AUCUNE identité du colis (son n°,
  le n° de SA commande, son code de retrait) ; une moitié Vinted sans identité au point d'un
  colis du transporteur est « peut-être en double », jamais comptée (`src/retraitPreuves.js`,
  `regrouperArrivees`). Un point = une carte.
- Date limite : celle de l'email du bordereau (heure de Paris) ; vente + 7 j n'est
  qu'une **estimation** (un plancher), jamais « en retard ». Règle :
  `api/_lib/limite-envoi.js`.
- Retrait : date limite et lieu LUS dans l'email (`api/_lib/retrait-colis.js`), sinon
  la garde du transporteur ; au-delà ⇒ « à vérifier ». Un retiré reste retiré
  (`api/_lib/suivi-colis.js`, par n° de suivi). La photo du code à côté d'un colis :
  mesurée impossible (aucune identité commune) — ne pas réessayer sans identité neuve.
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
**pas encore appliquée** (geste de Julien, voir « État actuel »).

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
| `robotjournal` | `robotEtat` | **5.670.0** (16 déc.) | le robot dit ce qu'il fait (« Maintenant »), « Pourquoi ? » (chiffres, 20 derniers faits avec l'heure), les arrêts dits une fois ; l'app : « Maintenant » en tête de Mes comptes (`data.robot` de la présence) — `2026-12-16-robot-infos.md` |
| `bilanlecture` | `poserBilanLecture` | **5.584.0** (8 déc.) | « Ajouté à VRM » après chaque lecture (Kops, V-tools, vinted.fr) : chiffres de l'écriture, « pas su » = —, anomalies ; rangées lues animées sur la page — `2026-12-08-bilan-lecture.md` |
| `vcveille` | `veilleVentesVc` | **5.590.0** (9 déc.) | toute page Vestiaire : ventes relues par les adresses que la page a demandées, puis la frise (bordereau) des ventes en cours ; budget de lecture, 20 min — `2026-12-09-vestiaire-vente.md` |
| `robotlu` `vcfavmessages` | `robotLu` · `envoyerVcFav` | **5.627.0** (12 déc.) | robot « Lu, dans VRM : 12 annonces (+2), 3 j’aime (+—) » après chaque écriture ACCEPTÉE (nombres, « pas su » = —, défaut « tout ») ; favoris Vestiaire : refus 400 dit par étape + geste, pseudos locaux — `2026-12-12-ext-vc-favoris-robot.md` |
| `accueiletat` `captevol` `bilanlecture` | `accueilEtat` · `vrm-capte.js` · `bilanLecture` | **5.594.0** (10 déc.) | Accueil en un coup d'œil + « Ici, je peux » (`vrm-accueil.js`) ; robot des pages ; « Ajouté à VRM » ; iPhone (paquet Orion) en lecture, les séries depuis l'ordinateur — `2026-12-10-extension-magnifique.md` |
| `obsrecettes` | `comparerRecettes` | **5.650.0** | « recette conforme ✓ / différente : champ X » sous chaque observation |
| … | … | … | `formetiers` (5.565), `repubrequetes` (5.576), `modifannonce` (5.575), déplacées le 16 déc., puis `averifierseul` (5.552), `compterestreint` (5.553) et `travailtenu` (5.559), déplacées le 14 déc., puis `lirecloche` `repubmain` `marquecle` `marqueaccord` `favorispage` (5.476–5.490) `vcfavmessages` (5.562), déplacées le 11 déc., `contreoffrepage` `lbccontreoffre` `vccontreoffre` (5.472), `codepage` (5.495), `aussifile` (5.472), `lbcaccepteroffre` (5.466), `serveur` (5.470), `marquelue` (5.469), `fichevc` `supprimervinted` (5.471), `verroupartage` (5.468), `connexionpanneau` (5.460), `favorislienapp` `favoriscommande` (5.440.1), `reperage` à `fenetrefavoris` (5.440), `vcmoderation` (5.439), `santenote` à `demasquee` (5.438) et `prixminipublier` à `nuitaussi` (5.437), déplacées le 8 déc., puis `adistance` à `retoursautres` (5.436) et `filevisible` à `apprisclic` (5.433), déplacées le 7 déc., puis `gardeprix` à `depotprepare` (5.429–5.432, déplacées le 5 déc.), `relances` `triconversations` (5.425, déplacées le 1er déc.), `publieraussi` `modifavantapres` `pushcapte` `repubprogramme` (déplacées le 30 nov.), puis les capacités de la 5.45 à la `lbcfiche` (12 nov.), puis `confirmer` à `favorisliste` (13 nov.), puis `favoris` à `favorisperso`, `vcsession` à `vcfiche`, `favorisauto` à `republierquestion` et `lbcfil` à `avis` (14 nov.), puis `ventesfusion` à `cartesansonglet` (5.323–5.329), `comptepush`, `cartecode`, `cartecadre`, `numerodescription`, `lbcclair`, puis `baisseprix` à `repubdepart` (5.336–5.372) et `relevemois` à `memephotosure` (5.378–5.393), déplacées le 19 nov., puis `suivinumero` à `popupcapte` (5.372–5.377) et `salutation` à `vccategorie` (5.398–5.399), déplacées le 20 nov., puis `panneautelephone`, `toutinterface` et `lbcinterface` (5.413–5.416), déplacées le 28 nov., puis `fichepublier` `empreinteebay` (5.400), `suivisliste` (5.403), `actionplein` à `repubreprise` (5.406–5.408), `favorisliste2` (5.407), `comptebloque` à `etatici` (5.409), déplacées le 21 nov., puis `prixattente` `baisseregle` `masquerailleurs` (5.409), `panneaucomplet` à `baissevc` (5.410.0), `panneaureste` `imprimerpanneau` (5.410.2), `repubformulaire` à `favfiltres` (5.410.3–5.410.4), déplacées le 22 nov., puis `favorisenvoi9` `commandeslot` (5.419) et `favorisperso2` (5.417), puis `reponsesrapides` à `agentvrm` (5.421) et `bordereauxunpdf` à `ventesfavoris` (5.420), déplacées le 30 nov., puis `retirerpartout` (5.426) et `alertemasquee` `courbeannonce` `endirect` (5.428), déplacées le 2 déc. : déplacées telles quelles dans `docs/passation/historique-vinted-extension.md` — `EXT_CAPACITES` reste la vérité ; `vcecrireui`, `relaisprevu` (23 nov.) |

---

## 9. État actuel et décisions récentes
- **18 déc. · Republier et modifier comme Vintex : le jeton de la PAGE d'abord (ext. 5.695.0 ; 5.701.0 : une mise en ligne acceptée se suit par son identifiant, « Publiée · Vinted vérifie » puis « En ligne », jamais « à reprendre » ; `claude/regressions-vintex-18dec`)** : aucun chemin changé depuis la 5.583 ; mesuré `repub_csrf_entete` 17 / page 0 ⇒ jeton de la config de la page avant celui du fond ; la panne de ces jours = arrêts `deconnecte`/`moderation` (réparés par #2238/#2239) ; répondre et offres vérifiés. `2026-12-18-regressions-vintex.md`. Geste : installer 5.701.0 partout.
- **18 déc. · Favoris Vinted : 0 régression du chemin depuis 5.568 (série de 5 verte sur 5.550/5.568/5.635/5.693) ; un 401 de la page ⇒ onglet rechargé, demande refaite 1 fois (ext. 5.694)** · `2026-12-18-favoris-regressions.md` · geste : 5.694 dans CHAQUE Chrome.
- **18 déc. · Trio d'extension en UNE version, 5.693.0** (`claude/extension-trio-18dec`) : favoris (#2229), Orion (#2231), capte tout (#2230) fusionnés ; 5.690–5.692 jamais servies, toutes leurs capacités à 5.693.0 · lignes ci-dessous · geste : installer 5.693.0 (Chrome : `VRM-extension.zip` ; iPhone : `VRM-Orion-dossier.zip`).
- **18 déc. · Annonces : les ventes vues par e-mail (la liste de Ventes publiée par la coque) — reliées par photo ou n° de transaction, « à confirmer » compris, sinon visibles seules, un toucher ouvre SA fiche** · `2026-12-18-ventes-email-annonces.md` · Geste : aucun.
- **18 déc. · Scanner de colis (Aujourd'hui)** : plusieurs codes par étiquette, QR en négatif, caméra ouverte une fois et rendue (résultat, arrière-plan, fermeture), plus de zoom seul ; ventes sans n° rangé reconnues par les codes-barres de LEUR PDF (égalité, unicité). `2026-12-18-scanner-colis.md`. Geste : aucun.
- **18 déc. · Revue de lancement, points 4, 5, 8, 9, 11** : webhook Stripe = 12 événements (une liste), vitrine ≠ base ⇒ alerte, aide = version servie, sous-traitants réels · `2026-12-18-lancement-corrections.md`. Geste : cocher les 12 événements chez Stripe.
- **18 déc. · Inscription : lien touché ailleurs ⇒ l'app se connecte seule au retour ; lien déjà servi ⇒ « connecte-toi » ; compte pas confirmé ⇒ code neuf envoyé seul** (mesuré : 0 compte non confirmé ; l'e-mail du 12 déc. n'avait qu'un lien). `2026-12-18-inscription-connexion.md`. Geste : SMTP Brevo, Redirect URLs, modèles (§4).
- **18 déc. · Confort : 8 idées mesurées (7 existaient) + bandeau d'incident posé par Julien (`mode=annonce`)** : `2026-12-18-confort.md`. Geste : aucun.
- **18 déc. · Communauté : « M’ajouter sur Discord ? » remplace tout message ; un code de groupe = une demande que le créateur confirme** (brouillons 066 et 067, PAS appliqués) ; Discord d’un autre visible seulement après Oui. `2026-12-18-communaute-discord.md`, modération du serveur : `2026-12-18-discord-moderation.md`. Geste : coller 066 puis 067.
- **18 déc. · Statistiques « comme Ma journée » au téléphone (stats-comme-journee)** : Semaine · Mois · Année ; « Combien j’ai vendu ? » en grand + bâtons, puis une question par carte (gagné, délai, ce qui part vite, où, quel compte), sa feuille ; mêmes règles, aucun chiffre neuf ; l’ordinateur inchangé. `2026-12-18-stats-comme-journee.md`. Geste : aucun.
- **18 déc. · Détourage sans clé (ext. 5.690.0)** : Photoroom retiré partout (carte, route, extension) ; Studio photo : tuto, choix oui/non, fond au choix, détourage local + bords affinés ; banc des modèles · `2026-12-18-sans-cle-detourage.md` · geste : installer l'extension.
- **18 déc. · Chat d'aide** : vendeur ↔ Julien, sans IA, filtre de politesse. `2026-12-18-chat-aide.md`. Geste : aucun.
- **18 déc. · Kops et V-Tools lus par REQUÊTES, plus aucun pilotage (ext. 5.702.0, 5.700 jamais servie)** : badge + carte « Lire Kops ? » sur l'icône, robot sans recharger, pages suivantes par la même requête, conversations par compte dans Messages, achats sous LEUR compte. `2026-12-18-kops-requetes.md`. Geste : installer, ouvrir Kops, « Autoriser ».
- **18 déc. · Mails au kit VRM.center de Julien (noir, « vous ») : remplace le « en blanc » du 11 déc.** ; 12 modèles Supabase, facture/avoir, tous les mails du serveur (5 langues) · `2026-12-18-kit-mails.md`. Geste : recoller les 12 modèles.
- **18 déc. · Cases des articles comme Kops (`rangees-articles`)** : prix · compte (si plusieurs) sous le titre, une ligne, « il y a 4 h » ; Achats « Liste » en colonnes Kops ; aucun point sur une vente. `2026-12-18-rangees-articles.md`. Geste : aucun.
- **18 déc. · Publier, relier, gestes (audit d'usage n°2, 3, 5, 6, 8)** : « Préparer sur eBay » ferme la fiche ; Leboncoin « En file » lu dans la file ; fiche « Acheté X € ? · C’est le même » (très probable, SON toucher), « Achat — » ⇒ Relier ; série : sûrs d'abord · `2026-12-18-publier-relier-gestes.md` · geste : valider les captures.
- **18 déc. · Republier à la main : UN écran de trois pas (photos ✓ · « Ouvrir sur Vinted » l'ancienne · « Ouvrir Vinted ») ; ⚠️ Julien : « ça ne doit même pas me proposer une annonce à relier » ⇒ AUCUNE liste ni question, la nouvelle retrouvée SEULE par la marque (« Annonce republiée retrouvée · N° · Bravo »), l'ancienne encore en ligne ⇒ « Supprimée ? » Oui / Non** · `docs/passation/2026-12-18-republier-main-simple.md` · geste : aucun.
- **18 déc. · Publier l'extension (Chrome, Edge, Safari)** : fiches à jour (Edge recopiée), refus probables + correctifs (consentement avant l'envoi des jetons Vinted d'abord), Safari pas maintenant. `2026-12-18-publier-extension.md`. Geste : editeur.js, puis les pas à pas.
- **17 déc. · Favoris : Vestiaire ouvre la conversation comme SA page (400 mesuré à `chat/channel`), « envoyé » seulement relu ; Vinted : l'arrêt « déconnecté » tombe sur une lecture normale, « VRM attend » ≠ « Vinted refuse » (vrai 4xx seulement), ext. 5.690** · `docs/passation/2026-12-17-favoris-marchent.md` · geste : 5.693 dans SON Chrome (il était en 5.635), ouvrir UN j'aime dans la cloche Vestiaire, puis Envoyer.
- **17 déc. · Orion relit toutes ses annonces : le relais pose le jeton CSRF de la PAGE (celui du fond pouvait être périmé : profil, dressing, commandes « statut 0 » mesurés sur son iPhone) ; un refus se note avec son statut ; faits « moderation » d'avant filtrés et retirés ; phrase du robot entière (ext. 5.691)** · `2026-12-17-orion-annonces.md` · geste : installer 5.693.0 (iPhone : `VRM-Orion-dossier.zip`).
- **17 déc. · Extension cohérente (5.691.0, `etatunique` + `filtrestatut`) : UN état (`lienVrm`/`etatExtension` : robot, panneau, fenêtre, Accueil disent pareil, « pas su » jamais « connecte-toi ») ; le paquet se lit sur le PAQUET (`PAQUET_EXT`, jamais `typeof browser`, que Chrome expose aussi : l'ordinateur recevait le paquet Orion) ; filtre de statut sans case cochée d'office, « Tout » remet à zéro, retenu par site** · `docs/passation/2026-12-17-extension-coherente.md` · geste : télécharger https://vrm.center/VRM-extension.zip une fois (la 5.676 propose encore Orion).
- **18 déc. · Anti-abus (`claude/anti-abus-18dec`)** : freins serveur (QR par IP, points relais, notification d'essai, renouvellement Vinted ; `audit-anti-abus`) ; brouillon 062 NON appliqué (plafonds de `app_data` : 20 Mo/ligne, 100 000 lignes, 500 Mo par vendeur ; freins de l'accompagnement ; `audit-anti-abus-base`). `2026-12-18-anti-abus.md`. Geste : réglages Supabase/Vercel/Stripe, puis la 062.
- **18 déc. · Relier : de vraies suggestions** : même marque + un mot du modèle (rien de contraire), les plus récents d'abord (en ligne / retiré aujourd'hui en tête), 5 au plus, « Voir tout » + recherche ; SON toucher relie · `2026-12-18-relier-achat-suggestions.md` · geste : aucun.
- **18 déc. · Vendu sur un site ⇒ « à retirer sur les autres », dès l'e-mail (vendue-retirer-partout)** : UNE notification par vente (« Vendu : N°125 · … » / « À retirer sur Leboncoin, eBay · vu par e-mail : ouvre Vinted pour confirmer », « à vérifier » quand « en ligne » n'est pas prouvé) ; ventes Leboncoin / eBay sûres par e-mail branchées ; ligne `vrm_vendu_email` jointe par l'app (prouvée ⇒ `items`, vue par e-mail ⇒ `pasSurs`, rien d'auto). ⚠️ `ebay_tokens_vendu_direct` illisible par l'app depuis 058. `2026-12-18-vendue-retirer-partout.md`. Geste : aucun.
- **18 déc. · « Pilotage » (propriétaire seul) + « Aider à améliorer VRM » (allumé, coupable d'un toucher)** : usage par jour sous pseudonyme, jamais un contenu ; favoris → vente par identité · `2026-12-18-pilotage-admin.md` · Geste : appliquer la migration 062.
- **18 déc. · Les contrôles internes (veille des chiffres, contrôle de nuit) ne font PLUS JAMAIS de notification ni de carte de Ma journée** (Julien : « encore un truc de débile ») ; `CATS_SILENCIEUSES` dans `api/_lib/push.js`, lus en silence dans « Tout va bien ? » ; le CA de juin « baissé » = ventes Pro pas encore lues sur un appareil, pas une perte · `2026-12-18-controles-silencieux.md` · geste : aucun.
- **17 déc. · Morceau raté, même version ⇒ 1 rechargement muet ; 1 carte par page ; /assets/ absent ⇒ 404 no-store** · `2026-12-17-urgence-ecran.md`
- **17 déc. · L'onglet d'un site en cases carrées** : un nombre vivant par case (propriétaires existants, « — » = pas su), taille fixe, rien ne bouge · `2026-12-17-sites-et-vinted.md`
- **17 déc. · Annonce publiée sans filigrane : « N° posé tout seul » (décision de Julien)** : plus de question ni de feuille « VRM propose le N° » ; le prochain N° libre, lu et changé dans la fiche ; un N° posé ne change jamais · `2026-12-17-sans-filigrane-seul.md` · geste : aucun.
- **17 déc. · « Mes sites »** : un site, son état lu (pas su ≠ pas relié), UN geste ; Menu, premiers pas, Aujourd'hui (« × » pour de bon), onglet vide ⇒ « Relier » · `2026-12-17-sites-et-vinted.md`
- **17 déc. · Traductions : montants (`montant()` par Intl, « €183.00 » en anglais, l'euro jamais converti), 427 dates/nombres sur `localeCourante()` (plus `'fr-FR'` ni la langue du navigateur), titre « Achats » ; garde `audit-traduction-formats` (rouge sur `'fr-FR'`, `undefined`, un formateur figé)** · `docs/audits/2026-12-17-traductions.md` · geste : aucun.
- **18 déc. · Factures Pro : SEULE la vente dont l'e-mail VIENT d'arriver part seule** (`seulement`, 15 min, date d'origine comprise) ; passage complet, arriéré, ancienne vente « pas prouvée », avoirs : son toucher (« À envoyer ») ; pg_cron `vrm-factures` désactivée, ne pas la réactiver · `2026-12-18-factures-seulement-nouvelle.md` · geste : aucun.
- **17 déc. · Studio : après le filigrane, « Préparer l'annonce » (seul plein) ou « Plus tard » ; la fiche existe dès la marque posée (`surFiche`), le rangement réseau des photos ne bloque plus l'écran « 8 sur 8 » ; « En préparation · N » à l'accueil du studio (reprend la fiche sur ce qui manque)** · `docs/passation/2026-12-17-studio-suite.md` · banc `studio-suite` · geste : aucun.
- **17 déc. · Articles qui dorment (4 sites, liste propre, gestes dans la fiche, série au plancher) · Retours et litiges (un cas par vente, « À vérifier » visible, stock sous SON N°) · Partager mon mois (image canvas, montants ou %, sans nom)** · `docs/passation/2026-12-17-dorment-retours-partage.md` · geste : aucun.
- **17 déc. · Prix : une écriture, avec centimes (`montant()`), héros compris ; Argent, fiche, Achats retouchés** · `2026-12-17-argent-fiche-achats.md` · geste : aucun.
- **17 déc. · « Vendre partout, 1 fiche » (vendre-partout, ext. 5.677.0 `partoutfiche`)** : la tuile « Publier » de la fiche ⇒ Leboncoin, Vestiaire (file par site, porte `publierpartout`) et eBay (brouillon `VRM-{N°}`) d'un toucher, catégorie dans l'arbre du site, « Il manque » nommé ; fiche à part `vrm_partout_fiches` · `2026-12-17-vendre-partout.md` · geste : installer 5.677.0.
- **16 déc. · Connexion : mot de passe 10 signes, déconnexion fermée chez Supabase, lien muet** · `2026-12-16-securite-connexion.md` · geste : réglages Supabase §4.
- **16 déc. · Messages Vinted : `/api/v2/inbox` en 404 depuis le 14 déc. ⇒ la boîte APPRISE de SA page (rien deviné, l'ancienne plus redemandée 24 h, forme inconnue ⇒ `null`), ext. 5.676 `boiteapprise` ; l'alerte « Lectures de Vinted » part UNE fois par incident (plus par jour) puis « c'est reparti »** · `docs/passation/2026-12-16-boite-404.md` · geste : installer 5.676.0, puis ouvrir ses messages sur vinted.fr une fois sur chaque compte.
- **17 déc. · Republier simple** : feuille en 3 écrans (article · ordre dessiné · suivi, « Fait » relu sur la commande) ; éditeur photo comme Photos, filigrane montré jamais enlevé · `2026-12-17-republier-simple.md` · geste : aucun.
- **17 déc. · Forme d'attente : le vrai titre, ses ronds et SA barre du bas (notée sur l'appareil, `vrm_barre_dessin`) dès la première image (`public/demarrage-titres.js`, fabriqué par `audit-demarrage-titres`) ; lignes et chiffres restent gris ; banc ouverture T1 (± 1 px) ; formes remesurées (squelette-a-sa-place ± 4 px), Sites · Comptes et onglets d'état touchables pendant l'attente** · `2026-12-17-squelette-entete.md` · geste : aucun.
- **17 déc. · Ouverture instantanée après une mise en ligne : la copie d'un écran prise par la version d'avant se montre si chacune de ses feuilles existe ici sous le même nom de morceau (`data-css-noms`) et même table de drapeaux — posées d'ici ; sinon l'attente** · `2026-12-17-ouverture-instantanee.md` · geste : aucun.
- **17 déc. · Objectif du mois : anneau sur Aujourd'hui** (reste à faire, %, jours ; couverture nommée sans « ≥ » ; feuille ; tuile fixe 120 px ; barre fine sous CA retirée) · `2026-12-17-objectif-mois.md` · geste : aucun.
- **17 déc. · Actions groupées (Annonces)** : Sélectionner, Baisser · Republier · Masquer · Modifier ; porte + file, plancher jamais franchi, aucune suppression · `2026-12-17-actions-groupees.md`.
- **16 déc. · Connexion : mot de passe 10 signes, déconnexion fermée chez Supabase, lien muet** · `2026-12-16-securite-connexion.md` · geste : réglages Supabase §4.
- **16 déc. · Messages Vinted : `/api/v2/inbox` en 404 depuis le 14 déc. ⇒ la boîte APPRISE de SA page (rien deviné, l'ancienne plus redemandée 24 h, forme inconnue ⇒ `null`), ext. 5.676 `boiteapprise` ; l'alerte « Lectures de Vinted » part UNE fois par incident (plus par jour) puis « c'est reparti »** · `docs/passation/2026-12-16-boite-404.md` · geste : installer 5.676.0, puis ouvrir ses messages sur vinted.fr une fois sur chaque compte.
- **16 déc. · Traits d'union : « tnum » retiré de `body` et des conteneurs de texte** (« e - mail ») ; gardé sur les nombres · `historique-interface-stock.md` · banc `traits-union` · geste : aucun.

Une ligne par chantier ou décision, le plus récent d'abord (les lignes du 17 au 22 nov. : `historique-divers.md`, fin). Détail : le fichier
d'historique du thème (cherche le titre ou la date).

**Extension servie : 5.701.0** (18 déc. : 5.701 = 5.695 + republication acceptée suivie par son identifiant (« Vinted vérifie »), titre « Republication terminée » ; 5.695 = 5.694 + republier/modifier par le jeton de la page ; 5.694 = 5.693 + favoris : 401 ⇒ onglet rechargé ; 5.693 = 5.684 + favoris qui repartent (Vinted après « déconnecté », Vestiaire par la forme de la page) + capte tout (évaluations, abonnés, restrictions, badges) + un seul état de connexion, paquet juste à la mise à jour, filtre de statut libre, Orion relit ses annonces (jeton de la page), modération d'avant jamais redite ; 5.684 = 5.683 + le robot dit chaque envoi, commandes relues seules sur Orion ; 5.683 = 5.677 + alerte de modération retirée ; 5.677 = 5.676 + plus de « modéré » sur une absence sans ventes relues ; 16 déc. : 5.676 = 5.670 + boîte de messages apprise de la page ; 5.670 = 5.667 + le robot dit tout ; 5.667 = 5.666 + « N° reconnu », ancienne encore en ligne, « relié par … » ; 5.666 = 5.665 + publier préparé, robot, « Valider » refusé ne coince plus ; 5.665 = 5.664 + republier sur Leboncoin (toutes catégories) et eBay sans frais ; 5.664 = 5.663 + republier à la main : photo tournée sans coins blancs, rotation et zoom nets ; avant : `historique-divers.md`, « Extension servie », fin). **À lire en premier : `docs/passation/2026-11-23-passation-generale.md`** (23 nov. soir), puis `docs/passation/2026-11-22-passation-generale.md` (22 nov.), puis `2026-11-20-passation-generale.md`, puis `docs/passation/2026-11-16-passation-generale.md` (la plus complète : en ligne, prêt, en pause, en file, refusé, gestes), puis les plus anciennes (`historique-divers.md`, fin). **Production** : https://vrm.center,
**Extension servie : 5.690.0** (18 déc. : 5.690 = 5.684 + détourage sans clé ni service tiers (Studio photo) ; 17 déc. : 5.684 = 5.683 + le robot dit chaque envoi, commandes relues seules sur Orion ; 5.683 = 5.677 + alerte de modération retirée ; 5.677 = 5.676 + plus de « modéré » sur une absence sans ventes relues ; 16 déc. : 5.676 = 5.670 + boîte de messages apprise de la page ; 5.670 = 5.667 + le robot dit tout ; 5.667 = 5.666 + « N° reconnu », ancienne encore en ligne, « relié par … » ; 5.666 = 5.665 + publier préparé, robot, « Valider » refusé ne coince plus ; 5.665 = 5.664 + republier sur Leboncoin (toutes catégories) et eBay sans frais ; 5.664 = 5.663 + republier à la main : photo tournée sans coins blancs, rotation et zoom nets ; 15 déc. : 5.663 = 5.655 + republier en brouillon à valider ; 5.655 = 5.653 + iPhone : tout petit panneau, robot des bordereaux ; 5.653 = 5.652 + favoris : premier message tout de suite, puis 1 à 2 min ; 5.652 = 5.651 + N° qui suit l’article ; 5.651 = 5.650 + favoris : lot de l'agent, robot des favoris ; 5.650 = 5.649 + observateur des recettes (lecture seule ; 5.647–5.649 de sa branche jamais servies) ; 14 déc. : 5.649 = 5.648 + 5.646 + point des achats appris ; 5.648 = 5.647 + Orion lit toutes les annonces ; 5.646 = 5.645 + panneau sobre ; 5.645 = 5.643 + point des achats appris ; 5.647 = 5.643 + automatismes réparés (favoris, republication, offres, baisses, cadence, coupures, captures) ; 13 déc. : 5.643 = 5.642 + boîte Leboncoin, catégories par chemin ; 12 déc. : 5.642 = 5.635 + Leboncoin republié sans Vinted, « J'aime » Vestiaire dans la fenêtre de Vinted (refus 400 repris), brouillon qui attend sa mise en ligne sous l'écran (5.627 et 5.640 jamais servies) ; 5.635 = 5.634 + abonnement fini ⇒ plus d’action (5.628 jamais servie) ; 5.634 = 5.633 + écritures identiques sautées (données propres) ; 5.633 = 5.631 + panneau simple (`panneausimple`) ; 5.631 = 5.625 + moteur robuste (5.626 jamais servie) ; avant : `historique-divers.md`, « Extension servie », fin). **À lire en premier : `docs/passation/2026-11-23-passation-generale.md`** (23 nov. soir), puis `docs/passation/2026-11-22-passation-generale.md` (22 nov.), puis `2026-11-20-passation-generale.md`, puis `docs/passation/2026-11-16-passation-generale.md` (la plus complète : en ligne, prêt, en pause, en file, refusé, gestes), puis les plus anciennes (`historique-divers.md`, fin). **Production** : https://vrm.center,
**Extension servie : 5.702.0** (18 déc. : 5.702 = 5.684 + Kops/V-Tools par requêtes ; 17 déc. : 5.684 = 5.683 + le robot dit chaque envoi, commandes relues seules sur Orion ; 5.683 = 5.677 + alerte de modération retirée ; 5.677 = 5.676 + plus de « modéré » sur une absence sans ventes relues ; 16 déc. : 5.676 = 5.670 + boîte de messages apprise de la page ; 5.670 = 5.667 + le robot dit tout ; 5.667 = 5.666 + « N° reconnu », ancienne encore en ligne, « relié par … » ; 5.666 = 5.665 + publier préparé, robot, « Valider » refusé ne coince plus ; 5.665 = 5.664 + republier sur Leboncoin (toutes catégories) et eBay sans frais ; 5.664 = 5.663 + republier à la main : photo tournée sans coins blancs, rotation et zoom nets ; 15 déc. : 5.663 = 5.655 + republier en brouillon à valider ; 5.655 = 5.653 + iPhone : tout petit panneau, robot des bordereaux ; 5.653 = 5.652 + favoris : premier message tout de suite, puis 1 à 2 min ; 5.652 = 5.651 + N° qui suit l’article ; 5.651 = 5.650 + favoris : lot de l'agent, robot des favoris ; 5.650 = 5.649 + observateur des recettes (lecture seule ; 5.647–5.649 de sa branche jamais servies) ; 14 déc. : 5.649 = 5.648 + 5.646 + point des achats appris ; 5.648 = 5.647 + Orion lit toutes les annonces ; 5.646 = 5.645 + panneau sobre ; 5.645 = 5.643 + point des achats appris ; 5.647 = 5.643 + automatismes réparés (favoris, republication, offres, baisses, cadence, coupures, captures) ; 13 déc. : 5.643 = 5.642 + boîte Leboncoin, catégories par chemin ; 12 déc. : 5.642 = 5.635 + Leboncoin republié sans Vinted, « J'aime » Vestiaire dans la fenêtre de Vinted (refus 400 repris), brouillon qui attend sa mise en ligne sous l'écran (5.627 et 5.640 jamais servies) ; 5.635 = 5.634 + abonnement fini ⇒ plus d’action (5.628 jamais servie) ; 5.634 = 5.633 + écritures identiques sautées (données propres) ; 5.633 = 5.631 + panneau simple (`panneausimple`) ; 5.631 = 5.625 + moteur robuste (5.626 jamais servie) ; avant : `historique-divers.md`, « Extension servie », fin). **À lire en premier : `docs/passation/2026-11-23-passation-generale.md`** (23 nov. soir), puis `docs/passation/2026-11-22-passation-generale.md` (22 nov.), puis `2026-11-20-passation-generale.md`, puis `docs/passation/2026-11-16-passation-generale.md` (la plus complète : en ligne, prêt, en pause, en file, refusé, gestes), puis les plus anciennes (`historique-divers.md`, fin). **Production** : https://vrm.center,
**Extension servie : 5.677.0** (17 déc. : 5.677 = 5.676 + la file publie une fiche « partout » ; 16 déc. : 5.676 = 5.670 + boîte de messages apprise de la page ; 5.670 = 5.667 + le robot dit tout ; 5.667 = 5.666 + « N° reconnu », ancienne encore en ligne, « relié par … » ; 5.666 = 5.665 + publier préparé, robot, « Valider » refusé ne coince plus ; 5.665 = 5.664 + republier sur Leboncoin (toutes catégories) et eBay sans frais ; 5.664 = 5.663 + republier à la main : photo tournée sans coins blancs, rotation et zoom nets ; 15 déc. : 5.663 = 5.655 + republier en brouillon à valider ; 5.655 = 5.653 + iPhone : tout petit panneau, robot des bordereaux ; 5.653 = 5.652 + favoris : premier message tout de suite, puis 1 à 2 min ; 5.652 = 5.651 + N° qui suit l’article ; 5.651 = 5.650 + favoris : lot de l'agent, robot des favoris ; 5.650 = 5.649 + observateur des recettes (lecture seule ; 5.647–5.649 de sa branche jamais servies) ; avant : `historique-divers.md`, « Extension servie », fin). **À lire en premier : `docs/passation/2026-11-23-passation-generale.md`** (23 nov. soir), puis `docs/passation/2026-11-22-passation-generale.md` (22 nov.), puis `2026-11-20-passation-generale.md`, puis `docs/passation/2026-11-16-passation-generale.md` (la plus complète : en ligne, prêt, en pause, en file, refusé, gestes), puis les plus anciennes (`historique-divers.md`, fin). **Production** : https://vrm.center,
vérifier par `curl https://vrm.center/api/sante`.

### Gestes encore attendus de Julien
- **Chrome Web Store** (15 déc.) : compte développeur (5 $), envoyer `VRM-extension-webstore.zip` en « non répertoriée » (pas à pas `docs/web-store/LISEZMOI.md`), puis donner l'adresse de la fiche à une session.
- Facture Pro : compléter « Ma facture » (Argent → Factures : SIRET, forme, régime de TVA, son e-mail) ; poser `RELANCES_SMTP_*` + `RELANCES_EXPEDITEUR` (SPF/DKIM, Brevo 300/j) — VRM envoie par défaut.
- Installer l’extension **5.701.0** (18 déc. : republication acceptée suivie jusqu'à « En ligne » ; republier par le jeton de la page ; favoris Vinted et Vestiaire, capte tout ; 17 déc. : connexion cohérente, filtre libre, Orion relit ses annonces ; robot qui dit chaque envoi, commandes relues sur Orion ; modération retirée ; 16 déc. : N° reconnu, ancienne annonce signalée, « relié par … » ; publier préparé, « Valider » refusé ne coince plus ; republier sur Leboncoin et eBay ; republier à la main sans coins blancs, photos nettes ; 15 déc. : brouillon à valider ; iPhone tout petit panneau, robot des bordereaux ; favoris tout de suite, puis 1 à 2 min ; N° qui suit l’article ; favoris en lot, le robot dit tout ; observateur des recettes ; 14 déc. et avant : `historique-divers.md`, « Installer l’extension », fin ; remplacer le dossier, ⟳ dans CHAQUE Chrome ; Orion : `VRM-Orion-dossier.zip`) et garder un onglet vinted.fr ouvert (plus besoin d'ouvrir « Mes commandes ») ; migration 052 facultative, pas appliquée ; 3 e-mails iCloud en quarantaine à réclamer (« Vérifié, c’est à moi »).
- Installer l’extension **5.690.0** (18 déc. : détourage sans clé ; 17 déc. : robot qui dit chaque envoi, commandes relues sur Orion ; modération retirée ; 16 déc. : N° reconnu, ancienne annonce signalée, « relié par … » ; publier préparé, « Valider » refusé ne coince plus ; republier sur Leboncoin et eBay ; republier à la main sans coins blancs, photos nettes ; 15 déc. : brouillon à valider ; iPhone tout petit panneau, robot des bordereaux ; favoris tout de suite, puis 1 à 2 min ; N° qui suit l’article ; favoris en lot, le robot dit tout ; observateur des recettes ; 14 déc. et avant : `historique-divers.md`, « Installer l’extension », fin ; remplacer le dossier, ⟳ dans CHAQUE Chrome ; Orion : `VRM-Orion-dossier.zip`) et garder un onglet vinted.fr ouvert (plus besoin d'ouvrir « Mes commandes ») ; migration 052 facultative, pas appliquée ; 3 e-mails iCloud en quarantaine à réclamer (« Vérifié, c’est à moi »).
- Installer l’extension **5.702.0** (18 déc. : Kops lu sans piloter ; 17 déc. : robot qui dit chaque envoi, commandes relues sur Orion ; modération retirée ; 16 déc. : N° reconnu, ancienne annonce signalée, « relié par … » ; publier préparé, « Valider » refusé ne coince plus ; republier sur Leboncoin et eBay ; republier à la main sans coins blancs, photos nettes ; 15 déc. : brouillon à valider ; iPhone tout petit panneau, robot des bordereaux ; favoris tout de suite, puis 1 à 2 min ; N° qui suit l’article ; favoris en lot, le robot dit tout ; observateur des recettes ; 14 déc. et avant : `historique-divers.md`, « Installer l’extension », fin ; remplacer le dossier, ⟳ dans CHAQUE Chrome ; Orion : `VRM-Orion-dossier.zip`) et garder un onglet vinted.fr ouvert (plus besoin d'ouvrir « Mes commandes ») ; migration 052 facultative, pas appliquée ; 3 e-mails iCloud en quarantaine à réclamer (« Vérifié, c’est à moi »).
- Installer l’extension **5.677.0** (17 déc. : vendre partout depuis la fiche ; 16 déc. : N° reconnu, ancienne annonce signalée, « relié par … » ; publier préparé, « Valider » refusé ne coince plus ; republier sur Leboncoin et eBay ; republier à la main sans coins blancs, photos nettes ; 15 déc. : brouillon à valider ; iPhone tout petit panneau, robot des bordereaux ; favoris tout de suite, puis 1 à 2 min ; N° qui suit l’article ; favoris en lot, le robot dit tout ; observateur des recettes ; 14 déc. : Orion lit toutes les annonces ; automatismes réparés, panneau sobre ; 13 déc. : point relais des achats ; boîte Leboncoin, catégories ; 12 déc. : Leboncoin sans Vinted ; J'aime Vestiaire ; brouillon qui attend ; abonnement ; moins d’écritures ; panneau simple ; moteur robuste ; gris faible du panneau lisible en clair ; dates de versement « Lecture en cours » ; republier clair ; studio photo, Vestiaire comme Vinted ; 5.619 robot qui dit ce qu’il envoie, Kops dit tout ; 5.618 colis déduits ; 11 déc. : extension autonome, robot qui rassure, statuts en toute langue, Vestiaire en entier, favoris, Vestiaire à envoyer, N° sans « écris-le » ; 10 déc. : extension magnifique, iPhone à part ; 5.592 retirée partout seule ; 5.591 design v4 ; 5.590 ventes Vestiaire ; atelier publier ; 5.587 marque v2 ; 5.586 photo de profil Leboncoin et Vestiaire ; 5.584 Colissimo déposé reconnu ; 5.583 favoris et commandes ; 5.582 modèles favoris ; 5.581 Kops éteint ; 5.579 panneau libre ; 5.578 VTools ; 5.577 Kops ; remplacer le dossier, ⟳ dans CHAQUE Chrome ; Orion : `VRM-Orion-dossier.zip`) et garder un onglet vinted.fr ouvert (plus besoin d'ouvrir « Mes commandes ») ; migration 052 facultative, pas appliquée ; 3 e-mails iCloud en quarantaine à réclamer (« Vérifié, c’est à moi »).
- Sur leboncoin.fr, ouvrir « Mes annonces » sur CHACUN de ses comptes Leboncoin.
- Supabase → Authentication → Emails : recoller les **12** modèles du kit VRM.center ET leurs sujets (`docs/emails/supabase/LISEZMOI.md`, 18 déc.).
- Recoller `scripts/gmail-forwarder.gs` (avec sa clé) dans la boîte qui fait tourner le
  script, puis poser `EMAIL_INBOUND_SECRET` sur Vercel (l'ancien script lit encore la
  base avec l'ancienne clé : aucune facture Pro ni lien de preuve d'adresse ne part).
- Remplir `public/legal/editeur.js` (10 champs) ET `src/contact.js` : **tant qu'ils sont
  vides, personne ne peut payer** ; faire relire CGV et formulaire de rétractation.
- Stripe : recréer le prix `vrm_mensuel` à **16,99 €** (sinon le paiement reste fermé),
  poser `STRIPE_SECRET_KEY`, régler l'adresse des CGV ; passer en mode réel.
- Supabase : Site URL `https://vrm.center` et Redirect URLs, SMTP personnalisé,
  confirmation d'email obligatoire ; (pour Discord) activer le fournisseur Discord et « Allow manual linking » (lot DJ6).
- Migration **016** (mode équipe) : pas à pas sans terminal dans `2026-11-11-equipe-pret.md` §4.
- Décider : second cron le dimanche soir ; libellés de la barre du bas à 9 px.

### Décisions et chantiers (octobre–novembre 2026)
Une ligne par chantier.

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
