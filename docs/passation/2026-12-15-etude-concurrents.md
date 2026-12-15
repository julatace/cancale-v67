# Étude des concurrents et des besoins des vendeurs Vinted — 15 déc. 2026

Mission de recherche, aucun code. Demande : « Mets-toi à la place d'un vendeur Vinted. Tu regardes absolument tout sur
internet et tu regardes ce dont ils ont besoin, regarde les concurrents pour faire comme eux, pareil, voire même mieux. »

## 0. Méthode et limites (à lire avant de croire un chiffre)

- **Recherche faite par moteur de recherche seulement.** La lecture directe des pages (WebFetch) était refusée par le
  réseau de la session (`friptadium.com`, `fripio.app`, `margeoapp.com` : « host not allowed »). Les fiches ci-dessous
  viennent des extraits que rend le moteur, et chaque source est citée (§9).
- **La plupart des sources sont intéressées.** Les comparatifs français (Friptadium, Fripio, Margeo, VintedCRM) sont
  écrits par des éditeurs d'outils ou des vendeurs de lots ; les comparatifs américains (Vendoo, Nifty, Crosslist,
  Closo, SellerAider) aussi. Les prix se contredisent souvent d'une source à l'autre : ils sont donnés **comme relevés**,
  avec leur fourchette, jamais comme vérifiés.
- **Avis d'utilisateurs** : Trustpilot et Chrome Web Store (notes reprises par les extraits) ; aucun fil Reddit r/vinted
  n'est remonté dans les résultats — les douleurs des vendeurs viennent des forums Que Choisir, Test-Achats, presse.
- **Pas trouvés** : « Vinbot » (aucun produit à ce nom) ; « Kops » côté vendeur (seule une API Vinted « kops-inc »
  sur Apify, 5 $ / 1 000 requêtes ; VRM connaît Kops comme **outil d'achat** dont il relit les achats, `src/kops/`).
- Côté VRM, chaque « a » renvoie au fichier qui le prouve dans le dépôt (état de `origin/main` au 15 déc.).

## 1. Le paysage en une page

| famille | outils | ce qu'ils vendent | prix relevé |
|---|---|---|---|
| **Extensions d'automatisation Vinted (FR)** | Vintex, Bleam, Dotb, Vintedge, ControlResell, Clemz, Smarted, VinDrop, Le Troc Futé | republication, messages/offres aux favoris, négociation IA, multi-comptes | Vintex : gratuit (≈ 50 repub.) + payant au volume ; Bleam 17 / 32 / 60 €/mois, essai 14 j ; Dotb 5–25 $/mois ; Vintedge 3 formules, essai 7 j |
| **CRM / gestion Vinted (FR)** | VintedCRM, Vinteer, Vinkit, Margeo, Resell Manager, Fripio, Revyde | stock, marges, factures, livre des recettes, DAC7/URSSAF ; parfois une extension de republication | VintedCRM Pro 29 € HT + extension 6,99–12,99 € HT ; Margeo gratuit (≈ 30 articles) / Pro 7,99 €, essai 15 j ; Fripio dès 7,99 €, essai 7 j |
| **Bots d'achat (sourcing)** | V-Tools, Souk, Kops, Vinside, Telvin | fil en direct, alertes, achat en 1 clic / automatique | V-Tools 29,99–299,99 €/mois (une source dit 80 €) ; Souk gratuit (fil + alertes) → Pro 29 $ → Turbo 99 € ; Vinside 5 €/semaine |
| **Prix / données** | V-Hive, V-Thrift Scraper, Revyde, Vintalyze | valeur de revente sur l'annonce, export CSV/JSON/XLSX | — |
| **Crosslisters internationaux** | Vendoo, List Perfectly, Crosslist, Nifty, PrimeLister, OneShop, Closo, SellerAider, Crosslisting.com | publier partout, **retirer partout à la vente**, IA d'annonce, statistiques | Vendoo 14,99 / 29,99 / 59,99 $ ; List Perfectly ≈ 29 $ (retrait auto dès Pro Plus ≈ 99 $) ; Crosslist 29,99–44,99 $ + 4,99 $ IA ; Nifty 25 $ (automatismes) / 39,99 $ (crosslist) ; PrimeLister 15–49,99 $ par produit ; OneShop 45 $ + 13 % + 3,3 % + 0,50 $ |
| **Officiel Vinted** | Vinted Pro, API « Vinted Pro Integrations » | compte pro gratuit, bordereaux payants ; API sur liste d'autorisation (luxe/créateurs, 4–6 semaines d'intégration) ; « Vitrine » payante ; « Wardrobe Countdown » en déploiement | gratuit |

**Le fait majeur de l'automne 2026** : selon Crosslist, Vinted applique depuis le **8 octobre 2026** des conditions
plus strictes contre « l'activité automatisée » ; des utilisateurs d'outils ont eu des suspensions de 24 h, et
**Crosslist a arrêté Vinted pour ses nouveaux clients** ; List Perfectly dit que « d'autres outils se retirent de
Vinted ». Les CGU du 5 oct. 2026 ont aussi déplacé le porte-monnaie chez Mangopay. Non confirmé par une source
officielle Vinted (seulement par des éditeurs intéressés), mais c'est le contexte de tout ce qui suit : **la sécurité
du compte est devenue l'argument n° 1**, avant le nombre de fonctions.

