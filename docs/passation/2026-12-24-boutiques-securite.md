# 24 déc. 2026 — Boutiques (Firefox, Google Play) et gestes de sécurité (propositions 73, 83, 63, 85, 87)

Branche `claude/boutiques-24dec` (depuis `claude/train-app-7-23dec`). **Aucun code de l'app ni de
l'extension modifié** : des documents, et un fichier public (`assetlinks.json`). Aucune écriture en base.

| # | quoi | état | fichier |
|---|---|---|---|
| 73 | Extension sur Firefox Add-ons (Firefox, Firefox Android ; Samsung via Firefox) | paquet fabriqué et audité ✅ ; fiche FR + EN + notes au relecteur prêtes ; chargement dans un vrai Firefox **pas vérifié** (ni Firefox ni web-ext ici) | `docs/boutiques/firefox-amo.md` (+ `firefox.md`, inchangé) |
| 83 | VRM sur Google Play (TWA) | `assetlinks.json` posé avec 2 emplacements d'empreinte ; manifeste relu, rien à changer ; ⚠️ **règle de paiement Play à trancher avant la production** | `public/.well-known/assetlinks.json`, `docs/boutiques/google-play.md` |
| 63 | Apple Pay, Google Pay, PayPal, SEPA chez Stripe | **aucune ligne de code à changer** : le code ne fixe pas `payment_method_types` | §3 ci-dessous |
| 85 | Mots de passe fuités refusés, longueur minimale | pas à pas prêt ; l'app exige déjà 10 signes + lettres et chiffres | §4 |
| 87 | Test d'intrusion extérieur | périmètre et règles prêts, sans aucun secret | `docs/securite/test-intrusion-perimetre.md` |

---

## 1. Proposition 73 — Firefox Add-ons

**Vérifié le 24 déc.** (`node scripts/paquets-boutiques.cjs` puis `node scripts/audit-paquets-boutiques.cjs`) :
`dist/boutiques/VRM-5.799.0-firefox.zip` (3,3 Mo, 67 fichiers) ; audit **tout vert** (37 contrôles :
même code que le zip servi octet pour octet, `gecko.id` `vrm@vrm.center`, `data_collection_permissions`,
page de fond, chaque autorisation justifiée). En plus, à la main sur le zip dézippé : manifeste lisible, les
44 fichiers qu'il référence sont présents, les 67 `.js` passent `node --check`, les 5 `_locales` se lisent.
**Pas vérifié** : le chargement dans un vrai Firefox (aucun Firefox ni `web-ext` sur la machine, consigne de
ne rien installer de lourd).

**Ce qui manquerait (code, laissé à l'autre train)** — détail `firefox-amo.md` §E :
1. `offscreen` et `power` restent dans le manifeste Firefox, qui ne les connaît pas ⇒ avertissements du
   validateur (pas bloquant). Les retirer dans `manifesteFirefox` (`scripts/zip-extension.cjs`).
2. `audit-paquets-boutiques` §F ne contrôle pas `optional_host_permissions` : `souk.to` n'est justifié dans
   aucune fiche (Chrome compris, sauf `docs/web-store/fiche-*.md`) ; `firefox.md` ignorait kops / v-tools.
   Les notes de `firefox-amo.md` §D les justifient.
3. `firefox.md` §3 et §5 disaient « code non minifié » : faux pour `pdf-lib.min.js` (bibliothèque tierce
   inchangée, 1.17.1). Réponse « Non » au code source quand même valable, si la note au relecteur cite la
   bibliothèque et son adresse officielle (fait dans `firefox-amo.md` §D).
4. Firefox Android n'a ni `downloads` ni `contextMenus` : appels gardés dans le code, jamais essayés sur un
   téléphone.

**Gestes de Julien (≈ 30 min)**
1. Préalable commun à toutes les boutiques : `public/legal/editeur.js` et `src/contact.js` remplis.
2. https://addons.mozilla.org/developers/ → se connecter (compte Mozilla gratuit, double vérification
   demandée) → accepter l'accord des développeurs.
3. Sur un ordinateur : `node scripts/paquets-boutiques.cjs` (ou me le demander) → `VRM-<version>-firefox.zip`.
   Facultatif : Firefox → `about:debugging` → « Ce Firefox » → « Charger un module temporaire » → choisir
   `manifest.json` du zip dézippé → ouvrir vinted.fr, vérifier que le logo VRM apparaît.
4. « Soumettre un nouveau module » → **Sur ce site** → envoyer le zip → cocher **Firefox** et **Firefox pour
   Android** → code source : **Non**.
5. Coller la fiche française (`firefox-amo.md` §B), puis « Gérer les langues » → English → §C ; catégories,
   licence, politique, « Nécessite un paiement » ✅ (`firefox-amo.md` §A).
