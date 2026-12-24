# 24 déc. 2026 — L'essai de 3 jours sur TOUTES les offres payantes

**Décision de Julien (24 déc., question posée par la session de coordination) : « Toutes les offres ».**
Elle tranche la contradiction notée dans `2026-12-23-demandes-julien.md` (§ « Contradiction sur l'essai ») :
le 22 déc. « toutes les offres », le 23 déc. (lot essentiel-leger) 9,99 € et 19,99 € seulement.

## Ce qui change (branche `claude/essai-toutes-offres-24dec`)
- `api/_lib/plan-regle.js` : `PLANS_ESSAI = [extension, pro, illimite]` — la règle UNIQUE, lue par l'app (src/ l'importe
  directement) et par le serveur (`essaiEnCours`, route `essai-sans-carte`). Pas de copie refabriquée : c'est le même fichier.
- `api/_lib/offres-serveur.js` (`routeEssaiSansCarte`) : le message du refus dit « 9,99 €, 19,99 € et 24,99 € ».
  **Inchangé** : 24,99 € reste refusé en 409 `bientot` tant qu'eBay est « Bientôt » (`illimiteOuvertAuxClients`) ;
  UN essai par compte, toutes offres confondues (compte VRM, e-mail vérifié, comptes Vinted).
- Stripe : **rien à changer**. L'essai est SANS CARTE, côté serveur, depuis le 20 déc. ; la session de paiement n'ouvre
  aucun essai chez Stripe (`avecEssai = false` dans `api/compte.js`, `trial_period_days` jamais envoyé). Aucune clé,
  aucun mode, aucun prix touché.
- L'écran des offres (Paramètres → Abonnement) proposait DÉJÀ l'essai sur les trois offres (`essayer` dans
  `src/ecrans/Reglages.jsx`) : le serveur le refusait à 24,99 € (400). C'était l'incohérence visible.
- Textes (5 langues) qui ne parlaient que de « Tout VRM » : `o3.sousEssai`, `o3.frise.t1`, `accueil.faq.prix.r2`,
  `tarifs.essai.debut.texte` ⇒ « 3 jours gratuits sur chaque offre ». `index.html` (JSON-LD) et `public/llms.txt`
  refaits par `node scripts/seo-pages-publiques.mjs`. `public/aide/abonnement.html` disait déjà « sur chaque offre payante ».
- Quoi de neuf : `essai-toutes-offres`.

## CGV — PAS modifiées (à décider)
`public/legal/cgv.html` (version `2026-12-23.9`) se contredit déjà :
- l'encadré (ligne 21) : « Chaque offre payante a un essai gratuit de 3 jours » — conforme à la décision ;
- l'article « Essai gratuit » (ligne 39) : « Les offres à 9,99 € et à 19,99 € peuvent être essayées … (l'offre à 24,99 €
  n'a pas d'essai) » — contraire.
Texte proposé pour la ligne 39 : « Chaque offre payante (9,99 €, 19,99 € et 24,99 €) peut être essayée gratuitement
pendant 3 jours, sans engagement… ». Changer les CGV demande une nouvelle `CGV_VERSION` (api/compte.js), la date
« Dernière mise à jour » et l'audit `audit-essai-trois-jours` C2 (il n'accepte que 15–23 décembre) : laissé à la
session qui tient les CGV, pour ne pas croiser une autre montée de version.

## Preuves
- Ancien code (plan-regle.js et offres-serveur.js de `claude/train-app-7-23dec`) + nouveaux audits : rouges —
  `audit-plans-solo-pro` (essai 24,99 €), `audit-offres-serveur` (essai 24,99 € refusé 400 ; second essai 400 au lieu de 409),
  `audit-offres-finales` S8.
- Mutations ajoutées : « essai retiré de 24,99 € » (= l'ancienne ligne) dans les trois audits ; « essai retiré de 9,99 € »
  ré-ancrée. Rouges.
- Banc `parcours-offres` S6 : attend `['extension','pro','illimite']`.
