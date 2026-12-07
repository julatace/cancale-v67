# 3 déc. 2026 — « Les messages aux favoris ont intérêt à marcher » (ext. 5.520.0, branche `claude/favoris-marche`)

Julien : « les messages aux favoris ont intérêt à marcher, tu ne me parles pas de bouton redémarrer de merde qui ne marche
pas », puis « tout doit être irréprochable sur l'extension, est-ce que ça marche sur Vestiaire et Leboncoin ? ».

Règle posée : **il touche « Envoyer », les messages partent.** Aucun drapeau caché, aucun bouton « Reprendre ». Chaque
garde-fou (cadence, captcha, pause 403/429, un compte à la fois, compte de l'onglet) dit sa raison en une phrase et repart
SEUL.

## Causes trouvées (Vinted, favoris)

1. **« Envoyer » (5.517) ne levait « Tout arrêter » que s'il VOYAIT le drapeau au clic.** Lecture des autres Chrome ratée
   (base lente), ou horloge d'un autre ordinateur en avance (drapeau daté jusqu'à +60 s accepté) ⇒ le drapeau restait, la
   porte retenait la file en `tout_arrete`.
2. **Le test d'arrêt du tour ne lisait que ce Chrome et l'app**, la porte lisait aussi les autres profils ⇒ un arrêt posé
   dans un autre profil RETENAIT la file (attente + bouton) au lieu de la finir.
3. **La vérification (captcha) ne se levait que sur « Reprendre »** (ou la reprise de l'app), même celle d'un autre profil.
4. **Mode ordinateur allumé : un tour d'écriture tenu par un autre profil** transformait le favori déjà réservé en
   « à vérifier » (`reponse_inconnue`), jamais renvoyé.
5. **La pause Vinted n'avait pas de borne à la lecture** (horloge reculée ⇒ plusieurs jours).

## Ce qui change (background.js 5.520)

- `leverToutArretePourEnvoi(autres)` : SON envoi lève « Tout arrêter » (ce Chrome, l'app, les autres Chrome lus), daté
  APRÈS tout drapeau vu — toujours, même si rien n'est vu. Utilisé par les favoris Vinted, Vestiaire (j'aime : messages
  `envoyerVcFav` et offres `offrirAuxAimesVc`) et Leboncoin (« Leur écrire »).
- Le tour lit les autres profils (`toutArreteDepuis(autres)`) et un arrêt **finit** l'envoi (jamais une attente avec bouton).
- `noterLuNormal` (à chaque capture de page rangée) + `luNormalDepuis` : une vérification locale ou d'un autre profil se
  lève SEULE dès que la page Vinted de CE compte répond normalement 15 s après. `repriseVerifSeule` reprend la MÊME file.
- Tour d'écriture pris AVANT de réserver ; `{code:'tour', rienParti}` ⇒ quota (réessayé), jamais « à vérifier ».
- `pauseVinted` bornée à 24 h depuis son début.
- Vestiaire et Leboncoin : une attente qui finit seule (15/h, 45/h, ouverture du site, autre compte) **attend et repart**
  (au lancement : acceptée avec `attendreMs` ; pendant la série : `prochain` reposé) — avant, la série s'arrêtait en
  promettant « la suite attend ».
- Fenêtre (`vrm-action.js`) et panneau (`vrm-badge.js`) : plus aucun bouton « Reprendre » ; vérification faite ⇒ la fenêtre
  demande la reprise au fond seule, une fois.

## Preuves

| contrôle | main | branche | mutations |
|---|---|---|---|
| `audit-favoris-marche.cjs` (M1–M6, vrai `background.js` + vraie file serveur) | 10 rouges | vert | 7/7 rouges (`--prouve`) |
| `audit-vc-favoris-messages.cjs` (V8, V10) | rouge | vert | — |
| `audit-lbc-vc-interesses.cjs` (L3 : 15/h attend, Tout arrêter levé par Envoyer, arrêt pendant) | 3 rouges | vert | `toutArreteRetient`, `attenteArrete`, `attenteRefus` rouges |
| `audit-favoris-sites.cjs` (A6, A8 : offres aux j'aime) | 6 rouges | vert | `attenteArreteSerie`, `attenteRefusAuClic`, `toutArreteRetientClic` |
| banc `favoris-reprendre.cjs` (aucun « Reprendre », reprise seule après vérification) | 15 rouges | 51 verts | `reprendreSeul` retiré ⇒ 6 rouges |

Mutations d'`audit-lbc-vc-interesses --prouve` déjà cassées sur main (texte introuvable / mauvaise cible), recalées :
`partenaireSort`, `annonceIgnoree`, `sansConfirmation`.

## Base de production (lecture seule, rien écrit)

Des `ta: {on:true}` anciens restent sur des lignes `actions_compte_{uid}_{nav}` d'anciens profils (27 nov. → 1er déc.) ;
`main.vinted_discretion.tout` est `on:false` ; `discretion_partagee` : verrou périmé, `ecriture` vide. Avec la 5.520, aucun ne
retient plus un envoi qu'il lance (son « Envoyer » les date en arrière).

## Ce qui ne se vérifie qu'avec un vrai navigateur connecté

La vraie page de vérification de Vinted (le moment où elle disparaît), le bouton « Envoyer » appris de la page Leboncoin
et Vestiaire, les publications et pauses Leboncoin par la page, les compteurs de modération Vestiaire (lus au passage).

## Geste de Julien

Installer la 5.520.0 (remplacer le dossier, ⟳ dans chaque Chrome).
