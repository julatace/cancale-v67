# Découpage plan par plan et captures à tourner — « VRM en 2 minutes »

Format : **1920 × 1080** (16:9, la page l'affiche en fenêtre) **et** une version **1080 × 1920** (iPhone) tirée des mêmes
plans. 30 i/s. Tout est tourné dans la VRAIE app construite (`dist/`), **en mode exemple** (`?exemple` ou le monde
inventé des films, `scripts/films/_monde.cjs`) : données inventées, réseau extérieur coupé, jamais une vraie donnée.
Texte à l'écran : court, en surimpression **dans le montage** (pas incrusté dans l'app) ; les sous-titres (WebVTT,
5 langues) reprennent la voix (`script-voix-off.md`).

| # | temps | écran de l'app (mode exemple) | geste filmé | texte à l'écran |
|---|---|---|---|---|
| 1 | 0:00–0:10 | page d'accueil vrm.center, puis logo VRM | défilement lent du haut de page | « Vinted · Leboncoin · eBay · Vestiaire » |
| 2 | 0:10–0:24 | **Aujourd'hui** (iPhone 390 puis ordinateur 1440) | caméra qui s'approche de « Ce matin » | « Le plus pressé en haut » |
| 3 | 0:24–0:40 | **Ventes → À envoyer**, « ⋯ » → « Choisir ce qui part », aperçu des bordereaux tamponnés | toucher « Imprimer N bordereaux », l'aperçu s'ouvre | « Tous les bordereaux, d'un toucher » |
| 4 | 0:40–0:56 | **Stock → À ranger**, plaques N° ; puis une fiche d'article avec son N° | défilement, zoom sur une plaque N° | « Un numéro par article. Jamais deux fois. » |
| 5 | 0:56–1:10 | **Achats → À retirer** (un point relais, deux codes), puis le **comptoir** (code en grand + QR) | toucher « Les 2 codes », le comptoir s'ouvre | « Tes codes, même sans réseau » |
| 6 | 1:10–1:24 | **Annonces** : Toutes · Vinted · Leboncoin ; **Messages** tous comptes | toucher le filtre Leboncoin, puis Messages | « Tous tes comptes, toutes tes plateformes » |
| 7 | 1:24–1:44 | **Argent → Mois** (vendu, reçu, bénéfice « au moins » avec le manque nommé), puis **Déclarer** | toucher « Bénéfice », puis l'onglet Déclarer | « Ton vrai bénéfice » · « L'URSSAF, prête » |
| 8 | 1:44–1:56 | écran d'inscription (un écran), puis page **Extension** (installation guidée) | saisie e-mail (factice), toucher « Créer mon compte » | « 1 · Ton compte  2 · L'extension  3 · Tes chiffres » |
| 9 | 1:56–2:05 | carton de fin : logo, « Toute ta revente, enfin rangée. », vrm.center | fondu | « Essayer gratuitement · 7 jours » |

⚠️ Le prix et la durée d'essai ne sont **jamais** dans la vidéo (une vidéo publiée ne se met pas à jour) ; seul le
carton de fin dit « 7 jours », à refaire si l'essai change (`ESSAI_JOURS`).

## Captures et plans à tourner (liste de tournage)
Toutes en mode exemple, clair ET sombre si le plan est réutilisé ailleurs, police Inter (Linux n'a pas SF Pro).
1. `aujourdhui-390`, `aujourdhui-1440` — Aujourd'hui, compte avec 2 colis à envoyer, 2 à retirer, 2 messages.
2. `ventes-envoyer-390` + l'aperçu d'impression tamponné (`[data-vn-plus]` → `[data-lot-ouvrir]`).
3. `stock-a-ranger-390` + une fiche d'article (plaque N° en gros plan).
4. `achats-retirer-390` (`vrm:retirer-ouvrir`) + le comptoir des retraits (code + QR).
5. `annonces-390` (filtres plateformes) + `messages-390` (sans l'encart « extension pas joignable » : le monde des
   films simule l'extension branchée).
6. `argent-mois-390` (horloge fixée au milieu du mois, comme `scripts/accueil-captures.cjs`, `HORLOGE`) + `argent-declarer-390`.
7. `inscription-390` (formulaire vide, puis rempli d'une adresse factice `exemple@exemple.fr`) + `extension-1440`.
8. Carton de fin (HTML de scène, `scripts/films/_commun.cjs`).
