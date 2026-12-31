# 31 déc. 2026 — Une série de republication ne coupe plus

Julien : « l'extension fait que de couper pendant les republications » · « quand tu cliques sur Tout arrêter, ça ne veut pas forcément
arrêter » · « on voit que ça s'éteint et se rallume directement ».

## La cause de la coupure (sa photo de 18:59)
La session de la page Vinted dure environ 2 h. Le renouvellement écrit le 27 déc. était mort depuis 5.818.2 (`let t = null; if (!t) return
false`) : à la première réponse 401, la série attendait que LUI recharge l'onglet. Désormais VRM recharge SON onglet de travail (une fois
par 10 min, trois échecs au plus), vérifie le compte, et reprend le même article à la même étape.

## Tout ce qui peut interrompre, et ce qui se passe (`audit-serie-tient`)
Ordre inchangé : coffre → brouillon → suppression → mise en ligne. L'article n'est « hors ligne » qu'entre les deux dernières étapes ; le
brouillon complet existe alors toujours chez Vinted.

| ce qui arrive | reprise | ce qu'il voit |
|---|---|---|
| Chrome arrête le fond (30 s sans travail) | seule, 5 à 20 s, à l'étape PROUVÉE | « VRM reprend… » |
| onglet rechargé, fermé, changé d'adresse, mis en veille | seule (onglet rechargé ou rouvert une fois) | la cause, puis la reprise |
| session expirée (401) | seule, par un rechargement de l'onglet de travail | « VRM renouvelle la session Vinted et reprend seul. » |
| Vinted demande vraiment la connexion | dès qu'il est connecté | « Connecte-toi à Vinted » + bouton « Ouvrir Vinted » |
| réseau coupé, ordinateur en veille | seule, attente croissante (15 min au plus), 24 h | la cause et l'heure |
| 429 / 403 | seule à la fin de la pause ; aucune requête avant | l'heure de reprise |
| captcha | jamais seule : lui, puis reprise | « Ouvrir Vinted » |
| plafond de l'heure ou du jour | seule quand la place revient | la limite et l'heure |
| autre compte Vinted dans l'onglet | seule quand le bon compte revient ; rien n'est envoyé entre-temps | le compte attendu |
| « Tout arrêter » | SON « Reprendre » ; entre suppression et mise en ligne : « Remettre en ligne » | « Tout est arrêté » |
| ⟳ ou mise à jour de l'extension | seule ; le voile de l'ancienne copie est remplacé | rien |
| panneau fermé | aucune importance | — |
| deux tâches à la fois | une file, l'une après l'autre | la file |
| photo ou attribut refusé | l'article est mis de côté AVANT toute suppression, la suite continue ; 3 de suite ⇒ arrêt | l'article, la raison, « Réessayer » |
| réponse perdue au brouillon | le brouillon est retrouvé par les photos que VRM a envoyées ; sinon absence prouvée, puis refait | — |
| réponse perdue à la mise en ligne | relue, jamais renvoyée à l'aveugle | — |
| mise en ligne refusée 2 fois | la série s'arrête, aucune autre suppression | l'article + « Remettre en ligne » |

## « Tout arrêter », « Reprendre », « N actions n'ont pas abouti »
Un seul bouton d'arrêt (`boutonArret`, vrm-ui.js) : la page range l'arrêt elle-même, le fond le relit avant chaque requête ; une action
déposée avant l'arrêt ne part plus. « Reprendre » est dans la fenêtre qui le demande. Le compte des échecs ne compte ni un arrêt voulu ni
une action réussie au second essai ; chaque ligne a « Réessayer » et « Ignorer ».

## Les flashs (<voile-continu-regle>)
Filmé (une image à chaque changement, zones comparées) sur une série de 2, extension d'avant : panneau ouvert, aucun éclair mais 2 éléments
refaits à l'identique ; panneau fermé et page rechargée 2 fois (le renouvellement de session), 2 éclairs sur TOUTE la page : le voile
n'était reposé qu'à la fin du chargement. Corrigé à la cause :
- `content.js` repose le même voile avant le premier dessin (textes seuls, au demi-pixel près, « Tout arrêter » actif), relevé par le vrai
  dans la même image ; jamais avec celui de l'écran d'action par-dessus ;
- le voile naît avec la série et ses outils (`vrm-ui.js` d'abord) : avant ce réglage le bouton se déplaçait, 6 clics perdus sur 50 ;
- sous le voile, ni pastille (elle redisait la série) ni robot (une tache floue) ;
- le panneau garde l'élément de la même classe quand un bloc s'ajoute au-dessus (`enfantsRendu`) ; la fenêtre du robot n'est redessinée que
  si elle change.
Pas mesuré : favoris, relecture, réponse IA.

## Bancs
`scripts/audit-serie-tient.cjs` (10 articles, chaque coupure × chaque étape ; `--prouve` = mutations) ·
`scripts/bancs/ext-repub-tient-vrai.cjs` (vrai Chromium : S série coupée, C 50 clics, F flashs ; `BANC_EXT` = l'extension d'avant).
