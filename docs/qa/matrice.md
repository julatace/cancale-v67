# Matrice QA — chaque geste, dans chaque situation d'un vendeur (21 déc. 2026)

Demande de Julien (21 déc.) : « Tu dois vérifier que chaque action marche, peu importe l'abonnement… regarder tous les
cas de figure possibles envisageables pour les utilisateurs. Chaque cas doit être minutieusement étudié. »

Ce fichier est la **carte** : les axes (qui est le vendeur, où il est, avec quoi), et pour chaque geste ce qui doit
arriver. Le **banc qui l'exécute** : `scripts/bancs/parcours-offres.cjs` (parties S, A, R ci-dessous). Les autres cases
sont tenues par les bancs et audits existants, nommés case par case (§6). Ce qui ne l'est par rien est dit « non
couvert » (§7) : un trou nommé vaut mieux qu'une case verte inventée.

**Légende des résultats attendus**

| code | sens |
|---|---|
| ✔ | marche (le geste part, ou l'écran est net) |
| ✔q | marche **sous quota** (compté par le serveur, le geste de trop est refusé 429 avec sa raison et l'offre qui l'ouvre) |
| ⛔+ | refusé **avec la bonne offre proposée** (403 « plan »/« plateforme »/« comptes », phrase « rien n'est parti » + offre) |
| 👁 | **lecture seule / aperçu** : extrait net, reste flouté, `inert`, aucune écriture, carte d'offre — avec sa raison |
| ? | « **pas su** » : rien ne part, la raison et le geste à faire sont dits (réessayer, se reconnecter, mettre à jour) |
| 🔒 | pas connecté : écran de connexion / 401, rien ne part |

---

## 1. Les axes

### 1.1 L'offre (la source de vérité : `api/_lib/plan-offres.js` + `api/_lib/plan-regle.js`)

| situation | ce que dit la grille de Julien (21 déc., décision finale) | ce que fait **origin/main** (c5e6a492d2) | ce que fait **claude/offres-finales-21dec** |
|---|---|---|---|
| **Gratuit** 0 € | 1 compte Vinted ; 5 republications / **mois** ; 10 messages aux favoris / **mois** ; 2 offres acceptées seules / jour ; app floutée, ventes toujours enregistrées | 5 republications / mois ✔ ; 10 favoris / **SEMAINE** ✗ ; 2 offres / jour ✔ ; **aucune limite de comptes** ✗ ; app en aperçu ✔ ; ventes enregistrées par `lignes-geste` ✔ ; phrase publique « 5 achats reliés par mois, 10 favoris par semaine » ✗ | 10 favoris / mois ✔ ; 1 compte (064) ✔ mais place prise par une simple vérification ✗ et bordereau d'un 2e compte refusé ✗ |
| **Extension** 10 € / 100 € an | extension complète, jusqu'à **5** comptes Vinted, Vinted seul ; dans l'app **colis + impression des bordereaux** (à SON numéro ou au titre) ; ni N° VRM, ni filigrane, ni compta, ni achats↔ventes, ni CRM, ni Kops, ni LBC/VC/eBay | Vinted seul ✔ ; gestes sans quota ✔ ; **aucune limite de comptes** ✗ ; app **entièrement floutée** (Ventes/colis compris) ✗ | 5 comptes ✔ ; `ECRANS_EXTENSION` nomme des onglets **déplacés** (`colis`, `cat_bord`, `cat_expedition`, `retraits` ⇒ `ventes`/`achats`) : Ventes reste floutée ✗ ; bordereau capté jamais rangé en base ✗ |
| **Tout VRM** 20 € / 200 € an | tout, comptes illimités ; essai 3 jours sans carte | ✔ (id `pro`) ; mais une 4e offre **« Une plateforme » 15 €** est encore vendue et essayable ✗ | ✔ ; `solo` n'est plus vendu ni essayé |
| **Essai en cours** | = Tout VRM | essai sans carte = son plan ✔ (aussi sur 15 € ✗) | ✔ Tout VRM seul |
| **Essai fini** | retour au Gratuit, données d'avant nettes | ✔ (`finAncien`) | ✔ |
| **Résilié / impayé** | retour au Gratuit, données d'avant nettes | `canceled`, `unpaid` ⇒ Gratuit + `finAncien` ✔ ; `past_due` (Stripe réessaie) garde l'offre ; résiliation demandée garde l'offre jusqu'à la fin de période ✔ | ✔ |
| **Pas connecté** | écran de connexion | 401 partout ✔ | ✔ |
| (hors grille) paiements pas ouverts | — | `abonnement_obligatoire` ≠ '1' ⇒ **tout est libre pour tout le monde** (plan `null`) : c'est l'état tant que Julien n'a pas ouvert les paiements | idem |
| (hors grille) ancien abonné 15 € | — | sa plateforme seule (règle Solo), jamais rien retiré | reconnu par sa clé Stripe ; Kops retiré |
| (hors grille) propriétaire | tout | ✔ | ✔ |

**Écarts entre la grille et `origin/main`** (mesurés par `parcours-offres.cjs`, section « grille ») : 9 sur main, 4
sur `claude/offres-finales-21dec` (+ 1 invariant rouge et 1 défaut de base, §8). Tous appartiennent à
`claude/offres-finales-21dec`, qui porte la grille finale.

### 1.2 L'état de l'extension (règle de l'app : `peutAgir`, `src/agir/` ; de l'extension : `garde`/`gardeStricte`, `permisGeste`)

absente · installée mais ancienne (`extSait` = `retard`) · connectée à un AUTRE compte VRM · connectée sans onglet
vinted.fr · connectée et à jour · en pause 429/403 (`vrmPauseVinted`) · vérification anti-robot / prudence · plafond
d'actions atteint (50/h, réserve 5, plafond du jour) · **(nouveau)** permis du serveur muet (`permisGeste` : seul un
« oui » PAYANT de moins de 15 min vaut ; sinon la base `vrm_acces` ; sinon rien ne part).

### 1.3 Les comptes

0 · 1 · 2 · 5 · 6 comptes Vinted ; Leboncoin / Vestiaire / eBay connectés ou non ; un compte **exclu** (hors totaux,
jamais nommé) ; un compte vu par Kops / V-Tools (= Vinted).

### 1.4 L'appareil

iPhone 390 px (Safari iOS, Orion avec l'extension) · ordinateur Chrome 1512 px · clair / sombre · FR, EN, ES, IT, DE.

### 1.5 Le réseau

en ligne · hors ligne (file d'envoi, gestes « qui vendent » refusés hors ligne) · base injoignable (`BaseInjoignable`,
une fois) · premier accès lent (porte de confidentialité, `mode=abonnement` lent).

### 1.6 Les données

compte neuf (rien) · gros compte (1 800 achats, 151 annonces : `_base-volume`) · doublons (titres identiques, N° en
double) · articles sans marque, sans prix, sans N°.

---

## 2. Les gestes de l'extension × l'offre (serveur : `POST /api/compte?mode=permis`)

Exécuté par `parcours-offres.cjs` **S1** sur `api/compte.js` réel (fausse base PostgREST, aucun Stripe). Chaque demande
porte un faux `plan: 'pro'` : il ne change rien (le plan vient de la base).

| geste (sorte · site) | Gratuit | Extension | Tout VRM | essai | essai fini | résilié | `past_due` | `unpaid` | pas ouvert | pas connecté |
|---|---|---|---|---|---|---|---|---|---|---|
| republier · vinted | ✔q 5/mois | ✔ | ✔ | ✔ | ✔q | ✔q | ✔ | ✔q | ✔ | 🔒 |
| message favori · vinted | ✔q 10/**mois** (main : semaine ✗) | ✔ | ✔ | ✔ | ✔q | ✔q | ✔ | ✔q | ✔ | 🔒 |
| offre acceptée seule (`accepte:`) | ✔q 2/jour | ✔ | ✔ | ✔ | ✔q | ✔q | ✔ | ✔q | ✔ | 🔒 |
| refus sous SON seuil (`refuse:`) | ✔ (non compté) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | 🔒 |
| contre-offre automatique | ⛔+ | ✔ | ✔ | ✔ | ⛔+ | ⛔+ | ✔ | ⛔+ | ✔ | 🔒 |
| baisse par règle | ⛔+ | ✔ | ✔ | ✔ | ⛔+ | ⛔+ | ✔ | ⛔+ | ✔ | 🔒 |
| republication automatique | ⛔+ | ✔ | ✔ | ✔ | ⛔+ | ⛔+ | ✔ | ⛔+ | ✔ | 🔒 |
| relier un achat | ⛔+ | ✔ (grille : pas d'achats↔ventes — le geste extension reste) | ✔ | ✔ | ⛔+ | ⛔+ | ✔ | ⛔+ | ✔ | 🔒 |
| bordereau · vinted | ✔ (obligation d'envoi) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | 🔒 |
| son clic (répondre, accepter/contre-offrir à la main) | ⛔+ (**Q1**) | ✔ | ✔ | ✔ | ⛔+ | ⛔+ | ✔ | ⛔+ | ✔ | 🔒 |
| Leboncoin / Vestiaire / eBay (tout geste) | ⛔+ plateforme | ⛔+ plateforme | ✔ | ✔ | ⛔+ | ⛔+ | ✔ | ⛔+ | ✔ | 🔒 |
| 2e compte Vinted (grille) | ⛔+ « comptes » | ✔ jusqu'à 5, ⛔+ au 6e | ✔ | ✔ | ⛔+ | ⛔+ | ✔ | ⛔+ | ✔ | 🔒 |
| compteur du Gratuit muet | ? 503 « réessaie » | — | — | — | ? | ? | — | ? | — | — |
| accès `vrm_acces` muet | ? (grille) — **main : passe** ✗ | ? | ? | ? | ? | ? | ? | ? | ✔ | — |

Le même geste rejoué (brouillon → suppression → mise en ligne d'une même annonce, `cle`) ne se recompte pas.

## 3. Les écrans de l'app × l'offre (règle : `src/abonnement/offresApp.js` `apercuDeLEcran`)

Exécuté par **A** (la règle, sur l'onglet que le geste OUVRE VRAIMENT après `ONGLETS_DEPLACES`) et **R** (l'app rendue).

| geste de l'app (onglet demandé ⇒ onglet réel) | Gratuit | Extension | Tout VRM / essai | essai fini · résilié | pas ouvert |
|---|---|---|---|---|---|
| imprimer un bordereau (`cat_bord` ⇒ `ventes`) | 👁 (imprimer par le panneau de l'extension) | **✔ (grille)** — main et offres-finales : 👁 ✗ | ✔ | 👁 lignes d'avant la fin nettes | ✔ |
| colis à envoyer (`colis` ⇒ `ventes`) | 👁 | **✔ (grille)** — 👁 ✗ | ✔ | 👁 | ✔ |
| retraits / codes de retrait (`retraits` ⇒ `achats`) | 👁 | ✔ (grille, à confirmer **Q3**) — 👁 ✗ | ✔ | 👁 | ✔ |
| ventes, annonces, stock, messages | 👁 | 👁 | ✔ | 👁 | ✔ |
| Argent, compta, URSSAF, export | 👁 (export fermé) | 👁 | ✔ | 👁 | ✔ |
| relier achat↔vente, N° VRM, filigrane, CRM, Kops | 👁 / ⛔+ | ⛔+ | ✔ | ⛔+ | ✔ |
| Automatismes (réglages, prix mini) | ✔ (par le serveur) | ✔ | ✔ | ✔ | ✔ |
| Paramètres, Abonnement (changer d'offre, résilier, reprendre) | ✔ | ✔ | ✔ | ✔ | ✔ |
| Mes comptes Vinted | 👁 | ✔ (offres-finales) / 👁 (main) | ✔ | 👁 | ✔ |
| extension, connexions, premiers pas, parrainage, à distance | ✔ | ✔ | ✔ | ✔ | ✔ |
| compteurs du Gratuit (« 3/5 ce mois-ci ») dans Abonnement | ✔ net, lus du serveur, « — » s'il n'a pas compté | — | — | ✔ (0/5) | — |

## 4. Les gestes × l'état de l'extension (toutes offres qui permettent le geste)

| état de l'extension | dans l'app (`peutAgir`) | dans l'extension |
|---|---|---|
| absente | bouton éteint visible + raison (« installe l'extension »), rien n'est envoyé | — |
| ancienne version | « mets à jour », la capacité manquante nommée (`extSait` = `retard`) | — |
| autre compte VRM | lecture seule, « connecte l'extension à CE compte » | `permisGeste` lit SA session : le geste compte pour le compte VRM de l'extension |
| pas d'onglet vinted.fr | « ouvre vinted.fr » ; rien ne part (republication : `vintedPage`) | idem |
| pause 429/403 | l'heure de reprise dite | `vinted-pause`, aucun geste |
| captcha / prudence | arrêt dit une fois, reprise par SON geste | `verification`, `tout-arrete` |
| plafond d'actions | « N/50 cette heure », réserve de 5 pour ses clics | `trop-d-actions`, place rendue si rien n'est parti |
| permis serveur muet | — | ? « VRM ne répond pas… réessaie dans une minute » ; un « oui » payant de < 15 min vaut |
| quota du Gratuit plein | carte d'offre Extension | `quota` (429), « rien n'est parti », offre Extension |

Tenu par : `audit-actions-app` (§M), `audit-coherence`, `audit-offres-serveur`, `audit-abonnement-extension`, le banc
`robot-relie`. **Non couvert par un banc rendu** : la combinaison « quota plein » × panneau de l'extension (§7).

## 5. Comptes, appareil, réseau, données

| axe | cases | tenu par |
|---|---|---|
| comptes 0 / 1 / 2 / 5 / 6 | 0 : premiers pas ; 2 au Gratuit et 6 à l'Extension : ⛔+ « comptes » (grille, offres-finales) ; compte exclu : hors de tous les totaux | `parcours-offres` S6 ; `choix-compte`, `comptes-sup` |
| LBC / VC / eBay connectés | Tout VRM seul ; au Gratuit / Extension ⛔+ plateforme, l'écran du site en 👁 | `parcours-offres` S1 ; `rendu-sites`, `solo-plateformes` |
| 390 / 1512, clair / sombre | rien ne déborde, cible 44 px, carte d'offre touchable | `abonnement-propre`, `boutons-parfaits`, `parcours-offres` R |
| 5 langues | carte d'offre, bandeau d'essai, refus de l'extension traduits | `audit-traduction`, `abonnement-propre` (en) |
| hors ligne / base injoignable | une phrase, aucune écriture, aucun « 0,00 € » inventé ; geste qui vend : jamais différé | `pannes-balayage`, `morceau-relance-unique` |
| compte neuf / gros compte / doublons / sans marque-prix-N° | vides dits une fois ; `au moins` ; N° en double rouge ; aucun rapprochement par ressemblance | `ventes-vide-email`, `coherence-donnees`, `audit-identite` |

## 6. Ce qui a été lancé (21 déc., origin/main c5e6a492d2)

| contrôle | résultat |
|---|---|
| `scripts/bancs/parcours-offres.cjs` (S + A) | 44 verts, 0 rouge ; **10 écarts à la grille** (dits) |
| `parcours-offres.cjs --prouve` | témoin vert, **8/8 mutations attrapées** (essai fini gardé, `unpaid` gardé, LBC permis, baisse au Gratuit, republication sans quota, plan lu de la demande, Gratuit voit tout, Automatismes floutés) |
| `parcours-offres.cjs` sur `claude/offres-finales-21dec` (`BANC_RACINE`) | **1 rouge** (onglets fantômes) ; 5 écarts |
| `parcours-offres.cjs PARTIES=R` (app rendue, vrai `dist/` de main, 390 tactile et 1512, sombre) | Ventes : Gratuit et résilié en aperçu sans écriture ✔, Tout VRM et essai nets ✔ ; **Extension : Ventes floutées** (écart grille) et sa carte dit « Dans l’offre **Une plateforme** » (offre à 15 € que la grille retire) ; compteurs du Gratuit rangés sous « Pourquoi ? » de la rangée Gratuit (ni vus d’emblée, ni dans la carte d’aperçu) |
| `parcours-offres.cjs PARTIES=R`, relancé le 22 déc. (banc corrigé : réseau coupé hors localhost, « Pourquoi ? » touché) | **11 verts, 0 rouge, 3 écarts** : Extension × Ventes floutées (390 et 1512 ; à 1512 aucun bouton « Imprimer » visible), favoris du Gratuit comptés « 0/10 cette semaine » (et coupé « cette se… » à 390 px) ; « Republications 3/5 ce mois-ci » lu du serveur ✔ |
| audits `audit-offres-serveur`, `audit-abonnement`, `audit-abonnement-propre`, `audit-abonnement-extension`, `audit-plans-solo-pro`, `audit-essai-trois-jours`, `audit-porte-ecriture`, `audit-offre-publique`, `audit-acces-serveur-sql`, `audit-offres-auto`, `audit-coherence` | tous verts |

## 7. Non couvert (aucun banc ne le rend aujourd'hui)

- Le panneau de l'extension rendu pour chaque offre (quota plein, refus « comptes », « plateforme ») : à faire par
  `claude/ext-offres-21dec`.
- Orion iPhone : le paquet Orion n'est jugé qu'en lecture (`audit-*` d'Orion) ; aucun banc ne joue un geste payant depuis
  Orion.
- Le passage d'une offre à l'autre EN DIRECT (Stripe change le prix ⇒ webhook ⇒ `abonnements.plan`) : entre le
  changement et le webhook, `permis` décide sur l'ancienne offre (fenêtre de quelques secondes, jamais un prélèvement).
- Le premier accès lent (porte de confidentialité + `mode=abonnement` à 10 s) × chaque offre.

## 8. Questions à Julien (rien n'est tranché à sa place)

- **Q1** — Au Gratuit, chaque geste « à la main » passé par l'extension (répondre à un acheteur, accepter ou
  contre-offrir à la main, depuis le panneau) est refusé (« offre payante ») : règle du 12 déc. « sans abonnement, aucune
  action, même un clic ». La grille du 21 déc. ne le dit pas. Le garder ?
- **Q2** — Gratuit / Extension : les places des comptes Vinted sont prises « par les premiers vus », pour toujours ;
  aucun geste ne permet de **choisir** son compte ni de **libérer** une place (la matrice demande « ajouter un compte /
  libérer une place »).
- **Q3** — Extension : les retraits (codes de retrait, onglet Achats) font-ils partie de « tes colis » ?
- **Q4** — `past_due` (Stripe réessaie le prélèvement, jusqu'à ~3 semaines) : l'offre reste complète pendant ce temps
  (règle actuelle). Confirmé ?

## 9. Défauts trouvés (21 déc.) — détail, preuve et branche propriétaire : rapport de la session qa-matrice

| # | gravité | case | défaut | preuve | branche |
|---|---|---|---|---|---|
| D1 | action qui échoue | Extension × imprimer un bordereau (app) | `ECRANS_EXTENSION` nomme `colis`, `cat_bord`, `cat_expedition`, `retraits` : ces onglets sont **déplacés** (`ONGLETS_DEPLACES` ⇒ `ventes`/`achats`), jamais montés ; Ventes reste floutée, rien ne s'imprime dans l'app | `BANC_RACINE=<offres-finales> parcours-offres` : invariant A rouge | claude/offres-finales-21dec |
| D2 | action qui échoue | Gratuit/Extension × bordereau capté | `harvest_{uid}_label_{tx}` n'est pas dans `FAMILLES_GESTE` (`api/_lib/lignes-geste.js`) : la base refuse le bordereau, l'app n'a rien à imprimer (« Bordereau lu, mais la base ne l'a pas enregistré ») | `parcours-offres` S7 (grille) | claude/offres-finales-21dec |
| D3 | mauvaise porte | Gratuit × 2 comptes | une simple vérification (`verifier: true`) d'un 2e compte prend LA place du Gratuit, pour toujours ; aucune façon de libérer une place | S6 sur offres-finales | claude/offres-finales-21dec |
| D4 | mauvaise porte | Gratuit × bordereau d'un 2e compte | refusé « comptes » : contredit « un bordereau n'est jamais refusé (obligation d'envoi) » | S6 sur offres-finales | claude/offres-finales-21dec |
| D5 | fuite payante | main × Gratuit | 10 messages aux favoris par SEMAINE (grille : par mois) ; aucune limite de comptes (Gratuit 1, Extension 5) ; offre 15 € vendue et essayable | S3, S6 sur main | claude/offres-finales-21dec (corrigé là) |
| D6 | fuite payante | main × accès illisible | `vrm_acces` muet ⇒ plan `null` ⇒ un compte Gratuit passe tout geste payant | S5 sur main | claude/offres-finales-21dec (corrigé là) |
| D7 | message trompeur | main × Extension × carte d'aperçu | « Dans l’offre Une plateforme » (15 €) ; phrase publique du Gratuit « 5 achats reliés par mois, 10 messages aux favoris par semaine » | R (capture `ventes-extension-390.png`), `plan-offres.js` | claude/offres-finales-21dec |
| D8 | message / cosmétique | Gratuit × Abonnement | « 3/5 republications » rangé sous « Pourquoi ? » : le vendeur ne voit pas où il en est ; à 390 px « 0/10 cette se… » est coupé | R | claude/parametres-clairs-21dec |
