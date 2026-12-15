# 15 déc. 2026 — Revue « parfaite » A : Aujourd'hui, Ventes, Colis, Achats

Julien : « je veux vraiment qu'on continue à t'améliorer, que tout soit absolument parfait et irréprochable. Il ne peut pas
y avoir le moindre bug dans l'application. Chaque onglet doit être revu, chaque bouton doit être revu » ; « Tout doit
respecter le design sobre et minimaliste du site. »

Périmètre A : Aujourd'hui / Ma journée (`journee`, `dashboard`, `semaine`), Ventes (`ventes`, `sales`, `trancher`,
`litiges`), Colis (`cat_bord` → Ventes), Achats (`achats`, `masques`), la barre d'onglets et la barre latérale.
Branche `claude/revue-parfaite-a-15dec`. Base INVENTÉE des bancs (`_base-volume`), rien d'écrit nulle part.

## ⚠️ Piège à connaître avant toute revue visuelle par les bancs

`scripts/bancs/design-passe.cjs` passe par `_garde-reseau.cjs`, qui pose **`vrm_banc_dom_ancien` = '1'** sans
`BANC_DESIGN_V2=defaut` : la page rendue est le **DOM d'avant le 17 nov.** (échafaudage des bancs métier), PAS ce que
voit le vendeur. Mes premières captures et deux retouches (double marge de Litiges, « Chiffres » hors de la carte
d'Achats) avaient été faites sur ce DOM-là ; sur le vrai design, ces défauts n'existent pas et la retouche de Litiges
collait même le contenu au bord (0 px). Les deux retouches sont retirées (commit « retirer les deux retouches jugées sur
le DOM d'échafaudage »). **Une revue visuelle pose `BANC_DESIGN_V2=defaut`** (c'est fait en tête de
`revue-parfaite-a.cjs` et de `_revue-a-captures.cjs`).

## Défauts corrigés — avant / après

| # | défaut | avant | après | preuve |
|---|---|---|---|---|
| 1 | Ventes · Leboncoin : une vente Leboncoin LUE (finalisée, sans date de capture `at`) | « Colis Leboncoin : pas encore lus. » (`data-lbc-colis-vide="jamais"`) | « Aucun colis Leboncoin à envoyer. » (`lu`) — lu = date de lecture OU une vente/achat/inconnue lue (`src/ecrans/Leboncoin.jsx`) | `revue-parfaite-a` A2, rouge sur le build d'avant (390 et 1512) |
| 2 | L'île (1512, et 390) : une pilule blanche VIDE apparaissait un instant en haut | 50–51 images où la pilule est visible (> 0,35) et son contenu non | 0 : l'animation `n-ile-nait` ne rejoue plus à chaque phase (`animation: none` sur capsule/ouvert/ferme/parti), le contenu arrive avec la pilule (`src/natif/ile.css`) | `ile-jamais-vide` (V1 rouge sur l'ancien `ile.css`), `ile-dynamique` reste vert (42) |
| 3 | `?tab=inventory` (l'ancien Inventaire, retiré du menu le 11 nov.) | tombait sur Aujourd'hui | ouvre le Stock (`ONGLETS_DEPLACES.inventory = ['garage', null]`, `ONGLETS_LIENS`) ; rien supprimé | `revue-parfaite-a` A1 rouge sur le build d'avant |
| 4 | Achats à l'ordinateur : capsule « Photos · Liste » | la règle des 44 px haussait les choix à 44 dans une capsule de 40 : la pilule noire débordait de 8 px sous le bord | capsule 46 (44 + filet), choix 44 au doigt peints en retrait (`src/natif/ecrans/vue-achats-capsule.css`) | `revue-parfaite-a` A4 rouge sur le build d'avant |
| 5 | Aujourd'hui à l'ordinateur, mise en page « tableau » : trois entrées vers l'impression (relevé par #2097) | le plein « Imprimer N bordereaux », le disque « Imprimer » (le MÊME geste) et la rangée « Imprimer les bordereaux » de « Ce matin » | le disque se retire quand le plein est posé (`geste === true`) ; sans plein, il reste. La rangée de « Ce matin » est GARDÉE : c'est la liste ordonnée décidée par Julien le 27 nov. (banc `ce-matin` G : elle ouvre l'écran des bordereaux, elle n'imprime pas) | ⚠️ pas de banc rouge-avant : cette mise en page n'est rendue à l'ordinateur que si `aucunCompte() === true` (les quatre sites lus, aucun compte) ; la mise en page servie (v4, `n-v4-journee`) n'a qu'UNE entrée, mesuré avec la base de `boutons-parfaits` (`E.baseFiches()`). `style-clarte` (qui jugeait ce disque) est déjà rouge sur `main` (21 rouges, l'ancienne grille absente) |
| 6 | Poids de Ma journée à l'ouverture (budget-vitesse) | `nouveautes` (930 entrées + traductions, 67 Ko gzip) chargé par la coque pour les îles | les îles et la carte ne chargent que les entrées des 8 derniers jours (`src/nouveautesIles.js`, liste refabriquée au build par le greffon `nouveautesRecentes` de `vite.config.js`) ; la liste complète seulement dans « Quoi de neuf » (Paramètres) : 29 Ko au lieu de 66 | `audit-nouveautes-recentes` (R1 : mêmes cartes/îles que la liste complète, 12 builds × 31 jours × 36 profils ; mutation `MUTATION_JOURS=6` ⇒ rouge), `audit-quoi-de-neuf` vert |

## Diagnostic budget-vitesse (Ma journée « 1 543 / 2 040 Ko »)

- Cause de la variation : une COURSE avec le service worker (`public/sw.js`, `skipWaiting` + `clients.claim`). Il prend
  la page pendant la première ouverture ; les morceaux demandés ensuite arrivent marqués `Sec-Fetch-Dest: empty`, que
  `vitesse.cjs` range en « réchauffe » et ne compte pas. Passage léger : 15 fichiers / 1 547 Ko (Comptabilite 281 Ko et
  ~70 dépendances non comptés) ; passage lourd : 88 fichiers / 2 052 Ko.
- Mode honnête (`VITESSE_HONNETE=1`, SW retenu) sur `origin/main` : stable mais au-dessus de tous les plafonds —
  journée 2 341 (plafond 2 060), ventes 2 437 (2 001), annonces 2 376 (1 991), achats 2 412 (1 976), stock 2 312
  (1 976), messages 2 268 (1 976) Ko.
- La queue de coque commune à tous les écrans ≈ 289 Ko : nouveautes 67, AccueilNouveaux 19+3, Feuilles 16,
  AccueilReste 10, LigneConseil 8, CompteRelie 6+2…
- Après le découpage de nouveautes (mode honnête) : journée 2 305 (deux passages, stable), achats 2 376 — −36 Ko
  chacun. Les autres morceaux de la coque (AccueilNouveaux, VisiteEcranHote, DecisionsPorte, LigneFraicheur, îles)
  dessinent quelque chose à l'ouverture : non reportés (le rendu à l'ouverture doit rester identique).
- Décision du coordinateur : aucun plafond relevé, mode de mesure inchangé.

## Défauts vus et laissés (avec la raison)

- Ma journée 390 : tuiles « Vendu · mois » / « Reçu · mois » qui se replient mal, espace entre l'alerte et « Bonsoir »
  — fichiers de la PR #2080 (finition journée) : pas touché pour ne pas se marcher dessus.
- Ventes / Achats 1512 : libellé « Comptes Tous » (FiltrePlateformes) — PR #2103.
- Ventes (téléphone) : la loupe du haut, touchée une 2e fois quand la recherche est déjà ouverte, ne fait rien
  (`chaque-bouton`, « aucun-effet ») — `src/natif/ecrans/Ventes.jsx`, fichier de la PR #2103 ; à décider : refermer ou
  donner le focus au champ.
- Ventes 1512 : trois rangées de filtres (statut, À envoyer / En route, Comptes) — PR #2103.
- Ma journée 1512 : la courbe sous « Vendu cette semaine » montre les 7 derniers jours (M → M) et non la semaine du
  lundi — à trancher avec #2080 (même écran).
- Achats : l'en-tête « En route · 120 » couvre aussi les « arrivée à confirmer » — libellé à revoir, règle métier
  (pas changée sans Julien).
- Balayage `chaque-bouton` (journée, ventes, achats, litiges ; profondeur 1) arrêté après 2 états sur ~14 : ~4 min par
  état ; un seul défaut relevé (la loupe ci-dessus). À relancer en CI ou à part :
  `BANC_DESIGN_V2=defaut ECRANS=… PROFONDEUR=1 node scripts/bancs/chaque-bouton.cjs`.
- États vide / chargement / panne regardés sur le DOM d'échafaudage seulement (relance sur le vrai design non faite).

## Captures

`/home/user/revue-a-captures/apres` (vrai design, `BANC_DESIGN_V2=defaut`) ; `echafaudage-*` = captures du DOM
d'échafaudage (à ne pas juger). Outil : `scripts/bancs/_revue-a-captures.cjs` (ECRANS, ETATS rempli/vide/lent/panne,
LARGEURS, THEMES).

## Contrôles

`npm run build` · audits coherence, traduction, quoi-de-neuf, style-vintex, article-pas-paire, icones, liens-ecrans,
nouveautes-recentes · bancs textes-visibles, ile-dynamique, ile-jamais-vide, revue-parfaite-a.
