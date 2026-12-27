# 26 déc. — « Copie Vintex », et les pannes trouvées

## Ce que Julien demande (ses mots)
- « une refonte totale de VRM dans le style de Vintex, dans l'application et dans l'extension […] sobre, minimaliste, fluide […] bien sûr en noir ».
- « tous les réglages doivent être là d'office » ; « délai entre les publications […] la première peut commencer maintenant » ; « la croix ne marche pas, réessayer ne marche pas ».
- « un VRM Observateur qui regarde tout ce que fait Vintex » (captures de Vintex envoyées : Articles liste et grille, Mon stock, Commandes, Conversations, Automatisations, Paramètres, fenêtre Republication).

## Causes PROUVÉES
| ce qu'il voyait | cause | correction (5.805.0) |
|---|---|---|
| messages, favoris, ventes vieux de 3 à 12 jours | la nouvelle boîte de Vinted range la personne dans `opposite_users[].data` : VRM la refusait ; conversations par uuid sautées | `personneDeBoite`, `commandesBoiteUn` |
| « Vinted demande de ralentir » alors que Vintex passe | onglet **vinted.com** : `api.vinted.com/messaging/main/inbox` ⇒ 403 ⇒ VRM se met lui-même en pause 15 min pour TOUT | sur vinted.com cette adresse n'est plus demandée (`boiteRefusee`) ; la boîte que la page reçoit reste captée |
| republication « 0 sur 3 », « Réessayer » sans effet | la série mourait à la première pause ; le bouton n'était relié à rien pour une série | elle attend et repart seule (`pauseJusqua`) ; `retourGeste` ⇒ `atelierReprendre` |
| la bulle fermée revenait | la croix ne disait pas « vu » | `retourVu` |
| photo à l'envers | le bouton « ⇅ » sans mot | « À l'envers » écrit, « Réinitialiser » |
| l'IA ne remplissait rien | `gemini-2.5-flash` retiré par Google le 1er déc. (404) | `gemini-3.5-flash-lite` ; propriétaire : repli sur le plus récent ; clients : toujours fermés sans banc PRÊT |
| annonces eBay dans l'espace Vinted | filtre de site ignoré | `siteEspAE` |

La pause sur 403 (§3) n'est ni raccourcie ni contournée.

## Pas prouvé, à dire
- La croix de « Créer une annonce » : jamais reproduite (13 contrôles verts) ; seule la fuite d'historique est prouvée et corrigée.
- L'IA : le remplacement est vérifié sur un faux Google (le vrai n'est pas joignable d'ici) ; à confirmer dans les journaux après sa prochaine annonce.
- L'Observateur ne voit pas les requêtes parties du FOND d'une autre extension (Chrome les cache) ; celles faites dans la page, oui.

## Reste (ordre)
1. Refonte style Vintex, en noir : extension (Annonces liste/grille, Ventes, Messages, Automatisations, Paramètres), puis app.
2. Rapport de l'Observateur ⇒ mêmes demandes, mêmes délais.
3. Rond Messages d'Aujourd'hui ; cartes de retrait ; lien vers l'e-mail ; « À expédier » dans Ventes (capture avant) ; statistiques ; dépôt de 150 photos ; déplacer / recadrer la photo librement.
« Boost favoris » de Vintex (faux favoris) : pas repris. « Dupliquer » : refusé le 23 déc.

## ⚠️ Décision qui suit (26 déc., après la 5.805.0)
Julien : « Ne modifie pas sur iPhone, mais sur l'ordi, sinon c'est pas mal ». La refonte ne touche QUE l'ordinateur (≥ 761 px). La 5.805.0 a déjà changé l'écran Annonces du panneau à la largeur d'un téléphone (cartes, barre de sélection) : à remettre comme avant dans la prochaine version ; les CORRECTIONS restent des deux côtés.
