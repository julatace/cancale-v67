# 29 déc. 2026 — revue « ventes » : corrections

Branche `claude/v18-rv-ventes-29dec` (depuis `claude/v18-suite-28dec`, puis fusionnée avec elle). 18 constats revus, 16 corrigés (2 en partie).

## Corrigé
- **Litiges (#0, en partie)** : une lecture ratée reprend la dernière lecture réussie de la même requête (6 h au plus), et retente 30 s plus tard au lieu de chaque rendu. Sans aucune lecture réussie, l'état reste « pas su » (`audit-litige-vente` L8 l'exige). Les conversations rangées ne se relisent plus qu'une fois toutes les 10 min (`convsGardees`).
- **Litige puis versement** : si l'argent arrive APRÈS le signalement, la vente compte comme reçue (`_litigeAt`, `finaliseeAuVersement`). Si l'argent est arrivé avant, le litige reste. Recopié dans `api/_lib/ventes-regle.js` par le script.
- **Réclamations sans côté** : elles sont lues avec leur n° de transaction, jamais avec un suffixe deviné.
- **Retours et litiges** : la couleur « encre » remplace le vert (le vert reste réservé à une hausse), et un bouton actif a un aspect neutre. Le bouton « Répondre dans VRM » apparaît quand le geste existe. Un cas sans titre s'affiche « Sans titre », jamais « N° ». Les textes disent quoi faire.
- **Bordereau prêt** : « Ouvrir le PDF » et la mention qu'il est prêt.
- **Écran litiges** : tant que les ventes ou les e-mails sont en cours de lecture, l'écran affiche « en cours », jamais « rien ».
- **Annulations** : un remboursement fait sur une transaction de retour compte comme un « retour » (`retourParTransaction`), dans Ventes et dans Stats.
- **Vitesse** : les comptes cachés de Ventes ne rendent rien (`compteSeul`). Les ventes Vestiaire et les factures Pro sont gardées en mémoire, et le maximum du tableau suit les clés.
- **Vues de ventes** : tout est traduit, avec les 4 formes de bouton, des cibles de 44 px et « Pourquoi ? ».
- **Fiabilité du bénéfice** : elle est traduite en 5 langues (`fv.*`, `trOu`), avec les mêmes phrases en français.
- **Aujourd'hui** : une vente eBay en £ ou $ à envoyer est affichée dans sa devise, comme dans Ventes, et plus comme « montant inconnu ».

## Écarté ou resté
- #15 : la partie « 30 px » était fausse (la cible fait déjà 44 px). Les textes sont maintenant traduits.
- background.js n'a pas été touché, donc aucun patch n'était nécessaire.

## Audits
Verts : litige-vente, etats-vinted (+ mutations), ventes-annulees, litiges-ecran (+ nouveaux contrôles), montant-a-expedier (+ A8b, B3c, rouges sans le correctif), ventes-e2 (+ --prouve), bilan-semaine (copie identique), traduction, tdz, variables, regroupe-comptes, revue-argent, et ceux listés dans les commits.
Rouge déjà avant ces corrections : `audit-studio` (S3, ordre des imports CSS), sans lien avec ce travail.

Geste de Julien : aucun.
