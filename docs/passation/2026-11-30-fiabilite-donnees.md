# 30 nov. — Fiabilité des données (branche `claude/fiabilite-donnees`)

Julien : « continue à améliorer l'application, notamment dans la fiabilité des données ».
Chasse aux défauts des lois §4/§5 dans ce qui a été fusionné depuis le 20 nov. (app, `api/`). Extension non touchée.

## Corrigé (chacun : un contrôle ROUGE sur le code d'avant, vert maintenant)

1. **Banque : un retrait Vinted compté deux fois** (`src/banque/rapprochement.js` `versementsVintedDe`).
   Chemin : l'extension range la MÊME réponse du porte-monnaie deux fois — `harvest_{uid}_billing` (ligne brute :
   `id` = n° de LA LIGNE, `entity_id` = le retrait) et `harvest_{uid}_releve_{mois}` (`ligneReleve` : `id` = n° de la
   ligne, `ref` = le retrait ; background.js `storeReleve` appelé pour chaque capture `billing`). L'app clé-ait le
   porte-monnaie par `entity_id` et le relevé par `id` ⇒ deux « versements » pour un retrait ⇒ chaque virement Vinted de
   son relevé bancaire tombait en « plusieurs possibles » (jamais une proposition), et après SON clic le jumeau restait en
   « versement sans virement » (un faux « l'argent n'est pas arrivé »). Maintenant : `ref || entity_id || id` (la même
   identité des deux côtés). Preuve : `node scripts/audit-banque.cjs` R3b ; `--mutation=retraitDouble` (le code d'avant)
   ⇒ 2 rouges.
2. **À distance : l'ordinateur allumé pouvait manquer** (`src/aDistance.js` `lirePresences`). `presence_*` n'est jamais
   effacée (chaque navigateur / profil Chrome garde SA ligne ; le montage « un profil par compte » du 30 nov. en ajoute une
   par compte) ; la lecture était `limit=20` SANS ordre ⇒ 20 lignes au hasard de l'ordre physique ⇒ « aucun ordinateur
   allumé », gestes éteints, alors qu'il tournait. Maintenant : `order=meta->>atMs.desc` (13 chiffres : l'ordre du texte
   est celui du nombre), 50. Preuve : `audit-a-distance.cjs` B8 (40 éteints + 1 allumé rangé en dernier) — rouge sur
   `src/aDistance.js` d'origin/main ; mutation « présences au hasard ».
3. **Même défaut, trois autres écrans** : extensions du compte (`ext_appareil_*`, `limit=30`, App.jsx « vivante
   ailleurs » et l'écran Extension), observation Vinted (`observation_vinted_*`, `limit=20`), e-mails pas compris
   (`email_inconnu_*`, `limit=200`) — les plus récentes d'abord. Garde générale : `node scripts/audit-limite-ordonnee.cjs
   [--prouve]` (toute lecture d'une famille `id=like.` avec `limit=N>1` dans `src/` porte un `order=` ; rouge sur
   origin/main : 5 lectures).
4. **Journal « ce que VRM a fait »** (`api/_lib/securite-compte.js` `lireJournal`) : bordereaux (`harvest_*_label_*`,
   un par vente : des milliers) et republications (`vinted_brouillon_*`) lus `limit=500` SANS ordre ⇒ 500 au hasard ⇒ le
   journal pouvait taire les gestes d'hier en se présentant complet. Maintenant les plus récents d'abord (et un ordre sur
   les autres familles bornées). Preuve : `audit-comptes-securite.cjs` 4.23, rouge sur le fichier d'origin/main.

## Vu, pas corrigé (avec le chemin)

- **Parrainage, plus de 1 000 gains par parrain** (`api/_lib/parrainage-gains.js` `regleesDe` / `vueGains` :
  `limit=2000` ; `reglerGains` : `limit=1000` ; `api/_lib/export-rgpd.js` `limit=5000`). PostgREST plafonne à 1 000 en
  silence et `limit=` explicite contourne la garde de `session.js`. Il faudrait 1 000 factures payées de filleuls d'UN
  parrain : pas atteignable aujourd'hui. Remède prêt : la `lireTout` du même fichier.
- **Justificatifs d'achat du mois** (`src/justificatifsAchat.js`) : sans reçu, le montant de la commande
  (`o.price.amount`) remplace « le payé » ; si chaque achat a l'un ou l'autre, le total s'écrit sans « au moins ». Si le
  prix de la commande n'inclut pas port + protection, le total est sous-estimé et dit complet. PAS mesuré (pas d'accès
  base dans cette session) : à mesurer avant de toucher (forme de `price` dans `orders_purchased`).
- **Paires qui dorment** (`src/pairesDorment.js` `centimes`) : un prix d'achat saisi à 0 € (don, que le modèle accepte,
  `montantLu({zero:true})`) est lu « inconnu » — la paire passe « achat — à saisir ». Faible.
- `api/_lib/reception-email.js` (`vrm_gmail_transfert_*`, `limit=50`), `lien-aide.js` (`limit=50`),
  `favoris-confidentialite.js` (`limit=100`), `catalogue-prive.js` : familles petites par vendeur, sans ordre — à ordonner
  si elles grossissent. `src/ecrans/Achats.jsx` `lirePhotosAchatsHors` lit toutes les photos (b64) en une requête non
  paginée (ancien).

## Ce qui a été regardé et tient
`memoireLocale` (S5 : enveloppe `setItem/removeItem/clear`, évènement `storage` en capture, l'extension ne fait que lire
le stockage de vrm.center), `ecouteCles` (S2a), `lireTout` (page ratée ⇒ null, 416 de frontière), `copieLignes`
(familles revalidées par compte + `updated_at` posé par `commandes-leger`), `prixAttente`, `aDistance` (dépôt / annulation
conditionnels), `enAttente` (identités, proposition jamais reliée seule), `vraiBenefice` (couverture), lectures
serveur paginées (`fetchPaginated`, `lireToutService`).

## Geste de Julien
Aucun.
