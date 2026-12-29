# 28 déc. — Le panneau de l'extension en anglais, espagnol, italien, allemand

Branche `claude/v18-langues-28dec` (depuis `claude/v18-suite-28dec`). Extension **5.818.0, sans nouveau numéro** : c'est la
consigne du lot. Les zips ont été refaits.

## Ce qui a été lu

Le vrai grand panneau (`vrm-badge.js` + `vrm-ui.js`, outil `scripts/bancs/outils/vue-ext.cjs` et ses données inventées),
avec le navigateur réglé sur en-GB, es-ES, it-IT et de-DE. Pour chaque langue : les 23 pages de la barre latérale, le « ? »
de chaque page et les 19 pages de Paramètres (64 vues, environ 8 200 lignes visibles par langue : texte, `aria-label`,
`title`, `placeholder`). En clair et en sombre, à 1280 et à 390, plus les états « nouveau » (rien de lu, tout vide), colis
en panne (500) et l'offre Extension (IA éteinte, favoris arrêtés au captcha).

## Avant → après (le banc sur le code d'avant : 510 défauts rendus, 0 après)

| langue | lignes fausses rendues (distinctes) | exemples |
|---|---|---|
| en | 55 | « Tes données sont à jour » → « Your data is up to date » ; « 19,99 € par mois » → « €19.99 / month » ; « Your plan : Pro » → « Your plan: Pro » ; « 3/12 : €55 » → « 3/12: €55 » ; « The buyer : « Bonjour… » » → « The buyer: “Bonjour…” » |
| es | 31 | « Compte VRM utilisé » → « Cuenta VRM en uso » ; « Matériel » → « Material » ; « Tu oferta » (l'abonnement) → « Tu plan » |
| it | 31 | « Réduire le logo » → « Riduci il logo » ; « Envoyer un rapport » → « Invia un rapporto » ; « La tua offerta » → « Il tuo piano » |
| de | 32 | « Changer de compte VRM » → « VRM-Konto wechseln » ; « Dein Angebot » (l'abonnement) → « Dein Tarif » ; « Gesperrt » → « Noch geschlossen » ; « Der Käufer : « … » » → « Der Käufer: „…“ » |

Ce que le rendu ne montre pas mais qui a été corrigé aussi (lu dans le code) :
- la fenêtre « État de l'extension » (clic droit sur l'icône, mode listes) et la carte des favoris sans liste : 66 textes
  en dur passés en clés `lw_*` (5 langues) ; nombres au format de la langue (`LOC6()`), plus `toLocaleString('fr-FR')` là ;
- la carte et « Détails » : environ 90 clés `lg_*` (compte VRM, sites, Vestiaire, mise à jour, refus, taille, secours) ;
- mots d'alarme calmés (54 valeurs, toutes langues) : blocked/bloqueado/bloccato/gesperrt → « restricted », « held back »,
  « en espera », « nicht bedienbar », « geschlossen » ; « Suspendida » → « En espera » ; « Attention » de la bascule de
  compte → « Compte VRM changé » ;
- l'ABONNEMENT n'est plus le mot de l'offre d'un acheteur : 25 clés en es/it/de (`plan`, `piano`, `Tarif`), comme l'app ;
- « : » : la clé `dp` (« : » en français, « : » sans espace ailleurs) partout où le panneau collait « ' : ' » ; guillemets
  `gq_o`/`gq_f` autour d'une phrase citée (« … », “…”, „…“) ;
- dates du graphique en allemand « 27.11. » ; catégories de dépenses de la compta traduites (`catD`) ;
- appli : `de/parcoursClient.js` disait « Angebot » pour « annonce » (glossaire G1 rouge) → « Anzeige ».

## Contraste du clair

Mesuré dans le rendu (texte visible, fond opaque le plus proche ; 4,5:1, 3:1 pour le grand texte) :
- panneau sombre par défaut sur un appareil clair : trois règles (`.ij`, `.ir9`, `.av17`) prenaient le teal du clair
  (#0B7A80) sur le noir (#0B0B0D) = 3,85:1 → elles suivent maintenant la règle du panneau (`data-theme="auto"` seulement) ;
- en clair : « Supprimer » (#E5484D sur blanc = 3,9:1) → le rouge du clair #BF2A21 (5,9:1).
Après : 0 texte sous le seuil en clair (1280 et 390) et en sombre ; aucune couleur interdite (#2E3339 #22262B #383E45,
orange, violet) relevée par la sonde.

## Le contrôle : `scripts/bancs/panneau-langues.cjs`

Rend le panneau dans les 4 langues et lit chaque vue ; rouge sur F1 un mot de la liste « français seulement » (hors données
inventées, retirées de la ligne seulement), F2 une clé brute, F3 une espace avant « : », F4 un montant « 19,99 € » en
anglais, F5 des guillemets français en anglais ou en allemand. `--prouve` : trois mutations sur une copie de l'extension
(un texte remis en français, le deux-points français, la catégorie brute) ⇒ 3/3 rouges. `PANNEAU_EXT=<dossier>` juge un
autre arbre : sur le code d'avant, 510 défauts. Environ 2 min par langue sous charge.

## Limites dites

- Les textes que le SERVICE WORKER fabrique en français (`e.lbc.*.texte`, une partie de `e.secu.texte`, certaines raisons
  `r.raison`) restent en français : ils viennent de `background.js`, hors de ce lot.
- Le banc lit les pages, les « ? » et Paramètres ; pas chaque fiche ouverte ni chaque feuille de confirmation.
- `carte-listes`, `carte-favoris`, `carte-extension` étaient déjà rouges sur `claude/v18-suite-28dec` (même liste de rouges
  avant et après ce lot).
