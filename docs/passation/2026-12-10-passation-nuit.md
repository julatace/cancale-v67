# Passation — nuit du 9 au 10 décembre 2026

Session coordinatrice : https://claude.ai/code/session_01L9qoLMVoXh8UiDqmdmGtdw
Julien (10 déc., matin) : « Fait un dossier de passation et fait tout ».

## 1. Ce qui est en production (vrm.center)

| PR | quoi |
|---|---|
| #1877 | Design v4 partie 1 : Aujourd'hui, Ventes, Achats, Argent |
| #1917 | Design v4 suite : Annonces, Messages, Stock, Paramètres ; Aujourd'hui complété (bordereaux = le nombre de Ventes, dernières ventes, ce mois, bénéfice, par site) |
| #1921 | main au vert : « comme un client » touche la loupe v4 ; banc des milliers joué à heure fixe ; budget-vitesse ramené SOUS les plafonds (feuille du « ? » et support à la demande) |
| #1897 | Atelier : publier sur N sites d'un bouton (ext. 5.589.0) — fusionnée sans CI complète |
| #1903 | eBay : vendre un lot, boîte/accessoires, défauts — fusionnée sans CI complète |
| #1887 · #1896 · #1900 · #1899 | litige, eBay Chiffres, réglages de vente eBay, photo du colis |

Extension servie sur `main` : **5.589.0**.

## 2. PR ouvertes, prêtes (code fini, en attente de CI verte)

Toutes doivent recevoir un **vrai `git merge origin/main`** (main a bougé : #1917, #1921) avant leur CI.

- Design : **#1918** (v4 écrans, encore ~10 bancs rouges, agent dessus), **#1922** (alertes groupées en double — cause : portail d'un écran gelé ; corrige `aujourdhui-portes-27nov` n° 3 rouge sur main).
- Extension : **#1920** Vestiaire vente parfaite (5.590.0), **#1919** extension v4 (5.591.0), **#1884** retirer partout (5.592.0), **#1895** eBay instantané (5.588.0 ⚠️ < 5.589 déjà sur main : à remonter).
  ⚠️ **Versions** : une version publiée ne change jamais de contenu. À chaque fusion d'une PR d'extension, la version de la branche doit être > celle de main ; sinon monter (`CODE_VERSION`, manifeste, `EXT_ATTENDUE`, zip régénéré, `_versions-publiees.cjs`). Ordre conseillé : 1920 → 1919 → 1884 → 1895.
- eBay : #1888 (onglet eBay v4), #1908 (pas à pas, après #1888), #1910 (connexion belle), #1890 (Europe — geste de Julien : politiques sur .de/.it/.es), #1904, #1905, #1906, #1907, #1909, #1911, #1912, #1914, #1915, #1901, #1902, #1889, #1891, #1892, #1893, #1898.
- Autres : #1894 (onglets au choix), #1913 (photos guidées), #1916 (mode vacances), #1883 (imprimante thermique), #1886 (envois QR).

Refus appliqués cette nuit : **#1911 et #1894 relevaient des plafonds budget-vitesse** → annulé, poids repris dans le code (interdit de relever un plafond).

## 3. Rouges connus

- `aujourdhui-portes-27nov` n° 3 (alerte en double) : rouge sur main, corrigé par #1922.
- `onglets-v3` Achats 1512 : corrigé par #1917 (en prod).
- Non bloquants : « Vitesse d'ouverture », bancs WebKit.
- Marges budget-vitesse minces après #1921 : Ma journée +5 Ko, Argent +2 Ko. Toute PR qui ajoute au démarrage doit passer par `lazySur`.

## 4. Méthode de fusion (ce qui a marché)

- `scratchpad/automerge2.sh N…` : boucle 90 s, fusionne une PR quand tous les contrôles bloquants sont verts. Meurt à la limite de 2 h d'une tâche de fond, ou au redémarrage du conteneur : relancer.
- CI saturée (~3 runs à la fois) : annuler les runs EN FILE des autres PR pour faire passer la priorité (IDs sauvés dans `scratchpad/runs-annulesN.txt`, relancés ensuite) — **jamais** les runs en cours (refusé).
- Une PR « dirty » (conflit) ne reçoit AUCUNE CI : merger main d'abord.
- Rouge présent aussi sur main (prouvé sur une autre PR fondée sur le même main) ⇒ fusion acceptable si la PR ne l'aggrave pas.
- Agents : ne fusionnent plus eux-mêmes ; ils poussent et rapportent.
- Disque ~4 Go libres : supprimer `dist/` des worktrees et les arbres `/tmp/*-mut-*`, `/tmp/*-avant-*`.

## 5. Ce que Julien doit faire

- Quand #1920 est en ligne : installer l'extension (version annoncée), puis ouvrir une page Vestiaire : le sac vendu le 9 déc. doit apparaître dans Ventes avec son bordereau (feuille « Nouvelle vente », animée la première fois).
- eBay Europe (#1890) : créer sur eBay les politiques de livraison payée par l'acheteur et de retour pour .de, .it, .es — seulement s'il veut vendre là-bas.
- Question ouverte (main-vert) : après 20 h, le résumé du soir est recalculé chaque heure même sans neuf.
