# Fiche Chrome Web Store — prête à coller

> ⚠️ **15 déc. 2026 : les textes à jour (5.655.0, 10 autorisations, sites facultatifs kops.gg compris) sont dans
> `docs/web-store/fiche-fr.md`** — c'est eux qu'`audit-web-store.cjs` vérifie. Ce fichier reste pour Edge (même paquet).
> ⚠️ **28 déc. : pour le Chrome Web Store, ne colle RIEN d'ici** (textes d'avant : Leboncoin et Vestiaire y sont
> présentés comme ouverts) — suis `docs/web-store/SOUMETTRE.md`.

> Sert aussi Brave, Vivaldi, Arc et Yandex (ils installent depuis cette boutique).
> Tableau de bord : https://chrome.google.com/webstore/devconsole
> Vérifié le 8 nov. 2026 sur developer.chrome.com (pages « Images », « Listing »,
> « Privacy practices ») — voir `README.md` §1. **Mis à jour le 20 nov. 2026 pour la 5.409.0**
> (`vestiairecollective.com` devenu autorisation d'hôte, `i.ebayimg.com`, les gestes de la 5.409,
> captures au style « VRM natif »). Le pas à pas pour Julien : `docs/chrome-web-store/README.md`.
> Avant d'envoyer : `node scripts/zip-extension.cjs --store <dossier>/VRM-chromium.zip` (ou
> `node scripts/paquets-boutiques.cjs`) puis `node scripts/audit-paquets-boutiques.cjs` (tout vert).

**Fichier à envoyer** : `VRM-chromium.zip` de `zip-extension.cjs --store` (ou `dist/boutiques/VRM-<version>-chrome.zip`) — manifeste à la racine, version **5.409.0**.

## Onglet « Fiche Play Store » (Store listing)

**Nom** (lu dans le paquet, non modifiable ici) : VRM — outil du revendeur

**Résumé** (lu dans le paquet — la `description` du manifeste, 132 caractères au plus ; non modifiable ici) :
<!-- resume -->
Relie tes comptes Vinted, Leboncoin, eBay et Vestiaire Collective à VRM : annonces, ventes, colis et bordereaux.
<!-- /resume -->

**Description** (à coller) :
<!-- description -->
VRM est l'outil de gestion des revendeurs de seconde main (https://vrm.center). Cette extension relie l'app VRM à tes propres comptes Vinted, Leboncoin, eBay et Vestiaire Collective, depuis ton navigateur : tu n'as plus rien à recopier.

Pour qui : les vendeurs de seconde main qui tiennent un ou plusieurs comptes sur ces sites et veulent leurs ventes, leurs colis et leurs chiffres au même endroit.

Ce qu'elle fait pour toi
• Elle range dans ton espace VRM ce que ces sites affichent déjà sur ta propre activité quand tu les ouvres : annonces, ventes, achats, messages, offres, soldes, bordereaux.
• Elle récupère les bordereaux d'expédition de tes ventes, prêts à imprimer avec le numéro de rangement de la paire.
• Elle relève les codes de retrait de tes colis et leur statut chez le transporteur.
• Sur ton clic dans VRM : remplir ou publier une annonce sur Leboncoin, eBay ou Vestiaire Collective, republier une annonce Vinted, baisser ou remettre un prix, masquer ou afficher une annonce, poser le mode vacances, créer un brouillon d’annonce Vinted, répondre à un message, accepter, refuser ou faire une offre, générer un bordereau.
• Seulement si tu les allumes dans VRM (éteintes par défaut) : accepter les offres Vinted au-dessus du prix minimum que tu as fixé, répondre aux offres par paliers sans jamais descendre sous ton plancher, baisser un prix selon TA règle après quelques jours sans vente, masquer sur Vinted une annonce dont la vente est prouvée sur un autre site.
• Aucun message ne part tout seul vers une autre personne dans cette version : un message (favoris, offre, réponse) part sur ton clic, après que tu as relu son texte et ses destinataires.
• Pendant qu’elle agit pour toi sur le site, un écran l’indique, avec « Tout arrêter ».

Ses garde-fous
• Elle n'agit qu'au nom du compte connecté dans l'onglet, jamais d'un autre.
• Au plus 50 actions par heure et 200 par jour et par compte (réglage par défaut), une requête à la fois ; elle s’arrête net quand le site demande une pause ou une vérification.
• Elle ne lit jamais le mot de passe de tes comptes de revente ni ton historique de navigation.
• Ce qu'elle lit part uniquement dans TON compte VRM. Rien n'est vendu, rien ne sert à la publicité.

Il faut un compte VRM (vrm.center). Détail de ce que l'extension lit et envoie : https://vrm.center/legal/extension.html

VRM est un outil indépendant, ni affilié ni approuvé par Vinted, Leboncoin, eBay ou Vestiaire Collective.
<!-- /description -->

