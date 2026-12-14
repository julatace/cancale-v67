# 14 déc. 2026 · Moteur des offres Vinted : six défauts confirmés corrigés (branche `claude/ext-fix-offres-14dec`)

Ces six défauts viennent de l'audit des automatismes de l'extension (constats confirmés, lot 2). Tout se passe dans
`vinted-sync-extension/background.js`. **La version de l'extension n'est pas montée** : l'intégration le fera une seule fois.
D'ici là, `audit-extension-zip` est rouge (« périmé dans le zip : background.js », « monte la version ») : c'est attendu.

Preuve : `scripts/audit-moteur-offres-gardes.cjs`. Il exécute le vrai moteur (`autoAccepterOffresUnPassage`, `offresTick`,
`agentTick`) dans `_fond-vm.cjs`, avec un faux Vinted qui compte les requêtes.
- Sur le code d'avant : 39 rouges sur 48 (`--src <arbre origin/main>/vinted-sync-extension/background.js`).
- Après les corrections : 48 verts.
- `--prouve` : les 14 mutations rougissent.
- Lancé en CI avec tous les autres par `scripts/lancer-audits.cjs`, qui prend tous les fichiers `audit-*.cjs`.

## A · critique — contre-offre automatique sur une paire vendue ailleurs, réservée ou masquée
- **Avant** : la garde « vendue ailleurs » (`offreGardeDit`) et l'annonce indisponible (`annonceIndisponibleLue`) ne
  s'appliquaient qu'à `quoi === 'accept'`. Une contre-offre par paliers partait donc sur une paire déjà vendue sur eBay. Si
  l'acheteur l'acceptait, la paire était vendue deux fois.
- **Après** : `accept || contre`. Une garde absente, périmée ou incomplète bloque aussi la contre-offre, comme dans l'Agent VRM.
  La clé « dit une fois » est à part (`c:` + oid). Le journal dit « contre-offre NON envoyée ».
- Contrôles A : vendue ailleurs, garde périmée, annonce réservée, annonce masquée ⇒ aucun POST `/offers`.
  Mutations `contreGarde` et `contreIndispo`.

## B · haute — une garde qui refuse au moment du geste classait l'offre « traitée » pour 7 jours
- **Avant** : `repondreOffre` rendait `{ok:false, code:'tour'|'trop-d-actions'|…}`. Le moteur posait alors `st[oid]`, sans
  rien dire. L'Agent VRM notait « 🤖 … — refusé. » alors que rien n'avait été refusé chez Vinted.
- **Après** : `refusDeGardeOffre(r)` repère ces cas (`CODES_GARDE_RIEN_PARTI`, ou `rienParti`, sauf `garde-prix`, qui reste
  « à lui » comme en 5.565).
  - Moteur : l'offre reste prévue, reculée de `max(attendreMs, delaiOffreMs())`.
  - Agent : l'offre redevient `prevu` (au moins 5 min plus tard), `vrmOffresFaites` est retiré et le palier d'une
    contre-offre est rendu. Le frein (`freinArret`) est toujours appliqué.
- Mutations `gardeGesteMoteur`, `gardeGesteAgent`, `gardeCodes`.
- Non fait : la place prise par `secuGeste` n'est pas rendue. Aucun outil pour la rendre n'existe, et la correction
  proposée ne le demandait pas.

## C · haute — relecture ratée rejouée chaque minute pendant 48 h
- **Avant** : un 404 ou un 5xx sur `GET /conversations/{id}` faisait `break` sans reculer l'offre. La relecture repartait
  donc à chaque minute, hors du budget de lecture, et bloquait les autres offres du compte.
- **Après** :
  - `relireOffre` passe d'abord par `compterLecture` (budget de lecture de 20/h). S'il est épuisé, il rend « pas su » sans
    envoyer de requête, et l'offre est reculée de 5 à 10 min.
  - Une lecture ratée recule l'offre de 5 à 15 min, puis de deux fois plus à chaque nouvel échec (`essais`). Le moteur
    passe ensuite à l'offre suivante (`continue`).
  - Au 5e échec, l'offre est close dans le mémo et le journal le dit une fois (« à toi »).
  - Pas d'onglet, une pause ou une vérification arrêtent toujours le passage (`break`), comme avant.
- Mutations `relectureRecul`, `relectureBudget`, `relectureAbandon`.

## D · haute — offre jamais programmée (attente d'ouverture, moment calme, mode ordinateur allumé)
- **Avant** : la porte d'entrée renvoyait `return 0` avant que l'offre soit programmée. Et seule une visite (un chargement
  complet de la page) programmait les offres.
- **Après** : une porte de discrétion qui demande seulement d'attendre (`PORTES_ATTENTE_OFFRES` : ouverture, calme, sorte,
  file-pause) n'arrête plus le passage.
  - L'offre est quand même programmée, en local, sans lire le profil de l'acheteur (`lireProfil: false`).
  - Le refus est appliqué juste avant la relecture et le geste.
  - Les arrêts durs arrêtent toujours tout.
  - Quand rien n'est dû, `offresTick` lance `programmerOffresSiTemps` : un passage du moteur au plus toutes les 2 à 4 min
    (`vrmOffresProgAt`).
- Mutations `porteAvant`, `porteAuGeste`, `minuteur`, `minuteurEspace`.

## E · moyenne — contre-offre « incertaine » traitée comme si rien n'était parti
- **Après** : `rc.incertain` ⇒ le palier reste noté et l'offre reste close. Le journal dit « peut-être partie : regarde la
  conversation ».
- Contrôle : quand l'acheteur fait une nouvelle offre, elle reçoit le palier suivant (88 €), pas le même (93 €).
- Mutation `incertain`.

## F · basse — « ton mini : undefined € » au journal
- **Après** : pour une acceptation « rester flexible », le journal donne « plancher X €, marge flexible N € ». La marge est
  lue par `reglagesPaliersExt`. Le texte reste en français, comme toutes les lignes de `logActivity`.
- Mutation `journalFlexible`.

## Audits ajustés
- `audit-notifs-extension-5565` (N1) : sa scène n'avait pas de garde « vendue ailleurs ». Depuis A, la contre-offre n'y
  partait plus jusqu'à la garde du prix. Une garde complète et fraîche lui est ajoutée. La règle jugée (la garde du prix
  dite une seule fois) ne change pas.
