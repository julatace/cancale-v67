# VRM sur Google Play — Trusted Web Activity (24 déc. 2026, proposition 83)

> Une TWA est une coquille Android qui ouvre https://vrm.center en plein écran, sans barre d'adresse, avec le
> moteur de Chrome du téléphone. **Le code reste celui du site** : chaque déploiement de `main` met l'app Play
> à jour sans nouvelle version Play. Un nouveau paquet Play n'est utile que pour changer l'icône, le nom ou
> la coquille.

## 0. ⚠️ À trancher AVANT d'envoyer : le paiement dans l'app Play

Règle Google Play (« Paiements ») : une app distribuée par Play qui **vend un service numérique** (l'abonnement
VRM en est un) doit passer par la **facturation Google Play**, ou par la « facturation alternative » ouverte
aux utilisateurs de l'Espace économique européen (inscription au programme, commission réduite mais pas nulle).
Le paiement Stripe de VRM, tel quel dans la TWA, **expose à un refus ou à un retrait**.

Trois voies, à choisir par Julien :

| voie | ce que ça demande | avis |
|---|---|---|
| **A. App « consultation »** (comme Netflix, Spotify) | dans la TWA, ne montrer **aucun** bouton, prix ni lien de paiement ; l'abonnement se prend sur vrm.center dans un navigateur | **conseillée** : aucune commission, aucun code Stripe touché ; un changement d'app : reconnaître la TWA (adresse de départ `/?source=twa` ou `document.referrer` qui commence par `android-app://center.vrm.twa`) et cacher les écrans d'achat — **pas fait ici**, c'est un chantier de l'app |
| B. Facturation alternative EEE | inscription Play Console, écran de choix imposé par Google, déclaration mensuelle des ventes, commission Google réduite | lourd pour un seul vendeur |
| C. Facturation Google Play | API Digital Goods + Payment Request dans la TWA, produits recréés dans Play, double système d'abonnement à tenir avec Stripe | le plus lourd |

Tant que la voie A n'est pas codée, ne pas passer la fiche en **production** (le test fermé reste possible).

## 1. Ce qui est prêt dans le dépôt

- `public/.well-known/assetlinks.json` → servi à https://vrm.center/.well-known/assetlinks.json au prochain
  déploiement de `main`. Il relie le site au paquet Android **`center.vrm.twa`** ; il contient **deux
  emplacements** à remplacer par les empreintes SHA-256 (format `AB:CD:…`, 32 paires) :
  1. la **clé de signature d'application** de Google Play (Play Console → l'app → *Test et publication* →
     *Intégrité de l'app* → *Signature d'application* → « Empreinte du certificat SHA-256 ») ;
  2. la **clé d'importation** de Julien (celle que PWABuilder fabrique et que Julien garde ; même écran,
     « Certificat de la clé d'importation »), utile pour essayer le paquet avant Play.
  Tant que ce sont les textes d'emplacement, Android ouvre l'app **avec une barre d'adresse** (pas plein
  écran) : rien ne casse, c'est seulement moins beau.
  Vérifier après déploiement :
  `https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://vrm.center&relation=delegate_permission/common.handle_all_urls`
- `vercel.json` n'a aucune réécriture « tout vers index.html » : le fichier est servi tel quel, en JSON.

## 2. Le manifeste web (`public/manifest.webmanifest`), relu le 24 déc.

