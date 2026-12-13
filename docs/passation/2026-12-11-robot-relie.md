# 11 déc. 2026 — Le robot ne dit plus « Pas relié » sans preuve ; il dit ce que l'extension envoie à VRM (ext. 5.619.0, `robotrelie`)

Branche `claude/robot-relie-11dec`, partie du train A (`claude/train-11dec-a`, PR #1986, ext. 5.606.0).

Julien (11 déc., 17:18, Chrome sur Mac, onglet vinted.fr/inbox, vente « Vendu · Emballe et envoie », bordereau Shop2Shop by
Chronopost à imprimer) : le robot affichait « Pas relié à VRM. » alors que la pastille N°234 et le bouton VRM étaient sur la page.
Puis : « que le robot dise quand l'extension CAPTE quelque chose et quand elle ENVOIE les bordereaux à VRM — “Vente lue · N° 234”,
“Bordereau envoyé à VRM · N° 234” — court, juste et prouvé », sur Vinted, Leboncoin, eBay et Vestiaire.

## 1. La cause (mesurée)

`capteIci` (background.js, 5.594 → 5.598 servie par main → 5.602 → 5.606) rendait :

```js
const cx = await avecDelai(authEtatRapide(1200), 1500, null).catch(() => null);
… relie: !!(cx && cx.connecte === true)
```

`authEtatRapide` a TROIS états : quand le jeton VRM (une heure de vie) est à renouveler, elle attend le renouvellement 1,2 s
et, au-delà, rend `connecte: null` (« pas su, renouvellement en cours »). Service worker réveillé à froid, réseau lent,
renouvellement en pause : `null`. L'enveloppe `avecDelai(…, 1500, null)` rendait aussi `null`. `!!(null && …)` ⇒ `false` ⇒
« Pas relié à VRM. ». La carte du logo (`etatSite` : `connecte !== null ? … : null`) et la page Extension (`etatPourApp`)
gardaient le « pas su » : trois lectures du même état, deux règles. Le toucher du robot redisait la réponse du bonjour, sans
la relire.

Hypothèses écartées (vérifiées) : le robot ne confond pas « relié » avec le compte Vinted de l'onglet (`relie` ne lit que la
session VRM) ; la session n'est pas gardée en mémoire de module seulement (`loadSession` relit `vrmSession` du stockage au
réveil, audit L3) ; 5.598 (main) et 5.602 ont le même code, donc le même défaut.

Reproduit : `node scripts/audit-robot-relie.cjs` sur le train A (8c7b93fc3d) : L2 « jeton à renouveler, serveur qui ne répond
pas ⇒ relie: false » (rouge).

## 2. La correction

`lienVrmRobot()` (background.js, bloc `<robot-lien-regle>`) — la MÊME source que la carte du logo :
- `true` : jeton valide (`authEtatRapide().connecte === true`) ;
- `false` PROUVÉ seulement : le serveur a refusé la session (`mort`, renouvellement refusé par Supabase), session périmée sans
  jeton de renouvellement, ou AUCUNE session dans ce navigateur (le stockage a été LU et ne porte rien) ; `preuve` le dit ;
- `null` : pas su (renouvellement en cours ou en pause, délai, stockage muet).
Rien en variable de module : chaque question relit le stockage.

La page (`vrm-capte.js`) : « Pas relié à VRM. » + « Me connecter » (ouvre vrm.center/?tab=extension) sur `false` seulement ;
`null` au bonjour ⇒ elle redemande une fois après 5 s (`capteLien`), toujours pas su ⇒ silence ; son toucher RELIT le lien et
dit « Je vérifie le lien avec VRM… » sur un pas su.

## 3. Ce que le robot dit maintenant (une écriture ACCEPTÉE par la base, sinon l'échec)

