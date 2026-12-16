# Sécurité de la connexion — revue défensive du 16 décembre 2026

Lot `securite-connexion`, branche `claude/securite-connexion-16dec` (depuis `origin/main` `25540136f7`).
Demande de Julien : « Les codes de vérification sont beaucoup mieux comme ça. Fais que ça ne soit pas
craquable, pas de bot. Même pour la connexion et les mots de passe : qu'on ne puisse pas hacker VRM. »
Puis : « vraiment la sécurité maximale partout » (élargi par le coordinateur : base, routes, extension,
en-têtes, dépendances, historique du dépôt ; plusieurs petites PR, la connexion d'abord).

Le dépôt est PUBLIC : ce document décrit les faiblesses en termes généraux. Rien n'a été essayé contre la
production (aucune requête d'attaque, aucun essai de charge) : une seule lecture publique,
`GET /auth/v1/settings` (ce que l'écran de connexion lit déjà à chaque ouverture), et la page servie
`vrm.center` (pour vérifier que la clé de SITE Turnstile est bien dans le bundle).

Revues précédentes relues pour ne pas refaire ce qui est fermé : `2026-12-10-securite-milliers.md`
(base, routes, CSP, workflows, secrets), `historique-securite-base-serveur.md` (Turnstile, 20 oct. ;
MFA ; CSP), `2026-11-29-connexion-panneau.md`.

## 1. Ce qui tient (vérifié aujourd'hui)

| point | preuve |
|---|---|
| Anti-robot Turnstile sur les SIX portes de GoTrue (inscription, mot de passe, code, lien, oubli, renvoi) ; le renouvellement et `/verify` n'en ont pas besoin | `src/captcha.js` `routeProtegee` (exécutée par l'audit, §G) ; clé de site `0x4AAAAAAGNgOaYgd8NsqNB9` présente dans le bundle servi ; captcha allumé dans Supabase par Julien le 22 nov. (`historique-divers.md`) |
| Confirmation d'e-mail OBLIGATOIRE ⇒ l'inscription d'une adresse déjà prise répond comme une neuve (fiche factice de GoTrue) | `/auth/v1/settings` : `mailer_autoconfirm: false` (lu le 16 déc.) |
| Mot de passe oublié : même réponse que l'adresse existe ou non | `Connexion.jsx` (`authReset`), GoTrue `/recover` |
| Connexion : « identifiants incorrects » dans les deux cas ; « e-mail pas confirmé » seulement APRÈS le bon mot de passe | GoTrue `/token` |
| Code de l'e-mail à 6 chiffres, un seul valable à la fois (un nouvel envoi invalide l'ancien), renvoi bridé à 60 s par adresse (GoTrue) et grisé à l'écran | `delaiDemandeEmail`, `finAttente` |
| Aucune boucle de réessai sur un code : `mfaVerifierCodeParmi` s'arrête au premier 429 ; la récupération aussi | `App.jsx`, `public/recuperation.js` |
| Double vérification par application (TOTP, gratuite), jamais imposée ; demandée aussi pour approuver une connexion par QR et pour changer le mot de passe depuis un lien | `audit-connexion-mfa`, `audit-mfa-gratuite`, `api/_lib/qr-connexion.js` |
| Changement de mot de passe par lien : `logout?scope=global` ensuite (un intrus est sorti) | `public/recuperation.js` |
| « Se déconnecter partout » et « Déconnecter les autres appareils » existent (Réglages) | `src/securiteCompte.js` |
| Aucun mot de passe journalisé ni rangé par le navigateur | recherche `console.*` / `setItem` sur `pw|password|motDePasse|mdp` : rien |
| En-têtes : CSP en vigueur (`script-src 'self'` + CDN versionnés, `frame-ancestors 'none'`), HSTS 2 ans, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, COOP | `vercel.json` |
| CORS : seules les origines d'extension et `https://vrm.center`, jamais `Allow-Credentials` ; chaque route exige le jeton | `api/_lib/cors-extension.js` |
| Clés publiques des routes sans session (e-mails entrants, widget, SMS) comparées en temps constant, débit avant toute lecture | `api/email-inbound.js` `cleValide`, `api/widget.js` |
| `npm audit --omit=dev` : 0 vulnérabilité | 16 déc. |

## 2. Ce qui a été trouvé, par gravité

| # | gravité | quoi | correctif | état |
|---|---|---|---|---|
| C1 | **moyenne** | « Se déconnecter » effaçait la session DANS LE NAVIGATEUR seulement : le jeton de renouvellement restait valable chez Supabase. Une copie prise avant (ordinateur prêté, sauvegarde du navigateur, extension malveillante) rouvrait le compte après la déconnexion. | `authSignOut` appelle `logout?scope=local` (jeton du vendeur, `keepalive`) AVANT d'effacer la session ; une panne ne retient jamais la déconnexion locale (`src/securiteCompte.js` `fermerCetteSession`) | **corrigé** |
| C2 | **moyenne** | Mot de passe de 8 signes (« lettres et chiffres » côté écran) : trop court contre l'essai en masse de mots de passe fuités. Trois écrans avaient chacun sa règle (« 8 » écrit à la main dans Réglages). | UNE règle `src/auth/regleMotDePasse.js` : 10 signes, lettres ET chiffres, pas un des ~40 plus courants, pas l'adresse e-mail, 72 octets au plus (bcrypt) ; inscription, nouveau mot de passe, Réglages ; la page de récupération en porte une copie comparée sur 40 essais | **corrigé côté écran** ; **la barrière serveur est le geste 2** |
| C3 | basse | « Recevoir un lien de connexion » disait « adresse inconnue » (refus `Signups not allowed for otp`) : un robot pouvait tester quelles adresses ont un compte VRM (freiné par l'anti-robot, mais possible). | même réponse qu'un envoi réussi (`src/auth/reponsesNeutres.js`) ; textes « Si un compte existe à cette adresse… » | **corrigé** |
| C4 | basse | Inscription avec une adresse prise : le texte disait « un compte existe déjà » (seulement si la confirmation d'e-mail était éteinte — elle est allumée). | texte neutre dans les 5 langues | **corrigé** (et le geste 1 la garde allumée) |
| R1 | **moyenne (réglage)** | Code de l'e-mail : expire au bout d'1 h par défaut ; GoTrue ne limite pas les essais PAR ADRESSE, seulement par adresse IP (30 / 5 min). Un robot réparti sur beaucoup d'IP a plus de chances en 1 h qu'en 15 min. | `mailer_otp_exp` 900 s, `rate_limit_verify` 30 (geste 2) | **à poser par Julien** |
| R2 | moyenne (réglage) | Longueur minimale et caractères exigés par Supabase : inconnus (pas lisibles sans le tableau de bord). Sans eux, un appel direct à l'API contourne la règle de l'écran. | `password_min_length` 10, « lettres et chiffres » (geste 2) | **à poser par Julien** |
| R3 | basse (réglage, offre Pro) | Protection « mots de passe divulgués » (HaveIBeenPwned) : **offre Pro de Supabase seulement** (25 $/mois). | `--pro` du script, ou case dans le tableau de bord | décision de Julien |
| R4 | basse (réglage) | Rotation des jetons de renouvellement et détection de réutilisation : allumée par défaut chez Supabase, pas vérifiable d'ici. | posée explicitement par le script (geste 2) | à vérifier |
| O1 | basse | « Changer mon mot de passe » ne redemande pas l'ancien (une session volée peut le changer). Supabase a « Secure password change » (code par e-mail), que l'app ne savait pas demander. | PR 2 : la feuille demande le code de `/reauthenticate` (§3 bis) | **corrigé** (PR 2) — allumer le réglage (geste 2) |
| O2 | basse | Connexion par QR : l'ordinateur donne lui-même le nom d'appareil affiché au téléphone (B1 du 10 déc.) | nom déduit par le serveur | ouvert |
| O3 | info | La session (dont le jeton de renouvellement) est dans le `localStorage`, comme toute app Supabase ; ce qui la protège est la CSP stricte (aucun script injecté) et C1 | — | accepté |

Aucune faille critique (entrer dans le compte d'un autre sans son mot de passe) n'a été trouvée.

## 3. Ce qui a été corrigé (PR 1, connexion)

- `src/auth/regleMotDePasse.js` (nouveau) — `MDP_MIN` 10, `MDP_MAX` 72 octets, `raisonMotDePasse` →
  `court` · `long` · `melange` · `courant` · `adresse`, `CLE_RAISON` (textes `auth.err.*`, 5 langues).
- `src/ecrans/Connexion.jsx` — inscription et nouveau mot de passe par la règle ; la case « N caractères
  minimum » suit `MDP_MIN` (clé `auth.regles.longueur`, remplace `auth.regles.huit`) ; `authMagicLink`
  neutre. ⚠️ Seulement la LOGIQUE : la mise en page de l'écran du code (6 cases, lot
  `claude/onboarding-nouveaux`) n'est pas touchée.
- `src/ecrans/Reglages.jsx` — « Changer mon mot de passe » par la règle (plus de « 8 » écrit à la main).
- `public/recuperation.js` / `.html` — copie de la règle (`⟦copie de src/auth/regleMotDePasse.js⟧`),
  `minlength="10" maxlength="72"`, textes à 10 signes, `mdpRefuse` (5 langues).
- `src/securiteCompte.js` `fermerCetteSession` + `src/App.jsx` `authSignOut` (après « Se déconnecter partout », `{ sessionDejaFermee: true }` : un seul appel, `scope=global` ; appelé par un clic, l'événement en argument ne compte pas comme ce drapeau).
- `src/auth/reponsesNeutres.js` (nouveau) `compteInconnuOtp`.
- `scripts/configurer-auth-production.mjs --securite [--pro]` — les réglages Supabase de la connexion,
  écrits PUIS relus (comme le reste du script) avec le jeton de Julien, jamais dans un chat ;
  l'anti-robot n'est jamais allumé par l'API s'il n'a pas déjà sa clé secrète (sinon plus personne ne se
  connecte) ; aucune clé secrète dans le dépôt.
- Bancs et tests ajustés à 10 signes : `scripts/bancs/inscription-fiable.cjs` (`Secret1234`),
  `scripts/tests/recuperation-auth.test.mjs`.

### Les anciens mots de passe (8 ou 9 signes) se connectent toujours

La règle ne vaut qu'à la CRÉATION ou au CHANGEMENT d'un mot de passe (inscription, nouveau mot de passe,
Réglages, page de récupération), jamais à la connexion : `authSignIn` envoie le mot de passe tel quel, et
la soumission ne le juge qu'en `up` / `newpw`. Côté Supabase c'est pareil : « Minimum password length » et
« Password requirements » ne sont vérifiés qu'à l'inscription et au changement (à la connexion, GoTrue
connecte et signale au plus `weak_password` dans sa réponse, que l'app ignore). Tenu par
`audit-securite-connexion.cjs` §H (vrai `authSignIn` exécuté avec « abcd1234 », « abcd12345 » ;
mutations `connexion8` et `soumission` rouges).

### Preuves

`node scripts/audit-securite-connexion.cjs` : **56/56** verts (dont les deux textes restés à « 8 » : l’aide de Réglages et l’indication du champ « Nouveau mot de passe »).
Sur `origin/main` (`git archive`, audit copié dedans) : **8/22, 14 rouges**, dont deux qui EXÉCUTENT le
défaut : `authSignOut` n'appelle pas Supabase (`[["locale",null],["vide"]]`), et le lien de connexion
répond `{"ok":false,"error":"…Signups not allowed for otp"}` à une adresse inconnue au lieu de `{"ok":true}`.
Mutations, toutes ROUGES : `min8` (5 rouges), `courants` (3), `reglages` (3), `copie` (3), `logout` (3),
`apres` (3 : l'appel part après l'effacement, sans jeton), `lien` (2), `otp1h` (2), `captcha` (2),
`recover` (2), `connexion8` (3), `soumission` (2).
Relancés verts : `audit-traduction` 55, `audit-confort-securite` 98, `audit-secrets`,
`audit-premiere-connexion` 18, `audit-connexion-mfa` 20, `audit-mfa-gratuite` 8, `audit-connexion-simple` 22,
`audit-connexions-oauth` 55, `audit-securite-comptes` 44, `audit-quoi-de-neuf`, `audit-icones`,
`recuperation-auth.test.mjs` 6/6 ; bancs (vrai `dist/`) `inscription-fiable` (320/390/1512),
`recuperation-auth` (16 cas). `npm run build` vert.

## 3 bis. PR 2 — le code par e-mail pour changer de mot de passe (O1)

Quand « Secure password change » est allumé, Supabase refuse `PUT /auth/v1/user { password }` d'une
session de plus de 24 h (`reauthentication_needed`). La feuille Réglages → Connexion et sécurité →
« Changer mon mot de passe » sait maintenant répondre :

1. elle vérifie la règle (10 signes, lettres et chiffres…) — rien ne part sinon ;
2. elle envoie le mot de passe ; si Supabase demande le code, elle appelle UNE fois
   `GET /auth/v1/reauthenticate` (le code part à l'adresse du compte) et montre un champ à 6 chiffres
   (`data-code-reauth`, `autocomplete=one-time-code`), « Renvoyer » grisé 60 s (ou le délai que
   Supabase impose) ;
3. un code faux ou expiré : on reste sur le code, un message, **aucun nouvel envoi automatique**
   (pas de boucle qui inonde sa boîte) ; le bon code : `PUT { password, nonce }`, la feuille se ferme.
Réglage éteint, ou session de moins de 24 h : rien ne change, le mot de passe passe du premier coup.

Fichiers : `src/auth/reauth.js` (le déroulé, pur), `authSetPassword(password, nonce)` et
`authEnvoyerCodeReauth` (`src/App.jsx`), la feuille (`src/ecrans/Reglages.jsx`), textes `reauth.code.*`
en 5 langues, `security_update_password_require_reauthentication: true` dans
`scripts/configurer-auth-production.mjs --securite` (l'audit de la PR 1 exige que ce réglage ne soit
allumé que si l'app sait demander le code). Le champ simple est à remplacer par les 6 cases de l'écran du
code du lot « onboarding » quand il sera fusionné (même attribut `data-code-reauth`).

Preuves :
- `scripts/audit-securite-reauth.cjs` 25/25 (déroulé contre un faux GoTrue, vraies fonctions de l'app en
  vm, feuille, script) ; sur l'arbre d'avant 1/7 ; mutations `sansnonce` 24/25, `boucle` 24/25,
  `classe` 23/25, `feuille` 24/25.
- Banc `scripts/bancs/reauth-mdp.cjs` (vrai `dist/`, 390 tactile et 1512, clair et sombre, 24 verts ;
  dans `reprise-chantiers.yml`) ; sur le `dist/` de la PR 1 : 4 rouges (R2 à R4, aucun code demandé).
  Captures regardées : la règle n'est plus redite à l'étape du code (elle était rognée sous le titre).
- `audit-securite-connexion` 59/59.

### Complément du 16 déc. (demandé avant fusion de la PR 1)
- Sous le champ, la 2e condition dit **« Lettres et chiffres »** (fr/en/es/it/de ; avant « Mélange de
  caractères », qui ne disait pas la règle). Les conditions affichées sont `REGLES_AFFICHEES`, exportées par
  `src/auth/regleMotDePasse.js` comme `MDP_MIN` : texte et coche viennent du même fichier que la règle.
  `audit-securite-connexion` §B l'exige (rouge sur l'arbre d'avant 55/57 ; mutation `casechiffres` 58/59).
- Trait d'union élargi (« e - mail ») : le `tnum` posé sur `body` par `studio.css` l'élargit. L'écran de
  connexion est remis à plat par le lot onboarding (#2134, `.vrm-cx`) ; ici, la phrase d'aide, l'alerte et
  l'étape du code de la feuille « Changer mon mot de passe » ont un style de texte normal (`data-texte-net`),
  le champ du code garde ses chiffres tabulaires. Banc `reauth-mdp` R3 (rouge si le style est retiré).

## 4. Gestes de Julien (dans l'ordre, en clair)

1. **Ne rien éteindre** : Supabase → Authentication → Sign In / Providers → Email → « Confirm email »
   reste ALLUMÉ (c'est lui qui rend l'inscription muette sur les adresses déjà prises).
2. **Supabase → Authentication** (projet `lgonxzrzjcqthjtbdpzo`) :
   - Providers → Email → **Minimum password length : 10** ; **Password Requirements : « Letters and
     digits »** ; **Email OTP Expiration : 900** (secondes) ; **Email OTP Length : 6** ;
     **Secure email change : allumé** ; **Secure password change : allumé** (l'app demande le code depuis la PR 2 ;
     à allumer SEULEMENT une fois la PR 2 en production, sinon le changement de mot de passe d'une session
     de plus de 24 h est refusé sans moyen de donner le code).
   - Rate Limits → **Token verifications : 30** (par 5 min et par IP) ; **Sign-ups and sign-ins : 30** ;
     **Token refreshes : 150** ; « Emails sent » : selon le SMTP (Brevo : 300/jour).
   - Sessions → **Detect and revoke potentially compromised refresh tokens : allumé**, **Refresh token
     reuse interval : 10** secondes.
   - Attack Protection → **Enable Captcha protection : doit rester allumé, fournisseur Turnstile** (déjà
     fait le 22 nov. ; vérifier seulement). La clé SECRÈTE ne va jamais dans le dépôt.
   - Multi-Factor → **TOTP : Enabled** (jamais « Required » pour tout le monde ; §3).
   - Attack Protection → **Prevent use of leaked passwords** : seulement en offre **Pro** (25 $/mois) —
     à cocher le jour où le projet passe en Pro ; sinon la liste courte de l'écran fait le minimum.
   Ou, d'un coup, depuis son ordinateur (jeton d'accès Supabase dans l'environnement, jamais dans un
   chat) : `node scripts/configurer-auth-production.mjs --securite` (aperçu), puis
   `node scripts/configurer-auth-production.mjs --securite --appliquer` (écrit et relit ; ajouter `--pro`
   en offre Pro). Si l'API refuse un nom de réglage, rien n'est à moitié écrit : le faire à la main.
3. **Vercel → Firewall** : une règle de débit sur `/api/*` (M4 du 10 déc., toujours ouverte) — par exemple
   120 requêtes / minute / IP, action « Deny » 60 s.

## 5. Ce qui n'a pas pu être vérifié

- Les réglages d'authentification de Supabase eux-mêmes (longueur, OTP, limites, rotation) : pas lisibles
  par les outils de cette session (le projet VRM n'est pas dans l'organisation Supabase accessible) ;
  seul `/auth/v1/settings` (public) a été lu.
- Que l'anti-robot est TOUJOURS appliqué par Supabase : la sonde (un envoi de code sans jeton) n'a pas été
  faite — aucune requête d'essai vers la production. Le geste 2 dit où le voir.
