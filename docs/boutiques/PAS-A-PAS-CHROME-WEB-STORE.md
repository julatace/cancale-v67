# Publier l’extension VRM sur le Chrome Web Store — le pas à pas

> Pour Julien. Fichier fabriqué par `python3 -I scripts/pas-a-pas-chrome-web-store.py` le 24 déc. 2026, extension **5.803.0**.
> Les textes à coller viennent de `docs/web-store/fiche-*.md` (vérifiés par `audit-web-store.cjs`). Ne les retouche pas ici :
> demande à une session Claude de changer la fiche, puis de relancer ce script.
> Rien n’a été envoyé à Google. Rien ne peut l’être sans toi : le compte est à ton nom.

**Ce que ça change** : installée depuis la boutique, l’extension **se met à jour toute seule** chez toi et chez tes
clients. Plus de zip à remplacer à chaque version (sauf sur iPhone, voir étape 14).

**Temps** : 1 heure la première fois. Ensuite, Google examine : quelques jours, parfois 2 à 3 semaines la première fois.

**Comment lire ce document** : chaque bloc gris est à copier **en entier** (triple-clic ou bouton « copier »), puis à
coller dans la case nommée juste au-dessus. Les images sont dans le dossier `docs/web-store/images/` du dépôt (sur
GitHub : ouvre l’image, puis « Download »).

---

## Étape 0 — Avant de commencer (10 minutes)

1. Vérifie que la page de confidentialité est **en ligne et à jour** : ouvre https://vrm.center/legal/extension.html.
   - Tu dois lire « Dernière mise à jour : 24 décembre 2026 », ton nom d’éditeur et ton e-mail de contact.
   - Aucun « à compléter » surligné.
   - Si la date est plus ancienne : la nouvelle version (branche `claude/cws-dossier-24dec`) n’est pas encore en
     production. Demande à une session Claude de la fusionner, puis recommence cette vérification.
2. Allume la **validation en deux étapes** sur le compte Google que tu vas utiliser :
   https://myaccount.google.com/security → « Validation en deux étapes ». Google l’exige.
3. Crée un **compte VRM pour la personne de Google qui examine** (elle doit pouvoir se connecter) :
   1. Une adresse e-mail réservée à ça (par exemple un alias Gmail : `tonadresse+google@gmail.com`).
   2. Sur https://vrm.center → « Créer un compte » avec cette adresse et un mot de passe neuf (12 caractères ou plus).
   3. Confirme l’e-mail. Ne relie **aucun** de tes comptes Vinted dessus. Il reste vide, c’est voulu.
   4. Garde l’adresse et le mot de passe sous la main (étape 9). Ne les écris jamais dans le dépôt (il est public).
4. Télécharge le paquet : **https://vrm.center/VRM-extension-webstore.zip**. Ne l’ouvre pas, ne le dézippe pas.
   ⚠️ **Pas** `VRM-extension.zip` : celui-là a un dossier autour, Google le refuse.

## Étape 1 — Créer le compte développeur (une seule fois, 5 $)

1. Ouvre **https://chrome.google.com/webstore/devconsole** avec le compte Google que tu garderas.
   On ne change pas de compte ensuite sans tout republier.
2. Lis le contrat, coche « J’accepte », clique **Accepter et continuer**.
3. Paye **5 $** par carte. Une seule fois, pas d’abonnement.
4. Tu arrives sur le tableau de bord. Ouvre l’onglet **Compte** (menu de gauche).

## Étape 2 — Remplir le compte et vérifier l’e-mail

1. **Nom de l’éditeur** : `VRM`.
2. **Adresse e-mail de contact** : celle de `src/contact.js` (la même que sur la page de confidentialité).
3. Clique **Enregistrer**. Google envoie un e-mail à cette adresse.
4. Ouvre cet e-mail et **clique le lien de vérification**. Sans ce clic, le bouton « Envoyer pour examen » reste gris.
5. **Statut de commerçant** (*Trader*) : VRM est vendu par abonnement, donc choisis **« Je suis un commerçant »**.
   Remplis nom, adresse, téléphone, e-mail : les mêmes que dans `public/legal/editeur.js`.
   ⚠️ Google les **affiche publiquement** sur la fiche (règle européenne). C’est normal.
6. **Enregistrer**.

## Étape 3 — Envoyer le paquet

1. En haut à droite : **+ Nouvel élément**.
2. Choisis le fichier **`VRM-extension-webstore.zip`** (étape 0.4) → **Importer**.
3. La fiche s’ouvre. En haut, un **identifiant de 32 lettres** : note-le quelque part.
4. Le nom « VRM — outil du revendeur » et le résumé viennent du paquet. Tu ne les tapes pas.
5. Un message rouge parle du « manifest » ? Arrête-toi. Copie le message mot pour mot à une session Claude.

## Étape 4 — Onglet « Fiche Play Store » (*Store listing*), en français

Le nom et le résumé affichés (lus dans le paquet, rien à taper) :
- Nom : `VRM — outil du revendeur`
- Résumé : `Relie tes comptes Vinted et eBay à VRM : annonces, ventes, colis et bordereaux, depuis ton navigateur.`

1. Case **Description** : colle ce bloc.

