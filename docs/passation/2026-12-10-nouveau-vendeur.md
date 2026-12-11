# 10 déc. 2026 — Accueillir un nouveau vendeur (`claude/nouveau-vendeur-parfait`)

Julien : « Je dois pouvoir accueillir des milliers d'utilisateurs sans qu'il y ait aucun souci », « on comprend à quoi sert
l'application », « tout le monde doit pouvoir comprendre », « des personnes qui prennent VRM juste pour eBay ».

Méthode : un inconnu joue TOUT le parcours sur un serveur inventé (jamais la production, jamais son compte), trois profils :
**Vinted seul avec l'extension**, **eBay seul sans extension**, **les quatre sites**. Banc `scripts/bancs/nouveau-vendeur-parcours.cjs`.

## 1. Ce que l'inconnu rencontrait (mesuré sur le build de origin/main e712bd45, 14 rouges)

| # | où | friction |
|---|---|---|
| F1 | Bien démarrer | « Étape n sur **5** » pour TOUT le monde. Un vendeur eBay seul traversait « Installe l'extension » et « Le premier import » (deux pages sans geste pour lui) |
| F2 | Bien démarrer, eBay seul | page « Ouvre tes sites / Ouvre chaque site une fois, connecté » et plein « Continuer » : rien ne lui disait de **relier eBay** |
| F3 | Ventes et Achats vides, eBay seul | « Aucun compte Vinted lié · Installe l'extension, puis ouvre vinted.fr connecté » — un ordre impossible pour lui |
| F4 | Après « Créer mon compte » | le titre disait « **Content de te revoir.** Ta boutique t'attend. » à quelqu'un qui vient d'arriver |
| F5 | Google / Discord, nouveau compte | l'écran « Nouveau compte VRM ? » entièrement en français en dur (un Italien le lisait en français) |
| F6 | Carte « Démarrer avec VRM » d'Aujourd'hui | « Étape n sur **6** » (l'ancienne liste), « Ouvrir vinted.fr » et « Télécharger l'extension » en dur |
| F7 | Centre d'aide | « Tes premières minutes » décrivait encore **huit étapes** (Bienvenue, Ta journée, Ton abonnement…) qui n'existent plus |
| F8 | Aide et confiance | aucune page « Est-ce risqué pour mon compte Vinted ? » ; « Signaler » ne disait pas comment joindre quelqu'un pour une question qui n'est pas un bug |
| F9 | Confidentialité | **eBay** (API officielle, jetons gardés côté serveur) et l'API Recherche d'entreprises (SIRET) n'étaient pas dans les sous-traitants |
| F10 | Banc de paiement | `paiement-bout-en-bout` rouge sur main (10 rouges) : le faux Stripe ne connaissait pas les coupons, le checkout répondait 503 « parrainage pas vérifié » |

## 2. Ce qui change

- **Bien démarrer : 4 étapes au plus, seulement celles qui servent** (`src/parcoursNouveau/regle.js` : `etapesMontrees`,
  `etapesPourSites`, `suivanteMontree` ; `Demarrage.jsx`). Tes sites · L'extension (si un site en a besoin) · Tes comptes ·
  L'étiquetage. **eBay seul : 3** (pas d'extension). Le premier import n'est plus une étape : il se fait seul, il est dit sur
  « Tout est prêt » dans « Ce que VRM fait seul ». Sur « Tu vends où ? », le compte suit son choix en direct (eBay seul coché ⇒
  « Étape 1 sur 3 »). La suite se juge sur les sites qu'il vient de cocher ; une page devenue inutile se saute seule. Une position
  rangée sur « historique » reste lisible.
- **eBay seul** : la page des comptes dit « Relie ton compte eBay — par sa propre page de connexion : aucune extension, aucun mot de
  passe donné à VRM » ; son plein est « Relier mon compte eBay » (« Passer cette étape » reste).
