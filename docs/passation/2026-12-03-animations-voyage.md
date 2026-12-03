# 3 déc. 2026 — Animations : l'article voyage vers l'autre site, deux articles reliés s'emboîtent

Branche `claude/animations-voyage`. Demande de Julien :

> « je veux que le processus de mise en ligne sur une autre plateforme soit accompagné d'animation, que l'article soit
> pris et déplacé visuellement sur l'autre site si la publication a eu lieu, je veux aussi que quand on relie deux
> articles il y ait une animation »

## La règle (ne pas l'affaiblir)

- **L'article n'entre dans le site que si la publication est PROUVÉE.** La preuve est l'identifiant de l'annonce rendu par
  le site, jamais un mot :
  - « Publier aussi sur… » (file `vrm_aussi_file`, `publierAussiLancer`) : tâche `fait` AVEC `id` (`issueTache`) ;
  - eBay (`EbayPublier`, src/ecrans/Ebay.jsx) : réponse `ok` AVEC `itemId` numérique (`issueEbay`).
  « Pas su » (peut-être publiée), arrêtée, annulée, à choisir, refusée, « faite » sans identifiant, coupure ⇒ **aucun
  voyage** : la carte rentre chez elle (petit tremblement), une phrase et le geste à faire (« Regarde sur Leboncoin avant
  de recommencer », « Rafraîchis depuis eBay… », « Corrige ce qu'eBay demande… »).
- **L'aimant ne claque qu'APRÈS l'écriture réussie** : il suit l'état du geste annulable (`_gestes.etatDe`, src/gesteAnnulable.js) —
  `enregistre` / `garde` ⇒ relié ; `echec` ⇒ elles s'écartent et la raison se dit ; annulé ou pas su ⇒ elles s'effacent sans rien
  affirmer (la pilule « Annuler / Enregistré » dit déjà l'état réel). `gestes.dernierId()` (ajouté) donne le geste lancé par l'écriture.
- **Rien n'attend l'animation** : l'écriture part avant, à côté ; la couche est `pointer-events: none`.

## Le style (3 déc. soir, Julien : « tout dans le style de l'île dynamique »)

- Publier : l'article devient une puce NOIRE (photo, N°, titre) qui se détache, puis monte dans une île « en route »
  tout en haut (photo, « En route vers Leboncoin », pastille ronde du site à droite, fil fin qui luit). Une longue attente :
  capsules réduites (0,56) serrées en haut. Prouvée : la photo quitte l'île sur un arc et entre dans la pastille, qui s'OUVRE
  sur toute la rangée (trois pièces : deux bouts ronds + milieu en scaleX, ressort) « En ligne sur Leboncoin », puis se
  referme. Pas de preuve : la photo retombe à sa place (tremblement), l'île dit la raison et le geste (FLIP des rangées dessous).
- Relier : cartes NOIRES (rayon 30, anneau 0,5 px, vraies photos), 150 px au téléphone, 220 px à l'ordinateur ; l'aimant puis
  une île noire « Reliés » avec la photo et le N° ; refus : elles s'écartent, l'île « Pas reliés » + la raison.
- Aucun vert ajouté. « Mettre en file » (`Bouton variante="plein"`, PublierAussi) et « Coller le lien » restent verts en sombre :
  c'est le bouton plein de l'app, hors de ce lot.

## Où

| fichier | rôle |
|---|---|
| `src/natif/voyage.js` | `issueTache`, `issueEbay` (pures), `partir()` ⇒ `arrive(site)` / `retour(site, phrase, geste)` / `lacher()` ; pilules de site en haut, carte (vraie photo + plaque N°) levée, « en route » sous la pilule avec un fil argent qui luit (aucun pourcentage), rangée après ~3,7 s d'attente, revient pour l'issue ; arc ≈ 820 ms ; plusieurs sites décalés de 70 ms |
| `src/natif/relier-anim.js` | `relierDeux`, `issueGeste`, `relierFusion` (FeuilleFusion), `relierAchatCible` + `mesurer` (RelierGlisser) : les deux cartes se posent côte à côte, fil argent, emboîtement au ressort (≈ 450 ms), `navigator.vibrate(12)`, une carte qui porte le N° ; refus ⇒ écart + raison |
| `src/natif/mouvements.css` | la couche (z 30400 : au-dessus des feuilles et de `Z_CONFIRMATION`, sous l'île 30500), argent/blanc neutre |
| `src/enAttente/EnAttente.jsx` | « Autres sites » : voyage levé à SON « Mettre en file », suivi de la file ; relier un achat ou une annonce LBC/VC à l'article : aimant après l'écriture |
| `src/ecrans/Ebay.jsx` | publication eBay |
| `src/ecrans/FichePaire.jsx`, `src/ecrans/Comptabilite.jsx` | « C'est la même paire » (`FeuilleFusionLazy`, `proposerFusion`) ; « Relier achats et ventes » (`RelierGlisser`, prop `gestes={_gestes}`) |
| `src/RelierGlisser.jsx` | les deux lignes mesurées AVANT SON « Oui » (reliées, elles quittent la liste) |

Technique : Web Animations API, transform et opacité seulement, le ressort `ressort(z, w)` de `src/natif/ile.js` (repli
`cubic-bezier` sans `linear()`), `prefers-reduced-motion` ⇒ fondu vers le même état final. Textes : clés `voy.*` et
`lienAnim.*` dans `avantPublier.js` (5 langues). Ligne « Quoi de neuf » : `animations-voyage`.

## Ce qui n'est PAS animé (pas de preuve côté app)

- **« Préparer / Déposer » (`depotTick`)** : le dépôt se lance et se suit dans le panneau de l'extension ; son résultat
  (`itemId`, `draftId`) reste dans `chrome.storage.local` de l'extension (`DEPOT_CLE`) et le journal — l'app ne le reçoit
  pas au moment où il arrive (seule la relecture du dressing le prouve, plus tard). Animer ici demanderait que l'extension
  annonce le résultat à l'app (nouvelle version). Pas fait.
- La publication Vinted depuis l'app (« Publier avec l'extension ») : même raison.

## Preuves

- Banc `scripts/bancs/animations-voyage.cjs` (vrai dossier En attente, vraie `FeuilleFusion`, vrai `RelierGlisser`, vrai moteur
  de gestes, base inventée) : V1–V4 (en route, entrée prouvée, pas su, faite sans id), E1–E2 (eBay ItemID / pas de réponse),
  L1–L2 (fusion OK / refusée), R1–R3 (Relier achats et ventes : enregistré / refusé / rien écrit) ; 390 et 1512, clair et sombre :
  60 verts. `--prouve` : 4 mutations (voyage sur « pas su », aimant sur refus, écran qui fait entrer sans preuve, relier sur
  l'intention) ⇒ chacune rougit.
- `VIDEO=<dossier>` : MP4 sombres 390 et 1512 (publier-ok, publier-ko, relier).
- `npm run build`, `audit-traduction`, `audit-quoi-de-neuf`, `audit-coherence` verts.

Geste de Julien : aucun.
