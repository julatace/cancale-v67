# 11 déc. 2026 · Vestiaire finitions (branche `claude/vestiaire-finitions-11dec`)

Suite de `2026-12-11-vestiaire-tout.md` (PR #1989). Défauts vus sur les captures du banc `vestiaire-tout`
(390 px, sombre) — corrigés, sans toucher à l'extension.

## Ce qui était faux, et pourquoi

| défaut | cause mesurée | correction |
|---|---|---|
| Achats : « Tous les sites 1 » coupé en haut, « Filtres » coincé dessous | au téléphone v4, l'en-tête fait 66 px mais les rangées collantes se calaient sur `--n-h-barre` = 52 px ⇒ 14 px sous le titre ; l'en-tête de la liste (`.n-tt-colle`) collait au même `top` que la rangée des sites | `src/natif/v4.css` : `--n-h-barre: 66px` sur `.vrm-main` (téléphone) ; `src/natif/tableau.css` : sur Achats, `.n-tt-colle` colle SOUS la rangée des sites |
| Pilule « Vestiai » tranchée, « Vinted — pas lu » 4 px plus bas | la rangée défile (319 px pour 256) sans rien dire ; la pilule « pas lu » (un `span`, pas un bouton) n'avait pas le style v4 des autres | `BarreSitesComptes` mesure son débordement : trop large ⇒ « Tous » au lieu de « Tous les sites » et les noms de site cachés (logo + nombre) ; encore trop large ⇒ fondu à droite. Style v4 posé sur `.n-fp-paslu` |
| « Tes meilleures sources » décalé, « — » et « ouvre Achats pour les calculer » collés au bord | v4 met `margin: 0 22px` à toute `.n-carte`, déjà dans un bloc à marge ; rangées sans marge intérieure | exception dans la même couche v4 (`margin: 0 0 28px`), marge intérieure 16 px |
| « ouvre Achats… » affiché SUR Achats | le texte ne savait pas où il était | `raisonPasSu` : ventes Vinted pas lues · achats Vinted pas lus · ventes des autres sites pas lues · calcul en cours ; « ouvre Achats » seulement hors d'Achats |
| la ligne « Achats en cours de lecture » couvre la dernière rangée | bandeau `position: fixed` sans place réservée | `EtatLecture` publie sa hauteur (`data-etat-flotte`, `--vrm-etat-flotte-h`) ; `.vrm-main::after` réserve cette place |
| « Achats hors platefor… » | `ellipsis` sur 15 px | le nom passe à la ligne |
| Ventes → Annulées : « Litiges et retours » avant la vente annulée | l'entrée litiges était posée sous toutes les cases | pas sous Annulées (une vente annulée n'a pas de litige ; la case « Retours et litiges » est juste à côté) |

## Ajouté le 12 déc. (deux défauts trouvés par le banc `vestiaire-messages-comptes`, #2001)

| défaut | cause | correction |
|---|---|---|
| Ventes : la même vente Vestiaire « — » sous En cours, 180,50 € sous Toutes | En cours lisait le prix de vente seul (`sellerPrice`), Toutes le versé (`montantRecuVc`) | UNE source pour la rangée, partout : ce que Vestiaire verse (`montantRecuVc`, ce que les totaux comptent, règle du 6 nov. tenue par `audit-onglets-a` V1). La fiche sépare : « Vendu » = le prix de vente lu seul, « Pour toi » = le versé seul |
| Messages à 1512×950 : le pied d'un fil Vestiaire (905–972) sous le bas de la carte (909) | l'enveloppe du fil (`.vrm-chat-overlay.vrm-chat-inline`) gardait la hauteur de la colonne entière sous la carte de l'article (61 px) | elle prend la hauteur qui reste, son panneau la remplit : l'historique défile, le pied reste posé (`messages-visuel.css`) |

Banc : C (pied visible, fil remonté, fil long de 40 bulles recopiées) et D (même montant sur les deux rangées), 390 et 1512.
Ancien code : C et D rouges. Mutations : remettre le prix de vente seul sur la rangée ⇒ D rouge ; retirer la règle de l'enveloppe ⇒ C « fil long » rouge.
Bulle « Bonj / our ! » à 1512 (déjà là avant) : `word-break:break-word` (= `anywhere`) laissait la bulle se rétrécir à la lettre ⇒ `overflow-wrap:break-word` (seul un mot plus long que la bulle se coupe) et `min-width:64px` (`styles-mineral.css`). Banc E : la bulle courte sur UNE ligne.

## Le nombre « Tous les sites N »

Vérifié, pas changé : c'est le nombre de la LISTE MONTRÉE, sur Ventes comme sur Achats (Annulées ⇒ 1 = la case ;
« Toutes » ⇒ 3). « Toutes · 3 » sous les cases est le lien « toutes les ventes » (somme des quatre cases).

## Preuve

`scripts/bancs/vestiaire-tout.cjs`, section F (F1 à F6), jouée aussi sur des données **Vinted seules**
(`NV.JEU_LIGNES`). Sur `70e873afd0` (avant) : 16 rouges F, à 390 px sombre. Après : vert, 390/1512 × clair/sombre.
F4 mesure la CARTE entière (pas seulement son texte : une rangée à moitié sous le bandeau est déjà couverte).

Reste vu, laissé tel quel : sur le jeu du banc Vestiaire, « Impossible de charger ces données » au milieu d'Achats —
le jeu n'a aucun achat Vinted lu ; c'est le vrai « pas lu ».
