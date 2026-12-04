# 4 déc. 2026 — R8 · les erreurs réelles de la prod

Branche `claude/erreurs-prod`, extension **5.540.0**. Rien n'a été écrit dans la base de production : seulement des
lectures de journaux (Vercel, Supabase `edge_logs` / `postgres_logs` / `auth_logs`, 24 h) et les bancs locaux.

## Ce qui a été lu

| source | constat |
|---|---|
| Vercel `get_runtime_errors`, 7 jours | **aucune** erreur de fonction serveur |
| Vercel journaux | plan Hobby : 1 h de rétention seulement, rien dans la dernière heure |
| Supabase `postgres_logs` (ERROR/FATAL) | rien |
| Supabase `edge_logs`, réponses ≥ 400, 24 h | voir le tableau suivant |
| Supabase `edge_logs`, requêtes les plus fréquentes | **deux lectures font plus de la moitié du trafic** (ci-dessous) |
| banc `parcours-erreurs` (50 écrans × volume/vide/panne × 390/1512) | 1 défaut, base en panne seulement |

## Corrigé

### 1. Le panneau de l'extension relisait un réglage pour chaque ligne (extension 5.540.0)

Mesuré dans `edge_logs` (3 déc.) : jusqu'à **16 000 lectures/heure** de `vrm_reglages_auto?select=cles` et **13 800/heure**
de `main?select=vinted_bleam` (67 000 et 56 000 en 24 h ; la requête suivante : 4 400). La cause : `carteListes` (le
panneau) appelait `noteEtiquetteSue` pour chaque conversation (40) et chaque offre (40), et chaque appel relisait le
réglage « note des acheteurs » (`noteReglageCompte` → `bleamCompte` → `lireMain`, 2 requêtes). Mesuré au banc :
**88 lectures par rafraîchissement**.

Correction : le réglage est lu une fois par rafraîchissement (`rnote()`, paresseux, seulement s'il y a une ligne) et
passé à `noteEtiquetteSue(uid, opp, brut, R0)`. Illisible ⇒ réglage par défaut, comme avant.

Preuve : `scripts/audit-carte-listes-lectures.cjs --prouve` — exécute le vrai `background.js` (`_fond-vm`) avec 40
conversations et 20 offres : autant de lectures des réglages pour 40 lignes que pour 4, `vinted_bleam` lu au plus 2 fois,
SON seuil toujours appliqué ; rouge sur origin/main, rouge pour chacune des 5 mutations.

Pas touché (volume faible, moteur allumé seulement, un geste Vinted par passage) : `noteDecisionAuto` dans les moteurs
d'offres, relances et Agent VRM relit aussi le réglage par offre. Si `edge_logs` montre encore ces deux lectures en tête
après la 5.540, c'est la piste suivante.

### 2. Base en panne : chaque lecteur relançait la lecture LARGE d'une famille (app)

Banc `parcours-erreurs`, base en panne, 1512, Menu : 7 fois la même lecture large Leboncoin
(`app_data?id=in.(lbc_listings,lbc_ventes,lbc_publiees)&select=id,owner,d_items…`) en 1,5 s — un lecteur après l'autre,
chacun relançait la lecture la plus lourde du magasin (`src/magasin/servir.js`).

Correction : après une lecture large ratée, pendant `ECHEC_LARGE_MS` (5 s), un lecteur de la famille part avec SA
lecture, telle quelle (comme avant le magasin) ; une péremption (écriture, signal de l'extension) ou un autre compte
efface l'échec (génération) ; « pas su » reste « pas su », rien n'est posé.

Preuve : `scripts/audit-magasin.cjs` §M — six lecteurs pendant une panne ⇒ une lecture large ; passé 5 s elle repart ;
péremption ⇒ elle repart aussitôt ; panne finie ⇒ la vraie valeur, puis le magasin sert de nouveau. Rouge sur
origin/main (6 larges), rouge pour 4 mutations. Banc `parcours-erreurs` (BASES=panne) : 0 défaut (avant : 1). Le
nombre total de requêtes en panne monte un peu (927 → 964) : chaque lecteur part avec sa petite lecture au lieu d'en
attendre une large partagée.

### 3. Litiges : la lecture des e-mails tombait en délai dépassé (app, commit 580452d9)

`edge_logs` : `app_data` 500 ×3 (« statement timeout », 8 s) sur `requeteEmailsLitiges` (`src/litiges.js`) — filtre sur
`data->>receivedAt` / `data->>subject` (Postgres décompresse `data` de chaque ligne) et projection de `brut` (6,2 Mo), lancée
3 fois à 20 ms d'écart par trois écrans, un échec gardé 10 min. Correction : tri sur `meta->>`, `brut` relu par `id=in.(…)`
pour les seules lignes gardées, promesse partagée, échec gardé 30 s. Preuve : `scripts/audit-litiges-lecture.cjs --prouve`
(L1–L7, 7 mutations rouges).

### 4. Des bancs de la CI joignaient la vraie base (commit dc67cc72)

Journaux de prod (1er–2 déc.) : 86 PATCH `app_data?id=eq.main` et 28 GET `presence_*` refusés (401, jeton de banc) venus de
`http://localhost:10032…10044` — 82 bancs lancés directement ouvraient un navigateur sans la garde réseau. Chacun la
charge désormais lui-même. Preuve : `scripts/audit-garde-bancs.cjs --prouve` (G1 statique, G2 vrai Chromium, 3 mutations
rouges).

## Lu, expliqué, rien à corriger dans le code

| erreur (24 h) | cause | geste |
|---|---|---|
| `rpc/vrm_equipe_lister` 404 ×20 | migration **016** pas appliquée ; une lecture par ouverture de l'app, réponse « pas encore activé » | Julien (déjà listé) |
| `rpc/vrm_coucou_lire`, `vrm_carte_coucou_lire`, `vrm_form_lire` 404 | migrations **046**, **047**, **032** (Communauté) absentes de la base ; l'écran dit « pas installé » | Julien : appliquer 032, 046, 047 si la Communauté doit marcher |
| `auth/v1/user` 403, une fois toutes les 1–2 h, depuis le serveur | un jeton expiré présenté à une route `api/` : refusé proprement (401), le client renouvelle | aucun |
| `app_data` 401 en rafale de 350 ms (3 déc. 22:40) | jeton de l'extension expiré à l'instant ; renouvelé dans la même minute (`/token` 200) | aucun |
| Storage `sauvegardes/…/manifeste.vrms` 400 | Supabase Storage répond 400 pour « objet absent » ; première lecture du jour, traitée comme `null` (`api/_lib/sauvegarde-quotidienne.js:142`) | aucun |
