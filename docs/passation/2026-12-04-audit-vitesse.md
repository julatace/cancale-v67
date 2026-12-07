# 4 déc. — Audit vitesse (chantier A5, branche `claude/audit-vitesse`)

Lancement public : temps de chaque écran (banc `budget-vitesse`), poids du paquet, lectures Supabase en double ou
lourdes (§4.4). Lot MOTEUR : aucune règle de calcul, aucun chiffre, aucun texte d'écran changé (sauf la ligne « Quoi
de neuf »). Pas touché : `vinted-sync-extension/`.

## 1. État mesuré sur `origin/main` (banc `budget-vitesse`, 390 px tactile, ×1, base inventée au volume réel)

| écran | lectures neuf / 2ᵉ | Ko lus neuf / 2ᵉ | en double neuf / 2ᵉ | JS+CSS neuf |
|---|---|---|---|---|
| Ma journée | 136 / 129 | 3 170 / 338 | 8 / 6 | 1 984 Ko |
| Ventes | 128 / 123 | 2 772 / 323 | 4 / 4 | 1 940 |
| Annonces | 117 / 118 | 3 130 / 683 | 3 / 1 | 1 913 |
| Achats | 139 / 132 | 2 772 / 321 | 4 / 2 | 1 913 |
| Stock | 112 / 115 | 2 654 / 317 | 2 / 2 | 1 901 |
| Messages | 111 / 114 | 3 407 / 659 | 4 / 2 | 1 901 |
| Argent | 83 / 89 | 3 224 / 968 | 1 / 1 | 1 901 |
| E-mails | 112 / 115 | 2 654 / 317 | 2 / 2 | 1 901 |

Lectures en double sur les 16 ouvertures : **48** — `relais_ext` 16, `panel_num_reserves` 12, `vinted_accounts` 6,
`vrm_blocked_accounts` 6, `vrm_veille_chiffres` 4, compteurs `nItems` du parcours 4. Aucune lecture de ligne entière
(`entieres` 0 partout) ; côté `api/`, aucun `select=data` sur une ligne lourde (txn, label, email_bord, main, commandes).

## 2. Corrigé

1. **Deux lectures `cache: 'no-store'` identiques parties au même moment n'en font qu'une** (`src/lecturesPartagees.js`).
   Le partage laissait passer TOUTE lecture `no-store`. Elle rejoint désormais une lecture identique EN COURS partie
   depuis ≤ 100 ms (`JOINT_STRICT_MS`), sans écriture entre les deux (`gen`) ; jamais une réponse finie (le sens de
   `no-store` — la relecture d'un comparer-et-échanger — est gardé). Un autre mode (`reload`…) passe toujours tel quel.
2. **Les compteurs du parcours d'arrivée rejoignent le partage ordinaire** (`lireLignesParcours`, src/App.jsx) : la
   carte de Ma journée et l'écran plein (deux montages de `useParcoursArrivee`) les lisaient deux fois à 0,3 s. 2 s de
   partage, vidé par toute écriture et chaque signal `vrm:ext` ; la relecture des 10 s reste neuve.
3. **`relais_ext` n'est plus relu 1,5 s après une lecture réussie** (`demarrerRelais`, téléphone seulement) : la
   relance n'est utile que si la session n'était pas là (`undefined`) ou si la lecture a raté (`null`).
4. **Les clés de rangement sorties de leurs modules** (`src/importStockCles.js`, `src/clesDemarrage.js`) : la coque
   importait une seule chaîne de `importStock`, `bilanMinute`, `notifsBonMoment`, `prixMiniCalcul` — le module entier
   (et tout ce que les autres écrans lui empruntent) partait dans le morceau App. Chaque module ré-exporte sa clé.
   ⚠️ Essayé et RETIRÉ : `discretion.js` (le morceau JaugeActions, chargé par Ma journée, l'emportait aussitôt avec
   `Discretion.jsx` : Stock +8 Ko) ; `epingles.js` et `accueilReste/appelBienvenue.js` (leurs audits copient le module
   seul dans un dossier temporaire — gain 6 Ko, pas la peine de toucher deux audits).

## 3. Après (même banc, même machine)

- Lectures en double sur les 16 ouvertures : **48 → 29** (`relais_ext` et `nItems` : 0). Ma journée 136 → 130–133
  lectures (neuf), 129 → 126 (2ᵉ).
- Démarrage (`audit-poids-demarrage`, déterministe) : **1 497 → 1 487 Ko** compressés (morceau App 951 → 941 Ko).
  Messages, fichiers réellement chargés (même passe) : 1 996 → 1 992 Ko.
- ⚠️ Le total « JS+CSS » par écran du banc varie de ±10 Ko d'une passe à l'autre du MÊME build (les morceaux chargés
  dans la fenêtre dépendent du temps) : un gain de quelques Ko ne s'y lit pas, se lit dans `audit-poids-demarrage`.

## 4. Preuves

| contrôle | sur origin/main | après |
|---|---|---|
| `audit-lectures-partagees` (test 14 neuf : no-store) | **3 rouges** | vert ; `--prouve` 14/14 mutations rouges (2 neuves ; 2 motifs périmés `tout-precis`, `fond-partout` remis sur le code actuel — ils étaient « motif introuvable » sur main) |
| `budget-vitesse.json` baissé (`relais_ext`, `nItems` plus permis en double, 20 entrées) | **4 rouges** (journee, annonces, build de main) | vert (28/28) ; 8 écrans verts (112/112) |
| `audit-cles-demarrage` (neuf) | **rouge** | vert ; `--prouve` 2/2 mutations rouges |
| `audit-poids-demarrage` | 1 497 Ko | 1 487 Ko |
| `audit-relais`, `audit-listes-recherche`, `audit-accueil-reste`, `audit-discretion`, `audit-idees29`, `audit-import-autre-outil`, `audit-accueil-nouveaux`, `audit-quoi-de-neuf`, `audit-traduction` | — | verts |

## 5. Ce qui reste (le plus gros d'abord)

1. **La CSS du démarrage : 2,8 Mo (384 Ko compressés), bloquante.** Mesuré : les règles dont une classe n'existe nulle
   part dans le code ne pèsent que 1 % ; le poids est fait de couches de redéfinitions (`:root:root:root…`, 1 456
   règles) empilées design après design. Seul un ménage écran par écran, captures à l'appui, la ferait baisser.
2. **Le morceau App : 941 Ko compressés**, `App.jsx` lui-même 1,8 Mo de source sur 6 Mo ; 1 196 imports statiques.
   D'autres modules ne sont là que pour une fonction ou deux (`rechercheUnique`, `photosVinted`…) : chacun demande
   de lire ses usages.
3. **`panel_num_reserves` lu 2 fois par ouverture** (1,1 s et ~5 s) : volontaire (numéros réservés par l'extension,
   `lireEnVol` sans mémoire au-delà du vol, §5 numéros) — pas touché.
4. **À chaque 2ᵉ ouverture, ~225 Ko relus en entier** : `email_bord_*` 81 Ko, `email_track_*` 77 Ko, `main` 65 Ko.
   Une lecture incrémentale (copie de l'appareil, comme `harvest_*`) demanderait de traiter les lignes supprimées :
   pas fait ce soir.
5. Les offres en attente (`harvest_*_conv_*`, ~400 Ko à froid) rapatrient tous les messages de la conversation : il
   faudrait une projection serveur (fonction SQL) pour n'en garder que l'offre.

## 6. Gestes de Julien

Aucun.
