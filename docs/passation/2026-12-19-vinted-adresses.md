# 19 déc. 2026 — « Vinted a changé une adresse » : les lectures qui s'adaptent seules (extension 5.718.0, `routesadaptatives`)

## Ce que Julien a reçu, et pourquoi

E-mail ET notification sur son iPhone : « Une adresse de Vinted a changé — Les messages risquent de ne plus être lus.
Ouvre tes messages sur vinted.fr une fois, sur chaque compte. Pourquoi ? Vinted a changé une adresse (/api/v2/inbox
répond 404 sur 3 comptes). Détail : Paramètres → Tout va bien ? ». (Dicté « 400 » : la base dit **404** partout.)

- **Qui la reçoit** : le PROPRIÉTAIRE de l'installation seul (`alerterProduction(proprietaire, …)` dans
  `api/ship-reminders.js`, ligne `alertes_production`). Aucun autre vendeur ne reçoit cette alerte-là.
- **Canaux** : la notification push (journal des alertes de production, type `captures`) + un e-mail (gabarit, si
  l'envoi est configuré).
- **Quand** : la sonde des captures passe au cron du matin (5 h UTC) et du soir (18 h UTC) ; « une fois par incident ».
- **Mesuré en lecture seule** (19 déc., 18 h, projections scalaires) : la ligne `sonde_captures` disait la boîte
  « ok » (2 comptes sur 3 lus dans les 24 h, le dernier à 17 h 45) ; `GET /api/v2/inbox` répondait 404 sur 3 comptes,
  le dernier 404 à 17 h 58. Le journal des alertes : 16 déc. « en panne », 17 déc. « c'est reparti », 18 déc. « c'est
  reparti », 19 déc. « risquent de ne plus être lus ».

### La vraie cause : un défaut de VRM, pas un nouveau changement de Vinted

Vinted a bien retiré `GET /api/v2/inbox` le 14 déc. (404, pas 400). La 5.676 a appris la nouvelle adresse de la page
et les messages SONT relus. Mais l'extension ré-essaie l'ancienne adresse une fois par jour et par compte (« si Vinted
la rend, tout repart seul ») : chaque ré-essai pose un 404 FRAIS dans `harvest_*_seen_urls`. La règle « alerte
précoce » de la sonde comparait la dernière lecture de la boîte à la DERNIÈRE erreur de l'adresse : 17 h 45 < 17 h 58
⇒ « rien reçu depuis l'erreur » ⇒ incident rouvert, chaque jour, alors que tout allait bien. D'où aussi « Détail…
tout va bien » : c'était le nom de la rubrique.

Autre constat, réel celui-là : **les favoris** (la cloche, `harvest_*_notifications`) ne sont plus écrits depuis le
17 déc. 21 h 41 sur 3 comptes (un 401 vu le 18 déc. sur `GET /inbox-notifications/v1/notifications`). C'est une lecture
passive (la page de la cloche) ; à regarder dans une session dédiée (pas touché ici).

Et pour TOUS les vendeurs : chaque panne de lecture signalée par l'extension (5.613 `autodiag`) faisait un toast
technique « Vinted a changé une adresse que l'extension lit (code 404) » (src/LigneFraicheur.jsx). Retiré.

## Ce qui a changé

### Serveur (pour Julien)
- `api/_lib/sonde-captures.js` : une adresse morte n'est un problème que si la donnée n'est plus reçue depuis sa
  PREMIÈRE erreur (`premier`) ; ré-essayée pendant que la donnée arrive ⇒ muet. La donnée vraiment muette (24 h) sonne
  toujours, une fois.
- « Changements de Vinted » : ce que chaque navigateur a vu changer (`derives` de `ext_appareil_*` : notion, ancienne
  adresse → nouvelle, code, repris ou non, des chemins faits de mots), regroupé sur 7 jours, dans la ligne de la sonde
  et `capturesProprietaire` ; affiché dans Paramètres → Tout va bien ? (propriétaire seul), sous « Lectures de Vinted ».
  Jamais dans `capturesPubliques` (/api/sante).
- L'e-mail dit « Le détail technique, pour toi seul : Paramètres, rubrique « Lectures de Vinted ». »

### App (pour tous)
- `src/lectureUtilisateur.js` : un vendeur n'entend parler QUE de sa boîte, quand l'extension n'a pu reprendre seule
  (`code: 'geste'`) : « Ouvre tes messages sur vinted.fr une fois : VRM reprendra seul. » Une fois par incident, jamais
  la nuit (22 h – 8 h), oublié quand c'est reparti. Les codes et adresses : au propriétaire.
- `src/etatLecture.js` : une panne vue sur l'ensemble des comptes n'est plus dite à un vendeur dont un compte a reçu ce
  type depuis moins de 24 h.

### Extension 5.718.0 — la couche des routes de lecture `<routes-lecture>` (background.js)
- **Table des routes par notion** (boîte, annonces, profil, commandes, favoris ; transactions et bordereaux admis par
  le schéma) : adresses connues dans l'ordre, chemin de la liste, champs REQUIS et leurs alias (`id` ← `item_id`,
  `itemId` ; `title` ← `name`), champs facultatifs (le prix : nombre, texte, `{ amount }`). Copie intégrée, ou
  `https://vrm.center/vinted-routes.json` (`public/vinted-routes.json`), relue toutes les 6 h, **validée à chaque
  lecture** par `validerTableRoutes` : liste blanche de clés, aucun champ « méthode » (une lecture est un GET écrit dans
  le code), hôte `www` ou `api` du site Vinted du compte seulement, chemin fait de mots et de `{uid}`, aucun mot
  d'écriture (delete, replies, accept…), identité toujours requise, 16 Ko au plus. Mauvaise, trop grosse ou injoignable
  ⇒ la copie intégrée.
