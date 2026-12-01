# 1er décembre 2026 — « inadmissibles, ça ne doit plus arriver » (branche `claude/fiabilite-julien-1dec`)

Quatre défauts signalés par Julien. Chaque cause a été MESURÉE dans sa base (lecture seule, comptes et formes
seulement, aucune valeur personnelle recopiée ici), puis corrigée, puis gardée par `scripts/audit-fiabilite-1dec.cjs`
(23 contrôles ; rouge sur le code d'avant ; `--prouve` : 11/11 mutations attrapées).

## 0. La cause commune (à l'extension, pas corrigée ici)

`panel_diag_capture` (extension 5.474.0) : la lecture de « Mes ventes » et « Mes achats » échoue depuis le
**21–23 novembre** sur TOUS les comptes. Dernier échec noté le 29 nov. : la réponse est une **page HTML** (`forme: html`,
3 771 octets) au lieu du JSON ; compteurs `ventes_lecture_ratee_401` 770, `_404` 170. Les annonces, la messagerie, le
porte-monnaie et les détails de transaction (`harvest_*_txn_*`) sont, eux, encore lus le 1er déc.
Conséquences mesurées : `harvest_*_orders_sold` / `orders_purchased` / `label_*` / `conv_*` figés au 21–23 nov. ;
les ventes depuis ne sont connues QUE par e-mail ; les listes « périmées » gardent des états d'avant (« Retour initié »).
⇒ **à confier à l'agent de l'extension** (lecture `my_orders` qui reçoit du HTML : connexion expirée, défi anti-robot ou
chemin changé). Les trois corrections ci-dessous rendent l'app juste MÊME quand la liste n'est plus relue.

## 1. Paires vendues sans N°

Mesuré (Julien) : Vinted — toutes les ventes depuis août portent un N° (les ventes sans N° sont d'avant VRM, jamais
numérotées, c'est normal). Les ventes vues par e-mail seulement (depuis le 22 nov., liste plus relue) : 7 sur 9 ont la
PHOTO EXACTE d'une fiche numérotée (identité n° 2, l'app la retrouve au rendu) ; 2 n'ont jamais eu de fiche (vendues
avant toute lecture du dressing) ⇒ « N° en attente », SON geste « Poser le N° ». Le `numero` que le serveur range sur
l'e-mail du bordereau est trouvé par TITRE : deux ventes différentes y portaient le même N° — il reste refusé
(`numeroEcritDansArticle`), « mieux vaut un blanc qu'un faux ».
Leboncoin : 3 ventes (sept.) sans aucune identité (ni lien, ni référence VRM). **Défaut de code trouvé** : Colis cherchait
le N° d'une vente Leboncoin dans `vinted_annonce_numeros[id Leboncoin]` (les fiches VINTED) — une vente Leboncoin reliée
par lien ou référence partait quand même sans N°. Corrigé : `numVenteLbc` = `numeroLbcIdentite` (3 endroits :
rangées natives, tournée, carte Colis) ; les annonces Leboncoin se lisent aussi pour une vente pas encore finalisée.
Garde : `rangeeEnvoyer.numAttendu` vaut pour TOUS les sites — une vente Leboncoin, Vestiaire ou eBay sans N° dit
« N° en attente » (avant : rien). Aucun N° n'est jamais posé seul sans identité.

## 2. Une annonce Vestiaire sans compte dans Annonces

