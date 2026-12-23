# Vendre depuis un autre pays que la France : l'étude (22 déc. 2026)

> Demande de Julien (22 déc.) : « VRM doit être PARFAIT pour les revendeurs de France, du
> Royaume-Uni, d'Allemagne, d'Espagne et d'Italie. »
> Branche `claude/international-22dec`. Cette étude **remplace et complète** celle du 11 nov.
> (`2026-11-11-fiscalite-pays.md`, toujours valable pour le détail et la conception).
>
> ⚠️ **Rien dans les calculs de VRM ne change à cause de cette étude.** Elle dit ce qui est vrai
> dans chaque pays, avec sa source. Ce que VRM fait déjà, ce qu'il pourrait faire et ce qu'il
> faudrait pour le faire est au §8.

---

## 0. Comment ces chiffres ont été trouvés (à lire d'abord)

- Le 22 déc., la session **ne pouvait pas ouvrir** les sites officiels directement : gov.uk,
  agenziaentrate.gov.it, agenciatributaria.gob.es, gesetze-im-internet.de, boe.es, bzst.de et
  inps.it ont été **refusés par le réseau de la session**.
- Chaque chiffre vient donc d'une **recherche limitée aux sites officiels** (le domaine est
  imposé à la recherche). Le moteur rend un extrait du document officiel et son adresse. Le
  document entier n'a pas été relu.
- **Toutes les recherches datent du 22/12/2026.** La date de la page elle-même est donnée quand
  l'extrait la montrait.
- Certitude :
  - **sûr** : la règle est dans la loi ou le texte officiel, et l'extrait la cite ;
  - **à relire** : un seul extrait, ou l'extrait était flou ;
  - **pas trouvé** : écrit tel quel. Aucun chiffre deviné.

⚠️ **Règle pour la session qui codera un calcul** (CLAUDE.md §2.3, §5 « Les chiffres ») : un
chiffre de ce fichier n'entre dans `src/` qu'**après avoir été relu sur sa page officielle**
(comme `src/profilFiscal.js` l'a fait pour la France). Il faut d'abord que Julien autorise ces
hôtes dans le réseau de la session : `www.gov.uk`, `www.agenziaentrate.gov.it`, `www.inps.it`,
`sede.agenciatributaria.gob.es`, `www.seg-social.es`, `www.boe.es`, `www.gesetze-im-internet.de`,
`www.bundesfinanzministerium.de`, `www.bzst.de`, `finances.belgium.be`, `www.belastingdienst.nl`,
`info.portaldasfinancas.gov.pt`, `eur-lex.europa.eu`, `www.vinted.com`.

---

## 1. Le tableau en une page

| | 🇫🇷 France | 🇪🇸 Espagne | 🇮🇹 Italie | 🇩🇪 Allemagne | 🇬🇧 Royaume-Uni |
|---|---|---|---|---|---|
| **statut du petit revendeur** | micro-entreprise | autónomo (pas de régime « micro ») | regime forfettario | Gewerbe + Kleinunternehmer (TVA) | sole trader |
| **ce qu'il paie** | 12,3 % + 0,1 % du CA (cotisations) | cotisation RETA selon le revenu réel (barème) + impôt sur le revenu (IRPF) | 15 % (5 % les 5 premières années) sur 40 % du CA encaissé + INPS | impôt sur le revenu progressif + Gewerbesteuer de la commune + assurance maladie | impôt sur le revenu + National Insurance Class 4 : 6 % entre 12 570 et 50 270 £ |
| **plafond du statut** | 203 100 € | aucun | 85 000 € (sortie immédiate au-delà de 100 000 €) | aucun | aucun |
| **seuil de TVA** | 85 000 € (franchise) | **aucune franchise** : TVA dès le 1er € | aucune TVA en forfettario | 25 000 € l'année d'avant et 100 000 € l'année en cours | 90 000 £ sur 12 mois glissants |
| **taux normal de TVA** | 20 % | 21 % | 22 % | 19 % (à relire) | pas cherché (VRM ne gère pas la livre) |
| **TVA sur la marge (occasion)** | oui | REBU | regime del margine | §25a | margin scheme (pas cherché) |
| **déclaration par la plateforme** | DAC7 | DAC7 | DAC7 | DAC7 (PStTG) | règles britanniques, mêmes seuils |
| **seuil de déclaration** | 30 ventes ou plus de 2 000 € | idem | idem | idem | idem (2 000 € ≈ 1 700 £) |
| **numéro d'entreprise** | SIRET | NIF | Partita IVA (+ codice fiscale, REA) | Steuernummer / USt-IdNr. | UTR / numéro de TVA |
| **facture valable** | PDF | PDF jusqu'au 1/7/2027, puis logiciel **Verifactu** | **XML par le SdI** (un PDF ne suffit pas) | PDF ; ≤ 250 € : facture simplifiée | PDF (facture de TVA seulement si inscrit à la TVA) |
| **Vinted Pro existe ?** | oui | oui | oui | pas clair (les pages Vinted se contredisent) | oui |

Le détail et les sources de chaque case sont aux §2 à §7.

---

## 2. Ce qui est commun à toute l'Union européenne : DAC7

| règle | ce qu'elle dit | source | certitude |
|---|---|---|---|
| **qui est déclaré** | la plateforme déclare chaque vendeur, **sauf** s'il a fait **moins de 30 ventes ET au plus 2 000 €** dans l'année. Il suffit donc de 30 ventes, ou de plus de 2 000 €, pour être déclaré. | Directive (UE) 2021/514, définition « vendeur exclu », point d) — eur-lex.europa.eu/eli/dir/2021/514/oj | sûr |
| **les 2 000 € se comptent nets** | « net des frais, commissions ou taxes retenus par la plateforme » | même directive, définition « contrepartie » | sûr |
| **par plateforme** | Vinted, eBay, Leboncoin se comptent chacun à part | DE : FAQ BZSt « vendeurs » (bzst.de/EN/Businesses/DPI_DAC7/FAQ) ; BMF du 02/02/2023 (PStTG §4 al. 5) | sûr |
| **réforme proposée** | la Commission propose de supprimer le seuil de 30 ventes et de passer à 3 000 €. **Pas adoptée** à ce jour (rien trouvé qui le dise). | COM(2026) 308 du 24/06/2026, taxation-customs.ec.europa.eu | à relire |
| **être déclaré ≠ devoir un impôt** | DAC7 règle la transmission, pas l'impôt | HMRC « Information for online sellers » (gov.uk) ; BMF PStTG | sûr |

