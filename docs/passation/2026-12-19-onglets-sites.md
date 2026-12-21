# 19 déc. 2026 — Onglets de site : un seul site ⇒ global ; plusieurs ⇒ l'essentiel de chacun (branche `claude/onglets-sites-19dec`)

## Ce que Julien a dit (message vocal du 19 déc.)

> « L'onglet Vinted est vraiment très mal agencé, c'est une catastrophe… je sais qu'il sert à rien, parce qu'on a déjà tout dans
> l'application, ça serait juste rappeler des choses pour rien. Ce que je propose : pour les personnes qui ont que Vinted, faire un
> truc global ; pour les personnes qui ont plusieurs plateformes, des onglets de plateforme. »
>
> « Dans l'onglet Vinted je ne vois que 2 annonces en ligne, c'est bizarre. »

## 1. La cause du « 2 annonces en ligne » (mesurée en lecture seule, anonymisée)

- Sa base : 11 comptes Vinted, plus des données Leboncoin, Vestiaire et eBay ; sa barre posée `journee · paires · ventes · vinted`.
- L'onglet Vinted affichait `liveStats.online` : une **seconde addition** faite par la coque (annonces, pas articles ; masquées et
  en pause exclues ; seulement les comptes dont la lecture complète a moins de 24 h, `<enligne-regle>`).
- Le gros compte (59 annonces ouvertes dans son dressing) avait été lu pour la dernière fois **plus de 24 h** avant : toutes ses
  annonces étaient « à confirmer », donc hors du compte. Seuls deux petits comptes relus le jour même comptaient : 1 + 1 = **2**.
  Rien ne lui disait que 59 attendaient une relecture.
