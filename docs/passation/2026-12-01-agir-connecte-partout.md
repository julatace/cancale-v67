# 1er déc. 2026 — Agir seulement si l'extension est connectée (partout) · Messages par compte

Branche `claude/agir-connecte-partout`.

## Demandes de Julien

1. « Je peux agir que si l'extension est connectée dessus. Si elle n'est pas connectée, floute le bouton ou rends-le
   impossible à appuyer, avec un petit message à côté : l'extension n'est pas connectée, tu ne peux pas agir. »
2. Messages : il aime la rangée des plateformes. Ajouter eBay (même à 0), puis les mêmes puces pour chaque COMPTE ;
   « Vestiaire Collective 24 » : le nombre se lisait comme une partie du nom.

## Ce qui est fait

### La ligne courte (une seule, partout)
- `src/agir/court.js` (pur) : verdict de la porte ⇒ famille ⇒ clé `agir.court.*`. Pas d'onglet sur ce compte ⇒
  « Extension pas connectée sur ce compte » ; trop ancienne ⇒ « Extension à mettre à jour » ; captcha/pause ⇒ « en pause » ;
  lecture en cours ⇒ « Vérification de l'extension… » ; eBay ⇒ « eBay pas connecté sur ce compte ». Jamais un mensonge.
- `PasConnectee` (src/agir/Agir.jsx) : cadenas + la ligne ; la phrase longue d'avant (raison ET geste) reste en infobulle et
  pour le lecteur d'écran. Utilisée par `BoutonAgir`, `BoutonExtension`, `RangeeExtension`, le champ « Répondre », le bandeau
  « Lecture seule », eBay. `texteCourt(v)` pour les rangées et les menus.
- `agir.css` : un bouton `data-agir="lecture"` est estompé (opacité .45, gris) et `cursor: not-allowed` ; la ligne garde son
  contraste (jamais d'opacité sur elle). Aucune couleur neuve.
- `jugerCibles(cibles, geste)` (src/agir/porte.js) : un geste sur plusieurs annonces est permis si UNE cible passe la porte ;
  aucune cible ⇒ refusé. `SuitPorte` : un morceau d'un grand écran se rejuge quand la porte change sans rerendre l'écran.

### Les boutons éteints d'avance (avant : allumés, le refus venait au toucher)
Annonces (actions de la sélection Vinted, pause Leboncoin, gestes d'un article, gestes glissés, Republier N et Republier
une annonce, paires qui dorment), ancien écran (gestes d'une paire qui dort, actions de la sélection, Republier N, studio
Baisser/Republier, offres sans réponse), Ma journée (supprimer de Leboncoin), Ventes « À relancer », Leboncoin (Supprimer,
Publier), Publier ailleurs (Leboncoin, Vestiaire), Sneakers (liens du panneau), Prix partout (rangée du panneau),
Messages eBay (Envoyer), eBay (Modifier, Faire une offre, Supprimer — la porte eBay = SON jeton), « À distance »
(Accepter, Refuser, Contre-offre, Répondre, Prix, Masquer, Republier, Bordereau). Imprimer un bordereau DÉJÀ rangé n'est pas
gardé (il ne demande pas l'extension). Voir reste toujours possible.

⚠️ « À distance » ne dépose plus rien pour « plus tard » quand l'ordinateur qui a ce compte est éteint : c'est la règle de Julien.

### Messages
- Puces plateformes : Toutes · Vinted · Leboncoin · eBay · Vestiaire, TOUJOURS (eBay même à 0) ; un site pas lu ⇒ « — ».
- Le nombre est un badge à part (`[data-puce-badge]`, sa pastille) et compte les CONVERSATIONS (fils) de la liste, la même
  source que la liste (avant la recherche) — pas les non lues. L'infobulle et le lecteur d'écran disent « 24 conversations ».
- Puces comptes (`FiltreComptes`, src/natif/FiltrePlateformes.jsx) : Tous les comptes, puis chaque compte (logo du site, nom,
  badge), par identité ; le bouton menu « Compte » est retiré de Messages.
- Le bug : un compte Vestiaire sans compte lu s'appelait « Vestiaire » (le nom du site) et son nombre de conversations
  semblait faire partie du nom. Maintenant : « Compte de l'onglet », « Autre compte », « Compte pas encore su » ; eBay : SON
  pseudo, sinon « Compte principal ».

### Fiabilité des nombres (base réelle, lecture seule, nombres seulement)
- Vestiaire : 112 conversations (8 fils lus + 104 de la liste) ; 24 sans compte lu — c'était le « 24 ». Aucune n'est marquée
  non lue (0 `nonLu: true`) : le nombre n'a jamais été « non lues ».
- Leboncoin : 1 fil. Vinted : 1 421 conversations captées sur 12 comptes (la liste de l'app vient de la lecture Vinted).
- Les lectures `lbc_fil_*` / `vc_fil_*` ne sont pas paginées (plafond 1 000 de Supabase) : sans effet aujourd'hui (10 et 1
  lignes) ; à passer par `lireTout` si ça grandit.

## Preuves
- `node scripts/audit-agir-boutons.cjs` : 61 verts ; `--prouve` : 41 boutons, porte retirée ⇒ rouge chacun, + un départ neuf
  non inventorié ⇒ rouge ; sur origin/main : 42 rouges.
- Banc `scripts/bancs/agir-si-connecte.cjs` : la ligne courte, chaque bouton refusé estompé et inerte, puces eBay et comptes,
  badge séparé ; mutation `bouton-net` (estompage retiré) ⇒ rouge.
- Audits mis à la nouvelle forme : `audit-agir-si-connecte`, `audit-republier-priorite`, `_porte-agir.cjs` ; banc
  `messages-parfaits` (puces comptes au lieu du menu).