⇒ La règle de VRM (`DAC7 = { ventes: 30, euros: 2000 }`, `verdictDac7` par plateforme) est
**juste partout dans l'UE et au Royaume-Uni**. Elle ne change pas.

---

## 3. Espagne

| sujet | ce qui est vrai | source | certitude |
|---|---|---|---|
| statut | **autónomo** (inscription au RETA). Pas de régime « micro » avec un taux sur le CA. | seg-social.es | sûr |
| cotisation 2026 | selon le **revenu net réel** : table générale de 12 tranches, base mensuelle de 950,98 € (tranche 1) à 5 101,20 € (maximum) ; taux 28,30 % (risques communs) + 1,30 % (risques professionnels) sur la base choisie | Orden PJC/297/2026 du 30/03/2026, BOE-A-2026-7296 | sûr |
| « tarifa plana » (nouveaux autónomos) | 80 €/mois pendant 12 mois, prolongeable 12 mois si les revenus restent bas | BOE-A-2026-26373 du 16/12/2026 ; inclusion.seg-social.es (réforme) | à relire (l'année d'application n'était pas dans l'extrait) |
| impôt sur le revenu | IRPF progressif ; acompte **modelo 130** = 20 % du bénéfice cumulé, chaque trimestre | étude du 11 nov. (sede.agenciatributaria.gob.es, G601) | à relire |
| date d'une recette | par défaut la date de **vente** (devengo), pas celle du versement | étude du 11 nov. | à relire |
| TVA (IVA) | **pas de franchise** : « la législation espagnole ne prévoit aucun régime de franchise » | Manual práctico IVA 2026, chap. 6 (REBU), sede.agenciatributaria.gob.es | sûr |
| taux normal | **21 %** (art. 90.Uno, Ley 37/1992) | AEAT « Tipos impositivos en el IVA 2026 » ; BOE-A-1992-28740 | sûr |
| occasion | **REBU** : TVA sur la marge, jamais affichée sur la facture (« debiendo entenderse comprendida en el precio ») | Manual IVA 2026, REBU | sûr |
| déclaration DAC7 | modelo 238 (par la plateforme) | étude du 11 nov. (RD 117/2024) | à relire |
| **compte pro Vinted** | NIF ; nom légal, forme, numéro d'entreprise ; preuve d'inscription et pièce d'identité pour un autónomo | vinted.es (aide DAC7, CGU Pro) | à relire |
| **facture : mentions** | numéro et série (numérotation suivie), date, NIF et nom du vendeur, description, taux et total. Facture **simplifiée** jusqu'à 400 € TTC, ou 3 000 € TTC pour la vente au détail. Mention REBU : « Régimen especial de los bienes usados ». | RD 1619/2012 art. 4, 6, 7 (BOE-A-2012-14696) ; AEAT « Facturas simplificadas » (Manual IVA 2026) | sûr (liste complète de l'art. 6 : à relire) |
| ⚠️ **Verifactu** | tout logiciel qui émet des factures devra être conforme : **1/7/2027** pour les autónomos (reporté par le RDL 15/2025) | AEAT, note « ampliación plazo » (déc. 2025) ; BOE-A-2025-24446 | sûr |

