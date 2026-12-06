# 1er déc. 2026 — « Tout compter » : chaque vente et chaque achat, sur chaque site

Julien (1er déc.) : « je veux que tu comptabilises toutes les ventes, les achats etc ».
Branche `claude/tout-compter`, partie de `claude/achetes-pas-en-ligne` (PR #1620) — **à fusionner APRÈS #1620**.
Audit : `scripts/audit-tout-compter.cjs` (`--prouve` : 12 mutations). Bancs : `pas-en-ligne` (scénario J), `registres`.

## 1. Ce qu'il y a dans sa base (lecture seule, scalaires seulement, 1er déc. ~21 h)

| site | ventes | achats | dates | argent | identité |
|---|---|---|---|---|---|
| Vinted | 17 comptes, 3 548 ventes rangées (`harvest_*_orders_sold`, `nItems`) | 18 comptes, 3 348 achats (`harvest_*_orders_purchased`) ; 6 vieilles lignes `orders_bought` (août) | `date` ISO ; versement par la transaction (450) | `price.amount` | `transaction_id` |
| Leboncoin (`lbc_ventes`, 16 transactions) | 3 (`isSeller: true`, sept. 2026, « Paiement effectué ») | 7 (`isSeller: false`, 2024 → mai 2026) ; 6 au rôle pas dit (5 annulées, 1 terminée en 2024) | `dateVente` sur les 16 | `price` (centimes, l'article) ; `prixListe` (le total payé par l'acheteur) | `txId`, `itemId` |
| eBay | 0 commande (`ebay_orders`, `complet: true`) ; 1 compte relié | jamais rangés (route `achats` à la demande, sur SON jeton) | — | `totalDueSeller − totalMarketplaceFee` | `orderId` |
| Vestiaire (`vc_ventes`) | 3 (1 versée, 1 en cours, 1 annulée), toutes avec `montant.cle` | `vc_achats` : aucune ligne en base | `date` | `montant.valeur` (cle `sellerEarning`) | `id`, `productId` |
| Hors plateforme (`vinted_offvinted_buys`) | — | aucune saisie en base | — | — | `id` |

Comptes Leboncoin (`lbc_accounts`) : 2 comptes à lui — le particulier (session, lu EN ENTIER le 23 nov., `lbc_listings.lectures`)
et le **pro**, connu seulement par `users/me/linked_accounts` (aucune `sessionAt`, aucune lecture, 0 annonce rangée).

## 2. Où l'app compte — avant / après

`✓` compté · `✗` pas compté · `≠` compté de travers · `—` ne s'applique pas. « après » seulement là où ça change.

| endroit (règle) | Vinted | Leboncoin | eBay | Vestiaire | hors plateforme / ailleurs / importées |
|---|---|---|---|---|---|
| Ventes (listes, filtres plateforme) | ✓ | ✓ | ✓ | ✓ | ✓ |
| Ma journée « Vendu », Statistiques, widget (`ventesFaites`) | ✓ | ✓ | ✓ | ✓ | avant `≠` : une vente importée ou « vendu ailleurs » SANS date était dite « Leboncoin sans date » → après ✓ (nommée à son site, « vente pas datée ») |
| Argent : CA par période, Reçu, URSSAF / CA déclaré (`ventesDeclarables`) | ✓ (versement) | ✓ (date de vente) | ✓ (`montantRecuEbay`) | ✓ (versement Vestiaire) | ✓ |
| Bilan semaine / mois (serveur, miroir `api/_lib/ventes-regle.js`) | ✓ | ✓ | ✓ | ✓ | même `≠` que ci-dessus → ✓ (miroir refabriqué par `--recopie`) |
| Bénéfice / vrai bénéfice (relevé `vrm_stats_ventes`) | ✓ | ✓ | ✓ | ✓ | ✓ |
| Argent à venir (`argentAVenir.js`) | ✓ | ✓ | ✓ | ✓ | — |
| « Achetés, pas en ligne » — ventes qui peuvent être un achat sans N° | ✓ (#1620) | **✗ → ✓** | **✗ → ✓** | **✗ → ✓** | **✗ → ✓** ; et une vente SANS date (+∞) était écartée par `Number.isFinite` (**≠ → ✓**) |
| « Achetés, pas en ligne » — achats jugés | ✓ | **✗ → ✓** (lus) | ✗ (jamais rangés) | **✗ → ✓** (lus) | ✓ |
| Registre des achats, export comptable, livre de police, Statistiques des achats (`registreAchatsDe`) | ✓ | **✗ → ✓** (SA ligne, total payé lu, « Transaction Leboncoin n° ») | ✗ (jamais rangés) | **✗ → ✓** (prix jamais deviné : « — ») | ✓ (saisis, en gros) |
| Achats publiés jour par jour (`vrm_achats_jours`, `vrm_achats_releve` — groupes d'accompagnement) | ✓ | **✗ → ✓** | ✗ | ✗ (aucun prix lu) | **✗ → ✓** (prix saisi) |
| Achats « Dépensé du mois » (carte de l'espace Vinted) | ✓ | — (espace Vinted, voulu) | — | — | — |
| Stock « vendu » (halo, `vrm_stock_vendus`, 60 j) | ✓ | ✗ | ✗ | ✗ | ✗ — **pas changé** (voir §4) |

Partout : un site pas lu reste NOMMÉ (« achats Leboncoin » dans « Pas lu », le total dit « au moins ») ; « pas su » ⇒ rien
jugé (« Achetés, pas en ligne » : un site de ventes pas lu ⇒ « N achats pas jugés : ventes pas lues ») ; un compte
Leboncoin / Vestiaire écarté par SON choix n'entre dans aucun total ni n'est nommé (`excluAutreDe`, son choix seul : l'offre
Solo borne les comptes vendeurs, jamais les achats).

## 3. Ce qui a changé (une règle par notion, réutilisée)

- `src/pasEnLigne.js` : `ventesAutresLibres(vendus)` lit la sortie de **`ventesFaites`** (LA règle de « vendu », toutes
  plateformes, comptes écartés déjà retirés) — les ventes non-Vinted, +∞ pour une sans date ; `ventesLibresDe({ …, autres })`
  (`null` = un site pas lu ⇒ pas su). La plus récente vente libre prend désormais +∞ en compte.
- `src/ecrans/Comptabilite.jsx` : `usePasEnLigne` reçoit `autresVentes` (`vendus` ; en cours tant qu'un site se lit,
  `null` s'il est illisible) et `autresAchats` (`achatsAutresPourRelier`, la forme de la feuille « Relier un achat » :
  `lbc:{n°}`, `vc:{n°}`, annulés retirés). La publication `vrm_achats_jours` ajoute les achats Leboncoin (attend leur
  lecture, ne publie rien si illisible) et hors plateforme (doubles masqués retirés).
- `src/registres.js` `registreDesAchats({ autres, autresManque, excluAutre })` : une ligne par achat Leboncoin / Vestiaire
  (identité, jamais le titre) ; montant = total payé LU (`prixListe`), sinon la saisie des fiches reliées par SON clic,
  sinon « prix pas lu » ; source « Lu sur le site ». `src/ecrans/Compta.jsx` `lireAchatsRegistre` lit `lbc_ventes` et
  `vc_achats` PROJETÉS (`data->ventes`, `data->achats`). `src/registresConformes.js` : pièce « Transaction Leboncoin n° »,
  espèces « Non ». `src/exportComptable.js` : « total payé lu sur Leboncoin ».
- `ventesFaites` (`src/App.jsx`, miroir refabriqué) : vente importée / vendue ailleurs sans date ⇒ `nonComptees`
  (« vente pas datée », à son site), plus dans `sansDate` (que chaque écran dit « Leboncoin sans date »).
- Quoi de neuf : « Toutes tes ventes et achats comptés ».

## 4. Limites (dites, pas inventées)

- **eBay, achats** : jamais rangés en base (lus à la demande chez eBay) ⇒ ni registre ni « Achetés, pas en ligne ». Les
  ranger demande une relecture serveur (route `achats`) — lot à part.
- **Stock « vendu »** (halo « à sortir ») : Vinted seul, 60 jours. Une vente Leboncoin / eBay / Vestiaire ne désigne un N°
  que par une identité propre à chaque site (référence, SKU `VRM-n` avec la coupure du 11 oct., `numeroExterne`) : le faire
  sans erreur de N° est un lot à part (un N° faux envoie la mauvaise paire, §5).
- Les ventes des autres sites ne se RELIENT pas encore à un achat (aucun `buyFromId` sur une vente Leboncoin) : chacune peut
  être n'importe quel achat sans N° fait avant elle — le sens prudent (« peut-être vendu », jamais compté).
- Un achat Leboncoin dont le total payé n'a pas été lu (`prixListe` absent) reste au registre avec « — » (« au moins »).
- Une vente importée Vinted au montant vide garde le drapeau `importee` ; une vente Vinted LUE au prix illisible passe par
  `ventes` (son lien `buyFromId` décide).

## 5. Le compte PRO Leboncoin n'a jamais été lu en entier — pourquoi

Mesuré (`lbc_accounts`, `lbc_listings`, `lbc_recon`, lecture seule) :
- le compte pro n'est connu que par `users/me/linked_accounts` (la LISTE des comptes liés du compte connecté) : aucune
  session, aucun compteur de messagerie récent, aucune lecture complète, 0 annonce rangée à son nom ;
- toutes les pages « Mes annonces » jamais vues sont `/compte/part/mes-annonces` (particulier) ; aucune page
  `/compte/pro/…` ni `pro.leboncoin.fr` n'apparaît dans `lbc_recon.paths` ; la seule trace d'une session pro est un envoi
  de message du 19 sept. (extension 5.88), AVANT que la lecture complète de « Mes annonces » existe (29 oct.) ;
- la requête `POST api/dashboard/v1/search` n'a été vue qu'avec `filters.owner.user_id` du compte particulier.

**Cause** : Leboncoin ne montre les annonces du compte pro qu'après « Changer de compte » (`switchaccount`) ; l'extension
ne lit que le compte de la session, et il n'est jamais repassé sur le compte pro depuis le 29 oct. **Rien n'est manquant
de façon prouvée dans la capture** : `LBC_TX_LECTURE` reconnaît déjà `/compte/pro/…` et `own_orders` ; seule la forme du
tableau de bord pro n'a jamais été vue (`requeteTableau` exige `filters` = `{ owner: { user_id } }` exactement — si le pro
filtre sur `store_id`, la lecture ne décidera rien). **Aucun correctif inventé, aucune version d'extension montée.**

**Geste de Julien** : sur leboncoin.fr, menu du compte → « Changer de compte » → le compte pro → « Mes annonces »
(faire défiler jusqu'au bout), puis « Mes transactions ».
**Ce que la session suivante regarde** : `lbc_listings.lectures` (une clé au nom du compte pro ⇒ réglé tout seul) ;
sinon `lbc_recon.envois['POST api.leboncoin.fr/api/dashboard/v1/search'].cles` et `lbc_recon.paths` (chemin
`/compte/pro/…`) : si le filtre est `filters.owner.store_id` (ou un filtre de plus), élargir `requeteTableau`
(`lbc-inject.js`) à CETTE forme vue, puis monter la version (au-dessus des versions réservées 5.477–5.484).

## 6. Preuves

- `node scripts/audit-tout-compter.cjs` : 33 verts. `--prouve` : 12/12 mutations rouges (autres ventes ignorées, site pas lu
  pris pour « oui », Vinted seul, sans date oubliée, +∞ écarté, registre sans les autres sites, registre par titre, manque
  tu, compte écarté compté, prix 0 au lieu de « — », importée sans date dite Leboncoin…). Sur l'arbre de #1620 : 23 rouges ;
  sur `main` : la règle de #1620 n'existe pas (l'audit s'arrête).
- §5 : 50 articles à N° + 50 ventes Leboncoin au MÊME titre ⇒ les 50 restent jugés par leur N° ; 50 achats Vinted + 50 achats
  Leboncoin au même titre ⇒ 100 lignes, le prix saisi ne va qu'à SON achat.
- Bancs (données inventées, 390 tactile et 1512, clair et sombre) : `pas-en-ligne` J (une vente Leboncoin pas reliée ⇒
  « 300 achats peut-être vendus », 0 à confirmer) rouge sur #1620 (« 300 à confirmer »), vert après ; `registres` : l'achat
  Leboncoin sur SA ligne (56,90 € « Lu sur le site », « Transaction Leboncoin 555001 », l'annulé absent), totaux écran = PDF =
  tableur — rouge sur #1620, vert après. Le banc `registres` servait `[]` aux lectures GROUPÉES (`id=in.(…)`) : il les sert
  désormais comme PostgREST (sinon `lbc_ventes` n'y était jamais lue). Les 8 rouges « G — Créer sur Vinted » du banc
  `pas-en-ligne` sont ceux de `main` (écrit dans le banc), hors de ce lot.
