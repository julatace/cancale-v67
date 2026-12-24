# Train app 7 — les changements d'extension NON versionnés, reportés au train d'extension (24 déc.)

Règle (CLAUDE.md §6, consigne de l'intégration) : une extension dont la version n'est pas montée et le zip pas régénéré
n'entre jamais dans un train d'app ; une version publiée ne change jamais de contenu. Le train app 7 sert donc
l'extension **5.799.0 telle qu'elle était à d4755cac0** (dossier, zips, xpi, `extension-version.json`, `EXT_ATTENDUE`).

Ce qui reste sur les branches, à prendre par le train d'extension :

| branche | fichiers d'extension | quoi |
|---|---|---|
| `claude/offres-par-site-24dec` | manifest (5.800.0), background.js, vrm-badge.js | le panneau vend la version Vinted / eBay, geste `site` |
| `claude/abonnement-montee-24dec` | background.js, vrm-badge.js, vrm-ui.js | mention TVA dans le panneau |
| `claude/oublis-22dec-a-24dec` | background.js, lbc-inject.js, lbc-relay.js, zips (dont `VRM-extension-test.zip`) | canal test (`CANAL_EXT`, `enTestExt`, `&canal=1`) — `audit-canal-test` E1–E7/F sautés et dits tant que background.js ne le porte pas |
| `claude/oublis-22dec-b-24dec` | background.js, manifest, `vrm-erreurs.js` | erreurs de l'extension |
| `claude/charge-24dec` | background.js, `scripts/audit-recul-relecture.cjs` | relectures espacées au calme |

Le côté app/serveur de ces chantiers est dans le train (route `config-extension` avec `&canal=1`, offres par site, TVA…) ;
l'app traite une capacité d'une version plus récente comme « retard » (`extSait`), jamais comme acquise.
