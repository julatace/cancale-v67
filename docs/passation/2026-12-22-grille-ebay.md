# eBay au niveau de Vinted — la grille (22 déc. 2026, `claude/ebay-niveau-22dec`)

Contexte : VRM se lance **avec Vinted seul** (`2026-12-22-conversation-B-video.md`, branche `claude/vinted-seul-22dec`,
règle `api/_lib/plateformes-ouvertes.js`). Julien garde les quatre sites ; eBay ne s'ouvrira aux clients que
quand il sera **aussi bon que Vinted**. Cette grille dit, pour chaque geste et chaque information de Vinted,
où en est eBay. Elle sert à décider le jour où l'on ajoutera `'ebay'` à `PLATEFORMES_POUR_TOUS`.

**Différence de nature** : Vinted passe par l'extension (le navigateur de Julien, la page vinted.fr) ; eBay passe
par **l'API officielle d'eBay**, côté serveur (`api/ebay.js` + `api/_lib/ebay-*.js`, jeton OAuth du vendeur rangé
côté serveur). L'extension n'est pas nécessaire pour eBay (décision du 10 déc., `2026-12-10-ebay-onglet.md`) ;
elle ne sert qu'à **récupérer** une étiquette eBay déjà payée (`etiquetteebay`, 5.538).

Règles tenues partout (vérifiées par les audits cités) : §2.8 (l'acheteur paie le bordereau ; VRM n'achète jamais
d'étiquette, ne pose jamais « livraison gratuite » — `livraisonDe`, `audit-ebay-livraison`, `audit-ebay-parite` W8) ;
identité par SKU `VRM-{n°}` ou n° d'objet / n° de commande, jamais le titre (`numEbayLu`, `numDeSkuEbay`,
`audit-ebay-parite` C : 50 annonces au même titre) ; automatismes éteints par défaut, plancher prix mini / achat +
10 % (`api/_lib/ebay-automatismes.js`, `audit-ebay-automatismes`) ; acceptation d'offre = seuil natif d'eBay
seulement (`audit-offres-auto` §5).

Légende : **fait** · **partiel** (existe, mais pas sur la même carte / le même état que Vinted, ou une partie
manque) · **absent** (faisable, pas fait) · **impossible** (eBay ne le donne pas, ou refusé par une règle).

## 1. Les informations

