# 14 déc. — Extension : cadence des automatismes (4 constats confirmés)

Branche `claude/ext-fix-cadence-14dec`, depuis `origin/main` 21baf23ce. Seul fichier de code : `vinted-sync-extension/background.js`.
**Version de l'extension NON montée** (l'intégration le fera une fois). Aucun plafond, aucun défaut de Julien changé ; aucun
garde-fou retiré ; aucun texte visible nouveau (le refus de la garde du lot reprend sa phrase existante dans `raison`).

Preuve : `scripts/audit-ext-cadence-14dec.cjs` (exécute le vrai `background.js` par `_fond-vm.cjs`, 39 contrôles).
- `node scripts/audit-ext-cadence-14dec.cjs` : vert (39 ✅).
- `--src <copie d'origin/main>` : 20 ❌, dans les quatre sections.
- `--prouve` : 10 mutations (chaque correctif défait dans une copie), chacune rougit SA section.
- Lancé en CI comme tous les `scripts/audit-*.cjs` (`scripts/lancer-audits.cjs`).

## C1 (haute) — Lot aux favoris marqué « déjà proposé » sans être parti
**Avant** : `envoyerLotFavori` prenait UNE place par `garde`, notait `vrmLotEnvoye` puis ouvrait la conversation, et ne
prenait la 2ᵉ place qu'après. À 44/45 : conversation ouverte, message jamais parti, personne bloquée 30 j (« Un lot a déjà
été proposé… », faux). Une ouverture `rienParti` laissait aussi la marque. Le lot automatique écrivait `vrmLotsAuto` avant
l'envoi : tout refus d'après (plafond, discrétion, sécurité, file) le perdait pour toujours. SON toucher passait la porte
sans `manuel` (attente de 2 à 6 min, contre la décision du 21 nov., 5.419).
**Après** : `gardeStricte(…, { reserve: RESERVE_GESTES, actions: 2, recu, sorte: 'favori', manuel: !auto, rythme: auto,
secu })` réserve les deux places d'un coup (sécurité et porte comprises). L'enveloppe `envoyerLotFavoriSuivi` compte les
écritures de façon PESSIMISTE (posée avant chaque écriture, retirée seulement sur un `rienParti` explicite) et rend les
places non servies. Si rien n'est parti, elle rend aussi la « favori » de l'heure et l'entrée de sécurité, et efface la
marque (`effacerLotEnvoye`, seulement SON horodatage). La marque reste posée AVANT l'ouverture (worker tué ⇒ jamais deux) ;
ouverture incertaine ⇒ elle reste. `lotFavorisAuto` retire sa mémoire « fait » quand le refus porte `rienParti` (garde,
file, ouverture).
Preuve : C1a–C1o (plafond 44/45, ouverture `rienParti`, ouverture incertaine, témoin parti, lot auto à 45/45, témoin auto).

## C2 (moyenne) — La « favori » de l'heure brûlée par les favoris sautés
**Avant** : `gardeStricte` note la sorte (`vrmSortes`) dès les places prises ; un favori sauté ensuite (registre « déjà
contacté », autorisation expirée, registre illisible) ne rendait que les places. 15 sautés ⇒ la porte des 15 / h fermée.
Vestiaire : `noterGesteAuto` avant l'envoi, « déjà écrit » / « bloquée » ne rendaient que les places.
**Après** : `rendreSorte(uid, sorte, depuis)` (extrait de `rendreGarde`, qui l'appelle). `executerMessageFavori` : `recu.depuis`
avant la garde, `finRes` = l'issue du dernier accusé ; dans le `finally`, `ecrits === 0`, pas de reprise (`repriseMoitie`,
désormais déclarée hors du `try`), issue `refuse` ou `ignore` ⇒ la sorte est rendue. Jamais sur « envoyé », « incertain »
ou dès qu'une écriture est partie. Vestiaire (`deroulerVcFav`) : rien d'écrit (`utilisees === 0`) et saut « deja »,
« bloque » ou offre annoncée pas partie ⇒ rendue.
Preuve : C2a–C2h (15 sautés puis porte ouverte au 16e, autorisation expirée, témoin « envoyé », Vestiaire deja / bloque /
témoin parti).

