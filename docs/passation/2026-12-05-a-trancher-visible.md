# 5 déc. 2026 — « Supprimée de Vinted » dite nulle part (lot a-trancher-visible)

Données des bancs INVENTÉES ; aucune écriture en base.

## Les deux défauts

1. **La carte « à trancher » d'un article supprimé de Vinted n'apparaissait nulle part.** Mesuré (trace temporaire) :
   la source `supprimes-vinted` était bien calculée et publiée (n = 1, N°60), mais `sansSourcesDitesTrancher` la
   retirait comme « déjà dite par une carte » : `jobs` contient encore les cartes de cycle (`id: 'supprime-vinted'`,
   `j.cycle`), que `JOB_SOURCE` relie à `supprimes-vinted`, alors qu'elles ne sont PLUS affichées depuis le lot DJ4
   (`cyclesJ = []`, « ces articles vivent dans À trancher »). `?tab=trancher` ouvrait « Tout va bien ? » vide.
   **Correctif** (src/ecrans/Comptabilite.jsx) : une source n'est « dite » que par une carte AFFICHÉE —
   `sourcesDitesParTrancher(jobs.filter((j) => !j.cycle))`.
2. **Un « Annuler » touché dans les 400 premières ms bloquait la pilule pour toujours.** La garde du 28 nov. (le 2ᵉ toucher
   d'un double toucher ne défait rien) ignorait le toucher mais laissait le FOCUS sur « Annuler » ⇒ pilule en pause
   (raison « focus »), jamais partie — le bug du 11 nov. revenu. **Correctif** (src/PiluleAnnuler.jsx) : le toucher
   ignoré rend le focus (`blur`).

## Preuves

- Banc `stock-juste` (le geste « Tout va bien ? » d'origine RENDU : mon portage du 4 déc. vers la feuille des alertes était
  faux, retiré) : **J/A et T rouges sur la construction de main** (carte introuvable), **verts après** ; S vert.
- A : « Annuler » touché (focus + clic) dès la naissance de la pilule — ignoré (la décision reste), et la pilule part seule ;
  **mutation « sans blur » ⇒ 2 rouges** (« la pilule part toute seule »).
- P : le vrai « Annuler » attend 450 ms (un toucher humain, après la garde du 28 nov.) ; vert 6 fois sur 7 (un passage rouge
  rare à 1512 : la pilule après « Annuler » — relevé, pas reproduit avec sonde).
- `audit-a-trancher` : contrôle ajouté (les cartes de cycle ne retirent rien de « À trancher »).
- Captures regardées : `docs/lancement/a-trancher/` (390 clair, 1512 sombre, lien `?tab=trancher`, pilule).

## Reste

- `stock-juste` M (Annonces → Outils, `aria-label="Outils des annonces"` introuvable) : sélecteur périmé, hors de ce lot.
- `retours-stock`, `pas-ranger-achat`, `stock-2d`.
