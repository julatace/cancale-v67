# 18 déc. 2026 — Statistiques « comme Ma journée » (`claude/stats-comme-journee-18dec`)

Julien : « Je veux que les statistiques pour les utilisateurs soient beaucoup mieux, beaucoup plus claires, beaucoup
plus Apple. Inspire-toi de l'onglet Ma journée, qui est incroyable : sobre, minimaliste, boutons faciles d'accès et
compréhensibles. C'est le meilleur onglet de VRM ; les autres le sont moins. »

## 1. La grammaire de Ma journée (relevée dans `Aujourdhui.jsx`, `IndicateursJournee.jsx`, `v4.jsx`, `v4.css`)

1. **Un seul grand chiffre en haut** (`GrandChiffre` : 64/700, unité 28 gris à côté), son libellé 13 gris AU-DESSUS, une ligne 15 gris dessous (le nombre de ventes, l'écart nommé ; le vert seulement pour une hausse réelle).
2. **Sous le chiffre, son graphique** (`CourbeSept`, les bâtons `.n-v4-ind-*`) : une série, gris à 24 %, la période en cours à l'encre — le seul accent ; toucher = la valeur dans un emplacement fixe, jamais une infobulle.
3. **Un rail segmenté** (Jour · Semaine · Mois, `.n-v4-ind-seg`) : un toucher, retenu sur l'appareil, flèches au clavier.
4. **Cartes surface, rayon 22, padding 16, sans bordure** ; l'en-tête de section (13 gris, `Lab`) HORS de la carte.
5. **Chiffres secondaires en cases** : 26/700 tabulaire, libellé 13 gris dessous, deux par rangée.
6. **Un seul plein par écran** (`BoutonBlanc`), qui nomme le geste ; aucun geste ⇒ aucun plein.
7. **Tailles fixes** : chaque bloc a sa hauteur dès la première image ; un squelette de la même taille en lecture ; rien ne saute.
8. **Trois états honnêtes** : squelette · « — » gris · la valeur ; jamais « ≥ » : le manque NOMMÉ (« incomplet », « prix d'achat 8/10 »), hachures sur un bâton partiel.
9. **Une phrase par bloc au plus**, le détail derrière un toucher (feuille, autre écran) ou « Pourquoi ? ».
10. **Aucune règle dans l'écran** : chaque nombre vient de son propriétaire et porte un `data-*` pour le banc.

## 2. Inventaire des écrans de statistiques (utilisateur)

| écran | où | état avant |
|---|---|---|
| Argent → Statistiques, téléphone (`StatsV4`, maquette v4 16 du 9 déc.) | `src/natif/ecrans/ArgentV4.jsx` | 30 j · 90 j · Année ; 2 cases (délai, marge), 1–2 modèles, 4 liens ; tout le reste dans une feuille (la page d'avant) |
| Argent → Statistiques, ordinateur et tablette (la page d'avant, `Dashboard` + `StatsVitrine` + `StatsPlus` + ~30 cartes) | `src/ecrans/Stats.jsx`, `src/natif/ecrans/Stats*.jsx` | une très longue page : pilotage, CA mensuel, rythme du mois, « Quel compte vend », « Plus de chiffres » (ce qui part vite, comptes, tailles, records, sources, vitesse d'envoi, santé des comptes, offres, boost, annulations, prévision…) |
| Ma semaine | `src/ecrans/MaSemaine.jsx` | à part (déjà un écran de lecture) |
| Achats (coefficient, marques) dans Ma journée | `AchatsJournee.jsx` | déjà dans la grammaire |

## 3. Ce qui est fait (téléphone, design v2 = production)

`src/natif/ecrans/StatsQuestions.jsx` remplace `StatsV4` (retiré d'`ArgentV4.jsx`) :

- **Rail Semaine · Mois · Année** (les classes du rail de Ma journée), Mois par défaut, retenu (`vrm_stats_v4_p`).
  Des périodes de CALENDRIER : celles qu'ont déjà toutes les règles (le Bénéfice de Comptabilité se compte au mois et à
  l'année, pas sur 30 j glissants — c'est pour ça que l'ancien écran ne le montrait pas).
- **« Combien j'ai vendu ? »** : le grand chiffre (`venduPeriode`, la tuile « Vendu »), « N ventes · +18 % vs novembre »
  (l'écart seulement si rien ne manque), et ses bâtons (`barresGrain`) : 8 dernières semaines · 6 derniers mois · les mois
  de l'année ; le dernier bâton = le chiffre (l'année : la somme des mois) ; un site pas lu ⇒ bâtons hachurés.
- **« Combien j'ai gagné ? »** : la tuile Bénéfice telle quelle (semaine : `chiffreBrut`, « brut » ; mois et année :
  `chiffreBenefice`, la règle de Comptabilité), « — » + la raison quand pas su, la marge (`margeConnue`) et « prix d'achat k/n »
  avec sa jauge. Touchée ⇒ Ma semaine (semaine) ou Argent (mois, année), comme Ma journée.
- **« En combien de temps je vends ? »** : la médiane (`delaisPar`), « la moitié part plus vite · k/n datées ».
- **« Qu'est-ce qui part vite ? »** : le modèle le plus rapide en réponse, 5 rangées à barre fine
  (`classerSansConclureTropVite`, jamais un modèle sous 5 ventes datées) ; « Pas encore » sinon. Feuille : tous les classés.
- **« Où je vends ? »** (à partir de deux sites) : `repartitionSites`, le premier à l'encre, logos des sites.
- **« Quel compte vend le mieux ? »** : la réponse de `compteQuiVendLeMieux` (au nombre de ventes, règle du 9 nov.),
  « À égalité » quand rien n'est conclu ; 5 comptes + « N autres » (leur somme). Feuille : tous les comptes, ventes et montant.
- **Aller plus loin** : Prix du marché · Boost rentable ? · Ma semaine · **Toutes les statistiques** (la page d'avant en
  feuille, `data-sv-v4-page="comptes"` gardé : ventes-e2, offres-objectif, vrai-benefice l'ouvrent toujours).
- « Pourquoi ? » en bas : comment chaque chiffre se lit.

Aucun bouton plein (on regarde, rien à faire). Chaque carte se touche entière (≥ 112 px), appui `scale(.985)` en 100 ms,
mouvement réduit respecté. Couleurs : jetons `--n-v3-*` seulement, un seul accent (l'encre). CSS en fin de
`src/natif/v4-argent.css` (pas de fichier neuf). Textes : `src/i18n/langues/*/statsQuestions.js` (5 langues).

## 4. Ce qui ne change pas — et pourquoi

- **Aucune règle de calcul** : la branche `v4` de `StatsVitrine` assemble les valeurs déjà calculées pour les tuiles.
- **L'ordinateur et la tablette** gardent la page d'avant : ~128 bancs ouvrent `?tab=dashboard` et jugent ses `data-sv-*` ;
  la refaire est un lot à part (proposition : la même page de questions en grille de 2–3 colonnes, la page d'avant derrière
  « Toutes les statistiques », bancs migrés un par un). Les captures 1512 de ce lot sont donc identiques avant/après.
- `ventes-e2` attendait « 30 » sur `data-sv-v4-fenetre` : il attend maintenant « mois » (le défaut), et juge toujours la
  fenêtre de 30 j de la feuille « Toutes les statistiques » (inchangée).

## 5. Preuves

- Banc `scripts/bancs/stats-comme-journee.cjs` (design v2 forcé, 390 tactile) :
  A. le jeu de `stats-vitrine.cjs` (horloge fixe, chiffres calculés à la main là-bas) — Vendu, ventes, écart, bâtons,
     délai et couverture, par compte (somme = Vendu), « pas assez » ; le Bénéfice comparé à la TUILE de l'ordinateur (même
     période) — chiffre et couverture ; R. un jeu riche inventé — tri, 5 + « Autres », sommes, aucun débordement, aucun
     texte < 11 px, ≤ 1 plein, cartes ≥ 44 px, « article » jamais « paire », la feuille ; C. ventes illisibles ⇒ « — ».
- Captures avant/après : `/tmp/…/scratchpad/stats/` (non versionnées).
- Audits : traduction, quoi-de-neuf, boutons, style-vintex, article-pas-paire, icônes.

## 6. Geste de Julien

Aucun.
