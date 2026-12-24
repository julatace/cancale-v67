# Fiche Firefox (addons.mozilla.org) — prête à coller

> Sert Firefox sur ordinateur, **Firefox pour Android**, et Orion (iPhone, iPad, Mac), qui installe depuis
> cette boutique. Compte **gratuit** : https://addons.mozilla.org/developers/ → « Soumettre un nouveau module ».
> Exigences relues le 8 nov. 2026 sur extensionworkshop.com (« Submitting an add-on », « Firefox built-in
> data consent ») — voir `README.md` §1.

**Fichier à envoyer** : `dist/boutiques/VRM-<version>-firefox.zip`.
Ce paquet porte (fabriqué par `scripts/paquets-boutiques.cjs`, vérifié par l'audit) :
- `browser_specific_settings.gecko.id` = `vrm@vrm.center` — **définitif** : ne jamais le changer, c'est lui
  qui fait arriver les mises à jour ;
- `strict_min_version` 140 (ordinateur) / 142 (Android) : les premières qui lisent la déclaration des données ;
- `data_collection_permissions.required` : `authenticationInfo`, `personallyIdentifyingInfo`,
  `personalCommunications`, `financialAndPaymentInfo`, `websiteContent`, `websiteActivity` — obligatoire
  pour toute NOUVELLE extension depuis le 3 nov. 2025 ; Firefox les montre à l'installation ;
- une page de fond (Firefox n'exécute pas le service worker) et `compat-firefox.js` devant chaque script.
Le code, lui, est celui de Chrome octet pour octet.

## 1. Où sera-t-il distribué ?
« **Sur ce site** » (fiche publique sur addons.mozilla.org) — nécessaire pour les mises à jour automatiques
et pour qu'Orion la trouve. (« Moi-même » = un fichier signé, sans mise à jour automatique : ce qu'on fuit.)

## 2. Plateformes
Cocher **Firefox** ET **Firefox pour Android**.

## 3. Code source
« Non » : le code n'est ni minifié ni assemblé par un outil ; ce qui est dans le zip est le source.

## 4. Décrire le module

- **Nom** : VRM — outil du revendeur
- **Adresse du module** : `vrm`
- **Résumé** (250 caractères au plus) :
<!-- resume -->
Relie tes comptes Vinted et eBay à VRM : annonces, ventes, colis et bordereaux, depuis ton navigateur.
<!-- /resume -->
- **Description** :
<!-- description -->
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
<!-- /description -->
- **Expérimental** : non.
- **Nécessite un paiement** : ✅ à cocher dès que l'abonnement VRM est ouvert (le module ne sert qu'avec un
  compte VRM payant) ; tant que VRM est gratuit, ne pas cocher.
- **Catégories** Firefox (2 au plus) : « Boutiques et achats » (Shopping) et « Autres » ; Android : les
  mêmes si proposées. ⚠️ La liste exacte s'affiche dans le formulaire.
- **Adresse e-mail d'assistance** : celle de `src/contact.js` · **Site d'assistance** : https://vrm.center
- **Licence** : « Tous droits réservés ».
- **Ce module a une politique de confidentialité** : ✅ — coller le texte de
  https://vrm.center/legal/extension.html (ouvrir la page, tout sélectionner, copier) ; AMO l'affiche sur la fiche.
- **Captures** (après la soumission, onglet « Images » de la fiche) : les 5 `capture-*.png` de
  `docs/boutiques/visuels/` (1280 × 800). Icône : `icon-128.png`, dans le paquet.

## 5. Notes pour le relecteur (à coller)