```text
VRM est l'outil de gestion des revendeurs de seconde main (https://vrm.center). Cette extension relie l'app VRM à tes propres comptes Vinted, et à tes comptes eBay si tu l'autorises, depuis ton navigateur : tu n'as plus rien à recopier.

Pour qui : les vendeurs de seconde main qui tiennent un ou plusieurs comptes Vinted ou eBay et veulent leurs ventes, leurs colis et leurs chiffres au même endroit.

Ce qu'elle fait pour toi
• Elle range dans ton espace VRM ce que Vinted affiche déjà sur ta propre activité quand tu l'ouvres : annonces, ventes, achats, messages, offres, soldes, bordereaux.
• Elle récupère les bordereaux d'expédition de tes ventes, prêts à imprimer avec le numéro de rangement de l'article.
• Elle relève les codes de retrait de tes colis et leur statut chez le transporteur.
• Sur ton clic dans VRM : republier ou modifier une annonce Vinted, baisser ou remettre un prix, masquer ou afficher une annonce, poser le mode vacances, répondre à un message, accepter, refuser ou faire une offre, générer un bordereau.
• eBay (accès facultatif, demandé seulement quand tu touches « Autoriser ») : préparer une annonce depuis VRM et récupérer l'étiquette d'expédition d'une vente, déjà payée par l'acheteur.
• Seulement si tu les allumes dans VRM (éteintes par défaut) : accepter les offres Vinted au-dessus du prix minimum que tu as fixé, répondre aux offres par paliers sans jamais descendre sous ton plancher, baisser un prix selon TA règle après quelques jours sans vente, masquer sur Vinted une annonce dont la vente est prouvée sur un autre site, envoyer ton message aux personnes qui mettent ton annonce en favori.
• Pour certains gestes (republier, remplir le formulaire d'une annonce), elle clique elle-même dans la page du site, à ta demande et sous tes yeux. Pendant qu'elle agit pour toi sur le site, un écran l'indique, avec « Tout arrêter ».

Ses garde-fous
• Elle n'agit qu'au nom du compte connecté dans l'onglet, jamais d'un autre.
• Au plus 50 actions par heure et par compte (réglage par défaut), une requête à la fois ; elle s'arrête quand le site demande une pause, et net à la première vérification anti-robot.
• Elle ne lit jamais le mot de passe de tes comptes de revente ni ton historique de navigation.
• Ce qu'elle lit part uniquement dans TON compte VRM. Rien n'est vendu, rien ne sert à la publicité.

Il faut un compte VRM (vrm.center). Une offre gratuite permet d'utiliser l'extension sur un compte Vinted ; les offres payantes, ce qu'elles ouvrent et leurs prix sont sur https://vrm.center/tarifs. Leboncoin et Vestiaire Collective ne sont pas encore ouverts : sans un accès que tu accordes toi-même, l'extension n'y lit et n'y fait rien. Détail de ce que l'extension lit et envoie : https://vrm.center/legal/extension.html

VRM est un outil indépendant, ni affilié ni approuvé par Vinted, eBay, Leboncoin ou Vestiaire Collective.
```

2. **Catégorie** : « Outils » (*Tools*). Si elle n’existe pas : « Flux de travail et planification » (*Workflow & Planning*).
   Jamais « Shopping ».
3. **Langue** : Français.
4. **Icône de la fiche** (128 × 128) : `docs/web-store/images/icone-128.png`.
5. **Captures d’écran** (1280 × 800), dans cet ordre :
   1. `docs/web-store/images/capture-1-journee.png`
   2. `docs/web-store/images/capture-2-ventes.png`
   3. `docs/web-store/images/capture-3-garage.png`
   4. `docs/web-store/images/capture-4-annonces.png`
   5. `docs/web-store/images/capture-5-extension.png`
6. **Petite tuile promotionnelle** (440 × 280, obligatoire) : `docs/web-store/images/tuile-440x280.png`.
7. **Tuile « marquee »** (1400 × 560, facultative) : `docs/web-store/images/tuile-1400x560.png`.
8. **Site officiel** : `https://vrm.center`.
9. **URL d’assistance** : `https://vrm.center` (ou ton e-mail de contact si la case demande un e-mail).
10. **Contenu pour adultes** : Non.
11. Clique **Enregistrer le brouillon** (en haut).

Toutes les images sont faites avec des **données inventées** (mode exemple, mention « Données d’exemple » en bas).

## Étape 5 — Les 4 autres langues

Le paquet porte déjà le nom et le résumé en anglais, espagnol, italien et allemand. Pour chaque langue :

1. Toujours dans « Fiche Play Store », en haut : menu de la langue → **Ajouter une langue** → choisis-la.
2. Colle SA description (blocs plus bas, « Annexe — descriptions »).
3. Téléverse SES 5 captures et SES 2 tuiles (même ordre qu’en français, fichiers préfixés) :

| langue | captures, dans l’ordre | tuiles |
|---|---|---|
| Anglais (English) | `en-capture-1-journee.png` … `en-capture-5-extension.png` | `en-tuile-440x280.png`, `en-tuile-1400x560.png` |
| Espagnol (Español) | `es-capture-1-journee.png` … `es-capture-5-extension.png` | `es-tuile-440x280.png`, `es-tuile-1400x560.png` |
| Italien (Italiano) | `it-capture-1-journee.png` … `it-capture-5-extension.png` | `it-tuile-440x280.png`, `it-tuile-1400x560.png` |
| Allemand (Deutsch) | `de-capture-1-journee.png` … `de-capture-5-extension.png` | `de-tuile-440x280.png`, `de-tuile-1400x560.png` |

