# 23 déc. 2026 — L'extension qui tient debout (ext. 5.774.0)

Julien (23 déc.) : « tu dois être sûr que tout fonctionne, elle doit s'adapter si elle rencontre des problèmes »,
« envisage tous les cas de figure possibles », puis « Lance les 8 idées ». Cette branche (`claude/ext-solide-idees-23dec`,
partie de `claude/train-ext-14b-22dec`, PR #2410) porte les idées **1, 7, 8** et le **côté extension de l'idée 2**.
L'idée 6 (robustesse) est chez un autre agent ; la réception serveur (idée 5 et le serveur de l'idée 2) aussi :
**les formats qu'il doit tenir sont plus bas (§5 et §6)**.

Règles : `src/extSolide.js` (pures, bloc `<ext-solide-regle>`), recopiées dans `background.js` par
`node scripts/recopier-gardes-extension.cjs` (dans `GARDES_APP`). Contrôle : `node scripts/audit-ext-solide.cjs`
(80 contrôles sur le VRAI `background.js`, `--prouve` : 28/28 mutations rouges ; rouge sur le code d'avant).

## 1. Idée 1 — Vinted change sa réponse ⇒ la fonction s'arrête, rien ne part

- La vigie du 22 déc. (`vigievinted`, `VIGIE_POINTS`) jugeait déjà la FORME des réponses lues (noms et types des champs
  utilisés, jamais les valeurs) et le signalait à l'Administration. Elle connaît maintenant :
  - la **famille** de chaque point (`f` : `conversations`, `transactions`, `dressing`, `profil`, `favoris`, `avis`,
    `edition`, `creation`) ;
  - trois points de plus : `edition` (l'annonce relue avant une modification, GET `/api/v2/item_upload/items/:id`),
    `brouillon` (la réponse ACCEPTÉE à la création d'un brouillon, POST `/api/v2/item_upload/drafts`) et
    `favori_demande` (la conversation créée par la demande d'un favori, POST `/messaging/main/inquiries`). Une écriture
    n'est jugée que sur une réponse 2xx : un refus (400, 422…) n'est jamais une forme.
- **La porte** `porteSolide(sorte, secuSorte, uid)` est appelée par `gardeStricte` (sauf `lecture`) et par `garde`. La
  fonction du geste (`fonctionDeSorte`) dépend de familles (`FORME_DEPENDANCES`) :
  republier ← dressing, edition, creation · publier ← creation · favoris ← favoris, conversations ·
  offres ← conversations, transactions · modifier, baisse, masquer ← dressing, edition · messages ← conversations ·
  evaluation, bordereau ← transactions.
  Un événement de la vigie arrête la fonction seulement s'il est : un **champ utilisé disparu** ou **d'un autre type**
  (`cle-disparue:` / `type-change:`), atteint son seuil, vu par **CETTE version**, pas revenu (une réponse revue entière
  le lève), vu dans les 14 derniers jours. Un champ EN PLUS, un statut (404…), une page qui n'est pas du JSON : rien n'est arrêté (le signal reste).
- Refus : `{ ok:false, accepte:false, code:'forme', rienParti:true, fonction, error }` (« Vinted a changé sa réponse :
  … est arrêté(e), rien n’est parti. Mets l’extension à jour. »). Aucune requête ne part.
- **Dit une fois** : un fait `coupee` `{ f, r:'forme' }` au journal du robot (parlé), mémoire `vrmSolideDits` (30 j).
- La fiche du navigateur (`ext_appareil_{id}.data.vc[]`) porte en plus `f` et `coupe` (les fonctions arrêtées).
- Garde-fous inchangés : aucun n'est retiré, aucun contournement ; la porte n'ajoute QUE des refus.

## 2. Idée 7 — « Que s'est-il passé ? »

- La file d'actions note maintenant, sur chaque fait `action`, `rp` quand il est **prouvé** (`rpFile`) : `oui` (un
  brouillon créé, l'étape a parlé à Vinted : `parti`, `brouillon`…) ou `non` (porte, refus avant envoi, `rienParti`).
  Sinon rien : « pas su ».
- `crListe(journal)` garde les actions RATÉES (pas `faite`) — 10 au plus ; `crPhrases` donne trois phrases :
  quoi (« Baisse de prix · N° 12 — raison »), parti (« Rien n’est parti (vérifié) » / « Quelque chose est parti » /
  « Parti ou non : pas su »), geste (une table fermée `CR_GESTES` : attendre, demain, reprendre, vérifier, onglet,
  « Mets l’extension à jour », « Regarde sur le site »…). « Pas su » ne dit jamais « réessaie » : « Regarde sur le site ».
- Panneau de l'extension : la fiche du robot (`vrm-capte.js`) porte un bouton « Que s’est-il passé ? (N) » qui
  déroule la liste ; aucune action ratée ⇒ aucun bouton.
- App : `src/robot/RobotMaintenant.jsx` (chargé à la demande, hors démarrage) relit la présence avec la MÊME règle
  (`crListe`/`crPhrases` de `src/extSolide.js`), textes par `tr()` (`rj.cr.*`, 5 langues).

## 3. Idée 8 — le bilan de santé du jour

- Alarme `vrm-sante` (60 min, rattrapée par `rattraperMinuteries` sans `chrome.alarms`), plus un passage 90 s après le
  démarrage. `santeTick` ne fait le bilan qu'**une fois par 24 h** (`vrmSante.at`), rattrapé au premier réveil après.
- Constats, dans l'ordre (le premier vrai est dit) : `vrm` (pas reliée à VRM, `lienVrm` dit `false` prouvé),
  `stockage` (écriture/relecture d'une sonde ratée), `version` (une version plus récente servie, ou dépassée),
  `vinted` (onglet vinted.fr ouvert, UNE lecture GET `/api/v2/users/current` par l'onglet, dans le budget de lecture
  du compte, 401 ⇒ session expirée ; sans onglet aucune lecture), `file` (une action « en cours » depuis plus de
  30 min), `alarmes` (un réveil manquant qui n'a pas pu être reposé — il est d'abord REPOSÉ, sans rien dire), `place`
  (plus de 95 % du stockage du navigateur).
- « Pas su » (`null`) ne dit rien. Tout va bien ⇒ rien. Une ligne dite n'est pas redite tant que rien n'a changé ;
  réparé ⇒ un fait `sante_ok` muet (la ligne disparaît) ; un nouveau problème est dit.
- La ligne : au journal du robot (fait `sante`, parlé), sur la fiche du robot et dans « Maintenant » de l'app.

## 4. Idée 2 (côté extension) — fonctions coupées par VRM

- `rafraichirCoupees` relit au plus toutes les **2 h** la config signée (`CONFIG_URL`,
  `/api/compte?mode=config-extension`), à chaque réveil `vrm-sante` (toutes les heures,
  la relecture elle-même au plus toutes les 2 h).
- La liste est un champ **frère** `coupees` de l'enveloppe (jamais dans `charge` : `formeConfig` des versions
  publiées refuse toute clé inconnue et jetterait la config entière).
- Fonction coupée ⇒ la porte refuse `{ code:'coupee', rienParti:true, fonction }` (« … est coupé par VRM pour le
  moment ; rien n’est parti. ») ; fait `coupee` `{ f, r:'distance' }` dit une fois.
- Réponse lue SANS `coupees` ⇒ plus rien de coupé. vrm.center injoignable, réponse refusée, signature fausse, liste
  périmée ⇒ **rien ne change** (une liste déjà lue vaut jusqu'à son échéance, au plus 72 h).
- Lue par les portes Vinted (`garde`, `gardeStricte`) et, depuis le 23 déc. soir, par `secuGeste` pour Leboncoin et
  Vestiaire (§6 bis). eBay : pas encore.

## 5. Format pour le serveur — le signal (idée 5)

Rien de nouveau à recevoir : la fiche `ext_appareil_{id}` (déjà publiée par `publierAppareil`), champ `data.vc` :

```
vc: [{ p, c, ch, prem, dern, n, ver, rev, cles, f, coupe }]
  p      point : boite conversation transaction commandes commandes_escrow annonces annonce profil favoris avis
                 + edition brouillon favori_demande (23 déc.)
  c      chemin gabarit (« /api/v2/item_upload/drafts »)
  ch     changement : « cle-disparue:items[].price » · « type-change:items[].price:objet>number » · « statut:404 » ·
         « pas-json » (motif RE_VIGIE_CH = RE_CHANGEMENT de api/_lib/admin-vinted.js)
  prem dern  ms ; n nombre de fois ; ver version de l'extension ; rev ms du retour à la normale (ou null)
  f      famille (ci-dessus, §1)                              — NOUVEAU
  coupe  fonctions arrêtées par la porte de forme (codes §6)  — NOUVEAU, [] sinon
```
Aucune valeur, aucun identifiant, aucun pseudo (`audit-ext-solide` F6, `audit-vigie-vinted`).
`POINTS_VINTED` (api/_lib/admin-vinted.js) a reçu les trois points (S1 de `audit-vigie-vinted` exige les mêmes listes).

## 6. Format pour le serveur — la liste des fonctions coupées (idée 2)

Dans la réponse JSON de `GET /api/compte?mode=config-extension`, à côté de `format, cle, charge, sig` :

```
coupees: {
  cle:    "c1",                                   // la même clé que la config (CONFIG_CLES_PUBLIQUES)
  charge: "<JSON en texte, ≤ 4000 caractères>",
  sig:    "<ECDSA P-256, SHA-256, signature brute r||s (ieee-p1363), base64>"   // sur les octets UTF-8 de charge
}
charge = { "format": 1, "nom": "vrm-ext-coupees", "emise": <ms>, "jusqua": <ms>, "f": ["republier", …] }
  jusqua > maintenant ; jusqua − emise ≤ 72 h ; emise ≤ maintenant + 10 min ; f : 20 codes au plus
  codes : republier publier favoris offres modifier baisse masquer messages evaluation bordereau, ou "tout"
  (un code inconnu est ignoré)
```
Pas de liste ⇒ rien de coupé. Le serveur peut mettre la réponse en cache (l'extension la relit ≤ toutes les 2 h).
Node : `crypto.sign('sha256', Buffer.from(charge), { key, dsaEncoding: 'ieee-p1363' }).toString('base64')`.

## 6 bis. Compléments du 23 déc. soir (route serveur prête sur `claude/ext-pilotage-23dec`)

**Les signaux de panne PARTENT vers VRM** (`pannesTick`, capacité `pannesvrm`) :
`POST /api/compte?mode=rapport-extension&quoi=panne`, `Authorization: Bearer <session VRM>`, corps `{ pannes: [...] }` au
format de la route (`fonction` = le point de la vigie, `version`, `type` : `champ-manquant` · `forme-changee` ·
`statut-http` · `autre`, `champ` = le chemin technique, `n` = ce qui n'est pas encore parti). Règle partagée
`ligneDePanne` (src/extSolide.js) : aucune autre clé ; un chemin avec 4 chiffres d'affilée ou « @ » part SANS champ (le
lot n'est jamais refusé pour lui) ; sous le seuil, rien.
- Source : la vigie locale (30 événements au plus : la limite de taille). `vrmPannesEnvoi` retient, par événement
  (`p|ch|prem`), le nombre déjà parti ; un événement oublié par la vigie est oublié ici aussi.
- Un essai par réveil `vrm-sante` (toutes les heures, rien dans la 1re minute du fond), 20 lignes par envoi, 30 par heure.
- Réponse ratée (503 « migration-070 » ou base, 401, 429, 5xx, réseau) : rien n'est effacé, rien avant 1 h (la pause est
  posée AVANT l'envoi). 400 sur un lot : il repart ligne par ligne ; une ligne refusée seule ne repart plus.
- Sans session VRM : rien.

**Leboncoin et Vestiaire se coupent** (`porteSite`, capacité `coupesites`) : codes `lbc` et `vestiaire` dans la même liste
signée `coupees.f`. Lus par la porte de sécurité des gestes de ces sites (`secuGeste`, plateformes `leboncoin` /
`vestiaire`) : refus `{ code: 'coupee', rienParti: true, fonction: 'lbc' | 'vestiaire' }`, dit une fois au robot
(« Actions sur Leboncoin coupé par VRM pour l’instant… »). **« tout » est l'arrêt d'urgence : il coupe TOUTES les écritures (Vinted, Leboncoin, Vestiaire) ; libellé « Tout (toutes plateformes) ».** Les lectures (captures) ne
passent pas par cette porte : elles continuent. `src/extension/pilotageRegle.js` (`FONCTIONS_EXT`) porte les deux codes
sur cette branche ; `audit-ext-solide` L5 exige la même liste des deux côtés. À la fusion avec `claude/ext-pilotage-23dec`,
garder la ligne qui contient `lbc` et `vestiaire` (le reste du fichier est identique) ; l'Administration
(`src/admin/BlocExtension.jsx`) montre alors deux interrupteurs de plus. Libellés à poser dans `ep.f.*`
(`src/i18n/langues/*/extPilotage.js`, branche pilotage) — fr : tout « Tout (toutes plateformes) », lbc « Leboncoin (tous les
gestes) », vestiaire « Vestiaire (tous les gestes) » (`LIBELLES_FR` de `pilotageRegle.js`) ; en : « Everything (all platforms) »,
« Leboncoin (all actions) », « Vestiaire (all actions) » ; es : « Todo (todas las plataformas) », « Leboncoin (todas las
acciones) », « Vestiaire (todas las acciones) » ; it : « Tutto (tutte le piattaforme) », « Leboncoin (tutte le azioni) »,
« Vestiaire (tutte le azioni) » ; de : « Alles (alle Plattformen) », « Leboncoin (alle Aktionen) », « Vestiaire (alle Aktionen) ».

## 7. Version, capacités

`5.774.0` (numéro donné par le coordinateur des trains) : `CODE_VERSION`, manifeste, `EXT_ATTENDUE`,
`extension-version.json`, zips refaits (`node scripts/zip-extension.cjs`). `EXT_CAPACITES` : `formeporte`
(`porteSolide`), `coupees` (`rafraichirCoupees`), `quesestil` (`rpFile`), `santejour` (`santeTick`), toutes 5.774.0.
Quoi de neuf : `ext-solide`.

Geste de Julien : aucun (installer la 5.774.0 quand elle sera servie).