> Extension compagnon du service VRM (https://vrm.center), utilisable seulement avec un compte VRM et des
> comptes de revente appartenant à l'utilisateur : Vinted ; eBay seulement sur son autorisation facultative.
> Leboncoin et Vestiaire Collective ne sont pas encore ouverts : leurs accès sont facultatifs et rien n'y est lu sans eux. Code non
> minifié, aucune source à joindre. Aucun code distant : `inject.js`, `lbc-inject.js` et `vc-inject.js` sont
> des fichiers du paquet.
>
> Permissions :
> | autorisation | justification à coller |
> |---|---|
> | `cookies` | Lire les cookies de session de Vinted (access_token_web, refresh_token_web, anon_id) pour savoir quel compte Vinted est connecté et n'agir qu'au nom de celui-là ; ces jetons ne sont rangés dans l'espace VRM de l'utilisateur, pour exécuter les actions qu'il commande, qu'après son accord explicite (écran « Accepter / Refuser » de l'extension ; refus ⇒ rien ne part et les jetons déjà rangés sont effacés). Aucun autre cookie n'est lu. |
> | `storage` | Garder l'état de l'extension entre deux réveils du service worker : session VRM, compteurs du plafond d'actions par heure, commandes en attente, dates des tâches. |
> | `unlimitedStorage` | Ne jamais perdre cet état parce que le stockage local de 10 Mo serait plein : une écriture refusée ferait oublier une pause ou un plafond de sécurité. Rien n'est envoyé ailleurs pour autant. |
> | `alarms` | Relancer les tâches périodiques : relève des comptes (toutes les 10 à 20 minutes), photos en attente, renouvellement de la session VRM. |
> | `offscreen` | Ouvrir un document invisible de l'extension pour utiliser le modèle de langue intégré à Chrome (sur l'appareil) quand le service worker ne l'expose pas : rédiger une réponse à un acheteur, si le vendeur l'a activé et que son offre la comprend. Aucune page web chargée, rien d'envoyé ailleurs. |
> | `scripting` | Exécuter, dans l'onglet Vinted, Leboncoin ou Vestiaire Collective déjà ouvert par l'utilisateur, les lectures et les actions qu'il commande, depuis la page elle-même (même origine, mêmes cookies). Seuls des fichiers et des fonctions du paquet sont exécutés. Pour Leboncoin et Vestiaire Collective, accès facultatifs : leurs scripts de page sont enregistrés (`chrome.scripting.registerContentScripts`) seulement une fois l'accès accordé par l'utilisateur, et retirés s'il le reprend. |
> | `tabs` | Retrouver l'onglet du site ou de VRM déjà ouvert, ouvrir la page utile (VRM, dépôt d'annonce) quand l'utilisateur le demande, et dire à VRM quels sites de revente sont ouverts dans ce navigateur (oui ou non, sans leur adresse) ; l'adresse des onglets n'est ni gardée ni envoyée. |
> | `downloads` | Reconnaître le PDF d'un bordereau d'expédition que l'utilisateur télécharge depuis Vinted, pour le ranger avec la vente, et enregistrer les fichiers qu'il demande lui-même (bordereaux PDF, sauvegarde de ses réglages) ; tout autre téléchargement est ignoré. |
> | `contextMenus` | Ajouter au clic droit sur l'icône de l'extension les entrées « Connexion à VRM » et « État de l'extension ». Aucun autre menu, aucune lecture de page. |
> | `power` | Garder l'ordinateur éveillé (l'écran peut s'éteindre) seulement tant qu'une automatisation que l'utilisateur a lui-même allumée est en marche et que son réglage « Garde l'ordinateur éveillé » est allumé ; relâché sinon. |
> | `notifications` | Prévenir l'utilisateur sur son ordinateur d'un évènement sur SES comptes ou SES automatismes : une automatisation qu'il a allumée s'arrête (avec la raison), un geste bloqué par sa garde de prix, une réponse à un acheteur prête à relire, un accès facultatif à accorder pour un outil qu'il utilise ; un clic ouvre VRM ou le panneau de l'extension. Aucune publicité, aucun autre usage. |
>
> Hôtes :
> | site | justification |
> |---|---|
> | `https://*.vinted.fr/*`, `https://*.vinted.com/*`, `https://*.vinted.it/*`, `https://*.vinted.de/*`, `https://*.vinted.be/*`, `https://*.vinted.nl/*`, `https://*.vinted.es/*`, `https://*.vinted.pt/*`, `https://*.vinted.at/*`, `https://*.vinted.lu/*`, `https://*.vinted.ie/*`, `https://*.vinted.fi/*`, `https://*.vinted.sk/*`, `https://*.vinted.lt/*`, `https://*.vinted.gr/*`, `https://*.vinted.hr/*` | Les comptes Vinted de l'utilisateur : lire son activité, exécuter ses actions. Seuls les pays Vinted en euros (plus vinted.com) : une autre monnaie n'est jamais lue ni convertie. |
> | `https://*.vinted.net/*` | Les photos de ses annonces Vinted (serveur d'images de Vinted), pour les joindre à la même annonce sur un autre site. |
> | `https://*.amazonaws.com/*` | Les bordereaux PDF de Vinted et de Vestiaire Collective sont servis par un stockage Amazon S3 ; l'extension les télécharge pour les ranger avec la vente. |
> | facultatif (`optional_host_permissions`) : `https://*.leboncoin.fr/*` | Les comptes Leboncoin de l'utilisateur. Pas demandé à l'installation : seulement quand l'utilisateur touche « Autoriser » dans l'extension ; sans cet accès, rien n'est lu ni fait sur ce site. |
> | facultatif (`optional_host_permissions`) : `https://*.ebay.fr/*`, `https://*.ebay.com/*`, `https://*.ebay.de/*`, `https://*.ebay.it/*`, `https://*.ebay.es/*` | Les comptes eBay de l'utilisateur : préparer une annonce depuis VRM, récupérer l'étiquette d'une vente. eBay.de, eBay.it et eBay.es : seulement récupérer l'étiquette d'expédition déjà payée par l'acheteur d'une vente sur ce site (jamais un achat d'étiquette). Pas demandé à l'installation : seulement quand l'utilisateur touche « Autoriser » dans l'extension ; sans cet accès, rien n'est lu ni fait sur ce site. |
> | facultatif (`optional_host_permissions`) : `https://i.ebayimg.com/*` | Les photos publiques de SES annonces eBay : seulement l'empreinte d'une photo (jamais l'image, sans cookie), pour reconnaître la même photo qu'une annonce Vinted. Pas demandé à l'installation : seulement quand l'utilisateur touche « Autoriser » dans l'extension ; sans cet accès, rien n'est lu ni fait sur ce site. |
> | facultatif (`optional_host_permissions`) : `https://*.vestiairecollective.com/*` | Les comptes Vestiaire Collective de l'utilisateur : lire son activité, publier ou relire l'annonce qu'il dépose depuis VRM. Pas demandé à l'installation : seulement quand l'utilisateur touche « Autoriser » dans l'extension ; sans cet accès, rien n'est lu ni fait sur ce site. |
> | `https://www.mondialrelay.fr/*`, `https://www.mondialrelay.be/*`, `https://ws.chronopost.fr/*`, `https://carrier.vintedgo.com/*` | Lire le statut public des colis que l'utilisateur attend (n° de suivi), quand le serveur de VRM ne peut pas le lire ; 12 lectures par heure et par transporteur au plus. |
> | `https://www.chronopost.fr/tracking-no-cms/*`, `https://vintedgo.com/*` (scripts de contenu seulement) | Sur une page de suivi ouverte par l'utilisateur, lire seulement l'adresse de la page (le n° de suivi), jamais son contenu. |
> | `https://lgonxzrzjcqthjtbdpzo.supabase.co/*` | La base de données de VRM, où l'espace de l'utilisateur est rangé (Union européenne). |
> | `https://vrm.center/*` | L'app VRM, qui commande l'extension ; le numéro de la dernière version ; une configuration signée qui ne contient que des DONNÉES (chemins de lecture, noms de champs, traductions de statuts), lue au plus toutes les 6 heures. |
> | facultatifs (`optional_host_permissions`) : `https://getkops.com/*`, `https://*.getkops.com/*`, `https://v-tools.com/*`, `https://*.v-tools.com/*`, `https://kops.gg/*`, `https://*.kops.gg/*`, `https://souk.to/*`, `https://*.souk.to/*` | Demandés SEULEMENT quand l'utilisateur l'allume (Paramètres de l'extension puis « Autoriser » de Chrome) : lire, dans son propre espace sur l'outil d'achat qu'il utilise, ses achats et leurs n° de suivi pour les ranger dans VRM. Éteint ⇒ droit rendu à Chrome. |
>
> `data_collection_permissions` : authenticationInfo (jetons de session Vinted, session VRM),
> personallyIdentifyingInfo (e-mail VRM, pseudos ; noms et adresses des acheteurs sur les commandes),
> personalCommunications (messages des ventes), financialAndPaymentInfo (montants, solde Vinted ; jamais
> de carte), websiteContent (annonces, commandes, photos, bordereaux), websiteActivity (téléchargement
> d'un bordereau, réponses réseau des pages de ces sites). Tout part UNIQUEMENT dans le compte VRM de
> l'utilisateur ; rien n'est vendu ni partagé. Politique : https://vrm.center/legal/extension.html
>
> Pour tester : créer un compte sur https://vrm.center, cliquer l'icône de l'extension (« Ouvrir VRM »
> la connecte), puis ouvrir vinted.fr : le logo VRM en bas à droite ouvre la carte qui dit le compte VRM
> connecté. Sans compte Vinted connecté, rien n'est lu ni envoyé.
>
> Sur Firefox, les autorisations des sites des transporteurs peuvent rester non accordées : l'extension le
> mesure (`permissions.contains`), se tait, et sa fenêtre propose « Autoriser » (`permissions.request`,
> dans le geste de l'utilisateur).

## Checklist de soumission

- [ ] `public/legal/editeur.js` et `src/contact.js` remplis ; https://vrm.center/legal/extension.html en ligne.
- [ ] `node scripts/paquets-boutiques.cjs` puis `node scripts/audit-paquets-boutiques.cjs` : tout vert.
- [ ] (Facultatif, conseillé) `npx web-ext lint -s <dossier dézippé>` : 0 erreur (le 31 oct. sur la 5.198 :
      0 erreur, 0 avertissement).
- [ ] Soumettre → « Sur ce site » → `VRM-<version>-firefox.zip` → Firefox + Android → code source « Non ».
- [ ] Décrire (nom, résumé, description, catégories, assistance, licence, politique) ; notes pour le relecteur.
- [ ] Captures dans l'onglet Images.
- [ ] Une fois validée : l'adresse de la fiche (`https://addons.mozilla.org/fr/firefox/addon/vrm/`) dans
      `LIENS_BOUTIQUES.firefox` (`src/navigateursServis.js`). L'app propose alors la boutique sur Firefox,
      Firefox pour Android et Orion — le parcours iPhone devient celui de `orion-iphone.md`.
- [ ] Retirer la copie installée à la main (`about:addons`) ; sur Orion, l'ancien paquet `VRM-Orion.xpi`.