- Le fond : l'extension n'avait pas relu le compte principal depuis plus de 24 h (c'est ce que dit maintenant la rangée « à relire »).

**Correction (une règle, un propriétaire, §5)** : l'écran Annonces PUBLIE son segment « En ligne » par site et le nombre « à
confirmer » (`src/annoncesEnLignePub.js`, clé `vrm_annonces_enligne`, propriétaire VRM et âge ≤ 12 h vérifiés à la lecture) ;
l'onglet d'un site le LIT (`src/ecrans/espaceNombres.js` → `lirePubEnLigne`) et ne recompte plus rien. Le titre dit
« 2 en ligne · +59 à confirmer » ; le groupe « Comptes » nomme les comptes à relire (jamais lus d'abord, puis les plus anciens).
Rien publié ⇒ « — » avec « Ouvre Annonces une fois pour les compter » ; publication d'un autre compte VRM ou trop vieille ⇒ « — ».

## 2. La règle de la barre par profil (`src/sitesUtilises.js` + `src/ongletsChoix.js` `regleOngletsSites`)

Un site est UTILISÉ quand il est **prouvé** (jamais par le choix « Où vends-tu ? », un souhait) :
Vinted = un compte dans `vinted_accounts` ; Leboncoin / Vestiaire = une ligne lue par l'extension (sonde `sitesLus`, `select=id`) ;
eBay = un compte relié au registre (hors le principal sous-entendu) ou des données lues.

⚠️ **Deuxième tour (même jour, audit design `docs/audits/2026-12-19-audit-design.md` §1.4 et §7 « SITES », coordinateur)** :
la barre est **FIXE pour tous** — Aujourd'hui · Annonces · Ventes · Achats · Argent. Un site n'y entre JAMAIS (`ongletPermis`) : une
barre posée avec un site le perd et retrouve les places par défaut (Argent revient ; avec 4 sites, eBay avait pris la place
d'Argent). La barre « eBay par défaut » est retirée (`defautDe` rend toujours la barre d'aujourd'hui ; l'export
`ONGLETS_DEFAUT_EBAY` reste). « Modifier » (Onglets de la barre) n'offre plus aucun site. Les écrans des sites passent par un
groupe **« Sites »** (logo 18 px) en tête de Plus / Menu au téléphone et de la colonne à l'ordinateur (`sitesEspaces`).

| profil | règle | barre | groupe « Sites » |
|---|---|---|---|
| Vinted seul, 1 ou 5 comptes | `aucun` | fixe | aucun ; le site vit dans Plus → Mes comptes (Mes sites → `vintedaccounts`) |
| Leboncoin seul, eBay seul, nouveau | `aucun` | fixe | aucun |
| Vinted + Leboncoin | `parSite` | fixe | Vinted, Leboncoin |
| les quatre sites | `parSite` | fixe (Argent garde sa place) | les quatre |
| pas su (une lecture pas revenue ou ratée) | `passu` | fixe | rien ne change (« pas su » ne vaut pas « non ») |

⚠️ Écart avec la première demande : un multi-sites qui avait posé « Vinted » dans SA barre le perd (règle de l'audit) ; ses
écrans de site restent à un toucher par Menu → Sites.

La dernière réponse lue est gardée sur l'appareil (`vrm_barre_sites:{owner}`) et posée avant le premier dessin (pas de saut).

## 3. L'onglet d'un site (plusieurs sites) — `src/ecrans/EspaceSite.jsx` (page `data-esc-v="3"`)

Seulement ce qui est PROPRE au site, aucune liste recopiée :
- le titre (identité « Enseigne ») : « N en ligne » + « +N à confirmer » (publiés par Annonces) ;
- « Sur {site} » : des tuiles (gros nombre, peu de texte, style Mes chiffres) — ventes à expédier, achats à retirer, offres sans
  réponse (publiées par Argent, `publierOffresSansReponse` qui n'était appelée nulle part), messages non lus, annonces si le titre
  ne les porte pas ; chacune ouvre l'écran global FILTRÉ sur le site ;
- « Comptes » : l'extension (à jour, en retard, absente), le nombre de comptes (→ Mes comptes), les comptes à relire ;
- les gestes du site (Vinted : Republier, Favoris, Réglages ; les autres : Réglages) ;
- « Pourquoi ? » donne la raison de chaque « — ».

### Deuxième tour, le reste (audit §7)
- **Parité** : les tuiles d'un site (ventes, annonces, achats, messages) ouvrent l'écran COMMUN filtré sur le site
  (`choisirPlateformeDe`, puis `onAller({ vue, site })` qui ferme la vue du site) — plus l'ancien écran eBay / Leboncoin /
  Vestiaire. Reste : les liens `?tab=ventes&site=ebay` passent encore par `vueDuSite` (`src/liensEcrans.js`) vers `plat_<site>` ;
  les rediriger touche `audit-liens-ecrans` et ses bancs, laissé à une session qui y touche.
- **Téléphone** : la puce des sites et les puces de statut ne font qu'UNE ligne (Ventes, Annonces) : « Tous ⌄ » (`data-fsc-fusion`)
  ouvre la feuille des sites (et « Comptes »). Achats : laissé à l'agent ACHATS.
- **Mes sites, Mes comptes, À distance** : colonne centrée de 720 px à l'ordinateur (`vrm-colonne-lecture`) ; l'état d'un site
  relié en pastille avec l'heure (« À jour · 20:01 », `ms.pastille.ajour`) ; « n° compteVc » ⇒ « Compte Vestiaire n° … »
  (`nomCompteLie`, `audit-vestiaire-tout` A13 suivi, A13b ajouté). Pastilles flottantes : [STYLE] 1.8.
- **eBay → Promotion** : `src/ebay/PasLuUneFois.jsx` — dès DEUX lectures ratées (réglage, frais, publicité, promotion, remises),
  « Pas lu chez eBay » est dit UNE fois en tête avec « Réessayer » (relit tout) ; chaque bloc garde un « — » et ses attributs
  (`data-pas-su`, « Reconnecter eBay ») ; un seul bloc en panne le dit lui-même, comme avant.
- **eBay → Offres** : la carte « illisibles » porte déjà « Réessayer » : le ⟳ ne s'affiche plus à côté. La loupe isolée n'a pas
  été retrouvée dans le code sans rendu (pas de dist possible ici) : à regarder sur une capture.
- **Messages Leboncoin** : `?tab=messages&site=leboncoin` pose bien le filtre (`estTacheSite` / `siteDeTache`, Messages est
  hors `vueDuSite`) ; les conversations « V » vues par l'audit n'ont pas pu être rejouées sans rendu.
- **Logo** : `Natif.LogoSite` 18 px dans le groupe Sites.

## 4. Vérifications

- `scripts/audit-onglets-sites.cjs` (nouveau) : 11 profils × P1–P8 + P3 (groupe Sites) + P3b (aucun site dans la barre) (107 verts), **19/19 mutations**
  (`--prouve`), **rouge sur origin/main** (`--arbre=<arbre d'avant>` : les règles n'existent pas).
- `scripts/bancs/barre-sites-prouves.cjs` (nouveau ; « onglets-sites » est déjà le nom du banc de la rangée de filtres du 14 déc.) :
  7 profils, 390 sombre et 1512 sombre (barre, colonne, « Modifier », onglet Vinted, « +59 à confirmer », aucune image, ≥ 44 px),
  dans le lot CI « part 3 ». Son rouge sur le dist d'avant n'a PAS pu être rejoué ici (disque plein, aucun build local possible) :
  l'audit, lui, est prouvé rouge sur l'arbre d'avant.
- Contrôles existants suivis, **jamais affaiblis** :
  - `audit-espace-carre` : E1/E7/E8/E9 suivent la publication (le nombre d'Annonces au lieu de `online`) ; E29–E32 ajoutés ;
    mutations nouvelles. Le contrôle des « photos dans les cases » n'existe plus avec les cases (retirées, liste recopiée).
  - `audit-onglets-choix` : ancres de mutation suivies ; le lanceur ne compte plus une ancre perdue (code 2) comme « rouge » — plus strict.
  - `audit-onglets-choix` G1/G5/G8, C1 (+C1b) jugent la barre fixe ; mutations `ebay-ignore`/`ebay-defaut-faux` remplacées par
    `ebay-chasse-argent`, `site-dans-barre`, `sites-jamais`, `sites-un-seul` ; `plus-sans-contexte` retirée (devenue équivalente).
  - `bancs/onglets-choix` : sa base devient multi-sites ; K8 : la barre posée avec un site revient au défaut, les sites par Menu →
    Sites ; N4/N14 : Vestiaire par Menu, filtre `data-fp-choix` ; `_fsc.cjs` et `navigation-tache` savent la puce fusionnée.
  - `bancs/espace-site-carre`, `identite-sites`, `vinted-menu-journee` (hors CI) décrivent l'ANCIEN onglet en cases carrées avec
    photos : remplacés par `barre-sites-prouves` pour l'onglet v3 ; à refaire ou retirer par une session qui y touche.
- « Quoi de neuf » : `onglets-sites` ; l'entrée `cases-photos` retirée (sa cible `[data-esc-photos]` n'existe plus).

## 5. Coordination avec `claude/style-mes-chiffres-19dec`

`src/natif/chiffres.css` est recopié **à l'identique** de cette branche (fusion sans conflit). `chiffres.jsx` n'est PAS recopié (sa
clé `svd.tous` n'existe pas sur `main` : audit-traduction C1) ; `EspaceSite.jsx` porte une `TuileSite` locale au même balisage
(`svd-case`) : quand `chiffres.jsx` arrive sur `main`, remplacer `TuileSite` par `Tuile`.

## Geste de Julien

Aucun. Ouvrir Annonces une fois (il publie les nombres) ; relire le compte principal sur vinted.fr.