**Catégorie** : Outils (« Tools ») — à défaut « Productivité ». ⚠️ La liste exacte des catégories ne
s'affiche que dans le tableau de bord : prendre celle qui parle d'outils de travail, jamais « Shopping »
(l'extension ne vend rien aux visiteurs).
**Langue** : Français.

**Images** (dans `docs/boutiques/visuels/`, refaites par `node scripts/boutiques-visuels.cjs`) :
- Icône 128 × 128 : `vinted-sync-extension/icon-128.png` (dans le paquet). ⚠️ Google conseille 96 × 96 de
  dessin + 16 px de marge transparente ; l'icône actuelle remplit tout le carré. Ce n'est pas un motif de
  refus, mais la redessiner change le paquet : à faire avec une version de l'extension, pas ici.
- Captures 1280 × 800 (1 au moins, 5 au plus) : `capture-1-journee.png`, `capture-2-ventes.png`,
  `capture-3-garage.png`, `capture-4-annonces.png`, `capture-5-extension.png` (refaites le 20 nov.
  pour la 5.409.0, style « VRM natif » ; l'écran Stock remplace Achats : plus aucun logo de
  transporteur). Données INVENTÉES (mode exemple de l'app, bandeau « Exemple — données
  inventées » visible ; la carte du logo sur une page de dressing inventée, sans marque de site).
  Pas à pas complet pour Julien : `docs/chrome-web-store/README.md`.
- Petite tuile 440 × 280 : `tuile-440x280.png`. Grande tuile 1400 × 560 (facultative) : `tuile-1400x560.png`.

**Site** : https://vrm.center · **Assistance** : l'adresse de contact de `src/contact.js` (à remplir d'abord).

## Onglet « Pratiques de confidentialité » (Privacy practices)

**Objectif unique** :
<!-- objectif -->
Relier les propres comptes de revente de l'utilisateur (Vinted, Leboncoin, eBay, Vestiaire Collective) à son espace VRM : ranger dans VRM son activité de vente lue sur ces sites, et exécuter sur ces comptes les actions de vente qu'il commande depuis VRM.
<!-- /objectif -->

**Justification des autorisations** (une case par autorisation dans le formulaire ; une phrase vraie chacune) :

| autorisation | justification à coller |
|---|---|
| `cookies` | Lire les cookies de session de Vinted (access_token_web, refresh_token_web, anon_id) pour savoir quel compte Vinted est connecté et n'agir qu'au nom de celui-là ; ces jetons ne sont rangés dans l'espace VRM de l'utilisateur que s'il l'accepte (« Autoriser » dans l'extension ; sinon ils ne quittent pas le navigateur), utilisés par l'extension pour exécuter les actions qu'il commande, et par le serveur de VRM pour lire les commandes et les messages de ce compte et garder la session ouverte quand le navigateur ne les a pas encore lus (jamais pendant une pause demandée par Vinted ni une vérification anti-robot) ; effacés quand il retire l'accord ou supprime son compte. |
| `storage` | Garder l'état de l'extension entre deux réveils du service worker : session VRM, compteurs du plafond de 50 actions par heure, commandes en attente, dates des tâches. |
| `unlimitedStorage` | Ne jamais perdre cet état parce que le stockage local de 10 Mo serait plein (plafonds, pauses, files d'attente) : sans ce droit, une écriture refusée ferait oublier une pause ou un plafond. Rien n'est envoyé ailleurs ; les mémos de l'extension restent bornés. |
| `offscreen` | Ouvrir un document invisible de l'extension pour utiliser le modèle de langue intégré à Chrome (sur l'appareil) quand le service worker ne l'expose pas : rédiger une réponse à un acheteur, si le vendeur l'a activé et que son offre la comprend. Aucune page web chargée, rien d'envoyé ailleurs. La liste des raisons de Chrome n'en a aucune pour ce modèle : le document est créé avec la raison `WORKERS` (la plus proche) et la justification « Chrome built-in language model (Prompt API) for buyer replies ». |
| `alarms` | Relancer les tâches périodiques : relève des comptes (toutes les 10 à 20 minutes), photos en attente (chaque minute), renouvellement de la session VRM (40 minutes). |
| `power` | Garder l'ordinateur éveillé (`chrome.power.requestKeepAwake('system')`, l'écran peut s'éteindre) seulement tant qu'au moins une automatisation que le vendeur a allumée est en marche (elles tournent aussi la nuit) et que son réglage « Garde l'ordinateur éveillé » est allumé ; relâché sinon. |
| `notifications` | Prévenir le vendeur sur son ordinateur, une notification par événement, un clic ouvre le panneau ou VRM : quand Vestiaire Collective valide, refuse ou demande une correction sur UNE de ses annonces ; quand une de ses automatisations s'arrête (vérification anti-robot demandée par le site, pause demandée par le site, compte bloqué) ; quand une écriture qu'il a commandée est refusée par la garde de l'extension (prix, compte de l'onglet). Aucune publicité, aucun autre usage. |
| `scripting` | Exécuter, dans l'onglet Vinted, Leboncoin ou Vestiaire Collective déjà ouvert par l'utilisateur, les lectures et les actions qu'il commande, depuis la page elle-même (même origine, mêmes cookies). |
| `tabs` | Retrouver l'onglet du site ou de VRM déjà ouvert, ouvrir la page utile (VRM, dépôt d'annonce) quand l'utilisateur le demande, et dire à VRM quels sites de revente sont ouverts dans ce navigateur (sans leur adresse) ; l'adresse des onglets n'est ni gardée ni envoyée. |
| `downloads` | Reconnaître le PDF d'un bordereau d'expédition que l'utilisateur télécharge depuis Vinted, pour le ranger avec la vente ; tout autre téléchargement est ignoré et l'extension n'en déclenche aucun. |
| `contextMenus` | Ajouter au clic droit sur l'icône de l'extension une entrée, « État de l'extension », qui ouvre l'état de l'extension (ou, sans connexion, le panneau de connexion). Aucun autre menu, aucune lecture de page. |

