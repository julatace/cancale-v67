# 23 déc. — « À retirer » : où aller, le QR, la date, le titre (capture iPhone sombre de Julien)

Branche `claude/achats-retraits-cartes-23dec` (partie d'`origin/main`, avec `claude/retrait-lieu-exact-22dec` fusionnée : elle portait
déjà l'adresse exacte, les horaires lus et « Itinéraire », jamais mergée). Exemples inventés, aucune donnée réelle.

## Ce que Julien voyait, d'où ça venait, ce qui change

| défaut | cause dans le code | correctif |
|---|---|---|
| **« je sais toujours pas où aller »** (priorité 1) | `main` n'avait que l'en-tête « Point Chronopost · ville » ; la branche du 22 déc. (adresse, horaires, Itinéraire) n'était pas fusionnée ; une adresse pas lue se taisait (« Adresse pas lue », aucun geste) | fusion du 22 déc. ; adresse pas reçue ⇒ « Adresse pas reçue » + **« Suivi chez {transporteur} »** (page du transporteur, n° de CE colis, `suiviDuPoint`, jamais une recherche web) ; « Itinéraire » aussi sur « Commerce, Ville » quand les deux sont lus sans ambiguïté (`lienItineraireNomVille` : pas un nom de réseau, pas d'écart e-mail/transporteur) ; une ville seule n'est plus montrée comme une adresse ; point inconnu : le geste seul |
| « QR » en très gros à la place du code | `RangeeCode` (téléphone) posait une plaque « QR » (`av3.qrCourt`) quand seul un QR existait | **« Afficher le QR »** (vignette du QR fourni + verbe, 44 px), la carte ouvre le comptoir où il est en grand ; image absente/cassée : « QR dans l'e-mail {t} ou l'app Vinted » |
| « Date limite pas sue » sur un Chronopost | l'estimation par la garde (`limiteEstimee`, Chronopost 4 j) existait dans `x.limite` (source `estimee`) mais l'écran ne montrait que les dates LUES | date pas écrite + arrivée lue ⇒ **« Vers le sam. 26 »**, la case vide « ≈ » (l’anneau reste aux dates lues, 20 déc.), « Pourquoi ? » (garde de N jours) ; jamais « Jusqu'au » ; dépassée ⇒ rien |
| cube bleu sur deux cartes | le cube bleu EST le logo Chronopost (décision du 13 nov. ; Shop2Shop le partage) ; chaque transporteur a son dessin. Mais la carte lisait le nom BRUT puis le transporteur du POINT | le transporteur de CE colis d'abord (`x.transp.cle`, reconnu par son n°), puis le nom normalisé (`cleTransporteur`), le point en dernier |
| « Colis Vinted Go » sans l'article, vignette grise | décision de Julien du 21 déc. (« si t'as pas le numéro de suivi, tu mets pas à quel article ça correspond ») : titre et photo seulement par le MÊME n° (`memeSuivi`, `txLie`) | inchangé (sa règle). Nouveau : quand une identité PROPOSE un achat sans le même n° (deux achats portent ce n°, ou SA commande reliée par transaction/conversation/code = `txLie`), **« Relier »** ouvre la feuille sur CE n° avec CET achat seulement ; son toucher relie, puis titre + photo partout. Aucune identité ⇒ rien proposé (19 nov. : pas de « Relier » à vide) |
| haut d'une carte coupé sous l'en-tête | l'en-tête est opaque (z 60) : rien ne passe au-dessus (mesuré) ; mais un point mis en vue (`scrollIntoView`) s'arrêtait 18 px SOUS l'en-tête | `scroll-margin-top` = hauteur de l'en-tête + encoche sur les points et cartes du téléphone |

## À trancher par Julien
- « Relier » sur un colis dont SA commande est reliée par la transaction ou le code (pas le même n°) : proposé, jamais automatique.
  S'il veut que le code de retrait suffise à NOMMER l'article (contre sa règle du 21 déc.), c'est `txLieDe`/`contenuCarte` (Comptabilite.jsx).
- L'Itinéraire reste l'exception I1c au refus du 19 déc. (voir `2026-12-22-retrait-lieu-exact.md`).

## Preuves
- Banc `scripts/bancs/achats-retraits-23dec.cjs` (390 et 1512, clair et sombre, `vrm_design_v2`='1') : 68/68 vert sur la branche ;
  sur le code d'avant (la branche avant ces commits) 30 rouges (O1, O3, Q1, Q2, D1, R1, E1…) ; mutation (QR, date estimée, Relier,
  scroll-margin remis comme avant) ⇒ rouge. Captures regardées (téléphone sombre et clair, ordinateur).
- `audit-retrait-lieu-exact` 30/0, `--prouve` 12/12 ; `audit-point-verifie` (I1c élargi : commerce + ville) ; `audit-colis-achat-auto`
  R12 (rouge hérité de la branche du 22 déc., regex mise à la forme à deux lignes) ; `audit-traduction`, `audit-quoi-de-neuf` verts.
- Textes : `src/i18n/langues/*/retraits23.js` (5 langues) ; Quoi de neuf `retraits-ou-aller`.
