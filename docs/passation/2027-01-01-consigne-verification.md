# Consigne commune — vérification de toute l'app (1er janv. 2027)

Julien : « Tout doit être parfait ». Des gens vont payer la semaine prochaine. Chaque session a UNE zone, sa propre machine, sa propre branche.

- **Lis CLAUDE.md en entier**, puis `docs/passation/2026-12-31-demandes-soir.md`. Les règles (§2, §3, §5) passent avant tout.
- **Base** : `origin/claude/v19-reunion`. Ta branche : `claude/v20-<zone>`. Pousse à chaque commit. **Aucune PR** (la file GitHub est réservée), aucune fusion, aucun déploiement.
- **Méthode** : construis l'app sur ta machine, ouvre CHAQUE écran et chaque état de ta zone (vide, un article, 1 000 articles, panne, hors ligne, sans abonnement) à 390 tactile et 1512, clair et sombre, avec les bancs et leurs données inventées. Regarde les captures. Touche chaque bouton : fait-il ce qu'il dit ? Chaque chiffre est-il vrai, chaque phrase aussi ?
- **Note chaque écran sur 10** comme un client exigeant qui paie 20 € : beau, simple, juste, rapide. En dessous de 9, corrige et note à nouveau. Le défaut le plus fréquent selon Julien : trop de texte, petit, gris ; pas de gros chiffre ni d'action claire.
- **Corrige à la cause**, preuve rouge avant / verte après. Jamais un test affaibli ou sauté, jamais une fonction ou un bouton retiré. « Aujourd'hui » sur iPhone garde sa mise en page.
- **Base de production : aucune requête.** Aucune donnée inventée en production, aucune migration, aucun paiement ouvert, aucune version d'extension montée ni zip refait (dis seulement si l'extension change). Dépôt PUBLIC : aucune donnée réelle, aucun pseudo, aucune clé. Textes visibles par `tr()` en 5 langues ; « article », jamais « paire ».
- **Hors de ta zone** : note le défaut, ne le corrige pas (d'autres sessions refont Annonces, Ventes, Achats, Favoris, Messages, eBay, Menu, cotisations, ordinateur, vitesse).
- **À la fin** : `docs/passation/2027-01-01-<zone>.md` (note avant/après par écran, défauts trouvés, corrigés, restants, pas prouvés), puis un message court à la session qui t'a lancée : branche, commit, notes, ce qui reste.
