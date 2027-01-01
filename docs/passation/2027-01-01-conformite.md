# 1er janvier 2027 · L'extension relue comme un examinateur, puis comme un nouvel utilisateur

Branche `claude/v20-conformite` (partie de `claude/v20-extension`). **Le code de l'extension a changé** : aucune version montée, aucun
zip refait (à l'intégration). Tout est mesuré sur le paquet de la boutique dans un vrai Chromium, face au faux Vinted des bancs,
données inventées. Aucune requête à la base de production.

⚠️ Les pages de developer.chrome.com ne s'ouvrent pas depuis ce conteneur. Les règles ci-dessous viennent d'**extraits** rendus par la
recherche limitée à ce site, pas des pages entières. À relire une fois depuis un navigateur : `blog/cws-policy-updates-2026`,
`docs/webstore/program-policies/user-data-faq`, `docs/webstore/troubleshooting`, `blog/cws-updates-dec-2026`.

## Corrigé

| défaut prouvé | correction | preuve |
|---|---|---|
| Paquet de la boutique : le profil, les annonces, les ventes et les achats partaient dans VRM **avant** toute réponse à la question, et restaient après un « Non » | `<accord-avant-capture>` (background.js) : rien ne part sans « Oui » ; la question nomme ce qui part et mène à la page de confidentialité. Le zip installé à la main garde sa règle | banc `accord` : 7 rouges avant, 0 après |
| La présence du navigateur (`presence_*`, `relais_ext`) et l'aperçu des favoris donnaient le n° et le pseudo du compte avant l'accord, et après un « Non » | la présence part sans ce compte ; les appels à VRM qui le nomment attendent l'accord | banc A1, A1b, A5, A13 ; `audit-accord-avant-capture` (4 mutations, toutes rouges) |
| Après un « Non » donné avant que le pseudo soit lu, aucun bouton pour dire oui plus tard | « Capter ce compte » s'affiche avec le n° du compte | banc A15, rouge puis vert |
| « Rien ne part sans ton accord » (question de la session) : faux, seule la session attendait | « Ta session ne part pas sans ton accord », cinq langues | relu |
| Fenêtre étroite (360 px) : « Garder le conseillé » couvrait « Choisir ton rythme » | la rangée passe à la ligne | banc L6, rouge en 3 langues puis vert |
| Un nouveau voyait « ~0 min gagnées grâce à VRM » et quatre zéros, pour une semaine d'avant son installation | pas de carte quand tout est à zéro ; « pas su » reste dit | capture |
| Vérification anti-robot au premier « Mettre à jour » : le panneau parlait d'une « pause » | « Vinted demande une vérification » | banc `refus` P4c, rouge puis vert |
| Page de confidentialité : ne disait ni l'accord d'avant collecte, ni le nom et l'adresse des acheteurs, et rangeait le masquage « vendue ailleurs » parmi les automatismes éteints alors qu'il est toujours actif | `public/legal/extension.html` | relu contre le code |

## Deuxième passe (v20-extension 80129ae4 fusionnée)

| défaut prouvé | correction | preuve |
|---|---|---|
| Le résumé du paquet nommait Leboncoin et Vestiaire, fermés | résumé de `claude/v19-livraison-3`, cinq langues | `audit-resume-plateformes` : 5 rouges puis 0 |
| Dans le paquet de la boutique, 11 automatisations gardaient une rangée et un interrupteur alors que l'envoi y est coupé | ni rangée ni interrupteur ; une phrase dit pourquoi (Automatisations, Favoris, L'IA) ; ce qui marche garde le sien | banc `coupes` : 5 rouges puis 11 verts |
| Icône 128 sans marge | 16 px transparents (16, 32, 48 inchangées), générateur aligné | `audit-logo-vrm` : rouge sur l'ancienne |
| Question d'accord : un pavé, et « Rien n'est vendu » ambigu chez un vendeur | deux paragraphes, « Tes données ne sont jamais vendues », « tu peux changer d'avis quand tu veux » (« Délier » existe) | relu à l'image, banc `accord` 17 verts |

