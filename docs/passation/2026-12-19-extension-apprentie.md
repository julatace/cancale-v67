# VRM Apprentie — l'extension à part qui apprend à publier (19 déc. 2026)

Julien : « prépare-moi une extension à part qui va apprendre tous les faits et gestes pour publier une annonce sur
Le Bon Coin et sur Vestiaire Collective », puis : « je vais publier une annonce sur Le Bon Coin, et après tu auras
implémenté ça dans VRM pour que VRM apprenne à publier automatiquement une annonce ».

Deux temps : **(1) cette extension enregistre** une publication faite À LA MAIN (ce lot) ; **(2)** l'extension
principale rejoue ce geste appris pour un article « En attente » (lot suivant, construit sur la forme décrite ici).

## Pour Julien : installer et s'en servir (3 gestes)

1. Télécharger `https://vrm.center/VRM-Apprentie.zip`, le dézipper : un dossier **VRM-Apprentie**.
   Chrome → `chrome://extensions` → « Mode développeur » → « Charger l'extension non empaquetée » → ce dossier.
   (Elle vit À CÔTÉ de l'extension VRM : rien à retirer, rien à remplacer.)
2. Toucher l'icône VRM Apprentie → **« Apprendre Leboncoin »**. Un onglet « Déposer une annonce » s'ouvre, une
   pastille « Enregistrement en cours » apparaît en bas à droite de la page. Publier l'annonce **comme d'habitude,
   jusqu'à l'écran de confirmation**, puis rouvrir l'icône → **Arrêter** → « C'est appris ✓ ».
3. Avoir un onglet **vrm.center** ouvert (connecté) : le geste s’y range tout seul, sans aucun bouton (« Dans VRM ✓ »).
   Sinon UN bouton « Ranger dans VRM » (nuage) ouvre vrm.center et range. Aucun texte orange (sa règle). Puis la même chose avec **« Apprendre Vestiaire »**.

Rien n'est cliqué à sa place. Fermer l'onglet ou attendre 45 min arrête aussi l'enregistrement (ce qui est appris est
gardé). « Télécharger » (flèche) donne le fichier du geste ; la croix l'oublie dans l'extension (pas dans VRM).

## Ce qu'elle garde, ce qu'elle ne garde jamais

| gardé | jamais gardé |
|---|---|
| chaque geste, dans l'ordre : page, champ touché, ses repères, son genre, le temps avant, ce qui est apparu avant (fenêtre, liste, titre), la page qui change | la **valeur** d'un champ sensible (mot de passe, carte, IBAN, téléphone, adresse, code postal, ville, e-mail, nom) : noté « champ sensible », ni valeur ni longueur |
| d'une saisie de l'annonce : son modèle (`{titre}`, `{prix}`…), sa longueur, ses limites (`maxlength`, `minlength`) | le texte de l'annonce (titre, description, prix), l'option choisie (taille, marque, état, catégorie) |
| des photos : leur nombre et leur type | les fichiers |
| les requêtes de la page : méthode, hôte, chemin en forme (`/ads/{id}`), noms des paramètres, corps et réponse en `clé:type` | une valeur de requête, un cookie, un en-tête, un jeton, l'identifiant de l'annonce créée |
| l'écran de confirmation : sa page (forme) et son titre s'il n'est fait que de mots d'interface connus | un titre qui contient autre chose |

Deux barrières : le script de page ne relève que des formes ; le fond REBÂTIT tout par liste blanche
(`regle.js`, `ficheSure`) ; l'app la REBÂTIT une seconde fois avec la MÊME règle avant d'écrire.

## Où c'est

| pièce | fichier |
|---|---|
| la règle (une seule, pure) | `vrm-apprentie-extension/regle.js` (= `regle-page.js` octet pour octet : Chrome n'injecte un même fichier qu'une fois par page, le monde de la page a donc sa copie nommée autrement) |
| les gestes (monde isolé, `isTrusted` exigé, onglet ouvert par SON toucher seulement) | `vrm-apprentie-extension/apprentie.js` |
| les requêtes en forme (monde de la page, allumé seulement pendant un enregistrement) | `vrm-apprentie-extension/reseau-page.js` |
| le fond (état dans `chrome.storage.local`, badge, liste des gestes) | `vrm-apprentie-extension/background.js` |
| le pont vers VRM (aucune session lue : la page VRM écrit) | `vrm-apprentie-extension/pont-vrm.js` → `src/gestesAppris/ecoute.js` (monté dans `AppCoeur`, chargé à part) |
| le panneau (repos · en cours · « C'est appris ✓ ») | `popup.html`, `popup.css`, `popup.js` |
| le zip | `public/VRM-Apprentie.zip` ← `node scripts/zip-apprentie.cjs` (un dossier `VRM-Apprentie/`) |

Autorisations : `storage`, `alarms` ; hôtes `*.leboncoin.fr`, `*.vestiairecollective.com`, `vrm.center` ; pages de
l'extension en `connect-src 'none'`. Version **1.0.0**, la sienne (l'extension principale et ses zips ne changent pas).

