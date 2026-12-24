# 24 déc. 2026 — Prix garanti à vie des abonnés du lancement (proposition 98)

Décision de Julien, écrite le 24 déc. : « Oui, fais-le » — garantir à vie le prix des abonnés du lancement, tant
qu'ils restent abonnés sans interruption.

Branche : `claude/prix-garanti-24dec` (depuis `claude/train-app-7-23dec`). Aucune écriture chez Stripe, aucun prix
créé, aucune écriture en base de production.

## La règle — `api/_lib/prix-garanti.js` (pure)

- Chez Stripe, un abonnement garde son `price` tant qu'on ne le change pas. La garantie est donc une **règle de VRM** :
  si un jour les prix montent, **un abonnement garanti n'est jamais migré** vers le nouveau prix. Toute migration de
  prix décidée par VRM passe par `peutMigrerVersPrix(sub, nouveauPrix)` ou `abonnementsAMigrer(subs, nouveauPrix)`.
  Il n'existe aujourd'hui **aucun** script de migration de prix ; l'audit (B5) refuse qu'un fichier d'`api/` ou de
  `scripts/` écrive un prix sur un abonnement sans passer par cette porte.
- **La marque** `vrm_prix_garanti` (`'1'` / `'0'`, avec `vrm_prix_garanti_raison` et `vrm_prix_garanti_le`) est posée
  **par le serveur** dans `checkout` (`api/compte.js`, `subscription_data.metadata`), via `marqueALaSouscription` —
  jamais lue du corps de la requête, jamais écrite par `src/`. Une métadonnée d'abonnement Stripe ne s'écrit qu'avec
  la clé secrète.
- **La fin du lancement : UN réglage**, la variable d'environnement Vercel `VRM_LANCEMENT_FIN` (date ISO, par exemple
  `2027-03-31T23:59:59+02:00`).
  - pas posée (ou illisible) ⇒ le lancement continue : tout premier abonnement est garanti, et **tous les abonnés
    actuels** le sont ;
  - posée ⇒ garantis : les abonnements souscrits avant cette date.
  - Les abonnements souscrits avant la marque (`MARQUE_DEPUIS` = 24 déc. 2026) ne la portent pas : leur garantie se lit
    de leur date de création chez Stripe (avant la fin du lancement, ou réglage absent ⇒ garantis).
- **Une résiliation suivie d'un nouvel abonnement fait perdre la garantie.** L'ancien abonnement est fini chez Stripe
  (`canceled` ⇒ plus garanti) ; le nouveau est marqué `'0'` raison `reprise`, **même pendant le lancement**.
  « Déjà abonné » est lu par le serveur : sa ligne `abonnements` porte un client Stripe, ou Stripe montre un ancien
  abonnement de ce client (`GET subscriptions?customer=…&status=all`). Pas su ⇒ la session de paiement n'est pas créée
  (503 « Réessaie dans un instant »), jamais une promesse au hasard.
- **Une pause n'est pas une interruption** (même abonnement chez Stripe, `pause-regle.js`).
- **Changement d'offre fait par l'abonné lui-même** (montée, descente, mensuel ⇄ annuel) : c'est son geste, pas une
  migration ; il prend le prix de la nouvelle offre. Son abonnement continue, la marque reste :
  `appliquerChangement` (`changement-offre.js`) retire la marque de toute métadonnée qu'il envoie (`sansMarque`).
- **Les coupons à vie du lancement** (−30 % pour les 20 premiers, −10 % du 21e au 100e) restent cumulés avec la
  garantie, comme avant : rien n'a changé dans `remisePremierPaiement` ni dans le report des remises.

⚠️ Les CGV actuelles (§2 `#prix-gele`) gèlent déjà le prix de **tous** les abonnés tant que leur abonnement continue.
Tant que c'est le texte en vigueur, la garantie vaut pour tout le monde. La distinction « abonnés du lancement » ne
prend effet qu'une fois `VRM_LANCEMENT_FIN` posé **et** la clause ci-dessous intégrée aux CGV.

## Les textes

« Prix garanti à vie tant que tu restes abonné. » (fr, en, es, it, de) :
- page des tarifs (`src/tarifs/Tarifs.jsx`, clé `tarifs.prixGaranti`) : quand le serveur dit le lancement en cours
  (`/api/compte?mode=places-lancement` → `prixGaranti`) ; sinon l'ancienne phrase du prix gelé ;
- au paiement : dans `RecapPaiement` (clé `prixGaranti.phrase`) quand CET abonnement serait garanti
  (`mode=abonnement` → `prixGarantiNouveau`), et chez Stripe sous « S'abonner » (`PHRASE_PRIX_GARANTI_STRIPE`, ajoutée
  au message seulement quand la marque vaut `'1'`) ;
- Paramètres → Abonnement (actif et en pause) : quand SON abonnement est garanti (`mode=abonnement` → `prixGaranti`).

## La clause des CGV à ajouter (NON appliquée — une vérification juridique est en cours)

`public/legal/cgv.html` n'a **pas** été modifié (une autre branche, `claude/retractation-24dec`, touche la clause
« Rétractation et résiliation » et la version des CGV ; le coordinateur réunira les deux à la fusion). Texte proposé,
à placer dans l'article 2, juste après le paragraphe `#prix-gele` (ou à sa place, en gardant sa fin sur l'adresse de
facturation et le Royaume-Uni), avec une nouvelle `CGV_VERSION` :

> <p id="prix-garanti"><b>Prix garanti à vie pour les abonnés du lancement.</b> Tout abonnement souscrit pendant la
> période de lancement de VRM, qui prend fin à la date annoncée dans l'application et sur la page des tarifs, conserve à
> vie le prix payé à sa souscription, réduction de lancement à vie comprise (−30 % pour les 20 premiers abonnés, −10 %
> du 21e au 100e), tant que cet abonnement continue sans interruption. Une pause (article 4) n'est pas une interruption.
> Une évolution ultérieure des prix de VRM ne s'applique jamais à ces abonnements. La garantie prend fin lorsque
> l'abonnement prend fin, par résiliation ou faute de paiement régularisé : un nouvel abonnement souscrit ensuite, même
> pendant la période de lancement, est pris au prix affiché au moment de cette nouvelle souscription et ne bénéficie pas
> de cette garantie. Si tu changes toi-même d'offre ou de formule (mensuelle ou annuelle), le prix de la nouvelle offre
> est celui affiché au jour du changement ; ton abonnement continuant, ce prix reste à son tour garanti tant qu'il
> continue.</p>

## Vérifier

- `node scripts/audit-prix-garanti.cjs` — 21 contrôles (A : jamais migré ; B : marque du serveur seul ; C : résilier
  puis se réabonner perd la garantie ; D : textes).
- `node scripts/audit-prix-garanti.cjs --mutations` — 12 mutations, toutes rouges.
- Sur l'arbre d'avant (`d4755cac0`), l'audit est rouge (A0 : la règle n'existe pas).

## Gestes de Julien

- Quand il veut clore le lancement : poser `VRM_LANCEMENT_FIN` sur Vercel (une date ISO). Rien à faire avant.
- Faire relire la clause ci-dessus avec la vérification juridique en cours, puis l'intégrer aux CGV.