**Où et pourquoi l'envoi est coupé** : `messageAutoPermis` (background.js:27), sur `PAQUET_BOUTIQUE` (:25). Relecture Web Store du
29 décembre, règle « Spam » : pas de message envoyé pour l'utilisateur sans qu'il puisse confirmer le contenu et les destinataires. Écrit
dans le code et dans `rapports-29-31dec/store-checklist-julien.md` (« À savoir ») ; **aucune décision de Julien mot pour mot trouvée**.
Rien n'a changé dans l'envoi. L'envoi sur clic passe cette porte comme dans la source (`audit-boutique-messages` B7, mutation rouge).
⚠️ Le « stock automatique » est coupé par ricochet (il vit dans `apresVenteTick`, :90931) alors que ce n'est pas un message : à décider.

## Chaque autorisation

Toutes servent ; **aucune ajoutée, aucune retirée**. Lignes de `background.js` sauf mention.

| droit | usage | indispensable | risque |
|---|---|---|---|
| `cookies` | 1816, 11980, 24208 : trois cookies Vinted nommés | oui (quel compte est connecté) | moyen : données d'authentification, à justifier |
| `tabs` | 422, 1294, 1657… (48 recherches) | oui | moyen : avertissement « historique de navigation » |
| `scripting` | 6178, 17565, 21041… fonctions et fichiers du paquet | oui | faible |
| `downloads` | 7582, 52957, 53905 (fichiers demandés), 11385 (seuls les PDF de bordereaux) | oui | faible ; pourrait se demander au premier bordereau |
| `power` | 46194, 46234 : ordinateur éveillé pendant un automatisme allumé | non vitale | faible ; pourrait se demander au moment du réglage |
| `notifications`, `contextMenus`, `offscreen`, `alarms`, `storage`, `unlimitedStorage` | 25842 · 356 · 67758 · 21103 · partout | oui | faible |
| Vinted (16 pays), `vinted.net`, vrm.center, Supabase | le produit | oui | — |
| trois stockages Amazon exacts | 11321 : les PDF de bordereaux de Vinted | oui | faible |
| Mondial Relay (2), Chronopost, Vinted Go | 21751-21754 : statut public d'un colis, quand le serveur ne sait pas le lire | oui pour la fonction | faible ; pourrait se demander au premier colis |
| facultatifs Leboncoin, Vestiaire, `*.amazonaws.com` | `autoriser.js`, 97234 | fermés aux clients ; servent aux anciens abonnés | **moyen** : accès demandé pour des sites « bientôt » |
| facultatifs eBay, `i.ebayimg.com` | préparer une annonce, étiquette | oui | faible |
| facultatifs getkops, kops, souk | achats d'un outil tiers, éteint par défaut | non vitale | moyen : loin de l'objectif unique |

Passer une autorisation d'« obligatoire » à « facultative » ne désactive personne mais coupe la fonction jusqu'au clic : à décider.

## Code et sécurité
Aucun code distant ni construit, aucun code masqué (`paquet-web-store.cjs` : « prêt », 95 fichiers), CSP `script-src 'self'`,
seule la clé publique de la base est embarquée. Messages : origine et fenêtre vérifiées dans chaque écoute lue ; messages externes de
vrm.center seul. `popup.html` refuse tout cadre hors des sites permis. Du code écrit dans un titre, un pseudo, un message ne
devient ni balise ni script (banc `injection`). Les 46 `innerHTML` n'ont pas été relus un par un.

## Nouvel utilisateur
Banc `scripts/bancs/ext-nouvel-utilisateur.cjs` : `accord`, `ecrans`, `pannes`, `refus`, `langues`, `acces`, `poids`, `injection`.
- Clavier : logo, Entrée, Tab, Échap ; foyer visible partout ; 14 écrans sans bouton muet ni texte sous le contraste AA.
- Page Vinted : prête 5 ms plus tard, 0,25 s de calcul et 13 Mo en plus (ce conteneur, page légère : pas la vraie page Vinted).
- Boutons du paquet de la boutique (`ext-chaque-bouton`, premier niveau : Accueil, Annonces, Ventes, Messages, Automatisations) :
  aucun sans effet, aucun recouvert. Un « défaut » sur l'Accueil : le bouton d'heure change de texte pendant le banc.

