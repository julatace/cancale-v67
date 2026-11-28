# 28 nov. — Relevé bancaire, rapprochement au clic, Factur-X PDF/A-3, factures reçues (lot `banque-factures`)

Branche `claude/banque-factures`. Julien (28 nov.) : « fais le reste » — l'import du relevé bancaire, le
rapprochement des virements, et la facture électronique (Factur-X, réception). Rien de payant (§2.9),
aucune connexion bancaire, aucune nouvelle dépendance npm, aucune fonction `api/` en plus, extension non touchée.

## 1. Le relevé bancaire (`src/banque/releve.js`, pur)

Il exporte un fichier depuis le site de sa banque et le dépose dans **Argent → Factures → Relevé bancaire**.
Lu DANS le navigateur ; seule la version normalisée part dans SA ligne `vrm_banque_releve`.

| lu | comment |
|---|---|
| encodage | BOM (UTF-8, UTF-16) ; sinon UTF-8 strict ; s'il échoue, Windows-1252 (exports « Excel » du Crédit Agricole, de La Banque Postale) |
| CSV | séparateur détecté (`;` `,` tabulation `|`, celui qui revient le même nombre de fois) ; guillemets et libellés sur plusieurs lignes ; préambule sauté (ligne d'en-tête cherchée dans les 40 premières) ; colonnes date / libellé (+ second libellé) / montant OU débit-crédit / devise / référence ; **sans en-tête** (LCL) : colonnes reconnues par leur contenu, et dit |
| OFX | SGML 1.x et XML 2.x, `STMTTRN` (`DTPOSTED`, `TRNAMT`, `NAME`, `MEMO`, `FITID`), `CURDEF` |
| QIF | `D` `T` `P` `M` `N` `^` ; jour/mois ou mois/jour décidé sur TOUT le fichier (« 13/02 » prouve jour/mois) ; ambigu ⇒ jour/mois **supposé et dit** ; mélange ⇒ refus |
| CAMT.053 | chaque `Ntry` : `Amt Ccy`, `CdtDbtInd`, `BookgDt`, débiteur/créancier, `Ustrd`, `AcctSvcrRef` ; écriture « PDNG » écartée |
| montants | centimes entiers signés ; « 1 234,56 », « 1.234,56 », « 1,234.56 », « 12,30- », « (4,00) », « € » ; « 12,345 » refusé |
| refus dits | PDF (« exporte en CSV/OFX… »), `.xlsx`, colonnes inconnues, fichier vide : `ok:false` + raison, **jamais une liste vide** |
| écartées | ligne sans date ni montant (solde, total), date ou montant illisible, montant nul, **autre devise (jamais convertie)** — comptées et montrées dans l'aperçu |

**Doublons.** Identité d'un mouvement = date + montant + libellé normalisé (+ FITID/référence). Deux
mouvements identiques dans UN fichier (deux cafés) restent deux (rang `#2`). Deux relevés qui se
chevauchent : pour chaque clé, le plus grand nombre vu dans un fichier, jamais la somme. Le même fichier
déposé deux fois : refusé par son empreinte. Retirer un relevé garde ce qu'un autre a apporté (`rel[]`).

**Écriture.** `modifierLigneCas` (src/ligneCas.js) : la fusion s'applique sur la ligne RELUE, gardée par
`data.rev` ; une lecture ratée n'écrit rien.

## 2. Le rapprochement (`src/banque/rapprochement.js`, pur)

- **Versements connus** : Vinted = les **retraits** du porte-monnaie (mesuré le 28 nov. en lecture seule :
  `harvest_{uid}_billing` → `payload.invoice_lines[]`, `entity_type: 'payout'`, `amount {amount, currency_code}`,
  `date` ISO, `pending`, `entity_id` ; aussi `harvest_*_releve_*` `quoi: 'payout'`, 0 ligne en base aujourd'hui).
  Une VENTE Vinted n'arrive jamais seule en banque (elle reste dans le porte-monnaie) : jamais proposée.
  Leboncoin, eBay, Vestiaire = les lignes de `ventesDeclarables` (les MÊMES que le CA déclaré ; eBay au montant
  reçu `montantRecuEbay`).
- **Achats connus** : le registre des achats (`registreAchatsDe`, cette année et la précédente).
- **Proposé** seulement si : plateforme NOMMÉE dans le libellé (Vinted / Leboncoin / eBay / Vestiaire),
  montant exact au centime, date du virement de −1 à +7 jours du versement (achats : −2 à +5), et
  **unicité dans les deux sens** (ce virement n'a qu'un versement possible, ce versement n'a que ce virement).
  Sinon « N possibles : choisis » — rien pré-choisi. 50 virements de 20 € face à 50 retraits de 20 ⇒ 50 « plusieurs », 0 lien.
- **C'est SON clic qui relie** (`appliquerGeste`) ; un versement ne se relie pas deux fois ; « Pas ça » écarte ;
  « Délier » défait. Un lien vers un versement que VRM ne connaît plus reste écrit et se dit « à vérifier ».
- **À vérifier** : virement d'une plateforme sans versement du même montant ; versement sans virement (dans la
  période couverte par le relevé seulement) ; dépense qui nomme une plateforme sans achat. Les entrées sans
  plateforme (salaire…) sont comptées, jamais reprochées.
- **Date d'arrivée sur le compte** : une fois relié, la date du virement s'affiche À CÔTÉ (« Arrivé sur ton
  compte le … · versé le … »). ⚠️ **La règle du CA déclaré (daté au jour du VERSEMENT par la plateforme, §5)
  NE CHANGE PAS** : le rapprochement ne la lit ni ne l'écrit. La changer (dater au virement bancaire) est
  **une décision de Julien** — à lui poser. Le mot « encaissé » n'est pas écrit (§5, `audit-urssaf`).

## 3. Factur-X

**Calendrier vérifié (28 nov., impots.gouv.fr — guide pratique « démarrage au 1er septembre 2026 », fiche 1 ;
recherche, le site lui-même n'est pas joignable depuis la session)** : réception obligatoire pour TOUTES les
entreprises au 1er sept. 2026, par une plateforme agréée ; émission et e-reporting au 1er sept. 2027 pour PME,
TPE et micro-entreprises (anticipation possible) ; formats du socle : Factur-X, UBL, CII (norme AFNOR XP Z12-012) ;
un PDF envoyé par e-mail n'est pas une facture électronique ; liste des plateformes agréées sur impots.gouv.fr.

### (a) Émission — fait
- **« Ma facture »** (`src/facturePro/pdf.js`, app ET serveur `api/_lib/facture-pro.js`, même code) : le PDF est
  désormais un **Factur-X PDF/A-3B** avec `factur-x.xml` **CII EN 16931** tiré du MÊME instantané
  (`src/facturx/cii.js`) : franchise (cat. E + mention 293 B), marge (cat. E + `VATEX-EU-F`, aucune TVA,
  art. 297 E), TVA classique (cat. S), avoir (381 + facture d'origine), vente en lot (une ligne par article),
  acheteur étranger (pays LU dans l'adresse ; pays illisible ⇒ **pas de XML**, le PDF d'avant — jamais un faux pays).
- **La facture d'une vente** (`src/facturationElectronique.js`, BASIC WL) : aussi PDF/A-3B maintenant.
- **PDF/A-3 sans dépendance** (`src/facturx/pdfa.js`) : pdf-lib dessine avec Helvetica ; après coup, chaque
  police standard est remplacée par **Liberation Sans** (OFL, métriques identiques à Helvetica, fichiers NON
  modifiés copiés de `pdfjs-dist/standard_fonts`, licence dans `src/facturx/LICENSE-Liberation.txt`), embarquée
  en TrueType WinAnsi avec ses vraies largeurs ; OutputIntent sRGB (profil LittleCMS « No copyright, use freely ») ;
  XMP (pdfaid 3B + schéma d'extension Factur-X) identique au dictionnaire Info ; `/ID` ; `/AF` Alternative.
  Les polices (~370 Ko) ne se chargent qu'au moment de fabriquer un PDF. (Tentative d'ajouter `@pdf-lib/fontkit`
  refusée par le garde de la session : d'où ce remplacement.)
- ⚠️ Pas touché : l'ancien `buildFacturXBytes` d'`App.jsx` (écran Factures d'avant, XML EN 16931 en PDF non PDF/A).

**Preuves** (`scripts/audit-facturx.cjs`) : XSD officiels Factur-X 1.07 (EN 16931, BASIC WL), **schématron
EN 16931** (Saxon-HE) et **veraPDF 1.28.2 en PDF/A-3B : PASS** ; XML embarqué identique ; montants de l'instantané ;
mutations (catégorie, total, ordre XSD, polices, OutputIntent, motif d'exonération, pays, marge, lecture,
proposition) ⇒ toutes rouges. Les outils sont externes : `VRM_FACTURX_PAQUET` (dossier `facturx` du paquet
Python `factur-x`), `VRM_SAXON_LIB`, `VRM_VERAPDF_LIB` (jars Maven `net.sf.saxon:Saxon-HE:12.5`,
`org.verapdf.apps:greenfield-apps:1.28.2`). Sans eux, l'audit dit « NON VÉRIFIÉ » et sort en 2 (jamais un faux vert).

### (b) Réception — fait
**Argent → Factures → Factures reçues** : il dépose un Factur-X (PDF, XML joint relu), un CII ou un UBL
(`src/facturx/lire.js`) ⇒ numéro, type (facture/avoir), date, fournisseur (nom, SIREN, TVA), total, TVA, lignes ;
un champ absent est « à vérifier », jamais deviné ; autre devise jamais convertie. Rangé dans `vrm_factures_recues`
(le RÉSUMÉ, pas le fichier). L'achat du même total, de 10 jours avant à 3 jours après la facture, est proposé —
unique seulement ; c'est SON clic qui relie ; un achat n'a qu'une facture reliée. Un PDF sans XML : « joins-la à
l'achat comme pièce » (factures d'achat jointes, lot AN).

### (c) Ce que VRM n'est pas — dit à l'écran (« Facture électronique : ce qui change »)
VRM **n'est pas une plateforme agréée** (PA, ex-PDP) : il ne peut ni recevoir officiellement ses factures, ni les
transmettre à l'administration, ni faire l'e-reporting. **Geste de Julien** : choisir SA plateforme agréée (liste
officielle sur impots.gouv.fr), y vérifier son adresse de réception (annuaire), puis y déposer les fichiers de VRM
(ou, si c'est Super PDP, la carte existante les envoie). Ses ventes à des particuliers relèvent de l'e-reporting
(VRM prépare le récapitulatif du mois), pas de la facture électronique.

## 4. Vérifications
`audit-banque` (11 formats, 2 encodages, 4 séparateurs, doublons, 50 identiques ; `--prouve` : 10 mutations rouges),
`audit-facturx` (vert avec les validateurs ; `--prouve`), banc `scripts/bancs/banque-factures.cjs` (390/1512,
clair/sombre ; dépôt, aperçu, rangement écrit, 1 proposé + 2 « plusieurs », 0 lien avant le clic, 1 après,
le même fichier refusé, facture UBL rangée), audits tdz, variables, traduction (5 langues), coherence,
quoi-de-neuf, identite, urssaf, benefice, fonctions-api, secrets, facture-pro*, registres, export-zip ; build.

## 5. Gestes de Julien
1. **Décider** si la date d'arrivée sur le compte (virement relié) doit un jour dater le CA déclaré (aujourd'hui : non).
2. **Choisir sa plateforme agréée** (réception obligatoire depuis le 1er sept. 2026).
3. Essayer : Argent → Factures → « Déposer un relevé de ta banque » (export CSV/OFX de sa banque).
