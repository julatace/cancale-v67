# Fiche Chrome Web Store — les textes à coller (français)

> **1er janv. 2027 : nom, résumé, description et images refaits** (`docs/passation/2027-01-01-boutique.md`).
> 15 déc. 2026 (28 déc. : relue pour la 5.818.0 — Vinted et eBay ouverts, Leboncoin et Vestiaire Collective « bientôt ») · extension **5.818.0** (24 déc. : relue contre le manifeste : 11 autorisations, 24 sites, 16 sites facultatifs) · paquet `public/VRM-extension-webstore.zip` (fabriqué par
> `node scripts/paquet-web-store.cjs`, vérifié par `node scripts/audit-web-store.cjs`).
> Pas à pas : `LISEZMOI.md` (ce dossier). Anglais : `fiche-en.md`.
> ⚠️ Chaque autorisation et chaque site du manifeste a SA ligne ci-dessous, entre accents graves :
> `audit-web-store.cjs` rougit s'il en manque une (une version qui ajoute un droit doit d'abord l'expliquer ici).

---

## 1. Onglet « Fiche Play Store » (Store listing)

**Nom** (lu dans le paquet, `_locales/fr`, rien à taper) : VRM — outil du revendeur

**Résumé** (lu dans le paquet — `_locales/fr/messages.json`, 102 caractères sur 132 permis) :
<!-- resume -->
Relie tes comptes Vinted et eBay à VRM : annonces, ventes, colis et bordereaux, depuis ton navigateur.
<!-- /resume -->

**Description** (à coller telle quelle) :
<!-- description -->
VRM aide les revendeurs de seconde main à tenir leur activité au même endroit. L'extension ajoute un panneau sur Vinted et range tes annonces, tes ventes et tes colis dans ton compte VRM. Tu n'as plus rien à recopier.

CE QUE TU VOIS
• Tes ventes et ton bénéfice, calculé avec tes prix d'achat.
• Tes annonces, avec leurs vues, leurs favoris et ton numéro de rangement.
• Tes messages, tes offres et les acheteurs qui ont mis un article en favori.
• Tes colis : où ils en sont, et les codes de retrait des colis qui t'attendent.
• Tes achats faits avec Kops ou Souk, si tu autorises leur lecture (offres Pro et Elite).

CE QUE TU FAIS, EN UN CLIC
• Imprimer les bordereaux de tes ventes, avec le numéro de rangement de l'article.
• Republier une ou plusieurs annonces, dans l'ordre que tu choisis : VRM en fait une copie, supprime l'ancienne, puis met la copie en ligne.
• Créer, modifier, masquer ou supprimer une annonce, changer un prix.
• Répondre à un message, accepter, refuser ou faire une offre, laisser une évaluation.
• Écrire à une série d'acheteurs qui ont mis un article en favori, avec une offre si tu veux, après avoir relu le texte et la liste.
• Pour eBay, si tu l'autorises : préparer une annonce et récupérer l'étiquette d'une vente.

CE QUI PEUT TOURNER SEUL, SI TU L'ALLUMES
Ces automatismes sont éteints au départ. Une fois allumés, ils agissent sans te redemander :
• accepter, refuser ou contre-proposer une offre selon tes prix ;
• baisser un prix selon ta règle ;
• republier à l'heure choisie ou quand une annonce vieillit, remettre en ligne un article que tu as en plusieurs exemplaires ;
• préparer des brouillons, créer les bordereaux.
Aucun message ne part sans que tu aies vu le texte et le destinataire.

CE QUI EST TOUJOURS ACTIF
Quand la vente d'un article est prouvée sur un autre site relié à VRM, son annonce est masquée sur Vinted, pour ne pas le vendre deux fois. Elle n'est pas supprimée. Cette protection dépend de ton offre.

COMMENT VRM AGIT SUR LE SITE
VRM agit à ta place par des requêtes envoyées depuis la page du site ouverte dans ton navigateur, ou en remplissant son formulaire. Les automatismes laissent entre les gestes des pauses de durée variable, tirées au hasard, et respectent un plafond par heure. Si le site demande une vérification, ils s'arrêtent jusqu'à ce que tu l'aies faite.

TU GARDES LA MAIN
• VRM agit seulement pour le compte ouvert dans l'onglet.
• 50 actions par heure au plus, sauf si tu changes ce réglage (100 au maximum).
• Pendant un travail sur la page, un écran le dit, avec un bouton « Tout arrêter ».

TES DONNÉES
Rien de ton compte de vente ne part vers VRM avant ton accord. L'extension ne lit ni le mot de passe de tes comptes de vente, ni ton historique de navigation. Ce qu'elle lit va dans ton compte VRM. Rien n'est vendu, rien ne sert à la publicité. Si tu utilises l'IA en ligne, l'annonce ou la conversation concernée est envoyée à Google pour préparer le texte. Le détail : https://vrm.center/legal/extension.html

