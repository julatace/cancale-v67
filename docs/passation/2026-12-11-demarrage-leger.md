# 11 déc. — Démarrage léger (`claude/demarrage-leger`) et la mesure honnête (`claude/budget-stable`)

## Ce qui a été demandé
Rendre budget-vitesse stable sans relever un plafond (Julien : « ne charger que ce qu'on voit »).

## Ce qu'on a trouvé
- Le saut de Ma journée (1 550 Ko ou 2 037 Ko selon le passage, sans une ligne de code changée) ne vient
  PAS du préchargement des onglets. Les passages lourds ne chargent rien de sa liste.
- Il vient du service worker. Il s'installe pendant la 1re ouverture et prend la main sur la page
  (`clients.claim`). Dès lors, un morceau que la page demande arrive au serveur sans sa destination
  (`Sec-Fetch-Dest: empty`). Le banc le classait « réchauffement » et ne le comptait pas.
- Selon la course, Comptabilite (271 Ko) et Comptabilite-Journee (51 Ko) étaient comptés ou non. Les
  petites pièces chargées ensuite ne l'étaient presque jamais.
- **La mesure honnête** (service worker retenu pendant la mesure de la 1re ouverture, branche
  `claude/budget-stable`, `scripts/bancs/vitesse.cjs`) est identique d'un passage à l'autre. Mais elle est loin
  au-dessus des plafonds, réglés sur le compte d'avant :

| Ma journée, JS+CSS compressés à l'ouverture (mesure honnête) | Ko |
|---|---|
| main du 11 déc. (eb03edb) | **2 730** |
| sans « Tout va bien ? » ni l'écran Stock derrière la ligne de fraîcheur et « pas en ligne » | 2 581 |
| + régime de TVA lu sans FacturePro | **2 500** |
| plafond actuel (budget-vitesse.json) | 2 033 |

C'est la vraie réponse à « l'app est lente » : un téléphone neuf télécharge environ 2,5 Mo compressés pour
afficher Ma journée.

## Ce que livre `claude/demarrage-leger` (même code, rien ne change à l'écran)
- `useEtatCapture` sort de `src/ToutVaBien.jsx` vers `src/etatCapture.js`. La ligne de fraîcheur ne tire plus
  tout « Tout va bien ? » ; ToutVaBien le réexporte.
- `lireAnnoncesStock` sort de `src/ecrans/Stock.jsx` vers `src/lectureAnnoncesStock.js`. « Pas en ligne »
  (Comptabilite) ne charge plus l'écran Stock (77 Ko) ; Stock le réexporte.
- La fiche de facturation partagée (lecture en vol, état, `regimeTvaFiche`, `migrerAncienne`, `VIDE`) sort de
  `src/FacturePro.jsx` vers `src/facturePro/fiche.js`. Le MÊME état est importé par FacturePro. La
  publication de la TVA sur marge lit le régime sans FacturePro ni ses règles (`regle.js`, 37 Ko).
  `COULEURS` vit dans `facturePro/couleurs.js`, réexportées par `regle.js`. audit-factures-pro-2 lit `VIDE`
  à sa nouvelle place.
- `prechargerOnglets` ne part qu'après le premier geste (toucher, clavier, molette, clic), au plus 60 s
  après l'écran prêt. Le tableau de Ventes vient en fin de file. `onglets-rapides` : `GESTE_AVANT=1` mesure
  les premières ouvertures après un geste.

## Ce qui reste (branche `claude/budget-stable`)
- fr-reste (273 Ko) : chaque morceau à la demande montré sur Ma journée l'importe
  (`scripts/_francais-differe.cjs`).
- nouveautes (41 Ko).
- Environ 25 petites pièces visibles (CarteStats, l'accueil, les cartes eBay, Connexions, Feuilles…).
- La mesure honnête ne remplace l'ancienne dans la CI que le jour où le code passe sous les plafonds actuels
  avec elle. Aucun plafond relevé.
