# 24 déc. 2026 — « Tout faire », offre par offre, surface par surface (branche `claude/tout-faire-24dec`)

Le code fait foi ; ce fichier dit le pourquoi. Base : `origin/claude/train-app-7-23dec` + `origin/claude/essentiel-extension-24dec`
(la grille du 24 déc., `porteeApp`) fusionnée dedans ; l'extension lue sur `origin/claude/ext-ia-24dec` (5.801.0, qui contient
ext-autonome 5.792). Aucune écriture dans `vinted-sync-extension/` (le train extension 19 est tenu par un autre agent).

## La demande
Julien (24 déc.) : « Tout doit être contrôlable depuis le téléphone et l'ordinateur, sur l'extension notamment. On doit pouvoir tout
faire de l'extension. Tout faire depuis l'application. Pour chaque abonnement, tout doit être parfait. »

## 1. La matrice

Légende : ✅ possible · ⛔ impossible-VOULU (décision citée) · 🔧 MANQUANT corrigé ici · 📝 MANQUANT côté extension (spécification §3) ·
❓ à décider par Julien (§4). Offres : **G** Gratuit · **V** 9,99 € Vinted · **E** 9,99 € eBay · **T** 19,99 € (un site) / 24,99 € (les deux).
Surfaces : **Tél** app sur téléphone · **Ordi** app sur ordinateur (mêmes portes que le téléphone : une règle, `porteeApp`) ·
**Chrome** panneau de l'extension sur Chrome d'ordinateur · **Orion** extension sur iPhone.

Décisions citées :
- **D-aperçu** (8 nov., CLAUDE.md §3 « Sans abonnement ») : Gratuit dans l'app = extrait net, le reste flouté, aucune action.
- **D-ext** (24 déc., Julien) : « 9,99 € Vinted = l'extension seule », « on met rien » — l'app réduite à Mon compte, Apparence, Notifications, Extension, Connexions (+ Parrainage et Aide réduite ici).
- **D-ebay** (24 déc., Julien) : « eBay garde l'app », sans automatisations ; pas d'extension Vinted.
- **D-mini** (15 déc., Julien) : « enlève le panneau sur l'extension pour les iPhone… juste un tout petit panneau » — Orion = lecture (dernière mise à jour, chiffres captés) et connexion, aucun geste.
- **D-grille** (21–23 déc.) : Gratuit sous quotas (5 republications/mois, 10 favoris/mois, 2 offres/jour, Vinted seul, sans historique) ; IA, bots, compta, stock dès 19,99 € ; deux sites à 24,99 €.
- **D-ia10** (23–24 déc.) : à 9,99 € pas d'IA, sauf 10 annonces IA offertes par mois (« Rédiger avec l'IA », extension 5.801 `redigeria`).

