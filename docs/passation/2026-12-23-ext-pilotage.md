# 23 déc. 2026 — Piloter l'extension chez les clients (idées 2 à 5 de « Lance les 8 idées »)

Branche `claude/ext-pilotage-23dec`. Côté serveur, Administration et app. **La lecture côté extension est faite par un
autre agent** (idées « extension solide », branche `claude/ext-solide-idees-23dec`) : le FORMAT ci-dessous est le
contrat entre les deux.

## Ce qui est livré

| idée | où | en clair |
|---|---|---|
| 2. Interrupteur à distance par fonction | `api/_lib/pilotage-extension.js`, Administration → « Extension chez les clients » | 10 fonctions (republication, favoris, offres, contre-offres, modification, baisse, masquage, relances, Leboncoin, Vestiaire), chacune « coupée pour tous » avec une raison courte et l'heure ; « Rétablir » ; chaque geste au journal |
| 3. Nouvelle version d'abord pour le propriétaire | même route + `src/MajExtension.jsx` + `src/extension/pilotageRegle.js` | la version de l'app (EXT_ATTENDUE) n'est proposée qu'à lui ; les clients restent invités à la version « pour tous » ; elle avance sur **SON clic « Proposer à tous » (réglage par défaut)**, ou seule après 24 h sans aucune panne LUE s'il allume « Seule après 24 h sans panne » |
| 4. Revenir à la version d'avant en un clic | `public/versions/` (zips figés), `scripts/archiver-extension.cjs`, Administration | « Revenir à la X » (confirmé) : tous (lui compris) voient « Reviens à la X » et le pas à pas, avec le zip GARDÉ de X ; « Fin du retour » |
| 5. Rapport des pannes | `POST /api/compte?mode=rapport-extension&quoi=panne`, migration **070** (pas appliquée) | signaux anonymes, plafonnés, refusés en entier s'ils sont mal formés ; Administration : pannes des 7 jours groupées, vendeurs touchés, version |

Aucune 13e fonction : tout passe par `api/compte.js` (trois aiguillages, `audit-fonctions-api` vert).

## LE FORMAT (contrat avec l'extension)

### Lire les coupures et la version : `GET https://vrm.center/api/compte?mode=config-extension&quoi=pilotage`

Publique (aucune session), aucune donnée d'un vendeur, gardée 60 s au cache partagé. Réponse 200 :

```json
{ "format": 1, "cle": "c1" | null, "charge": "<JSON en texte>", "sig": "<base64 r||s>" | null }
```

`charge` (le texte EXACT qui est signé) :

```json
{
  "format": 1, "nom": "vrm-pilotage-extension", "emise": "2026-12-23T10:00:00.000Z",
  "coupures": { "republication": { "raison": "Vinted a changé le formulaire", "depuis": "2026-12-23T09:58:00.000Z" } },
  "deploiement": { "tous": "5.761.0" | null, "retour": "5.747.0" | null }
}
```

- `sig` : ECDSA P-256 / SHA-256, format `ieee-p1363`, **la même clé que la configuration distante**
  (`VRM_CONFIG_CLE_PRIVEE`, clé publique déjà dans `CONFIG_CLES_PUBLIQUES` de background.js, id `c1`). Clé absente
  ⇒ `sig: null`, `cle: null`.
- Règle proposée à l'extension : signature valide ⇒ appliquer ; `sig: null` ⇒ n'appliquer QUE les coupures (elles ne
  peuvent que couper) ; signature présente mais fausse ⇒ rien. `nom` ≠ `vrm-pilotage-extension` ou `format` ≠ 1 ⇒ rien.
- Une fonction absente de `coupures` = en marche. **Ce qui n'est pas lu ne coupe rien** (503, réseau, forme) ; une
  coupure lue reste appliquée jusqu'à la lecture suivante (toutes les heures suggéré ; 6 h au plus).
