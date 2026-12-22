# Fiches fiscales par pays (recherche du 22 déc. 2026)

Elles servent de base au module « compta du vendeur par pays » et aux factures de VRM à l'étranger. **Aucune règle ne se code sans source.**

| fiche | état des sources |
|---|---|
| `uk.md` | lues sur gov.uk le 22/12/2026, sauf ce qui est marqué NON VÉRIFIÉ |
| `us.md` | lues sur irs.gov le 22/12/2026 ; États et plateformes restent des « extraits » |
| `it.md`, `es.md` | en partie lues (agenziaentrate, agenciatributaria, boe) ; INPS, normattiva, seg-social restent des « extraits » |
| `de.md` | des extraits seulement : les sites officiels allemands bloquent les robots. À relire à la main avant de coder un seuil |
| `be.md`, `nl.md` | des extraits seulement |
| `factures-vrm.md` | ce que VRM (micro en franchise 293 B) doit faire pour chaque type de client ; le tableau Stripe y est PROPOSÉ, pas appliqué |

Décisions de Julien du 22 déc. : particuliers britanniques bloqués jusqu'au passage en société ; mention « Autoliquidation » seulement quand VRM aura son propre n° de TVA intracommunautaire.
