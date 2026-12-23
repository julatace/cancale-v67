# 23 déc. — Lancement : changer d'offre, Écrire à VRM, e-mails de bienvenue, installer VRM, état du service

Branche `claude/lancement-23dec` (depuis `claude/train-app-6-23dec`). Cinq chantiers validés par Julien le 23 déc. pour le
lancement d'après Noël. Rien n'a été écrit dans la base de production ; aucun appel réel à Stripe ni aucun e-mail envoyé
depuis les bancs.

## 1. Gérer son abonnement soi-même

Julien : « si j'augmente, je dois avoir toutes les fonctionnalités que j'ai payées ; si je redescends à 10 €, je dois perdre
ce que j'avais et juste avoir celle à 10 € ».

- **Serveur** (`api/_lib/changement-offre.js`, nouveau ; `api/compte.js` `changer-plan`, `abonnement`, webhook) :
  - **montée** (9,99 → 19,99, mensuel → annuel) : tout de suite, prorata facturé aussitôt (`proration_behavior: always_invoice`,
    `payment_behavior: pending_if_incomplete`). Les droits changent quand le paiement est confirmé (le webhook range le nouveau
    plan). Un paiement à confirmer (3-D Secure) renvoie `202 en-attente` avec le lien de la facture Stripe
    (`invoice.stripe.com` seulement) ;
  - **descente** : un calendrier d'abonnement Stripe (subscription schedule) passe au nouveau prix à la FIN de la période payée.
    Jusque-là il garde tout. `prochainChangementOffre { plan, le }` est rendu par `mode=abonnement`. « Garder mon offre »
    (`garder: true`) relâche le calendrier ;
  - **pause** : PAS ici. Au train 7, la pause de 1 à 3 mois de `claude/pause-prix-gele-23dec` (`api/_lib/pause-regle.js`,
    statut `en_pause`, `audit-pause-abonnement`) a été gardée ; la pause d'un mois de cette branche a été retirée. Une pause
    en cours bloque le changement d'offre (409, « reprends d'abord »), et l'écran cache alors « Changement prévu » ;
  - **portail Stripe** : une configuration créée par le serveur, limitée aux prix de la grille du moment (`vrm_grille`),
    réutilisée tant que la grille ne change pas ;
  - webhook rejoué ⇒ aucun double changement (audit).
  - **remises gardées** (correctif de la chasse aux bugs) : une phase de calendrier sans `discounts` prend la remise du
    CLIENT, pas celle de l'abonnement (doc Stripe, `phases.discounts`) ; la descente reprend donc chaque remise de SON
    abonnement (`{ discount: 'di_…' }`, `remisesAbonnement`) dans les DEUX phases : le coupon « à vie » (−30 % / −10 %)
    reste après le passage à 9,99 €. La montée n'envoie aucun `discounts` (« leaves the subscription's discounts
    unchanged »). `audit-changer-offre` : rouge sur le code d'avant (3) et par 4 mutations.
- **Écran** (Paramètres → Abonnement, `src/ecrans/Reglages.jsx`) : la montée et la descente sont dites avant de confirmer. Une
  descente prévue montre « Changement prévu · Tu passes à 9,99 € (Essentiel) le … · Tu gardes tout jusque-là » avec « Garder ».
  `/tarifs` connecté mène à « Gérer mon abonnement ».
- **L'app relit seule** (`src/App.jsx`, après l'effet `vrm-abonnement-relire`) : au retour sur l'onglet (plus de 30 s), et à la
  date du changement prévu + 90 s (`MARGE_WEBHOOK_MS`), sans rechargement ni reconnexion.
- **CGV** : le paragraphe « Changer d'offre » est réécrit dans la version 8 du train 7 (`CGV_VERSION = '2026-12-23.8'`), sans
  renuméroter.
- Preuves : `scripts/audit-changer-offre.cjs --prouve` (29 contrôles, 7 mutations) ; banc `scripts/bancs/changer-offre.cjs`
  (Stripe simulé, horloge avancée ; 390 et 1512 ; A : carte « dès 19,99 € », aucun montant ; B : montée ⇒ Argent ouvert tout
  de suite ; C : descente prévue, Argent encore ouvert ; D : après la date, l'app relit seule, Argent fermé, aucun montant, aucune
  requête d'argent).

## 2. « Aide » partout : Écrire à VRM, avec une capture sur son accord

- La feuille « ? » de chaque écran avait déjà « Écrire à VRM » (`AideEcranFeuille.jsx` → `EcrireSupport`).
- **Capture** (`src/captureEcran.js`, nouveau) : faite dans le navigateur (DOM cloné → SVG foreignObject → JPEG ≤ 700 Ko).
  Aucun service tiers. Les champs de mot de passe sont masqués, les images d'une autre origine deviennent des cases grises et le
  texte passe par le même masque que la demande. Case « joindre une capture » **visible et cochée par défaut** ; décochée ⇒
  aucune image ne part. Safari peut refuser : « impossible » est dit, la demande part sans.
- **Diagnostic** (`src/demandeAide.js`) : version de l'app, de l'extension, état de l'extension (`a-jour` · `en-retard` ·
  `absente`), écran, langue, offre — en listes fermées ; aucun jeton, aucune adresse.
