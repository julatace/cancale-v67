# 8 déc. au soir — passation (orchestrateur)

À lire avant de toucher l'app, le design ou l'extension. Le détail de chaque chantier est dans sa PR et dans son
`docs/passation/2026-12-08-*.md`.

## Les décisions de Julien ce soir (mot pour mot quand c'est cité)

1. **Le design = la maquette v3, contenu compris.** « Tout doit être comme ça appliqué » (maquette
   `v3.png` : Aujourd'hui, Annonces, Ventes, Achats, À retirer, Argent). « Je ne dois avoir aucun ancien design dans
   l'application à partir de maintenant. »
   - Aujourd'hui = ligne d'alerte, Porte-monnaie Vinted (En attente / Disponible), Chiffres Jour/Mois (4 tuiles),
     Dernières ventes (4 photos). **Rien d'autre.**
   - Ce qui est sorti d'Aujourd'hui reste joignable : Imprimer → Ventes ; graphique 7 j/30 j et objectif → Argent ;
     Relier → Achats ; Statistiques → Menu ; Ce matin → bulle Messages, Ventes, Achats.
   - Écart gardé (à faire trancher par Julien) : la photo du compte dans la barre du haut, seule porte du Menu.
   - Couleurs : celles de la maquette (page rgb(24,24,27), cartes rgb(33–37,33–37,37–42), encre rgb(244,244,246)).
     **L'ancien gris bleuté (`--n-*`, rgb(46,51,57), (34,38,43), (56,62,69)) est interdit** (banc `onglets-v3` V13).
   - Les écrans sans maquette (Stock, Messages, Paramètres + Mes comptes, Argent ordinateur, codes de retrait) sont
     bâtis avec les pièces v3 (`src/natif/v3.jsx`) et les jetons `--n-v3-*`.
2. **« Rien ne doit bouger au chargement. »** Ses captures du téléphone (prod, 20 h 18) : copie d'écran d'une autre
   disposition puis le vrai écran ; « 2 choses à régler » → « 4 » ; « Ce matin » qui grandit ; rangée ronde
   Imprimer/Scanner/Relier/Messages par-dessus le graphique. Réponse : `SCHEMA_COPIE` 1 → 2 dans `src/copieEcran.js`
   (à monter chaque fois que les blocs d'un écran changent), blocs à taille finale dès la 1re image, banc V1T
   « vrai téléphone ».
3. **Pop-up « Nouveau » en feuille : REFUSÉ** (« c'est trop moche, ne le mettez pas »). À la place : les petites îles du
   haut qui existent déjà (`montrerIle`), une à la fois ; toucher ⇒ l'écran s'ouvre et l'élément est entouré.
   La feuille ne doit jamais revenir (`audit-quoi-de-neuf`). PR #1871.
4. **Pop-up « Depuis ta dernière visite » des données captées** : retiré le 4 déc. à sa demande, ne pas le refaire.
5. **Kops** : les 6 autres comptes Kops n'ont jamais servi (normal qu'ils soient « sans achat »). Il veut voir ce que
   l'extension capte : animation sur la page + carte « Ajouté à VRM » (PR #1870, ext. 5.584).
6. **« Mets tout en ligne avant que la limite soit atteinte »** : le train fusionne dès que les contrôles BLOQUANTS sont
   verts ; un rouge aussi rouge sur `main` (audit-charge-milliers B2000 « soirheure », dépend de la charge de la
   machine) ne bloque pas mais est écrit. On n'affaiblit aucun contrôle.

## En ligne ce soir
- **Extension 5.583.0** (#1867, main `1ac726439`) : la lecture des ventes/achats « Toutes » de Mes commandes, cassée
  depuis le 23 nov. (www my_orders retiré par Vinted). Zip envoyé à Julien. `/api/sante` ok.

## File d'attente (ordre de fusion décidé)
| ordre | PR | quoi | état au moment d'écrire |
|---|---|---|---|
| 1 | #1863 `claude/onglets-contour-actif` | design v3 sur les onglets, Aujourd'hui = maquette | CI rouge en cours de réparation (audits cle-verifier/calcul-par-version venus de #1872, V1, V13, budget-vitesse Argent) |
| 2 | #1870 `claude/bilan-lecture` | ext. 5.584 : carte « Ajouté à VRM », animation Kops | prête ; « Écartés » écrit une fois (6f9131e) |
| 3 | #1866 `claude/stock-400` + branche `claude/stock-400-v3` (bf0a458+) | Stock 400 paires, portants, « ‹ Menu », badge « 16 » seulement sur Rangements | #1866 vert ; la partie v3 est sur l'autre branche, à fusionner après #1863 ; C9 clair intermittent sous charge |
| 4 | #1869 `claude/vendu-paye-pas-a-envoyer` | vendue + payée ≠ « à envoyer » ⇒ « À vérifier » | prête ; reste : `ship-reminders.js` n'utilise pas encore `douteEnvoi` |
| 5 | #1871 `claude/nouveautes-surbrillance` | îles « Nouveau » + surbrillance | prête, banc 145 OK |
| 6 | #1872 `claude/cases-fixes-2` | zéro saut au chargement (CLS 0, 24/24, WebKit vert) | prête ; il lui faut l'ajout des valeurs lues dans `cle()` (fait dans #1863) |
| 7 | `claude/v3-derniers-ecrans` (PR à venir) | Messages, Paramètres + Mes comptes, Argent ordinateur, codes de retrait au dessin v3 | en cours |

Après chaque fusion d'interface : vrai `git merge origin/main`, CI complète, nouvelles captures sur v3.
Autres PR ouvertes plus anciennes (#1832, #1848–#1851, #1860–#1865, #1868…) : non revues ce soir.

## À faire ensuite
- Faire trancher Julien : la photo du compte dans la barre (seule porte du Menu) — garder, ou une autre porte.
- `audit-charge-milliers` « soirheure » rouge aussi sur main : à regarder à part (sans l'affaiblir).
- Les 23 lignes Kops écartées « sans-identité » (`harvest_*_achats_tiers_t3`) : jamais examinées.
- `ship-reminders.js` + `douteEnvoi` (suite de #1869) ; une vente finalisée par e-mail peut montrer « À vérifier ».
- `EspaceDemo.jsx` rejoue encore une fausse feuille « Quoi de neuf » (espace du propriétaire seulement).
- Nettoyage des textes (`texte-a-enlever`) après ce soir.

## Règles de travail redites par Julien ce soir
- Réponses courtes, simples, en français ; « tu dois tout faire ».
- **Montrer chaque résultat en capture ou animation avant la mise en ligne**, et les regarder soi-même d'abord
  (ancien design, chevauchement, case vide, noir sur noir, ancien gris bleuté) ; côte à côte avec la maquette.
- Un seul agent fusionne (le train) ; jamais un contrôle affaibli ; `/api/sante` après chaque fusion.
- Les dossiers de travail sont dans `/dev/shm` (mémoire vive, 16 Go partagés) : supprimer ceux qui sont finis.