## 2. Tableau comparatif, fonction par fonction

Légende : **a** = a · **p** = partiel · **—** = n'a pas · **?** = non trouvé dans les sources · **R** = refusé par
Julien (CLAUDE.md §3), donné pour information, **pas reproposé**.

Colonnes concurrents : Vx = Vintex · Bl = Bleam · Do = Dotb · Ve = Vintedge · VC = VintedCRM · Mg = Margeo ·
VT = V-Tools · So = Souk · Vd = Vendoo · LP = List Perfectly · CL = Crosslist · Ni = Nifty · SA = SellerAider ·
OS = OneShop.

| fonction | VRM | preuve VRM | Vx | Bl | Do | Ve | VC | Mg | VT | So | Vd | LP | CL | Ni | SA | OS |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Republier (coffre → brouillon → suppression → mise en ligne) sur SON clic | a | `src/ecrans/Republier.jsx`, CLAUDE.md §3 | a | a | a | a | a | — | ? | — | a (relist) | a | a | a | a | a |
| Republication programmée à une heure choisie | a | `src/RepubProgramme.jsx` | a | a | ? | a | a | — | — | — | p | p | ? | a | a | ? |
| Republication **à l'aveugle** en continu | **R** | §3 « Republication » | a | a | a | a | a | — | — | — | — | — | — | — | a | — |
| Messages / offres aux favoris | a | `api/_lib/favoris-file.js` | a | ? | a | a | a | — | — | — | — | — | — | a (Posh) | a | a (Posh) |
| Accepter une offre ≥ prix mini, refuser sous un seuil | a (éteint par défaut) | `src/OffresAuto.jsx`, §3 | a | a | a | a | a | — | — | — | — | — | — | a | a | a |
| Contre-offre par paliers (plancher) | a | extension `vinted_offres_paliers` (5.409), `api/_lib/ebay-automatismes.js` | ? | a (IA) | a | a | ? | — | — | — | — | — | — | a | a | ? |
| **Réponse automatique / négociation par IA aux messages** | **R** (retirée le 16 oct.) | réponses rapides seulement : `src/ReponsesRapidesApp.jsx` | a | a | a | a | — | — | — | — | — | — | — | a | a | — |
| Baisse de prix par règle (plancher prix mini / achat + 10 %) | a | `src/reglesAuto.js`, `src/baissePrix.js` | ? | ? | ? | ? | ? | — | — | — | p | — | — | a | a | ? |
| Modifier les annonces en série | a | capacité `modifannonce`, §8 | ? | ? | ? | ? | ? | — | — | — | a | a | a | a | ? | ? |
| Publier sur plusieurs sites d'un geste | a (Vinted, Leboncoin, eBay, Vestiaire) | `src/PublierPartout.jsx` | — | — | — | — | — | — | — | — | a (11 sites) | a | a (11+) | a | a | a (4) |
| Vendue ailleurs ⇒ retirée partout | a (Leboncoin pause, eBay fin, Vinted masquée) | `src/RetirerAilleurs.jsx`, §3 | — | — | — | — | — | — | — | — | a (ordi allumé) | p (99 $) | p | a (cloud) | ? | a |
| Depop, Grailed, Wallapop, StockX, Wethenew | **R** (28 nov.) | §3 | — | — | — | — | — | — | — | — | a | a | a | a | a | a |
| Facebook Marketplace, Etsy, Poshmark, Mercari, Whatnot, Shopify | — | aucun fichier | — | — | — | — | — | — | — | — | a | a | a | a | a | p |
| Fonctionne **ordinateur éteint** (cloud) | p (eBay côté serveur ; Vinted : un onglet ouvert, ici ou « ordinateur allumé ») | `api/_lib/ebay-automatismes.js`, §3 « Agir depuis l'app » | — | — | — | — | — | — | ? | a | — | — | — | a | ? | a |
| Fiche remplie par IA depuis les photos | p (IA de Chrome sur l'ordinateur, aucune clé) | `src/atelier/iaFiche.js` | — | a | ? | a | — | a | — | — | a | a | a | a | a | — |
| Studio photo (fond, filigrane, viseur) | a (détourage local, Photoroom pour Vestiaire seul) | `src/StudioPhoto.jsx`, §3 « Détourage » | — | — | a | ? | — | — | — | — | a | a | a (fond parfois raté) | a | ? | — |
| Modèles de description par site | a | `src/ModelesDescription.jsx` | ? | ? | ? | ? | a | — | — | — | a | a | a | a | ? | — |
| Stock avec numéro de rangement, inventaire | a (N° jamais réattribué, inventaire tournant) | `src/ecrans/Stock.jsx`, `src/InventaireStock.jsx`, §5 | — | — | — | — | a | a | p | — | a (étiquettes) | a | p | a | — | — |
| Prix d'achat posé depuis le reçu, par identité | a | `src/prixAchatRecu.js` | — | — | — | — | p | p (saisie) | p | — | p (saisie) | p | p | p | — | — |
| Achats relus depuis un bot d'achat (Kops, V-Tools) | a | `src/kops/`, `src/achatsTiersEmails.js` | — | — | — | — | — | — | — | — | — | — | — | — | — | — |
| Fil en direct / alertes de nouvelles annonces (sourcing) | — | aucun fichier | — | — | — | — | — | — | a | a | — | — | — | — | — | — |
| Achat automatique (« autocop ») | — (à ne pas faire, voir §4) | — | — | — | — | — | — | — | a | a | — | — | — | — | — | — |
| Bordereaux : PDF récupérés, impression groupée, thermique | a | `src/BordereauxAuto.jsx`, `src/ecrans/Impression.js` | — | a (en lot) | — | — | a | — | — | — | — | — | — | — | — | — |
| Codes de retrait, colis à retirer, suivi transporteur | a | `src/RetraitsFiche.jsx`, `src/SuiviEnvoi.jsx` | — | — | — | — | ? | — | — | — | — | — | — | — | — | — |
| Ventes lues dans les e-mails (même sans extension) | a | `api/email-inbound.js`, `src/achatsTiersEmails.js` | — | — | — | — | a | — | — | — | — | — | — | — | — | — |
| Bénéfice net (achat, frais, port, URSSAF) par article, site, source | a | `src/ecrans/Comptabilite.jsx`, `src/MeilleuresSources.jsx` | — | — | — | — | a | a | p | — | a | a | p | a | — | p |
| CA déclaré daté au versement, prévision URSSAF, export | a | `src/previsionUrssaf.js`, `src/exportUrssaf.js` | — | — | — | — | a | a | — | — | — | — | — | — | — | — |
| DAC7 (30 ventes / 2 000 €) par compte | a | `src/Dac7Comptes.jsx` | — | — | — | — | ? | a | — | — | — | — | — | — | — | — |
| Factures acheteur, Factur-X, livre des recettes, registre des achats | a | `src/FacturePro.jsx`, `src/facturx/`, `src/VueComptable.jsx` | — | — | — | — | a | p | — | — | — | — | — | — | — | — |
| Export des données (CSV) | a | `src/exportDonnees.js` | — | ? | — | — | a | ? | — | — | a | a | ? | a | — | — |
| Statistiques (vitesse de vente, meilleur compte, ce qui part vite) | a | `src/ecrans/Stats.jsx`, `src/VitesseEnvoi.jsx` | — | ? | — | ? | a | a | — | — | a | a | — (demandé par les avis) | a | ? | ? |
| « Boost rentable ? » | a | `src/BoostVerdict.jsx` | — | — | — | — | — | — | — | — | — | — | — | — | — | — |
| Multi-comptes vendeurs | a (Pro illimité, comptes séparés) | §3 « Offres », « Messages, comptes » | a | a | ? | a | a | a | a | a | a | a | a | a | a | — |
| Santé du compte, compte restreint détecté, arrêt au captcha | a | `src/SanteComptes.jsx`, `src/CompteBloque.jsx`, `src/Discretion.jsx` | — | — | — | — | — | — | — | — | — | — | — | — | — | — |
| Alerte arnaque dans les messages | a | `src/AlerteArnaque.jsx` | — | — | — | — | — | — | — | — | — | — | — | — | — | — |
| Litiges et retours : assistant pas à pas, photos preuve du colis | a | `src/assistantLitige.js`, `src/PhotosPreuve.jsx` | — | — | — | — | — | — | — | — | — | — | — | — | — | — |
| Mode vacances partout | a | `src/vacances/` | ? | ? | ? | ? | ? | — | — | — | p | ? | ? | ? | ? | ? |
| Équipe / aidant | a (aidant ; mode équipe prêt, migration 016 pas appliquée) | `src/PartageAidant.jsx`, `src/ecrans/Equipe.jsx` | — | p (Enterprise) | — | — | — | — | — | — | a | a | ? | ? | — | — |
| Application téléphone | p (app web installable + extension Orion sur iPhone + notifications) | `src/AppInstallable.jsx`, `api/push.js` | — | a ? (sources contradictoires) | — | — | ? | ? | ? | a (Discord/mobile) | a | a | a | a | ? | a (mobile seul) |
| Interface en 5 langues | a | `src/i18n/` | ? | ? | a (tous domaines Vinted) | ? | — | — | ? | ? | — | — | — | — | a | — |
| Essai gratuit | a (7 j, une fois) | `api/_lib/relances-essai.js` | gratuit permanent | 14 j | ? | 7 j | gratuit | 15 j (carte) | ? | gratuit (fil) | gratuit (limité) | ? | ? | ? | ? | ? |
| Extension mise à jour toute seule (Chrome Web Store) | — (zip à remplacer, règle §2.6) | CLAUDE.md §2.6, §9 « Installer l'extension » | a | a | a | a | a | — | a | — | a | a | a | a | a | — |

## 3. Les manques de VRM, classés (hors refus)

Valeur = ce qu'un revendeur y gagne ; effort = ordre de grandeur pour VRM.

### Valeur forte
1. **Mise à jour de l'extension sans geste** — *effort moyen.* Tous les concurrents passent par le Chrome Web Store et
   se mettent à jour seuls ; VRM demande de « remplacer le dossier, ⟳ dans CHAQUE Chrome » (§9) et a déjà dû empiler
   des dizaines de versions à installer. C'est la friction n° 1 qu'un nouveau client verrait. ⚠️ La règle §2.6 (« zip qui
   se dézippe en UN dossier ») est **à lui** : c'est une question à lui poser (une fiche « non répertoriée » du Web
   Store, en plus du zip ?), pas un chantier à lancer.