**Autorisations d'hôte** (le formulaire les regroupe en une case « Host permission » : coller le tableau
en texte, une ligne par hôte) :

| hôte | justification |
|---|---|
| `https://*.vinted.fr/*`, `https://*.vinted.com/*`, `https://*.vinted.it/*`, `https://*.vinted.de/*`, `https://*.vinted.be/*`, `https://*.vinted.nl/*`, `https://*.vinted.es/*`, `https://*.vinted.pt/*`, `https://*.vinted.at/*`, `https://*.vinted.lu/*`, `https://*.vinted.ie/*`, `https://*.vinted.fi/*`, `https://*.vinted.sk/*`, `https://*.vinted.lt/*`, `https://*.vinted.gr/*`, `https://*.vinted.hr/*` | Les comptes Vinted de l'utilisateur : lire son activité, exécuter ses actions. |
| `https://*.vinted.net/*` | Les photos de ses annonces Vinted (serveur d'images de Vinted), pour les joindre à la même annonce sur un autre site. |
| `https://svc-shipping-labels.s3.amazonaws.com/*`, `https://svc-shipping-labels.s3.eu-central-1.amazonaws.com/*`, `https://svc-shipping-labels.s3-eu-central-1.amazonaws.com/*` | Le stockage Amazon S3 de Vinted qui sert les bordereaux PDF ; l'extension télécharge le bordereau d'une vente pour le ranger avec elle. Aucun autre stockage AWS. |
| facultatif, demandé avec Vestiaire Collective : `https://*.amazonaws.com/*` | Vestiaire Collective dépose le bordereau PDF d'une vente sur un stockage Amazon S3 (adresse signée qu'il donne) ; l'extension ne demande que cette adresse, sur un seau S3, en `.pdf`. |
| `https://*.leboncoin.fr/*` | Les comptes Leboncoin de l'utilisateur. |
| facultatif : `https://*.ebay.fr/*`, `https://*.ebay.com/*`, `https://*.ebay.de/*`, `https://*.ebay.it/*`, `https://*.ebay.es/*` | Les comptes eBay de l'utilisateur : remplir une annonce depuis VRM, relire l'étiquette déjà payée d'une vente. |
| `https://i.ebayimg.com/*` | Les photos publiques de SES annonces eBay : l'empreinte d'une photo (jamais l'image, sans cookie) pour reconnaître la même photo qu'une annonce Vinted. |
| `https://*.vestiairecollective.com/*` | Les comptes Vestiaire Collective de l'utilisateur : lire son activité, publier ou relire l'annonce qu'il dépose depuis VRM (depuis la 5.409.0, une autorisation d'hôte et plus seulement des scripts de contenu). |
| `https://www.mondialrelay.be/*`, `https://www.mondialrelay.fr/*`, `https://ws.chronopost.fr/*`, `https://carrier.vintedgo.com/*` | Lire le statut public des colis que l'utilisateur attend (n° de suivi), quand le serveur de VRM ne peut pas le lire ; 12 lectures par heure et par transporteur au plus. |
| facultatif (5.502, `optional_host_permissions`) : `https://getkops.com/*`, `https://*.getkops.com/*`, `https://v-tools.com/*`, `https://*.v-tools.com/*`, `https://kops.gg/*`, `https://*.kops.gg/*`, `https://souk.to/*`, `https://*.souk.to/*` | Demandé seulement quand l'utilisateur l'allume (Paramètres du panneau puis « Autoriser ») : relever la FORME (noms de champs, types) des réponses que la page de son propre outil d'achat charge, jamais une valeur ; aucune requête, rien écrit ; éteint ⇒ autorisation rendue. |
| `https://www.chronopost.fr/tracking-no-cms/*`, `https://vintedgo.com/*` (scripts de contenu) | Sur une page de suivi ouverte par l'utilisateur, lire seulement l'adresse de la page (le n° de suivi), jamais son contenu. |
| `https://lgonxzrzjcqthjtbdpzo.supabase.co/*` | La base de données de VRM, où l'espace de l'utilisateur est rangé. |
| `https://vrm.center/*` | L’app VRM, qui commande l’extension, le numéro de la dernière version servie (`/extension-version.json`) et la configuration signée (`/api/compte?mode=config-extension`, des DONNÉES : chemins de lecture, noms de champs, statuts), lus au plus toutes les 6 heures. |

