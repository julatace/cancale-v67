# eBay de A à Z : de l'inscription à la déclaration (1er janvier 2027)

Branche `claude/v24-ebay-compta`. Vendeur inventé, 15 commandes, particulier puis pro (`scripts/_vendeur-ebay-invente.cjs`).
Aucune donnée de production, extension pas touchée. « Marche » = contrôle vert rejoué aujourd'hui, sur un faux serveur aux formes d'eBay,
**jamais sur un vrai compte eBay**.

| étape | état | preuve |
|---|---|---|
| Inscription, offre, essai | marche | `inscription-parcours`, `audit-essai-trois-jours`, `audit-offres-routes` |
| Connexion, refus, retour, session finie | marche | `ebay-callback`, `audit-ebay-connexion`, `audit-ebay-sans-reconnexion` |
| Import des annonces et des ventes | marche | `ebay-import-reussite` |
| Publication | marche | `ebay-publication-complete` |
| Vente : en ligne, à envoyer, vendue | marche | `ebay-seul-parcours` (un rouge de navigation, plus bas) |
| Paiement, commande pas payée | marche | `ebay-paiements-fideles`, `audit-ebay-de-a-a-z` C2 |
| Bordereau, envoi, suivi, livraison | marche côté règles | `ebay-etiquette-verif`, `audit-ebay-livraison`, `audit-suivi-colis` ; écran `ebay-colis` rouge depuis avant |
| Retour, litige | pas prouvé à l'écran | routes vertes (`audit-ebay-route`) ; `ebay-apres-vente-*`, `ebay-litiges-24dec` rouges depuis avant |
| Remboursement total, annulation | marche : dans aucun total | `audit-ebay-de-a-a-z` C2 |
| Remboursement partiel | **corrigé** : à part dans son seul mois ; son montant n'est pas calculé | C1, D1, D2 |
| Frais et argent reçu | **corrigé** : frais retirés deux fois quand le dû est déjà net | A3, A5, G1 |
| Taxe collectée par eBay | **corrigé** : comptée en recette | A4 |
| CA au bon mois | **corrigé** : commandée le 31 décembre, payée le 2 janvier = janvier | A7, B1, B2, D3 |
| Devise étrangère | marche : à part et dite, jamais convertie | C1, `audit-ebay-devise` |
| Cotisations d'un vendeur sans Vinted | **corrigé** : « pas encore calculé » sans fin | banc `ebay-de-a-a-z` |
| Ventes pas comptées d'un mois passé | **corrigé** : « 580 € » sans rien dire ; maintenant « 3 ventes pas encore dedans » | banc, contrôle D |
| Cotisations prélevées par eBay (2027) | marche, sur une forme supposée | `urssaf-precompte`, `audit-urssaf-precompte` |
| Bénéfice | marche si le prix d'achat et la date de publication sont connus, sinon « — » | `argent-par-site` |
| Facture, registre, export | marche | `facture-pro`, `livre-registre`, `compta-export` |
| TVA | règles vertes, écran pas prouvé | `audit-tva-marge`, `audit-tva-clients` ; banc `tva-marge` rouge depuis avant |
| Seuils, DAC7 | **corrigé** : les ventes à part d'une année salissaient les autres | I1, I2, `dac7-comptes` |
| Déclaration de revenus | **corrigé** (même cause) : 2027 = 200 €, case 5KO, complet | I2, `audit-argent-choix` |

Chaque correction : rouge sur la base `20382aec`, vert après ; cinq mutations rouges (`audit-ebay-de-a-a-z --mutation`).

## Montant pas sûr, versements, dates (soir, après la réunion avec `claude/v23`)
- **Montant** : les montants de la commande doivent tomber juste (2 centimes). Sinon : « — », « montant pas sûr », hors des totaux et dit.
  Plus aucune lecture « au plus proche ». Prix des articles absent de la commande (eBay le donne toujours) : la formule écrite de §5 reste.
- **Versé chaque jour** : 85 versements, les derniers sont lus et comptés dans le bon mois (J1, J2 ; l'ancien ordre remet le rouge).
- **Date** : aucune date de versement par commande n'entre dans le CA eBay (règle en place depuis le 15 décembre : « jamais le virement eBay vers la
  banque »). Le jour du paiement ne remplace que le jour de la commande. §5 dit « au jour du versement » : les deux textes sont à accorder.