2. **Sourcing : alertes sur les nouvelles annonces d'une recherche** — *effort moyen.* C'est ce que paient les
   revendeurs de sneakers chez V-Tools, Souk, Kops, Telvin (le fil gratuit de Souk est leur produit d'appel). VRM relit
   déjà les achats faits par ces outils, mais n'aide pas à **trouver** l'achat. Forme compatible avec les règles : une
   recherche sauvegardée relue dans le **budget de lecture** (20/h, §3), une notification « nouvelle annonce » avec le
   prix d'achat maximal calculé par la calculette (`src/CalculetteAchat.jsx`) — **jamais d'achat automatique**.
3. **Un « plan gratuit » ou un essai plus long qui montre la valeur** — *effort faible, décision commerciale.* Vintex
   (gratuit permanent), Margeo (gratuit 30 articles, essai 15 j), Bleam (14 j), Souk (fil gratuit) ; VRM : 7 jours puis un
   aperçu flouté (§3 « Sans abonnement », à garder). Les ventes lues dans les e-mails, le bénéfice et DAC7 sont
   l'argument qui fait payer : un essai qui commence **quand la première vente est lue** plutôt qu'à l'inscription
   serait plus juste. Décision de Julien.

### Valeur moyenne
4. **Venir d'un autre outil en un geste** — *effort faible à moyen.* VRM importe un stock par copier-coller et les achats
   d'un autre outil ; aucun chemin « Je viens de VintedCRM / Vinteer / Margeo / Vendoo » (leurs exports CSV, colonnes
   reconnues, prix d'achat repris **seulement s'ils sont saisis**, §2.5). Les concurrents qui quittent Vinted
   (Crosslist, voir §1) laissent des clients à reprendre.
