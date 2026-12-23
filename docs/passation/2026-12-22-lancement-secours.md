# 22 déc. — Lancement : mode secours, 20 questions du support, guides du jour J

Branche `claude/lancement-secours-22dec` (pas de PR, pas fusionnée). Demandé dans la conversation B (relevé
`2026-12-22-conversation-B-video.md` §6 : « Mode secours », « Sauvegardes », « Jour du lancement », « Support »).

## 1. Mode secours (`src/secours/`)
- **Règle pure** `src/secours/regle.js` (`etatSecours`) : lit les lignes `ext_appareil_*` déjà lues par `SourceAgir`
  (projection `requeteConnexions`, qui projette maintenant aussi `vc` = la vigie de `claude/detecteur-vinted-22dec`).
  États, par priorité : `verification` (arrêt `captcha`) → `session` → `page` (arrêts `champ-introuvable`,
  `supprimer-confirmation-ambigu` = `sorte: geste` ; écart de la vigie pas revenu = `sorte: lecture`) → `frein`
  (arrêt `pause`, 403/429). Vinted seulement. Un arrêt compte 30 min, un écart de vigie 6 h : ensuite plus rien
  (« ça reprend seul »). « Pas su » ⇒ null.
- **Dessin** `src/secours/BandeauSecours.jsx` : la pastille flottante v4 (`PastilleEtat`), une phrase ≤ 5 mots, le
  « Pourquoi ? » au toucher (« Mode secours : lecture seule… » + la raison), UN geste « Ouvrir Vinted » pour
  vérification/session (un lien vers vinted.fr). Monté dans la coque, sous `BandeauAbonnement`. Deux pastilles à la
  fois : la seconde monte d'une rangée (`src/natif/v4.css`).
- **Porte** `src/agir/peutAgir.js` : `page` + `sorte: geste` ⇒ `non('page-vinted')` pour **tous** les gestes Vinted,
  sur tous les comptes (lecture claire). Les autres codes étaient déjà jugés par navigateur (5.448). Un écart de LECTURE
  (vigie) prévient sans rien couper.
- **Jamais de contournement** : rien n'est relancé, l'arrêt au captcha reste celui de l'extension ; `vinted-sync-extension/`
  n'est pas touché.
- Textes : `src/i18n/langues/*/secours.js` (5 langues), `agir.raison.page-vinted` ; Quoi de neuf `mode-secours`.
- Preuves : `scripts/audit-mode-secours.cjs` (42 vérifs, vraie porte ; `--prouve` 7/7 rouges ; rouge sur `main` :
  la règle n'existe pas). Banc `scripts/bancs/mode-secours.cjs` (390 tactile / 1512, clair / sombre ; 6 scénarios :
  sain, captcha, page, vigie, frein, vieux ; jugé sur `data-secours`, `data-agir` et la base — aucune `cmd_dist_*` pendant
  le secours ; `--prouve` 3 mutations du build).

## 2. Les 20 questions du support
- `src/aideFiches.js` : `questionsSupport` = les 10 plus posées (`faq`, inchangées) + 10 (`support: 11…20`) : sept fiches
  existantes + `faq-risque`, `faq-secours`, `faq-iphone`.
- Dans l'app : chaque « ? » garde ses 10 questions, puis UNE rangée « Voir les 20 questions » (repliée) et le lien
  « Les 20 questions, page à partager ».
- En public : `https://vrm.center/aide/questions` (article `questions` de `scripts/aide-contenu.cjs`, généré par
  `node scripts/aide-generer.cjs`). Le prix renvoie à `/tarifs` (jamais écrit en dur : les offres finales ne sont pas
  encore sur `main`).
- Preuve : `scripts/audit-questions-support.cjs` (même liste, même ordre, app = page publique ; `--prouve` 4/4).
- ⚠️ La fiche `faq-prix` dit encore « une plateforme 15 € » sur `main` : c'est la PR des offres finales qui la corrige.

## 3. Guides pour Julien (`docs/lancement/`)
- `sauvegardes.md` : vérifier les sauvegardes (Supabase, GitHub, Storage), essai de restauration dans un projet À PART
  (`vrm-copie-essai`), pg_cron coupé dans la copie, comparaison par trois comptes en lecture, suppression de la copie.
  La version technique reste `docs/sauvegarde-restauration.md`. Aucune session n'a touché à la base.
- `checklist.md` : le jour du lancement dans l'ordre (légal, Supabase, migrations 062/063/064 expliquées simplement,
  Stripe 4 prix 10/100/20/200 €, paiement test de 1 € par un lien Stripe hors VRM puis vrai abonnement remboursé,
  variables, ouverture, vérifications de prod).
- `journee-test.md` : le parcours d'un inconnu, case par case, quoi noter.

## Reste ouvert
- Banc du mode secours : 156 verts sur le build (390/1512, clair/sombre, 6 scénarios), `--prouve` 3/3 rouges ; captures regardées. À l'ordinateur, le « Pourquoi ? » déplié couvre un moment la ligne d'envoi (comportement de `PastilleEtat`, refermé au toucher).
- La vigie (`vc`) n'est lue que si la branche `claude/detecteur-vinted-22dec` est fusionnée (sinon `vc` est vide : seuls
  les arrêts de l'extension comptent).
