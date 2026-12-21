# 20 déc. 2026 — Republiée : le filigrane lu sans naviguer, le N° repris, « Supprimer » l'ancienne (repub-reconnu-20dec, ext. 5.735.0 `marquesrelevees`)

Ligne 8 de la passation générale du 20 déc. Commencé par une session (deux commits, 4779cf43b5 et 5a3647ea23), fini par une
autre (banc des rangées remis au vert, références d'audit corrigées, cette note, la ligne de CLAUDE.md §9).

## Ce que Julien a vu (essai réel, 20 déc. vers 18:30 UTC, extension servie 5.706)
Il republie à la main « Nike shox tl hyper royal Blue · 42 » et laisse l'ancienne en ligne exprès. Dans Annonces, la nouvelle
arrive en tête : **sans N°, sans description**, rien ne dit « l'ancienne est encore en ligne ». Ses mots : « ça n'a pas enregistré
le filigrane », « il n'y a pas eu le processus d'ajout de numéro à la nouvelle annonce », « ça m'a pas dit de la supprimer ».
La description manquante est la ligne 6 (#2318, `2026-12-20-repub-description.md`) ; le N° et l'ancienne sont ici.

## Pourquoi (diagnostic de #2318, vérifié)
- La marque d'une nouvelle annonce n'était lue que si l'extension voyait ses photos : un onglet vinted.fr de CE compte, 2 min
  sans rien faire, une image toutes les 45 s. Tant qu'elle n'était pas lue, `<repub-main-attente>` tenait l'annonce **sans N°,
  sans rien dire, jusqu'à 24 h** ; la carte « ancienne encore en ligne » (`aDireRC`) attend la marque lue.
- La ligne d'infos de la rangée était cachée (`numPasSu`, 20 s) : la rangée était muette.

## Ce qui est livré
| | avant | après |
|---|---|---|
| Lecture de la marque d'une NOUVELLE annonce (< 72 h, vue au relevé du dressing) | onglet vinted.fr du compte + calme | `marquesUnTour({ nouvelles: true })` d'abord, sans onglet ni calme : 1re photo, puis la suivante seulement si celles d'avant ne portent rien ; image du serveur PUBLIC des images (`credentials: 'omit'`), une requête à la fois, budget de LECTURE du compte (`gardeImageCdn`), pause 429/403, robot, prudence |
| Plan des photos fait avant la publication | refait 3 h plus tard | refait dès qu'un dressing est relevé APRÈS lui (date seule lue, 10 min au moins entre deux plans) |
| La rangée de la nouvelle annonce | vide | « Filigrane pas encore lu » / « N° 216 · ancienne en ligne » / « N° 216 reconnu » (`src/filigraneAttente.js`, publié par la numérotation, jamais un titre) ; l'écran relit les marques toutes les 45 s tant qu'une annonce attend |
| Le N° | — | repris par la marque (deux annonces présentes ne portent jamais le même N° : il passe sur la nouvelle quand l'ancienne n'est plus en ligne) |
| Lue EN ENTIER sans marque | question « N° 212 republiée ? » | nouvel article, N° neuf (sa décision du 17 déc., `src/sansFiligrane.js`) |
| « L'ancienne est encore en ligne » | « Voir l'ancienne » seul | **« Supprimer »** si la porte `peutAgir` dit oui pour le compte de l'ANCIENNE (SA confirmation « sans retour », puis UNE commande `supprimer`) ; sinon « Extension pas connectée : supprime-la toi-même sur Vinted » + « Voir l'ancienne », rien ne part (`src/reconnu/supprimerAncienne.js`) |

Les quatre sites (`SITES_CARTE`) : Vinted et Leboncoin suppriment par la file de l'extension ; Vestiaire (suppression par le panneau
seulement) et eBay (fin d'annonce par l'API, pas par l'extension) disent le geste et donnent le lien. ⚠️ Aujourd'hui la carte ne
naît que d'une annonce Vinted (la numérotation est celle de Vinted) : les trois autres voies sont prêtes et prouvées, pas encore
alimentées. eBay pourrait passer par `terminerSurEbay` (route existante, confirmée) — pas fait : sa règle lie « Supprimer » à
l'extension.

## Preuves (rejouent SON cas, données inventées de la même forme)
- `node scripts/audit-numeros-filigrane.cjs` : 57 verts. Bloc **S** = son cas de bout en bout avec le VRAI `background.js` :
  préparée à la main (3 photos marquées), publiée, dressing relevé, **aucun onglet vinted.fr** ⇒ la marque lue (une image,
  sans cookie) ⇒ « Filigrane pas encore lu » puis « N° 216 · ancienne en ligne » ⇒ ancienne supprimée ⇒ N° 216 sur la nouvelle ;
  pause Vinted ou budget épuisé ⇒ aucune image ; sans filigrane ⇒ N° neuf. Mutations `nouvelles`, `releve`, `rangee`, `budget`.
- `node scripts/audit-repub-carte-ancienne.cjs` : 26 verts (4 sites, porte ouverte/fermée, son « Non »).
- `node scripts/audit-repub-reconnu.cjs` : 38 verts.
- `scripts/bancs/repub-reconnu-ile.cjs` : 64 verts (390 sombre/clair, 1512) ; les rangées L1 étaient rouges faute des textes
  `egalite`/`visuelAnnonces` dans la page du banc (la rangée montrait les clés) — page du banc corrigée.

## Le N° en attente (20 s) : la ligne reste invisible — à confirmer par Julien
La 1re session montrait le logo et l'âge pendant l'attente du N° (une place « 00 » à la place du N°). `cases-fixes` l'a vu :
quand le N° arrive (« 127 »), il est plus large que « 00 » et pousse le logo et l'âge (annonces@390 au premier chargement,
CLS 0.00003 ; rouge sur cette branche, absent du train 4). Aucune place ne peut deviner la largeur d'un N° (1 à 4 caractères).
Remis comme le train 4 : la ligne garde SA PLACE, invisible, 20 s au plus. Les annonces que la numérotation TIENT (filigrane pas
encore lu, ancienne en ligne, reconnu) n'ont jamais cette attente : elles DISENT leur état (rangée jamais muette). Le banc
`repub-reconnu-ile` L1 (9503) juge désormais « la ligne garde sa place, pas un filigrane en attente ». Si Julien préfère voir le
logo pendant ces 20 s, il faut réserver une largeur fixe au N° sur toutes les rangées (changement visuel de toute la liste).

## Ce qui reste
- `audit-coherence` : 1 rouge hérité du train 4 (`routesadaptatives` 5.718 ≤ 5.720 publiée sans `lireNotion`), pas de ce lot.
- Le numéro de version au merge : donné par le gardien des trains (après #2318, 5.729).

## Geste de Julien
Installer l'extension de ce train quand elle est servie, puis republier une annonce et regarder la rangée : elle dit ce qu'elle
attend, puis le N°, puis « Supprimer » l'ancienne (extension connectée) ou « supprime-la toi-même ».

## 21 déc. — eBay : « Supprimer » termine l'ancienne par la route de toujours (décision n° 3 de Julien, branche `claude/repub-ebay-supprimer-21dec`)
- `src/reconnu/supprimerAncienne.js` : le site eBay a la voie `api` ; la carte montre « Supprimer » (la route serveur n'attend pas
  l'extension) et, sur SON toucher, appelle `terminerSurEbay` (src/ebayParite.js) : SA confirmation « sans retour » d'abord, puis UN
  appel `terminerannonce` (l'annonce de l'ANCIENNE, son compte, `confirme`). Son « Non » ⇒ aucun appel. Route absente ⇒ « Termine-la
  toi-même sur eBay » et le lien, comme avant. Jamais automatique : l'appel ne vit que dans le geste `faire` du bouton
  (`src/reconnu/annoncer.js`, qui passe `appelEbay` et `corpsCompteEbay` de l'app).
- Preuve : `node scripts/audit-repub-carte-ancienne.cjs` bloc E (E1–E6), 31 verts. Rouge sur l'arbre d'avant (6 rouges) et sous
  mutation « appel avant la confirmation » (4 rouges : E1 ×2, E2, E4).
- ⚠️ Comme avant, la carte ne naît aujourd'hui que d'une annonce Vinted (la marque est lue sur Vinted) : la voie eBay est prête et
  prouvée, pas encore alimentée. Aucun texte visible nouveau (« Supprimer », les textes `ebpar.terminer.*` existent) ⇒ pas de
  ligne « Quoi de neuf » tant que la carte ne s'ouvre pas pour eBay.
- Rouges hérités de la branche de base, identiques sans ce lot : `audit-politique-hotes` (liens de `SITES_CARTE`, catalogue
  Vinted) et `audit-actions-app` P6 (`marquesVintedChercher` pas classée).
