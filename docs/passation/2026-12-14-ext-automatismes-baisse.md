# 14 déc. — Automatismes de baisse : les défauts confirmés (branche `claude/ext-fix-baisse-14dec`)

Audit des automatismes du 14 déc. (liste « baisse », 7 constats + le doublon « prise coupée » de la liste « coupure »).
Preuve commune : `scripts/audit-baisse-coupures.cjs` (le VRAI `background.js` dans un vm, `_fond-vm.cjs`) —
`--prouve` joue chaque mutation (elle doit rougir) et le code d'`origin/main` (les contrôles nommés doivent rougir).
La version de l'extension n'est PAS montée (l'intégration le fera une seule fois).

## A. Une baisse « prise » puis coupée restait « pris » à vie (haute)
- **Avant** : la prise (`attente → pris`) est notée avant d'agir ; worker tué / Chrome fermé pendant le geste ⇒ aucune
  issue écrite, rien ne relisait un `pris`, et `cmdsPrixRegle` (3 règles) + le cycle de vie sautaient l'annonce pour toujours.
- **Après** : `reprendrePrisCoupes` (appelé par `prixAttenteTickUn` après `viderPrixAttIssues`) tranche une prise sans
  issue depuis 30 min par le prix RANGÉ relu APRÈS la prise (dressing Vinted, `lbc_listings.seenAt`, `vc_listings.vuAt`),
  sans aucune requête vers le site ni rejouer l'écriture : prix voulu ⇒ `fait` ; prix d'avant ⇒ `refuse` `coupee` ;
  autre ⇒ `incertain` `coupee-ecart` ; rien relu en 24 h ⇒ `incertain` `coupee-pas-relue`. Défense : `cmdPrixBloque` —
  un `pris` de plus de 6 h ne bloque plus (règles Vinted/Leboncoin/Vestiaire, cycle de vie ; `prisLe` projeté).
  L'app dit « Coupée avant de partir : rien n'a changé » / « Coupée en route : vérifie le prix » (5 langues, `PrixPartout.jsx`).
- **Preuve** : A1–A9 ; rouges sur origin/main : A1 A2 A3 A5 A7 ; 7/7 mutations.

## B. La règle Vinted exigeait un « format appris » que le chemin par défaut n'utilise plus (haute)
- **Avant** : `regleBaisseTickUn` sautait toute annonce sans `vrm_vinted_modele[id].corps` (lu en `select=data` à chaque
  passage, §4.4), alors que `baisserPrixVinted` n'en a besoin que sur le formulaire (`vrmModifChemin: 'interface'`) ;
  par défaut (requêtes de la page, 5.569) il relit l'annonce. Les `raisons` étaient jetées : rien n'était dit.
- **Après** : `cheminModif()` ; format exigé seulement en `interface`, lu projeté pour les seules annonces dues
  (`c{k}:data->"{id}"->>corps`, par 40). Le bilan du passage (`vrmRegleBaisseBilan[uid]` : dues, raisons) est rangé
  pour le panneau/l'app (l'affichage de ce bilan n'est pas fait ici).
- **Preuve** : B1–B3 ; rouges sur origin/main ; mutations « format exigé partout », « jamais exigé », « bilan pas rangé ».