---

## 4. Italie

| sujet | ce qui est vrai | source | certitude |
|---|---|---|---|
| statut | **regime forfettario** (L. 190/2014, art. 1, c. 54-89) avec Partita IVA | agenziaentrate.gov.it, fiche « Regime forfetario » | sûr |
| plafond | **85 000 €** de recettes ; entre 85 000 et 100 000 € : sortie l'année suivante ; au-delà de 100 000 € : sortie immédiate | circolare 32/E du 05/12/2023 | sûr |
| impôt | **15 %** du revenu imposable, **5 %** les 5 premières années (conditions) | agenziaentrate, circolare 32/E | sûr |
| revenu imposable | recettes **encaissées** × coefficient du code ATECO (40 % à 86 %) ; **40 %** pour le commerce de détail | circolare 32/E ; L. 145/2018 all. 2 (étude du 11 nov.) | 40 % : à relire (code ATECO 2025) |
| cotisations INPS 2026 (commerçants) | **24,48 %** jusqu'à 56 224 €, puis 25,48 % ; revenu minimal 18 808 € ; + 0,62 €/mois ; échéances 18/05, 20/08, 17/11/2026 et 16/02/2027 | INPS, circolare n. 14 du 09/02/2026 | sûr |
| minimum INPS en euros | **pas trouvé** de façon lisible (l'extrait était illisible) | — | pas trouvé |
| réduction forfettari | −35 % sur demande | inps.it (étude du 11 nov.) | à relire |
| TVA | aucune TVA facturée ni déclarée en forfettario ; régime ordinaire : **22 %** | agenziaentrate | sûr |
| **compte pro Vinted** | codice fiscale, numéro REA, Partita IVA (IT + 11 chiffres), adresse ; parfois visura camerale de moins de 3 mois | vinted.it, aide 1269 « Informazioni obbligatorie per i seller Pro » | à relire |
| **facture : mentions** | numéro suivi, date, nom et adresse du vendeur, **Partita IVA**, nom de l'acheteur (+ codice fiscale s'il est particulier en Italie), nature et quantité, montants, TVA ou sa raison d'absence | DPR 633/1972 art. 21 al. 2 (normattiva.it) ; FAQ fattura elettronica | sûr |
| mention forfettario | « Operazione effettuata ai sensi dell'art. 1, commi da 54 a 89, L. 190/2014 », régime **RF19** | agenziaentrate (étude du 11 nov.) | sûr |
| timbre | **2 €** sur une facture sans TVA de plus de **77,47 €** (bollo virtuale) | Guida bollo fatture elettroniche 2024 ; guide déc. 2025 | sûr |
| ⚠️ **facture électronique** | obligatoire pour **tous** les forfettari depuis le **1/1/2024** : un XML FatturaPA envoyé au SdI. **Un PDF par e-mail n'est pas une facture valable en Italie.** | circolare 32/E ; FAQ agenziaentrate | sûr |

---

## 5. Allemagne