- Les identifiants de `coupures` sont FIXES (`FONCTIONS_EXT`, `src/extension/pilotageRegle.js`) : un identifiant
  inconnu de l'extension est ignoré.
- `deploiement.tous` / `retour` : à utiliser À LA PLACE de `/extension-version.json` pour la carte « Nouvelle version »
  (sinon la carte d'une extension revenue à la 5.747 dirait « 5.761 disponible », voir « Boucle » plus bas). Règle :
  `cibleExtension` de `src/extension/pilotageRegle.js` (recopiable telle quelle).

### Envoyer une panne : `POST https://vrm.center/api/compte?mode=rapport-extension&quoi=panne`

En-tête `Authorization: Bearer <jeton de la session VRM de l'extension>`, corps JSON :

```json
{ "pannes": [ { "fonction": "republication", "version": "5.762.0", "type": "champ-manquant", "champ": "item.price.amount", "n": 3 } ] }
```

- `fonction` : `^[a-z][a-z0-9_-]{1,31}$` (pas forcément une fonction coupable : `lecture-ventes`, `favoris`…) ;
- `type` : `champ-manquant` · `forme-changee` · `statut-http` · `refus` · `delai` · `exception` · `selecteur-absent` · `autre` ;
- `champ` : facultatif, un CHEMIN technique `^[A-Za-z_][A-Za-z0-9_.[\]-]{0,59}$` ;
- `n` : entier ≥ 1 (plafonné à 100 par ligne) ;
- 1 à 20 lignes par envoi ; **aucune autre clé** (au lot comme à la ligne). Quatre chiffres d'affilée ou « @ » où que ce
  soit ⇒ **tout le lot est refusé** (400 `forme`), rien n'est rangé.
- Réponses : 200 `{ ok, ranges }` · 400 `forme` · 401 session · 429 `plafond` (30 lignes par vendeur et par heure) ·
  **503 `migration-070`, `disponible: false`** tant que la migration n'est pas appliquée (l'extension se tait, ne
  réessaie pas avant 1 h) · 503 `base`.

## Où c'est rangé

- L'état : UNE ligne `app_data` du propriétaire, `vrm_ext_pilotage` (`{ v, rev, coupures, deploiement, journal }`),
  écrite par comparer-et-échanger sur `data.rev` ; une lecture ratée n'écrit rien (503). Le propriétaire vient de
  `proprietaireInstallation` (VRM_OWNER_UID, sinon `vrm_reglages`).
- Les pannes : table `vrm_ext_pannes` (migration 070) — `heure` (tronquée à l'heure), `vendeur` (empreinte HMAC à
  clé secrète `VRM_USAGE_SEL`, domaine `vrm-pannes-v1`, jamais rendue), fonction, version, type, champ, n. RLS sans
  politique, clé de service seule ; `vrm_ext_pannes_ajouter` tient le plafond de 30 lignes/vendeur/heure et purge
  au-delà de 30 jours.

## Le déploiement par étapes, pas à pas

