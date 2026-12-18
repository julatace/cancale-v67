# 18 déc. 2026 — Publier, relier, gestes (audit d'usage n°2, 3, 5, 6, 8)

Branche `claude/publier-relier-gestes-18dec`. Source : l'audit d'usage du 18 déc. (parcours rejoués à 390 px tactile,
base inventée, touchers comptés). Cinq gênes, cinq corrections ; rien d'automatique n'est ajouté.

| n° | gêne | correction | où |
|---|---|---|---|
| 2 | « Préparer sur eBay » ouvrait le formulaire eBay SOUS la fiche (invisible) | `pubAil.fermerFiche` : la fiche se ferme quand l'écran eBay s'ouvre (400 ms, après la feuille) | `src/App.jsx` (`rendreFichePaire`, `HotePublierAilleurs onNav`) |
| 3 | « Publier » Leboncoin envoyé à l'ordinateur : le message s'effaçait, le bouton redisait « Publier » (double envoi possible) | l'état est LU dans la vraie file `cmd_dist_*` (projection `meta->>`, clé `leboncoin:{compte}:publier:{id}`) : « En file · part quand l'ordinateur est ouvert » / « En cours sur l'ordinateur », bouton éteint ; lecture ratée ⇒ rien n'est dit (pas su) | `src/agir/enFile.js` (`enFileDe`, `useEnFile`), `src/FichePaire.jsx`, `src/natif/ecrans/Fiche.jsx`, `src/ecrans/Feuilles2.jsx`, `src/PublierAilleurs.jsx` |
| 5 | relier un achat depuis la fiche d'un article en ligne : 7 touchers par ⋯ › Plus ; « Achat — » ouvrait la saisie du prix | proposition « très probable » (`affecterPropositions`, `parArticle`, la règle existante) ⇒ carte « Acheté 38 € le 9 déc. ? · C’est le même » : SON toucher relie (§5) ; sinon « Achat — » ouvre la feuille Relier sur cet article | `src/App.jsx` (`propFiche` étendu aux articles non vendus, `relierAnnonceF`), `src/FichePaire.jsx`, `src/natif/ecrans/Fiche.jsx` |
| 6 | ⋯ › Plus › « Relier un achat » : la fiche et son menu restaient PAR-DESSUS la feuille Relier | `vrm:relier-ouvrir` ferme la fiche (ligne et N°) avant d'ouvrir la feuille | `src/App.jsx` |
| 8 | la série « achats arrivés sans vente » commençait par les achats sans indice | `serieSursDabord` : les achats « très probable » d'abord (ordre seulement), « C’est le même » sur la meilleure proposition, 1 toucher | `src/relier/serieSurs.js`, `src/ecrans/Comptabilite.jsx`, `src/relier/FeuilleRelier.jsx` |

Contrôles : `scripts/audit-publier-relier.cjs` (règles pures exécutées ; rouge sur l'arbre d'avant, rouge par mutation) ;
le harnais d'usage rejoué avant/après (scénarios p2, p3, p5, p5b, p6, p8 ; verdicts et touchers dans la PR).

Conflit possible avec `claude/relier-achat-suggestions-18dec` (ordre des suggestions DANS la feuille) : la ligne
`propositions: propsDepuis ? { meilleure: … }` de `feuilleDepuis` (Comptabilite.jsx, ici `sur:` ajouté) et le bouton
« Relier » de `FeuilleRelier.jsx` (ici le libellé « C’est le même » pour la proposition sûre). Les deux changements
s'additionnent : garder les deux.

« C’est le même » (et non « la même ») : le texte parle d'« article » (décision du 11 déc.).
