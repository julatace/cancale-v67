# 24 déc. 2026 — Monter, descendre, rester (propositions 60, 61, 62, 65, 81, 84)

Branche `claude/abonnement-montee-24dec` (depuis `claude/train-app-7-23dec`). Validé par Julien le 24 déc. (« fais tout »).

| n° | ce qui est fait | où |
|---|---|---|
| 60 | « Résilier » propose l'offre du DESSOUS (rang du serveur, offre ouverte, prix lu chez Stripe + mention TVA) à côté de la pause ; choisie ⇒ la descente existante `changer-plan` (fin de période), CGV dites dans la confirmation | `src/ecrans/Reglages.jsx` (`proposerPause`, `changerOffre(plan, { depuisResiliation })`), `api/_lib/montee-regle.js` `offreDessous` |
| 61 | « Ce que Tout VRM ouvrirait chez toi » : FAITS lus seulement — comptes au-delà du plafond (comptes lus, plafond du serveur), articles en ligne sans N° (publiés par Annonces par identité, `vinted_nums_physiques.enLigne`) ; rien lu ⇒ rien dit | `src/abonnement/montee.js`, `MonteeOffre.jsx`, `src/ecrans/Comptabilite.jsx` |
| 62 | essai de 3 jours de l'offre du dessus, abonné qui PAIE (`active`), une fois par compte : clé `dessus:<owner>` dans `essais_gratuits` (022, clé primaire ⇒ la base décide), `planServeur` l'applique, vers le haut seulement, retour seul ; l'IA en ligne reste celle de l'offre payée ; aucun appel Stripe | `api/_lib/montee-offre.js` (`mode=essai-dessus`), `api/_lib/offres-serveur.js`, `api/_lib/pilotage.js` (exclu des statistiques d'essais) |
| 65 | « TTC » / « TVA non applicable, art. 293 B du CGI » lue dans `public/legal/editeur.js` (aujourd'hui : franchise) ; pas su ⇒ TTC ; à côté de chaque prix d'offre : cartes, comparatif, récapitulatif de paiement, propositions, Tarifs, accueil, aide publique (`aide.js`), extension (panneau des offres) | `api/_lib/mention-tva.js`, `src/abonnement/MentionTva.jsx`, `mode=abonnement` → `mentionTva` |
| 81 | l'annuel après DEUX factures payées (> 0 €), une fois (retenu sur l'appareil dès qu'il l'a vu), prix et mois offerts lus chez Stripe — en app, pas d'e-mail de plus | `MonteeOffre.jsx` `AnnuelPropose` |
| 84 | prolonger un essai sans carte une fois de 3 jours : extension qui n'a RIEN lu (aucune `harvest_*`), dernières 24 h ; **migration 080 écrite, PAS appliquée** (sans elle la base coupe à 3 jours : le serveur ne la propose jamais, `pas-ouvert`) | `supabase/migrations/080-essai-prolonge.sql`, `mode=prolonger-essai` |

Preuves : `node scripts/audit-abonnement-montee.cjs` (55 verts ; rouge sur l'arbre d'avant, chaque section) et `--prouve` (19 mutations).
Banc écrit, PAS lancé (règle machine du 24 déc.) : `npm run build && node scripts/bancs/abonnement-montee.cjs` (port 4583, captures dans `$BANC_CAPTURES`).

Gestes de Julien : appliquer la 080 (après la 076 si celle-ci est appliquée un jour : sinon réappliquer la 080).
Extension : code changé (mention TVA) sans numéro de version — au prochain train d'extension (version, zip).
