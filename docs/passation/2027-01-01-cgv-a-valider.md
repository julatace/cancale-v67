# CGV : ce qui n'est plus vrai, et ce que je propose (à valider par Julien)

1er janvier 2027. **`public/legal/cgv.html` n'a pas été modifié.** Rien ne change tant que Julien n'a pas dit oui, point par point.
Je ne suis pas juriste : ce texte est à faire relire avec le reste des CGV.
Après validation, il faudra aussi changer la date et `CGV_VERSION` (`api/compte.js`).

## 1. Article 2 — ce que montre le Gratuit

**Aujourd'hui** : « L'application VRM est en aperçu : un extrait flouté (titres, premières lignes), « Aujourd'hui » compris, sans comptabilité, sans export ni action ; seul l'écran « Automatismes » reste lisible et modifiable, pour régler l'extension. »

**Pourquoi c'est faux** : au Gratuit, on lit maintenant ses ventes, ses achats, ses messages et ses bordereaux. Seuls les totaux et certains écrans sont fermés.

**Proposé** : « Dans l'application, tu lis tes annonces actuelles, tes ventes récentes, tes achats et tes messages, et tu imprimes les bordereaux de tes ventes à envoyer. Les totaux et les calculs (sommes des ventes et des achats, bénéfice, comptabilité, statistiques) sont remplacés par un cadenas. Les écrans des offres payantes, comme le stock, s'affichent floutés. L'écran « Automatisations » sert à régler l'extension. »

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

## Ce que Julien doit répondre

Un « oui » ou un « non » pour chacun des points 1 à 6. Le plus important est le **4** : les CGV disent « rien n'est supprimé » alors que VRM efface au bout de 6 mois.
