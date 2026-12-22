# Fiche fiscale — ESPAGNE (revendeur particulier ou petit pro, achat pour revente)

Vérifié le **22 décembre 2026**.
⚠️ **Méthode** : les points marqués **« LU le 22/12/2026 »** ont été relus sur la page officielle
elle-même (sede.agenciatributaria.gob.es et boe.es ouverts le 22/12 au soir). Les autres viennent des
**extraits de recherche** de la page citée (seg-social.es reste fermé) : à rouvrir avant de coder.
Ce qui n'a pas été trouvé sur une source officielle est écrit **NON VÉRIFIÉ**.
⚠️ **RDL 43/2026 du 24/11/2026 (BOE n° 293, 25/11/2026) — LU le 22/12/2026** : art. 2.Dos (effet
01/01/2026) : +5 points aux « frais difficiles à justifier » pour **2026 seulement**, plafond **3 000 €** ;
art. 2.Uno (effet **01/01/2027**) : acompte 130 à **19 %** si CA < 250 000 € ; dispense de 130 en 2027
si CA < 85 000 € et tous les acomptes de l'année déclarée remboursés.

---

## 1. Vente occasionnelle contre activité économique

| point | règle | source |
|---|---|---|
| Particulier qui revend SES biens usés | vente au-dessus du prix d'achat ⇒ **gain patrimonial** (*ganancia patrimonial*, base de l'épargne) ; valeurs d'achat/vente selon art. 35 s. LIRPF — **LU le 22/12/2026** (« Caso particular : venta de bienes de segunda mano en plataformas digitales ») | Manual IRPF 2025, cap. 11 — https://sede.agenciatributaria.gob.es/Sede/ayuda/manuales-videos-folletos/manuales-practicos/irpf-2025/c11-ganancias-perdidas-patrimoniales/declaracion-tributacion-ganancias-perdidas-patrimoniales/ganancias-perdidas-patrimoniales-que-integran-imponible.html |
| Vente à perte de biens personnels | perte **non déductible** (« dérivée de la consommation », art. 33.5 LIRPF) — **LU le 22/12/2026** | même page |
| Vendeur « professionnel » | activité économique : facture avec IVA pour chaque article, rendement net à déclarer | même page |
| Définition d'activité économique (art. 27 LIRPF : organisation pour son compte de moyens de production et/ou humains) | texte de l'art. 27 NON VÉRIFIÉ (non relu) | — |
| **Seuil chiffré** particulier / activité | **AUCUN seuil officiel trouvé**. Le 30 ventes / 2 000 € est le seuil DAC7 de la plateforme | Manual IRPF 2025 (ci-dessus) |
| Inscription (*alta en Hacienda*, modèle 036/037) et à la Sécurité sociale (*RETA, autónomo*) | obligation et seuil (dont la question « habitualité » et SMI) NON VÉRIFIÉS | — |

**Conséquence pour VRM** : acheter pour revendre de façon répétée relève de l'activité économique ;
VRM montre les faits et renvoie au *gestor*, il ne tranche pas.

## 2. Régime simplifié : IRPF en estimación directa simplificada + cotisations d'autónomo

