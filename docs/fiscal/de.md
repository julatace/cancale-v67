# Fiche pays : ALLEMAGNE (DE) — revendeur particulier ou petit pro (achat-revente d'occasion)

Vérifiée le **22 décembre 2026**. Recherche seulement, rien n'a été codé.

## ⚠️ Comment lire cette fiche (à lire d'abord)

- **Les pages officielles n'ont pas pu être OUVERTES** depuis la session : le réseau refuse
  `gesetze-im-internet.de`, `bundesfinanzministerium.de`, `bzst.de`, `finanzamt-bw.fv-bwl.de`
  (pour les ouvrir, il faut autoriser ces domaines dans les réglages réseau de la session).
- **2e essai le 22.12.2026, après l'ouverture de ces deux domaines** : `www.gesetze-im-internet.de`
  coupe la connexion à chaque essai (tunnel fermé en plein échange, 3 essais) ;
  `www.bundesfinanzministerium.de` répond 503 avec une page « Security Check » (protection
  anti-robot du site). **Aucune page n'a donc été LUE** : rien n'est marqué « LU », et le plafond
  de la marge globale (500/750 €) et le facteur du § 35 EStG (3,8/4) restent NON VÉRIFIÉS.
  Pour trancher : lire les pages à la main dans un navigateur, ou autoriser les sous-domaines
  des manuels officiels (`usth.bundesfinanzministerium.de`, `esth.bundesfinanzministerium.de`), qui
  ne sont pas autorisés aujourd'hui (non essayés).
- Chaque fait ci-dessous a été lu dans **l'extrait de la page officielle renvoyé par le moteur
  de recherche** (recherche limitée aux domaines officiels). Colonne « état » :
  - **EXTRAIT OFFICIEL** = le texte de la page officielle citée est apparu dans l'extrait ;
    à relire sur la page avant de coder un seuil.
  - **NON VÉRIFIÉ** = pas de source officielle lue, ou deux sources officielles se contredisent.
- Rien n'est deviné. Un point « NON VÉRIFIÉ » ne se code pas en règle : il s'affiche
  « à vérifier avec ton conseiller fiscal (Steuerberater) ».

---

## 1. Particulier ou activité commerciale (Gewerbe)

| point | règle | source | état |
|---|---|---|---|
| Définition de l'activité commerciale (Gewerbebetrieb) | activité indépendante, durable (nachhaltig), avec intention de bénéfice (Gewinnerzielungsabsicht), qui participe au marché (§ 15 al. 2 EStG) | https://www.gesetze-im-internet.de/estg/__15.html · https://esth.bundesfinanzministerium.de/esth/2025/A-Einkommensteuergesetz/II-Einkommen-2-24b/8-Die-einzelnen-Einkunftsarten-13-24b/b-Gewerbebetrieb-15-17/Paragraf-15/inhalt.html | EXTRAIT OFFICIEL |
| **Achat POUR revendre** | acheter de façon planifiée des objets **dans l'intention de les revendre**, puis les revendre = commerce en ligne commercial (gewerblicher Internethandel) | Cour fédérale des finances (BFH), X R 26/18 — https://www.bundesfinanzhof.de/en/entscheidungen/entscheidungen-online/decision-detail/STRE202010286/ | EXTRAIT OFFICIEL (référence d'arrêt vue dans l'extrait ; numéro de page BFH à confirmer) |
| **Vente de SES affaires personnelles** | même avec beaucoup de ventes, reste de la gestion privée si les objets ont été achetés **sans** intention de revente ; utiliser une plateforme où vendent aussi des pros ne change rien | BFH, X R 18/19 (2020) — https://www.bundesfinanzhof.de/en/entscheidungen/entscheidungen-online/decision-detail/STRE202050265/ | EXTRAIT OFFICIEL (idem) |
| Durabilité (Nachhaltigkeit) | en règle générale admise dès plusieurs actes similaires ; c'est l'intention de recommencer qui compte | EStH 2025 § 15 (lien ci-dessus) | EXTRAIT OFFICIEL |
| Déclaration d'activité (Gewerbeanmeldung) | ouvrir un commerce « fixe » (stehendes Gewerbe) doit être **déclaré** à l'autorité compétente (§ 14 al. 1 GewO) ; c'est une déclaration, pas une autorisation | https://www.gesetze-im-internet.de/gewo/__14.html | EXTRAIT OFFICIEL |
| Nombre de ventes ou montant à partir duquel on est commercial | **aucun seuil chiffré dans la loi** trouvé ; jugement au cas par cas | — | NON VÉRIFIÉ (aucune source officielle ne donne de seuil) |
| Délai pour la Gewerbeanmeldung, amende | — | — | NON VÉRIFIÉ |

