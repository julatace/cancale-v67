# 30 nov. 2026 — « L'app bug trop » / « ça vibre de partout » (iPhone)

Julien, mot pour mot, juste après la garde du toucher fantôme (#1518) : « L'app bug trop », puis « Tout prend trop de
temps à charger et ça vibre de partout c'est pas ouf », « Ça fait pas qualité », « Tout bug ». `navigator.vibrate`
n'existe pas sur Safari iPhone : « ça vibre » = l'écran qui BOUGE tout seul. Vercel : aucune erreur serveur sur 24 h.
Base (lecture seule) : aucun plantage client noté depuis le 28 nov. (`plantage_*`), le dernier écran tombé (« Icon is
not defined », Achats · Colis, 23 nov.) est corrigé depuis.

## 0. L'outil : banc `scripts/bancs/ecran-immobile.cjs`

Le réglage de `toucher-juste.cjs` (Chromium 390 × 844 @3, tactile, processeur ×4, réseau lent, service worker et copies
d'écran, base inventée `_base-volume`). Personne ne touche : tout ce qui bouge bouge seul. Chaque écran ouvert de page,
15 s, relevé à chaque image : I1 « bouges » (un bloc déjà affiché qui change de place ou de taille VISIBLE > 2 px), I2 CLS
(layout-shift), I3 briques d'attente revenues après du contenu, I4 premier contenu / copie / dernier mouvement, erreurs JS.
`FILM=<dossier>` fait une planche d'images 0–15 s par écran (CDP screencast) — regarder la planche fait partie du test.
Outils de diagnostic : `CAUSE=1` (blocs ajoutés, avec leurs parents), `SUIVRE='<expression>'` (une valeur suivie image
par image), `SONDE_JS='<expression>'` (lue à la fin).

⚠️ WebKit ne s'installe pas dans ce conteneur (téléchargement Playwright refusé par le proxy) : mesures Chromium ; la CI
a WebKit (`iphone-webkit.yml`).

## 1. Ce qui bougeait (avant, `origin/main` cc81b44f4, même banc)

127 bouges sur 8 ouvertures, CLS jusqu'à 0,62. Causes mesurées (planches regardées) :

1. **Aujourd'hui** : les alertes de tête (« 67 colis pressés », la cloche) arrivaient 1 à 3 s APRÈS l'écran et se
   posaient en tête : tout l'écran descendait de 74 à 88 px (CLS 0,08). Les tuiles « À retirer », « Messages » arrivaient
   « Pas encore lu » puis grandissaient (+44 à +68 px), « À envoyer » prenait son bouton « Imprimer » après.
2. **Aujourd'hui** : le bandeau « Les photos de Vinted ne s'affichent pas ici » se décide 5 à 15 s après l'ouverture et
   se pose AU-DESSUS de l'écran : ~140 px de saut (CLS 0,135) à chaque ouverture où il parle (iPhone : cause « telephone »).
3. **Ventes** : `bordereaux` n'était pas une donnée essentielle de Ventes (`ESSENTIELS_ECRAN.ventes`), seulement de Colis :
   l'écran vrai remplaçait la copie avec ses 70 rangées « sans bordereau », sans case (planche : 7,0 s), puis chaque
   rangée rétrécissait de 11 px et prenait « Imprimer » (≈ 1 s après).
4. **Achats** : « Mode relais », l'ordre « Récents / Date limite » et les points « À retirer » dépendent des e-mails de
   suivi (`tracking`), pas attendus : ils se posaient au-dessus de la liste déjà montrée (CLS 0,62).

## 2. Les corrections (lot 1)

- `src/ecrans/Comptabilite.jsx` : `tetesJourneeEnLecture` (alertes de la cloche, suivis, bordereaux captés et reçus par
  e-mail) ⇒ `useLectureEcran` : derrière sa copie, Ma journée ne prend sa place qu'avec son premier écran complet (la
  règle de vitesse-4, bornée par `PLAFOND_PEINT_COPIE_MS`, sans effet sans copie) ; clé du gel complétée (`tetes`).
- **La place des alertes de tête** (`placeAlertesHaut`, `retenirAlertesHaut`) : leur hauteur de la dernière fois, sur
  cet appareil et à cette largeur (`vrm_journee_alertes_h`, des pixels, aucune donnée), est réservée pendant leur lecture ;
  aucune alerte la dernière fois ⇒ aucune place. Sans copie aussi (première ouverture du jour).
- `src/App.jsx` `PhotosBloquees` : le bandeau ne se montre que s'il était décidé à l'arrivée sur l'écran ; décidé après,
  il attend le prochain passage sur Aujourd'hui.
- `src/App.jsx` `ESSENTIELS_ECRAN` : Ventes attend `bordereaux`, Achats attend `suivis` (signalé par Comptabilite,
  `tracking` lu ou sa lecture ratée).

## 3. Mesures (même banc, même machine)

| | avant (cc81b44f4) | après lot 1 |
|---|---|---|
| bouges (8 ouvertures, 15 s) | 127 | 21 (dont 6 logo du démarrage) |
| CLS max | 0,62 (Achats) | 0,006 |
| Aujourd'hui avec copie | 25 bouges, CLS 0,21 | 1 (logo), CLS 0 |
| Ventes | 15 bouges | 0 |
| Achats | CLS 0,62 | 0 |

Coût : la copie reste plus longtemps tant que le premier écran se lit (Ventes ~9 s au lieu de ~6,5 s au ×4 sur ce banc,
Achats ~11 s) — la copie montre déjà le même écran ; l'écran vrai arrive d'un bloc, complet.

## 4. La garde du toucher (#1518)

`toucher-juste.cjs` relancé sur `origin/main` : 0 faute, 0 toucher arrêté sur écran posé (R5), 0 en passant d'onglet ;
1 toucher arrêté sur ~208 pendant les ouvertures (doigt posé sur la copie, l'écran vrai arrivé dessous : le cas voulu).
Pas de toucher légitime avalé mesuré.

## 5. Reste (lots suivants)

- Ventes/Ma journée : un INSTANTANÉ d'ancien dessin (`VentesInstantanee`, `JourneeInstantanee`) se montre quand la copie
  n'est pas encore relue d'IndexedDB, puis la copie le remplace (planche « colis » : 4,3 → 5,4 s, deux mises en page).
- Ma journée sans copie (première ouverture du jour) : tuiles « Pas encore lu » qui grandissent.
- Copie → coque : la copie d'avant le JavaScript (#vrm-apercu) a des titres sur 2 lignes et des pastilles d'onglet que la
  coque montée n'a pas encore (planche ventes 2,9 s).
