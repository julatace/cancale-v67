# 22 déc. 2026 — La première demi-heure d'un inconnu

Branche `claude/parcours-inconnu-22dec` (fusionne `claude/premier-lancement-21dec`, « Bien démarrer » en 4 étapes). Pas de PR.

## Ce que Julien a demandé

« La première demi-heure d'un nouveau client refaite comme un inconnu. » Puis (même jour) : les fonctions IA (annonce depuis
les photos, réponses aux acheteurs) marchent sur ordinateur avec Chrome, pas sur téléphone — le dire clairement, une fois.

## Le banc : `scripts/bancs/parcours-inconnu.cjs`

Base INVENTÉE (aucune donnée réelle), forme réelle des réponses (GoTrue : 400 `email_not_confirmed`, `/verify` ;
PostgREST : projections `data->>`, `content-range` ; `/api/compte?mode=parrainage` `{ ok, ouvert, connu, nom }` ;
lignes `harvest_*` de l'extension : listings, orders_sold, inbox, conv avec `offer_request_message`). Extension simulée
(le pont de `demarrage-parcours`), l'IA de Chrome simulée à 1512 (`window.LanguageModel`), absente à 390.

Parcours : accueil → tarifs → inscription (sans code, puis le lien `/r/CODE`) → le code de l'e-mail (longueur lue dans
`src/codeEmail/regle.js`) → bienvenue / « Bien démarrer » → offre → extension (apparaît en direct à 1512) → Vinted capté →
ventes lues → « Tout est prêt » → Ventes → Annonces → « Publier ailleurs » → Messages (une offre à 70 €).
Chaque écran passe la même mesure : « paire » interdit, aucun concurrent, aucun vocabulaire technique (zip, jeton, API…),
un plein au plus, rien ne déborde, aucune clé de traduction. `EXPLORER=1` imprime le relevé complet (blocs > 8 mots…).
`LARGEURS`, `PARRAIN=0,1`, `SHOTS`, `BANC_DIST`, `BANC_ORIGINE`. Machine partagée : `flock /tmp/claude-0/verrous/banc.lock`.

## Défauts corrigés (rouges sur l'arbre d'avant, `dist` du merge)

| | défaut vu comme un inconnu | correction |
|---|---|---|
| D1 | Tarifs : aucune carte d'offre ne se touche, il faut remonter au « Essayer » du haut | chaque carte porte « Commencer » (contour 50 px, `data-offre-cta`) vers l'inscription ; le plein reste celui du bas |
| D2 | Inscription par parrainage : l'avantage en 15 mots | « −10 % le 1er mois, 1 semaine offerte. » (5 langues) |
| D3 | Inscription par parrainage, 390 : « Créer mon compte » à 949 px, sous l'écran | « Ensuite, confirme ton adresse… » passe SOUS le bouton (toujours avant l'envoi) ; à la création, le grand titre garde « Bienvenue sur VRM. » seul (« Créer ton compte » nomme le geste juste dessous) |
| D5 | Un compte NEUF, juste après le code : l'ancien questionnaire « Tu vends quoi ? 1 sur 7 » (Ma configuration) s'ouvrait à la place de « Bien démarrer » (et derrière, une carte « Étape 2 sur 3 ») — trois accueils différents. Cause : l'effet qui ouvre « Bien démarrer » ne dépendait que de `accountsLoaded` ; `premierJour` (eBay et autres sites LUS) devient vrai plus tard, l'effet avait déjà jugé « non », et celui de Ma configuration ouvrait ses 7 questions | `premierJour` dans les dépendances de l'effet « Bien démarrer » ; Ma configuration n'ouvre rien tant que « premier jour ? » n'est pas su (`src/App.jsx`) |
| D4 | (Julien) les fonctions IA jamais situées | « Tout est prêt » : groupe « L'IA de VRM » (annonce depuis les photos, réponses aux acheteurs). Sans l'IA du navigateur ou au téléphone : « Ces fonctions marchent sur ordinateur, avec Chrome. Pas sur téléphone. » ; au téléphone « M'envoyer le lien pour l'ordinateur » COPIE `https://vrm.center` (aucun e-mail). Chrome avec l'IA : aucune phrase. Le détourage n'y est pas (il marche partout). `src/parcoursNouveau/IaOrdinateur.jsx` (`iaIci`) |

## Notés, pas corrigés (à décider ou ailleurs)

- Inscription : la mention légale fait 19 mots (« tu acceptes les conditions… pris connaissance de la politique de
  confidentialité ») — formulation juridique, à faire relire avant de la raccourcir.
- Tarifs : « Commence gratuitement » en tête, puis une frise « essai → l'abonnement démarre » : pour l'offre Gratuit, la
  frise ne s'applique pas ; à dire « pour Extension et Tout VRM » (décision de Julien sur le texte).
- Extension (pas touchée, règle de la session) : l'installation par le zip passe forcément par « Mode développeur » de
  Chrome — le seul choix technique qu'un inconnu voit encore ; le Web Store (geste de Julien, `docs/web-store/`) le retire.
- `node scripts/audit-demarrage.cjs` : 1 rouge (« six pages ») déjà présent sur `claude/premier-lancement-21dec`
  (« Bien démarrer » est passé à 4 étapes, l'audit attend encore l'ancien ordre) — à recaler par la session de ce lot.
