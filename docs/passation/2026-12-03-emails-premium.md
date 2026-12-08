# 3 décembre 2026 — e-mails « premium » (lot `emails-premium`)

Demande de Julien (3 déc.) : « Les emails c'est pas mal, tu peux faire encore mieux. Ça peut être 10 fois mieux. »
Deux choses distinctes, toutes deux traitées :

- **(a) les e-mails que VRM ENVOIE** (gabarit unique `api/_lib/mail-verre.js` + `mail-gabarit.js`, modèles Supabase
  fabriqués par `scripts/modeles-email.cjs`) ;
- **(b) l'écran « E-mails » de l'app** (boîte des e-mails reçus et classés : `src/BoiteEmails.jsx`, `src/emails-mail.css`).

Aucune règle de classement ni d'attribution n'est touchée (adresse de réception, quarantaine, 503, rubriques) : seulement
le rendu et des textes. Aucun e-mail réel envoyé, aucune lecture ni écriture en base.

## Inventaire (ce qui part, mesuré dans le code)

| e-mail | fonction | gabarit |
|---|---|---|
| essai j1 / j3 / j6 | `api/_lib/relances-essai.js` `texteRelance` | `gabaritMail` |
| cycle d'abonnement (essai J-3/J-1, résilié, fini J0/J+3/J+10, impayé J0/J+3/J+7, aperçu, carte qui expire, réglé, reçu, résiliation, données J+30, pendant ton absence) | `api/_lib/cycle-mails.js` `mailCycle` | `gabaritMail` |
| rappel de prélèvement | `api/_lib/rappel-prelevement.js` | `mailCycle` |
| inscrits sans abonnement J+1…J+30 (éteint) | `api/_lib/inscrits-mails.js` | `mailCycle` |
| « Ta semaine » | `api/_lib/bilan-semaine-mail.js` `texteSemaine` | `gabaritMail` |
| bilan du mois | `api/_lib/bilan-mois.js` `texteBilanMois` | `gabaritMail` |
| preuve d'adresse | `api/_lib/preuve-adresse.js` `emailConfirmation` | `gabaritMail` |
| e-mail d'essai (Réglages) | `api/_lib/mail-essai.js` | `gabaritMail` |
| essai de la boîte des factures, facture / avoir Pro | `api/_lib/facture-pro.js`, `src/facturePro/regle.js` | `gabaritMail` (marque du vendeur, rien de VRM) |
| suppression demandée / faite, avis 11 mois | `suppression-differee.js`, `suppression-compte.js`, `clients-partis.js` | `gabaritMail` |
| 6 modèles de compte + 6 notifications de sécurité | `supabase/templates/*.html` (fabriqués) | `enveloppeVerre` |

Le catalogue rendu (38 e-mails de VRM × 5 langues + 12 modèles Supabase) : `scripts/emails-catalogue.cjs`.

## (a) Ce qui change dans les e-mails envoyés

La direction C « App » (choisie le 1er déc.) est GARDÉE ; elle est finie comme un objet :

- **La carte posée sur une toile.** L'e-mail est une carte de 600 px aux coins de 24 (haut graphite `#22262B`, bas blanc)
  posée sur une toile gris pierre `#ECEEEB` ; la nuit, toile `#141719`, carte graphite. Au téléphone (≤ 520 px) : bord à
  bord, sans coins ni marge (`.vv-cadre`, `.vv-rond`). Outlook Windows : coins carrés, le reste identique.
- **Le pied SOUS la carte**, sur la toile, petit et gris (comme un reçu) : pourquoi ce message · ne plus recevoir · gérer.
- **Un e-mail de code** (connexion, confirmation) reste graphite jusqu'en bas : plus de bande blanche vide sous le code.
- **Le chiffre en affiche** : dans un e-mail de chiffres (« Ta semaine », bilan, essai), la première rangée dont la valeur
  est un montant lu passe en tête de l'écran, en 52 px (40 au téléphone), et quitte les rangées (jamais deux fois le
  même nombre). Rien n'est calculé : la valeur est celle donnée, « — » n'est jamais mis en avant (`ecranAvecHeros`).
