# 4 déc. 2026 — chantier R9 « correctifs-restes » (branche `claude/correctifs-restes`)

Extension servie par cette branche : **5.533.0** (seul changement de l'extension : les motifs `like` exacts).

## 1. Le `_` de LIKE est un joker — filtres exacts partout
- **Mesuré sur la vraie base (lecture seule, 4 déc.)** : `id like 'email_bord_%'` = 272 lignes, `id like 'email\_bord\_%'` = 270
  (2 bordereaux de RETOUR lus comme des bordereaux de vente) ; `plantage_%` = 28, `plantage\_%` = 25 (3 `plantages_terrain_*`
  lus comme des plantages). Et `coffre_35_*` attrape le coffre du compte « 352 » (même défaut que la purge du 1er nov.).
- **Règle** : `src/motifLike.js` (`echapperLike`, `prefixeLike`) — le préfixe part ÉCHAPPÉ, `\_` BRUT dans l'URL (le
  navigateur et Node le gardent tel quel, vérifié ; PostgREST le passe à Postgres ; Postgres le lit « `_` à la lettre »,
  vérifié sur la vraie base). api/ l'importe ; l'extension en porte une copie (`background.js`, à côté de `VRM_APP_API`).
- **39 sites corrigés** (app, api, extension) : tous ceux où un motif attrapait une AUTRE famille. Les ~450 autres motifs
  n'en attrapent aucune aujourd'hui et sont laissés tels quels (les changer aurait cassé des centaines de bancs pour rien).
- **Garde** : `scripts/audit-like-joker.cjs` relève CHAQUE motif `like.` de src/, api/, extension, l'évalue (un
  `${prefixeLike('…')}` est exécuté, une valeur insérée vaut le compte « 35 ») avec la vraie règle de LIKE contre toutes les
  familles d'identifiants que le code fabrique (+ « 352_x ») : rouge dès qu'un motif attrape une autre famille — y compris
  une famille AJOUTÉE demain. Rouge sur origin/main (41 fautes), `--mutations` 4/4.
- **Faux PostgREST des audits et bancs** : `scripts/_like.cjs` (la vraie règle, `\` compris) branché dans les faux serveurs
  partagés (`_fond-vm`, `bancs/_minipgrest`, `bancs/_faux-postgrest`, `bancs/_base-volume`, `charge/_faux-postgrest`,
  `_faux-compte-rgpd`) et dans 18 audits ; les regex de banc sur ces URL acceptent `\_` (`email\\?_bord\\?_`).

## 2. La requête lente sur `user_side`
- `SELECT_DETAILS_ACHATS` balayait toutes les transactions (`like harvest_%_txn_%` + filtre `data->…->>user_side`) :
  pg_stat_statements, 195 appels, **578 ms en moyenne, 5,9 s au pire** (1 476 détails de ~7 Ko décompressés pour 60 achats).
- Désormais **bornée par identité** : `idsDetailsAchats` (compte + n° de transaction des achats lus) →
  `requetesDetailsAchats` (`id=in.(…)` par lots de 100, clé primaire) → `lireDetailsAchats` (un lot raté ⇒ `null`).
  EXPLAIN ANALYZE sur la vraie base : ~4 ms pour 100 clés. `audit-faits-achat.cjs` S9/S10 + mutations `balayage`,
  `lot-rate-partiel` (11/11).

## 3. `audit-numeros-masquees` : mutations « ligne » et « demande » vertes
- Cause : la lecture TEXTE de `src/App.jsx` est branchée (`_source-app`) et rend App + tous les écrans ; la mutation réécrivait
  ce texte entier dans App.jsx, l'original restait dans `src/ecrans/Comptabilite.jsx`, les contrôles le trouvaient encore.
  Corrigé : on mute le VRAI fichier qui porte l'ancre (`fichierQuiPorte`), ancre exigée une seule fois. 10/10.
- ⚠️ Même motif possible dans d'autres audits qui mutent `src/App.jsx` sous `brancher()` : à passer en revue.

## 4. Le test iPhone intermittent « cinq onglets tactiles dashboard 430 »
- Cause : le test attendait « un `<main>` » ; l'écran de démarrage (`DemarrageVRM`) en est un aussi. App lente ⇒ mesures sur
  l'écran de démarrage, sans barre ⇒ rouge au hasard. Reproduit en retardant le morceau App de 1,5 s (rouge 3/3), vert 15/15
  après. Le test attend désormais `main#vrm-contenu` et le départ de `[data-demarrage-vrm]` (un état, pas un délai).

## 5. Visuel (demande de Julien : « corrige les blocs visuels, absolument tout »)
- **Petit titre de la barre sous les boutons** (« Aujourd'h[scanner]i » à 390, pire à 320) : colonnes de côté
  `minmax(max-content, 1fr)` (`src/natif/natif.css`). Banc `scripts/bancs/barre-titre-chevauche.cjs` : 6 chevauchements avant
  (320/390), 0 après (320/390/430/1512).
- **QR illisible = carré blanc cassé** à côté du code de retrait (Achats) : l'image qui ne se lit pas est retirée, le code reste
  (`src/natif/RetraitsPoints.jsx`). Vu avant/après sur les captures de `lisible-partout` (ECRANS=achats).
- **E-mails** : le compte d'un e-mail passait à 3,2:1 sur la rangée choisie (encre-3 → encre-2).
- Relevé mais laissé aux chantiers qui tiennent ces écrans (A3, style) : fonds gris (Aujourd'hui, Annonces, E-mails) contre
  noirs (Achats, Argent) — lot « premium-ecrans » en cours ; Messages, avatar « V » 3,55:1 ; Argent « Valeur par référence » 3,96:1.
- `lisible-partout` : beaucoup d'états « pas joignable » (Ventes, sous-pages de Paramètres) — ses sélecteurs ont vieilli avec
  les écrans refaits ; à remettre à jour pour qu'il juge de nouveau tout.

## Ce qui était déjà rouge sur origin/main (pas de ce lot)
- `--prouve` d'`audit-cron-lots`, `audit-statut-transporteurs`, `audit-suivi-ventes-mr`, `audit-fiabilite-auto`,
  `audit-purge-bordereaux`, `audit-mondialrelay-serveur`, `audit-transporteur-anciens` (une ancre) : ancres de mutation périmées.
- `bancs/relier-taille.cjs` : « Relier un achat » introuvable sur la vente sans prix (4/4 rouges sur main aussi).
- `audit-coherence` : « historique illisible ici » dans un clone superficiel (relancer avec `VRM_GIT=`).
