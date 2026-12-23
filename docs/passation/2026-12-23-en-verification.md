# 23 déc. 2026 — « En vérification par Vinted » et les brouillons (ext. 5.772.0)

Branche `claude/en-verification-23dec`. Extension **5.772.0** (capacités `enverification`, `brouillonsupprimer`).

## Ce que Julien a dit

> « Tu as mis masqué, donc c'est masqué, mais il faut également que tu mettes vérification si un article est en
> vérification sur Vinted. Lors de la publication, c'est intéressant. Parce que c'est pas la même chose que masqué. »
> « Masqué, c'est souvent toi qui masques et du coup, ça voudrait dire qu'on pourrait démasquer alors que quand c'est en
> vérification, on peut pas démasquer. […] je voudrais que tu lises bien les brouillons, donc de chaque compte Vinted […]
> faire passer d'un brouillon à une annonce. D'une annonce à un brouillon, ou simplement supprimer un brouillon, publier. »

Contre-ordre du même jour sur « Dupliquer en brouillon » : **non livré**, refus écrit dans CLAUDE.md §3.

## Mesuré dans la vraie base (lecture seule, projections, aucune donnée personnelle)

1 319 annonces dans 22 lignes `harvest_N_listings` (dressings allégés par l'extension) :

| champ | valeurs |
|---|---|
| `is_draft` | true 18 · false 1 301 |
| `is_hidden` | true 14 · false 1 305 |
| `is_closed` | true 891 · false 428 (`item_closing_action` 'sold' 891 · null 428) |
| `is_reserved` | true 1 · false 1 318 |
| `promoted` | false 1 319 |
| `can_push_up` | true 394 · false 925 |
| `status` | l'ÉTAT de l'article (« Très bon état »…), pas un état d'annonce |
| `is_processing`, `item_alert_type` | présents seulement sur 2 annonces non allégées (false ×2, null ×2) : l'extension les jetait (`CHAMPS_ARTICLE`) |

**Aucune valeur positive de « en vérification » n'a jamais été captée** (déjà noté le 5 nov. et le 18 déc.).
Écritures mesurées dans les observations : `DELETE /api/v2/item_upload/drafts/{id}` (2 captures, 28 oct. et 7 nov.),
`PUT …/drafts/{id}`, `POST …/drafts`, `POST …/drafts/{id}/completion`, `POST /api/v2/items/{id}/delete`.

## La règle (une seule) — `<verification-regle>`

Texte dans `src/verificationVinted.js`, recopié tel quel (`node scripts/audit-en-verification.cjs --recopie`, puis
`node scripts/recopie-enligne-serveur.cjs`) **à l'intérieur de `<enligne-regle>`** dans `src/App.jsx` et
`vinted-sync-extension/background.js`, et dans `api/_lib/enligne-regle.js`. Imbriqué exprès : les audits qui évaluent
`<enligne-regle>` seul (enligne, sans-moderation, masquees-numeros, supprimees…) l'emportent avec lui.

- `enVerificationLue(it)` : `true` si `is_processing === true` ou une alerte lue (`item_alert_type`, ou
  `item_alert.item_alert_type`/`.type`) ; `false` si `is_processing === false` ou `item_alert_type` présent et vide ;
  sinon **`null` (pas su)** — jamais déduit de `is_hidden`.
- `etatAnnonceLue(it)` : `fermee` > `brouillon` > `verification` > `masquee` > `enligne` (quatre états distincts).
- `demasquableLue(it)` : la masquée seule.

Conséquences :
- **En ligne** (`ouverteSurVinted`, `isOnlineListing`) : une annonce en vérification n'est pas en ligne ni dans les totaux.
- **Présente** (`masqueeSurVinted`) : elle reste comptée parmi les annonces présentes, comme une masquée.
- L'extension **garde** `is_processing` et `item_alert_type` (`CHAMPS_ARTICLE` ; une alerte objet réduite à son type).
- Aucune alerte, notification, carte récurrente ni arrêt (`ALERTE_MODERATION=false` respecté, `audit-sans-moderation` vert).

## Ce qui se voit

- Annonces (cartes et tableau) : la puce neutre « En vérification » (`tableau.etat.verification`), « Pourquoi ? » :
  « Vinted vérifie cette annonce avant de la montrer ; elle apparaîtra seule si elle est acceptée. » (`egalite.verif.pourquoi`).
  Filtre « En ligne » : elle y figure avec sa puce (rang 0.5), jamais comptée en ligne.
- Fiche : « En vérification » dans les sites (`fd.sites.verification`).
- Panneau de l'extension : statut `verification` (`s_verification`, info-bulle `ev_pourquoi`).
- Après une publication (« Publier » un brouillon, republication, commande de l'app) : relue en vérification ⇒
  « Publiée — en vérification par Vinted » (`PHRASE_PUBLIEE_VERIF`, `ev_publiee_verif`), jamais « En ligne ✓ » ;
  pas relue ⇒ « à relire » ; la commande à distance rend `fait` + code `en-verification` (rien n'est renvoyé).

## Démasquer

- Offert seulement sur une masquée (`etatAnnonceLue === 'masquee'`).
- `masquerCoeur` refuse « Afficher » (et « Masquer ») sur une annonce en vérification : code `verification-vinted`, phrase
  dite, rien ne part.
- `masquerAFaire` (vendue ailleurs annulée) ne démasque jamais une annonce en vérification.

## Brouillons

- Lecture : le dressing entier se lit jusqu'au bout (19 déc.), compte par compte ; `lectureBrouillons` dit complet ou
  non (une lecture partielle n'est jamais dite complète) ; Annonces → Brouillons, filtre de compte.
- Gestes, chacun sur SON toucher, exécutés par l'extension sur le compte de l'onglet, via `peutAgir` :
  - **Publier** : déjà là (`brouillonsCarte`, « Publier les brouillons », ≤ 10) — relu avant « fait », ou « en vérification ».
  - **Mettre en brouillon** : déjà là (`versBrouillon`, séquence de republication sans mise en ligne ; ordre inchangé).
  - **Supprimer le brouillon** (NOUVEAU) : `supprimerVintedCoeur` avec `brouillon: true` ⇒ `supprimerBrouillonRequete`,
    la requête mesurée `DELETE /api/v2/item_upload/drafts/{id}` par la page vinted.fr (liste blanche
    `ECRITURE_SUPPR_BROUILLON`, sans corps) ; confirmation « Supprimer ce brouillon Vinted ? » ; idempotent
    (`vrmBrouillonsSupprimes`, 404/410 = déjà parti) ; mêmes gardes que la suppression (10/h, une en vol,
    `gardeStricte`) ; une annonce en ligne ⇒ `pas-brouillon`, un brouillon sans le geste ⇒ `brouillon`, absent du
    dressing de ce compte ⇒ `inconnue`, autre compte que l'onglet ⇒ la commande attend (`vinted-autre`). Dans l'app, la
    série « Supprimer » (≤ 10, une à la fois) envoie `brouillon: true` pour les brouillons et le dit dans sa confirmation.
  - **Modifier** : toucher la rangée ouvre la fiche (pas de bouton à part).

## Preuves

- `scripts/audit-en-verification.cjs` : 36 contrôles sur le VRAI `background.js` (`_fond-vm.cjs`) et les blocs d'App.jsx,
  annonces inventées à la forme mesurée. **Rouge sur origin/main** (1 vert, 26 rouges, `git archive`) et sous
  11 mutations (`--mutation verif-ignoree|verif-de-masquee|ouverte-verif|champs-jetes|parid-en-ligne|dist-muet|
  demasquer-verif|ailleurs-demasque|brouillon-double|brouillon-annonce|brouillon-post`), chacune rouge.
- Verts : audit-enligne, sans-moderation, masquees-numeros, enligne-public-vide, supprimees, fiabilite-auto, a-distance,
  annonces-actions, alerte-moderation, traduction, repub-requetes-vintex, coherence, fonctions-api, recopie serveur.

## Limites

- La valeur positive de `is_processing` / `item_alert_type` n'a **jamais été observée** : la règle suit celle de l'app
  depuis le 5 nov. (toute alerte non vide = en vérification). À confirmer par une observation (Observateur) d'un dressing
  ou d'une réponse de `completion` sur une annonce réellement en vérification.
- Les dressings rangés avant la 5.772 n'ont pas ces champs ⇒ « pas su », lus « en ligne » jusqu'à la relecture suivante.
- Pas de bouton « Modifier » distinct sur un brouillon (la rangée ouvre la fiche).