5. **Outils gratuits publics (calculettes)** — *effort faible.* Friptadium (calculateur DAC7), Margeo, VintedCRM
   captent les vendeurs avec des pages publiques. VRM a déjà les règles (`src/Dac7Comptes.jsx`, prévision URSSAF,
   `src/CalculetteAchat.jsx`, `src/OuVendre.jsx`) et une aide publique (`public/aide/compta-urssaf.html`) : une page
   publique « DAC7 / URSSAF / ce que je touche selon le site », sans compte, sans rien enregistrer.
6. **Fiche par IA hors Chrome d'ordinateur** — *effort fort.* Vendoo (dictée), Nifty, Fripio, Crosslist remplissent
   la fiche depuis les photos sur téléphone. VRM : IA de Chrome sur ordinateur seulement, **aucune mention d'IA sur
   iPhone par décision** ; aucune clé (§2.9). À ne rouvrir que si une IA locale du téléphone devient disponible.
7. **Facebook Marketplace / Etsy / boutique Shopify** — *effort fort.* Non refusés (le refus du 28 nov. vise Depop,
   Grailed, Wallapop, Wethenew, StockX). Marketplace n'a pas d'interface officielle d'annonce pour particuliers ; valeur
   moyenne pour des sneakers en France. À ne faire que s'il le demande.
8. **Fonctionner ordinateur éteint pour Vinted** — *effort fort.* Nifty, OneShop, Souk travaillent dans le nuage. Pour
   Vinted, cela supposerait d'agir depuis un serveur au nom du compte, c'est-à-dire une empreinte/IP par compte —
   **refusé** (§3 « Piloter souris / clavier » : Bleam Cloud). Le « mode ordinateur allumé » est la bonne réponse ;
   seule piste : mieux dire **quand** rien ne tourne (VRM le dit déjà par `peutAgir`).

### Valeur faible
9. **API officielle Vinted Pro Integrations** — liste d'autorisation, luxe/créateurs, 4–6 semaines : pas pour lui
   aujourd'hui ; à surveiller si Vinted l'ouvre (ce serait la seule voie sans risque).
10. **« Wardrobe Countdown » (drop annoncé)** — réservé à quelques comptes ; à lire dans la capture quand il arrivera.
11. **Suivi automatique de membres (auto-follow)** — proposé par des bots ; peu utile sur Vinted et c'est exactement
    « l'activité automatisée » visée par les CGU d'octobre : ne pas faire.

### Ce que les concurrents font et que Julien a REFUSÉ (pour information, pas reproposé)
Republication à l'aveugle en continu ; réponse automatique / négociation IA aux messages (retirée le 16 oct.) ; prix
conseillé à la mise en ligne (V-Hive, Revyde, Fripio) ; Depop, Grailed, Wallapop, StockX ; hausse de prix auto sur les
favoris ; détourage ailleurs que sur Vestiaire ; empreinte/IP par compte (cloud) ; photos « anti-doublon » ;
étiquettes de carton avec QR (Vendoo « inventory labels ») ; IA sur la clé de l'éditeur (§2.9 : Fripio, Crosslist
facturent l'IA en option).

