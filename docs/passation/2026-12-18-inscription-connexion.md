# Inscription et connexion — chaque chemin du code et du lien (18 déc. 2026)

Lot `inscription-connexion`, branche `claude/inscription-connexion-18dec` (depuis `origin/main` `c4e43f5c8f`).
Demande de Julien : « à la création de compte, je reçois un mail de confirmation, mais avant, qu'on confirme ou
non, ça marchait quand même. Les codes de confirmation, les liens de connexion, tout ne marchait pas. Regarde ça. »
Puis : friction minimale (« ils ne paieront pas 20 €/mois pour un outil qui leur fait perdre du temps »).

Dépôt PUBLIC : aucune adresse, aucun identifiant de compte ici. Base de production lue en LECTURE SEULE
(projections scalaires de `auth.users`, journaux `auth_logs`), aucun réglage Supabase touché.

## 1. Ce qui a été mesuré (18 déc.)

| mesure | résultat |
|---|---|
| comptes dans `auth.users` | 11 (9 par e-mail, 2 par Google) |
| comptes avec `email_confirmed_at` nul | **0** |
| délai inscription → confirmation (comptes e-mail) | 0 s (le 1er, août, confirmation automatique alors), puis **15 à 79 s** |
| `mailer_autoconfirm` (lu le 16 déc., `/auth/v1/settings`) | `false` : la confirmation est OBLIGATOIRE depuis |
| inscription du 12 déc. (journaux) | `POST /signup` 200 → `GET /verify` **303** 24 s après (le LIEN de l'e-mail, pas un code) → le même lien rouvert 13 s plus tard : **`403 Email link is invalid or has expired`** (`otp_expired`) |
| 13 → 18 déc. | aucune erreur `/verify`, `/resend`, `/otp`, `/signup` ; 1 refus `/token` 500 côté Supabase (renouvellement, passager) |

Lecture :

- « Avant, qu'on confirme ou non, ça marchait » : vrai jusqu'au premier compte (confirmation automatique,
  0 s). Depuis, Supabase ne donne AUCUNE session à un compte pas confirmé : un compte non confirmé ne voit
  jamais l'app (vérifié : `/token` répond `email_not_confirmed`, l'inscription ne rend pas de jeton). Ce
  n'est pas l'app qui laisse passer — c'est le réglage qui a changé. **Décision appliquée : confirmé avant
  d'entrer, sans jamais rester bloqué.**
- L'e-mail reçu le 12 déc. ne portait qu'un LIEN (le `/verify` est un GET) : les modèles à code du 11 déc.
  ne sont pas collés dans Supabase (geste 4). L'écran, lui, attend un code à 6 chiffres.
- Un lien d'e-mail ne sert qu'UNE fois : le rouvrir (double toucher, aperçu de la messagerie, retour
  arrière) tombe sur « lien expiré », alors que le compte EST confirmé.

## 2. Les cas, avant → après