1. Une nouvelle version sort (train de l'extension, EXT_ATTENDUE monte). Le train lance aussi
   `node scripts/archiver-extension.cjs` : le zip est copié, figé, dans `public/versions/` (3 versions gardées ; coût
   git nul, même contenu que `public/VRM-extension.zip`).
2. Julien ouvre l'Administration : sa 1re visite ARME le déploiement (la version de son app devient « pour tous ») ;
   les suivantes notent une version plus récente comme « pour toi seul depuis … ». Le compteur des 24 h part de là.
3. Son app lui propose la nouvelle ; celle des clients propose la version « pour tous », avec SON zip gardé.
4. « Proposer à tous » (son clic) — ou, s'il l'a allumé, seule après 24 h sans aucune panne lue sur la nouvelle
   (pannes pas lisibles = « pas su » ⇒ rien ne part seul).
5. Un souci ⇒ « Revenir à la X » (confirmé) : tout le monde voit « Reviens à la X » ; « Fin du retour » l'arrête.

**Limites assumées** : (a) avant sa 1re visite, rien n'est armé — comportement d'avant (tout le monde invité à la
version de l'app) ; (b) seul le dialogue « Mets ton extension à jour » est échelonné : les phrases de capacité ailleurs
(« mets-la à jour (5.762) » pour UNE fonction arrivée en 5.762) restent ; (c) une installation par la BOUTIQUE se met
à jour seule (rien n'est proposé ; revenir = republier l'ancien contenu sous un NOUVEAU numéro, la boutique refuse un
numéro plus bas) ; (d) `public/VRM-extension.zip` reste la dernière version (un nouveau qui installe l'extension
reçoit la dernière).

## Revenir en arrière : les données locales de l'extension, et la boucle

- Remplacer le dossier par celui de la X au MÊME endroit puis ⟳ : Chrome garde le même identifiant (dossier non
  empaqueté = chemin) donc **`chrome.storage.local` est gardé** ; `onInstalled` part avec `reason: 'update'` et une
  `previousVersion` plus haute. L'ancienne version lit les clés qu'elle connaît et **ignore** celles que la nouvelle a
  ajoutées ; elles reviennent servir quand la nouvelle est réinstallée. Le risque : une clé dont la nouvelle a CHANGÉ la
  forme — l'ancienne la lit mal. Règle pour le train : ne jamais changer la forme d'une clé existante, en créer une
  nouvelle. Vérifié pour 5.761 → 5.747 : `scripts/audit-ext-retour-donnees.cjs` (exécute les deux `background.js`).
- **Aucune boucle côté app** : `cibleExtension` ne propose que la version cible ; installée, plus rien (banc C2,
  audit R7 : chaque cas converge en un tour). Hors retour, jamais « revenir » (une version plus haute n'est pas
  rabaissée). Pendant un retour, une version PLUS BASSE est invitée à monter jusqu'à X, pas plus.
- **Côté extension publiée** : ≤ 5.761 lit encore `/extension-version.json` (la dernière) pour sa carte « Nouvelle
  version » : revenue à X, sa carte peut dire « 5.761 disponible ». Rien n'est automatique (le zip se remplace à la
  main), donc pas de boucle — mais la phrase contredit l'app. Les versions qui liront `deploiement` (autre agent)
  n'auront plus ce défaut.

## Vérifications

- `node scripts/audit-ext-pilotage.cjs --prouve` : règle (R1-R19), VRAIE route exécutée par `api/compte.js` contre un
  faux Supabase (S1-S28 : signature vérifiée, 403, lecture ratée ⇒ rien écrit, comparer-et-échanger, chaque geste au
  journal et réversible, empreinte sans uid, plafond, 070 absente ⇒ 503 propre), migration 070 sur un PostgreSQL
  jetable (P1-P7) ; **8/8 mutations rouges**. Sur le code d'avant : rouge (modules absents).
- `node scripts/audit-ext-versions-gardees.cjs --prouve` : zips figés (empreinte, un dossier, version, servis par
  `main`, la version d'aujourd'hui gardée) ; 3/3 mutations rouges.
- `node scripts/audit-ext-retour-donnees.cjs` : retour 5.761 → 5.747 sur les mêmes données locales.
- Banc `scripts/bancs/admin-extension.cjs` (390/1512, clair/sombre) : A1-A6, C1-C3.
- `audit-rls-base` vert avec la 070 (RLS, droits).

## Gestes de Julien

1. **Appliquer la migration 070** (`supabase/migrations/070-pannes-extension.sql`, SQL Editor, Run) quand il est
   d'accord : sans elle, rien ne casse (503 propre, l'Administration dit « migration 070 pas appliquée »).
2. (facultatif) Poser `VRM_CONFIG_CLE_PRIVEE` sur Vercel (déjà demandé le 11 déc.) : sans elle la porte publique n'est
   pas signée (`sig: null`).
3. Ouvrir une fois Administration → « Extension chez les clients » pour armer le déploiement par étapes.