- Le sommaire dit **à quoi sert VRM** : « VRM réunit tes ventes, tes colis et ta compta au même endroit. N étapes courtes… ».
- **Ventes / Achats vides sans Vinted** (`src/ecrans/Comptabilite.jsx`, même règle que la carte du porte-monnaie :
  `plateformesAffichees`) : plus de « Aucun compte Vinted lié / installe l'extension » ; Ventes : « Dès qu'un article part sur un de tes
  sites… » ; Achats : « Aucun achat pour l'instant · un achat en brocante s'ajoute à la main ». (Sans le message d'avant, Achats
  restait sur un **squelette sans fin** : le banc juge désormais le texte du CORPS, hors barre et titre.)
- **Après inscription** : « Plus qu'une étape. Confirme ton e-mail. » (`auth.marque.presque/confirme`) ; « Renvoyer l'e-mail ».
- **Porte « Nouveau compte VRM ? »** (Google/Discord) : 22 textes passés par `tr()` (`oanv.*`, 5 langues).
- **Carte d'Aujourd'hui** : compte les étapes de CE vendeur ; libellés traduits.
- **Aide** (`scripts/aide-contenu.cjs` → `public/aide/`) : « Tes premières minutes » réécrite ; **nouvelle page
  `/aide/compte-vinted`** « Est-ce risqué pour mon compte Vinted ? » — honnête : lire = comme toi ; agir en ton nom = un risque que
  personne ne peut réduire à zéro, automatismes éteints par défaut, garde-fous réels (compte de l'onglet, une requête à la fois, 50/h,
  arrêt au captcha), ce que VRM ne fait jamais, eBay passe par l'API officielle ; « Signaler » : « Joindre quelqu'un » (adresse des
  mentions légales, page `/statut`).
