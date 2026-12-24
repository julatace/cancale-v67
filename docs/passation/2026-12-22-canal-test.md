# Le canal test — 22 décembre 2026

> **24 déc. — fusion tardive** (branche `claude/oublis-22dec-a-24dec`) : ce chantier n'était entré dans aucun train. Fusionné
> dans le train app 7 : l'extension n'a jamais servi de 5.748 « canal test » ; le code part dans la **5.799.0** (paquet test
> **5.799.900**). Côté serveur, `mode=config-extension` garde les coupures du pilotage (23 déc., `routeConfigAvecCoupees`) et
> y ajoute `canal` quand l'extension demande `&canal=1` (`configAvecCanal`). Les numéros 5.748 ci-dessous sont ceux d'origine.

Julien : « il faudrait deux versions : une version test et une version pour tout le monde. Sinon les choses que je
teste et qui ne marchent pas, tous les utilisateurs les ont. »

Branche `claude/canal-test-22dec`. Audit `scripts/audit-canal-test.cjs` (avec `--mutations`), banc
`scripts/bancs/canal-test.cjs`.

---

## En deux phrases (pour Julien)

Une nouveauté risquée arrive d'abord **« en test »** : seuls toi et tes testeurs la voient, tous les autres
gardent exactement l'app d'avant. Quand tu as vérifié qu'elle marche, tu touches **« Valider pour tous »** dans
Administration et tout le monde l'a, tout de suite, **sans nouvelle mise en ligne**.

## Pourquoi c'est gratuit (et sans deuxième site)

Il n'y a **qu'une seule app** (vrm.center) et **qu'un seul déploiement**. Le nouveau code est livré à tout le
monde, mais il reste **éteint** : chaque nouveauté en test est derrière une porte, et c'est le **serveur** qui dit
à chaque compte si la porte est ouverte. Pas de deuxième projet Vercel, pas de déploiement de plus, aucune fonction
`api/` de plus (la route vit dans `api/compte.js`, `mode=canal`).

---

## Comment tu testes une nouveauté

1. Une session livre la nouveauté « en test » (voir plus bas). Elle apparaît dans **Réglages → Administration →
   « En test »** avec sa date.
2. Sur ton compte, tu la vois déjà (tu es toujours testeur). Essaie-la normalement.
3. Pour la faire essayer à quelqu'un : dans « En test », tape l'**e-mail de son compte VRM** et touche
   **« Ajouter »**. Il la voit à sa prochaine ouverture de VRM. « Retirer » à côté de son nom l'enlève.
4. Ça marche ⇒ **« Valider pour tous »** (VRM te demande de confirmer). Tout le monde l'a.
5. Ça ne marche pas ⇒ **« Retirer »** : elle est coupée pour **tout le monde**, toi compris, immédiatement. Tu
   peux la « Remettre en test » plus tard.

