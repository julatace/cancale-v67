# Codes anti-robot — 20 décembre 2026

Lot `codes-anti-robot`, branche `claude/codes-anti-robot-20dec` (depuis `origin/main`).
Demande de Julien : « La connexion avec le code marche très bien. Empêche le spamming dans l'endroit où on
remplit le code : sinon une personne met un bot qui essaie tous les codes et pourrait se connecter au compte. »

Le dépôt est PUBLIC : ce document parle en termes généraux. Rien n'a été essayé contre la production (aucune
requête d'attaque, aucune lecture de la base, aucun réglage changé). Sources : le code de VRM, la documentation
Supabase lue le 20 déc. (pages « Rate limits », « Passwordless email logins », « Auth Hooks », « MFA Verification
Hook »), les passations `2026-12-16-securite-connexion.md` et `2026-12-18-anti-abus.md`.

## 1. Où l'on tape un code — l'inventaire

| endroit | qui vérifie | longueur · durée de vie | essais permis aujourd'hui | limite |
|---|---|---|---|---|
| **Code de l'e-mail** (inscription #2134, connexion par code, carte de l'extension, « Renvoyer le code ») | **Supabase Auth** (`POST /auth/v1/verify`), appelé directement par le navigateur | 6 chiffres · 15 min si le réglage du 16 déc. est posé (1 h sinon) | **illimités par adresse e-mail** | par adresse IP seulement : 30 par 5 min (réglable), rafale de 30 |
| Le même code, en **« mot de passe oublié »** et en **lien de connexion** | Supabase (`verify`, types `recovery` / `magiclink`) — un code existe même quand l'e-mail ne montre que le bouton | idem | idem | idem |
| **Code du changement de mot de passe** (Réglages, « Renvoyer le code » #2303) | Supabase (`PUT /auth/v1/user` avec `nonce`) | même longueur que le code de l'e-mail | illimités | il faut DÉJÀ être connecté au compte |
| **Double vérification** (application d'authentification, TOTP) | Supabase (`/factors/{id}/verify`) | 6 chiffres · 30 s | illimités par compte | 15 par minute et par IP (non réglable) ; il faut DÉJÀ le mot de passe |
| **Code Discord** (le retour arrive dans un autre navigateur : 6 chiffres à retaper) | **NOTRE route** `api/compte?mode=discord-attente` (`api/_lib/discord.js`) | 6 chiffres · 15 min | 5, comptés en base | il faut DÉJÀ être connecté au compte VRM qui a lancé |
| **Lien de preuve d'adresse** | notre route (`api/_lib/preuve-adresse.js`) | HMAC 256 bits · 72 h | sans objet (impossible à deviner) | renvoi 1 / 10 min |
| **Connexion par QR** | notre route (`api/_lib/qr-connexion.js`) | ticket 128 bits signé + secret 256 bits · 2 min | sans objet | approbation sur le téléphone connecté |
| **Lien de l'aidant**, lien d'aide | nos routes (`aidant-lien.js`, `lien-aide.js`) | jetons signés longs | sans objet | débit par IP et par jeton |
| **Extension** (liaison avec l'app, VRM Apprentie) | l'extension elle-même : nonce aléatoire à usage unique, 2 min ; aucun code à taper | — | sans objet | — |
| Membre d'équipe | aucun code : invitation liée au compte | — | — | — |

**Conclusion de l'inventaire** : le seul code court qui ouvre un compte sans rien d'autre est le **code de
l'e-mail**, et il est vérifié par **Supabase, pas par VRM**. Le navigateur l'envoie directement à Supabase avec la
clé publique : une route à nous ne pourrait pas s'interposer (un robot appellerait Supabase sans passer par elle).
La seule barrière possible est donc dans les **réglages de Supabase**.

## 2. Le risque, chiffré

Supabase ne compte **pas** les essais par adresse e-mail : seulement par adresse IP (doc « Rate limits » :
`/auth/v1/verify` — *Limited by IP Address*). Le crochet qui permettrait de compter par compte (« MFA / Password
Verification Attempt hook ») est réservé à l'offre **Teams** (599 $/mois) : refusé (§2.9, rien de payant). Et ce
crochet ne couvre même pas le code de l'e-mail.

Un robot a donc, par adresse IP, `réglage × 12` essais par heure (+ une rafale de 30). Chaque essai a une chance
sur 10^(longueur). Il n'a même pas besoin de « tomber au bon moment » : il redemande un code toutes les quelques
minutes (chaque demande coûte un défi anti-robot Turnstile, et part par e-mail à la victime).

| réglage | 1 IP, 1 h | 1 000 IP, 1 h | 1 000 IP, 24 h |
|---|---|---|---|
| **AVANT** — 6 chiffres, 30 / 5 min (le défaut de Supabase, et le réglage du 16 déc.) | 0,04 % | **36 %** | **~100 %** |
| **APRÈS** — 8 chiffres, 10 / 5 min | 0,00012 % | 0,12 % | **2,9 %** |
| (option) 10 chiffres, 10 / 5 min | 0,0000012 % | 0,0012 % | 0,029 % |

Et pour tenir 24 h, le robot devrait faire partir **au moins 144 e-mails** de code à la victime (un toutes les
10 min), chacun derrière un défi Turnstile, dans le plafond d'e-mails du projet (Brevo : 300 / jour) : la victime le
voit, et le plafond est atteint avant la fin. 1 000 adresses IP pendant une journée, c'est un réseau de machines
volées loué pour viser UN compte VRM : **impossible en pratique** avec 8 chiffres.

La **double vérification** reste à 6 chiffres (c'est la norme des applications d'authentification), 15 essais par
minute et par IP chez Supabase, non réglable : un robot qui a DÉJÀ le mot de passe et beaucoup d'IP pourrait la
forcer. C'est une deuxième porte, derrière un mot de passe de 10 signes au moins ; la rendre plus stricte
demanderait l'offre Teams (refusé). Rien à faire de plus, gratuitement.

## 3. Ce qui a été fait

### a. NOTRE route à code (Discord) — une vraie faille fermée
`api/_lib/discord.js` `attenteDiscord` comptait un essai FAUX en base (comparer-et-échanger), mais comparait
AVANT de compter : un robot qui envoyait des dizaines de codes **en même temps** (toutes les requêtes lisent
« 0 essai ») voyait les faux échouer à s'inscrire (503)… et le bon passer. Il y a maintenant un essai consommé
**avant** chaque comparaison : jamais plus de 5 comparaisons par code montré, quelles que soient les adresses IP
ou la concurrence ; une écriture non confirmée ⇒ « pas su » (503), jamais la réponse. (Ce code n'ouvre pas un
compte : il libère le pseudo Discord vérifié, et il faut déjà être connecté. Mais c'était un contournement réel.)

### b. Le code de l'e-mail passe à 8 chiffres (l'app est prête)
- `src/codeEmail/regle.js` : `LONGUEUR_CODE = 8` (cases 4 · 4, plus serrées sur téléphone) ; un code de 6 ou
  7 chiffres (l'ancien réglage, le temps que Julien pose le nouveau) se valide par « Valider » ou Entrée ; un
  collage de 6 à 10 chiffres part seul.
- `scripts/configurer-auth-production.mjs` : `mailer_otp_length: 8`, `mailer_otp_exp: 600`, `rate_limit_verify: 10`.
- La carte de l'extension et Réglages → « Changer mon mot de passe » acceptaient déjà 6 à 10 chiffres : rien à
  changer (pas de nouvelle version d'extension).
- Textes « Code à 6 chiffres » → « Code reçu par e-mail » (5 langues).

### c. L'écran se verrouille (confort, pas la barrière)
`src/auth/verrouCode.js` (+ `useVerrouCode.js`) : 5 codes faux de suite ⇒ le champ se verrouille 30 s, puis
1 min, 2 min, 5 min, 15 min ; « Trop d'essais. Réessaie dans 0:30, ou demande un nouveau code. » ; « Encore
2 essais avant une pause. » ; un code juste efface tout ; un nouveau code rouvre le champ (le palier reste) ; un
« trop de demandes » (429) de Supabase verrouille aussi. Branché sur l'étape du code (`CodeEmail.jsx`) et la
double vérification (`PorteMfa`, `Connexion.jsx`). Rangé dans le navigateur (try/catch) : un robot qui n'utilise
pas l'écran n'est pas concerné — c'est le §4 qui l'arrête.

### Preuves
- `scripts/audit-codes-anti-robot.cjs` (49 contrôles) : inventaire ; la VRAIE route Discord contre un robot (une
  IP par essai ⇒ bloqué à 5 ; le bon code après ⇒ refusé ; 60 codes simultanés, le bon parmi eux ⇒ aucun ne
  passe, ≤ 5 comparés ; base muette ⇒ 503) ; la règle du verrou ; les réglages et le risque calculé (< 5 % pour
  1 000 IP / 24 h) ; l'écran et les 5 langues. `--prouve` : 4 mutations, toutes rouges. Rouge sur `origin/main`.
- `scripts/bancs/inscription-code-faux.cjs` (refait le 20 déc. au soir : le banc `code-verrou` annoncé ici n'avait
  jamais été poussé) suit `LONGUEUR_CODE` (plus de « 6 » en dur) et porte la partie **V** : 5 codes faux à 390 px
  sombre et 1512 px clair ⇒ verrouillé, « Trop d'essais. Réessaie dans 0:30, ou demande un nouveau code. », et plus
  AUCUNE vérification ne part (comptées à `/verify`). V rouge sur la construction de `main`, vert ici. Captures
  regardées. Les deux rouges « en » du banc (message et « Renvoyer » en français à l'inscription) existent déjà sur
  `main` (le banc n'est pas en CI) : à reprendre à part.

## 4. Ce que Julien fait — dans le tableau de bord Supabase (sans terminal, aucune clé à coller)

⚠️ **Dans cet ordre** : d'abord la mise en ligne de cette version de VRM (la PR fusionnée), PUIS les réglages.
Dans l'autre ordre, l'écran attendrait 6 cases pendant que l'e-mail en porte 8.

1. Ouvrir https://supabase.com/dashboard → le projet VRM.
2. Menu de gauche **Authentication** → **Sign In / Providers** (ou « Providers ») → **Email** :
   - **Email OTP Length** : `8` ;
   - **Email OTP Expiration** : `600` (secondes = 10 min) ;
   - « Confirm email » : laisser **allumé** ; → **Save**.
3. **Authentication** → **Rate Limits** :
   - **Token verifications** (« Number of OTP / Magic link verifications… per 5 minutes per IP ») : `10` ;
   - **Sign-ups and sign-ins** : `30` (déjà conseillé le 18 déc.) ; → **Save**.
4. **Authentication** → **Attack Protection** : « Enable Captcha protection » **allumé, Turnstile** — vérifier
   seulement (allumé depuis le 22 nov. ; gratuit). C'est lui qui fait payer un défi à CHAQUE nouveau code.
5. Vérifier : sur vrm.center, « Se connecter » → « Recevoir un lien de connexion » vers SA propre adresse : l'e-mail
   porte un code à **8 chiffres** ; le taper (ou le coller) ouvre VRM.

Ou d'un coup depuis son ordinateur, avec son jeton personnel Supabase dans l'environnement (jamais dans un chat) :
`node scripts/configurer-auth-production.mjs --securite --appliquer`.

**CAPTCHA** : déjà là (Cloudflare Turnstile, **gratuit**, illimité). Supabase ne l'applique PAS à la vérification
du code (`/verify`), seulement à l'envoi : c'est voulu (sinon une personne devrait résoudre un défi à chaque
chiffre tapé). hCaptcha (gratuit aussi) n'apporterait rien de plus. Rien de payant n'est proposé.

## 5. Laissé, et pourquoi
- Compter les essais par adresse pour le code de l'e-mail : impossible chez Supabase sans l'offre Teams (et même
  là, le crochet ne couvre que le mot de passe et la double vérification). Relayer la vérification par une route
  VRM ne protégerait rien (Supabase reste joignable directement avec la clé publique).
- Un domaine à nous devant Supabase (pour lui mettre la règle du pare-feu Vercel) : option payante de Supabase.
- 10 chiffres au lieu de 8 : possible (même geste, `10` ; changer `LONGUEUR_CODE` dans `src/codeEmail/regle.js` et
  `mailer_otp_length` ensemble — `audit-securite-connexion` et `audit-codes-anti-robot` exigent qu'ils restent
  égaux). 8 garde la saisie confortable et met le risque sous 3 % pour une attaque d'une journée sur 1 000 IP.
