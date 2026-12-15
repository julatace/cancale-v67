# 15 déc. 2026 — Essai de 3 jours · aide « Téléphone ou ordinateur ? » · page publique « Combien je déclare ? »

Branche `claude/declare-aide-essai-15dec`. Demande de Julien (15 déc., après l'étude des concurrents
`docs/passation/2026-12-15-etude-concurrents.md`) : « absolument parfait, aucun défaut » ; « Je veux trois jours au final ».

## 1. L'essai gratuit passe à 3 jours (remplace 7)

**Une seule règle** : `api/_lib/essai-regle.js` — `ESSAI_JOURS = 3`, `ESSAI_JOURS_AVANT = 7` (les essais commencés
avant), `ESSAI_METADONNEE = '3j'`, `debutEssaiStripe(sub)`, `dureeEssaiLue`, `debutEssaiDeduit`. Tout le reste la lit :

| où | quoi |
|---|---|
| `api/compte.js` | `trial_period_days: ESSAI_JOURS`, `essaiJours`, métadonnée `essai`, `CGV_VERSION = '2026-12-15'` ; la route d'abonnement rend `debutEssai` (lu dans `trial_start` de Stripe) |
| `api/_lib/relances-essai.js` | `DUREE_ESSAI_JOURS = ESSAI_JOURS` ; le début se déduit par `debutEssaiDeduit` |
| `api/_lib/mail-textes-cycle.js` | le courriel n7 dit 3 jours, 5 langues |
| `src/accueil-reglages.js` | `ESSAI_JOURS = '3'` (accueil, tarifs) |
| `src/accueilReste/essaiBilan.js` | `periodeEssai` : début lu (`abo.debutEssai`) sinon déduit ; `duree`, `debutSur` ; le bilan est « partiel » si le début n'est pas sûr |
| `src/ecrans/Reglages.jsx` | la jauge de l'essai a pour maximum la durée RÉELLE de CET essai (`data-essai-duree`), rien si elle n'est pas sue ; `|| ESSAI_JOURS` |
| `src/App.jsx` | trois `|| 7` → `|| ESSAI_JOURS_PN` |
| `public/legal/cgv.html` | « essai gratuit de 3 jours », « à l'issue des 3 jours », rappel « pendant l'essai, puis la veille de sa fin », « un essai déjà commencé garde la durée et la date de fin annoncées à sa souscription », mise à jour du 15 décembre 2026 |
| `scripts/aide-contenu.cjs` → `public/aide/` | « 3 jours d'essai » (régénéré) |
| `src/aideFiches.js` | « Trois jours gratuits au début, sans engagement. » |

Les autres « 7 jours » du code ne changent pas (laissez-passer hors ligne de `src/porteHorsLigne.js` — seul son
commentaire a bougé —, délais d'envoi, fenêtres de lecture…).

**Un essai en cours garde la date annoncée — comment c'est garanti** : la fin d'un essai est `trial_end`, posée par
Stripe à la souscription ; aucun code ne la réécrit (contrôle E1 de l'audit : aucun `trial_end` envoyé, aucune mise à
jour d'abonnement qui toucherait l'essai). Le nouveau `trial_period_days` ne vaut que pour les NOUVELLES souscriptions.
Ce que VRM dérive de l'essai (jauge, bilan, relances) lit le début réel (`trial_start`) ; à défaut, `debutEssaiDeduit` :
s'il reste plus de 3 jours avant la fin, c'est forcément un essai de 7 jours d'avant (début = fin − 7 j, sûr) ; sinon
début = fin − 3 j, dit « pas sûr » (le bilan devient partiel, jamais faux).

**Calendrier d'un essai de 3 jours** (vérifié par l'audit) : J1 bienvenue (webhook) · J2 rappel de prélèvement (essai qui
sera prélevé, fenêtre 1–3 j de `rappel-prelevement`) · J3 la veille de la fin (J-1). Le courriel « pendant ton absence »
(`JOURS_INACTIF = 3`) et les relances j1/j3 ne partent plus que pour un essai de 7 jours d'avant.

**Après l'essai** : l'aperçu flouté reste inchangé (`src/abonnement/apercu.js`, banc `abonnement-propre`).

**Audit** : `node scripts/audit-essai-trois-jours.cjs [--racine=…] [--prouve]` — R1–R6 (une règle, lue partout),
T1–T3 (balaie src, api, public/legal, public/aide, aide-contenu : aucun texte d'essai à 7 jours en 5 langues, aucun
`essaiJours || 7`, aucun `trial_period_days … 7`, commentaires retirés), C1–C3 (CGV), E1–E4 (essai en cours), M1–M2
(courriels). Rouge sur origin/main (14 contrôles) ; `--prouve` : 11/11 mutations rouges. Audits mis à jour :
`audit-abonnement` (3, `essai]=3j`), `audit-accueil-reste` (E7), `audit-comptes-sup`, `audit-plans-solo-pro`
(CGV du 15 déc.), bancs `accueil`, `paiement-bout-en-bout`, `_monde-paiement` (`trial_start`).