| cas | avant | après |
|---|---|---|
| e-mail avec code ET lien (modèles collés) | code : marche (6e chiffre envoie seul) ; lien : marche dans le même navigateur | idem |
| e-mail avec LIEN seul (modèles pas collés) | l'écran demande un code qui n'existe pas | l'écran dit aussi « Ou touche le bouton de l'e-mail » ; le lien connecte |
| lien touché dans le MÊME navigateur (ordinateur) | nouvel onglet connecté ; l'onglet d'origine suit (événement `storage`) | idem |
| **lien touché ailleurs** (iPhone : VRM installé sur l'écran d'accueil, Mail ouvre Safari ; ou autre appareil) | Safari : « Ce lien s'est ouvert dans un autre navigateur… connecte-toi ici » (en alerte) ; l'app restait sur « Vérifie ton e-mail », sans code à taper → retour, « Se connecter » | **l'app se connecte SEULE au retour** (adresse + mot de passe encore en mémoire, retentés en silence au retour et toutes les 30 s) ; Safari dit « Adresse confirmée. Retourne dans VRM, ou connecte-toi ici. », l'adresse déjà tapée |
| **lien rouvert** (déjà servi, `otp_expired`) | « Ce lien e-mail a expiré ou a déjà servi. Redemande un e-mail depuis la connexion. » (aucun bouton ne le fait), en alerte | « Ce lien a déjà servi. Connecte-toi : s'il le faut, un nouveau code part. » (phrase neutre) |
| **connexion d'un compte jamais confirmé** (e-mail perdu, vieux, expiré) | étape du code « Code envoyé à … » — faux : rien n'était parti ; il fallait trouver « Renvoyer » | **un code neuf part tout seul** (une fois, dès que l'anti-robot est prêt) ; « Renvoyer » attend 60 s ensuite |
| code faux ou expiré | « Code incorrect ou expiré. Vérifie les chiffres. », cases encadrées, « Renvoyer le code » au premier plan | idem (banc `inscription-code-faux`) |
| renvoi trop tôt / trop d'e-mails | décompte sur « Renvoyer », phrase « dans N secondes » ; quota horaire dit | idem |
| trop d'essais (429) | « Trop de tentatives… patiente » | idem |
| changer d'adresse depuis l'étape du code | « Modifier » → l'inscription, adresse modifiable | idem |
| mot de passe oublié | lien (`token_hash`) → `recuperation.html`, marche sur n'importe quel appareil ; nouveau mot de passe avec la règle visible ; déconnexion partout ensuite | idem (pas de code dans cet e-mail : voir §5) |
| changement d'adresse | Supabase écrit aux deux adresses si « Secure email change » est allumé (geste 2) | idem |
| Google | PKCE, marche (2 comptes) | idem |
| déconnexion | `logout?scope=local` puis effacement (16 déc.) | idem |
| deux appareils | sessions indépendantes ; « Déconnecter les autres appareils » dans Réglages | idem |
| double vérification (TOTP) | demandée après mot de passe, lien, Google | idem |
| session longue | jeton renouvelé en silence, aucune reconnexion à l'ouverture (iPhone compris) | idem |

### Touchers et secondes (iPhone, VRM installé sur l'écran d'accueil, e-mail avec lien seul)

| | avant | après |
|---|---|---|
| s'inscrire | e-mail, mot de passe, « Créer » (prénom facultatif) | idem |
| confirmer | ouvrir Mail, toucher le bouton → Safari « autre navigateur » → revenir dans VRM → « ← » → « Se connecter » : **4 touchers après le bouton**, ou retaper adresse + mot de passe dans Safari | ouvrir Mail, toucher le bouton, revenir dans VRM : **0 toucher après le bouton**, l'app s'ouvre (≈ 1 s au retour) |
| e-mail avec code | taper ou coller le code (le 6e chiffre envoie) : 1 toucher (suggestion de Mail) | idem |

## 3. Ce qui a été changé

- `src/App.jsx` `consumeAuthRedirect` :
  - `lienEmailPerime` (`error_code=otp_expired`, ou « Email link is invalid or has expired » sans code) ⇒
    `{ info: tr('lien.dejaServi') }` ;
  - fragment `type=signup` / `invite` ouvert dans un navigateur qui n'a rien demandé ⇒ la session du lien
    n'est TOUJOURS PAS adoptée (règle du 11 nov., `src/lienEmail.js`), mais `{ info: tr('lien.confirmeAilleurs'),
    email }` (adresse lue chez Supabase avec le jeton du lien, pré-remplie).
- `src/ecrans/Connexion.jsx` :
  - `info` et `email` de départ pris dans `AUTH_REDIRECT` ; la phrase porte `data-auth-info` ;
  - surveillance de la confirmation (étape du code, adresse et mot de passe en mémoire) : au retour sur l'app
    (`visibilitychange`, `focus`, `pageshow`) et toutes les 30 s tant qu'elle est visible, `authSignIn` en
    silence ; une à la fois, 12 s au moins entre deux, 30 au plus, jamais sans jeton anti-robot, arrêt sur
    tout refus autre que « pas confirmé » ;
  - connexion d'un compte pas confirmé ⇒ `envoiAuto` : un `POST /resend` (type `signup`) dès que l'anti-robot
    est prêt, une fois.
- `src/codeEmail/CodeEmail.jsx` + `.css` : « Ou touche le bouton de l'e-mail. » sous les cases
  (`data-code-oulien`).
- Textes `code.ouLien`, `code.confirmeConnexion`, `lien.dejaServi`, `lien.confirmeAilleurs` en fr, en, es, it, de.
- Pas de ligne « Quoi de neuf » : tout se passe AVANT la connexion (un vendeur connecté ne verrait jamais
  ces écrans).
- `src/auth/erreursOAuth.js` n'est PAS touché (il est recopié dans l'extension).

## 4. Les gestes de Julien dans le tableau de bord Supabase (projet de VRM), dans l'ordre

1. **Authentication → Emails → SMTP Settings → « Enable custom SMTP » : ALLUMÉ.** C'est le plus important (à vérifier : la liste des gestes du
   CLAUDE.md le dit encore à faire) : sans SMTP personnalisé, le service d'envoi de Supabase n'écrit qu'aux adresses des membres de l'équipe du
   projet (et quelques e-mails par heure) — un vrai client ne reçoit RIEN. Avec Brevo :
   - Sender email : `no-reply@vrm.center` (domaine authentifié chez Brevo : SPF et DKIM, Brevo → Senders,
     Domains) ; Sender name : `VRM` ;
   - Host : `smtp-relay.brevo.com` ; Port : `587` ;
   - Username : l'identifiant SMTP affiché dans Brevo → SMTP & API → SMTP (une adresse) ;
   - Password : la **clé SMTP** de cette page (pas la clé API) — tapée dans Supabase, jamais dans un chat ni le dépôt ;
   - Save. Puis Authentication → Rate Limits → **« Rate limit for sending emails » : 100 par heure** (Brevo
     gratuit : 300 par jour).
2. **Authentication → Sign In / Providers → Email** :
   - « Confirm email » : **allumé** (ne pas l'éteindre : c'est lui qui garde les comptes non confirmés dehors) ;
   - « Secure email change » : **allumé** (confirmation sur l'ancienne ET la nouvelle adresse) ;
   - « Email OTP Expiration » : **900** secondes ; « Email OTP Length » : **6** ;
   - « Minimum password length » : **10** ; « Password requirements » : **Letters and digits** (16 déc.).
3. **Authentication → URL Configuration** :
   - Site URL : `https://vrm.center` ;
   - Redirect URLs (Add URL, une par ligne) : `https://vrm.center`, `https://vrm.center/**`,
     `https://vrm.center/recuperation.html`.
   Sans elles, Supabase ignore l'adresse de retour que VRM lui donne et renvoie sur le Site URL.
