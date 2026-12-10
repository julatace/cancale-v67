# 10 déc. 2026 — Chargement rapide (« tu cherches seulement les informations qu'on voit »)

Julien (10 déc. après-midi) : « ça doit être beaucoup plus rapide de chargement. Ne cherche pas forcément toutes les pages :
tu cherches seulement les informations qu'on voit, et au fur et à mesure ça doit charger. Beaucoup plus fluide, beaucoup plus
rapide. » Branche `claude/chargement-rapide-10dec`, empilée sur #1926 (`claude/chargement-stable-10dec`).

## Ce qui a été mesuré d'abord (base au volume, 390, banc `lectures-ouverture`)

À l'ouverture de Ventes, **93 lectures** partaient avant que l'écran soit montré (appareil neuf), 109 à la 2ᵉ ouverture —
presque toutes d'un bloc, ~4 s après le lancement, juste après la liste des comptes. Parmi elles, celles que seul un AUTRE
écran montre : le passage « À faire » de la cloche (sa pastille, ses lectures de commandes par compte, eBay programmées…),
la veille des chiffres et les contrôles de nuit (carte d'Aujourd'hui, Fiabilité), les relances (Ventes), le journal de ce
que l'extension a capté (la feuille « Depuis ta dernière visite »), les têtes d'Aujourd'hui (colis Mondial Relay, suivis,
bordereaux reçus par e-mail) parties avec les commandes.

## La règle : `src/lecturesEcran.js`

- `LECTURES_ECRAN` : chaque **lot** de lectures et les écrans (onglets) qui le **montrent dès leur ouverture**.
- `apresEcran(lot)` : ouvert sur un écran qui le montre ⇒ tout de suite. Ailleurs ⇒ attend que l'écran ouvert soit **montré**
  (`AttenteEcran` conclu : `noterEcranPret`), puis un repos du navigateur (`requestIdleCallback`, 1,5 s au plus) ; passer sur
  un écran qui le montre le libère aussitôt ; **au plus 8 s** (`PLAFOND_MS`) quoi qu'il arrive. Avant que la coque dise son
  onglet (le préchargement part avant elle), un lot attend.
