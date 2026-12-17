# 17 déc. 2026 — les bancs et la CI jugent le VRAI design (lot ci-vrai-design)

Chantier en cours (branche `claude/ci-vrai-design-17dec`). Récit, inventaire, réparations, défauts du produit.

## Le problème
`scripts/bancs/_garde-reseau.cjs` posait `vrm_banc_dom_ancien=1` sauf `BANC_DESIGN_V2=defaut` : l'app rendait le DOM
d'avant le 17 nov. (`designV2App=false`), qu'aucun vendeur ne voit, et aucun workflow ne passe `BANC_DESIGN_V2`.
Toute la CI des bancs mesurait une fiction.

## Inventaire (en cours)
