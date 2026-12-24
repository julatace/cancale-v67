# 23 déc. 2026 — L'arrêt fantôme (ext. 5.794.0, capacité `arretvisible`)

Branche `claude/arret-fantome-23dec` (base `claude/train-ext-17-23dec`), version donnée par le train extension 18.

## Le constat (prod, lecture seule)
Les messages et les favoris n'étaient plus lus depuis le 21 déc. 21:47 UTC.
- **Favoris** : un ancien navigateur (ext. 5.743, muet depuis) avait posé « Tout arrêter » (`ta:{on:true}`) dans SA ligne
  `actions_compte_{uid}_{nav}`. La nouvelle installation en héritait (`actionsAutresNavigateurs` → `toutArreteDepuis`), et
  `piloteFavorisTick` s'arrêtait sur `attenteAvantFavori` (`stop:tout-arrete`) AVANT `clocheAgentSiDue`. La carte du logo ne
  regardait que CE navigateur (`toutArreteDepuis(null)`), et l'app disait « depuis 22:45 », sans le jour ni l'appareil.
- **Messages** : la boîte apprise de la page (`vrmRouteBoite`) vivait dans le stockage de l'ancienne installation. La nouvelle
  essayait `/api/v2/inbox`, prenait 404, posait la pause de 24 h (`vrmBoiteAbsente`) et `adresseBoite` rendait `boite-inconnue`.
- **Sonde** : elle annonçait « une adresse de Vinted a changé » sur les 404 de `my_orders` (morte depuis le 23 nov., ventes et
  achats passent par escrow-orders), et ne nommait pas « Tout arrêter ».
- Mesuré aussi : 26 lignes `actions_compte_*` portent `ta.on`, toutes d'anciennes versions, **aucune ne porte d'appareil**
  (`ap`). L'app dit donc « un autre navigateur » pour elles ; les versions 5.794+ publient l'appareil avec l'arrêt.

## Ce qui change
1. **« Tout arrêter » se voit partout, jamais levé seul.**
   - Extension : `etatToutArrete` (même règle « la plus récente gagne ») donne `{at, ou: ici|app|autre, ap, v, pub, muet, depasse}`.
     `etatSite` le rend (`arretTout`). La carte du logo et le panneau affichent `arretToutHtml` (jour et heure, appareil,
     « navigateur muet » au-delà de 12 h, « extension ancienne »), avec « Reprendre partout ».
   - « Reprendre » (`poserToutArrete(false)`) est daté APRÈS l'arrêt vu (horloge en avance comprise), donc il gagne pour tous.
   - App : `arretToutDetail` / `heureReprise` (`src/jaugeActions.js`), et `DetailArret` sous l'interrupteur
     (`src/Discretion.jsx`, Aujourd'hui, Réglages → Discrétion). La carte figure aussi en tête de « Connexions de l'extension ».
     L'interrupteur EST « Reprendre » : aucun bouton en double (§7). Une phrase courte par bout.
2. **« Tout arrêter » arrête les GESTES, pas les lectures** : la cloche est relue avant la porte des gestes. Les gardes de lecture
   (`gardeLecture` : captcha, 403/429, prudence, budget) restent inchangées.
3. **La boîte** :
   - `api.vinted.fr/messaging/main/inbox` (mesurée sur la page, sans paramètre de page) est dans `ROUTES_INTEGREES` et dans
     `public/vinted-routes.json` (v2), en tête. Quand rien n'est appris, `adresseBoite` la rend.
   - Le 404 de l'ancienne adresse ne pose plus la pause de 24 h si la nouvelle est connue.
   - Si la nouvelle meurt, elle est mise de côté 24 h (`vrmBoiteNouvelleMorte`) et l'ancienne est lue.
4. **Sonde** (`api/_lib/sonde-captures.js`) :
   - `my_orders` est retirée (`ADRESSES_RETIREES`, `DIAG_ADRESSE` vide) et la nouvelle boîte est suivie.
   - `lireArrets` (projections `ta`, `ap`, `v`, `pub` des lignes du propriétaire, plus `main.vinted_discretion.tout`) : un arrêt
     actif est dit EN TÊTE : « Tu as touché « Tout arrêter » le 21 déc. à 22:45 sur … : touche « Reprendre » dans VRM. »
   - Une lecture ratée de l'arrêt ne l'invente pas.

## Preuves
- `scripts/audit-arret-fantome.cjs`, sur le vrai background.js, avec deux navigateurs dont l'ancien muet porte `ta.on` : 23 verts.
  Sur `train-ext-17` : 13 rouges (cloche pas relue, rien de dit, Reprendre perdant contre une horloge en avance, boîte non lue).
  `--prouve` : 7/7 mutations rouges.
- `scripts/audit-sonde-captures.cjs` : 50 verts, servi à la forme PostgREST. 8 rouges sur la base, 19/19 mutations.
- `scripts/bancs/arret-fantome.cjs` (app actuelle, 390 clair/sombre et 1512) : Aujourd'hui, Connexions, Discrétion, puis
  Reprendre ; captures regardées.
- `audit-boite-apprise` : il juge maintenant le cas « nouvelle aussi morte ». Le cas « nouvelle vivante » est jugé par
  audit-arret-fantome D1-D3.
- `audit-favoris-agent-fond` : sa mutation `sans-cloche` a été réécrite sur la nouvelle ligne.
- `audit-coherence` (`arretvisible: 'etatToutArrete'`), `audit-routes-adaptatives`, `audit-traduction` : verts.

## Geste de Julien
Installer l'extension 5.794 (livrée par le train 18). L'arrêt du vieux navigateur s'affiche alors : toucher l'interrupteur
« Gestes automatiques » (Aujourd'hui), ou « Reprendre partout » sur la carte du logo. Les messages se relisent sans rien faire.