| geste | Tél / Ordi | Chrome (panneau) | Orion |
|---|---|---|---|
| **lire ventes / annonces** | G ✅ (aperçu) · V ⛔ D-ext · E ✅ (eBay) · T ✅ | G ✅ (actuelles seules, D-grille) · V ✅ · E — (pas d'extension, D-ebay) · T ✅ | ⛔ D-mini (chiffres seulement) |
| **lire achats** | G ✅ (aperçu) · V ⛔ D-ext · E ⛔ D-ebay · T ✅ | G ⛔ D-grille (historique) · V ✅ · T ✅ | ⛔ D-mini |
| **imprimer les bordereaux** | G ⛔ D-aperçu · V ⛔ D-ext · E ✅ (étiquette eBay) · T ✅ | G ✅ · V ✅ · T ✅ (jamais refusé, QA D4) | ⛔ D-mini |
| **répondre / accepter / contre-offre** | G ⛔ D-aperçu · V ⛔ D-ext · E ✅ (eBay) · T ✅ (`peutAgir`, à distance) | G ✅ (2 offres/jour) · V ✅ · T ✅ | ⛔ D-mini |
| **messages aux favoris** | G ⛔ · V ⛔ D-ext · E — (eBay ne nomme pas) · T ✅ | G ✅ (10/mois) · V ✅ · T ✅ (+ IA 5.801 `favorisia`) | ⛔ D-mini |
| **republier** | G ⛔ · V ⛔ D-ext · E ✅ (remise en vente eBay) · T ✅ | G ✅ (5/mois) · V ✅ · T ✅ | ⛔ D-mini |
| **modifier une annonce, baisser un prix** | G ⛔ · V ⛔ D-ext · E ✅ · T ✅ | G ✅ · V ✅ · T ✅ | ⛔ D-mini |
| **publier ; IA** | G ⛔ · V ⛔ D-ext · E ✅ publier, IA ⛔ D-grille · T ✅ | G ✅ publier, IA ⛔ · V ✅ publier, IA = 10 offertes (D-ia10, train ext 19) · T ✅ | ⛔ D-mini (jamais publier, 5.739) |
| **automatismes** (offres auto, baisse par règle, relances) | G ⛔ · V ⛔ D-ext (route `automatismes` refuse l'app, laisse le panneau) · E ⛔ D-ebay, 🔧 la page eBay › Automatismes ouvre l'île au lieu d'interrupteurs refusés · T ✅ | G offres auto seules (quota), le reste ⛔ D-grille · V ✅ sans quota · T ✅ | ⛔ D-mini |
| **pause, vacances, cadence** | G ✅ réglages (aperçu) · V ⛔ D-ext · E — · T ✅ | ✅ (Paramètres → Pause de tout, Vacances, Cadence) | ⛔ D-mini |
| **tout arrêter / reprendre** | G ✅ · V ✅ **🔧 « Tout arrêter » depuis le téléphone** (page Extension ; avant : seulement « Reprendre », ou « Tout arrêter » dans le navigateur qui porte l'extension) · E — · T ✅ 🔧 | ✅ | ⛔ D-mini (📝 facultatif §3.3) |
| **comptes Vinted** : relier · libérer une place · cadence | relier ✅ (Extension, Connexions) · libérer ✅ (Mon compte → Abonnement) · cadence V ⛔ D-ext | ✅ relier (seul) · ✅ libérer (5.792, `libererPlaceExt`) · ✅ cadence | ⛔ D-mini (connexion seule) |
| **abonnement** : payer, changer d'offre / de site, résilier, reprendre, factures, carte | ✅ toutes offres (Mon compte → Abonnement, portail Stripe) | ✅ (feuille des offres `offresCompte` : payer, « Gérer mon abonnement » = portail : monter, descendre, résilier, factures, carte) | ⛔ D-mini |
| **parrainage** : son lien, ses filleuls, saisir un code | G ✅ · V **🔧** · E **🔧** (l'écran `parrainage` était fermé : la rangée « Parrainage » de Mon compte menait à l'île, aucun lien joignable) · T ✅ | saisir un code ✅ (`of8-parrain`) · son lien **📝 §3.1** | ⛔ D-mini |
| **langue, apparence** | ✅ toutes offres | ✅ (lien vers Réglages de l'app, ouvert à toutes offres) | ⛔ D-mini |
| **notifications** | ✅ toutes offres | ✅ (lien) | ⛔ D-mini |
| **support** (écrire, signaler, centre d'aide) | G ✅ · V **🔧** (la catégorie Aide était fermée : aucun moyen d'écrire au support) · E ✅ · T ✅ | aide hors ligne, Discord, « Envoyer un rapport » ✅ · écrire au support **📝 §3.2** | ⛔ D-mini |

La matrice de l'app est ENCODÉE et jugée sur la règle par `scripts/audit-tout-faire.cjs` (M1 : 17 gestes × 4 portées).

## 2. Ce qui a été corrigé (app et règle)
1. **Parrainage à 9,99 €** (Vinted et eBay) — `ECRANS_APP_EXTENSION` et `ECRANS_APP_EBAY` (api/_lib/plan-regle.js) + `parrainage`.
   L'écran ne montre que le programme de parrainage (son code, ses filleuls, ses gains) : aucune donnée de vente.
2. **Support à 9,99 € Vinted** — la catégorie « Aide » rouverte, RÉDUITE par une liste fermée `AIDE_APP_EXTENSION` (aide de l'extension,
   centre d'aide, écrire au support, signaler, suivre ses signalements, quoi de neuf, mon avis, version, téléphone ou ordinateur) ;
   « Tout va bien ? », les vérifications, la santé, le dépannage restent fermés (ils lisent ses comptes et ses colis). Règle :
   `reglageRangeeOuverte(portee, categorie, id)` ; Réglages filtre chaque rangée (`rangeeOuverteIci`).
3. **« Tout arrêter » depuis le téléphone** — page Extension (ouverte à toute offre sauf 9,99 € eBay) : quand l'extension n'est PAS
   dans ce navigateur et que rien n'est arrêté, la rangée « Arrêter tous les gestes automatiques » pose `vinted_discretion.tout`
   (le réglage synchronisé que l'extension lit dans la minute, `toutArreteDepuis` : la plus récente des trois sources gagne).
   Aucune confirmation (aucun risque, règle 10). « Reprendre » existait déjà (l'état en tête de la page).
4. **9,99 € eBay : eBay › Automatismes** — l'île « Passer à 19,99 € » au lieu d'une page dont chaque réglage est refusé par le serveur
   (`automatismesEbayFermes`, src/abonnement/porteApp.js).
5. Quoi de neuf : « Tout arrêter depuis ton téléphone » (5 langues).

### Les portes côté SERVEUR (vérifiées, exécutées par l'audit M3)
- `droitsDuPlan('extension','vinted')` : automatismes, offres auto, réglages, sans quota ; Gratuit : quotas ; 9,99 € eBay : sans automatismes.
- Route `automatismes` : 9,99 € Vinted, le PANNEAU (`par: 'extension'`) règle ses automatismes, l'app est refusée (403 `offre-extension`).
- Commandes à distance (`commandeRefus`, route `lignes-geste`) : une commande Vinted passe à 9,99 € Vinted, au Gratuit et à 19,99 € ;
  refusée à 9,99 € eBay (autre site).
- Route eBay (`decisionEbayPlan`) : 9,99 € eBay = publier, modifier, ventes, bordereaux, offres permis ; automatismes refusés ;
  9,99 € Vinted et Gratuit : eBay refusé ; 24,99 € : tout.
- IA : 9,99 € = annonces offertes (compteur du serveur, `iaOfferte`) ; IA complète dès 19,99 € (`iaPermise`).
- Routes du parrainage et de « Libérer la place » : aucune porte de portée.
- Rien de bloqué qui soit payé : aucune case « payée » n'est refusée par le serveur (le widget à 9,99 € Vinted est refusé par D-ext :
  ses chiffres vivent dans l'extension).

### Vérifié
- `node scripts/audit-tout-faire.cjs` : 22 verts ; `--prouve` : 11/11 mutations attrapées ; **rouge sur l'avant** (arbre
  `origin/claude/essentiel-extension-24dec`, audit copié dedans) : 7 rouges (M1 parrainage V/E et support V, M2a, M2c, M2f, M2g, M2j, M2k).
- `audit-essentiel-extension` (mis à la grille : parrainage, aide réduite) vert ; `audit-traduction`, `audit-quoi-de-neuf`,
  `audit-reglages-sites`, `audit-extension-claire`, `audit-article-pas-paire` verts. `audit-parametres` : 2 rouges HÉRITÉS
  (`offres-auto-sites` nommée deux fois), identiques sans ce lot.

## 3. Spécification pour le train extension 19 (ne pas écrire ici)

### 3.1 « Mon lien de parrain » dans le panneau — capacité `parrainlien`
- **Où** : la feuille des offres (`poserFeuilleOffres8`, vrm-badge.js), sous `placesHtml8(o)`, pour un compte VRM connecté (payé ou non) ;
  et Paramètres → Compte (`parametresHtml6`, bloc `compte`), une rangée « Parrainage ».
- **Fond** : `offresCompte` `quoi: 'parrainLien'` → `routeCompteVrm('parrainage', 'GET')` (session de l'extension) ; rendre
  `{ ok, code }` ; le lien = `https://vrm.center/r/<code>` seulement si `code` respecte `CODE_PARRAIN_RE` (src/abonnement/etatAbonnement.js),
  sinon « — » (jamais un lien deviné). Lecture ratée ⇒ « pas su », aucun lien.
- **Rendu** : `data-of8-mon-lien` ; le lien en texte + bouton « Copier » (`navigator.clipboard.writeText`) + lien « Voir mes filleuls »
  vers `https://vrm.center/?tab=parrainage` (écran ouvert à 9,99 € depuis ce lot).
- **Textes (5 langues)** : `of8_mon_lien` « Ton lien de parrain » · `of8_copier` « Copier » · `of8_copie` « Copié » · `of8_filleuls` « Voir mes filleuls ».
  (en : « Your referral link », « Copy », « Copied », « See my referrals » ; es : « Tu enlace de padrino », « Copiar », « Copiado », « Ver mis ahijados » ;
  it : « Il tuo link di invito », « Copia », « Copiato », « Vedi i miei invitati » ; de : « Dein Empfehlungslink », « Kopieren », « Kopiert », « Meine Empfehlungen ansehen ».)
- `audit-tout-faire` M4 dit « présent » dès que `data-of8-mon-lien` existe.

### 3.2 « Écrire au support » dans l'aide du panneau
- **Où** : `aideHtml6()` (vrm-badge.js), après le lien Discord : `<a class="rg5" href="https://vrm.center/?tab=settings&reglage=support" target="_blank" rel="noopener" data-aide6-support>`.
  La rangée `support` est désormais ouverte à 9,99 € Vinted (liste `AIDE_APP_EXTENSION`).
- **Texte** : `aide6_support` « Écrire au support » (en « Write to support », es « Escribir al soporte », it « Scrivi all’assistenza », de « Support kontaktieren »).

### 3.3 (facultatif, si Julien le veut — §4.1) « Tout arrêter » sur le petit panneau d'Orion
- Sur le petit panneau (`mini10El`, D-mini), une seule touche « Tout arrêter » / « Reprendre » qui appelle le geste existant du panneau
  (`poserToutArrete(true|false)`) : il écrit `vrmToutArrete` et le champ `ta` de la ligne `actions_compte_` de ce navigateur, que
  l'ordinateur lit (`actionsAutresNavigateurs`, `toutArreteDepuis`). Aucune requête Vinted. Capacité `minitelarret`.

### 3.4 À garder dans le train
- `libererPlaceExt` (5.792, ext-autonome) et `redigeria` / `favorisia` (5.801) : ils couvrent « libérer une place » et les 10 annonces IA
  offertes à 9,99 € depuis le panneau ; sans eux, ces deux cases redeviennent manquantes.

## 4. À décider par Julien
1. **9,99 € Vinted sur le TÉLÉPHONE : aucun geste Vinted n'est pilotable** (l'app est fermée, D-ext ; le panneau d'Orion est le tout petit
   panneau, D-mini). Ce lot rend joignables depuis le téléphone : l'arrêt et la reprise, l'abonnement, le parrainage, le support, la
   langue, les notifications. Pour aller plus loin, trois choix : (a) ouvrir l'écran « À distance » (`adistance`) à 9,99 € Vinted — il
   commande l'ordinateur (répondre, accepter, republier…) sans montrer les écrans de données ; changer UNE liste (`ECRANS_APP_EXTENSION`) ;
   (b) rendre au panneau d'Orion ses pages pour 9,99 € ; (c) garder ainsi (« passer à 19,99 € pour piloter depuis le téléphone »).
2. **L'aide réduite à 9,99 € Vinted** (support, signaler, centre d'aide) : ajoutée ici parce qu'un abonné payant ne pouvait joindre le
   support nulle part dans l'app. À confirmer.
3. Rappels du lot essentiel-extension, toujours ouverts : route `lignes-geste` gardée ouverte à 9,99 € Vinted ; CGV à réécrire
   (« tes ventes, tes achats… » à 9,99 €) avant d'ouvrir le paiement ; lignes `app_data` encore lisibles par la coque à 9,99 € (migration non écrite).