## Le port payé par l'acheteur
- **Livraison gérée par eBay** : décision écrite de Julien (§2.8), ni recette ni charge. Rien changé.
- **Port encaissé par le vendeur lui-même** (eBay le verse, le vendeur paie le transporteur) : VRM le retire aussi du CA. La règle trouvée :
  un port facturé au client entre dans le CA, sauf débours (article 267, II, 2° du CGI : dépense faite au nom et pour le compte du client,
  remboursée au montant exact, justifiée). Un forfait n'est pas un débours. Lue en extraits seulement (fiche Urssaf PPN-FP-03, questions
  parlementaires 14045 et 14780) : pages bloquées d'ici, existence d'une réponse ministérielle pas vérifiée. **Calcul pas changé.**
  eBay dit qui fournit l'étiquette (`shippingLabelProvidedBy`, lu par `api/_lib/ebay-a-expedier.js`) : de quoi distinguer les deux cas.

## À faire au prochain train d'extension
L'extension garde l'ancienne copie des règles (`background.js`, `vrm-regles-achat.js`, `vrm-gestion-regles.js`) : elle peut afficher un autre
reçu que l'app. `audit-gestion-egalite` est **rouge sur cette branche pour cette raison** (vert avant) : refabriquer la copie, nouvelle version.

## Pas confirmé
Les pages urssaf, impots, service-public et eBay sont bloquées par le réseau d'ici : lecture d'extraits de recherche seulement.
- Confirmé par ces extraits : CA = montant encaissé, commissions comprises ; prélèvement par les plateformes au 1er janvier 2027 ;
  plafond 203 100 € ; TVA 85 000 / 93 500 € ; DAC7 30 ventes ou plus de 2 000 € ; taux 12,3 % + 0,1 % pour **2026**.
- Taux et seuils de TVA propres à **2027** : pas trouvés.
- Sens exact de `totalDueSeller` chez eBay (net ou brut de frais) : sources contradictoires. VRM ne devine plus (voir plus haut).
  Une vraie commande eBay dira si des montants restent « pas sûrs ».
- Nom du champ du prélèvement dans l'API Finances d'eBay.
- Date : VRM prend le jour du paiement de l'acheteur, eBay prélève au versement. Les deux peuvent tomber dans deux mois différents.

## Suite (branche `claude/v25-ebay-ecrans`) : les écrans prouvés, les 15 bancs rouges triés
Vendeur inventé, 390 et 1512 px, captures regardées : banc `ebay-apres-vente-vendeur` (colis, retours, litiges, TVA sur marge), total compté à la main.

**Défauts d'app, corrigés** (chaque contrôle rouge sur la version d'avant, vert après) :
| défaut | preuve |
|---|---|
| Facture, TVA sur marge, notification, statistiques : le prix d'une vente eBay **avant** la remise du vendeur (TVA 18,33 € au lieu de 15,00 €). Règle commune `src/ebay/prixLigne.js` ; remise pas attribuable ⇒ « pas su » | `audit-ebay-prix-remise --mutation` |
| TVA sur marge : sur aucun écran du téléphone | `ebay-apres-vente-vendeur` T |
| Un retour livré disait encore « En route », et comptait en route | même banc, R |
| À l'ordinateur, « Le premier part avant le 12 » alors qu'un colis était en retard | même banc, E |
| « Bon de retour » d'une vente Pro (demande du 11 nov.) : plus visible nulle part ; remis dans la fiche de la vente | `facture-vente-pro` |
| Fiche d'une vente eBay : douane, point relais, étiquette, authentificateur absents | `ebay-colis`, `international-ebay` |
| Publier sur eBay : un prix tapé était redemandé ; le récapitulatif perdait le N° | `ebay-comptes` |
| « Relier » coupé en trois lignes au téléphone | `ebay-comptes` |
| À 9,99 €, l'aperçu de SA règle de N° restait « pas su » et menait à un écran fermé | `essentiel-leger` |

**Bancs périmés, portés sur la décision en vigueur (citée dans le banc)** : `tva-marge`, `ebay-chiffres`, `ebay-apres-vente-journee`, `ebay-apres-vente-ecran`,
`ebay-seul-parcours`, `ebay-connexion-belle`, `ebay-argent-vente`, `ebay-litiges-24dec`, `suivi-urssaf`, `declarer-guide`, `frais-carte`.

**L'onglet eBay avant la liaison** : pas un défaut. Deux décisions plus récentes que « site prouvé » (23 déc.) : 24 déc., la barre suit les sites de
l'offre lue ; 27 déc., le propriétaire voit eBay dès qu'il lui est ouvert (`src/navigation/espaces.js`, `sitesBarreOffre`). Un client sans offre lue
ni compte relié ne voit pas d'onglet eBay (contrôle P0).

