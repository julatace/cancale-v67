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

| profil | règle | barre |
|---|---|---|
| Vinted seul, 1 compte | `aucun` | globale : Aujourd'hui · Annonces · Ventes · Achats · Argent ; une barre posée avec Vinted perd Vinted et retrouve les places par défaut ; « Modifier » n'offre aucun onglet de site ; le site vit dans Plus → Mes comptes |
| Vinted seul, 5 comptes | `aucun` | idem (plusieurs comptes d'UN site = un site) |
| Leboncoin seul, eBay seul | `aucun` | idem (eBay seul : la barre d'aujourd'hui, pas la barre eBay) |
| nouveau, rien | `aucun` | idem |
| Vinted + Leboncoin | `parSite` | SA barre ; les onglets Vinted et Leboncoin permis, pas Vestiaire ni eBay |
| les quatre sites | `parSite` | les quatre permis ; eBay relié et rien posé ⇒ la barre eBay |
| pas su (une lecture pas revenue ou ratée) | `passu` | rien ne change (« pas su » ne vaut pas « non ») |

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

## 4. Vérifications

- `scripts/audit-onglets-sites.cjs` (nouveau) : 10 profils × 8 contrôles + contexte + publication (96 verts), **18/18 mutations**
  (`--prouve`), **rouge sur origin/main** (`--arbre=<arbre d'avant>` : les règles n'existent pas).
- `scripts/bancs/barre-sites-prouves.cjs` (nouveau ; « onglets-sites » est déjà le nom du banc de la rangée de filtres du 14 déc.) :
  7 profils, 390 sombre et 1512 sombre (barre, colonne, « Modifier », onglet Vinted, « +59 à confirmer », aucune image, ≥ 44 px),
  rouge sur le dist d'avant.
- Contrôles existants suivis, **jamais affaiblis** :
  - `audit-espace-carre` : E1/E7/E8/E9 suivent la publication (le nombre d'Annonces au lieu de `online`) ; E29–E32 ajoutés ;
    mutations nouvelles. Le contrôle des « photos dans les cases » n'existe plus avec les cases (retirées, liste recopiée).
  - `audit-onglets-choix` : ancres de mutation suivies ; le lanceur ne compte plus une ancre perdue (code 2) comme « rouge » — plus strict.
  - `bancs/onglets-choix` : sa base devient multi-sites (sinon la nouvelle règle retire les sites de la barre, ce qu'il ne juge pas) ;
    K8 suit les nouvelles tuiles.
  - `bancs/espace-site-carre`, `identite-sites`, `vinted-menu-journee` (hors CI) décrivent l'ANCIEN onglet en cases carrées avec
    photos : remplacés par `barre-sites-prouves` pour l'onglet v3 ; à refaire ou retirer par une session qui y touche.
- « Quoi de neuf » : `onglets-sites` ; l'entrée `cases-photos` retirée (sa cible `[data-esc-photos]` n'existe plus).

## 5. Coordination avec `claude/style-mes-chiffres-19dec`

`src/natif/chiffres.css` est recopié **à l'identique** de cette branche (fusion sans conflit). `chiffres.jsx` n'est PAS recopié (sa
clé `svd.tous` n'existe pas sur `main` : audit-traduction C1) ; `EspaceSite.jsx` porte une `TuileSite` locale au même balisage
(`svd-case`) : quand `chiffres.jsx` arrive sur `main`, remplacer `TuileSite` par `Tuile`.

## Geste de Julien

Aucun. Ouvrir Annonces une fois (il publie les nombres) ; relire le compte principal sur vinted.fr.
