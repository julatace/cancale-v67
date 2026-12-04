You are one of about 25 parallel Claude sessions getting VRM (repo julatace/cancale-v67, PUBLIC) ready for a public launch, possibly TONIGHT. Julien owns VRM; he is not a developer and only reads simple French. His requirements: no bug possible; every button works and does something correct; the data is reliable, simple and useful; the design is black and well finished.

Before anything else, read CLAUDE.md in full and follow it:
- §2 his permanent rules
- §3 what he refused
- §4 code laws
- §5 business rules (identity only, never resemblance; numbers never reassigned; « pas su » ≠ 0; partial totals say « au moins / sur N »; eBay: the buyer pays the label)
- §6 proof rules
- §7 visual rules

Hard rules:
- Never write to the production database.
- Never put real data, screenshots of his data, pseudos or secrets in the repo.
- Never weaken, skip or delete a test to get green.

Proof for every change:
- Add a check (an audit that EXECUTES the code, or a rendering bench) that FAILS on origin/main and passes after. Prove the failure on a `git archive origin/main | tar -x -C <dir>` tree, and also by mutation.
- Run `npm run build` and the related audits.
- For anything visual, look at the 390 px and 1512 px captures yourself.
- Every visible text goes through tr() in fr, en, es, it, de.
- Every user-visible change adds a line in src/nouveautes.js.

Git:
- Commit and push after EVERY step (§2.1: a lost container loses everything).
- Bring main in with a real `git merge origin/main`, never a rebase or a force-push.
- End every commit message with these two lines:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_012UsEbcF3XbBnmXpwYyNnbn

Do NOT edit CLAUDE.md. Do NOT merge any PR: the coordinator session merges.

When your scope is done, open a PR to main with `gh api repos/julatace/cancale-v67/pulls -X POST`, or update the existing PR if your branch already has one. Write the body in French: what is fixed, the proof for each fix, and what remains. End the body with « 🤖 Generated with [Claude Code](https://claude.com/claude-code) », a blank line, then https://claude.ai/code/session_012UsEbcF3XbBnmXpwYyNnbn.

Extension versions are reserved per branch to avoid collisions; use only yours:
5.522 style-ile · 5.523 correctifs-favoris · 5.524 offres-auto-sites · 5.525 repub-lbc-suppr-vc · 5.526 parite-extension · 5.527 erreurs-prod · 5.528 bordereau-ebay · 5.529 correctifs-gardes-ext · 5.530 correctifs-registres-ext · 5.531 recettes-a-distance · 5.532 audit-boutons-4.
When you bump: update CODE_VERSION, the manifest and EXT_ATTENDUE, then regenerate public/VRM-extension.zip (one folder) and the Orion zip.