4. **Authentication → Emails → Templates** : coller les modèles (pas à pas : `docs/emails/supabase/LISEZMOI.md`).
   Au minimum, pour que l'e-mail porte le CODE à 6 chiffres en plus du bouton :
   - « Confirm signup » ← `docs/emails/supabase/confirmation.html` (code + bouton) ;
   - « Magic Link » ← `magic_link.html` (code + bouton) ;
   - « Reset Password » ← `recovery.html` (bouton vers `recuperation.html`) ;
   - « Change Email Address » ← `email_change.html` ; « Reauthentication » ← `reauthentication.html` ;
   - Security : « Password changed », « Email address changed », « Identity linked / unlinked », « MFA method
     added / removed » ← les 6 autres fichiers, et **allumer chaque interrupteur** de ces alertes.
5. **Authentication → Rate Limits** (par 5 min et par adresse IP) : Token verifications **30** ; Sign-ups and
   sign-ins **30** ; Token refreshes **150** ; et (Providers → Email) l'intervalle minimum entre deux e-mails
   à la même adresse : **60** secondes (c'est ce que l'écran décompte).
6. **Authentication → Attack Protection** : « Enable Captcha protection » **allumé, Turnstile** (déjà fait le
   22 nov. — vérifier seulement ; la clé secrète ne va jamais dans le dépôt).
