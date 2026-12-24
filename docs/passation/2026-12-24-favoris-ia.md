# 24 déc. 2026 — Messages aux favoris écrits par l'IA (lot favoris-ia)

Julien (24 déc.) : « l'intégration de l'IA pour l'abonnement à 19,99 booste ces messages favoris avec de l'IA » ;
« pour le simple abonnement à 9,99, c'est juste automatique, une template » ; « on garde les messages aux favoris avec l'IA ».

## L'existant avant ce lot

- **Aucune IA dans les messages aux favoris.** Le texte vient de SES modèles : `choisirMessageFavori` (extension,
  `background.js`) tire une version au hasard (jamais la même que la précédente) parmi ses modèles perso
  (`favMessages` : un article, lot, règles par heure/jour/prix/marque) ou les textes d'avant (`message` + `variantes`
  de la file, `api/_lib/favoris-file.js`, `src/variantesMessage.js`), puis pose les variables ({pseudo}, {marque},
  {taille}, {prix_offre}, {remise}…). Le mode auto (`api/_lib/favoris-auto.js` `ajouterAuto`) copie `message` et
  `variantes` dans le travail ; il n'écrit rien lui-même.
- L'IA existait ailleurs : `src/iaNavigateur.js` (IA de Chrome, porte `iaPermise`), `api/_lib/ia-en-ligne.js` (sortes
  annonce, catégorie, réponse, e-mail), `src/ia/consignesModele.js` (les lots proposés aux favoris : `consigneLot`,
  sur son toucher), `raMessageMerci` (le merci après une offre acceptée). La route de l'IA en ligne disait déjà
  « à 9,99 €, les messages aux favoris restent des modèles » (refus `reponses-hors-offre`).

## Ce qui est fait (serveur et app)

| pièce | quoi |
|---|---|
| `src/favorisIa.js` | LA règle, pure, sans import : `modeMessageFavori` (IA seulement si le serveur dit `messageIa === true`), `faitsFavori` (titre, marque, taille, état, « offre oui/non » — **aucun prix**), `donneesFavoriIa` (≤ 1 100 caractères, ≤ 3 exemples de SES modèles, variables masquées `[prix]`), `validerMessageFavoriIa` (≤ 280 caractères ; aucun lien, contact, emoji ; aucun prix écrit ; seuls `{pseudo}` et `{prix_offre}` — ce dernier seulement si une offre est jointe ; tout nombre doit venir de la taille ou du titre ; sans offre, aucune offre ni remise promise), `cleCacheFavoriIa` (par article + offre oui/non + empreinte des faits), `messageFavoriFinal` (Chrome puis en ligne, chacun borné à 8 s, cache 14 j ; tout échec ⇒ le modèle mot pour mot, jamais d'exception). Bloc `<favoris-ia-regle>` à recopier tel quel dans l'extension. |
| `api/_lib/favoris.js` | `suivant` : le travail porte `messageIa = iaPermise(plan lu par la porte)`. 9,99 €, Gratuit, plan pas su ⇒ faux. |
| `api/_lib/ia-en-ligne.js` | sorte `favori` (POST `/api/ai?mode=en-ligne`) : consigne du SERVEUR (`IA_CONSIGNES_HORS_BANC.favori` = `CONSIGNE_FAVORI` + la fin commune), identité `annonce:<id>` seule, données ≤ 1 100 caractères, ni image, ni contexte, ni mémoire, sortie **120 jetons** (`IA_BORNES.sortieFavori`), 1 demande par génération, comptée en **réponse** (Tout VRM : 500/mois ; 9,99 € : 0 ⇒ refus). Hors d'`IA_CONSIGNES` exprès : `EMPREINTE_CONSIGNES` ne change pas (l'IA en ligne ouverte par le banc ne se referme pas), la porte du banc et du palier payant s'applique quand même. |
| `api/_lib/plan-regle.js` | `IA_BORNES.sortieFavori: 120`, `IA_DEMANDES_PAR_GENERATION.favori: 1`. |
| `src/favorisPilote/ModelesFavoris.jsx` | pilule « Écrit par l'IA pour chaque favori » (`data-fpm-ia`) quand `iaOuverte()` ; rien à 9,99 €. `fpm.ia`, `fpm.iaPourquoi` en fr/en/es/it/de. |
| `src/nouveautes.js` | `favoris-ia` (+ traductions). |
| `scripts/audit-favoris-ia.cjs` | A 9,99 € = modèle · B 19,99 € = IA (Chrome puis en ligne, cache par article) · C échec ⇒ modèle · D aucun fait inventé · E demande bornée (route exécutée avec un faux fournisseur) · F plafonds inchangés · G copie de l'extension identique (dès qu'elle existe). `--mutation` : 15 mutations, toutes rouges. |

