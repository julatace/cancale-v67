# 9 décembre 2026 — modèles de description par site, fiche depuis la photo

Branche `claude/modeles-fiche-photo`. Julien : « Vas-y fais tout » (deux fonctions vues chez les concurrents).

## 1. Modèles de description : un par défaut PAR SITE

Ce qui existait : « Mes modèles » (Paramètres → Annonces, `vrm_modeles_desc`, synchronisé par SYNC_KEYS, relu par
`onCloudReady`), les puces « Insérer » (eBay, brouillon de Republier) et la portée de la 5.429 (modèle > marque > défaut,
`src/depot/regles.js`, utilisée par « Préparer la fiche » Vinted).

Ajouté :

- **`defautPour`** sur un modèle (`src/modelesDescription.js` `lireModeles` le garde, un site inconnu tombe). Dans
  l'éditeur, « Par défaut sur : Vinted · eBay · Leboncoin · Vestiaire » (boutons `aria-pressed`). **Un seul défaut par
  site** : `poserDefautSite` le retire des autres modèles.
- **`src/modelesSite.js`** (pur) : `remplirArticle` remplit avec ce que l'ARTICLE sait — `{marque} {modèle} {taille}
  {état} {défauts} {couleur} {type} {titre} {N°}` (accents ou pas, casse mise à part ; `{prix}`, `{colis}`,
  `{pointure_eu}` aussi). Un champ que l'article ne connaît pas **reste écrit**, sous son nom sans accent
  (« {défauts} » ⇒ « {defauts} ») et il est nommé (`manques`) : c'est la forme que la garde du dépôt Vinted
  (`variablesRestantes`, recopiée dans l'extension) reconnaît — le banc l'a montré, sous l'accent elle ne le voyait pas
  et la fiche se disait prête. Un nom inconnu reste tel qu'il l'a écrit (`inconnues`). Rien n'est inventé.
- Ordre : modèle de CE modèle > de CETTE marque > **défaut du site** > défaut général. `descriptionACreation` ne pose
  RIEN sur une description déjà écrite.
- Branché : « Préparer la fiche » (Vinted, `descriptionPourSite(…, 'vinted')`), eBay « nouvelle annonce »
  (`<ChipsModeles site="ebay">`), brouillon de Republier (`site="vinted"`, sans effet : sa description est déjà là).
  La puce « Insérer » remplit aussi les nouveaux champs. Une description posée par VRM suit l'article tant qu'il n'y a
  pas touché (une paire choisie après coup remplit `{taille}`) ; dès qu'il l'a modifiée, plus rien ne la change. La
  ligne « Modèle eBay posé · à compléter : {défauts} » le dit.
- **Pas branché : Leboncoin et Vestiaire.** VRM n'a aucun formulaire de création pour ces deux sites (la publication
  passe par « Publier aussi » / la file `vrm_aussi_file`, recopiées dans l'extension, qui reprennent la description de
  l'article). Le défaut se règle déjà pour eux ; le poser là-bas demande de toucher l'agent recopié (version
  d'extension) — lot à part si Julien le veut.

## 2. Fiche depuis la photo

`src/fichePhoto/regles.js` (pur) + `src/fichePhoto/FicheDepuisPhoto.jsx` (chargé par `lazySur` dans « Préparer la
fiche ») + `src/iaNavigateur.js` (`imageDisponible`, `ouvrirSessionImage`, `demanderJSONImage`).

- Il touche UNE photo de l'article, puis « Proposer » : l'API Prompt de Chrome (sur l'appareil, aucune clé — §2.9)
  propose **marque, type, couleur, titre**. Chaque ligne « Proposé » + « Valider » : SON toucher pose le champ
  (type ⇒ Catégorie). Rien n'est posé seul.
- **Porte** : `etatPhoto` = 'pret' seulement si l'API existe ET que son entrée IMAGE se dit disponible (demandé à
  `availability`, jamais supposé). Sinon « IA du navigateur absente sur cet appareil. », aucun bouton, aucune session.
- **iPhone / tablette (et tout appareil tactile mobile, la fenêtre 390 tactile du banc comprise) : rien du tout** (décision de Julien du 9 déc. pour l'atelier : « sur iPhone, aucune mention
  d'IA » — elle prime sur « le dire »).
- **Jamais de prix** (§3, prix conseillé refusé) : pas de champ prix demandé, une clé prix ignorée, un prix retiré du
  titre ; jamais de taille. Aucune identité par ressemblance (§5) : la proposition ne relie rien.

## Preuves

- `node scripts/audit-modeles-fiche-photo.cjs` : 24 verts (M1–M9 remplissage, défaut unique, ordre, texte écrit
  intouché ; P1–P7 porte absente / sans image / iPhone sans aucun appel, photo envoyée au modèle local, prix retiré,
  validation champ par champ ; B1–B6 branchements, aucune clé, lazySur, traductions). `--prouve` : 24 rouges sur
  origin/main, 10/10 mutations rougissent.
- `node scripts/bancs/modeles-fiche-photo.cjs` : 390 et 1512, sombre et clair (faux `LanguageModel` posé dans la page),
  sans IA (1512), iPhone (390). Captures `modeles-fiche-photo-*.png` regardées.
- Verts : audit-traduction, audit-quoi-de-neuf, audit-vendeur-generaliste, audit-vocabulaire-article, audit-ouverture,
  audit-annonces-outils, audit-ext-5429, audit-ia-sans-cle, audit-boutons, audit-icones, audit-style-vintex.

## Geste de Julien

Aucun. Paramètres → Annonces → Mes modèles : ouvrir un modèle, « Par défaut sur » eBay ou Vinted.