## 4. Là où VRM fait déjà MIEUX

1. **Identité prouvée, jamais par ressemblance** (§5) : aucun concurrent ne promet qu'avec 50 articles identiques le
   retrait partout ou la vente reliée ne se trompent pas. Le premier reproche fait à Vendoo est justement le
   **retrait partout qui rate → double vente** (Trustpilot) ; VRM ne retire que s'il est **sûr** et dit sinon (§3
   « Vendue ailleurs », 9 déc.).
2. **Comptabilité française juste** : CA daté au **versement**, URSSAF à 12,4 % (micro achat-revente), DAC7 par compte,
   Factur-X, livre des recettes, registre des achats, « au moins » quand un site manque. Margeo et VintedCRM font de
   la marge et des factures, mais aucun ne dit sa couverture ; les crosslisters américains n'ont rien pour l'URSSAF.
3. **Après-vente complet** : bordereaux récupérés, impression groupée et thermique, codes de retrait, colis à retirer,
   suivi transporteur, assistant litige, photo du colis comme preuve. Les extensions d'automatisation s'arrêtent à la
   vente ; seul Bleam annonce des étiquettes en lot.
4. **Garde-fous du compte** : plafonds par compte réglables, rythme au hasard, arrêt au premier captcha, pause sur
   403/429, un compte à la fois, santé du compte, compte restreint détecté. Après le durcissement d'octobre, c'est
   l'argument que les autres ne peuvent pas montrer (Vintex promet « aucun compte banni », sans preuve).
5. **Quatre sites avec les mêmes gestes** (Vinted, Leboncoin, eBay, Vestiaire) — les outils français ne font que
   Vinted ; les américains n'ont **pas Leboncoin** et Vinted y recule (Crosslist l'a fermé aux nouveaux).
6. **eBay sérieux** : automatismes côté serveur (contre-offre Counter seule, plancher jamais franchi), retours,
   réclamations, frais détaillés, « l'acheteur paie le bordereau » respecté.
7. **Ventes lues dans les e-mails** : VRM sait vendre et compter même extension éteinte ; les extensions concurrentes
   ne voient rien quand le navigateur est fermé (reproche fait à Vintex, List Perfectly, Vendoo).
8. **Aucun coût d'IA caché** : pas de supplément « IA » (Crosslist + 4,99 $), pas de plafond de « publications IA »
   (Fripio 30 à 1 000/mois).
9. **Prix** : Solo 16,99 € / Pro 19,99 € comptes illimités, à comparer à VintedCRM + extension ≈ 36 € HT, Bleam
   Professional 32 €, Vendoo 29,99 $, List Perfectly avec retrait auto ≈ 99 $.

## 5. Les défauts reprochés aux concurrents — VRM les a-t-il ?

| reproche (source) | VRM | vérification |
|---|---|---|
| Retrait partout qui rate ⇒ double vente (Vendoo, Trustpilot ; OneShop « unreliable auto-delist ») | **Non par construction**, à surveiller | retrait seulement sur identité prouvée, « pas sûr ⇒ rien, et c'est dit » ; `scripts/audit-identite.cjs`, feuille « Retirée partout » |
| Ne marche que navigateur ouvert / portable en veille (List Perfectly, Vendoo, Vintex) | **En partie** pour Vinted | e-mails et eBay côté serveur ; Vinted dit « pas connecté ⇒ lecture seule » (`src/agir/Agir.jsx`) au lieu de faire semblant |
| Comptes suspendus après automatisation (Vinted, oct. 2026 ; V-Tools « suspensions après usage intensif ») | **Risque réel, réduit** | plafonds, hasard, captcha, 403 ; rien en continu sans son clic. À rappeler dans « Discrétion » que les CGU d'octobre visent l'automatisation |
| Mises à jour qui cassent des fonctions, alertes en panne le week-end (V-Tools, dev.to) | **À surveiller** | ~160 audits et ~180 bancs, versions publiées figées (`_versions-publiees.cjs`) ; mais l'installation manuelle de chaque version (§3.1) est un défaut voisin |
| Détourage qui rate (Crosslist, Trustpilot) | Limité volontairement | détourage local + Photoroom sur Vestiaire seul ; le résultat est montré avant publication |
| Fonctions qui ne passent pas sur un site (Crosslist) | **Dit, pas caché** | un refus « s'arrête et dit le geste » (§3 Republication) ; « Action ratée : VRM dit ce qui reste » (`src/nouveautes.js`) |
| Support qui ne répond pas (Vendoo, Que Choisir pour Vinted) | Couvert | « Tes signalements : reçu, en cours, corrigé » (`src/nouveautes.js`) |
| Statistiques absentes (Crosslist, demandé dans les avis) | Non | `src/ecrans/Stats.jsx`, Argent par site, bénéfice par compte |
| Application téléphone moins complète que l'ordinateur (Vendoo) | **Oui, en partie** | iPhone en lecture, les séries depuis l'ordinateur (§8, 5.594) — assumé, à dire clairement dans l'aide |
| Frais en pourcentage des ventes (OneShop 13 % + 3,3 %) | Non | prix fixe |
| Prix opaque, à découvrir après inscription (Vintex, Vintedge) | Non | prix public ; à garder visible sur l'accueil |

