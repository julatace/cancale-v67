# 24 déc. — Compte bloqué ou restreint : « Republier mes N annonces sur <autre compte> »

Demande de Julien (23 déc., 16 h 41) : « quand ton compte est bloqué, propose de republier toutes les annonces sur un autre compte ».

## Ce qui est livré
- Règle PURE `src/enAttente/republierAilleurs.js` :
  - compte HORS SERVICE = banni (profil lu), restreint ou suspendu (bandeau lu, restriction sans `fin`) — `restrictionsEnCours` (src/compteRestreint.js), la même lecture que `peutAgir` ;
  - CIBLE = un autre compte Vinted relié (`vinted_accounts`), ni hors service, ni retiré (`vinted_accounts_hidden`), ni d'achats / personnel (`vrm_roles_comptes`) ;
  - aucune cible ⇒ AUCUN geste ; une ⇒ « sur <nom> », pré-choisie ; plusieurs ⇒ « sur un autre compte », il choisit ;
  - le nombre est LU (dossier : la règle de la feuille, `annoncesAReprendre` ; coque : `meta->>nItems`), sinon la phrase sans nombre.
- Carte de la coque (`src/CompteBloque.jsx`) : la carte « restreint / suspendu » porte le geste (le plein ; OK devient secondaire) ; la question « Vinted a bloqué X » le porte en 2ᵉ bouton (« Oui » garde le plein). Son toucher ouvre le dossier En attente (`ouvrirEnAttente`) sur la reprise pré-remplie (`demanderRepublierAilleurs`, prise une fois, 30 s).
- Dossier En attente (`src/enAttente/EnAttente.jsx`) : le groupe « Compte bloqué ou restreint » liste aussi les restreints/suspendus qui ont une cible ; la rangée « Republier mes N annonces sur X » ouvre la feuille « Reprendre » avec `ouInitial` (la cible dans « Où », modifiable). Un banni sans autre compte garde « Reprendre {nom} » (Leboncoin, Vestiaire, eBay).

## Pourquoi la reprise et pas l'atelier « Republier »
L'atelier Republier supprime et recrée SUR LE MÊME compte (celui de l'onglet) ; l'extension y refuse tout geste sur un compte restreint (`republication` ∈ `CR_GESTES_INTERDITS`). La reprise (29 nov., `src/enAttente/reprise.js`) est le chemin existant qui va d'un compte à l'autre sans rien inventer :
coffre (fiche VRM, N° gardé par identité, photos d'origine telles quelles) → publication sur le compte cible par le chemin habituel (compte de l'onglet, plafonds de l'extension) → la suppression de l'ancienne annonce en dernier, SON toucher, une fois le compte débloqué (« Annonces en double »). Aucune retouche ni marque de photo (§3 « changer de compte » refusé).

## Preuves
- `node scripts/audit-compte-bloque-republier.cjs` : 34 verts ; rouge sur le code d'avant (12 rouges) ; `--mutation` : 9 mutations, 9 rouges.
- Banc `scripts/bancs/compte-bloque-republier.cjs` (F restreint + autre compte, 390/1512 clair/sombre, jusqu'aux fiches écrites ; G aucun autre compte ; H banni ; I compte d'achats). Voir la ligne de l'état actuel pour son passage.