| point | valeur | source |
|---|---|---|
| Accès | chiffre d'affaires net de l'ensemble des activités de l'année précédente ≤ **600 000 €** (ramené à l'année l'année du début) — **LU le 22/12/2026** | AEAT, estimación directa simplificada — https://sede.agenciatributaria.gob.es/Sede/irpf/empresarios-individuales-profesionales/regimenes-determinar-rendimiento-actividad/estimacion-directa-simplificada.html |
| Rendement net | recettes − charges déductibles réelles (dont **achats de marchandises**) − provision forfaitaire « frais difficiles à justifier » (*gastos de difícil justificación*) | même page |
| Taux de ces frais | **5 %** du rendement net positif (avant ces frais), plafond **2 000 €** ; **2023 : 7 %** ; **2026 : 10 %** (15 % Ceuta), plafond **3 000 €** (RDL 43/2026, nouvelle DA 67ª LIRPF, +5 points, 2026 seulement, pris en compte dès l'acompte du T4 2026) ; incompatible avec la réduction des autónomos dépendants — **LU le 22/12/2026** (page AEAT et BOE) | même page ; AEAT, mesures du RDL 43/2026 — https://sede.agenciatributaria.gob.es/Sede/todas-noticias/2026/noviembre/25/medidas-tributarias-introducidas-real-decreto-432026.html ; BOE-A-2026-24701 — https://www.boe.es/boe/dias/2026/11/25/pdfs/BOE-A-2026-24701.pdf |
| Barème IRPF (taux progressifs, part État + région) | NON VÉRIFIÉ — dépend de la communauté autonome | — |
| Acompte trimestriel (*pago fraccionado*, modèle 130) | **20 %** du rendement net cumulé ; ⚠️ **CORRIGÉ** : le **19 %** (si CA de la dernière année déclarée < 250 000 €, ou aucune activité cette année-là) s'applique **à partir du 01/01/2027**, pas en 2026 ; option 2027 : acompte = taux moyen État + région de la dernière déclaration ; dispense 2027 si CA < 85 000 € et tous les acomptes remboursés — **LU le 22/12/2026** (RDL 43/2026 art. 2.Uno, 2.Cuatro) | AEAT RDL 43/2026 (ci-dessus) ; instructions modèle 130 — https://sede.agenciatributaria.gob.es/Sede/impuestos-tasas/impuesto-sobre-renta-personas-fisicas/modelo-130-irpf______esionales-estimacion-directa-fraccionado_/instrucciones.html |
| 2027 : modèle 130 non déposé si l'on choisit le calcul de l'AEAT | **LU le 22/12/2026** (page « plazos » des pagos fraccionados, mise à jour 04/12/2026) ; modalités détaillées NON VÉRIFIÉES | Calendrier 2027, nouveautés — https://sede.agenciatributaria.gob.es/Sede/ayuda/calendario-contribuyente/calendario-contribuyente-2027/novedades-ano.html |
| Tarif réduit de début (*tarifa plana*) | **80 €/mois**, 12 mois, prolongeable 12 mois si rendement net prévu < SMI ; fixé par loi de finances depuis 2026, redit à 80 € par le BOE du 16/12/2026 | RDL 13/2022 — https://www.boe.es/buscar/act.php?id=BOE-A-2022-12482 ; BOE-A-2026-26373 — https://www.boe.es/boe/dias/2026/12/16/pdfs/BOE-A-2026-26373.pdf |
| Cotisation selon rendements nets réels (tranches) 2026 | tableau réduit (3 tranches, bases 653,59 € à 1 166,70 €) et général (12 tranches, base mini de la tranche 1 : 950,98 € ; tranche > 6 000 € : 1 928,10 €) ; base max 5 101,20 €/mois | Orden PJC/297/2026 — https://www.boe.es/buscar/act.php?id=BOE-A-2026-7296 |
| Taux de cotisation appliqué à la base, et calendrier de la réforme (6 ou 9 ans, 15 tranches) | NON VÉRIFIÉ (versions divergentes) | — |

## 3. TVA (IVA)

| point | règle | source |
|---|---|---|
| Franchise générale de TVA pour petits vendeurs | **aucune trouvée** dans les sources officielles consultées ; régime de franchise UE pour PME (dir. 2020/285) : application en Espagne NON VÉRIFIÉE | — |
| Taux | NON VÉRIFIÉ dans cette recherche (21 % général d'après le barème du RE ci-dessous) | — |
| **REBU** (*régimen especial de bienes usados*, art. 135-139 LIVA) | **volontaire**, revendeur agissant en son nom ; biens meubles utilisés par un tiers, réutilisables, achetés pour revente (exclus : biens utilisés/transformés par le revendeur, or, platine, pierres) | AEAT REBU — https://sede.agenciatributaria.gob.es/Sede/iva/regimenes-tributacion-iva/regimen-especial-bienes-usados.html ; Ley 37/1992 — https://www.boe.es/buscar/act.php?id=BOE-A-1992-28740 |
| Base REBU (marge par opération) | **LU le 22/12/2026** : marge = prix de vente TTC − prix d'achat TTC ; **base = marge × 100 ÷ (100 + taux)** ; marge négative ⇒ base 0 et la perte s'ajoute aux achats de la période suivante | AEAT fonctionnement REBU — https://sede.agenciatributaria.gob.es/Sede/iva/regimenes-tributacion-iva/regimen-especial-bienes-usados/funcionamiento-rebu.html |
| Marge globale (option) | par période de liquidation, option à l'alta ou en décembre précédent, régularisation annuelle des stocks | même page |
| TVA d'achat des biens revendus | **non déductible** ; les autres TVA (loyer, téléphone…) oui — **LU le 22/12/2026** | même page |
| Renonciation par opération | possible sans formalité ⇒ TVA sur tout le prix | même page |
| Registres REBU | livre spécifique (marge par opération ; un second pour marge globale) | AEAT obligations registrales — https://sede.agenciatributaria.gob.es/Sede/iva/regimenes-tributacion-iva/regimen-especial-bienes-usados/obligaciones-registrales.html |
| **Recargo de equivalencia** (RE) | **LU le 22/12/2026** : commerçant de détail personne physique (vend habituellement sans transformer) ; > 80 % des ventes de l'année précédente à des consommateurs (pas exigé l'année du début) ; supplément : **5,2 %** (sur 21 %), 1,4 % (10 %), 0,5 % (4 %), tabac 1,75 % (manuel IVA 2026) ; pas de 303 pour cette activité (NON VÉRIFIÉ mot pour mot) | AEAT RE — https://sede.agenciatributaria.gob.es/Sede/iva/regimenes-tributacion-iva/regimen-especial-recargo-equivalencia.html ; types — https://sede.agenciatributaria.gob.es/Sede/ayuda/manuales-videos-folletos/manuales-practicos/manual-iva-2026/capitulo-06-regimenes-especiales-iva/regimen-especial-recargo-equivalencia/tipos-recargo-equivalencia.html |
| RE et biens **usagés** | (extrait seulement, page non relue) les biens utilisés auparavant par le vendeur ou par des tiers sont **exclus** du RE ⇒ le RE ne s'applique pas aux articles d'occasion ; l'articulation RE / REBU pour un même vendeur NON VÉRIFIÉE | AEAT RE (ci-dessus) |

## 4. DAC7

| point | règle | source |
|---|---|---|
| Transposition | **Ley 13/2023 du 24 mai** (nouvelle disposition additionnelle 25e de la LGT), règlement RD 1065/2007 art. 54 ter ; **modèle 238** et modèle 040 (Orden HAC/72/2024) ; applicable depuis le 01/01/2024 | Ley 13/2023 — https://www.boe.es/eli/es/l/2023/05/24/13/dof/spa/pdf ; Orden HAC/72/2024 — https://www.boe.es/eli/es/o/2024/02/01/hac72 ; AEAT nouveautés — https://sede.agenciatributaria.gob.es/Sede/principales-novedades-tributarias-introducidas-ley-2023.html |
| Vendeur exclu (biens) | **moins de trente** ventes facilitées **et** total payé ou crédité ≤ **2 000 €** dans la période ⇒ 30 ou plus, ou > 2 000 €, ⇒ déclaré — **LU le 22/12/2026** (FAQ modèle 238) | FAQ AEAT vendeurs — https://sede.agenciatributaria.gob.es/Sede/todas-gestiones/impuestos-tasas/declaraciones-informativas/modelo-238-decl_____informacion-parte-operadores-plataformas/preguntas-frecuentes/dac-7-informacion-vendedores.html ; Vinted — https://www.vinted.es/dac7 |
| ⚠️ Formulation divergente — **LU le 22/12/2026** | le Manual IRPF 2025 dit bien « plus de 30 ventes **et** plus de 2 000 € » ; la FAQ modèle 238 (qui recopie la règle d'exclusion) est retenue ci-dessus | Manual IRPF 2025 (§1) |
| Données transmises | identification fiscale et nom du vendeur ; **par trimestre** : nombre d'activités, contreparties payées, commissions/frais retenus ; une ligne par type d'activité (vente de biens…) | AEAT, aide technique modèle 238 — https://sede.agenciatributaria.gob.es/Sede/ayuda/consultas-informaticas/declaraciones-informativas-ayuda-tecnica/modelos-199-289/modelo-238.html ; Orden HAC/72/2024 annexe II |
| Échéance plateforme | **mois de janvier** de l'année suivante ; pour 2026 : **du 1er janvier au 1er février 2027** — **LU le 22/12/2026** | AEAT plazos — https://sede.agenciatributaria.gob.es/Sede/todas-gestiones/impuestos-tasas/declaraciones-informativas/modelo-238-decl_____informacion-parte-operadores-plataformas/plazos-presentacion.html |
| Wallapop : page officielle DAC7 | NON VÉRIFIÉ (non trouvée) | — |

## 5. Calendrier (autónomo en estimación directa simplificada)

| quoi | quand | source |
|---|---|---|
| Modèle 130 (acompte IRPF) et 303 (TVA trimestrielle) | **LU le 22/12/2026** (130) : T1 : 1-20 avril · T2 : 1-20 juillet · T3 : 1-20 octobre · T4 : 1-30 janvier N+1 ; trimestre sans montant ⇒ déclaration négative (en 2027 : jusqu'au **1er février** car le 30 est un samedi) | Calendrier 2027 — https://sede.agenciatributaria.gob.es/Sede/ayuda/calendario-contribuyente/calendario-contribuyente-2027.html ; pagos fraccionados — https://sede.agenciatributaria.gob.es/Sede/irpf/retenciones-ingresos-cuenta-pagos-fraccionados/pagos-fraccionados/plazos-declaracion-ingreso.html ; 303 — https://sede.agenciatributaria.gob.es/Sede/iva/presentar-declaracion-iva-modelo-303/plazo-presentacion-modelo-303.html |
| Avec prélèvement bancaire | jusqu'au 15 avril / 15 juillet / 15 octobre ; T4 : 1-25 janvier | AEAT domiciliación 2027 — https://sede.agenciatributaria.gob.es/Sede/ayuda/calendario-contribuyente/calendario-contribuyente-2027/plazos-presentacion-autoliquidaciones-domiciliacion-bancaria.html |
| Déclaration annuelle IRPF (*Renta*) | dates NON VÉRIFIÉES (non lues pour la campagne 2026) | — |
| Récapitulatif annuel TVA (modèle 390) | NON VÉRIFIÉ | — |
| Cotisation autónomo | mensuelle ; jour de prélèvement NON VÉRIFIÉ | — |
| Jour férié ⇒ premier jour ouvré suivant | oui | Calendrier 2027 |

## 6. Ce qu'un logiciel peut calculer sûrement / ce qui reste au gestor

| sûr (règle fermée, données lues) | à vérifier avec ton gestor |
|---|---|
| CA par trimestre et par année (date de vente / versement) | particulier ou activité économique ; obligation d'alta |
| Compteur DAC7 par plateforme et alerte « 30 ventes ou > 2 000 € » | REBU ou régime général, marge par opération ou globale |
| Marge REBU par article = vente − achat (affichée « base hors TVA à calculer »), report des marges négatives | taux de TVA et montant à reverser (dépend du régime choisi) |
| Rendement net simplifié = recettes − achats − charges saisies − provision (5 %/2 000 € ≤ 2025 ; 10 %/3 000 € en 2026) | barème IRPF régional, impôt final |
| Acompte 130 estimé = 20 % (19 % à partir de 2027 si CA < 250 000 €) du rendement cumulé − acomptes déjà payés | tranches de cotisation d'autónomo, droit à la tarifa plana |
| Échéances 20 avril / 20 juillet / 20 octobre / 30 janvier | gain patrimonial d'un particulier (barème de l'épargne) |
| Perte sur bien personnel = 0 déductible | RE / REBU pour un même vendeur |

---

## Règles à coder

1. **seuil_dac7_es** — entrée : ventes d'une plateforme sur l'année civile (n, total payé t en €) · sortie : `declare = n >= 30 || t > 2000` · source : FAQ AEAT DAC7 vendeurs (https://sede.agenciatributaria.gob.es/Sede/todas-gestiones/impuestos-tasas/declaraciones-informativas/modelo-238-decl_____informacion-parte-operadores-plataformas/preguntas-frecuentes/dac-7-informacion-vendedores.html).
2. **trimestre_fiscal_es** — entrée : date d'une vente · sortie : T1-T4 et date limite du 130/303 (20/04, 20/07, 20/10, 30/01 N+1, décalée au jour ouvré suivant) · source : calendrier du contribuable 2027.
3. **provision_dificil_justificacion** — entrée : rendement net avant provision r, année N · sortie : `N <= 2025 ? min(0.05*r, 2000) : N == 2026 ? min(0.10*r, 3000) : null` (2027+ : « — » jusqu'à vérification) ; r ≤ 0 ⇒ 0 · source : AEAT EDS ; RDL 43/2026.
4. **rendement_net_eds** — entrée : recettes, achats de marchandises, autres charges saisies, provision (règle 3) · sortie : rendement net ; charge manquante ⇒ total « au moins », manque nommé · source : AEAT estimación directa simplificada.
5. **acompte_130** — entrée : rendement net cumulé depuis le 1er janvier, acomptes déjà payés, CA de la dernière année déclarée, année · sortie : `max(0, taux * cumul − deja_paye)` avec taux 0,20 ; **0,19 à partir de 2027** si ce CA < 250 000 (ou aucune activité cette année-là) ; l'option « taux moyen » n'est jamais posée seule · source : RDL 43/2026 art. 2.Uno (LU le 22/12/2026).
5 bis. **dispense_130_2027** — entrée : année ≥ 2027, CA de la dernière année déclarée, acomptes de cette année entièrement remboursés (oui/non/pas su) · sortie : `dispense = CA < 85000 && rembourses === true` ; pas su ⇒ « — » · source : RDL 43/2026 art. 2.Cuatro (LU le 22/12/2026).
6. **marge_rebu** — entrée : prix de vente TTC, prix d'achat TTC, taux de TVA choisi, marge négative reportée · sortie : marge = vente − achat ; base = marge × 100 ÷ (100 + taux) ; TVA = marge − base ; marge < 0 ⇒ base 0 et report sur les achats de la période suivante ; aucun taux choisi ⇒ « — » · source : AEAT fonctionnement REBU ; LIVA art. 135-139.
7. **pas_de_re_sur_occasion** — entrée : article d'occasion · sortie : aucun recargo de equivalencia calculé · source : AEAT recargo de equivalencia (exclusion des biens utilisés).
8. **perte_bien_personnel** — entrée : vente par un particulier sous le prix d'achat · sortie : perte déductible = 0 · source : Manual IRPF 2025 (art. 33.5 LIRPF).
9. **gain_particulier** — entrée : prix de vente, prix d'achat prouvé (jamais deviné), statut = particulier · sortie : gain patrimonial = max(0, vente − achat) affiché « à déclarer, à vérifier » ; achat inconnu ⇒ « — » · source : Manual IRPF 2025 cap. 11.
10. **tarifa_plana** — entrée : date d'alta, case « tarifa plana » (choix utilisateur) · sortie : 80 €/mois les 12 premiers mois ; mois 13-24 seulement si l'utilisateur coche la prolongation · source : RDL 13/2022 ; BOE-A-2026-26373.
11. **jamais_actividad_auto** — entrée : n'importe quel volume · sortie : VRM n'écrit jamais « tu dois t'inscrire comme autónomo » ni « tu es particulier » ; chiffres + « à vérifier avec ton gestor » · source : absence de seuil officiel (Manual IRPF 2025).
