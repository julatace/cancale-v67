# 31 déc. 2026 — v18-vite : la vitesse RESSENTIE sur un vrai compte (branche `claude/v18-vite-31dec`, depuis `claude/v18-ext-5819b-29dec`)

Julien : « L'application est encore beaucoup trop lente », « beaucoup plus vite ». Ce lot ne refait rien des lots du 30 déc.
(modules éclatés, dictionnaire à la demande, aperçu instantané au téléphone, mouvement commun).

## Le banc : `scripts/bancs/vitesse-ressentie.cjs`

Base INVENTÉE (`_base-volume`, rien de réel) à l'échelle de Julien : 7 comptes, 3 000 ventes, 1 500 annonces, 1 200 achats,
~1 300 conversations, ~200 e-mails de bordereaux avec PDF. 390 = tactile, CPU ×4, réseau 1,6 Mb/s / 150 ms (« Slow 4G /
Fast 3G ») pour les fichiers ET la base ; 1512 = CPU ×1, 20 Mb/s / 40 ms. Mesuré dans la page : `vu` (l'écran de démarrage parti),
`copie` (la dernière copie connue montrée), `pret` (l'écran vrai prêt et visible), à froid puis au retour ; défilement (molette 3 s :
p95 entre images, images > 50 ms, tâches longues) et frappe (« samba 42 » : la plus longue interaction Event Timing).

    node scripts/bancs/vitesse-ressentie.cjs <distA>,<distB>   (LARGEURS, ECRANS, LISTES, PASSES, SEUL=demarrage|listes,
      DRAPEAUX_VERIF=1, MEMOIRE_CG=<dossier du cgroup mémoire>, CAPTURES=<dossier>, JSON=<fichier>)

⚠️ **Découverte sur les bancs de démarrage « au retour »** : la garde réseau des bancs (`_garde-reseau.cjs`) pose une route
Playwright sur CHAQUE contexte, et Playwright, dès qu'une route existe, coupe le cache HTTP (`Network.setCacheDisabled`,
playwright-core). Tous les bancs « retour » (`demarrage-retour`, …) retéléchargent donc l'app entière (mesuré 2,5 Mo retransférés,
`transferSize`) : leur « retour » est un froid avec IndexedDB. Ce banc-ci laisse le **service worker** de l'app (`public/sw.js`,
comme chez Julien) servir les fichiers au retour (0 Ko retransféré, vérifié) ; la base est un vrai serveur https local
(`--host-resolver-rules`, certificat jetable), pas une route.

## Ce qui a été trouvé (mesuré avant de coder)

1. **Une insertion dans l'écran restylait TOUTE la page** : ajouter une rangée à Ventes (1512, CPU ×1) forçait un recalcul de style
   de ~8 100 éléments, **150 à 260 ms** (Ventes 192, Annonces 134, Achats 258 ; sans aucune règle `:has()` : 3 à 8 ms). Bissection
   des 286 règles `:has()` (sonde : chaque règle coupée/remise par le CSSOM, une insertion mesurée) : **deux règles** suffisent, et
   ce sont les mêmes sur les trois écrans —
   `refonte-argent.css .n-v4-journee:has(> .n-v4-pp [data-ms-lecture]) > …` (non-sujet) et
   `refonte-ventes.css div:has([data-fillbuy]):nth-child(1 of :has([data-fillbuy]))`. Toutes deux coupées : 5 à 8 ms.
2. **Chaque photo arrivée restylait la page** : `data-vu` posé sur une image (src/fonduPhotos.js) ⇒ 160 à 190 ms ; une seule règle
   en cause, `styles-beaute.css .n-rp-qr:has(> img:not([data-vu]))` (coupée : 3 ms).
3. **Les drapeaux de racine reposaient tout à chaque modification** : 137 drapeaux × toutes leurs ancres (dont chaque rangée de
   liste) — 390 ms de `matches(':has(…)')` en 3 s de défilement de Ventes.
4. **La copie d'écran se prenait pendant le défilement** (`capturerCopie`, une mesure par élément : 214 ms au milieu du geste).
5. **La recherche renormalisait chaque ligne à chaque lettre** (TableauTravail : 123 ms pour 8 lettres sur 3 000 ventes).

## Ce qui a changé

- `src/drapeauxRacine.js` : une modification ne repose que les drapeaux dont un MOT est touché, et pour une ancre « locale »
  (composé de classes/attributs, argument sans frère) seulement les ancres où elle a eu lieu ; la passe complète reste à l'import.
  `window.__VRM_DRAPEAUX_VERIF = true` refait la passe complète après chaque passe ciblée et compte les écarts (doit rester 0).
- Trois `:has()` deviennent des drapeaux (table `src/drapeauxRacine.table.js` d138–d140, ajoutés à la main — `alleger-has` garde
  les entrées existantes ; même spécificité, même sémantique : le drapeau est le même `:has()` évalué par `element.matches`).
- `src/natif/TableauTravail.jsx` : le texte sans accents d'une ligne mémorisé par texte (borné à 30 000).
- `src/App.jsx` `CaptureCopie` : la prise attend 1,2 s sans geste (défilement, toucher, frappe) ; la sortie de page jamais retardée.

## Mesures

(voir le tableau du compte rendu : `docs/passation/2026-12-31-vitesse-ressentie.md` est complété en fin de lot)

## Ce qui reste

- 284 autres `:has()` : aucun ne coûte à lui seul sur Ventes/Annonces/Achats (bissection : 5–8 ms une fois les deux retirés), mais
  une règle neuve du même genre (non-sujet, ou `:nth-child(… of :has())`) refait le défaut sur TOUS les écrans. La sonde de
  bissection est décrite plus haut ; un audit qui l'interdit reste à écrire.
- Au retour, l'écran vrai prend la place de la copie tard (Ventes 1512 : copie ~2,7 s, écran vrai ~10 s) : la copie retient l'écran
  vrai (`PLAFOND_PEINT_COPIE_MS`, lectures de Ventes) — un choix de décembre (rien ne saute), pas touché ici.
- À l'ordinateur, pas d'aperçu de l'écran visé au changement d'onglet (les formes sont celles du téléphone).
