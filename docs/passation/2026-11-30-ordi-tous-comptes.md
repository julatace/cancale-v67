# 30 nov. — Un ordinateur toujours allumé avec TOUS les comptes

Julien (30 nov.) : il met tous ses comptes sur un vieil ordinateur, tous connectés en même
temps, extension allumée sur chacun, et veut TOUT faire depuis l'app (messages, offres,
favoris) « si l'extension est allumée ».

## Ce qui existe déjà (vérifié dans le code, 30 nov.)
- `src/agir/peutAgir.js` §2b « À DISTANCE » : l'app choisit un navigateur ALLUMÉ (présence
  < `ADIST_ALLUME_MS`) qui tient CE compte dans son onglet, et dépose la commande
  `cmd_dist_{id}` ; chaque navigateur est une présence distincte. Gestes Vinted par la file :
  répondre, accepter / refuser / contre-offre, favoris, republier, baisser, masquer, vacances,
  créer, bordereau. Leboncoin : répondre, accepter/refuser (5.466), prix…
- Une session Vinted par navigateur : il faut UN profil Chrome par compte (chacun son
  extension, branchée au même compte VRM, un onglet vinted.fr ouvert).

## Le trou à combler (domaine de l'agent extension — non touché ici)
- La porte de discrétion (`porteDiscretion`, background.js) tient « un compte à la fois » et
  « la même série pas partout en même temps » par `chrome.storage.local` (`vrmVerrouCompte`,
  `vrmSeries`) : c'est PAR PROFIL. Plusieurs profils sur la même machine ne se voient pas :
  leurs gestes AUTOMATIQUES (favoris auto, republication, baisses) peuvent partir au même
  moment sur plusieurs comptes. La règle validée le 12 nov. (« jamais deux comptes à la fois
  sur un ordinateur ni la même action partout au même moment ») n'est donc pas tenue dans ce
  montage. Piste : un verrou partagé par le serveur entre les présences du même vendeur
  (ligne `actions_compte_` existe déjà pour « les autres Chrome du compte », mais par compte,
  pas par vendeur). Les gestes qu'il lance lui-même depuis l'app ne sont pas concernés.
- Ne PAS chercher à masquer que les comptes partagent l'appareil (refusé, §3).
