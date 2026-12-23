# 23 déc. — Messages complet : envoyer une photo, Messages partout, suggestions justes

Julien (23 déc.) : « répondre directement aux conversations […] accepter, refuser, faire une offre, envoyer un message, envoyer
une photo, absolument tout » ; « les messages apparaissent que dans Ma journée » ; « les suggestions sont pas ouf » ;
« Leboncoin, on s'en occupe pas tout de suite. Vinted et eBay ».

Deux branches :
- extension `claude/ext-messages-photo-23dec` (depuis le train 17 `claude/ext-mesure-23dec`) — **5.784.0** ;
- app `claude/messages-complet-23dec` (depuis `claude/train-app-6-23dec`).
⚠️ L'app seule laisse le « + photo » ÉTEINT (« Mets à jour l'extension ») : `photomessage` n'entre dans `EXT_CAPACITES` qu'avec le
train de l'extension (ligne d'une seule ligne, conflictuelle : posée dans la branche extension seulement). `audit-a-distance` D1 est
rouge sur la branche app SEULE (le bloc `<a-distance-regle>` de background.js est dans la branche extension) : fusionner les deux
ensemble (ou l'extension d'abord).

## 1. Envoyer une photo (Vinted)
- **App** : le rond « + » à gauche du champ (`src/messages/PhotosComposer.jsx`, chargé avec le champ) ; feuille Photothèque ·
  Appareil photo · photos de l'article (par identité : l'annonce de la conversation) ; 4 photos au plus, la bande au-dessus du
  champ ; compressées dans le navigateur (≤ 1 600 px, JPEG ≤ 1,2 Mo, `src/messages/photoMessage.js`, empreinte SHA-256) ;
  rangées le temps de l'envoi dans des lignes `cmd_photo_*` à lui (RLS, jamais `main`, jamais dans la commande) ; la commande à
  distance `photo` part par la porte (`envoyerPhotosGeste`, `src/agir/porte.js` ; `GESTES_AGIR.vinted.photo`, `capExigee`).
  Bulle « envoi… / envoyé / pas parti (raison) » ; une photo pas partie revient dans la bande (rien ne repart seul).
- **Extension 5.784** (`envoyerPhotosConversation`) : relit les lignes (taille + empreinte), lit une photo d'annonce sur
  vinted.net, gardes (compte de l'onglet, réserve de gestes, pause 403/429, une requête à la fois), téléverse chaque photo
  (`/api/v2/photos`, jeton de la page, aucun `Authorization`), répond avec `photo_temp_uuids` (liste blanche `ECRITURES_PHOTO_MSG`),
  « fait » seulement RELU dans la conversation, lignes effacées à la fin (envoyée, refusée, périmée).
- ⚠️ **Non mesuré** sur un vrai compte (le conteneur n'atteint pas vinted.fr) : la forme vient du code existant (réponse
  `photo_temp_uuids`, téléversement de Republier) ; `photo[type]` vaut `message` par défaut et est APPRIS de la page /inbox
  (`apprendreTypePhotoMessage`). Au premier essai réel : une photo refusée dit l'étape (« téléversement ») et rien ne part.
- Leboncoin, Vestiaire : rien ajouté (décision du 23 déc.). eBay : `AddMemberMessageRTQ` ne porte pas de photo : pas fait.
- Contrôles : `audit-photo-message.cjs` (vrai background.js, 19 verts, 6 mutations rouges, rouge sur 5.779) ; banc
  `messages-photo.cjs` (390/1512, clair/sombre ; rouge sur un build sans `photomessage`).

## 2. Messages partout
Le rond Messages (pastille = `nonLus`, une source) est dans la tête des 5 écrans de la barre du bas, juste avant le menu ;
à l'ordinateur « Messages » est une entrée fixe de la tête de la colonne (sorti de « Gestion »). La barre du bas ne change pas.
Banc `messages-partout.cjs` (un toucher depuis chacun des 5 écrans, retour à l'écran d'avant, aucun rond hors de l'écran,
même place, même pastille). ⚠️ À 390, le titre « Annonces » est coupé (« Annonc… ») : 5 ronds (voyant, +, Messages, ⋯, menu) —
à trancher par Julien (le voyant du 19 déc. ou le « ⋯ »).

## 3. Suggestions de réponse (branche extension : blocs partagés recopiés dans background.js)
Sources : les réponses rapides (`rrPropositions`, src/reponsesRapides.js, puces) et la « Réponse proposée » (`raDecider` +
`raModele`, src/reponseAcheteur.js ; l'IA de Chrome passe par la même décision et le même filtre).
`audit-suggestions-messages.cjs` : 26 conversations inventées, jugées (pertinente, exacte, ≤ 120 signes, naturelle, 2 puces au
plus, aucune quand rien ne convient) ; 18/26 rouges sur 5.783, 26/26 vertes, 7 mutations rouges.
Corrigé : coupe (« elle taille grand ? ») ≠ taille ; pointure demandée ≠ celle de l'annonce ; photo demandée avant la mesure ;
remerciement ⇒ un merci ; message hostile ⇒ rien (au vendeur) ; échange refusé ; « Bonjour » (ni « Coucou » ni « Hello »),
pas de pseudo d'identifiant ; 2 puces au plus. Audits mis à la décision : `audit-reponses-rapides` R2, `audit-ia-reponses-revue`.
⚠️ `audit-ia-reponses-revue` V1 et ÉVITER sont rouges AUSSI sur le train 17 d'origine (« exclusion-pas-sue », Membres exclus) : pas
de ce lot.

## 4. Parité avec Vintex (messagerie)
Voir le rapport de fin de session (tableau) ; filtres plateforme/compte et zone Favoris : DÉJÀ là (`FilsTous.jsx`,
`BarreSitesComptes`, choix gardés) ; refonte de l'écran : pas faite dans ce lot.

## 5. Pour la nouvelle navigation (agent d'architecture, décisions du 23 déc.)
- `FilsTous` (écran Messages) prend `site` : un site IMPOSÉ (`site="vinted"` / `"ebay"`) — liste filtrée, puce des sites cachée,
  filtre des comptes gardé ; sans `site` : tous les sites et les filtres. Il ne suppose jamais qu'il est ouvert par le rond.
- Le rond Messages de la tête passe par `ongletMessagesVisible()` (src/App.jsx, exportée) : la navigation la branche ; elle rend
  `false` aujourd'hui (le rond s'affiche sur les 5 écrans).
- Suggestions PAR SITE : `src/messages/suggestionsSites.js`, clé `vrm_suggestions_sites` ({sites:{vinted,ebay}, comptes:{'vinted:<id>'}}),
  défaut = l'état d'avant (Vinted allumé, eBay éteint), le compte l'emporte ; `poserSuggestions` pour « Réglages Vinted / eBay ».
  La Réponse proposée et les puces Vinted sont gardées par `suggestionsAllumees`. `audit-suggestions-sites.cjs` (« eBay seul » ⇒
  rien côté Vinted ; 4 mutations rouges). Clé non encore dans SYNC_KEYS (réglage de l'appareil) : à décider avec l'écran de réglage.
