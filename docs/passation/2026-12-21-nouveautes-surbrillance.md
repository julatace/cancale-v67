# 21 déc. 2026 — « Nouveau » : tout ce qui est capté, en surbrillance tant qu'il n'est pas vu

Julien : « chaque nouvelle chose qui est captée par l'extension, les mails, peu importe par où ça vient, ça doit être mis en
surbrillance, tant qu'on ne l'a pas vue » ; puis « les mails, les achats à retirer, vraiment mets l'accent sur ça ».

## La règle (une seule, `src/vu/nouveaute.js`, module pur)
- Chaque liste nourrie par une capture est un **genre** (`ventes`, `annonces`, `achats`, `retraits`, `messages`, `favoris`,
  `emails`, `leboncoin`, `vestiaire`, `ebay`, `litiges`…), chaque ligne une **identité** (n° de transaction, id d'annonce, id
  d'e-mail — jamais un titre, §5) et un **temps de capture** lu dans la DONNÉE (capturedAt, réception d'un e-mail, date de la
  vente, du dernier message de la conversation chez Vinted). **Jamais `updated_at`** de la table (§4.3) : `tempsCapture` ne le
  lit pas, même demandé.
- **Pas su ⇒ pas de surbrillance** : aucun temps, temps illisible ou dans l'avenir (> 36 h).
- **Amorce** : la première fois que le nuage est lu, chaque genre connu reçoit `depuis = maintenant` ; tout ce qui existe est
  « vu ». Rien n'inonde l'écran.
- **Nouveau** = temps de capture après l'amorce du genre ET après la dernière fois qu'il l'a vu (une conversation qui reçoit
  un nouveau message se rallume).
- **Vu** = la marque est restée à l'écran ≥ 1 s (IntersectionObserver, page visible), ou la rangée a été touchée
  (`marquerOuvert`). La marque reste 1,6 s puis s'efface en fondu (0,7 s) ; mouvement réduit : tout de suite.
- **Registre synchronisé** `vrm_captes_vus` (SYNC_KEYS) : `{ v:1, depuis:{genre:ms}, vus:{genre:{id:ms}} }` — vu sur l'iPhone,
  éteint sur l'ordinateur ; fusion champ par champ (`fusion3`). Borné à 2 000 identités par genre (taille de la ligne `main`) ;
  les plus anciennes vues partent et l'amorce du genre monte à la plus récente élaguée (une ligne élaguée ne se rallume pas).

## L'API (pour les autres écrans — `src/vu/Nouveaute.jsx`)
```jsx
import { MarqueNouveau, useNouveautes, marquerOuvert } from '../vu/Nouveaute.jsx';
useNouveautes('ventes', rangs.map((r) => ({ id: r.cle, t: r.vendueLe })));   // le nombre du genre, publié pour le menu
<MarqueNouveau genre="ventes" id={r.cle} t={r.vendueLe}/>                     // dans le titre de la rangée
<MarqueNouveau genre="retraits" id={x.cle} t={arrivee} forte/>               // la variante appuyée (défaut pour emails, retraits)
<LigneConv nouveau={{ genre: 'messages', id, t }} …/>                         // les rangées de conversation la portent en prop
```
La marque teinte SEULE sa rangée hôte (attribut `data-vrm-nouveau` sur la plus proche `li`/`tr`/`[role=listitem]`/`.n-rangee`/
`.n-v3-ligne`, ou `[data-nouveau-hote]`) : aucun écran n'est restylé. Style : `src/vu/nouveaute.css` — teinte de l'accent à 7 %
(forte : 11 % + filet de 3 px à gauche + arrivée de 0,42 s), diode 6 px, « Nouveau » (`vu.nouveau`, 5 langues). Ni orange, ni
rouge, ni pastille. Menu, colonne et barre : `DiodeNouveaux` (diode + nombre ; jamais le même nombre que le badge « à faire » ;
dans la barre du bas seulement quand aucun autre badge n'y est).

## Écrans branchés
Ventes (à envoyer, en route ; nombre au menu) · Annonces (rangées et cartes ; nombre) · E-mails (forte ; nombre, première
page) · Messages : la liste des fils de toutes les plateformes (`src/ecrans/FilsTous.jsx`, identité `vinted:{compte}:{conv}`, temps
= dernier message du fil ; nombre) et les rangées Vinted de Comptabilite (même identité), Leboncoin, Vestiaire, eBay (questions,
messages) · Favoris (personnes) · Colis à retirer (forte) : les rangées « À retirer » d'Achats (`src/natif/ecrans/AchatsV3.jsx`
`RangeeCode`) et la liste des points (`src/natif/RetraitsPoints.jsx`, remplace le point local `n-rp-point-neuf`) — même identité
(le colis), nombre sur Achats · Leboncoin (ventes) · Vestiaire (annonces) · eBay (ventes).

## Pas branché, et pourquoi
- **Achats (les achats eux-mêmes)** : la branche `claude/numeros-achats-21dec` a son propre registre (`src/achats/achatsNouveaux.js`, local à
  l'appareil, un achat SANS date s'allume). À la fusion : remplacer par `useNouveautes('achats', …)` + `<MarqueNouveau genre="achats">`
  (garder `data-av-nouveau`) ; noter qu'ici « sans date ⇒ pas su ⇒ rien ».
- **Retours et litiges** : le modèle (`src/retoursLitigesCas.js`) ne porte aucun temps de capture ⇒ « pas su » ⇒ rien. Il faut
  d'abord y poser la date de la carte / du retour lue.
- **Bordereaux** (« un nouveau bordereau capté par mail ») : la rangée de vente ne porte pas l'heure de capture du bordereau
  (`src/ventes/modeleVentes.js`) ; à ajouter (`bordAt`) puis `<MarqueNouveau genre="bordereaux" id={r.cle} t={r.bordAt} forte/>`.
- Le nombre du menu est celui de la DERNIÈRE visite de l'écran (mémoire de l'appareil `vrm_captes_n`) : un écran jamais ouvert
  depuis une capture ne le compte pas encore.

## Preuves
- `node scripts/audit-nouveautes-captees.cjs --mutation` : amorce, nouveau → vu, `updated_at` ignoré, pas su, élagage, deux
  appareils, branchement ; 8 mutations, toutes rouges.
- Banc `scripts/bancs/nouveautes-captees.cjs` (390 tactile et 1470) : une capture neuve porte la marque, elle s'éteint après
  avoir été vue ; sans registre (amorce), rien ne s'allume.
