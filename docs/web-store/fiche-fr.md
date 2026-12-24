# Fiche Chrome Web Store — les textes à coller (français)

> 15 déc. 2026 (22 déc. : lancement Vinted seul — Leboncoin, Vestiaire, eBay « bientôt ») · extension **5.790.0** (24 déc. : relue contre le manifeste : 11 autorisations, 26 sites, 11 sites facultatifs) · paquet `public/VRM-extension-webstore.zip` (fabriqué par
> `node scripts/paquet-web-store.cjs`, vérifié par `node scripts/audit-web-store.cjs`).
> Pas à pas : `LISEZMOI.md` (ce dossier). Anglais : `fiche-en.md`.
> ⚠️ Chaque autorisation et chaque site du manifeste a SA ligne ci-dessous, entre accents graves :
> `audit-web-store.cjs` rougit s'il en manque une (une version qui ajoute un droit doit d'abord l'expliquer ici).

---

## 1. Onglet « Fiche Play Store » (Store listing)

**Nom** (lu dans le paquet, `_locales/fr`, rien à taper) : VRM — outil du revendeur

**Résumé** (lu dans le paquet — `_locales/fr/messages.json`, 118 caractères sur 132 permis) :
<!-- resume -->
Relie tes comptes Vinted et eBay à VRM : annonces, ventes, colis et bordereaux, depuis ton navigateur.
<!-- /resume -->

**Description** (à coller telle quelle) :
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

**Catégorie** : « Productivité » → **« Outils »** (*Tools*). Si elle n'est pas proposée : « Flux de travail et
planification » (*Workflow & Planning*). Jamais « Shopping » : l'extension ne vend rien à ceux qui visitent.

**Langue** : Français.

**Images** (toutes dans `docs/web-store/images/`, données inventées) :

| case de la console | fichier |
|---|---|
| Icône 128 × 128 | `icone-128.png` (la même que dans le paquet, `vinted-sync-extension/icon-128.png`) |
| Captures d'écran 1280 × 800 (dans cet ordre) | `capture-1-journee.png`, `capture-2-ventes.png`, `capture-3-garage.png`, `capture-4-annonces.png`, `capture-5-extension.png` |
| Petite tuile promotionnelle 440 × 280 | `tuile-440x280.png` |
| Tuile « marquee » 1400 × 560 (facultative) | `tuile-1400x560.png` |

**Site officiel** : `https://vrm.center` · **Assistance** : l'adresse de contact de `src/contact.js` (à remplir d'abord).
**Contenu pour adultes** : non.

---

## 2. Onglet « Pratiques de confidentialité » (Privacy practices)

### Objectif unique
<!-- objectif -->
Relier les propres comptes de revente de l'utilisateur (Vinted ; eBay seulement sur son autorisation facultative) à son espace VRM : ranger dans VRM son activité de vente lue sur ces sites, et exécuter sur ces comptes les actions de vente qu'il commande depuis VRM.
<!-- /objectif -->

### Justification des autorisations (une case par autorisation)

