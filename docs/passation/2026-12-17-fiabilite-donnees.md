# 17 déc. 2026 — Fiabilité des données (audit D3–D7, code mort) et revue F1–F4 ; extension 5.688.0

Branche `claude/fiabilite-donnees-17dec`. Source : l'audit de fiabilité des données (lecture seule) et la revue de bugs du
17 déc. D1 (VENDU d'Argent sans les ventes vues par e-mail) et D2 (Vestiaire dans `parcoursPaire`) appartiennent à
`claude/stats-tous-sites-17dec` : pas touchés ici.

## Ce qui est fait
| constat | correction | preuve (rouge sur `origin/main`) |
|---|---|---|
| **D3** `api/_lib/push-capte.js` avait sa propre `PAS_UNE_VENTE` (ni « refus », ni « échec du paiement », ni `failed`) | importe `venteVivante` de **`api/_lib/statuts-regle.js`**, copie EXACTE des déclarations de `src/App.jsx`, refabriquée par `node scripts/_recopie-statuts-serveur.cjs --recopie` (jamais à la main) ; l'état est traduit (`statutFr`) avant | `audit-push-capte` S13 (route exécutée) : 4 rouges sur main ; mutation `vivante` |
| **D4** widget en repli : `aExpedier` / `atRelay` plus vieux que l'app | le repli prend `reglesColis({ etats, listesLues }).aExpedier` (détail de transaction relu en `meta->>`, l'état le plus frais gagne) et `isAtRelayStatus` (casier, consigne, Vinted Go) de la même copie. La table des transactions est fabriquée **par appel** (une fonction chaude sert plusieurs vendeurs) | `audit-statuts-serveur` (copie identique, copie exécutée, vraie route du widget en repli) : 7 rouges sur main ; mutations widget / relais / copie rouges |
| **D4, extension** `A_EXPEDIER` | même règle sur le texte et le champ machine (audit-coherence, 0 écart) ; la fraîcheur par le détail de transaction n'y est pas : `A_EXPEDIER` est appelée à la capture, sans table des transactions (le résumé `txSold` en hérite). Laissé tel quel, dit ici | — |
| **D5** Comptabilité : « à dater » par mois avec `getMonth()` | `ymDeTs` (mois de Paris) | `audit-fiabilite-donnees` (appareil à Los Angeles) |
| **D6** prix d'achat par N° sans `cleNum` | `prixAchatParNum` (src/fichePaire.js) : index par `cleNum` (WeakMap, bâti une fois), deux prix pour une identité ⇒ blanc ; lu par `fusionEntreeVente` et `withBuyByNum` (Ventes) | `audit-fiabilite-donnees` ; mutation « conflit » |
| **D7** `audit-coherence` cherchait `classifySale` / `awaitingShip` (disparus) et sautait deux comparaisons | ré-ancré : vente revenue (`classifyOrderStatus==='cancelled'` ⇔ `PAS_UNE_VENTE`), « à expédier » sur des VENTES avec chaque champ machine (`aExpedier` ⇔ `A_EXPEDIER`) ; extrait manquant ⇒ ROUGE ; corpus de secours 10 ⇒ 38 statuts (échecs, casiers, anglais/espagnol/allemand), la base l'élargit au lieu de le remplacer | le corpus élargi a vu `AT_RELAY` sans `cancel|refund` (corrigé en 5.688) ; mutations : `refus` retiré de l'extension ⇒ rouge (l'audit d'avant restait vert) ; `A_EXPEDIER` renommée ⇒ rouge |
| Code mort | `caUrssafParMois` retiré (aucun appelant) ; `audit-urssaf` compose l'enveloppe avec les vraies règles | `audit-fiabilite-donnees` D0 |
| **F1** remboursement > prix tapé (20 € / 24,60 €) | `texteRembPose` retient `min(remboursé, avant)` ; `rembFiche` relit aussi une trace d'avant (net 0) | `audit-fiabilite-donnees` F1 |
| **F2** `(await lireDistVus()) || {}` puis écriture (commande à distance rejouable) | lecture ratée ⇒ rien réécrit (`finirDist`, `viderDistIssues`, prise) ; à la prise, aucun geste ne part | `audit-extension-lecture-ratee` (vrai background.js) |
| **F3** `vrmRetours` : même motif, écritures concurrentes | lecture ratée ⇒ rien ; `avecRetoursEnOrdre` (une à une) | idem (3 retours simultanés gardés) |
| **F4** boîte apprise : tout objet numéroté | `estConvBoite` (fond) = `convBoite` (inject.js) : identifiée + personne d'en face (`opposite_user.id` / `opposite_users[].id`) + un champ de fil (`updated_at`, `unread`, `description`, `last_message`) ; sinon `null` | `audit-boite-apprise` A9 et B (modèles de messages) ; mutation `conv` |

## Extension 5.688.0
5.676 + F2, F3, F4, `AT_RELAY` aligné (5.677 à 5.680 sont déjà prises par des branches ouvertes : sante-accueil, vestiaire-suivi, filigrane, robot-accompagne). Zips refaits (un dossier). Aucune capacité nouvelle dans `EXT_CAPACITES`.

## Pas fait
- `api/ship-reminders.js` (bilan, rappel du soir) garde `aExpedier` sans table des transactions (il ne lit pas les
  `harvest_*_txn_*`) : même nombre que le widget tant qu'aucun détail de transaction ne contredit la liste.
- `audit-coherence` : le contrôle des versions publiées reste « pas su » dans un clone superficiel (`VRM_GIT`).

## Geste de Julien
Installer l'extension **5.688.0** (remplacer le dossier, ⟳ dans chaque Chrome ; Orion : `VRM-Orion-dossier.zip`).
