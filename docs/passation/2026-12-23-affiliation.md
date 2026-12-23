# 23 déc. 2026 — L'affiliation : parrains, créateurs, virements du mois

Branche `claude/affiliation-23dec` (depuis `claude/train-app-6-23dec`), pour le train 7.
Décision de Julien (23 déc., « j'accepte tout ») : 20 % de chaque paiement pour tout utilisateur qui amène un client
(déductible de son abonnement OU en argent, au choix) ; les créateurs acceptés ont un lien spécial, l'accès gratuit
(conditionnel) et sont payés en argent.

## Ce qui est livré

| quoi | où |
|---|---|
| Réglages en UN endroit (20 %, 30 j, 50 €, 60 j, paliers 25/30 %, durée `null` = à vie, `createurMinClients = 1`, `accesGratuitMois = 1`, `fraisACharge = 'vrm'`, `AFFILIATION_VIREMENTS_AUTO`) | `api/_lib/affiliation-reglages.js` |
| Lien universel `?p=CODE` et `/c/CODE` (redirection `vercel.json`), premier lien gagnant 60 j, UTM gardées une fois, clics comptés (nombre par code et par jour, rien d'autre) | `src/affiliation/lienUniversel.js`, `src/main.jsx`, `api/_lib/affiliation.js` |
| Codes choisis (4–20, réservés, marques/sites/réseaux, injures, sosies O/0 I/1…, ancien code gardé en alias), sous-codes par canal `COCO-TIKTOK` | `api/_lib/affiliation.js` `verdictCode`, `choisirCode` |
| Route `mode=affiliation` (aucune 13ᵉ fonction) : public, session, propriétaire ou délégué (liste blanche + journal) | `api/_lib/affiliation-route.js`, `api/compte.js` |
| Commission créateur : taux par lien (1–50 %), paliers, 30 j, remboursement/litige annule, remboursement après versement déduit du solde suivant | `api/_lib/partenaires.js`, `partenaires-suivi.js` |
| Accès créateur = offre complète 24,99 € (`PLAN_ILLIMITE`) dès son ouverture, 19,99 € d'ici là ; durable dès 1 client payant (distinct, non remboursé) dans le mois ; prévenu J-7 et J0 dans SA langue ; compte à rebours « 0/1 client, 12 jours restants » | `api/_lib/offres-serveur.js`, `partenaires-suivi.js` `etatAcces`, `partenaires-connect.js`, `api/_lib/affiliation-mails.js`, `src/partenaires/Suivi.jsx` |
| Remise du filleul : UNE, la plus favorable (−10 % 1er mois `vrm_bienvenue_mois`, ou `vrm_premiers_vie` −30 % à vie pour les 20 premiers, ou `vrm_lancement_vie`) ; coupon de lancement retiré si le rang ne le donne pas | `api/_lib/offres-serveur.js` `remisePremierPaiement`, `remiseLancement` |
| Virements du mois (Julien vire lui-même) : liste ≥ 50 €, nom, IBAN masqué, montant, référence `VRM C-<code>-<AAAAMM>` ; « Copier l'IBAN » (propriétaire seul, au journal, `no-store`) ; « Payé » ⇒ relevé par e-mail dans la langue du bénéficiaire ; CSV | `api/_lib/affiliation.js` `virementsDuMois`, `affiliation-route.js`, `src/affiliation/TableauAffiliation.jsx` |
| IBAN saisi par le bénéficiaire, chiffré AES-256-GCM côté serveur, 4 derniers signes seulement à l'écran, le délégué ne le voit jamais | `api/_lib/affiliation-iban.js`, table `affiliation_iban` (072) |
| Tableau de bord : totaux avec « Pourquoi ? », par mois, recherche (nom, pseudo, e-mail, code), filtre, tri, fiche (codes, clics, mois, taux, pause), créer un lien créateur, candidatures (accepter/refuser ⇒ e-mail dans la langue du candidat), classement (Julien seul), relevé CSV, « Choisir mon code » ouvert ou non aux utilisateurs, délégués + journal, glossaire, états vides | Administration → Affiliation ; le délégué : Parrainage → Gestion du parrainage |
| Utilisateur : « Déduire de mon abonnement » (défaut) ou « Recevoir en argent » (existant, `parrainage_choix`, vaut pour les gains acquis après) ; IBAN quand il a choisi l'argent ; « Choisir mon code » + liens par canal si Julien l'a ouvert | `src/parrainage/EcranParrainage.jsx`, `src/affiliation/OutilsLien.jsx` |
| Créateur (page privée `/pa/<jeton>`) : choisir son code, liens par canal, IBAN | `src/VuePartenaire.jsx` |
| Page publique `/createurs` en 5 langues : promesse, simulateur sur les vrais prix (9,99 / 19,99 / 24,99), règles, formulaire (piège + temps mini, aucune donnée gardée dans la page) | `public/createurs.html`, `public/createurs.js` |
| Conditions partenaires 2026-12-23 (`CONDITIONS_VERSION`), CGV 2026-12-23.6 (parrainage : 30 j, HT après remise, premier lien 60 j, une seule remise, virement mensuel sur IBAN) | `public/legal/partenaires.html`, `public/legal/cgv.html`, `api/compte.js` |

## La migration 072 — ÉCRITE, PAS APPLIQUÉE

`supabase/migrations/072-affiliation.sql` : `affiliation_attributions`, `affiliation_codes`, `affiliation_clics` (+ fonction
`affiliation_clic`, serveur seul), `affiliation_delegues`, `affiliation_journal`, `affiliation_candidatures` (une par
adresse et par jour), `affiliation_iban` (enveloppe chiffrée seulement, `pays`, `fin4`) ; `partenaires.pourcentage` (1–50).
RLS activée ET forcée partout, aucun droit pour `anon`/`authenticated`, le serveur lit/ajoute/met à jour, ne supprime
jamais ; aucun DROP, DELETE, TRUNCATE ; rejouable. Prouvé par `node scripts/audit-affiliation-sql.cjs` (Postgres
jetable, 40 contrôles, `--prouve` 8/8). Sans la 072 : tout se tait proprement (`sans-072`, « Bientôt disponible »).

## Pourquoi l'IBAN est GARDÉ chiffré (et pas redemandé chaque mois)

Un IBAN redemandé à chaque versement voyagerait par e-mail ou message, en clair, douze fois par an : c'est pire qu'un
IBAN chiffré au repos (AES-256-GCM, clé hors base, hors dépôt), lisible seulement par Julien, au moment du virement, au
journal. Sans la clé, l'enregistrement est fermé (409) et l'écran le dit.

**Geste de Julien** : poser sur Vercel `AFFILIATION_IBAN_CLE` = 32 octets aléatoires (64 caractères hexadécimaux, par
ex. `openssl rand -hex 32`). Ne JAMAIS la changer ensuite (les IBAN déjà rangés deviendraient illisibles ; il faudrait
les redemander). La garder aussi dans son gestionnaire de mots de passe.

## Stripe Connect — codé, ÉTEINT (`AFFILIATION_VIREMENTS_AUTO` absent = virement par Julien)

Frais vérifiés sur https://stripe.com/fr/connect/pricing le 23 déc. 2026, formule « vous gérez les tarifs », comptes
Express : **2 € par compte actif et par mois** (un compte qui a reçu un versement ce mois-là), **+ 0,25 % + 0,10 € par
versement**, versements internationaux à partir de 0,25 % du volume. À la charge de VRM (`fraisACharge = 'vrm'`).
Exemple : un créateur à 60 € ⇒ 2 + 0,15 + 0,10 = 2,25 € ce mois-là. Le seuil de 50 € reste.

Pas à pas pour l'allumer plus tard : 1) Stripe → Connect → activer, comptes Express, pays FR ; 2) vérifier que la
plateforme est en « vous gérez les tarifs » ; 3) poser `AFFILIATION_VIREMENTS_AUTO=1` sur Vercel ; 4) le créateur ouvre
son compte de versement depuis sa page (bouton existant) ; 5) un versement par créateur et par mois part au passage du
matin (`api/ship-reminders.js`), clé d'idempotence par mois. Éteindre = retirer la variable.

