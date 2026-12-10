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

## 2. Prouvés, NON corrigés (décision ou coût à trancher)

| gravité | où | scénario | preuve |
|---|---|---|---|
| moyenne (latente) | `api/_lib/reclasser-retours.js` `requeteAReclasser` (l. 31) | La requête prend les **20 premières** lignes `email_inconnu_*` (`order=id.asc&limit=20`) au sujet reconnu, sans exclure celles qui RESTENT « à vérifier » (`restes`) ou que la route ne sait pas ranger (`prevoir` ⇒ null) : elles gardent `type: 'inconnu'`. Dès que 20 telles lignes existent, **aucun nouveau bordereau de retour n'est plus jamais reclassé**, à chaque passage. Aujourd'hui : 0 ligne concernée en base (mesuré), donc latent. | Script `preuve-reclasser.mjs` (vraie fonction, fausse base qui respecte `order`/`limit`) : 20 lignes coincées + 1 neuve ⇒ après 5 passages, la neuve n'est jamais reclassée (`rejouées : 0`). Correctif à choisir : une marque `reclasseEssaiLe` posée sur une ligne restée « à vérifier » (une écriture de plus par ligne) et filtrée dans la requête, ou un ordre « plus récent d'abord ». |
| basse (latente) | `api/email-inbound.js` `titreAchatDuColis` (l. 2348-2349) | Lit `harvest_*_suivi_*` et `colis_suivi_*` par `lireLignes` (une requête, **sans pagination**, §4.5). Au-delà de 1 000 lignes, un colis dont le lien est après la 1 000e n'a plus de nom (« Ton colis … ») — un blanc, jamais un faux. Mesuré : 52 lignes chez le plus gros vendeur. `ship-reminders.js` lit les mêmes familles par `fetchPaginated`. | Lecture du code + comptage en base. Correctif simple : filtrer sur le n° (`meta->>suivi=eq.{k}`) ou passer par `lirePagine`. |
| basse | `api/email-inbound.js` mode `factures` (l. 2521-2526) | `id=like.email_invoice_*&data->>status=eq.queued&select=id,data` : non paginé et `select=data` sur des lignes qui portent le HTML et le PDF du formulaire de retour (`retourB64`). Borné en pratique par le nombre de factures en file (41 factures en tout aujourd'hui). | Lecture du code + comptage. |

## 3. Suspects, non reproduits

- `src/compteBloque.js` `choixPose` : `n: ''` devient `0` (`Number('') === 0`), « pas su » écrit comme 0. Les appelants
  passent un nombre ou `null` aujourd'hui : rien de reproduit dans l'app.
- `src/importAchatsCsv.js` `centimesCsv` : un montant `0` (ou `-0,00`) est un montant lu (0 centime), pas « sans
  montant ». Un achat gratuit est possible ; à trancher si une ligne à 0 doit être gardée « à vérifier ».
- `api/_lib/cas.js` `conditionRev` : un `rev` OBJET est comparé à `JSON.stringify(rev)`, alors que PostgreSQL rend
  `data->>rev` d'un objet avec des espaces (`{"a": 1}`) — la condition ne passerait jamais (6 essais puis « pas su »).
  Aucun `rev` objet trouvé dans le code qui écrit ; non reproduit.

## 4. Les audits sur `main` (`node scripts/audit-*.cjs`, 1 131 scripts)

Lancés tous, 3 en parallèle, sur l'arbre de la branche (identique à `main` hors des deux correctifs).

- **Aucun rouge réel.** Les rouges vus pendant la passe sont des **bancs à délai** qui passent seuls, relancés
  (charge de la machine) : `audit-a-distance` N6 (une attente de 30 ms), `audit-contre-offre-page` C2,
  `audit-favoris-sites` A6/A8 — chacun vert 2 fois sur 2 relancé seul. À rendre robustes (§6.5 : un geste
  « pendant » se joue sur une requête TENUE, jamais sur un délai fixe).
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

1. `reclasser-retours` : marquer une ligne restée « à vérifier » (écriture) ou changer l'ordre de lecture.
2. Un montant d'achat CSV à 0 : gardé comme prix lu, ou « à vérifier » ?
3. Les bancs à délai fixe (§4) : les passer sur une requête tenue.
