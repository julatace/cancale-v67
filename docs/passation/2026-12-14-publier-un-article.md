# 14 déc. 2026 — Publier un article pas encore posté (branche `claude/publier-article`)

Julien (14 déc.) : « si je veux publier des articles que j'ai déjà pris en photo ou à étiqueter dans l'application,
comment je fais ? … on appuie sur publier, on choisit la plateforme et après on choisit catégorie et tout, exactement
comme pour Vinted … dès que l'extension est allumée, ça publie … Il suffit de dire : l'extension n'est pas allumée mais
je peux enregistrer ça si tu le veux. … Je veux vraiment un accompagnement de l'application, que l'on ne fasse pas une
action et que l'on se dise c'est bizarre, rien ne s'est passé. »

## 1. Inventaire — ce qui EXISTAIT déjà (rien de tout cela n'est refait)

| quoi | où | état avant ce lot |
|---|---|---|
| « + » → **Publier** : choisir un dossier enregistré du studio, puis la fiche, puis « Où vendre » | `src/atelier/Atelier.jsx` (`etape 'dossiers'`), `src/App.jsx` (`nv.publier`) | livré le 11 déc. (studio photo) |
| La **fiche** de l'atelier (marque, modèle, taille, état, couleur, description ; IA de Chrome à l'ordinateur, sans clé) | `src/atelier/Atelier.jsx` `Fiche` | livré le 9 déc. — sans titre, catégorie, 2e couleur, matière, colis |
| **« Où vendre »** : un compte par site, N°, case du Stock, prix, prix mini (garde du prix) ; « Publier sur N sites » | `src/atelier/Publier.jsx`, règle pure `src/atelier/publier.js` | livré le 9 déc. (ext. 5.589 `vintedfile`) |
| Les **chemins de publication** : Vinted par le dépôt de l'extension, Leboncoin / Vestiaire par « Publier aussi », tous par la file synchronisée `vrm_aussi_file` (en base, sans limite de temps, jamais deux par site et N°) ; eBay par son API (`VRM-{N°}`, jamais livraison gratuite ni étiquette) | `src/enAttente/fileAussi.js` (bloc recopié dans `background.js`), `fileAussiApp.js`, `src/ecrans/Ebay.jsx` | livrés (28 nov. → 9 déc.) |
| L'**arbre des catégories de chaque site** : Vinted pose SES questions (`a-choisir` avec les options servies par Vinted) ; Leboncoin / Vestiaire : la table de correspondance de « Publier aussi » (`feuilleAussi`) ; eBay : `categoriesEbayPour` | `src/publier/aussi.js`, `src/publier/tables.js`, `FeuilleChoisir` | livré (15 nov. → 9 déc.) |
| Le **suivi** site par site : En file → En cours → « En ligne » seulement VU (par identité), un geste précis sur un blocage, reprise après fermeture de l'app (`fiche.atelierPub`) | `src/atelier/Publier.jsx` (vue `publication`) | livré le 9 déc. |
| Le dossier **« En attente » / À publier** (les articles numérotés pas encore postés), avec « Suivre la publication » | `src/enAttente/EnAttente.jsx` | livré (29 nov. → 9 déc.) |
| La **porte** `peutAgir` (extension connectée à CE compte, à jour, onglet ouvert) | `src/agir/peutAgir.js`, `porte.js` | livré (24 nov.) |

## 2. Ce qui MANQUAIT — et ce que ce lot construit

1. **Extension éteinte = bouton mort.** « Où vendre » éteignait chaque compte que la porte refusait, et « Publier sur
   0 site » restait gris : exactement le « rien ne s'est passé » de Julien. **Maintenant** : une raison PASSAGÈRE (extension
   absente, onglet pas ouvert, autre compte dans l'onglet, version à mettre à jour, pause, lecture) laisse le compte
   choisissable (« Extension éteinte · part plus tard ») ; une carte dit « L'extension n'est pas allumée » ; le bouton
   devient **« Enregistrer pour plus tard »**. La tâche entre dans la file `vrm_aussi_file` (en base, synchronisée — pas
   le `localStorage`) et **l'extension la lance seule** dès que CE compte est ouvert, avec SES gardes (compte de l'onglet,
   50/h, une requête à la fois, pause 429/403) — rien n'est contourné. Jamais « plus tard » : eBay (API, pas
   l'extension), un compte restreint / suspendu / banni, « Tout arrêter », un compte qui n'est pas une identité
   (`plusTardPossible`, `src/atelier/publier.js`).