4. L’icône est la même. **Enregistrer le brouillon** après chaque langue.

L’app VRM reste en français : chaque description étrangère le dit.

## Étape 6 — Onglet « Pratiques de confidentialité » (*Privacy practices*)

Cet onglet est **le même pour toutes les langues** : colle le français.

1. Case **Objectif unique** (*Single purpose*) :

```text
Relier les propres comptes de revente de l'utilisateur (Vinted ; eBay seulement sur son autorisation facultative) à son espace VRM : ranger dans VRM son activité de vente lue sur ces sites, et exécuter sur ces comptes les actions de vente qu'il commande depuis VRM.
```

2. **Une case par autorisation** (11). Colle dans chaque case le bloc qui porte son nom :

**`cookies`**

```text
Lire les cookies de session de Vinted (access_token_web, refresh_token_web, anon_id) pour savoir quel compte Vinted est connecté et n'agir qu'au nom de celui-là ; ces jetons ne sont rangés dans l'espace VRM de l'utilisateur, pour exécuter les actions qu'il commande, qu'après son accord explicite (écran « Accepter / Refuser » de l'extension ; refus ⇒ rien ne part et les jetons déjà rangés sont effacés). Aucun autre cookie n'est lu.
```

**`storage`**

```text
Garder l'état de l'extension entre deux réveils du service worker : session VRM, compteurs du plafond d'actions par heure, commandes en attente, dates des tâches.
```

**`unlimitedStorage`**

```text
Ne jamais perdre cet état parce que le stockage local de 10 Mo serait plein : une écriture refusée ferait oublier une pause ou un plafond de sécurité. Rien n'est envoyé ailleurs pour autant.
```

**`alarms`**

```text
Relancer les tâches périodiques : relève des comptes (toutes les 10 à 20 minutes), photos en attente, renouvellement de la session VRM.
```

**`scripting`**

```text
Exécuter, dans l'onglet Vinted, Leboncoin ou Vestiaire Collective déjà ouvert par l'utilisateur, les lectures et les actions qu'il commande, depuis la page elle-même (même origine, mêmes cookies). Seuls des fichiers et des fonctions du paquet sont exécutés. Pour Leboncoin et Vestiaire Collective, accès facultatifs : leurs scripts de page sont enregistrés (chrome.scripting.registerContentScripts) seulement une fois l'accès accordé par l'utilisateur, et retirés s'il le reprend.
```

**`tabs`**

```text
Retrouver l'onglet du site ou de VRM déjà ouvert, ouvrir la page utile (VRM, dépôt d'annonce) quand l'utilisateur le demande, et dire à VRM quels sites de revente sont ouverts dans ce navigateur (oui ou non, sans leur adresse) ; l'adresse des onglets n'est ni gardée ni envoyée.
```

**`downloads`**

```text
Reconnaître le PDF d'un bordereau d'expédition que l'utilisateur télécharge depuis Vinted, pour le ranger avec la vente, et enregistrer les fichiers qu'il demande lui-même (bordereaux PDF, sauvegarde de ses réglages) ; tout autre téléchargement est ignoré.
```

**`contextMenus`**

```text
Ajouter au clic droit sur l'icône de l'extension les entrées « Connexion à VRM » et « État de l'extension ». Aucun autre menu, aucune lecture de page.
```

**`power`**

```text
Garder l'ordinateur éveillé (l'écran peut s'éteindre) seulement tant qu'une automatisation que l'utilisateur a lui-même allumée est en marche et que son réglage « Garde l'ordinateur éveillé » est allumé ; relâché sinon.
```

**`notifications`**

```text
Prévenir l'utilisateur sur son ordinateur d'un évènement sur SES comptes ou SES automatismes : une automatisation qu'il a allumée s'arrête (avec la raison), un geste bloqué par sa garde de prix, une réponse à un acheteur prête à relire, un accès facultatif à accorder pour un outil qu'il utilise ; un clic ouvre VRM ou le panneau de l'extension. Aucune publicité, aucun autre usage.
```

**`offscreen`**

```text
Ouvrir un document invisible de l'extension pour utiliser le modèle de langue intégré à Chrome (sur l'appareil) quand le service worker ne l'expose pas : rédiger une réponse à un acheteur, si le vendeur l'a activé et que son offre la comprend. Aucune page web chargée, rien d'envoyé ailleurs.
```

3. Case **Autorisation d’hôte** (*Host permission*, une seule case) : colle ce bloc (984 caractères).

```text
Vinted (vinted.fr, .com, .it, .de, .be, .nl, .es, .pt, .at, .lu, .ie, .fi, .sk, .lt, .gr, .hr) : ses comptes Vinted, pour lire son activité et exécuter ses actions. vinted.net : photos de ses annonces. amazonaws.com : bordereaux PDF de Vinted servis depuis Amazon S3. mondialrelay.fr, mondialrelay.be, ws.chronopost.fr, carrier.vintedgo.com : statut public des colis qu'il attend (12 lectures/h au plus) ; pages de suivi chronopost.fr et vintedgo.com : seulement le n° dans l'adresse. vrm.center : l'app VRM qui commande l'extension (données seulement, aucun code). lgonxzrzjcqthjtbdpzo.supabase.co : la base VRM où son espace est rangé (UE). Facultatifs, demandés seulement sur son « Autoriser » et rendus quand il éteint : eBay (ebay.fr, .com, .de, .it, .es, i.ebayimg.com) pour préparer une annonce et récupérer l'étiquette d'une vente ; Leboncoin et Vestiaire Collective (pas encore ouverts) ; getkops.com, kops.gg, v-tools.com, souk.to pour lire ses achats sur son outil d'achat.
```

   Si la case accepte un texte plus long, tu peux coller à la place la version détaillée, une ligne par site
   (3804 caractères) :

