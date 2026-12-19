# Coller les e-mails de compte dans Supabase (18 déc. 2026, kit VRM.center)

Ces 12 fichiers sont les e-mails que **Supabase** envoie à tes utilisateurs (inscription, code, mot de passe oublié,
alertes de sécurité). Depuis le 18 décembre ils suivent **le kit professionnel VRM.center** que tu as envoyé : fond
noir, « VRM.center » en haut, un grand titre blanc, une phrase, le code dans une plaque graphite (copiable d'un bloc),
les faits en rangées (adresse, méthode…), un bouton blanc arrondi, puis le pied « VRM.center ». Aucune image. Les
textes sont ceux du kit, au vouvoiement, en cinq langues. Les **alertes de sécurité** (7 à 12) n'ont **aucun bouton**
(règle du kit : on ouvre VRM.center soi-même), sauf « L’adresse de votre compte a changé » qui propose d'écrire à
l'assistance depuis l'ancienne adresse.

Ce design remplace celui du 11 décembre (« en blanc »). Ne modifie pas les fichiers à la main : ils sont fabriqués
par `scripts/modeles-email.cjs` (les mêmes octets que `supabase/templates/`). Je ne peux pas les poser dans
Supabase moi-même : c'est ton geste, sans terminal.

## Où cliquer

1. Ouvre https://supabase.com/dashboard, entre dans le projet de VRM.
2. Menu de gauche : **Authentication** → **Emails**.
3. Onglet **Templates** : les 6 e-mails de compte (1 à 6). Onglet **Security** (ou « Notifications ») : les 6 alertes (7 à 12).
4. Pour chaque ligne du tableau ci-dessous :
   - clique sur le nom de l'e-mail (colonne « Onglet ») ;
   - **Subject** : les sujets ONT changé. Colle le sujet français de la colonne « Sujet » (sans les barres obliques
     inverses `\` du tableau). Pour le sujet en cinq langues : `supabase/templates/sujets.json`, champ `sujet` ;
   - **Message body** : passe sur « Source » (ou « <> »), sélectionne tout le contenu (Cmd + A), supprime-le, puis colle
     TOUT le fichier indiqué (ouvre-le sur GitHub, bouton « Raw », Cmd + A, Cmd + C) ;
   - **Save changes**.
5. Les alertes de sécurité (7 à 12) ne partent que si l'interrupteur de chacune est allumé dans Supabase.

| # | Onglet dans Supabase | Sujet (français) | Fichier à coller |
|---|---|---|---|
| 1 | Confirm signup | Confirmez votre adresse e-mail \| VRM.center | `docs/emails/supabase/confirmation.html` |
| 2 | Invite user | Vous êtes invité sur VRM.center | `docs/emails/supabase/invite.html` |
| 3 | Magic Link | Votre code de confirmation \| VRM.center | `docs/emails/supabase/magic_link.html` |
| 4 | Change Email Address | Confirmez votre nouvelle adresse e-mail | `docs/emails/supabase/email_change.html` |
| 5 | Reset Password | Réinitialisation de votre mot de passe \| VRM.center | `docs/emails/supabase/recovery.html` |
| 6 | Reauthentication | Votre code de confirmation \| VRM.center | `docs/emails/supabase/reauthentication.html` |
| 7 | Password changed | Votre mot de passe VRM.center a changé | `docs/emails/supabase/password_changed.html` |
| 8 | Email address changed | L’adresse de votre compte a changé | `docs/emails/supabase/email_changed.html` |
| 9 | Identity linked | Une méthode de connexion a été ajoutée | `docs/emails/supabase/identity_linked.html` |
| 10 | Identity unlinked | Une méthode de connexion a été retirée | `docs/emails/supabase/identity_unlinked.html` |
| 11 | MFA method added | Double authentification activée | `docs/emails/supabase/mfa_factor_enrolled.html` |
| 12 | MFA method removed | Double authentification désactivée | `docs/emails/supabase/mfa_factor_unenrolled.html` |

## Les langues

Chaque fichier contient les cinq langues de l'app (français, anglais, espagnol, italien, allemand). Supabase choisit
celle du compte (`langue`, réglée dans VRM → Paramètres → Langue) ; sans langue : le français.

## Les variables de Supabase utilisées

`{{ .Token }}` (le code à 6 chiffres), `{{ .ConfirmationURL }}` (le lien du bouton), `{{ .TokenHash }}` (le lien du mot
de passe oublié, ouvert par vrm.center/recuperation.html), `{{ .Email }}`, `{{ .NewEmail }}`, `{{ .OldEmail }}`,
`{{ .Provider }}`, `{{ .FactorType }}`, `{{ .Data }}` — toutes dans la liste de la documentation Supabase (« Email
Templates → Terminology »). Le code n'apparaît jamais dans l'aperçu (la ligne grise sous le sujet) : l'aperçu est la
phrase du kit (« Un message concernant la sécurité de votre compte VRM.center. »). Le rendu par le vrai moteur de
Supabase (Go) est contrôlé par `node scripts/audit-modeles-email.cjs`.

## Vérifier après avoir collé

Depuis vrm.center, « Mot de passe oublié » avec ton adresse : l'e-mail arrive sur fond noir (noir aussi si ton
téléphone est en mode clair : le fond est déclaré sombre), « VRM.center » en haut, le bouton blanc « Choisir un
nouveau mot de passe ».

« L’adresse de votre compte a changé » : si `src/contact.js` porte ton adresse de contact, son bouton « Contacter
l’assistance » écrit à VRM depuis l'ancienne adresse (la victime n'a plus accès au compte).

## Plus vite (facultatif, avec un terminal)

`SUPABASE_ACCESS_TOKEN=… node scripts/configurer-auth-production.mjs --appliquer` pose les sujets et les contenus d'un
coup (jeton personnel Supabase, jamais dans un chat).
