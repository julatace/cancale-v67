# International et eBay partout (23 déc. 2026)

> Demandes de Julien (22 et 23 déc.) : « VRM doit être PARFAIT pour les revendeurs de France, du Royaume-Uni, d'Allemagne,
> d'Espagne et d'Italie » ; « un programme international pour que tout le monde puisse utiliser VRM pour eBay » ; « un Allemand
> pourra utiliser VRM avec la fiscalité allemande, un Américain pareil ? » ; « une personne qui fait du dropshipping sur eBay va
> pouvoir l'utiliser convenablement, mettre des règles ? » ; « pareil pour la fiscalité Vinted […] pour tous les pays que VRM
> propose » ; « tu fais toutes les langues que tu peux ».
> Branche `claude/international-ebay-23dec`, partie de `claude/train-app-6-23dec`. Suite de `2026-12-22-fiscalite-pays.md`.
>
> ⚠️ **Aucune règle de calcul française n'a changé** : `montantRecuEbay`, `ventesFaites`, `ventesDeclarables`, l'URSSAF, la
> micro-entreprise, le miroir serveur (`api/_lib/ventes-regle.js`) sont intacts. `audit-urssaf`, `audit-bilan-semaine`,
> `audit-seuils-annee`, `audit-pays` restent verts.

---

## 1. L'état réel, pays par pays (avant ce lot → après)