**Conséquence pour VRM** : un utilisateur qui ACHÈTE pour REVENDRE (le cas VRM) est très
probablement commercial (Gewerbe). VRM ne le décide jamais : il demande « particulier » ou
« activité déclarée » et garde `null` tant qu'il n'a pas répondu.

---

## 2. Impôt sur le revenu (Einkommensteuer) et taxe professionnelle (Gewerbesteuer)

| point | règle | source | état |
|---|---|---|---|
| Revenu de base non imposé (Grundfreibetrag) | **12 096 €** (2025) · **12 348 €** (2026) par personne seule | https://www.gesetze-im-internet.de/estg/__32a.html · https://esth.bundesfinanzministerium.de/esth/2025/tabellarische-Uebersicht/Grundfreibetrag.html · https://www.bundesfinanzministerium.de/Content/DE/Standardartikel/Themen/Steuern/das-aendert-sich-2026.html | EXTRAIT OFFICIEL |
| 2027 / 2028 | projet de loi : 12 564 € / 12 900 € — **projet, pas loi** | https://www.bundesfinanzministerium.de/Content/DE/Gesetzestexte/Gesetze_Gesetzesvorhaben/Abteilungen/Abteilung_IV/21_Legislaturperiode/2026-08-18-EStReformG-2027/2-Regierungsentwurf.pdf | NON VÉRIFIÉ (statut au 22 déc. 2026 inconnu) |
| Barème complet (tranches, taux) | — | § 32a EStG (lien ci-dessus) | NON VÉRIFIÉ (non relu) |
| Ventes privées (private Veräußerungsgeschäfte, § 23 EStG) | un objet (« autre bien », anderes Wirtschaftsgut) revendu **moins d'un an** après l'achat est imposable … | https://www.gesetze-im-internet.de/estg/__23.html · https://esth.bundesfinanzministerium.de/esth/2025/A-Einkommensteuergesetz/II-Einkommen-2-24b/8-Die-einzelnen-Einkunftsarten-13-24b/g-Sonstige-Einkuenfte-22-23/Paragraf-23/inhalt.html | EXTRAIT OFFICIEL |
| … sauf objets d'usage courant | les **objets d'usage courant (Gegenstände des täglichen Gebrauchs)** sont exclus du § 23 (ex. vêtements portés) | idem | EXTRAIT OFFICIEL |
| Franchise du § 23 (Freigrenze) | gains privés de l'année **< 1 000 €** (depuis 2024 ; 600 € en 2022-2023) ⇒ non imposés ; c'est une **franchise « tout ou rien »** (au-delà, tout le gain est imposé) ; une par époux | https://esth.bundesfinanzministerium.de/esth/2024/tabellarische-Uebersicht/Freigrenze-private-Veraeu%C3%9Ferungsgewinne.html | EXTRAIT OFFICIEL pour 1 000 € ; « tout ou rien » = NON VÉRIFIÉ (pas dans l'extrait) |
| Le § 23 vaut-il pour un revendeur ? | **non** : s'il est commercial, son bénéfice est un revenu commercial (§ 15), pas une vente privée | logique des § 15 / § 23 | NON VÉRIFIÉ (déduction, à confirmer) |
| Calcul du bénéfice d'un petit commerçant (comptabilité recettes-dépenses, EÜR, § 4 al. 3 EStG, formulaire « Anlage EÜR ») | — | — | NON VÉRIFIÉ (non recherché faute d'accès) |
| Taxe professionnelle : abattement (Freibetrag) | **24 500 €** pour une personne physique, déduit du bénéfice professionnel (Gewerbeertrag) **arrondi à la centaine inférieure** (§ 11 al. 1 GewStG) | https://www.gesetze-im-internet.de/gewstg/__11.html · https://gewsth.bundesfinanzministerium.de/gewsth/2024/A-Gewerbesteuergesetz/II-Bemessung-der-Gewerbesteuer/Paragraf-11/r-11-1.html | EXTRAIT OFFICIEL |
| Taux de base (Steuermesszahl) | **3,5 %** (§ 11 al. 2 GewStG) | idem | EXTRAIT OFFICIEL |
| Taux de la commune (Hebesatz) | fixé par chaque commune, **au moins 200 %** | § 16 GewStG (non ouvert) ; mention dans la brochure BMF « Steuern von A bis Z » 2025 | NON VÉRIFIÉ (dépend de la commune : jamais codé en dur) |
| Imputation sur l'impôt sur le revenu (§ 35 EStG) | l'impôt sur le revenu est réduit d'un multiple du montant de base (Messbetrag) — **facteur 4** selon l'extrait du texte de loi, **3,8** dans des manuels plus anciens | https://www.gesetze-im-internet.de/estg/__35.html | NON VÉRIFIÉ (contradiction entre versions, date du passage à 4 inconnue) |

