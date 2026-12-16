# 12 déc. 2026 — Extension robuste (lot `extension-robuste`, ext. 5.626.0)

Revue du moteur (`vinted-sync-extension/background.js`, ~60 000 lignes) pour la tenue sur la durée : mort du
service worker, alarmes, écouteurs, rejets non gérés, stockage, heure de Paris, navigateurs, pseudos réels.
Rien de visible ne change (aucun écran touché).

## Ce qui a été trouvé, par effet sur le client

1. **Le stockage local de l'extension pouvait se remplir (10 Mo, sans `unlimitedStorage`).** Plein, chaque
   `chrome.storage.local.set` échoue en silence : pause 403/429, plafonds, files et verrous ne sont plus
   retenus. Le pire : `vrmEmpreintesMemo` (une entrée ~280 o toutes les 45 s, rien n'en sortait jamais,
   ~0,5 Mo par jour d'activité). **Corrigé** : droit `unlimitedStorage` (aucun avertissement à l'installation
   sous Chrome ; déjà utilisé par le paquet Kops ; justifié dans les trois fiches de boutique ; PAS dans le paquet
   Orion, dont le manifeste reste celui de la référence installable — `orion-base-validee.py`) et
   `elaguerMemoEmpreintes` : une entrée de plus de 24 h (`EMPREINTES_RETRY_MS`) ne décide plus rien, elle sort.
2. **Un écouteur `chrome.storage.onChanged` restait posé pour toujours** à chaque requête relayée par la boîte
   du stockage (`demandeParStockage`, quand aucun content.js n'a reçu la demande) sans réponse : un de plus à
   chaque relais muet, chacun relu à chaque écriture du stockage. **Corrigé** : il se retire seul après
   `PAGE_BOITE_MS` (26 s ; content.js ne sert plus la demande après 20 s).
3. **Le quota du jour du cycle de vie (`vrmCycleJour`) était daté en UTC** alors que son créneau l'est à Paris
   (`jourHeureParis`) : le quota de la veille courait jusqu'à 1 h (2 h l'été). **Corrigé** : `secuParis(t).jour`.
4. **Pseudos et identifiants de vendeurs réels** dans des commentaires de background.js (dépôt public) :
   remplacés par `compte-A` … `compte-G`, `<uid-B>`, `<uid-D>`. Comportement inchangé (commentaires seuls).
   ⚠️ Il en reste dans `scripts/` (audits) : hors de ce lot (extension), signalé.

## Vérifié, sain (rien à changer)
- `unhandledrejection` : filet commun (5.361), noté, jamais remonté.
- Verrous gardés dans le stockage : tous ont une échéance (`vrmRecreerEnCours` 30 min, `vrmOffresVerrou`
  10 min, renouvellement 12 s, réservations 3 h…) — un worker tué ne bloque rien pour toujours.
- File Vinted : chaque requête bornée par `delaiFile` ; écouteurs posés une fois au chargement (le seul autre
  posé dans une fonction, `confirmerNavigationNative`, se retire dans son `finally`).
- Sans `chrome.alarms` (Orion) : minuteries + dates en stockage, rattrapage une fois.
- Portée des noms (loi 8) : `audit-portee-modules` vert.

## Restes connus (non corrigés, bornés ou voulus)
- `vrmMarquesMemo` : le plafond de 4 000 ne retire que les adresses sans marque trouvée (voulu : « une photo
  déjà lue ne se relit jamais ») ; croît avec les photos à logo.
- `vrmBordFaits`, `vrmVersementFaits`, `vrmConfirmerFaits`, `vrmRetraitFaits`, `vrmPhotosFaites` : mémos
  « déjà fait » sans âge (~50 o par vente) ; les élaguer ferait relire (budget de lecture). Avec
  `unlimitedStorage`, sans danger.
- `vrmTiersAchats` : borné (3 000 achats, 500 comptes) mais lourd (4–9 Mo au pire).
- `audit-config-distante` et `audit-kops-capte` peuvent rougir quand 8 audits tournent à la fois (attente de
  5 ms) ; verts seuls. `audit-coherence` exige l'historique complet (`git fetch --unshallow`).

## Preuve
`node scripts/audit-extension-robuste.cjs [--prouve]` exécute le vrai background.js (`_fond-vm.cjs`) :
R1 écouteur retiré (3 relais muets ⇒ 0 écouteur ; avec réponse : rendue), R2 jour de Paris, R3 droit +
élagage (5 000 entrées vieilles ⇒ sorties, récentes gardées, élagage avant chaque écriture). Rouge sur
`origin/main` (R1 « apres: 3 », R2 « 2026-12-12 », R3), chaque mutation ⇒ rouge.

## Geste de Julien
Installer l'extension **5.631.0** (5.626.0 jamais servie : à la fusion avec main elle reprend les dates de versement de 5.624 et passe au-dessus des versions réclamées par les autres PR ; remplacer le dossier, ⟳ dans chaque Chrome).
