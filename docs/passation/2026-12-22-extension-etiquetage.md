# 22 déc. 2026 — L'étiquetage du vendeur et l'offre Extension à 10 € (lot extension-etiquetage)

Branche `claude/extension-etiquetage-22dec` (pas fusionnée). Repris par une seconde session le 22 déc. (l'agent d'origine
a été arrêté avec un fichier non commité, `src/etiquetage/EcranEtiquetage.jsx` — commité tel quel).

## Ce que Julien a dit
- « On met l'étiquetage de la personne » : SON numéro (titre, description ou dernière photo), pour toutes les offres payantes.
- « L'offre à 10 € c'est vraiment que l'extension, et une toute petite partie de l'application : t'as l'impression des
  bordereaux, tu vois tes ventes mais t'as pas la somme, tu vois tes annonces. T'as pas le stock, le CRM… Pas Vestiaire,
  pas eBay pour 10 €. » Pas d'IA pour le début (aucun coût par utilisateur).
- « L'extension à 10 € […] il n'y aura pas le filigrane. »

## Ce qui est livré
| sujet | où | règle |
|---|---|---|
| N° du vendeur | `src/etiquetage/numeroVendeur.js` (pure) | reconnu dans le titre, la description, la dernière photo (ou « Toutes », de la dernière à la première) ; deux N° ⇒ question ; lecture douteuse ⇒ question ; saisie jamais écrasée ; doublon de SON N° ⇒ alerte |
| Rangement | `vrm_numeros_vendeur` (`{ "site:id": entrée }`), réglage `vrm_numero_vendeur` | champ À PART : jamais le pool des N° de VRM (§5) |
| Photo-étiquette | `decisionPhotoEtiquette`, extension `background.js` (Modifier) | retirée seulement si elle n'est QUE l'étiquette (sûr), jamais la première ni la seule, ordre gardé, relu chez Vinted ; SA confirmation la 1re fois ; **rien ne part tant que `EXT_CAPACITES.retirerphotoetiquette` n'existe pas** (`retraitPhotoSu`) |
| Où écrire le N° | réglage `ou` : VRM seulement (défaut), titre, description | par la modification existante, seul le champ choisi change, dans la limite de Vinted |
| Bordereaux | `src/ecrans/Impression.js`, écran Étiquetage « Imprimer N bordereaux » | imprimés À LA SUITE avec SON N° tamponné (ou celui de VRM, au choix) |
| Filigrane VRM | `filigranePermis` (`api/_lib/plan-regle.js`) | offres au-dessus de 10 € seulement |
| Offre 10 € dans l'app | `src/abonnement/offresApp.js` `ECRANS_BASE_EXTENSION`, `totauxPermis` | NETS : Ventes (sans total ni bénéfice), Annonces, Bordereaux, Étiquetage, Automatismes ; le reste en aperçu flouté ; Vinted seul (`regleVentes`) |
| IA | `iaEnLignePermis` · `iaAnnoncePermis` | jamais à 10 € ni à 9,99 (une plateforme) : AUCUNE IA, celle du navigateur comprise (décision de Julien, 22 déc.) ; l'IA du navigateur dans la création d'annonce = `toutes` / `illimite` seuls (`src/abonnement/iaAnnonceOffre.js`, porte de l'Atelier) ; la création manuelle reste entière |

## Preuves
- `node scripts/audit-numero-vendeur.cjs --mutation` : 44 contrôles, 20 mutations rougissent ; `audit-offres-serveur` suit
  (Ventes, Annonces, Bordereaux nets à l'Extension, le reste en aperçu).
- Banc `scripts/bancs/plans-solo-pro.cjs` (390/1512, mis à la règle) : l'offre Extension ouvre Ventes, Annonces, Bordereaux,
  Étiquetage ; Aujourd'hui reste en aperçu avec SA carte.

## À faire au train (geste d'une session, pas de Julien)
- **L'extension a changé** (`background.js` : retirer SEULEMENT la photo-étiquette) **sans monter la version** : au train,
  monter la version, ajouter `retirerphotoetiquette: '<version>'` à `EXT_CAPACITES` (sinon aucune photo n'est retirée,
  exprès), régénérer les zips.
- Les CGV (paragraphe de l'offre Extension) ont changé de texte : vérifier s'il faut une nouvelle date de CGV.

## Geste de Julien
- ✅ Décidé (22 déc.) : 9,99 € = sans IA, l'IA du navigateur comprise — fait (`iaAnnoncePermis`, audit P7–P10, mutations M21–M23).

## 23 déc. — la partie APP refaite sur la grille du train app 6 (branche `claude/etiquetage-app-23dec`)

La partie extension est passée au train ext 15 (#2413, 5.771.0 : `retirerPhoto`, `retirerphotoetiquette` dans EXT_CAPACITES,
la commande à distance). La partie app, bâtie sur l'ancienne grille (Extension = aperçu + base, filigrane fermé, `iaAnnoncePermis`),
faisait 16 conflits : elle est refaite sur `claude/train-app-6-23dec`, sans toucher aux offres du train (prix en ,99, CGV v4,
24,99 € fermé tant qu'eBay est « Bientôt ») :
- **aucune règle d'offre de plus** : l'étiquetage suit `droitsDuPlan(plan).numerosVrm` (`etiquetagePermis`, src/etiquetage/numeroVendeur.js :
  Gratuit non, 9,99 € et au-dessus oui, pas su non) ; l'IA de la lecture photo suit `iaPermise` par la porte unique de l'app
  (`iaPermiseParOffre`, src/iaNavigateur.js ← src/abonnement/porteIa.js) : fermée ⇒ le moteur d'image n'est pas appelé, seuls les
  moteurs de texte lisent, et la photo du N° n'est jamais retirée (l'écran le dit : « Lecture des photos · Sans IA ») ;
- **retiré de l'ancien lot** (la grille du train le décide déjà) : `etiquetageVendeurPermis`, `filigranePermis`, `creationAnnoncePermis`,
  `iaAnnoncePermis`, `iaEnLignePermis`, `src/abonnement/iaAnnonceOffre.js`, la porte de l'Atelier (déjà gardée par `apiModele`),
  `ECRANS_BASE_EXTENSION` / `totauxPermis` / la marge cachée de Ventes, les textes d'offres (offres2025, tarifs, CGV : inchangées,
  pas de nouvelle version), le filigrane fermé (`cleMarqueVendeur`, PhotosArticle) ;
- **gardé** : l'écran Étiquetage (menu Plus, `?tab=etiquetage`), SES N° rangés à part (`vrm_numero_vendeur`, `vrm_numeros_vendeur`,
  SYNC_KEYS), `item` dans `vrm_colis_aposter`, SON N° tamponné sur les bordereaux (Impression), « Quoi de neuf » ;
- `src/aDistance.js` (`retirerPhoto`) n'est PAS repris ici : il est au train ext 15. Tant que l'app ne connaît pas la capacité,
  `retraitPhotoSu()` est faux et rien ne part.

Preuves : `node scripts/audit-numero-vendeur.cjs --mutation` (37 verts, 19/19 mutations rouges, rouge sur le train d'avant : le lot
n'existe pas) ; banc `scripts/bancs/etiquetage-vendeur.cjs` (390 et 1512 px, 9,99 € sans IA et 19,99 € avec IA).