| site | réussi (après réponse OK de la base) | échec |
|---|---|---|
| Vinted | « Vente lue · N° 234 » / « 3 ventes lues » ; « Bordereau envoyé à VRM · N° 234 » / « 2 bordereaux envoyés à VRM » ; puis « C'est dans VRM. » | bordereau gardé dans la file : « Bordereau pas encore envoyé · N° 234 · je réessaie seul » ; refusé (pas gardé) : « Bordereau pas envoyé · N° 234 · réessaie » |
| Leboncoin | « Vente lue » / « N ventes lues » (pas de N° : aucune identité vente → fiche ici) | (lecture gardée : « Gardé ici, renvoyé plus tard. », comme avant) |
| Vestiaire | « Vente lue » ; « Bordereau envoyé à VRM » (`vc_label_*` rangé — nouveau lot `bordereaux`) | « Bordereau pas encore envoyé · je réessaie seul » / « Bordereau pas envoyé · réessaie » |
| eBay | le robot y est maintenant allumé : « Allumé sur eBay · compte » (le nom vient de `ebay_comptes` de SA base VRM, lecture projetée, et seulement s'il n'a qu'UN compte eBay relié — avec deux, aucun nom, la page ne dit pas lequel est ouvert ; aucune lecture de page eBay, aucune requête vers eBay) ; « Bordereau envoyé à VRM » quand l'étiquette prépayée est rangée (`ebay_label_*`) | « Bordereau pas envoyé · réessaie » |

- Le N° est celui de la pastille (`numerosPourAffichage` : transaction → annonce → N°, du compte de la vente), jamais deviné ;
  pas su ⇒ la phrase sans N°.
- Les ventes et bordereaux sont dans le réglage par défaut du robot (« essentiel ») et dans « seulement les ventes ».
- Les échecs passent par `vrmRobotDits` (chrome.storage.local, 10 au plus, 2 min) : dits une fois, onglet visible, même site,
  même compte. La phrase générale « Gardé ici » ne double pas un bordereau gardé.
- Cinq langues, aucune « paire ». Les ventes eBay arrivent dans VRM par eBay lui-même : l'extension n'a rien à en dire.

Aucune requête Vinted nouvelle, aucun plafond ni garde touché, aucune écriture neuve en base.

## 4. Preuves

- `node scripts/audit-robot-relie.cjs [--prouve]` — EXÉCUTE le vrai background.js (`_fond-vm.cjs`) avec un faux serveur
  d'authentification : L1 relié, L2 jeton à renouveler et serveur muet ⇒ `null`, L2b état muet ⇒ `null`, L3 service worker
  redémarré ⇒ relu du stockage, L4 serveur qui refuse ⇒ `false` + preuve « serveur », L5 aucune session / stockage muet, L6 la
  carte du logo et le robot disent pareil (3 états) ; B1–B5 bordereaux et ventes sur les 4 sites (lot seulement après une
  écriture OK, « garde »/« ko » sinon, N° par identité, jamais celui d'un autre compte) ; M1–M2 les mots (5 langues, ≤ 64
  signes) et « Pas relié » seulement sur `false`. `--prouve` : 6 mutations rouges. Sur le train A : 20 rouges.
- `node scripts/bancs/robot-relie.cjs [--sortie=…]` — le VRAI vrm-capte.js sur une fausse page Vinted inbox « Vendu », relié au
  VRAI fond : K1–K6 (22 contrôles), captures 1512 et 390.
- `scripts/bancs/extension-robot.cjs` suit la nouvelle phrase (« Vente lue », « 3 ventes lues » puis « Bravo, 2 nouveaux
  messages ! »).

## 5. Pas vérifié

Le vrai vinted.fr et le vrai Supabase (inaccessibles d'ici) : la durée réelle d'un renouvellement chez Julien. Geste de Julien :
installer la 5.619.0, ouvrir vinted.fr/inbox ; le robot doit dire « Allumé sur Vinted · … » (ou rien), jamais « Pas relié ».

## Revue du 11 déc. (coordinateur) — « Mes comptes »
- Un compte vu seulement par Kops a SON groupe « Comptes d’achat · Kops » (`data-v4-comptes="achat-outil"`), hors
  « Vinted · dans les totaux », sans interrupteur : il n’est pas dans `vinted_accounts`, donc dans aucun total de vente.
- « atelier_b » deux fois : la vraie forme le permet (l’outil montre parfois un compte par son PSEUDO seul, clé `p:…`,
  alors que la liste dédoublonne par identifiant). `listeComptes` ne liste plus une 2e fois un compte de l’outil sans
  identifiant quand UN seul compte de la liste porte ce pseudo (affichage seulement : rien n’est relié, ni `via`, ni
  achats ; deux comptes au même pseudo ⇒ on ne choisit pas). Audit `audit-kops-seul` S7 + 2 mutations ; banc `kops-seul`.
- La rangée dit « N achats · Lu … » (`infosOutil`, par l’identité du compte DANS l’outil ; lignes pas lues ⇒ rien) ;
  l’étiquette « Kops · achats » reste seule à dire la source. « Pourquoi ? » en deux phrases, sans capitales.
- 1512 px : « Mes comptes » (`tab=vintedaccounts`) s’ouvrait SANS titre (la coque ne le dessine pas à l’ordinateur et
  l’onglet manquait à `ECRANS_TITRE_PAGE_ORDI`) : le contenu montait sous l’île, qui couvrait le 1er interrupteur. Ajouté ;
  banc `kops-seul` : titre visible, l’île ne touche ni la 1re rangée ni un interrupteur (rouge sur l’avant, mesuré).
- « Lu cette minute-ci » (Intl, 0 minute) ⇒ « à l’instant » dans les 5 langues, pour TOUT l’app : `dateRelative`
  (src/i18n/index.js, `A_L_INSTANT`) ; test `scripts/tests/formats-i18n-gardes.test.mjs` (rouge sur l’avant).

## Kops peut aussi vendre (Julien, 11 déc.)
- **Les ventes de Kops ne sont PAS captées aujourd’hui.** `tiers-forme.js` `achatDe` : une rangée dont le rôle dit
  vendeur/vente (`RE_VEND`) est ÉCARTÉE (`ecarte: 'vente'`) ; seuls un compteur `ecartes.vente` (sans compte) et au plus
  100 identités (pour marquer la page) arrivent à `background.js` ; rien n’est rangé, ni dans Ventes ni dans les totaux.
- Donc l’étiquette dit ce qui est capté : « Kops · achats » si des achats sont rangés pour CE compte, sinon AUCUNE
  (`etiquetteOutil`, `etiquetteKopsSeulDe` pour les sélecteurs) ; groupe « Vus seulement par Kops » ; « Pourquoi ? » selon
  les données (achats lus / rien de capté). « Kops · ventes », « ventes et achats » : à décider dans `etiquetteOutil` le jour
  où des ventes seront rangées.
- Pour capter les ventes il faudrait : (1) dans `achatDe`, garder la rangée vendeur avec son compte (`compteDe`), son n°
  de transaction, son article, son prix, sa date et son état ; (2) une ligne à part `harvest_{owner}_ventes_tiers_t3`
  (jamais mêlée aux achats) ; (3) côté app, ces ventes entrent dans `ventesFaites` par le n° de transaction, dédoublonnées
  contre les ventes lues sur Vinted (même `transaction_id` ⇒ une vente), le compte vendeur reçoit l’interrupteur « dans les
  totaux » (allumé) ; (4) « vendue » se PROUVE (§5 : un état de commande, pas un mot de l’outil) — à vérifier sur une
  vraie page de ventes Kops AVANT de coder (forme jamais vue dans le dépôt) ; (5) le robot : « achat_lea · 2 ventes ajoutées ».
