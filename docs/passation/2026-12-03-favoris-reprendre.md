# 3 déc. 2026 — Favoris : « Reprendre l’envoi » dans la fenêtre (extension 5.517.0)

## Ce que Julien a vu
Extension 5.501.0, vinted.fr/?vrm=panneau&page=automatisations, Favoris. La fenêtre « Messages aux favoris »
(« 0 sur 2 envoyés », l’article « En attente ») disait « « Tout arrêter » est posé : touche « Reprendre » » — mais elle
n’avait AUCUN bouton « Reprendre » : seulement « Mettre en pause » et… « Tout arrêter ». Les seuls boutons de reprise
(`data-fav6-reprendre`, panneau) étaient derrière la fenêtre, qui bloque la page. Rien ne partait, il était coincé.
La vignette à côté de « Message pour l’article » était grise et vide, avec le titre « Article ».

## Cause du drapeau
« Tout arrêter » se lit à trois sources, la plus récente gagne (`toutArreteDepuis`) : ce Chrome (`vrmToutArrete`), l’app
(`vinted_discretion.tout`) et **les autres Chrome / profils du même compte** (`ta` de la ligne `discretion_partagee`, lue par
`actionsAutresNavigateurs`). La porte de la file (`porteDiscretion` → `attenteAvantFavori`) lit les trois. Mais son
« Envoyer » (5.459.3 : « ton Envoyer vaut reprise ») ne levait le drapeau que s’il le voyait **dans ce Chrome**
(`toutArreteDepuis(null)`). Un « Tout arrêter » touché dans un autre profil (mode ordinateur allumé : un profil par compte)
ou un autre navigateur — par exemple le bouton « Tout arrêter » de cette même fenêtre lors d’un envoi précédent
(`arreterDepuisEcran` pose le drapeau GLOBAL, tous comptes) — n’était donc pas levé par l’envoi, et retenait la file
(`attente: 'tout_arrete'`) sans aucun bouton pour reprendre.

## Ce qui change (5.517.0)
- `vrm-action.js` (la fenêtre) : `attente === 'tout_arrete'` ⇒ « Envoi arrêté. » et UN bouton plein « Reprendre l’envoi »
  (`data-fav-tout-reprendre`), qui envoie `{ from:'vrm-badge', action:'toutArreter', on:false }` — la porte de
  `data-fav6-reprendre`. Ni « Mettre en pause » ni « Tout arrêter » pendant l’arrêt. « Réduire » reste.
- `vrm-badge.js` (panneau, Accueil) : la même file retenue montre « Envoi arrêté. » et « Reprendre l’envoi » juste à côté
  (avant : « Touche « Reprendre » dans Détails » et un bouton « Tout arrêter »).
- `background.js` : SON « Reprendre » (panneau, fenêtre, app) relance aussitôt une file de favoris active
  (`relancerFavorisApresReprise`, le tour repasse par toutes les gardes) ; « Envoyer » lit le drapeau comme la porte
  (avec les autres Chrome du compte) et le lève. La sûreté reste : le drapeau bloque toujours les gestes automatiques,
  seul SON toucher le lève.
- La vignette : l’article posé par le fond s’il est connu, sinon celui de la rangée en cours / qui attend (même file,
  même identifiant) ; rien de connu ⇒ ni vignette vide ni « Article ».
- Textes par `vrm-ui.js` (fr, en, es, it, de) : `fa_e_att_tout_arrete`, `fa_tout_arrete`, `fa_reprendre_envoi`, `fa_reprendre_ko`.

## Preuve
`scripts/bancs/favoris-reprendre.cjs` (vrai vrm-ui.js + vrm-action.js + vrm-badge.js, faux `chrome`, données inventées) :
57 verts ; sur origin/main (`BANC_RACINE`) rouge (R1–R4, P1 : la capture de Julien reproduite) ; mutations (porte
toujours fausse ; message changé) ⇒ rouge.

## Geste de Julien
Installer l’extension 5.517.0 (remplacer le dossier, ⟳ dans chaque Chrome / profil).
