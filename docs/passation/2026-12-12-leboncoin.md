# 12 déc. 2026 — Leboncoin d'abord (lot `leboncoin`)

Demande : parcourir Leboncoin de bout en bout pour un vendeur dont Leboncoin est la plateforme PRINCIPALE (§2.11) —
sans compte Vinted, Leboncoin seul dans « Mes plateformes ». Données INVENTÉES seulement (banc), aucune lecture de la base.

## Ce qui a été trouvé et corrigé (rangé du plus grave au moins grave)

1. **Ventes cachait sa vente.** Sans compte Vinted, l'état vide « Aucune vente lue pour l'instant » + « Relier un site »
   (`colisSansCompte`, `src/ecrans/Comptabilite.jsx`) ne regardait que les colis et les comptes Vinted. Une vente Leboncoin
   lue — que la barre (« Ventes 1 »), le bandeau (« Des colis attendent ») et Aujourd'hui (« 1 vente, 70 € ») comptaient —
   disparaissait derrière ce vide. Corrigé : le vide exige en plus qu'AUCUNE vente d'aucun site ne soit lue (`vendus.lignes`,
   la liste de « Vendu », la même que les totaux).
2. **Prix « — » et Date « — » sur la rangée « À envoyer »** d'une vente Leboncoin (ordinateur et téléphone), alors que les deux
   sont lus (`lbc_ventes` : `price` en centimes, `dateVente`) et que la liste « Toutes » les montrait. Corrigé dans
   `rangsEnvoyerNatif` avec LA règle de « Toutes » (`VentesToutes`) : `price / 100`, date lue sinon datée à la main
   (`vrm_lbc_dates`) ; pas lu ⇒ « — ».
3. **« 1 ventes »** sous « Vendu » d'Aujourd'hui (ordinateur) : `pil.ventesFen` mis au pluriel dans les cinq langues.
4. **Messages vide** : « Aucune conversation lue pour l'instant. » collée au bord gauche (0 px) au téléphone : marge 16 px.

## Preuves

- Banc `scripts/bancs/lbc-vendeur-seul.cjs` (390 tactile sombre, 1512 sombre et clair ; cas `fil` et `vide`) : **41 verts**.
  Ajouté à la CI (part 3) — aucun banc Leboncoin n'y était.
- **Rouge sur origin/main** (30b1a35c, `git archive` + build, `BANC_DIST`) : 27 rouges (L1, L2, L3, L4).
- **Mutation** (le prix et la date retirés de la rangée, le reste gardé) : L2 rouge seul (« — — »).
- Captures avant/après (sombre, 390 et 1512) : `docs/captures-revue/leboncoin/{avant,apres}/`.
- Audits : `audit-lbc-ventes`, `audit-argent-lbc`, `audit-lbc-a-retirer`, `audit-article-pas-paire`, `audit-traduction`,
  `audit-quoi-de-neuf` verts. `audit-coherence` : 1 rouge d'environnement (historique de `main` illisible dans un clone court).

## Relevé, PAS corrigé ici (pour un vendeur Leboncoin d'abord, du plus utile au moins utile)

1. **Les bancs Leboncoin pourrissent hors CI.** `lbc-comme-vinted.cjs` est entièrement rouge sur `main` (26 rouges : ses
   sélecteurs et son démarrage datent d'avant le design v4) ; aucun des ~25 `scripts/bancs/lbc-*.cjs` n'est en CI. À reprendre
   un par un sur `_bt-commun.cjs` (comme `lbc-vendeur-seul`), puis à mettre en CI.
2. **Achats d'un vendeur Leboncoin sans achat** : l'écran reste sur « Pas encore tout lu : je ne peux pas dire si tout est à
   jour. » et rien d'autre (aucun vide, aucun geste). Vu sur données inventées (`lbc_ventes` sans `achats`) ; non mesuré sur une
   vraie base. Lot « onglets principaux justes » prévenu par le rapport.
3. **Messages : le compteur de non-lus Leboncoin** (`lbc_messages.compteurs`) n'apparaît nulle part quand aucun fil
   (`lbc_fil_*`) n'est encore rangé : « Aucune conversation lue » avec 2 non-lus connus.
4. **« Extension jamais vue sur tes comptes »** pour un vendeur dont l'extension lit Leboncoin (vu avec un pont simulé ; à
   confirmer avec la vraie extension) — lot « une seule vérité ».
5. Ventes filtrée sur Leboncoin passe par l'ancien chemin (`natifV … site !== 'leboncoin'`, `src/App.jsx`) : rendu identique
   aujourd'hui, mais deux chemins à tenir.

Geste de Julien : aucun.