- **Apprise de SA page** : inject.js envoie `formeLecture` (GET 2xx Vinted : chemin, NOMS des paramètres, forme
  clés:types — jamais une valeur ; une fois par chemin et par page, 60 au plus). Le fond apprend l'adresse pour CE
  compte si la forme porte tous les champs requis et si le chemin est fait des mots de la notion ; son n° ⇒ `{uid}` ;
  tout autre n° ou uuid ⇒ rien (le dressing d'un autre membre, §5) ; les annonces exigent `{uid}` (jamais un
  catalogue) ; canal douteux ⇒ rien (`PAGE_SORTES_PREUVE`).
- **Chaîne de repli** (`lireNotion`) : promue → apprise → table. 400/404/410 ou 200 d'une forme qui ne porte pas les
  champs requis ⇒ mise de côté 24 h (7 j quand une autre a pris le relais : l'ancienne n'est plus ré-essayée chaque
  jour), et UNE autre route essayée, par la requête du code appelant (même file, même budget, mêmes freins).
  401/403/429/5xx : aucune autre route. Une liste dont un élément n'a pas d'identité n'est pas comprise (jamais amputée) ⇒
  « pas su », rien écrit.
- Branchée sur : la boîte (relecture de l'app, moisson par cookies, veille de l'ordinateur allumé, commandes par la
  boîte) et le dressing (`fetchAllWardrobe`). Les écritures (`ECRITURES_FAVORI`, `ECRITURES_MODIF`, republication) n'y
  passent pas et ne changent pas.
- Chaque changement est noté (`vrmDerives`, 20 au plus) et part dans la fiche du navigateur (`derives`).

## Corriger sans nouvelle version (le geste quand Vinted change encore)
1. Paramètres → Tout va bien ? → « Changements de Vinted » : ce qui a changé, et si VRM a repris seul.
2. « pas repris » : une session modifie `public/vinted-routes.json` (monter `version`), le fait passer par
   `node scripts/audit-routes-adaptatives.cjs` (la table servie passe le schéma de l'extension), merge : vrm.center
   la sert, les extensions la relisent dans les 6 h. Aucune revue du Chrome Web Store.
3. Ce qui demande encore une version : une NOUVELLE notion, une nouvelle règle de champ, toute écriture.

### Politique du Chrome Web Store (MV3, code hébergé à distance)
Non relue en direct dans cette session (developer.chrome.com n'est pas joignable d'ici) ; texte de mémoire, à
vérifier : programme du Chrome Web Store, « Manifest V3 requirements » : « the full functionality of an extension must be
easily discernible from its submitted code […] The extension may reference and load data and other information sources
that are external to the extension, but these external resources must not contain any logic. » Et la page « Deal with
remote hosted code violations » : le code hébergé à distance, c'est « anything that is executed by the browser that is
loaded from someplace other than the extension's own files. Things like JavaScript and WASM. » La table est une liste de
DONNÉES (chemins, noms de champs), jamais exécutée : ni `eval`, ni `Function`, ni expression régulière, ni script.

## Preuves
- `scripts/audit-routes-adaptatives.cjs` (vrai background.js, vraie sonde, vraies règles de l'app) : 61 contrôles verts ;
  sur `origin/main` (git archive, `--racine`) 23 rouges ; mutations `repli`, `schema`, `amputee`, `autre`, `geste`,
  `premier`, `vendeur` : toutes rouges.
- `scripts/audit-boite-apprise.cjs` (5.676) : 25 verts, ses 5 mutations toujours rouges.

## Ce qui reste (étape 2)
- Brancher `lireNotion` sur les autres lectures actives : profil (`users/current`), commandes (la liste servie par
  `api.vinted.fr`, aujourd'hui `recetteRangee`/`adresseRecette`), transactions (objet par n°), favoris, bordereaux (PDF :
  hors couche JSON) ; la série faite DANS la page (`pageActiveFetch`, `incPage.boite`) passe encore par `adresseBoite`.
- Les favoris muets depuis le 17 déc. (voir plus haut).