7. Vérifier : sur vrm.center, créer un compte avec une adresse personnelle qui n'est PAS celle du projet
   Supabase → l'e-mail arrive (indésirables aussi) avec le code et le bouton ; toucher le bouton sur le
   téléphone → VRM s'ouvre connecté.

Ou d'un coup depuis son ordinateur (jeton personnel Supabase dans l'environnement, jamais dans un chat) :
`node scripts/configurer-auth-production.mjs --securite` puis `--appliquer` (16 déc.) — le SMTP reste à la main.

## 5. Ce qui existe déjà, et ce qui reste ouvert

| geste de compte | état |
|---|---|
| mot de passe oublié | e-mail avec BOUTON (lien `token_hash`, marche sur tout appareil), page `recuperation.html` : règle visible, « Afficher », déconnexion partout ensuite |
| « ton mot de passe a changé » | modèle Supabase « Password changed » (`password_changed.html`, 5 langues) — à coller et allumer (geste 4) |
| changement d'adresse | « Secure email change » (geste 2) + « Email address changed » (alerte à l'ancienne adresse) |
| bienvenue | e-mail de début d'essai de VRM (`api/_lib/relances-essai.js`, clé `j1`), déjà existant |
| nouvel appareil | alerte « Nouvel appareil : Chrome sur Mac. Ce n'est pas toi ? » (`api/_lib/appareil-nouveau.js`, notification) |
| suppression du compte | Paramètres → Supprimer mon compte (tape SUPPRIMER) |
| **ouvert** : code à 6 chiffres DANS l'e-mail « mot de passe oublié » | le modèle n'a que le bouton ; il faudrait `{{ .Token }}` dans `recovery.html` ET un champ « code » sur `recuperation.html` (vérification `type=recovery` avec l'adresse). Le bouton marche déjà sur tous les appareils : non bloquant. |
| **fait** (18 déc.) : la page de connexion en direction A « Encre » | B « Vitrine » abandonnée. Une colonne centrée (380 px au plus), logo en icône, titre + une phrase, champs posés sur la page (52 px), UN seul plein à l'encre (« Se connecter »), Google en contour, « Créer un compte » et « Mot de passe oublié ? » en bas, la langue et les mentions en gris. Tout dans `src/ecrans/connexion-encre.css` (`@layer vrm-v3`, `data-cx-direction="encre"`) ; aucun texte ni règle d'authentification changé (le bouton « oublié » a seulement changé de place). |

## 6. Preuves

- Banc `scripts/bancs/inscription-parcours.cjs` (vrai `dist/`, faux GoTrue à la forme réelle : fragment
  `#access_token=…&type=signup`, `#error=access_denied&error_code=otp_expired`, `400 email_not_confirmed`) :
  390 tactile sombre (fr) et 1512 clair (en) — A lien touché ailleurs, B autre navigateur, C lien déjà servi
  puis code neuf, D « ou touche le bouton ».
- Branche : **24 ✅ · 0 ❌** en local et dans la CI (« Parcours critiques », job comptes-et-reception vert, avec
  `connexion-actions-interface`, `inscription-fiable`, `audit-securite-connexion` 59, `audit-premiere-connexion` 18,
  `audit-connexion-simple` 22, `audit-connexions-oauth` 55, `audit-confort-securite` 98).
- Sur `main` : la preuve « rouge » n'a pas pu tourner (machine saturée, builds tués faute de mémoire). Par lecture du
  code de `main` : A échoue (aucune reconnexion au retour), B échoue (alerte `MSG_LIEN_PAS_DEMANDE`, adresse vide),
  C échoue (alerte « Redemande un e-mail », aucun `/resend`), D échoue (`data-code-oulien` absent). À rejouer :
  `git archive origin/main`, y copier le banc, `flock /tmp/vrm-build.lock npm run build`, lancer le banc.
- `inscription-code-faux.cjs` : son faux GoTrue donnait une SESSION à `/token` pour un compte pas confirmé ; il
  répond maintenant `400 email_not_confirmed` (la vraie forme), sinon la reconnexion silencieuse ouvrait l'app.