2. **Le suivi parle** : « Envoyé à l'extension » (porte ouverte) ou « Enregistré · part dès que l'extension s'allume »
   (porte fermée) → « Publication en cours… » → « Relecture… » → « En ligne » + **« Voir »** (le lien de l'annonce,
   rendu par le site ou bâti de SON identifiant, `lienAnnonce`) ; un refus donne SA phrase, la raison PRÉCISE rendue par
   l'extension, et UN geste. Chaque toucher dit ce qu'il a fait (ligne d'état en tête du suivi).
3. **Annuler** une publication pas encore partie (en file ou « à choisir ») : `faAnnuler` (hors du bloc recopié dans
   l'extension), écrit par comparer-et-échanger ; déjà prise par l'extension ⇒ « trop tard pour annuler », rien n'est écrit.
4. **L'entrée « Publier » depuis l'article** : dans « En attente », le bouton plein d'un article pas encore posté devient
   **« Publier »** (avant : « J'ai posté », qui reste un geste) ; il ouvre l'atelier sur SA fiche complète
   (`ouvrirAtelierVente({ ficheId, vue: 'publier' })`), puis « Où vendre ». Lancé ⇒ « Suivre la publication ». La rangée
   de la liste dit l'état d'un mot (`resumePublication` : geste à faire · en cours · enregistré · publié).
5. **La fiche complète comme Vinted** : titre (bâti de marque + modèle s'il est vide), catégorie (SES chemins d'abord,
   une proposition — la catégorie exacte se choisit dans l'arbre servi par CHAQUE site), marque, modèle, taille, état,
   couleur + 2e couleur, matière, taille du colis, description. Quand un site demande la matière / la couleur / la taille,
   ce que dit SA fiche passe en tête de la liste du site (proposition d'ordre ; SON toucher choisit).

**Le N°** : l'article d'« En attente » a déjà SON N° (réservé à sa création par `creerArticleEnAttente` → `prochainLibre`,
jamais un trou ni un ancien N°) ; la file publie CE N° (clé `site:N°`), rien n'en change.

**Aucun fichier de `vinted-sync-extension/`** : les chemins de l'extension servent tels quels (la file existait).

## 3. Preuves

Banc `scripts/bancs/publier-article.cjs` (fixtures inventées, le vrai `background.js` dans une VM pour la file) :

- E · En attente : un article pas posté porte « Publier » (un toucher ouvre l'atelier sur SA fiche) ; un article lancé porte « Suivre ».
- A · extension connectée : fiche complète (titre, catégorie, matière, deux couleurs, colis) enregistrée → « Publier sur 1 site » → « Envoyé à l'extension » → l'extension prend la tâche → « En ligne » + lien « Voir » vers l'annonce.
- B · extension éteinte : le compte reste choisissable (« Extension éteinte · plus tard »), carte « L'extension n'est pas allumée », bouton « Enregistrer pour plus tard » → tâche en attente dans `vrm_aussi_file` → l'extension se connecte → publiée seule → « En ligne ».
- C · refus : la raison précise de l'extension est montrée telle quelle, avec « Remettre ».
- D · annuler : une tâche en attente s'annule (écriture CAS), une tâche commencée répond « trop tard ».
- Visuel : cibles ≥ 44 px, aucun débordement à 390, aucune teinte orange ou violette, aucune clé de traduction brute ; 390 sombre, 390 clair, 1512 sombre.

Résultats : 168 verts, 0 rouge. `--prouve` : 8/8 mutations vues (plus-tard refusé, toucher muet, « enregistré » dit « envoyé », annuler sans écrire, lien « Voir » absent, fiche incomplète, entrée absente, refus rendu vague). Sur `origin/main` (avant le lot) : 21 verts, 18 rouges. Banc `atelier-publier` 144 verts, banc `en-attente` 140 verts ; audits traduction, quoi-de-neuf, file-aussi (bloc partagé inchangé, 7/7), boutons, icônes, atelier-publier (7/7), agir-si-connecte, identité, article-pas-paire : verts ; `npm run build` OK. Aucun changement dans `vinted-sync-extension/` (la file existante suffit).

## Geste de Julien

Aucun : essayer « En attente » → un article → **Publier** (extension allumée, puis éteinte).

## Reprise (14 déc., soir) — après le merge d'`origin/main`

Conflits réglés en gardant les deux côtés (CLAUDE.md §9, `historique-divers.md`, `nouveautes.js`, `nouveautesLangues.js` —
une accolade manquante réparée). Rejoué sur l'arbre fusionné : `vite build` OK ; banc `publier-article` 168 verts, 0 rouge,
`--prouve` 8/8 ; bancs `atelier-publier` 144 verts, `en-attente` 140 verts ; audits traduction, quoi-de-neuf, file-aussi (7/7),
boutons, icônes, atelier-publier (7/7), agir-si-connecte, identité, article-pas-paire, style-vintex : verts. CLAUDE.md 59 897 octets.

## CI rouge corrigée (14 déc., soir)

- `audit-politique-hotes` : les liens « Voir » bâtis par `lienAnnonce` (`src/atelier/publier.js` : www.ebay.fr, www.vinted.fr,
  www.leboncoin.fr) sont déclarés dans la liste fermée comme `lien` (une adresse ouverte d'un clic, `<a data-atvp-voir>`), rien ne part seul.
- `audit-vendeur-generaliste` S1 : les propositions de catégorie de chaussure de la fiche ne sont plus en dur pour tous :
  `categoriesBase()` ne les rend qu'à un vendeur de Sneakers (`vendReel() === 'sneakers'`) ; les autres n'ont que SES
  chemins déjà saisis, puis l'arbre servi par chaque site.
- Tous les audits relancés localement (`node scripts/lancer-audits.cjs`) : 1 241 audits, 1 240 verts. Seul rouge : `audit-facturx`
  (code 2, « NON VÉRIFIÉ » : les validateurs XSD, schématron et veraPDF ne sont pas installés dans le conteneur ; la CI les installe).
  Banc `publier-article` rejoué : 168 verts.
- Après un 2e merge d'`origin/main` (ext. 5.648.0 d'orion-annonces ; conflits gardés des deux côtés, CLAUDE.md 59 926 octets) :
  `lancer-audits` 1 242 audits, 1 240 verts ; `controle-prod-quotidien` était rouge seulement parce que `dist/` datait d'avant le
  merge (servait 5.647.0) — vert (39/0) après reconstruction ; reste `audit-facturx` (validateurs absents du conteneur). Banc
  `publier-article` 168 verts.