### Gestes Stripe de Julien
- **Rien à régler dans le tableau de bord pour la durée** : elle vit dans le code (`trial_period_days` envoyé à chaque
  Checkout). Le prix `vrm_mensuel` n'est pas touché.
- À vérifier, facultatif : dans les réglages d'e-mails clients de Stripe, le rappel de fin d'essai. VRM envoie déjà le
  sien la veille ; si celui de Stripe est allumé, regarder quand il part pour un essai de 3 jours (non vérifié ici : le
  tableau de bord n'est pas joignable depuis la session) et l'éteindre s'il fait doublon. L'événement
  `customer.subscription.trial_will_end` n'est pas utilisé par VRM.

## 2. Aide « Téléphone ou ordinateur ? »

Paramètres → Aide → **Téléphone ou ordinateur ?** (rangée `telephone-ordinateur`, icône `telOrdi` ajoutée à `ICON_PATHS` — `device` est celle du widget —, dans `categories.js`
et `categoriesV4.js`). Deux listes groupées natives (`Groupe`, `Rangee`, `Glyphe`), un « Pourquoi ? » replié, aucun
bouton (c'est une aide à lire).

- **Sur l'iPhone : VRM et Orion** — voir ventes, colis et codes de retrait · recevoir les alertes de vente (VRM ajouté à
  l'écran d'accueil, `src/notifsBonMoment.js`) · lire annonces et ventes (Orion) · répondre aux messages (Vinted,
  Leboncoin, Vestiaire) · photographier un article au bon cadre (studio photo) · lancer un geste vers l'ordinateur
  (« À distance »).
- **Sur l'ordinateur : Chrome et l'extension** — publier sur chaque site · republier en série · écrire aux favoris ·
  contre-offres · modifier plusieurs annonces · baisser les prix par règle · retirer partout un article vendu.

Les lignes vivent dans un module pur (`src/aide/telephoneOrdinateur.js`), chacune avec SA preuve, vérifiée par
`node scripts/audit-telephone-ordinateur.cjs [--prouve]` : P1 la capacité est dans `EXT_CAPACITES` ; P2 la ligne « Ici,
je peux » du panneau (`vrm-accueil.js`, `PEUX`) n'est jamais une série « depuis l'ordinateur » côté iPhone, et l'est
côté ordinateur ; P3 le geste est dans `ADIST_GESTES` ; P4 le fichier existe ; P5 l'icône est dans `ICON_PATHS` ; T1 les
5 langues ; T2 ≤ 8 mots, jamais « paire », aucune mention d'IA (décision : rien d'IA annoncé au téléphone), jamais
« imprimer » (selon l'imprimante, on ne sait pas) ; B1 la rangée est rendue et rangée dans l'Aide. Rouge sur origin/main
(11 contrôles) ; 14/14 mutations rouges.

## 3. Page publique « Combien je déclare ? » — vrm.center/combien-je-declare

Sans compte, servie comme `/tarifs` : `src/main.jsx` (morceau à part, `pageDeclare()`), réécriture `vercel.json`,
`public/sitemap.xml`. **Aucune fonction `api/` ajoutée** (12 au plus). Titre et description posés par le script de la
page (CSP : aucun script en ligne). 5 langues (`src/i18n/langues/*/declare.js`, `ajouterTextes`, sélecteur de langue en
pied de page). Rien de ce qui est saisi ne part : ni requête, ni stockage, ni suivi de visite.

**Les règles viennent de l'app** (`src/declare/regleDeclare.js`). Choix fait : la page est un morceau du MÊME paquet, elle
IMPORTE les règles de l'app au lieu d'en porter une copie — rien ne peut diverger. Pour l'URSSAF, la règle de l'app vit
dans `src/App.jsx` : la page importe sa copie **refabriquée par script** `api/_lib/urssaf-regle.js` (celle du serveur,
`node scripts/audit-rappel-urssaf.cjs --recopie`).

| notion | règle de l'app |
|---|---|
| ce que calcule chaque statut | `profilFiscal` (src/profilFiscal.js) — **le statut n'est jamais deviné** : rien de choisi ⇒ rien calculé ; « Je ne sais pas » ⇒ l'aide neutre (`AIDE_NEUTRE`) et les pages officielles |
| ce qu'on touche | `fraisVintedSelon`, `FRAIS_LEBONCOIN` (exportée ce jour d'`src/ouVendre.js`, la fiche d'un article la lit aussi), `toucheSur`, `SOURCES_FRAIS` (Vinted : pricelist + aide 550 ; Leboncoin : legal.htm ; relevés le 15 nov. 2026, cités avec leur date) |
| eBay, Vestiaire | **aucun barème vérifié** (pages jamais ouvertes) : non calculés, dit ; le vendeur peut poser ce qu'il a reçu, lu sur son relevé |
| Vinted d'un micro-entrepreneur | compte particulier ou Pro : pas su ⇒ non calculé (comme l'app), relevé possible |
| DAC7 | `verdictDac7` (30 ventes ou plus de 2 000 €, en centimes ; une moitié manquante n'est jamais « sous ») |
| cotisations | `aPayerUrssaf`, `tauxDe` ; taux par défaut `tauxMicro({activite:'vente'})` = 12,4 % = `TAUX_URSSAF_DEFAUT`, modifiable (taux courants : versement libératoire, ACRE avant/depuis juillet 2026, composés par `tauxMicro`) ; un taux hors 0–50 % est dit, jamais remplacé en silence |
| seuils de l'année | `jaugeSeuils` / `seuilsDe(2026)` : plafond 203 100 €, TVA 85 000 € / 93 500 € ; une année sans seuils vérifiés ⇒ rien comparé |
| chiffre d'affaires | l'argent reçu (règle de l'app) ; un site dont l'argent reçu n'est pas su ⇒ « au moins », le site nommé ; compté le jour où l'argent est reçu (commande finalisée), jamais le virement vers la banque — aucun « versement » dans les textes (contrôle T1, sauf le nom légal « versement libératoire ») |

Mention « Information, pas un conseil fiscal » ; lien discret « Tout ça, automatiquement : essayer VRM » (`/?inscription`).

**Audit** : `node scripts/audit-combien-declare.cjs [--racine=…] [--prouve]` — R1 les règles importées ; R2 aucun nombre
de seuil ni de taux écrit dans la page (règle, écran, textes des 5 langues) ; C1–C24 la page = les fonctions de l'app
(cotisations sur 6 montants et taux, DAC7 aux bornes 29/30 ventes et 2 000,00/2 000,01 €, seuils aux bornes, statut jamais
deviné, total partiel nommé, relevé, saisies illisibles dites) ; F1 eBay/Vestiaire jamais par barème, sources datées ;
T1 textes ; P1 servie (route, réécriture, plan du site, titre, description, ≤ 12 fonctions) ; P2 rien ne part. Rouge sur
origin/main (31 contrôles) ; 16/16 mutations rouges.

## Doutes
- **Référencement d'une page de l'app monopage** : le titre et la description sont posés par le script ; un moteur qui
  n'exécute pas le JavaScript voit ceux d'`index.html`. Une page statique dédiée serait mieux indexée, mais elle devrait
  recopier les règles (refusé : la règle de l'app d'abord).
- Un essai de 3 jours n'a plus de relance j1 du matin : la bienvenue, le rappel de prélèvement et la veille suffisent.
- La ligne de rappel d'essai de la coque (« il reste N jours ») se montre dès le premier jour (elle s'allume à 3 jours ou
  moins) : voulu ? À lui de dire.
- Le laissez-passer hors ligne reste à 7 jours (ce n'est pas l'essai).
- La page ne compte pas les visites (le suivi des pages publiques a une liste fermée de pages, côté serveur aussi) : à
  ajouter si Julien veut le chiffre.

## Gestes de Julien
- Aucun pour la durée de l'essai (voir « Gestes Stripe » ci-dessus : seulement vérifier l'e-mail de fin d'essai de Stripe).
- Partager l'adresse `vrm.center/combien-je-declare` s'il le souhaite.

## 2e jet (15 déc. soir) — « ça ne doit pas demander le relevé, et c'est éteint, c'est moche »

- **Plus AUCUN champ « reçu / relevé »**. Page publique : Vinted ne prend pas de frais au particulier (`fraisVintedSelon('particulier')`),
  donc reçu = montant. Le compte Vinted est SON choix (segment Particulier / Pro, jamais deviné) ; en Pro ou pas choisi, Vinted reste
  « — » et nommé. eBay et Vestiaire : « Frais non vérifiés », nommés, jamais comptés à 0, rien demandé. Un seul bouton plein
  « Remplir tout seul avec VRM » → `/?inscription` (essai de 3 jours).
- **Dans l'app** (Argent → Déclarer, qui existait déjà) : bloc « Par site » (`SitesDeclarer`, `src/declare/declareSites.js`) bâti sur
  `vinted_urssaf_mois` (la même ligne que le héros, `ventesDeclarables`, date où l'argent est reçu) ; un site `pasSu` = « Pas lu : non
  compté », « — », et le toucher ouvre son écran. Aucun champ.
- **Visuel** : jetons `--n-*` (clair #F2F2F4/#FFF ; sombre = noir v4 #0B0B0D/#17171A), grand chiffre héros 64 px, cartes de site à
  leur marque (`LogoSite`, deviendra `MarqueSite` à la fusion de rendu-sites), capsules, segment iOS, colonne résultat fixe à l'ordinateur.
  Une phrase ≤ 8 mots par bloc, le reste sous « Pourquoi ? ».
- Contrôles : `audit-combien-declare` (A1 aucun relevé, A2 Par site, T1 un seul plein, T2 textes courts ; `--prouve` 24/24) ;
  banc `declare-aide` 124/124 (aucun champ relevé, un plein, héros ≥ 44 px, 4 marques, AA ≥ 4,5:1 fond composé, aucun gris interdit,
  particulier ⇒ 3734,56 et « eBay » seul nommé).
