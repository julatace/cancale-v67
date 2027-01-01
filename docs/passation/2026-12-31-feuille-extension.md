# 31 déc. 2026 — La feuille « L'extension » refaite (branche `claude/v19-extfeuille`)

Julien, capture de son iPhone : une carte énorme par compte (11 comptes = 8 écrans), six dates grises et six cadenas répétés sur chaque
compte, le geste utile tout en bas, et « éteinte » alors que l'extension tournait sous un AUTRE compte VRM.

## Ce qui a changé
- `src/etatExtension/FeuilleVoyant.jsx` (chargée au toucher) : la situation en une phrase et SON geste (`situationVoyant`, `regle.js`),
  ce qui attend l'extension (une fois), les comptes en rangées de 56 px, les gestes possibles (une fois), ses navigateurs s'il y en a
  plusieurs, puis le robot.
- Douze situations : lecture, pas su, tout arrêté, autre compte VRM, sans compte VRM, deux extensions, à recharger, muette, trop ancienne,
  en marche (N actions en cours), éteinte (vue quand, sur quoi), jamais vue. L'autre compte VRM n'est jamais nommé. Sa présence d'avant la
  bascule (moins de 4 min) ne la dit plus « en marche ». Du téléphone, l'app ne peut pas savoir qu'elle tourne sous un autre compte :
  « Elle est pourtant ouverte ? » le dit et donne quoi regarder.
- `comptes.js` : ordre (ouvert, puis le plus d'annonces, puis la vente la plus récente) ; repliés = aucune annonce, aucune masquée, aucune
  vente depuis 30 jours ; « pas su » n'est jamais replié. Ordre figé à l'ouverture.
- ⚠️ **Nombre faux corrigé** : « 37 annonces » était `nItems`, les lignes du dressing, vendues comprises (mesuré sur la copie locale : un
  compte en affichait des dizaines pour une seule en vente). La rangée dit maintenant les annonces présentes par la règle « en ligne »
  d'Annonces (`lireAnnoncesParCompte`, App.jsx) ; l'ancien nombre reste dans le détail, nommé « Annonces lues ».
- `RangeeCompte.jsx` est réutilisée par la page Extension (« Détails ») : une rangée par compte, ses gestes rangés par réponse, une raison
  écrite une fois. Connexions : « N comptes pas relus depuis 24 h » et « Ouvrir Vinted » une fois dès deux comptes. Discrétion : les
  comptes dont l'extension n'a rien dit, ensemble.

## Inventaire (rien de perdu)
| avant, sur chaque carte | maintenant |
|---|---|
| état, version, « vue il y a » | situation, en tête |
| « Relu … · le … », « Pas relu seul : … » | détail du compte (la raison générale : en tête) |
| « Lu : annonces · ventes · conversations », six dates | tableau du détail |
| six tuiles et leur raison | une fois pour tous ; dans le détail si les comptes diffèrent |
| « Ouvre Vinted (compte) », « Mets l'extension à jour » | en tête, et dans le détail |
| « Reprends », « Connecte » (du texte) | de vrais boutons |
| « Maintenant » (robot) | en bas de la feuille |

## Contrôles
`scripts/audit-voyant-comptes.cjs` (`--mutation`), `scripts/audit-voyant-extension.cjs`, banc `scripts/bancs/voyant-comptes.cjs`.

Mesuré (onze comptes inventés, extension éteinte) : 5 426 px → 834 px à 390 (7 écrans → 1,1) ; 66 gestes dessinés → 6 ; le banc est rouge
sur l'arbre d'avant (36 contrôles) et vert après, sept situations × 390 et 1440.

⚠️ Fait à savoir : `vite build` a été tué trois fois par manque de mémoire ce soir-là ; le banc a tourné sur la vraie app assemblée par
esbuild seul (mêmes sources, sans la découpe de Vite). À rejouer sur la construction officielle.

Déjà rouges avant ce chantier, laissés tels quels : `extension-claire` (7), `voyant-extension` V4 (le Menu depuis Ventes),
`audit-quoi-de-neuf` (ordre de « retrait-ouvrir-vinted »), `audit-politique-hotes` (AchatsV3.jsx).

## 1er janv. — les trois gestes touchés, photos, réglages qui ne s'ouvraient pas
- Banc `scripts/bancs/voyant-gestes.cjs` (390 et 1440) : « La connecter à ce compte » (une session remise, « En marche » ensuite ; refus ⇒
  phrase et bouton encore vivant), « Reprendre » (un ordre reçu malgré deux touchers ; extension muette ⇒ dit), « Changer de compte VRM »
  (question d'abord, « Annuler », puis l'écran de connexion). Avant, un branchement raté ne disait rien.
- Des changements pas encore envoyés ⇒ la question est « N changements pas encore envoyés » (règle existante de la déconnexion, gardée).
- La photo d'un compte vient de SON profil lu (`harvest_{uid}_profile`) ; l'initiale seulement sans photo. Connexions : la même, et les
  comptes les plus fraîchement relus d'abord.
- ⚠️ Trouvé en route : dans « Réglages Vinted », « Rythme des comptes », « Discrétion » et « Santé des comptes » n'ouvraient RIEN
  (`panneaux` était construit sans les réglages de site). Corrigé et jugé par le même banc.
- **« Pas su » n'est pas « zéro »** : Rythme des comptes (`gestesDuJour`, `rienDit`) et Santé des comptes (`cleSousSante`) écrivent « — » et la
  raison quand rien n'a été dit ou lu de ce compte. `scripts/audit-pas-su-comptes.cjs` (`--mutation`). Le bloc recopié dans l'extension n'a pas bougé.
- L'heure des gestes gardés est sur la 2e ligne ; aucun texte coupé à 390 dans les 5 langues (banc `voyant-gestes`, `SEUL=langues`).
