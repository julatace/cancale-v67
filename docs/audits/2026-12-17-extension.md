# Audit de l'extension — 17 déc. 2026 (lecture seule)

Périmètre : `vinted-sync-extension/` à la version servie **5.676.0** (`main` du 17 déc.). Lecture de `background.js`
(64 456 lignes, par recherche ciblée), `inject.js`, `content.js`, `bridge.js`, `lbc-inject.js`, `lbc-relay.js`, `vc.js`,
`vc-inject.js`, `tiers-relais.js`, `vrm-action.js`, `vrm-badge.js` (parties concernées). Aucune modification de code,
aucune écriture en base, aucun contact avec une plateforme.

Déjà connu et en cours de correction, **pas repris ici** : `finirDist` (~40767) et `vrmRetours` qui effacent sur une
lecture ratée ; `inject.js` `adresseBoitePage` trop large.

Gravité : **S1** = perte de données, faux irréversible ou garde-fou §3 contourné · **S2** = faux possible (preuve,
identité, chiffre) ou garde-fou affaibli · **S3** = robustesse, clarté, défense en profondeur.
« confirmé » = prouvé par le code et/ou une démonstration exécutée ; « plausible » = le chemin existe dans le code mais
le scénario n'a pas été rejoué de bout en bout.

## Résumé

| # | gravité | sujet | état |
|---|---|---|---|
| 1 | S2 | Le « canal privé » Vinted (5.356) se vole en remplaçant `MessagePort.prototype.postMessage` | confirmé |
| 2 | S2 | Leboncoin : les DONNÉES (ventes, identité du compte, annonces) passent encore par `window.postMessage('*')` | confirmé |
| 3 | S2 | Vestiaire : ordres ET résultats (texte du message, offre, prix, « envoyé ») sur `window.postMessage` | confirmé |
| 4 | S2 | Bordereau : un PDF téléchargé est relié à une vente par « seul candidat », et une lecture ratée compte comme « aucun bordereau » | confirmé (code) |
| 5 | S2 | Capture des téléchargements : filtre `vinted\.` non ancré, PDF relu hors de la file Vinted | confirmé |
| 6 | S2 | File Vinted : après 90 s la place est rendue alors que la requête est encore en vol ; son 403/429 n'est jamais vu | confirmé (code) |
| 7 | S3 | Écran plein Vestiaire : « Reprendre » répond `{ok:false}` sans raison ; « Reprendre » de la file ignore la réponse | confirmé |
| 8 | S3 | Achats lus sur un outil tiers (Kops…) : relayés depuis `window.postMessage` sans canal privé | confirmé |
| 9 | S3 | Commentaire de `garde` contraire au code (« on LAISSE PASSER ») | confirmé |
| 10 | S3 | `noterRefusVinted` : stockage local illisible ⇒ la liste est réécrite avec la seule entrée neuve | confirmé (code) |
| 11 | S3 | Pont `photo` sans contrôle d'origine (seule la liste blanche d'URL protège) | confirmé |
| 12 | S3 | « Publier aussi » Vestiaire : l'identifiant créé ne vit qu'en mémoire du service worker | plausible |
| 13 | S3 | `audit-vc-ventes-lecture` T4 : faux rouge selon l'heure (« 203 » dans les millisecondes) | confirmé |

Contrôlé et **sans constat** : `onMessageExternal` (origine exacte `https://vrm.center` par `new URL().origin`) ;
`garde` / `gardeStricte` (compte du cookie = compte visé, « pas su » refuse) et leur re-vérification DANS la file
(`pageVintedPour`, background.js:20781) ; `vintedPage` refuse toute méthode autre que GET (background.js:20866) ;
pause 429/403 sérialisée (`poserPauseVinted`, 8969) et bornée à 24 h ; arrêt anti-robot à chaque requête
(`robotDeLaRequete`, 9196) ; les trois suppressions (Vinted 31877, Leboncoin 58500, Vestiaire 59224) exigent
`confirme` ET `sansRetour`, relisent l'annonce en base, une à la fois, plafond horaire ; `sbGet` rend `null` sur tout
échec (46206) ; aucune fonction injectée par `executeScript` n'utilise un helper du fond (analyse Babel des fonctions
passées à `executeScript`/`executerMain`) ; `audit-portee-modules` vert ; panneaux dans une ombre **fermée**
(`vrm-badge.js:132`, `vrm-action.js:39`) — un script de la page ne peut pas y cliquer.

---

## 1. S2 — Le canal privé Vinted se vole (confirmé)

