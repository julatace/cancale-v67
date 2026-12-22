# Fiche pays : ÉTATS-UNIS (USD) — revendeur particulier ou petit pro (achat-revente)

Vérifié le **22 décembre 2026**. Marques :
- **LU le 22/12/2026** : page ou PDF irs.gov téléchargé ce jour et texte relu (instructions 1099-K
  rév. déc. 2026, FAQ 1099-K, Schedule C 2026 et ses instructions, Schedule SE 2026 et ses
  instructions, Topic 554, page « Self-employment tax », Form 1040-ES 2026, Pub 515).
- **extrait** : vu seulement dans l'extrait d'un moteur de recherche (sites des États, plateformes,
  pages irs.gov non relues) — à relire avant de coder.
- **NON VÉRIFIÉ** : aucune source officielle.

---

## 1. Loisir ou activité, objets perso contre achat-revente

| point | règle | source |
|---|---|---|
| Activité (business) contre loisir (hobby) (extrait) | Une activité (business) est exercée pour faire du bénéfice, un loisir pour le plaisir. Le jugement porte sur l'ensemble des faits : tenue « comme une entreprise », temps passé, dépendance au revenu, changement de méthode pour gagner plus… Aucun critère ne suffit seul. | https://www.irs.gov/newsroom/heres-how-to-tell-the-difference-between-a-hobby-and-a-business-for-tax-purposes |
| Présomption de but lucratif (extrait) | Présumée lucrative si bénéfice **3 années sur les 5 dernières** (année en cours comprise). | https://taxmap.irs.gov/taxmap/pubs/p535-004.htm (Pub 535, Not-for-Profit Activities) |
| Conséquence « loisir » (IRC §183) (extrait) | Revenu imposable ; déductions plafonnées aux recettes de l'activité. | idem |
| Objet perso vendu **à perte** | « The loss on the sale of a personal item is not deductible » — **LU le 22/12/2026** (FAQ Q6). Années 2022-2023 : écritures qui s'annulent sur la Schedule 1 (ligne 8z et ligne 24z, « Form 1099-K Personal Item Sold at a Loss ») — **LU le 22/12/2026**. Depuis 2024 : montant dans la case en haut de la Schedule 1, ou Form 8949 / Schedule D — **extrait** (pas dans le texte relu). | https://www.irs.gov/newsroom/form-1099-k-faqs-what-to-do-if-you-receive-a-form-1099-k ; https://www.irs.gov/newsroom/form-1099-k-faqs-common-situations |
| Objet perso vendu **avec gain** | « The gain on the sale of a personal item is taxable », Form 8949 + Schedule D — **LU le 22/12/2026**. Pertes d'autres objets perso qui ne compensent pas : **extrait**. | idem |
| Achat **pour revendre** (sneakers achetées pour revente) | Inventaire (inventory) + coût des marchandises vendues (COGS) → Schedule C. | Pub 535 / Pub 334 (§3) |

➡️ VRM ne doit **jamais** classer seul « loisir » ou « business » : c'est une qualification à
voir avec le CPA. VRM peut en revanche séparer « article acheté pour revente » (achat relié)
de « objet perso » (aucun achat, marqué par le vendeur).

---

## 2. Formulaire 1099-K

### Fédéral

