# La base saturée par un seul vendeur (27 déc., 20:27 UTC) — branche `claude/v18-base`

**Relevé** : ~10 000 requêtes en 12 min (1 vendeur, 1 ordinateur, 1 iPhone). Causes : l'app relisait six familles à CHAQUE mot de l'extension
(`vrm:ext`) ; l'extension relisait plafonds, bravo, comptes à chaque regard du panneau ; `my_orders->0, ->1…` décompressait la ligne à chaque place.

## Fait
- Extension (`<base-douce-regle>`, background.js) : `fetchBase` (lectures identiques jointes, 6 à la fois, pause qui double si la base peine),
  `sbGetGarde`, plafonds gardés 60 s pour REGARDER et relus à l'instant avant de PRENDRE une place (`autresPourPrendre`), comptes 60 s, bravo 10 min,
  places d'une liste = une lecture (`<tranches-regle>`), fils et offres relus par version (`primerFils`, `filsPourOffres`).
- App : `src/baseDouce.js` (première garde de `fetch`), `src/tranches.js`, `src/auPlus.js`, e-mails servis 90 s (`src/lecturesPartagees.js`),
  transactions par n° exact (`src/expedieesVinted.js`), signaux groupés par famille (`src/tempsReel.js`), « VRM a du mal à répondre » une fois.
- `supabase/migrations/083-charge-lectures.sql` : ÉCRITE, essayée en local (`scripts/audit-083-charge-sql.cjs`), PAS appliquée.

## Mesuré (scénario joué, données inventées : `scripts/audit-v18-base.cjs --mesure`)
10 min : extension 1 103 → 541 requêtes, app 1 061 → 51. Total ÷ 3,7 : l'objectif « ÷ 10 » n'est PAS atteint côté extension.
Processeur par requête (`scripts/mesure-v18-base-sql.cjs`) : 100 ventes par place 76–174 ms → 1,3 ms ; 40 ventes par n° 27–57 → 2 ; veille 53–111 → 1 (avec 083).

## Reste
- Rendu prouvé sur l'app servie par `npx vite` (`scripts/bancs/v18-base-direct.cjs`, 390 et 1512 px : Ventes 1 à 2 s, Messages 11 à 15 s,
  Aujourd'hui ~16 s, panne : l'écran reste). ⚠️ Aucun `vite build` n'a abouti ici (mémoire) : à refaire par la CI avant la sortie. Les autres bancs n'ont pas tourné.
- Extension : coffre, supprimées, retraits et masquées encore relus à chaque liste du panneau (~19 fois chacun en 10 min).