## ⚠️ Avant de déposer
`public/VRM-extension-webstore.zip` tel qu'il est dans la branche (5.823.3) **ne doit pas être déposé** : la ligne `<paquet-boutique>` n'y est pas,
donc ni la coupure des messages automatiques, ni l'accord d'avant collecte. Nouvelle version, zips refaits, puis `audit-web-store` vert.

## Reste, à décider
1. **Commentaires du paquet** : 5 Mo de notes internes (citations, 494 mentions d'autres outils, « discrétion ») partent chez Google et
   se lisent chez tous ceux qui installent. Retirer les commentaires du seul paquet est permis (ce n'est pas du code masqué), mais change la
   règle « une seule ligne de différence » de `audit-extension-zip` §8 et `audit-web-store`.
2. **Leboncoin et Vestiaire** : les retirer du paquet de la boutique jusqu'à leur ouverture (facultatifs : revenir ne désactive personne).
3. **Fiche** : « Tout est éteint au départ » est faux pour le masquage « vendue ailleurs » (toujours actif) ; ajouter l'accord d'avant
   collecte. Pratiques de confidentialité : cocher aussi les informations personnelles (nom et adresse des acheteurs) et l'authentification.
4. La page de confidentialité de l'extension n'existe qu'en français, et la question y mène dans les cinq langues.
5. L'examinateur a besoin d'un compte VRM de démonstration et d'un compte Vinted, sinon il ne voit que l'écran de connexion.

## Pas prouvé
Les vrais sites (aucune connexion), la vraie vérification de Vinted, l'affichage réel des avertissements de Chrome à l'installation,
les boutons de second niveau sur le paquet de la boutique, une mise à jour depuis une version déjà installée.

## Troisième passe : le paquet de la boutique fabriqué à part

Le paquet reste la source, à trois différences près, toutes dans `scripts/_paquet-boutique.cjs` (le paquet manuel, Orion, Firefox et Safari ne changent pas) :

1. la ligne `<paquet-boutique>` à `true` ;
2. les accès facultatifs de Leboncoin et de Vestiaire retirés du manifeste, avec `*.amazonaws.com` ;
3. les commentaires retirés (acorn pour le JavaScript, postcss pour les styles des pages). Bibliothèques tierces et licences intactes.

| sujet | état |
|---|---|
| Stock automatique | rallumé ; les messages d'après-vente et l'évaluation restent coupés par deux verrous (`apresVentePermis`, puis juste avant le geste). `audit-boutique-messages` B8 : rouge si l'un des deux sens casse |
| Sites fermés | `eteinteIci` répond « éteinte » dans la boutique, même chez le propriétaire ; `autoriser.html` n'offre que ce que le manifeste déclare. Banc `ext-nouvel-utilisateur --seul=fermes` : 4 rouges sur le code d'avant |
| Kops, Souk | GARDÉS : la lecture est ouverte aux clients de Tout VRM (`tiersDansOffre`, rangée du panneau) |
| Stockage Amazon | `*.amazonaws.com` ne servait qu'aux bordereaux de Vestiaire. Ceux de Vinted ont trois adresses exactes, inchangées : `svc-shipping-labels.s3.amazonaws.com`, `.s3.eu-central-1.`, `.s3-eu-central-1.` |
| Même code | `comparer` : l'arbre du programme (noms, chaînes, texte brut) est identique des deux côtés, et il ne reste aucun commentaire. Sept altérations essayées, sept rouges |
| Concurrents | zéro nom dans les textes et les pages ; 46 noms internes (constantes, clés de réglages déjà rangées chez les vendeurs) restent, liste FERMÉE `NOMS_INTERNES`. Les renommer demande une reprise des réglages : pas fait |
| Mise à jour 5.823.2 → paquet | `--seul=maj` : numéros, cadence, accord, session gardés, aucune question reposée ; qui n'avait jamais répondu est interrogé avant toute lecture |

⚠️ La version de la boutique a un AUTRE identifiant que le dossier installé à la main : chez quelqu'un qui passe de l'un à l'autre, ce n'est
pas une mise à jour. Les numéros et réglages reviennent du compte VRM ; il se reconnecte et redonne son accord, et doit retirer l'ancienne.
Non joué : deux extensions installées côte à côte, et la vraie boutique.

⚠️ Qui a besoin de Leboncoin ou de Vestiaire dans l'extension (le propriétaire) garde le paquet installé à la main.

À refaire à la livraison : les zips de `public/` (les audits de zip restent rouges d'ici là, prouvés verts sur une copie aux zips refaits).

## Deux VRM ensemble (le zip et la boutique), essayées côte à côte

Une seule agit : la boutique d'abord, sinon la plus récente (règle `copieGagne`, 5.775). L'essai dans Chromium a montré trois manques, corrigés :

- un onglet Vinted ouvert AVANT l'installation n'annonçait rien, et la page ne s'annonçait que sept fois : les deux copies pouvaient
  s'ignorer. Le fond s'annonce maintenant à l'installation et avant tout geste (au plus toutes les 4 min), `<copie-dite-regle>` ;
- la carte affichée restait celle de la première arrivée, même en pause : celle qui travaille prend sa place ;
- rien ne disait de retirer l'ancienne : bandeau dans le panneau et ligne dans la fenêtre de l'icône, avec « Ouvrir les extensions ».

Banc : `ext-nouvel-utilisateur.cjs --seul=deux` (D0 à D16), la vraie 5.823.2 à côté du paquet fabriqué. Limites : une version
d'avant la 5.775 n'entend pas l'annonce (l'app, elle, passe en lecture seule dès que deux extensions répondent) ; si la copie de la
boutique n'est pas connectée à VRM, aucune des deux n'agit.

## Contrôle « comme un examinateur de Google » (1er janv., soir)

Le zip publié (5.825.0) et le paquet refait avec les corrections ci-dessous (à publier en 5.826.0) ont été déballés et essayés dans Chromium.
Règles lues par les extraits de la recherche seulement : `developer.chrome.com` n'est pas ouvert depuis l'atelier de Claude.

- **Autorisations** : les onze servent (appel trouvé dans le code du zip ; `unlimitedStorage` est un quota, sans appel). Aucune retirée, aucune ajoutée.
- **Corrigé, paquet de la boutique** : `web_accessible_resources` ne nomme plus Leboncoin ni Vestiaire (`manifesteBoutique`).
- **Corrigé, code lisible** : `vrm-gestion-regles.js` n'est plus sur une ligne de 93 000 caractères (136 ⇒ 180 Ko) ; l'adresse `cdn.jsdelivr.net`, jamais
  appelée par l'extension, ne voyage plus dans `vrm-tampon-app.js`.
- **Corrigé, textes** : « pause de prudence » au lieu de « pause de discrétion », « Vinted peut limiter ton compte » au lieu de « te repérer » (5 langues).
- **Corrigé, deux VRM** : sur un ordinateur lent, la carte de la boutique redemande sans limite de temps si elle doit remplacer l'ancienne (elle abandonnait après 20 essais).
- **Politique** (`/legal/extension.html`) : ce qui n'existe que dans la version à la main est nommé ; la page de désinstallation est dite ; résumé en anglais.
  Elle doit être EN LIGNE avant le dépôt.
- **Essayé** : accueil, connexion, refus, accord, pannes, langues, mise à jour, deux VRM, parcours complet app + extension ; la vraie fenêtre
  d'autorisation de Chrome pour eBay et Kops, refusée puis acceptée.
