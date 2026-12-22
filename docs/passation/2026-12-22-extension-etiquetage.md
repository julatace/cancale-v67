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