**Code distant** : « Non, je n'utilise pas de code distant ». Tout le code est dans le paquet ; les scripts
de la page (`inject.js`, `lbc-inject.js`, `vc-inject.js`) sont des fichiers du paquet. (5.613) La configuration
signée lue sur vrm.center ne contient que des données jugées par une liste blanche (aucune fonction, aucune expression,
aucune adresse d'écriture) : ce n'est pas du code distant au sens des règles du Store.

**Utilisation des données** — cases à cocher (ce que l'extension recueille, d'après le code) :

| catégorie (libellé du formulaire) | coche | ce que c'est chez VRM |
|---|---|---|
| Informations permettant d'identifier personnellement l'utilisateur | ✅ | e-mail du compte VRM, pseudos des comptes de revente ; noms et adresses de livraison des acheteurs sur les commandes |
| Informations sur la santé | ❌ | — |
| Informations financières et de paiement | ✅ | montants des ventes, soldes du porte-monnaie Vinted (jamais un numéro de carte) |
| Informations d'authentification | ✅ | jetons de session des comptes de revente, session VRM |
| Communications personnelles | ✅ | messages des conversations de vente |
| Position | ❌ | — (l'adresse d'un point relais est celle d'un commerce, rangée avec la commande) |
| Historique Web | ❌ | l'adresse des onglets est lue sur l'appareil pour retrouver un onglet, jamais gardée ni envoyée |
| Activité de l'utilisateur | ✅ | l'extension lit les réponses réseau que Vinted, Leboncoin et Vestiaire envoient à la page (« surveillance du réseau » au sens du formulaire) ; ni frappes, ni clics |
| Contenu du site Web | ✅ | annonces, commandes, photos, bordereaux |

**Certifications** (les trois cases) : je ne vends ni ne transfère les données à des tiers, en dehors des
cas d'utilisation approuvés ; je n'utilise pas les données à des fins sans rapport avec l'objectif unique ;
je n'utilise pas les données pour déterminer la solvabilité ou accorder un prêt.

**Règles de confidentialité (URL)** : https://vrm.center/legal/extension.html

## Onglet « Distribution »

- **Visibilité** conseillée au début : « Non répertoriée » (seuls ceux qui ont le lien l'installent) ; passer
  en « Publique » quand tout tourne.
- **Régions** : toutes (VRM reste sur la France, mais un vendeur peut voyager).

## Checklist de soumission

- [ ] `public/legal/editeur.js` et `src/contact.js` remplis (sinon la politique affiche des blancs : refus probable).
- [ ] https://vrm.center/legal/extension.html répond (déployé).
- [ ] `node scripts/paquets-boutiques.cjs` puis `node scripts/audit-paquets-boutiques.cjs` : tout vert.
- [ ] Envoyer `dist/boutiques/VRM-<version>-chrome.zip` (Éléments → Importer un nouveau package).
- [ ] Coller description, catégorie, langue ; ajouter les 5 captures, la petite tuile (et la grande).
- [ ] Onglet confidentialité : objectif unique, 11 autorisations + le tableau des hôtes, code distant « Non »,
      cases de données, 3 certifications, URL de la politique.
- [ ] Distribution : « Non répertoriée ».
- [ ] « Envoyer pour examen ». L'accès aux cookies et à de nombreux sites rallonge l'examen.
- [ ] Une fois publiée : coller l'adresse de la fiche dans `LIENS_BOUTIQUES.chrome`
      (`src/navigateursServis.js`) — l'app propose alors la boutique au lieu du zip.
- [ ] Retirer la copie installée à la main (`chrome://extensions`) dans chaque Chrome : deux extensions VRM
      dans un navigateur, l'app coupe les commandes.

⚠️ Chaque nouvelle version repasse par l'examen de Google. ⚠️ Une mise à jour qui AJOUTE un site ou une
autorisation avec un nouvel avertissement **désactive l'extension** chez chacun jusqu'à ce qu'il accepte :
tout ce qui est prévu doit être dans la première version publiée.