**À savoir** :
- La définition du prix après remise (`discountedLineItemCost`) n'a pas pu être relue chez eBay (site bloqué d'ici) ; l'app l'appliquait déjà au bénéfice.
- **Tranché le 2 janv. : UN seul nombre.** L'onglet « À expédier » dit 2, comme la tête, la liste et Aujourd'hui. La commande dont l'acheteur
  demande l'annulation sort du nombre et garde SA ligne sous la liste (« 1 annulation demandée · réponds avant d'envoyer », « Répondre » ⇒
  eBay → À traiter), au téléphone comme à l'ordinateur (`groupeAnnul`, `src/natif/ecrans/Ventes.jsx`). La règle reste `colisEbay().nePasPoster` ;
  l'ancienne carte « Ne poste pas ce colis eBay » de Ventes est remplacée par cette ligne. Banc `ebay-apres-vente-vendeur` (N) : rouge avant, vert après.
  Le widget, la notification du matin et Aujourd'hui avaient déjà cette règle ; l'extension n'a aucune liste eBay « à expédier ».
- `facture-acheteur-pro-bouton` (14 rouges) : banc périmé, porté (110 verts). Il touchait DE FORCE sous « Compte pro détecté », cherchait sous
  « Terminées » des ventes payées pas parties, et la facture du téléphone sur la fiche (elle est derrière « ⋯ », maquette du 9 déc.). Le clic forcé
  est retiré. C6 : 44 px au doigt, 36 px à la souris (densité de l'ordinateur). Un vrai défaut trouvé et corrigé : « New Balancext-6 · 40 » (A0).
- `retours-vente-suivi` : déjà vert sur claude/v25 (44).
- (2 janv.) `ebay-telephone` E2 et E6 CORRIGÉS : au téléphone le nom et la ligne d’un retour passent à la ligne ; « Répondre à un retour… » n’apparaît qu’une fois la liste du dessus lue ou refusée (20 s au plus), l’attente a la taille des vraies rangées. Avant : 488 → 181 → 425 px ; après : posé une fois. Banc 113/0.
- (2 janv., suite) Banc `retours-place-tenue` (390 et 1512) : 13 rouges avant, 34/0 après (6 passages de suite). Sous des retours, plus de tableau vide ni d’« Aucune vente ici » ; « Aucun retour ni litige. » seulement si ventes, retours et litiges sont LUS et à zéro (`src/ventes/cartesRetours.js`). L’attente tient jusqu’aux cartes et garde la place des filtres s’il y en avait la dernière fois sur cet appareil (`vrm_retours_filtres_ebay`) : à la toute première visite avec plusieurs étapes, la liste descend encore de 52 px au téléphone (44 à l’ordinateur). Avant de dire « aucun », l’onglet lit la route `litiges` (réclamations, paiements, cas : un appel par compte eBay relié, gardé 10 min, seulement si tout le reste est lu et à zéro ; `src/ventes/litigesEbayVides.jsx`) : un litige ouvert est montré et s’ouvre, pas lu ⇒ « Pas lu » et « Réessayer ». Banc : 8 rouges avant, 50/0 après. **(v26, 2 janv.)** La lecture part maintenant à l’ouverture de Commandes ou Ventes (un appel par compte relié, 10 min) et `avecLitiges` donne le MÊME nombre depuis tous les onglets : retours + commandes en litige qu’aucun retour ne porte ; litiges pas lus ⇒ aucun nombre. Le litige compté est montré sous les cartes. Droit refusé par eBay (`src/ebay/gesteReconnecter.js`) ⇒ « Reconnecter eBay », qui ouvre les comptes eBay ; autre échec ⇒ « Réessayer ». Banc retours-place-tenue : 21 rouges avant, 86/0 après. Limite : une commande en route ET en litige compte dans les deux cases.
- TVA sur marge d'une vente envoyée hors de l'Union européenne : VRM la compte comme les autres. Pas vérifié sur une source officielle.
- `scripts/bancs/ebay-parcours.mjs` s'arrête sur `relireCommandesCompte` absent de son bac à sable : banc ancien, hors des 15, pas réparé.

**Passage final (2 janv., même construction)** : les 15 bancs verts (`suivi-urssaf` : un délai dépassé à 1512 quand trois bancs tournent ensemble, vert seul),
`frais-carte` complet 92, `ebay-apres-vente-vendeur` vert, `audit-ebay-sans-vinted` vert. `audit-coherence` ne conclut rien ici (historique de `main` absent).
Rouges **avant et après**, hors des 15, pas triés : `facture-acheteur-pro-bouton` (14), `retours-vente-suivi` (18).
L'extension n'est pas touchée ; `audit-gestion-egalite` est vert : ses copies suivent les règles de l'app.