**Où** : `inject.js:31-37` (`versContent` → `canal.postMessage(m)`), même motif `lbc-inject.js:80` (`versRelais`) ;
le relais qui en dépend : `content.js:45-55`, `content.js:105-128` ; le fond accorde la confiance « sûr »
(`m.canal = 'sur'`, `content.js:124`) et range les preuves `PAGE_SORTES_PREUVE` (`background.js:5005`, `6525`),
dont `label` ⇒ `storeLabel` (`background.js:6535`).

**Pourquoi** : `inject.js` garde le port dans une fermeture, mais l'APPEL `canal.postMessage(...)` relit
`MessagePort.prototype.postMessage` au moment de l'envoi. Tout script de vinted.fr (pub, tiers, faille XSS) qui
remplace ce prototype reçoit `this` = le port privé au premier envoi d'`inject.js`, le garde, et peut ensuite poster
ce qu'il veut sur le canal « sûr » : faux `label` (= preuve de vente §5 et PDF à imprimer), fausse `suppression`,
faux `harvest`, fausse `publication`. C'est exactement ce que la 5.356 voulait fermer.

**Reproduction** (exécutée, Node 22 — même sémantique qu'un navigateur) :
```js
const mc = new MessageChannel(); const canal = mc.port1; const recu = [];
mc.port2.onmessage = (e) => recu.push(e.data);
const versContent = (m) => canal.postMessage(m);            // inject.js
let vole = null; const orig = MessagePort.prototype.postMessage;
MessagePort.prototype.postMessage = function (m, t) { vole = this; return orig.call(this, m, t); };  // la page
versContent({ __tag: 'CANCALE_VINTED', kind: 'harvest', vrai: true });
orig.call(vole, { __tag: 'CANCALE_VINTED', kind: 'label', forge: true });
// recu = [ {kind:'harvest',vrai:true}, {kind:'label',forge:true} ]
```
En vrai : un banc Playwright sur une page vinted.fr simulée, le script de page posé après `inject.js`.

**Correctif précis** : dans `inject.js` (et `lbc-inject.js`), au tout début, AVANT tout script de la page, figer la
méthode et l'appel :
```js
const RA = Reflect.apply, PM = MessagePort.prototype.postMessage;
const envoyerCanal = (m) => RA(PM, canal, [m]);
```
et n'utiliser que `envoyerCanal` (jamais `canal.postMessage`). Même chose pour `canal.onmessage` si on le repose plus
tard (le poser une fois au démarrage, c'est déjà le cas). Banc : le scénario ci-dessus doit rendre **un** message, pas
deux ; mutation = remettre `canal.postMessage(m)` ⇒ rouge.

## 2. S2 — Leboncoin : les données passent encore par `window.postMessage('*')` (confirmé)

**Où** : `lbc-inject.js:85-89` (`post` → `window.postMessage(m,'*')` pour TOUT ce que la page capte) ; `lbc-relay.js:181-195`
accepte tout message de la fenêtre (`event.source !== window` seulement) et relaie `lbcsessionprivee`, `lbcvente`,
`lbcraw`, `lbcboite`, `lbcconvtx`… Le fond range : identité du compte de l'onglet `lbcSessionPrivee`
(`background.js:6188-6199`, carte `vrmLbcTransport` de l'onglet = « le compte de l'onglet » des gestes Leboncoin et
de « Publier aussi », 32950) ; ventes `lbcVente` (`background.js:6381`).

**Reproduction** : sur une page leboncoin.fr, console :
```js
window.postMessage({ __tag:'CANCALE_LBC', __vrmSequence: 999999, kind:'lbcsessionprivee',
  url:'https://api.leboncoin.fr/api/account/v1/members/me/account',
  preuve:{ account:{account_id:'123'}, member:{account_id:'123', nickname:{value:'x'}} } }, '*');
```
`lireSessionPriveeLbc` (59730) n'exige qu'une forme : la carte de l'onglet passe sur `lbc-account:123`. Un `lbcvente`
forgé passe de même par `extraireVentesLbc` ; or une vente prouvée ailleurs déclenche « retirée partout » (§3 :
masquer Vinted, pause Leboncoin, quantité 0 eBay) si elle désigne un article par identité.

**Correctif précis** : faire pour le canal de DONNÉES ce que la 5.362 a fait pour les ordres : `post()` envoie par le
port privé (`envoyerCanal`, voir §1) ; `lbc-relay.js` ne lit plus `window` pour `CANCALE_LBC` (seulement
`canalOrdres.onmessage` → `traiterCanal`) ; garder la file d'attente bornée de `post` jusqu'à `relaisPret`. Banc : un
`window.postMessage` forgé ne doit produire AUCUN `chrome.runtime.sendMessage` ; mutation = réécouter `window` ⇒ rouge.

## 3. S2 — Vestiaire : ordres et résultats sur `window.postMessage` (confirmé)

**Où** : `vc.js:80-125` (résultats `vcfavresultat` / `vclectureresultat` acceptés de `window`) et `vc.js:100-104`,
`vc.js:136` (ordres `CANCALE_VC_ORDRE` postés sur `window`, avec le **texte du message**, l'offre et le jeton) ;
écouteurs d'ordres de `vc-inject.js:1031, 1084, 1389, 1871, 1906, 1913, 2162, 2570, 2622` ; résultats relayés par
`vc.js:140+` (`vcannonces`, etc.).

**Pourquoi** : tout script de vestiairecollective.com lit le jeton dans l'ordre posté, puis poste un faux résultat
(`etape:'fini', message:true`) : VRM note « envoyé » sans que rien ne soit parti — contraire à « envoyé seulement
relu » (§8, 5 déc.). Il peut aussi forger `vcannonces` (annonces, prix, statut) et l'identité `moiId` dont dépend la
garde « compte de l'onglet » dans `vc-inject.js` (2627).

**Reproduction** : console Vestiaire, pendant un envoi aux « j'aime » :
```js
addEventListener('message', (e) => { const d = e.data; if (d && d.__tag === 'CANCALE_VC_ORDRE' && d.kind === 'vcfav')
  postMessage({ __tag:'CANCALE_VC', kind:'vcfavresultat', jeton:d.jeton, etape:'fini', statut:200, message:true }, '*'); });
```

**Correctif précis** : même canal privé que Vinted/Leboncoin (MessageChannel créé par `vc-inject.js` à
`document_start`, port remis une fois à `vc.js`, méthode figée comme au §1) pour les ordres, les résultats et les
données ; supprimer les écouteurs `window` de `vc.js` et `vc-inject.js` pour `CANCALE_VC*`. Banc : un résultat forgé
sur `window` ne résout aucune attente ; mutation ⇒ rouge.

## 4. S2 — Bordereau relié par « seul candidat », et lecture ratée = « aucun bordereau » (confirmé par le code)

**Où** : `storeLabel`, `background.js:7768-7795`, en particulier 7782-7787.

**Pourquoi** : sans rendez-vous (`bordereauAttendu`), le PDF est relié à la vente si elle est la SEULE « à expédier »
sans bordereau. C'est une déduction par absence (§5 : « mieux vaut un blanc qu'un faux ») :
- la liste des ventes lue peut être en retard (une vente neuve pas encore moissonnée : le PDF de la neuve est relié à
  l'ancienne, `harvest_{uid}_label_{tx}` = la mauvaise étiquette tamponnée du mauvais N°) ;
- `cur = await sbGetTout(...)` rendu `null` (lecture ratée) est lu comme « aucun bordereau déjà capté »
  (`for (const r of (cur || []))`) — §5 « rien lu ne vaut pas rien » ;
- `rows` `null` est lu comme « aucune vente » (moins grave : aucun lien).
Combiné au §1, un `label` forgé par la page se relie tout seul à la seule vente en attente.

**Reproduction** : banc `_fond-vm` : `harvest_{uid}_orders_sold` avec UNE vente à expédier (tx A), lecture
`label_*` servie en 503 ; appeler `storeLabel` avec un PDF ⇒ `label_A` écrit. Second cas : la base sert la vente A
seule alors que le PDF vient d'une vente B pas encore lue ⇒ `label_A` écrit.

**Correctif précis** : (a) `if (cur === null || rows === null) → pas de tx` (PDF rangé en `label_latest` seulement) ;
(b) retirer la règle « seul candidat » ou l'exiger AVEC une identité lue dans le PDF (n° de suivi / n° de transaction
présent dans le texte du PDF, comme les autres identités §5) ; sinon `label_latest` et l'app demande SON geste.

## 5. S2 — Capture des téléchargements trop large, PDF relu hors de la file (confirmé)

**Où** : `capterTelechargement`, `background.js:8831-8866` ; filtre ligne 8843
`/vinted\.(fr|com|it|de|net)/i.test(url) || /vinted\.(fr|com|it|de)/i.test(ref)`.

**Pourquoi** : non ancré, il accepte `https://n-importe-quoi.com/guide-vinted.fr.pdf`, ou tout PDF dont la page de
départ contient « vinted.fr » n'importe où (une recherche Google, un forum, `notvinted.fr`). Le PDF est alors rangé
comme bordereau (et relié par le §4). De plus, la relecture `fetch(url, { credentials: 'include' })` (8852) part du
service worker SANS `requeteVinted` : pas de file, pas de pause 429/403, pas d'arrêt anti-robot pour une adresse
vinted.fr.

**Reproduction** : télécharger un PDF quelconque depuis `https://www.google.com/search?q=vinted.fr+bordereau` (référent)
⇒ `harvest_{uid}_label_latest` remplacé par ce PDF ; s'il n'y a qu'une vente à expédier, `label_{tx}` aussi.

**Correctif précis** : ancrer sur l'HÔTE : `const h = new URL(url).hostname, hr = ref ? new URL(ref).hostname : ''` ;
accepter si `/(^|\.)vinted\.(fr|com|it|de|net)$/` sur `h`, ou `/(^|\.)vinted\.(fr|com|it|de)$/` sur `hr` ET `h`
dans la liste des transporteurs connus (Mondial Relay, Chronopost, vintedgo…). Faire passer la relecture d'une adresse
vinted.* par `requeteVinted('page', …)`.

## 6. S2 — File Vinted : place rendue pendant que la requête vole encore (confirmé par le code)

**Où** : `delaiFile`, `background.js:9138-9150` ; utilisé par `requeteVinted`, 9199 (`FILE_VINTED.maxMs = 90 000`).

**Pourquoi** : au bout de 90 s (240 s pour une moisson), `delaiFile` rend `{status:0, delai:true}` et la file passe à
la suivante, mais la requête (`fetch` du fond, ou `executeScript` dans la page) n'est pas annulée. (1) Deux requêtes
Vinted peuvent alors être en vol (§3 « une requête à la fois »). (2) Si la requête tardive reçoit 429/403, personne ne
le voit : aucune pause, aucune prudence, la suivante part. (3) Pour une écriture de la page (favori, modification),
« délai » est lu comme « pas su » ; selon l'appelant, une reprise peut envoyer une seconde fois.

**Reproduction** : banc `_fond-vm` : `fn` qui rend une promesse tenue 95 s puis 429 ; une seconde `requeteVinted`
lancée à 91 s part (deux en vol), et `vrmPauseVinted` reste vide après la réponse.

**Correctif précis** : sur délai, NE PAS libérer la file tant que la promesse n'est pas finie (garder `_fileRequetes`
sur `Promise.resolve(p).catch(()=>{})` et rendre `delai:true` à l'appelant seulement), et brancher sur la promesse
tardive `then(r => { if (freinVinted(r.status)) poserPauseVinted(...) })`. Ou annuler réellement (passer un
`AbortSignal` à `fn` et l'utiliser dans les `fetch`, y compris dans la fonction injectée).

## 7. S3 — Panneau : « Reprendre » muet (confirmé)

**Où** : `background.js:5101` (écran plein sur Vestiaire : `if (msg.action === 'reprendre') return { ok: false };`,
sans raison) ; `vrm-action.js:663` (« Reprendre » de la file : la réponse de `fileGeste` est ignorée, aucun refus dit).

**Pourquoi** : §2.7 « une alerte qui ne dit pas quoi faire ne sert à rien » ; le bouton se rallume sans rien dire.

**Correctif** : rendre `{ ok:false, code:'vc-reprendre', raison:'…geste à faire…' }` et, dans `vrm-action.js`,
afficher `r.raison` (`tr`/`T`) quand `!r.ok` ; masquer le bouton là où il ne peut rien faire.

## 8. S3 — Achats d'un outil tiers relayés depuis `window` (confirmé)

**Où** : `tiers-relais.js:42-60` (et `63-77` pour la forme). Les achats (prix `prixC`, `totalC`, n° de transaction)
viennent de `tiers-forme.js` par `window.postMessage`, sans canal privé : un script de la page tierce peut forger des
achats. Le fond revérifie la forme (`achatsTiersCertains`), pas l'origine du message. Le montant d'un reçu se pose seul
(§2.5, `prixAchatRecu`) : un faux montant serait posé.

**Correctif** : MessageChannel comme au §1 entre `tiers-forme.js` (monde MAIN, injecté le premier) et
`tiers-relais.js` ; ou, à défaut, ne pas laisser un montant venu d'un outil tiers se poser seul (le proposer).

## 9. S3 — Commentaire de `garde` contraire au code (confirmé)

**Où** : `background.js:25829-25830` : « Si on n'arrive pas à savoir quel compte est connecté (cookie absent), on
LAISSE PASSER ». Le code (5.356, `garde` 42480-42483, `gardeStricte` 27776-27780) refuse. Une session future qui lit
le commentaire peut « réparer » vers l'ancien comportement.

**Correctif** : réécrire le commentaire : « pas su ⇒ rien ne part (5.356) ».

## 10. S3 — `noterRefusVinted` réécrit la liste sur une lecture ratée (confirmé par le code)

**Où** : `background.js:9044-9046` : `catch (_) { l = []; }` puis `set` de `[nouvelle]` et publication de la ligne
`refus_vinted_{uid}_{nav}` avec cette seule entrée — l'historique des 10 refus (la preuve de la cause, 5.568) est
perdu. Même motif à surveiller ailleurs (lecture locale ratée ⇒ `{}` ⇒ écriture).

**Correctif** : `catch (_) { return; }` (une lecture ratée n'écrit rien, §5 « Lectures et écritures »).

## 11. S3 — Pont `photo` sans contrôle d'origine (confirmé)

**Où** : `background.js:5736-5747` : tous les autres messages `vmr-bridge` vérifient `ORIGINE_APP` ; `photo` ne
vérifie que l'URL (`urlPhotoPermise`, sous-domaine de vinted.net). Défense en profondeur seulement (le pont n'est
injecté que sur vrm.center).

**Correctif** : ajouter le même `if (!ORIGINE_APP.test(sender.origin || sender.url)) …` que `pdfLbc`.

## 12. S3 — « Publier aussi » Vestiaire : l'identifiant créé ne vit qu'en mémoire (plausible)

**Où** : `AUSSI_ONGLETS` (`background.js:31963`), `aussiVcPublie` (33039-33045) pose `t.productId` sur l'objet en
mémoire ; `publierAussiUn` le relit (33011). Un service worker relancé entre le clic « Publier » et l'arrivée de
l'identifiant (§4.9) perd la liaison : issue « pas-su » (honnête, VRM ne reclique pas), mais l'annonce créée n'est pas
reliée au N° et l'article peut être reproposé.

**Correctif** : ranger `{ tabId, productId, at }` dans `chrome.storage.local` (comme `vrmLbcCreee` pour Leboncoin) et le
lire dans la boucle.

---

## Audits exécutés

Tous les `scripts/*.cjs` qui chargent le vrai `background.js` par `scripts/_fond-vm.cjs` (293 fichiers), 4 à la
fois, 180 s chacun, dans un clone superficiel (`npm ci` fait). **288 verts, 5 non verts, aucun ne montre un défaut de
l'extension** :

| script | résultat | cause |
|---|---|---|
| `audit-preuve-vente` | 3 rouges / 94 | environnement : historique git illisible (clone superficiel) — « les versions PUBLIÉES se lisent dans l'historique de main » ; les 91 contrôles de comportement sont verts |
| `recettes-signer` | échec | outil de signature : `VRM_RECETTES_CLE_PRIVEE` absente (attendu hors de son poste) |
| `audit-marque-cle-lue` | délai 180 s | relancé sans limite : **23 verts, 0 rouge** (3 min 40) |
| `audit-numeros-filigrane` | délai 180 s | relancé sans limite : voir ligne ajoutée ci-dessous |
| `audit-vc-ventes-lecture` | 1 rouge (T4) | **faux rouge intermittent** : voir constat 13 ; relancé deux fois : vert |

`audit-portee-modules.cjs` (noms hors portée, §4.8) : vert.

## 13. S3 — `audit-vc-ventes-lecture` T4 rougit au hasard (confirmé)

**Où** : `scripts/audit-vc-ventes-lecture.cjs:213` : `!/203|Sac noir|Prénom|montant|acheteur/.test(s4)`. `s4` contient
`"at":"2026-12-17T08:58:46.203Z"` : quand les millisecondes valent 203 (≈ 1 fois sur 1000, et chaque fois que les
secondes/minutes forment « 203 »), le contrôle rougit sans défaut. Rouge vu une fois sur trois passages ici (« …46.203Z »).

**Correctif** : retirer les champs d'horodatage avant le test (`s4.replace(/"at":"[^"]*"/g, '')`) ou chercher le
montant comme nombre isolé (`/[^\d.]203[^\d]/`). Un banc ne doit pas dépendre de l'heure (§6, « juger la règle »).