```text
https://*.vinted.fr/*, https://*.vinted.com/*, https://*.vinted.it/*, https://*.vinted.de/*, https://*.vinted.be/*, https://*.vinted.nl/*, https://*.vinted.es/*, https://*.vinted.pt/*, https://*.vinted.at/*, https://*.vinted.lu/*, https://*.vinted.ie/*, https://*.vinted.fi/*, https://*.vinted.sk/*, https://*.vinted.lt/*, https://*.vinted.gr/*, https://*.vinted.hr/* — Les comptes Vinted de l'utilisateur : lire son activité, exécuter ses actions. Seuls les pays Vinted en euros (plus vinted.com) : une autre monnaie n'est jamais lue ni convertie.
https://*.vinted.net/* — Les photos de ses annonces Vinted (serveur d'images de Vinted), pour les joindre à la même annonce sur un autre site.
https://*.amazonaws.com/* — Les bordereaux PDF de Vinted et de Vestiaire Collective sont servis par un stockage Amazon S3 ; l'extension les télécharge pour les ranger avec la vente.
facultatif (optional_host_permissions) : https://*.leboncoin.fr/* — Les comptes Leboncoin de l'utilisateur. Pas demandé à l'installation : seulement quand l'utilisateur touche « Autoriser » dans l'extension ; sans cet accès, rien n'est lu ni fait sur ce site.
facultatif (optional_host_permissions) : https://*.ebay.fr/*, https://*.ebay.com/*, https://*.ebay.de/*, https://*.ebay.it/*, https://*.ebay.es/* — Les comptes eBay de l'utilisateur : préparer une annonce depuis VRM, récupérer l'étiquette d'une vente. eBay.de, eBay.it et eBay.es : seulement récupérer l'étiquette d'expédition déjà payée par l'acheteur d'une vente sur ce site (jamais un achat d'étiquette). Pas demandé à l'installation : seulement quand l'utilisateur touche « Autoriser » dans l'extension ; sans cet accès, rien n'est lu ni fait sur ce site.
facultatif (optional_host_permissions) : https://i.ebayimg.com/* — Les photos publiques de SES annonces eBay : seulement l'empreinte d'une photo (jamais l'image, sans cookie), pour reconnaître la même photo qu'une annonce Vinted. Pas demandé à l'installation : seulement quand l'utilisateur touche « Autoriser » dans l'extension ; sans cet accès, rien n'est lu ni fait sur ce site.
facultatif (optional_host_permissions) : https://*.vestiairecollective.com/* — Les comptes Vestiaire Collective de l'utilisateur : lire son activité, publier ou relire l'annonce qu'il dépose depuis VRM. Pas demandé à l'installation : seulement quand l'utilisateur touche « Autoriser » dans l'extension ; sans cet accès, rien n'est lu ni fait sur ce site.
https://www.mondialrelay.fr/*, https://www.mondialrelay.be/*, https://ws.chronopost.fr/*, https://carrier.vintedgo.com/* — Lire le statut public des colis que l'utilisateur attend (n° de suivi), quand le serveur de VRM ne peut pas le lire ; 12 lectures par heure et par transporteur au plus.
https://www.chronopost.fr/tracking-no-cms/*, https://vintedgo.com/* (scripts de contenu seulement) — Sur une page de suivi ouverte par l'utilisateur, lire seulement l'adresse de la page (le n° de suivi), jamais son contenu.
https://lgonxzrzjcqthjtbdpzo.supabase.co/* — La base de données de VRM, où l'espace de l'utilisateur est rangé (Union européenne).
https://vrm.center/* — L'app VRM, qui commande l'extension ; le numéro de la dernière version ; une configuration signée qui ne contient que des DONNÉES (chemins de lecture, noms de champs, traductions de statuts), lue au plus toutes les 6 heures.
facultatifs (optional_host_permissions) : https://getkops.com/*, https://*.getkops.com/*, https://v-tools.com/*, https://*.v-tools.com/*, https://kops.gg/*, https://*.kops.gg/*, https://souk.to/*, https://*.souk.to/* — Demandés SEULEMENT quand l'utilisateur l'allume (Paramètres de l'extension puis « Autoriser » de Chrome) : lire, dans son propre espace sur l'outil d'achat qu'il utilise, ses achats et leurs n° de suivi pour les ranger dans VRM. Éteint ⇒ droit rendu à Chrome.
```

4. **Code distant** (*Remote code*) : coche « **Non, je n’utilise pas de code distant** ».
5. **Utilisation des données** : coche exactement ces cases.