---

## 3. TVA (Umsatzsteuer)

### 3a. Franchise des petites entreprises (Kleinunternehmerregelung, § 19 UStG) — depuis le 1er janv. 2025

| point | règle | source | état |
|---|---|---|---|
| Seuils | chiffre d'affaires total (Gesamtumsatz) **≤ 25 000 € l'année précédente** ET **≤ 100 000 € l'année en cours** ⇒ ventes **exonérées** de TVA | https://www.gesetze-im-internet.de/ustg_1980/__19.html · BMF 18.03.2025 : https://www.bundesfinanzministerium.de/Content/DE/Downloads/BMF_Schreiben/Steuerarten/Umsatzsteuer/Umsatzsteuer-Anwendungserlass/2025-03-18-sonderregelung-kleinunternehmer.pdf | EXTRAIT OFFICIEL |
| Avant 2025 | 22 000 € / 50 000 € (et la franchise était une « non-perception », pas une exonération) | manuels BMF UStH 2024 § 19 | EXTRAIT OFFICIEL |
| Dépassement de 100 000 € en cours d'année | **la vente qui fait dépasser** est déjà taxée, et tout ce qui suit | BMF 18.03.2025 | EXTRAIT OFFICIEL |
| Année d'ouverture | c'est le seuil de **25 000 €** qui s'applique à l'année en cours (pas 100 000 €) | BMF 18.03.2025 ; modèles de déclaration 2026 | EXTRAIT OFFICIEL |
| Dépassement de 25 000 € l'année N | l'année N+1 est taxée en entier, même avec un petit chiffre | BMF 18.03.2025 | EXTRAIT OFFICIEL |
| **Base pour un revendeur d'occasion** | avec le régime de la marge (§ 25a), le chiffre qui compte pour le seuil est **le prix de vente encaissé, PAS la marge** (CJUE 29.07.2019, C-388/18) ; Erlass TVA section 19.2 al. 2 (ex-19.3) | BMF 18.03.2025 ; https://www.bundesfinanzministerium.de/Content/DE/Downloads/BMF_Schreiben/Steuerarten/Umsatzsteuer/Umsatzsteuer-Anwendungserlass/Umsatzsteuer-Anwendungserlass-31-12-2025.pdf | EXTRAIT OFFICIEL |
| Ventes de biens d'équipement | non comptées dans le Gesamtumsatz | BMF 18.03.2025 | EXTRAIT OFFICIEL |
| Facture d'un Kleinunternehmer | nom et adresse des deux parties, n° fiscal (Steuernummer) ou n° TVA ou n° d'identification de petite entreprise, date, quantité et nature, **montant en une seule somme** + **mention de l'exonération** (en clair suffit, ex. « steuerfreier Kleinunternehmer », « Steuerbefreiung für Kleinunternehmer gemäß § 19 UStG ») ; **aucune TVA affichée** (sinon elle est due, § 14c) | https://www.gesetze-im-internet.de/ustdv_1980/__34a.html · BMF 18.03.2025 | EXTRAIT OFFICIEL |
| Petite facture ≤ 250 € (Kleinbetragsrechnung, § 33 UStDV) | autorisée, **mention de l'exonération toujours obligatoire** | idem | EXTRAIT OFFICIEL |
| Franchise dans d'autres pays de l'UE (§ 19a UStG) | possible si le chiffre **dans toute l'UE ≤ 100 000 €** (procédure à part) | BMF 18.03.2025 | NON VÉRIFIÉ (vu seulement sur des sites de chambres de commerce, pas sur la page BMF) |
| Renoncer à la franchise | possible (section 19.3 de l'Erlass) ; durée d'engagement | — | NON VÉRIFIÉ |

### 3b. Régime de la marge sur l'occasion (Differenzbesteuerung, § 25a UStG)

| point | règle | source | état |
|---|---|---|---|
| Principe | sur un objet d'occasion acheté **sans TVA déductible** (ex. à un particulier), la TVA porte sur la **marge** (prix de vente − prix d'achat), pas sur le prix | https://www.gesetze-im-internet.de/ustg_1980/__25a.html · https://usth.bundesfinanzministerium.de/usth/2022/A-Umsatzsteuergesetz/VI-Sonderregelungen/Paragraf-25a/inhalt.html | EXTRAIT OFFICIEL (principe) ; conditions exactes (§ 25a al. 1) NON VÉRIFIÉ |
| Mention sur la facture | **« Gebrauchtgegenstände/Sonderregelung »** (§ 14a al. 6 UStG) | https://www.gesetze-im-internet.de/ustg_1980/__14a.html | EXTRAIT OFFICIEL |
| TVA sur la facture | **interdit de l'afficher à part** ; l'acheteur ne peut pas la déduire | manuels BMF § 25a / § 14a | EXTRAIT OFFICIEL |
| Marge globale (Gesamtdifferenz) | permise pour les objets achetés à petit prix, **une seule méthode par période**, changement en début d'année seulement | manuels BMF § 25a | EXTRAIT OFFICIEL (principe) |
| **Plafond de la marge globale** | **500 €** (manuels BMF 2020-2023) **ou 750 €** (extrait du texte de loi actuel) — contradiction, date du changement inconnue | idem | **NON VÉRIFIÉ** |
| Marge négative | — | — | NON VÉRIFIÉ |
| Taux de TVA (19 % normal) | — | — | NON VÉRIFIÉ (non relu sur une page officielle ; ne pas coder sans) |
| Lien avec la franchise | un Kleinunternehmer est exonéré ; le § 25a ne sert qu'en **régime normal** (au-delà des seuils) | déduction de § 19 / § 25a | NON VÉRIFIÉ (déduction) |

