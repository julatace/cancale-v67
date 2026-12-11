# Revue des bugs de logique — 10 décembre 2026

Branche `claude/bugs-logique-10dec`, partie d'`origin/main` à `654df8fba9`. Revue de LOGIQUE (pas le
visuel) : `api/` et `api/_lib/`, `vinted-sync-extension/`, règles d'argent et d'identité de `src/`.
Méthode : hypothèse ⇒ script qui exécute le VRAI code ⇒ seulement alors signalé. Ce qui n'a pas été
reproduit est marqué « suspect ». Aucune écriture en production : deux lectures SQL de comptage seulement
(nombre de lignes par famille, pour savoir si un plafond de 1 000 lignes peut mordre).

Une faille de sécurité exploitable ne se décrit pas ici (dépôt public) : elle va au rapport de session.

## 1. Corrigés (un commit chacun, audit rouge avant, vert après)

| gravité | où | scénario | preuve |
|---|---|---|---|
| **moyenne** | `src/retraitPreuves.js` `grouperParIdentite` | Trois lignes du même colis : une comptée « à retirer » au **code** seul (978216), une comptée au **n° de suivi** seul, et la moitié « à vérifier » qui porte **les deux**. Chaque ligne rejoignait le PREMIER groupe qui la reconnaissait, jamais deux groupes n'étaient réunis ⇒ le colis restait compté **deux fois** « à retirer » (et l'écran Comptabilite → attente e-mails, qui appelle la même règle, gardait deux lignes). Le résultat dépendait de l'ordre des lignes. | `audit-retrait-preuves` **A21b** rouge sur `654df8fba9` (`[["pc","ps"],[]]`), vert après. **A21c** : deux groupes à n° de suivi différents ne sont jamais réunis par une troisième ligne (la règle « on ne choisit pas » tient). Mutation = le code d'avant ⇒ A21b rouge. |
| basse | `src/importAchatsCsv.js` `dateCsv` | Un CSV d'achats qui écrit `2026-02-30` (ou `2025-02-29`, `2026-02-31T10:00:00Z`) était lu **2 mars** / 1er mars / 3 mars (`Date.parse` déborde) — une date inventée. La forme `JJ/MM/AAAA` refusait déjà ce jour. | `audit-import-achats-csv` **L11** rouge avant (`["2026-03-02T12:00:00.000Z", …]`), vert après. Mutation : retirer la vérification du jour ⇒ L11 rouge. |

Audits voisins relancés verts après les deux correctifs : `audit-retrait-preuves`, `audit-a-retirer-ailleurs`,
`audit-colis-sortants`, `audit-retrait-fiable`, `audit-retour-parfait`, `audit-serveur-7dec`,
`audit-import-achats-csv`, `audit-kops-capte`, `audit-kops-etats` ; `npm run build` vert.

### 1 bis. Tranchés par le coordinateur, puis corrigés (même branche, un commit chacun)