| point | état |
|---|---|
| `name`, `short_name`, `description`, `lang` | ✅ |
| `id` `/`, `start_url` `/`, `scope` `/`, `display` `standalone` | ✅ |
| icônes 48 → 512 « any » + 192 et 512 « maskable » (fichiers présents dans `public/`) | ✅ (Play exige 512 × 512) |
| `theme_color` / `background_color` `#0B0B0D` | ✅ (la balise `theme-color` d'`index.html` dit `#22262B` : la barre d'état change de teinte au chargement — détail) |
| service worker `public/sw.js` | ✅ (installable, hors ligne) |
| `orientation: "portrait"` | ⚠️ la TWA sera **bloquée en portrait**, tablettes et Chromebook compris. Dans PWABuilder, choisir « par défaut » si l'app doit tourner. |
| `screenshots` absent | ⚠️ PWABuilder l'annonce en avertissement ; sans effet sur Play (les captures Play se posent dans la console) |
| `share_target` | ✅ repris par la TWA (VRM apparaît dans « Partager » d'Android) — à essayer |

Aucune modification n'était nécessaire pour fabriquer le paquet.

## 3. Marche à suivre pour Julien

### 3.1 Compte développeur Google Play (≈ 30 min + vérification d'identité, 1 à 3 jours)
1. https://play.google.com/console/signup avec le compte Google qui gardera l'app à vie.
2. Type de compte :
   - **Personnel** : 25 $ une fois, pièce d'identité. ⚠️ Un compte personnel neuf doit faire un **test fermé
     avec au moins 12 testeurs inscrits pendant 14 jours d'affilée** avant d'avoir le droit de publier en
     production.
   - **Organisation** (micro-entreprise acceptée) : 25 $, **numéro D-U-N-S** (gratuit, demande sur le site de
     Dun & Bradstreet, quelques jours) ; pas de règle des 12 testeurs. Conseillé si le D-U-N-S s'obtient.
3. Adresse e-mail et téléphone de contact vérifiés ; l'adresse e-mail de contact est publique sur la fiche.

### 3.2 Fabriquer le paquet avec PWABuilder (≈ 15 min, rien à installer)
1. https://www.pwabuilder.com → saisir `https://vrm.center` → « Package for stores » → **Android** →
   « Generate Package » → **Options** :
   - Package ID : **`center.vrm.twa`** (doit être celui d'`assetlinks.json` ; définitif une fois sur Play) ;
   - App name `VRM`, Launcher name `VRM` ; version `1.0.0`, version code `1` ;
   - Host `vrm.center`, Start URL `/?source=twa` (permet à l'app de se savoir dans la TWA, voir §0 voie A) ;
   - Display `standalone` ; Orientation : `default` (ou `portrait` si on garde le portrait) ;
   - Notification delegation : **activée** (les notifications push de VRM passent par Chrome) ;
   - Signing key : **« Create new »** — remplir nom, organisation, pays FR, et un mot de passe **à garder**.
2. Télécharger le zip. Il contient : `app-release-bundle.aab` (à envoyer à Play), `app-release-signed.apk`
   (à essayer sur un téléphone), **`signing.keystore` + `signing-key-info.txt`** et un `assetlinks.json`.
3. ⚠️ **La clé (`signing.keystore`) et son mot de passe** : les ranger hors du dépôt (gestionnaire de mots de
   passe + une copie sur une clé USB). Ne jamais les committer (dépôt PUBLIC), ne jamais les coller dans une
   session Claude. Avec la « signature d'application par Google Play » (par défaut), une clé d'importation
   perdue se remplace par le support de Google ; mais c'est long.
4. Ouvrir le `assetlinks.json` du zip, copier l'empreinte, la coller à la place de
   `EMPREINTE_SHA256_CLE_D_IMPORT_DE_JULIEN_A_COLLER_ICI` dans `public/.well-known/assetlinks.json` (ou me la
   donner : une empreinte est publique, ce n'est pas un secret).

### 3.3 Créer l'app dans Play Console
1. « Créer une application » → nom `VRM`, langue par défaut Français, **Application**, **Gratuite**.
2. *Test et publication* → *Tests* → **Test fermé** → créer une version → envoyer `app-release-bundle.aab`.
3. *Intégrité de l'app* → copier l'empreinte SHA-256 de la **clé de signature d'application** → la poser à la
   place de `EMPREINTE_SHA256_CLE_DE_SIGNATURE_GOOGLE_PLAY_A_COLLER_ICI`, déployer `main`.
4. Ajouter les testeurs (liste d'e-mails Google) ; compte personnel : 12 testeurs, 14 jours.

### 3.4 La fiche Play (*Croissance* → *Fiche principale*)
| champ | valeur |
|---|---|
| Nom (30 car.) | `VRM — outil du revendeur` |
| Description courte (80 car.) | `Ventes Vinted, colis, numéros de rangement et compta au même endroit.` |
| Description longue (4 000 car.) | partir de la description de `docs/web-store/fiche-fr.md` (sans les phrases sur l'extension) ; dire « Il faut un compte VRM » |
| Icône | 512 × 512 PNG, 32 bits : `public/vrm-icon-v5-512.png` |
| Image de présentation | 1024 × 500 PNG/JPG — **à faire** (recadrer `docs/boutiques/visuels/tuile-1400x560.png`) |
| Captures téléphone | 2 à 8, rapport 9:16 ou 16:9, côté 320 à 3 840 px — **à faire** : captures du **mode exemple** (données inventées) à 1080 × 1920 ; jamais de vraies données |
| Captures tablette 7" / 10" | facultatives ; à faire seulement si l'orientation est libérée |
| Catégorie | **Professionnel** (Business) ou Productivité |
| Coordonnées | e-mail de `src/contact.js`, site https://vrm.center, politique https://vrm.center/legal/confidentialite.html |

### 3.5 Classification du contenu (questionnaire IARC)
Catégorie « Utilitaire, productivité, communication ou autre ». Réponses : pas de violence, pas de contenu
sexuel, pas de jeux d'argent, pas d'achat de contenu numérique **dans l'app si voie A**, **oui** aux
« interactions entre utilisateurs » seulement si la Communauté / Discord est accessible dans l'app (elle l'est :
répondre oui, avec modération). Résultat attendu : **PEGI 3 / Tout public** (ou PEGI 12 à cause des échanges
entre utilisateurs).

### 3.6 Public cible
18 ans et plus (VRM demande la majorité à l'inscription) ⇒ pas de règles « Familles ».

### 3.7 Sécurité des données (*Data safety*)
Collecte : **oui**. Chiffrement en transit : **oui** (HTTPS partout). Suppression : **oui**, URL à donner :
`https://vrm.center/aide/questions#q-faq-supprimer` (Paramètres → Mon compte → SUPPRIMER ; 30 jours puis
effacement, factures gardées par obligation légale) + l'e-mail de contact pour qui n'a plus accès.

| type de données (libellé Play) | collecté | partagé | facultatif ? | pourquoi |
|---|---|---|---|---|
| Informations personnelles → Adresse e-mail | oui | non | obligatoire | Gestion du compte, communications |
| Informations personnelles → Nom | oui | non | facultatif | Fonctionnement (prénom, factures Pro) |
| Informations personnelles → Adresse | oui | non | obligatoire pour payer | Facturation (adresse de facturation Stripe) |
| Informations personnelles → Autres infos (pseudos des comptes de revente, acheteurs sur les commandes) | oui | non | obligatoire | Fonctionnement de l'app |
| Informations financières → Historique d'achats (ventes, achats, montants) | oui | non | obligatoire | Fonctionnement de l'app |
| Informations financières → Infos de paiement | **non** : la carte est saisie chez Stripe, VRM ne la reçoit pas | — | — | — |
| Messages → Autres messages intégrés (conversations de vente lues par l'extension, e-mails transférés) | oui | non | facultatif | Fonctionnement de l'app |
| Photos et vidéos → Photos | oui | non | facultatif | Fonctionnement (photos d'articles) |
| Fichiers et documents (bordereaux PDF) | oui | non | facultatif | Fonctionnement de l'app |
| Activité dans l'app → Interactions | oui | non | obligatoire | Fonctionnement, sécurité (journaux) |
| Infos sur l'appli et performances → Journaux de plantage, Diagnostics | oui | non | obligatoire | Analyse, correction de pannes |
| Identifiants de l'appareil → jeton de notification push | oui | non | facultatif | Notifications |
| Position → Position approximative (ville, et coordonnées si le vendeur rejoint la carte de la Communauté : `vrm_communaute_rejoindre` reçoit `p_lat`/`p_lon`) | oui | non (visible des autres membres seulement à SON choix) | facultatif | Fonctionnalités de l'app (Communauté) — à vérifier : arrondi ou exact ? |

« Partagé » = non : Stripe, Supabase, Vercel, le service d'e-mail sont des **sous-traitants** agissant pour
VRM, ce que Play ne compte pas comme un partage. ⚠️ Relire ce tableau avec
`public/legal/confidentialite.html` le jour du dépôt : la fiche Play doit dire la même chose que la politique.

### 3.8 Autres déclarations de la console
- Annonces : **non** (aucune publicité).
- Accès à l'app : **oui, restreint** → donner un compte de démonstration (le compte du mode exemple, sans
  vraies données) et la marche : se connecter, ouvrir « Ma journée ».
- Applications gouvernementales / financières / santé : non. (VRM aide à la compta mais ne tient pas d'argent.)
- Pays : France d'abord (ou EEE), comme l'abonnement.

### 3.9 Après validation
- Me donner l'adresse de la fiche Play : l'app peut proposer « Installer depuis Google Play » sur Android au
  lieu de l'ajout à l'écran d'accueil (chantier de l'app, pas fait).
- Les mises à jour du site arrivent seules ; refaire un paquet seulement pour le nom, l'icône ou la coquille
  (version code + 1, **même clé**, même Package ID).
