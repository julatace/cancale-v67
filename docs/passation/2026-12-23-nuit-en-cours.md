# Nuit du 23 au 24 déc. 2026 — tout ce qui est en cours, et tout ce qui manque

État relevé à **23 h 10 UTC le 23 déc.** (`git fetch` + PR ouvertes). Les sessions et leurs agents meurent avec la
session : **rien n'est perdu** (tout est poussé sur des branches `claude/…`), mais personne ne fera avancer ces branches
tout seul. Reprendre ici, branche par branche.

À lire avec `2026-12-23-demandes-julien.md` (toutes ses demandes des 21–23 déc., rangées par thème, avec leur état).

## 0. En dix lignes

1. **Production** : https://vrm.center, extension servie **5.780.0** (train ext 16). Vérifier : `curl https://vrm.center/api/sante`.
2. **Julien, 23 h 01** : « Si tu peux, mets tout en ligne ; au pire je te redirai demain ce que je vais modifier. »
3. **eBay s'ouvre aux clients le 24 déc.** (« il faut qu'eBay arrive demain, c'est impératif »). Essai réel sur SON compte
   eBay le 24 au matin.
4. **Ordre de mise en ligne voulu** : #2417 (train ext 17) → #2415 (train app 6) → #2418 (train app 7) → train ext 18.
5. Trois trains ouverts, aucun fusionné ; un quatrième (ext 18) à assembler à partir de sept branches (5.791 → 5.798).
6. Migrations : **063 et 068 appliquées** (par Julien, 23 déc.) ; 066, 067, 069, 070, 072, 073 (×2 !), 074, 075 pas appliquées.
7. Deux migrations portent le numéro **073** sur deux branches différentes : à renuméroter avant toute application.
8. Les gestes de Julien (Stripe réel, infos légales, Web Store…) bloquent l'arrivée des premiers clients payants.
9. Ne jamais refaire : suggestions « où / quand ça se vend le mieux », « achat + 10 % », le mot « paire » dans un texte visible.
10. Dépôt PUBLIC : aucune donnée réelle, aucune clé, aucune capture de Julien dans les commits.

---

## 1. Les trains (méthode : `2026-12-21-passation-generale.md` §1)

Un train réunit des branches prêtes par de VRAIS `git merge` (jamais `-s ours`), passe la CI une fois, puis fusionne.
Deux trains à la fois au plus (app, extension). Le premier vert fusionne ; l'autre fait **un** vrai `git merge origin/main`.
Pousser `[skip ci]` tant qu'une branche n'est pas prête. Après chaque fusion d'extension : extraire de `origin/main:public/`
les trois zips (`VRM-extension.zip`, `VRM-extension-webstore.zip`, `VRM-Orion-dossier.zip`) et les donner à Julien avec le geste.

| ordre | PR | branche | tête (23 h 10) | contenu | ce qui reste |
|---|---|---|---|---|---|
| 1 | **#2417** | `claude/train-ext-17-23dec` | `55a84d87b7` | extension **5.790.0** : 5.779 mesurer et protéger, 5.782 qualité des annonces, 5.783 accueil/réponses/lots/vacances, 5.785 tous les bots, 5.786 « En vérification par Vinted » + brouillons, zip Web Store | **8 contrôles rouges** à la dernière CI ; un agent poussait ses correctifs (zip Web Store périmé, alerte d'arrêt à l'horloge des notifications, pause-vacances, budget de vitesse allégé **sans relever aucun plafond**). Relancer la CI, regarder les rouges un par un. Branche annexe : `claude/train-ext-17-23dec-attente` (`b85e2ed6b9`), contenue dans la tête. |
| 2 | **#2415** | `claude/train-app-6-23dec` | `4263bc13ee` | offres 9,99/19,99/24,99, IA une règle, ticket de caisse, saisie en série, filigrane reconnu, achats IA, guides, « premier résultat », audit légal, créateurs, compta allégée… (les docs du 22 déc. hors `main`) | attend #2417 pour son contrôle X3 ; puis `git merge origin/main` et CI |
| 3 | **#2418** (brouillon) | `claude/train-app-7-23dec` | `7dc8d4ad03` | contient #2415 + offres-v3, lancement, chasse aux bugs, 8 lots eBay (bases, complet, huit, parité, innov, publier-ia, gestion, international), argent-analyses, affiliation, messages complets, voir comme, pause et prix gelé, accueil-parcours, ext-pilotage (070), a-distance-serveur | **bancs eBay en cours** (un intendant les faisait tourner) ; voir §3 pour les branches à y ajouter avant fusion |
| 4 | à créer | « train ext 18 » | — | 5.791 → 5.798, voir §2 | à assembler après la fusion de #2417 |