| autorisation | justification à coller |
|---|---|
| `cookies` | Lire les cookies de session de Vinted (access_token_web, refresh_token_web, anon_id) pour savoir quel compte Vinted est connecté et n'agir qu'au nom de celui-là ; ces jetons ne sont rangés dans l'espace VRM de l'utilisateur, pour exécuter les actions qu'il commande, qu'après son accord explicite (écran « Accepter / Refuser » de l'extension ; refus ⇒ rien ne part et les jetons déjà rangés sont effacés). Aucun autre cookie n'est lu. |
| `storage` | Garder l'état de l'extension entre deux réveils du service worker : session VRM, compteurs du plafond d'actions par heure, commandes en attente, dates des tâches. |
| `unlimitedStorage` | Ne jamais perdre cet état parce que le stockage local de 10 Mo serait plein : une écriture refusée ferait oublier une pause ou un plafond de sécurité. Rien n'est envoyé ailleurs pour autant. |
| `alarms` | Relancer les tâches périodiques : relève des comptes (toutes les 10 à 20 minutes), photos en attente, renouvellement de la session VRM. |
| `offscreen` | Ouvrir un document invisible de l'extension pour utiliser le modèle de langue intégré à Chrome (sur l'appareil) quand le service worker ne l'expose pas : rédiger une réponse à un acheteur, si le vendeur l'a activé et que son offre la comprend. Aucune page web chargée, rien d'envoyé ailleurs. |
| `scripting` | Exécuter, dans l'onglet Vinted, Leboncoin ou Vestiaire Collective déjà ouvert par l'utilisateur, les lectures et les actions qu'il commande, depuis la page elle-même (même origine, mêmes cookies). Seuls des fichiers et des fonctions du paquet sont exécutés. Pour Leboncoin et Vestiaire Collective, accès facultatifs : leurs scripts de page sont enregistrés (`chrome.scripting.registerContentScripts`) seulement une fois l'accès accordé par l'utilisateur, et retirés s'il le reprend. |
| `tabs` | Retrouver l'onglet du site ou de VRM déjà ouvert, ouvrir la page utile (VRM, dépôt d'annonce) quand l'utilisateur le demande, et dire à VRM quels sites de revente sont ouverts dans ce navigateur (oui ou non, sans leur adresse) ; l'adresse des onglets n'est ni gardée ni envoyée. |
| `downloads` | Reconnaître le PDF d'un bordereau d'expédition que l'utilisateur télécharge depuis Vinted, pour le ranger avec la vente, et enregistrer les fichiers qu'il demande lui-même (bordereaux PDF, sauvegarde de ses réglages) ; tout autre téléchargement est ignoré. |
| `contextMenus` | Ajouter au clic droit sur l'icône de l'extension les entrées « Connexion à VRM » et « État de l'extension ». Aucun autre menu, aucune lecture de page. |
| `power` | Garder l'ordinateur éveillé (l'écran peut s'éteindre) seulement tant qu'une automatisation que l'utilisateur a lui-même allumée est en marche et que son réglage « Garde l'ordinateur éveillé » est allumé ; relâché sinon. |
| `notifications` | Prévenir l'utilisateur sur son ordinateur d'un évènement sur SES comptes ou SES automatismes : une automatisation qu'il a allumée s'arrête (avec la raison), un geste bloqué par sa garde de prix, une réponse à un acheteur prête à relire, un accès facultatif à accorder pour un outil qu'il utilise ; un clic ouvre VRM ou le panneau de l'extension. Aucune publicité, aucun autre usage. |

### Autorisations d'hôte (une seule case : coller ce tableau en texte, une ligne par site)

Version courte (moins de 1 000 caractères, au cas où la case limite la longueur) :
<!-- hotes-court -->
Vinted (vinted.fr, .com, .it, .de, .be, .nl, .es, .pt, .at, .lu, .ie, .fi, .sk, .lt, .gr, .hr) : ses comptes Vinted, pour lire son activité et exécuter ses actions. vinted.net : photos de ses annonces. amazonaws.com : bordereaux PDF de Vinted servis depuis Amazon S3. mondialrelay.fr, mondialrelay.be, ws.chronopost.fr, carrier.vintedgo.com : statut public des colis qu'il attend (12 lectures/h au plus) ; pages de suivi chronopost.fr et vintedgo.com : seulement le n° dans l'adresse. vrm.center : l'app VRM qui commande l'extension (données seulement, aucun code). lgonxzrzjcqthjtbdpzo.supabase.co : la base VRM où son espace est rangé (UE). Facultatifs, demandés seulement sur son « Autoriser » et rendus quand il éteint : eBay (ebay.fr, .com, .de, .it, .es, i.ebayimg.com) pour préparer une annonce et récupérer l'étiquette d'une vente ; Leboncoin et Vestiaire Collective (pas encore ouverts) ; getkops.com, kops.gg, v-tools.com, souk.to pour lire ses achats sur son outil d'achat.
<!-- /hotes-court -->

Version complète :