6. Coller les notes au relecteur (§D, en anglais). Envoyer. Délai de relecture : de quelques heures à
   quelques jours.
7. Une fois publiée : me donner l'adresse `https://addons.mozilla.org/fr/firefox/addon/vrm/` → je la pose
   dans `LIENS_BOUTIQUES.firefox`.
8. Samsung : installer **Firefox** depuis le Play Store, puis l'extension depuis AMO (Samsung Internet
   n'installe pas depuis AMO).

## 2. Proposition 83 — Google Play (Trusted Web Activity)

Tout est dans `docs/boutiques/google-play.md`. L'essentiel :
- ⚠️⚠️ **Règle des paiements de Google Play** : une app Play qui vend un abonnement numérique doit passer
  par la facturation Google (ou la facturation alternative de l'EEE). Le paiement Stripe montré tel quel dans
  la TWA expose à un refus. Voie conseillée : **app « consultation »** — dans la TWA, aucun bouton, prix ni
  lien de paiement (l'abonnement se prend sur vrm.center). Ça demande un chantier dans l'app (reconnaître
  la TWA par `/?source=twa`, cacher les écrans d'achat) : **pas fait**. Décision de Julien attendue.
- `public/.well-known/assetlinks.json` : paquet **`center.vrm.twa`**, deux emplacements
  (`EMPREINTE_SHA256_CLE_DE_SIGNATURE_GOOGLE_PLAY_A_COLLER_ICI`, `EMPREINTE_SHA256_CLE_D_IMPORT_DE_JULIEN_A_COLLER_ICI`).
  Une empreinte n'est pas un secret : Julien peut me la donner. **Aucune clé générée ici.**
- Manifeste web : conforme (icônes 512 et maskable, `id`, `scope`, `standalone`, service worker). Remarques
  sans blocage : `orientation: portrait` verrouille aussi les tablettes ; pas de `screenshots`.
- Compte développeur : 25 $ ; un compte **personnel** neuf doit faire **12 testeurs pendant 14 jours** en
  test fermé avant la production ; un compte **organisation** (D-U-N-S gratuit) en est dispensé.
- Fiche, classification IARC, public 18+, sécurité des données (tableau prêt, à relire avec
  `public/legal/confidentialite.html`), URL de suppression du compte : dans le document.

## 3. Proposition 63 — Apple Pay, Google Pay, PayPal, SEPA dans Stripe

**Ce que dit le code** (`api/compte.js`, création de la session de paiement, ~l. 1360-1395) : `mode:
'subscription'`, `line_items`, `consent_collection`, `billing_address_collection: 'required'`,
`tax_id_collection`… et **ni `payment_method_types`, ni `payment_method_configuration`**. Stripe Checkout
propose donc **les moyens de paiement allumés dans le tableau de bord** (« moyens de paiement dynamiques »).
Recherche dans tout `api/` et `src/` : aucun `payment_method_types`, aucun `'card'` imposé à la création d'un
paiement. ⇒ **Rien à changer dans le code** : c'est un geste dans Stripe.

**Pas à pas (≈ 10 min, mode test d'abord)**
1. https://dashboard.stripe.com → basculer en **mode test** (en haut à droite).
2. **Paramètres** (roue) → **Paiements** → **Moyens de paiement** → configuration par défaut
   (« Default » / celle de la plateforme).
3. **Cartes** : allumé (déjà). Dans la même section, **Apple Pay** et **Google Pay** : « Activer ». Avec la
   page de paiement hébergée par Stripe (ce qu'utilise VRM), **aucun domaine à vérifier**.
4. **Prélèvement SEPA** : « Activer ». Stripe affiche lui-même le texte du mandat sur la page de paiement.
   Paramètres → **E-mails clients** : laisser allumé l'avis de prélèvement SEPA à venir (obligatoire).
5. **PayPal** : « Activer » → suivre la liaison au compte PayPal professionnel (ou en créer un) → demander
   l'option **paiements récurrents** (nécessaire pour un abonnement ; PayPal peut demander quelques jours).
6. Essayer : dans VRM (en test), « S'abonner » → la page Stripe doit montrer Carte, SEPA, PayPal, et Apple
   Pay sur Safari / Google Pay sur Chrome (seulement si le téléphone ou le navigateur a un portefeuille).
   Cartes / IBAN de test : https://docs.stripe.com/testing.
7. Refaire les étapes 2 à 5 en **mode réel**.

**Effets à connaître (code, pas changé ici)**
- **SEPA est différé** : le prélèvement se confirme en plusieurs jours ouvrés. Un échec arrive plus tard
  (`invoice.payment_failed`, déjà traité : e-mail du jour J, statut par `customer.subscription.updated`).
  Un prélèvement SEPA peut être contesté pendant 8 semaines sans motif : il arrive par les événements de
  litige, déjà branchés (`EVENEMENTS_ANNULATION`).
- **Parrainage « pas soi-même »** (`api/_lib/parrainage.js`, `empreintesCartes`) : la comparaison ne lit que
  les **cartes** (`type: 'card'`). Apple Pay et Google Pay sont des cartes (couverts) ; **SEPA et PayPal
  échappent à la vérification** (un même IBAN des deux côtés n'est pas vu). À corriger par un train de code :
  ajouter `sepa_debit.fingerprint` (et l'e-mail du payeur PayPal) à la comparaison.
- **Écran Factures** : `carteLisible` (`api/compte.js`) ne sait décrire qu'une carte ; un abonné SEPA ou
  PayPal verra « — » à la place du moyen de paiement. Rien ne casse.

## 4. Proposition 85 — mots de passe dans Supabase

**État** : l'app exige déjà **10 signes, lettres ET chiffres** et refuse une petite liste de mots de passe
courants (`src/auth/regleMotDePasse.js`, `MDP_MIN = 10`) ; la phrase d'erreur de Supabase pour un mot de
passe fuité (« Password is known to be weak… ») est déjà traduite (`erreurAuthLisible` → `cx.mdp.faible`).
Mais ce contrôle dans le navigateur n'est qu'un confort : **la barrière doit être chez Supabase**. Le
conseiller de sécurité de Supabase (lu le 24 déc.) ne signale pas la protection des mots de passe fuités
comme éteinte — ce n'est pas une preuve qu'elle soit allumée : regarder l'écran.

**Pas à pas (≈ 5 min)**
1. https://supabase.com/dashboard → le projet VRM → **Authentication**.
2. **Sign In / Providers** (ou *Providers*) → **Email** :
   - **Minimum password length** : `10` (doit rester égal à `MDP_MIN`, sinon l'écran et le serveur ne disent
     pas la même chose) ;
   - **Password requirements** : « Letters and digits » (lettres et chiffres) ;
   - **Secure password change** : allumé ;
   - « Save ».
3. **Prevent use of leaked passwords** (même écran ou *Attack Protection*, selon la version du tableau de
   bord) : allumer → « Save ». ⚠️ Supabase la réserve à l'**offre Pro** (25 $/mois) : sur l'offre gratuite
   l'interrupteur est grisé. Décision de Julien ; sans elle, la petite liste de l'app reste.
4. Vérifier : créer un compte avec `Password1234` (sur une adresse jetable, puis le supprimer) ⇒ refus.
5. Variante sans clics : `node scripts/configurer-auth-production.mjs --securite` (aperçu), puis
   `--securite --appliquer` (et `--pro` si l'offre Pro est prise), avec `SUPABASE_ACCESS_TOKEN` posé dans SON
   terminal — jamais collé dans une session.

Les comptes existants ne sont pas touchés : la règle s'applique au prochain changement de mot de passe.

## 5. Proposition 87 — test d'intrusion extérieur

`docs/securite/test-intrusion-perimetre.md` : environnement de **recette** séparé (jamais la base de
production : règle « aucune donnée de test en production »), périmètre (authentification, RLS, 53 fonctions
RPC `SECURITY DEFINER` signalées par le conseiller de Supabase, fonctions `api/`, liens partagés, mode équipe,
abonnement, XSS, extension, e-mails entrants), hors périmètre (sites tiers, déni de service, production
active, ingénierie sociale), règles (faille critique signalée sous 24 h), ce qui est remis à part, rapport
attendu, lettre d'autorisation à signer.

**Gestes de Julien** : créer le projet Supabase de recette (gratuit, 2 projets permis) et me demander d'y
passer les migrations ; choisir un prestataire (3 à 5 jours de test applicatif) ; signer la lettre (§8) ;
remettre les accès de test par un canal privé ; révoquer à la fin.

---

## Gestes de Julien, dans l'ordre
1. Remplir `public/legal/editeur.js` + `src/contact.js` (préalable à toutes les boutiques).
2. **Stripe** : allumer Apple Pay, Google Pay, SEPA, PayPal (récurrent) — test puis réel (§3).
3. **Supabase** : longueur 10, lettres et chiffres ; décider de l'offre Pro pour les mots de passe fuités (§4).
4. **Firefox** : compte AMO, envoyer le zip, coller `firefox-amo.md`, puis me donner l'adresse (§1).
5. **Google Play** : décider de la règle de paiement (voie A conseillée) ; compte (25 $, D-U-N-S si
   organisation) ; PWABuilder avec `center.vrm.twa` ; **garder la clé** hors du dépôt ; me donner les deux
   empreintes SHA-256 ; test fermé (§2).
6. **Test d'intrusion** : recette, prestataire, lettre signée (§5).
