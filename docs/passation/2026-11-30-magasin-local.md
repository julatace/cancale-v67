# 30 nov. — Le magasin de données, local d'abord (lots S1a, S1b, S3) — branche `claude/magasin-local`

Suite du diagnostic `docs/passation/2026-11-30-structure-donnees.md` (§3, S1 et S3). Julien : « c'est lent, pas fluide,
les données doivent beaucoup mieux circuler ».

## La décision de Julien (30 nov., « ok fais tout »)

> **Au démarrage, VRM affiche tout de suite les valeurs gardées sur l'appareil, marquées discrètement (« relu il y a
> 2 h ») tant qu'elles ne sont pas relues, puis les met à jour SANS déplacer l'écran.**

Appliquée dans ce lot à la liste des annonces Vestiaire (`AnnoncesVestiaire`, l'écran « Tout l'écran Vestiaire ») —
honnêtement, un écran où on arrive rarement avant la lecture : la brique est posée (`useLigne`, `ReluIlYa`, la copie de
l'appareil), son vrai effet viendra avec S1d sur Aujourd'hui.

## Ce qui est livré

### S1a — `src/magasin/` : une ligne, une lecture
- `magasin.js` : le magasin en mémoire, sans React. Par ligne `{ etat, source, lu, seq }` — `etat` en trois états
  (`undefined` jamais lu · `null` le serveur dit « pas de ligne » · objet), `source` `'serveur'` (relue) ou `'appareil'`
  (gardée, PAS relue). **Une seule règle d'écriture, `plusRiche`** : une lecture ratée n'écrit rien ; une copie de
  l'appareil ne remplace jamais une valeur relue, le serveur remplace toujours la copie ; une lecture partie AVANT une
  autre ne remplace pas celle partie après (réponse lente arrivée en retard). Le magasin ne garde que la projection
  LARGE d'un groupe : jamais une projection pauvre par-dessus une riche ; la liste elle-même n'est écrite en base que par
  l'extension sous SON `listePlusRiche` (§4.2) — ce que le serveur rend après cette garde fait foi. Un contenu identique
  garde l'identité de l'entrée (aucun re-rendu, rien ne bouge).
- `projection.js` : la clé du cache est la LIGNE (`id`), plus l'adresse. Une lecture `app_data` simple
  (`id=eq.`/`in.`, `select=` de `alias:data->clé`, `->>`, `id`, `owner`, `data` pour les lignes légères, `owner=eq.`,
  `order=id.asc`) est fabriquée depuis la lecture large exactement comme PostgREST la rendrait. `->>` seulement sur
  chaîne / booléen / entier sûr (sinon la lecture part). Tout le reste (`or=`, `like.`, chemin imbriqué, transtypage,
  autre page, `Prefer`, équipe, `signal`, corps, clé hors liste) part tel quel.
- `servir.js` : posé sur `window.fetch` JUSTE AU-DESSUS du partage des lectures (`src/lecturesPartagees.js`). Les lecteurs
  d'aujourd'hui (une soixantaine d'endroits) ne changent pas. Fraîcheur : 15 s (`FENETRE_FOND_MS` du partage, la même
  qu'avant pour ces lignes) ; « périmé » vient du partage (`abonner`) : écriture d'une de ces lignes (départ et retour),
  route de l'app qui écrit, signal de l'extension. Une lecture de scalaires seuls (« la date de capture ») ne déclenche
  JAMAIS la lecture large (plus lourde) : servie si le groupe est frais ou en vol, sinon telle quelle. Deux sessions : `sub` du
  jeton, changement ⇒ magasin vidé (et `writeSession` le vide). Sans le partage installé : pas de magasin.
- `familles.js` : les groupes. Vestiaire (`vc_listings`, `vc_ventes`, `vc_messages`, `vc_achats`, `vc_offres`,
  `vc_session`, clés listées, `conversations` exclue), Leboncoin (`lbc_listings`, `lbc_ventes`, `lbc_publiees`), lignes
  légères lues entières (`lbc_accounts`, `vinted_lbc_posted`, `panel_accounts_off`), eBay par compte (`ebay_orders*`,
  `ebay_listings*` : chaque ligne son groupe, jamais celles d'un autre compte). **Hors magasin exprès** : les lignes des
  numéros (`panel_num_reserves`, `main`) — une décision irréversible part d'une lecture faite pour elle (§5) — et les
  lignes lourdes (`harvest_*`, bordereaux).

### La copie de l'appareil (décision de Julien)
- `appareil.js` : chaque lecture large réussie est gardée dans la base IndexedDB des copies qui EXISTE déjà
  (`vrm_copies`, `src/copieLignes.js` : uid dans la clé et la valeur, autre compte ⇒ tout effacé, déconnexion ⇒ tout
  effacé). Aucune nouvelle base. Un « pas de ligne » n'est jamais gardé.
- Au chargement du code (session rangée), les copies sont posées en `source:'appareil'`. **Elles ne sont servies à AUCUNE
  lecture réseau** (garde dans `servir`) : seuls `useLigne(id)` (`useSyncExternalStore`, un abonnement par ligne) et la
  mention `ReluIlYa` les voient.
- Annonces Vestiaire : tant que la lecture n'a pas répondu, la liste de l'appareil est montrée, la mention « relu il y a
  … » flotte hors du flux (rien ne bouge quand elle part), la liste est `inert` (aucun geste ne part d'une copie), et le
  nombre d'annonces n'est PAS publié (`poserNombreAnnonces` attend le serveur).

### S3 — les lectures de tête partent avant le cœur de l'app
`prechargerMagasin` : dès que la **porte de confidentialité a validé CE compte** (`onVerifier`), avant que le cœur soit
monté, la lecture large de chaque groupe de tête part **par `window.fetch`, donc par toutes les couches** (jeton frais,
porte hors ligne, filtre des comptes supprimés, partage). Première version partie au chargement du code : refusée par le
banc `confidentialite` (« aucune lecture de boutique avant la validation ») — corrigée, la règle tient. Une lecture de
scalaires seuls (« la date de capture ») attend la lecture large déjà en vol au lieu de partir.

### Le partage des lectures dit QUELLES lignes une écriture touche
`src/lecturesPartagees.js` : `abonner(chemin, f)` reçoit désormais `{ ids }` quand on sait les lignes écrites — y compris
`main`, que le partage vide « tout » par prudence. Le magasin ne périme alors que les groupes qui les portent (mesuré :
chaque sauvegarde de `main` refaisait toutes les lectures larges). Route de l'app, signal de l'extension, corps illisible :
tout est périmé, comme avant.

### Bancs dont la fausse base ne servait pas la vraie forme
`dac7-comptes` ne servait pas `id=in.(…)` ; `navigation-tache` ne mettait en panne que `id=eq.lbc_ventes` (une 522 frappe
la REQUÊTE qui porte la ligne). Corrigés. ⚠️ D'autres bancs hors CI ont la même limite (`vestiaire-fiches` est déjà à
45 KO sur main : son écran n'est plus visible sans « Tout l'écran Vestiaire ») — à refaire avec S1c.

### S4 — pas fait
`mode=demarrage` dans `api/compte.js` : non entrepris (le temps). Le magasin le rend simple : une réponse groupée poserait
les groupes comme une lecture large (même `lignesDeLarge`, même `plusRiche`) ; une ligne absente de la réponse = `undefined`.

## Mesures (banc `iphone-rapide`, 390 × 844, CPU ×4, 4G, base inventée `_base-volume`, `ETAPES=demarrage`)
Nouveau dans le banc : `PAR_LIGNE=1` (chaque ligne `app_data` comptée toutes projections confondues) et
`MAX_PAR_LIGNE=n LIGNES_SUIVIES=…` (code 1 au-dessus).

Connecté (`SESSION=1`, comme Julien), `origin/main` 00a5b4a76 (S5 compris) contre la branche, même machine (chargée,
charge 5 à 10 : les temps varient de ±1,5 s d'une passe à l'autre) :

| | main froid | branche froid | main chaud 2 | branche chaud 2 |
|---|---|---|---|---|
| lectures de la base à l'ouverture | 161 | **143** | 169 | **140** |
| `vc_listings` / `vc_ventes` | 10 / 8 | **1 / 1** | 11 / 9 | **1 / 1** |
| `lbc_accounts` / `lbc_listings` / `lbc_ventes` | 8 / 5 / 6 | **1 / 1 / 1** | 8 / 5 / 6 | **1 / 1 / 1** |
| `ebay_orders` / `ebay_listings` | 6 / 6 | **1 / 1** | 6 / 6 | **1 / 1** |
| `vinted_lbc_posted` / `panel_accounts_off` | 4 / 2 | 2 / 2 | 4 / 2 | 2 / 2 |
| 1re lecture des lignes de tête | ~4,7 s | ~3,4 s | ~2,8 s | ~2,1 s |
| écran utile · chiffres (ms) | 7 280 · 8 248 | 7 418 · 8 487 | 7 927 · 6 693 | 8 705 · 6 440 |

(chaud 1 : main 167 lectures, écran utile 7 333, chiffres 5 469 ; branche 140, 7 514, 6 039.)

Sans session (le banc par défaut) : 146 → 136 lectures au chaud dès S1b.

**Ce que ça dit honnêtement** : les relectures de ces lignes ont disparu (−29 lectures au chaud, −18 à froid) et elles
partent ~0,7 à 1,3 s plus tôt ; les temps d'écran, eux, ne bougent pas au-delà du bruit de la machine — le goulot reste le
fil principal (rendus de `Comptabilite`/`AppCoeur`, S2) et la copie d'écran qui attend la cloche (S1c/S1d). Les deux
lignes restées à 2 lectures sont lues une fois dans un LOT mêlé à des lignes hors magasin (`in.(vinted_listing_dates,
vinted_lbc_posted, panel_*…)`) : ce lot part tel quel.

- `chiffres-volume` (1512, base inventée) : **35 relevés identiques** main / branche.
- `ecran-immobile` (390, ×4, 8 écrans) : branche 9 bouges (7 Ma journée + 2 Colis), CLS ≤ 0,006 — **identique à main**
  (mêmes bouges, mêmes 4 squelettes revenus déjà présents sur main ; le banc sort en erreur sur ces squelettes des deux côtés).

Les lectures qui restent sur ces lignes sont nommées : les scalaires partis avant la lecture large, la vérification
« quels sites » (`select=id` sur 8 lignes, un groupe pas frais), le balayage `like.ebay_orders*`, les lectures après la
fenêtre de 15 s.

### Un effet de bord mesuré, corrigé
Banc `lectures-locales` (arrivé avec S5) L6 rouge sur la branche (11–12 re-parses pour ≤ 10) : les données arrivant dans un
autre ordre, la santé des comptes se recalculait plus souvent et relisait `vrm_sante_envois` (~25 Ko) à chaque fois.
Corrigé sur la branche (`lireEnvois` ne re-parse plus un texte inchangé : 7 re-parses, main 8), puis remplacé à la fusion
par la même correction arrivée avec S2a (src/memoireLocale.js) : on garde celle de main.

## Preuves
- `scripts/audit-magasin.cjs` (exécute les vrais modules contre une fausse base PostgREST qui compte) : A chaque forme de
  lecture relevée dans le SOURCE est servie et IDENTIQUE à la base ; B une requête par groupe ; C lecture ratée ⇒ rien
  posé ; **D « lecture KO / écriture OK »** : la copie de l'appareil n'atteint jamais un écrivain, il n'écrit rien, puis
  part de la valeur relue ; E `plusRiche` ; F fenêtre et péremption ; G ce qui passe tel quel ; H sessions ; I copie de
  l'appareil ; J eBay par compte ; K première page de `lireTout` ; L branché sur le VRAI partage (une écriture de `main`
  ne périme pas Vestiaire ; une de `vc_listings`, une route, un signal de l'extension, si). **Mutations** (une garde retirée ⇒ rouge, toutes
  vérifiées) : copie servie, échec qui écrit, ordre ignoré, copie qui remplace le serveur, péremption ignorée, pas de
  partage en vol, sessions mélangées, `->>` flottant, fenêtre infinie. Un banc arrêté en attente est rouge.
- `audit-fiabilite-vc-lbc` : la liste Vestiaire se fabrique dans `annoncesVcDe` (mutation `ecran-toutes-ventes` rougit).

## Pour la suite
- S1c : dressings, boîtes, ventes Vinted (la cloche) dans le magasin, et la copie d'écran fusionnée.
- S1d : l'écran vrai rendu depuis le magasin dès la coque (mention « relu il y a… »), la copie d'écran cède tôt.
- S4 : `mode=demarrage`.
- Toute nouvelle lecture d'une ligne d'une famille avec une clé nouvelle : l'ajouter à `familles.js` (sinon
  `audit-magasin` §A le dit ; la lecture marche quand même, elle part juste sur le réseau).

Geste de Julien : aucun.
