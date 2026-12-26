# 24 déc. 2026 — Le lancement de ce soir : TES gestes, dans l'ordre

> Pour Julien. Aucune session Claude ne peut faire ces gestes à ta place : ils demandent ton compte, ta carte ou ta
> décision. Une case par geste : **où cliquer**, **quoi coller**, **comment savoir que c'est bon**.
> Ce guide ne contient **aucune clé, aucun secret, aucune adresse e-mail, aucune donnée personnelle**. Tu ne colles
> jamais une clé dans un chat avec Claude : tu la colles seulement dans Vercel, Stripe, Supabase ou Google.
>
> Si une étape ne fait pas ce qui est écrit : arrête-toi, copie le message exact (ou fais une capture) et donne-le à
> une session Claude.

## Ce qui a été vérifié ce soir (rien de modifié, lecture seule)

| quoi | état réel |
|---|---|
| Vercel | **déjà sur le plan Pro** ✅ (l'usage commercial est permis) |
| Supabase | organisation **déjà sur le plan Pro** ✅ |
| Variables Vercel déjà posées (noms vus, valeurs jamais lues) | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (posé le 22 déc. pour le mode réel), `IA_EN_LIGNE_CLE`, `IA_EN_LIGNE_PALIER` (= payant), `EMAIL_INBOUND_SECRET`, `RELANCES_SMTP_HOTE`, `RELANCES_SMTP_PORT`, `RELANCES_SMTP_UTILISATEUR`, `RELANCES_SMTP_MOT_DE_PASSE`, `RELANCES_EXPEDITEUR`, `SUPABASE_SERVICE_KEY`, `VRM_OWNER_UID`, `VAPID_PRIVATE_KEY`, `CRON_SECRET`, `CRON_SECRET_PG_SHA256`, `VRM_CONFIG_CLE_PRIVEE`, `DOMAINE_RECEPTION`, `VITE_VRM_BOITE_COLLECTIVE`, `VITE_TURNSTILE_SITE_KEY`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, les 6 clés eBay (`EBAY_APP_ID`, `EBAY_DEV_ID`, `EBAY_CERT_ID`, `EBAY_RUNAME`, `EBAY_DELETION_URL`, `EBAY_VERIF_TOKEN`) |
| Mentions légales (`public/legal/editeur.js`, `src/contact.js`) | **remplies dans le dépôt**, sauf le médiateur et le n° de TVA intracommunautaire (facultatif) |
| Base : réglage `abonnement_obligatoire` | vaut **0** : aujourd'hui tout le monde garde tout (voir geste 9) |
| Migrations 066, 070, 072, 016, 076 | **pas appliquées** (leurs tables et fonctions n'existent pas en base) |

Ce qu'on ne peut pas voir d'ici : ton tableau de bord Stripe, les réglages d'authentification de Supabase, ton script
Gmail, ton espace développeur eBay, ta console Chrome Web Store. Ce sont les gestes ci-dessous.

---

## Geste 1 — Les mentions légales (10 min)

Tant qu'un champ obligatoire est vide, **le serveur refuse d'ouvrir le paiement**. Dans le dépôt, ils sont déjà remplis :
il te reste à **relire** et à compléter les deux champs facultatifs.

### Les champs de `public/legal/editeur.js`
| champ | ce qu'il faut | exemple de FORME (pas tes données) | obligatoire ? |
|---|---|---|---|
| `nom` | raison sociale ou « Prénom Nom, nom commercial … » | `'Prénom Nom, nom commercial Ma Boutique'` | oui |
| `forme` | forme juridique | `'Entrepreneur individuel (micro-entreprise)'` | oui |
| `adresse` | adresse du siège ou de domiciliation | `'1 rue Exemple, 75000 Ville'` | oui |
| `siret` | 14 chiffres, sans espace | `'12345678900012'` | oui |
| `rcs` | immatriculation | `'Immatriculé au Registre national des entreprises, SIREN 123 456 789'` | oui |
| `tva` | régime de TVA | `'TVA non applicable, art. 293 B du CGI'` | oui |
| `email` | adresse de contact (aussi RGPD et DSA) | `'contact@exemple.fr'` | oui |
| `telephone` | téléphone (obligatoire pour une activité commerciale) | `'01 23 45 67 89'` | oui |
| `directeur` | directeur de la publication | `'Prénom Nom'` | oui |
| `tvaIntracom` | n° de TVA intracommunautaire, s'il existe | `'FR12345678901'` (sinon laisser `null`) | non |
| `mediateur` | médiateur de la consommation : nom + site | `'Nom du médiateur — https://site-du-mediateur.fr'` | non pour ouvrir le paiement (ta décision du 22 déc.) ; **oui pour la loi** : à désigner vite |

### Les champs de `src/contact.js`
| champ | ce qu'il faut | exemple de forme |
|---|---|---|
| `CONTACT_EMAIL` | **exactement la même adresse** que `email` ci-dessus (un contrôle compare les deux) | `'contact@exemple.fr'` |
| `DISCORD_AIDE` (facultatif) | le lien d'invitation du salon d'aide | `'https://discord.gg/AbCdEf'` |

### Comment le faire sans terminal
- **Option A (le plus simple)** : donne les valeurs à une session Claude **en privé**, elle fait le commit. ⚠️ Le
  dépôt est **public** : ce qui est dans ces fichiers est visible par tout le monde (c'est voulu, ce sont les mentions
  légales, mais ne mets jamais rien d'autre).
- **Option B (éditeur web de GitHub)** : ouvre `https://github.com/julatace/cancale-v67`, va dans le fichier
  (`public/legal/editeur.js` puis `src/contact.js`), clique le **crayon** (Edit), remplace `null` par le texte
  **entre apostrophes**, garde la virgule en fin de ligne, puis **Commit changes…** → « Create a new branch » → **Propose
  changes** ; dis ensuite à une session : « fusionne ma PR des mentions légales ».

### Vérifier
Ouvre `https://vrm.center/legal/mentions-legales.html` et `https://vrm.center/legal/extension.html` : aucun « à compléter »
surligné. Le médiateur peut afficher « en cours de désignation » (c'est honnête, pas une erreur).

---

## Geste 2 — Stripe (45 min)

### Ce que le code attend (à savoir avant de cliquer)
Le code cherche **UN prix par offre et par rythme**, grâce à sa **clé de recherche** (lookup key). Le choix **Vinted ou
eBay** ne se fait pas chez Stripe : le client le choisit dans VRM, et VRM l'écrit sur son abonnement. Donc :
- les deux offres à 9,99 € (Vinted / eBay) utilisent **le même prix** `vrm_extension_mensuel` ;
- les deux offres à 19,99 € (Vinted / eBay) utilisent **le même prix** `vrm_toutes_mensuel` ;
- 24,99 € = Vinted **et** eBay, prix `vrm_illimite_mensuel`.

⚠️ Si tu as créé **deux produits** par niveau (un « Vinted », un « eBay ») : c'est permis, mais **une clé de recherche ne
peut être que sur UN prix actif**. Garde la clé sur un seul des deux prix (le nom du produit n'a pas d'importance pour
VRM) ; l'autre prix n'est jamais lu.

### 2.1 Les six prix (mode réel)
Stripe → interrupteur en haut à droite : **mode réel** (pas « Test »). **Catalogue de produits** → ouvre le produit (ou
**Ajouter un produit**) → **Ajouter un prix** → montant, **Récurrent**, le rythme → **Options avancées** → **Clé de
recherche** = la clé EXACTE ci-dessous → coche **« Transférer la clé de recherche »** → Enregistrer.

| offre | montant | rythme | clé de recherche (exacte) |
|---|---|---|---|
| Essentiel (Vinted ou eBay) | **9,99 €** | Mensuel | `vrm_extension_mensuel` |
| Essentiel (Vinted ou eBay) | **99,99 €** | Annuel | `vrm_extension_annuel` |
| Tout VRM (Vinted ou eBay) | **19,99 €** | Mensuel | `vrm_toutes_mensuel` |
| Tout VRM (Vinted ou eBay) | **199,99 €** | Annuel | `vrm_toutes_annuel` |
| Tout VRM 2 plateformes (Vinted et eBay) | **24,99 €** | Mensuel | `vrm_illimite_mensuel` |
| Tout VRM 2 plateformes (Vinted et eBay) | **249,99 €** | Annuel | `vrm_illimite_annuel` |

Le montant doit être **exactement** celui-là, en **euros**, **une fois** par mois (ou par an) : sinon VRM garde l'offre
fermée et te montre, dans l'Administration, le montant que Stripe dit.

### 2.2 Les trois coupons
**Catalogue de produits** → **Coupons** → **Créer un coupon**, en tapant l'**ID** à la main :

| ID (exact) | remise | durée | pour qui |
|---|---|---|---|
| `vrm_premiers_vie` | 30 % | **Pour toujours** | les 20 premiers payants |
| `vrm_lancement_vie` | 10 % | **Pour toujours** | du 21e au 100e |
| `vrm_bienvenue_mois` | 10 % | **Une fois** | les suivants, le 1er mois |

Un coupon absent ou différent ⇒ VRM n'affiche pas la remise (il ne promet jamais une remise que Stripe n'appliquerait pas).

### 2.3 Archiver les anciens prix
Archive tout prix qui n'est pas dans le tableau 2.1 (16,99 €, 20 €, 25 €, 15 €, 10 €, `vrm_mensuel`, `vrm_pro_mensuel`,
`vrm_pro_annuel`, `vrm_solo_*`, `vrm_compte_sup`…). Archiver ne touche pas aux abonnés existants.

### 2.4 Les réglages
- **Paramètres** → **Détails publics** → Conditions d'utilisation : `https://vrm.center/legal/cgv.html`.
- **Paramètres** → **Facturation** → **Portail client** : l'activer (le serveur crée lui-même sa configuration).

### 2.5 Le webhook (déjà créé le 22 déc. : vérifier)
**Développeurs** → **Webhooks** → la destination `https://vrm.center/api/stripe-webhook` (mode réel). Elle doit être
**activée** et recevoir ces **12 événements** :
`checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`,
`customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`, `invoice.created`, `charge.refunded`,
`refund.created`, `charge.refund.updated`, `charge.dispute.created`, `credit_note.created`.
(Tu peux ajouter `subscription_schedule.*` : sans danger, le serveur les ignore.)

Si tu **recrées** la destination : **Secret de signature** → Révéler → colle-le dans Vercel à la place de
`STRIPE_WEBHOOK_SECRET` (geste 3), puis Redeploy.

### 2.6 La clé
`STRIPE_SECRET_KEY` est déjà sur Vercel. Vérifie seulement que c'est bien la clé du **mode réel** : Stripe →
**Développeurs** → **Clés API** ; la clé réelle commence par `sk_live_` (ou `rk_live_` pour une clé restreinte). Si tu
avais posé une clé `sk_test_`, remplace-la (geste 3) puis Redeploy.

### 2.7 Le compte Stripe activé
Stripe → **Activer le compte** doit être terminé (entreprise, IBAN de versement, pièce d'identité). Sinon Stripe refuse
les vrais paiements.

### 2.8 Vérifier dans VRM
VRM → **Administration** (ton compte) → **Ouvrir les paiements** : chaque ligne ✓ (clé, mode réel, webhook et ses
12 événements, les prix 9,99 / 19,99 / 24,99 €, mentions légales, adresse de contact). « — » = pas su : ce n'est pas un ✓.

### 2.9 Un vrai paiement d'essai, puis le remboursement
1. Avec un **autre** compte VRM que le tien (le propriétaire ne paie pas) : Paramètres → Abonnement → **Essentiel
   9,99 €** → Vinted → coche les CGV → paye avec **ta vraie carte**.
2. Vérifie : retour sur VRM « abonné » ; Stripe → **Paiements** : le paiement apparaît ; Stripe → **Webhooks** → la
   destination : les derniers envois sont en **200**.
3. Rembourse : Stripe → **Paiements** → ce paiement → **Rembourser** (montant total). Puis **Clients** → ce client →
   l'abonnement → **Annuler l'abonnement** → « Immédiatement ».
4. Vérifie : le webhook reçoit `charge.refunded` en **200** ; VRM repasse ce compte au Gratuit.

⚠️ Ce paiement prend la **1re place** de l'offre de lancement (−30 % à vie pour les 20 premiers). Si tu veux garder les
20 places pour de vrais clients, demande à une session de vérifier et de rendre cette place après le test.

**Facultatif (affiliation)** : pour payer les créateurs par virement Stripe, activer **Connect** (Stripe → Connect →
Commencer). Sans ça, VRM dit « pas encore ouvert » et rien ne casse.

---

## Geste 3 — Vercel (10 min)

### 3.1 Le plan
Déjà **Pro** ✅ (vérifié ce soir). Rien à faire. Tu peux régler une limite de dépense : Vercel → ton équipe →
**Settings** → **Billing** → **Spend Management**.

### 3.2 Les variables
Vercel → projet **cancale-v67** → **Settings** → **Environment Variables** → **Add** → environnement **Production**,
type **Sensitive** pour un secret.

**Déjà posées (ne rien faire)** : voir le tableau du haut. En particulier `IA_EN_LIGNE_PALIER=payant`,
`EMAIL_INBOUND_SECRET` et les cinq `RELANCES_SMTP_*` / `RELANCES_EXPEDITEUR` **existent déjà**.
⚠️ `EMAIL_INBOUND_SECRET` doit avoir **la même valeur** que dans le script Gmail (geste 5).
⚠️ Les `RELANCES_SMTP_*` doivent être ceux d'un expéditeur de **ton domaine** vérifié (SPF/DKIM ; par ex. Brevo,
300 e-mails/jour gratuits). Si tu as changé de fournisseur, remplace les valeurs.

**À poser** :
| variable | quoi y mettre | sans elle |
|---|---|---|
| `AFFILIATION_IBAN_CLE` | 64 caractères hexadécimaux aléatoires (32 octets), créés une fois ; pas à pas dans `docs/passation/2026-12-23-affiliation.md` | les IBAN des créateurs ne peuvent pas être enregistrés (à poser avant d'appliquer la 072) |
| `EBAY_SIGNATURE_PRIVEE` et `EBAY_SIGNATURE_JWE` | la clé de signature eBay, créée une fois par une session avec un terminal (`node scripts/ebay-cle-signature.mjs`) — tu la colles toi-même | les vendeurs eBay de l'UE n'ont ni solde, ni versements, ni frais réels, ni remboursements |

**Facultatives** (le code a un repli sûr) : `SAUVEGARDE_CLE`, `VRM_COFFRE_CLE`, `FACTURE_LIEN_SECRET`,
`COMPTABLE_SECRET`, `AIDANT_SECRET`, `VRM_USAGE_SEL` (chacune : 32 caractères aléatoires ou plus ; sinon le serveur
dérive de la clé de service) ; `DISCORD_WEBHOOK_AIDE`, `DISCORD_WEBHOOK_MODERATION`, `VRM_DISCORD_AIDE` (Discord) ;
`VERCEL_TOKEN`, `SUPABASE_PAT` (écran technique de l'Administration) ; `BIENVENUE_MAILS=0` seulement pour **couper**
les e-mails de bienvenue ; `RELANCES_INSCRITS=1` pour allumer les e-mails aux inscrits.

**À supprimer (n'est plus lue)** : `STRIPE_PRICE_LOOKUP` (elle vaut encore l'ancienne clé `vrm_mensuel`). Ne pas poser
`STRIPE_PRIX_PRO` (VRM trouve le prix par `vrm_toutes_mensuel`).

### 3.3 Redeploy
Une variable n'est lue qu'au déploiement suivant : **Deployments** → le dernier de Production → **⋯** → **Redeploy**.

### Vérifier
`https://vrm.center/api/sante` répond ; l'Administration → **Ouvrir les paiements** ne dit plus « clé absente ».

---

## Geste 4 — Supabase (20 min)

Supabase → https://supabase.com/dashboard → le projet de VRM.

1. **Authentication** → **URL Configuration** :
   - **Site URL** : `https://vrm.center`
   - **Redirect URLs** : ajoute `https://vrm.center` et `https://vrm.center/**` → Save.
2. **Authentication** → **Emails** → **SMTP Settings** : **Enable custom SMTP** avec le même fournisseur que
   `RELANCES_SMTP_*` (hôte, port, utilisateur, mot de passe, expéditeur de ton domaine, nom « VRM ») → Save.
   Sans SMTP personnel, Supabase n'envoie que quelques e-mails par heure : les inscriptions de ce soir bloqueraient.
3. **Authentication** → **Sign In / Providers** → **Email** : **Confirm email** = **allumé** → Save.
   (Obligatoire aussi avant toute migration 016.)
4. **Les 12 modèles d'e-mails** : suis `docs/emails/supabase/LISEZMOI.md` (onglet **Templates** pour les 6 e-mails de
   compte, onglet **Security/Notifications** pour les 6 alertes ; pour chacun : le sujet, puis tout le fichier `.html`
   collé en mode « Source », **Save** ; allume l'interrupteur de chaque alerte).
5. **Alertes de consommation** : ⚙️ **Organization settings** → **Billing** → **Spend cap** : laisse-le **allumé** (pas
   de facture surprise) ; **Usage** : regarde l'égress et la base une fois par semaine. Dans
   **Account → Notifications** (ou Billing), garde les e-mails d'alerte d'usage allumés.

### Vérifier
Sur vrm.center, « Mot de passe oublié » avec ton adresse : l'e-mail arrive en quelques secondes, fond noir, « VRM.center »
en haut, bouton « Choisir un nouveau mot de passe » qui ramène sur vrm.center. Crée un compte d'essai : l'e-mail de
confirmation arrive, le lien te connecte.

---

## Geste 5 — Le script Gmail (15 min)

Le script fait suivre les e-mails Vinted à VRM (ventes, bordereaux, argent reçu).

1. Ouvre https://script.google.com **connecté avec la boîte collective de VRM** (celle que le script attend : il refuse
   tout autre compte).
2. Ouvre le projet existant (ou **Nouveau projet**). Sélectionne tout le code, supprime-le, colle **tout** le fichier
   `scripts/gmail-forwarder.gs` (sur GitHub : le fichier → **Raw** → tout copier). 💾 **Enregistrer**.
3. ⚙️ **Paramètres du projet** → **Propriétés du script** → **Ajouter** : nom `EMAIL_INBOUND_SECRET`, valeur = **la même**
   que sur Vercel.
   - Tu ne la connais plus ? Exécute la fonction `preparerCleReceptionVRM` (elle crée une clé dans les propriétés),
     copie-la depuis les propriétés et **remplace** `EMAIL_INBOUND_SECRET` sur Vercel par cette valeur, puis Redeploy.
4. En haut, choisis la fonction **`verifierInstallationVRM`** → **Exécuter** → autorise Google.
   Bon signe : le journal dit « Compte Gmail et réception VRM v2 vérifiés ».
5. Puis la fonction **`installerVRM`** → **Exécuter**. Bon signe : « Transfert VRM programmé toutes les minutes ».

### Vérifier
Après quelques minutes : dans Gmail, les e-mails Vinted reçoivent l'étiquette `vrm-confirme-v2` ; dans VRM, une vente
récente apparaît. Une erreur rouge dans le journal ⇒ copie-la à une session.

---

## Geste 6 — eBay (15 min)

### 6.1 La hausse du plafond d'appels (« Application Growth Check »)
À faire **avant** d'avoir des clients eBay (le plafond de départ, de l'ordre de 5 000 appels par jour, part vite).
1. https://developer.ebay.com → connecte-toi avec le compte développeur de VRM.
2. **My Account** → **Application Keysets**.
3. Sur le jeu **Production** : **Application Growth Check** (ou « API Call Limits » → « Request increase »).
4. Remplis : nom VRM, site `https://vrm.center`, usage « outil de gestion pour vendeurs particuliers et
   professionnels », appels estimés : 300 par vendeur actif et par jour.
5. Coche le respect de la politique des données et de la suppression de compte (déjà en place).
6. Envoie. eBay répond par e-mail sous quelques jours : donne la réponse à une session.

### 6.2 Les notifications
**Rien à activer dans l'espace développeur** : VRM inscrit lui-même son adresse chez eBay. Le seul geste : dans VRM,
**Réglages** → **eBay** → **En direct** → allumer « Prévenu tout de suite » sur ton compte eBay relié.
Vérifier : la ligne dit « Tout ce qu'eBay annonce, en secondes » ; à la prochaine vente ou offre, la notification
arrive en quelques secondes.
(Dans l'espace développeur, page **Alerts & Notifications** : l'adresse de suppression de compte
`https://vrm.center/api/ebay-deletion` doit rester « Compliant ». Si eBay la dit « Non Compliant », dis-le à une session.)

---

## Geste 7 — Le Chrome Web Store (1 h, puis l'examen de Google)

Tout est écrit : suis **`docs/web-store/LISEZMOI.md`** et, pour ce soir, **`docs/passation/2026-12-24-chrome-web-store.md`**
§4 (branche `claude/chrome-web-store-24dec`, textes à coller au §2, risques de refus au §1).

En résumé :
1. **Compte de test pour l'examinateur** (c'est toi qui le crées, rien d'inventé en base) : une adresse réservée à ça,
   « Créer un compte » sur vrm.center, mot de passe unique (12 caractères ou plus), confirme l'e-mail, lance l'essai de
   3 jours juste avant l'envoi, **ne relie aucun de tes comptes Vinted**. L'identifiant et le mot de passe vont
   **seulement** dans l'onglet « Instructions de test » de la console (jamais dans le dépôt).
2. Compte Google : validation en deux étapes allumée.
3. https://chrome.google.com/webstore/devconsole → payer 5 $ (une fois) → onglet **Compte** : e-mail de contact
   vérifié, statut commerçant (⚠️ nom, adresse, téléphone affichés publiquement).
4. **+ Nouvel élément** → le zip **`https://vrm.center/VRM-extension-webstore.zip`** (pas `VRM-extension.zip`).
5. Onglets Fiche, Pratiques de confidentialité, Instructions de test, Distribution (« Non répertoriée ») → **Envoyer
   pour examen**.

Vérifier : la console affiche « En attente d'examen ». Refus ⇒ copie le message exact de Google à une session.
Acceptée ⇒ donne l'adresse de la fiche à une session ; change le mot de passe du compte de test, garde le compte.

---

## Geste 8 — Les migrations de la base

Une migration ne s'applique **jamais** sans ton accord. Pour en appliquer une toi-même : Supabase → **SQL Editor** →
colle **tout** le fichier → **Run** → la dernière requête montre le résultat attendu.

| n° | ce qu'elle fait, en une phrase | état exact (vérifié ce soir) | ton geste |
|---|---|---|---|
| **075** (`075-prevues-ebay-cron.sql`, chantier finitions-ebay) | l'horloge du serveur qui publie à l'heure prévue les annonces eBay « Prévues » | pas en base ; le fichier n'est pas encore sur cette branche | **aucun** : une session l'appliquera après la mise en ligne de sa route |
| **066** (`066-droits-restants.sql`) | retire quatre droits en trop dans la base (déjà bloqués par la sécurité des lignes) et ferme par défaut les futures tables aux visiteurs — une ceinture en plus, aucune donnée touchée | pas appliquée | **à décider** (recommandé : oui, sans risque, rejouable) |
| **070** (`070-pannes-extension.sql`) | range les pannes de l'extension chez les clients, **anonymes** (fonction, version, type de panne), lues dans l'Administration, gardées 30 jours | pas appliquée ; accord de principe donné le 23 déc. « quand le pilotage de l'extension est en ligne » | **à décider** ; sans elle rien ne casse, l'Administration dit « migration 070 pas appliquée » |
| **072** (`072-affiliation.sql`) | ajoute l'affiliation : codes créateurs, sous-codes, clics comptés par jour, candidatures, IBAN **chiffré** | pas appliquée ; « j'accepte tout » donné le 23 déc. pour l'appliquer juste avant l'ouverture | **à décider** ; poser d'abord `AFFILIATION_IBAN_CLE` sur Vercel (geste 3) |
| **016** (`016-equipe.sql`) | le mode équipe : un aide invité voit et imprime les colis à expédier et les codes de retrait, sans aucun montant | pas appliquée | **à décider** ; ⚠️ seulement **après** avoir allumé « Confirm email » (geste 4.3) ; pas à pas : `docs/passation/2026-11-11-equipe-pret.md` §4 |

Pour mémoire, d'autres fichiers attendent aussi (pas demandés ce soir) : 062 (mesure d'usage de l'Administration),
069 (partenaires créateurs), 076 (les flux hors offre ne s'écrivent pas à 9,99 €). Déjà appliquées : 063, 067, 068, 074.

---

## Geste 9 — Ouvrir la vente (le dernier, quand tout le reste est ✓)

Aujourd'hui `abonnement_obligatoire` = **0** : tout le monde garde tout, gratuitement. Le jour où tu veux que le Gratuit
et ses limites s'appliquent (et que les offres payantes aient un sens) :
Supabase → **SQL Editor** → colle
`update public.vrm_reglages set valeur = '1' where cle = 'abonnement_obligatoire';` → **Run**.

Vérifier : avec un compte d'essai au Gratuit, VRM est en aperçu (flouté) et Réglages → Abonnement montre les limites
(« 0/2 aujourd'hui » pour les offres acceptées seules). Revenir en arrière : la même ligne avec `'0'`.

---

## La liste courte (à cocher)

1. ☐ Mentions légales relues ; médiateur à désigner (`editeur.js`, `contact.js`)
2. ☐ Stripe : 6 prix, 3 coupons, anciens archivés, CGV, portail, webhook 12 événements, clé réelle, compte activé,
   « Ouvrir les paiements » tout ✓, paiement réel + remboursement
3. ☐ Vercel : (déjà Pro) poser `AFFILIATION_IBAN_CLE` et la signature eBay, supprimer `STRIPE_PRICE_LOOKUP`, Redeploy
4. ☐ Supabase : Site URL, Redirect URLs, SMTP, Confirm email, 12 modèles, spend cap
5. ☐ Script Gmail recollé, même `EMAIL_INBOUND_SECRET`, `verifierInstallationVRM` puis `installerVRM`
6. ☐ eBay : Growth Check envoyé ; « En direct » allumé dans VRM
7. ☐ Compte de test examinateur, puis envoi au Chrome Web Store
8. ☐ Migrations : 075 par une session ; décider 066, 070, 072, 016
9. ☐ `abonnement_obligatoire` à 1 le jour de l'ouverture
