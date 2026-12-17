# 17 déc. 2026 — Annonces : « Sélectionner », les actions groupées

Demande : « Sélectionner » comme Photos sur iPhone ; on touche des articles (ou « Tout sélectionner »
dans le filtre en cours), une barre en bas dit combien et propose Baisser le prix · Republier ·
Masquer / Démasquer · Modifier un champ. Le plancher n'est JAMAIS franchi, aucune suppression en
série, « envoyé » seulement relu.

## Ce qui est livré

**Téléphone (Annonces v4)** : « ⋯ » → **Sélectionner** (`data-ag-selectionner`). La page de
sélection existante (`selV4`) s'ouvre en mode `groupe` : on touche les articles, la pilule « Tout
sélectionner » coche ce que le filtre montre, et la **barre du bas** (`BarreGroupee`,
`src/agir/ActionsGroupees.jsx`, chargée à la demande) dit « N sélectionnés » et porte quatre gestes
(icône + verbe, 60×52 au moins). L'ancienne entrée « Toutes les actions » reste (`data-eg-actions`).

**Ordinateur** : le tableau de travail avait déjà la sélection d'abord ; il gagne « Masquer /
Démasquer », et son « Baisser » ouvre la nouvelle feuille.

**Les gestes** — chacun passe par la porte `peutAgir` et la file `cmd_dist_*`, au nom du compte de
SON annonce :
- **Baisser** (`FeuilleGroupee action="baisser"`) : −x % ou −x € ; règle pure `src/agir/groupees.js`.
  Plancher = `plancherBaisse` (src/reglesAuto.js) : prix mini, sinon achat + 10 % ; ni l'un ni
  l'autre ⇒ **sautée et dite** (« Poser les prix mini » ouvre la saisie en série). Une baisse qui
  passerait dessous est **remontée au plancher** et dite. Jamais une hausse, jamais sous 1 €.
  ⚠️ L'ancienne route d'Annonces (`BaisseSerie`, `plancher: null`) ne respectait PAS le plancher :
  Annonces ne l'appelle plus (elle reste utilisée depuis la compta, non touchée).
- **Republier** : l'atelier existant (`recreer`), avec sa sélection et ses règles. Rien de refait.
- **Masquer / Démasquer** : Vinted seul, `masquer` / `afficher` par la file ; déjà dans l'état voulu,
  pas en ligne, autre site ⇒ sautée, dite.
- **Modifier** : la feuille « Éditer les annonces » existante (chemin Vintex `modifier`).
- **Aucune suppression** : `envoyerSerie` refuse `supprimer`, la barre n'en a pas.

**Avant de lancer** : le résumé (« 12 annonces · −10 % · plancher respecté », `data-ag-resume`) et
les listes « Partent » / « Sautées » avec la raison de chaque article (compte pas ouvert : la phrase
de la porte). **Après** : chaque article suit SA commande (`IssueOuSuivi`, 30 premiers en direct, les
autres « En file ») ; le bilan (`bilanSerie`) ne compte « fait » que relu par l'extension.

## Preuves

- `node scripts/audit-actions-groupees.cjs` — 25 verts ; `--prouve` : 7/7 mutations attrapées
  (plancher ignoré, baisse sans plancher, achat sans les 10 %, porte sautée, comptes mélangés,
  suppression groupée, ancienne baisse sans plancher). C exécute le VRAI `background.js`
  (`_fond-vm.cjs`) : chaque commande déposée est acceptée, une hausse est refusée.
- `scripts/bancs/actions-groupees.cjs` (vraie app, base inventée, 390 tactile et 1512, sombre et
  clair) : plancher (70 € / 44 €), sans plancher sauté, compte pas ouvert sauté, résumé puis
  exactement 2 commandes, refus au milieu (fait 1 / refusé 1), sans extension, 200 articles, mise en
  page. Captures regardées.
- Audits verts : traduction, quoi-de-neuf, icônes, boutons, article-pas-paire, style-vintex,
  agir-si-connecte, annonces-actions, has-non-sujet (17/18, inchangé).

## Branche

`claude/actions-groupees-17dec`, partie de `origin/main` (la branche `claude/annonces-filtres-17dec`
entrait en conflit sur `src/nouveautesLangues.js` : non fusionnée ici, à réconcilier au merge).