**Inchangés (interdit d'y toucher)** : la file, le rythme (40–90 s serveur / 20–60 s de SA cadence, toujours au hasard),
15 messages/heure, 50 actions/heure, réserve 5, plafond du jour, prudence, arrêt captcha, le plancher de l'offre
(`offreAvecPlancher`), les gardes. Le texte de l'IA passe ensuite par la même chaîne que le modèle (`texteSurVinted`,
`fpPreremplir`, `personnaliserMessageFavori`, temps d'écriture).

## Ce qui reste pour le train extension (NE PAS faire hors du train)

1. **Recopier** le bloc `// <favoris-ia-regle>` … `// </favoris-ia-regle>` de `src/favorisIa.js` tel quel dans
   `vinted-sync-extension/background.js` (l'audit G exige l'identité dès que la copie existe).
2. **Brancher** dans `choixMessageFavori` (après `choisirMessageFavori`, `r.ok`, avant le retour) :
   - `body.messageIa !== true` ⇒ rien ne change (9,99 €).
   - sinon : `fav` complété du titre (`fav.article`) et de l'**état** de l'annonce (dressing : `status`/condition si lu,
     sinon vide ; `ficheAnnonceFavori` lit déjà marque et taille — les lire TOUJOURS quand `messageIa`) ;
   - `const f = await messageFavoriFinal({ travail: body, modele: r.version.texte, itemId: body.itemId, fav, offre: op && op.prix ? { prix: Number(op.prix) } : null, exemples: <textes de SES versions du groupe choisi, 3 au plus>, moteurs: [moteurChrome, moteurEnLigne], cache })`.
   - si `f.source === 'ia'` : repasser `f.texte` par `fpManque` / `fpPreremplir` (pose `{prix_offre}` avec l'offre
     FAITE ; une variable pas sue ⇒ garder le modèle), puis `texteSurVinted(t).ok` et `refusee` ; échec ⇒ le modèle.
     Remplacer `r.version.texte` (et `modele`) ; garder `r.version.cle` (le tirage « jamais la même » reste celui des
     modèles) ; noter `noterDiag('favori_ia_' + f.raison)` (des codes seulement, jamais le texte).
   - si l'IA a écrit `{prix_offre}`, le message ANNONCE l'offre : `annonceOffreFavori` le voit déjà ⇒ l'offre part
     avant lui (règle d'avant), et `x.sansAnnonceOffre` (page de la demande) le refuse ⇒ le modèle.
3. **`moteurChrome(demande)`** : l'API Prompt (`LanguageModel`) n'est pas garantie dans le service worker : l'ouvrir
   dans le document hors écran (`offscreen`) ou le panneau ; `availability()` doit dire `available` (jamais de
   téléchargement déclenché par un envoi automatique) ; session avec `initialPrompts: [{ role: 'system', content: demande.consigne }]`,
   `prompt(demande.donnees, { responseConstraint: demande.schema })` ; rendre la chaîne brute, ou `null`.
4. **`moteurEnLigne(demande)`** : `POST https://vrm.center/api/ai?mode=en-ligne` avec la session VRM (`authToken()`),
   corps `{ action: 'demande', sorte: 'favori', article: demande.article, generation: <aléatoire [A-Za-z0-9_-]{8,64}>, texte: demande.donnees, schema: demande.schema }`
   — **jamais** `systeme` (refusé 400). Réponse `{ ok: true, texte }` ⇒ `texte` ; tout autre code (403 hors offre, 503
   pas prête, 429) ⇒ `null` (le modèle part). Hôte déjà dans les permissions de l'extension (vrm.center).
5. **`cache`** : `chrome.storage.local` sous la clé rendue par `cleCacheFavoriIa` (`{ texte, at }`), purge des
   entrées de plus de 14 jours au passage (borne : 2 000 clés).
6. **`EXT_CAPACITES`** : ajouter `favorisia` (fonction `messageFavoriFinal`) à la version du train ; monter
   `CODE_VERSION`, manifeste, `EXT_ATTENDUE`, régénérer le zip. Une extension sans la capacité envoie le modèle
   (rien à faire : elle ignore `messageIa`).
7. Délai : `messageFavoriFinal` borne chaque moteur à 8 s ; l'appeler AVANT `attendreEcriture` (le temps d'écriture est
   celui du texte final) et pendant le bail (le bail de 15 min n'est pas menacé).

## Gestes de Julien

Aucun pour la partie serveur. L'IA en ligne ne sert les favoris qu'une fois le banc « PRÊT » et
`IA_EN_LIGNE_PALIER=payant` posés (comme le reste de l'IA en ligne) ; d'ici là, l'IA de Chrome écrit (après le train
extension), sinon le modèle part.