- Les puces de liste deviennent de petits points dessinés (plus de « • » de police).

Contrastes (F8) : pied `#555` / toile `#ECEEEB` 6,4:1 ; nuit `#98A19C` / `#141719` 7,0:1.

## (b) Ce qui change dans l'écran E-mails

- **La sorte de l'e-mail en badge** au coin de la marque (icône Lucide neutre, cerné de la rangée) : vente `tag`, achat
  `bag`, colis `box`, retrait `pin`, offre `euro`. La sorte est la rubrique du classement (`rubriqueEmail`), rien n'est
  redéduit ; « autres » n'a pas de badge.
- **Le n° de suivi ou de commande en évidence** sous la ligne : icône, mot (« Suivi », « Commande »), le n° LU dans le
  résumé (`s`, sinon `tx`) en chasse fixe sur une plaque neutre ; un code de retrait garde sa place à droite (il prime).
  En mode stream, caché comme un code.
- **Les sortes filtrables d'un toucher** sous la recherche : Ventes · Achats · Retraits · Offres (capsules 34 px dessinées,
  cible 44, enfoncée = encre pleine, jamais vert), avec leur nombre quand il est complet. Les mêmes filtres que la feuille
  « ⋯ » (gardée). Une sorte choisie dans les capsules n'ajoute plus le bandeau « filtre ».
- Pas de rubrique « Retours » : le classement n'en a pas (un e-mail de retour est rangé avec son colis ou ailleurs) ; en
  créer une serait une nouvelle règle de classement — pas fait.

## Preuves

- `scripts/audit-emails-verre.cjs` : F10 (carte arrondie sur la toile, pied sous la carte) et F11 (chiffre en affiche
  présent dans les e-mails de chiffres, jamais redit) + 4 mutations ; sur le code d'avant : rouge (pas de toile).
- `scripts/bancs/emails-propre.cjs` M5 : badge de sorte sur chaque e-mail typé (neutre), n° de suivi et de commande en
  entier, quatre capsules ≥ 44, « Ventes » touché ⇒ seulement les ventes. Sur le dist d'avant : rouge.
- Audits e-mails verts : emails-beaux (38 × 5 langues), emails-verre `--prouve`, mails-envoyes 92/0, modeles-email,
  mails-cycle, inscrits-mails, relances-essai, rappel-prelevement ; traduction, quoi-de-neuf, icônes ; `npm run build`.
- Aucune fonction `api/*.js` (route) n'est modifiée ; les modules `api/_lib/mail-*.js` sont EXÉCUTÉS par les audits
  ci-dessus (catalogue rendu par les vraies fonctions).

## Geste de Julien

Supabase → Authentication → Emails : **recoller les 6 modèles** (`supabase/templates/confirmation.html`, `invite.html`,
`magic_link.html`, `email_change.html`, `recovery.html`, `reauthentication.html`) puis, onglet « Security », les 6
notifications (`password_changed`, `email_changed`, `identity_linked`, `identity_unlinked`, `mfa_factor_enrolled`,
`mfa_factor_unenrolled`). Les sujets ne changent pas. Les e-mails envoyés par VRM lui-même partent avec la nouvelle forme
dès la fusion (rien à recoller).

## 7 déc. — reprise sur main (tri des vieilles PR)

`main` a reçu le 6 déc. ses propres pastilles de nature (`NATURES_MAIL`, `data-mail-filtre-nature` : tout, à traiter,
non lus, ventes, colis, retraits, offres, achats) et un seul choix de compte. La rangée « types » de ce lot
(`TYPES_VISIBLES`, `data-v2-mail-type`) faisait doublon : retirée, avec ses textes (`emails.types`, `emails.type.*`) et ses
styles. Restent de ce lot : les e-mails envoyés (gabarit `api/_lib/mail-verre.js`, 12 modèles Supabase), le badge de sorte
au coin de la marque et le n° de suivi / de commande en évidence. Le banc `emails-propre` M5 juge les pastilles de main.
