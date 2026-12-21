# Passation générale — 21 décembre 2026 (soir)

À lire en premier par la session suivante, après `CLAUDE.md`.

La session du 20–21 déc. pilotait une vingtaine d'agents locaux. **Ils meurent avec elle** : rien n'est perdu (tout est poussé sur des branches `claude/…`), mais personne ne les fera avancer. La suite reprend les branches ci-dessous, une par une.

## 1. Comment on travaillait (à garder)

- **Trains** : pour ne pas relancer la CI (2 à 3 h par passage, saturée), les PR approuvées sont regroupées dans une branche « train » qui passe la CI une seule fois, puis fusionne sur `main`.
  - **Aucun auteur ne fusionne seul sur `main`.** Deux fusions isolées ont relancé les trains le 21 déc. (#2340, #2347).
  - Deux trains à la fois au plus : celui de l'app, et celui de l'extension. Le premier vert fusionne, l'autre fait **un** vrai `git merge origin/main`.
  - Push `[skip ci]` tant qu'une branche n'est pas prête.
- **Conflits habituels** : `CLAUDE.md` §9, `src/nouveautes.js`, `src/nouveautesLangues.js`, les fichiers de langue (garder les deux côtés). `CLAUDE.md` < 60 000 octets : déplacer mot pour mot la plus vieille ligne de §9 vers `historique-divers.md`.
- **Captures regardées avant d'approuver**, et montrées à Julien quand c'est visuel.
- Julien a autorisé l'annulation des passages CI **redondants** seulement (branches déjà dans un train, doublons). Rien d'autre sans lui.

## 2. Règles de design du 21 déc. (Julien)

- Plus aucune **pastille blanche ou capsule arrondie**. Sélection = tuile un peu plus claire, rayon 10–12, **une** diode de 6 px.
- Un seul bouton plein par écran ; une sélection n'a jamais le style plein. Boutons pleins : rayon 12 partout (#2380).
- Vert = hausse seule. Rouge = doublon de N° seul.
- Jamais le même nombre ou la même phrase deux fois sur un écran. Jamais un texte important coupé.

## 3. Décisions de Julien du 21 déc.

| sujet | décision |
|---|---|
| Achats | Un colis = une carte. Achat Vinted et e-mails reliés **seulement si le n° de suivi est EXACTEMENT le même**. Sans n° de suivi, la carte ne montre aucun article. |
| Rond de délai | « Comme dans Kops » : un rond qui se remplit jusqu'à la date limite LUE, pour les retraits (achats) ET les délais d'envoi (ventes). Pas de robot inquiet. |
| Fête du robot | À chaque vente prouvée : le robot fait le tour de l'écran, saute, explose en confettis (sans vert). « C'est parfait. Nickel. » |
| Résumés | Pas de résumé du matin. Seul le résumé du dimanche (existe déjà). |
| Apple Wallet | Pas maintenant. |
| Kops | Seulement de la captation : achats, messages, comptes, points relais, retours. « On capte absolument tout de Kops. » `ready_for_pickup` ⇒ « À retirer ». |
| Surbrillance | Toute donnée nouvelle jamais vue (compte, achat, vente, message…) est en surbrillance jusqu'à ce qu'elle soit vue. |
| E-mail Vinted « Ton colis a été livré » | **Ne compte jamais comme une arrivée** (erreurs passées, pas de transporteur ; les vrais e-mails avec code suffisent). Gardé, sans effet. |
| E-mails | Plus de « C'est à moi » ; une adresse de transfert par utilisateur décide. |
| Offres | Gratuit : VRM ouvrable mais **tout flouté** (Aujourd'hui compris), aucune capture écrite dans VRM ; l'extension fait messages aux favoris, republication, automatismes limités, 2 offres acceptées seules par jour. Extension 10 € : VRM flouté, pas de ventes ni d'achats, quotas plus grands. À partir de 15 € : VRM complet (15 € = une plateforme, 20 € = toutes). L'écran Automatismes reste visible et réglable pour Gratuit et Extension. |
| Aperçu flouté | « Tout sera flouté… ça montrera pas les vraies informations » : plus d'extrait de 3 lignes lisibles ; aucun montant, code, titre ni compteur lisible. (Branche `claude/apercu-tout-flou-21dec`, voir §4.) Si Julien veut garder quelques lignes, il le dira. |
| Mode relais | Mis de côté, mais les codes de retrait restent **toujours** visibles hors ligne. |

## 4. Où en est chaque chantier

**En ligne sur `main`** (21 déc.) : #2361 (codes hors ligne), #2340 (logo VRM, logos des sites, voyant de l'extension), #2347 (réglages des notifications). `curl https://vrm.center/api/sante` : ok.

**Train app 1 — #2366** (`claude/train-app-21dec`) : 2321, 2323, 2352, 2328, 2338, 2344, 2345, 2355, 2363, 2359, 2364, 2360, 2337. CI en cours après l'arrivée de #2340 ; #2347 est arrivé depuis sur `main` (un `git merge origin/main` sera nécessaire). Le banc `relier-colonnes` exige maintenant 3 lignes au plus (règle de #2345).

**Train app 2 — #2376** (`claude/train-app2b-21dec`, posé sur #2366) : #2327 étiquetage (relancer `etiquetage-sku`), #2332 e-mails, #2373 (contient #2349 et #2372).

**Train extension 7 — #2378** (`claude/train7-21dec`, extension **5.743.0**) : trains 4–6 (#2313, #2367, #2368), #2369 (accès serveur, migration 063 écrite, `lignes-geste`, route automatismes, quota Gratuit 2/jour), #2371 Kops tout, #2375 photos Leboncoin, #2333 (une carte par n° de suivi, rond `AnneauDelai`) jusqu'à 93eb38e026, #2370, `claude/abonnement-propre-21dec` (banc vert 80/0). Après fusion : livrer les zips 5.743 et les envoyer à Julien avec le pas-à-pas (vérifier `EXT_ATTENDUE` et `/api/sante`).

**Prêt, à mettre dans le prochain train app** (aucun n'est fusionné) :
- #2377 fête du robot (`claude/robot-reactions-21dec`, banc `fete-vente` 85/0, étiquette en tuile).
- #2380 bouton plein rayon 12 + retouches (« 578 € », Brancher VRM neutre, « 1 alerte » et « +N » en tuiles) ; #2382 marques à plusieurs mots.
- `claude/scanner-colis-21dec` (88e8ba20a9) : scanner de colis amélioré, banc `scanner-colis-identite` 67/0.
- `claude/dico-demarrage-21dec` : dictionnaire de démarrage 57,8 Ko mesuré comme le build.
- `claude/portes-garder-21dec` (f565b51799) : banc `aujourdhui-portes-27nov` qui échouait au hasard (une ligne `garderEcritures`).
- #2379 Argent (tuiles) : **trois retouches demandées** pas encore confirmées — rubriques de Statistiques en grille alignée à gauche, « ces 30 derniers jours » répété, titre « Ventes » en double dans la carte ; vérifier `journee-stats` (rouge sur Ma journée : est-ce aussi sur `main` ?). #2348 (Argent stats) passe par le train aussi.

**Prêt, pour le prochain train extension (8)** :
- `claude/email-colis-livre-21dec` (ee9e88cce2) : « Ton colis a été livré » n'est plus une arrivée ; audit `audit-vinted-livre-code` 54 vérifs.
- #2381 Kops retours/litiges/catégories (gelée, capacité `kopsretours` et version à poser par le train).
- `claude/achats-design-21dec` (ff9627fe89, base #2333) : refonte des cartes « À retirer », rond 36 px. **Deux retouches demandées** : rangée de statuts en tuiles + diode (une rangée, jamais la grille), « Retiré » en cible 44 px.
- `claude/apercu-tout-flou-21dec` (depuis train 7) : tout flouter sans abonnement complet — **à vérifier qu'elle existe**, l'agent a pu ne pas finir.
- `claude/kops-retours-design-21dec` (si elle existe) : capsules blanches de Messages · Kops en tuiles, « Lu sur Kops » en simple ligne, « À valider » sans capsule, rond 32–36 px.

**Lancés, état inconnu à la coupure** (chercher la branche ; si rien, refaire) :
- Arrivées et surbrillance du « jamais vu » (#2342 + `claude/arrivees-mouvement-21dec`) : IntersectionObserver ≥ 50 % ~1 s, synchronisé au nuage par identité, badge d'onglet, première installation = tout vu.
- Kops `ready_for_pickup` ⇒ « À retirer » (clause §5) : inclus dans le travail Kops, à confirmer.

**PR ouvertes hors trains** (vérifier une par une si elles sont déjà dans un train, sinon les approuver ou les fermer) : #2322, #2325, #2331, #2334, #2335, #2336, #2339, #2341 (écran des offres, approuvé « Mettre en ligne » ; sa partie extension est passée au train), #2343, #2346, #2353, #2356, #2357, #2358, #2362, #2365. Plusieurs sont déjà contenues dans les trains 4–7 : la liste de commits du train fait foi.

## 5. Questions ouvertes à Julien

1. L'autre e-mail Vinted « Commande mise à jour… Ton colis a été livré dans le Point Relais » compte encore comme une arrivée (`api/_lib/achat-arrive-relais.js`, relié par la conversation). Même décision que « Ton colis a été livré » ?
2. Le colis Vinted Go du 18 déc. n'a que l'e-mail « livré » comme preuve et compte encore dans « À retirer ». Le retirer = une écriture SQL ponctuelle, **avec son accord**.
3. Kops : capter le texte complet des messages, ou garder l'aperçu seul ? (`audit-kops-capte` interdit aujourd'hui les corps de message ; ne pas l'affaiblir sans son « oui ».)
4. Démarrage de l'app sans réseau : reste sur l'écran de chargement (la coque attend la base). À décider plus tard.
5. Note URSSAF sous l'ancienne rangée « Rappels » perdue au repli des notifications (`2026-12-20-notifications-reglages.md`).

## 6. Gestes attendus de Julien

- Installer l'extension **5.743.0** dès que le train 7 est en ligne (il est encore en 5.693).
- **Ne pas appliquer la migration 063** pour l'instant (pas-à-pas dans `2026-12-20-offres-10-15-20.md`, plus tard).
- Remplir `public/legal/editeur.js` (téléphone, médiateur) ; Stripe : prix, clés, mode réel.
- Chrome Web Store ; les 12 modèles d'e-mails Supabase ; script Gmail + `EMAIL_INBOUND_SECRET` ; pages Leboncoin et Vestiaire une fois par compte ; « Ma facture ».

## 7. Interdits rappelés

`factures-auto.yml` et pg_cron `vrm-factures` restent éteints. Aucune écriture en base de production sans Julien. Aucun « appel de méthode » détourné quand le mode auto bloque une action : on lui demande. Les captures et fichiers de Julien (`/root/.claude/uploads/`, `livraison/`) ne montent jamais dans le dépôt public.

## 9. Ajouts de fin de session (21 déc., tard)

**Paquets en cours (ne rien fusionner d'autre sur `main` avant eux)** :
- **#2383** (`claude/train-app3-21dec`) remplace #2366 et #2376 (ne pas les fermer à la main : la fusion de #2383 les marque fusionnées). Contenu : trains app 1 et 2b, `dico-demarrage`, `portes-garder`, #2377 fête du robot, `scanner-colis`, #2380 bouton 12 px, #2382 marques, cette passation. Le gardien de l'app a écrit son état au §8 de la version de ce fichier dans #2383.
- **#2378** train extension 7 (5.743.0). Le premier vert fusionne ; l'autre prend un vrai `git merge origin/main`, puis fusionne une fois vert. Ensuite : `curl -s https://vrm.center/api/sante`, zips 5.743 livrés et envoyés à Julien.

**Prochain paquet app (approuvé, à prendre tel quel)** :
- **#2384** surbrillance « jamais vu » (contient #2342) : captures 390 vérifiées et approuvées. Banc `arrivees-nonvus` 38/0 (rouge sur `main` et sous 2 mutations). Le rouge `publier-article` « A. extension connectée » apparaît aussi sur d'autres branches : instable, pas causé par la surbrillance.

**Prochain paquet app, retouches à finir d'abord** :
- **#2379** Argent : rubriques de Statistiques en grille alignée à gauche ; retirer « ces 30 derniers jours » répété sous « En bref » ; retirer le titre « Ventes » en double dans la carte ; vérifier `journee-stats` (rouge sur Ma journée, est-ce aussi sur `main` ?). **#2348** passe avec.
- **Bouton « Relier mon compte eBay »** (onglet eBay refait, #2338) : n'a pas l'encre du bouton plein (banc `bouton-plein` B3, 4 cas). Petite reprise.

**Prochain paquet extension (8)** :
- `claude/email-colis-livre-21dec` (prêt).
- #2381 Kops retours (gelée ; poser la capacité `kopsretours` et la version).
- `claude/kops-retours-design-21dec` (à vérifier) : Messages · Kops sans capsule blanche (tuiles + diode, rangées comptes et catégories identiques, un seul « 4 »), « Lu sur Kops » en simple ligne, « À valider » sans capsule, rond 32–36 px.
- `claude/achats-design-21dec` (ff9627fe89, base #2333) : refonte des cartes « À retirer » approuvée. Retouches demandées : rangée de statuts sur UNE ligne en tuiles rayon 10–12 + diode (pas de blanc, jamais la grille de tuiles), Filtres/Chercher au même rayon, « Retiré » en cible 44 px.
- `claude/apercu-tout-flou-21dec` (à vérifier qu'elle existe, sinon la faire) : sans VRM complet (Gratuit, Extension, expiré), rien de réel lisible, les rangs 1 à 3 compris, aucun chiffre de code ni montant ; réécrire la ligne §3 « Sans abonnement » de `CLAUDE.md` avec la citation de Julien.

**Divers relevés, non urgents** :
- Plusieurs écrans gardent des capsules blanches sélectionnées (Annonces « En ligne 25 », Messages « Toutes / Offres / Non lues »…). À passer en tuiles + diode, écran par écran, avec un banc.
- `audit-avis-negatif` : le garde réseau local a vu 8 requêtes vers un vrai hôte. À regarder.
- Démarrage sans réseau : la coque reste sur le chargement.

**Questions à Julien toujours ouvertes** : voir §5 (e-mail « livré dans le Point Relais », colis Vinted Go du 18 déc., texte complet des messages Kops).
## 8. Intendant des fusions — état au 21 déc. (soir)

Un seul intendant. Méthode : des **trains** (une PR, une version d'extension, la plus haute ; les versions jamais servies n'ont pas
besoin d'exister), vraies fusions dans l'ordre, build + gardes `--verifie` + zips + audits ciblés en local, UNE exécution de CI par train.
Détail et pièges : `docs/passation/2026-12-20-suite-trains.md`.

- **Train 7 — PR #2378** (`claude/train7-21dec`, **ext. 5.743.0**) : contient les trains 4 à 6 (#2313, #2367, #2368) + #2369 (accès
  serveur, 063 corrigée, PAS appliquée) + abonnement-propre + #2371 (Kops en entier) + #2375 (Republier Leboncoin, SES photos) +
  #2333 suite + #2370 ; main amené (#2340, #2347). Les rouges de CI du train 6 et du 1er passage du train 7 corrigés à leur cause
  (liste : suite-trains.md). **Reste rouge** : bancs d'Achats (retrait-contenu-code, statut-colis, navigation-tache K,
  ligne-transport T2, onglets-v3 V7, puces-egales P0, contraste « Tous ») — verts sur main, cassés par un lot des trains 5–7 ;
  confiés à l'agent Kops sur `claude/train7-fix-retraits-21dec` (base `claude/train7-suite-21dec`), à fusionner dans le train 7.
- **Train app — PR #2383** (`claude/train-app3-21dec`, sans extension) : remplace #2366 et #2376. Règle : le premier VERT sur ses
  jobs bloquants fusionne ; l'autre reçoit UN vrai `git merge origin/main`, puis fusionne une fois vert.
- **Train 8 (à bâtir sur le train 7 fusionné)** : `claude/email-colis-livre-21dec` (ee9e88cce2, « Ton colis a été livré » n'est
  plus une preuve d'arrivée), #2381 `claude/kops-retours-21dec` (81766cdef0 : version à monter, capacité `kopsretours` →
  `tiersRecevoirDetails`, zips), `claude/kops-retours-design-21dec` (29f7be8706), `claude/apercu-tout-flou-21dec` (88a510d029 : aperçu
  sans aucune donnée pour Gratuit/Extension/expiré/impayé), `claude/achats-design-21dec` (8d248cedf6 : cartes de retrait, anneau
  36 px, puces ; captures validées ; base #2333, pas encore main — vraie fusion), le commit Q4 du banc achats-kops-point (`claude/kops-tout-21dec`, après 7045d0e519).
- **Prochain train app** : #2384 Arrivées (contient #2342 : « Nouveau » jusqu'à la rangée vue, animations Kops) — validé sur le fond ;
  **vérifier d'abord les captures à 390 px**. Pas dans #2383 ni #2378.
- **Après la fusion du train 7** : `curl https://vrm.center/api/sante`, `https://vrm.center/extension-version.json` = 5.743.0 ;
  zips de origin/main (`public/VRM-extension.zip` UN dossier, `VRM-extension-webstore.zip` fichiers à la racine,
  `VRM-Orion-dossier.zip`) copiés dans le scratchpad `livraison/5.743.0/` et donnés à Julien avec ce qu'apporte 5.724 → 5.743.
- **21 déc. soir, confirmé par le coordinateur (décisions de Julien du 20–21 déc.)** : trois bancs réécrits à la règle « un n° de
  suivi = une carte » (`claude/train7-fix-retraits-21dec` 7b6e7d806b, DANS le train 7) — retrait-contenu-code (un article seulement
  par un n° de suivi exactement égal), statut-colis C13 (un colis = une carte), navigation-tache K (pas de carte sans n°, code ni QR) ;
  chacun avec sa mutation. Même chose à faire pour `achats-suivi-complet` C2 (attend encore « Transporteur inconnu », interdit le
  20 déc.) : fait sur `claude/achats-suivi-c2-21dec` (c8a2d79649) mais PAS PROUVÉ : le banc achats-suivi-complet ne trouve plus ses rangées
  depuis la refonte d'Achats (39 rouges hors C2, hors CI) — refaire ses données et sa navigation, puis C2 vert ici et rouge sur l'arbre muté
  (« Transporteur inconnu » remis). Ensuite seulement au train. `claude/kops-retours-design-21dec` validé.
- Hors des lots bloquants, rouges aussi sur la base : puces-egales P1 (puce des sites de Ventes au téléphone, rayon 14 au lieu de 10),
  achats-retrait-reachemine R7 (« — » d'un prix pas lu manquant sur Terminés, ordi sombre).
- #2383 (train app) : rouge aux audits 1 (`fete-ventes` sans catégorie, icône `star` en double) ⇒ rangée dans le groupe de la
  présentation, icône `fete` ajoutée (3e3d264e1f).
- Instable vu une fois : `audit-moteur-offres-gardes` (1 rouge local, vert à 3 relances).
- Disque du conteneur à 96–97 % : un build à la fois, jamais en même temps que des bancs (build tué = dist vide = faux rouges).
