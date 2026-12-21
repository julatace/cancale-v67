# 19 déc. 2026 — L'app intelligente : fiabilité (compte rendu à Julien), robot qui guide, ce qui ne va pas

Branche `claude/app-intelligente-19dec`. Demande de Julien (19 déc.) : « une application intelligente qui sait lorsque les
données sont fiables ou ne sont pas fiables et n'affiche pas les données qui ne sont pas fiables… qui va apprendre avec
l'utilisateur… bravo, je vois que tu as 4 comptes Vinted connectés… je vois que tu es sur Kops… un compte professionnel ».
Puis la correction : « si c'est affiché pour l'utilisateur, ça sert à rien… il faut que tu fasses un compte rendu pour
qu'après, moi, j'ai ça dans mes statistiques ». Et pour les alertes : « il faut pas que ce soit du spamming, et il faut que ça
soit expliqué ». Aucune IA, aucune clé (§2.9) : des règles écrites sur SES données.

## A. La fiabilité — jamais montrée au vendeur, comptée pour Julien

- `src/fiabilite/verdict.js` (pur) : le verdict d'une notion — `undefined` (on lit) · `pas_su` · `perime` · `partiel` · `sur`
  — sur dix notions (annonces, ventes, achats, colis_envoyer, colis_retirer, transporteur, retrait, benefice, sites,
  extension), chacune avec la fenêtre de SON propriétaire (24 h `A_RELIRE_MS`, 2 j `FRAICHEUR_ACHATS_J`, 12 h
  `PUB_COLIS_MAX_MS`). Les raisons sont une liste FERMÉE de codes (`RAISONS`).
- Les **invariants** (« un chiffre qui se contredit ») : `invariantsColisEnvoyer` (total ≠ somme des sites, plus de retards que
  de colis, « 0 colis » avec une liste de colis) et `invariantsColisRetirer` (urgents/prêts > total, liste ≠ nombre). Cassé ⇒
  la carte des chiffres (`src/design/carteChiffres.js`), le badge et le widget (`src/resumeCarte.js aExpedierPourCarte`)
  écrivent « — » ; la contradiction part dans le compte rendu.
- **Aucun texte neuf à l'écran** : un chiffre sûr se montre tel quel ; un chiffre pas sûr garde les conventions qui existent
  (« — », « au moins ») ; `affichage(verdict)` dit au plus le geste qui EXISTE déjà (`ms.p.arouvrir.vinted`).
- Le compte rendu : `src/fiabilite/rapport.js` écrit UNE ligne `app_data` par vendeur, id `vrm_fiabilite`, par `withOwner`
  (owner = le vendeur), forme convenue avec l'Administration (`claude/admin-technique-19dec`, `assemblerFiabilite`) :
  `data = { v: 1, at: ISO, jours: { 'AAAA-MM-JJ' (Paris): { <notion>: { e, r? } } }, rev }` — 30 jours au plus, la dernière
  photo du jour gagne, des codes seulement. Lecture ratée ⇒ rien écrit ; 30 min au moins entre deux écritures ; comparer-et-
  échanger sur `rev`. Pas dans SYNC_KEYS (jamais dans `main`). Envoyé par le robot invisible (`src/robot/Intelligence.jsx`)
  après 20 s de calme. La route de l'Administration ne lit que `select=owner,jours:data->jours` derrière
  `proprietaireInstallation` (403 sinon) : c'est elle qui dessine le tableau.

### Les affichages pas fiables trouvés (inventaire)
| écran | cas | ce qui est fait |
|---|---|---|
| Carte des chiffres, badge Colis, widget | `vrm_colis_aposter` qui se contredit (total ≠ somme, « 0 colis » + liste) | « — » + `contradiction` |
| Carte « à retirer » | `vrm_colis_retirer` : liste ≠ nombre, urgents/prêts > total | « — » + `contradiction` |
| Achats « à retirer » | colis arrivé il y a plus de 21 jours, toujours « à retirer » (Julien : « retirés depuis 3 semaines ») | `retrait = perime` + anomalie `colis-garde` ; masquer la ligne = agent Achats |
| Achats, Colis | transporteur vide dans le tuple publié (« transporteur inconnu ») | `transporteur = partiel` ; le bon transporteur (DHL/GLS, Mondial Relay) = agents colis/achats |
| Ventes, Annonces, Achats | lectures des comptes de plus de 24 h / 48 h | `perime` + anomalie `compte-coupe` / `achats-vieux` |
| Bénéfice | `vrm_benefice_jours` : son `at` ne bouge qu'au changement (pas une fraîcheur) | jugé sur la COUVERTURE des prix d'achat (`partiel`, `prix_achat_manquants`) |
| Ligne de conseils | « compte à relire » doublait la coupure | dédoublonné (`src/robot/dits.js`) |

## B. Le robot qui guide

- `src/robot/profil.js` : le profil, chaque signal PROUVÉ, l'inconnu vaut silence (nombre de comptes Vinted, pro LU dans le
  profil, Leboncoin/Vestiaire/eBay par Mes sites, Kops/VTools LUS, extension, Orion, première semaine, prix d'achat, sites
  choisis, langue, écrans ouverts).
