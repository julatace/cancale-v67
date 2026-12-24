# 24 déc. 2026 — Cinq vieilles PR d'extension rapprochées du train ext 18 (5.800.0)

Branche `claude/vieilles-pr-ext-24dec`, partie de `claude/train-ext-18-24dec` (#2419, 5.800.0). Aucune PR ouverte,
fermée ou commentée ; rien sur main ; rien en base. Aucun numéro de version des PR n'est repris : tout est servi en
5.800.0 (une version publiée ne change jamais de contenu).

## Reportées (vrai `git merge`, conflits résolus à la main)

| PR | quoi | conflits notables | preuves |
|---|---|---|---|
| #2159 (5.677) | marque Leboncoin (attribut `brand`) et Vestiaire (`brandName`) rangée à part, carte `marques` de `lbc_listings` ; jamais tirée du titre | versions seulement | capacité `marquesites` → `EXT_CAPACITES` à **5.800.0**, `audit-coherence` la vérifie (`marqueAttributLbc`) ; `audit-marque-sites` 10 verts, 4/4 mutations |
| #2160 (5.681) | fiabilité des données D3–D7 + revue F1–F4 : `venteVivante` pour la notification « vendu », widget en repli = règle entière de l'app, « à dater » au mois de Paris, prix par `cleNum`, F2–F4 dans l'extension (lectures ratées qui n'écrivent rien, boîte reconnue à sa forme) | push-capte : `venteVivante` **et** `quandVente` du train ; widget : `regleRepli` **et** `pasAnnuleeLui` du train ; audit-push-capte : S13 du train gardé, celui de la PR devient S14 ; audit-urssaf : `STUB_COMPTE` du train + `caUrssafParMois` recomposée | `api/_lib/statuts-regle.js` refabriqué (`_recopie-statuts-serveur.cjs --recopie`) ; statuts-serveur 13, push-capte 52, fiabilite-donnees 11, extension-lecture-ratee 7, urssaf, statuts verts |
| #2172 (5.677) | audit du 17 déc. : canaux privés Vinted/Leboncoin/Vestiaire (références natives figées, liste fermée), bordereau relié par identité seulement, téléchargements ancrés et par la file, requête tardive qui garde sa place | `requeteVinted` : version de la PR + `vigieRequete` du train ; domaines Vinted élargis par le train repris dans `origineTelechargementBordereau` ; vc.js : `versPageVc` + champs `adresse`/`offset` du train ; **content.js : `formeLecture` et `marquesVinted` ajoutées à la liste fermée** (envoyées par inject.js depuis le 17 déc. : sinon perdues sans bruit) | `audit-extension-canaux-file` 25/25 ; batterie des audits Leboncoin/Vestiaire touchés (voir le rapport de la session) |

## Dépassées

- **#2042 (5.630 → 5.637) « Nouvel article » dans l'extension (studio + N° réservé), Brouillons, Publier en file.**
  - La partie panneau simple (#2013) et l'audit « le N° n'est jamais dessiné sur une photo » sont déjà sur main.
  - « Brouillons » et la file de publication : remplacés par **#2107** (ext. 5.656, 16 déc. : « À publier » dans le
    panneau, fiche commune `vrm_fiches_modifs`, le robot propose les articles prêts, série d'un article à la fois, 1 à
    3 min au hasard), puis par **publier-refonte** (21 déc., capacité `publierfrise`, servie en 5.761 : « Nouvel article »
    en 8 étapes dans l'app, filigrane, N° réservé à l'enregistrement, publication suivie en direct).
  - Le studio photo propre à l'extension (caméra de l'ordinateur, N° réservé depuis le panneau) n'a plus de place :
    Julien a reformulé le 15 déc. (« un article qu'on a juste pris en photo et que VRM m'a attribué un numéro […]
    dès qu'on allume l'extension, le robot demande pour publier ») : la photo et le N° se font dans VRM, l'extension
    publie.
- **#2155 (5.680) « Le robot accompagne ».**
  - « La suite sous chaque phrase » (`rjGeste`, ligne séparée) : le train a choisi l'autre forme après le 17 déc. —
    la phrase de « Maintenant » porte elle-même le geste (`rj.m_*` : « Tout est arrêté : touche Reprendre », « VRM
    attend : recharge ta page vinted.fr », « fais-la sur vinted.fr », « rien d'automatique, répondre reste possible »).
  - « Abonnement fini : je n'agis plus » : dépassé par les offres du 20 déc. (5.742, `permisGeste`) — un compte sans
    abonnement passe au Gratuit (quotas), plus de coupure à dire.
  - Accueil « commence par le robot » et « Premiers pas » dans l'Accueil : l'Accueil du panneau a été refait
    (5.594 `accueiletat`, 5.793 `lbcvcoptionnel`, 5.800 `arrivebientot`) ; les premiers pas vivent dans l'app
    (`premierspas`, 5.783).
  - Interrupteurs iOS : déjà dans le panneau (`.sw7`) ; ce que dit le robot : segment « Le robot parle : tout ·
    essentiel · ventes · non » (5.594 `captevol`).
  - **Repris** : le seul défaut encore présent — sous `.corps6`, la règle grise des boutons (0,8,0 `!important`)
    effaçait la teinte et le filet de la case choisie des segments (0,6,1) ; une règle plus spécifique (0,10,1)
    rend à la choisie SON dessin du train (teinte d'encre 12 %, filet 18 %), `vrm-ui.js`.

## Ce qui reste
- Les bancs à navigateur tombés sous la charge mémoire du conteneur (« browser has been closed ») sont relancés
  seuls ; ceux qui restent rouges sont nommés dans le rapport de la session.
- Les PR #2159, #2160, #2172, #2155, #2042 restent ouvertes : à fermer par la session qui fusionne le train
  (renvoyer à ce fichier).