| case | coche |
|---|---|
| Informations permettant d'identifier personnellement l'utilisateur | oui ✅ |
| Informations sur la santé | non ❌ |
| Informations financières et de paiement | oui ✅ |
| Informations d'authentification | oui ✅ |
| Communications personnelles | oui ✅ |
| Position | non ❌ |
| Historique Web | non ❌ |
| Activité de l'utilisateur | oui ✅ |
| Contenu du site Web | oui ✅ |

6. Coche les **3 certifications** (pas de vente des données ; pas d’usage hors de l’objectif unique ; pas de calcul
   de solvabilité). Elles sont vraies : rien n’est vendu, rien ne sert à la publicité.
7. **URL des règles de confidentialité** :

```text
https://vrm.center/legal/extension.html
```

8. **Enregistrer le brouillon**.

## Étape 7 — Onglet « Distribution »

1. **Paiements** : Gratuit (l’abonnement se paie sur vrm.center, pas dans la boutique).
2. **Visibilité** : **« Non répertoriée »** (*Unlisted*). Seuls ceux qui ont le lien la trouvent. On passera en
   « Publique » plus tard, quand tout tourne. L’examen de Google est le même.
3. **Régions** : toutes.
4. **Enregistrer le brouillon**.

## Étape 8 — Langue par défaut

Rien à faire : le paquet dit « français par défaut » (`default_locale: fr`). Si la console demande une langue par défaut,
choisis **Français**.

## Étape 9 — Onglet « Instructions de test » (*Test instructions*)

1. Écris l’adresse et le mot de passe du compte VRM de l’étape 0.3.
2. En dessous, colle ce texte (en anglais : c’est pour la personne de Google) :

```text
Sign in at https://vrm.center with the demo account below (it holds no real data). Install the extension, then open vinted.fr while signed in to any Vinted seller account: the VRM logo card appears on the page and the VRM app lists that account's listings and sales. Every action on a site is started by the user from VRM; automations are off by default and capped (50 actions per hour, one request at a time, stop at the first captcha). The extension acts only for the account signed in to the tab.
```

3. **Enregistrer le brouillon**.

## Étape 10 — Envoyer pour examen

1. En haut à droite : **Envoyer pour examen**.
2. Si la case « Publier automatiquement après validation » est proposée : coche-la.
3. Confirme. C’est envoyé.

---

## Étape 11 — Ce qui se passe ensuite

- Google examine. Compte **quelques jours**, parfois **2 à 3 semaines** pour une première extension qui lit des cookies
  sur plusieurs sites. Tu ne peux rien accélérer.
- Un **e-mail** arrive dans tous les cas : accepté ou refusé.
- Pendant ce temps, rien ne change pour tes clients : VRM propose toujours le zip.

**Refusé ?** Ce n’est pas grave, on corrige et on renvoie. Copie le message EXACT de Google à une session Claude.
Les réponses types (en anglais, la langue des examinateurs) sont prêtes dans `docs/web-store/LISEZMOI.md`,
« Les réponses types ». Les refus les plus probables :

| ce que dit Google | ce qu’on fait |
|---|---|
| « Autorisations excessives » (souvent `amazonaws.com` ou `cookies`) | réponse type de l’autorisation ; sinon une version qui réduit le droit |
| « Impossible à tester » | vérifier que le compte de l’étape 0.3 marche, le recoller, renvoyer |
| « Description trompeuse » | une session aligne la fiche sur ce que fait le paquet, puis renvoie |
| « Spam / automatisation » (messages aux favoris, republication) | réponse type « L’automatisation » ; au pire, une version boutique sans l’envoi automatique aux favoris |
| « Données utilisateur » (jetons de session) | rappeler l’écran d’accord « Accepter / Refuser » (rien ne part sans lui) et la politique |

Si la fiche est refusée pour de bon : **le zip reste**, rien n’est perdu.

## Étape 12 — Une fois acceptée (3 gestes)

1. **Donne l’adresse de la fiche à une session Claude.** Elle ressemble à
   `https://chromewebstore.google.com/detail/vrm-outil-du-revendeur/<les 32 lettres>`.
   La session la colle dans `EXTENSION_STORE_URL` (`src/extensionLien.js`), relance `node scripts/aide-generer.cjs`
   et déploie. Dès lors, partout où VRM dit « Ajouter l’extension », le bouton ouvre la fiche au lieu du zip
   (sur Chrome, Brave, Vivaldi, Arc). Une adresse mal recopiée ne s’affiche jamais : VRM garde le zip.
2. **Dans CHAQUE Chrome (chaque profil)** : `chrome://extensions` → **Supprimer** la copie VRM installée à la main,
   puis ouvre la fiche → **Ajouter à Chrome**. Fais-le quand aucune republication n’est en cours.
   Si tu gardes les deux un moment, **une seule agit** : celle de la boutique. L’autre lit encore mais ne fait aucun
   geste, et la fenêtre de l’icône le dit (« Une seule extension VRM »).
3. **Reconnecte-toi une fois** dans l’extension (carte du logo sur vinted.fr, ou clic droit sur l’icône → « Connexion
   à VRM »). Tes réglages reviennent seuls (ils sont dans ton compte VRM). La fenêtre de l’icône dit « Prête ✓ ».
   Ses compteurs de l’heure repartent de zéro.

Après acceptation : change le mot de passe du compte de test, mais garde le compte (chaque version peut être réexaminée).

## Étape 13 — Comment VRM sait d’où vient l’extension, et les mises à jour

