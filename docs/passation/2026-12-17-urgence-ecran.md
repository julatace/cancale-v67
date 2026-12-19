# 17 déc. — Urgence : « Cet écran ne s'est pas chargé », trois fois, sur l'iPhone

## Ce que Julien a vu
20 h 41, huit minutes après la mise en ligne de #2194 (20 h 33) : la carte « Cet écran ne s'est pas chargé — Ta version de
VRM est à jour. Recharge pour l'ouvrir », dessinée trois fois, empilée, rien d'autre. « Recharger » a suffi.

## Cause (mesurée)
- Aucune des trois fusions du soir (#2194, #2163, #2039) ne casse un écran : `origin/main` rend tous les onglets au banc
  (390 sombre) et chacun des 612 morceaux s'évalue seul, chargé en premier (aucune zone morte entre morceaux).
- « Ta version est à jour » = `chargerSur` a vu la MÊME version sur le serveur que dans la page (`etat` = 'meme'). Dans ce
  cas il ne rechargeait jamais (seul « une autre version » rechargeait, banc morceaux-perimes P3). Cause la plus probable :
  la mise en ligne en cours de propagation. index.html et version-app.json étaient neufs, un fichier /assets/ répondait
  encore 404. Ce 404 portait `public, max-age=31536000, immutable` (règle `/assets/(.*)` de vercel.json, mesuré le 24 nov.),
  et Safari garde le module raté pour la page. Seul un rechargement le relit.
- Trois cartes : chaque garde-fou dont le morceau ratait posait SA carte. Sur Ma journée : l'écran, les bandeaux
  modération et forme, et la feuille `lienvc` toujours montée (portail plein écran, voile). Reproduit au banc en refusant
  4 morceaux : 4 cartes empilées.

## Correction
1. `src/chargementSur.js` `relireUneFois` : morceau raté deux fois, serveur « même version » ou « pas su » ⇒ UN
   rechargement silencieux, pour un écran DEMANDÉ (`raison` 'morceau'), à un moment sûr, en ligne. Garde
   `rechargementPermis` (cible `relire:<version>` : une fois par version et par onglet en 10 min, 3 au plus), sessionStorage
   illisible ⇒ aucun rechargement. Raté encore ⇒ la carte, comme avant. 'nouvelle' garde son propre rechargement (`verifier`).
2. UNE carte par page : `useCarteUnique` (src/composants/MettreAJourVRM.jsx). Le premier garde-fou monté la dessine, le
   dernier filet plein écran passe devant. Les autres ne rendent rien (ni place, ni voile).
3. `public/sw.js` : un /assets/ en 404 est relu une fois au réseau avec `cache: 'reload'` (contourne un 404 gardé).
4. Racine côté serveur : `vercel.json` réécrit `/assets/(.*)` vers `/api/compte?mode=asset-absent`. Une réécriture ne
   s'applique QUE si aucun fichier ne correspond, donc les fichiers présents gardent `immutable`. La fonction répond
   404 + `Cache-Control: no-store` + `CDN-Cache-Control: no-store`, et le Cache-Control d'une fonction l'emporte sur celui
   de vercel.json (docs Vercel). Les en-têtes de vercel.json ne se conditionnent pas au statut. Aucune autre réécriture ne
   captait /assets/.

## Preuves
- `scripts/bancs/morceau-relance-unique.cjs` : R (Paramètres en 404 jusqu'au prochain chargement, même version) ⇒ un
  rechargement, Paramètres affiché, aucune carte ; U (4 morceaux ratés pour de bon) ⇒ au plus un rechargement, UNE carte.
  `origin/main` : 4 rouges ; branche : 6 verts.
- `scripts/audit-asset-absent.cjs` : la réécriture, sa place, aucun attrape-tout, immutable gardé, claude/** pas déployé,
  12 fonctions, et la VRAIE fonction exécutée (404, no-store). `origin/main` : 3 rouges.
- `morceau-rate-message` (M : « au plus UN rechargement tout seul », réécrit pour la décision du jour) : 21 verts ;
  `morceaux-perimes` P3 vert ; `audit-ouverture` vert.
- Non vérifiable ici : le comportement réel de Vercel (pas de `vercel dev`, vrm.center bloqué). À contrôler après la mise
  en ligne : `curl -I https://vrm.center/assets/nexistepas.js` ⇒ 404, `cache-control: no-store`.
