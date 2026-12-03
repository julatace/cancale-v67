# Leçons de ces trois jours

- **Deux sessions publient l'extension en même temps** : relire `CODE_VERSION` de main juste avant de fusionner ;
  un lot à nous a dû être renuméroté deux fois.
- **Une PR peut viser la mauvaise base** (#1665 visait `claude/brancher-vrm`) : vérifier `base.ref == main` avant de dire « en ligne ».
- **Fusionner vite sans CI complète casse main** : #1672 a dû réparer une vingtaine de rouges. Après chaque train,
  lancer la suite complète, pas seulement les contrôles de la PR.
- **Le budget de vitesse est le goulot** : un import croisé (`LienAide` → `RetraitsPoints`) a fait entrer un écran entier
  dans le démarrage. Chercher les imports avant de relever un plafond.
- **Le conteneur redémarre et tue les agents** : un agent perdu = sa branche seule reste. Pousser à chaque commit.
- **Disque** : 85 % au 3 déc. Supprimer les worktrees finis (`/home/user/wt/*`) et les dossiers temporaires des bancs.
- **GitHub GraphQL indisponible** dans ces sessions : `gh api` REST (`gh pr list` échoue).
- Julien rejette les propositions visuelles sans référence : lui montrer 2 ou 3 directions riches en captures, il choisit.
