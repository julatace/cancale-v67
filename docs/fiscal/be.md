# Belgique — fiche fiscale du revendeur d'occasion (achat pour revendre)

Recherche du **22 décembre 2026**. ⚠️ Méthode : les sites officiels belges (fin.belgium.be,
finances.belgium.be, fisconet) **ne s'ouvrent pas depuis cette session** (réseau fermé) ; les
contenus ci-dessous viennent des **extraits de ces pages officielles rendus par le moteur de
recherche** le 22/12/2026. Chaque ligne cite la page. À relire sur la page elle-même avant de coder
une règle qui engage de l'argent. Ce qui n'a pas été trouvé est écrit **NON VÉRIFIÉ**.

---

## 1. Vente occasionnelle contre activité

| situation | traitement | source |
|---|---|---|
| Vente d'objets **qu'on possédait déjà** (vider son armoire) | rien à déclarer | fin.belgium.be/fr/particuliers/declaration-impot/revenus/vente (« Faut-il déclarer les revenus de vente d'objets ? ») |
| **Achat pour revendre**, occasionnel, **sans « organisation »** | **revenus divers** : partie 2, **cadre XV, code 1200/2200** (« bénéfices ou profits de prestations, opérations, spéculations ou services fortuits ou occasionnels ») ; imposés au **taux progressif**, après déduction des frais | même page |
| Achat pour revendre **organisé / habituel** | revenus professionnels (bénéfices d'indépendant) ; la page renvoie à l'activité professionnelle | même page ; critères précis de « l'organisation » : **NON VÉRIFIÉ** (aucun seuil chiffré officiel) |
| TVA | « Dans tous les cas, vérifiez si vos opérations entraînent une obligation TVA » | même page |

- Taux : la page « vente » dit **taux progressif** pour les revenus divers de revente. Le **33 %
  distinct** circulant dans la presse vaut sur fin.belgium.be pour d'autres revenus divers
  (influenceurs, services liés à la location), **pas** pour la revente d'objets selon la page
  officielle. Ne pas coder 33 % pour la revente.
- Il n'existe **aucun seuil officiel en euros** qui sépare « occasionnel » et « professionnel » :
  c'est une appréciation de fait (fréquence, organisation, moyens). VRM ne doit **jamais trancher**
  à la place du vendeur.

## 2. Statut d'indépendant à titre complémentaire (sécurité sociale)

Source : inasti.be/fr/independant-titre-complementaire (extrait du 22/12/2026, chiffres annoncés
« 2026 ») :

| revenu net imposable annuel (complémentaire) | cotisations |
|---|---|
| < **1 922,16 €** | pas de cotisations sociales |
| 1 922,16 € à < **17 374,08 €** | cotisation réduite |
| ≥ 17 374,08 € | cotisations comme un indépendant à titre principal |

- ⚠️ Ces montants sont indexés chaque année ; l'année exacte de validité de 1 922,16 € n'a pas pu
  être confirmée sur la page ouverte : **à revérifier** (inasti.be/fr/chiffres-montants-et-limites).
- Inscription BCE / guichet d'entreprises, affiliation à une caisse d'assurances sociales :
  **NON VÉRIFIÉ** dans cette session (procédure non lue).

## 3. TVA — régime de la franchise pour petites entreprises

Source : finances.belgium.be/fr/entreprises/tva/assujettissement-tva/regime-franchise-taxe
(extrait du 22/12/2026).

- **Seuil : 25 000 € de chiffre d'affaires annuel hors TVA jusqu'à 2026 inclus.**
- Hausse programmée de 1 000 €/an : **26 000 € (2027)**, 27 000 € (2028), 28 000 € (2029),
  29 000 € (2030), **30 000 € (2031 et après)**. Tolérance de transition (ex. 2027 accessible si CA
  2026 ≤ 26 000 € et CA 2027 estimé ≤ 26 000 €).
- Début d'activité en cours d'année : seuil **au prorata** (source secondaire ; règle légale :
  **NON VÉRIFIÉ** sur la page).
- **Dépassement** : jusqu'à +10 % dans l'année ⇒ perte de la franchise l'année suivante ;
  au-delà de +10 % ⇒ fin **dès l'opération** qui fait dépasser.
- Conséquences : aucune TVA facturée, **aucune déduction** ; **liste annuelle des clients
  assujettis** à déposer ; communication annuelle du CA réalisé en Belgique **au plus tard le
  31 mars** (page FR actuelle ; la page EN, plus ancienne, dit 30 avril — prendre la FR).
- **Mention sur la facture** : « **Régime particulier de la franchise de taxe** » (AR n° 1, art. 5 ;
  renvoi aux articles **56bis à 56undecies** du Code TVA depuis la loi du 23/11/2023) — source :
  ejustice.just.fgov.be (Moniteur belge 09/04/2024, numac 2024002757). Texte exact consolidé :
  **à relire sur Justel**.
- Régime SME européen (franchise dans un autre État membre) : CA dans l'UE ≤ 100 000 € —
  finances.belgium.be/fr/entreprises/tva/international/regime-sme.

## 4. TVA — régime de la marge (biens d'occasion)

Source : finances.belgium.be/fr/entreprises/tva/assujettissement-tva/regime-imposition-marge
(art. 58, § 4 Code TVA ; AR n° 53). Page signalée ancienne (~6 ans) : relire.

- Pour un **assujetti-revendeur** qui revend des **biens d'occasion** achetés sans TVA déductible
  (typiquement à des particuliers).
- **Base = marge** : prix de vente − prix d'achat, diminuée de la TVA comprise dans la marge
  (TVA = marge × 21/121 au taux normal).
- **Facultatif** opération par opération.
- TVA d'achat **non déductible** ; l'acheteur assujetti ne déduit pas non plus.
- **Mention facture** : « Livraison soumise au régime particulier d'imposition de la marge
  bénéficiaire, TVA non déductible ».
- Exclus : biens neufs, métaux/pierres précieux, biens rénovés, biens transformés au point de ne
  plus être identifiables.
- Obligations : **registre des achats**, **registre de comparaison**, comptabilité séparée (ou
  colonnes distinctes) ; prouver que le fournisseur n'a pas pu facturer de TVA.
- Exclu du guichet OSS pour la vente à distance intra-UE.
- Marges négatives / méthode globale : **NON VÉRIFIÉ** pour la Belgique.

## 5. DAC7

Sources : fin.belgium.be/fr/particuliers/declaration-impot/revenus/dac7 ;
finances.belgium.be/fr/E-services/dac7 ; loi du 21/12/2022 (MB 30/12/2022) ; directive 2021/514/UE.

- Les plateformes transmettent au SPF Finances les données d'un vendeur d'objets **seulement si**,
  par an et **par plateforme** : **plus de 2 000 €** de ventes **et/ou 30 ventes ou plus**.
- Données : identité (dont **numéro national**), compte bancaire, nombre de transactions, montants,
  frais et commissions.
- Le vendeur les voit dans **MyMinfin > Mes documents**.
- Un vendeur qui ne répond pas à la plateforme peut voir son **compte et son solde bloqués**.
- DAC7 **ne crée pas d'impôt** : la déclaration reste régie par §1.
- Date de transmission par la plateforme : **31 janvier** de l'année suivante (directive 2021/514,
  art. 8 bis quater ; non relu sur la page belge : date belge **NON VÉRIFIÉ** au mot près).

## 6. Calendrier (exercice d'imposition 2026 = revenus 2025)

Source : fin.belgium.be/en/private-individuals/tax-return/tax-submission/tax-return et
finances.belgium.be (délais de rentrée), extraits du 22/12/2026.

| quoi | date |
|---|---|
| Déclaration IPP papier | 30 juin 2026 |
| Tax-on-web (cas général) | 19 juillet 2026 |
| Tax-on-web avec revenus d'indépendant / revenus spécifiques | 16 novembre 2026 |
| Mandataires (forfaitaires) | 15 janvier 2027 |
| Plateformes ⇒ SPF (DAC7, données 2026) | 31 janvier 2027 (cf. §5) |
| Franchise TVA : communication du CA de l'année précédente | 31 mars |
| Liste annuelle des clients assujettis | **NON VÉRIFIÉ** (31 mars selon la page FR) |

Les dates 2027 (revenus 2026) **ne sont pas encore publiées** au 22/12/2026 : **NON VÉRIFIÉ**.

---

## Règles à coder

1. **Pays = Belgique** ⇒ trois profils exclusifs, **choisis par le vendeur, jamais devinés** :
   `particulier_occasionnel` · `independant_complementaire` · `independant_principal` (`null` = pas choisi ⇒ aucun calcul d'impôt, « — »).
2. Vente d'un objet **sans prix d'achat** (déjà possédé) ⇒ hors revenus divers ; ne compter dans
   les « revenus divers » que les articles **avec un achat relié** (identité, jamais ressemblance).
3. `particulier_occasionnel` : montant à porter = **Σ(prix de vente reçu − prix d'achat − frais
   prouvés)** sur l'année civile, libellé « cadre XV, code 1200/2200 » ; **aucun taux appliqué**
   (taux progressif = dépend de tout son revenu) ; ne jamais afficher 33 %.
4. Afficher la **couverture** (« au moins », « N articles sans prix d'achat ») selon la loi des
   chiffres de VRM ; un total partiel n'est jamais présenté comme complet.
5. Compteur **DAC7 par plateforme et par année civile** : nombre de ventes et montant brut ;
   signal neutre à ≥ 30 ventes **ou** > 2 000 € (« la plateforme transmettra tes données au SPF
   Finances ») — information, pas alerte, pas impôt.
6. **Franchise TVA** : CA annuel HT, seuil par année = `{2026: 25000, 2027: 26000, 2028: 27000,
   2029: 28000, 2030: 29000, 2031+: 30000}` ; états : sous le seuil · dépassement ≤ 10 % (« perte
   l'an prochain ») · dépassement > 10 % (« TVA due depuis la vente du JJ/MM ») avec la vente qui
   fait basculer ; seuil au prorata l'année du début (date de début saisie par lui).
7. Régime TVA choisi par le vendeur : `franchise` · `marge` · `normal` · `null`. En `marge` :
   TVA par article = max(0, vente − achat) × 21/121 ; article sans achat relié ⇒ « — » (jamais
   de marge = prix de vente) ; exclure « neuf » ; registre des achats exportable.
8. Mentions de facture (si VRM produit une facture belge pour lui) : franchise ⇒ « Régime
   particulier de la franchise de taxe » ; marge ⇒ « Livraison soumise au régime particulier
   d'imposition de la marge bénéficiaire, TVA non déductible ».
9. Repères sécurité sociale (complémentaire) affichés **avec l'année** et sans calcul de
   cotisation : < 1 922,16 € · jusqu'à 17 374,08 € · au-delà (valeurs à revérifier chaque année,
   constantes datées dans le code).
10. Calendrier affiché en **dates datées par exercice**, jamais recalculées ; une année non
    publiée s'écrit « date pas encore publiée ».
11. L'argent reste en euros (règle VRM) ; aucune conversion.
