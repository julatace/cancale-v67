# 29 déc. — revue « ext-panneau » : les constats corrigés

Branche `claude/v18-rv-ext-panneau-29dec` (partie de `claude/v18-suite-28dec`). Extension toujours **5.818.0**, les zips ont été refaits.
Constats : `revue/ext-panneau.json`, 34 au total. **32 corrigés, 0 écarté, 2 confiés à ext-moteur** (`background.js` ne m'appartient pas ;
le patch est dans le bloc-notes : `patch-ext-panneau-pour-moteur.patch`).

## Corrigés
- **Minuteries qui tournaient à vide** : « prochaine lecture dans N s » (vrm-badge, s'arrête quand le réglage n'est plus affiché) ;
  le suivi des séries de publication du robot (vrm-capte : arrêté après 5 réponses ratées, ou quand la série est arrêtée ou finie) ;
  la carte Kops de la fenêtre (popup : rendu réconcilié, minuterie posée seulement quand rien n'est enfoncé).
- **Colis à retirer** : une carte « peut-être en double » n'entre plus dans le nombre ni dans la somme de l'Accueil (§5).
- **Bordereaux lus en double** quand l'onglet revient (vrm-capte) : un bordereau déjà dit par le robot n'est pas redit.
- **Robot** : le toucher pendant qu'il parle le coupe pour de bon ; une fin de bulle n'efface plus une file pleine.
- **Île « Bravo »** : coche et contour en encre (#F5F5F7), plus de vert ; boutons de 44 px.
- **Langues** : textes visibles et étiquettes pour lecteurs d'écran passés par `T()` en 5 langues : le badge (Annonces, Favoris,
  Tous), la fenêtre (connexion « Se connecter avec VRM », « Ajouté à VRM » avec sa date, diagnostic des favoris), l'encart des pages
  d'article Vinted, les points à vérifier sous « Publier », la feuille Publier (État, Couleur : la valeur envoyée reste en français),
  l'encart du diagnostic des favoris sur la page, les bandeaux de dépôt Leboncoin et Vestiaire.
- **Bandeaux de dépôt** Leboncoin et Vestiaire : ni émoji, ni orange ; Leboncoin dit UNE phrase, le détail sous « Pourquoi ? ».
- **Erreurs des favoris** : la raison est dite simplement (`raisonIci`), sinon une phrase générale ; le bouton d'arrêt dit « Arrêt en cours… ».
- **« Ventes du jour »** : la journée de Paris (Intl), plus l'heure de l'ordinateur.
- **Onglet « Tous »** : « + » quand un groupe n'est pas encore lu en entier, au lieu d'un nombre faux.
- **Fenêtre** : point « ok » à l'encre ; un nouveau rendu à l'état identique ne refait rien (la relecture des 4 s continue
  quand Vinted n'est pas connecté) ; « déconnecté » recalcule sa phrase.
- **Tâches** (vrm-taches) : rendu réconcilié au lieu de `innerHTML` (le bouton n'est plus remplacé pendant un toucher).
- **Canaux privés** Vestiaire et Leboncoin : la seconde offre part aussitôt, l'accusé (`canal-ok`) désigne le bon port, une page
  qui répond « pret » avec son propre port ne capte plus rien (audit `audit-extension-canaux-file` D5, banc `lbc-demarrage`
  `capteur-avant-pirate` ; rouges sur le code d'avant).
- **`vrm-badge.js.orig`** (1,9 Mo) retiré ; `zip-extension.cjs` refuse désormais toute copie de travail (.orig/.rej/.bak/~).

## Confiés à ext-moteur (`background.js`)
- #6 `tiersCompteRendu` : comptes d'achat comptés deux fois entre outils (dédoublonner par id ou pseudo).
- #29 entrée du menu clic droit dans la langue du navigateur (relancer `audit-v18-legal` qui lit `MENU_ICONE`).

## Contrôles
Verts : les audits qui lisent les fichiers touchés (robot, connexion, panneau, favoris, Leboncoin, Vestiaire, zips, boutiques,
traduction-formats…). Rouges **déjà rouges sur la base** : `audit-accord-jetons`, `audit-ext-paiement` (G1, G5),
`audit-traduction-glossaire`, `audit-traduction-restes`. `audit-vc-publier` varie d'une fois à l'autre sous charge (rouge au hasard
sur la base aussi). Les bancs `popup` (16 rouges) et `ext-bravo-bilan` (27 rouges) ont exactement les mêmes rouges sur la base.

Geste de Julien : aucun (l'extension reste 5.818.0).