| gravité | où | ce qui change | preuve |
|---|---|---|---|
| moyenne (latente) | `api/_lib/reclasser-retours.js` | La requête lit le **plus récent d'abord** (`order=data->>receivedAt.desc`) et saute une ligne déjà essayée depuis moins de 7 jours (`reclasseEssaiLe`, posée seulement sur une ligne restée « à vérifier » : corps coupé, `prevoir` muet, rangement refusé). Avant : les 20 premières lignes coincées bloquaient tout nouveau bordereau de retour, à chaque passage. L'ordre seul ne suffisait pas (21 retours récents coincés bloquent aussi) : la marque est gardée. | Nouveau `audit-reclasser-bloque` (vraie fonction, fausse base qui applique `or`/`order`/`limit`, 21+ lignes coincées) : B1, B2, B4 rouges sur `14f72dd45b`, verts après ; mutations (marque retirée, filtre renommé) ⇒ rouges. `audit-retours-emails` vert (la ligne coincée ne change que par sa marque). |
| basse (latente) | `api/email-inbound.js` `titreAchatDuColis` | Les liens n° de suivi ↔ achat (`harvest_*_suivi_*`, `colis_suivi_*`) se lisent par `lirePagine` (Range). | `audit-rappels-paire` : fausse base plafonnée à 1 000 lignes + Range, 1 200 lignes devant le bon lien : rouge avant (« Ton colis Mondial Relay t'attend »), vert après. |
| basse | `api/email-inbound.js` mode `factures` | La file se lit en scalaires par pages (`id`, `buyerEmail`), le réglage projeté ; le HTML et le PDF ne sont lus que pour LA facture servie (`id=eq.…`). | `audit-email-cle` : 1 200 factures en file, plafond 1 000 + Range : rouge avant, vert après ; mutation (`lireLignes`) ⇒ rouge. |
| basse | `src/importAchatsCsv.js`, `src/kopsCapte.js` | Un prix ou un total lu à `0` (« 0,00 », « -0,00 », ou capté à 0) n'est plus posé comme prix payé : il reste absent, l'achat porte `montantIncertain` (« à vérifier »). | `audit-import-achats-csv` L12/L13, `audit-kops-capte` F : rouges avant, verts après ; mutations ⇒ rouges. |
| — (bancs) | `audit-a-distance` N6/N8, `audit-contre-offre-page` C2, `audit-favoris-sites` A6/A8 | Ils attendent l'événement réel (§6.5) : la vraie demande de jonction de la prise ; les messages de la fausse page en microtâche (plus de course avec les attentes compressées) ; la fin de série tant qu'elle avance (plus 4 s fixes). | Machine lente simulée (prise ouverte en 60 ms ; tic de 25 ms ; minuteries + 4 ms) : rouges avec l'ancien banc, verts avec le nouveau ; mutation du code tenu ⇒ rouge. |
| basse (latente) | `api/_lib/cas.js` `conditionRev` | Un `rev` objet se compare en jsonb (`data->rev=eq.<json>`). Mesuré sur la base (lecture seule, littéraux) : `{"b":2,"a":1}` ⇒ texte `{"a": 1, "b": 2}`, ancien filtre faux, nouveau vrai ; 0 ligne porte un `rev` objet. | `audit-familles-serveur` : la fausse base parle le vrai texte jsonb ; rouge avant, vert après ; mutation ⇒ rouge. |
| basse (latente) | `src/compteBloque.js` `choixPose` | `n: ''`, `false`, `[]` ⇒ `null` (« pas su »), plus `0`. | `audit-compte-bloque` R3d : rouge avant (`[0,0,0,…]`), vert après ; mutation ⇒ rouge. |

## 2. Prouvés, NON corrigés

Aucun : les trois points de l'ancienne liste sont dans « 1 bis ».

## 3. Suspects, non reproduits

Aucun restant : les trois suspects (`choixPose`, montant CSV à 0, `conditionRev`) sont durcis (« 1 bis »).

## 4. Les audits sur `main` (`node scripts/audit-*.cjs`, 1 131 scripts)

Lancés tous, 3 en parallèle, sur l'arbre de la branche (identique à `main` hors des deux correctifs).

- **Aucun rouge réel.** Les rouges vus pendant la passe sont des **bancs à délai** qui passent seuls, relancés
  (charge de la machine) : `audit-a-distance` N6 (une attente de 30 ms), `audit-contre-offre-page` C2,
  `audit-favoris-sites` A6/A8 — chacun vert 2 fois sur 2 relancé seul ; rendus robustes depuis (« 1 bis »).
- `audit-controle-prod-quotidien`, `audit-entree-publier-ailleurs` : exigent `dist/` (« lance npm run build ») —
  verts après le build.
- `audit-facturx` : sort en 2 (« NON VÉRIFIÉ par les validateurs officiels ») — attendu sans XSD/veraPDF.
- Les 12 audits qui dépassent 120 s (`audit-coherence`, `audit-bilan-mois`, `audit-bilan-semaine`,
  `audit-charge-milliers`, `audit-charge-rappels`, `audit-ebay-lecture`, `audit-ext-contrat-messages`,
  `audit-marque-cle-lue`, `audit-rappel-urssaf`, `audit-renum-b`, `audit-sections-differees`,
  `audit-tables-typees-sql`) ont été relancés sans limite : tous verts.

## 5. Extension

Aucun correctif d'extension n'est appliqué ni proposé : rien n'a été reproduit dans `vinted-sync-extension/`
(écoutes de messages : origine vérifiée — `onMessageExternal` sur `ORIGINE_APP`, `content.js` sur
`event.source`/`origin` et un canal privé ; compteur d'actions : sérialisé par `unCompteurALaFois`, écrit dans
`chrome.storage.local`, se ferme sur une erreur de stockage ; tour partagé : comparer-et-échanger, le cache
module n'est qu'un raccourci). Aucune version à monter.

## 6. Décisions à prendre

Aucune : tout ce qui était à trancher l'a été (« 1 bis »).
