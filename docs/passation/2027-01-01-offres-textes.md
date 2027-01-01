# 1er janvier 2027 — ce qu'on promet dans chaque offre

Branche `claude/v21-offres-textes`. La règle : `api/_lib/plan-regle.js` et `api/_lib/plan-offres.js`. Rien n'a été changé aux prix, aux offres, aux quotas ni aux CGV en vigueur.

## Le tableau simple (pour Julien)

✓ = compris · — = pas compris

| Ce que VRM fait | Gratuit 0 € | Starter 9,99 € (Vinted) | Starter 9,99 € (eBay) | Pro 19,99 € (un site) | Elite 24,99 € (les deux) |
|---|---|---|---|---|---|
| Nombre de comptes | 1 compte Vinted | 5 | 5 | sans limite | sans limite |
| Où ça se passe | l'extension, et une partie de l'app | l'extension (et un peu l'app) | l'app, écrans eBay | toute l'app et l'extension | toute l'app et l'extension |
| Imprimer les bordereaux | ✓ | ✓ | ✓ | ✓ | ✓ |
| Répondre, accepter ou refuser une offre à la main | ✓ | ✓ | ✓ | ✓ | ✓ |
| Voir ses ventes une par une | 30 derniers jours | ✓ dans l'extension | ✓ | ✓ | ✓ |
| Voir ses achats et ses codes de retrait | — | ✓ dans l'extension | — | ✓ | ✓ |
| Republier sur Vinted | 5 par mois | sans quota | — | sans quota | sans quota |
| Écrire aux favoris Vinted | 10 par mois | sans quota | — | sans quota | sans quota |
| Accepter les offres tout seul, au-dessus de ton prix | 2 par jour | ✓ | par eBay lui-même | ✓ | ✓ |
| Baisser les prix, relancer, remercier, évaluer tout seul | — | ✓ | — | ✓ | ✓ |
| Négocier tout seul, par étapes | — | — | — | ✓ | ✓ |
| Automatisations eBay (offres aux intéressés, remise en vente…) | — | — | — | ✓ si ton site est eBay | ✓ |
| E-mails de vente reliés et triés | — | ✓ | ✓ | ✓ | ✓ |
| Commander l'ordinateur depuis le téléphone (Vinted) | — | ✓ | — | ✓ | ✓ |
| Numéro donné par VRM sur chaque article | — | — (ton numéro à toi) | — (ton numéro à toi, pas vérifié) | ✓ | ✓ |
| Stock et rangement | — | — | — | ✓ | ✓ |
| Vente reliée à son achat, vrai bénéfice | — | — | — | ✓ | ✓ |
| Totaux, statistiques, compta, URSSAF, factures, export | — | — | — | ✓ | ✓ |
| Achats lus depuis ton bot (Kops ; Souk à l'essai) | — | — | — | ✓ | ✓ |
| Fiche de chaque acheteur eBay | — | — | — | ✓ si ton site est eBay | ✓ |
| Annonces écrites par l'IA | — | 10 par mois, pour tester | 10 par mois, pour tester | ✓ sur Chrome | ✓ sur Chrome |
| Réponses et messages écrits par l'IA | — | — | — | ✓ sur Chrome | ✓ sur Chrome |
| IA aussi sur téléphone (pas encore ouverte) | — | compte dans les 10 | compte dans les 10 | 25 annonces, 1 000 réponses | 300 annonces, 2 000 réponses |
| Vendu sur un site, retiré de l'autre | — | — | — | — | ✓ |
| Copier une annonce de Vinted à eBay | — | — | — | — | ✓ |
| Parrainage (20 % pour toi) | ✓ | ✓ | ✓ | ✓ | ✓ |

Pour tous : par défaut 30 republications par jour et 15 messages aux favoris par heure. Vinted demande un ordinateur allumé ; eBay, non.
Leboncoin et Vestiaire : « Bientôt », jamais un argument de vente.
Aujourd'hui, tant que l'abonnement n'est pas obligatoire, tout le monde a tout.

## Le comparatif de /tarifs et de Paramètres
Il ne disait nulle part quatre choses qui existent et que le serveur tient. Elles y sont, sans changer le dessin (48 lignes au lieu de 44) :

| Ligne ajoutée | Gratuit | Starter | Pro | Elite | Tenu par |
|---|---|---|---|---|---|
| Répondre et trancher les offres toi-même | ✓ | ✓ | ✓ | ✓ | `decisionGeste` (`clic`, `modif_annonce`) |
| Piloter Vinted depuis ton téléphone | — | Vinted | ✓ | ✓ | `ECRANS_APP_EXTENSION`, famille `commande` |
| Relier et trier tes e-mails de vente | — | ✓ | ✓ | ✓ | `droitsEmails`, route `email-rattacher` |
| Automatiser eBay : offres, prix, remise en vente | — | — | ✓ | ✓ | `decisionEbayPlan`, `ACTIONS_EBAY_AUTOMATISMES` |

`audit-offres-detail` refuse maintenant qu'une fonction d'`OFFRE_MINIMALE` ou un automatisme eBay livré ne soit dit par aucune ligne. `--prouve` était cassé (3 mutations visaient des textes disparus) : 20/20.

## Les promesses relues, et le verdict

| Promesse | Où | Verdict |
|---|---|---|
| 1 / 5 / sans limite de comptes ; 5, 10, 2 par jour | cartes, comparatif, FAQ, llms, aide, CGV | vrai (`LIMITES_OFFRES`, `decisionCompte`) |
| « Négociation des offres » dès Pro | cartes, comparatif | vrai (`negociation`) |
| IA : 10, 25 et 1 000, 300 et 2 000 | cartes, CGV, confidentialité | vrai ; l'IA en ligne se dit « Bientôt » tant que le serveur la dit fermée |
| IA en ligne « jusqu'à 2 000 » annonces avec Elite | Nouveautés du 22 déc. | **faux, corrigé** : 300, et « Bientôt » |
| « À 9,99 €, tout VRM sans IA » | Nouveautés du 22 déc. | **faux depuis le 23 déc., corrigé** |
| « Vos données restent 12 mois, puis sont effacées » | e-mail 10 jours après l'essai | **faux, corrigé** : sans abonnement, rien n'est effacé aujourd'hui ; après un abonnement, c'est 6 mois |
| « Pour garder tout VRM, choisissez une offre » | e-mail, veille de fin d'essai | **trop large, corrigé** : l'essai peut être celui de Starter |
| Filleul Elite affiché « Une plateforme », Pro « Toutes les plateformes », Starter « Extension » | Parrainage | **faux, corrigé** |
| Starter dans l'app : « seulement ton compte et ton abonnement » | aide, L'abonnement | **faux, corrigé** : e-mails et À distance aussi |
| Automatisations eBay, sans dire l'offre | aide eBay | **manquait, corrigé** : Pro et Elite |
| Numéros, Stock, compta, republier, retirer ailleurs, même photo, e-mails : aucune offre dite | 7 fiches d'aide | **manquait, corrigé** : « Dans quelle offre ? » |
| « Gratuit : VRM reste en aperçu » | FAQ, llms, pages en 5 langues | **incomplet, corrigé** : annonces, messages et ventes récentes se lisent |
| « Numéros et compta prêts, gratuit pour commencer » | kit créateur | **trompeur, corrigé** : l'offre Pro est nommée |
| Offre « Tout VRM » | fiche de la boutique Chrome, 5 langues | **nom disparu, corrigé** : Pro et Elite |
| « Mon numéro, dès l'Extension » | écran Étiquetage, Nouveautés | **nom disparu, corrigé** |
| « L'IA de Chrome : Gratuite » et « Toujours modifiable avant l'envoi » | comparatif | **faux, corrigé** : pas au Gratuit ; les réponses automatiques partent seules |
| /tarifs : description sans Elite | moteurs de recherche | **corrigé** ; en allemand, l'offre gratuite avait deux noms |
| −30 % à vie (20 premiers), −10 % (21e au 100e), prix garanti | /tarifs, aide, CGV | mêmes mots partout ; l'affichage vient du serveur. Stripe pas appelé |
| Support | partout | aucune promesse de délai ou de priorité : rien à tenir |
| Essai de 3 jours | partout | pas touché (autre agent) ; voir « Contradictions » |

Audit neuf : `scripts/audit-offres-textes.cjs` (8 contrôles, tous rouges sur le code d'avant, 8/8 mutations).

## CGV
Rien n'a été changé dans `public/legal/cgv.html`. Quatre points ajoutés à `2027-01-01-cgv-a-valider.md` (7 à 10), et le point 1 corrigé : il disait « tes achats », que le Gratuit n'enregistre pas. Le plus utile : **les CGV ne donnent pas les e-mails à Starter**, alors que VRM les donne.

## À trancher par Julien
1. **Le Gratuit voit plus d'écrans que Starter sur Vinted.** Dans l'app, le Gratuit lit ses annonces, ses ventes et ses messages ; Starter, qui paie, voit « Passer à 19,99 € » à la place (tout est dans l'extension). Pareil pour le widget iPhone. C'est ta décision du 24 décembre, mais un client qui passe du Gratuit à Starter perd ces écrans sur son téléphone. *Mon conseil : laisser à Starter au moins ce que voit le Gratuit, sans aucune somme.*
2. **Ton propre numéro sur le bordereau, au Gratuit.** Le code l'imprime aussi au Gratuit ; un commentaire (`src/etiquetage/numeroVendeur.js`) dit « jamais le Gratuit ». *Mon conseil : le laisser, cela ne coûte rien.* Pas écrit au comparatif en attendant.
3. **Publier une annonce à la main.** Aucune ligne de la règle ne dit quelle offre y a droit, donc aucun texte ne le promet. *Mon conseil : toutes les offres, et l'écrire.*
4. **Le fond des photos refait, la publication en série, « Brancher Claude ».** Livrés, dans aucun texte d'offre. *Mon conseil : ajouter le fond des photos et la série à Pro ; laisser Claude de côté, peu de clients savent ce que c'est.*
5. **Les e-mails sur les cartes.** Ils sont au comparatif, pas sur les cartes : l'app et l'extension y montrent les mêmes lignes mot pour mot, il faut une nouvelle version de l'extension. *Mon conseil : les ajouter à la prochaine.*
6. **Fiche de la boutique Chrome** : « Aucun message ne part sans que tu aies vu le texte et le destinataire. » C'est faux si le vendeur allume les messages aux favoris ou les réponses automatiques : il a vu le texte, pas chaque destinataire. Pas changé, parce que Google la relit et qu'un autre lot tient cette fiche. *Mon conseil : « Un message automatique ne part que si tu l'as allumé et si tu as choisi son texte ou ses règles. »*

## Contradictions signalées, pas touchées (essai et paiement : autre agent)
- Aide de l'app, « Combien coûte VRM ? » (`src/aideFiches.js`) : « Trois jours offerts », sans « à l'ouverture des abonnements ».
- Page de partage du parrainage (`parrain.partager.texte`, `parrain.etapes.2`) et e-mails `n3`, `n7` : « 3 jours d'essai » au présent.
- Politique de confidentialité et CGV : « Paramètres → Mon compte » n'existe plus (point 6 des CGV).

## Pas vérifié
- Le numéro du vendeur sur un bordereau **eBay** à Starter : la règle le permet, je ne l'ai pas vu imprimé.
- Les remises et les prix chez Stripe : aucun appel.
- Les nouveaux textes en, es, it, de n'ont pas été relus par quelqu'un dont c'est la langue.
- /tarifs a été rendue à 390 et 1512 px (page seule, sans construire toute l'app) : 48 lignes, rien ne déborde, captures regardées en français. Les autres langues n'ont pas été rendues (le choix de la langue est caché). `scripts/bancs/offres-detail.cjs` reste à jouer sur la prochaine construction.