| | 🇫🇷 FR | 🇬🇧 UK | 🇩🇪 DE | 🇪🇸 ES | 🇮🇹 IT | 🇺🇸 US |
|---|---|---|---|---|---|---|
| **langue de l'app** | français | français seul (choix caché le 18 déc.) → **inchangé** : textes traduits à 100 % des clés, mais 8 908 textes français encore en dur (§5) | idem | idem | idem | idem |
| **inscription** | pays demandé | pays demandé | pays demandé | pays demandé | pays demandé | pays **absent de la liste** → **ajouté** (avec FI, GR, SK, LT, HR) ; EIN facultatif dans « Mon entreprise » |
| **Vinted local** | vinted.fr | vinted.co.uk : ventes en livres **écartées** (« prix pas lu ») → **inchangé, dit à l'écran** (« Vinted en livres : pas encore compté ») | vinted.de (euros, train ext 16) | vinted.es | vinted.it | pas de Vinted |
| **eBay du pays** (connexion, lecture, publication, commandes, automatismes) | eBay.fr | eBay.co.uk déjà géré depuis le 26 oct. (SiteID 3, EBAY_GB, `User.Site` lu) | eBay.de (77) | eBay.es (186) | eBay.it (101) | eBay.com (0) |
| **devise eBay** | EUR | **avant** : toutes les commandes en livres « à part », reçu 0 → **après** : comptées **en livres** (onglet eBay → Argent, versements du mois, « Cette année ») | EUR | EUR | EUR | **avant** : à part → **après** : **en dollars** |
| **compta** | URSSAF, micro, TVA (inchangé) | **avant** : « Bientôt » + texte → **après** : « Cette année » : reçu en £, trading allowance 1 000 £ (année fiscale 6 avril → 5 avril), reporting des plateformes (30 ventes / 2 000 € ≈ 1 700 £), TVA 90 000 £ sur 12 mois, liens gov.uk | **après** : reçu en €, Kleinunternehmer 25 000 € (l'an dernier) / 100 000 € (cette année), DAC7 par plateforme, lien § 19 UStG | **après** : reçu en €, DAC7 ; seuils « pas trouvés sur le site officiel » (lien AEAT), aucun chiffre | **après** : reçu en €, forfettario 85 000 € / sortie à 100 000 €, impôt 15 %, DAC7, lien Agenzia | **après** : reçu en $, Form 1099-K (plus de 20 000 $ ET plus de 200 transactions), sales tax collectée par eBay, liens irs.gov / ebay.com |
| **factures de VRM au vendeur** (abonnement Stripe) | oui | Stripe, en euros ; TVA OSS de VRM : **pas traitée** (bloquant avant d'encaisser un étranger, étude du 22 déc. §8.2) | idem | idem | idem | idem |
| **Facture Pro émise par VRM** | oui | non (décision du 11 nov.) ; mentions du pays montrées | non | non (Verifactu au 1/7/2027) | non (XML SdI obligatoire) | non |
| **e-mails** | français | langue du compte = langue affichée = français tant que le choix est caché | idem | idem | idem | idem |

Les autres pays de Vinted en euros (BE, NL, LU, AT, PT, IE, FI, GR, SK, LT, HR) : NL a ses seuils KOR vérifiés (20 000 € cette
année et l'an dernier) ; les autres affichent « Seuils : pas trouvés sur le site officiel » avec le lien de leur administration,
et DAC7 par plateforme (règle commune, déjà dans VRM depuis octobre).

## 2. eBay partout — ce qui a été fait

- **`src/ebay/argentDevise.js`** (pur) : `recuEbayEn(o, devise)` = la règle `montantRecuEbay` (dû − frais eBay, port de l'acheteur
  retiré, §2.8) écrite pour UNE devise. En euros elle rend exactement `montantRecuEbay` (audit-ebay-devise D1, 8 commandes).
  `ventesEbayHorsEuro` : les ventes des comptes hors euro, dans la devise de LEUR compte (`marcheEbayDeRef(o._compte).devise`) ;
  une commande dans une autre devise que celle du compte est **à part** (la règle d'avant, gardée pour un compte en euros
  qui reçoit des livres) ; un compte en euros n'y passe pas (déjà compté par `ventesFaites`). `totauxParDevise` : un total par
  devise, jamais additionnés.
- **Onglet eBay → Argent** d'un compte eBay.co.uk / eBay.com : `ArgentEbay` reçoit `devise` (App.jsx, `marcheEbayDeRef(ref)`),
  « Reçu par commande » en £ / $ (`recuEbayDuCompte`), versements du mois dans la devise du compte (`verseMois(…, devise)`).
- **Argent → Déclarer hors de France** : « Cette année » montre le reçu en euros (publication `vinted_urssaf_mois`, `caAnnee`) ET
  une ligne par devise eBay.
- **§2.8 dans tous les pays** : inchangé et vérifié — `livraisonDe`, aucune étiquette achetée, aucune « livraison gratuite »
  (`audit-espace-ebay` E1, `audit-ebay-devise` D4 : le port est retiré en livres aussi).
- **Pas fait (et pourquoi)** : les écrans Ventes / Aujourd'hui / Statistiques gardent leurs totaux en euros (règle `ventesFaites`
  et son miroir serveur : les toucher change la règle française). Une vente eBay en £ y reste « à part, devise GBP », nommée.
  Le bénéfice d'une vente en £ reste « — » (un prix d'achat en euros ne se soustrait pas à des livres).

### Dropshipping (vérifié en lisant le code, rien à changer)
| besoin | état |
|---|---|
| annonces en quantité > 1 | oui (`<Quantity>`, `quantiteslire`, variantes ; enchère et lot = 1) |
| pas de N° de rangement imposé | oui : sans N°, l'annonce part avec un SKU vide (`avecSku`) |
| n° de suivi du fournisseur reporté chez eBay | oui, par SON geste confirmé (`expedier`, `confirme: true`, `shipping_fulfillment`, doublon refusé) |
| prix d'achat | saisi ou relié (`CoutAchatVente`), jamais deviné (§2.5) |
| règles et automatismes | baisse par règle, offres aux observateurs, contre-offres par paliers, remise en vente : par marché (`ebay-automatismes.js`, devise du marché), éteints par défaut |
| refusé (CLAUDE.md, reste refusé) | acheter une étiquette (K14 gelé), livraison gratuite posée par VRM, acceptation d'offre par VRM (seul le seuil natif d'eBay), segments / offres aux anciens acheteurs |

## 3. La compta par pays — chaque chiffre relu le 23/12/2026

