# 7 déc. 2026 — VRM Observateur 2.2.0 : les noms des en-têtes, le contexte, les photos téléversées

**La demande** (Julien, 7 déc. soir, après « Pause Vinted · 403 » dès le 1er favori) : « fais une extension qui capte ce que fait
Vintex et copie exactement ce que Vintex fait » — pour les messages aux favoris ET pour la republication.

**Ce qui existait** : VRM Observateur 2.1.0 (`vrm-observateur-extension/`, `public/VRM-Observateur.zip`) notait chaque requête
vers Vinted/Vestiaire (méthode, chemin normalisé, identifiants en empreintes salées, noms des paramètres, FORME du corps, statut,
durée, onglet) et les gestes de la page. Il ne notait **pas les en-têtes** (même trou que P12 de `2026-11-11-anti-ban.md`) : on ne
pouvait pas comparer la requête de VRM à celle de Vintex sur `x-csrf-token`, `x-anon-id`, `content-type`, `accept-language`…

**2.2.0** :
- `entetes` : les NOMS des en-têtes envoyés, dans l'ordre (un nom qui porte un identifiant devient `{x}`), le type du corps sans
  ses paramètres (`application/json`, `multipart/form-data`), et `sec-fetch-site|mode|dest` (mots fixes du navigateur) ; jamais
  une valeur (ni jeton, ni cookie, ni Authorization, ni langue). Branché sur `webRequest.onSendHeaders` (`extraHeaders`).
- `entetesReponse` : pour une réponse 4xx/5xx, les noms de ses en-têtes et son type (`x-datadome` ? JSON ou HTML ?).
- `ctx` : `onglet` (la page, ou un script qu'une extension a posé dans la page — même initiateur, d'où l'intérêt des en-têtes),
  `extension-page`, `extension-fond` (service worker, `tabId` -1), `hors-onglet`.
- Téléversement (multipart) : chaque partie — nom, fichier ou champ, type déclaré (`image/jpeg`) ; jamais le nom du fichier ni un
  octet de la photo ni la valeur d'un champ.
- Journal : 10 000 entrées au lieu de 4 000 (une republication avec ses photos tient en entier). L'ordre et le temps entre deux
  appels sont déjà dans la frise (`t`, `d`, `ms`).

**Preuves** : `scripts/audit-observateur.cjs` 31 verts ; sur la règle d'avant (`--src` regle.js de main) 7 rouges ; 3 mutations
(valeur d'en-tête gardée, nom de partie brut, type de partie brut) toutes rouges.

**Geste de Julien** : installer `VRM-Observateur.zip` (un dossier), puis le protocole « un favori par Vintex » et « une
republication par Vintex » (dans le rapport de la session, `historique-favoris-messages.md` 7 déc.).