## C3 (moyenne) — Gestes de sécurité fantômes
**Avant** : `secuGeste` écrit sa place (gestes, journée, `dernier`) avant `porteDiscretion` et `compterAction` ; leurs refus
ne retiraient rien. La boucle J'aime Vestiaire, plafond saturé, ajoutait un geste fantôme à chaque tour (rodage, plafond
du jour, espacement, « N gestes aujourd'hui »).
**Après** : `secuGeste(…, { recu })` rend l'entrée posée (`recu.secu` : heure exacte, sorte, `dernier` d'avant) ;
`secuRendre(r)` la retire sous `secuSerie` (gestes, `jours[jour].n` et `.t[sorte]`, `dernier` remis au geste précédent). Elle
est appelée sur tout refus d'après `secuGeste` dans `gardeStricte`, dans les deux boucles Vestiaire (J'aime : messages et
offres) et quand `noterFaitVcFav` échoue. `gardeStricte` transmet aussi `recu.secu` à l'appelant (le lot la rend si rien
n'est parti).
Preuve : C3a–C3e (porte qui refuse, plafond plein, `dernier` intact, témoin, boucle Vestiaire saturée 3 tours).

## C4 (basse) — Réveil de veille, onglet resté ouvert
**Avant** : seule une page chargée (`noterOuvertureVinted`) posait l'attente « après l'ouverture » ; au réveil d'une veille,
un moteur réveillé par son alarme avant tout chargement passait sans attente.
**Après** : le tick d'une minute (`vrm-offres`) note un battement (`vrmBattement` : `at`, `reveil`) ; un trou de plus de
30 min (`OUVERTURE_ABSENCE_MS`) est un réveil (`reveil` = dernier battement + 30 min ; la porte déduit la même valeur avant
le premier tick). `porteDiscretion`, pour un geste AUTOMATIQUE de Vinted seulement : réveil pas encore « vu » par ce compte
(aucune ouverture ni page depuis) ⇒ l'attente 2–6 min est tirée et écrite comme une ouverture (`ouvertureAuReveil`), une
fois. Aucun battement jamais noté ⇒ rien d'inventé. SON toucher (`manuel`) et les bordereaux : inchangés.
Preuve : C4a–C4k (battement de 3 h, même attente tenue, une fois par réveil, tick qui note le réveil, témoins manuel,
battement récent, page vue après le réveil, aucun battement, bordereau).

## Audits existants relancés
Les 78 audits qui nomment une fonction touchée (`grep -l` de `envoyerLotFavori`, `lotFavorisAuto`, `lotsFavorisCarte`,
`noterLotEnvoye`, `lotDejaEnvoye`, `rendreGarde`, `secuGeste`, `gardeStricte`, `porteDiscretion`, `deroulerVcFav`,
`noterOuvertureVinted`, `noterGesteAuto`, `executerMessageFavori`, `surAlarme`…) : **78 verts** par `scripts/lancer-audits.cjs`
(`compte-bloque` et `compte-restreint` relancés après avoir posé `jpeg-js`, absent du `node_modules` de la session : panne
d'environnement, pas du code). Aucun audit existant adapté.

abonnement-extension actions-gardees agent-vrm argent-vinted baisse-prix bleam-suite cadence carte-extension coherence comme-bleam confiance-publique contre-offre-mini discretion ecriture-humaine ext-5438 ext-arrets-formulaire ext-cloche-favoris ext-reprise-offres extension-claire extension-moyennes extension-porte-app familles-extension favori-offre-message favoris-a-verifier-seul favoris-auto favoris-classement favoris-demande favoris-discretion favoris-ecritures favoris-envoi-immediat favoris-identite favoris-vendeurx_f favoris-offres-irreprochable favoris-par-page favoris-perso favoris-piste favoris-refus-page favoris-reprise favoris-requetes-vintex favoris-revue favoris-sas favoris-sites favoris-un-onglet-vintex favoris-vintex file-actions garde-prix gardes-ext-5529 lbc-interesses-exclus lbc-repub-seul lbc-republier lbc-vc-interesses lien-panneau lire-cloche lot-relance messagerie-vintex messages-malins mode-vacances nego-intelligente negociation-paliers note-acheteur notifs-extension-5565 onglet-travail-tenu ordinateur-serveur panneau-revue-583 regles-auto relances republication-parfaite republier-clair republier-plusieurs-chrome revue-ext-5564 rythme-favoris securite-comptes transp-ext vc-favoris-messages vc-ventes-ailleurs verrou-partage

