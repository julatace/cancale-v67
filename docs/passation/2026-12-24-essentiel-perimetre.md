# 24 décembre 2026 — l'offre à 9,99 € (« Essentiel ») : ce qui est ouvert aujourd'hui, ce que Julien veut fermer

**À valider par Julien. Rien n'est changé dans les droits par ce document** (ce que paient les clients se décide avec lui).
Branche : `claude/ext-compte-24dec` (sur le train extension 18, `claude/train-ext-18-24dec`).

## Ce que Julien a dit (24 déc.)

> « Côté extension, est-ce que on peut tout faire depuis l'extension ? Donc payer, résilier son abonnement, changer son
> abonnement. […] Parce que tout doit être indépendant. Enfin, les deux doivent être indépendants, surtout si
> l'abonnement à 10 euros. »
>
> « L'abonnement à 10 euros, tu as un petit accès à l'application, mais c'est vraiment très restreint. C'est pas
> grand-chose. […] Accès à l'application, ouais, c'est pour faire les automatisations, les trucs comme ça. »
>
> « C'est pas 10 euros, hein, c'est 9,99. »
>
> « On doit vraiment pouvoir tout faire depuis l'extension : gérer ses comptes, voir les comptes Vinted… c'est hyper
> important. »

Puis, relayé par le coordinateur (décision prise le même jour, après le lancement de cette branche) :

- **9,99 € Vinted** : AUCUN accès à l'app. L'extension seule, **sauf « Mon compte » et « Abonnement »**.
- **9,99 € eBay** : un accès restreint à l'app, **eBay seulement, sans automatisations** (« eBay garde l'app »).
- La règle est posée par un autre agent dans `api/_lib/plan-regle.js`, sur `claude/essentiel-extension-24dec`.

## La règle d'aujourd'hui (lue sur `claude/train-ext-18-24dec`, 24 déc.)

Sources : `api/_lib/plan-offres.js` (`LIMITES_OFFRES.extension` : `app: 'essentiel'`, 5 comptes Vinted, `plateformes:
'vinted'`, ni Kops, ni CRM, ni numéros VRM, ni achats reliés, ni filigrane), `api/_lib/plan-regle.js` (`droitsDuPlan` :
`compta`, `export`, `statistiques` à `false`, `automatismes` et `reglagesAutomatismes` à `true`, `quotas: null`),
`src/abonnement/offresApp.js` (`apercuDeLEcran`, `ECRANS_SANS_DONNEES`, `ECRANS_AUTOMATISMES`, `ECRANS_EXTENSION`,
`ZONES_EXTENSION`), `src/abonnement/offresInclus.js` (les lignes « compris » : extension sans limite, jusqu'à 5
comptes, Vinted seul, « tes colis et bordereaux, à ton numéro ou au titre », ni CRM ni Kops).
`catalogueOffres.js` et `comptaOffre.js`, cités dans la demande, **n'existent pas sur cette branche** (peut-être sur une
autre) : non lus.

Sur l'app, à 9,99 € (`plan === 'extension'`), chaque écran est dans l'un de ces états :
- **net** : lisible et touchable ;
- **zone nette** : l'écran est en aperçu, une partie seulement est nette ;
- **aperçu flouté** : un extrait net (titres, 3 premières lignes), le reste flouté, `inert`, aucun geste (règle du 8 nov.).

## L'écart, écran par écran — 9,99 € Vinted

