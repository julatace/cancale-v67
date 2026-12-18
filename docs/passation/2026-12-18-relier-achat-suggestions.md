# 18 déc. 2026 — Relier : de vraies suggestions, les plus récentes d'abord (`claude/relier-achat-suggestions-18dec`)

## La demande (Julien, 18 déc.)
« Pour relier les achats, il faut que ce soit bien fait, beaucoup plus naturel. Il faut que ça propose des vraies annonces
qui ont un rapport avec l'article qui doit être relié. […] Je publie une paire et elle a été publiée pour la première fois
aujourd'hui : ça peut me proposer soit les retraits les plus récents, soit les annonces qui correspondent le plus. »

## Mesuré avant (code de `origin/main`, c4e43f5c8f)
La feuille unique « Relier » (`src/relier/FeuilleRelier.jsx`, 12 déc.) a trois sections : « Relié », « Suggestions », « Tous ».
- **Suggestions** = seulement la règle pondérée stricte (`src/liaisonAchat.js`) : taille connue obligatoire, mots du modèle,
  achat CHEZ LUI, et — dans le sens achat → article — l'affectation globale `liaison`, calculée seulement quand l'écran la
  montre (`vueLiaison` : Annonces « sans achat », Achats, Glisser, Compléter). Ouverte depuis Ventes ou une fiche, la feuille
  « depuis un achat » n'a donc **aucune** suggestion ; une annonce sans taille écrite non plus.
- Sans suggestion, la feuille ouvre **« Tous »** trié par date : la première rangée est l'article le plus récent, quel qu'il
  soit (une Sacai sous une Puma — ce que Julien a vu).
- Touchers, depuis l'achat (feuille ouverte) : chercher (1) + taper « puma » + « Relier » (1), ou faire défiler la liste.

## Ce qui change
- `src/relier/prochesRelier.js` (nouveau, PUR) : les éléments **proches** de la cible. Écartés : marque de la cible pas sue
  (rien n'est proposé), autre marque, aucun mot de modèle commun, autre version (« novablast 4/3 »), modèles reconnus
  différents, taille ou couleur contraires, hors chronologie (un achat commandé après la mise en ligne), « Pas celui-ci »
  (synchronisé). Rangés : mots du modèle (deux sens), taille, couleur, même photo, **plus la fraîcheur** (mise en ligne,
  arrivée ou retrait : aujourd'hui pèse 4, une semaine ≈ 1,5, un mois ≈ 0) ; à score égal, le plus récent d'abord.
  Une suggestion proche n'est **jamais** « meilleure » : c'est SON toucher sur « Relier » qui relie (§5).
- `sectionsRelier` (src/relier/feuilleRelier.js) : après la règle pondérée (gardée en tête), les proches complètent jusqu'à
  **5** ; `cible` + `lecture` (règles de l'app : `extractBrand`, `extractColors`, `extractModel`).
- La feuille : chaque rangée dit sa date (« en ligne aujourd'hui », « retiré le 12 déc. », « vendu le… », « commandé le… ») ;
  avec des suggestions, la longue liste attend **« Voir tout (N) »** (44 px), qui ouvre la recherche (champ focalisé) ;
  sans suggestion, la liste est ouverte comme avant.
- `Comptabilite.jsx` : les DEUX feuilles (depuis un article : les achats ; depuis un achat : les annonces et ventes) passent
  la cible lue ; les achats portent leur arrivée / retrait LUS (`dateReception`) comme fraîcheur ; les annonces leur marque,
  taille, couleur. Une annonce déjà reliée à un autre achat n'était déjà pas dans les éléments (`fileSansAchat`,
  `vendusSansAchat`, `tousAchatsLibresDetail`) : elle n'est jamais proposée.
- Touchers après : feuille ouverte ⇒ **1** (« Relier » de la 1re suggestion) ; depuis Achats : « Relier à… » + « Relier ».

## Preuves
- `node scripts/audit-relier-proches.cjs --mutation` : 19 vérifications, 8/8 mutations tuées (marque, mots, fraîcheur,
  taille, chronologie, maximum, branchement, refus). **Rouge sur le code d'avant** (8 rouges : aucune suggestion).
- `scripts/bancs/relier-proches.cjs` (base inventée : achat Puma Suede, en ligne une Puma d'aujourd'hui, une d'il y a 20 j,
  une « Nike x Sacai », une « Sacai ») : la 1re suggestion est la Puma d'aujourd'hui, aucune Sacai/Nike, « Voir tout » trouve
  la Sacai, 1 toucher relie. `scripts/bancs/relier-simple.cjs` suit « Voir tout ».
- `scripts/audit-relier-simple.cjs` : ses imports relatifs pointent vers le vrai dossier (le module importe le nouveau).

## Suite (18 déc., soir) — banc vert, un vrai défaut corrigé
- La base du banc était fausse : la lecture publique complète du compte (`harvest_{uid}_enligne`, plus fraîche) ne portait pas
  les annonces neuves, donc la règle « en ligne » les disait absentes, à juste titre. Le banc pose maintenant ces annonces dans
  cette lecture, avec des fiches à la forme réelle (`formeReelle`). L'app n'avait rien à corriger sur ce point.
- **Un vrai défaut de l'app** se voyait une fois la base juste : une AUTRE proposition de la règle pondérée (pas « meilleure »)
  passait devant l'article mis en ligne aujourd'hui (Puma d'il y a 5 j avant celle d'aujourd'hui). Corrigé dans
  `sectionsRelier` : la meilleure reste en tête ; les autres et les proches sont rangées ensemble par l'ordre des proches
  (ressemblance + fraîcheur). Audit P6 bis + mutation `autresDevant`.
- Banc `relier-proches` 390 sombre : 11 verts après ; 3 rouges sur `origin/main` (ancienne en tête, pas de « Voir tout »,
  le toucher relie l'ancienne). La Sacai était en tête de « Tous mes articles » sur le code d'avant.