## 6. Les douleurs des vendeurs Vinted (ce qu'ils disent)

- **Compte bloqué sans explication**, réponses automatiques du support, porte-monnaie gelé (Que Choisir, Test-Achats,
  pétition change.org, BBC via presse) ⇒ VRM : santé du compte et compte restreint détectés ; piste : garder une
  **trace datée** de ses ventes, factures et preuves (VRM l'a déjà : ventes, PDF de bordereaux, photos du colis) et le
  dire comme argument « tes preuves sont chez toi si Vinted bloque ».
- **Litiges « colis vide / abîmé »**, remboursement de l'acheteur en minutes, indemnité forfaitaire (18–20 €), délai de
  2 jours pour signaler ⇒ VRM : photos preuve du colis, assistant litige.
- **Annonces qui ne remontent plus** ⇒ republication (Vinted n'a pas de bouton officiel pour une annonce active,
  SellerAider) ; VRM : atelier Republier + programmé.
- **Impôts / DAC7 / URSSAF** : confusion sur les seuils (3 000 € « obsolète », 30 ventes / 2 000 €), plafond micro 2025
  vs 2026 ⇒ VRM est le plus juste du marché ; c'est l'argument de vente à mettre devant.
- **Prix d'achat et vraie marge** : « les revendeurs surestiment leur bénéfice de 25 à 40 % » (affirmation Margeo, non
  vérifiée) ⇒ VRM : prix d'achat depuis le reçu, bénéfice par source.
- **Multi-plateformes** : la double vente est la peur n° 1 des crosslisters.
- **Trouver la bonne affaire avant les autres** (sourcing) ⇒ le seul gros besoin que VRM ne couvre pas (§3.2).

## 7. Top 10 des chantiers recommandés

1. **Alertes de sourcing sans achat automatique.** Quoi : recherches sauvegardées sur Vinted (et Leboncoin), relues dans le
   budget de lecture, notification avec « prix d'achat maximal » de la calculette. Pourquoi : c'est le seul gros besoin
   payé ailleurs (V-Tools, Souk). Vérifier : banc qui sert une recherche à 3 nouvelles annonces ⇒ 3 notifications, une
   seule fois chacune ; budget 20/h jamais dépassé ; aucun appel d'achat (`audit` qui refuse toute écriture).
2. **Question à Julien : extension aussi sur le Chrome Web Store (non répertoriée).** Quoi : mise à jour automatique en
   plus du zip. Pourquoi : la friction n° 1 de l'installation (§9 empile les versions à installer). Vérifier : sa réponse
   écrite ; si oui, `audit-extension-zip` inchangé et `extSait` qui voit la version du Store.
3. **Essai qui démarre à la première vente lue.** Quoi : les 7 jours comptent depuis la première vente relue (e-mail ou
   extension), pas depuis l'inscription. Pourquoi : la valeur de VRM (bénéfice, DAC7, colis) n'apparaît qu'avec des
   ventes. Vérifier : banc d'inscription sans vente ⇒ essai non entamé ; une vente ⇒ J7 ; une seule fois par compte.
4. **« Je viens de… » : import depuis les exports CSV des concurrents.** Quoi : colonnes de VintedCRM, Vinteer, Margeo,
   Vendoo, List Perfectly reconnues, aperçu avant d'écrire, prix d'achat seulement s'il est saisi. Pourquoi : capter
   ceux que Crosslist ou d'autres lâchent. Vérifier : fichiers d'exemple **fabriqués** (jamais réels) ⇒ N articles,
   aucun N° réattribué, aucun prix deviné.
5. **Page publique « Combien je déclare ? »** Quoi : calculette DAC7 / URSSAF / « ce que je touche selon le site »,
   sans compte, rien enregistré. Pourquoi : les concurrents recrutent ainsi, et VRM a les règles les plus justes.
   Vérifier : mêmes résultats que `src/Dac7Comptes.jsx` et `src/previsionUrssaf.js` sur 20 cas (banc partagé).
6. **Carte « CGU Vinted d'octobre 2026 » dans Discrétion.** Quoi : une phrase (« Vinted surveille l'automatisation ; VRM
   ne fait rien sans ton clic, sous tes plafonds ») + « Pourquoi ? ». Pourquoi : c'est la question que tout acheteur
   d'outil se pose cet hiver. Vérifier : `audit-traduction` (5 langues), `textes-visibles` (≤ 8 mots).
7. **Coffre de preuves exportable « si Vinted bloque mon compte ».** Quoi : un zip de ses ventes, factures, bordereaux et
   photos de colis d'un compte, sur son clic. Pourquoi : douleur n° 1 des forums (compte bloqué, porte-monnaie gelé).
   Vérifier : banc qui sert un compte de copie ⇒ zip complet, aucune ligne `select=data` lourde (§4.4), `lireTout`.
8. **Fiabilité « retirée partout » mesurée et affichée.** Quoi : un compteur « retirées partout ce mois : N, dont 0 en
   double vente » avec les cas « pas sûr ». Pourquoi : c'est LE reproche fait à Vendoo et OneShop ; VRM peut le
   prouver. Vérifier : banc de 50 articles identiques vendus sur un site ⇒ 0 retrait faux, le compteur dit vrai.
