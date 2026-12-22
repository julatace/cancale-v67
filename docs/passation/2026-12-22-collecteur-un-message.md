# 22 déc. 2026 — « Panne sur la réception » : un seul e-mail rejoué chaque minute

## Ce que Julien a reçu
« Panne sur la réception : deux vérifications de suite ont échoué depuis 16 h 33 (Paris) ».
`/api/sante` : `emails` = degrade, raison `collecteur-arrete`.

## Mesuré (lecture seule, vers 16 h UTC)
- `vrm_email_collecteur_passage` (propriétaire neutre) : « erreur » à chaque passage depuis 15:09 UTC ;
  `vrm_email_collecteur_succes` figé à 15:08:48.
- Des e-mails rangés quand même après : 15:09:48 et 15:34:50 (119 en 24 h, aucun `email_reception_*` en « erreur »,
  aucune quarantaine récente).
- `alertes_production` (propriétaire de l'installation) : `emails:script-collectif` (« Recolle le script de la boîte
  collective »), **55 occurrences de 15:09:50 à 16:03:48** — une par passage. Les journaux Vercel ne rendaient rien
  (Hobby).

## La cause
UN e-mail de la boîte collective arrivait **sans aucun en-tête `Authentication-Results`** (Gmail n'y a posé aucune
signature). Le script en service (le bon : les autres e-mails passent avec la signature) envoie alors
`authentification: ''`. La route (`api/email-inbound.js`) lisait `verdictExpediteur(...) === 'absent'` comme
« ancien script » ⇒ **503 « authentification-absente »** et l'alerte « Recolle le script » (fausse). Le script garde le
message « à réessayer » (`vrm-a-reessayer`), le rejoue à chaque passage, et finit chaque passage « erreur »
(`bilan.aReessayer`). La sonde (`etatEmails`) lisait « erreur depuis plus de 15 min sans succès » ⇒ « collecteur
arrêté » ⇒ incident et notification.

**Rien n'était perdu** : le message restait dans Gmail (on ne jette aucun e-mail), les autres étaient rangés.

## Le correctif (`claude/collecteur-erreur-22dec`)
1. **Route** : `absent` ET champ `authentification` présent (chaîne, même vide) ⇒ le script est le bon, c'est CE message
   qui n'a pas de signature ⇒ **quarantaine NEUTRE « non authentifié »** (raison « aucune signature de Gmail sur cet
   e-mail »), 200 + accusé : le script le classe, il cesse d'être rejoué. Réclamable par le vendeur qui a PROUVÉ
   l'adresse, après avertissement (`api/email-rattacher.js`, `confirmeNonAuthentifie`), jamais rangé chez un vendeur.
   Champ ABSENT (vrai ancien script) ⇒ 503 + « Recolle le script », inchangé.
2. **Santé** (`api/_lib/etat-public.js` `etatEmails`, paramètre `dernierRange`) : passages « erreur » (ou en cours) sans
   succès depuis 15 min, MAIS un e-mail rangé APRÈS le dernier succès ⇒ `reessai` (pas `panne`). `sonder` passe le
   dernier e-mail rangé ; `reessai` garde le verdict du silence (« fonctionne ») avec la marque `reessai: true`,
   projetée par `statutPublic` et dite par `/statut` (« Un e-mail attend dans la boîte de réception, rejoué chaque
   minute : rien n'est perdu »). `sonderEtat` (/api/sante → etat) : même règle, une requête de plus seulement dans ce cas.
   La vraie panne reste : plus aucun passage depuis 30 min ⇒ panne ; aucun e-mail rangé depuis le dernier succès ⇒
   panne ; aucun e-mail rangé depuis N heures (silence anormal, `jugerSilence`) ⇒ dégradé.
3. Le script Gmail **ne change pas** (rien à recoller).

⚠️ Le cas des 4-5 déc. (trois e-mails iCloud refusés, les autres rangés) serait aujourd'hui « reessai » sur /statut et
non un incident : il restait dit, une fois, par l'alerte « Recolle le script » (vrai ancien script, champ absent).
`audit-emails-passage-en-cours` P2 rejoue désormais la panne SANS e-mail rangé (c'est elle que « collecteur arrêté »
désigne).

## Preuves
- `node scripts/audit-collecteur-un-message.cjs` : 25 contrôles (route réelle sur fausse base, règle pure, rejeu de
  l'après-midi par la vraie sonde, sonde en direct, page /statut). `--prouve` : l'arbre d'avant (d6b11350f4) et
  8 mutations ⇒ rouges.
- `audit-emails-passage-en-cours --prouve`, `audit-alertes-production`, `audit-confiance`, `audit-signalement`,
  `audit-statut-auto`, `audit-quarantaines-non-signees`, `audit-email-rattacher`, `audit-vendeur-neutre`… verts.

## Geste de Julien
Aucun. Une fois en production, le message bloqué part en quarantaine au passage suivant (« Vérifié, c'est à moi » s'il
est à lui), et la réception redevient « fonctionne ».
