# 11 déc. 2026 — Une extension qui se met à jour et s'adapte seule (ext. 5.613.0)

Julien : « L'extension doit pouvoir surtout s'adapter seule. »
Cause : son navigateur gardait la 5.476 (chargée « non empaquetée »), qui appelait `/api/v2/my_orders` ; Vinted répond 404
à cette adresse depuis le 23 nov. ; son compte principal n'était plus relu. La PR #1994 (5.611) fait dire « extension trop
ancienne » compte par compte ; ce lot (branche `claude/extension-autonome-11dec`, fusionnée avec #1994) ajoute :

1. la comparaison des façons de mettre l'extension à jour sans geste, et les gestes de Julien ;
2. une **configuration distante signée** (des données, jamais du code) que l'extension lit sur vrm.center ;
3. l'**auto-diagnostic** : une lecture essentielle qui échoue de façon répétée est signalée à VRM, dite une fois ;
4. « **Mettre à jour** » dans le panneau, la carte du logo et le robot quand l'extension est dépassée.

---

## 1. La mise à jour automatique — les vraies options

⚠️ `developer.chrome.com` est bloqué depuis le conteneur de cette session (hôte hors du réseau autorisé) : ce qui suit
vient de la documentation officielle telle que connue, **pas relue en ligne aujourd'hui**. Les points marqués (✓ dépôt)
sont mesurés dans le code ; le reste est à revérifier sur developer.chrome.com avant de s'y engager.

| voie | mise à jour seule ? | ce qu'il faut | limites |
|---|---|---|---|
| **Dossier chargé « non empaqueté »** (aujourd'hui) | **jamais** : Chrome ne relit pas un dossier chargé à la main | rien | chaque version = télécharger, remplacer, ⟳, dans CHAQUE Chrome. C'est ce qui a laissé la 5.476 tourner trois semaines. |
| **Chrome Web Store, liste « non répertoriée »** | **oui** : Chrome vérifie les mises à jour de lui-même toutes les quelques heures (de l'ordre de 5 h) et les pose sans geste ; l'extension peut aussi demander une vérification (`chrome.runtime.requestUpdateCheck`, déjà fait par `etatMiseAJour`, ✓ dépôt) | un compte développeur (**5 $ une fois**), la validation en deux étapes du compte Google, une fiche, une politique de confidentialité en ligne, l'examen de Google | examen de chaque version (souvent 1 à 3 jours, plus long pour une première extension qui lit des cookies sur plusieurs sites) ; **Manifest V3 : aucun code distant** — la configuration de ce lot est des DONNÉES, c'est permis ; une version qui ajoute une autorisation ou un site désactive l'extension chez chacun jusqu'à ce qu'il accepte. « Non répertoriée » : seule une personne qui a le lien l'installe, mais l'examen est le même. |
| **Microsoft Edge Add-ons** | oui (même principe) | compte gratuit, le MÊME paquet | utile seulement pour qui est sur Edge |
| **CRX auto-hébergé avec `update_url`** (vrm.center servirait le `.crx` et un `updates.xml`) | **refusé sur Windows et macOS** : Chrome n'installe une extension hors du Web Store que si une **politique d'entreprise** l'impose (`ExtensionInstallForcelist`, ou `ExtensionInstallSources` + liste autorisée), posée par un profil de gestion (Mac : profil de configuration ; Windows : registre/GPO). Linux seul accepte l'auto-hébergement. | une clé de signature du `.crx` ; pour chaque ordinateur, un profil de gestion | le navigateur affiche alors « Géré par votre organisation » ; **impossible à demander aux autres vendeurs** ; même pour Julien, c'est plus lourd que le Store. **Déconseillé.** |
| **Orion (iPhone/iPad)** | ⚠️ non mesuré. Orion installe depuis le Chrome Web Store et addons.mozilla.org ; qu'il **mette à jour** seul une extension venue du Store n'est pas vérifié (les pages de Kagi sont bloquées d'ici aussi, `docs/boutiques-extension.md` §1). Installée par fichier (`VRM-Orion.xpi`, aujourd'hui) : **jamais**. | une fiche Store (la même que Chrome) | à essayer sur son iPhone le jour où la fiche existe : installer depuis le Store dans Orion, puis voir si la version suivante arrive seule |
| **Safari iPhone** | — | une app conteneur sur l'App Store (Xcode, compte Apple 99 $/an) | hors sujet aujourd'hui |

### Recommandation
**Publier sur le Chrome Web Store en « non répertoriée ».** C'est la seule voie qui met à jour seule, sans geste, sur Mac
et Windows, pour Julien ET pour les autres vendeurs. Tout le reste du lot (configuration distante, auto-diagnostic) sert
justement à ce qu'entre deux examens de Google, l'extension suive seule les petits changements de Vinted.

Quand l'extension vient du Store, le navigateur pose `update_url` dans le manifeste installé ⇒ `origineInstallation()`
rend `'boutique'` ⇒ **le bouton « Mettre à jour » disparaît** du panneau, de la carte du logo et du robot (✓ dépôt,
`popup.js`, `vrm-badge.js` `majHtml`, `vrm-capte.js`), et l'app propose « Ajouter depuis Chrome Web Store » dès que
`LIENS_BOUTIQUES.chrome` (`src/navigateursServis.js`) porte l'adresse de la fiche.

### Les gestes de Julien (dans l'ordre ; aucun n'est fait par une session)
1. **Remplir** `public/legal/editeur.js` et `src/contact.js` (déjà dans « Gestes encore attendus ») : Google lit la page
   https://vrm.center/legal/extension.html ; des « à compléter » ⇒ refus. (La page dit désormais aussi la configuration
   signée et l'auto-diagnostic, ce lot.)
2. **Validation en deux étapes** sur le compte Google qui sera l'éditeur.
3. **Compte développeur** : https://chrome.google.com/webstore/devconsole → contrat → **5 $** une fois → nom d'éditeur
   `VRM`, e-mail de contact, vérifier l'e-mail, cocher « professionnel » (VRM est vendu par abonnement).
4. **Demander le paquet à une session** : `node scripts/paquet-chrome-store.cjs <dossier hors du dépôt>` fabrique
   `VRM-chromium.zip` (manifeste à la racine, vérifié : même version, ni `update_url` ni `key`, aucun `eval`), le dossier
   `visuels/` (5 captures + tuiles, données d'exemple) et `A-LIRE.txt`. Paquet 5.613.0 fabriqué et vérifié le 11 déc.
5. **Envoyer** : « + Nouvel élément » → le zip ; puis suivre `docs/chrome-web-store/README.md` étapes 3 à 7 (textes à
   coller : `docs/boutiques/chrome-web-store.md`) ; **Visibilité : non répertoriée** ; code distant : **Non**.
6. **Acceptée** : donner l'adresse de la fiche à une session (elle la pose dans `LIENS_BOUTIQUES.chrome`). Puis dans
   CHAQUE Chrome : `chrome://extensions` → supprimer la copie chargée à la main, installer depuis la fiche, se reconnecter
   une fois (deux VRM dans un même Chrome ⇒ l'app coupe les commandes).
7. **Orion** : installer depuis la même fiche dans Orion (iPhone), et dire à une session si la version suivante arrive seule.

### La clé de la configuration (geste de Julien, une fois)
- La configuration est signée côté serveur avec la variable Vercel **`VRM_CONFIG_CLE_PRIVEE`** (Production) : le texte
  PEM d'une clé privée ECDSA P-256 (`-----BEGIN PRIVATE KEY-----` …). Les retours à la ligne peuvent être écrits `\n`.
- La clé PUBLIQUE correspondante est dans l'extension : `CONFIG_CLES_PUBLIQUES.c1` (background.js).
- La clé privée de `c1` a été fabriquée par la session du 11 déc. et laissée **hors du dépôt**, dans le dossier de travail
  de la session (chemin donné à la coordinatrice dans le rapport, jamais son contenu dans un message ni dans git). Geste :
  Vercel → projet → Settings → Environment Variables → `VRM_CONFIG_CLE_PRIVEE` = le contenu de ce fichier, Production →
  Redeploy ; puis effacer le fichier et garder une copie dans son gestionnaire de mots de passe.
- Tant que la variable n'est pas posée : la route répond **503 `cle_absente`** et chaque extension garde ses valeurs
  intégrées (rien ne casse ; c'est le cas mesuré A2 de l'audit).
- **Perdue ou compromise** : fabriquer une nouvelle paire
  (`node -e "const c=require('crypto');const k=c.generateKeyPairSync('ec',{namedCurve:'P-256'});console.log(k.publicKey.export({type:'spki',format:'der'}).toString('base64'));require('fs').writeFileSync('/HORS/DU/DEPOT/c2.pem',k.privateKey.export({type:'pkcs8',format:'pem'}),{mode:0o600})"`),
  ajouter la publique sous un NOUVEL identifiant (`c2`) dans `CONFIG_CLES_PUBLIQUES`, changer `CONFIG_CLE_ID` dans
  `api/_lib/config-extension.js`, nouvelle version d'extension, poser la nouvelle variable ; retirer `c1` si compromise.

---

## 2. La configuration distante (`configdistante`, 5.613.0)

```
api/_lib/config-extension.js        la configuration (CONFIG_EXTENSION) + la signature + la route
api/compte.js                       GET /api/compte?mode=config-extension (public, données signées ; 12 fonctions inchangé)
vinted-sync-extension/background.js formeConfig · verifierConfig · configDistante · cheminCommandesConnu · statutFrAdapte ·
                                    commandeAuxNomsDuCode · clesListeCommandes · capacitesDepassees
vinted-sync-extension/content.js    remet à la page les chemins où apprendre (`vrmConfigPage`), par le canal privé
vinted-sync-extension/inject.js     `motifCfg` : traduit ces chemins en expressions (ICI) pour la capture passive
scripts/audit-config-distante.cjs   l'audit (vrai background.js, 67 contrôles, 11 mutations)
```

### Ce qu'elle permet
| clé | quoi | comment c'est employé |
|---|---|---|
| `apprendre.commandes` | OÙ la page « Mes commandes » charge sa liste : chemins à cases (`{n}`, `v{n}`), ou adresse `https://www.vinted.*` / `https://api.vinted.*` | la capture passive reconnaît la réponse (inject.js) ; la requête ENTIÈRE est apprise de SA page (`modeleDeRequete`) et rejouée telle quelle, seule la page change, sur l'hôte d'API si sa page l'a appelée là. **Rien appris ⇒ rien ne part** (règle de la 5.533 ; contrôle A3). |
| `champs.commande` | d'autres noms pour `transaction_id`, `status`, `title`, `date`, `transaction_user_status`, `conversation_id`, `price`, `photo_url`, `current_user_side`, `user_side` | essayés seulement si le nom du code MANQUE ; la valeur passe la MÊME règle (`commandeDeLaNouvelleListe`) |
| `champs.listeCommandes` | d'autres noms de la liste (`my_orders` d'abord) | apprentissage et rejeu |
| `statuts` | `{ contient, fr }` : un morceau de phrase, toutes langues ⇒ une phrase française **que la table du code contient déjà** | après la table du code (`statutFr`), jamais à sa place |
| `versionsMin` | la version minimale par capacité | `etatMiseAJour().depassees` ⇒ « Extension dépassée · mise à jour nécessaire » ; ne peut rien allumer |
| `version`, `emise`, `expire` | numéro croissant, dates | une version plus basse que celle rangée est refusée (rejeu) ; périmée ⇒ valeurs intégrées ; 200 jours au plus |

### Ce qu'elle interdit (par construction : toute autre clé ⇒ refusée ENTIÈRE)
- **ajouter une écriture** : aucune méthode dans la forme ; un chemin qui porte un mot d'écriture (`send`, `delete`,
  `mark_as_*`, `offer`, `accept`, `cancel`, `photos`, `messages`…) est refusé ; seule une lecture d'API (`api` ou `v{n}`
  dans le chemin) est acceptée ; un sous-chemin du chemin appris n'est jamais appris ;
- **viser un autre hôte** que `www.vinted.*` / `api.vinted.*` en https (imitation `api.vinted.fr.evil…`, `http:`, `//…`
  refusés) ;
- **retirer une garde ou monter un plafond** : ni garde, ni plafond, ni cadence ne sont dans la forme ;
- **exécuter** quoi que ce soit : aucune expression régulière (les cases sont traduites par le code), aucune fonction,
  `__proto__`/`constructor`/`prototype` refusés ;
- **fabriquer la requête des commandes** : elle reste apprise de la page.
Signature fausse, clé inconnue, forme fausse, retour arrière, périmée, absente (404, 503, réseau) ⇒ **valeurs intégrées**,
étiquette `config_*` au diagnostic, rien de cassé. Rangée dans `chrome.storage.local` (`vrmConfigDistante`), **re-vérifiée**
à chaque réveil du service worker ; relue au plus toutes les 6 h (15 min après un échec), avec la version servie.

### Modifier la configuration (sans nouvelle version d'extension)
1. Changer `CONFIG_EXTENSION` dans `api/_lib/config-extension.js` et **monter `version`**.
2. `node scripts/audit-config-distante.cjs` (A1 juge la configuration servie avec la VRAIE règle de l'extension).
3. PR, merge : les extensions 5.613+ la prennent dans les 6 h.

### La configuration n° 1 servie
Le chemin d'aujourd'hui (`/escrow-orders/api/v{n}/current-user/escrow-orders`, déjà connu du code : rien ne change) et
`versionsMin.commandes = 5.583.0` (le seuil de #1994). Aucun nom de champ, aucun statut : on n'invente rien ; la première
vraie entrée s'écrira le jour où Vinted changera un nom (l'auto-diagnostic le dira).

### À côté : les recettes de la 5.541
`public/recettes/vinted.json` (recettes de repérage, signées hors ligne, clé `k1` dont la privée est perdue) reste tel
quel. ⚠️ Sa section `adresses.commandes` peut FABRIQUER une requête de commandes (chemin + paramètres) : c'est contraire à
la règle de la 5.533 redite le 11 déc. Elle est inerte (aucune recette ne peut plus être signée avec `k1`) ; ne pas lui
redonner une clé sans retirer d'abord `adresses` — la configuration de ce lot couvre ce besoin en disant OÙ apprendre.

---

## 3. L'auto-diagnostic (`autodiag`, 5.613.0)
- Comptés dans l'extension (`noterPanneLecture`) : 404/410 de `my_orders` (`commandes_{sold|purchased}`), refus de la
  liste apprise (`commandes_liste_{sold|purchased}`, code ≥ 400), forme inconnue (`forme_{type}`, code `forme`).
- **3 échecs en 24 h** ⇒ la panne entre dans la fiche du navigateur `ext_appareil_{id}`, champ **`pl`** :
  `{ c: clé, s: code, p: chemin sans valeur (chiffres ⇒ {n}, sans paramètres), n, d, at, v: version }`, publiée aussitôt.
  Aucun identifiant de compte, aucun texte, aucune valeur lue (contrôle A6). Une lecture revenue efface la panne.
- **VRM le dit une fois** : `src/LigneFraicheur.jsx` (Ma journée) lit `pl` par `useEtatCapture` (`pannesLectureDe`,
  api/_lib/garde-capture.js) et pose un message « Vinted a changé une adresse que l'extension lit (code …). VRM l'a noté
  pour la corriger. » une fois par panne (`vrm_pannes_lecture_dites`, ce navigateur) ; `data-pannes-lecture` sur la ligne.
- **Pour la session suivante** (lecture seule) :
  `select id, data->'pl' from app_data where id like 'ext_appareil_%' and jsonb_array_length(coalesce(data->'pl','[]')) > 0;`
  puis corriger par la configuration (§2) si c'est un nom ou un chemin, sinon par une version.

## 4. « Mettre à jour » (panneau, carte du logo, robot)
Installée à la main et plus ancienne que la version servie (`/extension-version.json`), OU dite trop ancienne par
`versionsMin` : le panneau (`popup.js`), la carte du logo (`vrm-badge.js`) et le robot (`vrm-capte.js`, au premier
passage sur un site) disent « Version X disponible » / « Extension dépassée · mise à jour nécessaire », avec **« Mettre à
jour »** (le paquet SERVI seulement : `VRM-extension.zip` ou `VRM-Orion.xpi`, jamais une adresse reçue) et 3 lignes :
ouvre le fichier, remplace l'ancien dossier, `chrome://extensions` → ⟳ (Orion : ses 3 lignes). Venue du Store ⇒ rien.

## Preuves (11 déc.)
- `node scripts/audit-config-distante.cjs` : **67 ✅ 0 ❌** (vrai background.js dans un vm, clé de banc) — valide adoptée ;
  non signée, autre clé, charge modifiée, écriture (clé, méthode, 3 chemins), autre hôte (4 formes), plafond, garde,
  champ inconnu, statut inventé, périmée, retour arrière ⇒ refusées, valeurs intégrées ; absente (404, 503, réseau) ⇒
  valeurs intégrées ; route serveur (503 sans clé, enveloppe adoptée) ; inject.js `motifCfg` exécuté.
- `--mutations` : **11 mutations, 11 rouges** (signature ignorée, clés en trop, autre hôte, chemins d'écriture, retour
  arrière, phrase libre, configuration avant le code, chemins ignorés, seuil de panne à 1, chemin avec paramètres,
  périmée acceptée).
- Sur `origin/main` (`git archive`) : rouge (la règle n'existe pas).
- Voisins verts : `audit-coherence`, `audit-extension-zip`, `audit-recettes-distance`, `audit-commandes-nouvelle-liste`,
  `audit-statuts-langues`, `audit-extension-ventes-version`, `audit-quoi-de-neuf`, `audit-traduction`,
  `audit-appareils-extension`, `audit-fonctions-api`, et la série `AUDITS_FILTRE` (extension, version, commande, forme,
  appareil, capture, fraîcheur…).
- `npm run build`.

## Ce qui n'est PAS vérifié
- La documentation Chrome (fréquence de mise à jour, politique d'entreprise) n'a pas pu être relue en ligne (hôte bloqué).
- Orion : mise à jour depuis le Store non mesurée ; WebCrypto ECDSA dans le fond d'Orion supposé (déjà employé par les
  recettes 5.541, pas mesuré sur un vrai iPhone).
- Le panneau, la carte et le robot n'ont pas été rendus dans un banc pour le cas `depassees` (le cas « nouvelle version »
  l'est déjà par `scripts/bancs/carte-logo-boutique.cjs`).
- La vraie route en production : tant que `VRM_CONFIG_CLE_PRIVEE` n'est pas posée, elle répond 503 (attendu).
