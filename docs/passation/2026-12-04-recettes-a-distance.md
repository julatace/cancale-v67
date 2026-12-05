# 4 déc. 2026 — Recettes de lecture à distance (chantier F8, extension 5.541.0)

## Le besoin
Quand Vinted change l'affichage d'un bouton ou le nom d'un champ, l'extension doit
s'adapter **sans être retéléchargée**. Jusqu'ici, la seule réponse était une nouvelle
version de l'extension (zip à réinstaller dans chaque Chrome).

## Ce qui est livré
Une **recette** est un fichier de DONNÉES servi par `https://vrm.center/recettes/vinted.json`
(fichier statique `public/recettes/vinted.json`), **signé** (ECDSA P-256 / SHA-256).

```
recettes/vinted.source.json      la recette lisible (ce qu'on modifie)
public/recettes/vinted.json      la recette SIGNÉE servie par vrm.center (fabriquée par le script)
scripts/recettes-signer.cjs      juge la forme avec la VRAIE règle de l'extension, signe, revérifie
scripts/audit-recettes-distance.cjs   l'audit (fond exécuté dans un vm + repérage dans Chromium)
```

Forme de la recette (toute autre clé ⇒ recette refusée ENTIÈRE) :

```json
{
  "format": 1, "site": "vinted", "version": 2, "ext_min": "5.541.0", "emise": "2026-12-04",
  "elements": { "cloche": [ { "poids": 4, "testid": ["morceau-de-testid"], "nom": ["nom exact"],
                              "lien": ["/morceau/d/adresse"], "icone": ["bell"], "css": "header button.x" } ] },
  "champs":   { "prixTransaction": ["chemin.vers.le.prix"] }
}
```

- `elements` : des stratégies EN PLUS pour les éléments que `vrm-trouver.js` connaît déjà
  (`cloche`, `voirTout`, `champMessage`, `envoyer`, `boutonOffre`, `offreValider`). Une
  stratégie exige TOUS ses critères ; poids 1 à 5.
- `champs` : des chemins EN PLUS, essayés APRÈS ceux du code, et jugés par la règle du code.
  Seul `prixTransaction` (`prixDeTransaction`, background.js) en accepte pour l'instant :
  la liste blanche est `RECETTE_CHAMPS`.

## Les adresses de lecture (ajout du 4 déc., demande de Julien via le coordinateur)
Cas réel : Vinted a déplacé « Mes commandes » (`/api/v2/my_orders` ⇒ 404 depuis le 23 nov.,
puis `/escrow-orders/api/v2/current-user/escrow-orders`). Une recette peut maintenant donner la
NOUVELLE adresse d'une lecture que le code connaît déjà (`RECETTE_ADRESSES` : `commandes`) :

```json
"adresses": { "commandes": {
  "chemin": "/orders/api/v3/current-user/orders",
  "params": { "pg": "{page}", "size": "{par_page}", "side": "{type}" },
  "liste": "data.orders", "pagination": "meta.pagination", "par_page": 20,
  "types": { "sold": "seller", "purchased": "buyer" } } }
```

- `chemin` : un chemin du site Vinted de l'onglet (`/…/api/vN/…`), ni hôte, ni `..`, ni `?`, ni `//`.
- `params` : chaque valeur est une case connue (`{page}` obligatoire, `{par_page}`, `{type}`,
  `{statut}` — le filtre appris de SA page) ou un mot `[a-z0-9_]`. Aucune autre donnée.
- `liste` / `pagination` : chemins dans la réponse (mêmes règles que `champs`).
- La méthode n'est PAS dans la recette : toujours un GET (`get` de la moisson), depuis la page,
  dans la même file, le même frein 429/403, `NOUV_MAX_REQ`. Chaque ligne passe par la règle du
  code (`commandeDeLaNouvelleListe` : n° de transaction + statut écrit) et la FUSION par n° de
  transaction. L'adresse de la recette passe d'abord ; rien lu ⇒ les requêtes apprises de SA page (C1, 5.533) ; la recette a lu ⇒ elles ne repartent pas.
- Diagnostic : `lecture_commandes_recette_{sold|purchased}`.
- Ce qui n'est PAS fait ici : apprendre l'adresse de ce que SA page envoie (chantier C1) et
  renommer les champs d'une ligne de commande (la règle du code lit toujours `transaction_id`,
  `status`…). À ouvrir lecture par lecture, chacune avec sa règle.

## Ce qu'une recette ne peut PAS faire (par construction)
- exécuter quoi que ce soit : ni expression régulière, ni fonction, ni adresse appelée, ni fichier ;
- toucher un garde-fou : `garder`, `seuil`, `racine`, l'ambiguïté (deux candidats ⇒ rien
  cliqué), le compte de l'onglet, les plafonds, la pause 403/429, le captcha restent dans
  le CODE (CLAUDE.md §3) ;