| sujet | ce qui est vrai | source | certitude |
|---|---|---|---|
| statut | **Gewerbe** (déclaré à la commune) ; pas de régime « micro » sur l'impôt | étude du 11 nov. (§15 EStG, §14 GewO) | à relire |
| **Kleinunternehmer (TVA)** | pas de TVA si le CA de l'année d'avant ≤ **25 000 €** ET celui de l'année en cours ≤ **100 000 €** (depuis le 1/1/2025). La vente qui fait passer 100 000 € est déjà taxée. Renoncer engage pour 5 ans. | §19 UStG (gesetze-im-internet.de) ; BMF du 18/03/2025 ; modèle de déclaration TVA 2026 (BMF du 29/12/2025) | sûr |
| taux normal | 19 % (§12 UStG) | **pas trouvé** dans une source officielle le 22 déc. | à relire |
| impôt sur le revenu | progressif, dépend de tout le foyer ; recette comptée à l'encaissement (EÜR) | étude du 11 nov. | à relire |
| Gewerbesteuer | abattement 24 500 €, puis le taux de la **commune** | étude du 11 nov. | à relire |
| DAC7 | PStTG : moins de 30 ventes **et** moins de 2 000 € ⇒ pas déclaré ; par plateforme, pas par compte ; déclaration au BZSt avant le 31 janvier | PStTG §4 (gesetze-im-internet.de) ; BMF du 02/02/2023 ; FAQ BZSt | sûr |
| **compte pro Vinted** | **pas trouvé** : une page d'aide Vinted cite l'Allemagne parmi les pays Pro, le guide Pro et un article de Vinted ne la citent pas | vinted.com, aide 918 ; vinted.com/pro-guide | pas trouvé |
| **facture : mentions** (§14 al. 4 UStG) | nom et adresse du vendeur et de l'acheteur, **Steuernummer ou USt-IdNr.**, date, numéro unique, quantité et nature, date de livraison, montant, taux et TVA ou la raison de l'exonération | §14 UStG ; UStAE 14.5 (BMF) | sûr |
| petite facture | jusqu'à **250 € TTC** (Kleinbetragsrechnung, §33 UStDV) : nom et adresse du vendeur, date, nature, total TTC, taux ou mention d'exonération ; **ni numéro de TVA ni numéro de facture** | UStAE 14.6 (BMF) | sûr |
| mention Kleinunternehmer | renvoi à l'exonération du §19 (par exemple « Gemäß §19 UStG wird keine Umsatzsteuer berechnet ») | étude du 11 nov. ; §19 UStG | à relire (la formule exacte n'est pas imposée) |

---

## 6. Royaume-Uni

| sujet | ce qui est vrai | source | certitude |
|---|---|---|---|
| statut | **sole trader** : s'inscrire au Self Assessment dès **1 000 £** de recettes brutes dans l'année fiscale (6 avril → 5 avril), avant le 5 octobre suivant | gov.uk « Set up as a sole trader », « Become a sole trader » | sûr |
| trading allowance | les premières **1 000 £** par an sont exonérées (ou les frais réels, pas les deux) | gov.uk « Tax-free allowances on property and trading income » | sûr |
| National Insurance 2026-27 | Class 4 : **6 %** entre 12 570 et 50 270 £, **2 %** au-delà ; Class 2 plus due (considérée payée) | gov.uk « Self-employed National Insurance rates » | sûr |
| TVA | inscription obligatoire au-delà de **90 000 £** sur 12 mois glissants | gov.uk « Register for VAT » | sûr |
| déclaration par la plateforme | dès le 1/1/2024 ; pas déclaré si **moins de 30 ventes ET au plus 2 000 €** (≈ 1 700 £) ; avant le 31 janvier ; être déclaré ne veut pas dire devoir un impôt | gov.uk « Reporting rules for digital platforms », « Information for online sellers » | sûr |
| **compte pro Vinted** | sole trader : numéro de National Insurance ; société : numéro d'immatriculation et identifiant fiscal ; vérification d'identité | vinted.co.uk, aide 906 « Registering as a Pro seller » | à relire |
| **facture : mentions** | sans TVA : aucune facture de TVA. Inscrit à la TVA : facture complète, ou simplifiée jusqu'à **250 £** (nom, adresse, numéro de TVA, date, description, total TTC et taux) | gov.uk VAT Notice 700 et 700/21 | sûr |
| ⛔ **la devise** | tout est en **livres**. VRM écarte toute vente en GBP sans la convertir (CLAUDE.md §3). VRM ne peut donc faire **aucun total britannique**. | CLAUDE.md §3 | — |

---

## 7. Belgique, Pays-Bas, Portugal (en bref, parce que c'était simple)

| pays | seuil de franchise de TVA | source | certitude |
|---|---|---|---|
| 🇧🇪 Belgique | **25 000 €** HT jusqu'en 2026, puis 26 000 € (2027) … 30 000 € (2031) | finances.belgium.be « Régime de la franchise de taxe » (page du 18/12/2026) | sûr |
| 🇳🇱 Pays-Bas | KOR : **20 000 €** par année civile (l'année et celle d'avant) ; au-delà, sortie immédiate | belastingdienst.nl « Voorwaarden KOR » | sûr |
| 🇵🇹 Portugal | art. 53 CIVA : **15 000 €** l'année d'avant ; sortie en cours d'année au-delà de 18 750 € | portaldasfinancas.gov.pt (art. 53, FAQ, newsletter AT janv. 2026) | sûr |

Statut d'indépendant, impôt et cotisations de ces trois pays : **pas cherché** (hors de la demande).
Vinted Pro existe en Belgique, aux Pays-Bas et au Portugal (vinted.com/pro-guide).

---

## 8. Ce que VRM fait, ce qu'il pourrait faire, ce qu'il faudrait