| site | justification |
|---|---|
| `https://*.vinted.fr/*`, `https://*.vinted.com/*`, `https://*.vinted.it/*`, `https://*.vinted.de/*`, `https://*.vinted.be/*`, `https://*.vinted.nl/*`, `https://*.vinted.es/*`, `https://*.vinted.pt/*`, `https://*.vinted.at/*`, `https://*.vinted.lu/*`, `https://*.vinted.ie/*`, `https://*.vinted.fi/*`, `https://*.vinted.sk/*`, `https://*.vinted.lt/*`, `https://*.vinted.gr/*`, `https://*.vinted.hr/*` | Les comptes Vinted de l'utilisateur : lire son activité, exécuter ses actions. Seuls les pays Vinted en euros (plus vinted.com) : une autre monnaie n'est jamais lue ni convertie. |
| `https://*.vinted.net/*` | Les photos de ses annonces Vinted (serveur d'images de Vinted), pour les joindre à la même annonce sur un autre site. |
| `https://*.amazonaws.com/*` | Les bordereaux PDF de Vinted et de Vestiaire Collective sont servis par un stockage Amazon S3 ; l'extension les télécharge pour les ranger avec la vente. |
| facultatif (`optional_host_permissions`) : `https://*.leboncoin.fr/*` | Les comptes Leboncoin de l'utilisateur. Pas demandé à l'installation : seulement quand l'utilisateur touche « Autoriser » dans l'extension ; sans cet accès, rien n'est lu ni fait sur ce site. |
| facultatif (`optional_host_permissions`) : `https://*.ebay.fr/*`, `https://*.ebay.com/*`, `https://*.ebay.de/*`, `https://*.ebay.it/*`, `https://*.ebay.es/*` | Les comptes eBay de l'utilisateur : préparer une annonce depuis VRM, récupérer l'étiquette d'une vente. eBay.de, eBay.it et eBay.es : seulement récupérer l'étiquette d'expédition déjà payée par l'acheteur d'une vente sur ce site (jamais un achat d'étiquette). Pas demandé à l'installation : seulement quand l'utilisateur touche « Autoriser » dans l'extension ; sans cet accès, rien n'est lu ni fait sur ce site. |
| facultatif (`optional_host_permissions`) : `https://i.ebayimg.com/*` | Les photos publiques de SES annonces eBay : seulement l'empreinte d'une photo (jamais l'image, sans cookie), pour reconnaître la même photo qu'une annonce Vinted. Pas demandé à l'installation : seulement quand l'utilisateur touche « Autoriser » dans l'extension ; sans cet accès, rien n'est lu ni fait sur ce site. |
| facultatif (`optional_host_permissions`) : `https://*.vestiairecollective.com/*` | Les comptes Vestiaire Collective de l'utilisateur : lire son activité, publier ou relire l'annonce qu'il dépose depuis VRM. Pas demandé à l'installation : seulement quand l'utilisateur touche « Autoriser » dans l'extension ; sans cet accès, rien n'est lu ni fait sur ce site. |
| `https://www.mondialrelay.fr/*`, `https://www.mondialrelay.be/*`, `https://ws.chronopost.fr/*`, `https://carrier.vintedgo.com/*` | Lire le statut public des colis que l'utilisateur attend (n° de suivi), quand le serveur de VRM ne peut pas le lire ; 12 lectures par heure et par transporteur au plus. |
| `https://www.chronopost.fr/tracking-no-cms/*`, `https://vintedgo.com/*` (scripts de contenu seulement) | Sur une page de suivi ouverte par l'utilisateur, lire seulement l'adresse de la page (le n° de suivi), jamais son contenu. |
| `https://lgonxzrzjcqthjtbdpzo.supabase.co/*` | La base de données de VRM, où l'espace de l'utilisateur est rangé (Union européenne). |
| `https://vrm.center/*` | L'app VRM, qui commande l'extension ; le numéro de la dernière version ; une configuration signée qui ne contient que des DONNÉES (chemins de lecture, noms de champs, traductions de statuts), lue au plus toutes les 6 heures. |
| facultatifs (`optional_host_permissions`) : `https://getkops.com/*`, `https://*.getkops.com/*`, `https://v-tools.com/*`, `https://*.v-tools.com/*`, `https://kops.gg/*`, `https://*.kops.gg/*`, `https://souk.to/*`, `https://*.souk.to/*` | Demandés SEULEMENT quand l'utilisateur l'allume (Paramètres de l'extension puis « Autoriser » de Chrome) : lire, dans son propre espace sur l'outil d'achat qu'il utilise, ses achats et leurs n° de suivi pour les ranger dans VRM. Éteint ⇒ droit rendu à Chrome. |

### Code distant
« **Non, je n'utilise pas de code distant** ». Tout le code est dans le paquet ; les scripts posés dans les pages
(`inject.js`, `lbc-inject.js`, `vc-inject.js`, `vrm-badge.js`) sont des fichiers du paquet ; `chrome.scripting` n'exécute
que des fonctions et des fichiers du paquet. Ce qui vient de vrm.center (commandes, configuration signée) est fait de
données jugées par une liste blanche, jamais exécuté. Vérifié par `audit-web-store.cjs` (arbre du code : ni `eval`,
ni `new Function`, ni `import()`, ni `importScripts`, ni minuterie à chaîne, ni script venu d'une adresse).

### Utilisation des données (cases à cocher)

| catégorie (libellé du formulaire) | coche | ce que c'est chez VRM |
|---|---|---|
| Informations permettant d'identifier personnellement l'utilisateur | ✅ | e-mail du compte VRM, pseudos des comptes de revente ; nom et adresse de livraison des acheteurs sur les commandes |
| Informations sur la santé | ❌ | — |
| Informations financières et de paiement | ✅ | montants des ventes et des achats, soldes du porte-monnaie Vinted (jamais un numéro de carte) |
| Informations d'authentification | ✅ | jetons de session des comptes de revente, session VRM ; e-mail et mot de passe VRM tapés dans l'extension (envoyés une fois au service de connexion de VRM, jamais gardés) |
| Communications personnelles | ✅ | messages des conversations de vente |
| Position | ❌ | — (l'adresse d'un point relais est celle d'un commerce, rangée avec la commande) |
| Historique Web | ❌ | l'adresse des onglets est lue sur l'appareil pour retrouver un onglet, jamais gardée ni envoyée |
| Activité de l'utilisateur | ✅ | l'extension lit les réponses réseau que Vinted (et les sites facultatifs que l'utilisateur a autorisés) envoie à la page ; ni frappes, ni clics enregistrés |
| Contenu du site Web | ✅ | annonces, commandes, photos, bordereaux |

### Certifications (cocher les trois)
Je ne vends ni ne transfère les données à des tiers en dehors des cas d'utilisation approuvés ; je n'utilise pas les
données à des fins sans rapport avec l'objectif unique ; je n'utilise pas les données pour déterminer la solvabilité ou
accorder un prêt.

### Règles de confidentialité (URL)
`https://vrm.center/legal/extension.html`

---

## 3. Onglet « Instructions de test » (pour la personne de Google qui examine)

Compte : celui de démonstration que Julien crée (vide, aucune vraie donnée). Texte (en anglais : les relecteurs le lisent) :
<!-- test -->
Sign in at https://vrm.center with the demo account below (it holds no real data). Install the extension, then open vinted.fr while signed in to any Vinted seller account: the VRM logo card appears on the page and the VRM app lists that account's listings and sales. Every action on a site is started by the user from VRM; automations are off by default and capped (50 actions per hour, one request at a time, stop at the first captcha). The extension acts only for the account signed in to the tab.
<!-- /test -->

---

## 4. Onglet « Distribution »

- **Paiements** : gratuit (l'abonnement se paie sur vrm.center).
- **Visibilité** : **« Non répertoriée »** (décision de Julien, 15 déc.) — installable avec le lien seulement,
  absente des recherches ; l'examen de Google est le même que pour une fiche publique.
- **Régions** : toutes.
