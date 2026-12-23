# Concurrents de l'extension VRM — étude du 23 décembre 2026

Pour que l'offre **« Une plateforme » à 9,99 €** (une plateforme au choix, tout illimité, **sans IA**, sans CRM ni
Kops, 5 comptes Vinted au plus) soit irréprochable face aux autres extensions de revente.

**Ce qui fait foi pour VRM** : le code. La grille 9,99 / 19,99 / 24,99 € est sur la branche
`claude/train-app-6-23dec` (`api/_lib/plan-offres.js`, `LIMITES_OFFRES.extension` : `comptesVinted: 5`, tout `null`,
`app: 'complete'`, `numerosVrm`, `achatsRelies`, `filigrane` vrais, `plateformes: 'une'`, `ia: false`, `kops: false`,
`crm: false`) ; elle n'est **pas encore sur `main`** le 23 déc. (où l'offre s'appelle encore « Extension 10 € », Vinted
seul, app « essentiel »). La phrase de l'offre dit « Une plateforme au choix (**Vinted ; eBay bientôt**) ».

## Méthode et limites (à lire avant les tableaux)

- **bleam.app** a été lu directement (`curl`, texte extrait) le 23 déc. : accueil, Tarifs (`/fr/pricing`), pages de
  fonctions, Centre d'aide (installation, dépannage, captcha, ordinateur allumé, abonnement, mise à jour), Nouveautés
  (`/fr/changelog`), Sécurité (`/fr/security`), et ses articles comparatifs. La **Feuille de route** (`/fr/roadmap`) se
  remplit par JavaScript : son contenu n'a **pas** pu être lu (seuls les filtres « Prévu / En cours » apparaissent).
- **Tous les autres sites ont été refusés par le réseau de cette session** (vintex.app, dotb.io, vendoo.co,
  listperfectly.com, crosslist.com, chromewebstore.google.com, trustpilot.com, reddit.com, vintedcrm.com, friptadium.com,
  fripio.app…). Pour eux, seules les **recherches web** ont servi (extraits et résumés des moteurs) : chaque ligne porte
  son URL, et les chiffres qui se contredisent d'une source à l'autre sont dits comme tels. **Reddit et TikTok** :
  aucune discussion n'est remontée dans les recherches — rien n'en est rapporté.
- Beaucoup de sources sont **des concurrents qui comparent les autres** (blog de Bleam, de Redrip, de Vendoo, de
  Dresskare…). Elles sont marquées « source partisane ».
- **« Vinted Dash »** : aucun produit de ce nom trouvé (deux recherches). **« Resell Hub »** : plusieurs produits
  homonymes, aucun clairement identifié (voir §1.10). Rien n'est inventé pour eux.
- Aucune donnée de Julien ni de ses comptes dans ce document.

---

## 1. Les concurrents, un par un

### 1.1 Bleam (Cyad SAS) — le plus complet, et la référence de Julien (« comme Bleam », 20 nov.)