⚠️ Machine partagée et saturée le 23 au soir : les bancs passaient par des voies réservées (`banc2.lock` pour l'extension,
`banc3.lock` pour l'auditeur qualité). Si le scratchpad a été vidé, recréer un petit script à créneaux `flock`.

## 2. Le train ext 18 (à assembler, extension 5.791 → 5.798)

Chaque branche a monté SA version ; le train garde une seule version finale au-dessus de 5.790 et refait les zips
(une version publiée ne change jamais de contenu ; `audit-extension-zip`, `_versions-publiees.cjs`). **Aucune ne contient
le train ext 17** : chacune fera un vrai `git merge` du train (ou de `main` une fois #2417 fusionnée).

| version | branche | tête | contenu | reste |
|---|---|---|---|---|
| 5.791 | `claude/ext-bravo-bilan-23dec` | `b278d73431` | « Ta semaine avec VRM » le lundi (avec le chiffre de la semaine, exception voulue), « Bravo pour ta vente », **« Ce que VRM a fait seul »** (notification des offres acceptées/refusées/contre-offres/réponses auto, fins de séries de republication, baisses par règle, moteur eBay) ; contient aussi ext-accueil, ext-bots, en-verification, ext-mesure, ext-qualite | rien de connu ; à faire passer dans le train |
| 5.792 | `claude/ext-autonome-23dec` | `c6e134f2eb` | panneau autonome (places des comptes, prix mini des favoris, envoi depuis l'ordinateur pour Orion, « À distance » à 9,99 €) ; migrations **073-tiers-comptes-relies** et **074-plafonds-role-appelant** | Julien doit trancher les « drapeaux sous 19,99 € » (ce que l'extension envoie à VRM à Gratuit et 9,99 €) et la 074 ; côté serveur, `claude/a-distance-serveur-23dec` est déjà dans le train app 7 |
| 5.793 | `claude/ext-lbcvc-optionnel-23dec` | `ea0556424f` | accès Leboncoin et Vestiaire facultatifs, robot « J'arrive bientôt » | un rouge hérité (`extension-leboncoin-installee`), dit dans sa passation |
| 5.794 | `claude/arret-fantome-23dec` | `71891f01b1` | l'« arrêt » posé par un vieux navigateur muet se voit enfin (jour, appareil) et se lève d'un toucher ; la sonde ne crie plus « Vinted a changé » sur une adresse morte | geste de Julien après installation : toucher « Gestes automatiques » ou « Reprendre partout » |
| 5.796 | `claude/essentiel-leger-23dec` | `1cb2ee94e0` | 9,99 € « Essentiel » léger : Stock fermé, flux hors offre non envoyés, « Où est mon numéro », 10 annonces IA offertes ; migration **073-flux-legers** | ⚠️ son 073 entre en collision avec celui d'ext-autonome ; aucun des deux n'est appliqué |
| 5.797 | `claude/sans-achat-10-23dec` | `a757cf53ec` | plus aucun plancher « achat + 10 % » : prix de RÉFÉRENCE côté serveur, SA règle générale partout (favoris, offres eBay, à distance, actions groupées, Vinted → eBay) | **retirer aussi le plancher interne de `prixDepart`** ; passer les audits cités dans ses commits |
| 5.798 | `claude/ext-design-23dec` | `12b7f083ac` | design du panneau : Paramètres en cartes, cartes d'automatisation aux mots de l'app (copie refabriquée), « Ajouté à VRM » au noir de VRM, logo Leboncoin = « lbc » monochrome | **bancs en cours** (voie `banc2.lock`) |

Aussi pour ce train : **bordereau permis en mode vacances** (pause-vacances, une partie est dans #2417) et les
**économies d'IA** (moins de jetons ; aucune branche dédiée trouvée à 23 h — à vérifier dans les branches ci-dessus).
5.795 n'est portée par aucune branche trouvée.

## 3. Branches app à finir ou à embarquer (hors trains)

| branche | tête | ce que c'est | état / ce qui reste |
|---|---|---|---|
| `claude/finitions-ebay-23dec` | `e911e5fc76` | horloge serveur des annonces eBay « Prévues » (`moment=ebayprevues`), notifications « en ligne » / « pas publiée », carte « Pas publiées » ; contient le train app 7 d'avant 22 h 43 | **migration 075 (pg_cron) écrite, NON appliquée : la relire puis l'appliquer** (avec l'accord de Julien) ; restent : retirer l'écran « délai de vente par site » et la « meilleure heure » côté Vinted ; remplacer les `window.prompt` par de vraies feuilles |
| `claude/navigation-sites-23dec` | `9604b49461` | navigation « comme Boursorama » : espaces Vinted / eBay, barre personnalisable (téléphone et ordinateur séparés), réglages par site, filtre « Relié », « Admin » dans SA barre (propriétaire seul) ; part de vinted-ebay-archi (donc du train app 6) | étapes 1–4 faites ; **deux catalogues de barre à réconcilier** (celui de la navigation et celui de « Modifier la barre ») ; captures à regarder ; remplace la ligne §3 « Onglets de site » de CLAUDE.md |
| `claude/parametres-coherence-23dec` | `52f726b068` | Paramètres cohérents (catégorie « Prix et offres », même action = même mot en 5 langues), Administration en sections + groupe « Propriétaire » du Menu, écran Automatisations en cartes | **EN COURS** ; 7 commits hors train app 7 |
| `claude/article-pilote-23dec` | `ca28b4ea74` | « Créer une annonce » : question du prix (« Oui, X € »), reprise de l'IA après une modification, question retirée après 10–15 oui ; prix commun Vinted/eBay (`48f3968bf4`) | à embarquer ; rouge déjà sur la base : `audit-style-vintex` S4 (pas ce lot) |
| `claude/nouveau-partout-23dec` | `2b94502831` | « Nouveau » d'un appareil à l'autre (registre du nuage + journal, union par identité) ; passation `2026-12-23-nouveau-partout.md` | à embarquer |
| `claude/offres-v3-23dec` | `5bd871069f` | page des offres v3 + annonces iPhone + **galerie photos** ; la tête du train app 7 contient tout sauf le dernier commit (banc) | **à corriger** : la galerie doit se fermer à Échap ; points d'index trop petits (22 px, viser 44 px de cible) |
| `claude/lancement-23dec` | `0e194f7f26` | changer d'offre, Écrire à VRM, e-mails de bienvenue, installer VRM, état du service | **le dernier commit (garder le coupon à vie à la descente d'offre, dans chaque phase du calendrier Stripe) n'est pas dans le train app 7** : à y ajouter |
| `claude/vinted-ebay-archi-23dec` | `f9fe021894` | audit Vinted + eBay, 3 architectures (Julien a choisi la navigation par espaces) ; commits récents : « compte pro détecté » jamais par-dessus une feuille, icône robot en double | à embarquer (commits hors train app 7) |
| `claude/photos-en-vrac-23dec` | `708538e3fe` | « Photos en vrac » : VRM range les photos par article, l'analyse se voit, il valide | **fini, à fusionner** ; vérifier l'heure EXIF sur un vrai iPhone ; reste nommé : « même article ? » par l'IA en ligne |
| `claude/strategie-videos-23dec`, `claude/videos-reseaux-23dec` | `f25e864086`, `c8b7bd2cc0` | stratégie et une vidéo | **arrêté par Julien** : ne pas refaire de vidéo sans sa demande (`2026-12-23-videos.md`) |

### Branches orphelines (jamais embarquées) — à vérifier, ne pas supprimer
| branche | tête | contenu | décision à prendre |
|---|---|---|---|
| `claude/finitions-22dec` | `794905adf1` | glisser à une main (`src/natif/balayage.js`), notifications utiles, question à une semaine | `src/natif/balayage.js` absent du train app 7 : embarquer ou dire pourquoi non |
| `claude/plateformes-visuel-22dec` | `bd62905ba5` | choix de plateforme visuel, « Où sont mes articles », Mes comptes | sans doute remplacé par navigation-sites : vérifier ce qui n'y est pas repris |
| `claude/etiquetage-app-23dec` (PR #2414, brouillon) et `claude/extension-etiquetage-22dec` (PR #2408) | `ce1a83d2ab`, `7874378efd` | SON numéro d'étiquetage, offre 9,99 € sans filigrane | en partie repris par essentiel-leger (« Où est mon numéro ») : comparer avant de fermer |
| PR #2412, #2411, #2409, #2406, #2407, #2396 | — | premier résultat, audit légal, créateurs, admin stats, canal de test, passation du 22 | la plupart sont DÉJÀ dans les trains (premier résultat, audit légal, créateurs dans le train app 6 ; admin stats sur `main`) : fermer celles qui sont contenues après la fusion des trains |

## 4. Chantiers qui tournaient à 23 h (agents perdus avec la session)

1. **ebay-lancement** (priorité absolue, eBay ouvre le 24) : tableau d'écarts entre l'app eBay / Seller Hub et VRM, tout
   faire, **automatisations éteintes par défaut**, et une **feuille d'essai réel** pour Julien sur son compte eBay demain
   matin. Aucune branche poussée à 23 h 10 : repartir de `claude/train-app-7-23dec` + `claude/finitions-ebay-23dec`.
   Matière déjà écrite : `2026-12-23-ebay-bases.md` (les 20 bases), `ebay-huit.md`, `ebay-parite.md`, `ebay-innov.md`,
   `ebay-complet.md`, `ebay-publier-ia.md`, `international-ebay.md`, `vinted-ebay-archi.md` (« non, pas parfaitement au
   point »). Rappel §2.8 de CLAUDE.md : l'acheteur paie le bordereau, jamais « livraison gratuite ».
   Pour ouvrir eBay aux clients : `api/_lib/plateformes-ouvertes.js` (eBay « Bientôt » aujourd'hui), les promesses
   publiques (offres, /tarifs, accueil, SEO, `llms.txt`, fiche Web Store, e-mails) et la ligne §3 « Leboncoin, Vestiaire »
   de CLAUDE.md. Notifications eBay : peut-être à activer dans l'espace développeur eBay (geste de Julien).
2. **finitions-ebay** : voir §3 (075, notification de mise en ligne, retraits de « délai de vente par site » et
   « meilleure heure » Vinted, `window.prompt` → feuilles).
3. **parametres-coherence + onglet Admin + Automatisations en cartes** : voir §3.
4. **navigation-sites** : voir §3.
5. **ext-design 5.798** : bancs sur la voie `banc2.lock`.
6. **auditeur qualité** (voie `banc3.lock`) : priorité au parcours eBay ; lister les défauts, les vérifier un par un, les corriger.
7. **essentiel-leger**, **article-pilote**, **nouveau-partout**, **sans-achat-10** : voir §2 et §3.
8. **lancement** : coupon à vie gardé à la descente d'offre Stripe (commit à embarquer).
9. **vinted-ebay-archi**, **arrêt fantôme** : voir §2 et §3.
10. **offres-v3** : galerie (Échap, points d'index).
11. **photos-en-vrac** : fini, à fusionner.

## 5. Migrations

⚠️ Une migration ne s'applique **jamais** sans l'accord explicite de Julien. L'outil SQL demande une confirmation humaine
pour tout `DROP`/`DELETE`. Vérifier l'état réel avant tout (`list_migrations` ou une lecture des fonctions concernées).

| n° | fichier | où | état |
|---|---|---|---|
| 062 | `062-usage-pilotage.sql` | `main` | pas appliquée (mesure d'usage de l'Administration) |
| 063 | `063-offres-gratuit-extension.sql` | `main` | **appliquée** par Julien le 23 déc. |
| 066 | `066-droits-restants.sql` | `main` | à appliquer : **geste de Julien** (+ Security Advisor), `2026-12-22-securite-rls.md` |
| 067 | `067-ia-en-ligne.sql` | `main` | **accord donné le 23 déc. à 11 h** ; vérifier si elle a été appliquée |
| 068 | `068-gratuits-legers.sql` | trains app 6/7 | **appliquée** par Julien le 23 déc. (la définition de `vrm_acces_pour` en production est celle de la 068) |
| 069 | `069-partenaires-createurs.sql` | trains app 6/7 | pas appliquée ; corrigée dans le fichier (ne recolle plus « Extension = aperçu ») |
| 070 | `070-pannes-extension.sql` | train app 7 | **accord donné** : à appliquer quand ext-pilotage est en ligne |
| 072 | `072-affiliation.sql` | train app 7 | **accord donné** : à appliquer juste avant l'ouverture ; poser `AFFILIATION_IBAN_CLE` sur Vercel (pas à pas `2026-12-23-affiliation.md`) |
| 073 | `073-flux-legers.sql` | essentiel-leger | pas appliquée — ⚠️ **même numéro** que la suivante |
| 073 | `073-tiers-comptes-relies.sql` | ext-autonome | pas appliquée — renuméroter l'une des deux (074 est pris : prendre 076+) |
| 074 | `074-plafonds-role-appelant.sql` | ext-autonome | en attente de Julien (`audit-074-plafonds-role.cjs`) |
| 075 | `075-prevues-ebay-cron.sql` | finitions-ebay | écrite, **à relire puis appliquer** (horloge serveur des « Prévues » eBay) |

## 6. Gestes attendus de Julien (aucune session ne peut les faire)

1. **Infos légales** : remplir `public/legal/editeur.js` (10 champs) et `src/contact.js` — tant qu'ils sont vides, personne ne
   peut payer ; faire relire CGV (versions 6, 7, 8 dans les trains : pause et prix gelé, places, changer d'offre).
2. **Stripe en mode réel** : prix, coupons, archivage des anciens, webhook (`customer.subscription.updated`, `invoice.paid`,
   `subscription_schedule.*`), clés posées par lui sur Vercel — **jamais dans le chat**.
3. **Chrome Web Store** : compte développeur, envoi de `VRM-extension-webstore.zip` (`docs/web-store/LISEZMOI.md`).
4. `RELANCES_SMTP_*` + `RELANCES_EXPEDITEUR` (e-mails de bienvenue, d'aide, relevés d'affiliation).
5. IA en ligne : `IA_EN_LIGNE_PALIER=payant`, puis « Tester l'IA » dans l'Administration jusqu'au verdict **PRÊT**.
6. Rendre l'abonnement obligatoire (réglage serveur `abonnement_obligatoire`) le jour où il ouvre la vente.
7. Installer l'extension **5.790** dès que #2417 est fusionnée (remplacer le dossier, ⟳ dans chaque Chrome ; Orion : le
   paquet Orion, et envoyer le message exact d'Orion s'il refuse encore).
8. **Essai eBay réel** le 24 au matin avec la feuille d'essai (chantier ebay-lancement) ; activer peut-être les
   notifications dans l'espace développeur eBay.
9. Migrations : 066 à appliquer ; accords déjà donnés pour 067, 070, 072 ; décider 069, 073 (×2), 074, 075.
10. Trancher les questions ouvertes de `2026-12-23-demandes-julien.md` §18 (essai sur quelles offres, drapeaux sous 19,99 €,
    N° eBay d'un vendeur qui a aussi Vinted, historique du Gratuit).
11. Toujours en attente depuis avant : modèles d'e-mails Supabase, script Gmail + `EMAIL_INBOUND_SECRET`, Site URL Supabase,
    « Ma facture » (CLAUDE.md §9 « Gestes encore attendus »).

## 7. Ordre de reprise recommandé (nuit du 23 au 24 déc.)

0. `git fetch origin` ; relever les têtes (commande : `git for-each-ref --sort=-committerdate --count=40
   --format='%(committerdate:short) %(objectname:short) %(refname:short)' refs/remotes/origin/claude`) et les PR ouvertes
   (`gh api 'repos/julatace/cancale-v67/pulls?state=open&per_page=60' --jq '.[]|"\(.number) \(.head.ref) \(.title)"'`).
1. **#2417** : rendre la CI verte (sans relever aucun seuil), fusionner, vérifier `/api/sante`, donner les 3 zips 5.790 à Julien.
2. **#2415** : `git merge origin/main`, CI, fusionner.
3. **#2418** : y ajouter `lancement` (coupon à vie), `offres-v3` (galerie corrigée), `vinted-ebay-archi` (derniers commits),
   puis selon l'état : `finitions-ebay`, `navigation-sites`, `parametres-coherence`, `article-pilote`, `nouveau-partout`,
   `photos-en-vrac`, et le chantier **ebay-lancement** ; CI ; fusionner. Captures regardées avant d'approuver.
4. **Ouvrir eBay aux clients** (seulement si le parcours eBay passe ses bancs et la feuille d'essai est prête).
5. **Train ext 18** : 5.791 → 5.798, une version finale au-dessus de 5.790, zips refaits, CI, fusionner, zips à Julien.
6. Migrations dans l'ordre : 070 (après ext-pilotage en ligne), 075 (relue), 072 (juste avant l'ouverture) — chacune avec
   son accord ; 073 renumérotée d'abord.
7. CLAUDE.md : une ligne par lot en §9 (< 60 000 octets ; déplacer telle quelle la ligne la plus ancienne vers
   `historique-divers.md`), conflits habituels : `CLAUDE.md` §9, `src/nouveautes.js`, `src/nouveautesLangues.js`,
   fichiers de langue (garder les deux côtés).

## 8. Règles rappelées pour la suite

- Toute nouvelle automatisation : **éteinte par défaut**. Les garde-fous de l'extension ne bougent jamais.
- Aucun contrôle affaibli pour passer la CI ; un contrôle se prouve rouge sur le code d'avant (CLAUDE.md §6).
- Aucune clé demandée dans le chat ; aucune donnée réelle, capture ou fixture dans le dépôt public.
- Français simple avec Julien, une phrase visible par bloc, « article » jamais « paire ».
- Ne jamais refaire : suggestions « où / quand ça se vend le mieux », « meilleure heure », plancher « achat + 10 % »,
  duplication à photos modifiées, nouvelles vidéos sans sa demande.