| information (Vinted) | eBay | où (eBay) | remarque |
|---|---|---|---|
| Annonces en ligne (titre, photo, prix, N°) | fait | `api/ebay.js` (GetMyeBaySelling → `ebay_listings`), `src/ecrans/AnnoncesEgalite.jsx`, `src/ebayParite.js` | heure de lecture en millisecondes lue par `tsCapture` (défaut du 1er déc.) |
| « En ligne » / « à confirmer » (> 24 h) | fait | `src/ebayPariteVentes.js` `tsCapture`, `<enligne-regle>` | |
| Annonce retirée (terminée sans vente) | fait | `ebay_inactives`, `inactivesEnAnnonces` | |
| Annonce vendue (prouvée) | fait | `venduesEnAnnonces` (commande ENGAGÉE, `commandeEbayEngagee`) | jamais déduite d'une absence |
| Masquée par le site (`is_hidden`) | impossible | — | eBay n'a pas d'annonce masquée ; l'équivalent réversible est « en rupture » (quantité 0, `api/_lib/ebay-pause.js`) |
| Vues | fait | `ebay_listings.vues` (`HitCount`) | |
| Favoris : nombre | fait | `WatchCount` → `observateurs` | |
| Favoris : QUI | impossible | — | eBay ne donne que le nombre d'observateurs |
| Ventes : liste, date, acheteur | fait | `api/_lib/ebay-relecture.js` (Fulfillment `getOrders`) → `ebay_orders`, `src/ecrans/VentesToutes.jsx` | |
| Ventes : état (« À envoyer », « En route », « Vendue », annulée) | fait | `etatVenteEbayLigne`, `api/_lib/ebay-etat-commande.js`, `src/ebay/ventesEtats.js` | |
| Ventes : montant reçu (frais retirés, port retiré) | fait | `montantRecuEbay` (`api/_lib/ventes-regle.js`), `argentVenteEbayLigne` | frais pas lus / autre devise ⇒ « — » + raison |
| Même montant sur « À envoyer » / « En route » que sur « Toutes » | **corrigé le 22 déc.** (était partiel) | `src/ecrans/Comptabilite.jsx` `argentEbayColis` | voir §3 |
| Fiche de vente : « Vendu » / « Pour toi » | **corrigé le 22 déc.** (était partiel) | `detailEbayNatif`, `src/natif/ecrans/Ventes.jsx` | « Vendu » disait le reçu ; « En route » disait « Pour toi — » |
| Date limite d'envoi | fait | `delaiEnvoiEbay` (date LUE chez eBay) | pas lue ⇒ « — », jamais estimée |
| Suivi du colis | fait | `shipping_fulfillment` (`api/_lib/ebay-livraison.js`, `ebay-tout.js`) | |
| Code de retrait / point relais | impossible | — | pas de dépôt en point relais par code chez eBay (étiquette prépayée) |
| Messages (fils, non lus) | fait | `GetMemberMessages` (`api/_lib/ebay-gestion.js`, `ebay-veille.js`), `src/ecrans/FilsTous.jsx`, `api/_lib/ebay-messages-nonlus.js` | |
| Offres reçues | fait | `BestOffer` (`ebay-gestion.js`), `src/ebayOffresVue.js` | |
| Achats (comme acheteur) | fait | `GetMyeBayBuying` (`api/_lib/ebay-achats.js`), `src/ecrans/Achats.jsx` | prix d'achat du REÇU par identité (`src/prixAchatRecu.js`) |
| Retours, annulations, litiges | fait | Post-Order (`api/_lib/ebay-apres-vente.js`, `ebay-retour-controle.js`, `ebay-impayes-frais.js`) | |
| Avis (évaluations) | partiel | `LeaveFeedback` (`ebay-gestion.js`, `ebay-crm.js`) | laisser un avis : fait ; la note du compte dans « Santé des comptes » : non vérifiée ici |
| Argent : versements | fait | Finances `getPayouts` / `getTransactions` (`api/_lib/ebay-paiements.js`) | |
| Compta : CA daté au versement | fait | `ventesDeclarables`, `montantRecuEbay` | |
| Bénéfice (vente − achat, par identité) | fait | `ventesAutresBenefice` | |
| Stock « À ranger » | fait | `src/stockARanger.js` (annonces actuelles, tous sites) | |
| Notifications (vendu tout de suite) | fait | `api/_lib/ebay-temps-reel.js`, allumé par défaut (18 déc.) | forme réelle d'une notification reçue encore NON MESURÉE |
| Widget iPhone, rappel du matin | fait | `api/widget.js`, `api/ship-reminders.js` | |
| Santé du compte (captcha, 403, prudence) | impossible / sans objet | — | API officielle : quota (429, Trading 518) dit en clair (`reason:'quota'`) ; jeton expiré ⇒ « Reconnecter » (`src/agir/Agir.jsx` `ebay-expire`) |

## 2. Les gestes