| écran (`tab`) | aujourd'hui | selon Julien | ce qui le remplace dans l'extension |
|---|---|---|---|
| Paramètres → **Mon compte** (`settings`) | net | **garder** | — (e-mail, mot de passe, double vérification, supprimer le compte restent dans l'app) |
| Paramètres → **Abonnement** (`settings`) | net | **garder** | aussi dans le panneau : offres, payer, changer, résilier, reprendre, factures, carte (5.800.0) |
| Paramètres → le reste (notifications, langue, apparence, Sécurité des données, numéros, emails…) (`settings`) | net | **à fermer** ? ⚠️ à trancher | langue et notifications : le panneau renvoie aujourd'hui vers l'app (lien `r_notifs`, `r_langue`) — voir « Reste à faire » |
| **Automatismes** (`automatisations`) | net ET modifiable (route `automatismes`) | **à fermer** | Paramètres → Automatisations du panneau (favoris, offres, baisse, vendu ailleurs, après-vente) |
| **Comptes Vinted** (`vintedaccounts`) | net | **à fermer** | « Mes comptes » de la feuille Offres (5.800.0) + le sélecteur de comptes |
| **Ventes** — colis à envoyer et bordereaux (`ZONES_EXTENSION.ventes`) | zone nette | **à fermer** | Commandes du panneau, impression des bordereaux (un PDF) |
| **Achats** — colis à retirer, points, codes (`ZONES_EXTENSION.achats`) | zone nette | **à fermer** | l'onglet Achats du panneau (codes de retrait, points) |
| Ventes, Achats (le reste), Annonces, Stock, Messages, Favoris, Aujourd'hui, Argent / compta / URSSAF / stats, Leboncoin, eBay, Vestiaire | aperçu flouté | **à fermer** ? ⚠️ à trancher | Julien dit « aucun accès » : un aperçu flouté est-il un accès ? Deux lectures possibles : (a) l'écran ne s'ouvre plus du tout (une seule carte « Ton offre se pilote dans l'extension » + Mon compte / Abonnement) ; (b) l'aperçu flouté reste, comme vitrine de l'offre à 19,99 €. |
| Menu (`menu`), premiers pas (`premierspas`), parrainage (`parrainage`) | net | **à fermer** ? | parrainage : le code se saisit dans la feuille Offres ; son propre lien de parrain n'est pas dans le panneau |
| Page de l'extension (`extension`), Connexions (`connexions`) | net | ⚠️ **à garder ?** | c'est là qu'on télécharge l'extension et qu'on la relie au compte : la fermer empêche un nouveau client de commencer |
| Pilotage à distance (`adistance`) | net | **à fermer** | sans objet : l'extension agit sur l'ordinateur où elle tourne |

Côté serveur, à fermer en même temps que les écrans (sinon une route reste ouverte à un client qui n'a plus l'écran) :
la route `automatismes` (réglages écrits depuis l'app), `lignes-geste` (ce que la base écrit à son nom pour l'app). La
porte des gestes de l'extension (`permis`) ne change pas.

## L'écart — 9,99 € eBay (n'existe pas encore)

Aujourd'hui l'offre à 9,99 € est **Vinted seulement** (`plateformes: 'vinted'`, `PLATEFORMES_EXTENSION`) : un client qui
veut eBay doit prendre Tout VRM (19,99 €). Pour l'offre « 9,99 € eBay », il manque :

1. **le choix du site au paiement** : `api/compte.js` `checkout` ne range aucun site pour l'offre Extension
   (`plateformeSolo = ''`, « plus d'offre une plateforme » du 21 déc.) ; il faut un champ `site: 'vinted'|'ebay'` rangé
   dans les métadonnées de l'abonnement (comme `vrm_plateforme_solo` l'était), relu par le webhook ;
2. **changer de site** : la route `compte-vendeur` (Solo) refuse aujourd'hui l'offre Extension (« L'offre Extension est
   sur Vinted ») ; à rouvrir pour elle, avec la même règle d'un changement tous les 30 jours ?
3. **les droits** : `droitsDuPlan('extension')` avec `plateformes: ['ebay']`, `automatismes: false` pour eBay
   (« sans automatisations ») ; les écrans eBay nets (annonces eBay, ventes eBay, publication) ; le CRM eBay reste à
   19,99 € (`crm: false`) ;
4. **l'extension** : rien à faire côté eBay (« l'extension ne va pas dans eBay ») ; le panneau ne montre aucun compte ni
   texte eBay (`audit-ext-paiement` G, `audit-ext-compte` D6). Un client 9,99 € eBay garde l'extension pour Vinted ?
   ⚠️ à trancher : « les deux doivent être indépendants » laisse penser qu'un client eBay n'a **pas** l'extension Vinted.

Questions à poser à Julien :
- Q1. Un aperçu flouté compte-t-il comme « un accès » (fermer tout, ou garder la vitrine) ?
- Q2. Paramètres hors Mon compte/Abonnement (langue, notifications, apparence) : fermés aussi ?
- Q3. La page de l'extension et Connexions (pour installer et relier) : gardées ?
- Q4. 9,99 € eBay : le client a-t-il aussi l'extension sur Vinted, ou rien sur Vinted ?
- Q5. 9,99 € eBay : changer de site (Vinted ⇄ eBay) libre, ou une fois tous les 30 jours comme l'ancien Solo ?

## Le panneau, après cette branche (5.800.0)

Ce qu'un client peut faire dans le panneau sans ouvrir l'app — détail et preuves : `scripts/audit-ext-compte.cjs`,
`scripts/audit-ext-paiement.cjs`, `scripts/audit-ext-autonome.cjs`.