9. **Statistiques de vitesse par site pour un même modèle.** Quoi : « ce modèle part en 6 j sur Vinted, 14 j sur eBay »
   à partir de SES ventes (pas de prix conseillé, refusé). Pourquoi : Vendoo et Nifty vendent leur analytique par
   site ; aide à choisir où publier (complète `src/OuVendre.jsx`). Vérifier : couverture affichée (« sur N ventes »),
   « — » sous 3 ventes.
10. **Aide « Téléphone ou ordinateur ? ».** Quoi : une page claire de ce qui se fait sur iPhone (lecture, notifications,
    colis) et ce qui demande l'ordinateur (séries, republication). Pourquoi : reproche fait à Vendoo (« mobile moins
    complet ») ; mieux le dire que le découvrir. Vérifier : banc 390 px qui ouvre la page depuis l'aide, aucune promesse
    qu'`EXT_CAPACITES` ne tient pas.

## 8. Ce qui n'a pas pu être vérifié

Prix exacts de Vintex, Vintedge, Vinteer, Vinkit, Dotb, Closo, Crosslist (sources contradictoires) ; contenu des avis
Chrome Web Store de Vintex (4,1/5, 61 avis, ≈ 8 000 utilisateurs, textes non lisibles) ; existence de « Vinbot » ;
texte officiel des CGU Vinted du 8 octobre 2026. À relire directement sur les sites si la session obtient l'accès réseau
(`friptadium.com`, `fripio.app`, `margeoapp.com` étaient bloqués).

## 9. Sources

