# 30 nov. — Un ordinateur toujours allumé avec TOUS les comptes

Julien (30 nov.) : il met tous ses comptes sur un vieil ordinateur, tous connectés en même
temps, extension allumée sur chacun, et veut TOUT faire depuis l'app (messages, offres,
favoris) « si l'extension est allumée ».

## Ce qui existe déjà (vérifié dans le code, 30 nov.)
- `src/agir/peutAgir.js` §2b « À DISTANCE » : l'app choisit un navigateur ALLUMÉ (présence
  < `ADIST_ALLUME_MS`) qui tient CE compte dans son onglet, et dépose la commande
  `cmd_dist_{id}` ; chaque navigateur est une présence distincte. Gestes Vinted par la file :
  répondre, accepter / refuser / contre-offre, favoris, republier, baisser, masquer, vacances,
  créer, bordereau. Leboncoin : répondre, accepter/refuser (5.466), prix…
- Une session Vinted par navigateur : il faut UN profil Chrome par compte (chacun son
  extension, branchée au même compte VRM, un onglet vinted.fr ouvert).

## Le trou à combler (domaine de l'agent extension — non touché ici)
- La porte de discrétion (`porteDiscretion`, background.js) tient « un compte à la fois » et
  « la même série pas partout en même temps » par `chrome.storage.local` (`vrmVerrouCompte`,
  `vrmSeries`) : c'est PAR PROFIL. Plusieurs profils sur la même machine ne se voient pas :
  leurs gestes AUTOMATIQUES (favoris auto, republication, baisses) peuvent partir au même
  moment sur plusieurs comptes. La règle validée le 12 nov. (« jamais deux comptes à la fois
  sur un ordinateur ni la même action partout au même moment ») n'est donc pas tenue dans ce
  montage. Piste : un verrou partagé par le serveur entre les présences du même vendeur
  (ligne `actions_compte_` existe déjà pour « les autres Chrome du compte », mais par compte,
  pas par vendeur). Les gestes qu'il lance lui-même depuis l'app ne sont pas concernés.
- Ne PAS chercher à masquer que les comptes partagent l'appareil (refusé, §3).

## Fait le 30 nov. (soir) — extension 5.468.0 `verroupartage`
Le trou ci-dessus est comblé. Branche `claude/verrou-partage`.

- **Une ligne du vendeur, `discretion_partagee`** (`app_data`, sa ligne par `owner` ; jamais `main`) :
  `verrous[site]` = le compte qui a le tour (`uid`, navigateur, `jusqua`, `at`) et `series[cleSerie]`
  = la dernière série par sorte (`uid`, `dernier`, `ecart` 20–60 min au hasard). Site par site :
  `vinted`, `vc`, `lbc` — un tour Vinted ne retient ni Vestiaire ni Leboncoin.
- **Atomique sans migration** : écrite par `modifierLigneCas` (comparer-échanger sur `data.rev`, la
  forme de `panel_num_reserves` ; création par `ignore-duplicates`, mise à jour par PATCH conditionnel
  `data->>rev=eq.N`). Deux profils qui demandent au même instant ⇒ un seul gagne, l'autre relit et attend.
- **`porteDiscretion`** (gestes AUTOMATIQUES, pas `manuel`) : après toutes les règles locales d'avant,
  `prendreTourPartage` prend le tour (10 min, `VERROU_COMPTE_MS`) ou rend l'attente :
  « Un autre compte vient d’agir sur un autre navigateur de ton compte VRM : VRM attend N min. » /
  « La même série vient de passer sur un autre compte (autre navigateur)… ». Lecture ou écriture
  ratée, pas de session VRM ⇒ **attend 1 min** et redemande (jamais « libre »), diag
  `discretion_partagee_pas_su`.
- **Les portes « pour voir »** (`sansPrendre` : `attenteAvantFavori`, les deux contrôles d'arrêt des
  baisses, le passage du moteur des offres `compter: false`, les pré-contrôles Vestiaire « J'aime » et
  Leboncoin « intéressés ») lisent seulement (cache 15 s), ne prennent rien.
- **`noterGesteAuto`** (la place prise) prolonge le tour et note la série pour tous ; un geste manuel
  est noté mais ne vole jamais le tour d'un autre compte encore valide.
- **Expiration** : un tour vaut s'il n'est pas fini ET a été pris il y a moins de 11 min (une heure
  aberrante ne bloque pas plus) ; un profil fermé ne bloque personne au-delà.
- **Budget** : rien n'est lu hors d'un geste automatique ; un tour déjà à ce compte (connu ici, > 1 min
  restante) n'est pas redemandé pour une sorte hors série ; une série (favori, republier, baisse) relit
  la ligne (1 GET) avant chaque geste.
- **Inchangé** : 50/h, 15/h favoris, réserve 5, rythme 20–60 s au hasard, garde/gardeStricte, une
  requête à la fois, pause 403/429, captcha ; le geste qu'IL lance de son toucher ne l'attend pas.
  Rien ne masque que les comptes partagent l'appareil : la phrase le dit.

**Preuves** : `scripts/audit-verrou-partage.cjs` (deux instances du vrai `background.js`, deux
`chrome.storage.local`, UNE base simulée commune, lectures croisées de 20 ms) : 30 verts ; rouge sur
main 5.467.0 (les deux gestes partent) ; `--prouve` 6/6 mutations (verrou ignoré, « pas su » = libre,
sans comparer-échanger, jamais expiré, manuel qui attend, série ignorée). `audit-discretion` ajusté
(le tour partagé expire aussi dans son scénario « verrou expiré »), 83 verts ; audits extension au vert.

**Geste de Julien** : installer **5.468.0** dans CHAQUE profil Chrome de l'ordinateur (remplacer le
dossier, ⟳), chaque profil connecté au même compte VRM. Si VRM n'est pas connecté dans un profil, ses
gestes automatiques attendent (c'est voulu : « pas su » ne vaut pas « libre »).