---

## 4. DAC7 en Allemagne (loi PStTG, Plattformen-Steuertransparenzgesetz)

| point | règle | source | état |
|---|---|---|---|
| Seuil d'exemption (ventes de biens) | la plateforme **ne déclare pas** un vendeur qui a eu sur l'année, **sur cette plateforme**, **moins de 30 ventes ET moins de 2 000 €** (les deux à la fois ; § 4 al. 5 n° 4 PStTG) ; exemple BMF : 32 ventes pour 200 € ⇒ déclaré | https://www.gesetze-im-internet.de/psttg/BJNR273010022.html · BMF 02.02.2023 : https://www.bundesfinanzministerium.de/Content/DE/Downloads/BMF_Schreiben/Internationales_Steuerrecht/Allgemeine_Informationen/2023-02-02-anwendungsfragen-zum-plattformen-steuertransparenzgesetz.pdf | EXTRAIT OFFICIEL |
| Par vendeur, pas par compte | le seuil s'applique **par vendeur**, pas par compte utilisateur (plusieurs comptes chez la même plateforme = additionnés) | FAQ BZSt : https://www.bzst.de/DE/Unternehmen/Intern_Informationsaustausch/DAC7/FAQ/faq_node.html | EXTRAIT OFFICIEL |
| Ce que la plateforme transmet (§ 14 PStTG) | nom, prénom, adresse, **n° fiscal (Steuer-ID)** (sinon lieu de naissance), **total payé par trimestre**, **frais, commissions et taxes retenus par trimestre** ; n° TVA si le vendeur en a un | https://www.gesetze-im-internet.de/psttg/__14.html | EXTRAIT OFFICIEL (date de naissance : NON VÉRIFIÉ) |
| Date | au Bundeszentralamt für Steuern (BZSt) au plus tard le **31 janvier** de l'année suivante (§ 13) | https://www.gesetze-im-internet.de/psttg/BJNR273010022.html | EXTRAIT OFFICIEL |
| Effet fiscal | la loi ne crée **aucun impôt** ; être déclaré ne veut pas dire devoir un impôt | BMF 02.02.2023 ; eBay : https://www.ebay.de/help/selling/selling/dac7-sales-reporting-obligations?id=5394 | EXTRAIT OFFICIEL |
| Vinted | formulaire DAC7 prérempli, le vendeur ajoute son Steuer-ID | https://www.vinted.de/help/1287-so-fullst-du-dein-dac-7-formular-aus | EXTRAIT (plateforme) |