## La ligne VRM : `vrm_gestes_appris` (app_data, dédiée, jamais `main`)

Écrite par l'app (session du vendeur, `modifierLigne` = comparer-et-échanger sur `data.rev`) :

```
{ v: 1, rev, at,
  sites: { leboncoin: <fiche>, vestiaire: <fiche> },   // la plus récente par site : celle que l'extension rejouera
  anciens: [ { site, id, appris, etapes } … 10 ] }
```

## Le format d'une fiche (`format: "vrm-geste-appris"`, `v: 1`)

```
{ format, v, site: "leboncoin"|"vestiaire", geste: "publier", id: "g-…", appris: ISO, duree: ms, outil: "1.0.0",
  depart: "www.leboncoin.fr/deposer-une-annonce",
  etapes: [ {
    n, action: page|cliquer|saisir|choisir|cocher|televerser|deposer|envoyer,
    page: "hôte/chemin-en-forme",
    genre: prix|titre|description|photos|taille|marque|etat|categorie|couleur|matiere|modele|livraison|texte|liste|case|choix|bouton|sensible,
    cible: {
      sig: { tag, testid?, id?, role?, type?, name?, texte?, dialogue, ancre?, rang?, nb? },   // = la signature de vrm-appris.js (`trouver`)
      reperes: [ {par:"testid"|"name"|"id"|"label"|"placeholder"|"aria"|"texte", v} | {par:"role", role, nom?} | {par:"css", v} ]  // du plus stable au chemin CSS
    },
    saisie?: { modele: "{titre}", longueur, max?, min?, nature: text|textarea|contenteditable|numeric|decimal… },
    option?: { modele: "{taille}", nb, texte? },   // texte seulement pour une option d'INTERFACE (jamais le contenu de l'annonce)
    fichiers?: { nombre, types: ["image/jpeg"] },
    coche?: bool, sensible?: true,
    attente: { ms, apparu?: [ { role: dialog|listbox|menu|alert|status|heading, nom?, sig? } ], navigation? }
  } … ],
  requetes: [ { m, h, p, q: [noms], corps: ["draft.title:string", "price[]:number", "file:fichier"…], st, reponse: [...], apres: n°étape, ms } ],
  fin: { envoyer: n°étape, confirmation: { page, titre, vue } },
  resume: { etapes, requetes, champs: [genres], sensibles, complet } }
```

- `sig` a la forme exacte des signatures de l'extension principale (`vrm-appris.js`, `trouver(sig)`) : la phase 2 peut
  la passer telle quelle. ⚠️ `dialogue` compte aussi un `<dialog>` natif (vrm-appris ne compte que `role=dialog` /
  `aria-modal`) : le finder de la phase 2 doit faire de même.
- `corps` / `reponse` ont le format `chemin:type` de `obsCorpsFond` (extension principale, `comparerRecettes`) :
  `comparerEtape` sait déjà comparer deux listes de cette forme.
- Un geste repris aussitôt sur le même champ (liste parcourue au clavier) ne garde que son dernier état.

## Preuves

- `node scripts/bancs/apprentie-enregistre.cjs` — la VRAIE extension dans Chromium, deux faux formulaires réalistes
  (Leboncoin : 3 écrans, catégorie en arbre, pointure, marque à suggestions, état, photos, prix, code postal,
  téléphone, case, « Confirme ton identité » avec mot de passe ; Vestiaire : arbre, créateur, taille en grille,
  état, description éditable, photos, prix, IBAN), publiés par de vrais clics et frappes : **42 contrôles** (ordre,
  repères, attentes, confirmation, requêtes en forme, bruit écarté, clic fabriqué ignoré, AUCUNE valeur privée ni de
  l'annonce dans l'extension ni dans la ligne VRM écrite par le VRAI `src/gestesAppris/ecoute.js`) + captures du
  panneau (clair, sombre). `--mutation` : mot de passe gardé, sensibles non reconnus, valeur de requête gardée,
  clics fabriqués comptés ⇒ **4/4 rouges**, chacune sur SON contrôle.