À SAVOIR AVANT D'INSTALLER
• Il faut un compte VRM. Une offre gratuite existe, avec des limites.
• Selon l'offre : les automatismes et le masquage automatique commencent à Starter ; le bénéfice, les numéros donnés par VRM, et Kops ou Souk commencent à Pro. Ce que comprend chaque offre, et si elle est déjà ouverte : https://vrm.center/tarifs
• Les conditions de Vinted n'autorisent pas les outils externes sans son accord : le site peut limiter ou suspendre un compte.

VRM est un outil indépendant. Il n'est ni affilié à Vinted ou eBay, ni approuvé par eux.
<!-- /description -->

**Catégorie** : « Productivité » → **« Outils »** (*Tools*). Si elle n'est pas proposée : « Flux de travail et
planification » (*Workflow & Planning*). Jamais « Shopping » : l'extension ne vend rien à ceux qui visitent.

**Langue** : Français.

**Images** (toutes dans `docs/web-store/images/`, données inventées, faites par `node scripts/web-store-images.cjs`) :

| case de la console | fichier |
|---|---|
| Icône 128 × 128 | `icone-128.png` (la même que celle du paquet, avec la marge de 16 px demandée par Google) |
| Captures 1280 × 800 (dans cet ordre) | `fr/capture-1-accueil.png`, `fr/capture-2-ventes.png`, `fr/capture-3-annonces.png`, `fr/capture-4-republication.png`, `fr/capture-5-acheteurs.png` |
| Petite tuile 440 × 280 (la même pour toutes les langues : Google ne la traduit pas) | `tuile-440x280.png` |
| Bandeau 1400 × 560 (facultatif, le même aussi) | `bandeau-1400x560.png` |

**Site officiel** : `https://vrm.center` · **Assistance** : l'adresse de contact de `src/contact.js` (la même que `public/legal/editeur.js`, déjà posée).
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
| `cookies` | Lire les cookies de session de Vinted (access_token_web, refresh_token_web, anon_id) pour savoir quel compte Vinted est connecté et n'agir qu'au nom de celui-là ; ces jetons ne sont rangés dans l'espace VRM de l'utilisateur que s'il l'accepte (« Autoriser » dans l'extension ; sinon ils ne quittent pas le navigateur), pour exécuter les actions qu'il commande, et pour que le serveur de VRM lise les commandes et les messages de ce compte et renouvelle la session quand le navigateur ne les a pas encore lus ; effacés quand il retire son accord ou supprime son compte. Aucun autre cookie n'est lu. |
| `storage` | Garder l'état de l'extension entre deux réveils du service worker : session VRM, compteurs du plafond d'actions par heure, commandes en attente, dates des tâches. |
| `unlimitedStorage` | Ne jamais perdre cet état parce que le stockage local de 10 Mo serait plein : une écriture refusée ferait oublier une pause ou un plafond de sécurité. Rien n'est envoyé ailleurs pour autant. |
| `alarms` | Relancer les tâches périodiques : relève des comptes (toutes les 10 à 20 minutes), photos en attente, renouvellement de la session VRM. |
| `offscreen` | Ouvrir un document invisible de l'extension pour utiliser le modèle de langue intégré à Chrome (sur l'appareil) quand le service worker ne l'expose pas : rédiger une réponse à un acheteur, si le vendeur l'a activé et que son offre la comprend. Aucune page web chargée. Le modèle tourne sur l'appareil et rien ne part à un fournisseur d'IA ; seul le texte qu'il a écrit est noté dans le journal de l'IA du vendeur, dans son espace VRM (30 jours). |
| `scripting` | Exécuter, dans l'onglet Vinted déjà ouvert par l'utilisateur, les lectures et les actions qu'il commande, depuis la page elle-même (même origine, mêmes cookies). Seuls des fichiers et des fonctions du paquet sont exécutés. |
| `tabs` | Retrouver l'onglet du site ou de VRM déjà ouvert, ouvrir la page utile (VRM, dépôt d'annonce) quand l'utilisateur le demande, et dire à VRM quels sites de revente sont ouverts dans ce navigateur (oui ou non, sans leur adresse) ; l'adresse des onglets n'est ni gardée ni envoyée. |
| `downloads` | Reconnaître le PDF d'un bordereau d'expédition que l'utilisateur télécharge depuis Vinted, pour le ranger avec la vente, et enregistrer les fichiers qu'il demande lui-même (bordereaux PDF, sauvegarde de ses réglages) ; tout autre téléchargement est ignoré. |
| `contextMenus` | Ajouter au clic droit sur l'icône de l'extension l'entrée « État de l'extension ». Aucun autre menu, aucune lecture de page. |
| `power` | Garder l'ordinateur éveillé (l'écran peut s'éteindre) seulement tant qu'une automatisation que l'utilisateur a lui-même allumée est en marche et que son réglage « Garde l'ordinateur éveillé » est allumé ; relâché sinon. |
| `notifications` | Prévenir l'utilisateur sur son ordinateur d'un évènement sur SES comptes : un de ses automatismes qui s'arrête (vérification ou pause demandée par le site), une action qu'il a commandée refusée par le contrôle de sécurité. Un clic ouvre VRM ou le panneau. Aucune publicité. |