| geste (Vinted) | eBay | où (eBay) | remarque |
|---|---|---|---|
| Publier une annonce | fait | `AddFixedPriceItem` (`api/ebay.js`, `ebay-parametres.js`, `ebay-photo.js`), `src/ebay/RecapPublierEbay.jsx` | livraison gérée ou SES règles, jamais « gratuite » |
| Publier depuis une annonce Vinted | fait | `api/_lib/ebay-vinted-auto.js`, `src/ebay/vintedVersEbay.js` | |
| Modifier (prix, titre, description, photos) | fait | `ReviseFixedPriceItem` (`ebay-gestion.js`) ; prix partout (`prixSites`) | |
| Changer le prix depuis Annonces | fait | `prixSites` | |
| Baisse de prix par règle | fait (éteinte) | `api/_lib/ebay-automatismes.js` | plancher prix mini / achat + 10 % |
| Republier (remettre une annonce à neuf) | fait | `RelistFixedPriceItem` (`api/_lib/ebay-relance.js`, `remettreSurEbay`) | sur SON clic, frais dits |
| Supprimer / terminer | fait | `EndFixedPriceItem`, `terminerSurEbay` | SA confirmation |
| Masquer (réversible) | partiel | `api/_lib/ebay-pause.js` (quantité 0 si « en rupture » vérifié, sinon fin) | pas de vrai « masquer » chez eBay |
| Vendue ailleurs ⇒ retirée partout | fait | `api/_lib/ebay-retrait-serveur.js`, `ebay-encore-serveur.js` | pas sûr ⇒ rien d'auto, dit |
| Accepter une offre automatiquement | fait (seuil natif) | `BestOfferAutoAcceptPrice` | VRM n'appelle aucune route d'acceptation (`audit-offres-auto` §5) |
| Accepter / refuser / contre-offre à la main | fait | `RespondToBestOffer` (`ebay-gestion.js`) | |
| Contre-offre automatique | fait (éteinte) | `ebay-automatismes.js` (Action Counter seule) | |
| Offre aux favoris | fait (éteinte) | `send_offer_to_interested_buyers` (`api/_lib/ebay-offre.js`) | |
| Message aux favoris | impossible | — | eBay ne dit pas qui observe ; l'offre aux observateurs est le geste d'eBay |
| Répondre à un message | fait | `AddMemberMessageRTQ` (`api/ebay.js`) | |
| Bordereau : obtenir et imprimer | fait | étiquette prépayée d'eBay par e-mail (`email_bordebay_`) ou récupérée par l'extension (`ebay_label_`) | jamais achetée (§2.8) |
| Acheter une étiquette | impossible (refusé) | — | §2.8 ; K14 gelé |
| Marquer expédié / poser le suivi | fait | `shipping_fulfillment` | |
| Promouvoir (booster) | fait | `api/_lib/ebay-pub.js`, `ebay-marketing.js` | |
| Mode vacances | fait | `api/_lib/ebay-vacances.js` | |
| Laisser un avis | fait | `LeaveFeedback` | |
| Relier vente ↔ achat (bénéfice) | fait | `achatAutreSiteDe` (par N° / n° d'objet) | SON clic relie |
| Numéro de rangement | fait | SKU `VRM-{n°}` ; un « 230 » d'avant la coupure = l'ancienne paire (`numeroExterne`) | |
| Agir depuis l'app sans extension | fait | API serveur ; jeton expiré ⇒ « Reconnecter » | la porte `peutAgir` d'extension ne s'applique pas |

## 3. Ce qui a été corrigé le 22 déc.

**Le même article, deux montants.** Une vente eBay à poster (150 € d'articles, 9 € de port payés par l'acheteur,
19,50 € de frais) disait **130,50 €** dans Ventes → « Toutes » (la règle de la compta, `montantRecuEbay`) mais
**150,00 €** dans « À envoyer » et « En route » (`prixVenteEbay` lisait `priceSubtotal`, le brut) ; écart noté le
1er déc. (`2026-12-01-ebay-parite.md` §2) et laissé depuis. La fiche ouverte disait « Vendu 130,50 € · Pour toi
130,50 € » (le reçu deux fois) ; sur « En route », « Pour toi — ».

Maintenant (`src/ecrans/Comptabilite.jsx` `argentEbayColis`, qui appelle `argentVenteEbayLigne` de
`src/ebayPariteVentes.js` avec `montantRecuEbay`) : la rangée dit le reçu sur les trois onglets ; frais pas lus ou
autre devise ⇒ rien (« Montant pas encore lu »), jamais le brut ; la fiche dit « Vendu 150,00 € » (les articles,
en euros seulement) et « Pour toi 130,50 € », aussi sur « En route » (`src/natif/ecrans/Ventes.jsx` : le détail du
site d'abord quand il en porte un ; Vinted n'en porte pas sur « En route » ⇒ inchangé).

Preuve : banc `scripts/bancs/ebay-parite.cjs` V3 (390 tactile et 1512, clair et sombre), rouge sur le build
d'avant, vert après (voir le rapport de la session).

## 4. Ce qui reste avant d'ouvrir eBay aux clients

1. **Mesurer la forme réelle d'une notification eBay reçue** (`ebay-vente-direct.js`) au premier allumage en production.
2. **Avis du compte** dans « Santé des comptes » : vérifier qu'il est lu pour eBay comme pour Vinted.
3. **Masquer** : dire à l'écran que, sur eBay, « masquer » = « en rupture » (ou fin), pour ne pas promettre un geste qui n'existe pas.
4. Puis : `PLATEFORMES_POUR_TOUS` += `'ebay'` (`api/_lib/plateformes-ouvertes.js`), `node scripts/audit-vinted-seul.cjs --recopie`, pages publiques.
