# PASSATION COMPLÈTE — 22 décembre 2026

**À lire en entier par l'agent suivant, avant de toucher quoi que ce soit.** Ordre de lecture :

1. `CLAUDE.md` en entier : règles permanentes, refus, lois du code.
2. Ce fichier.
3. `docs/passation/2026-12-21-passation-generale.md` : décisions du 21 déc., méthode des trains, état des trains.
4. `docs/passation/2026-12-20-suite-trains.md` : pièges des trains.
5. **`docs/passation/2026-12-22-conversation-B-video.md`** : relevé complet de la conversation B (l'autre agent), lu sur la vidéo de Julien. **Indispensable** : prix, lancement Vinted seul, Administration, Publier en série, cloud, etc.
6. Annexes mot pour mot (à chercher avec `grep`, pas forcément à lire en entier) :
   - `docs/passation/2026-12-22-messages-julien.md` : les 100 messages de Julien du 17 au 22 déc. ;
   - `docs/passation/2026-12-22-reponses-claude.md` : tout ce qui lui a été répondu.

Julien est le propriétaire de VRM (https://vrm.center, dépôt **PUBLIC** `julatace/cancale-v67`). Il n'est pas développeur. Il parle français, veut des réponses courtes et honnêtes, et veut que **tout soit parfait** (« irréprochable », « fais tout bien »). Il a dit : « je te laisse tout continuer ».

---

## 0. Il y a eu DEUX conversations en parallèle

**Lancement : Vinted seul** (décision de Julien, vue dans la vidéo) ; Leboncoin, Vestiaire et eBay en « Bientôt » pour les clients, gardés pour lui.

- **Conversation A (principale, celle qui écrit ce fichier)**, commencée le 17 déc. Elle pilotait une vingtaine d'agents locaux par « trains » de PR. Ses agents se sont **tous arrêtés le 22 déc. : limite hebdomadaire atteinte, remise à zéro le 27 déc. à 21 h UTC**. Leur travail est poussé sur GitHub ; rien n'est perdu.
- **Conversation B (« l'autre agent »)**, du 20 au 22 déc. Elle a construit et fusionné les trains extension 8 (5.747) et suivants, et a parlé avec Julien de plusieurs sujets. Elle a atteint sa limite de 5 h le 22 déc. Son dernier message à Julien, recopié par lui dans la conversation A, est résumé au §0.1. **Son historique n'est pas lisible d'ici** : c'est une session de Julien que la conversation A ne voit pas. Si l'agent suivant y a accès, il doit relire les 20, 21 et 22 déc. de cette conversation : Julien a demandé « regarde surtout avant-hier, hier et aujourd'hui ce dont j'ai parlé avec l'autre agent et lance tout ce dont on a parlé ».

### 0.1 Ce que la conversation B a dit à Julien en dernier (recopié par lui, 22 déc.)

- **Un même test de l'extension corrigé deux fois** par deux agents. Décision : ne garder qu'une règle, celle du premier train fusionné. Les mises à jour de l'extension partent ensuite dans l'ordre de leurs versions.
- **En ligne : « Renvoyer le code » au changement de mot de passe.** Le code ne repart jamais seul : seulement sur son toucher, après 60 s d'attente.
- **Les tests de l'app sont passés aux prix 20 € / 25 €.** Rien ne change à l'écran. Quelques vieux tests hors contrôle de mise en ligne restent rouges ; ils seront revus avec le nouvel écran d'abonnement.
- **Toujours en cours (selon B)** :
  - Achats (un colis = une carte, le bon endroit, le bon code) ;
  - deux mises à jour de l'extension ;
  - le nouvel écran d'abonnement ;
  - la feuille Pro ;
  - la vitesse de Ventes ;
  - Vestiaire ;
  - le robot ;
  - le relais.

  B devait envoyer les captures d'Achats.
- **Lancé (demande de Julien) : règles d'offres réglées annonce par annonce.**
  - **Prix plancher par annonce** : le prix minimum accepté s'affiche juste à côté du prix. Il se touche et se change sur place. L'annonce est reconnue par son identifiant Vinted, sans N°.
  - **Règle générale + exceptions** : par exemple « accepter toute offre à 10 % ou moins sous le prix », sauf une annonce à 45 €, ou une annonce marquée « jamais automatique ».
  - **À chaque offre, comparaison au plancher** :
    - acceptée : son message de remerciement part (vide ⇒ rien ne part) ;
    - trop basse : contre-offre par paliers (« je ne peux pas accepter, mais je peux te faire 38 € »), jamais sous le plancher, 2 contre-offres au plus par acheteur ;
    - beaucoup trop basse : refus avec SON message.
  - **« Simuler une offre »** : voir exactement ce qui se passerait avant d'allumer.
  - Tout est éteint au départ, avec un délai au hasard et les limites de prudence. Chaque geste est noté par le robot.
  - **L'IA gratuite du navigateur** peut écrire le message dans la langue de l'acheteur. Elle ne choisit JAMAIS le prix (le prix vient des règles ; si elle se trompe de prix, c'est son modèle de message qui part). Chrome l'a ; Edge et Firefox sont en vérification. Sans IA, VRM le dit et utilise son modèle. Règle permanente `CLAUDE.md` §2.9 : **aucune clé IA**.
- **Lancé : le parrainage.**
  - Un lien personnel, un message prêt pour TikTok et Discord, et des compteurs « invités → inscrits → payants → mois gagnés ».
  - Les deux côtés gagnent : un mois offert au parrain quand son filleul **paie vraiment**, et un avantage pour le filleul (par exemple un essai plus long).
  - Anti-triche : pas d'auto-parrainage, un plafond de mois offerts par an, le mois repris en cas de remboursement.
  - Tout est visible dans l'Administration.
- **Blocage disque** : B avait commencé un nettoyage que Julien avait arrêté. **Réglé le 22 déc. par la conversation A** (sur « je te laisse tout continuer ») : 32 copies de travail déjà poussées et propres retirées, archives de test supprimées. Le disque est passé de 99 % à 76 % (18 Go libres).

### 0.2 Nouvelle demande de Julien (22 déc., à faire)

> ✅ **Tranché par Julien le 22 déc. : « Un mois offert »**. La récompense du parrain est **un mois offert** (pas d'argent). La tuile de l'Administration devient donc **« Dû aux parrains » en mois** : mois gagnés par parrain (filleuls qui paient vraiment), mois déjà appliqués, mois restant dus, mois repris (remboursement), plafond annuel atteint ou non. Ajouter en face la **valeur en euros** de ces mois (au prix de l'offre du parrain), marquée « au moins » si une offre n'est pas connue. Aucun versement d'argent n'existe ; le mois s'applique seul à l'abonnement du parrain via Stripe (pas de mouvement d'argent par VRM).

> ⚠️ **Précisé par Julien le 22 déc., juste après : « c'est 3 jours pour l'abonnement à 20 euros »**. Le parrain abonné à **Tout VRM 20 €** gagne **3 jours offerts** (pas un mois) quand son filleul paie vraiment. Pour l'Extension 10 €, la durée est à lui demander. La tuile « Dû aux parrains » compte donc des **jours offerts** (gagnés, appliqués, restant dus, repris), avec leur valeur en euros (20 € / 30 j × jours). Le code de parrainage de la conversation B (« un mois ») doit être corrigé.

> ✅✅ **DERNIÈRE DÉCISION de Julien (22 déc., remplace « un mois » et « 3 jours »)** : « Un mois gratuit, non, c'est beaucoup… c'est un crédit, genre c'est 20 [%] du paiement, on avait dit ». Le parrain gagne un **crédit de 20 % du paiement de son filleul**. C'est cela, « l'argent que je dois à mes parrains » : la tuile **« Dû aux parrains »** de l'Administration affiche, par parrain, les paiements de ses filleuls, 20 % de chacun, ce qui a déjà été versé ou utilisé, et le reste dû ; un remboursement du filleul annule le crédit correspondant. **VRM ne verse jamais rien seul** : un bouton « J'ai versé » sur SON clic. **Retrait des gains à partir de 50 €** (Julien, même jour : « il peut retirer ses gains à partir de 50 € ») : sous 50 €, le solde s'accumule ; à 50 € ou plus, le parrain voit « Retirer mes gains » et envoie une DEMANDE de retrait ; la demande apparaît dans l'Administration (« Dû aux parrains » : solde, demandes en attente, versés) ; Julien paie à la main puis touche « J'ai versé » — VRM ne déplace jamais d'argent lui-même. Le solde n'est jamais négatif ; un remboursement du filleul retire son crédit (s'il est déjà versé, le solde peut devoir être rattrapé : le dire, ne rien deviner). **20 % de CHAQUE paiement du filleul** (Julien : « Chaque paiement »), tant qu'il reste abonné. Cela fait une **cagnotte** pour le parrain : Julien insiste, « ça doit vraiment être bien fait, vraiment bien foutu ». Exigences :
  - côté parrain : un écran « Ma cagnotte » clair (solde, chaque gain avec sa date et le filleul anonymisé, barre vers 50 €, bouton « Retirer mes gains » actif seulement dès 50 €, historique des retraits) ;
  - côté Julien : l'onglet Administration (voir plus haut), avec le total dû en haut ;
  - le solde est calculé à partir des paiements Stripe réellement encaissés (webhook), jamais saisi à la main ni deviné ; chaque gain garde le paiement d'origine (identité) ; un remboursement l'annule ;
  - tests qui échouent avant : pas d'auto-parrainage, un paiement compté une seule fois, remboursement, seuil de 50 €, aucun mouvement d'argent par VRM ;
  - design VRM (tuiles, une diode, un seul bouton plein, aucun vert sauf hausse), captures à montrer à Julien avant mise en ligne. À confirmer avec lui : rien d'autre. **Versement : par virement bancaire** (Julien, 22 déc.). Quand le parrain touche « Retirer mes gains », la demande arrive chez Julien ; **le parrain le contacte et ils échangent** les coordonnées bancaires entre eux. **VRM ne demande ni ne garde aucun IBAN** ; il note seulement la demande, puis « J'ai versé » sur le clic de Julien. L'écran du parrain dit simplement : « Demande envoyée. Julien te contacte pour le virement. »
  - **Ne jamais payer deux fois** (Julien, 22 déc. : « pour éviter que je fasse 2 fois le même virement ») :
    - chaque demande de retrait est une **ligne unique** avec un numéro (ex. `RET-0042`) et un **montant figé** au moment de la demande ; tant qu'elle est ouverte, le parrain ne peut pas en créer une autre ;
    - VRM propose le **libellé du virement** à copier (« VRM RET-0042 ») : sur son relevé bancaire, Julien retrouve chaque virement par ce numéro ;
    - « J'ai versé » s'applique à CETTE demande seulement : date, montant (pré-rempli, modifiable), et en option une **capture ou un PDF du virement**, rangé en privé côté serveur (jamais dans le dépôt, jamais visible par un autre utilisateur) ;
    - une demande marquée « Versée » ne se marque plus jamais une seconde fois (le bouton disparaît, et le serveur refuse — comparer-et-échanger, testé) ; l'annuler passe par une confirmation explicite ;
    - le solde = gains − versés, recalculé à partir de ces lignes, jamais saisi ; alerte si un versement dépasse le solde dû ou ressemble à un précédent (même parrain, même montant, moins de 30 jours) — l'alerte demande, elle ne bloque pas en silence ;
    - le parrain voit la demande passer à « Versée le … » : s'il n'a rien reçu, il le signale.
  - **Autre choix du parrain : déduire sa cagnotte de son abonnement** (Julien, 22 déc.). Dans « Ma cagnotte », deux boutons : « Retirer mes gains » (virement, dès 50 €) ou « Payer mon abonnement avec ». La déduction passe par le **solde client Stripe** (crédit appliqué automatiquement aux prochaines factures du parrain) : aucun argent ne sort, rien à virer. Par défaut, déduction possible **sans minimum** (le seuil de 50 € ne vaut que pour le virement) — à confirmer avec Julien. Chaque déduction est une ligne unique (comme un retrait), visible dans l'Administration (« Déduit de l'abonnement ») et retirée du solde dû ; une demande de virement ouverte bloque la déduction et inversement (jamais les deux sur le même argent). Test : le même euro ne peut être ni viré ni déduit deux fois.
  - **Déjà dans le code depuis le 25 nov.** (vérifié le 22 déc.) : `api/_lib/parrainage-regle.js` — 20 % de chaque facture payée, −10 % le 1er mois du filleul, « 1 semaine offerte », seuil virement 50 €, choix crédit (défaut, sans minimum) / virement ; tables de la migration 049 installées en prod, vides. L'autre agent se trompait en parlant d'« un mois offert ».
  - **Code de parrainage tapé à l'inscription** (Julien, 22 déc.) : aujourd'hui seulement par lien (`?parrain=CODE`, `/r/CODE`) ; ajouter un champ facultatif sur le formulaire d'inscription.
  - Chantier lancé le 22 déc. (branche `claude/parrainage-julien-22dec`) : champ code à l'inscription, plus d'IBAN, refus serveur d'un 2e « Versé », tuile « Dû aux parrains » dans l'Administration.
  - Tests qui échouent avant : double clic sur « J'ai versé », deux onglets en même temps, demande en double, montant supérieur au solde. Le code de parrainage de la conversation B (« un mois offert ») est à corriger.

> « je veux dans les stat admin l'argent que je dois a mes parrains »

Dans les statistiques de l'Administration (onglet admin, propriétaire seul), il faut une ligne ou une tuile **« Dû aux parrains »** :
- le montant total à verser ;
- le détail par parrain (identifiant, filleuls payants, montant, déjà versé, reste dû) ;
- le manque nommé si un paiement n'est pas sûr (« au moins … »).

**VRM ne déplace jamais d'argent tout seul** : les versements de parrainage sont faits à la main par Julien. VRM affiche ce qu'il doit, et un bouton « J'ai versé » sur SON clic note le versement.

⚠️ **À trancher avec lui** : la conversation B parle de « mois offerts », alors que Julien parle d'« argent que je dois ». Il faut vérifier dans la branche du parrainage si une récompense en argent existe. Sinon, on lui demande : « Ton parrain gagne un mois offert, ou de l'argent (combien par filleul payant) ? ».

---

## 1. Ce qui est EN LIGNE (vrm.center, `main` au 22 déc. 09:15 UTC)

`curl https://vrm.center/api/sante` ⇒ ok. `https://vrm.center/extension-version.json` ⇒ **5.747.0**.

Fusionné sur `main` les 21–22 déc. :

| PR | contenu |
|---|---|
| #2361 | codes de retrait hors ligne |
| #2340 | logo VRM, logos des sites, voyant de l'extension |
| #2347 | réglages des notifications (« Tes notifications », essai, une ligne « Ce que tu reçois ») |
| **#2378 train 7** (ext. 5.743.0) | trains 4 à 6 (#2313, #2367, #2368) ; #2369 accès serveur (migration 063 écrite, **pas appliquée**), `lignes-geste`, route automatismes, quota Gratuit 2 offres/jour ; abonnement-propre ; #2371 Kops tout capter ; #2375 Republier Leboncoin avec SES photos ; #2333 suite (un colis = une carte, rond `AnneauDelai`) ; #2370 ; correctif des bancs d'Achats (3 bancs réécrits à la règle « un n° de suivi = une carte ») |
| **#2392 train ext 8** (ext. **5.747.0**) | onglet Achats de l'extension (#2386), vente ↔ achat Kops (#2389) |
| **#2383 train app 3** | trains app 1 et 2b : #2321, #2323 codes anti-robot, #2352 accès du payeur, #2328 vendu ailleurs, #2338 eBay refait, #2344 onglet Vinted, #2345 Relier, #2355 e-mails rangés, #2363 À envoyer « — », #2359, #2364 Argent « pas encore calculé », #2360 Qui numérote, #2337 annonce déjà en ligne, #2327 étiquetage, #2332 e-mails sans « C'est à moi », #2373 Pilotage + galerie d'animations, #2349 premiers pas 4 sites, #2372 démos animées ; plus le dictionnaire de démarrage allégé (57,8 Ko), le banc aujourdhui-portes réparé, **#2377 fête du robot**, **scanner de colis**, **#2380 bouton plein rayon 12**, #2385 scanner filigrane |

---

## 2. Ce qui est PRÊT mais PAS en ligne : à mettre dans le prochain train

Vérifié le 22 déc. : chaque branche ci-dessous est en avance sur `main`, donc pas encore fusionnée.

### 2.1 Prochain train EXTENSION (version au-dessus de la plus haute servie ; aujourd'hui 5.747, B prépare 5.750 / 5.754)

| branche | tête | contenu | état |
|---|---|---|---|
| `claude/email-colis-livre-21dec` | ee9e88cce2 | l'e-mail Vinted « Ton colis a été livré » n'est **plus jamais** une preuve d'arrivée (décision de Julien) | prêt, audit `audit-vinted-livre-code` 54 vérifs, rouge sur l'ancien code et sous 4 mutations |
| #2381 `claude/kops-retours-21dec` | 81766cdef0 | Kops : retours à faire (date LUE), litiges, catégories et masquées des messages, bordereau de retour imprimable par compte acheteur | prêt ; poser la capacité `kopsretours` et monter la version |
| `claude/kops-retours-design-21dec` | 29f7be8706 | design de la précédente : plus de capsules blanches dans Messages · Kops, « Lu sur Kops » sur une simple ligne, rond 36 px | approuvé |
| `claude/achats-design-21dec` | 8d248cedf6 | refonte des cartes « À retirer » (code en grand, rond 36 px avec les jours dedans, photo par identité seulement, statuts en tuiles + diode au téléphone ET à l'ordinateur, « Retiré » 44 px) | captures approuvées ; base #2333, vraie fusion |
| `claude/apercu-tout-flou-21dec` | 88a510d029 | sans VRM complet (Gratuit, Extension, impayé) : **aucune** donnée réelle lisible, rangs 1 à 3 compris ; compteurs cachés | prêt. Exception gardée : un **ancien abonné** voit encore SES données d'avant la fin de son abonnement (décision de Julien du 20 déc., promise dans les CGV) |
| `claude/achats-suivi-c2-21dec` | c8a2d79649 | banc achats-suivi-complet C2 sans « Transporteur inconnu » | **pas prouvé** : le banc ne trouve plus ses rangées depuis la refonte d'Achats ; refaire ses données d'essai |
| commit Q4 de `claude/kops-tout-21dec` (après 7045d0e519) | — | banc achats-kops-point au téléphone | à prendre |

### 2.2 Prochain train APP

| PR / branche | contenu | état |
|---|---|---|
| **#2384** `claude/arrivees-mouvement-21dec` (contient #2342) | surbrillance du « jamais vu » : teinte + « Nouveau » jusqu'à ce que la rangée soit VUE (≥ 50 % visible ~1 s, ou touchée), synchronisée entre appareils (`vrm_nonvus`), badge d'onglet, première installation silencieuse, animations Kops | captures 390 approuvées ; banc `arrivees-nonvus` 38/0, rouge sur main et sous 2 mutations ; le rouge `publier-article` « A. extension connectée » est instable ailleurs aussi |
| **#2379** `claude/argent-tuiles-21dec` + **#2348** | Argent : tuiles, Statistiques plus calmes | **3 retouches demandées, pas faites** : les 5 rubriques de Statistiques en grille alignée à gauche (3 + 2), retirer le « ces 30 derniers jours » répété sous « En bref », retirer le titre « Ventes » en double dans la carte. Vérifier `journee-stats` (rouge sur Ma journée : est-ce aussi sur `main` ?). L'agent s'est arrêté (limite). |
| #2382 marques à plusieurs mots | plus de « New » seul à côté de « New Balance » | normalement fusionnée dans #2383 : **vérifier** ; si elle est encore ouverte, la fermer comme contenue |
| #2387 `claude/nouvel-article-21dec` | Nouvel article guidé pas à pas | conversation B, « pour le prochain train app » |

### 2.3 PR ouvertes de la conversation B (22 déc.) : à reprendre

- **#2395** `claude/automatismes-perso-21dec` : train ext 10, relance après une offre acceptée, règles par compte. C'est sans doute le début des « règles d'offres par annonce ».
- **#2394** `claude/publier-refonte-21dec` : Publier refait (guidé, en direct, ext. 5.750), plus Publier en série.
- **#2390** `claude/ext-offres-21dec` : train ext 9, messages, cartes, robot (5.754.0).
- **#2388** `claude/offres-finales-21dec` : « Offres finales : Gratuit / Extension 10 € / Tout VRM 20 € ». ⚠️ **Prix à confirmer**, voir §3.
- **#2391** `claude/premier-lancement-21dec` : premier lancement guidé (« Étape N sur 4 »), libérer une place de compte.
- **#2393** `claude/emails-signaler-21dec` : e-mails d'abonnement, « Signaler un problème » avec capture, pseudos.
- La branche du **parrainage** : la chercher (`gh api repos/julatace/cancale-v67/branches`, mots « parrain », « referral »). Elle n'a peut-être pas encore de PR.

Ordre des trains d'extension : **par numéro de version**, une version publiée ne change jamais de contenu (`audit-extension-zip`).

### 2.4 Anciennes PR ouvertes (avant le 20 déc.)

#2317, #2103, #2014, #2142, #2298, #2290, #2301, #2287, #2214, #2167, #2158, #2190, #2165, #2160, #2176, #2180, #2173, #2172, #2155, #2154, #2153, #2159, #2042, #2016. Ainsi que #2353, #2362, #2343, #2342, #2333, #2371, #2375, plusieurs déjà contenues dans les trains.

Pour chacune, comparer avec `main` (`gh api repos/julatace/cancale-v67/compare/main...<branche> --jq .ahead_by`) :
- 0 ou déjà contenue ⇒ fermer avec la mention « contenue dans le train … » ;
- sinon, juger si elle sert encore. Plusieurs portent « attendre l'OK de Julien » (#2290 style « Mes chiffres », #2190 « ne pas fusionner »).

---

## 3. Les offres et les prix

> ✅ **Réglé par la vidéo de la conversation B (22 déc.)** : la dernière grille validée par Julien est **Gratuit 0 € · Extension 10 €/mois (100 €/an) · Tout VRM 20 €/mois (200 €/an)**, soit 4 prix Stripe. La formule à 15 € a disparu (une carte qui en parle encore est un défaut à corriger). Kops, V-Tools et Souk sont réservés à Tout VRM 20 €. Les migrations 062 (stats), 063 et 064 (offres) attendent l'accord de Julien. Détail : `2026-12-22-conversation-B-video.md` §1 et §9. Ce qui suit est l'historique.

- **Conversation A, 20–21 déc.** (mot pour mot dans l'annexe : « C'est après, à partir de 15 euros, quand on a ça ») :

  | formule | prix | ce qu'elle donne |
  |---|---|---|
  | **Gratuit** | 0 € | VRM s'ouvre mais **tout est flouté** (Aujourd'hui compris) et aucune capture n'est écrite dans VRM. L'extension fait les messages aux favoris, la republication et des automatismes limités, avec **2 offres acceptées seules par jour**. |
  | **Extension** | 10 € | VRM flouté, ni ventes ni achats ; quotas plus grands. |
  | **Une plateforme** | 15 € | VRM complet sur une plateforme. |
  | **Tout** | 20 € | VRM complet sur toutes les plateformes. |

  L'écran Automatismes reste visible et réglable pour Gratuit et Extension. « 5 achats reliés » est retiré du Gratuit. La règle serveur est dans `api/_lib/plan-regle.js` et la migration 063 (**pas appliquée**, geste de Julien plus tard, pas à pas dans `2026-12-20-offres-10-15-20.md`).
- **Conversation B, 21–22 déc.** :
  - « les tests de l'app sont passés aux prix 20 € / 25 € » ;
  - la PR #2388 porte « Gratuit / Extension 10 € / Tout VRM 20 € ».
- **`CLAUDE.md` §3 (19 déc.)** : Solo 20 € (une plateforme) / Pro 25 € (toutes).

⇒ **Ne rien fusionner qui change un prix avant d'avoir montré à Julien les trois versions et obtenu SA réponse en une phrase.** Les 4 prix Stripe (geste de Julien) dépendent de cette réponse.

---

## 4. Toutes les décisions de Julien à respecter (20–22 déc.)

Elles complètent `CLAUDE.md` §2–§5 et `2026-12-21-passation-generale.md` §2–§3. Chaque citation est dans l'annexe des messages.

### Design (« comme Vintex », jetons `src/natif/jetons.css`, skill `vrm-design`)

- **Aucune pastille blanche ni capsule arrondie.** Une sélection = une tuile un peu plus claire (rayon 10–12) avec **une** diode de 6 px.
- **Un seul bouton plein par écran**, rayon 12. Une sélection n'a jamais le style plein.
- Vert = hausse seule. Rouge = doublon de N° seul. Pas d'orange, pas de violet.
- Jamais le même nombre ni la même phrase deux fois sur un écran. **Jamais un texte important coupé** : il passe à la ligne ou rapetisse, mais ne se coupe pas.
- Une phrase visible par bloc (8 mots au plus) ; le reste va sous « Pourquoi ? ».
- On dit « article », jamais « paire ».
- **Reste à passer en tuiles + diode** (relevé le 21 déc.) :
  - Annonces « En ligne 25 / Brouillons / Toutes » ;
  - Messages « Toutes / Offres / Non lues » hors Kops ;
  - le sélecteur « Photos · Liste » d'Achats à l'ordinateur ;
  - la puce des sites de Ventes au téléphone (rayon 14 au lieu de 10, banc puces-egales P1) ;
  - le bouton « Relier mon compte eBay », qui n'a pas l'encre du bouton plein (banc bouton-plein B3).

  À faire écran par écran, avec un banc qui échoue avant.

### Achats et colis

- **Un colis = une carte.** L'achat Vinted et les e-mails ne sont reliés que si le **n° de suivi est EXACTEMENT le même** (`normaliserSuivi` : majuscules, sans espaces ni tirets). Sans n° de suivi, la carte ne montre **aucun article**. Jamais par titre, photo ou prix.
- Il n'y a pas de carte sans n° de suivi, sans code et sans QR (« je veux jamais que ça existe »). Jamais « Transporteur inconnu ».
- **Rond de délai « comme dans Kops »** : il se remplit jusqu'à la date limite **LUE**, pour les retraits (achats) ET les délais d'envoi (ventes). Une estimation est en pointillés, marquée « ≈ », plafonnée à 85 %. Sans date lue, pas de rond.
- **L'e-mail Vinted « Ton colis a été livré » ne compte jamais comme une arrivée** : il a causé des erreurs et ne donne pas de transporteur. Seuls les vrais e-mails avec le code font foi. L'e-mail est gardé, sans effet.
- Kops `ready_for_pickup` ⇒ « À retirer ».
- Les codes de retrait restent **toujours** visibles hors ligne. Le mode relais est mis de côté.

### Kops

- Kops sert **seulement à capter des données** : achats, messages, comptes, points relais, retours et bordereaux de retour. « On capte absolument tout de Kops. »
- Aucune animation de vente pour Kops ; mais animations d'arrivée des données captées, comme les autres.

### Robot et animations

- **Fête du robot** à chaque vente prouvée : il fait le tour de l'écran, saute, explose en confettis (sans vert), et « +N ventes » apparaît en tuile. « C'est parfait. Nickel. » Interrupteur dans Réglages, clé `vrm_ventes_fetees`.
- Pas de robot « inquiet ».
- **Pas de résumé du matin** (« les résumés comme ça c'est de la merde ») ; seul le résumé du dimanche, qui existe déjà.
- **Surbrillance** de toute donnée nouvelle jamais vue (compte, achat, vente, message…) jusqu'à ce qu'elle soit vue (#2384).

### Offres et automatismes

- Acceptation automatique des offres ≥ prix mini, avec message (déjà autorisée, `CLAUDE.md` §3).
- Les règles par annonce (§0.1) sont lancées par B.
- Gratuit : 2 offres acceptées seules par jour.

### E-mails

Plus de « C'est à moi ». Une adresse de transfert par utilisateur, et c'est elle qui décide à qui va l'e-mail.

### Divers

- Apple Wallet : pas maintenant.
- Le scanner de colis existe depuis le 15 nov. Il a été amélioré : correspondance exacte du code entier, « Aucun colis connu avec ce numéro » + Copier, fonctionnement hors ligne une fois l'app ouverte.
- Le dépôt reste public pour l'instant.
- Le mode équipe est « Bientôt ».

---

## 5. Questions ouvertes à Julien (lui poser une à une, avec boutons)

1. ~~Prix~~ : réglé, 10 / 20 (§3).
2. ~~Parrainage~~ : réglé, un mois offert (§0.2).
3. L'autre e-mail Vinted, « Commande mise à jour… Ton colis a été livré dans le Point Relais » (`api/_lib/achat-arrive-relais.js`, relié par la conversation), compte encore comme une arrivée. Même décision que pour « Ton colis a été livré » ?
4. Le colis Vinted Go du 18 déc. n'a que l'e-mail « livré » comme preuve et compte encore dans « À retirer ». Le retirer demande une écriture SQL ponctuelle, **avec son accord**.
5. **Messages Kops** : capter le texte complet, ou garder l'aperçu seul ? `audit-kops-capte` interdit aujourd'hui les corps de message ; ne pas l'affaiblir sans son « oui ».
6. Démarrage de l'app sans réseau : elle reste sur l'écran de chargement. À traiter ?
7. La note URSSAF sous l'ancienne rangée « Rappels » a été perdue au repli des notifications. La remettre ?

---

## 6. Gestes attendus de Julien

- Installer l'extension **5.747.0** : remplacer le dossier et cliquer ⟳ dans CHAQUE Chrome. Pour Orion, `VRM-Orion-dossier.zip`. Garder un onglet vinted.fr ouvert. Il était encore en 5.693 le 21 déc. : la capture Kops par noms de champs ne marche qu'après la mise à jour.
- **Ne pas appliquer la migration 063** pour l'instant.
- Remplir `public/legal/editeur.js` (téléphone, médiateur) et `src/contact.js`.
- Stripe : les prix (une fois §3 tranché), les clés, le mode réel.
- Chrome Web Store (`docs/web-store/LISEZMOI.md`).
- Supabase : les 12 modèles d'e-mails et leurs sujets.
- Script Gmail + `EMAIL_INBOUND_SECRET`.
- Ouvrir « Mes annonces » sur chaque compte Leboncoin, et les pages Vestiaire.
- « Ma facture » (Argent → Factures).

---

## 7. Comment travailler (leçons de cette session)

- **Trains** :
  - une seule PR par lot, et une seule CI (2 à 3 h, la file est saturée) ;
  - **aucun auteur ne fusionne seul sur `main`** : deux fusions isolées ont relancé les trains le 21 déc. ;
  - le premier train vert fusionne, l'autre fait un vrai `git merge origin/main` ;
  - pousser en `[skip ci]` tant que ce n'est pas prêt ;
  - pour les jobs bloquants, voir ci-dessous.
- **Jobs bloquants** : Construire, Audits 1–3, Bancs principaux 1–3, écrans, regles, comptes-et-reception. WebKit, Vitesse et « App + vraie extension » ne sont pas bloquants.
- **Conflits habituels** :
  - `CLAUDE.md` §9 : garder les deux côtés ; le fichier doit rester < 60 000 octets, donc déplacer mot pour mot la plus vieille ligne vers `historique-divers.md` ;
  - `src/nouveautes.js` et `src/nouveautesLangues.js` ;
  - les fichiers de langue ;
  - `src/usage/boutons.js`, à régénérer.
- **Disque** : surveiller `df -h /`. Un build à la fois, jamais pendant des bancs : un build tué donne un dist vide, donc de faux rouges. Retirer les copies de travail poussées et propres.
- **Captures** : les regarder avant d'approuver, et montrer à Julien celles qui sont visuelles (390 sombre d'abord).
- **Limites** :
  - la limite hebdomadaire est partagée par tous les agents : en lancer peu, avec des consignes courtes et précises ;
  - les agents locaux meurent avec la conversation ;
  - tout pousser à chaque commit.
- Julien a autorisé l'annulation des passages de CI **redondants** seulement.

## 8. Interdits (rappel, détail dans `CLAUDE.md`)

- **Données et argent** :
  - aucune écriture en base de production sans Julien ; en lecture, toujours des projections, jamais `select=data` sur une ligne lourde ;
  - VRM ne déplace jamais d'argent seul ; les versements de parrainage se font à la main ;
  - sur eBay, VRM n'achète jamais d'étiquette et ne pose jamais « livraison gratuite ».
- **Identité et numéros** :
  - jamais d'identité par ressemblance ni par élimination ; une suggestion peut se servir de la ressemblance, c'est SON toucher qui relie ;
  - un N° n'est jamais réattribué.
- **Vinted et l'extension** :
  - jamais de suppression d'annonce Vinted sans SON toucher ;
  - l'arrêt au captcha n'est pas négociable : pas de masquage d'`isTrusted`, pas de CDP, pas de souris inventée, pas de proxy ni d'IP par compte.
- **Clés et secrets** :
  - aucune clé IA (`CLAUDE.md` §2.9) ;
  - jamais de secret collé dans la conversation ; les clés vont dans GitHub, Vercel ou Supabase.
- **Dépôt public** :
  - jamais de vraie donnée dedans : captures et PDF de Julien (`/root/.claude/uploads/`, `livraison/`), noms d'acheteurs, n° de suivi, codes ;
  - pas de faille non corrigée décrite dans le dépôt ; des messages de commit neutres.
- **Process** :
  - `factures-auto.yml` et pg_cron `vrm-factures` restent éteints ;
  - ne jamais affaiblir un contrôle ni relever un plafond ; toujours une vraie fusion, jamais `-s ours` ;
  - pas d'identifiant de modèle dans les commits ;
  - si le mode auto bloque une action, la demander à Julien, jamais la contourner par un autre agent ;
  - ne jamais reproposer un refus de `CLAUDE.md` §3.

## 9. Plan conseillé pour l'agent suivant

1. Lire `CLAUDE.md`, puis ce fichier.
2. Vérifier la production : `curl -s https://vrm.center/api/sante` et `extension-version.json`.
3. **Vérifier d'abord que l'Administration s'ouvre sur son compte principal** : il ne la voyait pas (conversation B, §2 du relevé vidéo).
4. Bâtir le **train extension suivant** dans l'ordre des versions : les PR de B (#2390 5.754, #2394 5.750, #2395) puis les branches du §2.1. Une seule version, la plus haute.
5. Bâtir le **train app suivant** : #2384, puis #2379 + #2348 après les 3 retouches, puis #2387, puis #2391 et #2393 si approuvées.
6. Ajouter **« Dû aux parrains »** dans les statistiques de l'Administration (§0.2).
7. Finir les règles d'offres par annonce et le parrainage (§0.1), avec captures à Julien.
8. Passer les dernières capsules blanches en tuiles + diode (§4 Design).
9. Trier les vieilles PR (§2.4).
10. Après chaque mise en ligne : `/api/sante`, puis donner à Julien les zips de l'extension avec un pas-à-pas court.

---

## 10. Reprise du 22 déc. (après la vidéo) : le travail laissé par la conversation B

La conversation B a laissé des branches poussées les 21 et 22 déc. au matin, **sans PR**. Relevé du 22 déc. à 10 h 30 UTC, avec le nombre de commits en avance sur main :

- **déjà dans `claude/train-app-4-22dec`** (39 commits, train commencé par B : main d'aujourd'hui, porte-entete-argent, qa-matrice, nouveautes, robot-unique, securite) ;
- **pas encore dedans** :

| branche | contenu |
|---|---|
| emails-support-22dec (28) | e-mails VRM, support |
| design-final-22dec (106) | passage de design (badges de comptes, bouton plein 12 px…) |
| detecteur-vinted-22dec (2) | vigie « Vinted a changé ? », touche l'extension |
| abonnement-bout-en-bout-22dec (28) | banc du cycle Stripe, six défauts |
| erreurs-rgpd-22dec (2) | Erreurs récentes (Administration), export RGPD |
| niveau-revolut-21dec (16) | menu Filtres unique |
| extension-vinted-parfaite-22dec (2) | republication, chemin formulaire retiré |
| vinted-seul-22dec (26) | lancement Vinted seul (`plateformesOuvertes`) |
| securite-rls-22dec (3) | sécurité RLS |
| messages-favoris-21dec (28) | un seul signal par rangée |
| parametres-clairs-21dec (11) | Paramètres clairs |
| retraits-21dec (24) | retraits |
| vtools-souk-21dec (6) | V-Tools / Souk (5.753) |
| numeros-achats-21dec (27) | Achats, titres sur 2 lignes |
| landing-seo-21dec (24) | site public, SEO |

**Lancé le 22 déc. (conversation A, agents)** :
- **Train app 4** : finir `claude/train-app-4-22dec` avec toutes les branches app ci-dessus et #2384, #2387, #2391, #2393, puis le mettre en ligne.
- **Train ext 11** (`claude/train-ext-11-22dec`, version ≥ 5.756) : #2394, #2390, #2395, vtools-souk, extension-vinted-parfaite, detecteur-vinted et les branches du §2.1.
- **Administration visible** (`claude/admin-visible-22dec`) : la base dit bien que son compte principal est propriétaire (`vrm_reglages.proprietaire`, vérifié en lecture). Il faut trouver pourquoi l'app ne l'affiche pas, ajouter des réessais, et mettre l'entrée « Administration » dans le menu des trois petits points.
- **Parrainage** (`claude/parrainage-julien-22dec`) : champ code à l'inscription, plus d'IBAN, refus d'un 2e « Versé », tuile « Dû aux parrains ».

Vérifier l'état de chacun sur GitHub avant de continuer.

### 10.1 Chantiers lancés le 22 déc. vers 11 h UTC (« lance tout »)

| branche | chantier |
|---|---|
| claude/cloud-annonces-22dec | cloud d'annonces et remise en vente |
| claude/publication-programmee-22dec | défauts de Publier en série et publication programmée (part de #2394) |
| claude/hors-ligne-22dec | app sans réseau |
| claude/recherche-unique-22dec | une seule recherche (⌘K) |
| claude/stock-rapide-22dec | Stock fluide à 3 000 articles |
| claude/ia-categories-22dec | IA de Chrome pour catégorie, sous-catégorie, marque, taille et état |
| claude/admin-stats-22dec | Administration à onglets : toutes les statistiques, coûts et simulateur, entonnoir, données, question après une semaine |
| claude/lancement-secours-22dec | mode secours, guide des sauvegardes et de la restauration, checklist du lancement, journée de test, aide |
| claude/bilan-vacances-22dec | bilan du mois partageable, mode vacances, import d'annonces, notifications |
| claude/accueil-iphone-22dec | vidéo de 30 s sur l'accueil, défauts de la page des tarifs, installation iPhone, gestes à une main |

- **Offres** : `offres-finales-21dec` (extension 5.760, déjà sûre sans 063/064) et les branches qui l'ont fusionnée (`emails-support-22dec`, `premier-lancement-21dec`) passent dans le **train ext 11**, qui sort donc en 5.761 ou plus.
- **Noms des concurrents** : `audit-sans-concurrents.cjs` élargi dans `extension-vinted-parfaite-22dec` (train ext 11).
- **Pas fait** : les conseils du TikTokeur. Le lien vm.tiktok.com n'est pas joignable depuis le conteneur ; il faut que Julien colle le texte ou une capture.

## 11. Décisions de Julien, 22 déc. après-midi

- **Messages** : le point = « Nouveau » seulement ; non lu = gras (branche `nouveau-fin-22dec`, confiée au train app 5).
- **Historique du dépôt** : Julien AUTORISE la réécriture de l'historique pour retirer définitivement le fichier d'image signalé par l'audit (A-section de `2026-12-22-audit-complet.md`). À faire **quand plus aucun train ni agent n'écrit** (après les trains du jour) : `git filter-repo --path <fichier> --invert-paths` sur TOUTES les branches, poussée forcée de chaque branche, puis demande à GitHub de purger les références des PR (seul le propriétaire du dépôt peut l'envoyer : préparer le texte pour Julien). Avant : retirer le fichier de `main` par un commit normal (fait dans le train app 4).
- **Offre IA** : Tout VRM 20 € = 25 annonces + 500 réponses d'IA en ligne / mois ; Illimité 25 € (nouveau plan `illimite`, plafond caché 2 000 / 20 000) ; plus de packs ; rien pendant l'essai ; IA de Chrome gratuite partout (`pack-ia-22dec`, `2026-12-22-ia-en-ligne.md`).
- **IA des messages** : négociation par paliers (jamais de refus sec par défaut, jamais sous le plancher, « ce sera mon minimum »), mémoire par vendeur, mode essai d'abord (`ia-reponses-22dec`).
- **IA annoncée « sur ordinateur, avec Chrome, pas sur téléphone »** ; photos (détourage, retouche) partout.
- **Bordereaux** : jamais de recto-verso (`sans-recto-verso-22dec`).

## §12 — Décisions de l'après-midi du 22 déc.

Ce qui suit complète le §11. En cas de désaccord, le §12 gagne (il est plus récent).

### Offres
- Quatre offres : **Gratuit** 0 € ; **Extension** 10 € ; **Tout VRM** 20 € ; **Illimité** 25 €.
- **Extension 10 €** = l'extension Vinted et la base de l'app : bordereaux, ventes (SANS totaux), annonces. **Aucune IA** dans cette offre.
- **L'IA commence à Tout VRM 20 €.** Illimité 25 € sert les gros vendeurs.
- Le plafond caché de l'IA est à revoir : la simulation des coûts recommande **8 € par mois** au plus par vendeur.
- Le **watermark** (filigrane) n'existe qu'à 20 € et 25 €.
- La **numérotation du vendeur** est dans toutes les offres payantes : SKU reconnu, photo d'étiquette retirée, placement du numéro au choix.

### Comptes gratuits allégés
- Annonces actuelles seulement, sans historique.
- Pas de capture en continu : la lecture se fait seulement quand l'utilisateur ouvre l'app.
- Pas d'IA.
- Effacement après 3 mois sans activité, avec un e-mail avant. La tâche est écrite mais **éteinte** tant que Julien n'a pas donné son accord.
- Les quotas décidés le 21 déc. restent.

### Version test et version pour tous
- Une nouveauté sort d'abord « en test », pour les testeurs seulement.
- Julien la passe à tous par « Valider pour tous », dans Administration.
- L'extension de test est une extension à part.
- Les corrections de sécurité et de données partent directement à tous, sans passer par le test.

### eBay irréprochable
- Tout se fait côté serveur, sans extension.
- Publication automatique Vinted → eBay : réglage **éteint par défaut**. Le watermark se pose sur la copie eBay seulement. La catégorie eBay est vérifiée deux fois.
- L'IA sur eBay : réponses aux messages, offres aux observateurs, contre-offres, avec les mêmes planchers que partout. Pour les offres 20 € et 25 €, l'IA tourne en ligne même quand l'app est fermée.
- **eBay reste fermé** tant que Julien ne l'a pas validé.
- Le quota d'appels eBay est commun à tous les vendeurs : demander à eBay de l'augmenter **avant** d'ouvrir.

### URSSAF
- Pour les comptes PRO, les plateformes prélèvent déjà une partie (précompte). À vérifier sur les sources officielles avant de l'afficher.
- L'écran dira « déjà payé » et « reste à déclarer ».

### E-mails
- L'IA ne sert de lecture de secours que pour une **forme d'e-mail nouvelle**. Une valeur lue par l'IA n'est gardée que si elle se trouve telle quelle dans le texte ; sinon elle est rejetée.
- L'IA seule ne décide **jamais** d'une identité (quel article, quelle vente).
- Une forme qui revient devient un gabarit, donc une règle sans IA.
- Les alertes de cohérence sont dites une seule fois.
- **Fausse panne du 22 déc.** : un e-mail non signé était rejeté en boucle, et la santé affichait une panne. Correctif : PR #2399 (l'e-mail va en quarantaine neutre ; la santé dit « un e-mail à réessayer »).

### Retraits de colis
- Afficher le lieu exact : commerce ou casier, adresse, horaires, bouton « Itinéraire ».
- Lire le vrai point et la vraie date chez le transporteur ; s'ils diffèrent de l'e-mail, l'écart est dit.

### Divers
- **Mode vacances** : au retour, relance des favoris.
- **Filigrane** : mesurer ce que la recompression des photos par Vinted lui fait.
- **Bordereaux** : toujours sur une seule face.

### Parrainage
- Le parrain reçoit 20 % de ce que le filleul a payé.
- Le filleul a −10 % sur son premier mois (**à reconfirmer par Julien**).
- Statistiques et notifications pour le parrain.

### Simulation des coûts
- Fichier de travail : `scratchpad/simulation-couts.md` (hors dépôt).
- L'IA coûte quelques centimes par vendeur. Le gros poste, ce sont les comptes gratuits.
- Base de calcul : SASU, franchise de TVA, rémunération en dividendes. Le seuil de TVA serait atteint vers 212 abonnés.

### Refusé ou reporté aujourd'hui
- TikTok : plus tard, une fois l'app finie.
- « Quoi acheter », traduction d'annonce, voix du robot, recherche de prix sur Google, regroupement de deux ventes : refusés.
- Republication **automatique** des articles qui dorment : refusée.

### Administration
- L'Administration devient visible : route légère, entrée dans le Menu.
- Nouvel écran « Coûts et recettes ».

### Chantiers relancés
- Les chantiers arrêtés par erreur vers 16 h 20 UTC ont tous été relancés depuis leurs branches.
- La grande passation du matin a été comparée à l'état des branches : rien n'a été oublié.
