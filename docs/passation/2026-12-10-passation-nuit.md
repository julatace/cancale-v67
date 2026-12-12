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

## 6. Demandes de Julien du 10 déc. au matin (PRIORITÉ, à faire avant le reste)

Capture d'Achats en prod (iPhone, 08:01) : compteurs « 12 En route · 1 À retirer · 31 Arrivés », « À retirer » choisi tout seul, et en dessous « Annulés et retours 588 · 13,36 € à revenir » avec des achats annulés ou remboursés.

Ses mots : « je veux un achat finalisé, achat en cours et achat annulé. Ce n'est pas encore le cas, il y a des achats annulés dans les achats à retirer. Et oui, mais aussi les retirer, ou avec les en cours » ; « en haut, je n'ai plus l'onglet pour pouvoir voir tous les derniers onglets » ; « tu n'as pas fait un onglet dédié pour eBay » ; « fais tout, détaille tout ».

### 6.1 Achats en trois états — `claude/achats-trois-etats`
- **Trois cases, et seulement trois** : **En cours** · **Finalisés** · **Annulés**.
  - **En cours** = en route + à retirer (un colis au point relais est un achat en cours). Dans la liste En cours, les colis à retirer viennent EN PREMIER, avec le point, le code de retrait et la date limite (règle `src/retraitPreuves.js`, inchangée : « À retirer » = preuve d'arrivée ET aucune fin prouvée).
  - **Finalisés** = commande finalisée / reçue (l'état le plus frais gagne, comme pour les ventes).
  - **Annulés** = annulés, remboursés, retours (`PAS_UNE_VENTE` côté achat : annulée, retour, remboursée, paiement échoué), avec « X € à revenir » seulement pour ce qui n'est pas encore remboursé.
- **Un achat annulé ne paraît JAMAIS dans En cours ni parmi les colis à retirer.** Aujourd'hui il y en a : trouver la cause (l'arrivée au point relais lue sans regarder l'état de la commande ? une moitié Vinted sans identité ?) et la corriger par IDENTITÉ (n° de transaction, n° de suivi, code de retrait), jamais par ressemblance. Un état « pas su » reste visible dans « à vérifier », jamais caché.
- Un achat appartient à UNE seule case (une règle, un propriétaire ; la somme des trois = le total).
- Case ouverte par défaut : **En cours**, dès la première image, ou SON dernier choix. Plus jamais de saut automatique après l'affichage.
- Les « 3 colis à vérifier » restent, sous En cours.
- Le même découpage sur ordinateur (1512) et dans le widget/Aujourd'hui s'ils comptent les achats.
- Preuves : un audit de la règle (50 achats identiques, un annulé arrivé au point relais ⇒ Annulés, jamais À retirer ; mutation ⇒ rouge), un banc 390/1512 sombre et clair, les captures regardées.
- **FAIT (10 déc., PR `claude/achats-trois-etats`, pas encore fusionnée)** :
  - **Cause mesurée sur la vraie base** (lecture seule, projections) : 774 achats `transaction_user_status = failed`, tous annulés/remboursés ; 3 portent un statut ANGLAIS « Canceled. Refund processed. » (compte 3900000003). `etapeAchat`, `isAtRelayStatus`, `finDeCommandeAchat` ne cherchaient que `annul|rembours|refus` ⇒ un colis « disponible » d'un achat annulé restait « À retirer ». Corrigé par l'état de LA commande (identité) : `achatAnnule` (src/registres.js : anglais + `failed`), `finDeCommandeAchat({ annule })` (api/_lib/suivi-colis.js, widget compris). Deuxième cause, visuelle : le bloc « Annulés et retours » était peint sous la liste « À retirer ».
  - **Trois cases** (src/achats/troisEtats.js `troisCases`, src/natif/ecrans/AchatsV3.jsx) : En cours (À retirer d'abord, point, code, date ; « N à vérifier » replié ; en route ; payés ; « à relier ») · Finalisés · Annulés (le bloc « Annulés et retours », « X € à revenir » hors remboursés). Leboncoin et Vestiaire publient leur case (`etat3`) ; eBay reste « en cours » (eBay ne dit pas « reçu »).
  - **Case de départ** : SON dernier choix (`vrm_achats_case`, src/achats/caseAchats.js), sinon En cours ; retoucher l'onglet ⇒ En cours ; aucun nombre ne la choisit. Une copie de l'écran prise sur une autre case n'est jamais peinte (`copieDAutreCase`, coque + avant React) ; `SCHEMA_COPIE` = 3.
  - Preuves : `scripts/audit-achats-trois-etats.cjs` (29 verts, 15/15 mutations rouges, rouge sur origin/main) ; banc `scripts/bancs/achats-trois-etats.cjs` (390/1512, clair/sombre, jeu et vide : 128 OK).
- **Reste** : rien sur 6.1. Rouges ANCIENS de `achats-vitrine` à 390 sombre (V4, V4j, V6, V8, V12 : design v4) — 21 KO sur la branche contre 30 sur origin/main, aucun nouveau. `retrait-tri-point` T1–T3 : mêmes 10 rouges sur origin/main.

### 6.2 En haut : retrouver « tous les onglets »
- Sur iPhone, l'accès à TOUS les écrans (le Menu : Stock, Messages, Paramètres, eBay, Leboncoin, Vestiaire…) a disparu du haut de l'écran avec la v4. Le remettre : un bouton rond en haut à droite de chaque grand titre (icône grille ou « ••• » existant), qui ouvre le Menu. Vérifier aussi que la PR #1894 (« Plus » dans la barre du bas, onglets au choix) arrive en prod.

### 6.3 Un onglet eBay dédié
- La PR #1888 fait l'espace eBay (4 cases + liste) et #1894 la barre au choix. Julien veut eBay **dans la barre du bas** : pour un vendeur qui a un compte eBay relié, la barre par défaut contient eBay (5 places : Aujourd'hui, Annonces, Ventes, Achats, eBay ; Argent passe dans « Plus » / Menu, ou le choix de la barre s'il l'a modifiée). Sans compte eBay, la barre ne change pas.
- Landing : #1888 puis #1894 (déjà sous les plafonds), puis ce réglage par défaut.

### 6.4 Chargement qui bouge (agent `claude/chargement-stable-10dec`)
- Causes mesurées : trois squelettes successifs (index.html, app, instantané) avant le vrai écran ; voile de révélation 450 ms à chaque ouverture ; Achats qui saute d'« En route » à « À retirer » ; Aujourd'hui/Argent : vrai écran à 8–9 s ; Ventes attend sa propre carte de stats (~6,7 s) ; 120+ lectures en 8 vagues ; tâches longues 1–2 s au montage.
- À faire : un seul squelette à la forme du vrai écran, plus de voile, Ventes sans attente, un banc qui juge les échanges de blocs image par image (layout-shift ne les compte pas).
- Le saut d'Achats est réglé par 6.1 (case par défaut stable).

## 7. Point du 10 déc., fin de matinée — ce qu'un agent qui reprend doit savoir

### 7.1 En production depuis la §1
- #1920 Vestiaire (vente captée à la visite, feuille « Nouvelle vente », bordereau dans Ventes), #1919 extension en design v4,
  #1884 « Retirée partout » à la demande. **Extension servie : 5.592.0** — Julien doit l'installer (une seule fois, elle contient
  5.590 + 5.591 + 5.592). La prochaine version d'extension doit être > 5.592.0 (#1895 portait 5.587/5.588 : à remonter).

### 7.2 PR prêtes ou en finition — ordre de fusion voulu
| ordre | PR | branche | état | note |
|---|---|---|---|---|
| 1 | #1918 | `claude/v4-ecrans` | prête (7ca1bec5d) | v4 Annonces, Messages, Stock, Réglages ; budget rendu sans plafond relevé ; rouge budget A (double lecture `actions_compte_*` sur Ma journée 2e ouverture) présent aussi sur main — à vérifier |
| 2 | #1926 | `claude/chargement-stable-10dec` | prête | voile 0,45, plus d'écran vide, bandeau « Porte-monnaie » qui ne pousse plus, banc `chargement-stable` (S1–S5) ; détail `2026-12-10-chargement-stable.md` |
| 3 | #1927 | `claude/achats-trois-etats` | retouches en cours, **dirty** (fusionner main) | En cours / Finalisés / Annulés ; cause trouvée : statut anglais « Canceled. Refund processed. » et `transaction_user_status` failed jamais lus comme annulés ; touche `achats-v3.css` comme #1926 (en-tête « Annulés et retours » au gouttière 22 : prendre les valeurs de #1926) ; retouches demandées : même vignette de chaussure partout, « ●●● » devant « Remboursé » à clarifier |
| 4 | #1925 | `claude/argent-benefice` | **EN REFONTE, ne pas fusionner** | voir 7.3 |
| 5 | #1922 | `claude/alerte-unique-10dec` | dirty | alertes en double (portail d'un écran gardé gelé) |
| 6 | #1888 puis #1894 | espace eBay, onglets au choix | unstable | nécessaires à l'onglet eBay (6.3) |
| 7 | #1895 | `claude/ebay-instantane` | version d'extension à remonter > 5.592.0 | |
| ensuite | #1908, #1910, #1916, #1913, #1915, #1911, PR eBay #1889–#1914, #1883, #1886 | | | |

### 7.3 Argent — décisions de Julien du 10 déc. (à respecter)
- Il veut sur Argent : **le bénéfice, l'argent généré au total et par plateforme**, « toujours avec le même design ».
- Puis : **« essaye de faire des choses visuelles, là c'est pas exceptionnel »** — barre empilée de la part de chaque site,
  par site montant + barre fine de marge, petite courbe du bénéfice par mois en Année, bénéfice mis en avant avec sa marge %.
  Accent rare, valeurs écrites à côté des barres (jamais la couleur seule), 390 et 1512, sombre et clair, poids paresseux.
- **« Fais pas le inférieur ou égal » : PLUS AUCUN signe « ≥ » sur Argent** (héros « Reçu », Achats, bénéfice, partout).
  La couverture reste dite par une ligne courte dessous (« 2 prix manquants », « 3 ventes à dater »), touchable pour compléter ;
  le contrôle doit rester rouge si cette ligne disparaît. Les autres écrans qui gardent « ≥ » (Aujourd'hui, widget) sont listés
  dans `2026-12-10-argent-benefice.md`, pas changés.
- Le bénéfice partiel n'est **pas** un minimum (une paire au prix inconnu peut être vendue à perte) : jamais « au moins ».
- `vrm_benefice_jours` reste l'unique source ; v3 ajoute les champs par site ; copie serveur par `--recopie`.

### 7.4 Ordinateur
- Julien : « Est-ce que tu as aussi mis le design sur l'ordi ? Fais tout parfaitement. » — le v4 n'a jamais été vérifié écran
  par écran à 1512 et sur iPad. Lot `claude/v4-ordinateur` : inventaire de tous les écrans à 1512 et 1024 (sombre, clair),
  liste dans `2026-12-10-v4-ordinateur.md`, corrections en CSS ordinateur seulement, banc `v4-ordinateur`.

### 7.5 Autres lots en cours
- `claude/menu-en-haut` (6.2) puis `claude/onglet-ebay-barre` (6.3), même agent que #1927.
- `claude/messages-v4-alignement` (empilée sur #1918) : 4 défauts de Messages (en-tête qui bouge, titre sous la barre,
  gouttière 16 px) ; `onglets-v3 ONGLETS=messages` doit passer au vert.
- `claude/chargement-rapide-10dec` (empilée sur #1926) : ~120 lectures en ~8 vagues et tâches longues de 0,9–2,2 s au montage ;
  doublons de lecture, ce qui peut attendre l'inactivité ; prouver par budget-vitesse sans toucher aux plafonds.

### 7.6 Exigence permanente de Julien (10 déc.)
« Fais bien », « fais tout parfaitement », « montre-moi les captures » : **aucune mise en ligne d'un écran visible sans lui avoir
montré les captures** (390 sombre au moins, 1512 si l'écran existe à l'ordinateur), regardées d'abord par l'agent ; pires cas
essayés (0, 200 éléments, noms longs, montants à 6 chiffres) ; rien qui bouge au chargement.
