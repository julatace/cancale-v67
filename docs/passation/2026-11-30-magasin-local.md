# 30 nov. — Le magasin de données, local d'abord (lots S1a, S1b, S3) — branche `claude/magasin-local`

Suite du diagnostic `docs/passation/2026-11-30-structure-donnees.md` (§3, S1 et S3). Julien : « c'est lent, pas fluide,
les données doivent beaucoup mieux circuler ».

## La décision de Julien (30 nov., « ok fais tout »)

> **Au démarrage, VRM affiche tout de suite les valeurs gardées sur l'appareil, marquées discrètement (« relu il y a
> 2 h ») tant qu'elles ne sont pas relues, puis les met à jour SANS déplacer l'écran.**

Appliquée dans ce lot à la liste des annonces Vestiaire (`AnnoncesVestiaire`) ; le reste des écrans suit avec S1c/S1d.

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
  JAMAIS la lecture large (plus lourde) : servie si le groupe est frais, sinon telle quelle. Deux sessions : `sub` du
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

### S3 — les lectures de tête partent avant React
`prechargerMagasin` : dès que le code de l'app est évalué, avec une session dont le jeton vaut encore, la lecture large de
chaque groupe de tête part **par `window.fetch`, donc par toutes les couches** (jeton frais, porte hors ligne, filtre des
comptes supprimés, partage). La réponse ne va que dans le magasin ; rien n'est affiché ni écrit avant la coque.

### S4 — pas fait
`mode=demarrage` dans `api/compte.js` : non entrepris (le temps). Le magasin le rend simple : une réponse groupée poserait
les groupes comme une lecture large (même `lignesDeLarge`, même `plusRiche`) ; une ligne absente de la réponse = `undefined`.

## Mesures (banc `iphone-rapide`, 390 × 844, CPU ×4, 4G, base inventée `_base-volume`, `ETAPES=demarrage`)
Nouveau dans le banc : `PAR_LIGNE=1` (chaque ligne `app_data` comptée toutes projections confondues) et
`MAX_PAR_LIGNE=n LIGNES_SUIVIES=…` (code 1 au-dessus).

RÉSULTATS_ICI

Les lectures qui restent sur ces lignes sont nommées : les scalaires partis avant la lecture large, la vérification
« quels sites » (`select=id` sur 8 lignes, un groupe pas frais), le balayage `like.ebay_orders*`, les lectures après la
fenêtre de 15 s.

## Preuves
- `scripts/audit-magasin.cjs` (exécute les vrais modules contre une fausse base PostgREST qui compte) : A chaque forme de
  lecture relevée dans le SOURCE est servie et IDENTIQUE à la base ; B une requête par groupe ; C lecture ratée ⇒ rien
  posé ; **D « lecture KO / écriture OK »** : la copie de l'appareil n'atteint jamais un écrivain, il n'écrit rien, puis
  part de la valeur relue ; E `plusRiche` ; F fenêtre et péremption ; G ce qui passe tel quel ; H sessions ; I copie de
  l'appareil ; J eBay par compte ; K première page de `lireTout`. **Mutations** (une garde retirée ⇒ rouge, toutes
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
