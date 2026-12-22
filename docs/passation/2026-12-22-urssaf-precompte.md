# 22 déc. 2026 — Cotisations URSSAF prélevées par eBay (précompte), comptes PRO

Demande de Julien (22 déc.) : « sur eBay, on va avoir les prélèvements à la source à partir de janvier, pour
l'URSSAF. À ajouter dans VRM pour les comptes pro (pas pour les particuliers). Pro + particulier : "tu as payé ça
comme cotisation, mais attention, il reste ça à déclarer". Puis des statistiques. »

Branche `claude/urssaf-precompte-22dec`.

## 1. Les faits, vérifiés le 22 déc. 2026

⚠️ **Comment ils ont été lus.** Le réseau de cette session refuse `www.urssaf.fr`, `www.ebay.fr` et
`developer.ebay.com` (DNS refusé par le proxy). Les pages officielles ci-dessous ont donc été lues par les
EXTRAITS du moteur de recherche restreint à leurs domaines (`allowed_domains`), pas ouvertes en entier. Une
session qui a ces hôtes autorisés doit les relire une fois (surtout l'API Finances, §1.5).

| fait | état | source officielle |
|---|---|---|
| Les plateformes numériques prélèvent les cotisations des auto-entrepreneurs et les reversent à l'URSSAF, **généralisé au 1er janvier 2027** (pilote volontaire depuis le 1er oct. 2026 : Uber Eats, Wecasa, Extracadabra, Les Sherpas…). Base légale : LFSS 2026 ; pilote : décret n° 2026-488 du 10 juin 2026. | **confirmé** | urssaf.fr « auto-entrepreneur : bientôt le prélèvement à la source par les plateformes » (actualité, versions FR et EN) ; autoentrepreneur.urssaf.fr, même actualité ; URSSAF Bretagne, oct. 2026 ; fiche « Plateforme numérique — Présentation générale » (PDF urssaf.fr) |
| **eBay** prélève et déclare les cotisations « à compter du 1er janvier 2027 » pour les **micro-entrepreneurs résidant en France identifiés par l'URSSAF** ; c'est l'URSSAF qui désigne les vendeurs concernés et le taux. | **confirmé** | ebay.fr, aide « Obligations fiscales en France pour les vendeurs professionnels » (id=5199), et sa version ebay.com |
| Obligatoire ou au choix du vendeur ? Ce n'est pas une option : l'URSSAF désigne les vendeurs (affiliés auto-entrepreneur, en activité). | **confirmé** (pas d'option décrite) | mêmes pages |
| Assiette : **chiffre d'affaires éligible hors TVA**, frais de vente eBay compris (exemple d'eBay : 120 € TTC dont 20 € de TVA ⇒ 100 € ; à 12 % ⇒ 12 €). Taux : celui que l'URSSAF transmet (inchangé, peut varier d'un mois à l'autre). Pas un frais d'eBay. | **confirmé** | ebay.fr id=5199 ; urssaf.fr (taux inchangés, un taux par utilisateur) |
| Prélevé **à chaque versement**, pas à chaque vente ; chaque mois la plateforme déclare à l'URSSAF le CA du mois précédent et reverse ce qu'elle a prélevé. | **confirmé** | urssaf.fr (actualité, fiche présentation générale) |
| Remboursement le même mois : rien n'est prélevé dessus ; après prélèvement : correction transmise à l'URSSAF, qui rembourse (pas eBay). | **confirmé** | ebay.fr id=5199 |
| **Ce que le vendeur déclare encore lui-même** : le CA qui n'est PAS passé par un prélèvement — hors plateforme, sur une plateforme qui ne prélève pas encore, paiements en espèces (eBay : remise en main propre payée en espèces). Le mois d'arrivée sur une plateforme, il le déclare lui-même. Mois sans rien sur aucune plateforme : déclaration à zéro. | **confirmé** | autoentrepreneur.urssaf.fr, questions fréquentes ; urssaf.fr ; ebay.fr id=5199 |
| Le CA déclaré par la plateforme ne se redéclare pas. | **confirmé** | autoentrepreneur.urssaf.fr, questions fréquentes |
| Où le vendeur voit le prélèvement : **son espace autoentrepreneur.urssaf.fr** (détail des déclarations mensuelles de chaque plateforme : CA et cotisations prélevées). | **confirmé** | autoentrepreneur.urssaf.fr ; ebay.fr id=5199 (renvoie à cet espace) |
| La déclaration du vendeur devient mensuelle | **pas confirmé** (dit par des cabinets et blogs, pas lu sur une page officielle) | — |
| **Vinted Pro** prélève | ⚠️ **revu le 22 déc. (reprise)** : les **Conditions Pro de Vinted** (vinted.fr/pro-terms-and-conditions, version datée du 01-01-2027, lue par EXTRAIT du moteur de recherche, l'hôte vinted.fr étant refusé par le réseau) disent : « If you are a French micro-entrepreneur, Article L. 613-6-1 of the French Social Security Code requires us to deduct the social security contributions […] owed to URSSAF », déclaration mensuelle du CA à l'URSSAF, litiges gérés par l'URSSAF. **Confirmé par Vinted lui-même, mais pas encore construit** (voir §5) | vinted.fr/pro-terms-and-conditions (extrait) ; entreprendre.service-public.gouv.fr A18550 (calendrier, extrait) |
| Leboncoin, Vestiaire Collective | **pas confirmé** (aucune source) | — |
| Où le prélèvement apparaît chez eBay : rapport de paiement, **nom exact du champ de l'API Finances** (`getTransactions` / `getPayouts`, `feeType`…) | **pas confirmé** : aucune note de version 2026 de l'API Finances n'ajoute un type pour les cotisations françaises. Les seuls types de retenue documentés sont `INCOME_TAX_WITHHOLDING`, `TAX_DEDUCTION_AT_SOURCE`, `VAT_WITHHOLDING` (v1.11.0, exemples mexicains). | developer.ebay.com, FeeTypeEnum, notes de version (v1.18.0 → v1.19.1) |

### Conséquences pour VRM (ce qui est construit, et ce qui ne l'est pas)

- **Rien n'est construit sur Vinted Pro, Leboncoin, Vestiaire** : pas confirmé. Leurs ventes restent « à déclarer
  toi-même ».
- **Aucune lecture automatique dans l'API Finances d'eBay** : le nom du champ n'est pas confirmé, et deviner
  `TAX_DEDUCTION_AT_SOURCE` serait inventer (ce type existe déjà pour d'autres pays). Le jour où un vrai versement
  de 2027 montre la ligne, une session ajoute son nom à la règle (un seul endroit, `src/urssafPrecompte.js`) avec la
  réponse réelle en échantillon.
- **Le montant prélevé est donc LU par le vendeur dans son espace URSSAF** (le seul endroit officiel confirmé) et
  recopié dans VRM sur SON toucher (« Recopier depuis mon espace URSSAF » : CA déclaré par eBay, cotisations
  prélevées, par mois). VRM ne le calcule jamais (pas de taux × CA) ; pas recopié ⇒ « — ».
- ⚠️ L'assiette d'eBay (prix HT, **frais eBay compris**, daté par eBay au mois du versement) n'est pas le CA que VRM
  publie (prix de vente avant frais, daté à la commande). Les deux chiffres sont montrés **côte à côte**, jamais
  soustraits l'un de l'autre.

## 2. La règle (`src/urssafPrecompte.js`, pure, importée telle quelle par le serveur)

- Début : `DEBUT_PRECOMPTE = { eBay: '2027-01' }`. Avant : rien ne change.
- Le type du compte eBay est LU (`SellerBusinessType` : Commercial ⇒ `pro`, Private ⇒ `particulier`, registre
  `ebay_comptes`, `typesEbayDuRegistre`). Un compte particulier ⇒ ses ventes restent à déclarer, rien ne change.
- Par mois (`partageMois`), sur la ligne publiée `vinted_urssaf_mois` (qui porte désormais `ebay` : le CA par compte
  eBay, `{ ref: { n, ca } }`) :
  - **couvert** = CA (VRM) des comptes eBay **pro** du mois, seulement si le prélèvement d'eBay de ce mois est
    recopié ;
  - **à vérifier** = CA eBay d'un compte pro sans prélèvement recopié, ou d'un compte au type pas lu, ou sans
    détail par compte (ligne publiée avant ce lot) ;
  - **reste à déclarer** = total − couvert − à vérifier ; « au moins » dès qu'il y a de l'« à vérifier ».
  - Invariant (audit) : `reste + couvert + à vérifier = total`, au centime — rien n'est compté deux fois.
  - **Déjà payé par eBay** = les cotisations recopiées, ou `null` (« — »).
- `resteDePeriode` : la même chose sur les mois d'une échéance ; `previsionUrssaf` la prend en option
  (`precompte`) : le montant à recopier devient le reste, les cotisations estimées aussi.
- `statsPrecompte` : cotisations par mois, par plateforme, cumul de l'année, part du CA déjà couverte (« — » sans
  total), mois sans prélèvement recopié nommés.
- Registre « J'ai déclaré ce mois » : la déclaration notée porte `precompte` (couvert, à vérifier, reste, déjà payé)
  et le montant tapé est comparé au **reste**, pas au total.

## 3. Écran

Argent → Déclarer, carte URSSAF, **seulement si un compte eBay pro (ou au type pas lu) a vendu depuis janvier 2027**
ou si un prélèvement est recopié : « Déjà payé par eBay comme cotisations : X € », « Reste à déclarer toi-même :
Y € (autres sites, comptes particuliers, ventes hors précompte) », la part couverte, les cotisations par mois et le
cumul de l'année, et « Recopier depuis mon espace URSSAF ». Un compte particulier seul : la carte ne s'affiche pas.

## 4. Gestes de Julien

- En février 2027, ouvrir autoentrepreneur.urssaf.fr → détail des déclarations d'eBay de janvier, et recopier le
  CA et les cotisations dans VRM (Argent → Déclarer → « Recopier »).
- Envoyer à une session le relevé de paiement eBay d'un versement de janvier 2027 (ou la réponse
  `getTransactions`) : c'est ce qui permettra de lire le prélèvement tout seul.
- Autoriser `www.urssaf.fr`, `www.ebay.fr` et `developer.ebay.com` dans le réseau de la session pour relire les
  pages en entier.

## 5. Reprise du 22 déc. (après l'arrêt de l'agent)

- **Faits relus** (extraits des moteurs restreints à urssaf.fr, autoentrepreneur.urssaf.fr, ebay.fr,
  entreprendre.service-public.gouv.fr ; ces hôtes et vinted.fr restent refusés en lecture directe) : rien ne change pour eBay
  (1er janvier 2027, à chaque versement, CA HT frais eBay compris, ce qui reste à déclarer = hors plateforme / plateforme
  sans précompte / mois d'arrivée, déclaration à zéro si rien).
- **Vinted Pro : désormais CONFIRMÉ par ses Conditions Pro** (tableau §1). Pas construit dans ce lot : la règle (§2) partage
  le CA eBay PAR COMPTE grâce au détail `ebay` de `vinted_urssaf_mois` et au type lu du registre ; pour Vinted il faudrait
  le même détail par compte Vinted (la ligne ne porte que `par.Vinted`) et le type Pro lu du profil (`payload.user.business`,
  `typeCompteVinted`). Tant que ce n'est pas fait, les ventes Vinted Pro restent « à déclarer toi-même » — ce qui, à partir
  de janvier 2027, peut **sur-estimer** le reste pour un compte Vinted Pro : à faire avant la première échéance de février 2027.
- **Preuves** : `audit-urssaf-precompte` 35/35, rouge sur `origin/main` (module absent), 6 mutations tuées
  (`--mutation=double-compte|particulier|passu-zero|type-devine|avant-2027|periode-sans-averifier`) ; banc
  `urssaf-precompte` P1–P4 à 390 et 1512.

## 6. Vinted Pro comme eBay, badge, moment « compte pro détecté », liaison à l'entreprise (22 déc., soir)

Demande : « traite les comptes PRO Vinted exactement comme ceux d'eBay », puis « un compte pro est relié à une entreprise
saisie UNE fois ».

- **Détection** (`src/comptePro.js`) : Vinted = le profil capté (`payload.user.business`, `business_account`,
  `business_account_id`), la MÊME règle que `typeCompteVinted` d'App.jsx (l'audit vérifie le texte identique) ; eBay = le
  registre (type de l'API officielle). Champ absent ⇒ `null` (« pas su », ni pro ni particulier) ; jamais par le volume.
  Mesuré en lecture seule sur la vraie base (projection, rien recopié) : 17 profils `business:false`, 3 `true`, 2 sans le
  champ ; `ebay_comptes` : un compte, particulier. **Pour Julien c'est donc Vinted Pro qui compte.**
- **Précompte** (`src/urssafPrecompte.js`) : partage PAR PLATEFORME (eBay, Vinted, même début 2027-01) ; la ligne publiée
  porte maintenant `vinted { uid: { n, ca } }` (`compteVinted` posé par `ventesDeclarables`, miroir serveur refabriqué) ;
  « déjà payé » = somme des relevés LUS par plateforme (une plateforme pas recopiée ⇒ dit) ; serveur (rappel du 1er,
  bilan du mois) : profils projetés par `SELECT_PROFILS`, lecture ratée ⇒ « à vérifier ». Le relevé se recopie par
  plateforme (sélecteur). Leboncoin et Vestiaire : pas confirmés, refusés.
- **Badge « Pro »** (`src/natif/CompteV4.jsx`, `AvatarCompte`) : en bas à gauche de l'avatar (la marque du site reste à
  droite), pour un compte LU pro seulement, au-dessus de 22 px.
- **Moment** (`src/vu/MomentPro.jsx`) : une fois par compte (`vrm_comptes_pro.vus`, synchronisé), seulement si une entreprise
  est déjà saisie (sinon la feuille « Bravo » la fait saisir une fois ; jamais les deux) ; eBay sans entreprise : « Saisir
  mon entreprise ». Animation : avatar 320 ms, badge 260 ms à 360 ms, lignes à 60 ms d'écart, transform/opacité, ease-out
  forte ; mouvement réduit = fondus.
- **Liaison** (`src/comptesEntreprise.js`) : `vrm_comptes_pro.liens`, posé par SON toucher seul (`parToucher`), plusieurs
  comptes (Vinted et eBay) pour la même entreprise (la fiche « Ma facture », source unique). `chiffresEntreprise` /
  `caEntrepriseDuMois` : une vente d'un compte non relié n'entre jamais. Branché aujourd'hui : la ligne « Ventes de ton
  entreprise (comptes reliés) » de la carte précompte. **Pas encore branché (décision de Julien attendue)** : faire suivre
  ce filtre au CA déclaré, au seuil de TVA et aux factures Pro — aujourd'hui ils suivent « les comptes sélectionnés »
  (CLAUDE.md §5) ; les remplacer changerait ses totaux.
- **Preuves** : `audit-urssaf-precompte` 42/42, 8 mutations tuées (dont `vinted-oublie`, `pas-su-pro`) ;
  `audit-comptes-entreprise` 17/17, 6 mutations tuées ; bancs `urssaf-precompte` (P1–P6, Vinted pro / pas su, clair et
  sombre) et `moment-pro` (M1–M5, 390/1512, clair/sombre, mouvement réduit).