- **Confidentialité** : lignes eBay Inc. et API Recherche d'entreprises ; date 10 déc.
- **Monde de paiement** (`scripts/_monde-paiement.cjs`) : coupons Stripe à la vraie forme (GET `coupons/{id}`, POST `coupons`).
- **Design v4 (relecture du coordinateur)** : la vitrine passe au noir v4 (page #0B0B0D, cartes #17171A, filet #26262B, encre
  #F5F5F7, gris #A1A1A8 ; plein BLANC, secondaire sombre ; « VRM » du titre en gris neutre, plus l'ardoise bleutée) ; la ligne du prix dit
  les DEUX offres et ce qu'elles comprennent (« Ensuite Solo 16,99 €/mois (un compte vendeur par site) ou Pro 19,99 €/mois (comptes
  illimités · bientôt), sans engagement » — elle remplace « puis 16,99 €/mois » : le même prix n'est plus écrit deux fois) ; les quatre
  sites sur UNE ligne au téléphone ; FAQ « Je vends seulement sur eBay » et lien « Est-ce risqué… » sous la question du blocage.
  Bien démarrer : plein = pilule blanche de 54 px, « Passer cette étape » en texte gris, rond à cocher sur les sites, fins segments
  de progression sous la barre, cartes #17171A. Ventes vide (sans Vinted) : UNE action, « Publier une annonce » (ouvre l'Atelier).
  Logos des sites : restés **monochromes** (règle de `src/plateformes/Marque.jsx` et de la page publique : « jamais une couleur de
  marque », une seule couleur d'accent) — pas mis en couleur malgré la demande.
- « Quoi de neuf » : `bien-demarrer-court`. CLAUDE.md §9 : une ligne (la plus ancienne déplacée dans `historique-divers.md`).

## 3. Les preuves

| contrôle | branche | origin/main |
|---|---|---|
| banc `nouveau-vendeur-parcours` (V vitrine 390/1512 sombre/clair + 5 langues, noir v4, sites sur une ligne · I inscription : faible, pris, créé · P trois profils, pilule v4 · E écrans vides) | **499 verts, 0 rouge** | rouge (F1–F4, ardoise, plein non v4) |
| banc `accueil` | 2 rouges (entrée 36,2 Ko > 26 ; film) | les MÊMES 2 rouges (36,0 Ko) |
| `audit-parcours-nouveau` (4 contrôles neufs) | 48 verts | mutation `etapesMontrees` = toutes ⇒ 2 rouges |
| `demarrage-parcours` P et D (mis à 4 étapes) | verts | — |
| `audit-traduction`, `audit-quoi-de-neuf`, `audit-centre-aide`, `audit-aide-client`, `audit-abonnement`, `audit-plans-solo-pro`, `audit-lancement`, `audit-abonnement-propre` | verts | — |
| `paiement-bout-en-bout` (route) | 6 rouges | 10 rouges |

Rouges qui restent, **présents aussi sur main**, hors de ce lot :
- `paiement-bout-en-bout` : 6 rouges après la réparation des coupons — les attentes du banc datent d'avant la règle actuelle du
  parrainage (crédit au parrain = 20 % de chaque facture, −10 % au filleul : le banc attend « un mois offert » −16,99 €) et l'ordre des
  webhooks de fin d'essai. À reprendre par le lot parrainage, pas ici.
- `demarrage-parcours` partie T (« Tout va bien ? ») : plante sur un clic (même plantage sur main).

Captures regardées : `scratchpad/captures-10dec/nouveau-vendeur/` (107 images : chaque étape, 390 sombre et clair, 1512 clair et
sombre ; `avant-main/` pour comparer).

## 4. Ce qui reste vu, pas corrigé (à dire)

- **L'aperçu du héros** : refait (voir §7) ; mais le mode exemple de main, en v4, montre « Aucun bordereau à imprimer » et
  « — » pour En attente / Disponible (la carte du porte-monnaie et le plein ne lisent pas les données d'exemple). Honnête, mais pas
  vendeur : à reprendre dans `src/modeExemple.js` / `src/exempleDonnees.js`, puis `SEUL=journee node scripts/accueil-captures.cjs`.
  Les autres captures (`expedier`, `numeros`, `compta`, `comptes`, `bureau`) ne sont plus montrées par la page (restent servies).
- Le banc `accueil` : le fichier d'entrée pèse 36,2 Ko compressés (plafond du banc 26 Ko) ; **déjà 36,0 Ko sur main** (+0,2 Ko ici :
  la ligne des deux offres et la question eBay). Aucun plafond relevé.

- **Achats vide** (tous les profils) : l'ancien écran sous la coque v4 — titre « Achats » écrit deux fois, la bulle de visite
  « Une question ? » posée sur le contenu. Même chose sur main. Relève du lot v4-écrans.
- **Aujourd'hui, compte neuf** : « Tout va bien » en tête alors que rien n'est relié, et deux cartes qui disent la même chose (« Démarrer
  avec VRM » et « Relie tes comptes »).
- **« paire »** : ~174 textes français disent encore « paire » (connu depuis le 8 nov., `useMotsArticle`) ; aucun n'apparaît sur le
  parcours d'arrivée joué ici.
- `VentesToutes.jsx` : deux phrases vides en français en dur (écran « Toutes » de l'ancien Ventes, pas sur le parcours joué).
- Anti-robot Turnstile : **éteint** en production (pas de clé de site) ; le banc n'a pas pu le jouer allumé (il faudrait un build avec
  `VITE_TURNSTILE_SITE_KEY`). Le code et l'ordre des gestes sont dans `src/captcha.js`.
- Non vérifiable sans vrai compte : les vrais e-mails (confirmation, mot de passe oublié) et leur délivrabilité, la vraie page de
  connexion eBay, un vrai paiement Stripe.

## 5. Ce qui est déjà en place (vérifié, pas refait)

Page publique (titre, sites dont eBay, prix 16,99 €, « Essayer » dans le premier écran, 5 langues) ; erreurs d'inscription en
français (mot de passe faible, e-mail déjà pris) ; confirmation d'e-mail exigée ; export RGPD (`/api/compte?mode=mes-donnees`) et
suppression (`mode=supprimer`, 30 jours si le compte n'est pas vide) ; aperçu sans abonnement (extrait net, reste flouté) ; résiliation
en 2 touchers à la fin de période ; webhook signé et rejoué sans doublon ; impayé (`past_due`) dit « impayé ».

## 6. Ce que Julien doit faire pour ouvrir aux autres (dans l'ordre)

1. **`public/legal/editeur.js`** : remplir les 9 champs à `null` (raison sociale, forme, adresse, SIRET, immatriculation, TVA,
   téléphone, directeur de la publication, médiateur). Tant qu'un champ est vide, **le serveur refuse d'ouvrir le paiement**.
   L'e-mail de contact y est déjà, le même que `src/contact.js`.
2. **Stripe** (tableau de bord) : créer le prix mensuel **16,99 €** avec la clé de recherche **`vrm_mensuel`** ; pour Pro, le prix
   19,99 € et sa clé dans `STRIPE_PRIX_PRO` sur Vercel. Poser sur Vercel `STRIPE_SECRET_KEY` et `STRIPE_WEBHOOK_SECRET` (le webhook
   vers `https://vrm.center/api/compte?mode=webhook`). Essayer d'abord en mode test, puis passer en mode réel.
3. **Faire relire** CGV, CGU, confidentialité et le formulaire de rétractation par quelqu'un du métier.
4. **Supabase** → Authentication : Site URL `https://vrm.center` et les Redirect URLs ; **SMTP personnalisé** (les e-mails de
   confirmation partent sinon par le petit service de Supabase, limité) ; **confirmation d'e-mail obligatoire**.
5. **E-mails de VRM** (relances, factures) : poser `RELANCES_SMTP_*` et `RELANCES_EXPEDITEUR` (domaine avec SPF/DKIM). Quand le
   prestataire est choisi (Brevo prévu), l'ajouter à la table des sous-traitants de la confidentialité.
6. **Anti-robot** (dans cet ordre, sinon plus personne ne se connecte) : créer le site Turnstile chez Cloudflare (vrm.center) ;
   poser `VITE_TURNSTILE_SITE_KEY` sur Vercel et déployer ; **ensuite seulement** activer Turnstile dans Supabase avec la clé secrète.
7. Quand tout est posé : mettre `vrm_reglages.abonnement_obligatoire` à `'1'` **et** `ACCES_OFFERT = false` dans
   `src/accueil-reglages.js` (« Gratuit pour l'instant » et « Sans carte bancaire » disparaissent de la page) ; `PRO_OUVERT = true`
   quand le prix Pro est posé.
8. (Facultatif) Publier l'extension sur le Chrome Web Store, puis `EXTENSION_SUR_LE_STORE = true` : l'étape « extension » propose
   alors la boutique au lieu du zip.

## 7. Reprise du 10 déc. fin d'après-midi (revue du coordinateur après les captures)

Julien : « trop d'écriture, ça marche pas ». La vitrine et les premiers pas passent au v4 SOBRE.

- **Vitrine** (`src/Accueil.jsx`, `src/accueil/accueil.css`) : l'icône v4 dans la barre ; sous le titre UNE ligne (« Colis, numéros et
  compta prêts chaque matin. ») ; les prix en DEUX lignes (« **Solo 16,99 €/mois** · un compte vendeur par site », « **Pro 19,99 €/mois**
  · comptes vendeurs illimités · bientôt ») ; à droite (1512) / dessous (390) UN téléphone DROIT et entier avec le vrai Aujourd'hui v4
  (`public/accueil/journee-*.webp` refaites par `SEUL=journee node scripts/accueil-captures.cjs`) — plus d'ordinateur derrière, plus
  de perspective ni de flottement ; les trois « peurs » et la plaque des plateformes retirées (les logos sont dans le héros) ; TROIS
  bénéfices (icône, titre, une ligne) ; « Comment ça marche » en trois lignes (Crée ton compte · Relie tes sites — eBay sans
  extension · Tout arrive seul), le prérequis (extension, ordinateur, navigateurs servis) derrière un « ? » replié ; les offres
  (nom, prix, une ligne) ; TROIS questions (risque pour mon compte — avec Confiance —, eBay seul, l'arrêt) ; la fin sans paragraphe ;
  le pied légal inchangé. Clés `accueil.hero.sousCourt`, `accueil.prix.{solo,pro}{Nom,Ligne}`, `accueil.benef.*`, `accueil.comment.*`,
  `accueil.offre.{solo,pro}.court` (5 langues) ; `accueil.prix.soloPro` retirée.
- **Bien démarrer** : rangées de sites de 56 px, rond de coche 28 px, logos 24 px (la rangée entière est la cible).
- **Ventes vide** (`Comptabilite.jsx`) : UNE ligne (« Tes ventes de tous tes sites arrivent ici. ») et UN plein blanc v4 centré :
  « Publier ma première annonce » (eBay parmi ses sites, pas Vinted) sinon « Relier un site » — aussi pour un vendeur Vinted.
- **Audits ajustés au nouveau contrat** : `audit-accueil-navigateurs` B5 (sans étape titrée « extension », le « ? » doit nommer les
  navigateurs) ; `audit-confiance-publique` L2 (le lien Confiance vit dans la réponse « risque », la question sécurité est retirée).
- **Banc** `nouveau-vendeur-parcours` : + vitrine (aucun texte visible > 12 mots hors « ? », téléphone droit chargé, prix sur deux
  lignes, 3 bénéfices à icône, 3 étapes, 3 questions, pied légal, 1512 texte à gauche / aperçu à droite, pilule blanche + pilule
  sombre) ; + chaque page de Bien démarrer (aucun texte > 12 mots) ; + Ventes vide (une action, la bonne, pilule 54).
- **Paiement** (déjà couvert, relancé) : `audit-abonnement` (103 verts : essai, Solo/Pro, carte refusée ⇒ `past_due` « impayé »,
  webhook rejoué, factures, résilier / reprendre), `audit-mails-cycle`, `audit-abonnement-propre`, `audit-rappel-prelevement`,
  `audit-plans-solo-pro` verts.
- **Balayage « un seul vendeur »** : aucun pseudo ni e-mail de vendeur dans le code exécuté (seulement des commentaires datés) ;
  `ADRESSE_COLLECTRICE` (api/_lib/proprietaire-email.js) et `src/contact.js` sont l'adresse de l'éditeur, voulues ;
  `audit-vendeur-generaliste` vert (« sneakers » jamais imposé) ; l'euro seul est une décision (§3 International).
- **Annonces vide** : « Aucune annonce en ligne pour l'instant. » (5 langues) au lieu de « Ouvre ton site avec l'extension » — faux
  pour un vendeur eBay seul ; le banc interdit désormais « avec l'extension » aux écrans vides d'eBay seul.
- **Preuves (fin de reprise, après fusion de main 30f0ad37)** : banc `nouveau-vendeur-parcours` 598 verts, 1 rouge instable (« annonces
  vide » mesuré avant le rendu, capture correcte) ; les nouveaux contrôles de la vitrine joués sur l'arbre d'avant (824f61e9) : 11 rouges.
  Audits verts : traduction, accueil-navigateurs, confiance-publique, sans-carte, plans-solo-pro, textes-courts, lancement,
  accueil-images, comptes-sup, quoi-de-neuf, parcours-nouveau, boutons, icônes, abonnement (103), mails-cycle, abonnement-propre
  (audit), rappel-prelevement, export-rgpd, suppression-differee, suppression-oauth, vendeur-generaliste. Banc `export-donnees` vert.
- **Rouges présents AUSSI sur main (mesurés sur un build de origin/main a73e7034)** : `paiement-bout-en-bout` 14 rouges (14 sur main),
  `compte-supprime` 7 (7 sur main : la carte de compte de Paramètres v4, les règles de données restent vertes),
  `abonnement-propre` rendu 26 (27 sur main) : ces bancs de rendu attendent les écrans d'avant la v4 (Paramètres, Abonnement) et
  l'ancien parrainage. À reprendre avec le lot v4-paramètres / parrainage. Les règles serveur (essai, carte refusée ⇒ impayé,
  webhook rejoué, résiliation, factures, aperçu) sont vertes dans `audit-abonnement`.