### 8.1 Livré dans ce lot (sans aucun nouveau calcul)
- **Le pays** (`vrm_pays`, src/pays.js) : demandé à l'inscription (deviné du navigateur, toujours
  montré et confirmé), rangé dans la ligne `main` (côté serveur), changeable dans Paramètres.
  Sans réponse : la France (tous les comptes existants).
- **Hors de France, aucun écran URSSAF**, aucun rappel URSSAF, aucune estimation de cotisations.
  Le vendeur voit « Déclarer » avec ses chiffres neutres : vendu, reçu, DAC7 par plateforme, et
  l'explication de son pays avec le lien officiel.
- **Le statut fiscal** : FR inchangé ; ailleurs « Bientôt », avec ce que VRM fait déjà.
- **« Mon entreprise »** : les numéros du pays (NIF, Partita IVA, Steuernummer / USt-IdNr.,
  UTR / VAT) à la place du SIRET.
- **Les mentions de facture** du pays sont affichées (ce tableau). **L'émission d'une Facture
  Pro reste française** : décision du 11 nov. (aucune facture étrangère émise par VRM tant qu'un
  expert local n'a pas relu), et l'Italie (SdI) et l'Espagne (Verifactu) l'interdisent en PDF.

### 8.2 Ce qui pourrait venir, et ce qu'il faudrait
| changement | ce qu'il faudrait |
|---|---|
| jauge Italie 85 000 / 100 000 €, impôt 15 % / 5 % sur 40 % | relire le coefficient du code ATECO de la revente de chaussures et de vêtements d'occasion ; la date de début d'activité (sa réponse) |
| jauge Allemagne 25 000 / 100 000 € | rien de plus que le §19 (déjà sûr) ; décider si on la montre |
| Espagne : dater les recettes à la VENTE | VRM a déjà la date de vente (`ventesFaites`) ; c'est un choix d'écran, pas un calcul neuf |
| facture allemande | relecture des mentions par un Steuerberater (décision du 11 nov.) |
| facture italienne | un fichier XML FatturaPA à confier à un intermédiaire SdI |
| facture espagnole | avant le 1/7/2027 possible ; après, un logiciel certifié Verifactu (chantier à part) |
| Royaume-Uni | décider si VRM accepte la livre (aujourd'hui écartée) : sans cela, aucun total |
| abonnement VRM pour un client étranger | la TVA de VRM lui-même (guichet OSS) et des CGV traduites et relues : **bloquant avant d'encaisser un vendeur étranger** |

## 9. Reprise du 22 déc. (après l'arrêt de l'agent)

- **Les 7 fichiers allemands non commités** de l'agent arrêté sont repris tels quels (« annonce » = *Anzeige*, plus
  *Angebot* qui veut dire « offre » ; accords refaits : « eine nach der anderen », « die Anzeige… sie »).
- **Glossaire et audit de qualité** : `scripts/audit-traduction-glossaire.cjs` porte le glossaire (annonce, offre, article,
  vendu, reçu, bordereau, favori dans les 5 langues) et mesure G1 « annonce » jamais traduite par le mot de l'offre (eBay
  excepté : *Angebot* est le mot d'eBay.de), G2 l'inverse, G3 aucun équivalent d'« encaissé » (« Reçu » = *recibido*,
  *ricevuto* ; 19 textes es/it corrigés, « livre des recettes » = *registro delle entrate*), G4 le glossaire complet.
  Rouge sur `origin/main` (G1 41, G3 19), `--prouve` 6/6.
- **Une seule fiche entreprise** : la branche `claude/entreprise-une-fois-22dec` est FUSIONNÉE ici (conflit `DEPS_COMPTE_PRO`
  réglé : `pays` + `isCloudReady`) ; la feuille « compte pro » lit le pays APRÈS le nuage. Les numéros des autres pays
  (Partita IVA, NIF…) vivent dans la même ligne `vrm_pro_facture` et comptent comme « entreprise renseignée » : jamais
  redemandée. ⇒ **fusionner `entreprise-une-fois` AVANT celle-ci** (elle la contient déjà).
- **Langue des e-mails, notifications, factures** : déjà en place avant ce lot (17 nov., 1er déc.) — langue du compte
  alignée à chaque session sur celle que l'app affiche (le français tant que `CHOIX_LANGUE_OUVERT = false`), facture Pro
  dans la langue de la destination de l'acheteur. Le pays du vendeur ne choisit jamais la langue. Vérifié par `audit-pays` P7.
- **Preuves** : `audit-pays` P1–P7 (rouge sur `origin/main`, `--prouve` 7/7) ; banc `pays-inscription` I1–I3 (390, 1512).