### Autorisations d'hôte (une seule case : coller ce tableau en texte, une ligne par site)

| site | justification |
|---|---|
| `https://*.vinted.fr/*`, `https://*.vinted.com/*`, `https://*.vinted.it/*`, `https://*.vinted.de/*`, `https://*.vinted.be/*`, `https://*.vinted.nl/*`, `https://*.vinted.es/*`, `https://*.vinted.pt/*`, `https://*.vinted.at/*`, `https://*.vinted.lu/*`, `https://*.vinted.ie/*`, `https://*.vinted.fi/*`, `https://*.vinted.sk/*`, `https://*.vinted.lt/*`, `https://*.vinted.gr/*`, `https://*.vinted.hr/*` | Les comptes Vinted de l'utilisateur : lire son activité, exécuter ses actions. Seuls les pays Vinted en euros (plus vinted.com) : une autre monnaie n'est jamais lue ni convertie. |
| `https://*.vinted.net/*` | Les photos de ses annonces Vinted (serveur d'images de Vinted), pour les joindre à la même annonce sur un autre site. |
| `https://svc-shipping-labels.s3.amazonaws.com/*`, `https://svc-shipping-labels.s3.eu-central-1.amazonaws.com/*`, `https://svc-shipping-labels.s3-eu-central-1.amazonaws.com/*` | Les PDF des bordereaux de Vinted sont servis par ce stockage Amazon S3, à ces adresses exactes ; l'extension télécharge celui d'une vente pour le ranger avec elle. |
| facultatif (`optional_host_permissions`) : `https://*.ebay.fr/*`, `https://*.ebay.com/*`, `https://*.ebay.de/*`, `https://*.ebay.it/*`, `https://*.ebay.es/*` | Les comptes eBay de l'utilisateur : préparer une annonce depuis VRM, récupérer l'étiquette d'une vente. eBay.de, eBay.it et eBay.es : seulement récupérer l'étiquette d'expédition déjà payée par l'acheteur d'une vente sur ce site (jamais un achat d'étiquette). Pas demandé à l'installation : seulement quand l'utilisateur touche « Autoriser » dans l'extension ; sans cet accès, rien n'est lu ni fait sur ce site. |
| facultatif (`optional_host_permissions`) : `https://i.ebayimg.com/*` | Les photos publiques de SES annonces eBay : seulement l'empreinte d'une photo (jamais l'image, sans cookie), pour reconnaître la même photo qu'une annonce Vinted. Pas demandé à l'installation : seulement quand l'utilisateur touche « Autoriser » dans l'extension ; sans cet accès, rien n'est lu ni fait sur ce site. |
| `https://www.mondialrelay.fr/*`, `https://www.mondialrelay.be/*`, `https://ws.chronopost.fr/*`, `https://carrier.vintedgo.com/*` | Lire le statut public des colis que l'utilisateur attend (n° de suivi), quand le serveur de VRM ne peut pas le lire ; 12 lectures par heure et par transporteur au plus. |
| `https://www.chronopost.fr/tracking-no-cms/*`, `https://vintedgo.com/*` (scripts de contenu seulement) | Sur une page de suivi ouverte par l'utilisateur, lire seulement l'adresse de la page (le n° de suivi), jamais son contenu. |
| `https://lgonxzrzjcqthjtbdpzo.supabase.co/*` | La base de données de VRM, où l'espace de l'utilisateur est rangé (Union européenne). |
| `https://vrm.center/*` | L'app VRM, qui commande l'extension ; le numéro de la dernière version ; une configuration signée qui ne contient que des DONNÉES (chemins de lecture, noms de champs, traductions de statuts) ; une liste d'adresses de lecture de Vinted, non signée, dont l'extension vérifie la forme et qui ne peut désigner que Vinted ; lue au plus toutes les 6 heures. |
| facultatifs (`optional_host_permissions`) : `https://getkops.com/*`, `https://*.getkops.com/*`, `https://kops.gg/*`, `https://*.kops.gg/*`, `https://souk.to/*`, `https://*.souk.to/*` | Kops et Souk, des outils d'achat que l'utilisateur emploie peut-être. Rien n'est demandé à l'installation : Chrome pose la question seulement quand il choisit de lire l'un d'eux et touche « Autoriser » (offres payantes Pro et Elite). L'extension lit alors, dans son propre espace sur cet outil, ses comptes d'achat, ses achats, leur suivi, le point et le code de retrait, et l'aperçu de ses conversations, pour les ranger dans son compte VRM. Elle n'y clique rien et n'y envoie aucun message. Éteint ⇒ l'accès est rendu à Chrome. |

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
| Informations financières et de paiement | ✅ | montants des ventes et des achats, soldes du porte-monnaie Vinted, cotisations sociales affichées ou retenues par Vinted (jamais un numéro de carte) |
| Informations d'authentification | ✅ | jetons de session des comptes de revente, session VRM ; e-mail et mot de passe VRM tapés dans l'extension (envoyés une fois au service de connexion de VRM, jamais gardés) |
| Communications personnelles | ✅ | messages des conversations de vente |
| Position | ❌ | — (l'adresse d'un point relais est celle d'un commerce, rangée avec la commande) |
| Historique Web | ❌ | l'adresse des onglets est lue sur l'appareil pour retrouver un onglet, jamais gardée ni envoyée |
| Activité de l'utilisateur | ✅ | l'extension lit les réponses réseau que Vinted envoie à la page ; ni frappes, ni clics enregistrés |
| Contenu du site Web | ✅ | annonces, commandes, photos, bordereaux |
| Autres données utilisateur (case annoncée par Google en déc. 2026 ; si elle est affichée) | ✅ | relevés techniques : version de l'extension, étapes, codes d'erreur, réglages. Texte à coller : `SOUMETTRE.md` §5 |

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
Two demo accounts are needed: the VRM account below, and the Vinted seller account given under it (both hold no real customer data).
1. Install the extension, open https://www.vinted.fr and sign in with the demo Vinted account.
2. Click the VRM logo on the page and sign in with the demo VRM account.
3. The extension asks for consent before anything from the Vinted account is sent to VRM: click "Yes, store in VRM".
4. The panel lists that account's listings, sales and messages.
How the extension acts on Vinted: it sends requests from the Vinted page open in the user's tab, with the user's own session, or fills in Vinted's form. Actions the user starts: relist (a copy is made, the old listing is deleted, the copy is published), create, edit, hide or delete a listing, change a price, reply, accept, decline or make an offer, leave a review, create a shipping label, and message a series of buyers who favourited an item after checking the text and the list. Automations the seller can switch on (off by default) act without further confirmation: accept, decline or counter offers, lower prices, relist, put a multiple-stock item back online, prepare drafts, create labels. They use pauses of varying, random length between actions, one request at a time, and an hourly cap (50 actions per hour by default, the seller can set 10 to 100). They stop if Vinted asks for a verification, until the seller completes it. In this version, no message is sent automatically. One protection runs without a switch, depending on the plan: an item proven sold on another connected site is hidden on Vinted (not deleted). Paid plans are shown in VRM but subscriptions cannot be purchased at the moment: no payment is needed for this review. The extension acts only for the account signed in to the tab.
<!-- /test -->

---

## 4. Onglet « Distribution »

- **Paiements** : l'extension est gratuite à installer et **contient des achats intégrés : oui** (abonnements facultatifs, payés sur vrm.center).
- **Visibilité** : au choix de Julien le jour du dépôt. « Non répertoriée » (avec le lien seulement, son choix du 15 déc.) ou
  « Publique » (tout le monde la trouve). L'examen de Google a lieu dans les deux cas.
- **Régions** : toutes.

---

## Hors de la boutique — ne rien coller d'ici

Ces accès servent à la version installée à la main. Ils doivent être retirés du paquet de la boutique avant le dépôt (`audit-web-store` H le vérifie).

| accès | |
|---|---|
| `https://*.amazonaws.com/*` | Vestiaire Collective |
| facultatif (`optional_host_permissions`) : `https://*.leboncoin.fr/*` | Les comptes Leboncoin de l'utilisateur. Pas demandé à l'installation : seulement quand l'utilisateur touche « Autoriser » dans l'extension ; sans cet accès, rien n'est lu ni fait sur ce site. |
| facultatif (`optional_host_permissions`) : `https://*.vestiairecollective.com/*` | Les comptes Vestiaire Collective de l'utilisateur : lire son activité, publier ou relire l'annonce qu'il dépose depuis VRM. Pas demandé à l'installation : seulement quand l'utilisateur touche « Autoriser » dans l'extension ; sans cet accès, rien n'est lu ni fait sur ce site. |
