# 17 déc. — Favoris : Vestiaire repart, Vinted reprend seul (extension 5.685.0)

Julien : « les messages aux favoris Vestiaire ne marchent pas du tout » ; côté Vinted, la série s'est arrêtée sur
« Vinted a demandé une vérification » et n'a plus bougé ; l'extension a dit « Vinted refuse… » alors que, selon lui,
Vinted n'avait rien refusé.

## Ce qui a été mesuré (base de production, lecture seule, scalaires projetés)

- **Son Chrome n'était PAS en 5.676.0** : `presence_1ce54e03b359daf1` et `ext_appareil_…` disent `5.635.0` (Chrome Mac,
  comptes Vinted 3175765377 et Vestiaire 37451417). Le seul navigateur en 5.676.0 est Orion (`presence_186323ce13a3bfca`).
- **Vinted** : `actions_compte_3175765377_e7826bf7ced34388` porte `arret: "deconnecte"`, posé à 20:31:44Z (un 401 rendu à
  une requête DE LA PAGE), `jour.n = 0`. Pendant ce temps la page capturait normalement (profil 21:38:08, annonces
  21:38:10, `wreq_web_api_auth_refresh` 21:38:11, favoris 21:41:15) — Vinted répondait. `relais_ext.pauseJusqua = 0` :
  aucune pause de Vinted. `panel_diag_capture` : `arret_deconnecte = 65`, `arret_deconnecte_leve = 60`.
- **Cause Vinted** : l'arrêt « déconnecté » n'était levé que par une REQUÊTE DE LA PAGE réussie ; or la seule série qui
  en fait (les favoris) est bloquée par cet arrêt ⇒ posé pour toujours. Et il était **mal nommé** :
  `arretAvantMessageFavori` rendait `vinted_robot` pour TOUT arrêt (« vérification de Vinted »), la file rendait
  `vinted_refus` (« Vinted a refusé l'envoi ») à chaque porte de VRM qui n'avait pas de raison (statut 0).
- **Vestiaire** : `panel_diag_capture.vc_fav_channel_400 = 3` — la toute PREMIÈRE requête de la série,
  `POST apiv2 /chat/channel/` avec le corps appris le 28 nov. (`{buyerId, sellerId, productId}`), refusée 400 avant tout
  message. `vc_recon` montre la page ouvrir ses conversations en 200 (`POST /chat/channel/ → 200`). Le corps exact refusé
  n'est que dans `vrmVcFavDiag` (local), jamais en base.

## Ce qui change

- **Vinted** (`background.js`) : `leverArretSurLecture` — une lecture normale de SA page (capture acceptée) plus de 15 s
  après l'arrêt lève `captcha` ET `deconnecte` (jamais `moderation`, jamais sur un délai), le robot dit « Vinted répond :
  c'est reparti », la série reprend seule dans ses limites. Le captcha reste un arrêt (`rj.m_verification` :
  « Vinted demande une vérification · fais-la sur vinted.fr »).
- **Étiquettes** : nouvelle raison `vrm_attend` (« VRM attend : recharge ta page vinted.fr ») pour l'arrêt « déconnecté »
  et toute porte de VRM ; `vinted_refus` seulement sur un VRAI 4xx de Vinted ; `vinted_robot` seulement sur un vrai captcha.
  Extension, file serveur (`ATTENTES_FILE`), app (`favorisProgression`, `favorisEcran`), panneau, 5 langues.
- **Vestiaire** (`vc-inject.js`) : quand la page ouvre UNE conversation (son clic sur un j'aime de la cloche), VRM
  apprend sa forme — adresse, paramètres, corps en GABARIT (`{ $vrm: 'acheteur' }`…), NOMS d'en-têtes ; aucun
  identifiant, aucune valeur d'en-tête gardés (`vrmVcCanalRecette`) — et rejoue CETTE forme. Sans recette, un 400 à
  l'ouverture arrête la série à la première personne avec le geste « Conversation refusée · ouvre ce j'aime dans la
  cloche ». « Envoyé » seulement RELU dans le fil (même id, même texte, même vendeur) ; sinon « pas confirmé ». Chaque
  refus dit son étape en court (canal, jeton, messagerie, message, offre).

## Preuves

- `scripts/audit-vc-favoris-messages.cjs` V15/V16 (forme de la page exigée par le faux Vestiaire, avant/après
  apprentissage, relecture perdue) + mutations `recetteIgnoree`, `recettePasApprise`, `reluRetire`, `canalMesureeSaute`,
  `recetteAvecIds`.
- `scripts/audit-favoris-marche.cjs` M7/M8 (arrêt déconnecté levé par une lecture, pas à 2 s, modération jamais, captcha
  reste « vinted_robot » ; 4xx réel ⇒ refus de Vinted, statut 0 ⇒ `vrm_attend`) + mutations `deconnecte`, `etiquette`, `refus0`.

## Geste de Julien

1. Installer 5.685.0 dans SON Chrome (celui-là était encore en 5.635), recharger vinted.fr et vestiairecollective.com.
2. Sur Vestiaire, ouvrir UN j'aime dans la cloche (la page ouvre la conversation, VRM apprend), puis « Envoyer ».
3. Sur Vinted, si une vraie vérification s'affiche : la faire ; VRM reprend seul.