- nommer un élément ou un champ que le code ne connaît pas ;
- lire une propriété héritée (`__proto__`, `constructor`, `prototype` refusés).

## Quand la recette n'est pas prise (⇒ la recette intégrée, c'est-à-dire le code seul)
Signature fausse, identifiant de clé inconnu, forme fausse, `ext_min` au-dessus de la
version installée, **version plus ancienne que celle déjà rangée** (une vieille recette
signée rejouée ne revient pas), vrm.center injoignable (la recette déjà rangée reste),
recette rangée abîmée (re-vérifiée à chaque chargement). Étiquettes au diagnostic :
`recette_ok_N`, `recette_refusee_<raison>`, `recette_retour_arriere`, `recette_pas_lue`,
`recette_rangee_refusee_<raison>` — jamais une valeur.

Rythme : relue au plus toutes les 6 h (15 min après un échec), en même temps que la version
servie (`etatMiseAJour`). Les étapes de la page n'appellent jamais le réseau : elles
remettent la recette RANGÉE à `vrm-trouver.js` (`poserRecette`), éléments seulement.

## Publier une nouvelle recette
1. Modifier `recettes/vinted.source.json` et **monter `version`**.
2. `VRM_RECETTES_CLE_PRIVEE=/chemin/hors/du/depot/recettes-prive.pem node scripts/recettes-signer.cjs`
3. `node scripts/audit-recettes-distance.cjs` (A1 vérifie que le fichier servi = la source signée).
4. Pousser, PR, merge : Vercel sert le nouveau fichier ; les extensions 5.541+ le prennent
   dans les 6 h, sans rien réinstaller.

## La clé
- La clé **publique** est dans `RECETTE_CLES_PUBLIQUES` (background.js, identifiant `k1`).
- La clé **privée** de `k1` n'est PAS dans le dépôt et n'existe plus (perdue avec la session F8,
  décision du coordinateur le 4 déc. : elle ne se transmet jamais par message). `k1` reste dans
  l'extension : elle vérifie la recette n° 1 déjà servie.
- **Pour signer une vraie recette** : refaire une paire `k2` (ci-dessous), recopier la publique
  dans `RECETTE_CLES_PUBLIQUES`, publier une nouvelle version d'extension ; la clé privée est
  gardée HORS du dépôt (gestionnaire de mots de passe de Julien), jamais envoyée par message.
- Perdue ou compromise : `node scripts/recettes-signer.cjs --nouvelle-cle /hors/du/depot/k2.pem`,
  recopier la publique sous un NOUVEL identifiant (`k2`), retirer `k1` si compromise, nouvelle
  version d'extension (une recette signée `k2` n'est lue que par une extension qui connaît `k2`).

## Preuves (4 déc.)
- `audit-recettes-distance.cjs` : 91 verts (dont la partie C : `my_orders` à 404 et aucune adresse devinée, la
  nouvelle adresse par recette ⇒ ventes et achats rangés et fusionnés ; repli sur les requêtes apprises ; pas de lecture en double ; frein 429 ;
  recette abîmée jamais appelée) ; sur `origin/main` (arbre `git archive`) : 18 rouges.
- Mutations, chacune ROUGE : signature ignorée · retour en arrière permis · clés en trop
  permises · `ext_min` ignoré · chemin piégé permis · chemins de recette AVANT ceux du code ·
  (page) clés inconnues permises · un seul critère suffit · recette partielle gardée · adresse de recette
  ignorée par la page · hôte permis dans l'adresse · case inconnue permise · pas de repli sur les requêtes apprises · lecture en double (14 mutations, 14 rouges).
- `npm run build` ; 155 audits voisins (dont `audit-commandes-nouvelle-liste`) et, avant, 131 (`AUDITS_FILTRE='favori|repub|formulaire|trouv|cloche|version|ext|onglet|offre|distance|maj|reperage|vrm-'`) verts ;
  `audit-coherence`, `audit-extension-zip`, `audit-extension-navigateurs` verts.

## Ce qui reste
- La recette n° 1 servie est VIDE (aucun élément, aucun chemin) : on n'invente pas de
  sélecteur ; la première vraie recette s'écrira le jour où Vinted changera un bouton
  (le journal `vrmTrouverJournal` dit quel élément et quelles stratégies ont vu combien).
- Autres champs à ouvrir aux recettes, un par un, chacun avec SA règle de jugement dans le
  code (jamais un champ d'identité ni de preuve de vente sans décision de Julien).
- Leboncoin et Vestiaire : même mécanique possible (`site`), pas faite.