- `node scripts/audit-apprentie.cjs` — 35 contrôles (autorisations, lecture seule sur les sites, aucun en-tête lu,
  règle exécutée, une seule règle, l'app, extension principale intacte) ; `--mutation` : 5/5 rouges.
- `node scripts/audit-extension-zip.cjs` §9 — un dossier, octet pour octet, son numéro, contenu jamais changé sous un
  numéro servi.

## Phase 2 — le geste appris, rejoué par l'extension principale (ext. 5.707.0, `gesteappris`)

Branché sur le chemin EXISTANT « Publier aussi » / la file `vrm_aussi_file` (`partoutfiche`, 5.703 ; `publierUnAussi` →
`ordreAussi` → `vrm-depot-aussi.js`). Aucun chemin parallèle : toutes les gardes restent celles de `publierUnAussi`
(SON toucher ou SA tâche « Autres sites », compte de l'onglet, `secuGeste`, plafond 50/h, une à la fois, arrêt à la
vérification visible, option payante ⇒ arrêt, relecture avant « Publier », « Publier » cliqué une fois, « fait »
seulement quand le site a rendu l'identifiant de l'annonce).

- `background.js` : `lireGesteAppris(site)` lit `vrm_gestes_appris → sites.<site>` (une lecture ratée ⇒ `null` : le
  dépôt garde ses seuls repères, comme avant). `reperesAppris(fiche, site)` n'en garde que des REPÈRES (`testid`, `id`,
  `name`, `label`, `css` ; ni rôle, ni texte, ni valeur) : le premier geste saisir / choisir / téléverser de chaque
  champ connu (titre, description, prix, catégorie, marque, taille, état, couleur, photos), hors fenêtre de dialogue et
  hors option de liste ; les boutons qui ont fait changer SA page (« continuer ») ; son envoi final (« publier »).
  Passés aux ordres `page`, `continuer`, `relire`, `publier`.
- `vrm-depot-aussi.js` : un repère appris sert SEULEMENT quand le repère de VRM ne trouve rien, et seulement s'il
  désigne UN élément visible du bon genre (champ texte non sensible, liste, groupe de boutons radio, bouton non payant
  et non grisé). Zéro ou deux ⇒ repère suivant ; aucun ⇒ l'arrêt habituel, l'étape nommée. Rien n'est deviné.
- Chaque étape prouvée est aussi posée sur la tâche partagée (`etapes`, écriture conditionnelle, `maj` intact) :
  l'app montre la progression pas à pas.
- App : sur l'article « En attente », un bouton « Publier sur Leboncoin » (la même feuille, Leboncoin seul, titre
  « N°… sur Leboncoin », bouton plein « Publier sur Leboncoin ») ; la feuille montre « Où en est Leboncoin » : Article
  vérifié · Page du site ouverte · Bon compte connecté · Photos déposées · Champs remplis · Tout relu · « Publier »
  touché · Annonce vue en ligne (fait / en cours / arrêtée + la raison). Quoi de neuf `publier-lbc-appris`.
- Vestiaire : le même code sert (le geste rangé sous `sites.vestiaire`) ; le bouton direct n'est posé que pour
  Leboncoin (Vestiaire reste dans « Autres sites »).

Preuves :
- `node scripts/bancs/publier-geste-appris.cjs` — le VRAI fond et le VRAI `vrm-depot-aussi.js` sur le faux Leboncoin
  de `publier-aussi.cjs` aux libellés inconnus (« Intitulé », « Votre texte », « Montant », « Suite › », « Mettre
  l’annonce en ligne ») : G0 le geste rangé passe par `ficheSure` de l'enregistreur ; G1 sans geste ⇒ arrêt nommé,
  0 publication ; G2 avec son geste ⇒ publiée une fois, champs égaux, les 8 étapes ; G3 repère ambigu ⇒ écarté ; G4
  bouton final introuvable ⇒ arrêt avant, rien de noté ; G5 repères gardés. Rouge sur le code d'avant ;
  `--prouve` : 4 mutations rouges.
- `node scripts/bancs/publier-lbc-progression.cjs` — la vraie feuille dans ses 4 états, 390 clair/sombre et 1512 ;
  `--prouve` : 2 mutations rouges.
- `publier-aussi.cjs` (les 10 scénarios d'avant) reste vert.

⚠️ Non vérifié en vrai : les formulaires réels de Leboncoin et Vestiaire n'ont jamais été vus d'ici (403). Le geste de
Julien est ce qui les décrit ; tant qu'il n'est pas rangé, le dépôt fait exactement ce qu'il faisait avant.

## Ce que Julien fait

1. Installer `VRM-Apprentie.zip` (un dossier) ; sur leboncoin.fr, « Apprendre Leboncoin », publier UNE annonce à la
   main jusqu'au bout, « Arrêter » ; garder un onglet vrm.center ouvert (« Dans VRM ✓ »). Pareil pour Vestiaire.
2. Installer l'extension principale **5.707.0** (`VRM-extension.zip`), ⟳ dans chaque Chrome.
3. Sur un article « En attente » : « Publier sur Leboncoin », garder un onglet leboncoin.fr connecté ; suivre les étapes.
