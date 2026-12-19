# 19 déc. 2026 — Audit complet : tous les audits, les bancs de la CI, chaque rouge trié

Demande de Julien (19 déc.) : « analyse l'application, fais des audits de tout, des simulations partout et
teste en conditions réelles les différents boutons, absolument tout ». Cette session : **les audits et les
bancs** (les clics bouton par bouton et l'extension dans un vrai navigateur sont deux autres sessions).
Branche `claude/audit-complet-19dec`, PR #2286.

Machine partagée avec deux autres sessions : charge 20 à 27 sur 4 cœurs, 11 à 13 Go de mémoire prise par
les autres ; deux constructions tuées par manque de mémoire. Les rouges « machine » sont dits comme tels.

## 1. Les audits (`node scripts/lancer-audits.cjs`, 4 à la fois, 900 s chacun)

| arbre | total | verts | rouges | tri |
|---|---|---|---|---|
| `origin/main` 87c76fd896 (train du 18 déc.) | 1 339 | 1 337 | 2 | `audit-facturx` (d : validateurs officiels absents ici, la CI les installe) · `audit-import-autre-outil` (c : vert seul, 86/86) |
| `origin/claude/train2-19dec` 645d39aa7d | 1 349 | 1 347 | 2 | `audit-facturx` (d) · `audit-favoris-envoi-direct` (c : vert seul) |
| la branche (main 8ecf8b2f68 + ces correctifs, nouvelle garde Node), 3 à la fois sur une machine à charge 25 | 1 349 | 1 342 | 7 | `audit-facturx` (d) · 6 instables, verts seuls (c) : `argent-lbc`, `vc-publier`, `boutons-natifs`, `controle-prod-quotidien`, `favoris-demande`, `favoris-envoi-direct` |

**Sorties réseau** : les audits du train 2 ont tourné sous un journal des sorties de Node (`fetch`,
`http(s).request`, `curl`) et des navigateurs (requêtes échouées au relais). Un seul audit sortait :
**`audit-coherence.cjs` lisait la VRAIE base** (`app_data?id=like.harvest_%_orders_%&select=data`, clé
publique) à chaque lancement, CI comprise — §4.4 (jamais `select=data` sur une ligne lourde) et §6 (un audit
sert des données inventées). Bancs de la CI : aucune sortie, sauf `_carte-fond.cjs` qui télécharge UNE fois
ses fichiers de carte (npm, dépôts épinglés) avant le banc — un téléchargement d'outillage, pas l'app.

## 2. Les bancs de la CI (111 morceaux, `lancer-bancs.cjs`, 3 à la fois)

Premier passage (machine chargée, 6 349 s) : **99 verts, 12 rouges**. Les 12 relancés (2 à la fois) :
7 verts (c). Restent 5, tous verts dans la CI de #2266 et #2275 :

| banc | ce qu'il dit ici | tri |
|---|---|---|
| `accessibilite@BANC_LARGEUR=390` (et 1512 au 1er passage) | axe `aria-prohibited-attr` [serious] sur `.n-v4a-liste` : un `aria-label` sur un `div` sans rôle — la forme d'attente de la liste d'Annonces (visible quand l'écran est lent) | **(a) corrigé** : `role="group"` sur les trois formes d'attente d'Annonces (`src/natif/ecrans/Annonces.jsx`). Au 2e passage, plus de violation axe ; restent 3 lignes E5 (focus dans la fiche) : (c), machine chargée |
| `rangees-articles` | « 0 rangées », puis « Target crashed » (le rendu tué) | (d) mémoire |
| `choix-compte` | « le filtre de compte a disparu avant le toucher » | (c) |
| `argent-ecrans` | 4 lignes (statut fiscal, « Pour ton comptable ») | (c) : vert en CI sur les deux trains, mêmes données |
| `liens-ecrans` | 1 lien sur 108 « pas Paramètres » (Paramètres pas encore monté) | (c) |

**Jobs non bloquants de la CI** (lus dans la CI de #2266) :
- `App + vraie extension` (e2e-extension) : **rouge depuis #2266** (vert sur #2260). Scénarios 4 à 6
  attendent que « Baisser » ouvre le panneau de l'extension sur vinted.fr ; depuis le 17 déc.
  (`2026-12-17-actions-groupees.md`, voulu) « Baisser » ouvre la **feuille groupée** de l'app, qui passe par
  `peutAgir` et la file `cmd_dist_*`. **(b) banc en retard, PAS mis à jour ici** : il faut le récrire sur le
  nouveau chemin (feuille → Lancer → commande → l'extension exécute → PUT relu), pas l'affaiblir.
- `Bancs sous WebKit` : rouge depuis au moins #2200 (`reperes-fixes` R3 forme du squelette, `feuille-intacte`
  F1 2 px, `retraits-suivi` ResizeObserver). Non trié plus avant.
- `Vitesse d'ouverture (Ventes)` : 15 s à froid contre 3 s visés, rouge depuis au moins #2200.

**Bancs hors CI** (~1 360 fichiers) : **non lancés** — la machine ne le permettait pas (un banc = 1 à 8 min
ici). Les 124 bancs modifiés depuis le 16 déc. et absents de la CI sont la prochaine liste à passer.

## 3. Les défauts trouvés et corrigés

1. **Un audit lisait la production à chaque CI** (`audit-coherence.cjs`). Corrigé à deux endroits :
   - `scripts/bancs/_garde-reseau.cjs` : la garde tient désormais **Node lui-même** — un `fetch` ou un
     `http(s).request` vers la production est refusé sans partir et noté (le banc, l'audit ou le test est
     rouge). Aucun interrupteur, comme le reste de la garde.
   - `audit-coherence.cjs` ne lit la vraie base que sur demande (`AUDIT_COHERENCE_BASE_REELLE=1`, à la
     main) ; par défaut le corpus est la liste de statuts connus.
   - Preuve : `scripts/tests/garde-reseau.cjs` gagne le mode `node` — **rouge avec la garde d'origin/main**
     (`git archive`), vert ici ; mutation (retirer `poserGardeNode()`) ⇒ rouge. L'ancien `audit-coherence`
     est rouge sous la nouvelle garde, le nouveau vert.
2. **Annonces : `aria-label` sur un `div` sans rôle** (forme d'attente) — voir §2. Preuve : le banc
   `accessibilite@390` rouge sur main sur cette ligne, la ligne absente après.

## 4. « Ce qui est fait pour moi doit l'être pour tous » (consigne du 19 déc.)

Cherché : identifiant de vendeur écrit en dur, fonction réservée au propriétaire, forme de données que lui
seul a. Rien à corriger :
- aucun UUID de vendeur dans `src/`, `api/`, l'extension (seulement les identités d'exemple et de banc) ;
- `VRM_OWNER_UID` sert : la base pas encore cloisonnée (eBay, un seul jeu de jetons), les alertes de
  plantage et l'administration (propriétaire seul, voulu), et « livraison gratuite interdite » sur eBay
  pour SON compte (§2.8, sa décision pour sa livraison gérée par eBay ; les autres vendeurs l'ont) ;
- `LOGO_CANCALE` : le logo d'une facture est celui de l'entité, le sien seulement pour lui ;
- `ADRESSE_COLLECTRICE` (la boîte de transfert) ne désigne jamais un vendeur.

## 5. Budgets de démarrage (`scripts/budget-vitesse.json`) relevés par le train 2

Mesuré : le train 2 n'a presque rien ajouté au démarrage.
- CI : Ma journée « appareil neuf » **1 570 Ko → 1 572 Ko** (#2266 → #2275, mode bas) ; le graphe statique
  d'App, Comptabilité, Comptabilite-Journee et Comptabilite-Ventes est le même (mêmes morceaux) ; App
  +4 Ko et Comptabilité +4 Ko de code non compressé.
- Ici, la même ouverture : 2 083 Ko avant le train 2, 2 077 après (mode haut).
- La mesure est **bimodale** : ~1 570 Ko quand les morceaux paresseux (Comptabilité 286 Ko compressés,
  Comptabilite-Journee 55 Ko, ~80 petits morceaux d'écran) arrivent hors de la fenêtre de 25 à 50 s, ~2 080
  quand ils y tombent. Le relevé du train 2 a été fait dans le mode haut ; les anciens plafonds avaient été
  posés dans un mode haut plus bas de 20 à 40 Ko.
- Pour revenir aux anciens plafonds, il faut retirer 20 à 45 Ko compressés du démarrage. Les morceaux
  serveur tirés dans App sont les premiers candidats (`notif-redaction` 67 Ko non compressés via
  `transporteurs → notif-textes → dateClaire`, `colis-rappel-textes` 21 Ko, `suivi-colis` 43 Ko) ; ce sont
  des copies de règles serveur (§5 « Une seule règle »), à démêler avec leurs scripts de recopie. **Non
  fait ici** : les plafonds restent ceux du train 2.

## 6. Pas fait / à reprendre

- e2e-extension scénarios 4 à 6 sur le chemin de la feuille groupée (§2).
- Les bancs hors CI (124 récents d'abord).
- La réduction du JS de démarrage (§5).
- 67 `aria-label` sur des `div`/`span` sans rôle dans `src/` (relevé statique) ; axe ne les voit que
  rendus — à reprendre écran par écran avec le banc `accessibilite`.