Concurrents français et comparatifs
- [Friptadium — Vintex : avis, prix](https://friptadium.com/blogs/actualites/vintex-avis-prix-outil-vinted)
- [Friptadium — Top 13 outils d'automatisation Vinted 2026](https://friptadium.com/blogs/actualites/meilleurs-outils-automatisation-vinted-2026)
- [Friptadium — Bleam : avis, prix](https://friptadium.com/blogs/actualites/bleam-avis-prix-bot-vinted)
- [Friptadium — forum, présentation de Bleam par son créateur](https://friptadium.com/a/forum/vente-et-developpement/j-ai-cree-l-outil-vinted-que-je-cherchais-bleam-une-ia-qui-repond-et)
- [Friptadium — DoTB](https://friptadium.com/blogs/actualites/dotb-avis-prix-bot-vinted) · [AlternativeTo — Dotb](https://alternativeto.net/software/dotb/about/) · [Chrome Web Store — Dotb](https://chromewebstore.google.com/detail/dotb-automate-your-wardro/ancgmmmephcjikpmffmfinnlpamekedn)
- [Friptadium — Vintedge](https://friptadium.com/blogs/actualites/vintedge-avis-prix-outil-vinted) · [Chrome Web Store — Vintedge](https://chromewebstore.google.com/detail/vintedge/bfkkclgojkkabaelkjmjhjidoanccghf)
- [Friptadium — V-Tools](https://friptadium.com/blogs/actualites/v-tools-avis-prix-bot-vinted) · [dev.to — V-Tools alternative](https://dev.to/kazkn/v-tools-alternative-why-resellers-are-switching-in-2026-1n5a)
- [Friptadium — Souk](https://friptadium.com/blogs/actualites/souk-avis-prix-bot-vinted)
- [Friptadium — Vinkit](https://friptadium.com/blogs/actualites/vinkit-avis-prix-crm-bot-vinted) · [Friptadium — Vinteer](https://friptadium.com/blogs/actualites/vinteer-avis-prix-crm-vinted)
- [Friptadium — Resell Manager](https://friptadium.com/blogs/actualites/resell-manager-avis-logiciel-revendeur-vinted) · [Revyde](https://friptadium.com/blogs/actualites/revyde-avis-prix-outil-vinted) · [ControlResell](https://friptadium.com/blogs/actualites/controlresell-avis-prix-tuto)
- [VintedCRM — accueil](https://vintedcrm.com/) · [tarifs](https://vintedcrm.com/tarifs/) · [llms.txt](https://vintedcrm.com/llms.txt) · [VintedCRM vs Vinteer](https://vintedcrm.com/ressources/vintedcrm-vs-vinteer/)
- [Margeo — comparatif 13 CRM](https://margeoapp.com/blog/comparatif-outils-crm-vinted-revendeur-2026) · [Margeo — meilleure app revendeur](https://margeoapp.com/blog/meilleur-app-revendeur-vinted-leboncoin) · [Margeo — fonctionnalités](https://margeoapp.com/fonctionnalites/)
- [Fripio — accueil](https://fripio.app/) · [Fripio — comparatif 7 extensions](https://fripio.app/blog/comparatif-outils-vinted-2026) · [Fripio — Wardrobe Countdown](https://fripio.app/blog/wardrobe-countdown-vinted-drop-2026)
- [ExtScope — Vintex (note Chrome Web Store)](https://www.extscope.org/extension/ohdaaddjlklhoodndaldgapnojlaidop)
- [Chrome Web Store — V-Hive](https://chromewebstore.google.com/detail/v-hive-find-resale-value/khncbcdkmpdgfpplbbbmgaphoepaineh?hl=en) · [V-Thrift Scraper](https://chromewebstore.google.com/detail/v-thrift-scraper-export-l/ffcbhipkjioeiejkpeagiiadmckhoffl)
- [Apify — Kops Vinted API](https://apify.com/kops-inc/vinted-api) · [AlternativeTo — Telvin Bot](https://alternativeto.net/software/telvin-bot/about/)

Crosslisters internationaux
- [Vendoo — prix de Crosslist](https://blog.vendoo.co/how-much-is-crosslist) · [Vendoo — 7 fonctions](https://blog.vendoo.co/7-vendoo-features-every-reseller-should-be-using) · [Vendoo — PrimeLister pricing](https://blog.vendoo.co/primelister-pricing)
- [Analytics Insight — Vendoo vs List Perfectly vs Crosslist vs Nifty](https://www.analyticsinsight.net/ecommerce/vendoo-vs-list-perfectly-vs-crosslist-vs-nifty) · [Resident — Vendoo alternatives](https://resident.com/resource-guide/2026/11/24/6-best-vendoo-alternatives-crosslisting-software-for-2026)
- [Nifty — Nifty vs PrimeLister](https://nifty.ai/post/nifty-vs-primelister) · [Nifty — Vendoo vs OneShop](https://nifty.ai/post/vendoo-vs-oneshop) · [Nifty — List Perfectly pricing](https://nifty.ai/post/list-perfectly-pricing)
- [Closo — PrimeLister vs Closo](https://closo.co/blogs/closo-comparison/primelister-vs-closo-is-closo-s-extension-a-better-option-for-resellers) · [Closo — Crosslist vs Nifty](https://closo.co/blogs/crosslisting/crosslist-vs-nifty)
- [Trustpilot — Vendoo](https://www.trustpilot.com/review/vendoo.co?page=10) · [Trustpilot — Crosslist](https://uk.trustpilot.com/review/crosslist.com?page=8) · [Trustpilot — SellerAider](https://ca.trustpilot.com/review/selleraider.com)
- [Chrome Web Store — Crosslister SellerAider (avis)](https://chromewebstore.google.com/detail/hoadkegncldcimofoogeljainpjpblpk/reviews?hl=en) · [SellerAider — relist on Vinted](https://selleraider.com/how-to-relist-on-vinted/)
- [Capterra — Vendoo](https://www.capterra.com/p/10011474/Vendoo/)

Vinted, règles, douleurs des vendeurs
- [Crosslist — Does Vinted allow resellers? (règles du 8 oct. 2026)](https://crosslist.com/blog/does-vinted-allow-resellers) · [Crosslist — arrêt de Vinted pour les nouveaux](https://crosslist.com/blog/vinted-cross-listing)
- [List Perfectly — Vinted et les outils qui se retirent](https://listperfectly.com/selling/list-perfectly-vinted-integration-compliant-crosslisting/)
- [Vinted — aide, vente commerciale](https://www.vinted.co.uk/help/1120-komercny-predaj) · [Vinted — bannissements](https://www.vinted.co.uk/help/92-bans-and-blocks) · [Vinted Pro](https://vinted.fr/pro) · [Vinted Pro — intégrations API](https://vinted.co.uk/pro/integrations) · [Guide Vinted Pro](https://vinted.fr/pro-guide)
- [Journal du Net — Vinted et les pros](https://www.journaldunet.com/retail/1535535-vinted-fait-la-cour-aux-pros-de-la-seconde-main/)
- [Friptadium — CGU Vinted du 5 octobre 2026](https://friptadium.com/blogs/actualites/cgu-vinted-5-octobre-2026-vendeurs) · [Selectra — CGU, porte-monnaie Mangopay](https://selectra.info/telecom/actualites/marche/vinted-cgu-5-octobre-porte-monnaie-vinted-pay)
- [Test-Achats — Vinted, fraude et comptes bloqués](https://www.test-achats.be/famille-prive/boutique-en-ligne/news/vinted-fraude-compte-bloque) · [Forum Que Choisir — compte bloqué malgré preuves](https://forum.quechoisir.org/vinted-arnaque-compte-bloque-definitivement-malgre-des-preuves-d-authenticite-vendeur-laisse-sans-protection-t378030.html) · [Forum Que Choisir — porte-monnaie bloqué](https://forum.quechoisir.org/vinted-portefeuille-bloque-abusivement-64-60-et-l-impossible-dialogue-avec-le-support-t381002.html)
- [Change.org — bannissements automatisés](https://www.change.org/p/end-vinted-s-use-of-automated-systems-for-customer-service-and-unjust-account-bans) · [Capital FM — « banni pour des sandales à 2 £ »](https://capitalfm.africa/banned-over-a-pair-of-2-sandals-why-some-sellers-are-complaining-about-vinted/)
- [Margeo — DAC7 champ par champ](https://margeoapp.com/blog/dac7-donnees-transmises-champ-par-champ) · [JeChange — 30 ventes ou 2 000 €](https://www.jechange.fr/banques/news/vinted-leboncoin-30-ventes-plateforme-transmet-fisc-3-cas-imposables) · [Friptadium — calculateur DAC7](https://friptadium.com/pages/calculateur-dac7-vinted)
