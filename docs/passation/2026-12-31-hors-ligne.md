# Le mode hors ligne, en une règle — 31 déc. 2026 (v19)

Julien : « Le mode hors ligne doit être parfait et doit vraiment montrer les dernières données ; il doit avoir une vraie structure parce que
là il bouge dans tous les sens. »

**La règle vit dans un seul fichier : `src/horsLigneRegle.js`** (son en-tête la dit en six points). Banc : `scripts/bancs/v19-hors-ligne.cjs`
(filme chaque écran toutes les 100 ms, données inventées). Audit avec mutations : `scripts/audit-v19-hors-ligne.cjs`.

## Ce qui a été filmé avant
Aujourd'hui, Annonces, Ventes, Achats, À retirer, Messages, Argent, Stock rouverts sans réseau, 390 px :
- trois écrans se suivaient : la copie figée, l'écran vrai ouvert au bout de 2,5 s quoi qu'il en soit (compteurs vides), puis le même rempli ;
- deux mentions à deux places (« Vu à 18:13 », puis un badge flottant posé SUR les codes de retrait) ;
- la copie d'Achats sans sa barre « ‹ Achats » (60 px), puis 16 px trop bas ;
- au retour, « Envoi de 214 gestes… » sans qu'aucun geste n'ait été fait, dans une rangée qui poussait la page de 56 px.

## Les causes, et ce qui change
| cause | correction |
|---|---|
| L'écran vrai s'ouvrait à 2,5 s, lu ou pas | `quandCalme` : il ne prend la place que POSÉ (aucune lecture en vol, aucun compteur vide, rien qui change) ; plafond 8 s |
| Le réseau coupé app ouverte : lectures ratées jusqu'à la vérification suivante | la porte change d'état sur `offline`, tout de suite |
| Base en panne (5xx) : un autre circuit, écrans vides | même état, `cause: 'base'` ; même laissez-passer (7 jours, même session), même lecture seule ; on n'en sort que si la BASE répond (`REQUETE_SONDE_BASE`) |
| Au retour, tout l'écran remonté, ou la page rechargée | `EVT_RETOUR` : relectures en place |
| `photoK`, titre, photo recopiés par l'app = « gestes » | `CHAMPS_RECOPIES_FICHE` : plus des gestes (ils partent par la file ordinaire) |
| Une réponse de plus de 1,5 Mo jamais gardée | 6 Mo |
| La barre du site prise pour un bandeau passager ; blocs cachés absents de la copie | gardés dans la copie (`SCHEMA_COPIE` 5) |
| Une copie prise seulement 4 s + 2,5 s après l'ouverture | 1,5 s, repoussée tant que l'écran se remplit |
| Stock sans copie | il en a une |
| Une lecture servie par l'appareil rajeunissait l'heure des données | jamais hors ligne |
| Le titre de la copie écrit en 1,4 d'interligne (hérité de l'écran de démarrage) | `#vrm-apercu` part des valeurs de la page |
| La vraie rangée d'onglets, sans ses nombres, montrée par-dessus la copie | elle attend ses nombres ; hors ligne, jamais |
| La colonne de l'ordinateur vide 5,5 s, puis « eBay » et « Propriétaire » partis (trois essais au serveur) | la dernière réponse lue de ce compte, tout de suite ; relue au retour |
| « Favoris en cours de lecture », « Mis à jour à l'instant », « Pas enregistré » dits hors ligne | ils se taisent |
| La forme grise dessinait ses onglets à côté de ceux de la copie | elle se tait quand une copie est annoncée (900 ms au plus) |
| Un bouton « connecté » relu de l'appareil | `agir.raison.hors-ligne`, éteint, se rallume seul |

## À savoir
- ⚠️ Changement de portée : un **503** de la vérification à l'ouverture ouvre maintenant l'app en lecture seule SI le laissez-passer est valide
  (avant : écran bloquant après 15 s). Un refus (401, séparation non confirmée) ferme toujours.
- LENT n'est pas hors ligne : rien n'y change, la copie tient la place.
- Une base en panne depuis plus d'une heure garde SA carte (le vrai geste).