- La **porte sur `fetch`** (`installerPorteEcran`, posée la dernière) : les lignes qu'un seul écran montre, lues par des
  appelants dispersés, se déclarent dans `RETENUES` (lot + motif de l'`id`). Une lecture GET d'une de ces lignes (un seul
  filtre `id`, `eq.` ou `like.`) attend `apresEcran(lot)`, puis part **telle quelle** (même adresse, mêmes en-têtes, même
  réponse ; un échec reste un échec). Écriture, route, autre table, `in.(…)`, `or=` : jamais retenus.

Lots posés :

| lot | quoi | montré par |
|---|---|---|
| `cloche` | le passage « À faire » (src/App.jsx) et sa pastille (`push_journal`, `push_journal_lu`) | Aujourd'hui |
| `tetesJournee` | colis Mondial Relay, suivis, bordereaux reçus par e-mail, bordereaux captés (préchargement) | Aujourd'hui, Ventes, Achats, Bordereaux |
| `veille` | `vrm_veille_chiffres`, `vrm_controle_nuit`, `vrm_controle_installation` | Aujourd'hui, Réglages |
| `relances` | `vrm_relances_*` | Ventes |
| `arrivee` | `capte_journal_*` (la feuille « Depuis ta dernière visite ») | Aujourd'hui (sa carte) |

Ce qui n'est **pas** retenu, exprès : tout ce qui décide d'un numéro (dressings, commandes, `main`, numéros, brouillons,
coffre — leur ordre d'arrivée compte, §5) ; les présences et appareils de l'extension (`peutAgir` en décide l'état des boutons :
un bouton qui changerait après « montré » bougerait) ; tout ce qu'une carte du haut de l'écran pourrait montrer.

## Rien ne bouge (vidéo de Julien, 10 déc. 15:28 — priorité donnée par la coordination)

Mouvements relevés image par image (10 i/s, 77 images) : Aujourd'hui, deux cartes « Retirée partout » insérées EN TÊTE après
l'écran (tout descend de ~147 px) ; Argent, la ligne « Vu à 13:22 » de la copie retirée (tout remonte de ~10 px) et une copie
d'Argent prise par la version d'avant (« ≥ 102 € ») ; Achats, le titre remonte d'environ 10 px de la copie à l'écran vrai, puis la case
saute seule de « En route » à « À retirer » (#1927) ; Ventes, la copie (5 rangées, prix « — ») est remplacée par 2 rangées.

- **« Retirée partout »** (src/ecrans/Comptabilite.jsx `CarteRetraits`, src/retrait/FeuilleRetrait.jsx `rangee`) : la place est décidée à
  la 1re image d'après la liste rangée sur l'appareil — UNE rangée de 72 px, les ventes défilent de côté ; vide le temps du
  morceau et des lectures ; plus rien à faire ⇒ « Retraits à jour » à la même place ; une liste arrivée après l'image flotte au-dessus
  de la barre d'onglets (`data-rpg-place="flottante"`, src/natif/v3.css).
- **Une copie d'un autre build n'est plus montrée** (src/copieEcran.js `copieMontrable`) — même règle que la copie peinte avant l'app.
- **Banc `scripts/bancs/reperes-fixes.cjs`** : à chaque image, la position de chaque repère (élément qui porte son propre texte,
  reconnu par ce texte sans chiffres) ; R1 aucun repère ne bouge de plus d'1 px sans geste ; R2 la case pleine ne change pas seule.
  Ajouté au job CI « Bancs sous WebKit ». Ici (Chromium, CPU ×2, machine chargée) : avant 1 défaut (journee:retraits, −156 px à
  9,5 s), après 0 sur 10 chargements.

### Suite : la forme d'attente v4 au pixel (Aujourd'hui, Argent)

- `src/Squelette.jsx` (`V4`) et `index.html` (`.bs-v4`, même table) : chaque os est posé à la place MESURÉE du bloc de l'écran vrai
  (`scripts/bancs/_sonde-blocs.cjs`, 390 sombre ; y relatifs au haut du corps, 70 px). Il couvre les pilules, le libellé, le grand
  chiffre, la ligne dessous, les barres, la répartition, le premier repli (Argent), et le graphe, le bouton plein, les deux cases et
  les photos (Aujourd'hui). Une liste « Retirée partout » rangée ⇒ sa rangée est réservée et tout le reste descend de 84 px, dans
  l'app comme avant elle (`data-vrm-boot-retraits`, public/demarrage-theme.js). L'ordinateur garde l'ancienne forme.
- `reperes-fixes` R3 : chaque os vu doit tenir DANS le bloc vrai du même nom et du même rang (même bord gauche, ±2 px). Pour
  Aujourd'hui et Argent, un squelette montré sans os est rouge.
  Build d'avant : 2 rouges (« aucun os »). Après : vert (journee, journee:retraits, compta ; neuf et retour ; `BANC_LENT=600`).
- Rouges présents AVANT comme APRÈS (pas causés ici) : Annonces (R1 : les rangées remontent de 3 px vers 7 à 9 s ; R2 :
  « En ligne » devient choisi tard) ; Achats (« En route » → « À retirer », #1927).
- « données du 23 nov. » (Ventes, son téléphone) : c'est `vrm_fraicheur`. Le serveur a un incident `casse:vinted:ventes` ouvert
  depuis le 23 nov. Lu en base (lecture seule) : 4 de ses comptes n'ont plus de ventes relues depuis le 23 nov.
  (`harvest_*_orders_sold` capturé le 23 nov.) ; 2 l'ont été le 8 et le 10 déc. La date est donc VRAIE. Elle mérite une ligne
  en tête avec le geste (« ouvrir Vinted sur ces comptes »), pas une note grise en bas. Pas fait ici.

## Preuves

| contrôle | avant (chargement-stable) | après |
|---|---|---|
| `lectures-ouverture` (7 écrans × neuf/2ᵉ) | 52 défauts | vert ; `MUTATION=tout` : 45 défauts |
| `audit-lectures-ecran --prouve` | — | vert ; 7/7 mutations rouges |
| `reperes-fixes` (Chromium) | 1 défaut | 0 |
| `budget-vitesse` | — | 112 contrôles, 0 rouge, aucun plafond relevé (une passe intermédiaire rouge : `vrm_room` lu deux fois sur Stock, corrigé par `vrmFond`) |
| `chargement-stable` | — | 2 rouges : `ventes · retour · S1` (y385→0, intermittent, déjà sur main d'après 2026-12-10-chargement-stable.md) et `plat_ebay · retour · S1 0,0014` (non instruit) |
| `audit-lectures-partagees`, `audit-lecture-bornee`, `audit-tdz`, `audit-variables`, `audit-traduction`, `audit-quoi-de-neuf`, `audit-attente-copie`, `audit-chargement-sans-vide`, `audit-retirer-partout(-auto)`, `copie-ecran.test` | — | verts |

Lectures parties AVANT que l'écran soit montré (base de volume, 390, CPU ×1, une passe, machine à une charge de 20 à 30) :

| écran | avant (neuf / 2ᵉ) | après (neuf / 2ᵉ) |
|---|---|---|
| Aujourd'hui | 95 / 118 | 81 / 117 |
| Ventes | 90 / 101 | 62 / 96 |
| Annonces | 72 / 101 | 61 / 96 |
| Achats | 93 / 110 | 84 / 102 |
| Stock | 93 / 100 | 91 / 98 |
| Messages | 73 / 89 | 66 / 56 |
| Argent | 53 / 71 | 50 / 56 |

Les TEMPS (`iphone-rapide`, 390 @3, CPU ×4, 4G) n'ont pas pu être mesurés proprement : la machine partagée était à une charge
de 20 à 33 (écran utile à chaud mesuré entre 26 et 41 s, avant comme après). Deux passes seulement, aucune médiane valable : rien n'est
annoncé. À refaire sur une machine calme (`scratchpad/rapide/mesure2.sh`, ou le job CI « Vitesse d'ouverture »).

## Ce qui reste

- La forme v4 au pixel est faite pour Aujourd'hui et Argent. Reste : Ventes, Achats (4 cases avec #1927), Annonces, Messages,
  Stock, eBay. Méthode : `_sonde-blocs.cjs`, puis une table dans `V4`, puis la classe de repère dans `reperes-fixes` (`VRAI`).
- Ventes : les blocs sous la liste (« 1 vente à confirmer », « données du… ») dépendent de la longueur de la liste. Les monter
  au-dessus, sur une ligne réservée.
- Le décalage d'environ 10 px copie → écran vrai vu sur l'iPhone (Achats, Argent) ne se reproduit pas sous Chromium : à juger sous WebKit (CI).
- Achats : le saut de case — #1927.
- Les objectifs de temps (< 2 s avec la copie, < 3,5 s à froid, aucune tâche > 200 ms) ne sont PAS tenus. Ce qui les retient est
  structurel : 2 Mo de JS au démarrage, une feuille de style de 2,8 Mo, le rendu de `Comptabilite` (34 000 lignes).
- Autres lots à retenir candidats (pas faits, par prudence) : les présences et appareils de l'extension (l'état des boutons en
  dépend), les e-mails d'achats lus sur Ventes (`fetchRetoursAchat`), `ext_appareil_*`.
