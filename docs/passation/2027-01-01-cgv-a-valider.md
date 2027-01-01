# CGV : ce qui n'est plus vrai, et ce que je propose (à valider par Julien)

1er janvier 2027. **`public/legal/cgv.html` n'a pas été modifié.** Rien ne change tant que Julien n'a pas dit oui, point par point.
Je ne suis pas juriste : ce texte est à faire relire avec le reste des CGV.
Après validation, il faudra aussi changer la date et `CGV_VERSION` (`api/compte.js`).

## 1. Article 2 — ce que montre le Gratuit

**Aujourd'hui** : « L'application VRM est en aperçu : un extrait flouté (titres, premières lignes), « Aujourd'hui » compris, sans comptabilité, sans export ni action ; seul l'écran « Automatismes » reste lisible et modifiable, pour régler l'extension. »

**Pourquoi c'est faux** : au Gratuit, on lit maintenant ses annonces, ses ventes récentes, ses messages et ses bordereaux. Seuls les totaux et certains écrans sont fermés.
(Corrigé le 1er janvier au soir : une première version disait « tes achats ». VRM n'enregistre aucun achat au Gratuit : `FAMILLES_PLAN`, api/_lib/gratuits-legers.js.)

**Proposé** : « Dans l'application, tu lis tes annonces actuelles, tes ventes de moins de 30 jours et tes messages, et tu imprimes les bordereaux de tes ventes à envoyer. Les totaux et les calculs (sommes des ventes et des achats, bénéfice, comptabilité, statistiques) sont remplacés par un cadenas. Les écrans des offres payantes, comme le stock, s'affichent floutés. L'écran « Automatisations » sert à régler l'extension. »

## 2. Article 2 — l'essai de 3 jours

**Aujourd'hui** : « Chaque offre payante (9,99 €, 19,99 € et 24,99 €) peut être essayée gratuitement pendant 3 jours, sans engagement et sans moyen de paiement : rien n'est demandé ni prélevé. »

**Pourquoi c'est faux** : tant que le paiement est fermé, l'application ne propose pas l'essai.

**Proposé** : ajouter devant : « Dès que les abonnements sont ouverts dans l'application, chaque offre payante (…) ». Le reste ne change pas. L'accueil, les tarifs et l'aide le disent déjà ainsi.

## 3. Article 3 — un paiement en échec

**Aujourd'hui** : « (…) enregistrer ou agir (publier, imprimer, répondre, exporter) redevient possible dès le paiement. »

**Pourquoi c'est faux** : les bordereaux des ventes à envoyer s'impriment toujours, même sans abonnement (l'article 2 le dit déjà).

**Proposé** : « (…) enregistrer ou agir (publier, répondre, exporter) redevient possible dès le paiement. Les bordereaux de tes ventes à envoyer restent imprimables. »

## 4. Article 4 — après la fin de l'abonnement

**Aujourd'hui** : « Rien n'est supprimé. Aucune action ni export n'est possible depuis l'application (publier, imprimer, répondre, exporter) ; l'export de toutes tes données prévu par le RGPD reste disponible (Paramètres → Mon compte). Reprendre un abonnement rend tout, tel quel. Tu peux aussi effacer définitivement ton compte et tes données à tout moment (Paramètres → Mon compte → Fermer mon compte). »

**Pourquoi c'est faux** :
- les bordereaux s'impriment toujours ;
- les données sont effacées après 6 mois sans abonnement (décision du 30 décembre) : « rien n'est supprimé » ne peut pas rester seul ;
- les chemins ont changé, et l'effacement d'un compte laisse 30 jours pour changer d'avis.

**Proposé** : « Rien n'est supprimé à ce moment-là. Tu ne peux plus publier, répondre ni exporter depuis l'application ; les bordereaux de tes ventes à envoyer restent imprimables. Tu peux toujours télécharger toutes tes données (Paramètres → Données et sécurité → Exporter mes données). Reprendre un abonnement dans les 6 mois rend tout, tel quel.
Six mois après la fin de ton dernier abonnement, si tu ne l'as pas repris, ton compte et tes données sont effacés. Un e-mail te prévient au moins 30 jours avant et te dit comment les garder. Si tu te reconnectes après cet e-mail, l'effacement est repoussé. Les factures que la loi oblige à garder le restent.
Tu peux aussi demander toi-même l'effacement de ton compte à tout moment (Paramètres → Compte et abonnement, tout en bas). Tu as 30 jours pour annuler ; ensuite, tout est effacé, sauf ces factures. »

## 5. Article 9 — les automatismes

**Aujourd'hui** : « Les automatismes sont éteints par défaut. Tu les allumes toi-même, tu les règles et tu les coupes à tout moment. »

**Pourquoi c'est trop large** : quelques réglages sont allumés au départ, par exemple la mise en pause d'une annonce Leboncoin quand l'article est vendu ailleurs.

**Proposé** : « Les automatismes qui écrivent à un acheteur, acceptent une offre, baissent un prix ou republient une annonce sont éteints au départ : c'est toi qui les allumes. Quelques réglages de protection sont allumés au départ, comme retirer de la vente un article déjà vendu sur un autre site. Tu règles et tu coupes chacun d'eux à tout moment. »

⚠️ À vérifier avant de publier cette phrase : la liste complète des réglages allumés au départ. Je ne l'ai pas contrôlée un par un.

## 6. Les chemins, partout dans les CGV

« Paramètres → Abonnement » devient « Paramètres → Compte et abonnement → Abonnement ». « Paramètres → Mon compte » n'existe plus.

## 7. Article 2 et encadré du haut — les e-mails, dès Starter

**Aujourd'hui** (Starter sur Vinted) : « Dans l'application VRM, l'offre Vinted n'ouvre que Mon compte (profil, abonnement, connexion, lien de parrainage), l'apparence et la langue, le réglage des notifications, la page de l'extension, les connexions (installer et relier l'extension) et « À distance » (…) ». L'encadré du haut dit : « l'application ne sert qu'à ton compte, à ses réglages, à l'extension et à la piloter depuis ton téléphone ». Sur eBay, la liste ne parle pas non plus des e-mails.

**Pourquoi c'est faux** : depuis ta décision du 26 décembre, Starter relie ta boîte et trie tes e-mails, sur Vinted comme sur eBay, dans l'application et dans l'extension. Les CGV donnent moins que ce que VRM donne.

**Proposé** :
- article 2, Vinted : ajouter après « À distance (…) » : « et « E-mails » (relier ta boîte et lire tes e-mails de vente triés, aussi dans l'extension) » ;
- article 2, eBay : « tes annonces, tes ventes et leurs bordereaux, tes messages et tes offres, **tes e-mails de vente triés**, l'espace eBay et tes comptes (…) » ;
- encadré, Vinted : « l'application ne sert qu'à ton compte, à ses réglages, à l'extension, **à tes e-mails de vente triés** et à la piloter depuis ton téléphone » ; eBay : ajouter « tes e-mails de vente triés ».

## 8. Article 2 et encadré — eBay est ouvert

**Aujourd'hui** : « eBay lorsqu'il est ouvert », « eBay lorsque l'application l'ouvre », et pour Elite : « elle ne peut être souscrite qu'à partir de l'ouverture d'eBay dans l'application ».

**Pourquoi c'est périmé** : eBay est ouvert à tous depuis le 24 décembre. Un client lit encore qu'Elite n'est peut-être pas achetable. Ce n'est pas faux au sens strict, mais cela fait douter.

**Proposé** : « Vinted ou eBay, au choix », et retirer la parenthèse d'Elite. Garder la phrase sur Leboncoin et Vestiaire Collective (« lorsque l'application les ouvrira »).
⚠️ Si tu refermes eBay un jour, il faudra remettre l'ancienne phrase.

## 9. Article 2 — le numéro imprimé à Starter

**Aujourd'hui** : Starter ne comprend pas « la numérotation de VRM (numéros de rangement donnés et tamponnés par VRM) ». Rien ne dit ce qui s'imprime à la place.

**Pourquoi le dire** : les cartes promettent « Ton numéro à toi sur tes bordereaux ».

**Proposé** : ajouter : « Le bordereau porte alors ton propre numéro, si tu l'as écrit dans ton annonce, sinon son titre. »

## 10. Article 9 (suite du point 5) — ce qui est allumé au départ

Lu dans la liste des automatismes (`src/automatisations/cles.js`) et la page Confiance : trois réglages agissent sans avoir été allumés, et les trois retirent un article déjà vendu ailleurs.
- Vinted : l'annonce est **masquée** (toujours actif, pas d'interrupteur) ;
- eBay : l'annonce est retirée (allumé au départ, se coupe) ;
- Leboncoin : l'annonce est mise en pause (allumé au départ ; fermé aux clients aujourd'hui).

« Tu règles et tu coupes chacun d'eux » est donc faux pour Vinted. **Proposé**, à la place de la fin du point 5 : « Une protection agit dès le départ : un article dont la vente est prouvée sur un site est masqué ou retiré sur l'autre, pour ne pas être vendu deux fois. Rien n'est supprimé, et l'annonce revient si la vente est annulée. Tu règles et tu coupes les autres automatismes à tout moment. »
⚠️ Je n'ai pas lancé l'extension neuve pour regarder chaque interrupteur : c'est lu dans le code.

## Ce que Julien doit répondre

Un « oui » ou un « non » pour chacun des points 1 à 10. Le plus important est le **4** : les CGV disent « rien n'est supprimé » alors que VRM efface au bout de 6 mois. Le 7 vient ensuite : il manque une fonction que tes clients paient.
