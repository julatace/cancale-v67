# 9 décembre 2026 — Mode vacances partout en un geste

Demande de Julien : « Je pars du … au … », un message d'absence (SON texte, vide par défaut), les sites cochés,
SON toucher confirmé, puis au retour UN geste « Je suis rentré » qui remet l'état d'avant, mémorisé par site,
jamais deviné. Jamais rien de supprimé. Chaque site dit « fait / à faire / pas su » (pas su ≠ fait).

## Où

- Réglages → Mode vacances (le panneau `vacances`, chargé à la demande) : `src/vacances/VacancesPartout.jsx`
  (remplace `<VacancesAgir>` dans `src/ecrans/Reglages.jsx` ; `VacancesAgir` reste exporté de `src/agir/Agir.jsx`).
- La règle PURE (aucun import) : `src/vacancesPartout.js` — dates, rappel, Vinted avant/départ/retour, demandes et
  états Leboncoin, états eBay et Vestiaire, normalisation du séjour.
- Le séjour : clé synchronisée `vrm_vacances_sejour` (dans `SYNC_KEYS`, App.jsx) :
  `{ du, au, message, sites:{vinted,leboncoin,ebay,vestiaire:[ids]}, parti:{at, avant:{vinted:{uid:bool|null}}, lbc:{c:at}, cmd:{uid:id}}, rentre:{at,cmd,lbc}, mains:{'site:id:sens':at} }`.
- Aujourd'hui, le jour de fin (et après, tant qu'il n'est pas rentré) : une rangée « Tu rentres aujourd'hui » dans
  « N choses à régler » (`src/vacances/RappelRetour.jsx`, monté par `src/vacances/RappelSiParti.jsx` — morceau
  chargé seulement pendant un séjour parti — dans `src/aujourdhui/Branche.jsx` et, téléphone en design v4, dans
  Messages de `src/App.jsx`, où vit « N choses à régler ») qui ouvre Réglages → Mode vacances. Rien n'est envoyé d'ici.

## Par site

| site | départ | retour | « fait » |
|---|---|---|---|
| **Vinted** (chaque compte) | l'état LU (profil `harvest_{uid}_profile` / `vinted_vacances_etat`, `etatVacances`) est mémorisé ; déjà en vacances ⇒ rien ; sinon la porte `peutAgir` puis `envoyerGeste` (geste `vacances`, la file « À distance », exécutée par l'extension : compte de l'onglet, `garde`, plafonds) ; porte fermée ⇒ « ouvre ce compte » + bouton | rouvert seulement si l'avant LU était « ouvert » (et qu'il n'est pas déjà relu ouvert) ; avant « en vacances » ⇒ laissé ; avant pas su ⇒ « à vérifier », jamais rouvert | relu en vacances (ou la commande « fait » relue par l'extension) ; « incertain » ⇒ pas su |
| **Leboncoin** | la demande `vacances_lbc.demandes[compte] = { voulu:'pause', at, confirme:true }` (`modifierLigne`, comparer-échanger) ; l'exécuteur existe déjà dans l'extension (`vacancesLbcTick`, 5.537) : il met en pause les annonces en ligne et note lesquelles | `voulu:'reprise'` : l'extension ne reprend QUE ce que les vacances ont mis en pause | `etats[compte]` fini pour CETTE demande, sans clic incertain ni refusé ; lecture ratée ⇒ pas su |
| **eBay** | pas de mode « absent » dans l'API publique : le **délai d'envoi** (`DispatchTimeMax`) de chaque annonce à prix fixe en ligne passe au plus court délai d'eBay qui couvre l'absence (30 j au plus), par `ReviseFixedPriceItem` ne portant QUE `ItemID` + `DispatchTimeMax` (`api/_lib/ebay-vacances.js`, actions `vacanceslire/vacancespartir/vacancesrentrer` d'`api/ebay.js`, toujours 12 fonctions) | chaque annonce remise à SON délai d'avant ; un délai changé par lui entre-temps (≠ posé) n'est jamais écrasé (« touché ») | relu chez eBay après l'écriture ; muet ⇒ incertain ; autre valeur ⇒ écart |
| **Vestiaire** | aucun geste natif connu ⇒ « fais-le sur le site » (lien) + SON « C'est fait » | idem | lu en vacances (`sante_sites.vestiaire[compte].vacances`) ou SON « C'est fait » |

Le message d'absence est gardé et affiché avec « Copier » : aucun site ne le reçoit tout seul (dit sous « Pourquoi ? »).

### eBay, l'ordre de sûreté (chaque annonce)
1. `GetItem` (OutputSelector) : illisible ⇒ « pas su », rien écrit ; enchère / plus en ligne ⇒ pas touchée ;
   déjà ≥ le délai voulu ⇒ « inchangé », jamais écrite ;
2. la note `{ e:'encours', avant, pose }` dans `ebay_tokens_vacances` (ligne serveur seulement, garde de la 014)
   **avant** l'écriture — note ratée ⇒ 503, rien n'est envoyé ;
3. `ReviseFixedPriceItem` ; pas de réponse claire ⇒ incertain ; refus ⇒ refusé ;
4. relu : égal ⇒ fait. Borné à 5 annonces et 35 s par appel ; l'app rappelle tant que ça avance (60 au plus).
Base illisible ⇒ 503 sans aucun appel à eBay ; la liste des annonces en ligne pas relue ⇒ rien noté, rien écrit ;
sans `confirme:true` ⇒ 400, aucun appel.

**Limite dite** : une annonce eBay publiée PENDANT l'absence garde son délai normal (elle n'était pas dans la liste du
départ) ; « Réessayer » (relancer le départ) la prend.

## Preuves
- `node scripts/audit-mode-vacances.cjs` : +26 contrôles EXÉCUTÉS (`scripts/_vacances-partout-controles.cjs`) — P1–P11
  sur la règle, E1–E15 sur le serveur eBay contre un faux eBay qui compte chaque appel et une fausse base à état.
  `--prouve` : 12 mutations de la règle + 11 du serveur, toutes rouges ; sur origin/main (fichiers absents) ⇒ rouge.
  ⚠️ 6 mutations ANCIENNES de la partie extension (MUT_BG, 10 nov.) ne trouvent plus leur texte dans le
  `background.js` d'aujourd'hui (l'audit n'est dans aucun workflow) : pas touchées ici, à refaire par le lot extension.
- `scripts/audit-actions-app.cjs`, `scripts/audit-agir-si-connecte.cjs` : acceptent `<VacancesPartout comptes=`.
- Banc `scripts/bancs/vacances-partout.cjs` (vraie app, `_e2e-monde.cjs`, le VRAI serveur eBay sur un faux eBay) :
  390 tactile et 1512 sombres + 390 clair ; brouillon, feuille (rien avant « Oui »), UNE commande au nom du compte de
  l'onglet, aucune pour l'autre, demande Leboncoin, eBay 2 j/3 j ⇒ 15 j (30 j laissé), états, retour (remis, 30 j jamais
  écrit), rappel d'Aujourd'hui.

## Geste de Julien
Aucun. Leboncoin demande l'extension ≥ 5.537 et le compte ouvert dans un onglet ; Vestiaire reste à la main.