- Quand Chrome installe une extension depuis la boutique, il ajoute une adresse de mise à jour dans son manifeste
  (`update_url`). L’extension la lit : `origineInstallation()` rend **`boutique`**. Installée à la main (le zip),
  elle rend **`main`**. Rien à régler.
- **Boutique** : Chrome met l’extension à jour **tout seul**, en général dans les heures qui suivent une version
  validée. Quand vrm.center annonce une version plus récente, l’extension demande en plus à Chrome de vérifier tout de
  suite (au plus toutes les 6 heures). Rien à télécharger, rien à dire.
- Le bandeau « Ton extension VRM est en retard » dit alors « Installe-la depuis Chrome Web Store : ensuite, elle se met
  à jour toute seule ». Le rapport de l’extension (Administration) affiche « · boutique » à côté de la version.
- **Chaque nouvelle version, c’est toi qui l’envoies** (les sessions Claude ne peuvent pas) :
  1. Télécharge https://vrm.center/VRM-extension-webstore.zip (après le déploiement de la version).
  2. Console → ton élément VRM → **Paquet** (*Package*) → **Importer un nouveau paquet** → ce zip.
  3. **Envoyer pour examen**. Validée en quelques heures à 3 jours, puis installée seule chez chacun.
- ⚠️ Google refuse un numéro de version déjà envoyé ou plus petit : envoie toujours la dernière.
- ⚠️ Une version qui **ajoute une autorisation ou un site** désactive l’extension chez chacun jusqu’à ce qu’il accepte.
  Les sessions doivent te prévenir avant.
- ⚠️ Une correction urgente met le temps de l’examen à arriver par la boutique ; le zip, lui, est servi dès le
  déploiement.

## Étape 14 — iPhone (Orion) : rien ne change