| année | seuil des plateformes et applis de paiement (TPSO) | source |
|---|---|---|
| **2025 et 2026 (texte en vigueur)** | **plus de 20 000 $ ET plus de 200 transactions** sur l'année civile (les deux conditions) — **LU le 22/12/2026** : « The gross amount of total reportable payment transactions exceeds $20,000, and The total number of such transactions exceeds 200. » | https://www.irs.gov/instructions/i1099k (Instructions Form 1099-K, rév. déc. 2026) ; https://www.irs.gov/newsroom/form-1099-k-faqs-general-information |
| Loi qui l'a fixé | **One, Big, Beautiful Bill Act, Public Law 119-21 (4 juillet 2025)**, désormais nommé « Working Families Tax Cuts » par l'IRS. « The One, Big, Beautiful Bill retroactively reinstated the reporting threshold in effect prior to the passage of the American Rescue Plan Act of 2021 » — **LU le 22/12/2026** (FAQ, mise à jour 23 oct. 2025). Étapes intermédiaires (600 $, puis 5 000 $ pour 2024, 2 500 $ pour 2025) : **extrait**. Numéro de section : **NON VÉRIFIÉ** (les instructions citent la section 70201 seulement pour les pourboires, case 1c — ce n'est PAS la section du seuil). | https://www.irs.gov/newsroom/form-1099-k-faqs-general-information ; https://irs.gov/newsroom/the-one-big-beautiful-bill-what-gig-economy-workers-should-know ; « 2 500 $ » cité par GOAT : https://support.goat.com/hc/en-us/articles/4418583060365-Will-I-receive-a-1099-K |
| Paiement par carte (payment card) | **Aucun seuil** (« if you received $0.01… you should receive a Form 1099-K ») — **LU le 22/12/2026**. | https://www.irs.gov/newsroom/form-1099-k-faqs-general-information |
| Retenue de secours (backup withholding, 24 %) | Règlement **proposé** (8 janv. 2026) : pas de retenue par une TPSO sous le même seuil 20 000 $ / 200. Non définitif. (extrait) | https://www.irs.gov/newsroom/treasury-irs-issue-proposed-regulations-reflecting-changes-from-the-one-big-beautiful-bill-to-the-threshold-for-backup-withholding-on-certain-payments-made-through-third-parties |
| Ne pas confondre | Le seuil général des 1099-NEC/MISC passe à **2 000 $** pour les années après 2025 : ce n'est **pas** le 1099-K. (extrait) | https://www.irs.gov/publications/p1099 |
| Imposition | Recevoir ou non un 1099-K ne change rien : tout revenu se déclare — **LU le 22/12/2026**. | https://www.irs.gov/newsroom/form-1099-k-faqs-general-information |
| Montant inscrit | Montant BRUT (gross) payé par les acheteurs, frais, remboursements et annulations compris (Poshmark). Les taxes de vente collectées par eBay ne sont pas sur le 1099-K : **NON VÉRIFIÉ** de source officielle (forums eBay seulement). | https://support.poshmark.com/s/article/How-to-access-1099k?language=en_US |

### États qui diffèrent (à appliquer selon l'adresse du vendeur)

| État | seuil | source officielle | état |
|---|---|---|---|
| Massachusetts | **600 $**, quel que soit le nombre de transactions (extrait) | https://www.mass.gov/info-details/massachusetts-reporting-requirements-for-third-party-settlement-organizations-form-m ; https://www.mass.gov/info-details/differences-between-ma-state-and-federal-tax-law-for-corporate-excise | extrait |
| Illinois | **plus de 1 000 $ ET 4 transactions ou plus** | https://tax.illinois.gov/research/publications/pubs/filing-and-storage-requirements-for-employers-and-payers.html (Pub-110) ; bulletin FY 2026-15 | extrait |
| Virginie | **600 $** (seuils du 1099-MISC), adresse en Virginie | https://www.tax.virginia.gov/laws-rules-decisions/tax-bulletins/20-10 | extrait (bulletin 2020) |
| Vermont | 600 $ (Act 73 de 2017) **ou** 2 000 $ (FAQ récente) : les deux pages du même site se contredisent | https://tax.vermont.gov/news/1099-k-information-reporting ; https://tax.vermont.gov/business-and-corp/withholding-tax/1099-k | **NON VÉRIFIÉ** (contradiction) |
| New Jersey | **1 000 $** (le NJ « n'a pas relevé son seuil ») — page générale 1099, pas propre au 1099-K | https://nj.gov/treasury/taxation/ | extrait, partiel |
| Maryland | lié à l'obligation de déclarer au Maryland (Tax-General §10-825), aucun montant trouvé ; 600 $ selon Poshmark | https://www.marylandtaxes.gov/forms/24-forms/Reporting-1099-Instructions.pdf | montant **NON VÉRIFIÉ** |
| District of Columbia, Mississippi | 600 $ selon Poshmark | https://support.poshmark.com/s/article/How-to-access-1099k?language=en_US | **NON VÉRIFIÉ** (pas de page de l'État) |
| Arkansas | 2 500 $ selon Poshmark et GOAT | idem + GOAT ci-dessus | **NON VÉRIFIÉ** |
| Montana, Rhode Island | listés par eBay parmi les États à seuil propre, montant non donné | https://www.ebay.com/sellercenter/resources/changes-to-ebay-and-your-1099-k | **NON VÉRIFIÉ** |

### Ce que disent les plateformes

| plateforme | ce qu'elle applique | source |
|---|---|---|
| eBay | 20 000 $ / 200 pour 2025 ; liste d'États à seuil plus bas (AR, DC, IL, MD, MA, MT, NJ, RI, VT, VA) | https://www.ebay.com/sellercenter/resources/changes-to-ebay-and-your-1099-k |
| Poshmark | 20 000 $ / 200 pour 2025 ; AR 2 500 $, NJ 1 000 $, DC MA MD MS VA VT 600 $ | https://support.poshmark.com/s/article/How-to-access-1099k?language=en_US |
| Mercari | 20 000 $ / 200 dès l'année 2025 ; W-9 demandé avant le seuil | https://www.mercari.com/us/help_center/article/163/ |
| StockX | 20 000 $ / 200 pour 2025, formulaire au 31 janv. 2026 ; identité fiscale via Hyperwallet | https://stockx.com/help/articles/tax-and-1099-information-for-us-sellers |
| GOAT | 20 000 $ / 200, rétroactif 2025 | https://support.goat.com/hc/en-us/articles/4418583060365-Will-I-receive-a-1099-K |
| Depop | **NON VÉRIFIÉ** | — |

---

## 3. Schedule C, COGS, cotisations sociales, acomptes

| point | règle | source |
|---|---|---|
| Formulaire | Schedule C (Form 1040) 2026, « Profit or Loss From Business (Sole Proprietorship) » — **LU le 22/12/2026**. | https://www.irs.gov/instructions/i1040sc |
| COGS (Partie III, lignes 35 à 42) | ligne 35 stock de début ; 40 = somme des lignes 35 à 39 ; 41 stock de fin ; 42 « Subtract line 41 from line 40. Enter the result here and on line 4 » — **LU le 22/12/2026** (formulaire 2026). Recettes nettes (ligne 3) − COGS (ligne 4) = bénéfice brut (ligne 5) : **extrait**. | https://www.irs.gov/instructions/i1040sc ; https://www.irs.gov/pub/irs-pdf/f1040sc.pdf |
| Inventaire | « you must take inventories into account at the beginning and end of your tax year » — **LU le 22/12/2026** (instructions Schedule C 2026). | Pub 535 / Pub 334 : https://www.irs.gov/publications/p334 |
| Exception petite entreprise | Moyenne des recettes des 3 années précédentes ≤ **32 M$** (2026), hors abri fiscal (tax shelter) : « can choose not to keep an inventory, but you must still use a method of accounting for inventory that clearly reflects income » — **LU le 22/12/2026**. 31 M$ en 2025 : **extrait**. | https://www.irs.gov/instructions/i1040sc (2026) |
| Cotisations (self-employment tax) | Dues dès **400 $** de revenu net d'activité (« net earnings of $400 or more ») ; Schedule SE ligne 4c « If less than $400, stop » — **LU le 22/12/2026**. | https://www.irs.gov/taxtopics/tc554 ; https://www.irs.gov/instructions/i1040sse |
| Taux | **15,3 %** = 12,4 % retraite (social security) + 2,9 % santé (Medicare) — **LU le 22/12/2026** ; base = **92,35 %** du revenu net (Schedule SE 2026, ligne 4a « multiply line 3 by 92.35% (0.9235) ») — **LU le 22/12/2026**. | https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes |
| Plafond social security | **184 500 $** en 2026 — **LU le 22/12/2026** ; 176 100 $ en 2025 : **extrait** ; au-delà, 2,9 % seulement. Medicare additionnel 0,9 % : non traité ici. | https://www.irs.gov/instructions/i1040sse ; https://www.irs.gov/publications/p334 |
| Déduction | « you can deduct one-half of the self-employment tax » (AGI) — **LU le 22/12/2026** (Topic 554). | idem |
| Acomptes trimestriels (estimated tax, Form 1040-ES) | **Corrigé** : dus en général si les DEUX conditions : (1) impôt 2026 attendu ≥ **1 000 $** après retenues et crédits remboursables ; (2) retenues et crédits < le plus petit de **90 %** de l'impôt 2026 ou **100 %** de l'impôt 2025 (« These percentages may be different » pour certains : hauts revenus, agriculteurs — taux exacts NON VÉRIFIÉS). **LU le 22/12/2026** (Form 1040-ES 2026). | https://www.irs.gov/pub/irs-pdf/f1040es.pdf ; https://www.irs.gov/pub/irs-pdf/f1040esn.pdf |
| Dates, année 2026 | **15 avril 2026 · 15 juin 2026 · 15 septembre 2026 · 15 janvier 2027** (pas d'acompte du 15 janvier si déclaration 2026 déposée au 1er février 2027 et tout le solde payé avec). Samedi, dimanche, jour férié ⇒ jour ouvré suivant. **LU le 22/12/2026** (Form 1040-ES 2026). | https://www.irs.gov/pub/irs-pdf/f1040es.pdf ; https://www.irs.gov/publications/p505 |
| Dates, année 2027 | **NON VÉRIFIÉ** (formulaire 2027 pas encore lu). | — |
| Impôt sur le revenu, barème, déduction QBI | hors fiche : dépend du foyer entier ⇒ CPA. | — |

---

## 4. Taxe de vente (sales tax)

| point | règle | source |
|---|---|---|
| Lois « marketplace facilitator » | La plateforme est traitée comme le vendeur pour les ventes qu'elle facilite : elle calcule, collecte et reverse la taxe (exemple officiel : Californie). Chaque État a sa loi (après l'arrêt Wayfair, 2018). | https://cdtfa.ca.gov/industry/MPFAct.htm ; https://cdtfa.ca.gov/lawguides/vol1/sutr/1684-5.html |
| eBay | collecte et reverse dans les juridictions où elle y est obligée (« 46 » sur une page datée), sur l'adresse de livraison de l'acheteur. | https://www.ebay.com/sellercenter/resources/tax-information ; https://www.ebay.com/help/buying/paying-items/paying-tax-ebay-purchases?id=4771 |
| Poshmark, Mercari, StockX, GOAT, Depop | liste exacte des États collectés : **NON VÉRIFIÉ** | — |
| Ce qui reste au vendeur | Ventes **directes** (son site, salons, en main propre, plateforme non enregistrée) : permis de vendeur (seller's permit) et taxe à sa charge dans l'État concerné. Californie : dispense de permis seulement si **toutes** les ventes passent par une plateforme enregistrée ; sinon on ne déclare que les ventes hors plateforme. | https://cdtfa.ca.gov/industry/MPFAct.htm ; https://cdtfa.ca.gov/formspubs/pub584on.pdf |
| Seuil de présence économique (economic nexus) | Californie : **500 000 $**, ventes de plateforme comprises dans le calcul. Autres États : **NON VÉRIFIÉ** (chacun le sien). | https://cdtfa.ca.gov/industry/MPFAct.htm |
| Revente, exonération à l'achat (resale certificate) | **NON VÉRIFIÉ** (dépend de l'État). | — |

➡️ VRM ne calcule **aucune** taxe de vente : il range à part le montant de taxe affiché par la
plateforme (jamais une recette du vendeur) et signale les ventes directes « à voir ».

---

## 5. Ce qu'un logiciel peut calculer, et ce qui reste au CPA

| sûr (calcul sur les données lues) | « à vérifier avec ton CPA » |
|---|---|
| Recettes brutes par plateforme et par année civile (prix + port payé par l'acheteur, hors taxe de vente collectée par la plateforme) | Loisir ou business |
| Frais de plateforme, port payé par le vendeur, remboursements | Méthode d'inventaire (exception petite entreprise, valorisation) |
| COGS **par identité** (prix d'achat de CET article vendu), couverture affichée (« sur N ») | Objets perso : perte non déductible, gain en 8949/Schedule D |
| Stock de fin d'année au coût (articles présents, prix d'achat connu) | Montant des acomptes et pénalité de sous-paiement (dépend du foyer) |
| Bénéfice brut = recettes − COGS ; bénéfice net estimé = bénéfice brut − frais | Impôt sur le revenu, QBI, État de résidence |
| Estimation self-employment tax : 15,3 % × 92,35 % × bénéfice net si ≥ 400 $ (marquée « estimation ») | Taxe de vente sur ventes directes, permis de vendeur |
| Rapprochement 1099-K : brut lu par VRM pour CETTE plateforme et CETTE année contre le montant du formulaire ; écart nommé (remboursements, frais, ventes non lues) | Non-résident : présence en Amérique, convention, déclaration 1040-NR |
| Indicateur « 1099-K probable » : seuil fédéral, ou seuil de l'État vérifié | Seuils d'États non vérifiés (VT, MD, DC, MS, AR, MT, RI) |
| Rappel des dates d'acompte (2026) | Toute année dont le formulaire n'a pas été lu |

---

## 6. Vendeur NON résident (ex. un Français sur eBay.com)

| point | règle | source |
|---|---|---|
| Statut | Non-résident (nonresident alien) = ni citoyen, ni résident (carte verte ou présence substantielle). (extrait) | https://www.irs.gov/instructions/iw8ben |
| W-8BEN | eBay : qui n'est pas une « US person » fournit un W-8BEN (personne) ou W-8BEN-E (société) ; une fois valide, **plus de 1099-K**. Sans W-8 ni numéro fiscal : paiements bloqués, vente restreinte, **retenue de 24 %**. (extrait, page eBay) | https://www.ebay.com/sellercenter/resources/changes-to-ebay-and-your-1099-k ; https://www.ebay.com/help/selling/fees-credits-invoices/ebay-form-1099k?id=4794 |
| Ce que prouve le W-8BEN | « Form W-8BEN may also be used to claim that the foreign individual is exempt from Form 1099 reporting and backup withholding for income that is not subject to chapter 3 withholding and is not a withholdable payment » — **LU le 22/12/2026** (Pub 515 2026 ; l'exemple donné est un courtier, pas une plateforme). Taux de retenue de secours **24 %** — **LU le 22/12/2026** (Pub 515). | https://www.irs.gov/publications/p515 ; https://www.irs.gov/pub/irs-pdf/p1281.pdf |
| GOAT | 1099-K ne devrait pas s'appliquer à un non-Américain, mais un compte avec adresse US ou versement en USD peut en recevoir un ; W-8 demandé. | https://support.goat.com/hc/en-us/articles/16340783991949-I-am-not-a-U-S-person-Do-1099-K-requirements-apply-to-me |
| Imposition américaine | Imposable en Amérique seulement pour un revenu lié à une activité exercée aux États-Unis (effectively connected income) ; vente de stock acheté : source = lieu du transfert de propriété (title passes). (extrait) | https://www.irs.gov/publications/p519 ; https://www.irs.gov/individuals/international-taxpayers/effectively-connected-income-eci |
| Convention France–États-Unis, art. 7 | Bénéfices d'une entreprise française imposables **seulement en France**, sauf établissement stable (permanent establishment) aux États-Unis (extrait). Entrepôt, prestataire d'expédition, agent aux États-Unis : qualification **NON VÉRIFIÉE** ⇒ CPA. | https://www.irs.gov/pub/irs-trty/france.pdf ; https://www.irs.gov/pub/irs-trty/francetech.pdf |
| Taxe de vente | collectée par la plateforme comme pour un vendeur américain (lois des États) ; obligation propre d'un étranger sur ventes directes : **NON VÉRIFIÉ**. | — |
| Compta | Pour un résident français, la compta VRM reste celle de la France ; l'argent en USD est à convertir selon les règles françaises (hors fiche). | — |

---

## Règles à coder

| # | règle | entrée | sortie | source |
|---|---|---|---|---|
| US-1 | Seuil 1099-K fédéral (LU) | plateforme, année civile, total brut des paiements de biens, nb de transactions | `probable` si brut > 20 000 et nb > 200 (années 2025+), sinon `non` ; année < 2025 ⇒ `null` (« pas su ») | i1099k (déc. 2026) ; P.L. 119-21 |
| US-2 | Paiement par carte | moyen de paiement = carte | « 1099-K possible quel que soit le montant » | 1099-K FAQs general |
| US-3 | Seuil d'État | État de l'adresse du vendeur, brut, nb | MA ≥ 600 ; IL > 1 000 et ≥ 4 ; VA ≥ 600 ; NJ ≥ 1 000 ; tout autre État listé ⇒ `null` + « seuil non vérifié » | mass.gov, tax.illinois.gov, tax.virginia.gov, nj.gov |
| US-4 | Brut 1099-K | ventes de l'année (prix, port payé par l'acheteur, remboursements) | brut au sens plateforme (frais et remboursements NON retirés) ; taxe de vente collectée exclue | Poshmark 1099-K ; eBay tax information |
| US-5 | Rapprochement | brut VRM, montant du 1099-K saisi par le vendeur | écart en $, causes listées (remboursements, ventes non lues) ; jamais « conforme » si des ventes manquent | — (règle VRM, §5) |
| US-6 | COGS par identité | ventes de l'année, prix d'achat relié à CET article | COGS = somme des prix connus + couverture « sur N » ; prix inconnu ⇒ manque nommé, jamais deviné | Schedule C Partie III ; règle VRM §2.5 |
| US-7 | Stock de fin | articles présents au 31 déc., prix d'achat | valeur au coût + couverture ; ligne 41 « estimation » | Schedule C l. 35-42 |
| US-8 | Bénéfice | recettes nettes, COGS, frais | brut = recettes − COGS ; net estimé = brut − frais ; COGS partiel ⇒ « au plus » | Schedule C l. 3-5 |
| US-9 | Self-employment tax (LU, sauf plafond 2025 : extrait) | bénéfice net estimé (année ≥ 2025) | < 400 ⇒ 0 ; sinon 0,9235 × net × 15,3 % (part 12,4 % plafonnée à 176 100 en 2025, 184 500 en 2026 ; autre année ⇒ `null`), marquée « estimation, CPA » | Topic 554 ; i1040sse |
| US-10 | Dates d'acompte (LU) | année | 2026 : 2026-04-15, 2026-06-15, 2026-09-15, 2027-01-15 (report au jour ouvré) ; autre année ⇒ `null` | Form 1040-ES 2026 |
| US-11 | Taxe de vente | taxe affichée par la plateforme sur la commande | rangée à part, jamais une recette ; vente directe ⇒ drapeau « taxe de vente à voir » | cdtfa MPFAct ; eBay tax information |
| US-12 | Objet perso | article sans achat, marqué « perso » par le vendeur | sorti du COGS et de la marge ; « perte non déductible / gain imposable, voir CPA » | 1099-K FAQs what to do |
| US-13 | Non-résident | pays de résidence ≠ US, W-8BEN déclaré par le vendeur | pas d'indicateur 1099-K ; rappel « sans W-8, retenue de 24 % » ; aucun impôt US calculé | eBay 1099-K FAQs ; Pub 515 ; traité France art. 7 |
| US-14 | Devise | montant ≠ USD dans une fiche US | écarté et dit, jamais converti | règle VRM (§3 International) |
| US-15 | Qualification | — | jamais « loisir » ni « business » calculé ; toujours « à voir avec ton CPA » | IRS hobby vs business |
