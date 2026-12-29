# Historique — favoris-messages

> Texte déplacé TEL QUEL depuis `CLAUDE.md` le 31 octobre 2026 (allègement du dossier : 1,36 Mo → moins de 60 Ko).
> Rien n'a été réécrit : les paragraphes gardent leur ordre d'origine. Le classement par thème est automatique (mots du titre) — en cas de doute, chercher par `grep` dans tous les `docs/passation/historique-*.md`.

> ⚠️⚠️ **2 novembre — MODE AUTOMATIQUE DES MESSAGES AUX FAVORIS (5.309.0), sa décision « Oui, mode auto », comme
> Vintex et Bleam** (branche `claude/favoris-auto`). Quand quelqu'un met une annonce en favori, VRM lui écrit tout seul son
> message enregistré (+ la vraie offre Vinted de ses réglages), sans clic. **Éteint par défaut** ; l'allumer passe par une
> confirmation qui dit le risque (« Vinted peut quand même voir ça comme un robot… aucune garantie ») et le serveur refuse
> l'allumage sans `confirme:true`. **Architecture (choisie, justifiée)** : on RÉUTILISE la route et la file existantes
> (`api/_lib/favoris.js`, `favoris-file.js`) — identité prouvée par `resoudreCiblesFavoris`, comparer-et-échanger sur la ligne
> neutre par UID, autorisation à usage unique consommée par l'extension, dédoublonnage article:personne. Un moteur dans
> l'extension (comme `autoAccepterOffres`) aurait dû recopier la preuve d'identité, la garde, la boîte et les quotas côté
> navigateur ; le serveur les a déjà, et les quotas DOIVENT vivre en base (plusieurs Chrome). Nouvelles actions de la route :
> `auto_regler` (réglages validés par `validerAutoFavoris`, `allumeLe` posé), `auto_stop` (éteint + annule le message pas
> parti), `auto` (un TOUR). Le tour (`tourAuto`) : 1) l'état de la file seule (`etatAuto` : éteint · pause · à vérifier ·
> occupé · hors horaires · quota heure · quota jour · espacement) — rien d'autre n'est lu s'il ne permet rien ; 2) captures
> projetées ; seuls les favoris arrivés APRÈS l'allumage et de moins de 3 jours sont résolus (jamais d'arriéré) ; 3) par
> favori : attente tirée au hasard (10–60 min par défaut, déterministe sur l'id, `attenteFavoriMs`, empreinte FNV + fmix32 —
> sans fmix 8 favoris voisins tiraient tous 16–17 min), identité prouvée sinon SAUTÉ et journalisé (il ne bloque pas les
> autres), couple déjà traité ⇒ jamais, personne contactée < 30 j (tous articles) ⇒ jamais ; 4) la paire : dressing
> `harvest_{uid}_listings` COMPLET (`total_entries`) de moins de 24 h (réservée `is_reserved`, vendue, fermée, en pause
> `is_hidden`, absente ⇒ sautée) + garde `vinted_offres_garde` (`gardeRefuse` : absente/incomplète/périmée ⇒ RIEN ;
> vendue ailleurs ⇒ sautée) ; 5) aucune conversation avec cette personne : boîte `harvest_{uid}_inbox` lue < 24 h, puis
> `data->payload->conversations=cs.[{"opposite_user":{"id":N}}]` (mesuré en lecture seule sur sa base : `opposite_user.id`
> est un NOMBRE, l'inclusion répond vrai/faux comme attendu) et `harvest_{uid}_conv_*` par `opposite_user->>id` ; 6) le
> comparer-et-échanger revérifie tout (`ajouterAuto`) et pose AU PLUS un message (`auto:true`, `lot:'auto'`). Le message part
> ensuite par le chemin existant (suivant → consommer → extension → terminer). Quotas côté SERVEUR (`autoEnvois` dans la
> ligne neutre, comptés à la réservation) : 30/24 h glissantes et 12/h par défaut, réglables (≤ 50 / ≤ 20), montée
> progressive 10/j la 1re semaine, 20 la 2e (`limiteJourAuto`), écart 3–12 min tiré au hasard entre deux messages auto
> (`ecartAutoMs`), EN PLUS du plafond d'actions de l'extension (50/h, réserve 5 — non touché). Horaires 9 h–21 h heure de
> Paris (`Intl`, été/hiver) et jours au choix ; une réservation auto qui trouve le mode éteint/en pause/hors horaires est
> annulée sans rien envoyer. **Pause 24 h** (`pauseAutoJusqua` dans la ligne neutre, tous propriétaires) sur `pause_vinted`,
> `vinted_frein` (429/403) ou `vinted_robot` (captcha, datadome, « automat », « robot », « unusual activity »…). **Extension
> 5.309.0** (`freinFavoriAuto`, capacité `favorisauto`) : un message `auto` n'écrit RIEN dans une conversation qui porte déjà
> UN message, même système (`conversation_existante`, résultat certain `ignore`) ; chaque réponse de Vinted passe par
> `freinFavoriAuto` ; elle rend `ecrits` (écritures parties). Le serveur refuse l'autorisation d'un message auto à une
> extension < 5.309 (`version5309`). **App** : `src/PiloteFavorisAuto.jsx` monté dans AppCoeur (VRM ouvert dans un onglet de
> l'ordinateur suffit, écran Messages pas exigé ; onglet en arrière-plan compris), un tour toutes les 2–5 min au hasard pour
> les comptes allumés (relus toutes les 30 min) ; `src/ModeAutoFavoris.jsx` dans Messages → Favoris reçus : état en une
> phrase, compteurs 24 h / heure, réglages, Stop, journal (à qui, quand, ou pourquoi un favori a été sauté). La traduction du
> résultat de l'extension est UNE fonction (`traduireResultatFavori`, src/favorisProgression.js) pour le clic et l'auto.
> **Ajout de Julien (2 nov., 13 h) : « il doit pouvoir régler tous les problèmes lui-même, ou demander s'il en a un »** :
> jamais de boucle — un refus AVANT toute écriture (`ecrits:0`, onglet absent, compte, extension…) laisse UN second essai
> (`AUTO_ESSAIS` = 2), puis `essais_epuises` au journal et on passe au suivant ; un message prêt alors que l'extension ne
> peut pas l'envoyer n'est même pas posé (aucun essai gâché). Quand un geste de Julien débloque (`DEMANDES_AUTO` : ouvrir un
> favori depuis la cloche, onglet vinted.fr sur ce compte, bon compte, recharger/installer l'extension, reconnecter,
> rouvrir dressing/messagerie/cloche, enregistrer le message, vérifier un envoi incertain, ouvrir Annonces pour la garde),
> VRM le DEMANDE : `g.auto.demande` dans la ligne neutre, affichée « À faire : … » en ambre, notification push UNE fois par
> demande (catégorie `favoris`) ; elle tombe d'elle-même quand un message repart. **Preuves** : `scripts/audit-favoris-auto.cjs`
> (54 contrôles, EXÉCUTE la vraie route `api/compte.js` sur une fausse base à état qui applique projections et filtres
> `cs.`/`->>`, et le vrai `background.js` par `_fond-vm`) ; `--prouve --avant f540d439` (base de la branche) : 11 rouges sur
> le code d'avant, 20 mutations toutes rouges (éteint, pause, horaires, montée, 30 j, couple, attente, conversation existante,
> garde, dressing, réservée, frein, vieille extension, extension × 2, boucle, extension absente, demande répétée, arrêt
> muet). Verts : tests favoris (13 fichiers), `audit-favoris-vintex` 17, `-ecritures`, `-autres-comptes`, `audit-coherence`,
> `audit-extension-zip`, `audit-fonctions-api` (12 fonctions, aucune ajoutée), `audit-moteur-offres` 24, `audit-offres-garde`
> 25, `audit-exec` 21. Écran rendu dans Chromium à 390 px (éteint, confirmation, allumé avec demande et journal, Stop) :
> aucune erreur, aucune largeur en trop. ⚠️ Non vérifié ici : `npm run build` (vite absent ; esbuild compile tout sauf trois
> dépendances tierces absentes), `web-push` remplacé par un bouchon LOCAL non commité pour charger la route, aucun envoi réel
> sur Vinted (forme de la réponse de création avec messages d'un fil ancien jamais vue : la garde `conversation_existante`
> lit `messages`, `message_count`, `total_messages`, `has_more`). **Geste de Julien** : installer la 5.309, ouvrir UN favori
> depuis la cloche de Vinted sur chaque compte (prouver le lien), garder VRM et un onglet vinted.fr ouverts, enregistrer son
> message, puis Messages → Favoris reçus → Mode automatique → Régler et allumer.

> ⚠️⚠️ **29 octobre — LEBONCOIN COMME VINTED : capture juste, « à retirer » visible, Supprimer, Republier, favoris (5.288) :**
> Julien : « il n'y a plus que 2 annonces et VRM en a encore 8 », « j'ai vendu une paire sur Vinted et VRM ne m'a pas dit de
> la supprimer », « je veux pouvoir supprimer une annonce de Leboncoin », « trop brouillon… mêmes méthodes d'affichage que
> Vinted », « un outil de republication… exactement pareil », « les messages aux favoris » (Leboncoin SEULEMENT, rien côté
> Vinted), « enlève N° », « regarde l'onglet Messages ». **Mesuré (lecture seule)** : sa page « Mes annonces » ne charge plus
> `myads` mais `POST api/dashboard/v1/search` (filtre `owner.user_id`) — ses annonces passaient sans jamais DÉCIDER, une
> annonce supprimée/expirée ne sortait jamais ; la N°18 vendue sur Vinted le 18 oct. restait « en vente » sur Leboncoin (Ma
> journée ne comptait que les ventes marquées à la main, l'écran sautait un N° porté par une annonce Vinted encore
> « ouverte ») ; le bouton « Supprimer » de Leboncoin envoie `DELETE …/pintad/v1/public/manual/delete/ads {list_ids:[n]}`
> (vu dans `lbc_recon.envois` le 28 oct. 22:47). **Fait** : (1) une liste « Mes annonces » COMPLÈTE (requête sur lui seul,
> chaque annonce à lui, total atteint) sort ce qu'elle ne montre plus (`plusVueAt`, jamais « vendue ») ; une page partielle
> ne décide rien ; une suppression/pause faite sur leboncoin.fr (2xx) est vue et rangée. (2) `aRetirerDeLbcVinted` : vendue
> sur Vinted (transaction → annonce, prime sur l'état de l'annonce) ⇒ « à retirer de Leboncoin », par identité seulement
> (lien posé, réf VRM) ; écran Leboncoin + Ma journée ; l'app publie `lbc_a_retirer`, le logo VRM sur leboncoin.fr dit
> « c'est cette annonce ». (3) « Supprimer de Leboncoin » (`supprimeLbcDepuisApp`) : son clic + confirmation « sans retour »
> (rouge), confirmation exigée aussi par l'extension, compte Leboncoin de l'onglet vérifié, une à la fois, 10/h, adresse
> écrite en dur dans `lbc-inject.js` ; 2xx ⇒ supprimée, refus ⇒ « pas fait », silence ⇒ « je ne sais pas ». Pas de relais
> téléphone. (4) Ventes sans « N° » (il reste dans le tiroir), Mes annonces avec point d'état (en ligne · pause · plus vue ·
> vendue), « en ligne depuis », chiffres relevés (favoris, vues, messages ; jamais 0 pour un chiffre pas relevé) ; Messages à
> deux zones comme Vinted, une ligne par compte, le geste « connecte-toi une fois » dit UNE fois. Onglets : Ventes · Achats ·
> Annonces · Messages · Colis. (5) Republier (Choisir · Modifier · Republier) : supprimer (confirmé) → retirer la marque
> « publiée » → publier la fiche, attendre la confirmation de Leboncoin avant la suivante ; seulement quand la recréation
> passe les règles de la file ; un refus ou un doute arrête tout. (6) **Favoris : Leboncoin ne dit PAS QUI** — mesuré : seuls
> des NOMBRES (`stats/proxy/v2/classified/history/daily` : TotalFavorites, Views, TotalMessages ; `followme/v1/followers-number`
> = un compte d'abonnés ; `followme/v1/follower-targeting/eligibility` = `{eligible, reasonCode}`, geste natif jamais vu
> s'exécuter) ; aucune requête d'envoi aux favoris vue. ⇒ « ♡ Favoris reçus » montre le nombre par annonce en vente, « — »
> sans relevé, et dit que VRM n'écrit à personne. L'extension relève déjà chemins, formes et envois (jamais les valeurs).
> **Preuves** : `audit-lbc-mes-annonces` (14 rouges sur l'avant, 11 mutations), `audit-lbc-a-retirer` (9, 5/5),
> `audit-lbc-supprimer` (19, 8/8), bancs `lbc-pause`, `badge`, `lbc-supprimer` (16 rouges sur l'avant), `lbc-comme-vinted`
> (390/1512 ; 39 rouges sur l'avant, + « geste dit une fois » rouge sur l'avant). Extension **5.288.0** (5.282, 5.284, 5.285, 5.286 et 5.287 prises sur
> main), `EXT_CAPACITES.lbcsupprime` / `.lbcstats`. **Non mesuré** : le vrai leboncoin.fr (403 d'ici) — réponse réelle d'une
> suppression demandée par VRM, une liste « Mes annonces » de plusieurs pages, ce que fait le ciblage des abonnés.
> **Gestes de Julien** : installer la 5.288 (remplacer le dossier, puis ⟳ dans chaque Chrome) ; ouvrir « Mes annonces » sur
> CHACUN de ses comptes Leboncoin (la liste complète fait sortir les annonces disparues) ; pour un chiffre de favoris, ouvrir
> « Statistiques » de l'annonce ; s'il veut que VRM sache écrire à ses abonnés, utiliser UNE fois à la main le geste de
> Leboncoin qui cible les abonnés (s'il lui est proposé) : l'extension en relèvera la forme pour la passe suivante.
> **Revue (29 oct., soir)** — 11 défauts de deux relecteurs, tous reproduits puis corrigés : « Supprimer » à l'encre
> neutre (§7) ; la vente eBay ne désigne une annonce Leboncoin que par le lien ou la référence VRM (plus le « n15 » du
> titre), et pause/suppression ne sont proposées que sur une ligne reliée par identité ; Ma journée et le logo VRM lisent
> la MÊME preuve que l'écran (transaction seule — plus `vinted_annonces_email_sold`), rien avant l'arrivée des numéros,
> aucune ligne vide publiée ; « Voir » de Ma journée amène la paire à l'écran ; une suppression marquée (forgeable par la
> page) est levée au bout d'1 h par une capture ou une liste complète qui montre l'annonce vivante ; le cache du logo est
> lié au compte VRM ; Republier sur ordinateur sans extension dit la vraie cause ; Messages et « relevé » sans date ;
> identifiants réels retirés des audits. Preuves : banc `lbc-supprimer` **11 rouges** sur la branche d'avant, 6 sous
> mutation ; `lbc-comme-vinted` 4 ; `audit-lbc-mes-annonces` +3 contrôles (3 mutations neuves), `audit-lbc-a-retirer` +1.
> **Revue 2 (29 oct., nuit)** : (a) main a publié SA 5.287 (numéros des profils) — ce chantier passe en **5.288.0**
> (`lbcsupprime`/`lbcstats` à 5.288 : une 5.287 de main ne sait ni supprimer ni relever les chiffres) ; (b) « vendue sur
> eBay ⇒ à retirer de Leboncoin » : UNE règle (`aRetirerDeLbcEbay`, `numerosVendusEbay`) pour l'écran ET Ma journée —
> l'annonce reliée par identité a ses gestes, celle reliée seulement par la marque « publiée » RESTE listée sans geste
> (« retire-la toi-même », `data-lbc-ebay-sans-ident`) ; avant, l'écran la faisait disparaître pendant que Ma journée la
> comptait (« Voir » menait à un écran vide). Banc `lbc-supprimer` : 4 rouges sur la branche d'avant, 4 sous mutation
> (lignes sans identité retirées de l'écran).

> **29 octobre — MESSAGES : l'XT-6 qui « ne voulait pas s'enlever », « Retirer de la liste » ; plafond d'actions laissé à 50 :**
> Julien : « un message d'une XT-6 qui ne veut pas s'enlever, je veux que ça dégage » et « mets plus d'actions par heure sur
> chaque compte ». MESURÉ (lecture seule) : une conversation captée il y a six semaines porte une offre au statut 10 (« en
> attente ») sur une annonce qui n'est PLUS dans son dressing (lu en entier depuis) — la pastille et le tri « une offre passe
> devant » la gardaient en tête pour toujours. ⇒ Une RÈGLE, pas une exception : `annonceOffreEnVente` / `offreOuverte`
> (`src/offresVinted.js`, la même pour la liste et le fil, §11) — annonce absente d'une lecture COMPLÈTE (`total_entries`
> atteint, ou relecture publique complète, `lectureDressingComplete`) du dressing de CE compte, faite APRÈS l'offre ⇒ l'offre
> n'est plus « en attente » (ni pastille, ni filtre « Offres », ni tri en tête ; le fil dit « l'annonce n'est plus en vente »,
> sans Accepter). « Pas su » la GARDE : annonce à confirmer, masquée, brouillon, compte pas lu, lecture partielle ou antérieure
> à l'offre, offre sans date (`Number(null)` valait 0 : trouvé par l'audit). Mesuré : ses 12 dressings portent leur total.
> ⇒ Le geste « Retirer » dans le fil (`src/conversationsRetirees.js`, `vrm_conversations_retirees` synchronisée, identité compte
> + conversation) : elle sort de la liste et des non-lus de VRM, rien ne change sur Vinted, elle REVIENT dès qu'il s'y passe du
> nouveau (message, offre acceptée ou refusée — revue 3) ; « Les remettre » sous la liste. ⇒ **Plafond d'actions : ce chantier l'avait monté à 30/h ; une autre session
> l'a monté le même jour à 50/h sur la demande EXPLICITE de Julien (« comme Vintex », 5.283, voir plus bas) — cette décision
> gagne, le 30 est abandonné à la fusion, l'extension n'est pas touchée ici.** ⚠️ **vendeurx_k a été restreint 24 h le 29 oct.
> pour « activité automatisée » après une republication** : le plafond haut est SON choix, en connaissance de cause.
> Preuves : `audit-offre-annonce-partie.cjs` (28 ; `--prouve` 9/9), banc `messagerie.cjs` (XT-6, « pas su » des deux sortes,
> Retirer → remettre → revient sur une date plus récente, 390/1512) ; `audit-supprimees` charge `lectureDressingComplete`.
> ⚠️ Non mesuré : sa vraie conversation XT-6 dans l'app (données inventées à sa forme). **Geste de Julien** : une conversation
> dont il ne veut plus : l'ouvrir → « Retirer ».
> **Revue (29 oct., plus tard) — neuf constats, tous reproduits puis corrigés :** la règle ne juge QUE ses ventes
> (`side === 'seller'`, projeté dans `OFFRES_CONV_SELECT`) — une contre-offre reçue quand il ACHÈTE porte l'annonce du
> vendeur, elle était dite « plus en vente » et perdait Accepter (mesuré : `current_user_side` présent sur toutes les
> conversations à offre, 9 côté acheteur) ; la bulle de l'offre suit la règle (`offrePartieDuFil` : « Plus acceptable »,
> plus « En attente ») et « plus en vente » n'est dit qu'une fois (la bande d'état) ; le bloc porte le bouton « Retirer de
> la liste » (44 px) et l'en-tête garde le MOT « Retirer » sur téléphone ; pas de réponse rapide « toujours disponible »
> sous une annonce partie ; une conversation dont le dernier message est une offre close sort de « À répondre » ; le
> point « nouveau » de Messages suit le geste sans recharger (`msgNonLus`, `vrm:save`) ; plus de toast (il couvrait « La
> remettre » et redisait la ligne). Preuves : `audit-offre-annonce-partie.cjs` 36 (8 rouges sur la branche d'avant,
> `--prouve` 10/10), banc `messagerie.cjs` (contre-offre 311, bulle, une voix, bouton du bloc, À répondre, point).
> ⚠️ **Mesuré, pas corrigé** : aucune durée de vie d'une offre Vinted n'existe dans ses données (aucun champ d'expiration ;
> statuts vus : 10, 20, 30, 40) — une autre offre « en attente » du 12 août, sur une annonce TOUJOURS en ligne, reste en
> tête : à retirer à la main (« Retirer »). ⚠️ Le premier commit du chantier (f7214427) citait des identifiants réels dans
> un commentaire (retirés depuis) : **fusionner en squash**.
> **Revue 2 (29 oct., soir) — cinq défauts d'écran et de règle, reproduits puis corrigés :** (1) une recherche qui ne
> trouvait QUE la conversation retirée disait « Aucun résultat » ⇒ la ligne sous la liste dit « 1 conversation correspond
> à ta recherche, mais tu l'as retirée », avec « La remettre » ; (2) à 390 px « Retirer » coupait le nom du COMPTE dans
> l'en-tête du fil ⇒ le titre de la paire se coupe, le compte jamais (`.vrm-chat-head-compte`, `data-fil-compte`) ;
> (3) un fil d'offre dont l'annonce est partie portait deux fois le même geste ⇒ seul « Retirer de la liste » du bloc
> reste ; (4) la ligne « conversation retirée » était collée au bord du panneau ⇒ même marge que les lignes ; (5) une
> conversation retirée REVENAIT sans nouveau message quand le fil ouvert était plus récent que la boîte (sa propre
> réponse) ⇒ le geste garde la plus récente des deux dates (`majAuGeste`, une date future ignorée). Preuves :
> `audit-offre-annonce-partie.cjs` 41 (`--prouve` 12/12, dont `boite-seule` et `futur-retenu`), banc `messagerie.cjs`
> (recherche, compte lisible mesuré par une Range, un seul geste, marge) : rouges sur la branche d'avant, verts après.
> **Décidé pour lui** : une offre « en attente » sur une annonce TOUJOURS en ligne garde sa pastille et sa place en tête,
> quelle que soit son ancienneté (aucune expiration mesurée chez Vinted) — c'est « Retirer » qui la sort. Plafond :
> **50/h** (décision de main, « comme Vintex »), pas 30. **Geste de l'intégrateur : fusion en squash** (f7214427 porte
> deux identifiants réels dans son historique).
> **Revue 3 (30 oct.) — « elle revient dès qu'un nouveau message arrive » était FAUX :** MESURÉ (lecture seule) : la date
> de la boîte n'est pas celle du dernier message — Vinted la déplace quand une offre est acceptée ou refusée, ou sur un
> évènement du suivi, sans ajouter de message (224 conversations sur 871 dont la boîte est plus récente que le dernier
> message d'un fil capté APRÈS elle ; 149 où ce dernier message est l'offre, statut 20 ou 30) ; et la boîte ne porte aucun
> aperçu de message (`description` = le titre de l'annonce). Rien, à la seule lecture de la boîte, ne prouve qu'un message
> est arrivé ⇒ **décidé : la règle reste** (le sens sûr — une conversation retirée revient sur un doute, jamais un acheteur
> caché) et l'écran dit la vérité, d'une seule phrase (`RETOUR_CONVERSATION` / `phraseRetour`, §11) : « elle revient dès
> qu'il s'y passe du nouveau (un message, une offre acceptée ou refusée) » — titre du bouton, ligne sous la liste,
> recherche. L'XT-6 n'est pas touchée (son offre ne changera plus d'état). Preuves : `audit-offre-annonce-partie.cjs` 46
> (le cas mesuré : offre 22:34, Retirer 23:00, boîte relue à 23:10 sans message ⇒ elle revient ; la phrase le dit),
> **3 rouges sur la branche d'avant**, `--prouve` 13/13 (`phrase-message-seul`). **Geste de Julien** : si une conversation
> retirée revient après qu'il a accepté ou refusé l'offre sur Vinted, la retirer encore une fois.

> **29 octobre — ÉCRANS VINTED : grandes photos, état en jauge, calendrier « comme Airbnb », offres auto, pastille (app seule) :**
> Julien : « augmente la taille des photos », « l'état plus original avec à côté la saisie du prix d'achat », « toutes les infos
> des 3 petits points », « un calendrier comme Airbnb » pour les périodes, « accepter les offres automatiquement… c'est moche »,
> « améliore la pastille Actions possibles / Lecture seule ». **Fiche d'annonce** : au téléphone UNE fiche par rangée (photo
> ≈ 360 px), à l'ordinateur côte à côte (≥ 330 px) ; l'état en **jauge à cinq barres** (`src/carteAnnonce.js`, `etatVinted` :
> les cinq libellés MESURÉS chez lui le 29 oct. — 131 « Très bon état », 18 « Bon état », 4/2/2 —, comparés EN ENTIER ; inconnu ⇒
> affiché tel quel sans niveau ; aucun ⇒ « — ») et le prix d'achat saisi À CÔTÉ (`EnLigne data="achat"`, le même geste) ; le
> « ⋯ Gérer l'annonce » est retiré : ses gestes (`data-fiche-gestes`, 44 px au doigt) et ses infos sont à la vue. **Calendrier**
> (`src/ChoixPeriode.jsx` + règle pure `src/periodeCalendrier.js`) : deux mois côte à côte à l'ordinateur, un calendrier qui
> défile au doigt (feuille), raccourcis 7 jours · 30 jours · ce mois · mois dernier · cette année, deux touchers puis Appliquer,
> plage dite en clair ; UN composant pour Ventes, Achats et la période du CA (`PeriodePicker` n'est plus qu'un nom ; Compta « Semaine · Mois · Trimestre · Année » reste un segment : c'est la période de DÉCLARATION, pas une plage libre) ; la valeur
> garde sa forme `{from, to, label?}` lue par `dansPeriodeDate` (§11, aucun filtre réécrit). **Offres automatiques** : une
> ligne (statut + interrupteur), le texte derrière ⓘ ; comportement INCHANGÉ (éteindre sans question, allumer demande).
> **Pastille Actions** : ton, chevron, panneau avec en-tête et la chaîne des maillons, même source (`etatActionsExt`, sur `raisonExtGlobale`). Rien sur
> les favoris (sa demande). Preuves : banc `vinted-ui.cjs` (port `BANC_PORT`, données inventées, 390 tactile + 1512, clair et
> sombre) **68 rouges sur le build d'origin/main (634932dd)**, 0 après ; mutations rouges : deux fiches par rangée au téléphone,
> saisie d'achat non enregistrée, allumer sans confirmation, raccourcis écrasés dans la feuille, ton du panneau d'une autre
> source. `audit-choix-periode.cjs` (règles exécutées, 32 contrôles ; 5 rouges sur origin/main ; `--prouve` 9/9). Bancs voisins
> mis à la nouvelle fiche sans les affaiblir : `annonces-carte` (une fiche par rangée au téléphone), `feuilles-coque`
> (« Passeport » dans les gestes), `revue-20oct` (gestes 44 px). Rouges déjà sur origin/main (mêmes lignes, prouvé sur son build) : `stats-premium` 3, `revue-20oct` 12, `capacites` 38, `feuilles-coque`
> 7 (Tout imprimer, Passeport). ⚠️ Non mesuré : sa vraie base, un vrai iPhone/Safari. Extension inchangée. Julien : rien.

> **29 octobre — offres, extension 5.286 :** la fusion partagée `src/conversations.js` /
> worker garde un état accepté/refusé/expiré/précédent face à une ancienne copie en attente.
> Deux identités d’offre contradictoires pour le même message font refuser la fusion.
> `suiviNegociationVinted` exclut une offre d’une autre transaction explicitement identifiée ;
> le sélecteur et le résumé ne réactivent plus « précédente » via un doublon.
> `offres-fusion.test.mjs` exécute les deux versions. Archives 5.286 générées.
> Rien n’a été envoyé à un compte marchand. Voir `docs/offres-etats-stables.md`.

> **29 octobre (soir) — revue de la republication et des favoris (5.285) :** « tout doit être parfait ». Dix défauts
> trouvés en relisant le code, tous corrigés : la file des mises en ligne planifiées s'écrit une à la fois (une
> planification pendant un réveil effaçait une paire) ; un job resté « en cours » (Chrome a tué le service worker)
> n'est jamais rejoué, il est dit « incertain » ; « Brouillons → en ligne » refuse un brouillon déjà planifié, déjà
> publié, verrouillé, ou dont l'ANCIENNE annonce n'est pas prouvée supprimée (sinon deux fois la même paire en ligne) ;
> un brouillon sans réponse claire verrouille l'annonce 30 min ; une requête jamais partie (pas d'onglet Vinted, pause)
> n'est plus « incertaine » et rend ses actions réservées ; avec la 5.277+, « via brouillon » est forcé (la création
> directe n'existe plus côté extension) ; le serveur refuse une offre en % à une extension < 5.280 (elle ne
> l'enverrait pas). Preuves : `audit-recreer.cjs` §R (7 contrôles, 7 rouges avec `BG_SRC=` le background.js
> d'origin/main), `favoris-message.test.mjs`. ⚠️ Non mesuré : le vrai Vinted.

> **29 octobre — `v29-colis-ext` : l'extension (5.281, version inchangée ; numéro de branche, remplacé par 5.291.0 à l'intégration du 30 oct.) suit le serveur, et mesure la route des messages :**
> (1) **Transporteurs (secours)** : `TRANSP_FORME` reprend la forme du serveur (`FORME_SUIVI` : Chronopost
> `XX123456789XX` ou `\d{14}[0-9A-Z]?`) et la liste blanche d'adresses en dérive ; un refus de `mr-fr-mvc` bascule sur
> `mr-be` (page puis API), même budget, une requête à la fois, pause posée sur la voie refusée seule ; le corps Mondial
> Relay est lu jusqu'à 192 Ko (`CORPS_MAX_MR`) et, sur un 413 du serveur, renvoyé UNE fois borné au contrat d'avant
> (64 Ko / 80 Ko). ⚠️ **Pour le chantier A (serveur)** : C4 (`appliquerReponseBrute`, `CORPS_MAX`) et `api/relais.js`
> (`ENVOI_MAX` 80 Ko) refusent encore plus de 64 Ko — les 192 Ko ne seront jugés qu'une fois ces deux bornes montées pour
> Mondial Relay ; et les n° Vinted Go à 12 chiffres (mesure au serveur) relèvent de A. `audit-transp-ext` 113/113,
> 12 rouges sur 8f62e6f2, `--prouve` 15/15. (2) **Suivi des achats** : `capterSuivisAchats` lit d'abord les achats AU
> POINT RELAIS (`needs_action` / `AT_RELAY`), jamais lus puis déjà lus, avant les achats en route (`rangSuivi`) — triés
> par date seule, un colis arrivé passait après 35 achats en route relus toutes les 3 h. `audit-suivi-vinted` section L
> (2 rouges sur l'avant, mutation `priorite-relais`). Mesuré : aucun n° de suivi dans une conversation, une transaction
> ou l'escrow (seul `journey_summary` le porte) — rien de neuf à ranger. (3) **Conversations** : la capture reconnaît une
> conversation chargée par son UUID (le `conversation_id` des commandes), règle ANCRÉE (plus aucun sous-chemin
> `…/replies`) ; le fond la range sous l'id NUMÉRIQUE de la réponse (sans id numérique, ou un autre id : rien).
> `<chemin-regle>` partagée page/fond (UUID → `{uuid}`, hex → `{hex}`, nombre → `{id}`). `seen_urls` garde les 400
> réponses et 600 chemins les plus RÉCENTS (elle gardait les 400 premières clés : un chemin neuf était perdu).
> ⚠️⚠️ **MESURÉ : depuis le 18 oct., plus AUCUNE requête `/api/v2/conversations/…` ne part de la page d'une conversation**
> (escrow, bannières, litiges, anti-hameçonnage seulement). On ne devine pas la nouvelle route : sur la page d'une
> conversation l'extension relève chaque requête vers Vinted (hors `/api/` compris : chemin normalisé, statut, type),
> la FORME d'une liste de messages (où, combien, clés et types — jamais une valeur), les sockets/flux (hôte, chemin,
> trames, forme) et les données Next (oui/non), dans `harvest_{uid}_seen_urls.conversation`. **À lire en lecture seule
> après sa prochaine conversation ouverte avec cette extension** : c'est elle qui dira par où passent les messages.
> `audit-endpoints-vus` C1-C3 (46 contrôles, 23 rouges sur l'avant, 8 mutations rouges).
> (4) **Tour 2 des relecteurs (29 oct., soir), côté extension** : `TRANSP_FORME.vinted` prend les **12 chiffres** du
> serveur (A, `FORME_SUIVI`) — C3 les annonçait et l'extension les refusait (`transp_item_refuse`, lu par personne) ;
> `contratSuivi` (bloc `<suivi-regle>`, même texte dans inject.js) nomme le transporteur par `current_carrier` ou
> l'unique `carriers[]` `is_current`, avec SON `tracking_code` (code machine seulement ; deux « courants » ⇒ rien) —
> `transporteur` était `null` sur ses 7 suivis rangés, et le n° pris était celui du PREMIER trajet. ⚠️ Le code réel
> (« vinted_go » ?) n'est pas mesuré : le serveur le lit par `carrierLisible` (`/vinted/`, `/mondial/`…). Le reste du
> défaut (une carte « vue par Vinted » sans ligne transporteur, trois états) est côté A. `audit-extension-zip` lit
> l'historique par `VRM_GIT` puis la racine, et un historique illisible est ROUGE (il sortait vert « sans conclusion »
> depuis une copie §6.1). `audit-transp-ext` §16 (C3 → `itemTranspValide` → lu → page C5) et §17 (transporteur
> courant, et le serveur qui le lit) : 7 rouges sur 980ef927 dans la copie fusionnée avec A (94f4d515), `--prouve`
> 18/18 (`vg12`, `courant`, `paire`). ⚠️ Dans ce worktree SEUL, §13 et §16 sont rouges : `api/` y est celui d'avant A
> (sans `\d{12}`) — c'est l'écart qu'on veut voir, il disparaît à la fusion. ⚠️⚠️ **VERSION** : `main` est en
> **5.287.0** (remesuré 29 oct. 23:45) et le worktree du chantier A (`v29-colis`) a déjà pris **5.290.0** ; la 5.281 de
> ce chantier est PRISE avec un autre contenu ⇒ à la fusion, monter TOUT au numéro de A (un seul numéro pour A + B,
> jamais servi ni réservé — vérifier les sessions en cours) : manifeste, `CODE_VERSION`,
> `CAPTEUR_VERSION`, `relaisVersion`, `EXT_ATTENDUE`, `EXT_CAPACITES.transp`, notice Orion, zips. La double arrivée
> Mondial Relay (`_mvc` puis `.be`) se corrige au serveur (A, `memeOccurrence`), pas ici.

> ⚠️⚠️ **29 octobre — MESSAGES AUX FAVORIS « COMME VINTEX » (5.280), sa demande : « je veux que tu copie vintex, c'est simple et
> efficace ».** Mesuré dans son rapport Observateur (Vintex, favoris) : tout part de l'onglet vinted.fr ; par favori
> `POST /api/v2/conversations {initiator,item_id,opposite_user_id}` → 3,2–6 s → `GET /api/v2/transactions/{tx}` → 0,3–0,8 s →
> `POST …/transactions/{tx}/offers {offer:{currency,price:"45.00"}}` (une VRAIE offre Vinted) → 0,4–0,55 s → `POST
> …/conversations/{id}/replies` → 6 à 9,6 s avant le favori suivant. `executerMessageFavori` fait pareil par `vintedPage`
> (sans onglet ⇒ `onglet_vinted`, RIEN n'est envoyé), `PAUSES_FAVORI`, `prixDeTransaction` (réponse jamais vue : lue
> défensivement, prix illisible ⇒ pas d'offre, le message part), `prixOffreFavori` (jamais ≥ prix, jamais < 1 €) ; le fil
> n'est relu que si la réponse de création ne suffit pas aux contrôles. GARDÉ : autorisation serveur à usage unique,
> vérification, identité, historique, une action consommée (l'offre n'en compte pas une de plus).
> Rythme « Comme Vintex » (`intervalleMinutes: 0` ⇒ `delaiFavori` tire 6–9,6 s côté serveur, `DELAI_VINTEX_MS`) ; l'app
> sonde la file à 3 s. **Republication** : la grille des tailles n'est PLUS JAMAIS lue pendant une republication (Vintex
> ne la lit pas) — seulement le cache 24 h (`cacheSeul`, sinon la phrase et `tailles_cache_absent`) ; plafond
> `REPUB_PAR_JOUR` **50** (il en a republié 50 avec Vintex) ; espacement par défaut « Comme Vintex » (8–16 s,
> `REPUB_ESP_VINTEX`). Preuves : `audit-favoris-vintex.cjs` (17 ; `--prouve` 2 rouges sur origin/main : création depuis
> le fond, pas de transaction ni d'offre), `audit-recreer.cjs` (144, grille jamais demandée), tests favoris (420, 51,
> 105, 84). ⚠️ Restent différents, dits : `is_personal_data_sharing_check_skipped` à false (valeur de Vintex inconnue),
> en-têtes de Vintex jamais vus. **Suite, « oui enlève le »** : le plafond de 10 messages / 60 min de la file
> (`favoris-file.js`, `reserverFile`/`vueFile`) est RETIRÉ, sa décision ; seul reste le plafond de 20 actions/h de
> l'extension (§3, jamais retiré : chaque message en consomme une). Tests favoris mis à jour (15, 420). **Geste de Julien** : installer la 5.280, laisser un onglet
> vinted.fr ouvert sur le bon compte pendant les messages et la republication.

> **29 octobre — FAVORIS « inspire-toi de Vintex » (5.281) :** Julien, captures de Vintex : « inspire-toi si jamais tu trouves ça
> bien ». Repris : (1) variables du message `{username}` (pseudo lu dans le FIL VÉRIFIÉ, `c.opposite_user.login`, au moment
> d'envoyer — jamais deviné ; absent ⇒ retiré proprement) et `{a|b}` (une variante tirée par message) ; toute autre accolade
> est refusée (`erreurVariablesFavori`) ; (2) offre « Sans offre · Diminuer (% ou €) · Fixer à », arrondi à l'euro inférieur
> (`offreFavori` dans les réglages : `offreMode`/`offreValeur`/`arrondi`, l'ancien `pourcentage` lu tel quel ; `prixOffreFavori`
> jamais ≥ prix ni < 1 €) ; (3) « Attente 8 s… » sur la ligne du prochain favori. ⚠️ Plus de phrase « Je te propose une
> réduction… » ajoutée au texte : la vraie offre Vinted suit (comme Vintex) ; un message est donc obligatoire. Règle UNIQUE
> `src/favorisMessage.js`, recopiée entre les balises `<favoris-message-regle>` de `background.js` (test
> `favoris-message.test.mjs` : copies identiques). Variables ou offre en € / arrondie ⇒ extension 5.281 exigée : l'app bloque
> le lancement (`EXT_CAPACITES.favorisperso`) et le serveur refuse l'autorisation à une plus ancienne (`exige5281`). Pas repris :
> les conditions de Vintex (≥ 2 favoris, jours, créneau) — elles servent ses règles automatiques, VRM n'envoie que sur son clic.
> Preuves : `favoris-message.test.mjs` (6), `favoris-vinted-interface` (120), `favoris-serveur`, audit Vintex (17).

> **29 octobre — offres acceptées avec un DÉLAI ALÉATOIRE, et les essais des photos dans la barre (5.273) :** Julien : « accepter
> les offres automatiquement avec un délai aléatoire ». Le moteur (`autoAccepterOffres`, éteint par défaut) n'accepte plus dès
> qu'il voit l'offre : à la première vue, l'heure est TIRÉE entre 3 et 20 min (`delaiOffreMs`, `vrmOffresPrevues` dans
> chrome.storage.local) ; l'alarme `vrm-offres` (1 min) ne lit QUE ce stockage et relance le moteur quand une heure est passée
> (`offresTick`). Tous les garde-fous restent (compte de l'onglet, 20/h, pause, une fois par offre, 15-45 s entre deux).
> Preuve : `audit-moteur-offres.cjs` A2 (rien au 1er passage, heure entre 3 et 20 min, alarme muette avant l'heure). Barre :
> photos refusées ⇒ « essai 2 sur 3 », « VRM les renvoie — photo 6 sur 14 » (`texteSecoursPhotos`) ; mesuré : sur la Spezial,
> photos refusées puis renvoyées, PUIS refus de la taille (`completion_photos_renvoyees` 5 = `vinted_refus_champs_size` 5).

> **28 octobre (nuit, fin) — la file des FAVORIS prévient quand elle finit :** `terminerFile` rend `valeur.fin` (total,
> envoyés, à vérifier, interrompus, interrompue) UNE fois, à la transition active → inactive ; `routeFavoris` envoie alors
> « ✅ … file terminée » / « ⏸️ … file interrompue » (`texteFinFavoris`, catégorie `favoris`, activée par défaut, dans
> `PUSH_CATS` et `PUSH_DEFAUT`), dans le contexte du vendeur. Un rejeu de l'accusé ne renotifie pas. Preuve :
> `scripts/tests/favoris-fin-file.test.mjs` (rouge sur l'avant). ⚠️ Le moteur reste dans l'écran des favoris : quitter
> l'écran arrête toujours la file (`ecran_inactif`) — la notification le dira.

> **28 octobre (nuit, fin) — MESSAGES AUX FAVORIS refaits comme Republier :** Julien : « fais comme pour les
> republications, un onglet qui s'ouvre avec les paramètres, les réductions, le temps aléatoire… enlève ce qui existe et
> restructure ». Messages → Favoris reçus ne garde qu'un résumé (`data-favoris-resume` : à contacter · déjà envoyés · en
> conversation), l'état d'une file (`data-favoris-file`) et UN bouton « Envoyer un message aux favoris »
> (`data-favoris-ouvrir`). La fenêtre (`data-favoris-feuille`, portail sur `<body>`, `FermeAuRetour` passé par l'app) :
> 1. Choisir (filtres, recherche, 10 au plus, outils : récupérer les pages, vérifier un favori, tester) · 2. Message
> (texte, réduction, aperçu) · 3. Envoi (rythme **Fixe** ou **Aléatoire** min–max, compte rendu par favori
> `data-favoris-envoi`, Lancer/Arrêter, « Enregistrer sans envoyer »). Le moteur (`AutomatisationFavoris`, plus de
> `<details>`) reste monté fenêtre fermée. Temps aléatoire : `intervalleMaxMinutes` dans `vrm_favoris_reglages_{uid}`
> (null = fixe, réglages d'avant lus tels quels) ; c'est le SERVEUR qui tire (`delaiFavori`, empreinte du jeton : une
> décision rejouée donne le même temps), `enCours.delai` repris par `terminerFile` ; le plafond 10/60 min passe avant.
> Preuves : `scripts/tests/favoris-temps-aleatoire.test.mjs` (215, rouge sur l'avant), interfaces `favoris-vinted`
> (105), `favoris-historique` (132), `favoris-automatisation` (84), banc `achats-messages-premium` (61).

> **28 octobre (nuit, fin) — messages aux favoris sur ses AUTRES comptes :** « Le lien du favori n'est pas confirmé ».
> Mesuré : sur 3900000010 (deux favoris ouverts depuis la cloche) les 77 favoris se résolvent, chacun vers SA personne
> (`offering_id`, 77 destinataires distincts, des messages sont partis) ; sur ses autres comptes, aucune ouverture ⇒ refus.
> ⚠️ Le `user_id` des notifications est le MÊME pour toutes (3175383732 sur deux comptes) : il n'est JAMAIS une preuve
> de destinataire. ⇒ Seul le PARAMÈTRE prouvé (`offering_id`, deux destinataires natifs distincts) sur un autre compte du
> MÊME vendeur vaut ici (`parametresDesAutresComptes`, owner filtré ; `parametresAilleurs`, deux clés contradictoires ⇒
> rien). Preuve : `audit-favoris-autres-comptes.cjs` (3 mutations rouges). Et Republier ne dit plus « 0 annonce à supprimer »
> après un passage (les anciennes sont parties de Vinted).

> **28 octobre (nuit) — les PHOTOS EN DOUBLE (5.261), « c'est en brouillon mais pas en ligne » :** mesuré, le coffre
> de la Jordan 3 portait 75 liens pour 15 photos (même clé `02_02248_…` sous `/tc/…` et `/t/…/f800/…`) ; VRM
> prenait les 20 premiers ⇒ un brouillon de 20 photos dont des doublons, refusé à la mise en ligne. ⇒
> `photosUniques` (clé `clePhotoRepub`, la fiche d'abord, le coffre ensuite, l'autre forme en secours) pour
> recréer et refaire ; `publierBrouillon` retire les doublons d'un brouillon VRM d'avant (ordre des liens du
> coffre de `ancienId`). Le texte de Republier décrit le chemin par brouillon. `vinted_refus_sans_champ_*`
> note la forme d'un refus sans champ. Preuve : `audit-recreer.cjs` (96 ; 2 rouges sur la 5.260).

> **28 octobre (nuit) — le coffre ne perd plus la sauvegarde d'un passage (5.256) :** l'archivage du dressing (à
> chaque visite Vinted) et Republier / En ligne → brouillon lisent-fusionnent-réécrivent la MÊME ligne
> `coffre_{uid}_{id}`. Reproduit : une lecture lente de l'archivage, rendue APRÈS l'écriture du passage, faisait
> reculer l'état (`supprime` → `enregistre`) ou effaçait `versBrouillon` (« tout est enregistré dans VRM ») juste
> avant la suppression de l'annonce. ⇒ `unCoffreALaFois` (chaîne, comme `unItemDetailsALaFois`) autour
> d'`archiverAnnonce`, `archiverLot`, `majVersBrouillon` et de la sauvegarde de `recreerVinted`. Preuve :
> `audit-recreer.cjs` R3 (80 ; 2 rouges sur la 5.255) — `_fond-vm.cjs` sait rendre une lecture en retard
> (`retardLecture`). ⚠️ Jamais un appel chaîné depuis une fonction déjà dans la chaîne.

> **28 octobre (nuit) — « REFAIRE LE BROUILLON » (5.255), sa demande :** « un bouton pour refaire un brouillon raté ».
> Un passage par brouillon (Republier, En ligne → brouillon) note son avancée dans le coffre de l'annonce
> (`coffre_{uid}_{id}.versBrouillon.etat` : enregistre → supprime | suppression-incertaine → a-refaire | brouillon-range |
> a-publier | mise-en-ligne-incertaine | fait, `majVersBrouillon`, lecture ratée ⇒ rien écrit). `refaireBrouillon` (extension)
> recrée le brouillon depuis le coffre (photos re-téléversées, corps enregistré), ne retouche JAMAIS l'annonce d'origine, ne le
> met en ligne que si Vinted a CONFIRMÉ la suppression de l'ancienne (`supprime: true`) ; « a-publier » met en ligne le brouillon
> EXISTANT (aucun second) ; « fait », « mise en ligne floue », un passage de moins de 10 min ⇒ refusé, 0 requête. App : ligne
> « N brouillons à refaire » (Annonces), entrée du menu Actions, fenêtre `BrouillonsARefaire` (règle `etatARefaire` ; « C'est
> réglé » ⇒ `vrm_brouillons_refaire_ecartes`, synchronisé), et bouton sur la ligne ratée de Republier. ⚠️ Trouvé au passage :
> l'archivage du dressing réécrivait le coffre SANS `lettreVRM` ni `versBrouillon` (la lettre s'empilait à la republication
> suivante) ⇒ `garderClesVrm`. Les photos d'une recréation passent par UNE boucle (`televerserPhotosRecreer`). Preuves :
> `audit-recreer.cjs` (78 ; 16 rouges sur la 5.254), banc `republier.cjs` (mutation « refaire sur mise en ligne floue » rouge).

> **28 octobre (nuit, fin) — REPUBLIER « comme les autres » (5.254), §3 renversé SUR SA DÉCISION :** Julien : « fais
> comme eux : on supprime, on enregistre au cas où dans VRM toutes les infos si ça échoue, on met en brouillon puis on met
> en ligne ». Republier par brouillon (`viaBrouillon`, défaut) = photos → ENREGISTRÉE dans le coffre (écriture ratée ⇒ rien
> supprimé) → SUPPRIMÉE (refus ⇒ arrêt, « toujours en ligne » ; sans réponse claire ⇒ ARRÊT aussi : jamais deux en ligne)
> → brouillon (refus retenté une fois) → 5 s → mise en ligne. Échec après la suppression : `brouillon-a-refaire` (le
> brouillon est dans ses brouillons Vinted, « Actions → Brouillons → en ligne », ou tout est dans VRM). Ne PAS remettre
> « recréer puis supprimer » sur ce chemin : c'est son choix, en connaissance du risque. La création directe (case
> décochée) garde l'ancien ordre. `EXT_CAPACITES.republierbrouillon = '5.254.0'` (la case suit cette capacité).
> Preuve : `audit-recreer.cjs` M (62 ; 7 rouges sur la 5.253).

> **28 octobre (nuit, suite) — « En ligne → brouillon » dans SON ordre (5.253) :** Julien : « c'est enregistrement de
> l'annonce, puis suppression, et après création du brouillon ». `recreerVinted` + `versBrouillon` : photos renvoyées →
> l'annonce ENREGISTRÉE dans le coffre (`coffre_{uid}_{id}`, avec `versBrouillon.corps` = le corps exact du brouillon ;
> écriture ratée ⇒ rien supprimé) → SUPPRIMÉE de Vinted (refus certain ⇒ on s'arrête, « toujours en ligne » ; sans réponse
> claire ⇒ on continue et on le dit) → brouillon CRÉÉ (refus certain retenté une fois, réponse floue jamais ;
> échec ⇒ `etape: 'brouillon-a-refaire'`, « rien n'est perdu, tout est enregistré dans VRM »). Pas de risque de double
> vente : un brouillon n'est jamais en ligne. Le §3 « recréer PUIS supprimer » vaut toujours pour Republier (en ligne →
> en ligne). Marché : Crosslist supprime puis recrée, Relister for Vinted recrée puis supprime (pages d'éditeurs).
> `EXT_CAPACITES.versbrouillon = '5.253.0'`. Preuve : `audit-recreer.cjs` P (59 ; 7 rouges sur la 5.252).

> **28 octobre — le tour de l'espace eBay sur ses vraies données :** Julien : « vas-y » (après Leboncoin).
> Rendu Ventes · Annonces · Messages · À traiter · Promotion · Achats · Compte (390/1512) sur la copie lecture
> seule ; 5 annonces actives (toutes avec une règle d'offre), 0 commande, retrait automatique ALLUMÉ. Corrigé :
> une inactive que le retrait AUTOMATIQUE venait de terminer (Aquatone 128086452103, paire vendue sur Vinted)
> disait « pas reliée · Remettre en vente sur eBay » ⇒ lue dans son journal `ebay_retraits_auto` par
> l'identifiant de l'annonce (`retraitsAuto`, `data-inactive-retrait-auto`) : « retirée par VRM le … : vendue
> sur Vinted — ne la remets pas en vente », aucun lien de remise en vente (journal illisible ⇒ rien dit) ;
> Ventes disait « Relie ton compte » à un compte relié et lu sans vente ⇒ « Aucune vente eBay pour
> l'instant ». Preuve : `ebay-inactives` scénario R (4 rouges sur l'avant). Laissés, vrais : VRM-81/48/78
> « à vérifier · pas reliée » (N° renumérotés pendant la panne du 18 oct.), une Air Max sans SKU. Gestes :
> « Relier à une paire » sur ces quatre annonces ; savoir que le retrait automatique est allumé. ⚠️ Les
> autres sections (Messages, À traiter, Promotion, Achats) lisent eBay en direct : non jugées sur la copie.

> **28 octobre — le tour de l'espace Leboncoin sur ses vraies données :** Julien : « fais pareil pour
> Leboncoin ». Rendu Ventes · Achats · Annonces · Messages · Colis (390/1512, clair/sombre) sur la copie
> lecture seule ; CA finalisé 178 € (58 + 75 + 45) et achats reçus 115,50 € = la base. Corrigé : une vente
> livrée affichait l'étape brute « Paiement effectué » (coupée à 390 px) alors que les totaux la comptent
> finalisée ⇒ la ligne dit la règle (Finalisée · À envoyer · En transit · Annulée, `data-lbc-etat`) ;
> « Mes annonces » montrait la référence BRUTE (« 493 ») ⇒ le N° de la règle de l'écran (`numeroLbcIdentite`,
> lien posé à la main puis réf traduite par la 013 : « N°B233 ») ; achats sans année et dans le désordre
> (2024/2025/2026) ⇒ le plus récent d'abord, l'année quand ce n'est pas celle-ci (ventes aussi) ; Messages
> nommait « Compte Leboncoin » le compte du compteur alors que `lbc-account:{id}` (même identité) porte
> « Magasinxb · particulier ». Preuves : `plateformes-premium` (8 rouges sur l'avant), `lbc-messages`
> (scénario session, 1 rouge). `lbc-publier-app` H/H2 instable (« not visible ») À L'IDENTIQUE sur l'avant.
> Geste : rouvrir « Mes annonces » sur leboncoin.fr (lue il y a 6 j).

> **28 octobre — le tour de l'espace Vinted sur ses vraies données (5.246) :** Julien : « commence par Vinted,
> fais le tour et corrige tout ». Rendu Ventes · Achats · Annonces · Messages (390/1512, clair/sombre) sur une
> copie lecture seule (scratchpad, jamais dans le dépôt) ; disponible 180 € et en attente 1 264,50 € = la base.
> Corrigé : une ligne VIDÉE par « Supprimer des données… » (`{supprime:true}`, sans payload — compte 390000009)
> était lue « pas su » ⇒ « compte non chargé » et « données anciennes » : `ligneVideeParToi` la lit « vide »
> (`fetchHarvestBrut`, AVANT le dressing ; `fetchHarvestOrders`) ; un compte déjà dit « non chargé » sur Ventes
> n'est plus redit dans la ligne de fraîcheur (`VintedResume sauf`), et ce bandeau est ambre, plus rouge (§7) ;
> la fraîcheur des annonces ne parle plus à 24 min (« vu actif » seulement après 2 h) ni d'une version figée
> (« 5.170.0 ») ; l'extension ne range plus un refus de Vinted à code TEXTE (`UNAUTHORIZED`, session expirée de
> vendeurx_f) comme ses ventes (`estErreurVinted`, `noteSuivi`). Preuves : `audit-supprimees` §8 (2 rouges sur
> l'avant), `audit-fiabilite-fond` §2 (1 rouge). Laissés, vrais : doublons de N° 50/60/82/88 (deux paires
> vendues), offres « en attente » de sept./août (capture ancienne, même règle que le fil). Gestes : rouvrir Vinted
> sur vendeurx_f et vendeurx_d ; « Supprimer ce compte » sur #390000009 s'il ne doit plus revenir.

> **27 octobre — Vestiaire 5.238, messages :** l'extension relève le NOMBRE de
> non-lus (compteur `notification-feed-counter/v2` → `data.unseen.messages`,
> mesuré) et, messagerie ouverte, les conversations SANS texte ni nom (id,
> article, référence VRM, non lu, date, page vue) dans `vc_messages` ; jamais le
> support (zendesk). Carte « Tes messages Vestiaire » (trois états). On répond
> sur Vestiaire. Liste des conversations jamais vue d'ici : reconnue au chemin.
> Preuves : `audit-vc-publier.cjs` (70, 3 mutations rouges), banc `vestiaire.cjs`
> (6 rouges sur main).

> **26 octobre — Achats et Messages, même traitement :** dans l'espace Vinted, plus de
> second titre « Achats » / « Messages » sous l'onglet déjà sélectionné, et la carte
> « Reçus d'achat par email » passe SOUS la liste (une archive, pas le geste du jour ;
> à « · 0 » elle poussait les colis vers le bas). Banc `annonces-ventes-brouillon.cjs`
> (vues achats et messages) : 8 rouges sur le build d'avant, vert après.

> **26 octobre — favoris 5.228 :** le rapport du parcours manuel montre que la cloche
> affiche le favori avec un lien `receiver_id`/`item_id`, pas le lien enregistré
> (`/items/{article}/want_it/new?offering_id=…`). Ce lien est suivi seulement par
> identités : même article, et receiver_id égal à l’unique paramètre numérique
> enregistré. L’onglet doit ensuite montrer cette route, sinon rien n’est rangé.
> Serveur : une preuve `NAV` confirme CE favori ; il en faut deux de destinataires
> distincts pour les autres. Parcours réel non vérifié, aucun message envoyé.
> 5.229 : le clic du vendeur lui-même dans la cloche produit aussi la preuve (mêmes
> contrôles) ; compteurs `favori_clic_*` dans `panel_diag_capture`.
> Voir `docs/passation/2026-10-26-favoris-lien-natif.md`.

> **25 octobre — favoris 5.225 :** cloche ouverte, notification visible,
> `favori_non_trouve` réel. Cas `display:contents` reproduit et corrigé ; sonde
> de quatre compteurs anonymes pour distinguer les autres causes, aucune
> relaxation du lien exact. DOM réel non observé.
> Voir `docs/passation/2026-10-25-favoris-lien-visible.md`.

> **25 octobre — favoris 5.224 :** contrôle réel 5.223 : `cloche_introuvable`.
> Détecteur étendu aux noms accessibles et aux liens natifs de même origine ;
> cas ignorés reproduits sur 5.223. Le DOM réel reste non observé, pas de promesse
> de réparation du compte. Voir `docs/passation/2026-10-25-favoris-cloche-accessible.md`.

> **25 octobre — favoris, rapport unifié :** l’assistance joint maintenant le
> dernier contrôle d’ouverture à la structure de capture, avec version et codes
> contrôlés. Ce changement corrige le diagnostic incomplet, pas un parcours réel
> Vinted dont la cause reste non déterminée. Extension toujours 5.223.0.
> Voir `docs/passation/2026-10-25-favoris-rapport-ouverture.md`.

> **25 octobre — favoris 5.223 :** défaut reproduit sans scripting : le
> parcours utilise désormais le relais adressé de la page, commandes fermées
> sans envoi ni rejeu après clic incertain. Le contexte ne peut plus être
> consommé par une requête d’un autre article ou écraser un autre clic natif.
> Paquets Chrome/Orion synchronisés ; session réelle toujours non validée.
> Voir `docs/passation/2026-10-25-favoris-relais-navigation.md`.

> **25 octobre — 5.222, cloche et messagerie :** le client confirme que la
> cloche se referme en revenant dans VRM. Nouveau parcours : activer Vinted,
> rouvrir une cloche native identifiable, attendre le lien exact, puis ouvrir
> le fil. Pas de message de test. Historique des offres reçu/envoyé, contre-offre
> repliée, titre d’article fiable, ancien refus retiré lors de la vérification.
> Voir `docs/passation/2026-10-25-favoris-cloche-messages-offres.md`.
> Sites concurrents inaccessibles (403) et DOM réel non vérifié ici.

> **24 octobre — vérification visible :** bouton texte « Vérifier un favori »
> au-dessus de la liste, résultat et contrôle remontés avant celle-ci.
> Aucun envoi ni nouvelle extension ; cause du refus client toujours inconnue.
> Voir `docs/passation/2026-10-24-favoris-verification-visible.md`.

> **24 octobre — refus ouverture favoris :** correctif côté site uniquement.
> Le contrôle conserve la version mesurée et la catégorie de refus au lieu de
> tout rendre « non confirmé » ; erreur visible et ancien contrôle effacé.
> Extension reste 5.221. Cas client pas encore résolu.
> Voir `docs/passation/2026-10-24-favoris-refus-ouverture.md`.

> **24 octobre — favoris 5.221 :** correction du parcours « Page not found N°72 ».
> Activation du lien exact déjà affiché dans les notifications Vinted, sans
> chargement direct de la route interne ni message. Liste absente : refus expliqué.
> Voir `docs/passation/2026-10-24-favoris-navigation-interne.md`.
> Validation synthétique uniquement ; session réelle du vendeur à confirmer.

> **24 octobre — favoris 5.220 :** corps des objets Request et URL désormais
> captés ; hook MAIN au démarrage ; bouton de vérification lié à un onglet
> avant redirection, reçu réel et contrôle copiable des échecs de lancement.
> Le diagnostic v5 seul ne couvre pas ces preuves. Aucun succès client affirmé.
> Voir `docs/passation/2026-10-24-favoris-request-ouverture.md`.

> **24 octobre — favoris 5.219 :** capture passive du lien natif ouvert avec
> la création de conversation, archive privée cumulée de 100 contextes maximum.
> Le destinataire peut être prouvé par le lien exact ou un paramètre numérique
> dont le rôle est démontré, sans supposer user_id. Voir
> `docs/passation/2026-10-24-favoris-contexte-natif.md`.

> **24 octobre — destinataire favoris :** lorsque la dernière création native
> ne prouve aucune paire, repli en lecture sur les identifiants des conversations
> captées pour le même owner/UID et les articles favoris conservés. Exactitude des
> paires exigée ; aucun titre/pseudo deviné, contrôles natifs inchangés. Voir
> `docs/passation/2026-10-24-favoris-preuves-conversations.md`.

> **24 octobre — sélection souris :** aucun balayage global à la souris :
> sélectionner depuis une marge ne change plus de plateforme. Les favoris
> privilégient une réponse Chrome fraîche sur un ancien battement de page ;
> seul l’état peut être relu au réveil, jamais une commande d’envoi.
> Voir `docs/passation/2026-10-24-selection-navigation-favoris.md`.

> **24 octobre — favoris 5.218 :** archive privée cumulée avec révision atomique,
> lecture paginée depuis une source native observée, dates relatives, filtres et
> messages déjà envoyés confirmés. Chrome peut joindre directement l’extension
> quand le relais de page est muet. Aucun rejeu après un envoi sans accusé.
> Voir `docs/passation/2026-10-24-favoris-historique-chrome.md`.

> **24 octobre — correctif favoris 5.217 :** bouton de lancement avec vérification
> fraîche de l'extension et sauvegarde au clic, fil déjà commencé ignoré sans
> message, barre par lot avec étapes et compte à rebours. Les anciens moteurs
> 5.215 ne peuvent plus consommer l'autorisation d'envoi. Voir
> `docs/passation/2026-10-24-favoris-bouton-progression.md`.

> **24 octobre — messages aux favoris :** Julien demande explicitement l'envoi
> automatique de son texte aux favoris cochés. File serveur protégée, quota
> partagé 10/60 minutes et autorisations à usage unique ; extension 5.215.
> Nécessite l'écran VRM ouvert et visible ; pas de relais téléphone pour ce geste.
> Le raccordement est vérifié sur la capture native puis sur le fil avant réponse.
> Voir `docs/passation/2026-10-24-automatisation-favoris.md` pour les conditions,
> essais synthétiques, limites et nettoyage lors de la fermeture du compte.

> **24 octobre — demande explicite de Julien :** retirer de Messages le bloc
> « offres à trancher » provenant des emails, ses moyennes par modèle et ses
> liens génériques Vinted. Les offres dans les conversations restent. Ne pas
> rétablir ce bloc au nom des consignes du 22 octobre : elles sont remplacées.
> Voir `docs/passation/2026-10-24-offres-messages.md`.

> ⚠️⚠️ **PASSATION DU 22-23 OCTOBRE — LIS D'ABORD `docs/passation/2026-10-22-integration.md`** :
> treize chantiers finis, relus et fusionnés (CSP, Ma journée en widgets, carte, offres + adresse
> prouvée, double vérification gratuite, fiabilité, colis à l'heure, numéros et annonces masquées,
> photos, Leboncoin « plus vue » et pause, URSSAF, petits correctifs, migration 016), l'extension
> **5.213.0**, le piège de banc des worktrees, et les gestes de Julien.

> ⚠️⚠️ **PASSATION DU 12 OCTOBRE — DEUX AGENTS — LIS D'ABORD `docs/passation/README.md`,
> section « 🔴 LIRE D'ABORD » puis « RÉPARTITION ».** Agent 1 : mettre en ligne
> la 5.175 (avec le second correctif photos), migration 014, règle d'offre eBay,
> puis l'agent eBay. Agent 2 : page d'accueil, tri des 21 anciennes branches,
> fonctions retenues le 11 octobre, revue complète. Le travail non poussé est
> dans `docs/passation/branches-2026-10-12.bundle` et
> `branches-locales-2026-10-11.bundle` ; les listes de défauts restants dans
> `docs/passation/notes/`.

### L'écran Messages : il a demandé qu'on RETIRE la liste
« Enlève les messages, mets juste qu'il y en a de nouveaux. » L'écran ne
déroule donc **aucune conversation** — une carte dit combien sont non lus, un
bouton emmène répondre sur Vinted, et les réponses rapides se copient. **Ne pas
remettre la liste** : c'est une décision prise, pas un oubli.
- Ce qui manquait, en revanche : **sur quel compte**. Il en a neuf, et le bouton
  ouvre l'inbox du compte connecté — pas forcément celui qui a les messages. La
  carte nomme maintenant les trois premiers (« sur lllooIlllaa (8),
  vendeurx_c (7), vendeurx_d (6) et 4 autres comptes »), calculés sur la
  MÊME source que le nombre juste au-dessus (§11) : les deux ne peuvent pas se
  contredire. C'est une information, pas la liste.


### ⚠️⚠️ 135 DE SES 176 OFFRES ÉTAIENT CACHÉES PAR UNE RESSEMBLANCE DE TITRE
Mesuré le 15 septembre sur sa vraie base : sur ses **176 offres de moins de
14 jours**, l'accueil n'en montrait que **41**. Les 135 autres disparaissaient
parce qu'une vente — **n'importe laquelle, n'importe quand, sur n'importe lequel
de ses neuf comptes** — portait le **même titre**. C'est §5 mot pour mot :
« 22 % des ventes portent un titre en double, et le titre désignait la MAUVAISE
annonce dans 3 cas réels ».
⚠️ **Et l'asymétrie est décisive** : montrer une offre déjà réglée coûte un clic
sur « ✓ » ; en cacher une vivante lui fait **rater une vente** — la carte dit
elle-même « une offre acceptée, c'est presque une vente ».
⚠️ **CHERCHÉ D'ABORD, UNE IDENTITÉ** (§5 l'exige avant de toucher une
ressemblance) : sur les **518 offres**, `item_id` **0/518**, `transaction`
**0/518**, `conversation` **0/518** — et les liens de l'email sont des
redirections `links.vinted.com` en base64 qui ne portent que l'identifiant
d'invitation, **le même dans tous les emails**. Il n'existe donc **aucun pont
certain**. On n'échange pas une ressemblance contre une autre : on lui ajoute
les **contraintes réelles**, celles qui ne se devinent pas.
| contrainte | pourquoi c'en est une | offres rendues |
|---|---|---|
| le **COMPTE** | une offre reçue sur `vendeurx_b` ne peut pas être réglée par une vente sur `vendeurx_k` | **13** |
| la **CHRONOLOGIE** | une vente ANTÉRIEURE à l'offre ne l'explique pas — il avait donc une seconde paire | **4** |
| un titre **NON AMBIGU** | « adidas spezial noir taille 35,5 » est porté par **5 transactions** : vendre l'une n'apprend rien sur les offres faites aux autres (§2.4) | **17** |
⇒ Mesuré après, la VRAIE fonction exécutée sur la vraie base : **42 → 76 offres
affichées**, **34 qu'il ne voyait pas** — dont une à **65 €** sur `vendeurx_b`.
- La tolérance de **6 h** n'est pas un réglage fin : elle absorbe le délai de
  classement de l'email, et mesurée à **6, 24 et 48 h le résultat est
  identique** (101 mises de côté). À 0 h on en garde 13 de plus.
- **Aucune vente captée ⇒ on ne cache RIEN** : une lecture vide ne doit pas vider
  sa liste (« rien lu » ne vaut pas « rien »).
- ⚠️ **Une liste qui rétrécit sans explication se lit comme une perte** (leçon de
  l'écran Leboncoin) : la carte dit maintenant combien sont mises de côté et
  pourquoi. Le chiffre, jamais la promesse.
- ⚠️ La chaîne vivait **en plein milieu du JSX** — impossible de savoir combien
  elle rendait sans la recopier (même défaut que les filtres de l'écran Ventes).
  Elle est dans `offresAtraiter` (§11, un seul propriétaire), et
  `audit-offres-titre.cjs` l'**exécute** dans un `vm` : il juge ce qu'elle REND.
  ⚠️ **Prouvé en RÉAFFAIBLISSANT la règle au titre seul** — les trois contrôles
  passent au rouge. « La fonction n'existe pas sur le code d'avant » n'est PAS
  une preuve (c'est la leçon d'`estALui`) : ce qu'il faut montrer, c'est que le
  contrôle attrape la RÈGLE fautive.
- ⚠️ **CINQUIÈME FOIS QU'UN DE MES AUDITS MEURT AU LIEU DE RAPPORTER**, et je
  viens de la refaire : le premier jet chargeait la règle **sans ses bornes**
  (`OFFRE_FENETRE_J`), sortait en `ReferenceError`, et **aucun contrôle n'était
  rendu**. Les bornes sont extraites du source, pas recopiées — recopiées, elles
  mesureraient MES chiffres, pas ceux de l'app.
- ⚠️⚠️ **ET LE MÊME DÉFAUT VIVAIT SUR LE MÊME ÉCRAN, À CÔTÉ.** « N ventes
  repérées via bordereau, pas encore synchronisées » rapprochait aussi par
  **titre** — alors que les **deux** côtés portent un n° de **transaction** :
  mesuré, **165 des 166 bordereaux** le portent et les 385 ventes aussi. Le
  titre se trompait **dans les deux sens** : il montrait à tort
  `tx 22155558568` (deux paires dans un même colis, titre composé qui ne
  correspond à aucune vente) — une **fausse alerte**, et une fausse alerte fait
  cesser de lire les vraies ; et il en cacherait une vraie dès qu'une paire au
  même libellé est vendue. `bordereauxPasSynchro` juge sur la transaction ; un
  bordereau **sans** transaction n'est pas jugé (mieux vaut un blanc qu'un faux).
  *Chercher l'identité AVANT d'aménager la ressemblance : ici elle était déjà là.*
- ⚠️ **Et une ligne morte préparait le retour du titre** : `vendus.add('t:'+titre)`
  alimentait un ensemble que **plus rien ne lisait** — le test par titre avait
  été retiré, sa ligne d'alimentation était restée. Même famille que le tiroir
  `Nav` : un relecteur la « rebranche » un jour en croyant réparer un oubli.
  L'audit refuse qu'un ensemble « vendu » soit alimenté par un titre.
- ⚠️⚠️ **SIXIÈME FOIS QU'UN DE MES AUDITS MEURT AU LIEU DE RAPPORTER**, et les
  **deux dernières dans ce fichier même** : charger la règle dans un `vm` ne
  suffit pas, l'**appeler** peut lever, et le rejet tue le processus **avant le
  bilan**. Tout appel passe par `essaie()` : ce qui lève devient un contrôle
  ROUGE. Prouvé en rebasculant les deux règles sur le titre — **3 contrôles
  rouges et un bilan imprimé**, au lieu d'une pile d'appels.
- ⚠️ **Et la lecture rapatriait le double de ce qu'elle lit** : `email_offer_*`
  porte `extrait`, le morceau brut de l'email — **102 Ko des 231 Ko** — et l'app
  ne le lit **nulle part**. Projetée : **231 Ko / 1 192 ms → 111 Ko / 402 ms**,
  valeurs identiques (518 lignes × 9 champs, 0 écart).


### ⚠️⚠️ « DÈS QUE J'APPUIE SUR UN BOUTON DANS VINTED, J'AI "OFFRE À TRANCHER" »
Plainte de Julien, 16 septembre. **Cause mesurée, et elle est nette** : dans
`nouveautes()`, les **ventes** et les **messages** sont comparés au mémo du
dernier récap ; les **OFFRES ne l'étaient pas**. `out.offres` valait le nombre
d'offres **EN ATTENTE**, pas le nombre de **nouvelles** — donc tant qu'il lui
restait une offre non tranchée, `rien` était faux **pour toujours**, et la
fenêtre **plein écran** (`position:fixed;inset:0`, fond assombri) revenait à
chaque cycle de capture. Vinted est une SPA : chaque bouton en relance un.
⇒ Une offre a une identité — **`offer_request_id`**. On compte celles qu'on n'a
pas encore montrées, exactement comme les ventes. Une VRAIE nouvelle offre
mérite encore d'interrompre (de l'argent, 24 h pour répondre) ; une offre déjà
vue, non.
- ⚠️ **Le libellé suit la donnée** : « 1 **nouvelle** offre à trancher ». Sinon
  on lit « 3 offres » dans la fenêtre et on en trouve 12 dans le panneau.
- ⚠️ **Première visite** : elles sont toutes « nouvelles ». On les remet à zéro
  comme les ventes et les messages — « 17 offres à trancher » d'un coup, c'est
  le « 320 ventes ! » qu'on évite juste à côté.


### ⚠️⚠️ « UNE RELANCE AUX FAVORIS » — 1 240 PERSONNES, ZÉRO ADRESSE ; ET 57 QUI EN ONT UNE
Deuxième moitié de sa demande du 17 septembre : « envoyer aux personnes sur
Vinted qui ont mis l'article en favori une petite relance pour qu'ils achètent ».

**Remesuré** (§3 dit non, mais ce non repose sur une MESURE, et une mesure se
refait — c'est ce qui a fait tomber le refus des offres automatiques) : sur ses
**481 annonces captées**, **105 portent au moins un favori, 1 240 favoris en
tout**, et les seuls champs qui nomment quelqu'un sont `user`/`user_id` (LUI, le
vendeur), `is_favourite` (est-ce que LUI a mis en favori) et `favourite_count` —
**un nombre**. ⇒ **Le refus tient toujours** : mille deux cent quarante
personnes, aucune adresse. L'onglet Favoris reste le bon canal (la remise
**native** de Vinted, qui les touche tous en un clic).

⚠️⚠️ **MAIS UN AUTRE GROUPE EST NOMMÉ, ET PERSONNE NE L'AVAIT CHERCHÉ.** Sur ses
**988 conversations captées** : **669 portent un `opposite_user`** (id **et**
login) et **661 un `transaction.item_id`** — la personne **et** la paire dont
elle a parlé, par **IDENTITÉ** (§5), jamais par ressemblance de titre. En ne
gardant que les paires **encore en ligne** dont l'échange n'a **jamais abouti**,
et en laissant de côté celles qui portent une offre en attente (elles ont déjà
leur place dans l'onglet Offres, §7) : **57 personnes sur 26 paires** — dont
**13 sur la seule « salomon XT-6 blanc taille 40 » à 99 €**. Vinted autorise la
réponse sur toutes (`allow_reply` : 0 refus).
⇒ Onglet **Relances** dans le panneau, groupé **par paire**, chaque personne
nommée avec **sa** conversation et le message prêt (remise calculée par
`montantRemise` — **la même règle** que l'onglet Favoris, §11).
- ⚠️ **RIEN NE PART TOUT SEUL, et ce n'est pas une prudence de façade** :
  soixante messages envoyés par un programme, c'est le signal de robot qui a
  fait bloquer `leax5723` (§3). Le clic **ouvre** la conversation et copie le
  texte ; c'est lui qui écrit et qui envoie. Même forme que l'assistant
  Leboncoin.
- **Une seule lecture pour deux usages** : les relances se calculent sur les
  **mêmes** `convRows` que les offres, avec deux champs de plus dans la
  projection (`opplogin`, `is_completed`).
- `scripts/audit-relances.cjs` : **11 contrôles, 9 rouges** sur le build
  d'avant. Il exige qu'**aucun** message ne parte, que chaque personne soit
  **NOMMÉE** (⚠️ l'autre sens : *tout retirer* passerait les contrôles
  d'envoi), et que les **trois** causes d'une liste vide donnent **trois**
  phrases différentes.
  ⚠️ **« Copié » ne s'écrit que si la copie a eu lieu** — prouvé en
  **réaffaiblissant** `copier` à la forme naïve `try { writeText } catch`, qui
  repasse au **rouge** : une promesse rejetée ne passe pas par `catch`. C'est la
  seule preuve qui vaille (« la fonction n'existait pas avant » n'en est pas
  une).
- ⚠️ **HUITIÈME FOIS QU'UN DE MES AUDITS MEURT AU LIEU DE RAPPORTER** : sur le
  code d'avant le bouton n'existe pas, et `.click()` sur `null` tuait le
  processus **avant le bilan**. Tout bloc passe par `essaie()`.
- ⚠️⚠️ **ET MON REMPLACEMENT DE PROJECTION AVAIT VISÉ LE MAUVAIS SITE D'APPEL** :
  une **autre** fonction portait la même sous-chaîne, et c'est elle qui a été
  modifiée. `opplogin` valait `''`, les relances sortaient à **0** — alors que
  la paire, elle, était trouvée **60 fois**. Aucun audit ne l'a vu ; c'est
  l'**exécution sur la vraie base** qui l'a attrapée. *Un remplacement par
  sous-chaîne se vérifie sur le site qu'on visait, pas sur le premier qui
  matche* — cousin de §4.11.


### ⚠️⚠️⚠️ « QU'ELLE RÉPONDE À MA PLACE AUX MESSAGES » — ET 2 SUR 5 N'ÉTAIENT PAS DES ACHETEURS
Demande de Julien, 18 septembre : « je veux également que tu puisses répondre à
ma place au message Vinted ». Mis devant le risque, il a tranché : **« Tout, elle
répond à tout »**. C'est SA décision, elle n'est pas à re-négocier.

**MESURÉ AVANT DE BRANCHER QUOI QUE CE SOIT**, sur ses **32 conversations non
lues** du 19 septembre :

| ce qu'elles sont | combien |
|---|---|
| aucune conversation captée (rien à lire) | **17** |
| captée, mais aucun message de l'acheteur dedans | **9** |
| `allow_reply: false` — Vinted refuse la réponse | **1** |
| ⚠️ un échange où c'est **LUI l'acheteur** | **1** |
| une vraie question posée sur une de SES annonces | **3** |

⚠️⚠️ **LE DÉFAUT QUE LA MESURE A ÉVITÉ.** « Conversation non lue = un acheteur qui
demande » est une **RESSEMBLANCE** (§5), et elle se trompait **2 fois sur 5** des
conversations lisibles : « *Trainers are in post, thanks for buying* » et
« *juste pour vous dire que j'envoie demain, le colis est prêt* » sont des
**vendeurs qui LUI expédient**. Or `api/ai` répond en VENDEUR (sa consigne dit
mot pour mot « on te donne le message d'un ACHETEUR ») : elle aurait envoyé, **en
son nom**, une réponse à côté de la plaque à quelqu'un qui lui poste un colis.
⇒ L'identité est l'**ARTICLE** : `transaction.item_id` ∈ ses annonces captées
(`sesAnnonces`). Mesuré : les 3 vraies questions passent, les 2 conversations où
il achète sont écartées, **0 erreur**.
⚠️ **Deux autres pistes essayées et ÉCARTÉES, mesurées** : `transaction.user_side`
est **`null` sur les 1 030 conversations** captées ; et l'identifiant de
participant déduit de `harvest_*_txn_*` ne marche pas — ces lignes portent AUSSI
ses **achats**, donc `seller_id` y varie (162 fois l'un, une fois chacun des
autres) : le prendre « le plus fréquent » serait un rapprochement par
**fréquence**. Ancré sur l'article il n'apportait d'ailleurs **rien** (0
conversation de plus). *Chercher l'identité, pas aménager la ressemblance.*

**Les garde-fous, qui sont ANTI-BLOCAGE et pas des scrupules** (§3 : `leax5723`
a été bloqué, neuf comptes sont son gagne-pain) : éteint par défaut
(`vinted_repond_auto`), uniquement le compte de l'onglet (`garde`), **3 réponses
par visite**, plafond horaire, une requête à la fois, et **jamais deux fois le
même message** — l'identité est l'`id` du message de l'acheteur, jamais son texte
ni sa date. Rien sous **55 de confiance** de l'IA, rien sur une réponse vide,
rien si l'IA est injoignable : *mieux vaut un blanc qu'un faux*, et un silence
d'une heure coûte moins qu'une phrase inventée sur un prix.

⚠️⚠️ **ET « ELLE RÉPOND À TOUT » NE DOIT PAS S'AFFICHER COMME UN FAIT.** 3 sur 32,
c'est le chiffre d'aujourd'hui : un total partiel présenté comme complet est pire
qu'un total absent (§5). L'extension **publie son bilan**
(`panel_msg_repondus.bilan` — une clé réservée, jamais confondue avec un envoi) et
le panneau de Réglages écrit **les deux nombres** et **les causes** (« 1 où c'est
toi qui achètes », « 17 dont l'extension n'a pas encore lu l'échange »…). Une
cause à **zéro** n'est pas écrite — ce serait du bruit permanent.
- **Il peut relire ce qui est parti en son nom** : le texte exact, la personne
  nommée, la paire. Un message envoyé à sa place qu'il ne peut pas relire serait
  le pire de tout — « un colis caché est un colis perdu » appliqué à ce qu'on dit
  à ses acheteurs.
- ⚠️ **« Pas su » ne vaut pas « allumé », et ne vaut pas « il est le vendeur »** :
  réglage non lu, annonces non lues, mémo des réponses non lu ⇒ **rien ne part**.
  Trois lectures, trois refus — le banc sert chacune en 522 séparément (lecture
  KO, écriture OK : le cas dangereux, jamais la panne totale).
- `convDernierMessageId(uid, cid)` lit la ligne **du compte** (`id=eq.`, vérifié :
  une conversation est toujours captée sous le compte de sa boîte) et rend
  `itemId` + `allowReply` — et rend son objet **même sans message lisible**, pour
  que le bilan distingue « pas captée » de « captée mais vide » : deux causes,
  deux phrases.
- `scripts/audit-repondre.cjs` **EXÉCUTE** le vrai `background.js` dans un `vm` et
  compte ce qui part chez Vinted : **30 contrôles**. Prouvé en **réaffaiblissant**
  la règle (identité du vendeur retirée, refus de Vinted ignoré) → **5 rouges**,
  dont « aucune réponse à quelqu'un qui LUI vend — envois=1 ». *« La fonction
  n'existait pas avant » n'est pas une preuve.*
- `scripts/bancs/repondre.cjs` rend le panneau dans **quatre** états et exige que
  le texte **suive la donnée** (deux jeux de chiffres, deux rendus différents —
  un texte figé passerait sinon). **7 rouges** sur un rendu réaffaibli à « Elle
  répond à tout ».
- `EXT_CAPACITES.repond = '5.77.0'`, extension en **5.77.0**, zip régénéré,
  `EXT_ATTENDUE` suivie. ⚠️ **Mesuré le 19 septembre : `panel_diag_capture.ver`
  est ABSENT** alors que `majAt` est de l'heure — son extension est donc encore
  antérieure à la 5.63. Tant qu'il ne l'a pas remplacée, **rien ne partira**, et
  l'app le dit (`extSait('repond') === 'retard'`).


### Les offres reçues reviennent, en tête de Messages (proposition 6, 6 octobre)
Retirées de l'accueil (28 sept.) puis de la cloche (30 sept.) avec la promesse
d'un « onglet dédié » ; leur lecture avait disparu le 3 octobre. Mesuré : **37
offres en 14 jours, toutes connues par EMAIL** (`email_offer_*`) ; seules 3
conversations captées portent une offre en attente, et elles sont vieilles.
- Messages ouvre sur « N offres à trancher » : la règle `offresAtraiter` (compte,
  chronologie, titre non ambigu) écarte celles réglées par une vente, et **le
  dit** (« 1 autre déjà réglée par une vente, mise de côté »). « c'est fait »
  range une offre (`vinted_offers_done`, synchronisé, rattrapé par `onCloudReady`).
- Lecture des **14 derniers jours seulement, en scalaires** (`meta->>`, §4.4).
- ⚠️ **L'email ne porte aucun identifiant d'annonce** (0/518) : ni « ton prix »
  ni « la remise demandée » ne sont écrits — les tirer du titre serait le
  rapprochement interdit (§5). Le repère montré est celui du **modèle** (prix
  moyen de revente, au moins 3 ventes), dit comme tel.
- On y répond sur Vinted, sur le compte nommé (une ligne d'en-tête quand elles
  sont toutes sur le même, sur chaque ligne sinon — §7).
- Banc `messagerie.cjs` : l'offre récente seule (ni la vieille, ni la réglée),
  le repère du modèle, aucune remise inventée, « c'est fait » gardé ; règle
  retirée ⇒ 4 rouges. `audit-offres-titre.cjs` accepte la phrase en ternaire
  (vingt-septième cri au loup évité : la règle, pas l'orthographe).


### ⚠️⚠️ LA MESSAGERIE INTÉGRÉE REVIENT — IL L'A REDEMANDÉE (3 octobre, 5.135)
Julien : « il doit y avoir la messagerie intégrée des derniers comptes, avec la
possibilité de répondre et de faire l'offre ». Ça **remplace** sa demande de
septembre (« enlève les messages, mets juste qu'il y en a de nouveaux ») :
c'est lui qui la redemande, ce n'est pas un retour en arrière à corriger.
- **La liste** (`data-messagerie`) : toutes les conversations captées, tous
  comptes, **non lues d'abord**, le compte nommé sur chaque ligne (la liste
  mélange ses comptes — là, la ligne distingue). 40 puis « Voir plus ».
- **Le fil** s'ouvre au clic : moisson d'abord, sinon **l'extension le lit**
  (`GET /api/v2/conversations/{id}`, au nom du compte connecté dans Chrome),
  sinon le repli serveur d'avant.
- **Les offres** : `offreEnAttenteDe` (même règle que le moteur de l'extension :
  l'acheteur, la courante, statut 10, un montant, transaction + offre) →
  « Accepter » (**confirmation d'abord** : ça vend la paire) / « Refuser », et
  « Faire une offre » / « Contre-offre » sur la transaction du fil.
- Côté extension, `EXEC_PERMIS` s'élargit à **ces trois gestes et cette seule
  lecture** — rien d'autre (`audit-exec.cjs`, 12 contrôles : DELETE et variantes
  refusés, autre compte refusé). Tout passe par `executerPourApp` : origine de
  l'app, garde STRICTE, **dans la file Vinted** (une requête à la fois). Une
  LECTURE ne consomme pas le plafond de 20 actions/heure ; un geste, si.
- `EXT_CAPACITES.messagerie = '5.135.0'` : une extension plus ancienne ne voit
  **aucun bouton d'offre** (il ne pourrait pas marcher), et la raison est dite.
- Banc `messagerie.cjs` (rejoue le vrai dialogue du pont, deux tailles).


### ⚠️⚠️ LE COFFRE EFFAÇAIT SA FICHE RICHE SUR UNE LECTURE RATÉE (4 octobre, 5.150)
Suite de la passe fiabilité, et la leçon que ce fichier répète : *un banc qui
énumère à la main ne couvre que ce qu'on a pensé à écrire*. En balayant **tout**
`background.js` (14 lire-fusionner-réécrire), deux sites du COFFRE — la source
qui sert à RECRÉER une annonce disparue (§47 : description + photos HD) — n'étaient
**ni gardés, ni dans `audit-fusion`** :
- **`archiverAnnonce`** (par article, appelé L841) lisait `coffre_{uid}_{id}`
  puis complétait depuis l'ancienne fiche (`const anc = (rows && …) || null`)
  **sans** garde `=== null`. `sbGet` rend `null` quand la base n'a pas répondu :
  `anc` valait alors `null`, la branche « complète depuis l'existant » était
  sautée, et la fiche **PAUVRE** du dressing (pas de description, une vignette)
  était réécrite **par-dessus la fiche riche**. `null` = pas su (on n'écrit pas) ;
  `[]` = première sauvegarde (écriture légitime) — seul `null` bloque.
- **`archiverLot`** (le LOT, appelé à **CHAQUE visite Vinted**, L849/L2348 — le
  chemin le plus fréquent) lisait la famille `id=like.coffre_{uid}_*` en
  `sbGet(...) || []` : une lecture ratée valait « coffre vide » → mêmes fiches
  riches réécrites appauvries. Et c'est une famille **NON BORNÉE** (une ligne par
  annonce, tous comptes) → §4.5, tronquée à 1000 en silence. Passé en `sbGetTout`
  (paginé, `null` si une page échoue) + garde `=== null` → on n'écrit pas.
- `audit-fusion.cjs` porte les deux : `archiverAnnonce` dans la table CAS
  (`id=eq.coffre_*`), `archiverLot` dans un bloc dédié (la famille ne rentre pas
  dans le fetch `id=eq.` du harnais) — **lecture KO, écriture OK**, le cas qui
  détruit, plus l'autre sens. **§6.1 : 2 rouges sur le code d'avant** (« la ligne
  est réécrite : desc="", 0 photo(s) »), 0 après, les 59 audits verts, build vert.
- **Aucune entrée d'`EXT_CAPACITES`** : correction de fiabilité, l'app ne promet
  rien de neuf. Extension **5.150.0**, zip régénéré, `EXT_ATTENDUE` suivie.


### ⛔ L'acceptation automatique des offres est RETIRÉE (5 octobre, 5.159)
Julien : « enlève l'acceptation de l'offre » — après que je la lui ai reproposée
par erreur (elle était coupée depuis le 4 octobre, mais la ligne du §3 la disait
encore « livrée, ne pas retirer » : un dossier en retard sur une décision fait
refaire l'erreur à la session suivante).
- **Extension** : le moteur (`autoAccepterOffres`, `offresEnAttente`,
  `planchers`, le salut automatique, `repondreOffre`, l'interrupteur local) est
  supprimé, son appel à chaque visite aussi. Reste `EXEC_PERMIS` : l'acceptation
  d'UNE offre depuis la messagerie, sur son clic.
- **App** : plus de champ « Min. accepté », plus de bandeau « N prix planchers »,
  plus de carte dans Réglages, plus de capacités `offres`/`offresapp`. Les
  planchers déjà saisis restent en base (rien n'est effacé), sans effet.
- **Mesuré avant** : son extension installée (5.128) n'a que l'ancien
  interrupteur local ; `panel_min_prices` porte 5 planchers (1 à 20 €), sur des
  annonces **toutes fermées ou disparues** — elle ne peut donc rien accepter
  aujourd'hui. Le geste qui ferme la question pour de bon : installer la 5.159.
- `audit-offres-auto.cjs` porte l'invariant (aucun code ne construit `/accept`
  hors de la liste blanche, aucun reste du moteur, aucune promesse dans l'app,
  et l'autre sens) : **8 rouges** sur le code d'avant. `capacites.cjs` exige,
  même avec des planchers en base et dans les six états du pont, qu'aucune
  promesse ni aucun « Min. accepté » n'apparaisse.


### eBay « de ouf » : l'annonce reliée à sa paire, l'offre aux observateurs, l'anti double vente (5 octobre)
Julien : « pour eBay je ne sais pas pourquoi le site est si peu développé, tu as
accès à mon compte et tu ne fais rien de ouf ». **Mesuré le jour même** :
`ebay_listings` = **2 annonces actives, AUCUNE n'a de SKU** ; `ebay_orders` = 0.
Rien ne reliait donc une annonce eBay à une paire : une paire vendue sur Vinted
pouvait rester en vente sur eBay sans que VRM le voie — sauf à comparer les
titres, ce que §5 interdit.
- **L'identité d'une annonce eBay = son SKU `VRM-{cleNum(n°)}`** (champ
  « étiquette personnalisée »). La publication le pose à partir du **numéro** de
  la paire choisie (`item.numero`), **jamais** d'un `sku` envoyé par le
  navigateur ; un numéro illisible ⇒ 400, rien n'est publié (pas de faux lien).
  Une annonce existante se relie d'un clic (« Relier à une paire », N° tapé ou
  choisi, confirmation qui montre les DEUX titres) — la paire à la **même
  photo** est proposée en tête, **jamais** un classement par titre. Lecture
  STRICTE (`numDeSkuEbay`) : seul un SKU « VRM-… » entier donne un numéro, un SKU
  à lui (« 12345-ABC ») ou des chiffres nus ne désignent rien. Le serveur porte
  une copie de `cleNum` : `audit-ebay-route.cjs` exécute celle de l'app et
  compare leurs sorties (§11).
- **`api/ebay` — quatre actions, toutes derrière la session du propriétaire
  (401/403, zéro appel eBay sinon)** :
  · `sku` `{itemId, numero}` → Trading `ReviseFixedPriceItem`
    `<Item><ItemID/><SKU>VRM-n</SKU></Item>` ;
  · `offreinfo` → `GET /sell/negotiation/v1/find_eligible_items?limit=200`
    (`X-EBAY-C-MARKETPLACE-ID: EBAY_FR`), rend `{eligibles:[listingId], complet}`.
    ⚠️ eBay répond **204** quand aucune annonce n'est éligible : c'est « lu,
    aucune », pas une panne ; une panne rend 5xx **sans liste** ;
  · `offre` `{listingId, remise (entier 5–50), message? (≤ 2 000), confirme:true}`
    → éligibilité **revérifiée chez eBay** au moment d'envoyer (pas éligible ⇒
    409, vérification ratée ⇒ 5xx, rien n'est posté), puis
    `POST …/send_offer_to_interested_buyers` `{allowCounterOffer:false,
    offerDuration:{DAY,2}, offeredItems:[{listingId, discountPercentage:"N",
    quantity:1}]}`. Une coupure après l'envoi ⇒ 504 `incertain` (« je ne sais
    pas si elle est partie, regarde sur eBay ») ;
  · `retirer` `{itemId, confirme:true}` → Trading `EndFixedPriceItem`
    (`NotAvailable`) — sans retour côté eBay, d'où la confirmation exigée **par
    le serveur**, pas seulement par l'écran ; une coupure ⇒ 504 `incertain`.
  `offre` et `retirer` refusent **avant tout appel eBay** sans `confirme === true`
  (un `'true'` ou un `1` ne suffit pas). Les messages d'eBay remontent tels
  quels, **sans rien qui ressemble à un jeton** (`messageEbaySur`).
- **L'offre aux observateurs est l'équivalent eBay de la remise aux favoris de
  Vinted (§3 l'autorise)** : c'est eBay qui choisit les destinataires, VRM ne
  nomme personne et n'écrit à personne, et l'envoi part sur SON clic + une
  confirmation qui dit « si l'une accepte, la paire est vendue à ce prix ». Le
  bouton n'existe **que** sur une annonce qu'eBay déclare éligible (« Faire une
  offre aux N observateurs ») ; « pas d'observateur à qui l'envoyer » est dit
  **une fois** au-dessus de la liste (§7) ; éligibilité illisible ⇒ ni bouton
  ni phrase. `WatchCount` est maintenant rangé en `observateurs` (nombre, `null`
  si absent) : c'étaient des personnes qui suivent l'annonce, l'écran disait
  « vues » — `vues` reste pour les lecteurs d'avant.
- **L'anti double vente eBay, dans les deux sens — UNE règle**
  (`doublesVenteEbay`, à côté de `doublesVenteLbc`), rendue par l'écran
  eBay → Annonces **et** le centre de notifications (`?tab=ebay_annonces`) :
  · paire **prouvée** vendue sur Vinted (`lireVentesVintedProuvees` : transaction
    → `item_id` + un état de commande qui ne la fait pas revenir — la règle de
    l'écran Leboncoin et de l'extension, paginée et **stricte** : `lireTout(…,
    {strict:true})` rend `null` plutôt qu'une demi-liste) dont le SKU est sur une
    annonce eBay active ⇒ « Retirer d'eBay » (une confirmation « sans retour »).
    Une AUTRE annonce Vinted du même N° en vente et pas vendue ⇒ la paire est
    revenue : rien. Une conversation (état vide) ou une vente annulée : rien ;
  · commande eBay **engagée** (ni annulée, ni remboursée, ni paiement échoué) dont
    le SKU désigne une paire encore en vente sur Vinted ⇒ « retire-la de Vinted »
    avec le lien vers SON annonce — VRM ne touche jamais une annonce Vinted (§3).
    Vendue aussi sur Vinted ⇒ « une des deux ventes ne pourra pas partir ».
  · une annonce ou une commande **sans SKU** ne désigne RIEN, même au titre
    identique : l'écran la dit « pas reliée » (une phrase au-dessus de la liste,
    la pastille sur la carte).
  · « pas su » (ventes Vinted, ventes eBay, annonces Vinted illisibles) ⇒ AUCUNE
    alerte, et **une** ligne qui dit ce qui n'a pas pu être lu et ce que ça
    empêche. Les alertes passent AVANT « pas encore d'annonce » : une paire
    vendue sur eBay sort justement de la liste.
- ⚠️⚠️ **TROUVÉ EN ÉCRIVANT : LA SYNCHRO EFFAÇAIT SES ANNONCES SUR UN HOQUET
  D'eBAY.** `handleSync` réécrivait `ebay_listings`, `ebay_orders` et
  `ebay_inventory` **même quand la lecture avait échoué** — avec une liste vide.
  L'écran disait alors « pas encore d'annonce eBay », et l'anti double vente ne
  voyait plus rien à retirer. Une source qui n'a pas répondu garde sa dernière
  capture ; la réponse dit ce qui a été lu (`lu`).
- **Le SKU d'une variante n'est pas celui de l'annonce** : `<Variations>` est
  retiré avant de lire `<SKU>`.
- Trois bancs eBay étaient **rouges depuis la fermeture de la route le matin
  même** (ils appelaient sans session) : `ebay-api`, `ebay-write` et
  `ebay-callback` présentent maintenant la session du propriétaire (et la
  demande signée pour le retour de consentement) — ils mesuraient le 401, plus
  la route.
- Preuves : `audit-ebay-route.cjs` **77 contrôles, 55 rouges** sur le code
  d'avant ; banc `scripts/bancs/ebay-annonces.cjs` (données inventées, il vit
  dans le dépôt, deux tailles + un passage « pas su ») — **59 contrôles, 24
  rouges** sur le build d'avant (les 9 verts y sont les contrôles d'ABSENCE,
  vacants par construction). Il juge les `data-*` et le **corps exact** de ce
  qui part vers `/api/ebay`, et vérifie que **Annuler n'envoie rien**.
  `verif_visuel.cjs` (vraies fixtures) reste conforme aux deux tailles.
- ⚠️ **Rien n'a été appelé chez eBay pour de vrai** (ni en production) : les
  noms d'éléments (`SKU`, `WatchCount` dans `GetMyeBaySelling`) et les deux
  routes de négociation viennent de la documentation d'eBay. **Le premier geste
  de Julien** : ouvrir eBay → Annonces, relier ses 2 annonces (« Relier à une
  paire »), puis « ↻ Rafraîchir depuis eBay » sur Compte eBay — si la carte
  repasse « pas reliée », c'est que `GetMyeBaySelling` ne rend pas le SKU comme
  prévu, et c'est ça qu'il faut regarder, pas l'écran.


### eBay : « au-dessus, ça accepte » — c'est eBay qui accepte, au seuil qu'il fixe (9 octobre)
Julien : « je veux juste définir une règle sur chaque annonce et à chaque offre
au-dessus ça accepte ». Fait SUR eBAY seulement, avec le réglage natif d'eBay
(Offre directe : `BestOfferAutoAcceptPrice`, et en option le refus
`MinimumBestOfferPrice`) ; Vinted et l'extension ne changent pas (§3).
- **Fait** : actions `regleoffre` (pose, change, retire ; `ReviseFixedPriceItem`,
  `DeletedField` pour retirer) et `regleoffrelire` dans `api/ebay.js` (toujours
  12 fonctions) ; ligne `ebay_offres{_clé}` par compte eBay
  (lire-fusionner-réécrire gardé : lecture ratée ⇒ rien n'est écrit, et une
  lecture n'écrase pas une plus récente, `lueA`) ; la synchro lit la règle dans
  les GetItem qu'elle faisait déjà (zéro appel de plus, rien dans
  `ebay_listings`) ; carte « Offres reçues : eBay accepte dès X € » ou « Définir
  une règle d'offre », modification en place ; « Une règle pour toutes » (%,
  aperçu arrondi au centime SUPÉRIEUR, une par une, Arrêter, bilan dont la somme
  vaut le total) ; champs à la création, dans les brouillons et le
  planificateur (sans règle, le XML envoyé est celui d'avant, au caractère
  près) ; un changement de prix (carte ET baisse des paires qui dorment) relit
  la règle et dit ce qu'il en reste ; déconnexion d'un compte eBay et « Fermer
  mon compte » disent combien d'annonces gardent une règle chez eBay.
- **Décisions** : trois états (connue · aucune · pas su ; une lecture de plus de
  30 jours, un prix changé depuis, des offres dont on ne sait pas si elles sont
  actives valent « pas su », qui n'affiche AUCUN montant) ; le prix et la règle
  que Julien a VUS sont des gardes serveur (`prixVu`, `attendu` : 409 s'ils ont
  changé chez eBay — une règle existante jamais lue n'est pas écrasée sans le
  lui redemander) ; un seuil sous la moitié du prix (« 7 » au lieu de « 72 »)
  exige `sousMoitie` ; la base est marquée « en cours » AVANT l'écriture chez
  eBay ; sans `<Ack>` ou panne d'eBay (`SystemError`, classe absente) ⇒
  relecture, jamais « refusé » ; le refus existant est RENVOYÉ quand on ne le
  touche pas (sinon eBay peut le faire sauter) ; le compte de L'ANNONCE, jamais
  celui de la vue ; pas de règle sur une paire vendue ailleurs ou en vente sur
  deux comptes (retirer reste possible, un clic, sans feuille) ; l'écran dit les
  deux fenêtres où eBay vend sans que VRM le voie (ventes eBay relues à
  l'ouverture au-delà de 6 h quand une règle est posée ; retrait automatique
  seulement VRM ouvert). Couleurs : texte pour un ✓ sans réserve, ambre pour
  tout le reste — jamais de vert.
- **Preuves** : `audit-ebay-route.cjs` section 12 (**126 contrôles**, la
  route exécutée ; **105 rouges** sur la base d'avant, `worktree-wf_d62e1db4-b5c-1`) ;
  `prouve-regle-offre.cjs` (**16 mutations** de la route, chacune rouge sur les
  contrôles nommés ; XML de publication sans règle identique à celui d'avant,
  12 048 caractères, et avec `offre: null` ; une route qui appellerait
  `RespondToBestOffer` fait rougir `audit-offres-auto.cjs`, section 5) ; banc
  `ebay-regle-offre.cjs` (port 4761, données inventées, deux tailles, **202
  contrôles**) prouvé par `prouve-banc-regle-offre.cjs` (**11 mutations** de
  l'écran, chacune rouge ; **47 rouges sur 53** sur le build d'avant) ; `ebay-form`,
  `ebay-programmer`, `annonces-carte` étendus — sur le build d'avant, **2**, **3**
  et **3 rouges** (le formulaire, les brouillons programmés, la baisse d'une
  paire qui dort sous une règle). `audit-ebay-route.cjs` entier : 354 contrôles.
  ⚠️ **Trois bancs eBay mesuraient une forme d'avant** (§6.3) : `ebay-write`
  jugeait le DERNIER appel Trading — or un changement de prix relit maintenant
  l'annonce après la révision (rouge sur une route intacte) ; `ebay-programmer`
  jugeait les brouillons illisibles pendant « charge » (rouge sous charge) ;
  `ebay-form` mourait sur un build sans le champ au lieu de rapporter.
  ⚠️ **Deux contrôles du banc étaient des courses d'horloge** (« Arrêter »
  pendant le 1er envoi, quitter l'écran pendant le 2ᵉ) : rouges une fois sur
  quelques-unes à 1512 px sur une machine chargée, sur un code intact. Le faux
  eBay RETIENT maintenant la requête visée jusqu'au geste (`retenir`). *Un
  geste « pendant » se joue sur une requête tenue, jamais sur un délai.*
  ⚠️ Vu au rendu : l'anneau de focus de TOUTE l'app était encore le vert de
  l'ancienne palette menthe (`#0f6b4f`, posé après la règle aux couleurs de la
  marque, il l'écrasait) — remis au bleu de la marque, le sombre suit
  `data-theme`.
- **Non mesuré (eBay et la production sont bloqués d'ici, rien n'a été appelé
  pour de vrai)** : les noms et places des éléments dans `ReviseFixedPriceItem`
  et `AddFixedPriceItem` (doc d'eBay) ; `DeletedField` sur ces chemins ; que
  `GetItem` rende les seuils au jeton du vendeur et qu'« absent » veuille dire
  « pas de seuil » ; que la catégorie 15709 sur eBay.fr accepte le seuil (sinon
  eBay active les offres sans le montant : l'écran le dit) ; « strictement sous
  le prix » (23004) et « refus sous l'acceptation » (sources tierces) ; ce que
  `ReviseInventoryStatus` fait d'une annonce à seuils (effacer, garder, refuser :
  les trois issues sont tenues, l'écran ne dit que ce qu'il a relu) ; une offre
  égale au seuil acceptée ; le délai de propagation d'une révision (VRM relit
  une 2ᵉ fois après 2 s) ; une offre déjà faite et en attente acceptée dès la
  pose (la feuille le dit comme une possibilité) ; la révision d'une annonce
  PROGRAMMÉE (refusée par VRM, 409). **Premiers gestes de Julien** : eBay →
  Compte eBay → « ↻ Rafraîchir depuis eBay » (ses 2 annonces passent de « — » à
  leur vrai état) ; relier ses 2 annonces à leur paire ; poser une règle sur UNE
  annonce et lire le message (« ✓ … » ou « activé les offres mais pas gardé le
  montant ») ; la retirer ; changer le prix d'une annonce à règle et lire ce que
  VRM a relu.

#### Revue du 11 octobre — neuf défauts signalés, neuf reproduits, neuf corrigés
Chaque défaut a été REPRODUIT d'abord (la vraie route dans le harnais
d'`audit-ebay-route`, l'app rendue sur données inventées), puis corrigé à la
racine, rouge sur 2a34c1c et vert après.
- ⚠️⚠️ **Deux gestes sur deux cartes du même compte s'effaçaient dans
  `ebay_offres`** (pose sur la Nike, retrait sur la Samba, à 0-100 ms) : la base
  disait « aucune » sur une annonce qu'eBay vendait dès 72 €, et les DEUX
  réponses disaient `range:true`. Conséquences mesurées : carte « aucune », bloc
  « ce que ça engage » qui ne la compte plus, ventes eBay plus relues à
  l'ouverture pour ce compte. Cause : lire-fusionner-réécrire la ligne ENTIÈRE
  (upsert), sans verrou ni version — la règle `lueA` ne protégeait que contre
  une lecture plus ancienne fournie DANS l'appel, pas contre la copie périmée
  des AUTRES annonces qu'un écrivain concurrent réécrit.
  ⇒ `modifierDonnee` (`api/_lib/ebay.js`) **compare-et-échange** sur
  `data.rev` : PATCH filtré `data->>rev=eq.N` (Postgres réévalue le filtre
  après avoir pris le verrou de la ligne : un écrivain devancé reçoit 0 ligne,
  relit et refait SA fusion sur ce que l'autre a écrit) ; ligne absente ⇒
  INSERT sans fusion (409 ⇒ on relit). Lecture ratée ⇒ rien n'est écrit,
  toujours. `[R-concurrence]` : **3 rouges sur 2a34c1c** (pose + retrait, deux
  poses, deux premières poses sur une ligne absente), 0 après ; mutation
  `sans-cas` (l'écriture sans la version) ⇒ rouge.
  ✅ **17 octobre** : `modifierComptes` (registre `ebay_comptes`) et
  `sortirDesAnnonces` (`ebay_listings`) passent aussi par `modifierDonnee`
  (audit : « deux retraits simultanés », rouge sur l'avant). Restent les
  brouillons (écrits par l'app).
- ⚠️⚠️ **Fermer « Une règle pour toutes » pendant un lot arrêtait le lot en
  silence** — la réponse EN VOL n'était jamais appliquée (la carte disait
  « aucune règle » quand eBay en tenait une), les cartes du lot restaient
  grisées pour toujours, et le bandeau « lot interrompu » n'apparaissait qu'au
  montage SUIVANT de l'écran. ⇒ La porte est **grisée pendant un lot** (on
  arrête par « Arrêter », qui fait un bilan) ; et si le panneau disparaît quand
  même (une sonde de connexion qui hoquette le démonte), la réponse en vol
  s'applique à la carte, les cartes sont rendues, l'écran relit la base et
  **dit** l'arrêt tout de suite (`onInterrompu`). Banc bloc 14 : 4 rouges par
  taille sur 2a34c1c ; mutation `porte-lot` ⇒ SEUL le contrôle de la porte
  rougit (fermer pour de vrai ne casse plus rien d'autre — c'est ce qui prouve
  le démontage), `porte-et-demontage` ⇒ les trois conséquences rougissent.
- **`verifie: null` voulait dire deux choses, l'écran n'en connaissait
  qu'une** : sans lecture, la route n'a pas pu relire ; AVEC une lecture, elle a
  relu le BON montant et seul l'état des offres manque (eBay ne montre pas
  `BestOfferEnabled`). La carte disait « je n'ai pas pu le relire — Relire chez
  eBay » — une phrase qui ne venait pas de la donnée (§5), et un geste qui
  rendrait la même chose. ⇒ Septième issue, `offres-inconnues` : le seuil RELU
  est dit, avec « regarde l'annonce sur eBay » et le lien ; le lot la compte à
  part (`data-regles-offres-inconnues`).
- **L'aperçu « Une règle pour toutes » calculait sur l'ancien prix** (celui de
  la liste) pendant que la carte affichait le prix relu chez eBay : 85,50 € «
  dès » sur une annonce à 80 €. ⇒ `prixDe(it)`, UNE source pour la carte,
  `etatDe` et l'aperçu (§11) ; ce qui part porte `prixVu` 80.
- **Après un lot, changer le pourcentage laissait « ✓ réglée » sous « dès
  72,00 € »**. ⇒ Une issue porte le montant ENVOYÉ (`seuilEnvoye`) et ne se
  montre que sous une ligne qui propose ce montant-là.
- **« Dont 1 lue il y a plus de 7 jours » sans qu'aucune carte ne le dise**
  (lecture de 7 j ½ : `> 7 × 24 h` en haut, jours arrondis `> 7` sur la carte).
  ⇒ `ageRegleJ` / `regleVieille`, une règle pour les deux.
- **✏️ Modifier le prix : « 72 € » ou « 0 » n'étaient pas envoyés et l'écran
  disait « ✓ Modifié sur eBay »** (régression de `prixChange` : illisible valait
  « inchangé »). ⇒ Le prix tapé se lit par `montantSaisi` (§11) ; non vide et
  illisible ⇒ « Un prix en euros… — rien n'a été envoyé à eBay », aucun envoi.
- **Banc `ebay-regle-offre` : deux attentes fixes** (900 ms après « Oui »,
  1 200 ms après l'ouverture) — rouge sur une app intacte dès que la machine
  rame ou que les ventes Vinted mettent du temps à arriver (l'app grise alors
  « Définir / Modifier », à raison). ⇒ Le banc attend que le faux eBay ait
  RÉPONDU puis que la carte ne soit plus en envoi (`data-regle-envoi`), et le
  VERDICT des ventes rendu (`data-regle-bloquee` ≠ « en-cours »). Reproduit à
  coup sûr avec deux leviers ajoutés au banc : `BANC_EBAY_DELAI=1500` (faux eBay
  lent) ⇒ l'ancien banc **8 rouges sur 8** au bloc 8 sur l'app intacte, le neuf
  0 ; `BANC_TXN_DELAI=7000` (ventes lentes) ⇒ l'ancien **2 rouges**
  (`locator.click: Timeout 5000ms`), le neuf 0. `PORT` se règle par
  l'environnement (aussi pour `ebay-annonces`, `ebay-programmer`, `ebay-form`,
  `ebay-comptes`, `annonces-carte` : lancés un par un sur 4781-4786, tous verts). *Un geste se juge sur sa réponse appliquée, jamais sur un
  délai* — la leçon de « retenir », appliquée aux poses une par une.
- **Preuves** : `audit-ebay-route.cjs` **357 contrôles** (3 rouges sur
  2a34c1c) ; `prouve-regle-offre.cjs` **22 sur 22** (17 mutations de la route,
  dont `sans-cas` et `rangement` réancrée sur `modifierDonnee` ; XML sans règle
  identique à celui d'avant) ; banc `ebay-regle-offre.cjs` **234 contrôles, 0
  rouge** (blocs 8, 11, 14 : **20 rouges** sur le build de 2a34c1c, exactement
  les dix contrôles visés par taille, les autres contrôles de ces blocs verts) ;
  `prouve-banc-regle-offre.cjs` **26 sur 26** (18 mutations de l'écran, dont 7
  nouvelles ; `porte-lot` et `porte-et-demontage` vérifient QUELS contrôles
  rougissent, pas seulement le bloc). Tous les audits verts (84).
- **Non mesuré** : les deux formes du compare-et-échange contre la VRAIE
  PostgREST (`PATCH …&data->>rev=eq.N&select=id` avec `return=representation`,
  `data->>rev=is.null` pour une ligne d'avant, 409 sur un INSERT en doublon) —
  servies par le faux de l'audit, jamais envoyées à la base (aucune écriture en
  production) ; le chemin « panneau démonté, écran encore là » n'a été joué
  qu'en réaffaiblissant la porte (la sonde de connexion qui le déclencherait ne
  se pilote pas au banc).

#### Revue du 11 octobre, tour 2 — sept défauts signalés, sept reproduits, corrigés
Chaque défaut REPRODUIT d'abord avec la sonde du relecteur sur bac8da1 (la vraie
route dans le harnais d'`audit-ebay-route`, l'app rendue sur données inventées),
corrigé à la racine, puis : rouge sur bac8da1 (copie `git archive`, contrôle lancé
DEPUIS elle, §6.1), vert après, rouge sous une mutation qui réaffaiblit le correctif.
- ⚠️⚠️ **Une lecture RATÉE effaçait une règle ACTIVE connue.** Un GetItem qui
  hoquette pendant la synchro ou « Relire chez eBay » rangeait `{lu:false,
  raison:'lecture-ratee'}` — plus récent, donc gagnant — par-dessus « eBay accepte
  dès 72 € ». Conséquences reproduites : ligne « pas su » en gris (sans risque),
  annonce sortie de « ce que ça engage », et plus de relecture des ventes eBay à
  l'ouverture pour ce compte (le filtre « règle active » ne la voyait plus),
  pendant qu'eBay vendait au seuil. Et c'est justement quand une règle est active
  que cette synchro tourne. ⇒ `rangerReglesOffre` : une lecture ratée ne remplit
  qu'une place VIDE — jamais par-dessus une règle connue, ni par-dessus une
  écriture incertaine (`en-cours`, `incertain`, `apres-ecriture` restent : elles
  disent un risque). L'écran ne la pose plus localement non plus, et DIT combien
  de relectures ont raté (« eBay n'a pas rendu N annonces : VRM garde ce qu'il en
  savait »). *Rien lu ne vaut pas rien, y compris quand « rien lu » est plus
  récent.*
- ⚠️ **Course : `lueA` était l'heure de la RÉPONSE.** Une lecture partie AVANT une
  pose et revenue APRÈS se croyait plus fraîche que la relecture de la pose et la
  réécrivait (« aucune » sur une annonce qu'eBay vend dès 72 €, synchro ET
  « Relire »). ⇒ `lueA` = l'heure où la question PART chez eBay (`t0`, dans
  `lectureRegleDe`, une lecture pour la synchro, la relecture, la pose, le prix et
  la publication). Et `garder` (la liste complète d'une synchro) effaçait la
  règle d'une annonce publiée PENDANT la synchro (liste lue avant elle) : il
  porte maintenant l'heure de la liste (`{ids, a}`) et n'efface qu'une entrée
  PLUS ANCIENNE qu'elle. L'autre sens est gardé : une annonce terminée, rangée
  avant la liste, en sort toujours.
- **Montants qui s'arrondissent à 0** : `montantOk` acceptait 1e-9 (« > 0 » et
  1e-7 de tolérance) ; la création envoyait `BestOfferAutoAcceptPrice 0.00` (et
  `MinimumBestOfferPrice 0.00` SANS aucune confirmation). ⇒ au moins un centime
  APRÈS arrondi, dans la route et dans l'app (la même copie, `[R-§11]` compare
  leurs sorties, cas 1e-9 / 5e-324 / 0,004 / 0,01 compris). Ce qu'eBay fait d'un
  seuil à 0,00 n'est pas mesuré — il ne part plus.
- ⚠️⚠️ **✏️ « Modifier le prix / le stock » gardait le prix de la LISTE** (n° 4 et
  n° 7, une cause). Après une 409 « prix-change », la carte affichait le prix relu
  chez eBay (95 €, ou 80 €) et le champ Prix restait « 90,0 » (initialisé une
  fois sur `it.price`) : changer le STOCK seul renvoyait 90 € à eBay, avec
  « ✓ Modifié sur eBay » — et, sous une règle, se faisait refuser par la garde de
  la règle. ⇒ le champ part du prix de la CARTE (`prixCarte`, la même source que
  l'en-tête, §11) et `price` vaut `null` tant qu'il n'est pas tapé : le prix ne
  part que TAPÉ et différent.
- **« Seuil relu, offres activées ou non pas montré » parlait de trois voix** : la
  carte « regarde l'annonce sur eBay », la ligne du haut « pas encore lue —
  Relire chez eBay » (une relecture en boucle, qui rendait la même chose),
  l'aperçu du lot « relis-la d'abord ». ⇒ UNE règle, `PAS_SU_SANS_RELECTURE` /
  `seRelitChezEbay` (illisible · devise · offres-inconnues), lue par la ligne du
  haut, « Relire chez eBay » et le lot : la ligne du haut la dit à part avec son
  geste (le lien vers l'annonce) et ne propose « Relire » que s'il reste une
  annonce vraiment pas lue ; le lot lui donne un statut propre (`a-voir-ebay`,
  pas cochable) ; le panneau montre le seuil lu. ⚠️ **Trouvé en reproduisant** :
  « Définir une règle » sur cette annonce envoyait `attendu:'inconnu'` ⇒ 409
  « eBay a déjà une règle » ⇒ même état ⇒ même 409, **sans fin**. L'état porte
  maintenant `lu`, la garde l'envoie (ce que le panneau montre), et la pose
  active les offres (`BestOfferEnabled`).
- **Lot : « 1 à revoir » et plus aucune ligne pour dire laquelle** (régression
  des correctifs #4 et #5 du premier tour : le montant de la ligne est recalculé
  sur le prix relu, et l'issue ne s'affichait que sous le montant envoyé). ⇒
  « à revoir » s'affiche toujours sur SA ligne — rien n'a été posé, la condition
  du montant ne s'y applique pas — et dit le prix relu (« le prix sur eBay est
  maintenant de 95,00 € — rien n'a été envoyé, le montant est recalculé »).
- **Preuves** : `audit-ebay-route.cjs` **377 contrôles** (`[R-lecture-ratee]`,
  `[R-course]` — lectures TENUES, jamais un délai —, `[R-mont]` et `[R-crea]`
  étendus) : **16 rouges sur bac8da1**, 0 après ; `prouve-regle-offre.cjs` **26
  sur 26** (21 mutations de la route, dont 4 nouvelles : `lecture-ratee-remplace`,
  `luea-arrivee`, `garder-sans-age`, `montant-zero` ; XML sans règle toujours
  identique, 12 048 caractères). Banc `ebay-regle-offre.cjs` bloc **15** (50
  contrôles, deux tailles) : **20 rouges sur le build de bac8da1** — exactement
  les dix contrôles visés par taille, les `finPage` verts — et **284 contrôles, 0
  rouge** en entier ; `prouve-banc-regle-offre.cjs` : 7 mutations nouvelles
  (`champ-prix-fige`, `offres-inconnues-relire`, `offres-inconnues-ligne`,
  `offres-inconnues-lot`, `attendu-inconnu`, `issue-a-revoir`,
  `relire-ratee-locale`), chacune rouge sur SON contrôle et verte sur ceux
  qu'elle ne vise pas ; l'ancre d'`issue-montant` suit la nouvelle condition ;
  les **25 mutations** relancées une par une sur ce code : **25 rouges sur 25**
  (aucun contrôle précis de `porte-lot` / `porte-et-demontage` déplacé).
  Les 84 audits verts. Bancs eBay lancés un par un (ports 4792-4798) :
  `ebay-annonces`, `ebay-programmer`, `ebay-form`, `ebay-api`, `ebay-write`,
  `ebay-callback`, `ebay-deletion` verts.
  ⚠️ **Deux bancs rouges, et ils l'étaient AVANT** (mesuré sur le build de
  bac8da1, lancés seuls) : `ebay-comptes` « publier une paire libre » tombe une
  fois sur deux ou trois sur les deux builds (« element is outside of the
  viewport » puis « not stable » sur « Oui, publier » à 1512 px — la feuille
  bouge pendant le clic ; 2 rouges sur 3 passes sur bac8da1, 1 sur 2 après), et
  `annonces-carte` « la baisse eBay se déroule jusqu'au bout » (1 rouge, le même
  sur bac8da1). Une course d'horloge du banc, pas l'écran de la règle — à
  rejouer sur une requête TENUE, comme `retenir`.
- **Non mesuré** : un `GetItem` réel d'eBay qui échoue au milieu d'une synchro
  (servi par le faux de l'audit) ; l'heure de départ d'une lecture n'a de sens que
  sur l'horloge d'UNE instance Vercel — deux instances aux horloges décalées de
  plus que la durée d'une pose pourraient encore se croiser.

#### Revue du 11 octobre, tour 3 — douze défauts signalés, douze reproduits, corrigés
Même méthode, sur c4fa405 : chaque défaut REPRODUIT (la vraie route dans le
harnais d'`audit-ebay-route`, l'app rendue sur données inventées), corrigé à la
racine, rouge sur c4fa405 (copie `git archive`, contrôle lancé DEPUIS elle,
§6.1), vert après, rouge sous une mutation qui réaffaiblit le correctif.
- ⚠️⚠️ **Une règle qu'eBay tient PEUT-ÊTRE n'était comptée NULLE PART** (n° 1 et
  n° 6, une cause). Cinq lecteurs jugeaient « règle active » chacun à sa façon
  (`offresActives === true` sur la ligne BRUTE, ou `etat === 'connue'`) : un seuil
  relu sans l'état des offres, une pose incertaine, en cours, ou posée mais pas
  relue — même quand eBay avait répondu « Success » — n'entraient ni dans la
  relecture des ventes eBay à l'ouverture, ni dans « ce que ça engage », ni dans
  la déconnexion du compte eBay, ni dans « Fermer mon compte » : **eBay pouvait
  vendre au seuil sans que VRM relise rien ni le dise**. Et, dans l'autre sens,
  la ligne brute comptait des annonces TERMINÉES et des prix changés : l'écran
  disait « 2 actives + 1 peut-être », la feuille de déconnexion « 4 ».
  ⇒ UNE règle (§11) : `regleEngage` (`'oui'` = connue · `'peut-etre'` = « pas su »
  AVEC risque, `etatRegleOffre` · `null`) et `reglesEngagees(parCompte)`, lues par
  la relecture des ventes, le bloc « ce que ça engage » (« 0 connue · 1
  peut-être », avec le geste), l'alerte « vendue sur Vinted — encore en vente sur
  eBay » (« elle a PEUT-ÊTRE une règle d'offre »), `compterReglesEbay`
  (déconnexion, fermeture : `{oui, peutEtre}`, les deux dits). Une entrée dont
  l'annonce n'est ni en ligne ni programmée sur des listes COMPLÈTES lues après
  elle (10 min de marge) ne compte plus ; listes illisibles ⇒ elle compte (« pas
  su » ne cache rien) ; le prix de la liste juge « prix changé ».
  ⇒ Côté route, une annonce terminée SORT des règles rangées : « Retirer d'eBay »
  et l'annulation vérifiée d'une programmation (`sortirDesRegles`,
  compare-et-échange : une lecture ratée n'écrit rien, la réponse dit `regles`),
  et « Relire chez eBay » sur une liste complète (`garder = {ids, a: heure de la
  liste}`, la règle de la synchro du tour 2).
- ⚠️⚠️ **Une annonce PROGRAMMÉE avec sa règle n'était jamais rangée ni relue**
  (n° 2) — même mise en ligne « Maintenant » : partie, elle sortait des
  programmées sans entrer dans Annonces, et le seuil que VRM venait d'envoyer
  n'était plus visible nulle part. ⇒ `rangerRegleProgrammee` (route) : en ligne
  maintenant (pas d'heure, ou eBay a ignoré l'heure) ⇒ relue et rangée comme une
  publication (`par: 'programmation'`) ; pour plus tard ⇒ rangée `programmee`
  avec ce qui a été ENVOYÉ (un risque : « peut-être », « Relire chez eBay ») ; le
  doublon 488 (premier essai resté sans réponse) la range aussi. Côté app, une
  programmée qu'eBay dit partie mais que la liste ne porte pas encore fait relire
  le compte (une synchro, une fois par annonce et par ouverture).
- **« Retirer la règle » manquait sur une paire bloquée** (vendue, en vente sur
  deux comptes) quand la règle n'était que « peut-être » (n° 3) : le bouton
  suit `regleEngage`, plus `etat === 'connue'`.
- **Les confirmations ne disaient pas toutes la même conséquence** : la feuille
  du lot ne disait pas qu'une offre déjà faite peut être acceptée dès la pose
  (n° 4 — `texteOffresDejaFaites`, une phrase pour la carte et le lot), celle du
  planificateur ne disait pas qu'une offre acceptée VEND la paire (n° 5 — la
  forme exigée par la décision du 9 octobre ; `OFFRE_VEND_LA_PAIRE`, une
  conséquence pour la carte, le lot, la publication et le planificateur).
- **Trois phrases ne venaient pas de la source de la carte** (§5) : « ✓ Prix
  changé — ta règle reste à 72 € » en couleur de texte sous une carte « pas su »
  ou « aucune » sur la même lecture (n° 7 — `regleApresPrix` passe par
  `etatRegleOffre`) ; la publication écrivait « pas encore relue » sur un seuil
  relu (n° 8 — `messageOffreCreation` passe par `resultatRegleOffre`, la route
  rend `range`) ; le lot écrivait « ✓ réglée » sur une règle qu'eBay a posée et
  que VRM n'a pas pu noter (n° 12 — `nonNote`, en ambre, comme la carte).
- **« Pas sur ce compte » était AVALÉ par « Relire chez eBay »** (n° 9) : eBay
  disait, sur sa liste complète, que l'annonce n'y était plus — la carte restait
  « en ligne », la ligne du haut « jamais lue », et Relire renvoyait la même
  relecture sans fin. ⇒ La carte le porte, l'écran le dit, relit la LISTE du
  compte (une synchro) ; `pas-sur-ce-compte` rejoint `PAS_SU_SANS_RELECTURE`.
- **Chaque « pas su » avec SON geste, et seulement le sien** (n° 10, n° 11) :
  deux annonces « seuil relu, offres activées ou non pas montré » avaient deux
  cartes identiques à « jamais lue », sans lien ⇒ la carte dit le seuil MONTRÉ
  par eBay et porte SON lien, la ligne du haut nomme chacune avec son lien.
  « Relire chez eBay » était proposé pour une autre devise et pour NOTRE lecture
  ratée, et le lot proposait « Relire ces 9 annonces chez eBay », un bouton qui
  n'envoyait rien ⇒ autre devise : dite, sans geste ; notre lecture ratée :
  « Réessayer » (relit VRM, rien ne part chez eBay) ; le lot dit « règle actuelle
  pas lisible dans VRM — rien n'est remplacé à l'aveugle ».
- ⚠️ **`[R-course]` tombait une fois sur plusieurs dizaines** : le faux eBay
  servait la pose et la lecture tenue dans la MÊME milliseconde, et deux `lueA`
  égaux ne s'ordonnent pas. Le contrôle attend 3 ms (la route ne change pas) —
  sur la vraie horloge, une lecture qui part avant une pose et une pose ne
  partagent pas leur milliseconde.
- **Preuves** : `audit-ebay-route.cjs` **393 contrôles** (+15 : `[R-prog-regle]`,
  `[R-retire-regle]`, `[R-lire-absente]`, `[R-engage]`, `[R-apres-prix]`,
  `[R-publie-offre]` — les deux derniers exécutent les règles de l'APP dans un
  `vm`) : **10 rouges sur c4fa405**, 0 après ; `prouve-regle-offre.cjs` : 7
  mutations nouvelles (route : `prog-non-rangee`, `retirer-garde-regle`,
  `lire-sans-garder` ; app : `engage-connue-seule`, `engage-sans-liste`,
  `apres-prix-brut`, `publie-sans-lecture`), chacune rouge sur SON contrôle — **33 sur 33** au total (28 mutations ; le XML
  sans règle toujours identique, 12 048 caractères).
  ⚠️ Le premier jet d'`apres-prix-brut` était VERT : il ne retirait que la
  ligne « offres activées ou non », et la ligne suivante disait déjà ambre — la
  mutation neutralise maintenant la règle elle-même (l'état forcé à « connue »).
  Banc `ebay-regle-offre.cjs` bloc **16** (nouveau) et blocs 2 et 13 révisés :
  **21 rouges sur le build de c4fa405** (47 contrôles à 1512 px) ; en entier,
  **342 contrôles, 0 rouge** aux deux tailles.
  `prouve-banc-regle-offre.cjs` : 13 mutations nouvelles, dont deux qui visent
  un AUTRE banc (`planif-vend` → `ebay-programmer`, `publie-pas-relue` →
  `ebay-form` : il les lance tels quels et exige le contrôle visé), relancées une
  par une : **13 rouges sur 13**, chacune sur SON contrôle. ⚠️ Le premier jet de
  `devise-relire` exigeait le premier contrôle de l'essai — vert sous la mutation
  (le clic n'envoie qu'A4 dans les deux cas) : c'est « il ne reste que la
  devise : plus de « Relire chez eBay » » qui l'attrape.
  `ebay-programmer` et `ebay-form` : +1 contrôle chacun, **1 rouge** chacun sur
  le build de c4fa405. Les 83 audits verts (`audit-renum-b` sauté) ; bancs eBay
  un par un (ports 4791-4796) : `ebay-annonces` (92), `ebay-programmer` (110),
  `ebay-form` (45), `ebay-comptes` (54), `annonces-carte` (60), `ebay-api`,
  `ebay-write`, `ebay-callback`, `ebay-deletion` verts. ⚠️ Lancés pendant les
  audits, `annonces-carte` (« les cas « règle d'offre » se déroulent », un clic
  à 4 s) et `audit-pont-session` (« il ne s'annonce qu'une fois » : 2 `ready`,
  extension intouchée) sont tombés une fois — relancés SEULS, verts.
- **Non mesuré** : ce qu'eBay répond à `GetItem` sur une annonce programmée pas
  encore partie (elle n'est pas relue avant son départ — la synchro qui suit la
  relit) ; ce qu'il rend quand une programmée part sans que la liste la porte
  encore (servi par le faux de l'audit et du banc).


### Messages dans Vinted, et un écran Leboncoin qui commence par ce qu'on fait (4 octobre)
Julien : « dans Vinted et dans Leboncoin il y ait les messages », « Leboncoin
beaucoup plus intuitif ».
- **Messages Vinted** : l'écran complet existait (liste tous comptes, fil,
  réponse, offres) mais n'avait **plus aucune porte dans Vinted** — seulement la
  cloche. Il est la 4ᵉ section de l'onglet Vinted (Ventes · Achats · Annonces ·
  Messages). Un **point** (pas un nombre) signale des non-lus : trois règles de
  comptage coexistent (coque, cloche, écran), un chiffre sur l'onglet pourrait
  contredire celui de l'écran (§11). L'ancien `?tab=cat_msg` (cloche, bandeau,
  « à faire ») y mène (`subVoulue`) ; `messagerie.cjs` le vérifie.
- **Leboncoin → Annonces** : la liste « à publier » — la seule chose qu'il fait
  ici — était le DERNIER de douze blocs. Ce qui se LIT une fois (préparation de
  la publication, paragraphe d'explication, comptes, limite de l'offre) descend
  dans **« Détails et réglages »**, replié en bas ; en haut il ne reste que ce
  qui se FAIT (double vente, « quelle paire ? », à retirer, à publier).
  - « Offre : **Gratuit** » s'affichait quand aucune offre n'était connue
    (`plan`/`limit` jamais renseignés) — une valeur **inventée** : retirée.
  - « Comptes Leboncoin détectés » ne s'affiche plus pour UN compte.
  - **Un nom, une porte** : l'entrée de menu « À publier » ouvrait le même écran
    sous un autre nom ; retirée, et `?tab=leboncoin` mène à Leboncoin →
    Annonces.
- **Reste à faire (mesuré par la carte du 4 octobre)** : les messages
  **Leboncoin** — aucune conversation captée en base, mais l'extension a VU les
  endpoints (compteur de non-lus `{userId, unread}`, détail de conversation,
  envoi) ; il faut d'abord corriger la mesure (UUID non normalisés dans
  `lbc_recon`, `paths` plein à 300/300) puis relever le compteur par compte. Les
  messages **eBay** n'existent pas dans l'app (« comme pour eBay » n'a pas de
  modèle) — à trancher avec lui, et c'est le domaine de la session eBay.


### Messages Leboncoin : le NOMBRE de non-lus, par compte — et un message client fuyait (4 octobre, 5.153)
Julien : « dans Leboncoin, il y ait les messages ». **Mesuré** : aucune
conversation captée, mais la page Leboncoin recharge elle-même un compteur
`{userId, unread, pollingTime}` par compte, et `linked_accounts` liste ses
comptes. L'extension relaie **ce nombre** (`lbcmsgcompteur`) et ses comptes liés
**sans email** (`lbccomptes`) ; le fond range `lbc_messages`
(`compteurs[userId]`, `comptes[id]`) en lire-fusionner-réécrire gardé contre la
lecture ratée (dans `audit-fusion.cjs`), et n'écrit que si le nombre change.
Zéro requête de plus vers Leboncoin.
- L'app : **Leboncoin → Messages**, chaque compte nommé avec son nombre, « — »
  pour un compte lié jamais relevé (jamais « 0 »), un relevé de plus de 24 h le
  dit, et le bouton ouvre la messagerie de Leboncoin. On y répond là-bas : lire
  les fils viendra après avoir MESURÉ leur forme (un passage de Julien sur
  leboncoin.fr/messages avec la 5.153), jamais avant.
- ⚠️⚠️ **LE TEXTE D'UN MESSAGE CLIENT QUITTAIT LA PAGE.** Une réponse de
  conversation contient « subject », « owner », « annonce » : elle passait
  `AD_HINT` et partait en `lbcraw` — dont le fond garde un échantillon de 9 000
  caractères en base. Prouvé sur le code d'avant (« un message client est
  parti »). Désormais **aucune réponse `/messaging/` ne sort**, sauf le nombre ;
  le jeton `realtime/credentials` ne sort jamais (pas même ses clés).
- **UUID** : la règle « 3 chiffres ou plus → {id} » mangeait le début d'un UUID
  et laissait le reste — les UUID de ses conversations partaient à moitié en
  clair dans `lbc_recon`, et chaque conversation créait sa clé de schéma.
  `sansUuid` passe d'abord (chemins, schémas, envois).
- Preuves : `audit-lbc-messages.cjs` (le VRAI `lbc-inject.js` dans un vrai
  navigateur, sous le nom de leboncoin.fr — **10 contrôles, 8 rouges** sur le
  code d'avant) ; banc `lbc-messages.cjs` (trois états : relevé · jamais · panne)
  — il a attrapé « 4non lus » (l'espace n'était qu'une marge visuelle).
- Extension **5.153.0**, zip régénéré, `EXT_ATTENDUE` suivie,
  `EXT_CAPACITES.lbcmsg`.


### « Les notifications des messages ne sont pas toujours envoyées » — le serveur, l'app, la fuite de l'IA (11 octobre)
**Mesuré d'abord** (base en lecture seule, journaux de la base ; rapport et deux
relectures dans le scratchpad `plaintes-11oct/notifications*.md`) : **le serveur
n'a perdu aucune notification les 9 et 10 octobre** (22 emails de message, 22
envois, 0 purge). Ce qui manque est en amont : **3 comptes n'envoient aucun
email à VRM** (`vendeurx_k` et `vendeurx_a` jamais, `vendeurx_e` plus rien depuis le
23 septembre — prouvé par transaction : leurs ventes n'ont aucun
`email_bord_{tx}`), Vinted envoie l'email **~15 min 30 s** après le message, et
pas quand il a déjà répondu dans l'app Vinted (3 sur 3). ⚠️ **« Masquer mon
adresse » d'Apple n'est PAS la cause prouvée** : deux comptes retirés à adresse
Apple recevaient très bien leurs emails, et le relais d'`vendeurx_e` transfère.
Les « 4 messages sans email » du premier rapport étaient des réponses de Julien.
- **La notification nomme la paire** (`paireDuSujetMessage`, lue dans le sujet
  « Nouveau message à propos de … », rien d'autre) : « 💬 {paire} » /
  « Nouveau message sur {compte} — ouvre Vinted pour répondre. »
- **Quatre faiblesses de la route, reproduites puis fermées** (banc
  `notif-messages.cjs`, la vraie route, base à état) :
  · préférences illisibles ⇒ la dernière lue par l'instance, sinon on SONNE pour
    ce qui appelle un geste ou de l'argent **et les messages** (`SONNE_SI_PAS_SU`)
    — suivi, achat, favori, facture gardent leur défaut ;
  · mémo anti-doublon lu en **trois états** (`supabaseLireRow`) : une lecture
    ratée ne le réécrit plus à vide ; on envoie, et la clé est retenue par
    l'instance (`_memoEnAttente`, un REPLI) puis versée au mémo à la lecture
    suivante. Même garde sur le journal des emails (il se vidait aussi) ;
  · clé = **empreinte du texte entier** (sha256) — l'ancienne clé « sujet + 200
    caractères » reste reconnue comme ALIAS, jamais réécrite : sans elle, le jour
    du déploiement, chaque fil renvoyé re-sonnerait en entier ;
  · `push_subs` se modifie par **écriture conditionnelle** (`modifierSubs` :
    `PATCH …&data->>rev=eq.<lue>`, insertion `ignore-duplicates`, relire et
    recommencer sur conflit) — abonnements simultanés, désinscription, purge
    d'un appareil mort : plus aucun appareil perdu ; un appareil déjà inscrit ne
    réécrit plus la liste. Aucune migration : la première écriture pose `rev`.
  ⚠️ `PATCH` filtré sur `data->>rev` est la grammaire PostgREST documentée,
  **jamais appelée sur la vraie base** (lecture seule).
- **L'app dit quels comptes n'envoient aucun email, depuis quand, avec le
  geste** — UNE règle (`etatEmailsComptes`, bloc `<comptes-sans-email>`) pour
  Réglages → Notifications ET Achats → En attente (§11). « Muet » seulement sur
  **preuve** : ≥ 2 ventes captées (de plus de 3 jours, la plus ancienne de plus
  de 7) sans email de bordereau depuis le dernier signe de vie du compte. Le
  journal compte (`vendeurx_f` n'est plus « aucun email »), un compte qui n'a rien
  vendu est « calme » (gris), plus aucun rouge (§7), lecture ratée ⇒ personne
  n'est accusé et c'est dit. Le geste : 1) Vinted → Paramètres → Notifications
  (e-mails), 2) la boîte fait suivre — pour une adresse Apple : Réglages → ton
  nom → Connexion et sécurité → Se connecter avec Apple → Vinted → Transférer à.
  Les ventes viennent de la coque (`publierVentesCoque`/`useVentesCoque`).
- **La fuite de l'IA** (`repondreAuxMessages`, à chaque page Vinted, ~255/jour) :
  une hésitation ou une réponse vide n'était mémorisée nulle part et repartait
  chez l'IA à chaque page. **Une question par message** (`panel_msg_repondus.demandes`,
  clé `conversation:message`, 300 au plus) ; une réponse sûre retenue par le
  plafond horaire est **réutilisée** sans repayer ; IA injoignable (rien de
  facturé) ⇒ rien n'est mémorisé. L'app ne liste pas `demandes` comme un envoi.
- **Détourage** : plafond par défaut **100** photos par vendeur et par mois (150 avant).
- Preuves : `notif-messages.cjs` **23 contrôles, 14 rouges** sur 1465387, 5
  mutations rouges ; `audit-repondre.cjs` **49, 7 rouges** sur 1465387, 3
  mutations rouges ; `audit-comptes-sans-email.cjs` **16** (`--prouve` : 11
  rouges) ; banc `comptes-sans-email.cjs` **24 rouges** sur le build de
  1465387, 8 sur un build réaffaibli ; `repondre.cjs` 1 rouge sur l'avant.
  `audit-abonnement.cjs` sert maintenant la forme `return=representation`.
- **Pas fait, à savoir** : les emails d'ACTION de Vinted (« L'acheteur souhaite
  annuler », « Action requise », « Demande de remboursement ») ne sonnent
  toujours pas (relecture n° 1, N2) ; le journal par appareil (qui a reçu) ; la
  notification `new Notification` de l'app (refusée sur iPhone, N4).
- **Le geste de Julien** : sur `vendeurx_k`, `vendeurx_a`, `vendeurx_e`, vérifier les
  notifications e-mail dans Vinted puis le « Transférer à » d'Apple ; remplacer
  le script Gmail par celui du dépôt (il en tourne un d'avant le 4 octobre).
- ~~Extension : `background.js` touché, version inchangée~~ — **FAUX, corrigé
  par la revue ci-dessous** : ce contenu portait le numéro 5.168.0, déjà publié
  par `main` (PR #472) avec un AUTRE `background.js`. Extension **5.173.0**.

#### Revue du chantier notifications (11 octobre, 5.173) — 17 constats, tous reproduits puis corrigés
Chacun ROUGE sur le code d'avant (9af5943 / 0ae270e / 6f305b3), vert après,
ROUGE sous mutation.
- ⚠️⚠️ **Version** : ce chantier modifiait `background.js` SOUS le numéro 5.168.0
  déjà servi par la production, puis la production est passée en 5.170 sans le
  correctif de l'IA — une extension installée depuis l'une ou l'autre se serait
  dite « à jour ». Fusion d'integ-11oct (vrai merge) et **5.173.0** (5.169/5.171 :
  chantier extension, 5.172 : chantier eBay). `audit-extension-zip` refuse
  désormais qu'une version DÉJÀ servie par `main` change de contenu (il lit
  l'historique de main : rouge sur f3cbac2 et sur ce contenu sous 5.170).
- ⚠️⚠️ **L'ancienne clé anti-doublon AVALAIT les nouveaux messages** d'une paire
  déjà notifiée par l'ancien code (même d'un autre acheteur) : elle n'est un alias
  que si elle couvrait tout le corps (≤ 200 caractères). Au-delà, un fil renvoyé
  le jour du déploiement re-sonne UNE fois — une notification de trop se répare.
- **Une identité PAR EMAIL** : le Message-ID (script Gmail : `getHeader('Message-ID')`,
  repli `getId()` ; Worker : `message.headers.get('Message-ID')`), lu par
  `normaliserEntrant` (`messageId`). Deux messages d'une même conversation au
  corps identique (la forme mesurée) sonnent tous les deux. ⚠️ **Le script Gmail
  et le Worker doivent être recollés** : sans eux, l'empreinte du texte reste le
  repli (et deux corps identiques n'en font qu'un).
- **Préférences illisibles** : relues une fois, puis la dernière lue (instance),
  puis la copie gardée AVEC LES APPAREILS (`push_subs.prefs`, écrite par le
  serveur seulement quand elle change, jamais au détriment de la liste), sinon le
  DÉFAUT. Plus de `SONNE_SI_PAS_SU` : des messages coupés ne sonnent plus sur une
  instance froide. ⚠️ Un vendeur dont les préférences n'ont jamais été lues ET
  sont illisibles ne reçoit pas ses messages (défaut « non ») — « pas su » ne
  vaut pas « oui ».
- `paireDuSujetMessage` : « à propos de » seulement (« concernant » donnait
  « 💬 ta commande »).
- ⚠️⚠️ **La fuite de l'IA n'était pas fermée** : une réponse PAYÉE mais illisible
  (`reason:'parse'` — JSON tronqué, texte libre, vraie réponse vide) était prise
  pour « IA injoignable » et redemandée à chaque page (10 sur 10). `api/ai.js` dit
  `facture: true` après tout 2xx d'Anthropic ; l'extension la range (« illisible »,
  jamais redemandée). L'audit servait une forme que le serveur ne rend pas
  (`{ok:true, suggestions:[{text:'  '}]}`) : il exécute maintenant le VRAI
  `api/ai.js` (§6.3). IA pas branchée / injoignable / illisible : comptée à part
  (`bilan.iaKO` + causes), l'app écrit « l'IA n'a pas répondu (cause) — rien n'est
  parti », plus « elle n'était pas sûre ».
- **Comptes sans email** : on ne juge que les ventes POSTÉRIEURES au début de la
  réception (le plus ancien email lu, tous comptes ; inconnu ⇒ personne n'est
  muet) — un compte dormant ou une nouvelle vendeuse n'est plus accusé.
  « Calme » = aucune vente depuis ce début ; une vente sans email sous le seuil =
  « à surveiller » avec sa phrase ; exclu = « exclu — non vérifié ». Le bloc dit
  l'effet PROUVÉ (« pas de rappel du matin pour leurs colis à poster » :
  `ship-reminders` ne compte que les `email_bord_*`), plus « leurs codes de
  retrait » ; singulier pour un compte ; Réglages déplié ne redit pas le
  résumé ; la table ne redit pas un compte nommé au-dessus ; Achats : une ligne
  repliée (44 px à 390), APRÈS les colis jamais retirés.
- Preuves : `notif-messages.cjs` 37 (10 rouges, 5 mutations) · `audit-repondre`
  65 (14 rouges, 3 mutations) · `repondre.cjs` (2 rouges) ·
  `audit-comptes-sans-email` 26 (10 rouges ; `--prouve=ancienne|debut|calme`
  20/3/6) · `comptes-sans-email.cjs` (29 rouges, 2 mutations d'écran) ·
  `audit-extension-zip` (rouge sur 5.168 et sous mutation 5.170).
- **Non mesurable ici** : le vrai corps d'un email de message (deux messages
  d'une même conversation) — l'identité par Message-ID le contourne, mais ne
  marche qu'une fois le script Gmail / le Worker recollés ; ce que `ship-reminders`
  devrait compter pour les comptes muets (les colis attendus d'après la moisson)
  — dit, pas codé ; la forme réelle d'un 4xx d'Anthropic facturé (aucun appel réel).
- **Gestes de Julien** : installer la **5.173**, recoller `scripts/gmail-forwarder.gs`
  et le Worker de `docs/email-pipeline.md`.


### Messages plus riches : la paire, l'état, qui a écrit, l'heure (19 octobre)
Julien : « les messages plus riches, plus d'informations ». **Mesuré d'abord**
(lecture seule) : la boîte `harvest_{uid}_inbox` ne porte que id · aperçu ·
non lu · date · interlocuteur · 1ʳᵉ photo — aucun identifiant d'annonce. La
conversation captée `harvest_{uid}_conv_{id}` (1 408 lignes) porte la
transaction : `item_id` (924), `status` (926 ; 1 = simple question, 230 payée,
450 finalisée, 5xx annulée…), `current_user_side`, `item_title`,
`item_photo.url` ; ses messages sont chronologiques (le dernier est le plus
récent, 934/934), `entity.user_id` dit qui a écrit (absent sur un message de
Vinted). `offer_price` n'est PAS le prix de la paire (valeurs à 1,70 €) : pas lu.
- **Liste** (`data-messagerie`) : chaque ligne porte, par IDENTITÉ (§5),
  `N° · prix · titre` puis l'état en pastille neutre (« Question », « Vendue ·
  en cours », « Ton achat », « Vente annulée »…). Transaction → vente du même
  n° (son prix) ou annonce captée du même `item_id` (son prix) → N° de CETTE
  annonce (`numeros[item_id]`). Jamais le titre. L'état de `TXN_ETATS` (meta des
  transactions) prime quand il est connu. « Toi : » devant l'aperçu si le
  dernier message est de lui — **seulement** si le résumé capté porte bien le
  dernier message de la boîte (même instant à 2 min près) : sinon rien. Heure
  absolue (« 14:32 », « hier 14:32 », « 12 oct. 14:32 »), date complète en
  infobulle. Attributs : `data-conv-num|prix|etat|auteur|quand|compte`.
- **Fil** : en tête, la carte de la paire (`data-fil-paire|num|prix|etat`,
  photo, titre, lien vers l'annonce) ; messages groupés par jour
  (`data-jour-sep`, « Aujourd'hui », « Hier », « samedi 17 octobre ») ; la bulle
  ne garde que l'heure ; un évènement non affiché n'ouvre pas de jour.
- **Lecture** : `fetchResumesConversations` — scalaires seulement (jamais
  `select=data`), paginée, strict (une page ratée = « pas su » ⇒ rien n'est
  ajouté), au plus une fois par minute, sur Messages seulement. Les annonces sont
  désormais lues aussi sur Messages (cache partagé avec les autres écrans).
- **Leboncoin → Messages** : inchangé — seuls des COMPTEURS de non-lus sont
  captés (aucune conversation), rien de plus à montrer sans deviner.
- Preuves : banc `messagerie.cjs` (+9 contrôles par taille, 390 tactile et
  1512) **16 rouges sur le build d'avant** (1023dd4), 0 après ; mutations
  « garde des 2 min retirée » ⇒ 2 rouges (l'auteur d'un AUTRE message affiché),
  « prix de la vente ignoré » ⇒ 2 rouges. Le banc applique `->-1` comme PostgREST.
- ⚠️ **Non mesuré** : `messages->-1` (dernier élément) dans la projection
  PostgREST de SA base — grammaire attendue, jamais envoyée d'ici ; refusée, la
  lecture repart SANS l'auteur (`_resumeConvSansAuteur`) : pas de « Toi : »,
  le reste s'affiche. Le coût serveur de la lecture (~1 400 lignes décompressées
  pour quelques scalaires) n'est pas mesuré.


### Les offres en attente sur la LISTE des conversations (19 octobre)
Une offre en attente n'apparaissait que dans le fil ouvert. **Mesuré (lecture
seule)** : 1 371 conversations captées, 807 portent au moins une offre, **3**
une offre au statut 10 (en attente) — et l'une d'elles est le 3ᵉ message sur 5 :
`messages->-1` ne la voit pas. La transaction ne la porte pas (`offer_price` =
le prix de l'ANNONCE : 99 € pour une offre à 60 €). Tous les messages pèsent
1,45 Mo. ⇒ `fetchOffresConversations` demande à la base les SEULES
conversations dont un message est une offre au statut 10
(`data->payload->conversation->messages=cs.[{"entity_type":"offer_request_message","entity":{"status":10}}]`,
jsonb @>, condition nécessaire de la règle) : 3 lignes, ~4 Ko, 25 ms en base
(`explain analyze`). Puis **`offreEnAttenteDe`, LA règle du fil (§11)**, sur
leurs messages entiers ; le fil ouvert et chargé prime (plus frais). Lu avec les
résumés (une fois par minute, Messages seulement). Échec ⇒ `null` ⇒ aucune
pastille (on ne garde pas l'ancienne Map : une offre tranchée depuis resterait).
- Ligne : pastille « Offre 45 € en attente » (montant de l'OFFRE) sur la ligne du
  message (sur celle de la paire elle tronquait N° et prix — vu au rendu),
  `data-conv-offre`, `data-offre-liste`. Filtre « Offres N » (`data-filtre-offres`),
  affiché seulement s'il y en a. Aucun geste automatique (§3).
- Preuves : banc `messagerie.cjs` (offre en attente qui n'est pas le dernier
  message ; acceptée 30, refusée 40, « Expirée » au statut 10 ; lecture des
  offres en 500 ; le banc applique `cs.` comme jsonb @>, types compris) —
  **6 rouges sur dd03ffd**, 0 après ; mutation « seconde règle : tout statut 10 »
  ⇒ 6 rouges (l'offre expirée affichée).
- ⚠️ **Non mesuré** : le filtre `cs.` sur un chemin JSON contre SA PostgREST
  (grammaire documentée, jamais envoyée d'ici) ; refusé, la lecture vaut « pas
  su » et rien ne s'affiche. Une capture ancienne garde une offre « en attente »
  que Vinted a peut-être expirée depuis — le fil dit la même chose (même règle).


### Leboncoin : le compte connecté lu sur le compteur de messagerie (20 octobre, 5.195)
Julien : « pour Leboncoin il capte pas les bonnes données ni le bon compte ».
**Mesuré (lecture seule, extension installée 5.194)** : il a DEUX comptes
Leboncoin — un **particulier** (ses 10 annonces de baskets, 3 avec réf VRM) et un
**pro** (`MAGASINXA`). Connecté sur le particulier (compteur de messagerie relevé
à 11:16), `lbc_accounts` ne contenait QUE le pro, rangé « particulier », venu de
`linked_accounts` ; « dernier vu » dans la fiche Leboncoin nommait donc le mauvais
compte, Messages Leboncoin affichait « Compte Leboncoin » sans nom pour le vrai,
et ses annonces sans réf VRM n'étaient plus rafraîchies depuis le 20 septembre
(3 d'entre elles, vendues sur Leboncoin, encore « active » en base).
- **Causes (code actuel, pas la version installée)** : `members/me/account` (seule
  source « session » de la 5.186) a la forme `{account:{account_id,type},
  member:{account_id, nickname:{value}, contact:{email}}}` — aucun couple id + nom
  lisible : la session n'a JAMAIS été reconnue, `vrmLbcCompte` jamais posé,
  `myads` jamais rangé sans réf ; `linked_accounts` = les AUTRES comptes liés, et
  `is_business_user` n'était pas lu.
- **La session = le compteur `messaging/proxy/api/hal/{userId}/counter`** (relu par
  la page pour le seul compte connecté — mesuré dans les deux sens). Garde : un id
  présent dans la dernière liste des comptes liés (`vrmLbcLies`, 12 h) n'est jamais
  la session. Nom et type : seulement la fiche `user-card/v2/{id}/infos` dont
  `user_id` = l'id de session, ou une entrée déjà rangée sous cet id. Changer de
  compte efface le nom d'avant (`noterSessionLbc`). Écrit dans `lbc_accounts` avec
  `sessionAt`, au changement, à un nom appris, sinon toutes les 6 h.
- `is_business_user` tranche pro/particulier (`detectLbcAccount`). Les ads de
  `myads` et du tableau pro sont taguées du compte de session ; inconnu ⇒ rien.
- **Une règle des deux côtés (§11)** : un compte à `sessionAt` est à lui
  (`comptesLbcSession`, app + extension), comme un compte prouvé par une vente.
  L'app : la fiche dit « connecté en dernier : X, pro/particulier »
  (`compteLbcConnecte`, jamais le dernier vu), la liste des comptes compte les
  annonces par `account` (elle comptait `lbcUser`, donc 0), Messages nomme le type.
- Preuves : `audit-lbc-session.cjs` (formes réelles, données inventées, le vrai
  `background.js` à état) **8 rouges sur origin/main**, 0 après ; 3 mutations
  (garde des comptes liés, fiche d'un autre id, règle de session des files) ⇒ rouges.
- ⚠️ **Non mesuré / non corrigé** : que le compteur ne soit jamais relevé pour un
  compte lié (mesuré deux fois, pas prouvé) ; `account.account_id` de
  `members/me/account` vs `user_id` (pas lu exprès) ; une bascule de compte dans
  le même onglet où `myads` arrive avant le nouveau compteur taguerait l'ancien
  compte ; les annonces disparues de `myads` restent « active » (pas de jugement
  sur une liste paginée) ; `lbc_ventes` toujours sans date de vente et pas relues
  depuis le 7 octobre ; `lbc_recon.paths` plein (300/300 : les chemins neufs ne
  s'ajoutent plus). ✅ Les quatre : corrigés en 5.198 (section suivante).
- **Geste de Julien** : installer la 5.195, puis ouvrir leboncoin.fr → « Mes
  annonces » sur CHACUN de ses deux comptes, et « Mes transactions » une fois.



### Messages eBay dans Ma journée, et la double vérification proposée au propriétaire (21 octobre)
- **Messages eBay sans réponse** : eBay ne dit pas « lu » ; il dit `MessageStatus`. UNE règle, `messageEbayNonLu` (`api/_lib/ebay-messages-nonlus.js`) — Unanswered sans aucune réponse — lue par eBay → Messages (`data-nonlu`) ET par la route (§11). La route range par compte eBay un résumé `ebay_messages{suffixe}` = `{nonLus, ids, complet, capturedAt}` (aucun nom, aucun texte), sur toute page 1 LUE : l'action `relire` (déjà au plus toutes les ~10 min par compte, `relireEbaySiVieux` — c'est elle qui borne la lecture : +1 `GetMemberMessages` par relecture) et l'ouverture d'eBay → Messages ; une réponse acceptée (`repondre`) sort l'échange du résumé ; eBay illisible ⇒ rien n'est écrit. Fenêtre : 7 jours, comme Vinted ; d'autres pages chez eBay ⇒ « au moins ».
- **Ma journée** (`etatMessagesEbay`) lit ces résumés de TOUS les comptes eBay actifs, en scalaires, **sans aucun appel à eBay**, dans la MÊME lecture que les commandes eBay de Ma journée (un seul rendu : `vitesse.cjs` plafonne Ma journée à 13 rendus au démarrage, mesuré 13/13/11 après, 13/11/13 avant). La case « Messages » = Vinted + eBay (`data-ebay`) et mène à eBay → Messages quand Vinted n'a rien ; une action « N messages eBay sans réponse » nomme les comptes quand il y en a plusieurs et ouvre eBay → Messages (`?tab=ebay_messages`, sur le compte s'il n'y en a qu'un). Résumé illisible ⇒ `data-ebay="passu"` et UNE ligne (`data-ebay-msg-passu`), jamais « 0 » ; aucun résumé rangé ⇒ rien d'eBay. Le premier résumé arrive avec la première relecture après le déploiement (≤ 10 min app ouverte).
- ⚠️ **Leboncoin n'est PAS compté dans Ma journée** (contrairement à ce que dit la demande) : seul l'écran Leboncoin → Messages lit `lbc_messages`. Pas ajouté ici.
- ⚠️ **21 oct. (soir) : l'invitation au démarrage est RETIRÉE** — Julien : « je ne comprends rien ». Le QR ne s'affichait pas (GoTrue rend `data:image/svg+xml;utf-8,<svg…` non encodé : `qrEnSrc` le réencode) ; les explications nomment l'app Mots de passe de l'iPhone. La double vérification reste dans Réglages → Mon compte, sur son geste. Ce qui suit décrit l'ancienne invitation.
- **Double vérification proposée au propriétaire** (`InviteMfaProprio`, rendu par `PorteAbonnement` quand `/api/compte?mode=abonnement` dit `proprietaire: true` — la base, la même source que « gratuit, aucun abonnement ») : sans facteur TOTP vérifié (`mfaLireFacteurs`), un écran au démarrage propose de l'activer avec le panneau de Réglages (`DoubleVerification`, prop `onEtat`). « Plus tard » ⇒ `vrm_mfa_plus_tard_{uid}` sur l'appareil, pas reproposé avant 7 jours. **Aucun blocage** ; facteurs illisibles ⇒ rien ; les autres vendeurs : rien.
- **Captcha (Turnstile)** : toujours ÉTEINT (`TURNSTILE_SITE_KEY` vide), `audit-anti-bot` et banc `captcha` prêts. Ordre des gestes, sans en sauter un : (0) **d'abord l'extension** — sa fenêtre se connecte encore par mot de passe (`background.js`, `grant_type=password`, sans jeton) : retirer ce repli (ou le remplacer par `vrm.center/?lier-extension=<id>`) et publier cette version, sinon la connexion par mot de passe de l'extension sera refusée ; (1) Cloudflare → Turnstile → widget « Managed » pour `vrm.center` ; (2) clé de SITE dans `VITE_TURNSTILE_SITE_KEY` (Vercel, Production), redéployer, vérifier le widget sur vrm.center/?connexion ; (3) seulement ensuite Supabase → Authentication → Attack Protection → CAPTCHA → Turnstile + clé SECRÈTE (jamais dans le dépôt) ; (4) citer Cloudflare dans la politique de confidentialité. Retour arrière : Supabase d'abord, puis vider la clé.
- Preuves : banc `ebay-messages-journee.cjs` (port 8621, 390 tactile + 1512, données inventées) ; banc `mfa-proprio.cjs` (port 8611, faux GoTrue de `double-verification.cjs`) ; `ebay-relecture-cron.cjs` étendu (la vraie route `relire` range le résumé, `repondre` le décrémente, eBay illisible n'écrit rien) ; `audit-ebay-messages-nonlus.cjs` (`--mutation=reponses|fenetre|complet|retire` ⇒ rouges).
- ⚠️ **Non mesuré** : la forme réelle de `GetMemberMessages` sur ses comptes (doc d'eBay) ; le coût en quota d'un `GetMemberMessages` de plus par relecture.


### Colis à retirer : la vraie date d'arrivée, la notification du code lu par l'extension, et les colis à confirmer (21 octobre, 5.204)
- **Mesuré d'abord (lecture seule)** : `created_at_ts` d'un message de conversation est un ISO avec décalage (« 2026-10-13T10:08:35+02:00 »). « Confirmation nécessaire » (`event_type: delivered`, actions `all_is_good` « Tout est OK » / `i_have_issues`, `interpolation_values.subtitle.return_shipment_date` = « 21 sept. 15:59 », sans année) n'existe que dans **2 conversations, toutes deux côté VENDEUR, `event_group: return_shipment`** : c'est un **RETOUR** qui lui revient (ventes 440), pas un achat. ⚠️ La note du 20 octobre (« current_user_side vaut seller sur des achats ») était fausse : ces conversations sont des VENTES (vérifié par transaction dans `orders_sold`). Côté acheteur (13 achats captés), aucun message de confirmation — « Livrée » puis « Profite de ta commande ! ». La règle est posée sur la FORME (l'action `all_is_good`) : un achat qui la porterait un jour est pris (`quoi: 'achat'`).
- **Date d'arrivée** : `retraitDeConversation` range `arriveLe` = l'heure du PREMIER message d'arrivée (`msDeTsMessage` : ISO, secondes ou ms ; illisible ou absurde ⇒ rien) ; `noterRetrait` garde la plus ancienne. L'app l'affichait déjà comme date sûre (`arriveeColisVinted`) : rien à changer côté app.
- **Notification « 📍 Colis à retirer »** : un CODE NEUF rangé par l'extension (et lui seul — pas un lieu sans code, pas le même code relu) part en file `vrmRetraitNotifs` (`chrome.storage.local`) puis `POST /api/push {action:'retrait', tx}` avec la session VRM (rien d'autre : ni code, ni lieu). `api/push.js` (toujours 12 fonctions) appelle `notifierRetraitConversation` (`api/email-inbound.js`) qui relit `panel_colis_relais` AU NOM du vendeur ; sans code ⇒ rien ; rangée il y a plus de 72 h ⇒ rien ; illisible ⇒ 503 (l'extension renvoie, 24 h au plus) ; catégorie `colis`, abonnement, comme l'email. **Anti-doublon** : `relais-{suivi}-code` si la conversation porte un suivi, sinon `relais-tx{tx}-code`, ET `retrait-code-{CODE}` (`cleCodeRetrait`) — écrite aussi par la voie email (`shouldNotify(key, aussi)`) : le **code de retrait est la seule identité commune** email ↔ conversation (§5). Un email SANS code puis la conversation AVEC code sonne deux fois (comme email sans code puis email avec code).
- **À confirmer avant la date limite** : `confirmationDeConversation` (en attente seulement si la DERNIÈRE action est « Tout est OK » ; une action plus récente ⇒ réglée, l'entrée sort), `limiteDeConfirmation` (année du message ou la suivante, seulement si la limite tombe entre la veille du message et 30 jours après, heure de Paris ; sinon `limiteMs: null`, « pas su »). Ligne dédiée `panel_a_confirmer` (par transaction, lire-fusionner-réécrire GARDÉ, purge à 7 j après la limite / 30 j). Lu en passant (conversation captée) et par `capterConfirmations` à chaque visite : achats « Commande livrée » `needs_action` et ventes « Retour… » non finalisées, 3 par visite, 6 h, `gardeLecture` colis (hors réserve de lecture), file Vinted, la conversation doit porter SA transaction. App (`src/aConfirmer.js`, une règle) : Achats « N retours/achats à confirmer avant le … » (`data-a-confirmer`, lien vers chaque conversation, compte nommé une fois s'il est le même), Ma journée `data-job="a-confirmer"` ; illisible ⇒ Achats « pas pu lire », Ma journée se tait ; délai passé ou sans année lue depuis plus de 3 jours ⇒ écarté ; sans année lue, le texte de Vinted est recopié tel quel. `EXT_CAPACITES.confirmer` / `.retraitnotif` = 5.204.0 (dites dans « ce qui manque » à une extension en retard).
- Preuves : `audit-retrait-confirmer.cjs` (vrai `background.js`, 33 contrôles ; **12 rouges sur origin/main** ; mutations `date-du-dernier-message`, `sonne-a-chaque-changement`, `lecture-ratee-lue-vide`, `annee-devinee` ⇒ rouges) ; banc `retrait-conv-push.cjs` (vraies routes `push` + `email-inbound`, 15 contrôles ; **9 rouges sur origin/main** ; « email sans clé du code » ⇒ 2 rouges) ; banc `a-confirmer.cjs` (port `BANC_PORT`, 390 tactile + 1512, trois états ; **rouge sur le build d'origin/main** ; mutation « illisible lu vide » ⇒ rouge). `_fond-vm.cjs` fournit `AbortController`.
- ⚠️ **Non mesuré** : la forme d'un « Confirmation nécessaire » côté ACHETEUR (jamais vu) ; une conversation dont `conversation_id` est un UUID (`orders_*` récents) est-elle lue par `/api/v2/conversations/{uuid}` ? (c'est déjà le cas de `capterRetraits`) ; un vrai push depuis l'extension. Le retour qui revient au point relais côté VENDEUR (« Rends-toi au point relais … », statut 440) n'est toujours pas proposé au retrait (`retraitDeConversation` écarte le côté vendeur) — à trancher.
- **Geste de Julien** : installer la 5.204 (remplacer le dossier, puis ⟳ dans chaque Chrome).


### Les trois boutons (29 octobre) — `src/styles-boutons.css`, composant `Bouton`
Julien : « ça fait encore de faible qualité, améliore les boutons, arrête les
messages écrits dans tous les sens ». TROIS formes, et seulement trois :
- **`.vrm-b-primaire`** — fond `--vrm-accent`, texte `--vrm-on-accent` (#fff clair,
  #173A40 sombre : l'accent sombre est une menthe claire, un texte blanc y était
  illisible — vu sur « Tout imprimer »). **UN par écran** : l'action principale,
  en haut à droite (slot `right` de `ScreenHead`) sur ordinateur, dans
  `.vrm-b-barre` (fixe au-dessus de la barre du bas) sur téléphone.
- **`.vrm-b-secondaire`** — fond teinté (accent ~8 %, `--vrm-b-teinte`), texte
  encre, **aucune bordure**, rayon 10, 40 px souris / 44 px doigt.
- **`.vrm-b-discret`** — texte seul couleur d'accent (`--vrm-b-lien`), zone 44 px.
  « Annuler » d'une feuille est TOUJOURS discret, son geste principal primaire.
- Classe de base `.vrm-b` (+ `.vrm-b-plein`, `.vrm-b-icone`, `.vrm-b-court` pour
  revenir à la ligne), rangée de gestes `.vrm-b-rangee` (à droite sur ordinateur,
  pleine largeur en bas de carte sur téléphone). En React :
  `<Bouton variante="primaire|secondaire|discret" icone="…" plein href=…>` (à côté
  de `Segmente`) ; tout le reste (`data-*`, `title`, `disabled`, `style`) passe.
- **Normalisation globale** (même fichier, section 2) : un `<button>`/`<a>` SANS
  classe dont le style en ligne porte la bordure `C.border`, le fond `C.card2` ou
  un contour accent prend l'apparence secondaire ; un fond `C.accent` prend le
  rayon et le texte « sur accent ». Exclus : `aria-pressed|selected|checked|current`,
  `role`, carte-bouton (`text-align: left`, ombre, contenu `div`/`img`), pastille
  arrondie, navigation, `.vrm-seg`, `.vrm-filtres`, `.vrm-rangee`. ⚠️ Un style en
  ligne qui change de couleur de bordure sort de la règle : utiliser `Bouton`.
- Un geste rare va dans « ⋯ » ; deux boutons qui font la même chose, c'est un de
  trop ; un bouton grisé garde sa raison (`title` ou une ligne) et n'est jamais
  caché ; pas de rouge (sauf le doublon de N°), pas de vert en dur.
- **L'action principale d'un écran** : `<ScreenHead … principal={<Bouton
  variante="primaire">…</Bouton>}>` — en haut à droite sur ordinateur, barre fixe
  au-dessus de la navigation du bas sur téléphone (`.vrm-b-principal`, la page
  garde 64 px dessous). Jamais deux primaires sur un écran.
- **L'ancien `Btn`** passe par les mêmes formes : plein + accent (ou sans couleur)
  ⇒ primaire, tout le reste (`outline`, `color={C.border}`, `danger`) ⇒ secondaire,
  `small` ⇒ `.vrm-b-petit` (34 px souris, 44 doigt). Il transmet désormais
  `title`/`aria-*`. (Avant : `color={C.border}` = texte BLANC sur gris clair.)
- `--vrm-on-accent` vient du thème (`variablesTheme`, `t.onAccent`) : #FFF en
  clair, #173A40 en sombre (l'accent sombre est clair).
- ⚠️ **Spécificité** : sur téléphone `styles-epure.css`/`styles-iphone.css` visent
  les `<button>` par leur style en ligne à (0,3,1) + `!important`. Chaque règle
  `.vrm-b-*` est doublée sous `.vrm-app-shell .vrm-main .vrm-b.vrm-b…` (0,4,0) ;
  une règle ajoutée ici doit suivre ce motif. `min-height` n'est PAS `!important`
  (un `style={{minHeight:44}}` en ligne doit gagner — banc `republier`, les choix
  de couleur à 44 px).
- **Un parcours en plusieurs étapes** (republier, publier, générer en lot, saisie
  en série) : `<Avancement titre="Paire 2 sur 5" phrase="…" part={0.4}
  compte={compteAvancement({faites, ratees, restent})} erreur="…">` — UNE barre,
  où j'en suis en mots, ce qui se passe, combien, ce qui a raté (en ambre). Posé
  EN HAUT du parcours. Premier appliqué : le total de Republier (il remplace la
  barre d'ensemble sous la liste ET la ligne de bilan ; `data-republier-total`,
  `data-republier-bilan`, `data-republier-prochaine` gardés).


### Messages : une offre en attente passe devant (19 octobre)
Dans la liste des conversations, après le compte ouvert dans Chrome, une conversation dont l'offre attend une réponse (`offreDeConv`, la même règle que la pastille et le fil) passe devant les plus récentes : elle expire, et y répondre décide d'une vente. Banc `messagerie.cjs` : ordre attendu `301` (offre) avant `303` (plus récente) — rouge sur l'ancien tri par date seule.


### Offres reçues par email rebranchées, et l'adresse de réception PROUVÉE (22 octobre)
Deux chantiers restés ouverts, repris le 22 octobre (branche `v22-adresse`).

**A. Les offres reçues par email.** **Mesuré** (lecture seule, sa base) :
**248 offres `email_offer_*` en 14 jours** (17 le dernier jour, 5 comptes) ; dans
les conversations captées, **3 offres en attente en tout**, la plus récente du
15 septembre, **0 en 14 jours**. Or la règle `offresAtraiter` n'était plus
**rendue nulle part** depuis le 13 octobre (bloc de Messages retiré, cloche
retirée le 17) : ses offres ne s'affichaient plus du tout.
- **Décidé** : rebrancher, pas retirer. UN bloc « N offres à trancher » en tête
  de Messages (`data-offres-messages`), sur `offresAtraiter` (compte,
  chronologie, titre non ambigu) ; lecture des 14 derniers jours en scalaires
  `meta->>` (`lireTout(…, {strict:true})` : une page ratée vaut « pas su ») ;
  « c'est fait » → `vinted_offers_done` (synchronisé, rattrapé par
  `onCloudReady`), clé = l'identifiant de la ligne ; ⚠️ les 88 clés d'avant
  (`receivedAt|article`) restent reconnues.
- **Une offre vue par email ET dans sa conversation n'est écrite qu'une fois**
  (`memeOffre` / `offresEmailHorsConversations`) : même compte, même acheteur
  (login, sans la casse), même montant au centime, dans la tolérance de
  classement ; le titre (celui de la TRANSACTION, `OFFRES_CONV_SELECT`) n'est
  qu'une contrainte EN PLUS. ⚠️ **Mesuré : `qui` est vide sur 248/248 offres** —
  la règle ne fusionne donc rien aujourd'hui, et c'est voulu : sans acheteur,
  rien ne prouve que c'est la même (§5, mieux vaut une ligne de trop qu'une
  offre cachée). Conversations illisibles ⇒ rien n'est retiré.
- **Prouvé** : `audit-offres-email.cjs` (22 contrôles) **9 rouges sur
  d198bca** ; mutations `sansqui` 4 et `titreseul` 11 rouges. Bancs
  `messagerie.cjs` (**6 rouges** sur le build de d198bca) et `filtre-compte.cjs`
  (**1 rouge**) — tous verts après.

**B. L'adresse de réception PROUVÉE** (le ⛔ « bloquant avant d'ouvrir VRM à des
inconnus » du 6 octobre). **Mesuré** : `vrm_email_owners` = **une seule ligne,
celle de Julien, 16 adresses** (11 icloud.com, 3 gmail.com, **2 relais Apple**
`privaterelay.appleid.com`), aucun autre vendeur ; 0 email en quarantaine
vivante ; aucun passage du collecteur partagé enregistré.
- **Décidé — la preuve** (`api/_lib/preuve-adresse.js`, une règle §11) : un lien
  part **à l'adresse déclarée**, par la boîte Gmail de VRM (le script
  `gmail-forwarder.gs`, même canal que les factures Pro — aucun SMTP ici) ; le
  clic, **depuis la session du vendeur qui l'a demandé**, range la preuve **côté
  serveur**, sous le propriétaire NEUTRE (aucune session ne peut l'écrire ni la
  lire). Le lien est un HMAC (clé dérivée de la clé de service) sur la ligne et
  un aléa : lire la base ne suffit pas à le fabriquer ; un autre compte qui
  l'ouvre ne trouve rien (404, sans dire qu'une demande existe) ; 72 h ; un
  renvoi toutes les 10 min, 5 par adresse et 10 adresses par vendeur et par
  jour ; confirmation par écriture CONDITIONNELLE (même aléa, encore en
  attente). Seconde preuve, sans email : l'adresse est l'adresse de connexion
  VRM du vendeur, confirmée **par un lien** par Supabase. Un relais Apple ne
  reçoit que les emails de Vinted : « impossible », dit tel quel.
- **Décidé — l'attribution** : base cloisonnée, `fusionnerRegistres` ne retient
  une adresse déclarée que si elle est **prouvée pour CE vendeur** ; sinon
  l'email part en quarantaine (jamais donné), et `peutReclamer` le rend dès la
  preuve. Base non cloisonnée : inchangé. Preuves illisibles ⇒ 503 (« renvoie-le »).
- ⚠️ **Décidé — la transition, et pourquoi sans date** : le **propriétaire de
  l'installation** garde ses adresses déclarées, prouvées ou non (« à
  confirmer »). Ses 16 adresses restent reçues, ses 2 relais Apple ne pourraient
  jamais être prouvés, et l'exiger de lui ne protège personne (il a la clé de
  service). Une date de fin aurait été un piège à retardement. Une adresse qu'il
  partage avec un vendeur qui l'a PROUVÉE ne désigne personne (conflit →
  quarantaine, la règle existante).
- Routes : `email-rattacher` (`GET preuves`, `POST preuve-demander`,
  `POST preuve-confirmer`, session exigée) ; `email-inbound` (modes script
  `preuves-a-envoyer` / `preuve-envoyee`, derrière la clé ; un lien de
  confirmation transféré dans un email entrant est retiré avant d'être rangé).
  **Toujours 12 fonctions.** Le script n'aspire plus ses propres envois
  (`-in:sent`).
- App : Réglages → Mes adresses de réception dit l'état de chaque adresse
  (prouvée · à confirmer · lien envoyé · lien périmé · impossible), « Renvoyer »
  / « Confirmer » (adresse de connexion), l'explication UNE fois au-dessus
  (§7) ; une adresse ajoutée demande son lien d'elle-même ; au retour du lien
  (`?confirmer-adresse=`), un bandeau dit le résultat et mène au panneau.
- **Prouvé** : `audit-preuve-adresse.cjs` exécute les vraies routes contre une
  base à état — **40 contrôles, 22 rouges sur 28 sur d198bca** ; mutations
  `sansgarde` 6, `autrecompte` 3, `jetonignore` 2, `pasSu` 3 rouges. Banc
  `adresses-preuve.cjs` (port `BANC_PORT`, données inventées, 390 et 1512 px) :
  **45 contrôles, 31 rouges** sur le build de d198bca. Les bancs et tests
  existants (`audit-proprietaire-email` 61, `audit-email-rattacher` 48,
  `capacite-securite`, `emails-mis-de-cote` 52, `double-vente-push` 28) servent
  désormais un monde PROUVÉ — sans quoi le second vendeur de leurs scénarios
  part, à raison, en quarantaine (deux contrôles ajoutés, aucun retiré).
- ⚠️ **Non mesuré** : aucun email n'est réellement parti (Apps Script non
  exécuté d'ici ; quota d'envoi Gmail non mesuré) ; le refus réel d'un relais
  Apple ; les filtres `data->>etat=eq.attente&data->>nonce=eq.…` sur la vraie
  base (forme PostgREST seulement). **Vu au passage, laissé tel quel** :
  `sendQueuedInvoices` du script teste la constante `SECRET` au lieu de
  `secretVRM()` ; `reglages-premium.cjs` rouge sur `main` (champ photo de
  profil 230×18 à 390 px), sans lien avec ce chantier.
- **Geste de Julien** : recoller `scripts/gmail-forwarder.gs` dans la boîte qui
  fait tourner le script (clé `EMAIL_INBOUND_SECRET` dans ses propriétés) — sans
  ça aucun lien ne part, et seule l'adresse de connexion d'un vendeur peut être
  prouvée. Pour lui, rien d'autre : ses adresses restent reçues ; « Confirmer »
  est facultatif.
#### Revue du 22 octobre (soir) — six défauts reproduits, six corrigés
Chacun REPRODUIT d'abord (vraies routes `email-rattacher` + `email-inbound` dans
une base à état ; rendu du build), rouge sur 9845685 (copie `git archive`,
contrôle lancé depuis elle, §6.1), vert après, rouge sous mutation.
- ⚠️⚠️ **Le frein « 10 adresses par jour » cédait à des demandes simultanées**
  (30 en parallèle : 30 rangées, 30 emails pour UN compte) et rien ne plafonnait
  la boîte VRM (10 × 5 renvois = 50 liens/jour par compte gratuit, sur le quota
  Gmail des factures Pro). ⇒ Les freins du vendeur se RÉSERVENT avant d'écrire la
  demande, par comparer-et-échanger sur sa ligne compteur neutre
  (`vrm_email_preuve_compteur_<empreinte>`, `data->>rev`, `api/_lib/neutre-cas.js`,
  même motif que `modifierDonnee`) : 10 adresses ET **15 demandes** (renvois
  compris) par 24 h glissantes (`reserverDemande`). **Plafond de toute
  l'installation : 40 liens par jour** (`vrm_liens_adresse_jour`, réservé dans
  `preuves-a-envoyer` avant de rendre les liens ; illisible ⇒ 503, rien ne part ;
  au-delà, `plafond: true`). Le script envoie **les factures AVANT les liens**.
- **Des demandes périmées bloquaient la file** (`limit=20` avant le filtre
  d'expiration). ⇒ La base filtre : `expire` > maintenant (un ISO se compare
  comme un texte), pas abandonnée, plus ancienne demande d'abord
  (`order=data->>demandeLe.asc`). Une adresse que GmailApp refuse : le script
  appelle `preuve-echec` et s'arrête (souvent le quota) ; au 3ᵉ échec la demande
  sort de la file (`abandonLe`), l'écran dit « la boîte VRM n'a pas pu envoyer le
  lien » (état `echec`) avec « Renvoyer » (une demande neuve).
- **« Fermer mon compte » laissait ses preuves d'adresse** (son identifiant +
  l'adresse, sous le neutre). ⇒ Effacées AVANT ses données
  (`id=like.vrm_email_preuve_*&data->>owner=eq.<lui>` : prouvées, en attente,
  compteur) ; illisible ⇒ 503, rien d'autre n'est effacé, compte gardé, dit.
- **Le propriétaire voyait « reçue — à confirmer » + « Confirmer » pour
  toujours** (la route rendait « transition » avant l'état de sa demande). ⇒ Une
  demande en cours prime (« lien en préparation », « lien envoyé », « lien
  expiré »), et ce qui est RETENU est une autre question (`adresseRetenue` :
  prouvée, ou propriétaire de l'installation) ; la route rend `retenue` par
  adresse, et une ligne retenue n'est jamais en couleur d'alerte.
- **L'explication promettait « proposés dès que tu l'ajoutes »** à un vendeur
  (faux depuis la preuve) — en tête du panneau et dans « ajouter ces
  adresses ». ⇒ Elle suit l'état lu (`data-adresses-promesse` : `confirmation`
  pour un vendeur · `directe` pour le propriétaire ou une seule boutique ·
  `passu` : « rien n'est perdu », aucune promesse).
- **« Répondre sur Vinted » (offre par email) faisait 26 px au doigt** : 44 px
  (`styles-iphone.css`, la règle des liens à 44 px depuis le zoom 1).
- **Prouvé** : `audit-preuve-adresse.cjs` **56 contrôles**, **11 rouges sur
  9845685** (parallèle 30 rangées, série 20 acceptées, 60 envois, file bloquée,
  pas d'échec, propriétaire « transition », factures après les liens…) ; les 30
  lectures du compteur sont TENUES ensemble par le banc (une requête tenue, jamais
  un délai : sans elle l'ordonnancement les rendait séquentielles et la mutation
  « sans condition » restait verte) ; mutations `sanscas`, `sansplafond`,
  `perimees`, `abandon`, `installation` (et les 4 d'avant) : toutes rouges.
  `audit-fermer-compte.cjs` **35** (la fausse base honore enfin `id=in.`,
  `id=like.`, `data->>x=eq.` sur un DELETE) : **3 rouges** sur 9845685, 2 sous la
  mutation « sans filtre de vendeur ». Banc `adresses-preuve.cjs` **54** :
  **6 rouges** sur le build de 9845685, 2 sous la mutation « promesse figée » ;
  `messagerie.cjs` : **1 rouge** (26 px) sur le build de 9845685, rouge sans la
  règle CSS. ⚠️ Lancés depuis un worktree dont `node_modules` est un LIEN vers
  un autre, les bancs qui visent `/home/user/cancale-v67/node_modules/playwright`
  ne reçoivent pas le crochet `_porte-banc.cjs` (il patche le playwright de SON
  dossier) : `messagerie.cjs` restait sur l'écran de connexion. Le crochet a été
  posé à la main sur ce chemin (`node -r`), l'app n'y est pour rien. Après :
  les 143 audits verts (`audit-renum-b` sauté), `capacite-securite` 8/8, bancs
  `emails-mis-de-cote` 52 et `double-vente-push` 28 verts. ⚠️ Les scripts de
  reproduction du relecteur ne savent plus juger ce code : leur fausse base
  upserte toute insertion (pas de 409), ignore `gt.` (400) et compte la ligne
  compteur (même préfixe) comme une demande — §6.3 ; `audit-preuve-adresse`
  rejoue leurs trois scénarios sur la forme réelle.
- ⚠️ **Non mesuré** : le comparer-et-échanger sur la vraie PostgREST (`data->>rev=eq.N`,
  409 sur une insertion en double — formes de `modifierDonnee`, jamais envoyées
  d'ici) ; `order=data->>demandeLe.asc` et `data->>expire=gt.` sur sa base ; le
  quota réel de la boîte (40 liens/jour est une borne prudente, pas une mesure).
  ⚠️ Le relecteur avait lu « aucune ligne `vrm_email_collecteur_*` » : la boîte
  qui envoie n'a jamais tourné — **recoller le script reste LE geste**.

### Retrait « pour de bon » par catégorie : annonces + messages (26 octobre, PR #735)
Julien : « le retrait définitif par catégorie, ça peut être que les annonces par
exemple et pas les ventes ; et la possibilité dans les paramètres de les
réactiver ». Le « pour de bon » (survit à une recapture) existait pour les
**annonces seules** (`vrm_annonces_retirees`, filtre à la lecture) ; il devient
un CHOIX par catégorie dans la fenêtre « Supprimer des données… ».
- **Annonces + Messages uniquement.** Mesuré avant de coder : les messages ne
  nourrissent AUCUN chiffre, les cacher pour de bon ne fausse rien ; les **ventes**
  (compta/URSSAF/CA) et les **achats** (repère de prix d'achat par modèle) si — on
  ne les propose donc PAS. C'est le « pas les ventes » demandé.
- `vrm_messages_retires` = { [uid]: { at, login } } (SYNC_KEYS, posée sur son
  clic, rattrapée par `onCloudReady`), miroir exact de `vrm_annonces_retirees`.
  `messagesRetires()` rend un Set d'uid ; illisible ⇒ Set vide, rien n'est caché
  (« pas su » ne cache rien).
- Filtre aux **trois portes** de lecture des conversations (comme les deux
  d'annonces) : `loadConvs` (la liste ET tous ses compteurs — nonLus,
  nonLusAilleurs, la tuile « Messages » du tableau de bord ligne ~38180 — et
  « boîte pas lue » : un compte retiré n'y apparaît pas non plus), plus
  `fetchResumesConversations` et `fetchOffresConversations` (skip par uid du `id`).
  Le chemin CACHÉ de `loadConvs` filtre aussi (sinon il resservait l'ancienne liste).
- Réactivation « dans les paramètres » : puce « Messages retirés · Les remettre »
  sur la carte du compte (Réglages → Comptes liés), comme pour les annonces. La
  modale offre un bloc « Pour de bon » à deux boutons (Annonces `data-retirer-annonces`,
  Messages `data-retirer-messages`), chacun bascule retirer/remettre.
- Preuves : banc `annonces-retirees.cjs` étendu (conversations inventées via
  `harvest_{uid}_inbox` → `data.payload.conversations`). §6.1 : **3 rouges** sur le
  code d'avant (la conversation du compte retiré restait sur Messages, le compteur
  voyait 2, `[data-retirer-messages]` n'existait pas), 0 après. Audits
  tdz/variables/coherence/chiffres/bancs verts, banc messagerie vert.
- ⚠️ **Le cas qui coûte, évité** : `fetchHarvestBrut` rend `data.payload` pour
  l'inbox (pas `data`) — ma première fixture n'avait pas le niveau `payload`, le
  banc ne voyait aucune conversation. Un banc qui ne sert pas la bonne forme
  mesure une fiction (§6.3).


### Vérification du `main` déployé (26 octobre, après #735/#738/#737/#739)
Plusieurs sessions mergent en parallèle (eBay multi-sites #737, fiabilité messages
#739). Contrôle de non-régression sur `main` (`526d61b`) : `npm run build` vert ;
**163 audits verts** (le seul non-vert au premier passage était `audit-renum-b` en
TIMEOUT sous charge séquentielle — relancé seul : 126 verts, 0 rouge) ; bancs de
rendu à données inventées `messagerie` et `ebay-comptes` verts. ⚠️ `verif_visuel`
(et les autres bancs `fx/`) n'est PAS exécutable dans ce conteneur : les fixtures
ne montent jamais dans le dépôt public — ce n'est pas une régression.
Prod : `vrm.center/api/sante` 200 (`serviceKey:true · owner:true`), build servi
daté du dernier merge — `main` en ligne et sain. ⚠️ vrm.center était joignable
DEPUIS ce conteneur cette fois (curl 200), alors que §8 le disait bloqué : la
connexion Vercel de la session, elle, ne voyait pas l'équipe du projet (404 sur
`list_deployments`/`web_fetch_vercel_url`) — vérifier d'abord par `curl` l'endpoint
public `/api/sante`, sans supposer l'un ou l'autre.


> **31 octobre — Vestiaire : lire et répondre (5.295.0)** : conversations en clair
> (`vc_fil_{conv}`, texte + date + « de toi », jamais un nom), réponse sur SON clic depuis
> VRM → Vestiaire → Messages, par l'onglet vestiairecollective.com, avec une recette
> APPRISE de son propre envoi (rien à l'aveugle), plafond 50/h, pause sur 429/403. Favoris :
> un NOMBRE par annonce ; « écrire aux favoris » pas construit (qui : jamais vu). Détail :
> `historique-vestiaire.md` (31 octobre).


## 31 octobre — Messages en volets (maquettes choisies : fil au téléphone, trois volets sur ordinateur)

Julien a choisi deux maquettes (fil téléphone, écran ordinateur) : « applique ça », puis
« fais exactement cette mise en page ». Appliqué sur l'écran Messages EXISTANT (tâche
Messages, filtre Vinted) — aucun nouveau chemin d'envoi, aucune règle métier changée.

- **Ordinateur (≥ 1024 px) : trois volets** — la liste · le fil · la **fiche de la paire**
  (`rendreFicheConv`, `.vrm-msg-fiche`) : grande photo, titre · taille, prix · compte, N° en
  pastille noire, « Rangée » (sa case dans « Mes meubles », `ouDansMeubles` par `cleNum`),
  « Attention » (favoris · vues de l'annonce captée). Sur ordinateur, la carte de la paire en
  tête du fil est cachée (la fiche la dit, une fois).
- **Identité seulement (§5)** : `ficheDeConv` part de `paireDeConv` (transaction → `item_id`)
  et lit l'annonce du MÊME `item_id`. Sans `item_id`, la fiche dit « Pas reliée à une
  annonce … VRM ne devine pas la paire d'après le titre » (`data-fiche-conv="non-reliee"`).
- **La liste** : « modèle · N° » (le N° de l'identité), photo ronde, filet entre les lignes,
  point cobalt « non lu ». Le prix sort de la ligne (il est dans la fiche) ; `data-conv-prix` reste.
- **Le fil** (les deux tailles) : la carte de la paire HORS du défilement (titre · taille ;
  prix · Vinted · compte · rangement ; N°), bulles lui = encre pleine / acheteur = surface,
  heure DANS la bulle. **Carte d'offre** « Offre de X € — ton mini : Y € » puis
  **Refuser · contre-offre · Accepter** (encre pleine) : les MÊMES `actionOffre` — Accepter
  demande confirmation, Refuser comme avant ; la contre-offre (`contreOffreProposee`,
  `src/messagesVolets.js` : milieu offre/prix affiché arrondi aux 5 €, jamais sous son mini,
  toujours entre l'offre et le prix) ne fait que REMPLIR « Ton prix » — rien ne part sans
  « Envoyer l'offre ». Les repères (photo / prix / mini) au-dessus de l'offre sont retirés :
  le mini est sur la carte, le prix dans la carte de la paire ou la fiche.
- **Le pied** : ses réponses rapides existantes (`vinted_quick_replies`, éditables dans
  « Réponses rapides ») en pastilles, « Écris ta réponse… », **micro de dictée** (`MicDictee`,
  reconnaissance vocale du navigateur, §2.9 — elle AJOUTE au champ, rien ne part), Envoyer
  rond cobalt (icône `send` ajoutée à `ICON_PATHS`).
- **Téléphone** : liste plein écran, fil plein écran avec retour (inchangé), sans volet de fiche.
- Styles : `src/styles-messages.css`, importée APRÈS `styles-vitrine.css` (`html body …` :
  le fil est dans un portail sur téléphone, hors de la coque).

Non fait : Leboncoin / Vestiaire / eBay gardent leurs propres fils (composants séparés) ;
eBay hérite seulement de la grille deux colonnes. L'en-tête commun (recherche + filtres de
site) appartient au chantier Colis.

Preuves : `scripts/bancs/messages-volets.cjs` (1512 / 390, données inventées — deux
annonces au MÊME titre, N°80/N°81, une conversation au même titre sans `item_id`) : vert ;
rouge sur `origin/main` (7 rouges) ; rouge sous mutation (fiche prise par le titre : 3 rouges ;
Accepter branché sur un geste sans confirmation : 1 rouge). `messages-priorite.cjs` lit
aussi le nom accessible (Envoyer est une icône). `lbc-messages` (4) et
`achats-messages-premium` (1) sont rouges à l'identique sur `origin/main`. `messagerie.cjs` mis à jour pour la nouvelle carte
(ordre Refuser · contre · Accepter, mini sur la carte, contre-offre par `data-offre-geste`).


## 1er novembre — Messages · Leboncoin, eBay et Vestiaire en volets (la présentation de Vinted)

Demande : la MÊME présentation que Messages · Vinted (31 oct.) sur les trois autres sites —
liste · fil · fiche de la paire, pied avec réponses rapides, champ, dictée, envoyer —
SANS changer ce que chaque site permet. Aucun nouveau chemin d'envoi, aucune règle métier
changée, extension inchangée.

**Une seule composition** (src/App.jsx, juste après `BoutonTraduire`) : `LigneConv` (photo
ou initiale, pseudo, « modèle · N° », dernier message, heure, point non lu), `CadreFil`
(portail plein écran au téléphone, volet du milieu sur ordinateur, `FermeAuRetour`),
`TeteFil`, `BulleConv` (lui = encre pleine, l'autre = surface, heure DANS la bulle ; « Toi »
/ « L'autre personne » dit aux lecteurs d'écran, jamais un nom que le site ne donne pas),
`RapidesConv` (SES réponses rapides `vinted_quick_replies`, les mêmes partout), `ComposeConv`
(champ, `MicDictee` du navigateur §2.9, Envoyer rond), `PiedSansEnvoi` (la raison + LE geste
qui marche, « … sur le site ↗ », en encre pleine), `FicheConvVolet`. **Vinted les utilise
aussi** (ligne, en-tête, bulles, pastilles, champ, fiche) : même DOM qu'avant, banc
`messages-volets` vert. eBay vit dans `src/ebayGestion.jsx` : App lui passe la composition
(`COMPO_MESSAGES`) et `paireDe` par `EbayMessagesVolets`.

**Ce que chaque site garde EXACTEMENT** :
- **eBay** : répondre (`repondre`, confirmé, sur SON clic), brouillon par échange, relire un
  échange incertain, codes de retrait copiables, recherche, « Charger la suite » ; libellés
  inchangés (« Conversation eBay », « Réponse au message eBay », « Envoyer la réponse »,
  « Fermer la conversation eBay »), même règle « non lu » (`messageEbayNonLu`). Un échange
  sans ItemID : déjà impossible de répondre ⇒ le pied le DIT (`PiedSansEnvoi`, « Ouvrir eBay »).
- **Vestiaire** : « Envoyer sur Vestiaire » seulement avec `extSait('vcrepondre') === 'ok'` ET
  `vc_envoi.appris` ; sinon le pied dit le geste (mettre à jour / envoyer UNE réponse soi-même)
  et « Répondre sur Vestiaire ↗ ». Une commande `vcRepondre { conv, texte }` par clic, comme avant.
- **Leboncoin** : Leboncoin ne donne à VRM qu'un NOMBRE de non-lus par compte — la liste a une
  ligne par compte (son nombre, « — » si jamais lu, estompé si ce n'est pas le compte ouvert) ;
  le fil d'un compte dit que le texte n'est jamais donné, aucune bulle n'est inventée ; le pied :
  « Répondre sur Leboncoin ↗ ». Le lien sous la liste devient discret (le geste est dans le fil,
  §7 : l'accent est rare ; le nombre n'est plus répété dans le fil).

**La fiche, par identité seulement (§5)** :
- eBay : l'ItemID de l'échange → l'annonce captée de CE compte sous cet ItemID → le N° de SON
  SKU `VRM-{n°}` (ou du lien posé à la main) par `numEbayLu` (la règle de l'écran eBay : un N°
  douteux ne désigne personne) ; prix dans SA devise (affiché, jamais compté), observateurs,
  rangement, « Voir l'annonce sur eBay ». Sans ItemID : « Pas reliée ».
- Vestiaire : la référence VRM de l'article (`liens[productId]` ou `ref`) → le N° → la fiche
  VRM de CE N° (`ficheDuNumero` : deux fiches sous ce N° aux titres différents ⇒ rien) pour le
  titre et la photo ; favoris en NOMBRE (`vc_listings.items[productId].favoris`), rangement.
  Sans référence : « Pas reliée ».
- Leboncoin : aucune identité ne relie un message à une annonce ⇒ toujours « Pas reliée »
  (ce qui existe — référence VRM / lien posé à la main — relie des ANNONCES, pas des messages).

Styles : `src/styles-messages.css` vise `[data-messagerie]` (Vinted) ET `[data-messagerie-site]`
(les trois autres), même spécificité ; la grille trois volets s'applique dès qu'un écran pose
sa `.vrm-msg-fiche`.

Preuves : `scripts/bancs/messages-sites.cjs` (nouveau ; 1512 / 390, données inventées — deux
paires au MÊME titre N°80 / N°81 ; eBay ItemID 2001 = VRM-80 face à 2002 = VRM-81 ; Vestiaire
réf. 80 ; un échange eBay sans ItemID et une conversation Vestiaire sans référence) : vert
; rouge sur `origin/main` (25 rouges) ; rouge sous mutation (annonce eBay prise par le titre + N° Vestiaire deviné sans référence : 6 rouges ; pied d’envoi eBay sans ItemID : 1 rouge). `vestiaire-messages`
lit « Fermer » aussi dans le nom accessible (le retour est la flèche de l'en-tête).
Verts aussi : messages-volets, messagerie, lbc-messages, vestiaire-messages, ebay-messages-journee,
notif-messages, traduire-messages, dictee, coque-mobile, navigation-tache, messages-priorite,
achats-messages-premium ; audits tdz, variables, icones, boutons, lbc-messages,
ebay-messages-nonlus, vc-conversations. `revendeurs` s'arrête AVANT la partie Messages eBay, à
l'identique sur `origin/main` (« en-tête séparé du contenu… — eBay », ligne 185) : sa partie
clavier (« Tab inverse … ignore envoyer désactivé ») n'a donc pas pu être rejouée — le micro de
dictée est maintenant le dernier contrôle du fil eBay, à revoir quand ce banc repassera.

## 1er novembre — Favoris & offres : « Favoris reçus » porte une icône au trait

Avant : `♡` (un caractère) devant « Favoris reçus », à côté de l'icône au trait de « Conversations ».
Après : la même icône `heart` que l'entrée « Favoris & offres » de la colonne (§7 : un emoji/caractère
utilisé comme icône devient une icône au trait). Contrôle D de `scripts/bancs/stock-gestes.cjs`
(rouge sur 3b60a48d). Rien d'autre ne change : favoris sur SON clic, offres auto éteintes par défaut,
prix mini à côté du N°. Récit de la passe : historique-interface-stock.md, « 1er novembre — Stock,
Republier, Annonces ».

## 1er novembre — Favoris : jamais un message qui annonce une offre absente, jamais au-delà du plafond (X2, X3, extension 5.307.0)

- **X2** : une offre DEMANDÉE qui n'est pas faite ARRÊTE le favori — Vinted refuse
  l'offre (4xx) ⇒ « refusé », raison `offre_refusee` ; prix de l'article illisible ou pas
  de transaction ⇒ `offre_prix_inconnu` ; réponse sans statut clair (0/5xx) ⇒
  « incertain », `offre_incertaine`. Le message (« je t'ai fait une offre ») ne part
  PAS. Avant, il partait et le résultat était « envoyé ». Raisons ajoutées au serveur
  (`api/_lib/favoris-file.js`) et à l'app (`RAISONS_FAVORIS`). `audit-favoris-vintex`
  (prix illisible ⇒ C T, plus de message) mis à la nouvelle règle.
- **X3** : un favori = 2 écritures (conversation, message) ou 3 (avec l'offre),
  TOUTES comptées et RÉSERVÉES d'un coup AVANT la conversation, sous `RESERVE_GESTES`
  (la file s'arrête à 45 ; une réponse à un acheteur passe encore). Plafond plein ⇒
  RIEN n'est créé chez Vinted, raison `quota_extension`. Les places non servies sont
  rendues (les siennes, X8).
- Preuve : `audit-favoris-ecritures.cjs` (vrai `executerMessageFavori` dans le vm ;
  16 rouges sur origin/main ; `--prouve` : 5 mutations attrapées).

## 3 novembre — Messages aux favoris en style « Fusion » : une carte par ARTICLE (branche `claude/favoris-fusion`)

Julien (10 h 16) : « fais une meilleure interface pour les messages aux favoris » — premium, peu de
couleur, AUCUN texte explicatif, des photos (« l'article en petit »), « article » et pas « paire ».

**Mesuré en lecture seule sur sa base avant de coder** : une notification de favori n'a PAS de champ
`actor` (clés : body, id, image{url}, link, updated_at, user_id…) ⇒ l'écran du 2 nov. affichait
« Pseudo non lu » sur CHAQUE ligne réelle ; le texte est « <pseudo> a marqué ton article <titre> comme
favori » ; `image.url` est la PHOTO DE L'ARTICLE (une adresse par article, jamais un avatar) ; lien
`/items/<id>/want_it/new?offering_id=<n>` ; 120 favoris pour 14 articles sur un compte. Vinted ne
donne aucun avatar.

**L'écran** (`src/FavorisVinted.jsx`, règle pure `src/favorisEcran.js`, style `src/design/favoris.css`
importé après `fusion.css`) :
- la carte sombre (`CarteMois` ; `CarteStats` de main porte les chiffres de vente, pas ceux-ci) : nom du
  compte, période 7 j · 30 j · Tout, « N favoris », « sur N articles », cases envoyés · vendus · en
  attente ; dessous, l'interrupteur « Mode auto » (`ModeAutoFavoris variante="carte"`) : une ligne (le
  geste en ambre s'il bloque, sinon l'état) ; allumer ouvre une feuille (réglages puis la confirmation
  du risque, inchangées), éteindre = Stop ;
- « Ton message » : une bulle avec le VRAI texte, `{username}` remplacé par le pseudo d'un favori réel,
  l'offre sur le prix d'un article réel (« 95 € → 85,50 € ») ; « Modifier » ouvre la feuille existante ;
- filtres À envoyer · Envoyés · Tous (sans choix : « À envoyer » s'il y a quelque chose, sinon « Tous »),
  Actualiser, « … » (= l'ancienne feuille « Choisir », tous les outils gardés) ;
- une carte par ARTICLE (`articlesFavoris`, par `/items/<id>`) : photo 56, titre (VRM, sinon la phrase de
  Vinted pour CETTE carte), N°, prix (`articleFavori` donne maintenant `prix`), pile d'initiales (1re
  lettre du pseudo que Vinted écrit — `pseudoFavori` ; illisible ⇒ rond vide), UNE puce (À vérifier ·
  N à envoyer · Vendu · Refusé par Vinted · Offre faite · Envoyé · Déjà en conversation…), UN geste
  (Envoyer bleu · Vérifier · Ouvrir) ; toucher ⇒ feuille de détail (une ligne par personne, son état).
- « Offre faite » se PROUVE : envoyé avec ses 3 écritures (`ecrits===3`) ; la vue serveur
  (`vueFile`, api/_lib/favoris-file.js) projette désormais `ecrits`. « Acceptée » et « ventes issues
  d'un favori » : AUCUNE règle prouvée n'existe ⇒ pas affichées (la case dit « vendus » = articles mis
  en favori prouvés vendus, par identité, sans causalité).
- « Envoyer » choisit au plus 10 favoris À ENVOYER de cet article et ouvre la feuille d'envoi ; rien ne
  part sans « Lancer » (plafonds, file, garde-fous inchangés). « paire » → « article » dans les raisons.

**Preuves** : `audit-favoris-ecran` 42/42 ; `--prouve` rouge sur origin/main + 12 mutations rouges (dont
offre sans preuve, nom inventé, vendu avec Envoyer, une carte par favori). Banc `favoris-ecran` refait
(forme réelle, clair + sombre, 390 tactile + 1512) : base 122/122, `FAV_JEU` vide · un · gros (300
favoris / 80 articles) · longs · sansphoto · bloque tous verts ; 15 rouges sur origin/main ; mutants
`FAV_MUTANT` envoi (lancer sans clic), etat, offre, nom ⇒ rouges. Verts : `audit-favoris-auto` 54,
`-vintex`, `-ecritures`, `-autres-comptes`, `audit-coherence`, `audit-fonctions-api`, `audit-icones`,
12 tests `favoris-*.test.mjs`, construction. ⚠️ `scripts/tests/favoris-vinted-interface.cjs` et
`favoris-historique-interface.cjs` étaient DÉJÀ rouges sur main (écran du 28 oct.), toujours rouges.
Geste de Julien : regarder Messages → Favoris reçus (téléphone et ordinateur).


### Contre-offre en un tap « Proposer X € » (3 novembre)
Choisie par Julien parmi trois améliorations. Sur une offre reçue TROP BASSE (Messages →
conversation → carte d'offre), le bouton du milieu devient **« Proposer X € »**.
- **Règle** (`contreOffreMini`, `src/messagesVolets.js`) : X = SON prix mini (posé à côté du
  N°, `vinted_annonce_numeros[item_id].min`, par l'`item_id` de la transaction, §5) arrondi à
  l'euro supérieur ; jamais sous le mini ; jamais au-dessus du prix affiché (un mini qui
  s'arrondirait au-dessus ⇒ X = le prix affiché, toujours ≥ mini) ; seulement si l'offre est
  SOUS le mini (sinon « Accepter » est mis en avant comme avant) ; pas de mini, pas de prix
  affiché lu (vente/annonce par identité, en euros) ou mini au-dessus du prix ⇒ pas de bouton
  (« Contre-offre » ouvre le champ, vide). L'ancien « milieu arrondi aux 5 € »
  (`contreOffreProposee`) est retiré : X ne vient QUE de son mini.
- **Envoi** : le tap appelle `actionOffre('offre', off, X)` — le chemin existant (`vmrExec`,
  POST `/transactions/{tx}/offers`, l'offre relue juste avant pour vérifier qu'elle n'a pas
  changé, verrou anti double tap). Côté extension, POST /offers n'est pas une lecture :
  `gardeStricte` le compte dans le plafond de 50 actions/h du compte. Rien d'automatique.
  Extension absente / en retard / plusieurs : « Proposer X € · à faire sur Vinted ↗ » (lien
  vers la conversation).
- Mesuré (lecture seule) : 13 fiches portent un mini chez un compte VRM, 0 ailleurs.
- **Preuves** : `scripts/audit-contre-offre-mini.cjs` (règle exécutée + balayage
  offre × prix × mini ; écran ; `EXEC_PERMIS` + `gardeStricte` du VRAI background.js exécutés)
  — 8 rouges sur origin/main, `--prouve` 5/5 mutations (X sous le mini, au-dessus du prix,
  mini deviné, offre déjà au mini, sans prix affiché). Banc `messages-volets` mis à jour :
  « Refuser · Proposer 105 € · Accepter », le tap envoie UNE offre de 105 € sur SA transaction
  au nom de SON compte (rouge sur main) ; son faux pont porte maintenant `code` (sans lui,
  l'app jugeait l'extension « périmée » et n'envoyait rien). `audit-moteur-offres` vert ;
  `audit-offres-auto` : 2 rouges eBay déjà rouges sur main (`api/_lib/ebay-gestion.js`
  RespondToBestOffer, `api/_lib/ebay.js`) ; `audit-coherence` vert.
- ⚠️ Vu en passant (pas touché, défaut de main) : à 1512 px, Messages en trois volets dans
  la colonne de 760 px du style Fusion ne laisse que ~110 px au fil (`messages-volets-1512`).
- Geste de Julien : sur une offre sous son mini, toucher « Proposer X € ».

### 4 nov. — STATISTIQUES DES OFFRES (`claude/offres-objectif`)
Julien (chantier choisi) : par compte, offres reçues, acceptées (par lui ou le moteur),
refusées, contre-offres, remise moyenne accordée, et ce que les offres ont « coûté ».
- **Mesuré (lecture seule, sa base, 4 nov.)** — deux sources, deux populations :
  · conversations `harvest_{uid}_conv_{id}` : 1 411 lignes, 807 avec une offre ; 918 offres
    (`offer_request_message`, une par `offer_request_id`, TOUTES de l'acheteur côté vendeur) :
    243 acceptées (20), 651 refusées (30), 22 annulées (40), 3 en attente (10). Une
    CONTRE-OFFRE de Vinted = la demande refusée PUIS un `offer_message` de LUI plus haut :
    568 mesurées, toutes après un 30. ⚠️ La capture des conversations s'est ARRÊTÉE
    (dernière lecture 29 oct. sur un compte, 17-18 oct. sur les autres ; offres les plus
    récentes le 18 oct.) : novembre n'est pas lu.
  · transactions `harvest_{uid}_txn_{tx}` (fraîches, 3 nov.) : `offer.price` = prix conclu,
    `offer.is_system` faux = négocié, `order.items[0].price` = prix affiché. Octobre : 80
    ventes prouvées, 56 conclues par offre, 618,15 € de remises ; septembre 63/93, 621,63 €.
  · le moteur `autoAccepterOffres` (ALLUMÉ chez lui, `vinted_offres_auto: true`) ne garde
    AUCUN journal en base (seulement `logActivity` local et des compteurs de diag) ⇒ « qui a
    accepté » est « — », toujours.
- Règle : `src/statsOffres.js` (`offresDeConversation`, `venteParOffre`, `statsOffres`) ;
  carte « Les offres » de Statistiques (`src/design/CarteOffres.jsx`) : coût des offres,
  remise moyenne, ventes par offre (couverture « ventes lues N/M »), une ligne par compte
  (reçues · acceptées · refusées · contre · coût), « lu jusqu'au … » quand la période dépasse
  la dernière lecture (« au moins »), « — » si rien n'est lu (jamais « au moins 0 »),
  « Acceptées par le moteur : — ». Un lot (plusieurs paires) et une autre devise sortent de
  la couverture. La population des ventes = celle du « vendu » (`ventesFaites` : les lignes
  Vinted portent désormais `tx` et `uid`, miroir `api/_lib/ventes-regle.js` modifié à
  l'identique — `--recopie` impossible ici, Babel absent : à relancer quand il l'est).
- Lecture : trois requêtes PROJETÉES (conversations à offre côté vendeur filtrées par la
  base, `capturedAt` de toutes les conversations, transactions), ~1,2 Mo de messages, une
  fois par 10 min, seulement quand la carte paraît (`IntersectionObserver`).
- Preuves : `audit-stats-offres.cjs` 28 (rouge sur main ; 9/9 mutations : contre, moteur,
  aumoins0, lecture, lot, sys, acheteur, periode, centimes) ; banc `offres-objectif` B.
- Geste de Julien : aucun — mais tant que la capture des conversations Vinted est arrêtée,
  les offres reçues d'une période récente restent « — » (les remises des ventes, elles, sont
  lues).

## 1er déc. 2026 — Offres partout : accepter, refuser, contre-offre et « Faire une offre », dans le panneau ET dans VRM (ext. 5.474.0)

Capacités : `offreacheteur` (« Faire une offre » Vinted, `offreVintedMain`) · `offrespanneau` (offres du panneau, `offresVcPanneau`), toutes deux à la **5.474.0**. Branche `claude/offres-partout`, partie de `claude/extension-1dec` (5.472.0 = #1532 + #1533 + #1535) : elle se fusionne APRÈS elle.

### La demande
Julien (1er déc.) : « ajoute la possibilité de faire une offre depuis l'extension, d'accepter etc » et « et pareil dans vrm ».
Déjà dit : « c'est à l'extension d'aller appuyer sur accepter, elle doit tout faire ».

### Ce qui existait (mesuré dans le code avant de toucher)

| geste | panneau Vinted | panneau Leboncoin | panneau Vestiaire | VRM Vinted | VRM Leboncoin | VRM Vestiaire | VRM eBay |
|---|---|---|---|---|---|---|---|
| accepter | oui (5.463) | oui (5.466) | **non** (aucune offre au panneau) | oui (5.463) | oui (5.466) | oui (5.467) | oui (API, sa confirmation) |
| refuser | oui | oui | **non** | oui | oui | oui | oui (API) |
| contre-offre | oui, mais par l'ANCIENNE voie (sans l'offre nommée : ni fil relu, ni « offre changée », ni vendue ailleurs, ni garde du prix confirmable) | **non** | **non** | oui (5.472) | oui (5.472, apprise) | oui (5.472, apprise) | oui (Counter), **sans** garde du prix ni « au-dessus de l'offre » |
| faire une offre à l'acheteur | **non** | le site ne le permet pas (le vendeur ne propose pas le premier : jamais vu chez lui, rien deviné) | « offre aux j'aime » (5.459, ailleurs) | **non** (la file savait `contreOffre` sans offre, sans garde ni mémo) | — | offre aux j'aime (Vestiaire → J'aime) | offre aux observateurs (existant) |
| état de l'offre | « Offres · N », pas sûr dit | idem | **non** | carte + suivi | carte + suivi | carte + suivi | liste + « plus active » |

eBay au panneau : sans objet (eBay passe par l'API officielle, jamais par l'extension).

### Ce qui est fait (5.474.0)

**Extension — `background.js`**
- `offreVintedMain` : SON « Faire une offre » dans une conversation où l'acheteur n'a AUCUNE offre en attente. Avant tout geste : une
  tentative par offre (`vrmContreFaites`, clé `vinted:offre:{conv}:{prix}` posée AVANT ; « peut-être faite » ⇒ jamais retouchée), un
  geste à la fois par conversation ; le fil RELU (CETTE conversation, SA transaction — celle du toucher —, et aucune offre de
  l'acheteur en attente, sinon « réponds-y ») ; SON prix SOUS le prix affiché lu ; vendue ailleurs PROUVÉE ⇒ jamais ; la garde du prix
  à la main (`gardePrixEcriture`) ⇒ rien sans `confirmeC` = ce chiffre. Puis `interfaceVinted('offre')` (le formulaire « Faire une
  offre » de la conversation, « Proposer ») ; « fait » seulement si le prix est VU dans le fil. Appelé par `gesteAppParInterface`
  quand l'app (ou le panneau) dit `proactif: true` sans offre nommée.
- La file (`src/aDistance.js`, recopiée) : `contreOffre` + `proactif` (conversation obligatoire, jamais avec une offre reçue nommée),
  clé `vinted:{compte}:contreOffre:{tx}:offre:{centimes}` — deux touchers au même prix = une commande, un autre prix = une autre offre.
- Panneau Vinted : la contre-offre (`offreCarte`) nomme CETTE offre (`oid`, prix vu, article, SA confirmation du chiffre) ⇒
  `contreOffreVintedMain` (l'ancienne voie sans offre nommée n'est plus prise par le panneau). `offreAcheteurCarte` : « Faire une
  offre » depuis la conversation choisie (la transaction lue dans la conversation rangée, revérifiée sur le fil ; SA confirmation exigée).
- Panneau Leboncoin : `lbcOffreCarte` transmet SON montant (`contreC`) ⇒ `repondreOffreLbc` verbe `contrer` (le geste APPRIS de sa
  contre-offre à la main) ; `offresLbc` dit `appris.contrer`.
- Panneau Vestiaire : `offresVcPanneau` (les offres « à toi » du compte de CET onglet seulement, prix, −N %, prix mini, appris) et
  `vcOffreCarte` (l'offre doit être du compte de CET onglet, SA confirmation) ⇒ `repondreOffreVcInterface` (la chaîne de l'app : onglet
  de travail, le vrai bouton appris, preuve à l'écran, une tentative, garde du prix, vendue ailleurs).

**Extension — `vrm-badge.js` / `vrm-ui.js`** (textes `op_*`, 5 langues)
- Conversation Vinted choisie sans offre reçue : bloc « Faire une offre » (prix, « Proposer », confirmation « Proposer N € à
  l'acheteur ? », garde ⇒ « Oui, proposer N € »).
- Offres Leboncoin : + prix et « Contre-offre » (éteint et dit tant que pas appris).
- Offres Vestiaire (nouvelle section, page Messages et haut des annonces sur vestiairecollective.com) : Accepter (confirmation,
  « pas su » vendue ailleurs ⇒ second toucher, vendue ⇒ bloqué) · Refuser · Contre-offre.
- La contre-offre Vinted du panneau ouvre la confirmation du chiffre quand la garde le demande.

**L'app**
- `peutAgir` : geste `offrir` (Vinted, capacité `offreacheteur`, par la file) — une extension plus ancienne ⇒ bouton éteint, la raison.
- `GesteContreOffre` `mode="offrir"` + `GesteFaireOffreVinted` (src/agir/Agir.jsx) ; `prixOffreAcheteur` (src/messages/contreOffre.js :
  sous le prix affiché ; plancher ⇒ SA case) ; la feuille TOUJOURS (l'acheteur peut payer à ce prix), avec la note de l'acheteur.
- Messages · Vinted (`faireOffreDuFil`, src/ecrans/Comptabilite.jsx) : seulement côté vendeur, l'annonce de la transaction ENCORE dans
  son dressing lu (identité), aucune vente sur cette transaction, aucune offre en attente, en euros.
- eBay (`EbayOffres`) : la contre-offre doit être au-dessus de l'offre reçue et passe par `gardePrixRegle` (×10 / ÷10 face à l'offre
  ⇒ la confirmation le dit). Accept / Decline / Counter restent SES touchers confirmés (inchangé).
- Textes `src/i18n/langues/*/offresPartout.js` ; « Quoi de neuf » `offres-partout`.

### Après (la même table)

| geste | panneau Vinted | panneau Leboncoin | panneau Vestiaire | VRM Vinted | VRM Leboncoin | VRM Vestiaire | VRM eBay |
|---|---|---|---|---|---|---|---|
| accepter | oui | oui | **oui** | oui | oui | oui | oui |
| refuser | oui | oui | **oui** | oui | oui | oui | oui |
| contre-offre | **oui, CETTE offre** (chaîne de l'app) | **oui** (apprise) | **oui** (apprise) | oui | oui | oui | oui, **gardée** |
| faire une offre | **oui** | — (le site ne le permet pas) | offre aux j'aime (existant) | **oui** | — | offre aux j'aime (existant) | offre aux observateurs (existant) |
| état | oui | oui | **oui** | oui | oui | oui | oui |

### Preuves
- `node scripts/audit-offres-partout.cjs` — **44 verts** sur le VRAI background.js (et le VRAI vc-offre-ui.js) : P1–P12 « Faire une
  offre » (vu ⇒ fait · pas vu ⇒ jamais fait ni renvoyé · autre compte · sous le plancher, confirmé, autre chiffre · offre de l'acheteur
  en attente · double toucher, même clé · vendue ailleurs · au prix affiché · vérification · sans article / autre transaction · file
  mal formée), K1–K6 panneau Vinted, L1–L5 panneau Leboncoin, C1–C6 panneau Vestiaire, A1–A4 l'app. **Arbre d'avant**
  (`git archive origin/claude/extension-1dec`) : **32 rouges**. `--prouve` : **16/16** mutations rouges (chaque mutation doit compiler).
  La fausse page Vestiaire (reprise d'audit-contre-offre-page) perd parfois une course de minuteries (~1 fois sur 6, aussi sur l'arbre
  d'avant, audit d'origine compris) : C2 et C5 rejouent UNE fois dans un monde neuf.
- `scripts/bancs/offres-partout.cjs` — la vraie app à 390 (tactile) et 1512, clair et sombre : « Faire une offre » allumé (5.474.0) /
  éteint (5.472.0), 82 € ⇒ feuille ⇒ UNE commande (CETTE conversation, SA transaction, l'article) ; 75 € sous le mini ⇒ SA case, la
  feuille « sous ton plancher (80 €) », la commande porte SA confirmation ; 85 € (prix affiché) ⇒ rien ; une offre en attente ⇒
  Refuser · Accepter · Contre-offre, pas « Faire une offre ». Captures : `livraison/offres-partout/`.
- Relancés verts : `npm run build`, `audit-coherence`, `audit-extension-zip`, `audit-traduction`, `audit-actions-app`,
  `audit-offres-auto`, `audit-moteur-offres`, `audit-a-distance`, `audit-agir-si-connecte`, `audit-contre-offre-page`,
  `audit-garde-prix`, `audit-quoi-de-neuf`, `audit-icones`, `scripts/tests/orion-base-validee.py`.

### Ce qui est SUPPOSÉ (jamais vu chez lui)
- Vinted : que le « Faire une offre » du VENDEUR, sans offre de l'acheteur, est le même formulaire que la contre-offre (déjà mesuré
  pour elle : « Faire une offre », le prix, « Proposer », le prix vu une fois de plus dans le fil). Sinon : « pas sûr », jamais « fait ».
- Leboncoin : que le vendeur ne peut pas proposer le premier (aucun écran vu) — rien n'est construit, rien n'est deviné.

### Limites
- Le panneau Vinted juge le prix seulement par l'extension (pas de « je le veux quand même » : la garde demande la confirmation du
  chiffre) ; l'app garde SA case sous le plancher.
- « Faire une offre » n'apparaît dans VRM que si l'annonce est dans le dressing LU (sinon rien : pas su ≠ oui).

### Geste de Julien
Installer la **5.474.0** (remplacer le dossier, ⟳ dans chaque Chrome ; Orion : `VRM-Orion-dossier.zip`).

### 1er déc. (suite) — « non fais pas de suggestion de prix, juste mets le bouton proposer une offre »
Julien, devant la feuille : plus AUCUN prix proposé ni pré-rempli dans les gestes d'offre. VRM et le panneau montrent UN bouton
« Proposer une offre » (5 langues ; « Contre-offre » sur une offre reçue) ; touché ⇒ un champ VIDE où il tape SON montant ; le
bouton dit ensuite « Proposer 82 € ». Retirés : le « Proposer N € » suggéré par le prix mini (`suggere`, plus rendu nulle part), et
la phrase « Au-dessus de ton plancher (…) » quand le montant va (rien n'est dit). Restent seulement les gardes : la feuille de
confirmation, et sous le plancher (prix mini, sinon achat + 10 %) l'avertissement avec SA case. Après la fusion de main, le
composant vit dans `src/agir/ContreOffre.jsx` (chargé à la demande). Preuves : `audit-offres-partout` A5/A5b (46 verts ; mutations
« champ pré-rempli » app et panneau, « conseil quand ça va », « champ ouvert d'office » ⇒ rouges), bancs `offres-partout` (72 verts)
et `offres-panneau` (64 verts ; un prix pré-rempli ⇒ rouge). Captures refaites : `livraison/offres-partout/`.

## 1er déc. · « C'est quoi la pause » — la pause des favoris dite en clair (ext. 5.475.0 — numérotée 5.473.0 jusqu'à la fusion de main 5.474.0 ; branche `claude/favoris-pause-claire`)

Julien, capture de 10:01 (fenêtre « Messages aux favoris » sur vinted.fr/inbox) : « Message pour l'article · adidas
handball spezial noir taille 42,5 · ● En pause (Vinted) jusqu'à 10:15 », « 3 envoyés · 0 pas envoyés · 3 en attente »,
trois « nike shox r4 » identiques en vert « Envoyé », un gros bouton blanc « Pause », « Tout arrêter », et en bas
« Vinted est en pause pendant l'envoi ». Ses mots : « c'est quoi la pause corrige stp et améliore encore le design ».
Puis (Notifications 10:05, Favoris 10:04) : « c'est pareil ici […] c'est quoi notif », et enfin « non enlève c'est de la
merde et fait la même couleur que l'app ».

### Ce que la pause EST (mesuré dans background.js)
- « En pause (Vinted) jusqu'à HH:MM » ne s'affiche QUE quand `vrmPauseVinted` (chrome.storage.local) est en cours ;
  `tickFavorisCarte` pose alors `attente: 'pause'`. Une seule fonction l'écrit : `poserPauseVinted`, appelée par
  (1) `requeteVinted` sur toute réponse **429 ou 403 de Vinted**, toute requête de l'extension, tout compte (lecture ou
  écriture : `api`, `page`, `cookie`, `public`, et depuis 5.473 `favori` pour un envoi de message) ; (2)
  `constaterFormulaire` (étapes par l'interface de la page) ; (3) le message `vintedFrein` d'une page (plus aucun script ne
  l'envoie). Paliers 15 → 30 → 60 → 120 → 240 min si Vinted recommence dans les 6 h ; la pause vaut pour TOUT Vinted
  (« c'est le lecteur qui est en cause »). Le même refus pose aussi la prudence de 24 h (20 actions/h).
- Ce qui ne l'écrit PAS : un captcha (état `verification`, « Reprendre » après la vérification), les plafonds (15/h des
  favoris, actions de l'heure, jour : une attente `quoi` = `sorte` / `heure` / `jour`, jamais dite « Vinted »), son bouton
  « Pause » (la file VRM, `vrmFile.pause`), les images du CDN (déjà rendues `status: 0`, leur propre frein).
- **Son cas de 10:00 → 10:15** : exactement le premier palier (15 min) ⇒ une vraie réponse 429/403 de Vinted vers 10:00. Les
  deux « Vinted a freiné » de 10:00 dans Notifications sont CE même refus : le carnet note `pause` et `prudence`, chacun
  journalisé (`CAPTE_REFUS`). Quelle requête ? Les captures ne le disent pas (les deux adidas « En attente » collent aussi
  bien à un envoi refusé `pause_vinted` remis en file par le serveur — `ATTENTES_FILE`, 3 fois au plus — qu'à une lecture).
  Depuis 5.473 la fenêtre le dit : « l'envoi d'un message » (`favori`) ou « une autre demande de VRM … pas un message ».
- Sa confusion venait de l'écran : le gros « Pause » (son bouton « Pause après celui-ci ») semblait l'avoir causée, et le
  pied « Vinted est en pause pendant l'envoi » voulait dire « la page Vinted est bloquée ».

### Les chemins de FAUSSE pause cherchés
- **Pause reposée pendant l'attente (corrigé)** : si la pause montait d'un palier (ou une autre requête refusée la reposait)
  pendant que la file attendait déjà, `attendre('pause')` ne réécrivait rien (même code) ⇒ l'ANCIENNE heure restait, puis
  « En pause (Vinted) » sans heure : une pause qui semblait ne jamais finir. Désormais l'état est réécrit dès que `jusqua`
  change (`st.pauseJ`). Prouvé sur le vrai fond : `scripts/audit-favoris-pause-claire.cjs` (8 vérifs, 3 rouges sur le code
  d'avant `--src`). La pause 429/403 elle-même est INCHANGÉE (P1 : 15 min au premier palier, rien ne part).
- **403 d'un profil PUBLIC d'un autre membre** : pose toujours la pause globale (la prudence et le carnet, non). Gardé tel
  quel : décision du 12 nov. « garder la pause sur TOUT 403 de Vinted » — à lui de dire s'il veut l'exception.
- Plafonds de l'heure / du jour mal étiquetés « Vinted » : non (code relu) ; maintenant dits « Plafond de l'heure atteint ».

### Ce qui a changé à l'écran
- Fenêtre (vrm-action.js) : un bloc de pause — UNE phrase (« Vinted demande de ralentir », « Plafond de l'heure atteint
  (15/h) », « En pause par toi »), « Rien n'est perdu · reprise seule à 10:15 · dans 13 min » (compte à rebours vivant,
  « reprise… » à l'heure), « Pourquoi ? » (code 429/403, la demande refusée, le palier, « ce n'est pas ton bouton Pause »).
  Pendant une pause qu'il n'a pas posée, AUCUN bouton « Pause » ; sa pause ⇒ « Reprendre » seul plein. « 3 sur 6 envoyés »
  une fois, jamais « 0 … » ; trois messages du même article = une rangée « ×3 · 3 personnes · avec offre » ; pastilles
  ✓ Envoyé (neutre) · En cours (encre) · En attente (contour) · En pause (pointillé) · Pas envoyé (gras). Pied : « La page
  Vinted est bloquée pendant l'envoi ».
- Panneau, fin d'un envoi : « ✓ Envoyé à 3 personnes » (vrai pluriel), la vraie cause (« Arrêté pendant la pause de
  Vinted » si « Tout arrêter » a été touché pendant une pause — `fin.pendantPause` —, sinon « Arrêté par « Tout
  arrêter » » ; plus jamais « comme tu l'as demandé »), « Relancer les 3 » (coche les favoris pas partis et ouvre le
  récapitulatif ; rien ne part avant SA confirmation). « Ventes ailleurs pas revérifiées récemment » + « Pourquoi ? ».
- Page **Notifications retirée** du panneau (menu, « Plus », onglet, filtres, page) ; un onglet rangé, un état gardé ou un
  lien `page=notifications` retombe sur Accueil. Le journal capté et les notifications du téléphone restent ; l'Accueil
  fusionne les deux freins de la même minute et les dit (« Vinted a demandé une pause · VRM a attendu, puis repris seul »).
- **Couleurs de l'app** : `vrm-ui.js` porte APP_CLAIR / APP_SOMBRE, copie de `src/natif/jetons.css` (sombre #22262B,
  cartes #2E3339, encre #F1F4F2 ; clair blanc / #F3F3F3 / noir), posée EN DERNIER dans chaque racine (`couleursApp`, appelée
  par `monter`). Exceptions voulues : aucun vert ni orange (l'accent sombre de l'app est vert #5BD68F : NON repris, sur la
  consigne « pas de vert ») ; rouge = doublon de N°. `scripts/audit-couleurs-app.cjs` compare les jetons à jetons.css
  (10 rouges sur l'arbre d'avant). Sombre par défaut ; « Clair » quand l'app est en Clair (`data-theme` recopié), sinon le
  système.
- Preuves : `audit-favoris-pause-claire`, `audit-couleurs-app`, banc `favoris-pause-claire` (124 vérifs, 1280 et 390,
  sombre et clair : W1–W4, P1, cibles 44 px, contraste), `audit-couleur-panneau` (C3 mis à jour : l'accent = l'encre),
  bancs `grand-panneau`, `grand-panneau-sites`, `panneau-telephone`, `panneau-tout-toucher` : ils exigent maintenant que la
  page Notifications soit ABSENTE.
- Reprise de la PR #1561 (rouge du train, banc `panneau-favoris-tableau` scénario Z, 8 rouges) : le lot n'avait rien
  retiré qu'il voulait — la phrase finit toujours par « Reprendre », les nombres (« 3 pas envoyés · 2 en attente ») sont
  maintenant sur SA ligne (le banc lisait toute la ligne) et le bilan est sous « Pourquoi ? » (le banc lisait un détail
  fermé). Le banc lit la phrase sans les nombres et ouvre « Pourquoi ? ». Vrai défaut trouvé au passage : une fin
  « interrompu » dont la file reste en pause montrait « Relancer les N » (plein) À CÔTÉ du « Reprendre » de la file ⇒ deux
  façons de reprendre. Corrigé (`vrm-badge.js`, `tenus`) : les favoris encore tenus par la file se reprennent par
  « Reprendre » seul, « Relancer » ne propose que ceux qu'elle ne tient plus. Banc : `UNE seule façon de reprendre`
  (mutations : sans `tenus`, sans bilan, sans nombres ⇒ rouge).
- Geste de Julien : installer 5.475.0.

## 1er déc. · Favoris PAR LA PAGE — aucune requête directe à Vinted (ext. 5.476.0, `favorispage` ; branche `claude/favoris-par-page`, sur #1561)

### La demande
Julien, après qu'on lui a dit que la file des favoris envoyait encore des `fetch` depuis la page vinted.fr (« comme Vintex »,
5.455) et que chaque 403 met tout en pause : VRM ne fait plus AUCUNE requête directe à Vinted. Messages aux favoris par la
PAGE (clics, frappe) ; lectures par la page (ce qu'elle montre, ce qu'elle a reçu, capture passive) ; ce qui n'est pas à
l'écran : la page ouverte dans l'onglet de travail, comme une personne.

### Ce qui est fait
- Retiré : le chemin des requêtes de la 5.455 (`vintedPageFavori`, `ECRITURES_FAVORI`, `cheminFavoris`, `vrmFavorisChemin`),
  la lecture de la cloche par `fetch` (`listeClocheJusqua`, `adresseClocheVinted`), les relectures par `vintedPage` du fil
  (`GET /api/v2/conversations/{n°}`, `…/messaging/main/conversations/{uuid}`, `…/escrow-orders/{n°}`), de la transaction et
  de l'article (`GET /api/v2/items/{id}`, page publique), `telephoneAVerifierVinted`. Le chemin par l'interface (5.414,
  `sequenceFavoriBleam`) est le seul.
- inject.js garde DANS LA PAGE ce qu'elle a reçu (`__vrmLuPage` : conversation ancienne/nouvelle, transaction, commande,
  pages des notifications, refus 429/403), borné, sans rien envoyer. vrm-formulaire.js (7.6) : `lireConversation`,
  `lireArticle` (prix montré), `favoriListe` rend `notifsLues` ; `message` n'est plus « vu » par la réponse de Vinted.
- background.js : `lireConversationPage` / `lireArticlePage` (`interfaceVinted`, lectures dans la file, page rouverte une
  fois si rien n'a été reçu) ; `clocheDesPagesLues` (« trop ancien » seulement sur toutes les pages de 1 à la dernière
  reçues par la page) ; la nouvelle messagerie jugée par `messagesEcritsMessagerie` (système seul ⇒ on continue) ;
  transaction de la conversation prise seulement PROUVÉE (cet article, cette personne) ; conversation rouverte sur un autre
  article ⇒ message seul, jamais d'offre sur l'autre ; offre TOUJOURS avant le message, texte jugé avant l'offre ; registre
  « jamais deux fois » lu avant, écrit au geste (offre, message AVANT « Envoyer », effacé si rien n'est parti) ; bail
  revérifié AU MOMENT où le geste part (dans la file) ; un refus reçu par la page pendant un favori ⇒ pause `favoripage`.
- « À vérifier » relu par la page : `verifierFavorisAVerifier` (réveil de 30 s) — conversation de CE favori rouverte et
  lue ; texte montré ⇒ `trancher` parti (preuve `page`, raison `vu_page`), conversation entière sans message de lui ⇒ pas
  parti (`pas_vu_page`, registre effacé), sinon rien. Serveur : `trancherIncertain(..., preuve)`.
- Fenêtre : « Pourquoi ? » dit « VRM envoie par la page de Vinted (clics et frappe), jamais par ses propres requêtes » ;
  un refus reçu par la page pendant un favori se dit comme tel (`fp_pq_page`).
- Capacités : `favorispage` 5.476.0 (`lireConversationPage`) ; `favorisrequetes` et `favorislisteentiere` retirées (fonctions
  disparues, l'app ne les citait pas).

### Preuves
- `audit-favoris-par-page.cjs` : 33 verts ; A (vrai fond) zéro requête de VRM (ancienne et nouvelle messagerie, agent
  compris), envoyé seulement vu, captcha ⇒ arrêt, plafonds, identité, une chose à la fois, « à vérifier » relu par la page,
  plus de chemin des requêtes ; B (vrais inject.js et vrm-formulaire.js dans Chromium) lecture de ce que la page a reçu sans
  requête de plus, `vu:false` quand la réponse porte le texte mais l'écran ne le montre pas, prix montré, liste reçue.
  21 rouges sur la 5.475 (`--racine`), 11 mutations rouges (`--prouve`).
- Audits des favoris mis à la page (fausse page : `parPage`, nouvelle messagerie, `lireConversation`/`lireArticle`,
  `pageMaxEnVol`) ; `audit-favoris-requetes-vintex.cjs` retiré (il jugeait le chemin retiré ; ses règles vivent dans
  `audit-favoris-revue`, `-reprise`, `-identite`, `-par-page`). `scripts/tests/favoris-extension.cjs` porté sur la page.
- Bancs : `favoris-envoi-direct` (le vrai panneau ; aucune requête de VRM entre « Lancer » et la fin), `favoris-pause-claire`
  (W5, rouge 16 fois sur la 5.475).

### Ce qui reste (phase 2)
L'inventaire des autres requêtes directes (moisson, transactions, formulaire de republication, profils, relevés,
bordereaux, adresses, import, « compléter la liste des favoris », photos du CDN) et leur remplacement par la page, avec le
coût : `docs/passation/2026-12-01-lecture-par-page.md`. Rien n'y est changé.

### Geste de Julien
Installer 5.476.0 ; un petit envoi (2–3 favoris) en regardant l'onglet de travail.

## 2 déc. — L'envoi par la page ne partait plus : la piste de la conversation (5.501.0)

Mesuré : depuis la 5.476, 0 favori parti par la page ; le 2 déc., 4/4 « conversation pas ouverte » (5.487/5.489). La page montrait
la conversation vendeur (`seller_options`, `check_availability`, rappel de sécurité `{uuid}`) sans `POST …/inquiries` ni
`/inbox/{uuid}` dans l'adresse. Correction : uuid vu par la page ⇒ piste `trouverConv` (identité lue dans la réponse de Vinted à la
page), cause nommée par la sorte de page, plus de nouvel essai du toucher. Détail : `docs/passation/2026-12-02-favoris-envoi.md`.

## 1er déc. · Ext. 5.484.0 — un 429/403 reçu par la PAGE pose la pause (branche `claude/favoris-pause-429`)

### La panne (banc `sim-extension` F5, PR #1607)
Depuis la 5.476 (`favorispage`), les favoris lisent par la page. inject.js note chaque refus que la page reçoit
(`__vrmLuPage.refus` : sorte, statut, heure) mais seule `lireConversation` le lisait. Un 429 sur la liste de la cloche :
`favoriOuvrir` cherchait la ligne jusqu'au bout, finissait `selecteur` (« bouton introuvable » / « notifications
introuvables »), aucune pause posée. Rien n'était envoyé à tort, mais la règle §3 (pause sur TOUT 403/429) cassait.

### La correction
- `vrm-formulaire.js` (étapes 7.7) : `refusPageVu()` — un 429/403 que la page a reçu (cloche, page des notifications,
  conversation, transaction, commande) ou le DOCUMENT de la page rendu en 429/403 (`PerformanceNavigationTiming.responseStatus`,
  l'annonce ouverte pour lire le prix), les 60 dernières secondes. Toute étape (sauf `reponse` et `etat`) s'arrête AVANT de
  commencer (`code: 'refus'`, `status`, `sorte`, `refusChemin`) ; `favoriOuvrir`/`favoriListe` le regardent à chaque tour de
  leur recherche et avant le clic de la ligne ; `lireConversation` et `lireArticle` aussi. Un refus arrivé APRÈS le geste
  d'une étape est rendu avec elle (`refusPage`).
- `background.js` : `etapeFormulaireBrute` pose la MÊME pause (`constaterFormulaire` ⇒ `poserPauseVinted`, prudence, la
  demande refusée nommée) pour `refus` et pour `refusPage` ; `resultatInterface` : `refus` 429/403 avant le geste ⇒
  `pause` + `rienParti` ⇒ l'envoi dit `pause_vinted` (« Vinted demande une pause »), aucun autre chemin essayé. Le serveur
  remet ce favori en attente (`ATTENTES_FILE`, 5.459.1), il repart seul après la pause.
- F1T/F1X : inject.js range la liste reçue par la page sous `{per_page}x{page}` (la cloche demande 5 par page, la page
  complète 15 : leurs « page 1 » s'écrasaient), `notifsLuesPage` rend `taille`, `clocheDesPagesLues` juge chaque taille à
  part : ligne trouvée dans n'importe laquelle, « trop ancien » seulement quand UNE série est lue de 1 à sa dernière page.
  Aucune mesure de Vinted nécessaire (la taille vient de la demande de la page elle-même).

### Preuves
- `scripts/audit-favoris-refus-page.cjs` : vrai background.js (A1 cloche 429/403 ⇒ `pause_vinted`, pause posée et nommée,
  rien d'écrit, aucun autre chemin ; A2 refus après le geste ⇒ pause, ni offre ni message ; A3 annonce ; A4 règle de résultat ;
  A5 séries par taille) + vrais scripts de page dans Chromium (B1 429 pendant la recherche, arrêt en ~1,7 s au lieu de ~13 s ;
  B2 refus déjà reçu ⇒ rien ne commence ; B3 document 429 ; B4 deux tailles gardées). Rouge sur `main` (18 rouges),
  `--prouve` : 7 mutations, toutes rouges.
- `scripts/bancs/sim-extension.cjs` F5 (vraie extension) : vert ; rouge avec l'extension de `main` (4 rouges : pas de pause,
  « element_introuvable »). Contrôle de ligne mis à la règle du serveur : « pas · pause » ou « en attente », jamais une autre raison.

### Limites
- Le document d'une page autre que l'annonce (conversation, notifications) rendu en 429 est vu aussi (même règle), mais la
  forme réelle d'un 429 de Vinted sur un document n'est pas mesurée (Datadome rend souvent 403 + captcha, déjà arrêté).
- La fenêtre de 60 s : un refus plus ancien sur la même page n'arrête plus rien (la pause posée, elle, dure son palier).
- **F1T, F1T2, F1X restent rouges** (sim-extension, comme sur `main`) : le rangement par taille est juste mais ne suffit pas.
  Dans le banc, la page complète tourne dans l'onglet de travail en ARRIÈRE-PLAN : la suite (page 2 et après) ne se charge pas
  au défilement, la série de 15 n'est jamais lue jusqu'au bout ⇒ `notification_pas_trouvee/liste-pas-lue` (prudent : rien ne
  part) ; F1T a aussi `offre_prix_inconnu` sur le 1er favori. À trancher avec une mesure de la vraie page (la suite se
  charge-t-elle sans rendu ?) : pas fait ici.

### Geste de Julien
Installer 5.484.0.
## 4 déc. 2026 — « des fois ça marche, des fois ça marche pas » (ext. 5.534.0 — numéro 5.523 réservé, monté au-dessus de la 5.530 fusionnée ; branche `claude/correctifs-favoris`)

**Constat** (capture de Julien, 5.520/5.521) : l'onglet de travail sur `vinted.fr/inbox/{uuid}`, « 0 sur 2 envoyés · 1 pas
envoyé », la ligne « Page Vinted pas reconnue — rien n'est parti » ; les deux favoris portaient le MÊME article.

**Cause** (`vrm-formulaire.js`, `favoriOuvrir`) : la 5.501 (2 déc.) a remplacé
`if (!conv) return … manque('conversation-pas-ouverte')` par un `return manque(…)` SANS la garde `if (!conv)`. Depuis, une
conversation MONTRÉE par la page (son uuid dans l'adresse, l'ancien n° relu) était rendue « conversation pas ouverte »
(`element_introuvable`). Le fond ne s'en sortait que par la « piste » (UN seul uuid vu par la page) : vrai au 1er favori
d'un document, faux au 2ᵉ (deux uuid vus) ⇒ « Page Vinted pas reconnue ». D'où l'aléatoire.

**Correctif** : la garde rétablie (la conversation montrée est rendue ; la page de la demande reste reconnue comme avant).
Chemin inchangé et unique : cloche → toucher la notification → conversation (offre, puis message) ou page de la demande
(message tapé, Envoyer, puis l'offre dans la conversation créée). Gardes inchangées.

Aussi : les compteurs `favori_*` / `interface_*` des gestes favoris remontent dans `ext_appareil_{id}.diag` (noms de code,
aucun n° de 4 chiffres ou plus) ; `element_introuvable` dit le geste (« Rien n'est parti — relance « Envoyer » »).

**Preuves** : `audit-favoris-demande` B5 (vraie page dans Chromium : rouge sur origin/main — `uuidsVus: 2` au 2ᵉ favori —
et par la mutation `conv-montree-pas-ouverte`) ; `scripts/bancs/sim-extension.cjs --seul F1` (vraie extension chargée :
0/3 → 3/3 envoyés) et `--seul F20` (20 favoris, 10 articles × 2 personnes, conversation créée / déjà là / page de la
demande, deux lancers de 10 sous le plafond de 15/h).

**Décision du 4 déc. (coordination, ext. 5.534.0)** : sur la page de la DEMANDE (`want_it/new`), le message part forcément
AVANT l'offre (pas de conversation ni de transaction avant le premier message). Avec une offre réglée, seule une version qui
n'annonce PAS l'offre (`annonceOffreFavori`) peut partir ; aucune ⇒ rien ne part, raison `offre_annonce_demande`
(« ajoute dans Favoris → Réglages une version qui ne parle pas de l'offre »). Dans une CONVERSATION, l'ordre reste offre
puis message, et toutes ses versions peuvent partir. ⚠️ Les textes par défaut (`src/favorisDefauts.js`) annoncent l'offre :
sur la page de la demande, ils ne partiraient plus — d'où le repli ci-dessous. audit-favoris-demande A6.

**Puis (coordination, 4 déc. : « Julien ne doit rien avoir à régler »)** : aucune version sans offre (ses textes, ou ses
textes par défaut rangés) ⇒ une version par défaut SANS offre (`defautsFavorisSansOffre`, src/favorisDefauts.js, tirée de la
graine de son compte VRM, 5 langues, relue par `ANNONCE_OFFRE` = `annonceOffreFavori`) part, puis l'offre ; dit une fois au
journal. `offre_annonce_demande` ne reste que si même ce repli est impossible. audit-favoris-demande A9, A10.

## 5 déc. · Un favori « à vérifier » se résout seul (ext. 5.552.0, `averifierseul` ; branche `claude/a-verifier-seul`)
**La demande** : aucune rangée de favori ne doit rester « À vérifier » pour que Julien la vérifie à la main. Règles
inchangées : envoi par les requêtes de la page vinted.fr (liste blanche), rythme 20–60 s au hasard, plafonds ; tout 403/429
pose la pause, captcha ⇒ arrêt ; « Envoyé » seulement relu.
**Ce qui existait** (mesuré avant de coder) : la 5.550 (#1777) rend la relecture d'après l'envoi TOLÉRANTE (id rendu par
`replies`, texte normalisé, jamais un autre auteur, 3 essais) — mais un envoi pas relu reste « à vérifier » pour toujours.
`verifierFavorisAVerifier` (5.476/5.523) relisait déjà seul un « à vérifier »… seulement pour le chemin des CLICS
(`faits[nid].envoi` avec un ancien n° de conversation) : le chemin des REQUÊTES (5.549, par défaut) ne gardait rien, la
relecture ne le voyait jamais ; et elle réessayait toutes les 10 min sans fin, sans jamais dire pourquoi. La #1778 (5.551)
ne touche que l'affichage.
**Ce qui est fait** (`vinted-sync-extension/background.js`) :
- le chemin des requêtes garde, AVANT toute écriture (offre puis message), la conversation de CE favori :
  `faits[nid].envoi = { conv: uuid, req: 1, t, at, item, qui }`, plus l'id rendu par `replies` (`idm`) s'il n'est pas relu ;
- `verifierFavorisAVerifier` (alarme `vrm-relais`, 30 s) prend aussi ces envois ; jamais pendant une pause de Vinted, une
  vérification, « Tout arrêter », un envoi en cours, un autre compte ; dans le budget de LECTURE (`gardeLecture`, classe
  `enligne`) ; la conversation relue par la MÊME lecture que la relecture d'après l'envoi (`vintedPage` GET de
  `messaging/main/conversations/{uuid}`, sans paramètre : une requête à la fois, refusée pendant une pause, pause posée sur
  tout 403/429) ; aucune écriture. Cette lecture vit dans le chemin des REQUÊTES (`relireFavoriParRequetes`), jamais dans
  `verifierFavorisAVerifier` : le chemin de la PAGE reste sans aucune requête de VRM (`audit-favoris-discretion` D5b, rouge
  dans la 1re version de la PR parce que le GET était écrit dans `verifierFavorisAVerifier`, vert depuis) ;
- l'issue (`issueRelectureFavori`) : SON texte ou l'id rendu retrouvé (`messageFavoriDans`, la règle de la 5.550) ⇒
  `trancher` parti (« Envoyé ») ; la conversation lue EN ENTIER (une page, chaque message écrit porte un auteur lu), aucun
  message de lui ⇒ `trancher` pas parti (« Pas envoyé · relu sur Vinted : rien n'est parti ») et le registre « jamais deux
  fois » (`m`) effacé ; sinon (pas servie, autres pages, message sans auteur, un AUTRE message de lui, 403/429) rien n'est
  conclu ;
- relectures BORNÉES pour les deux chemins (page et requêtes) : `memo[nid] = {at, n}`, au plus 5 (`AVERIFIER_MAX`), espacées
  de 10, 20, 40, 60 min ; une lecture refusée par la pause ou sans onglet ne compte pas ; chaque relecture sans conclusion pose
  `faits[nid].verif` (« Relu sur Vinted n fois, pas encore sûr · nouvelle relecture vers hh:mm » sur la rangée du panneau) ; la
  5ᵉ pose `verifFin.pourquoi` et la rangée dit en clair : « Pas confirmé après 5 relectures : la conversation est trop longue
  pour être lue en entier. Regarde la conversation sur Vinted. » (5 langues, `vrm-ui.js`).
**Preuves** : `scripts/audit-favoris-a-verifier-seul.cjs` (vrai background.js, faux Vinted) — S1 pause ⇒ rien, pause finie
⇒ relu ; S2 trouvé ⇒ Envoyé (texte, id) ; S3 lue en entier sans lui ⇒ Pas parti + registre effacé ; S4 pas sûr ⇒ rien de
conclu ; S5 5 relectures au plus puis la raison, budget épuisé ⇒ rien ; S6 403 ⇒ pause, plus rien ; S7 de bout en bout ;
S8 aucune écriture. 18 verts ; rouge sur origin/main (`AUDIT_BG`, 14 rouges) ; `--prouve` : 9 mutations toutes rouges.
Rendu : `scripts/bancs/panneau-favoris-tableau.cjs` section AV (captures `*-AV-1-a-verifier`, `*-AV-2-resolu`).
**Limites** : l'écran Favoris de l'APP lit l'état du serveur (« à vérifier » puis envoyé / pas parti après le `trancher`) ;
la raison détaillée après 5 relectures n'est dite que sur la rangée du PANNEAU de l'extension. Les « à vérifier » d'avant la
5.552 par les requêtes n'ont pas de conversation gardée : ils restent à trancher à la main (« C'est parti » / « Pas parti »).
**Geste de Julien** : installer l'extension 5.552.0.
## 6 déc. · « Vinted a refusé une demande » après 1 favori sur 6 — le sas des favoris (ext. 5.557.0, `favorissas` ; branche `claude/favoris-sans-refus`)
**La demande** (Julien, 11:31, extension 5.553 sur vinted.fr/inbox) : « Messages aux favoris » : 1 sur 6 envoyés, puis « Vinted
a refusé une demande · Rien n'est perdu · reprise seule à 11:44 · dans 13 min », tous les autres « En pause ». Récurrent.
« On doit faire en sorte que ça n'arrive plus. »
**Ce qu'on sait du refus** : la pause de 11:29 → 11:44 est le 1er palier (15 min) ⇒ une vraie réponse 403 ou 429 de Vinted
vers 11:29. La forme de la demande refusée est gardée avec la pause depuis la 5.475 (`vrmPauseVinted.req`, « Pourquoi ? » de
la fenêtre, journal, compteur `vinted_frein_<statut>_<famille>_<forme>` dans `ext_appareil_{id}.diag`) — SAUF pour les
requêtes qui ne passaient pas leur forme à la file : la page HTML d'une annonce (`vintedGetHtml`), les profils publics
(`lecteurPublic`), les lectures par cookie (`vintedGetCookie`), la moisson de visite, les gestes de l'interface. ⚠️ La base de
production n'a PAS pu être lue depuis cette session (accès refusé au projet) : **la requête exacte de 11:29 n'est pas
prouvée**. Ce qui est prouvé, en exécutant le vrai background.js (5.553) sur une série de 6 favoris :
- par favori, 6 requêtes au moins (demande, conversation, transaction, offre, message, relecture de la conversation) contre
  4 chez Vintex ; jusqu'à 3 relectures de plus avant et 3 après ;
- quand la transaction ne dit pas le prix : `GET /api/v2/items/{id}` puis **la page HTML de l'annonce tirée par le WORKER**
  (`vintedGetHtml`, `credentials: 'omit'`, hors de la page, sans ses cookies) — la sorte de demande mesurée derrière les
  23 « trop de demandes » sur 23 du 22 oct. (`historique-interface-stock.md`), et qui posait la pause SANS la nommer ;
- AUCUN sas : entre deux favoris (20–60 s) et au milieu d'un, toute autre requête de l'extension partait dans la même file —
  photos d'annonce de fond (la même page HTML par le worker), moisson de visite, relevés, profils publics, « à vérifier »
  relus — et tout 403/429 de l'une d'elles met la série entière en pause.
**Ce qui est fait** (`vinted-sync-extension/background.js`) :
- **le sas** (`sasFavorisActif`, dans `requeteVinted`) : tant qu'un favori est en cours (bail tenu par ce worker, ou
  `st.enCours`) ou que la série de ce Chrome est active sans attente avec le favori suivant dû sous 90 s, seules les requêtes
  DU favori partent (famille `favori`, ou marquées `fav` : `vintedPage(..., { favori: true })`, gestes d'interface d'un
  favori). Toute autre est rendue `{ pause: true, sas: true, rienParti: true }` sans rien envoyer (les appelants la traitent
  comme une pause : mémo rendu, réessai au passage suivant). Une série en attente (pause de Vinted, plafond de l'heure, autre
  compte, onglet) ou figée depuis 15 min (`majAt`, posé par `poserEtatFavorisCarte`) ne tient rien : tout repart ;
- le prix d'une offre (`prixFavoriVivant`) : SON dressing frais d'abord (aucune requête), puis l'article lu par la page, puis
  la page de l'annonce MONTRÉE dans l'onglet de travail ; **plus jamais `vintedGetHtml`** pendant un envoi ;
- « envoyé » : la RÉPONSE de Vinted à `replies` qui porte SON texte (jamais celui d'un autre auteur, `messageFavoriDans`) est
  la preuve ⇒ aucune relecture entre ce favori et le suivant ; sinon la relecture d'avant (3 essais) ; « à vérifier » relu
  seulement APRÈS la série (`verifierFavorisAVerifier` ne tourne pas dans le sas) ;
- **la demande refusée se nomme toujours** : `formeRequete` passée à la file par `vintedGetHtml`, `lecteurPublic`,
  `vintedGetCookie`, la moisson (`moisson-de-visite`) et l'interface (`PAGE www interface/<geste>`) ⇒ « Pourquoi ? », journal
  et `vinted_frein_*` disent laquelle.
- INCHANGÉ : la pause sur tout 403/429 (15 → 30 → 60… min), la prudence 24 h, aucun réessai d'une demande refusée, plafonds
  (15 favoris/h, 50 actions/h), une requête à la fois, compte de l'onglet, temps au hasard (offre → message 8–20 s, rythme
  20–60 s), liste blanche des 3 écritures, jeton de la page.
**Requêtes par favori** (série de 6, faux Vinted, vrai fond) : avant 6 (réponse qui porte le message) à 8+ (prix hors
transaction : + article + page HTML par le worker) ; après **5** (demande, conversation, transaction, offre, message) quand la
réponse porte le message, 6 sinon ; aucune autre requête de l'extension pendant la série.
**Preuves** : `scripts/audit-favoris-sas.cjs` (11 verts) — S1 5 requêtes exactement par favori ×6, S2 une relecture au plus,
S3 dressing frais ⇒ rien de plus, S4 jamais la page HTML par le worker, S5 tout depuis la page une à la fois, S6 25 autres
demandes pendant la série ⇒ aucune n'atteint Vinted ; S6b hors du sas tout repart, S7 403 ⇒ pause 15 min inchangée, S8/S8b la
pause nomme la demande, S9 temps au hasard. Rouge sur origin/main (`AUDIT_BG`, 6 rouges : S1, S3, S4, S5, S6, S8b) ;
`--prouve` : 7 mutations toutes rouges. `audit-favoris-requetes-vintex` (V39c réécrit : la page HTML n'est plus tirée),
`-a-verifier-seul`, `-discretion` verts.
**Limites** : si le refus de 11:29 venait d'une écriture des favoris elle-même (demande, offre, message), le sas ne l'empêche
pas — la prochaine pause le dira sous « Pourquoi ? » (« POST api /messaging/main/inquiries »…). Pendant les quelques minutes
d'une série, les lectures de fond (codes de retrait compris) et SES gestes chez Vinted attendent la fin (« Envoi aux favoris en
cours… réessaie dans quelques minutes »).
**Geste de Julien** : installer 5.557.0 ; au prochain « Vinted a refusé une demande », ouvrir « Pourquoi ? » et transmettre la
demande nommée.
## 5 déc. 2026 — « Déjà contacté » et la rangée envoyée (ext. 5.558.0 ; branche `claude/favoris-deja-contacte`)
### La demande (Julien, 5 déc., ses mots)
1. Fenêtre « Envoi terminé · 7 sur 8 envoyés · 1 sauté » : le favori sauté parce que l'acheteur était déjà contacté porte
   « ! Sauté ». ⇒ « Déjà contacté », pastille neutre et calme (pas une alerte), compté « déjà contacté », pas « sauté ».
2. Liste Favoris du panneau : un favori dont la conversation est déjà commencée ne doit PAS proposer « Envoyer » ;
   « Déjà contacté » / « Conversation déjà commencée », et pas compté parmi ceux à envoyer. Par le registre « jamais deux
   fois » ou l'identité de la conversation, jamais le titre.
3. « Message envoyé · Offre faite 26,60 € · 09:56 · Message envoyé · 09:57 · version 2 » : « essayer de faire quelque chose
   un peu mieux en termes de design, parce que là c'est assez simple et sobre, je pense que tu peux faire mieux ».
### Pourquoi « Envoyer » était proposé (mesuré dans le code)
Le serveur (`api/_lib/favoris-carte.js`) ne connaît un « déjà contacté » que par SA file (`connus`, article:acheteur) : une
conversation commencée hors VRM, ou une nouvelle notification du MÊME acheteur pour le MÊME article, revient `a_envoyer`,
`cochable`. Seul le registre de CE navigateur (`vrmFavorisFaits`, article:acheteur) le savait — et seulement au moment de
l'envoi (⇒ `ignore` · `conversation_deja_contactee` ⇒ « ! Sauté »). Le panneau ne pouvait pas le lire : les rangées de
l'aperçu ne portaient pas l'acheteur. Et une rangée que le serveur disait déjà contactée (`pas_envoye` · `conversation`)
s'affichait « Message envoyé · déjà contacté avant » (R6_DEJA → `envoye`), alors que VRM n'avait rien écrit.
- **Serveur** : chaque favori de l'aperçu porte `acheteurId` (le n° de la notification, `identiteNotification`).
- **Fond** (`background.js`) : `marquerDejaContactes(a, registre)` — registre `m` (message parti) ou `c` (conversation trouvée
  déjà commencée) pour CET article + CET acheteur ⇒ `deja`, `cochable: false`, AVANT `cochablesApercu` (ce que `lancer`
  accepte). Registre illisible ⇒ rien ne change (l'envoi relit et refuse). Offre seule (`o`) ⇒ la reprise reste possible.
  Un saut `conversation_deja_contactee` / `conversation_existante` note le registre `c` (article + acheteur) et `faits.deja`
  sur CE favori.
- **Fenêtre** (`vrm-action.js`) : ces sauts ⇒ état `deja` : pastille « Déjà contacté » à contour seul (une bulle, jamais « ! »
  ni fond d'alerte), chiffres « 7 sur 8 envoyés · 1 déjà contacté » (`data-fav-deja`), jamais « sauté ».
- **Panneau** (`vrm-badge.js`) : `cochable6` (= cochable et pas `dejaMarque6`) remplace partout `cochable === true` (case,
  « Envoyer », « Tout cocher », « Pas encore contactés », récapitulatif) ; R6_DEJA ⇒ `deja` « Déjà contacté · Conversation
  déjà commencée » (groupe « Envoyés », aucune offre « prévue » à côté du prix) ; la carte « en cours » retire les déjà
  contactés de « sautés » (raison lue dans `jobs`).
- **La rangée envoyée** : le prix porte l'offre faite (« 49 € barré → 26,60 € », la réduction réelle « −46 % » en petite plaque,
  l'heure de l'offre au survol) ; l'état : pastille à icône « ✓ Message envoyé », puis UNE ligne « 09:57 · version 2 » (l'heure
  à l'encre). Gris de l'app, aucun vert ni orange ; au téléphone, prix et réduction sur une ligne, l'heure à côté de la pastille.
- `scripts/bancs/favoris-deja-contacte.cjs` (vrais vrm-badge/vrm-ui/vrm-action ; 1512 et 390, clair et sombre) : 48 verts ;
  sur la 5.551 (`BANC_EXT`) 36 rouges ; `--prouve` : 5 mutations ⇒ rouge.
- `scripts/audit-favoris-deja-contacte.cjs` (vraie règle serveur + vrai `marquerDejaContactes`) : 7 verts ; 5.551 : 4 rouges ;
  `--prouve` : 5 mutations ⇒ rouge.
- `audit-favoris-envoi-direct` E1 suit la nouvelle forme (« 55 € → 49,50 € −10 % », « hh:mm · version N ») ;
  `panneau-favoris-tableau` aussi.
- Captures avant / après : `livraison/favoris-design/{avant,apres}/` (hors dépôt).
Installer l'extension 5.558.0 (remplacer le dossier, ⟳ dans chaque Chrome).
### Suite du 5–6 déc. — « le texte c'est trop long », puis « non mais même pas de texte explicatif »
Julien a vu les captures (rangées, fenêtre, pause de Vinted avec son « Pourquoi ? »). Règle posée : AUCUNE phrase explicative
dans les rangées des favoris, la fenêtre d'envoi et la vue de pause — des pastilles, des nombres, des heures, des icônes.
- **Pause** (`favPauseHtml`) : « ⏸ Pause Vinted » + la plaque du code (« 429 ») + « Reprise 11:36 · dans 13 min » ; plafonds :
  « Plafond 15/h », « Plafond de l'heure », « Plafond du jour » ; la sienne : « Ta pause ». La cause, la requête refusée et le
  palier vont dans l'infobulle (`title`, `aria-label`, `data-fav-pause-info`, `data-fav-pause-req`) ; « Pourquoi ? », « Ce n'est
  pas ton bouton Pause », « VRM envoie par la page… », « Rien n'est perdu » ne sont plus visibles. L'étape dit « En pause ».
- **Fenêtre** : plus de pied « La page Vinted est bloquée pendant l'envoi… », plus de « Message pour l'article » ; la raison
  d'une fin interrompue passe en infobulle (et pour le lecteur d'écran, `vu-lu-seul`) ; raisons et attentes raccourcies à 2–5 mots
  (« Autre personne », « Conversation non relue », « Autre compte sur Vinted », « Garde de sécurité »…), 5 langues.
- **Panneau** : « ✓ Envoyé · 09:57 » + la plaque « version 2 » ; « Déjà contacté » seul (« Conversation déjà commencée » en
  infobulle) ; raisons longues raccourcies (« vendu, réservé ou contacté », « acheteur inconnu »…).
- **Bancs** : `favoris-deja-contacte` W3 (fenêtre), W4 (pause : code, heure, compte à rebours visibles ; cause, requête et palier
  en infobulle ; ni « Pourquoi ? » ni pied) et P7 (rangées) : aucun texte visible de plus de 4 mots hors le titre d'un article ;
  mutations `pied-phrase`, `pause-pourquoi`, `pause-sans-donnee`, `deja-phrase` ⇒ rouge. `favoris-pause-claire` W2/W5 suivent la
  nouvelle règle (données visibles, explications en infobulle). `textes-visibles` (écrans de l'app) n'est pas concerné.
## 5 déc. 2026 — L'onglet de travail tenu, refait sur main (extension 5.559.0, `travailtenu`, PR remplaçant #1596)
**Ce que Julien avait vu** (1er déc., 14:41, vendeurx_f, ext. 5.476) : « Envoi arrêté : l'onglet de travail de VRM a été fermé »,
« 0 sur 1 envoyés · 1 annulé » — il n'avait rien fermé. Le correctif (#1596, 5.479.0, récit `2026-12-01-onglet-travail-tenu.md`
sur sa branche) n'a jamais été fusionné ; le tri du 5 déc. (`2026-12-05-tri-pr.md`, #1596 / #1675) l'a trouvé encore utile.
**Toujours sur main 5.551 (et 5.552)** : `tabs.onRemoved` posait `fermeAt` sur TOUTE disparition du n° de l'onglet de travail, et la file
de la carte lit `fermeAt > debut` comme « il l'a fermé » ⇒ arrêt (`travail_ferme`). `tabs.onReplaced` n'était pas écouté
(renuméroté ⇒ mémo périmé, un DEUXIÈME onglet de travail épinglé), un onglet déchargé n'était ni tenu ni rechargé (un 2ᵉ
onglet, ou un geste « élément introuvable »), une page partie hors de Vinted finissait « identité non confirmée ».
Depuis la 5.549 (« comme Vintex ») les favoris partent par les requêtes de la page, mais « Lancer » ouvre toujours l'onglet de
travail et la file s'arrête toujours sur son `fermeAt` : le défaut touche les deux chemins.
**Le correctif** (celui de #1596, posé tel quel : le bloc `ongletTravailVinted` de main était identique à sa base) :
`majOngletTravail` (une écriture du mémo à la fois), `occuperOngletTravail` autour de chaque geste de `interfaceVinted`,
`tenirOngletTravail` (`autoDiscardable: false`, rendu à la fin de la série par `poserEtatFavorisCarte`), déchargé ⇒ rechargé,
en chargement ⇒ attendu, parti ⇒ ramené sur `/inbox`, page morte ⇒ `remplacerOngletTravail` (le nouveau d'abord, jamais
compté comme fermé), `onReplaced` suivi, disparu pendant un geste (`perduAt`) ⇒ rouvert UNE fois, le geste refait seulement si
rien n'est parti (ou une lecture), une 2ᵉ perte ⇒ arrêt ; fermé par lui ⇒ arrêt calme, « Tu as fermé l'onglet de travail :
rien de plus n'est parti. » et un seul « Reprendre ».
**#1622 (pause sur 429/403 vu par la page) : pas repris.** Il ne touche que `vrm-formulaire.js` (le chemin par les clics, en
réserve depuis la 5.549) ; le chemin par défaut passe par `vintedPageFavori` ⇒ `secuObserver`, qui pose déjà la pause sur
429/403 (`audit-favoris-requetes-vintex` V6, V23).
**Preuves** : `audit-onglet-travail-tenu.cjs` (vrai background.js, `_fond-vm` avec `ongletsVrais` : injection refusée sur un
onglet fermé ou déchargé, `discard`, `reload`, `remove`, `onReplaced`, n° jamais redonnés) — T0–T6 chemin par les clics,
R1–R4 chemin par défaut : 22 verts ; sur main (`--racine`) 16 rouges ; `--prouve` : 10 mutations, toutes rouges.
`audit-comme-bleam` : ancre `ferme-ignore` portée. Geste de Julien : installer 5.559.0.

## 6 déc. (soir) · « ça arrive encore » — ce que le sas laissait passer (ext. 5.561.0, `favorissaszero` ; branche `claude/favoris-zero-refus`)
**La demande** (Julien, après la 5.557 « le sas ») : « Vinted a refusé une demande · reprise seule à 11:44 », 1 sur 6, « on doit
faire en sorte que ça n'arrive plus ». Rythme (20–60 s au hasard, 15 favoris/h, 50 actions/h) et garde-fous INCHANGÉS.
**Inventaire fait** (vrai background.js, inject.js, vrm-formulaire.js, toutes les tâches du réveil `vrm-relais`) : toute requête
du fond vers vinted.fr passe par `requeteVinted` (familles api, page, cookie, public, image, favori) et le sas 5.557 la retient ;
les scripts de page ne lancent aucune requête d'eux-mêmes (le seul `fetch` d'inject.js est le relais Orion, sur demande du fond) ;
les images d'eBay/Leboncoin/Vestiaire et les PDF ne vont pas chez Vinted ; une pause ne se pose que sur une réponse reçue par VRM
(file, ou page d'un geste d'interface). Par favori (série de 6, faux Vinted) : 5 requêtes (demande, conversation, transaction,
offre, message), 6 si la réponse au message ne le porte pas — inchangé.
**Ce que le sas laissait passer — mesuré, corrigé** :
- **La veille du « mode ordinateur allumé » rechargeait l'onglet vinted.fr pendant la série.** `serveurTickUn` (réveil de 30 s,
  lecture toutes les 1 min 30–3 min en veille rapide) recevait du sas « pas maintenant » (rien parti) et le comptait comme une
  lecture RATÉE (`echecs`) ; à la 3ᵉ, `chrome.tabs.reload` de l'onglet épinglé — l'onglet d'où partent les requêtes des
  favoris (`pageVintedPour` prend le premier onglet vinted.fr : les épinglés d'abord) ou l'onglet de travail, épinglé aussi.
  Effet : la requête en vol coupée et le chargement complet de la page de Vinted (ses propres dizaines de demandes) au milieu
  de la série ; et 1 lecture du budget prise à chaque passage. Introduit par la 5.557 (avant, la lecture partait au milieu de
  la série — l'autre défaut). Maintenant : sas tenu ⇒ la veille ne touche à rien (ni onglet, ni budget, ni lecture) ; une
  lecture retenue avant de partir (pause, sas) n'est jamais une « lecture ratée ».
- **Les autres profils Chrome de l'ordinateur lisaient pendant la série.** Le sas ne vit que dans CE Chrome ; la veille d'un autre
  profil (un compte par profil, même adresse chez Vinted) relisait sa boîte et 3 conversations en pleine série. La présence
  (`presence_{appareil}.serveur`) dit maintenant `favoris: true` tant que le sas tient (mode allumé ou non) ; la veille des
  autres profils attend (45–90 s, puis relit) tant qu'une présence de moins de 3 min le dit (§3 : jamais deux comptes au même
  moment sur un ordinateur).
**Preuves** : `scripts/audit-favoris-sas.cjs` S10–S12 (17 verts) — S10 série en cours, veille allumée, 5 passages : aucune lecture,
onglet jamais rechargé, aucun budget ; S10b/S10d la présence dit « favoris en cours » (mode allumé et éteint) et plus rien après ;
S10c série finie ⇒ elle relit ; S11 autre profil en série ⇒ attente, présence vieille ⇒ relit ; S12 lectures retenues par une
pause ⇒ jamais comptées ratées. Sur origin/main (`AUDIT_BG`) : 5 rouges (S10 : `recharges:[7]`, budget 5). `--prouve` :
12 mutations, toutes rouges. `audit-ordinateur-serveur` 63 verts (bloc `<serveur-regle>` intact).
**Pas changé, à mesurer chez lui** (rien n'est prouvé sans sa base) : `GET /api/v2/items/{id}` (prix quand la transaction ne le
dit pas ; mesuré 404 le 29 sept.) puis la page de l'annonce ouverte dans l'onglet de travail — compteurs `favori_prix_*` ;
« Lire mes favoris » fait défiler la liste des notifications sans pause (une page de Vinted toutes les ~0,5–4 s, sur son
toucher, avant la série) ; l'ouverture de l'onglet de travail à « Lancer » (sa demande du 21 nov.) charge `/inbox` juste avant
le 1er favori. Si un refus revient avec la 5.561, « Pourquoi ? » nomme la demande refusée (5.557) : c'est elle qu'il faut transmettre.
**Geste de Julien** : installer 5.561.0 ; au prochain « Vinted a refusé une demande », ouvrir « Pourquoi ? » et transmettre la ligne.

## 6 déc. 2026 — Les messages aux favoris pilotés depuis VRM (ext. 5.560.0, capacité `favorispilote` ; branche `claude/favoris-depuis-vrm`)

### La demande (Julien, 5 déc.)
« je veux aussi pouvoir contrôler depuis VRM les envois de messages aux favoris » — et aucun texte d'explication : des données,
des pastilles, des icônes. Depuis VRM (téléphone et ordinateur) : choisir les favoris (les déjà contactés NON cochables,
« Déjà contacté »), lancer ; suivre l'envoi EN DIRECT comme la fenêtre de l'extension ; Pause / Reprendre (SA pause) ; Tout
arrêter (puis une nouvelle sélection part tout de suite, sans « Reprendre ») ; relancer les « Pas parti ».

### Ce qui existait (mesuré avant de toucher)
- **Lancer** : la commande « À distance » `favoris` (5.450, `distFavoris`, ids ∩ cochables de l'aperçu, SA confirmation) — gardée.
- **La file du serveur** (`GET /api/compte?mode=favoris`) : chaque favori du lot (`jobs` : état, raison, `envoyeLe`), `active`,
  `prochain` — lisible par l'app ; l'aperçu (`POST action: 'apercu'`, lecture seule) : la liste, `cochable`, `envoi`.
- **La fenêtre de vinted.fr** : « Mettre en pause » / « Reprendre » = `fileGeste` (`vrmFile.pause`), « Tout arrêter » =
  `arreterDepuisEcran` ; ni l'un ni l'autre n'existait dans la file « À distance ».
- **« En direct »** (5.428) : `etatPourApp().direct` passe par le pont du MÊME navigateur seulement — rien pour le téléphone.
- **La porte** `peutAgir` (ici ou l'ordinateur allumé, version, compte de l'onglet).
- ⚠️ **La zone Favoris de l'app n'était plus jointe** : depuis le 20 nov. Messages montre toujours « Tous » (`siteDeTache`), et la
  zone Favoris (`FavorisDansExtension`) ne vivait que dans Messages · Vinted. `?tab=favoris` ouvrait « Tous » sans favoris.

### Ce qui est fait
- **Règle commune** (`src/aDistance.js`, recopiée) : geste `favorisPilote` (Vinted), `args.quoi` ∈ pause · reprendre · arreter,
  sans confirmation (rien ne part chez Vinted) ; clé = le geste sur CE compte (deux touchers = une commande).
  `adistPresence` lit `favoris` champ par champ (`adistFavorisLu`).
- **Extension 5.560.0** (`background.js`) : `distPiloteIci` (l'envoi que mène CE navigateur pour CE compte ; arreter aussi quand
  le cookie est ce compte ; sinon la commande n'est pas prise), `distFavorisPilote` (pause/reprendre = `fileGeste`, arreter =
  les gestes de `favorisCarte` « arreter » + `arreterDepuisEcran`). Ces commandes passent DEVANT, sans l'espacement 8–25 s ni le
  tour d'écriture (elles n'écrivent rien chez Vinted) ; la pause de Vinted, la vérification, les plafonds ne sont pas touchés.
  `favorisPourPresence` publie l'envoi dans la présence (`favoris` : uid, actif, fait/total, en cours, SA pause, pause de Vinted
  jusqu'à, vérification, prochain, fin) — réécrite 2 s après chaque changement (`signalerPresenceFavoris`).
- **App** : `src/favorisPilote/` (règle pure `pilote.js`, écran `PiloteFavoris.jsx`) dans Messages → « Conversations · Favoris »
  (segment ajouté à Messages · Tous ; `?tab=favoris` y mène). Pastilles : « n/N envoyés », « ⏸ Vinted · reprise hh:mm » + compte à
  rebours, « ⏸ Pause », « En cours », « Prochain » + rebours, « Terminé », « Arrêté » ; rangées « ✓ Envoyé · hh:mm », « En cours »,
  « En attente », « Déjà contacté » (sans case), « Pas parti », « À vérifier ». Gestes : Envoyer · N (le plein seulement s'il peut
  partir), Pause / Reprendre, Tout arrêter, Relancer · N. Porte fermée ⇒ gestes visibles, éteints, UNE pastille (« Extension pas
  connectée », « Mets l'extension à jour », « Autre compte ouvert »…), rien n'est déposé. Lectures : la file (8 s pendant un
  envoi, 60 s sinon, tout de suite quand la présence change) et l'aperçu ; jamais `lancer`/`suivant`/`terminer` par l'app.
- `GESTES_AGIR.vinted.favorisPilote` (cap `favorispilote`), `EXT_CAPACITES`, `FONCTIONS` (audit-coherence), traductions 5 langues.

### Preuves
- `scripts/audit-favoris-depuis-vrm.cjs` (vrai background.js, `_fond-vm.cjs`) : 32 verts ; sur origin/main 20 rouges ;
  `--prouve` : 6 mutations rouges (tout compte, espacement, arrêt mou, sans cochables — les deux gardes —, déjà contacté
  cochable, porte ouverte).
- `scripts/bancs/favoris-depuis-vrm.cjs` (vrai `dist/`, 390 tactile et 1512, clair et sombre) : 68 verts ; `--prouve` (porte,
  déjà contacté) ; captures `livraison/favoris-depuis-vrm/` (hors dépôt).
- Verts : build, audit-coherence, audit-extension-zip, audit-actions-app, audit-agir-si-connecte, tous les audit-favoris-*
  (discrétion comprise ; `audit-favoris-demande` B2 est instable en Chromium, vert au 2ᵉ passage, comme sur main), traduction,
  quoi-de-neuf, a-distance, orion-base-validee.

### Limites
- Pause / Reprendre agissent sur la file d'actions de l'ordinateur qui mène l'envoi (comme la fenêtre) ; sans envoi mené, une
  pause attend (24 h au plus) — l'app ne l'offre que pendant un envoi.
- « Déjà contacté » de l'app vient du serveur (envoyé, conversation commencée) ; le registre local de la 5.554 (#…,
  `claude/favoris-deja-contacte`) le complètera une fois fusionné ; l'extension et la file du serveur refusent de toute façon.

### Geste de Julien
Installer l'extension 5.560.0 (remplacer le dossier, ⟳ dans chaque Chrome).

## 7 déc. · « Vinted a refusé une demande » encore — c'était une VIEILLE extension ; le serveur la refuse désormais
**La demande** (Julien, 7 déc. 07:30, photo) : « Messages aux favoris » 1 sur 6, « Vinted a refusé une demande · Rien n'est perdu ·
reprise seule à 07:45 », « ça ne doit plus être possible ». **Mesuré sur sa photo** : la fenêtre porte « Message pour l'article »,
« Rien n'est perdu · reprise seule à » et un lien « Pourquoi ? » — retirés par la 5.554 (« même pas de texte explicatif »). Ce Chrome
tournait donc sur une extension ≤ 5.553 : ni le sas (5.557) ni la veille arrêtée (5.561). Il a plusieurs profils Chrome (mode
ordinateur allumé, un compte par profil) : un profil n'avait pas été mis à jour.
**Fait** (serveur, sans nouvelle extension) : `consommer` — la seule porte d'un envoi aux favoris Vinted (`executerMessageFavori`,
elle porte `CODE_VERSION`) — refuse une extension sous `VERSION_FAVORIS_MIN` = 5.561.0 (`versionAuMoins`), AVANT toute requête chez
Vinted : la réservation est rendue (favori « en attente », place dans le plafond et temps rendus), la file manuelle s'arrête avec
« Mets à jour l'extension VRM (5.561 ou plus) dans ce Chrome… Rien n'a été envoyé. » (réponse 426) ; « Reprendre » après la mise à
jour. Le mode automatique n'est pas arrêté (pas de « Reprendre ») : chaque tentative d'une vieille extension est refusée pareil.
**Preuves** : `scripts/audit-favoris-version-min.cjs` V1–V12 (vraie file, vrai routage, extension servie au-dessus du seuil, un seul
chemin d'envoi) ; `--prouve` : 4 mutations rouges. `audit-favoris-auto` et `audit-favoris-revue` passent à une version ≥ 5.561.
**Pas fait** : Vestiaire et Leboncoin ont leurs propres chemins (pas de `consommer`). La cause exacte du refus de 07:30 n'est pas
lue (la base de production n'est pas joignable depuis cette session) ; avec la 5.561, la requête refusée est dans l'infobulle de la
pause (« ⏸ Pause Vinted »).
**Geste de Julien** : installer 5.561 dans CHAQUE profil Chrome (remplacer le dossier, ⟳).

## 7 déc. 2026 — « Pause Vinted · 403 » au premier favori, onglets en trop : favoris COMME VINTEX (ext. 5.568.0)

**Signalement** (Julien, 7 déc. 18:34) : « Messages aux favoris », 7 messages avec offre, « 0 sur 7 envoyés », carte « Pause Vinted ·
Reprise 18:49 · 403 » (« la pause est pas normale ») ; « ça ouvre des onglets alors qu'il y en a déjà de disponibles ». Puis sa
décision : « tu fais tout comme Vintex, tu ajoutes juste le délai aléatoire » (capture VRM Observateur 2.1.0 de Vintex, 17:45–17:48 UTC).

**Mesuré dans la base (lecture seule)** : compte 3900000010, extension 5.565.0 installée vers 17:34:15 UTC ; place d'un favori
réservée à 17:34:47.604, prudence posée 540 ms plus tard, depuis `vintedPageFavori`, puis la pause de 15 min. À ce moment la seule
écriture possible était la PREMIÈRE : `POST api.vinted.fr/messaging/main/inquiries`, partie de la page. `securite_etat` : robot nul
⇒ pas DataDome, un 403 de l'application Vinted. Le corps de la réponse n'était jamais gardé : la raison exacte (jeton, refus métier
sur cet acheteur, restriction) **reste incertaine**. Le serveur VRM ne répond jamais 403 sur ce chemin (porte de version : 426/503).

**Différences VRM ↔ Vintex relevées** (étape par étape) :
- routes, hôtes, méthodes et clés des corps : déjà identiques (inquiries → GET conversation → GET transaction → offre → message) ;
- **onglets** : VRM OUVRAIT un onglet épinglé sur /inbox même avec des onglets vinted.fr ouverts, et les requêtes partaient du
  PREMIER onglet du domaine (pas forcément celui de travail) ; Vintex fait tout dans UN onglet déjà ouvert ;
- **écarts** : VRM attendait 8–20 s entre l'offre et le message, et le temps d'écriture se plaçait entre les deux ; Vintex : ~0,8 s,
  2–4 s, 0,3–0,6 s, message aussitôt après l'offre ; le temps d'écriture passe maintenant AVANT la demande ;
- Vintex relit la boîte (GET inbox) et appelle `user_favourites/toggle` : **pas copié** (on ne sait pas ce que c'est) ;
- noms des en-têtes : inconnus (Observateur 2.1) — l'Observateur 2.2.0 (PR #1839) les relève.

**Fait (5.568.0)** :
- `adopterOngletTravail` / `choisirOngletAdopte` : un onglet vinted.fr du domaine du compte (cookie revérifié par
  `pageVintedPour`) devient l'onglet de travail — de préférence celui où il a touché (un geste qui navigue préfère un autre) ;
  on n'en OUVRE un que s'il n'y en a aucun ; un adopté n'est jamais épinglé ni fermé par VRM ; pour le reste il est tenu comme
  avant (`travailtenu` : déchargé ⇒ rechargé AVANT de chercher la page du compte, parti ⇒ ramené, perdu pendant un geste ⇒ rouvert
  une fois même si c'était son seul onglet Vinted, fermé par lui ⇒ arrêt dit, « fermé » jugé avant « aucun onglet » dans la file) ;
- `pageFavoriPour` : toutes les requêtes d'un favori partent de l'onglet de travail ;
- `PAUSES_FAVORI` aux écarts de Vintex, toujours tirés au hasard ; le délai au hasard ENTRE deux personnes (20–60 s, son réglage)
  et toutes les gardes (plafonds, sas, prudence, pause sur TOUT 403/429) inchangés ;
- **diagnostic du refus** : `noterRefusVinted` (requeteVinted et `constaterFormulaire`) garde les 10 derniers refus 4xx de Vinted :
  route, méthode, origine (page / fond / page-vue), onglet (travail / adopté / autre), source du jeton, présence de x-anon-id, NOMS
  des en-têtes envoyés, type de réponse, clés, code court, message masqué (balises, e-mails, nombres, citations ; 120 car.) — jamais
  un jeton, un uuid, un pseudo ni un texte ; journal « 🔎 403 POST api /messaging/main/inquiries · page · … » ; publié sur la ligne
  `refus_vinted_{compte}_{navigateur}` (lue par Claude au prochain refus) ; compteur en minuscules.

**Preuves** : `scripts/audit-favoris-un-onglet-vintex.cjs` (U1–U7d, vrai background.js : rouge sur main, 8 mutations rouges) ;
`audit-onglet-travail-tenu` réécrit pour l'onglet adopté (« aucun onglet créé »), + T6 à deux onglets, 4 mutations de plus, toutes
rouges ; `audit-comme-bleam` R8/F15/F16, `audit-favoris-sas` S9, `audit-favoris-discretion` D5a suivent la décision.

**Geste de Julien** : installer 5.568.0 dans CHAQUE profil Chrome. Au prochain 403, rien à copier : la ligne `refus_vinted_*` est
publiée seule (et la ligne « 🔎 403 … » est dans l'activité du panneau, à copier s'il le veut).


## Ligne de CLAUDE.md §9 déplacée telle quelle le 8 déc. (taille du fichier)

- **7 déc. · Favoris COMME VINTEX, ext. 5.568.0** (« tout comme Vintex, juste le délai aléatoire » ; remplace l'onglet épinglé et les 8–20 s) : SON onglet adopté, suite et écarts de Vintex, refus 403 noté · `historique-favoris-messages.md` · geste : installer 5.568.0.
## 8 déc. 2026 — Plusieurs messages aux favoris, au hasard ; puces de variables ; aperçu réel (ext. 5.582.0, `modelestirage` ; branche `claude/messages-modeles`)
### La demande (Julien, 8 déc.)
« je veux que les messages soient mieux personnalisables » — deux choix : (1) plusieurs modèles (2 à 5), un tiré au hasard à chaque
envoi, jamais le même deux fois de suite ; (2) sous la case, des boutons qui insèrent une variable au curseur (pseudo, article,
taille, marque, prix, remise, prix de l'offre) et l'aperçu VRAI du message pour son premier favori.
### Ce qui existait (mesuré avant de toucher)
- Le moteur (5.417, `favorisperso2`, `choisirMessageFavori`, bloc `<favoris-perso-regle>`) tirait déjà au hasard parmi les versions
  « 1 article » (`vinted_bleam.comptes[uid].favMessages.un`, ligne `vrm_reglages_auto`, 8 au plus), sans la dernière de l'acheteur
  puis du compte. Le PANNEAU de l'extension avait l'éditeur (versions, puces, aperçu). L'APP n'avait AUCUN éditeur (Messages →
  Favoris ne montre que le pilote ; `AutresVersions` était déclaré, jamais rendu).
- **Défaut trouvé** : le chemin « neutre » (pseudo, marque ou taille pas sus — TOUJOURS le cas de la page de la demande, qui ne dit
  pas le pseudo) tirait sans regarder la dernière version : sur 1000 envois à 3 modèles, **316 fois le même deux fois de suite**.
  Et une marque inconnue retirait aussi le pseudo pourtant lu (« Bonjour, … » au lieu de « Bonjour marie_75, … »).
### Ce qui est fait
- **Moteur** (src/favorisPerso.js, recopié par `audit-favoris-perso --recopie`) : `fpTirerVersion`, UN tirage pour les deux chemins
  (jamais la dernière de l'acheteur, puis du compte ; une seule possible ⇒ elle) ; `neutre` ne retire QUE la variable pas sue.
- **`lotAvant`** (bloc `<reglages-auto-ligne>`, recopié) : une première écriture depuis l'app (aucune version « lot ») garde son message
  lot de « comme Bleam » (rangé dans l'extension seule) — le moteur le prend tant qu'aucune version « lot » n'est écrite ; le panneau le
  montre comme sa version « lot » (fpInit) et l'écrit à l'enregistrement.
- **App** : Messages → Favoris → bouton « Messages » (`src/favorisPilote/ModelesFavoris.jsx`) — modèles numérotés (1 à 8), × pour
  retirer, « + Message », 7 puces qui insèrent la variable AU CURSEUR (sélection remplacée, curseur gardé après), aperçu par la chaîne
  de l'envoi sur le 1er favori de l'aperçu (marque et taille ajoutées à `apercu.tous` par IDENTITÉ d'annonce, `ficheDressing` dans
  `api/_lib/favoris-carte.js`) ; « Enregistrer » éteint tant qu'un modèle est faux (mot qui fait bannir, variable inconnue, aucun modèle
  sûr). Règle pure `src/favorisModeles.js` ; écriture `src/favorisModelesLigne.js` : la copie d'avant `vrm_favoris_reglages_{uid}`
  (comme le panneau, son offre gardée) puis `favMessages` en comparer-échanger sur `rev` (lot, règles, réserve gardés).
- **Migration À LA LECTURE** : sans modèle écrit, ses textes d'avant (message + variantes) sont les modèles 1, 2… (ids `a1`… : ses
  statistiques et « jamais deux fois de suite » suivent) ; textes d'avant pas lus ⇒ « — », rien d'enregistrable.
### Preuves
- `scripts/audit-favoris-modeles.cjs` : la VRAIE règle de background.js, 1000 envois × 3 modèles (pseudo lu, sans pseudo, marque
  inconnue, même acheteur, textes d'avant) : tous partent, jamais deux fois de suite ; 1 modèle part toujours ; règle de l'app.
  **8 rouges sur origin/main** (316 répétitions) ; `--prouve` : 10 mutations rouges.
- `scripts/bancs/favoris-modeles.cjs` (390 tactile clair et sombre, 1512) : migration, puce au curseur, sélection remplacée, aperçu
  (42, 99 €), sans offre ⇒ « Ne part pas pour lui », marque retirée comme à l'envoi, enregistrement (ligne + copie).
### Geste de Julien
Installer 5.582.0 (le tirage « neutre » corrigé vit dans l'extension) ; Messages → Favoris → « Messages ».

## 8 déc. — Ext. 5.583.0 : envoi automatique fiable, messagerie comme Vintex, l'écran qui bloque s'en va, Commandes fraîches

Demandes de Julien (relayées) : « fais en sorte que l'envoi automatique soit mieux », « quand l'extension a fini elle doit
enlever le message qui bloque », « tu dois tout bien faire même au niveau de la lecture des infos comme Vintex ».

### Défauts MESURÉS (audits rouges sur 5.582, verts après, mutations rouges)
- **429/403 sur le message d'un favori** : compté comme écrit, sans `aucunEnvoi` ⇒ le serveur le marquait « Pas parti »
  pour toujours (jamais remis en file). Désormais refus certain, `aucunEnvoi` (si aucune offre n'est partie) ⇒ remis en file.
- **Fenêtre de série** : seuls les 15 premiers favoris montrés après un « Envoyer » d'ajout ; un doublon écarté par le
  serveur restait « En attente » ; aucun reste ni heure de fin. Corrigé (`lignesFavoris`, `ecartes`, `estimerFinSerie`).
- **inquiries 200** (la conversation existait déjà) : 5.582 écrivait quand même si la conversation n'avait pas de message
  de nous ; Vintex n'écrit rien. Désormais « déjà contacté » (`favori_req_inquiry_200_existante`), sauf conversation créée
  par NOUS (`cree`, posé sur le 201) ou reprise. Audit V65.
- **Commandes** : une vente finalisée dans SA transaction (450) restait « à envoyer » parce que la liste `my_orders` était
  périmée (404 depuis le 23 nov. sur les profils en 5.541/5.549). `etatVenteFrais` : la transaction relue plus fraîche
  gagne ; liste de plus de 24 h et pas finale ⇒ « à confirmer » ; un colis déposé n'est plus « à imprimer ».
- **L'écran plein restait 3 min** après la dernière commande (seul un arrêt l'éteignait), et l'écran d'un service worker
  mort restait jusqu'à 3 min. Désormais : la dernière commande d'une série (ou une commande seule) pose la fin ; un geste
  « en cours » a un pouls de 20 s et s'éteint après 60 s de silence (fond et `vrm-action.js`, même règle) ; au démarrage
  d'un worker, la commande d'un worker mort est finie (« interrompu »), la série des favoris perd seulement « en cours ».
  La vérification (captcha) ne pose aucun voile bloquant (inchangé, vérifié par le banc).
- Le « HUD » vu en superposition sur la capture était le témoin « son coupé » de macOS, pas VRM.

### Messagerie : n'importe quelle conversation, la chaîne de Vintex
Sur SON « Envoyer », depuis l'onglet vinted.fr, compte de l'onglet : lectures (budget « clic ») `messaging/main/inbox` →
LA conversation (rendue par la session de l'onglet avec SON uuid = la preuve qu'elle est à ce compte) →
`/api/v2/transactions/{id}` → `/api/v2/user_feedbacks/summary?user_id=` ; 5–7 s au hasard ; garde stricte (pause, vérification,
50/h, réserve) ; UNE écriture `POST conversations/{uuid}/replies` `{content, is_personal_data_sharing_check_skipped:false,
photo_temp_uuids:null}` par la page avec son jeton (liste blanche `ECRITURES_MESSAGE` : cette conversation seulement) ;
« envoyé » seulement quand la conversation RELUE porte notre texte, sinon « à vérifier » (jamais renvoyé) ; 403/429 ⇒ pause.
Panneau → Messagerie : la conversation que l'onglet MONTRE (`/inbox/{uuid}`) a son champ « Conversation ouverte ».
La liste du panneau reste celle de `/api/v2/inbox` (identifiants numériques) et répond par l'ancien chemin : la boîte
rangée ne porte AUCUN uuid (mesuré le 8 déc. : clés id, unread, updated_at, description, item_photos, opposite_user ; id
numérique) et le lien numéro → uuid n'est pas prouvé — rien n'est deviné.

### Lectures : VRM face à Vintex (observateur du 8 déc.) — écarts dits, rien deviné
| donnée | Vintex lit | VRM lit | écart |
|---|---|---|---|
| qui suis-je | `/api/v2/users/current` | cookie de session + compte capté de l'onglet (`compteConnecte`) | à aligner (pas fait) |
| boîte | `api.<d>/messaging/main/inbox` + `/api/v2/inbox?page&per_page` | `/api/v2/inbox` (capture) ; `messaging/main/inbox` lu avant un message (5.583) | pagination complète : pas faite |
| conversation | `messaging/main/conversations/{uuid}` | idem (favoris, message 5.583) | — |
| transaction | `/api/v2/transactions/{id}` | idem ; état machine (`status` 450 ⇒ finalisée) utilisé par Commandes (5.583) | — |
| commandes | `my_orders`, `escrow-orders` (avec `status`) | `my_orders` (404 depuis le 23 nov. sur 5.541/5.549) + transaction | escrow-orders, envoi escrow, factures du porte-monnaie : formes PAS capturées ⇒ pas lues |
| évaluations | `user_feedbacks/summary` | lu avant un message (5.583) | — |
| dressing | `wardrobe` paginé | `wardrobe` paginé, `listePlusRiche` | — |
| notifications | `inbox-notifications/v1/notifications` (+ unread_count) | la cloche par la page (`lirecloche`) | — |

### Preuves
- `scripts/audit-favoris-serie-20.cjs` (20 personnes, 429, onglet déchargé, étape pas prête, doublon, déjà contacté) — 20 verts, 6 rouges sur 5.582.
- `scripts/audit-commandes-fiables.cjs` — 10 verts, rouge sur 5.582. `scripts/audit-panneau-revue-583.cjs` (9 défauts de la revue) — 15 verts, 14 rouges.
- `scripts/audit-messagerie-vintex.cjs` M1–M7 (201 relu, jamais relu, 403, conversation d'un autre compte, porte, plafond) — 5 rouges sur 5.582, 7 mutations rouges.
- `scripts/audit-ecran-fin-action.cjs` A1–A6 — 5 rouges sur 5.582, 5 mutations rouges ; `scripts/bancs/ecran-fin-action.cjs`
  (vrai vrm-action.js, 1512 px sombre et clair) F1–F4 — F3 rouge sur 5.582.
- `audit-favoris-requetes-vintex` V65 (inquiries 200).

### Pas fait (dit)
Design v3 (blocs de tâche compacts, historique 24 h, animations « ? »), pagination complète de la boîte et `users/current`,
lecture `escrow-orders` / envoi / factures (formes à capturer d'abord), vérif « affichée seulement si l'arrêt est actuel » dans
la carte Favoris, contrôles plausibles de la revue (égress d'`offresEnAttente`, `compteConnecte` dans 4 gestes, course de
`atelierRepubTick`), audit-vc-accepter-offre sur une requête tenue.

### Geste de Julien
Installer 5.583.0 (remplacer le dossier, ⟳ dans CHAQUE Chrome).

### 8 déc. (suite) — « toutes les commandes doivent être logiques et parfaites » : le cycle d'une commande, UNE règle
- Source : `src/commandeEtat.js` (bloc `<commande-etat-regle>`), recopié par `node scripts/recopie-commande-etat.cjs` dans
  `vinted-sync-extension/background.js` et `api/_lib/commande-etat.js` ; `--verifie` (et l'audit) rouge si une copie diffère.
- États : payée · bordereau à créer · bordereau prêt · déposée · en route · au point relais · livrée · finalisée ; à part :
  annulée · retour · litige · à vérifier (forme jamais vue). Champs machine d'abord (`transaction_user_status`, 450, 440),
  le texte ensuite. Lectures datées : la plus fraîche gagne, jamais en arrière (sauf annulation / retour / litige dits par
  Vinted) ; annulation définitive ; retour/litige levés seulement par une finalisation.
- Un filtre par état (sans bordereau · prêt · en route · terminées · **à vérifier**) ; tuile « à expédier » = filtres = lignes ;
  « n sur N montrées » quand la liste lue est partielle ; une transaction en double dans la liste = une ligne.
- Gestes par l'état SEUL : commander = « à créer », imprimer = « prêt », rien sur finalisée/annulée ; un geste refusé = bouton
  éteint qui dit pourquoi (≤ 3 mots) ; `bordereauxCommanderCarte` refuse aussi hors « à créer ».
- Tri : à faire d'abord (date limite LUE la plus proche, puis sans date), problèmes, en route, terminées ; puis la plus
  récente. Date limite machine montrée à l'heure de Paris. Aucune date inventée.
- Preuves : `scripts/audit-commande-etat.cjs` K1–K7 (50 verts ; rouge sur 5.582 ; 7 mutations rouges ; app = extension = api
  sur toute la matrice) ; `scripts/bancs/commandes-etats.cjs` (vrai fond + vrai panneau, 12 états, 1512 px sombre et clair,
  une capture par filtre) ; `audit-carte-listes` mis à la règle du tri (à faire d'abord).
- **Pas fait** : les écrans Ventes et Achats de l'APP ne lisent pas encore `src/commandeEtat.js` (la règle y est, audité
  identique, mais App.jsx garde ses états) ; aucune route `api/` ne l'appelle encore ; les champs `escrow-orders`,
  envoi escrow et factures du porte-monnaie ne sont pas lus (formes jamais capturées) ; les achats ne passent pas par ce cycle.

## 16 déc. — Messages : la raison sur la carte d'offre, « Toutes · Non lues » (branche `claude/messages-restes-16dec`)

Repris de #2031 (fermée) ce qui manquait encore à `main` (la bulle lisible et les pluriels des favoris y étaient déjà, `afa6719558`) :
- **Carte d'une offre Vinted** (`src/agir/Agir.jsx`, `GestesOffreVinted`) : quand la porte éteint Accepter / Refuser (extension pas à
  jour, pas connectée…), UNE ligne sur la carte dit pourquoi (`data-agir-offre-raison`, `PasConnectee`) — avant, la raison n'était
  qu'en bas de l'écran, sous le champ de réponse.
- **Filtres de Messages** (`src/ecrans/FilsTous.jsx`) : « Toutes · Offres · Non lues » au téléphone ET à l'ordinateur (décision du
  16 déc. : ce sont des conversations) ; clés `verre2.msg.toutes` / `verre2.msg.nonLues` (5 langues), `v4.msg.tous`/`nonLus` retirées.
- Banc `messages-justes` : + « extension pas à jour ⇒ la carte de l'offre dit pourquoi » (390 et 1512, clair et sombre) — 22 verts.
- Le bloc « Cet envoi » de #2031 et l'air sous la ligne du robot ne sont PAS repris : `main` a refait Favoris depuis
  (RobotAgent, simplifier 2) et la ligne du robot n'existe plus (notifs-iphone).



## 18 déc. — Messages : la rangée d'une conversation « façon Kops » (branche `claude/messages-ordi-18dec`)

Julien a montré kops.gg/inbox (boîte multi-comptes, trois colonnes) et demandé « grosso modo le même visuel » à l'ordinateur ; puis a
précisé : « fais le même visuel plutôt pour les cases avec les articles, pas le reste ». La mise en page de Messages (volets, rangée
Plateformes · Comptes, pilules Toutes · Offres · Non lues, conversation ouverte et ses gestes `src/agir`) **ne change pas** ; seule la
RANGÉE d'une conversation (`src/ecrans/FilsTous.jsx`) est refaite, à l'ordinateur comme au téléphone :
- à gauche la PERSONNE (photo de profil, sinon ses initiales ; pas nommée — Leboncoin, Vestiaire — le logo du site, plus un « A ») ;
- ligne 1 : pseudo · étiquette du COMPTE VRM concerné (logo du site + nom du compte) · « il y a 6 min » (`ilYaListe`,
  `src/ordreConversations.js` : Intl dans la langue, « à l'instant » traduit, au-delà de 24 h la date de `heureListe` ; une horloge
  partagée redessine les heures chaque minute, `src/messages/QuandRelatif.jsx`) · point « non lu » ;
- ligne 2 : l'aperçu du dernier message (« Toi : » si c'est lui) ; ligne 3 si besoin : offre, « À répondre », fils reliés, arnaque ;
- à DROITE l'ARTICLE en vignette (sa photo PAR IDENTITÉ, `convVinted` ⇒ `paire.photo`, sinon le glyphe image) et son N° gravé dessous.
Les classes `vg-fil-*` ne sont plus posées DANS la rangée (six feuilles les tiraient en `!important` dans plusieurs couches) : `vrm-kr-*`,
`src/messages/rangee-kops.css` ; le bouton garde `vg-fil` et tous ses data-*. Le volet de liste passe de 300–400 à 340–460 px (≥ 1000 px).
§3 (12 nov.) tenu : les groupes par compte restent (compte de l'onglet d'abord, du plus récent au plus ancien) ; l'étiquette du compte
sur chaque rangée est la demande de Julien (Kops), même si le groupe le nomme déjà. La colonne « comptes » à la Kops, « Tous les
comptes » mélangé et le groupe « Kops » n'ont PAS été faits (sa précision). Banc : `scripts/bancs/messages-rangee-kops.cjs`.

## 27 déc. 2026 · Une notification à CHAQUE message aux favoris parti (ext. 5.817)
Julien : « je reçois pas de notification sur mon iPhone comme quoi VRM aurait envoyé des messages aux favoris […] à chaque fois qu'un favori part, je veux que VRM m'informe » (remplace, pour les envois, « jamais une par message » du 23 déc.).
- **Pourquoi rien n'arrivait** : le seul envoi était le bilan de fin de file, et `terminerFile` ne le produisait que pour une file lancée À LA MAIN (`!j.auto`). Le mode automatique ne disait jamais rien.
- **La preuve** est la file du serveur : `valeur.envoi` naît au passage à « envoyé » d'une tentative autorisée (`terminer`), ou d'un « à vérifier » RELU dans la conversation (`trancher`, `preuve: 'page'`). Refusé, incertain, accusé rejoué, « C'est parti » touché par lui ⇒ rien. Une fois par envoi (transition unique + clé `fav-envoi-<empreinte>` dans la cloche).
- **Le texte** : « Message envoyé à {pseudo} » · « {article} · avec offre X € » ; pseudo, titre et prix de l'offre FAITE viennent de l'extension (`dit`, `ditFavori`), nettoyés par `ditPropre` ; extension d'avant ⇒ « Message envoyé à un favori ». Toucher ⇒ Messages › Favoris.
- **Anti-rafale** : aucune attente ni regroupement (l'étiquette n'est d'aucun genre) ; seules SES heures calmes (22 h – 8 h par défaut) la rangent dans la cloche. Le bilan de la file reste, sauf pour un lot d'UN favori déjà dit.
- **Réglage** « Messages aux favoris » (famille `favoris`), allumé par défaut, même si « Messages » est coupé.
- Réponse de l'IA : déjà notifiée (« Ce que VRM fait seul »), une minute après la dernière ; son entrée de journal porte maintenant SA conversation (n° ou uuid) : le titre de l'article est dit et le toucher l'ouvre.
- Preuve : `node scripts/audit-favori-notif.cjs` (vrai fond, vraie route, web-push intercepté), `--mutations` 12/12.

## 28 déc. 2026 · « Je sais pas si les messages favoris vont partir » (lot favauto, branche `claude/v18-favauto-28dec`)

**Mesuré (lecture seule, nombres seuls)** : le 27 déc., 22 messages automatiques (10 entre 15 h 10 et 16 h 11 UTC, 9 de 20 h 43
à 21 h 04, 3 de 21 h 46 à 21 h 51). Puis 66 favoris sautés « déjà en conversation » (21 h 48 → 22 h 39), 5 par tour (la borne
de lecture de la boîte), un tour toutes les 2 à 5 min, **zéro message** pendant 50 min ; l'écran disait « j'attends un nouveau
favori » en comptant 131 « à venir ». Le trou de 16 h 19 à 20 h 43 : le plafond d'actions du JOUR de l'extension (arrêt `jour`
d'un second navigateur). La nuit : la session Vinted perdue (refresh 400 dès ~01 h UTC, `users/current` 401), aucun tour d'agent
après 22 h 40. Ce matin : envois à la main.

**Corrigé** :
- `tri` (api/_lib/favoris.js `encoreATrier`, favoris-auto.js `AUTO_TRI_MS`) : la borne de 5 a coupé le tri ⇒ « Je vérifie les
  nouveaux favoris », le tour revient 30 s après (lectures de VRM seules, rien chez Vinted) ; `favorisAvance` : `veille` avec
  des favoris à examiner ⇒ `tri`. Banc `audit-favoris-tri-fond` (route réelle + vrai background.js par `_fond-vm`).
- La réponse en une ligne (app `AvanceFavoris.jsx`, panneau `avance17Html`) : « Oui : prochain message 14 h 05 » / « Rien ne
  part pour l'instant » + la raison et le geste dessous ; « Derniers partis » (relus « envoyé », `avanceDerniers`).
- Fin de série en notification (sa demande « je veux une notification quand tout est envoyé ») : « Favoris : 15 messages envoyés
  sur 15 », « 3 non envoyés : <raison> » (une file arrêtée compte ses favoris restés en attente, la raison de l'arrêt nommée) ;
  la série AUTOMATIQUE a la sienne, une fois (`finSerieAuto`, `g.auto.finDite`) ; un incertain n'est jamais « envoyé ».
- « Lance tout » (sa décision) : une série lancée à la main écrit UNE fois à une personne (son favori le plus récent,
  `regrouperMemeAcheteur`) ; les autres « regroupés (même acheteur) », au bilan et dans la notification, pas des échecs.
  Banc `audit-favoris-fin-push` (route réelle, vrai `sendPushToAll`, seul web-push remplacé) ; `--prouve` rouge sur ca263b079a
  et sous 10 mutations.

## 28 déc. 2026 — Favoris au téléphone (lot favoris-tel, capture iPhone de Julien)

Sa capture (Messages → Favoris, sombre, 390 px) montrait cinq défauts. Corrigés, banc `scripts/bancs/favoris-telephone-28dec.cjs`
(rouge sur l'arbre d'avant : 16 rouges sur 22 à 390) :
- **« Par jour · 14 jours »** : les 14 nombres au-dessus des barres se chevauchaient (« 2124252665206837 »). Un seul nombre est écrit,
  celui du jour CHOISI (aujourd'hui d'abord, toucher une barre la choisit) ; au bord il s'aligne sur le bord. Même garde dans
  `Colonnes` (src/graphes/pieces.jsx) : les nombres `ecrit` ne s'écrivent tous que s'ils tiennent chacun dans leur colonne, sinon le
  plus haut et le choisi. Les colonnes de l'extension (vrm-gestion.js `colonnes`) n'écrivent aucun nombre (axe + bulle) : rien à faire.
- **Cadres** : au téléphone, « À écrire » (132 px) et « Par jour » côte à côte, « Les plus aimés » sur toute la largeur dessous
  (titres jusqu'aux « … ») — plus de rangée qui glisse avec un cadre coupé.
- **Comptes** : la rangée qui déborde le montre (fondu `mask-image` du côté qui reste, `data-vmf-deborde`), s'arrête sur un compte
  entier (scroll-snap), et amène le compte choisi dans la vue.
- **Barre du bas** : rien de choisi + un lot en file ⇒ plus deux boutons éteints (« Programmer », « 0 sur 2 envoyés ») mais l'état
  dit, tiré des sources publiées (`etatEnvoiFile`, FavorisMessages.jsx) : présences pas lues ⇒ « 0 sur 2 · état pas lu » ; aucun
  navigateur ne MÈNE l'envoi de ce compte (`p.live.actif`) ⇒ « En attente de l'ordinateur · 0 sur 2 » + la raison (la porte, sinon
  « Ouvre Vinted sur ton ordinateur ») ; « Envoi en cours » seulement quand le navigateur le dit ; pause, prochain (compte à rebours).
  Le haut ne répète plus « 0 sur 2 » (`barreDit`, PiloteFavoris.jsx).
- **Le titre qui recouvre** : vérifié, la bande du grand titre est opaque et au-dessus (le filet de couleur est celui de l'espace) ;
  le banc le tient (T5).
## 28 déc. 2026 (soir) · « L'extension continue à envoyer pendant que je suis pas là » (lot favauto2, branche `claude/v18-favauto2-28dec`)

Julien : « une fois que mon article… envoyé mes favoris, s'il y en a d'autres à envoyer, l'extension continue à en envoyer pendant que
je suis pas là » ; « je reçois une notification comme quoi les favoris c'est marqué fait, et c'est marqué en file » (iPhone : 2 lignes
« En file », « 0 sur 2 envoyés »).

**Mesuré (lecture seule, scalaires)** : mode auto allumé (30/jour, 12/h choisis par lui, 0–24 h). Du 28 déc. 10 h 50 à 19 h 17 UTC,
AUCUN tour de l'agent n'a rien écrit chez VRM (ni message, ni favori écarté, ni saut ; `autoEnvois` vide sur la période) alors que
~23 favoris arrivaient et que l'extension (5.817.0) lisait Vinted au moins de 17 h 56 à 18 h 43. À 19 h 18 un message auto part
(« Message envoyé à un favori », sans pseudo) ; à 19 h 19 il lance à la main un lot de 2 (« 0 sur 2 ») : 1 parti à 19 h 20, l'autre
« pas parti » (étape historique, rien écrit), puis la présence dit `attente: onglet` — c'est l'écran « En file ». La notification
« fait » était celle du message AUTO de 19 h 18 (aucune notification de fin ce jour-là) : rien ne disait que d'autres attendaient.
Les journaux de l'agent restent dans le navigateur : la cause exacte du trou n'est pas lisible depuis la base. Dans le code, un
chemin le produit à coup sûr (rouge sur l'ancien code : 0 message en 7 h) : une carte lancée à la main qui ATTEND (onglet, autre
compte, VRM…) reste `actif` sans relire VRM, et `piloteFavorisTick` répondait `occupe` avant même la cloche et VRM.

**Corrigé** :
- `carteRetientAgent` (background.js) : une carte qui attend, ou figée depuis 2 min, est relue chez VRM (lecture de VRM seule) ; lot
  fini ⇒ la carte est close et l'agent repart ; lot vivant ⇒ elle garde la main (jamais deux séries) et l'agent dit SA raison
  (`occupe` + `raison: onglet…` ⇒ l'app montre « aucun onglet Vinted »).
- `signalerArretAuto` ⇒ route `auto_arret` (onglet, session, vérification, pause Vinted, plafond d'actions du jour) : une fois par
  raison, au plus toutes les 30 min ; `arretSerieAuto` (favoris-auto.js) notifie UNE fois si des favoris attendent ; la limite du
  jour, ses horaires et la pause de VRM le font côté serveur. Texte : « Favoris : 3 envoyés · 12 en file » / « limite du jour
  atteinte · reprise 20:15 » (le jour si ce n'est pas aujourd'hui). La limite de l'heure ne notifie pas (elle repart dans l'heure).
- « Fait » (fin de série auto) seulement si rien n'est compté à venir ni posé en file. Chaque « Message envoyé » dit « encore N en
  file » s'il en reste (lot à la main : ses favoris pas partis ; auto : `aVenir` − 1).
- Aucune limite ni défaut changé (15/h, 50 actions/h, 20–60 s, plafond du jour, pause 403/429, arrêt au captcha).
- Preuves : `scripts/audit-favoris-continu.cjs` (vrai background.js, vraie file, 7 h simulées, 18 favoris d'un coup puis un toutes
  les 4 à 9 min : 30 partis, 15 max/heure, ≥ 60 s, plafond 30 tenu, « en file » dit une fois) ; `--prouve` rouge sur la base et sous
  6 mutations. `audit-favoris-fin-push` N8–N10 (vraie route, vrai envoi) ; `audit-favoris-auto-pilote` P5 et `audit-favori-notif` N1
  mis à la règle (rouges sous mutation).
- Geste de Julien : installer l'extension 5.818.0 (il avait la 5.817.0).

## 28 déc. 2026 — L'IA qui répond : seulement SES acheteurs, conversations commencées, « non lu » juste, Activité (lot v18-iarep)
Julien : 1) l'IA ne répond qu'aux acheteurs de SES annonces, jamais quand il achète ; 2) aussi dans une conversation déjà commencée
(par lui à la main, ou plus ancienne) quand le dernier message de l'acheteur attend ; 3) pas de surlignage quand le dernier message est
le nôtre ; 4) un écran Activité clair.
- `<ra-role-regle>` (`raRoleConv`, background.js) : par IDENTITÉ — `current_user_side` de la transaction, sinon l'annonce du fil est
  EXACTEMENT une annonce de SON dressing lu. Acheteur ⇒ rien ; pas su ⇒ aucune réponse, notée UNE fois par question
  (`p:{conv}:{empreinte}`, `etat: 'saute'`, `raison: 'role_pas_su'`, sans `cle` : elle ne bloque pas une réponse le jour où le côté est su).
  La série « Répondre aux messages » garde `raProposer` (« pas_sa_vente »). Gardes inchangées (garde, plafonds, 3–20 min, une à la fois,
  403/429, captcha, interrupteur).
- Conversations commencées : `lireFilsNonLus` relit aussi une conversation déjà LUE sur Vinted qui a bougé depuis notre dernière lecture
  (48 h = `RA_AGE_MAX_MS`), seulement quand « Répondre aux acheteurs » (ou SA série) est allumé ; même budget, non lues d'abord.
  Avant, le fil rangé finissait sur SON message (« dernier_de_moi ») et la réponse de l'acheteur n'était jamais vue.
- Décisions : `pseudo`, `titre`, `photo` (l'article du fil) notés pour l'écran.
- « Non lu » (app) : `dernierDeMoiProuve` / `conversationALire` (src/messagesNonLus.js) — notre message ou notre offre en dernier,
  PROUVÉ par le fil capté ⇒ pas « à lire » ; `entree()` (src/filUnique.js) pose `nonLu: false` quand `deMoi === true` ; chaque compteur
  de Comptabilite.jsx passe par `aLireConv`. Reste sur l'ancienne règle (aucun fil lu à cet endroit) : les compteurs de fond d'App.jsx
  (notifications, `unreadConvs`) et le panneau de l'extension.
- Écran « L'IA » (`?tab=ia`) : « Réponses aux acheteurs » — Va partir · Pas envoyées (et pourquoi) · Envoyées, 7 jours
  (`activiteReponses`, src/ia/journalIa.js). « T'attend » (`rangerDecisionsIa`) compte aussi `role_pas_su`.
- Panneau (vrm-badge.js, pas modifié) : patch proposé pour dire `role_pas_su` dans `motIa9`.
- Coût de l'IA en ligne : compté en base (`ia_compteurs`, `ia_depenses`, `ia_global` en µ€ au tarif borne haute `IA_TARIF`) ; la facture
  exacte se lit dans Google AI Studio / Google Cloud → Facturation du projet de la clé.
- Preuves : audit-v18-echanges R1b R1c R13 M1–M4 (rouges sur le code d'avant et sous mutation), audit-v18-ia-clair R9 R10.
## 28 déc. 2026 — Exclure une personne des favoris par son pseudo (lot exclus)
Julien : « Je veux que l'on puisse exclure des personnes aux favoris, en mettant le pseudo de la personne. »
- Liste : celle des membres exclus (`vrm_crm_exclus`, route `exclure`/`reintegrer` de `api/_lib/ebay-crm.js`, lire-fusionner-réécrire, `withOwner`). Une entrée Vinted peut porter `pseudo` (sans casse, espaces et « @ » retirés) sans numéro ; dès qu'un favori montre ce pseudo avec son numéro de membre, le numéro est posé sur la MÊME entrée (`resoudrePseudoExclu`) et reste l'identité.
- Règle : bloc `<exclusion-membre-regle>` de `api/_lib/ebay-crm-regle.js`, recopié dans `background.js` (`node scripts/audit-exclusion-membre.cjs --recopie`). Aperçu : « Exclu », jamais cochable, hors « à envoyer » ; réservation et file : la tâche sort (« exclu ») ; mode auto : jamais choisie, notée au journal ; extension : le geste et les lots écartent le pseudo ; panneau : un pseudo seul se voit et se réintègre.
- Preuves : `scripts/audit-exclusion-pseudo.cjs` (31 verts ; `--prouve` 11/11 mutations ; `--avant=` l'arbre d'avant : 21 rouges), banc `scripts/bancs/favoris-exclus.cjs` (390/1512, clair/sombre).

- **29 déc. · Favoris : plus jamais de prix mini exigé (Julien, 20 h 33 : « pourquoi il y a un prix minimum dans favoris ? c'est débile … je demande juste que ce soit bien, clair, net, précis »)** : sans prix mini ni règle générale, le message ET l'offre à SA réduction (sur le prix lu de l'annonce) partent — remplace le « ni offre ni message » du 23/27 déc. (`offre_sans_plancher` n'est plus rendu ; `offreFavoriDetail` + `src/favorisPilote/centre.js` `offreDetail`). Un prix mini posé n'est jamais franchi (l'offre y est remontée). Base pas lue ⇒ « pas su », le favori revient. Cause des 117 favoris auto à 0 envoyé (`background.js` `executerMessageFavori`, contrôle `sansPlancherPose` ⇒ `ignore`, tour du pilote fini « refuse » toutes les 3 s). Un favori rendu sans rien écrire n'est plus « Faite » ni dans « Dernières actions » (`favoriRienEcrit`). La baisse par règle garde son plancher. Preuve : `audit-v18-favauto` (12 verts ; 9 rouges sur origin/main) ; `audit-v18-favoris`, `audit-comme-bleam` F6/F8, `audit-favoris-perso` P8 mis à jour.
- **29 déc. · Favoris : l'offre = le prix affiché − SA réduction, sans plancher (Julien, 20 h 44 : « Tu envoies et tu appliques une réduction de 5 % par rapport au prix initial. C'est simplement ça. Il n'y a pas de question de prix minimum ou pas. C'est 5 % par rapport au prix auquel ça s'affichait. Donc le message et le prix. »)** : remplace la ligne précédente (« un prix mini posé n'est jamais franchi ») : `offreFavoriDetail` (background.js) et `offreDetail` (src/favorisPilote/centre.js) ne lisent plus aucun plancher ; plus de saut `sous_prix_mini` au geste ; la garde de prix des offres de favori reçoit `plancher: null` (seul l'écart au prix affiché reste jugé). La baisse par règle garde son plancher. Audits mis à jour en citant la décision : `audit-comme-bleam` F6–F8, F17, F18b ; `audit-favoris-perso` P8 ; `audit-favoris-centre` A2, A4 ; `audit-favoris-demande` A5 ; `audit-favoris-auto-pilote` P6 ; `audit-v18-favoris` 1a–1c.
- **29 déc. · Favoris automatiques : 3 semaines, plus d'« après l'allumage » (Julien, 28 déc. : « je veux pas que l'extension envoie lui-même des messages aux favoris si ces derniers ont plus de 3 semaines, sauf si la personne veut bien dans les paramètres »)** : `AUTO_FAVORI_MAX_MS` = 21 j (avant 72 h, choix d'architecture du 2 nov., jamais le sien), réglage `anciens` (« plus anciens aussi », éteint par défaut, `fenetreFavoriMs`) ; le filtre `allumeLe` est retiré de `trierFavorisAuto`, `compterAVenir` et de la résolution des cibles (`api/_lib/favoris.js`). Rythme inchangé (15/h, SA limite du jour, espacement au hasard, le plus récent d'abord) ; déjà contacté (30 j), exclu, vendu : jamais. Preuve : `audit-v18-favauto` W1–W6 ; `audit-favoris-auto` et `audit-favoris-auto-lots` S6/S11 mis à jour.

- **29 déc. 2026, 20 h 55 UTC · décisions de Julien (carte de question)** — (1) « **Pas de limite du jour** » : les favoris automatiques n'ont plus de plafond de 30 par 24 h (50 au plus, jamais choisi) ; restent 15 par heure, l'espacement au hasard et les plafonds de l'extension (SA cadence, SON plafond du jour dans Paramètres) — `src/favorisAuto.js` `limiteJourAuto` rend `Infinity`. (2) « **Sauter si déjà contacté pour CET article** » : seule une conversation sur CET article avec cette personne (le fil relu, `transaction.item_id`) écarte un favori ; plus « n'importe quel article », plus « contactée ces 30 jours » (`api/_lib/favoris.js`, `api/_lib/favoris-auto.js`, `premierContact` du fond) ; un LOT proposé couvre les autres articles de la personne (`job.lot`, `coupleDejaTraite`). Banc : `scripts/audit-v18-favauto.cjs` J, K.
- **29 déc. 2026 · revue des contresens des favoris** : le robot n'annonce un lot de favoris qu'UNE fois (une attente qui reprend seule, un favori laissé, l'heure rafraîchie ne se redisent plus ; « maintenant » seulement si c'est vrai ; plus de favoris que la limite de l'heure ⇒ « N par heure ») ; la fin ne prête plus « déjà contactés ou plus en vente » à tous ; les attentes du serveur (`AUTO_ATTENTES`) ne sont plus comptées « laissés » ; le lot d'un favori = somme − SON taux, sans plancher ; un refus inconnu du lot n'est plus « quota » (le message seul part, une lecture ratée attend 1 min) ; l'onglet de travail n'est rechargé par un favori automatique qu'une fois par 10 min. Banc : `audit-v18-favauto.cjs` N, Q, L.