Orion (iPhone) n’installe pas depuis le Chrome Web Store. Il garde son paquet : **`VRM-Orion-dossier.zip`**
(https://vrm.center/VRM-Orion-dossier.zip), à remplacer à la main à chaque version, comme aujourd’hui.
Edge et Firefox ont leurs propres boutiques (fiches prêtes : `docs/boutiques/edge.md`, `docs/boutiques/firefox.md`).
Le zip `VRM-extension.zip` reste servi pour qui préfère l’installation à la main.

## Étape 15 — Ce qui manque encore, et que toi seul peux faire

| quoi | pourquoi | où |
|---|---|---|
| Payer les 5 $ et créer le compte développeur | compte à ton nom | étape 1 |
| Vérifier l’e-mail de contact (clic dans l’e-mail de Google) | sinon « Envoyer » reste gris | étape 2 |
| Déclaration de commerçant (nom, adresse, téléphone publics) | règle européenne, VRM est payant | étape 2.5 |
| Créer le compte VRM de test (adresse + mot de passe) | sans lui, refus « impossible à tester » | étape 0.3 |
| Mettre en ligne la page de confidentialité du 24 déc. (fusion de `claude/cws-dossier-24dec`) | Google lit cette page | étape 0.1 |
| Médiateur de la consommation (`mediateur` dans `public/legal/editeur.js`, vide) | pas exigé par Google ; exigé par le droit de la consommation | demander à une session de le poser quand tu l’as |
| Après acceptation : donner l’adresse de la fiche | pour que VRM propose la boutique | étape 12 |

---

## Annexe — descriptions des autres langues

### Anglais (English)

Nom et résumé (lus dans le paquet) : `VRM — the reseller's toolkit` · `Connect your Vinted and eBay accounts to VRM: listings, sales, parcels and labels, from your browser.`

Case **Description** :

```text
VRM is the management tool for second-hand resellers (https://vrm.center). This extension connects the VRM app to your own Vinted accounts, and to your eBay accounts if you allow it, from your browser: nothing left to copy by hand.

Who it is for: second-hand sellers who run one or more Vinted or eBay accounts and want their sales, parcels and figures in one place.

What it does for you
• It files in your VRM space what Vinted already shows about your own activity when you open it: listings, sales, purchases, messages, offers, balances, shipping labels.
• It fetches the shipping labels of your sales, ready to print with the item's storage number.
• It reads the pickup codes of your parcels and their carrier status.
• On your click in VRM: repost or edit a Vinted listing, lower or restore a price, hide or show a listing, set holiday mode, reply to a message, accept, decline or make an offer, generate a shipping label.
• eBay (optional access, requested only when you tap "Allow"): prepare a listing from VRM and fetch the shipping label of a sale, already paid for by the buyer.
• Only if you switch them on in VRM (off by default): accept Vinted offers above the minimum price you set, answer offers step by step without ever going below your floor, lower a price by YOUR rule after a few days without a sale, hide on Vinted a listing whose sale is proven on another site, send your message to people who favourite your listing.
• For some actions (reposting, filling in a listing form), it clicks in the site's page itself, on your request and in front of you. While it acts for you on the site, a screen says so, with "Stop everything".

Its safeguards
• It only acts for the account signed in to the tab, never another one.
• At most 50 actions per hour per account (default setting), one request at a time; it stops when the site asks for a pause, and at once at the first anti-bot check.
• It never reads the password of your reseller accounts nor your browsing history.
• What it reads goes only to YOUR VRM account. Nothing is sold, nothing is used for advertising.

A VRM account is required (vrm.center); the VRM app is in French for now. Plans and prices: https://vrm.center/tarifs. Leboncoin and Vestiaire Collective are not open yet: without an access you grant yourself, the extension reads and does nothing there. What the extension reads and sends: https://vrm.center/legal/extension.html

VRM is an independent tool, not affiliated with nor endorsed by Vinted, eBay, Leboncoin or Vestiaire Collective.
```

### Espagnol (Español)

Nom et résumé (lus dans le paquet) : `VRM — herramienta del revendedor` · `Conecta tus cuentas de Vinted y eBay a VRM: anuncios, ventas, paquetes y etiquetas, desde tu navegador.`

Case **Description** :

```text
VRM es la herramienta de gestión para revendedores de segunda mano (https://vrm.center). Esta extensión conecta la app VRM con tus propias cuentas de Vinted, y con tus cuentas de eBay si lo autorizas, desde tu navegador: ya no tienes que copiar nada a mano.

Para quién: vendedores de segunda mano que llevan una o varias cuentas de Vinted o eBay y quieren sus ventas, sus paquetes y sus cifras en un mismo lugar.

Lo que hace por ti
• Guarda en tu espacio VRM lo que Vinted ya muestra sobre tu propia actividad cuando lo abres: anuncios, ventas, compras, mensajes, ofertas, saldos, etiquetas de envío.
• Recupera las etiquetas de envío de tus ventas, listas para imprimir con el número de almacenamiento del artículo.
• Lee los códigos de recogida de tus paquetes y su estado en el transportista.
• Con tu clic en VRM: volver a publicar o editar un anuncio de Vinted, bajar o restablecer un precio, ocultar o mostrar un anuncio, activar el modo vacaciones, responder a un mensaje, aceptar, rechazar o hacer una oferta, generar una etiqueta de envío.
• eBay (acceso opcional, solicitado solo cuando tocas « Autorizar »): preparar un anuncio desde VRM y recuperar la etiqueta de envío de una venta, ya pagada por el comprador.
• Solo si las activas en VRM (desactivadas por defecto): aceptar ofertas de Vinted por encima del precio mínimo que fijaste, responder a las ofertas por tramos sin bajar nunca de tu suelo, bajar un precio según TU regla tras unos días sin venta, ocultar en Vinted un anuncio cuya venta está probada en otro sitio, enviar tu mensaje a quienes marcan tu anuncio como favorito.
• Para algunas acciones (volver a publicar, rellenar el formulario de un anuncio), hace clic ella misma en la página del sitio, a petición tuya y ante tus ojos. Mientras actúa por ti en el sitio, una pantalla lo indica, con « Detener todo ».

Sus salvaguardas
• Solo actúa en nombre de la cuenta conectada en la pestaña, nunca de otra.
• Como máximo 50 acciones por hora y por cuenta (ajuste por defecto), una petición a la vez; se detiene cuando el sitio pide una pausa, y en seco ante la primera verificación anti-robot.
• Nunca lee la contraseña de tus cuentas de reventa ni tu historial de navegación.
• Lo que lee va únicamente a TU cuenta VRM. Nada se vende, nada se usa para publicidad.

Se necesita una cuenta VRM (vrm.center); por ahora la app VRM está en francés. Planes y precios: https://vrm.center/tarifs. Leboncoin y Vestiaire Collective aún no están abiertos: sin un acceso que concedas tú mismo, la extensión no lee ni hace nada allí. Lo que la extensión lee y envía: https://vrm.center/legal/extension.html

VRM es una herramienta independiente, ni afiliada ni respaldada por Vinted, eBay, Leboncoin o Vestiaire Collective.
```

### Italien (Italiano)

Nom et résumé (lus dans le paquet) : `VRM — lo strumento del rivenditore` · `Collega i tuoi account Vinted ed eBay a VRM: annunci, vendite, pacchi ed etichette, dal tuo browser.`

Case **Description** :

```text
VRM è lo strumento di gestione per i rivenditori dell'usato (https://vrm.center). Questa estensione collega l'app VRM ai tuoi account Vinted, e ai tuoi account eBay se lo autorizzi, dal tuo browser: niente più da ricopiare a mano.

Per chi: i venditori dell'usato che gestiscono uno o più account Vinted o eBay e vogliono vendite, pacchi e numeri in un unico posto.

Cosa fa per te
• Salva nel tuo spazio VRM ciò che Vinted mostra già sulla tua attività quando lo apri: annunci, vendite, acquisti, messaggi, offerte, saldi, etichette di spedizione.
• Recupera le etichette di spedizione delle tue vendite, pronte da stampare con il numero di magazzino dell'articolo.
• Legge i codici di ritiro dei tuoi pacchi e il loro stato presso il corriere.
• Con il tuo clic in VRM: ripubblicare o modificare un annuncio Vinted, abbassare o ripristinare un prezzo, nascondere o mostrare un annuncio, attivare la modalità vacanza, rispondere a un messaggio, accettare, rifiutare o fare un'offerta, generare un'etichetta di spedizione.
• eBay (accesso facoltativo, richiesto solo quando tocchi « Autorizza »): preparare un annuncio da VRM e recuperare l'etichetta di spedizione di una vendita, già pagata dall'acquirente.
• Solo se le attivi in VRM (spente di default): accettare le offerte Vinted sopra il prezzo minimo che hai fissato, rispondere alle offerte a scaglioni senza mai scendere sotto la tua soglia, abbassare un prezzo secondo la TUA regola dopo qualche giorno senza vendite, nascondere su Vinted un annuncio la cui vendita è provata su un altro sito, inviare il tuo messaggio a chi mette il tuo annuncio tra i preferiti.
• Per alcune azioni (ripubblicare, compilare il modulo di un annuncio), clicca lei stessa nella pagina del sito, su tua richiesta e sotto i tuoi occhi. Mentre agisce per te sul sito, una schermata lo indica, con « Ferma tutto ».

Le sue protezioni
• Agisce solo per l'account collegato nella scheda, mai per un altro.
• Al massimo 50 azioni all'ora per account (impostazione predefinita), una richiesta alla volta; si ferma quando il sito chiede una pausa, e subito al primo controllo anti-robot.
• Non legge mai la password dei tuoi account di rivendita né la tua cronologia di navigazione.
• Ciò che legge va solo nel TUO account VRM. Niente viene venduto, niente serve alla pubblicità.

Serve un account VRM (vrm.center); per ora l'app VRM è in francese. Piani e prezzi: https://vrm.center/tarifs. Leboncoin e Vestiaire Collective non sono ancora aperti: senza un accesso che concedi tu stesso, l'estensione non legge né fa nulla lì. Cosa legge e invia l'estensione: https://vrm.center/legal/extension.html

VRM è uno strumento indipendente, né affiliato né approvato da Vinted, eBay, Leboncoin o Vestiaire Collective.
```

### Allemand (Deutsch)

Nom et résumé (lus dans le paquet) : `VRM — Werkzeug für Wiederverkäufer` · `Verbinde deine Vinted- und eBay-Konten mit VRM: Anzeigen, Verkäufe, Pakete und Etiketten, im Browser.`

Case **Description** :

```text
VRM ist das Verwaltungswerkzeug für Second-Hand-Wiederverkäufer (https://vrm.center). Diese Erweiterung verbindet die VRM-App mit deinen eigenen Vinted-Konten und, wenn du es erlaubst, mit deinen eBay-Konten, direkt im Browser: nichts mehr von Hand abschreiben.

Für wen: Second-Hand-Verkäufer, die ein oder mehrere Vinted- oder eBay-Konten führen und ihre Verkäufe, Pakete und Zahlen an einem Ort haben wollen.

Was sie für dich tut
• Sie legt in deinem VRM-Bereich ab, was Vinted über deine eigene Aktivität ohnehin anzeigt, wenn du es öffnest: Anzeigen, Verkäufe, Käufe, Nachrichten, Angebote, Guthaben, Versandetiketten.
• Sie holt die Versandetiketten deiner Verkäufe, druckfertig mit der Lagernummer des Artikels.
• Sie liest die Abholcodes deiner Pakete und ihren Status beim Versanddienst.
• Auf deinen Klick in VRM: eine Vinted-Anzeige neu einstellen oder bearbeiten, einen Preis senken oder zurücksetzen, eine Anzeige ausblenden oder zeigen, den Urlaubsmodus setzen, auf eine Nachricht antworten, ein Angebot annehmen, ablehnen oder machen, ein Versandetikett erstellen.
• eBay (optionaler Zugriff, nur angefragt, wenn du « Erlauben » antippst): eine Anzeige aus VRM vorbereiten und das Versandetikett eines Verkaufs holen, das der Käufer bereits bezahlt hat.
• Nur wenn du sie in VRM einschaltest (standardmäßig aus): Vinted-Angebote über deinem Mindestpreis annehmen, Angebote in Stufen beantworten, ohne je unter deine Untergrenze zu gehen, einen Preis nach DEINER Regel nach einigen Tagen ohne Verkauf senken, auf Vinted eine Anzeige ausblenden, deren Verkauf auf einer anderen Seite belegt ist, deine Nachricht an Leute senden, die deine Anzeige favorisieren.
• Für manche Aktionen (neu einstellen, das Formular einer Anzeige ausfüllen) klickt sie selbst in der Seite der Website, auf deinen Wunsch und vor deinen Augen. Während sie auf der Seite für dich handelt, zeigt ein Bildschirm das an, mit « Alles stoppen ».

Ihre Schutzmechanismen
• Sie handelt nur für das im Tab angemeldete Konto, nie für ein anderes.
• Höchstens 50 Aktionen pro Stunde und Konto (Standardeinstellung), eine Anfrage nach der anderen; sie hält an, wenn die Seite eine Pause verlangt, und sofort bei der ersten Anti-Bot-Prüfung.
• Sie liest nie das Passwort deiner Verkäuferkonten und nie deinen Browserverlauf.
• Was sie liest, geht nur in DEIN VRM-Konto. Nichts wird verkauft, nichts dient der Werbung.

Ein VRM-Konto ist erforderlich (vrm.center); die VRM-App ist vorerst auf Französisch. Tarife und Preise: https://vrm.center/tarifs. Leboncoin und Vestiaire Collective sind noch nicht geöffnet: ohne einen Zugriff, den du selbst erteilst, liest und tut die Erweiterung dort nichts. Was die Erweiterung liest und sendet: https://vrm.center/legal/extension.html

VRM ist ein unabhängiges Werkzeug, weder verbunden mit noch unterstützt von Vinted, eBay, Leboncoin oder Vestiaire Collective.
```