---

## 5. Calendrier

| quoi | quand | source | état |
|---|---|---|---|
| Déclaration annuelle de revenus (Einkommensteuererklärung) sans conseiller | **31 juillet** de l'année suivante (7 mois ; année 2025 ⇒ 31.07.2026) (§ 149 al. 2 AO) | https://www.gesetze-im-internet.de/ao_1977/__149.html · https://ao.bundesfinanzministerium.de/ao/2025/Abgabenordnung/Vierter-Teil/Zweiter-Abschnitt/Zweiter-Unterabschnitt/Paragraf-149/inhalt.html | EXTRAIT OFFICIEL |
| Avec un Steuerberater | fin février de la 2e année suivante (année 2025 ⇒ fin févr. 2027) (§ 149 al. 3 AO) | idem | EXTRAIT OFFICIEL (la date 2027 est déduite) |
| Déclaration de TVA avancée (Umsatzsteuervoranmeldung) en régime normal | **trimestrielle** par défaut ; **mensuelle** si la TVA de l'année précédente > **9 000 €** ; dispense possible (décision du fisc) si ≤ **2 000 €** ; dépôt le **10 du mois suivant** (§ 18 UStG) | https://www.gesetze-im-internet.de/ustg_1980/__18.html · aide ELSTER : https://www.elster.de/elsterweb/helpGlobal?themaGlobal=help_fseeun_202501 | EXTRAIT OFFICIEL |
| Création d'entreprise | l'obligation mensuelle de l'année de création ne s'applique pas pour **2021 à 2026** | manuel BMF UStH § 18 (section 18.2) | EXTRAIT OFFICIEL ; 2027 et après : NON VÉRIFIÉ |
| Kleinunternehmer | **dispensé** des déclarations de TVA du § 18 al. 1 à 4 (avancées et annuelle) depuis 2024, sauf cas particuliers (achats intra-UE, autoliquidation) | BMF 18.03.2025 | NON VÉRIFIÉ (l'extrait le dit, mais pas en toutes lettres pour la Voranmeldung) |
| Déclaration de taxe professionnelle (Gewerbesteuererklärung), échéances | — | — | NON VÉRIFIÉ |
| Dépôt en ligne | par ELSTER | https://www.elster.de | NON VÉRIFIÉ (page non relue) |

---

## 6. Ventes vers d'autres pays de l'UE

| point | règle | source | état |
|---|---|---|---|
| Seuil de vente à distance (Fernverkauf, § 3c al. 4 UStG) | tant que les ventes à distance vers des **particuliers d'autres pays de l'UE** (total **toute l'UE**) restent **≤ 10 000 €** l'année précédente ET l'année en cours, la TVA reste celle de l'**Allemagne** | https://www.gesetze-im-internet.de/ustg_1980/__3c.html · https://lsth.bundesfinanzministerium.de/usth/2024/A-Umsatzsteuergesetz/I-Steuergegenstand-und-Geltungsbereich/Paragraf-3c/inhalt.html | EXTRAIT OFFICIEL |
| Au-delà | TVA du **pays de l'acheteur** dès le dépassement ; on peut aussi y renoncer volontairement | idem ; BZSt OSS | EXTRAIT OFFICIEL |
| Guichet unique (OSS, § 18j UStG) | déclaration de la TVA des autres pays au BZSt ; inscription possible jusqu'au **10 du mois suivant** le dépassement | https://www.bzst.de/DE/Unternehmen/Umsatzsteuer/One-Stop-Shop_EU/one_stop_shop_eu_node.html | EXTRAIT OFFICIEL (page ancienne : à relire) |
| Ventes à la marge (§ 25a) et vente à distance | — | — | NON VÉRIFIÉ |
| Kleinunternehmer qui dépasse 10 000 € vers l'UE | — (franchise du pays de l'acheteur ? § 19a ?) | — | NON VÉRIFIÉ |
| Hors UE (Royaume-Uni, États-Unis) | — | — | NON VÉRIFIÉ |

---

## 7. Ce qu'un logiciel peut calculer sûrement, et ce qui reste au Steuerberater

| VRM peut calculer (avec des données PROUVÉES) | reste « à vérifier avec ton Steuerberater » |
|---|---|
| Compteur DAC7 **par plateforme** : ventes de l'année et somme reçue, comparés à 30 / 2 000 € | Particulier ou commercial (Gewerbe) : jamais déduit |
| Chiffre d'affaires de l'année (prix encaissés) face aux seuils 25 000 € / 100 000 € (dire « au moins » s'il manque des ventes) | Seuil réel du § 19 (autres activités du même vendeur comptent aussi) |
| Ventes vers d'autres pays de l'UE (somme) face aux 10 000 € | Faut-il l'OSS, la franchise § 19a |
| Marge par article (vente − achat) quand le prix d'achat est connu | Le régime de la marge (§ 25a) et sa marge globale (500 ou 750 €) |
| Mentions de facture fixes (« Gebrauchtgegenstände/Sonderregelung », mention § 19) selon le régime CHOISI par le vendeur | Le montant de l'impôt sur le revenu (barème, autres revenus, foyer) |
| Rappels de dates : 31 juillet, 10 du mois, 31 janvier (DAC7) | Taxe professionnelle due (taux de la commune), imputation § 35 |
| Gain d'une vente privée < 1 an face à la franchise de 1 000 € — seulement si le vendeur a dit « particulier » ET que l'objet n'est pas d'usage courant | Ce qui est « d'usage courant » ; régime normal de TVA ; taux de TVA |

---

## Règles à coder

Chaque règle : **entrée → sortie · source**. Les seuils vont dans une table datée par année
(jamais en dur dans le calcul). Une donnée manquante rend `null` (« pas su »), jamais `0`.

1. **`dac7AlerteDE`** — entrée : ventes PROUVÉES de l'année civile, par plateforme ET par
   vendeur (comptes de la même plateforme additionnés), avec la somme reçue → sortie :
   `declare` si nb ≥ 30 OU somme ≥ 2 000 € ; `sous_le_seuil` sinon ; `null` si une lecture manque.
   · § 4 al. 5 n° 4 PStTG, https://www.gesetze-im-internet.de/psttg/BJNR273010022.html ; FAQ BZSt.
2. **`franchiseTvaDE`** — entrée : CA encaissé (prix de vente, **pas la marge**) de N-1 et de N,
   drapeau « année de création » → sortie : `franchise_ok` si N-1 ≤ 25 000 et N ≤ 100 000
   (création : N ≤ 25 000) ; `depasse_en_cours` avec la date de la vente qui fait dépasser ;
   `n_plus_1_taxe` si N > 25 000 ; « au moins » si des ventes manquent.
   · § 19 UStG, https://www.gesetze-im-internet.de/ustg_1980/__19.html ; BMF 18.03.2025 (19.2 al. 2, C-388/18).
3. **`mentionFactureDE`** — entrée : régime choisi par le vendeur (`kleinunternehmer` | `marge_25a` | `null`)
   → sortie : texte obligatoire (« Steuerbefreiung für Kleinunternehmer (§ 19 UStG) » |
   « Gebrauchtgegenstände/Sonderregelung ») + `tva_affichee = false` ; `null` ⇒ pas de facture proposée.
   · § 34a UStDV, https://www.gesetze-im-internet.de/ustdv_1980/__34a.html ; § 14a al. 6 UStG, https://www.gesetze-im-internet.de/ustg_1980/__14a.html.
4. **`margeArticleDE`** — entrée : prix de vente encaissé, prix d'achat (reçu, jamais deviné)
   → sortie : marge ; `null` si l'achat manque (un lot n'est jamais divisé).
   · § 25a UStG (principe), https://www.gesetze-im-internet.de/ustg_1980/__25a.html. Le calcul de TVA sur
   la marge **n'est pas codé** (taux et plafond NON VÉRIFIÉS).
5. **`venteDistanceUeDE`** — entrée : ventes livrées à des particuliers d'autres pays de l'UE (pays lu
   sur la commande), N-1 et N → sortie : `sous_10000` | `depasse` (date de la vente qui dépasse) |
   `null` si un pays manque. Message : « vérifie l'OSS avec ton Steuerberater ».
   · § 3c al. 4 UStG, https://www.gesetze-im-internet.de/ustg_1980/__3c.html ; BZSt OSS.
6. **`calendrierDE`** — entrée : année, régime (`kleinunternehmer` | `normal` | `null`),
   « avec Steuerberater » oui/non, périodicité TVA choisie → sortie : dates : déclaration de revenus
   31.07.N+1 (ou fin févr. N+2 avec conseiller) ; en régime normal, Voranmeldung le 10 du mois suivant
   le trimestre (ou le mois) ; DAC7 transmis par la plateforme avant le 31.01.N+1 (information).
   · § 149 AO, https://www.gesetze-im-internet.de/ao_1977/__149.html ; § 18 UStG, https://www.gesetze-im-internet.de/ustg_1980/__18.html.
7. **`venteePriveeDE`** (seulement si le vendeur a dit « particulier ») — entrée : date d'achat,
   date de vente, gain, case « objet d'usage courant » cochée PAR LUI → sortie : `hors_23` si usage
   courant ou > 1 an ; sinon somme des gains de l'année face à 1 000 € (`sous_franchise` | `a_declarer`).
   · § 23 EStG, https://www.gesetze-im-internet.de/estg/__23.html ; EStH 2024 Freigrenze.
8. **`gewerbesteuerIndicatifDE`** — entrée : bénéfice professionnel annuel saisi ou calculé →
   sortie : `sous_abattement` si bénéfice arrondi à la centaine inférieure ≤ 24 500 € ;
   sinon « au-dessus de l'abattement : montant selon ta commune, vois ton Steuerberater » (aucun montant affiché).
   · § 11 GewStG, https://www.gesetze-im-internet.de/gewstg/__11.html.

**Ne pas coder** (NON VÉRIFIÉ) : barème de l'impôt sur le revenu, taux de TVA, plafond de la
marge globale (500/750 €), facteur § 35, § 19a, échéances de la Gewerbesteuer, cas hors UE.

## Sources consultées (domaines officiels, via extraits du moteur de recherche, 22.12.2026)
gesetze-im-internet.de (EStG §§ 15, 23, 32a, 35 ; UStG §§ 3c, 14a, 18, 19, 25a ; UStDV § 34a ;
GewStG § 11 ; GewO § 14 ; AO § 149 ; PStTG §§ 4, 13, 14) · bundesfinanzministerium.de (BMF
18.03.2025 Kleinunternehmer ; BMF 02.02.2023 PStTG ; EStH/UStH/GewStH/AO-Handbuch ; « das ändert
sich 2026 ») · bzst.de (FAQ DAC7, OSS) · elster.de (aide Voranmeldung) · bundesfinanzhof.de
(X R 26/18, X R 18/19) · plateformes : ebay.de (DAC7), vinted.de (formulaire DAC7).
