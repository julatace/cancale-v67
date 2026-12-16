# 14 déc. — Extension : les écritures de capture (audit des automatismes, lot 7)

Branche `claude/ext-fix-capture-14dec`. **Version de l'extension NON montée** (une intégration le fera une fois : `CODE_VERSION`, manifeste, `EXT_ATTENDUE`, zip). `audit-extension-zip` et la partie version d'`audit-preuve-vente` sont donc rouges sur cette branche, exprès.

Preuve : `scripts/audit-ext-capture-ecritures.cjs` (vrai `background.js` par `_fond-vm.cjs`, fausse base à état). Rouge sur `origin/main` (21baf23ce) : 13 contrôles ; vert après. `--src` pour rejouer sur une autre copie. Lancé en CI par `scripts/lancer-audits.cjs` (tous les `audit-*.cjs`).

## 1. Leboncoin : un lot reçu avant l'identité privée était refusé en entier (haute)
- **Avant** : `rangerLbcVentesUneFois` faisait `return false` dès qu'une vente rangée avait un `account` différent de celui du lot — y compris un lot SANS compte (détail ou liste envoyés avec `session:''` tant que `members/me/account` n'a pas répondu). Tout le lot était perdu (bordereau, dates, étape, retour) et la carte disait « écriture refusée ».
- **Après** : seule la vente dont les DEUX comptes sont connus et différents est sautée (`lbc_vente_autre_compte`) ; un compte vide n'écrase jamais le compte rangé (règle « un vide n'écrase pas » inchangée). Lot entier à un autre compte ⇒ rien n'est écrit et l'état est `compte-different` (ajouté à la liste de `noterReceptionLbc` ; la carte du panneau dit le texte existant « en attente du compte Leboncoin » — aucun texte neuf).
- Preuve : A1 (détail sans compte ⇒ bordereau écrit, compte 42 gardé), A2 (lot mêlé), A3 (`compte-different`, rien ne part). Mutation `a && b` → `a` : A1 rouge.

## 2. File des captures : une copie périmée écrasait un écrivain comparer-et-échanger (moyenne)
- **Avant** : `viderFileCaptures` ne comparait que les dates (`capturedAt`/`updatedAt`/`at`). `modifierCas` (serveur), la route légère et `fusionnerVenteEmailVc` écrivent `{...d, rev}` SANS rajeunir la date : une capture `vc_ventes` en file à T1 battait la base à T0 et effaçait la vente annoncée par e-mail, la frise, le bordereau.
- **Après** : la lecture d'avant rejeu projette aussi `r:meta->>rev` ; un `rev` en base différent de celui de la copie (copie sans `rev` contre base qui en a un compris) ⇒ copie jetée, `file_captures_ligne_bougee`, la prochaine lecture refait la fusion. Aucun `rev` des deux côtés ⇒ règle des dates, comme avant. Lecture ratée ⇒ rien écrit (inchangé).
- Preuve : B1/B2 rouges avant, B3/B4 témoins (la file rejoue toujours). Mutation `rb !== rc` → `rb && rc && rb !== rc` : B1 rouge.
- Pas fait (proposé « mieux ») : faire passer `rangerVcVentes`/`rangerVcTimeline`/`lbc_*` par `modifierLigneCas` et les sortir de `RE_FILE_CAPTURE`.

## 3. Codes de retrait : `panel_colis_relais` lu puis réécrit sans ordre (moyenne)
- **Avant** : `noterRetrait` = `sbGet` puis `supabaseUpsert` de la ligne entière ; deux achats traités en même temps (conversation, page, relecture active) ou deux profils Chrome s'effaçaient un code.
- **Après** : `noterRetrait` passe par une chaîne locale (`_retraitChaine`) puis `noterRetraitUneFois` écrit par `modifierLigneCas('panel_colis_relais', …)` (comparer-et-échanger sur `data.rev`, la fusion refaite sur la ligne relue à chaque essai). Mêmes règles de fusion, même purge à 45 j, mêmes rendus (`true` neuf rangé · `false` rien de neuf · `null` pas rangé), notifications seulement après l'écriture acceptée.
- Une clé `rev` (nombre) apparaît dans cette carte indexée par n° de transaction : lecteurs vérifiés le 14 déc. (Comptabilite 9355/9680/10284, Equipe, ship-reminders/commande-colis `txParCodeDe`, suivi-colis `txDuColis`, email-inbound 2366/2415, suivi-vinted 205, sms-autres 106, transporteurs-lecture 180, background 41089) : tous cherchent par n° ou passent par `r ? norm(r.code)` qui rend `''` sur un nombre.
- Preuve : C1 (un worker, deux codes en parallèle) et C2 (deux navigateurs sur la même base) rouges avant ; C3 témoins (lecture ratée ⇒ rien, rien de neuf ⇒ aucune écriture). Mutations : chaîne retirée ⇒ C1 « essai devancé » rouge ; CAS rendu inconditionnel ⇒ C2 rouge.
- `audit-evt-extension.cjs` adapté : sa fausse base rendait un corps VIDE à tout POST et ignorait PATCH (forme que PostgREST ne rend pas pour `return=representation`) ; elle sert maintenant `ignore-duplicates`, `return=representation` et le PATCH conditionnel. Ses règles sont inchangées (48 verts, avant comme après).

## 4. `dressingPlusRiche` : code mort « lecture ratée ⇒ on écrit » (basse)
- **Avant** : définie, jamais appelée, `return true` sur `!r.ok` et dans le `catch`.
- **Après** : retirée. Preuve : D (fonction absente, aucun `if (!r.ok) return true` dans le code) rouge avant ; mutation qui la remet ⇒ rouge.
