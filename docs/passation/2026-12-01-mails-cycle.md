# 1er décembre 2026 — les e-mails d'abonnement, « Ta semaine », les modèles Supabase (lot `mails-cycle`)

Demande de Julien (1er déc.) : « les mails de relance pour que les personnes paient, envoie les modèles, les fins de
période d'essai etc. » ; puis : les codes de vérification (Discord, Google…), « il ne doit pas y avoir de frictions »,
« Ta semaine » chaque lundi, un e-mail « pendant ton absence » en essai, la facture aux acheteurs Pro, et sur le style :
« les mails sont atroces », « plus simple », « je ne veux plus de bleu ».

## ÉTAT À LA REPRISE

- **1er déc., soir — Julien : « oui vas-y fais tout »** : la v4 sobre est le style (fusionnée dans `claude/mails-cycle`) ; la carte du paiement refusé est écrite « Carte Visa •••• 4242 refusée » (marque + 4 derniers chiffres lus chez Stripe, rien d'autre : `carteDe`, audit C8 + mutation) ; le bénéfice incomplet garde sa couverture.

- Branche `claude/mails-cycle` (worktree `/home/user/wt/mails-cycle`), poussée. PR ouverte, **pas fusionnée** : le STYLE
  attend le choix de Julien (voir « Le style »). La logique (cycle, registre, liens Stripe, « Ta semaine », audits) est prête.
- La dernière proposition de style (**v4 sobre**) est POSÉE sur le gabarit unique dans la branche `claude/mails-cycle-v4`
  (poussée, audits portés et verts : modeles-email, emails-verre, emails-beaux, mails-envoyes 92/0, mails-cycle). Si
  Julien la choisit : `git merge origin/claude/mails-cycle-v4` dans `claude/mails-cycle`, puis CI, puis fusion de la PR #1594.
- Aperçus de TOUS les e-mails en v4 (44 : 32 de VRM + 12 modèles Supabase, 600 / 375 clair / 375 sombre) et le PDF
  « tous les e-mails de VRM » : dossier `mails-modeles/` du scratchpad de la session (hors dépôt).
- Aucun e-mail réel envoyé. Aucune écriture en base (mesures en lecture seule).

## Ce qui existait (inventaire mesuré)

| e-mail | fichier | déclencheur | part vraiment ? |
|---|---|---|---|
| essai j1 bienvenue · j3 « pas relié » · j6 veille | `api/_lib/relances-essai.js` | cron 05:00 UTC | non : la table `abonnements` est VIDE (0 essai, 0 payant) |
| rappel 3 j avant prélèvement | `api/_lib/rappel-prelevement.js` | cron | non : `STRIPE_SECRET_KEY` absente sur Vercel |
| avis 11 mois avant effacement | `api/_lib/clients-partis.js` | cron | non (aucun client parti) — ce n'est PAS un « tu nous manques » |
| suppression demandée / faite | `suppression-differee.js`, `suppression-compte.js` | clic | oui si SMTP |
| bilan du mois | `api/_lib/bilan-mois.js` | cron, le 1er | oui si SMTP (défaut allumé) |
| e-mail d'essai (Réglages) | `api/_lib/mail-essai.js` | clic | oui si SMTP |
| facture / avoir Pro | `src/facturePro/regle.js` + `api/_lib/facture-pro.js` | clic / auto | SMTP du vendeur |
| 6 modèles de compte | `supabase/templates/*.html` (fabriqués par `scripts/modeles-email.cjs`) | Supabase | à recoller dans Supabase |

Variables mesurées (noms seulement) : `RELANCES_SMTP_HOTE/PORT/UTILISATEUR/MOT_DE_PASSE`, `RELANCES_EXPEDITEUR`,
`SUPABASE_SERVICE_KEY`, `CRON_SECRET`, `STRIPE_WEBHOOK_SECRET` (mode TEST) sont posées ; **`STRIPE_SECRET_KEY` manque**.
Base : 9 comptes, 9 adresses confirmées, 1 identité Discord, 3 Google, 0 ligne `abonnements`.

## Ce qui est livré

- **`api/_lib/cycle-mails.js`** — le cycle, chaque e-mail UNE clé dans UN registre (`cycle_mails` du vendeur, réservé par
  comparer-et-échanger avant l'envoi) : essai J-3 résilié · J-1 (sera prélevé / résilié) · « pendant ton absence » (aucune
  session `vrm_sessions_de` depuis 7 jours, chiffres SÛRS seulement) · essai fini J0 (webhook) / J+3 / J+10 · paiement
  échoué J0 (webhook `invoice.payment_failed`, 1er essai raté) / J+3 / J+7 (facture OUVERTE relue chez Stripe) · accès en
  aperçu (impayé ≥ 14 j, ou abonnement supprimé pour impayé) · carte qui expire avant le prochain prélèvement · « c'est
  réglé » ou reçu (`invoice.paid`, UNE clé par facture) · résiliation confirmée (`cancel_at_period_end` false → true) ·
  « tes données sont toujours là » (J+30 d'un abonnement payé terminé). Montants et dates LUS chez Stripe ; « ce que VRM
  a fait » par les règles de l'app (`calculerBilan` sur la période de l'essai) ; pas su ⇒ pas de chiffre.
- **Liens sans friction** : `?mode=stripe-lien&j=<jeton signé, 45 j>` (api/compte.js) ⇒ 302 vers le portail Stripe DE CE
  client, la page de SA facture ouverte (payer en 1-2 touchers, Apple Pay compris), ou la page Abonnement (reprendre : les
  deux cases de la loi — CGV et accès immédiat L221-25 — restent dans VRM). Jamais de saisie de carte dans VRM.
- **Bienvenue immédiate** au début de l'essai (webhook), même clé que le j1 du matin (jamais deux).
- `relances-essai.js` ne fait plus j6 ni j3 à ≤ 3 jours de la fin (repris par le cycle) ; `rappel-prelevement.js` écrit
  son e-mail par le gabarit du cycle, dans la langue du compte, avec les chiffres de l'essai.
- **« Ta semaine »** (`api/_lib/bilan-semaine-mail.js`) : lundi 05:00 UTC (rattrapage mardi), ventes / vendu / bénéfice
  (brut connu + couverture, jamais « au moins » devant un bénéfice — src/beneficeNoms.js) / colis à envoyer / à retirer,
  bouton vers « Ma semaine » ; jamais à un compte sans compte relié ni une semaine vide ; réglage Réglages → Notifications
  (`SemaineMailSetting`), désinscription signée `?mode=bilan-semaine-mail&d=`.
- **Facture acheteur** : bouton « Voir ma facture » quand le lien signé de la pièce existe déjà (`/f/<jeton>`) ; aucune
  règle de calcul ni de numérotation touchée.
- **Supabase** : 6 notifications de sécurité ajoutées (`password_changed`, `email_changed`, `identity_linked`,
  `identity_unlinked`, `mfa_factor_enrolled`, `mfa_factor_unenrolled`), 5 langues, bouton « Ce n'est pas moi » vers
  Réglages → Appareils connectés. Variables `{{ .OldEmail }}`, `{{ .Provider }}`, `{{ .FactorType }}` (à vérifier à l'écran
  de Supabase ; si `.Data` n'y est pas fourni, le rendu tombe sur le français).
- Textes : `api/_lib/mail-textes-cycle.js` (5 langues, mêmes clés). Gabarit : une phrase avant le bouton.

## Le style (en attente du choix de Julien)

Propositions dans le scratchpad `mails-modeles/` : `lot1/` (gris clair, refusé : « atroces »), `directions/a` et `b`
(refusées : « trop nu »), `c3-clair` / `c3-sombre` (refusée : « trop gros »), **`v4-simple`** (la dernière : blanc / fond
de l'app en sombre, aligné à gauche, 480 px, logo 18 px, titre 22/600, bouton 44 px à la largeur du texte). Le gabarit
unique est `api/_lib/mail-verre.js` (+ `mail-gabarit.js`, `scripts/modeles-email.cjs`) : la direction choisie s'y pose
d'un coup pour TOUS les e-mails. Le logo d'avant (`vrm-logo-v5`) est sur ardoise bleutée : une version monochrome est prête.

## Mesure des touchers (e-mail → « c'est réglé »)

| cas | touchers |
|---|---|
| paiement échoué | 1 (bouton → page de la facture Stripe) + 1 (Apple Pay / Google Pay) ; 2-4 avec saisie de carte chez Stripe |
| carte qui expire | 1 (portail) + « mettre à jour » + saisie chez Stripe |
| essai résilié, J-3 / J-1 « continuer » | 1 (portail) + 1 (« Renouveler ») |
| essai fini « reprendre » | 1 (page Abonnement, session ouverte) + 2 cases (loi) + paiement Stripe |
| code de connexion | 1 (bouton) ou copier le code (1 appui long) |
| ne plus recevoir | 1 + 1 (confirmer, page VRM) |

## Preuves

- `scripts/audit-mails-cycle.cjs` (neuf) : C1 une fois par événement · C2 jamais à un abonné à jour · C3 aucun chiffre
  inventé · C4 boutons vers Stripe, lien signé et expirant, jamais la facture d'un autre client · C5 propriétaire, mode
  test, désinscrit · C6 calendriers · C7 câblage (webhook, cron, route, 12 fonctions) ; **11 mutations** du module, toutes
  vues. Sur main, le module n'existe pas.
- Portés à la règle neuve : `audit-relances-essai` (S3, S7), `audit-rappel-prelevement` (R2-R4, E2 ; le décodeur déplie
  un sujet replié), `audit-emails-verre`, `audit-modeles-email` (+ 2 mutations), `audit-emails-beaux` (catalogue + 20
  e-mails du cycle). `audit-mails-envoyes` passe de 91/1 à 92/0.

## Gestes de Julien

1. Vercel : poser `STRIPE_SECRET_KEY` (sans elle, aucun rappel de prélèvement, aucune relance de paiement, aucun lien).
2. Stripe → Webhooks : cocher `invoice.payment_failed` en plus de ceux déjà cochés (`customer.subscription.*`,
   `checkout.session.completed`, `invoice.paid`, `invoice.created`, remboursements).
3. Stripe → Paramètres → E-mails clients : COUPER « paiements réussis », « paiements échoués », « renouvellements à
   venir », « cartes qui expirent », « fin d'essai » (VRM les envoie : sinon doublon) ; GARDER les relances automatiques
   (Smart Retries) et le portail client (avec « renouveler l'abonnement » et « mettre à jour la carte » permis).
4. L'expéditeur `RELANCES_EXPEDITEUR` : SPF + DKIM du domaine chez le fournisseur SMTP (Brevo : 300 / jour).
5. Supabase → Authentication → Emails : recoller les 6 modèles et leurs sujets (`supabase/templates/*.html`,
   `sujets.json`), puis onglet « Security » : allumer et recoller les 6 notifications.
6. Remplir `public/legal/editeur.js` (adresse légale au pied, paiement ouvert).
