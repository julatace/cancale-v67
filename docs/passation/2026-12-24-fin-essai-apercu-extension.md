# 24 déc. 2026 — Fin de l'essai (île des ventes) et aperçu de l'app complète dans l'extension

Branche `claude/fin-essai-24dec` (partie de `claude/train-app-7-23dec`). Décisions de Julien du 24 déc.

## 1. Fin de l'essai : une île dit les ventes faites pendant l'essai

Julien : « l'argent gagné, c'est plus intéressant ».

- **Quand** : la veille ou le jour de la fin de l'essai de 3 jours (jours de Paris), une fois par essai. Le marqueur synchronisé `vrm_ile_fin_essai` est rangé par date de fin. Il est écrit avant de montrer l'île.
- **Le chiffre** : la somme des lignes de `ventesFaites` (`liveStatsVus.venduLignes`, date de VENTE, toutes plateformes, comptes sélectionnés) comprises entre le début de l'essai (`periodeEssai`, src/accueilReste/essaiBilan.js) et maintenant. Texte : « 240 € de ventes pendant ton essai ». Les mots « grâce à VRM », « gagné » et « encaissé » ne sont jamais employés : vendu n'est pas reçu (§5).
- **Pas su ⇒ rien** (jamais « 0 € ») dans ces cas :
  - les ventes n'ont pas pu être lues ;
  - un site est encore en lecture, ou n'a pas pu être lu ;
  - une vente Leboncoin n'a pas de date ;
  - une vente faite au montant illisible est datée dans l'essai, ou n'a pas de date ;
  - le début de l'essai n'est pas sûr ;
  - aucune vente n'a été faite pendant l'essai ;
  - le mode exemple est actif.
- **Gestes** : un toucher (ou « Choisir mon offre ») ouvre Paramètres → Abonnement (`LIEN_OFFRES`). « Fermer » referme l'île. L'île reste affichée jusqu'au geste (`garder`) et attend qu'aucune feuille ne soit ouverte (`attendre`).
- Code : `src/abonnement/finEssaiIle.js` (JS pur) ; la coque (`src/App.jsx`, juste après la fête de la première vente eBay) ; textes `src/i18n/langues/*/finEssai.js` ; Quoi de neuf `fin-essai-ventes`.
- Preuve : `node scripts/audit-fin-essai-ile.cjs` (34 contrôles) et `--prouve` (11/11 mutations rouges).

## 2. Aperçu 19,99 € dans l'extension (offre 9,99 € Vinted = l'extension seule)

La règle « 9,99 € Vinted = l'extension seule » appartient à `claude/essentiel-extension-24dec` : `porteeApp`, et `droits.app` = `'extension'` dans la réponse `mode=abonnement`. Cette branche-ci ne la recopie pas : elle lit seulement `droits.app`.

### Ce qui est fait côté serveur (ici)

`GET /api/compte?mode=abonnement` ajoute un champ **`apercuApp`** (`api/_lib/apercu-app.js`, `avecApercuApp`) :

- `null` sauf quand `droits.app === 'extension'` ;
- sinon un objet **neutre**, identique pour tous les vendeurs. Rien n'est lu en base pour le bâtir. Aucun calcul réservé à 19,99 € n'est envoyé :

```json
{ "version": 1, "flou": true, "inerte": true,
  "tuiles": [ { "cle": "benefice", "icone": "cash", "forme": "chiffre" },
              { "cle": "stock", "icone": "box", "forme": "liste", "lignes": 3 },
              { "cle": "statistiques", "icone": "chart", "forme": "courbe", "points": [0.32,0.44,0.38,0.58,0.5,0.7,0.64] } ],
  "cible": "pro", "prix": { "centimes": 1999, "devise": "EUR" },
  "lien": "https://vrm.center/?tab=settings&reglage=abonnement",
  "textes": { "fr": { "titre": "Dans l’app complète", "benefice": "Bénéfice", "stock": "Stock", "statistiques": "Statistiques",
                       "passer": "Passer à 19,99 €", "pourquoi": "Aperçu, sans tes données" }, "en": {…}, "es": {…}, "it": {…}, "de": {…} } }
```

`points` est un dessin fixe (`COURBE_DECOR`), pas une série du vendeur. Le prix vient de `PRIX_PRO_CENTIMES`. Les textes viennent des fichiers de traduction de l'app.
Preuve : `node scripts/audit-apercu-app-extension.cjs` et `--prouve` (6/6 mutations rouges).

### Ce qu'il faut au train extension (NON fait ici : `vinted-sync-extension/` n'est pas touché)

La branche `claude/ext-compte-24dec` travaille sur le panneau. Une capacité nouvelle, proposée sous le nom `apercuapp` (`EXT_CAPACITES`, à la version du train), demande ce qui suit :

1. **background.js, `offresCompteLire()`** : recopier `apercuApp: apercuAppDe(j)`.
   - Garder l'objet seulement s'il a la forme ci-dessus : `version === 1`, `tuiles` est un tableau de `{cle, forme}` connus, et `textes` est un objet.
   - Sinon `null`. Le panneau ne montre alors rien : jamais un défaut inventé.
2. **Le panneau (Mon compte / Offre)** : à la portée `extension` seulement (`droits.app === 'extension'` ET `apercuApp` non nul), dessiner une petite carte :
   - le titre `textes[langue].titre` ;
   - trois tuiles en rangée ou en grille. `chiffre` est un rectangle gris arrondi, jamais un nombre. `liste` fait 3 barres grises. `courbe` est une polyligne SVG sur `points`. Chaque tuile porte son libellé (`benefice`, `stock`, `statistiques`) ;
   - ces tuiles sont **floutées** (`filter: blur(6px)`) et **inertes** (`inert`, `aria-hidden="true"`, aucun gestionnaire, aucun focus) ;
   - sous la carte, une ligne grise `pourquoi` ;
   - **un** bouton « `passer` » qui ouvre `lien` dans un onglet (l'écran des offres de l'app ; payer reste son toucher là-bas). Si le panneau sait déjà ouvrir le paiement de l'offre `pro` (`grille.pro.ouvert`), il peut ouvrir le paiement de `cible` à la place.
3. **Ne jamais** remplir les tuiles avec des données de l'extension (ventes captées, stock, bénéfice). L'aperçu reste un décor, même quand l'extension a des chiffres en mémoire. Un vendeur à 9,99 € ne doit pas pouvoir lire, ni dans le DOM ni dans le stockage, un calcul réservé à 19,99 €.
4. Langue : `textes[langue]` (la langue du panneau), sinon `textes.fr`.
5. Bancs à écrire au train :
   - portée `complete`, `apercu` ou `ebay`, ou `apercuApp` nul : aucune carte ;
   - portée `extension` : la carte, `inert` et `aria-hidden` posés, aucun chiffre dans le DOM de la carte, un seul bouton, et le clic ouvre `lien` ;
   - mutation « tuiles remplies avec une vraie somme » ⇒ rouge.

## Gestes de Julien
Aucun pour l'île. L'aperçu de l'extension n'apparaîtra que lorsque le train extension aura livré `apercuapp` et la règle de `claude/essentiel-extension-24dec` (`droits.app`).
