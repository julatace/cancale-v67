# 30 nov. — S4 : la lecture groupée du démarrage (`mode=demarrage`) — branche `claude/s4-demarrage`

Suite du diagnostic `2026-11-30-structure-donnees.md` (lot S4) et du magasin (`2026-11-30-magasin-local.md`).
Geste de Julien : aucun.

## Ce qui est livré
- **Route** `GET /api/compte?mode=demarrage&ids=…` (`api/_lib/demarrage.js`, dans `api/compte.js` : pas de 13ᵉ fonction).
  Elle rend en UNE réponse la lecture LARGE de chaque groupe du magasin demandé (`{ ok, forme: 'd1', groupes: { nom:
  { rows } | { erreur } } }`) :
  - lue **au nom de l'appelant** : clé publique + SON jeton ⇒ la RLS de la base décide de chaque ligne, comme la lecture
    que le navigateur aurait faite. Jamais la clé de service ;
  - seulement les lignes des familles du magasin (`src/magasin/familles.js`, la MÊME règle importée) ; un id hors
    famille (`main`, numéros…) ⇒ 400, rien lu ;
  - la projection est `cheminLarge` (`src/magasin/projection.js`, la même) : jamais `select=data` hors des lignes légères ;
  - page par page (`Range`, > 1 000 lignes, ordre stable `ordreStable`, 416 de frontière = fin) ; un groupe raté ⇒ `{ erreur }`, jamais `[]` ; jeton refusé ⇒ 401 ;
    tout raté ⇒ 503 ; aucune écriture.
- **Magasin** (`src/magasin/servir.js`) : `lireGroupes(groupes, entetes, demander, relire)`. Pendant le vol, chaque groupe
  est « en vol » (un lecteur qui arrive l'attend). Chaque groupe rendu est posé exactement comme une lecture large
  (`poserLarge` : `lignesDeLarge`, `plusRiche`, copie de l'appareil). Réponse ratée, rejetée, au-delà de 8 s, d'une autre
  forme, groupe en erreur, ou péremption (écriture) pendant le vol ⇒ CE groupe relu comme avant (`relire`, par
  `window.fetch`, toutes les couches) ; rien n'est posé d'une réponse ratée, rien n'est écrit.
- `prechargerMagasin` (lancé quand la porte de confidentialité a validé le compte) passe par la lecture groupée.
- Les lecteurs d'aujourd'hui ne changent pas.

## Preuves
- `scripts/audit-lecture-demarrage.cjs` — la VRAIE route EXÉCUTÉE (et une fois par le vrai aiguillage `api/compte.js`)
  contre une fausse base PostgREST avec RLS (sub du jeton ; la clé de service voit tout) : 32 contrôles (R1–R17 route,
  C1–C10 magasin, K1 aiguillage). **12 mutations, chacune rouge** : clé de service, `select=data` partout, une seule page, sans ordre stable, 416 de frontière pris pour une panne,
  groupe en panne rendu vide, jeton refusé ignoré, ids hors magasin acceptés, forme non vérifiée, pas de relecture,
  péremption ignorée, pas « en vol ».
- `audit-magasin` : 213 contrôles verts. `audit-fonctions-api` : 12 fonctions.
- Bancs `iphone-rapide` et `chiffres-volume` : en `SESSION=1`, la route est la vraie (`scripts/bancs/_route-demarrage.cjs`) ;
  `DEMARRAGE=panne` ⇒ 503.

## Mesures (`iphone-rapide`, `SESSION=1 PAR_LIGNE=1 ETAPES=demarrage`, 390 × 844, CPU ×4, 4G ; 8 passes alternées
avant = `origin/main` 0588eaf15 / après = la branche ; machine partagée chargée, charge 6 à 11)

| médianes (8 passes) | avant froid | après froid | avant chaud 1 | après chaud 1 | avant chaud 2 | après chaud 2 |
|---|---|---|---|---|---|---|
| requêtes du navigateur vers la base (+ route) | 143 | **135** | 139 | **132** | 139 | **133** |
| lectures des 8 lignes de tête (vc, lbc, ebay, posted, off) | 10 | **2** | 10 | **2** | 10 | **2** |
| écran utile (ms) | 10 785 | 10 368 | 9 331 | 9 523 | 9 045 | 8 832 |
| chiffres (ms) | 9 094 | 9 073 | 7 014 | 7 522 | 7 153 | 7 041 |

**Ce que ça dit honnêtement** : 7 requêtes de tête deviennent 1 (−6 à −8 requêtes à l'ouverture) ; les temps ne bougent
pas au-delà du bruit de la machine (écarts de ±1,5 s d'une passe à l'autre, dans les deux sens). Le gain estimé au
diagnostic (−0,5 à −1 s) supposait ~120 lectures regroupées ; ici seules les lignes du magasin le sont (les autres
lectures de tête — `harvest_*`, `email_*`, `main`, numéros — restent directes, et `main` / numéros DOIVENT le rester, §5).
Les 2 lectures restantes : `vinted_lbc_posted` et `panel_accounts_off` lues dans un lot mêlé à des lignes hors magasin
(`in.(vinted_listing_dates, vinted_lbc_posted, panel_*…)`), qui part tel quel.

- `chiffres-volume` (`SESSION=1`, 1512, base inventée) : relevés **identiques** avant / après / après avec la route en
  panne (à l'exception de `data-rp-verifie`, une date de la base fabriquée au lancement, qui change d'une exécution à
  l'autre).

## Pour la suite
- Étendre la route à d'autres lignes de tête suppose de les mettre dans une famille du magasin (S1c : dressings,
  boîtes, ventes Vinted) — la route suit `familles.js` sans autre changement.