| | |
|---|---|
| **Prix** | Essentiel **17 €/mois** (1 compte Vinted) · Pro **32 €** (3 comptes) · Entreprise **60 €** (10 comptes) · Ultra **99 €** (tout + options) ; trimestriel jusqu'à −15 % (« dès 15 € ») ; compte en plus 2,40 €/mois, 1 € dès le 21e ; options : **Bleam Cloud 20 €/mois**, marketplace en plus (Leboncoin) 25 €, Nexus (IA) 25 €. Source : https://bleam.app/fr/pricing |
| **Essai** | **14 jours**, « rien n'est prélevé pendant l'essai », mais **une carte est demandée** ; un seul essai par compte. Source : https://bleam.app/fr/help/gestion-abonnement |
| **Essentiel (17 €) contient** | republication illimitée, messages aux favoris illimités, modèles d'annonces, bordereaux, sauvegarde d'annonces, publications programmées, connecteur IA (MCP), 1 compte. **Pas dans Essentiel** : commande auto des bordereaux, messages après-vente, messagerie centralisée, prénom et conditions dans les favoris, prix en lot, stock auto (Pro) ; négociation et réponses auto, suivi achats/ventes/bénéfices, factures, statistiques des favoris, cycle de vie (Entreprise). Source : https://bleam.app/fr/pricing |
| **Republication** | cocher puis lancer ou **planifier jusqu'à 30 jours** ; délai réglable (30 s à 30 min, changelog 6 oct.) ; au-delà d'environ **30 annonces/24 h**, propose d'étaler (« notre repère : pas plus de 30 annonces par jour et par compte ») ; Journal avec « Réessayer ». **Retouches de photos par IA « invisibles à l'œil nu mais grosses pour un algorithme »** pour que Vinted « n'y voie pas un doublon », cadre, recadrage, rotation, texte réécrit par IA. Sources : https://bleam.app/fr/republication-automatique , https://bleam.app/fr/changelog |
| **Favoris** | message à chaque nouveau favori, vérifié **toutes les 4 à 6 min**, offre jointe (« ne descend jamais sous la **moitié** du prix »), une fois par acheteur, jamais si déjà en conversation, délai avant envoi de quelques minutes à 7 jours, message de lot, règles heure/jour/prix (5 tranches), tests de variantes ; rattrapage des favoris reçus ordinateur éteint « dans la limite des notifications récentes de Vinted » ; pause affichée à la **limite Vinted (~20/h)**. Sources : https://bleam.app/fr/messages-favoris , https://bleam.app/fr/changelog |
| **Multi-comptes** | 1/3/10 comptes, jusqu'à 80 ; **un profil Chrome par compte** ; messagerie centralisée ; transfert d'annonces entre comptes. Source : https://bleam.app/fr/multi-comptes |
| **Multi-plateformes** | Vinted ou Leboncoin, les deux avec l'option à 25 € ; « article vendu masqué de l'autre côté ». Source : https://bleam.app/fr/pricing |
| **Autres** | appli iPhone/Android (pilotage, pas moteur), accès invités (11 déc.), pastille « faut-il booster ? », page « Vinted en ce moment », notification quand la session Vinted est déconnectée (6 nov.). Source : https://bleam.app/fr/changelog |
| **Installation** | Chrome Web Store → « Ajouter à Chrome » → bulle sur vinted.fr → connexion Bleam → le compte Vinted est détecté et lié. 5 étapes. Source : https://bleam.app/fr/help/installer-extension |
| **Protections annoncées** | « délais aléatoires », « limites de Vinted » ; captcha : automatisations en pause, guide pour le **provoquer** (envoyer un message, ou brouillon → Modifier → Sauver) puis le résoudre. **Bleam Cloud : un navigateur hébergé, « une IP résidentielle dédiée », « chaque compte … avec sa propre empreinte : pour Vinted, c'est un appareil à part »**. Sources : https://bleam.app/fr/help/debloquer-captcha , https://bleam.app/fr/blog/extension/extension-securisee , https://bleam.app/fr/blog/business/bleam-vs-redrip-comparatif-2026 |
| **Assistance** | bulle d'aide avec tickets, assistant « Léo », Discord, support@ ; sécurité : responsable nommé, accusé de réception sous 5 jours ouvrés. Sources : https://bleam.app/fr/help/depannage-republication , https://bleam.app/fr/security |
| **Engagements** | sans engagement ; **pause de 1 à 3 mois** au lieu de résilier ; **« votre prix est gelé »** si les prix montent. Sources : https://bleam.app/fr/pricing , https://bleam.app/fr/help/gestion-abonnement |
| **Notes** | Chrome Web Store 4,4 à 4,6 sur 24 à 37 avis selon la date, ~9 000 à 10 000 utilisateurs (résultats de recherche, https://chromewebstore.google.com/detail/bleam/dgdfoadgjpimkimgbnjdlcpbbdpdflig) ; Trustpilot 4,5–4,6 (https://fr.trustpilot.com/review/bleam.app). |
| **Plaintes vues** | (1) **essai qui se transforme en prélèvement de 60 € non remboursé** (l'utilisateur a vu l'e-mail trop tard) ; (2) **résiliation bloquée** par un bug (« sauvegarde infinie ») puis remboursement refusé ; (3) un avis sévère sans détail. Source : https://fr.trustpilot.com/review/bleam.app (extraits du moteur ; attention, les avis « Bleame » visent un autre produit). Dépannage officiel : Brave Shields ou un bloqueur de pub **arrêtent tout « sans aucun message d'erreur »** ; « une version en retard peut être coupée côté serveur ». Source : https://bleam.app/fr/help/depannage-automatisations |

### 1.2 Vintex

| | |
|---|---|
| **Prix** | **Non vérifié** : vintex.app inaccessible ici ; les comparatifs disent « plan gratuit permanent, seule la limite de republications change » (https://fripio.app/blog/comparatif-outils-vinted-2026, partisan) ; « 4,90 €/mois » dans un tableau ambigu (https://www.vinteer.io/blog/meilleur-outil-vinted) ; « non communiqué » (https://revendly.app/blog/meilleur-outil-vinted-2026). Essai sans carte (https://friptadium.com/blogs/actualites/vintex-avis-prix-outil-vinted). |
| **Fonctions** | republication **en lot lancée par le vendeur**, messages aux favoris (règles par jour, créneau, offre), négociation par paliers, réponses IA selon le forfait, messagerie des comptes liés, CA brut/net, pas de factures ; navigateur ouvert obligatoire ; téléphone : Orion (iPhone) ou Mises (Android). Source partisane : https://bleam.app/fr/blog/business/bleam-vs-vintex-comparatif-2026 |
| **Notes** | CWS 4,1 (78 avis) / 4,3 (47, fiche FR), ~7 000 utilisateurs. https://chromewebstore.google.com/detail/vintex-%E2%80%94-your-vinted-bot/ohdaaddjlklhoodndaldgapnojlaidop |
| **Plaintes vues** | **l'extension s'arrête de marcher**, liens de mise à jour en 404, erreurs à la republication, **le bouton Vintex disparaît de Vinted** ; **passage du gratuit à l'abonnement** mal vécu. Sources : https://chrome-stats.com/d/ohdaaddjlklhoodndaldgapnojlaidop/reviews?hl=en , https://extpose.com/ext/ohdaaddjlklhoodndaldgapnojlaidop |

### 1.3 Dotb (DoTB, Dotb Inc.)

| | |
|---|---|
| **Prix** | Hanger **6,99 € HT**, Closet AI **13,99 € HT**, Boutique AI **24,99 € HT** par mois (soit 8,39 / 16,79 / 29,99 € si 20 % de TVA s'appliquent — non vérifié) ; annuel disponible ; **comptes Vinted illimités** mais qui **partagent les limites du plan** (Hanger : 1 000 republications/mois selon une source tierce). **Essai 15 jours.** Sources : résultats de recherche sur https://dotb.io/ , https://dotb.io/features/vinted-ai , https://www.redrip.app/en/blog/dotb-vs-redrip/ (partisan) |
| **Fonctions** | republication, restock, offres et messages auto, agents IA (Closet/Boutique), éditeur photo IA, factures, stock, export CSV et Google Sheets (module), boîte de réception web ; s'arrête **quand l'ordinateur se met en veille** ; téléphone : Orion ou Yandex. Sources : https://friptadium.com/blogs/actualites/dotb-avis-prix-bot-vinted , https://bleam.app/fr/blog/business/bleam-vs-dotb-comparatif-2026 (partisan) |
| **Notes** | CWS 4,7 (82 avis), ~9 000 utilisateurs. https://chromewebstore.google.com/detail/dotb-automate-your-wardro/ancgmmmephcjikpmffmfinnlpamekedn |
| **Plaintes vues** | **suspensions de 24 h / bans Vinted** après usage ; **« impossible de délier le compte, support inexistant »** ; **après une montée d'offre, toujours « 0 republication restante »** ; le robot disparaît de la page après un rafraîchissement ; « Not working ». Sources : https://chrome-stats.com/d/ancgmmmephcjikpmffmfinnlpamekedn , https://chromewebstore.google.com/detail/dotb-automate-your-wardro/ancgmmmephcjikpmffmfinnlpamekedn/reviews |

### 1.4 Clemz

| | |
|---|---|
| **Prix** | **8,99 € à 24,99 €/mois**, **1 mois d'essai** (relevé du 8 oct. 2026 par un concurrent) ; une autre page du même concurrent cite un haut de gamme à 49,99 € remisé à 34,99 €. Sources : https://dresskare.com/blog-pages/blog-vendeur-pro-seconde-main/meilleur-outil-vinted-pro-2026-comparatif , https://dresskare.com/blog-pages/blog-vendeur-pro-seconde-main/alternatives-clemz-outils-vinted-surs (partisanes) |
| **Fonctions** | republication aux heures choisies (quota selon le plan), favoris (sauf premier plan), négociation par règles, réponses IA « à venir », factures pour Vinted Pro ; appareil allumé. Source partisane : https://bleam.app/fr/blog/business/bleam-vs-clemz-comparatif-2026 |
| **Assistance** | forum communautaire vint-aide.com animé par l'équipe. |
| **Plaintes vues** | **« connexion perdue avec Vinted »** sur les favoris, **8 annonces perdues pendant une republication** (récupérables depuis le tableau de bord), fils « Banni de Vinted à cause de Clemz ? », « Ban définitif », « Très déçu de Clemz » ; mobile : seulement Kiwi/Yandex. Campagne Vinted « restriction pour usage de bot » du **21 juillet 2026** : restriction de **24 h** (ni publier ni modifier), touche une partie des utilisateurs, et aussi des vendeurs manuels. Sources : https://www.vint-aide.com/t/perte-de-connexion-avec-vinted/4753 , https://www.vint-aide.com/t/annonces-perdues-a-cause-de-la-connexion-internet/4736 , https://www.vint-aide.com/t/banni-de-vinted-a-cause-de-clemz/1148 , https://www.vint-aide.com/t/campagne-restriction-pour-usage-de-bot-etat-des-lieux-21-07-2026/4490 |

### 1.5 Les autres extensions Vinted actives en 2026 (recherches « extension Vinted republication », « Vinted bot favoris », « Vinted auto repost »)

| outil | prix / essai (source) | ce qui compte |
|---|---|---|
| **Revendor** (ex-Vintedge, renommé le 1er sept. 2026) | Starter 12,99 €, Growth 29,99 €, Elite 59,99 €/mois ; essai 7 j sur Growth/Elite (https://friptadium.com/blogs/actualites/vintedge-avis-prix-outil-vinted) | agents (republication, favoris, négociation par paliers), multi-sites, cloud en bêta (https://bleam.app/fr/blog/business/comparatif-extensions-vinted-2026, partisan) |
| **Redrip** | gratuit permanent (50 republications/mois) puis 7 / 14 / 24 € TTC — ou 5,99 / 11,99 / 19,99 € selon une autre page du même site (https://www.redrip.app/blog/redrip-pour-vinted/ , https://www.redrip.app/en/blog/vinted-bot-best-tools-2026/) | Vinted, Leboncoin, eBay ; republication par créneaux, négociation au plancher par règles |
| **VintHelper** (Chrome et Firefox) | 14,99 à 59,99 €/mois, essai 14 j (une source) contre 4 à 10 $ (AlternativeTo) — **contradictoire** (https://www.suivivinted.fr/guides/logiciels-gestion-vinted , https://alternativeto.net/software/vinthelper-app/about/) | republication en lot planifiable 7 j, SKU |
| **VintedCRM** (extension) | extension seule **12,99 € HT/mois**, option 6,99 € HT avec le plan Pro (https://vintedcrm.com/tarifs/ via recherche) | gestion d'abord, republication/favoris en extension à part |
| **Fripio** | 7,99 à 49,99 €/mois ; entrée : 400 republications/mois et **15 messages aux favoris par jour** (https://fripio.app/pricing via recherche) | quotas |
| **V-Storm**, **Flogit**, **DressKare**, **Cassou**, **Rello**, **Autovint**, **Cockpit** | prix non trouvés ou non vérifiés | cités par https://bleam.app/fr/blog/business/comparatif-extensions-vinted-2026 et les recherches |
| **Disparues** | Vinted Relister et Vintup (« cette extension a cessé de fonctionner », renvoient vers l'appli Vindy), Relisted retirée du store le 20 avr. 2026, Vintmax retirée le 9 janv. 2025 (« aucun bouton n'est jamais apparu ») — https://chromewebstore.google.com/detail/vinted-relister/ghgllnooogmjjaolampnnidchlkjgfoo , https://chrome-stats.com/d/felcdbpcjdjlbkkaeddebijldkjaogae | une extension Vinted **meurt souvent** : la confiance se gagne sur la durée |

### 1.6 Vendoo (multi-plateformes, surtout États-Unis)

Prix par nombre de **nouvelles annonces par mois**, de ~8,99 $ à 149,99 $ ; essai 14 j (carte demandée selon certaines
sources, contesté). https://vendoo.co/pricing (via recherche), https://www.nifty.ai/post/vendoo-pricing (partisan).
**Plaintes** : **ne retire pas toujours l'annonce vendue ailleurs ⇒ doubles ventes et commandes à annuler** ;
« Vinted ne marche pas alors qu'ils le promettent, se déconnecte sans cesse ». https://www.trustpilot.com/review/vendoo.co ,
https://play.google.com/store/apps/details?id=co.vendoo.mobile&hl=en_GB

### 1.7 List Perfectly

29 $ (Simple) à 99 $+ (Pro Plus, retrait auto) par mois, **aucun essai**, pas de remise annuelle ; Vinted sur tous les
plans. https://listperfectly.com/selling/vinted-marketplace-supported-in-list-perfectly/ ,
https://www.nifty.ai/post/list-perfectly-pricing (partisan). Un comparatif 2026 dit que le retrait automatique échoue
chez Vendoo, List Perfectly et Crosslist : https://ecomaidaily.com/blog/vendoo-vs-list-perfectly-vs-crosslist/

### 1.8 Crosslist (et Crosslist Magic)

Crosslist : ~29,99 $ (Bronze) à 44,99 $ (Diamond) par mois, 30 publications gratuites, remboursement sous 3 jours
(https://crosslist.com/pricing via recherche, https://pricingsaas.com/companies/crosslist). Crosslist Magic : 7 jours
gratuits sans carte puis **9,99 $/mois**
(https://chrome.google.com/webstore/detail/crosslist-magic/lkjldebnppchfbcgbeelhpjplklnjfbk/reviews).

### 1.9 Vinted Dash
**Introuvable** (« Vinted Dash », « VintedDash », « VintDash » : aucun produit). Les plus proches : « Vinted Dashboard »
(script qui lit les e-mails Vinted vers Google Sheets, https://auto.vinteddashboard.workers.dev/), Cockpit, VintManager.

### 1.10 Resell Hub
**Non identifié avec certitude** : ResellerHub (eBay + Vinted, Royaume-Uni, https://resellerhub.app/), ResellHub
(ERP espagnol, https://resellhub.es/?lng=en), « ResellHub Crosslister » (Chrome Web Store), une communauté payante sur
Whop. Rien n'est rapporté sur leurs plaintes.

---

## 2. Tableau de synthèse (fonctions et prix publics, et VRM vérifié dans le code)

| | **VRM « Une plateforme »** | Bleam Essentiel | Dotb Hanger | Clemz | Vintex | Revendor Starter | Redrip |
|---|---|---|---|---|---|---|---|
| prix/mois | **9,99 €** TTC (99,99 €/an) | 17 € (15 € trim.) | 6,99 € HT | 8,99 € (entrée) | non vérifié (gratuit existe) | 12,99 € | 0 / 7 € |
| comptes Vinted | **5** | 1 | illimités, limites partagées | ? | ? | ? | ? |
| essai | 3 j (sans carte, si la 063 est appliquée) + Gratuit permanent (5 republ. + 10 favoris/mois) | 14 j, carte demandée | 15 j | 1 mois | gratuit | 7 j (Growth+) | gratuit permanent |
| republication illimitée | oui (plafond de sécurité 50/jour/compte) | oui | 1 000/mois (tiers) | quota | lot | ? | 50/mois gratuits |
| republication programmée | oui, **7 j**, une programmation par compte | oui, **30 j** | ? | heures choisies | ? | ? | créneaux |
| favoris auto + offre | oui (mode auto éteint par défaut), lot, variantes, statistiques | oui (prénom/conditions : Pro) | non (plan d'entrée) | non (1er plan) | oui | oui | oui |
| négociation / contre-offre par paliers | oui (`negotranches`) | Entreprise | plans IA | oui | oui | oui | oui |
| baisse de prix par règle / cycle de vie | oui (`baisseregle`, `cyclevie`) | Entreprise | ? | ? | non | ? | ? |
| après-vente (bordereau commandé, merci, avis) | oui (`apresvente`) | Pro | ? | ? | ? | ? | ? |
| stock auto | oui (`stockauto`) | Pro | restock | ? | ? | ? | ? |
| compta / URSSAF / bénéfice | **oui** (`app: 'complete'`) | Entreprise (60 €) | factures selon plan | Vinted Pro | CA seul | CA | ? |
| IA | **non** (par décision) | MCP | non | non | selon forfait | plans hauts | ? |
| ordinateur éteint (cloud) | **non** | +20 € | non | non | non | bêta | non |
| appli mobile | appli web installable + push ; extension via Orion | appli iOS/Android | Orion/Yandex | Kiwi/Yandex | Orion/Mises | Orion | appli web |
| Chrome Web Store / mise à jour seule | **non : zip, mode développeur** | oui | oui | oui | oui | oui | oui |
| sites Vinted | .fr .com .it .de (manifeste) | FR, BE, UK (Cloud) | ? | ? | ? | ? | ? |

Sources VRM (vérifiées le 23 déc.) : `vinted-sync-extension/manifest.json` (5.761.0, `content_scripts` sur
`*.vinted.fr`, `.com`, `.it`, `.de` seulement ; aucun `update_url`), `background.js` (`REPUB_PAR_JOUR = 50` l. 24339 ;
`atelierProgrammer` : « dans les 7 prochains jours » l. 34748 ; `offreFavoriDetail` remonte l'offre au plancher prix
mini / achat ; `PERMIS_VERIF_TTL_MS = 60000`), `src/App.jsx` `EXT_CAPACITES` (`stockauto`, `cyclevie`, `apresvente`,
`negotranches`, `lotfavoris`, `variantes`, `bordereauxunpdf`, `vacances`, `compterestreint`, `accordjetons`,
`publierprog`…), `src/favorisAuto.js` (garde-fous du mode auto), `api/_lib/essai-regle.js` (`ESSAI_JOURS = 3`),
`origin/claude/train-app-6-23dec:api/_lib/plan-offres.js` et `plan-regle.js` (`PLANS_ESSAI` inclut `extension`).
Les « ? » = non trouvé dans les sources publiques accessibles.

---

## 3. Écarts pour l'offre 9,99 €

### (a) Ce que les concurrents font et que VRM ne fait pas — classé par impact

| # | écart | qui le fait | permis par CLAUDE.md ? |
|---|---|---|---|
| A1 | **Installation en un clic depuis le Chrome Web Store, et mise à jour seule.** VRM s'installe par un zip, en mode développeur, et chaque correctif demande de remplacer le dossier dans CHAQUE Chrome (§9 « Installer l'extension… remplacer le dossier, ⟳ »). Pour un client qui paie 9,99 €, c'est la première impression ET la cause n°1 de « ça ne marche plus » chez les autres (A1 rejoint B1). | tous | **Permis** ; le zip Web Store existe (`public/VRM-extension-webstore.zip`, `docs/web-store/LISEZMOI.md`) ; **geste de Julien** (compte développeur 5 $). |
| A2 | **Sites Vinted hors .fr/.com/.it/.de** : vinted.be (Belgique francophone !), .es, .nl, .co.uk, .pt, .pl… Les `content_scripts` du manifeste ne les couvrent pas, alors que `background.js` (l. 42854) les cherche déjà dans les onglets. Un vendeur belge qui paie ne voit rien marcher. | Bleam (FR, BE, UK en Cloud ; guide « hors de France ») | **Permis** (l'argent reste en euros, §3 International ; .co.uk = livres, à écarter ou dire). |
| A3 | **Leboncoin (ou Vestiaire) comme « la » plateforme choisie à 9,99 €.** La phrase de l'offre dit « Vinted ; eBay bientôt » : un vendeur Leboncoin n'a pas d'offre à 9,99 €, alors que l'extension sait déjà faire Leboncoin et Vestiaire. Bleam vend Essentiel « Vinted **ou** Leboncoin ». | Bleam, Redrip, Revendor | **Permis** (§2.11 « chaque site a les mêmes gestes ») — **décision de Julien** : quelles plateformes sont choisissables à 9,99 €. |
| A4 | **Programmer plus loin et plusieurs fois** : VRM 7 jours, une programmation par compte ; Bleam 30 jours, plusieurs, avec un journal où l'on décale/annule et « Réessayer ». | Bleam, Redrip | **Permis** : c'est toujours lui qui choisit et lance (§3 Republication) ; ce n'est pas une republication « à l'aveugle ». |
| A5 | **Pause d'abonnement 1 à 3 mois** au lieu de résilier (saison creuse, vacances). Rien dans `src/abonnement/` ni `api/` (aucun `pause_collection`). | Bleam | **Permis** (Stripe le sait faire) — **décision de Julien** (prix, durée). |
| A6 | **Promesse « ton prix est gelé »** écrite sur la page des offres. VRM a un coupon de lancement −10 % à vie (`vrm_lancement_vie`) et « les abonnés d'avant ne sont jamais bridés », mais aucune phrase de gel de prix sur /tarifs ni dans les CGV (aucune occurrence trouvée). | Bleam | **Permis** — **décision de Julien** (c'est un engagement commercial). |
| A7 | **Guide « débloquer un captcha »** : VRM s'arrête et dit « Vinted demande une vérification : fais-la sur vinted.fr » (`capte.arrivee.refus.captcha`) sans dire **comment la faire apparaître** (le captcha n'est pas toujours visible). Bleam donne deux méthodes. | Bleam | **Permis** (texte d'aide, aucune action automatique). |
| A8 | **Diagnostic Brave Shields / bloqueur de pub** : chez Bleam c'est la première cause de panne « sans message d'erreur ». VRM cite Brave comme navigateur pris en charge mais ne détecte ni ne nomme ce cas (seul l'écran de connexion parle d'un bloqueur pour Cloudflare). | — (Bleam l'explique, ne le détecte pas) | **Permis**. |
| A9 | **Appli dans les stores** (iPhone/Android). VRM : appli web installable (`public/manifest.webmanifest`, `sw.js`) avec notifications, extension sur iPhone via Orion. | Bleam | Permis mais **effort très lourd** ; décision. |
| A10 | **Accès invités / équipe** (préparateur de colis). VRM : mode équipe « Bientôt » (016 non appliquée). | Bleam (11 déc.) | Permis, déjà en pause par décision (20 déc.) — hors 9,99 €. |
| — | **Tourner ordinateur éteint (cloud)**. | Bleam (+20 €), Revendor (bêta), V-Storm | ⛔ **Sous la forme de Bleam : refusé** (§3 « empreinte/IP par compte (Bleam Cloud) »). Un serveur sans IP ni empreinte maquillées agirait depuis un centre de données (ce que Bleam lui-même décrit comme « facile à repérer ») et sur l'infrastructure de Julien. **Ne pas proposer** ; VRM répond par « un ordinateur toujours allumé » (`src/aide/OrdinateurAllume.jsx`) et la veille rapide. |
| — | **Retouches de photos « anti-doublon » par IA** (micro-variations invisibles). | Bleam | ⛔ **Refusé** (§3 « photos anti-doublon », « Modifier les photos pour tromper »). Ne pas proposer. |
| — | **IA (réponses, négociation, MCP)**. | Bleam, Dotb, Vintex, Revendor | Exclue de 9,99 € **par décision** (offre sans IA) ; ailleurs seulement l'IA du navigateur (§2.9, 28 nov.). |
| — | Depop, Grailed, Etsy (Vendoo, List Perfectly, Crosslist, ResellHub) ; hausse de prix auto ; StockX | | ⛔ **Refusé le 28 nov.** Ne pas proposer. |

### (b) Les plaintes des clients des concurrents — VRM y est-il exposé ?

| # | plainte (source §1) | VRM exposé ? (vérifié dans le code) |
|---|---|---|
| B1 | **« L'extension ne marche plus », bouton disparu, mise à jour en 404** (Vintex, Vinted Bot, Dotb, extensions retirées) | **OUI, plus que les autres** : sans Web Store, un correctif n'arrive pas seul. Atténuations réelles : configuration à distance (`configdistante` 5.617), routes adaptatives (`routesadaptatives` 5.724), « Réparer » et rapport (`majdispo` 5.371), autodiagnostic (`autodiag`). → A1. |
| B2 | **Restriction Vinted 24 h « activité automatisée » / bans** (Clemz, Dotb ; campagne du 21 juil. 2026) | **Exposé comme tous**, mieux protégé que la plupart : arrêt au 1er captcha, pause sur tout 403/429, une requête à la fois, compte de l'onglet seul, 50 actions/h et 15 favoris/h par défaut, délais tirés au hasard ; compte restreint détecté ⇒ plus rien d'automatique jusqu'à la levée prouvée (`compterestreint` 5.553). **Point à trancher** : VRM permet **50 republications/jour/compte** (`REPUB_PAR_JOUR`, mesure de Julien avec Vintex, 29 oct.), quand Bleam conseille 30 et propose d'étaler. |
| B3 | **Annonces perdues pendant une republication** (Clemz : 8 annonces) | **Protégé** : ordre coffre → brouillon → suppression → mise en ligne (§3, « ne pas inverser ») ; l'ancienne n'est supprimée qu'après le brouillon ; sauvegarde horaire (`sauvegardeauto`). |
| B4 | **Essai devenu prélèvement non remboursé ; résiliation bloquée** (Bleam, Trustpilot) | **Peu exposé** : essai **sans carte** (rien ne peut être prélevé par surprise) si la 063 est appliquée ; résiliation par le portail Stripe (« Résiliable en 2 gestes »). Rétractation 14 j dans les CGV. À vérifier au lancement : que l'e-mail de fin d'essai part bien (`api/_lib/relances-essai.js`). |
| B5 | **« Support inexistant »** (Dotb) | **Exposé** : « Écrire au support » existe dans l'app (`src/demandeAide.js`, réponse par e-mail), aide en ligne (`src/aide/`), mais aucune **promesse de délai**, pas de chat ni de lien Discord sur /tarifs ou l'accueil (aucune occurrence trouvée). Le support repose sur une personne. |
| B6 | **Après une montée d'offre, l'extension dit toujours « 0 restant »** (Dotb) | **Peu exposé** : chaque geste payant est décidé par le serveur (`permisGeste`, route `permis`) ; seule la vérification d'affichage est gardée 60 s (`PERMIS_VERIF_TTL_MS`). |
| B7 | **Impossible de délier un compte** (Dotb) | **Peu exposé** : « Libérer cette place » (`src/abonnement/PlacesComptes.jsx`, migration 065) ; une place libérée est gelée 7 jours pour un autre compte (`GEL_PLACE_JOURS`) — à **dire** clairement avant le geste. |
| B8 | **Passage du gratuit au payant mal vécu** (Vintex) | **Partiellement** : le Gratuit existe (5 republications + 10 favoris/mois) et « les abonnés d'avant ne sont jamais bridés » ; mais les utilisateurs actuels de l'extension gratuite (zip) verront arriver des quotas : prévenir avant, une fois. |
| B9 | **Favoris non détectés** (vint-aide : 1 favori sur 15–20 dans les notifications) | **Exposé comme tous** (VRM lit aussi la cloche, `lirecloche`) ; non mesuré ici. |
| B10 | **Mobile limité** (Kiwi/Yandex/Orion) | Même situation (Orion sur iPhone, `VRM-Orion-dossier.zip`), compensée par l'appli web et ses notifications. |
| B11 | **Brave / bloqueur ⇒ arrêt silencieux** (Bleam) | **Probablement exposé** (non vérifié en conditions réelles) → A8. |
| B12 | **Doubles ventes faute de retrait ailleurs** (Vendoo, List Perfectly, Crosslist) | Hors 9,99 € (une plateforme) ; à 24,99 €, « retirée partout » seulement sur vente PROUVÉE et article sûr (§3, 9 déc.). |
| B13 | **Prix d'offre trop bas envoyé automatiquement** (risque implicite ; Bleam se borne à « la moitié du prix ») | **Protégé** : offre aux favoris remontée au plancher prix mini / achat + 10 % (`offreFavoriDetail`), contre-offre jamais sous le plancher, garde de prix (écart > 40 %, ×10/÷10 : confirmation à la main, blocage en auto, `gardeprix` 5.432). |

### (c) Ce que VRM fait mieux — phrases vraies et vérifiables pour la page des offres

Chaque phrase renvoie à ce qui la prouve. **Ne pas nommer les concurrents sur la page** (on peut le dire en comparaison
générique) ; les phrases marquées ⚠ dépendent d'un geste pas encore fait.

1. **« 5 comptes Vinted pour 9,99 € par mois. »** — `LIMITES_OFFRES.extension.comptesVinted: 5` (Bleam : 1 compte à 17 €).
2. **« Ta compta comprise : chiffre d'affaires à déclarer, URSSAF, bénéfice. »** — `app: 'complete'`, `achatsRelies: true` à 9,99 € (chez Bleam, à 60 €). ⚠ branche `train-app-6-23dec`, pas encore sur `main`.
3. **« Essai gratuit sans carte bancaire. Rien ne peut être prélevé par surprise. »** — `PLANS_ESSAI` inclut `extension`, `essais_sans_carte` (063). ⚠ la 063 n'est pas appliquée.
4. **« Une offre gratuite pour toujours : 5 republications et 10 messages aux favoris par mois. »** — `LIMITES_OFFRES.gratuit`.
5. **« Ton ancienne annonce n'est supprimée qu'une fois la nouvelle prête en brouillon. »** — ordre coffre → brouillon → suppression → mise en ligne (§3) ; sauvegarde horaire.
6. **« Aucune offre ne part sous ton prix mini (ou ton prix d'achat + 10 %). »** — `offreFavoriDetail`, `src/negociationPaliers.js`, `gardePrix`.
7. **« Au premier captcha, tout s'arrête et on te le dit. Compte restreint par Vinted : plus rien d'automatique jusqu'à la levée. »** — §3 garde-fous ; `compterestreint`.
8. **« Pas de photos trafiquées, pas de fausse empreinte : VRM agit dans TON navigateur, sur le compte de l'onglet, à un rythme tiré au hasard que tu règles. »** — §3 refus ; `garde`/`gardeStricte` ; cadence par compte (`vinted_cadence`).
9. **« Aucun jeton Vinted ne quitte ton navigateur sans ton accord. »** — `accordjetons` 5.706.
10. **« Tout est éteint par défaut : tu allumes ce que tu veux, compte par compte. »** — `AUTO_DEFAUT.actif: false`, réglages `vinted_bleam.comptes[uid]`.
11. **« Une montée d'offre marche tout de suite. »** — décision serveur par geste (`permisGeste`, 60 s au plus).
12. **« Après la vente : bordereau commandé, messages, demande d'avis, tous tes bordereaux dans un seul PDF. »** — `apresvente`, `bordereauxunpdf` (chez Bleam : Pro, 32 €).
13. **« Baisse de prix et cycle de vie, avec un plancher jamais franchi. »** — `baisseregle`, `cyclevie` (chez Bleam : Entreprise, 60 €).
14. **« Libère une place de compte quand tu veux. »** — `PlacesComptes.jsx` (dire le gel de 7 jours).

À **ne pas** écrire : « ordinateur éteint », « appli iPhone », « disponible sur le Chrome Web Store » (pas encore),
« Belgique / Espagne » (manifeste), « Leboncoin à 9,99 € » (pas dans la phrase de l'offre), « sans risque pour ton
compte » (personne ne peut le promettre ; CGU Vinted).

---

## 4. Chantiers proposés (courts, concrets)

| # | chantier | effort | décision de Julien ? |
|---|---|---|---|
| C1 | **Publier sur le Chrome Web Store** (non répertoriée d'abord), puis faire de « Ajouter à Chrome » le chemin d'installation de l'app et de l'aide ; garder le zip pour Orion. | Julien : 30 min + délai de revue Google ; session : 0,5 j (liens, textes, `audit-extension-zip`) | **Oui** (compte développeur, `docs/web-store/LISEZMOI.md`) |
| C2 | **Ajouter vinted.be, .es, .nl, .pt, .pl, .lu… aux `content_scripts` et `host_permissions`**, avec un banc qui ouvre chaque domaine ; .co.uk : écarté et dit (livres). | 1 j + bancs ; nouvelle version d'extension (et nouvelle revue Web Store) | Oui pour la liste des pays (et .co.uk) |
| C3 | **Choix de la plateforme à 9,99 € : ouvrir Leboncoin et Vestiaire** à côté de Vinted (la règle `plateformes: 'une'` existe déjà). | 1 à 2 j (choix rangé par le serveur, écrans, CGV, 5 langues, audits) | **Oui** |
| C4 | **Programmation de la republication : 30 jours, plusieurs à la fois**, liste « À venir » (décaler, annuler, réessayer). | 1,5 j (extension + panneau + bancs) | Non (même geste, plus loin) — à confirmer s'il tient à 7 j |
| C5 | **Aide « débloquer un captcha »** (les deux façons de le faire apparaître) **et « Brave / bloqueur de pub »** : une fiche d'aide + la phrase d'arrêt qui y renvoie ; détecter Brave (`navigator.brave`) pour le dire une fois. | 0,5 j | Non |
| C6 | **Pause d'abonnement 1–3 mois** (Stripe `pause_collection`), proposée dans la résiliation. | 1 j (webhook, état, CGV) | **Oui** |
| C7 | **Phrase « ton prix ne bouge pas tant que tu restes abonné »** sur /tarifs + CGV. | 0,2 j | **Oui** (engagement) |
| C8 | **Promesse de support écrite** (« réponse sous 48 h ouvrées par e-mail », ou le délai qu'il choisit) + lien Discord de la communauté sur /tarifs et dans l'aide. | 0,3 j | **Oui** (délai tenable par une personne) |
| C9 | **Prévenir une fois les utilisateurs actuels** de l'extension gratuite de l'arrivée des quotas du Gratuit (date, ce qui reste gratuit, l'offre à 9,99 €). | 0,3 j | Oui (date) |
| C10 | **Reprendre la page des offres** avec les phrases de §3(c), en retirant tout ce qui est marqué « à ne pas écrire ». | 0,5 j | Non |

**Ce qui demande une décision de Julien** : C1 (Web Store, son geste), C2 (pays), C3 (Leboncoin/Vestiaire à 9,99 €),
C6 (pause), C7 (gel de prix), C8 (délai de support), C9 (date) ; et deux points de §3 : garder **50 republications par
jour et par compte** (B2, sa mesure du 29 oct.) ou proposer d'étaler au-delà de 30 comme Bleam ; appliquer les
migrations **063/064** (sans elles, « essai sans carte » et les places de comptes ne tiennent pas).
**Refusés, à ne pas reproposer** : cloud avec IP/empreinte par compte, photos anti-doublon, maquillage `isTrusted`/CDP,
Depop/Grailed/Wallapop/Wethenew, StockX, hausse de prix auto.