| geste | état | comment |
|---|---|---|
| créer son compte, se connecter | fait (avant) | feuille Offres « Créer mon compte » / « J'ai déjà un compte » |
| voir son offre | fait (avant) | feuille Offres, « Ton offre » |
| payer une nouvelle offre | fait (avant) | ses deux cases, puis Stripe Checkout (route `checkout`) |
| payer en choisissant le site (Vinted ou eBay) | **manque** | le serveur n'a pas ce choix (voir plus haut) |
| monter / descendre d'offre | fait (avant) | « Changer » ⇒ portail Stripe, changement d'offre (`portail`, `flux: formule`) |
| changer de site | **manque** | aucune route pour l'offre Extension |
| résilier | **fait (5.800.0)** | « Résilier » ⇒ SA confirmation (fin de période, aucun remboursement, données gardées), offre du dessous et mode vacances proposés avant ⇒ route `resilier` |
| mettre en pause | **manque** (côté abonnement) | aucune pause de prélèvement n'existe (ni app ni serveur) ; le panneau propose le mode vacances (les gestes s'arrêtent, l'abonnement continue — dit) |
| réactiver | **fait (5.800.0)** | « Reprendre mon abonnement » ⇒ route `reprendre` |
| voir et télécharger ses factures | **fait (5.800.0)** | « Mes factures et ma carte » ⇒ route `factures` ; liens Stripe seulement ; pas lues ⇒ « — » |
| changer sa carte | fait (avant) + **raccourci (5.800.0)** | « Changer de carte » ⇒ portail Stripe |
| essai de 3 jours | fait (avant) | « Essayer 3 jours sans carte » (Tout VRM), SON 2e toucher |
| codes promo | **en partie** | code de **parrainage** : oui (route `parrainage`) ; code promotionnel Stripe : le serveur ne l'ouvre pas (`allow_promotion_codes` absent du checkout) — ni dans l'app |
| supprimer son compte | **dans l'app** | Mon compte (gardé pour tous) ; aucun bouton dans le panneau (irréversible, mot de passe exigé) |
| voir ses comptes Vinted reliés, leur état | **fait (5.800.0)** | « Mes comptes » : chaque compte, celui de l'onglet en tête, sa place lue du serveur (« Place 1 sur 5 », « Sans place : l'extension n'y agit pas », « — » si pas lue) ; Vestiaire et Leboncoin listés ; eBay jamais |
| relier un compte | fait (avant) | se connecter au compte sur vinted.fr dans ce Chrome ⇒ VRM demande de confirmer (`choixCompte`) ; dit dans « Mes comptes » |
| délier un compte | **fait (5.800.0)** pour le compte de l'onglet | « Ne plus capter » (SA confirmation, `choixCompte: 'non'`) ; « Capter ce compte » le rattrape ; « Libérer sa place » (avant) |
| voir les comptes d'achat | fait (avant) + **raccourci** | l'onglet Achats (tous les comptes) ; « Voir les achats de mes comptes » |
| cadence et prudence par compte | fait (avant) + **raccourci** | Paramètres → Cadence (compte de l'onglet) ; « Cadence et prudence » depuis « Mes comptes » |

## Reste à faire (classé par importance pour un client 9,99 € Vinted qui n'aura que le panneau)

1. **Le choix du site au paiement et le changement de site** (Vinted ⇄ eBay) — serveur d'abord (`checkout`,
   `compte-vendeur`), puis la feuille Offres. Bloque l'offre 9,99 € eBay.
2. **Délier un compte qui n'est pas dans l'onglet** et **« tout supprimer » d'un compte Vinted** (ses lignes, sa ligne
   `vinted_accounts`, la liste noire) : dans l'app seulement (Réglages → comptes, `apiToutSupprimer`). Le panneau ne
   sait délier que le compte de l'onglet.
3. **La cadence et la prudence d'un autre compte** que celui de l'onglet : le panneau ne règle que le compte de l'onglet
   (règle de l'extension : on agit au nom du compte de l'onglet) ; l'app les montre tous.
4. **Les notifications et la langue** : le panneau renvoie vers l'app (`r_notifs`, `r_langue`). Si les Paramètres de
   l'app se ferment, ces deux réglages n'ont plus de chemin.
5. **Automatismes de l'app sans carte dans le panneau** (à vérifier un par un) : republication programmée
   (`repub_programme` — le panneau a l'atelier Republier), relances acheteurs (`av_relances`). Les automatismes Leboncoin,
   Vestiaire et eBay ne concernent pas 9,99 € Vinted.
6. **Son lien de parrain** (ce qu'il partage) : dans l'app seulement ; le panneau ne sait que saisir le code d'un autre.
7. **Pause de prélèvement** : n'existe nulle part ; à décider (Stripe `pause_collection` = une route serveur nouvelle
   dans `api/compte.js`, pas une nouvelle fonction).
8. **Supprimer son compte VRM depuis le panneau** : volontairement laissé dans l'app (Mon compte reste ouvert).
9. **Codes promotionnels Stripe** : à décider (aujourd'hui ni l'app ni le panneau).
