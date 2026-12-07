# 3 déc. 2026 — Ce que l'extension capte, en direct (`claude/capte-en-direct`)

Demande de Julien, mot pour mot : « je veux que on soit informé des infos captées en plus à chaque nouvelle session et que
les données s'actualisent quand on est sur Vinted ». Côté APP seulement : aucune nouvelle extension.

## 1. Inventaire (ce qui existait déjà, sur `origin/main`)
| besoin | déjà là | où |
|---|---|---|
| capture pendant qu'il navigue sur Vinted | oui : chaque page chargée de vinted.fr lance `visiteVinted` (250 ms), la capture passive lit ce que la page demande ; budgets de lecture, une requête à la fois, compte de l'onglet | `background.js` (`tabs.onUpdated` → `visiteVinted`) |
| bulle « VRM a capté » sur le site | oui (5.377) | `annoncerCapte`, `popupcapte` |
| toast « L'extension a capté » dans VRM | oui, mais SEULEMENT si l'extension tourne dans CE navigateur (`vrm:ext`) | `src/capteNotif/CapteNotif.jsx` |
| « Depuis ta dernière visite » à l'ouverture | oui (5.409) : journal `capte_journal_{navigateur}`, marqueur « vu » synchronisé | `src/capteNotif/FeuilleArrivee.jsx`, `arrivee.js` |
| notification sur le téléphone | oui (5.422 `pushcapte`) | `pousserCapte`, `api/_lib/push-capte.js` |
| données qui s'actualisent sans recharger | oui : la veille (sonde des VERSIONS 15 s / 2 min, onglet visible) + Realtime (migration 040, déclencheur `vrm_signal_ligne`) | `src/tempsReel.js`, `src/VeilleTempsReel.jsx` |

## 2. Pourquoi ça ne s'actualisait pas (mesuré, `scripts/tests/capte-en-direct.test.mjs`)
- L'extension n'estampille **jamais** `updated_at` (`supabaseUpsert`, aucun déclencheur, §4.3) : une ligne réécrite garde sa
  date de création. La veille ne reconnaissait une écriture que par `meta->>capturedAt` / `rev` / `purgedAt`.
- Plusieurs lignes de l'extension n'ont **pas** `capturedAt` : `lbc_listings`, `lbc_ventes`, `lbc_messages`, `lbc_accounts`
  (`updatedAt`), `vc_session` et `capte_journal_*` (`at`), `panel_colis_relais` (codes de retrait : AUCUNE date de premier
  niveau, `{ [tx]: … }` ⇒ `meta = {}`).
- Pour elles : la sonde ne les trouvait plus (aucune date dans la fenêtre de 10 min) et le message Realtime (même version que
  la fois d'avant) était jeté. **Seule la première écriture de chaque session de l'app passait** — d'où « je dois fermer
  l'app et la rouvrir ». Test sur `origin/main` (archive) : **5 rouges sur 6** (Leboncoin réécrit jamais revu, journal capté
  jamais revu, 2e code de retrait jamais dit, famille `capte` absente) ; le 6e (vente Vinted, `capturedAt`) passait déjà.
- Le journal capté n'était dans aucune famille de la veille : VRM ouvert sur le téléphone pendant qu'il est sur Vinted à
  l'ordinateur ⇒ rien n'était dit ; revenu sur l'onglet VRM moins de 2 min après ⇒ rien non plus (la feuille attendait 2 min).

## 3. Ce qui change
- `src/tempsReel.js` : `requeteVeille` (la requête de la sonde, sortie d'App.jsx) lit aussi `meta->>updatedAt` et `meta->>at` ;
  la version d'une ligne SANS version lisible (ni capturedAt, ni rev, ni purgedAt) les inclut (les autres se comparent comme
  avant : aucun double signal) ; un message Realtime d'une ligne sans version **est** la preuve d'une écriture (le déclencheur
  ne part que sur insert/update) ⇒ dit, et la sonde qui la retrouve (date ≤ +30 s) ne la redit pas. Famille `capte`
  (`capte_journal_*`, l'app ne l'écrit jamais).
- `FeuilleArrivee.jsx` : sur `vrm:neuf` famille `capte` —
  - VRM visible ⇒ relit le journal (projection `e` seulement), et ce qui est né depuis « vu » est dit par le toast d'une ligne
    (`vrm:capte-direct` → `CapteNotif`), UN lot qui compte tout et nomme le ou les deux comptes ; le marqueur avance ;
  - un refus de Vinted (pause, vérification…) que le toast ne sait pas dire ⇒ la feuille, tout de suite ;
  - VRM caché ⇒ rien ; au RETOUR (même avant 2 min), la feuille « Depuis ta dernière visite » ;
  - l'en-tête dit depuis quand : « 3 nouveautés depuis 09:12 » (`capte.arrivee.enteteDepuis`, 5 langues).
- Inchangé : aucune lecture `select=data`, sonde des versions au même rythme (rien quand l'onglet est caché), réglage « Dire
  ce que l'extension capte » respecté, rien de neuf ⇒ rien.

## 4. Preuves
- `node --test scripts/tests/capte-en-direct.test.mjs` : base qui suit la vraie forme (upsert sans `updated_at`, `meta` =
  scalaires de premier niveau, message Realtime = charge de la 040, requête évaluée comme PostgREST) : **6/6** ; sur
  `origin/main` **5 rouges**. Mutations : sans `force` Realtime 2 rouges, requête sans `updatedAt`/`at` 2 rouges, sans la
  marge (double signal) 1 rouge, version à 7 champs pour tous (double signal d'une vente) 1 rouge.
- `scripts/bancs/capte-en-direct.cjs` (390 clair/sombre, 1512 ; vrais composants) : **42 verts** ; sur `origin/main` (archive,
  banc copié dedans) rouge dès D1 (aucun toast, marqueur immobile) ; mutations `direct` 18 rouges, `retour` 6, `depuis` 3.
  Captures : `scripts/bancs/captures/capte-en-direct/`.
- `scripts/tests/temps-reel.test.mjs` 11/11, `feuille-arrivee` 41 verts, `audit-veille`, `audit-arrivee-capte`,
  `audit-popup-capte`, `audit-traduction`, `audit-quoi-de-neuf`, `audit-tdz`, `audit-variables` verts ; `npm run build` OK.

## 5. Ce qui reste
- « Favoris » et « colis arrivé » par e-mail ne sont pas dans le journal capté (sortes de l'extension : ventes, achats,
  bordereaux, codes, versements, messages, offres, annonces, numéros, refus). Les ajouter = une sorte `favoris` dans
  `CAPTE_SORTES` de l'extension (prochaine version libre, au-dessus de 5.510.0).
- `panel_colis_relais` n'a aucune date : sans Realtime (prise coupée), la sonde ne peut pas la revoir. Une date `at` de
  premier niveau côté extension le réglerait (même prochaine version).