- **Serveur** (`api/_lib/demande-aide.js`) : 10 demandes par jour et par compte (`jour`, 429). La capture est rangée à part
  (`aide_capture_…`) et relue par le propriétaire seul. Un e-mail part au propriétaire si l'envoi est configuré
  (`RELANCES_SMTP_*`) : le texte masqué et le diagnostic, jamais l'image. Les demandes d'avant gardent leur sceau.
- **Administration → onglet « Demandes »** (`?tab=administration&onglet=demandes`), « Voir la capture ».
- Preuves : `scripts/audit-aide-vrm.cjs --prouve` (7 mutations) ; banc `lancement-ecrans` parties H et A.

## 3. E-mails de bienvenue

`api/_lib/bienvenue-mails.js` (nouveau), passage du matin de `api/ship-reminders.js` (aucune 13ᵉ fonction) :
- **J+0** (jours 0–1) : installer et relier l'extension — seulement si aucune extension n'est reliée ;
- **J+2** : la veille de la fin de l’essai sans carte (jour de Paris). Pas abonné : « choisissez une offre ». Abonné 9,99 € qui essaie 19,99 € (`bvn-j2r`, même clé) : « demain, vous revenez à votre offre à 9,99 € ; pour tout garder, passez à 19,99 € », jamais « payez » ;
- **J+7** (jours 7–9) : ce que VRM a fait, des chiffres LUS (`chiffresSurs`, « — » si pas su), **aucun montant sous 19,99 €**
  (`lignesSemaine(…, { sansMontants })`).
Dans la langue du compte, une fois par étape et par compte (registre `cycle_mails`), arrêt si l'étape est faite, lien de
désinscription. `ins-j1` ne part pas si `bvn-j0` est parti. `BIENVENUE_MAILS=0` éteint la série. Preuve :
`scripts/audit-bienvenue-mails.cjs --prouve`.

## 4. Installer VRM comme une app

Manifeste, icônes et service worker vérifiés (`audit-app-installable`). L'invitation (`src/aideInstallation.js`,
`src/AppInstallable.jsx`) :
- **après son premier geste réussi** : l'île « ✓ » de l'app (`toast` de type ok ⇒ `vrm:geste-reussi`), et seulement si SON
  toucher a eu lieu dans les 15 s. Jamais au premier écran ;
- **une fois par COMPTE** : la ligne `vrm_installer_app` (app_data, sous sa session) est écrite (« montrée ») AVANT d'être
  montrée ; sa réponse est rangée ensuite. Lecture ratée ou écriture non confirmée ⇒ rien n'est montré ;
- iPhone (Safari) : « Partager → Sur l'écran d'accueil » dessiné ; Android et ordinateur : le bouton du navigateur
  (`beforeinstallprompt`) ; déjà installée ⇒ rien.
Preuves : `scripts/audit-installer-compte.cjs --prouve` (7 mutations) ; banc `lancement-ecrans` partie P.

## 5. vrm.center/statut : les sites

`api/_lib/statut-sondes.js` : Vinted et eBay sont mesurés par une requête HEAD anonyme sur leur page d'accueil publique : aucun
cookie, aucun jeton, redirection non suivie, aucun appel au nom d'un vendeur. 2xx/3xx/4xx ⇒ « Répond », 5xx ⇒ « Ne répond pas
bien », pas de réponse ⇒ « — ». Les résultats sont rangés à part (`externes`) : jamais un incident de VRM, jamais une
notification, jamais dans « Tout fonctionne ». La version de l'extension et l'historique des incidents existaient déjà. Preuve :
`scripts/audit-statut-sites.cjs --prouve` ; banc `lancement-ecrans` partie S.

## Gestes de Julien

- Relire la CGV version 8 (paragraphe « Changer d'offre »).
- Stripe : le webhook doit recevoir `customer.subscription.updated`, `invoice.paid` et `subscription_schedule.*`. La
  configuration du portail est créée par le serveur.
- `RELANCES_SMTP_*` + `RELANCES_EXPEDITEUR` pour que les e-mails de bienvenue et les e-mails de demande d'aide partent.
  `BIENVENUE_MAILS=0` pour les éteindre. Le J+0 part au passage du matin, pas à l'inscription.
