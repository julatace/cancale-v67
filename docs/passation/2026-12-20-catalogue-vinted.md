# 20 déc. — Créer une annonce : les vrais choix de Vinted (`cataloguechamps`)

Julien (note vocale) : « il faut absolument que l'extension capte un coup toutes les marques proposées par Vinted. Pour après
pouvoir faire une liste déroulante […] pour les catégories, pour les tailles, pour les états, pour tout en fait. Pour qu'après
l'extension puisse publier toute seule […] en fonction de chaque catégorie, il faut que l'extension puisse s'adapter à ce que
Vinted demande. »

## Ce qui existait déjà
- l'arbre des catégories de Vinted (`vinted_catalogue`) et son sélecteur dans la fiche (16 déc., fiche-sites) ;
- la grille de tailles par catégorie (`vinted_tailles_{id}`, tirée de la réponse de `POST /api/v2/item_upload/attributes`) ;
- la liste des couleurs (`vinted_listes.couleurs`) ;
- le dépôt par le formulaire (`creerVintedFiche`), qui reconnaît un libellé dans les listes de Vinted, sinon pose une question.

## Ce qui est ajouté
| quoi | où | règle |
|---|---|---|
| **Marques** | `inject.js` `noteMarquesVinted` → `background.js` `rangerMarquesVinted` → ligne `vinted_catalogue_marques` `{v, at, n, complet:false, adresse, marques:{id:nom}}` | Toute réponse d'une adresse `…/brands` que SA page reçoit. La liste grandit (union, rien n'est retiré), elle n'est **jamais dite complète** (« N marques · liste en cours de remplissage »). Lecture de la ligne ratée ⇒ rien n'est écrit. |
| **Recherche apprise** | `adresse` = chemin + nom du paramètre tapé (+ paramètres numériques, jamais `page`) ; commande `marquesVintedChercher` | Rejouée (GET, depuis l'onglet vinted.fr, `vintedPage`) sur SA frappe dans la feuille des marques, dans le budget de lecture (`gardeLecture`, classe `catalogue`), une même recherche au plus une fois par 24 h. Rien d'appris ⇒ **aucune requête** et la feuille le dit. Aucune adresse inventée. |
| **Champs de chaque catégorie** | `rangerGrilleTailles` publie aussi `vinted_champs_{id}` `{v, cat, at, champs:[{code, nom, requis, multi, max, options:[{id,t}]}]}` | Le schéma tel que Vinted le sert (taille, état, matière, couleur, et chacun des autres). Une capture plus pauvre (moins de champs/valeurs) ne remplace pas une plus riche de moins de 30 jours. |
| **Arbre partiel** | `storeVintedCatalogue` écrit `n` (catégories finales) | Une capture avec moins de catégories finales n'écrase jamais la complète (ligne d'avant sans `n` : sa taille) ; lecture ratée ⇒ rien. |
| **Fiche** | `src/atelier/Atelier.jsx`, `src/publier/ChoixVinted.jsx`, `catalogueVinted.js`, `catalogueVintedLecture.js` | « Marque sur Vinted » (feuille cherchable) ; la catégorie choisie montre EXACTEMENT ses champs : pas de taille si Vinted n'en demande pas, état et matière avec SES valeurs, les autres champs en puces (ou « À remplir sur Vinted » sans liste). Catégorie jamais ouverte ⇒ « Ouvre « Vendre » sur vinted.fr et choisis cette catégorie une fois. » ; marques jamais captées ⇒ « Ouvre « Vendre » sur vinted.fr une fois ». |
| **Identifiants** | `fiche.vintedIds` (`idsAvecLibelles`), `payloadDepot` → `ids` (`idsPourDepot`) | Seulement ce qui est SÛR (choisi, ou libellé exact et unique dans SA liste), avec les libellés d'où ils viennent : un libellé changé ensuite (panneau) ⇒ son ancien id ne part pas. |
| **Dépôt** | `creerVintedFiche` : `rep = reponsesDepuisIds(f.ids)` puis les réponses données ; une marque captée mais absente de ses recettes est ajoutée (`marqueCapteeVinted`) | Les étapes du formulaire reçoivent catégorie, marque, taille, état, couleur par leurs ids. Les portes ne changent pas (son lancement ou son réglage auto, plafonds, arrêt au captcha). |

## Ce qui reste (à dire à Julien)
- **Matière et « autres champs »** : la fiche les garde (ids), mais le remplisseur du formulaire Vinted (`vrm-formulaire.js`) ne sait
  poser que catégorie, marque, taille, couleurs, état, colis, prix. Les autres restent « à finir sur Vinted » (`aFinir`) — à apprendre
  (comme `vrm_gestes_appris`) avant que l'extension publie seule une catégorie qui les exige.
- **La liste des marques n'est jamais complète** : elle grandit avec ce que sa page reçoit et ce qu'il cherche. Vinted ne sert pas
  « toutes les marques » en une réponse ; aucune adresse n'est inventée pour la vider.
- **Autres sites** : Leboncoin (arbre + formulaires `lbc_formulaires`) et eBay (catégories + caractéristiques) ont déjà la même
  forme dans « Sur chaque site ». Vestiaire : la liste des marques de dépôt est captée (`vc_catalogue.deposit_brands`) mais pas
  encore proposée dans la fiche, et Vestiaire ne sert pas de champs par catégorie.
- **Version** : 5.727.0 (posée au train, après Vestiaire intéressés 5.726.0 ; 5.734.0 et 5.726.0 provisoires jamais servies).

## Preuves
- `node scripts/audit-catalogue-vinted.cjs` (vrai `background.js` dans un vm) : 15 verts ; `--src` sur le fond de `main` : 9 rouges.
- `node scripts/bancs/catalogue-vinted.cjs` (vrai atelier, 390 tactile et 1512, sombre et clair) : 96 verts ; `--prouve` : les 4 mutations
  (schéma ignoré, ids pas enregistrés, recherche de l'extension coupée, liste dite complète) rougissent.