Mesuré : `vc_listings` — 5 annonces ; une seule a `compte: ''`, vue le 2 nov. par un onglet dont le compte Vestiaire
n'était pas encore lu (5.296 : « vide = pas su », correct), jamais relue depuis (lectures partielles). Sa VENTE
(`vc_ventes`, même identifiant d'article, annulée le 18 nov.) porte le compte. L'extension fait juste (le compte de
l'onglet, sinon rien) : **rien n'y est touché**. Corrigé dans l'app : `compteVcAnnonce` (src/articles/sources.js) — le
compte de la vente du même article, jamais un autre indice ; deux comptes ⇒ aucun. Garde : le groupe « Sans compte »
d'Annonces porte une phrase (« Compte pas lu : ouvre le site sur ce compte. ») — plus jamais muet. L'état de cette
annonce était déjà « à confirmer » (vue il y a plus de 24 h, `etatAnnonceVcBrut`).

## 3. « Litige » sur une vente payée

Mesuré : une vente dont la liste (lue le 23 nov.) dit « Retour initié », un e-mail « Action requise : problème » du
18 nov. relié par sa conversation, et l'e-mail « Transaction finalisée » du 26 nov. (même n° de transaction : l'argent
est versé). `commandeClose` ne lisait que la liste ⇒ litige à vie. Corrigé (src/litiges.js `<litige-clos-regle>`, la
seule règle, aucune copie serveur ni extension) : close aussi si le détail de transaction dit 450, ou si l'argent est
VERSÉ (`versee(tx)`, la carte `versements` = LA règle `datesDeVersement`). Les achats ne sont pas concernés.

## 4. « Colis à vérifier sur Vinted »

Mesuré : la vente bloquée « à vérifier » est sur un compte dont « Mes ventes » n'est plus relue depuis le 23 nov. (cause
0), sans e-mail de bordereau (donc sans vraie date limite) ; aucune autre donnée ne prouve son départ (étiquette captée
sans n° de suivi, aucun e-mail transporteur). Ma journée dit maintenant EXACTEMENT ce qui manque : « À confirmer · Vinted
pas relu sur {compte} depuis {n} h » (le geste : ouvrir Vinted sur ce compte, la relecture tranche), sinon « date limite
inconnue : aucun e-mail de bordereau ». Plus jamais « à vérifier sur Vinted ».

## 5. Suite à l'audit des données (coordinateur)

**« 88 annonces fermées vendues sans clé dans `vinted_annonce_numeros` »** — re-mesuré par transaction (lecture seule) :
les détails `harvest_*_txn_*` mélangent VENTES et ACHATS (`user_side`). Côté **acheteur** : 46 lignes, jamais
numérotées (normal : ce sont ses achats). Côté **vendeur** (230/440/450) : 522 ; 268 sans fiche d'annonce, mais
121 d'entre elles portent leur N° SUR LA VENTE (`vinted_sale_overrides`, c'est le dessin : `autoShip`, saisie, identité) ;
**147 sans aucun N°, toutes d'avant la remise à zéro du 9 oct. et finalisées (146 × 450, 1 × 440 remboursée)** — parties
depuis longtemps, jamais numérotées, aucun carton à la maison. **Après la coupure : 0 vente vendeur sans N°.** Rien n'est
donc posé seul (un N° neuf sur une paire partie gonflerait le compteur, l'incident de juillet) ; une vente À ENVOYER
sans N° dit « N° en attente » sur tous les sites (§1).

**« 9 détails figés à 440 (Retour initié) »** — mesuré : 9 ventes, 440 lu entre août et le 15 oct. ; la liste, plus
récente, les dit toutes finalisées ou remboursées (donc déjà exclues des litiges par `commandeClose`). Mais la liste
n'est plus relue depuis le 23 nov. : un 440 seul n'était pas protégé. Corrigé (`<litige-etat-perime>`, src/litiges.js) :
quand SEUL le détail de transaction dit le retour / la suspension et qu'il a été lu il y a plus de 7 j (ou à une date
inconnue), la ligne est « À confirmer · lu il y a N j » (`aConfirmer`, `ageEtatJ`, `data-litige-a-confirmer`), jamais
« Litige » ; la frise d'une vente ne bifurque plus sur ce 440 (`bifurcationVente`). Un e-mail de litige relié reste
une preuve. Audit : 3 contrôles de plus, mutation `etat-perime-sur`.

## Ce que Julien verra

- Une vente payée ne reste plus dans « Litiges » ; un vieux « Retour initié » jamais relu dit « À confirmer · lu il y a N j ».
- Une vente Leboncoin reliée montre son N° dans Colis ; une vente de n'importe quel site sans N° dit « N° en attente ».
- L'annonce Vestiaire rejoint son compte ; s'il en reste une sans compte, une phrase dit quoi faire.
- Ma journée dit ce qui manque au lieu de « à vérifier sur Vinted ».
