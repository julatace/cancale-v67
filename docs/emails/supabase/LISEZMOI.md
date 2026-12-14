# Coller les e-mails de compte dans Supabase (11 déc. 2026, forme v4 « carrée », en blanc)

Ces 12 fichiers sont les e-mails que **Supabase** envoie à tes utilisateurs (inscription, code de connexion, mot de
passe oublié…). Ils ont la même forme que les e-mails que VRM envoie lui-même (11 déc., « carrés, propres et classe », EN BLANC
SEULEMENT) : une carte blanche carrée sur une page gris très clair, en haut l'icône de VRM et le mot « VRM », un petit
sur-titre en capitales, le titre, une phrase, le code (en grand, centré entre deux filets, copiable d'un bloc) et/ou UN
bouton noir rectangulaire, puis le pied (pourquoi tu le reçois, « Ouvrir VRM ») et la signature. La seule image est
l'icône de VRM (hébergée sur vrm.center) ; bloquée, elle laisse un carré noir « VRM ».

Ne les modifie pas à la main : ils sont fabriqués par `scripts/modeles-email.cjs` (les mêmes octets que
`supabase/templates/`). Je ne peux pas les poser dans Supabase moi-même : c'est ton geste, sans terminal.

## Où cliquer

1. Ouvre https://supabase.com/dashboard, entre dans le projet de VRM.
2. Menu de gauche : **Authentication** → **Emails**.
3. Onglet **Templates** : les 6 e-mails de compte. Onglet **Security** (ou « Notifications ») : les 6 alertes de sécurité.
4. Pour chaque ligne du tableau ci-dessous :
   - clique sur le nom de l'e-mail (colonne « Onglet ») ;
   - **Subject** : laisse le sujet déjà collé (il n'a pas changé). S'il est vide, colle le sujet français de la colonne
     « Sujet » ;
   - **Message body** : passe sur « Source » (ou « <> »), sélectionne tout le contenu (Cmd + A), supprime-le, puis colle
     TOUT le fichier indiqué (ouvre-le sur GitHub, bouton « Raw », Cmd + A, Cmd + C) ;
   - **Save changes**.
5. Les alertes de sécurité (« Security ») ne partent que si l'interrupteur de chacune est allumé dans Supabase.

| # | Onglet dans Supabase | Sujet (français) | Fichier à coller |
|---|---|---|---|
| 1 | Confirm signup | Confirme ton adresse e-mail VRM | `docs/emails/supabase/confirmation.html` |
| 2 | Invite user | On t’invite sur VRM | `docs/emails/supabase/invite.html` |
| 3 | Magic Link | Ton code VRM | `docs/emails/supabase/magic_link.html` |
| 4 | Change Email Address | Confirme ta nouvelle adresse VRM | `docs/emails/supabase/email_change.html` |
| 5 | Reset Password | Choisis un nouveau mot de passe VRM | `docs/emails/supabase/recovery.html` |
| 6 | Reauthentication | Ton code de confirmation VRM | `docs/emails/supabase/reauthentication.html` |
| 7 | Password changed | Ton mot de passe VRM a changé | `docs/emails/supabase/password_changed.html` |
| 8 | Email address changed | L’adresse de ton compte VRM a changé | `docs/emails/supabase/email_changed.html` |
| 9 | Identity linked | Nouvelle connexion reliée à ton compte VRM | `docs/emails/supabase/identity_linked.html` |
| 10 | Identity unlinked | Une connexion a été retirée de ton compte VRM | `docs/emails/supabase/identity_unlinked.html` |
| 11 | MFA method added | Double vérification ajoutée à ton compte VRM | `docs/emails/supabase/mfa_factor_enrolled.html` |
| 12 | MFA method removed | Double vérification retirée de ton compte VRM | `docs/emails/supabase/mfa_factor_unenrolled.html` |

Le sujet en cinq langues (celui qui est déjà collé) est dans `supabase/templates/sujets.json`, champ `sujet`.

## Les langues

Chaque fichier contient les cinq langues de l'app (français, anglais, espagnol, italien, allemand). Supabase choisit
celle du compte (`langue`, réglée dans VRM → Paramètres → Langue) ; sans langue : le français.

## Les variables de Supabase utilisées

`{{ .Token }}` (le code à 6 chiffres), `{{ .ConfirmationURL }}` (le lien du bouton), `{{ .TokenHash }}` (le lien du mot
de passe oublié, ouvert par vrm.center/recuperation.html), `{{ .Email }}`, `{{ .NewEmail }}`, `{{ .OldEmail }}`,
`{{ .Provider }}`, `{{ .FactorType }}`, `{{ .Data }}` — toutes dans la liste de la documentation Supabase (« Email
Templates → Terminology », vérifiée le 11 déc.). Le rendu par le vrai moteur de Supabase (Go) est contrôlé par
`node scripts/audit-modeles-email.cjs`.

## Vérifier après avoir collé

Depuis vrm.center, « Mot de passe oublié » avec ton adresse : l'e-mail arrive avec la carte blanche (blanche aussi
si ton téléphone est en mode sombre : les e-mails n'existent qu'en clair), l'icône et « VRM » en haut, le bouton
« Changer mon mot de passe ».

« Ton adresse a changé » : si `src/contact.js` porte ton adresse de contact, son bouton « Ce n'est pas moi » écrit à VRM
depuis l'ancienne adresse (la victime n'a plus accès au compte).

## Plus vite (facultatif, avec un terminal)

`SUPABASE_ACCESS_TOKEN=… node scripts/configurer-auth-production.mjs --appliquer` pose les sujets et les contenus d'un
coup (jeton personnel Supabase, jamais dans un chat).