Code : `src/fiscalitePays.js` (pur, chaque règle porte `source.url` et `source.cite`, la phrase lue mot pour mot). Écran :
`ChiffresPays` (src/PaysVendeur.jsx), dans Argent → Déclarer. VRM compte l'argent REÇU (frais retirés) ; un seuil se compte sur le
prix de vente : le chiffre de VRM est un **minimum** ⇒ « dépassé » au-dessus, **« au moins X »** en dessous, **jamais « en
dessous »**. « VRM n'est pas un conseiller fiscal » sur chaque carte.

| pays | chiffre | page officielle (lue le 23/12/2026) | phrase lue |
|---|---|---|---|
| UK | trading allowance 1 000 £ | https://www.gov.uk/guidance/tax-free-allowances-on-property-and-trading-income | « If your annual gross trading income is £1,000 or less … you may not have to tell HMRC » |
| UK | année fiscale 6 avril → 5 avril | https://www.gov.uk/guidance/check-if-you-need-to-tell-hmrc-about-your-income-from-online-platforms | « the £1,000 trading allowance for the tax year (6 April to 5 April) » |
| UK | reporting des plateformes 30 ventes / 2 000 € (≈ 1 700 £) | https://www.gov.uk/guidance/reporting-rules-for-digital-platforms | « You do not need to report sellers getting a total of 2,000 euros or less (approximately £1,700) for fewer than 30 sales of goods in a year. » |
| UK | TVA 90 000 £ sur 12 mois | https://www.gov.uk/register-for-vat | « your total taxable turnover for the last 12 months goes over £90,000 (the VAT threshold) » |
| DE | Kleinunternehmer 25 000 € / 100 000 € | https://www.gesetze-im-internet.de/ustg_1980/__19.html | « … im vorangegangenen Kalenderjahr 25 000 Euro nicht überschritten hat und im laufenden Kalenderjahr 100 000 Euro nicht überschreitet » |
| IT | forfettario 85 000 € | https://www.agenziaentrate.gov.it/portale/regime-forfetario-le-regole-2020-/infogen-regime-forfetario-le-regole-2020- | « ricavi … non superiori a 85.000 euro » |
| IT | sortie immédiate 100 000 € ; impôt 15 % | même page | « se però si va oltre i 100.000 euro … » ; « un’unica imposta, nella misura del 15% » |
| NL | KOR 20 000 € (cette année et l'an dernier) | https://www.belastingdienst.nl/wps/wcm/connect/nl/btw/content/kor-voorwaarden | « Per kalenderjaar hebt u een omzet van maximaal € 20.000 … én voor het kalenderjaar daarvóór. » |
| US | 1099-K : plus de 20 000 $ ET plus de 200 transactions | https://www.irs.gov/businesses/understanding-your-form-1099-k (page revue le 21-Dec-2026) | « … total more than $20,000 and more than 200 transactions. » |
| US | sales tax collectée par eBay | https://www.ebay.com/help/selling/fees-credits-invoices/taxes-import-charges?id=4121 | « eBay calculates, collects, and remits sales tax on behalf of sellers … » |
| UE | DAC7 30 ventes / 2 000 € | règle déjà dans VRM (`seuilsAnnee.js`, octobre) ; eur-lex **bloqué** le 23/12 (défi anti-robot), PStTG (gesetze-im-internet) **connexion coupée** : pas relu ce jour | — |

**Pas trouvé (aucun chiffre codé, le lien seul)** :
- ES : aucune page de l'AEAT trouvée qui dise le seuil ou son absence en une phrase lisible sans JavaScript ;
- BE : finances.belgium.be sert un défi anti-robot (page illisible) ;
- PT, LU, AT, IE, FI, GR, SK, LT, HR : hôtes non autorisés dans le réseau de la session (refus du proxy pour portaldasfinancas.gov.pt).
- Le relevé d'eBay des 90 derniers jours seulement : non vérifié (la documentation d'eBay est rendue en JavaScript) ; c'est pourquoi
  le 1099-K ne se dit jamais « non atteint » (le nombre de ventes de l'année n'est pas sûr d'être complet).

**Leboncoin et Vestiaire** (décision de Julien du 23 déc. : « Arrive bientôt ») : hors de France, la liste DAC7 par plateforme ne
montre que Vinted et eBay (`PLATEFORMES_OUVERTES`, audit-fiscalite-pays F9).

### Points à dire à un vendeur PRO hors de France (feuille « Compte pro détecté »)
`pointsPro(pays, plateforme)` (src/fiscalitePays.js) — une fonction, une source, pour l'agent qui refait la feuille :
| pays | organisme | la plateforme prélève ? | facture exigée ? |
|---|---|---|---|
| UK | HMRC (gov.uk, trading allowance) | inconnu | inconnu |
| IT | Agenzia delle Entrate | inconnu | inconnu |
| NL | Belastingdienst | inconnu | inconnu |
| US | IRS (« you must report all income ») | **eBay : sales tax calculée, collectée, reversée** (ebay.com) ; Vinted : sans objet | inconnu |
| DE, ES, BE, PT, LU, AT, IE, FI, GR, SK, LT, HR | inconnu (DE : la loi § 19 UStG ne nomme pas l'organisme dans la phrase lue) | inconnu | inconnu |
Inconnu ⇒ `neutre: true` ⇒ texte `fisc.pro.neutre` (« VRM ne sait pas encore… vérifie sur le site officiel ») + le lien officiel.
Aucune page lue ne dit qu'eBay ou Vinted prélève l'impôt sur le revenu d'un pro hors de France, ni qu'une facture est exigée :
rien n'est dit (audit-fiscalite-pays F10, mutations « facture devinée » et « organisme sans source »).

## 4. Preuves

| contrôle | quoi | mutation |
|---|---|---|
| `scripts/audit-ebay-devise.cjs` | D1 = `montantRecuEbay` en euros · D2 compte en £ · D3 un total par devise · D4 §2.8 en £ · D5 versements · D6 onglet branché · D7 règle d'avant | `--prouve` 6/6 |
| `scripts/audit-fiscalite-pays.cjs` | F1 source officielle · F2 chiffre = phrase lue · F3 jamais « en dessous » · F4 année fiscale UK · F5 chaque pays · F6 pas de conversion · F7 écran · F8 5 langues · F9 sites fermés · F10 points pro | `--prouve` 11/11 |
| `scripts/audit-langues-pretes.cjs` | B1 la bascule ne s'ouvre que sur des langues complètes · B2 chaque langue offerte a toutes ses clés · B3 « la version française fait foi » | `--prouve` 3/3 |
| `scripts/bancs/international-ebay.cjs` | vendeur UK, compte eBay.co.uk : G1-G4 reçu en £, l'euro à part ; D1-D3 « Cette année » ; M1-M2 ; 390 / 1512, clair / sombre | — |
| audits ajustés | `audit-espace-ebay` M10 (l'onglet passe `recuEbayDuCompte(ref)`, qui rend `RECU_EBAY` en euros) ; `audit-politique-hotes` (liens officiels déclarés) | — |

Sur l'ancien code (`origin/claude/train-app-6-23dec`), les trois audits échouent (modules absents) ; les mutations prouvent
qu'ils jugent la règle.

## 5. Langues — la bascule est prête, PAS ouverte

Julien (23 déc.) : « tu fais toutes les langues que tu peux » ; condition transmise : ouvrir `CHOIX_LANGUE_OUVERT` « une fois les
5 langues complètes et vérifiées », « jamais à moitié traduite à l'écran ».

Mesuré le 23 déc. (`node scripts/audit-langues-pretes.cjs`) :
- clés : 32 412 en français, **0 manquante** en anglais, espagnol, italien, allemand ;
- mais **8 908 textes français encore en dur**, hors de `tr()` : 4 923 dans le JSX (156 fichiers), 3 915 dans les modules .js,
  70 dans des propriétés. Un vendeur anglais les lirait en français.

⇒ **la bascule reste fermée** (`CHOIX_LANGUE_OUVERT = false`) ; `audit-langues-pretes` B1 la refuse tant que le total n'est pas 0
(et `audit-langue-lancement`, `audit-pays` P5 la tiennent aussi). Le néerlandais, le portugais et les autres langues ne sont **pas
commencés** : une langue de plus = 32 412 textes à traduire plus les 8 908 restes, et B2 empêche une langue incomplète d'entrer
dans `LANGUES`.

**Pour ouvrir** (le jour où le total vaut 0) : passer `CHOIX_LANGUE_OUVERT` à `true` (src/i18n/index.js), mettre à jour la ligne §3
« International » de CLAUDE.md et les contrôles qui verrouillent le drapeau (`audit-langue-lancement` L1, `audit-pays` P5). **Au
lancement, la langue suit le navigateur de la personne** (`langueInitiale` : la langue du navigateur si elle est parmi les
langues offertes, sinon le français) **et se change dans Paramètres → Langue**.

CGV, CGU : en français (`public/legal/*.html`, `lang="fr"`) ; hors du français, l'accueil et la connexion disent, traduit,
« Documents légaux en français : la version française fait foi » (`legal.francaisFaitFoi`).

## 5 bis. Chaque e-mail dans la langue de celui qui le reçoit

Julien (23 déc.) : « tous les mails doivent être envoyés dans la langue de l'utilisateur ».

**Ce qui existait déjà** (mesuré) : les mots de tous les e-mails serveur sont dans `api/_lib/mail-textes.js` en cinq langues
(348 clés), chaque e-mail lit la langue du compte (`user_metadata.langue`, via `adresseDuCompte` / `session.js`) ; les 12 modèles
Supabase ET leurs sujets ont une branche par langue (`{{ if eq $l "en" }}…`, fabriqués par `scripts/modeles-email.cjs`).

**Le défaut trouvé** : la langue rangée sur le compte était la langue AFFICHÉE. Le choix étant caché (tout en français depuis le
18 déc.), l'inscription rangeait `fr` et l'app réécrivait `fr` à chaque démarrage : **un Italien recevait tout en français**.
Corrigé : `langueDesMails` (src/langueCompte.js) — choix ouvert ⇒ la langue choisie ; choix fermé ⇒ celle du navigateur, rangée
à l'inscription ; l'app ne réécrit la langue du compte que sur un choix ; inconnue ⇒ français. (Un compte déjà créé garde sa
langue rangée : rien n'est réécrit en base.)
**Le seul e-mail resté en français** : le préavis aux créateurs partenaires (22 déc.) — traduit (`part.*`, `mailPartenaire`).

| e-mail | module | langue |
|---|---|---|
| 12 modèles de compte (confirmation, code, mot de passe, alertes de sécurité) | Supabase, `docs/emails/supabase/` | compte (`.Data.langue`) |
| essai, bienvenue, relances d'essai, cycle d'abonnement, inscrits sans abonnement | `relances-essai`, `cycle-mails`, `mail-essai` | compte |
| rappel de prélèvement (Stripe) | `rappel-prelevement` | compte |
| preuve d'adresse, désinscription, suppression, effacement, clients partis | `compte.js`, `preuve-adresse`, `suppression-*`, `effacement-gratuits`, `clients-partis` | compte |
| nouvelle connexion | `appareil-nouveau` | compte |
| bilan de la semaine / du mois | `bilan-semaine-mail`, `bilan-mois` | compte |
| préavis partenaire | `partenaires-connect` → `ship-reminders` | compte (**corrigé**) |
| **facture Pro à l'acheteur** | `facture-pro` | **destination de la vente** (pays, Vinted du pays) ; le vendeur en repli |
| alertes d'exploitation (sonde des captures) | `sonde-captures` | Julien (français) |
| relances aux acheteurs | ce sont des messages Vinted / eBay, pas des e-mails | la langue de la conversation (inchangé) |

Supabase : **rien à recoller** pour la langue — les modèles du 18 déc. (`docs/emails/supabase/LISEZMOI.md`) portent déjà les
cinq langues et leurs sujets ; s'ils ne sont pas encore collés, c'est le geste déjà listé dans CLAUDE.md (« recoller les 12
modèles ET leurs sujets »). Méthode retenue : un modèle unique avec un bloc par langue selon `user_metadata.langue`
(`.Data.langue`), pas de SMTP à nous pour ces e-mails-là. Une nouvelle langue (nl, pt…) = une branche de plus dans
`scripts/modeles-email.cjs` + ses clés dans `mail-textes.js`, puis recoller.

Contrôle : `scripts/audit-mails-langue.cjs` (L1 règle, L2 inscription et alignement, L3 inventaire des 14 expéditeurs, L4 348
clés × 5 langues, L5 préavis exécuté dans les 5 langues, L6 12 modèles et sujets, L7 facture à l'acheteur) — `--prouve` 6/6.

## 5 ter. Banc rendu (`scripts/bancs/international-ebay.cjs`)
Vendeur GB, compte eBay.co.uk, 390 tactile et 1512, clair et sombre : **40 verts, 0 rouge** (captures regardées). eBay → Chiffres →
Par commande : 85,40 £ compté, la commande en euros « Autre devise (EUR) » à part, les frais inconnus à part ; Argent → Déclarer :
« Déclarer en Royaume-Uni », reçu eBay en GBP « au moins 85,40 £ », trading allowance (2026-27), reporting, TVA, liens gov.uk, « VRM
n'est pas un conseiller fiscal », aucune carte URSSAF. Défauts vus sur les captures et corrigés : « £GB » ⇒ « £ » (symbole court),
« Cette année (2 026) » ⇒ « (2026) ».
⚠️ **eBay est FERMÉ aux clients** dans la base (« Bientôt », 22 déc., `api/_lib/plateformes-ouvertes.js`) : seul Julien (propriétaire)
voit l'onglet eBay ; le banc le juge donc en propriétaire (`BANC_PROPRIETAIRE=1`). Tout le travail eBay international ne sera vu
des clients qu'à l'ouverture d'eBay (sa décision). Reste vu : « Frais eBay par vente » ne compte que les ventes en euros
(« Aucune vente eBay ce mois-ci » pour un compte en livres) ; « Déclarer en Royaume-Uni » (préposition, texte du 22 déc.).

## 6. Ce qui reste impossible, et pourquoi
- **Totaux multi-devises dans Ventes / Aujourd'hui / bilan** : il faudrait changer `ventesFaites` et son miroir serveur (la règle
  française) ; fait à part, dans Argent → Déclarer et l'onglet eBay seulement.
- **Vinted UK en livres** : `montantCommandeLu` écarte toute devise autre que l'euro (règle commune) ; à faire comme eBay, lot à part.
- **Seuils ES, BE, PT, AT, LU, IE, FI, GR, SK, LT, HR** : pages non lisibles ou hôtes fermés ; « pas trouvé », aucun chiffre.
- **Factures Pro hors de France** : décision du 11 nov. ; SdI (IT) et Verifactu (ES) l'interdisent en PDF.
- **Ouvrir les langues** : 8 908 textes en dur à passer par `tr()` (travail de plusieurs lots).
- **TVA de VRM pour un abonné étranger (OSS) et CGV relues** : bloquant avant d'encaisser un vendeur hors de France.

## Gestes de Julien
- Décider s'il autorise les hôtes `info.portaldasfinancas.gov.pt`, `www.bmf.gv.at`, `www.revenue.ie`, `www.vero.fi`, `www.aade.gr`,
  `www.financnasprava.sk`, `www.vmi.lt`, `www.porezna-uprava.gov.hr`, `pfi.public.lu` pour relire leurs seuils.
- Aucun autre geste : rien en base, aucune migration.