- `src/robot/guide.js` : le catalogue, le rythme, la mémoire (`vrm_robot_guide`, SYNC_KEYS). Un message à la fois, au calme
  (page visible, aucune feuille, 4 s sans geste, 20 s après une autre île), sur un écran qui le concerne, jamais la nuit
  (22 h–8 h Paris), un conseil par jour (deux anomalies), une fois par événement. « Non merci » = jamais ; « Plus tard » = pas
  avant 7 jours ; deux « Non merci » sur une sorte ⇒ elle ne parle plus que sur Ma journée. Il apprend : écrans ouverts
  (ce qu'il utilise passe devant), filtres (`retenirFiltre` / `filtreHabituel`, prêts pour les écrans).
- L'île (`src/robot/ileMessage.js`) : la pilule calme (titre + phrase ≤ 8 mots, le robot qui lit puis sourit / relie / plisse
  les yeux) ; un toucher la déplie : « Pourquoi je te dis ça » lisible en entier, Plus tard / Non merci côte à côte, le geste
  plein en dernier (comme « Reconnu par VRM »).
- Réglages → Aide → « Le robot » (`src/robot/ReglagesRobot.jsx`) : couper ses conseils (ce qui ne va pas reste dit), l'état
  de chaque message, les écrans les plus ouverts, « Tout remettre à zéro ». Une seule mémoire (`src/robot/memoire.js`).

| id | sorte | dit quand (prouvé) | phrase (fr) | geste |
|---|---|---|---|---|
| kops / vtools | explique | l'outil a été LU | Tes achats Kops arrivent dans Achats. | Achats |
| pro | explique | un profil Vinted LU « pro » | Tes factures se préparent dans Factures. | Factures |
| orion | bravo | Orion entendu sur l'iPhone | Orion lit Vinted sur ton iPhone. | — |
| vinted-n | bravo | ≥ 2 comptes (événement = le nombre) | {n} comptes Vinted reliés. | Mes comptes |
| vinted-1 | bravo | 1 compte, première semaine | Ton compte Vinted est relié. | Annonces |
| sites-n | bravo | ≥ 2 sites reliés | {n} sites reliés, tout est réuni. | Mes sites |
| relier-leboncoin / -vestiaire / -ebay | suggere | Vinted relié, site LU pas relié, pas choisi dans « Où vends-tu ? », habitué | Tu vends aussi sur Leboncoin ? | Mes sites |
| particulier | astuce | tous ses profils LUS particulier, Argent jamais ouvert | Argent suit tes seuils de particulier. | Argent |
| republier / favoris | astuce | ordinateur, extension à jour, jamais ouvert | Republie tes annonces en un toucher. | l'écran |

## C. Ce qui ne va pas — dit une fois, expliqué, un geste

`src/robot/anomalies.js` : `colis-garde` (arrivé il y a plus de 21 j), `compte-coupe` (pas lu depuis 24 h, grâce 30 min,
événement `uid:dernière lecture` : reconnecté puis recoupé ⇒ une nouvelle fois ; la notification serveur de
`claude/extension-etat-visible-19dec` a sa propre mémoire `vrm_deco_dit`, même règle de nuit), `achats-vieux` (4 jours),
`vente-sans-bordereau` (ne parle que si Ventes publie `bord: false` sur `vrm_colis_aposter.liste` — pas encore publié :
point d'intégration). « Ignorer » tait CET événement pour de bon. Les contradictions ne sont JAMAIS dites au vendeur : elles
vont dans `vrm_fiabilite`.

## Contrôles
- `node scripts/audit-fiabilite.cjs` (55 verts ; `--prouve` 16/16 mutations ; rouge sur origin/main).
- `node scripts/audit-robot-conseils.cjs` (76 verts : matrice nouveau · Vinted 1 · Vinted 4 · pro · Kops · Leboncoin seul ·
  tous les sites · anglais ; `--prouve` 20/20 mutations ; rouge sur origin/main).
- Banc `scripts/bancs/robot-guide.cjs` (45 verts, 390 et 1512 sombre, 390 clair ; ajouté au lot CI part 3).

## Points d'intégration pour les autres agents
- Ventes (`claude/achats-refonte-19dec` ou Colis) : publier `bord: false|true` sur chaque élément de `vrm_colis_aposter.liste`.
- Achats (`claude/achats-refonte-19dec`) : `colisGardeDepassee(pub)` pour retirer/griser un « à retirer » de plus de 21 j ;
  `verdictTransporteur` pour « — » au lieu de « transporteur inconnu ».
- Mes chiffres / stats (`claude/style-mes-chiffres-19dec`, PR #2282) : `affichage(verdict(...))` ⇒ `montrer` / `auMoins` / `tiret`.
- Onglets des sites (`claude/onglets-sites-19dec`) : `verdictSites(etats)`.
- Écrans à filtres : `retenirFiltre(m, ecran, val)` / `filtreHabituel(m, ecran)` par `src/robot/memoire.js`.
- Administration (`claude/admin-technique-19dec`) : lit `vrm_fiabilite` (forme ci-dessus, vérifiée par audit-fiabilite §6).

Geste de Julien : aucun geste technique ; dire oui ou non au visuel de l’île (captures dans la PR).