## Bancs

| banc | résultat |
|---|---|
| `scripts/bancs/affiliation-serveur.cjs` (webhook signé EXÉCUTÉ, Stripe simulé) | 71/0, `--prouve` 21/21 |
| `scripts/audit-affiliation-sql.cjs` (072 sur Postgres jetable) | 40/0, `--prouve` 8/8 |
| `scripts/audit-affiliation.cjs` (réglages en un endroit, 24,99 €, e-mails 5 langues, page /createurs) | 59/0, `--prouve` 7/7 |
| bancs existants mis à 30 jours / premier lien / versement mensuel : partenaires-createurs-serveur 72/0, partenaires-serveur 119/0, audit-partenaires 72/0, audit-partenaires-createurs 93/0, audit-partenaires-consentement 42/0, audit-offres-serveur 87/0 | verts |
| parrainage-20-serveur | seulement les rouges d'avant (estimations Filleul 2/3/4, Potentiel, Q8 coupon) |

## Ce qui reste (pas fait ici)

- Appliquer la 072 (le coordinateur), poser `AFFILIATION_IBAN_CLE`.
- Kit créateur avec QR sur la page privée (le QR existe dans Parrainage, `QrLien`), relevé PDF (le CSV et l'e-mail existent).
- Champ « J'ai un code » à l'étape du paiement : le code se tape aujourd'hui à l'inscription et dans le bandeau.
- Visite guidée du tableau de bord (glossaire et « Pourquoi ? » sont là).