**Le premier essai** : la nouveauté `essai-canal` est un petit encadré « Le canal test marche. » en haut de
Réglages. Regarde-le sur ton compte, vérifie qu'un compte qui n'est pas testeur ne le voit pas, puis touche
**« Retirer »** (ne le valide pas : sinon tout le monde verrait l'encadré).

## L'extension en test

- Deux paquets, **le même code** :
  - `VRM-extension.zip` — pour tout le monde (version **5.748.0**) ;
  - `VRM-extension-test.zip` — le canal test (version **5.748.900** : le dernier nombre augmenté de 900).
- Seuls les testeurs voient le bouton du paquet test (**Réglages → « Canal test »**). Le paquet test se dézippe dans
  le **même dossier** `VRM-extension` : il **remplace** la version publique (jamais deux VRM à la fois dans un
  Chrome). Puis ⟳ dans chaque Chrome, comme d'habitude. Pour revenir : même geste avec le paquet public.
- Une nouveauté de l'extension en test est éteinte dans le paquet public et allumée dans le paquet test. Quand tu la
  valides pour tous, **les deux paquets l'allument** sans que tu réinstalles quoi que ce soit (la configuration
  signée que l'extension relit toutes les 6 h le lui dit).

## Ce qui ne passe JAMAIS par le canal test

Ces corrections partent **directement à tout le monde**, elles n'attendent pas :
- la **sécurité** (une faille, une session, un accès) ;
- les **données** (une lecture qui efface, un chiffre faux, une écriture qui écrase) ;
- les **numéros de rangement** (doublons, numéro réattribué) ;
- une **panne** en production.

Le canal test, c'est pour les **nouveautés** et les changements visibles qui peuvent mal tourner.

---

## Pour les sessions (comment livrer « en test »)

### App
1. Ajouter l'entrée dans `src/canal/enTest.js` → `EN_TEST` : `{ id, date, description, extension }`
   (id en minuscules et tirets ; `extension: true` si l'extension est concernée).
2. Mettre le nouveau code derrière **la seule porte** : `enTest(id, compte)` (`src/canal/enTest.js`), ou en React
   `useEnTest(id, enTeteSession)` (`src/canal/etat.js`). L'ancien comportement reste dans le `else`.
3. Ajouter la clé `canal.nv.<id>` (le nom affiché dans « En test ») en fr/en/es/it/de
   (`src/i18n/langues/*/canalTest.js`).
4. Rien d'autre : pas de date de fin, pas de liste de testeurs dans le code.

### Extension
1. Le nouveau code derrière `enTestExt('<id>')` dans `background.js` (éteint sans configuration).
2. L'entrée du registre avec `extension: true`.
3. Si l'app doit promettre ce geste : `EXT_CAPACITES` comme d'habitude, **et** la capacité dans
   `EXT_CAPACITES_EN_TEST` (`src/App.jsx`) = `{ capacite: '<id>' }`. L'app ne la promet alors qu'à un testeur
   qui a le paquet test, ou à tous une fois validée (`promesseExtEnTest`). Règle `EXT_CAPACITES` (§8) intacte.
4. Monter la version comme toujours puis `node scripts/zip-extension.cjs` : il refait **les deux** paquets.

### Après « Valider pour tous »
Le train suivant **retire la porte** (le code devient normal) et l'entrée du registre. Une nouveauté validée ne doit
pas dépendre d'une lecture réseau plus longtemps que nécessaire.

---

## Comment c'est fait (et pourquoi c'est sûr)

| sujet | règle |
|---|---|
| Où vivent les testeurs et les états | une ligne `app_data` `vrm_canal_test` du propriétaire **neutre** (`00000000-…`), lue et écrite par le serveur avec la clé de service (`api/_lib/canal-test.js`). La base n'accepte une écriture de navigateur que sur les lignes de SON compte (RLS) : **aucun navigateur ne peut l'écrire**. Aucune migration. |
| Qui écrit | le propriétaire de l'installation seul, sur son toucher (403 sinon). Lire-fusionner-réécrire, comparer-et-échanger sur `rev` (deux onglets ⇒ 409). Lecture ratée ⇒ rien écrit. |
| Qui lit | chaque session lit SON statut (testeur ou non) et l'état des nouveautés, jamais la liste des autres ; la liste avec les e-mails : le propriétaire seul. |
| « Pas su » | base muette, réseau coupé, réponse bizarre ⇒ comportement **public** (la nouveauté reste éteinte). |
| États | pas d'entrée = « en test » (testeurs seuls) · `tous` = tout le monde · `retire` = personne. |
| Extension | `GET /api/compte?mode=config-extension&canal=1` : la configuration signée habituelle + `canal` (l'état des nouveautés de l'extension), version `1000 × version + versionCanal` qui monte à chaque Valider/Retirer. Sans `&canal=1` (extensions avant 5.748) : la configuration d'avant, octet pour octet (elles refuseraient la clé `canal`). |
| Versions immuables | le paquet test = le paquet public + 4 changements de numéro et de nom (manifeste : version et « (test) » ; `CODE_VERSION`, `CAPTEUR_VERSION`, `relaisVersion`). Son numéro X.Y.(900+Z) découle du numéro public : un numéro, un contenu. Un numéro public n'atteint jamais 900. |
| `extension-version.json` | `version` (paquet public) et `test` (paquet test) : le paquet test compare sa version à `test`. |

Fichiers : `src/canal/enTest.js` (registre + porte), `src/canal/etat.js` (lecture côté app),
`src/canal/EnTestAdmin.jsx` (Administration → « En test »), `src/canal/CanalTesteur.jsx` (« Canal test » des
testeurs + l'essai), `api/_lib/canal-test.js` (route), `api/_lib/config-extension.js` (`&canal=1`),
`vinted-sync-extension/background.js` (`CANAL_EXT`, `enTestExt`, `formeConfig`), `scripts/zip-extension.cjs`
(`paquetTest`).

## Geste de Julien
- Installer l'extension **5.748.0** (rien ne change pour lui à l'écran : elle sait lire le canal).
- Regarder l'essai `essai-canal` en haut de Réglages, puis le **Retirer** dans Administration → « En test ».
