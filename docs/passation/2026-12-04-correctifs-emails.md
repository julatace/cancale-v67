# 4 déc. 2026 · R6 · correctifs-emails

Les quatre bugs de `docs/lancement/bugs-emails.md` (branche `claude/project-review-nsk5su`).
Banc : `scripts/audit-correctifs-emails.cjs` — il EXÉCUTE la vraie route `api/email-inbound.js`
contre la fausse base de `scripts/_faux-inbound.cjs` (e-mails inventés, aucune donnée réelle).

## 1. Boîte collective : l'expéditeur doit être authentifié

**Avant** : sur la boîte collective, l'enveloppe ne nomme que la boîte ; le vendeur venait des
en-têtes `To`/`Cc`, écrits par l'expéditeur. N'importe qui écrivait à la boîte (adresse en clair
dans le dépôt public) avec `To: <adresse prouvée de B>` et `From: Vinted <no-reply@vinted.fr>` :
fausse vente chez B, notification « Vendu » (mesuré au banc sur `origin/main` : `email_sale_*`
écrit chez B, `push_journal` aussi).

**Maintenant** (`api/_lib/expediteur-authentifie.js`, appelé dans la route juste après la
résolution du vendeur, avant toute écriture) — seulement quand l'enveloppe ne nomme que la boîte
collective (ou qu'un collecteur Gmail n'en donne aucune) :
- l'en-tête `Authentication-Results` de Gmail (authserv-id `mx.google.com`) doit dire DKIM
  « pass » (`header.d` / `header.i`) ou DMARC « pass » (`header.from`) pour un domaine EXACT de la
  liste (Vinted par pays, Vinted Go, Vestiaire, Leboncoin, eBay par pays, transporteurs ;
  sous-domaines permis ; jamais `vinted.*`, jamais `laposte.net`) ;
- commentaires entre parenthèses et chaînes entre guillemets retirés avant de lire (le résultat
  ARC et l'expéditeur de l'enveloppe y sont recopiés : un « ; » glissé fabriquerait un faux
  résultat) ;
- relais Apple « Masquer mon adresse » (683 e-mails Vinted mesurés le 5 nov.) : accepté si Apple
  a signé ET l'adresse a exactement la forme du relais (partie locale > 20 caractères, domaine
  encodé connu, 2 jetons pour icloud.com, 1 pour privaterelay.appleid.com) ;
- en-tête absent (ancien script) ⇒ **503** : rien rangé, l'e-mail reste dans Gmail (`vrm-a-reessayer`) ;
- en-tête lu mais pas d'expéditeur connu ⇒ quarantaine NEUTRE **sans adresse** (personne ne
  peut la réclamer ; jamais chez un vendeur ; jamais jetée).

`scripts/gmail-forwarder.gs` transmet désormais `authentification` sur le transfert ordinaire
(il ne le faisait que pour les codes de transfert).

**Geste de Julien** : recoller `scripts/gmail-forwarder.gs` dans la boîte collective. Tant que
l'ancien script tourne, les e-mails de la boîte collective restent dans Gmail « à réessayer »
(rien n'est perdu, rien n'est donné au mauvais vendeur).

**Reste** : pour le relais Apple, on s'en remet à Apple pour refuser un faux « vinted.fr »
(DMARC p=reject de Vinted). Les relais DuckDuckGo / SimpleLogin / AnonAddy ne sont pas
acceptés (aucune forme mesurée) : ils vont en quarantaine non réclamable. Un e-mail Vinted
authentique rejoué tel quel (signature intacte) avec un `To` non signé reste théoriquement
possible.

## 2. Bordereau / vente reconnus mais illisibles : gardés entiers

`garderInconnu(…, aVerifier = true)` aux deux échecs d'analyse : plafond 200 000 caractères
(plus 2 000), `type: 'inconnu'` (« à vérifier », plus « Information — rien à faire »), famille
notée. Corps plus long que le plafond ⇒ chaque pièce jointe dans SA ligne sœur
`email_ipj_{clé}_{i}` (chez le vendeur, nommée dans `pieces`), comme la quarantaine ; une pièce
pas rangée ⇒ rien n'est rangé (503, rejeu). `email_ipj_*` ajouté aux lignes LOURDES (sauvegarde,
export RGPD).

## 3. Le sujet d'abord

Sujet de message ou d'offre (« Nouveau message de… », « … t'a fait une offre ») ⇒ les branches
versement (« viré sur ton compte »), achat (« tu as acheté ») et vente (« a acheté ») ne lisent
plus le corps — texte écrit par l'acheteur. L'e-mail continue jusqu'aux branches offre et message.

## 4. Compte Vinted par adresse entière

`compteDeLEmail` étape b : l'adresse déclarée doit apparaître ENTIÈRE (bornes comme l'étape c) :
`myshop@gmail.com` ne désigne plus le compte de `shop@gmail.com`.

## Preuves

- `node scripts/audit-correctifs-emails.cjs` : 42 verts ; sur un arbre `origin/main` : 22 rouges.
- Mutations (chacune rend rouge) : garde collective éteinte, domaines par motif, commentaires
  gardés, authserv non vérifié, en-tête absent = ok, plafond 2 000 rétabli, sujet ignoré,
  sous-chaîne, pièces pas rangées, longueur du relais, jetons libres, relais sans signature Apple.
- Bancs existants qui simulent la boîte collective sans l'en-tête de Gmail : l'en-tête réel leur
  est ajouté (double-vente-ailleurs, litige-email, retours-emails, vestiaire-email,
  vestiaire-emails-autres, achat-attend-relais, notifications) — aucune assertion changée.
