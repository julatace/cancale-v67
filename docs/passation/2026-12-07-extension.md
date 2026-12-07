# 7 déc. 2026 — extension 5.563.0 : six défauts corrigés

Branche `claude/fix-extension-5563`, partie de `claude/vestiaire-favoris-marche` (5.562.0, pas encore mergée).
Version montée à **5.563.0** (CODE_VERSION, manifeste, `CAPTEUR_VERSION`, `relaisVersion`, `EXT_ATTENDUE`,
`public/extension-version.json`, zips régénérés). Aucune capacité nouvelle promise par l'app : `EXT_CAPACITES` inchangée.
Chaque contrôle a été lancé AVANT le correctif (rouge), puis après (vert).

## 1. Message de favori refusé 429/403 : registre « jamais deux fois » laissé posé (majeur)
- **Cause** : chemin « requetes », étape envoi. Le registre `m` est posé avant `replies` ; sur un 429/403, `fin(r)` sort sur le
  frein AVANT la ligne qui efface `m` pour un 4xx. Le favori restait « Déjà contacté » sans qu'aucun message soit parti.
- **Correctif** (`executerMessageFavori`) : juste après `replies`, un 4xx (frein compris) ou une pause/vérification avant
  l'envoi (`r.pause`, sans `rienParti`) efface `m` AVANT `fin(r)`.
- **Preuve** : `audit-favoris-requetes-vintex.cjs` V60 (429 et 403), rouge avant ; mutation `frein-garde-registre`.

## 2. Lots aux favoris : lien d'application des notifications ignoré (majeur)
- **Cause** : `lotsFavorisDe` ne lisait la personne que par `pageFavoriNative` (lien `https://…/items/N/…`) ; depuis le 23 nov.
  les notifications portent `vintedfr://messaging?item_id=&user_id=` ⇒ aucun lot, panneau « Lots » et « lot seul » muets.
- **Correctif** : `lienFavoriProfond` lu d'abord ; l'article du lien doit être CELUI du favori, la personne = `user_id` ;
  l'envoi cherche la ligne par ses deux identités (`lien: ''`), comme le chemin principal.
- **Preuve** : `audit-lot-relance.cjs` L8 (lot formé, lien d'une autre annonce écarté, envoi par identités), rouge avant ;
  mutation `lienApplication`.

## 3. « À vérifier » relu par la page : faux « Pas parti » sur un auteur illisible (majeur)
- **Cause** : `verifierFavorisAVerifier`, branche page : un message écrit sans auteur lisible (forme pas mesurée de la
  nouvelle messagerie) ⇒ `monMessageFavori` false ⇒ « Pas parti » tranché et registre `m` effacé (doublon possible).
- **Correctif** : la même garde que `issueRelectureFavori` (`sansAuteur`) ⇒ « pas su » (`auteur`), rien tranché.
- **Preuve** : `audit-favoris-par-page.cjs` A7 « auteur illisible », rouge avant (`verdict: pas_parti`).

## 4. Import du dressing lu avec l'account_id quand le profil n'est pas lu (majeur)
- **Cause** : `importerAnnonces` : `(await lastProfileId(uid)) || uid`. Profil pas rangé ou base muette ⇒ penderie lue avec
  l'account_id ⇒ Vinted rend 0 annonce ⇒ liste VIDE rangée comme lecture complète qui fait foi (mesuré dans le banc :
  la liste de 2 annonces écrasée par 0).
- **Correctif** : `profilIdRange` sans repli ; `''` ou `null` ⇒ rien lu, rien écrit, diag noté, réessai au passage suivant
  (aucun `souci` posé : il bloquerait l'import des annonces pour toujours).
- **Preuve** : nouvel `audit-import-annonces-profil.cjs` (P1 pas rangé, P2 « pas su », P3 profil rangé), rouge avant.
  `audit-import-passe` et `audit-import-depart` : leurs fixtures rangent désormais le profil du compte.

## 5. Baisse de prix par règle (et cycle) : date de mise en ligne lue dans un champ absent (majeur)
- **Cause** : `regleBaisseTickUn` (et `cycleVieTickUn`, `misLe`) lisaient `created_at_ts`, rangé sur aucune annonce
  (mesure du 30 nov.) ⇒ toujours « trop tôt », aucune baisse.
- **Correctif** : `miseEnLigneMs(it)` : `created_at_ts`, puis `photo.high_resolution.timestamp` (secondes), comme l'app et le panneau.
- **Preuve** : `audit-regles-auto.cjs` sert maintenant la vraie forme (sans `created_at_ts`) : R2–R5, R7 rouges avant.

## 6. Modifier le prix (`republierVinted`) gardait une place du plafond sur un refus sans envoi (mineur)
- **Correctif** : coffre illisible/absent, format illisible/absent/inexploitable ⇒ `rendreActions` (comme `baisserPrixVinted`).
- **Preuve** : `audit-republier.cjs` H2, rouge avant (`coffre-absent:1 …`).

Vérifié aussi : `audit-extension-zip`, `audit-coherence`, `audit-traduction`, tous les `audit-favoris-*`, `audit-bleam-suite`,
`audit-ext-5438`, `audit-recreer`, `audit-registres-ext`, `audit-import-sites`, `vite build`.
Geste de Julien : installer l'extension 5.563.0 (après la 5.562.0).
