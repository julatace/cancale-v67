# 3 déc. 2026 — La mise en ligne sur un autre site et le lien de deux articles, dans l'île dynamique

Branche `claude/animations-voyage`. Demande de Julien :

> « je veux que le processus de mise en ligne sur une autre plateforme soit accompagné d'animation, que l'article soit
> pris et déplacé visuellement sur l'autre site si la publication a eu lieu, je veux aussi que quand on relie deux
> articles il y ait une animation »

## Les trois versions (pour ne pas refaire les deux premières)

1. Cartes qui volent sur la page jusqu'à une pilule du site (3 déc. après-midi).
2. Même chose en îles noires (3 déc. soir).
3. **Retenue** — Julien : « c'est de la merde, le design n'est pas beau et c'est pas pratique, je veux que ça soit modifié
   avec le visuel du pop-up ». Plus aucune carte volante, aucune deuxième barre : **l'île dynamique** (src/natif/Ile.jsx,
   le pop-up de l'app depuis 5.519) change d'état sur place. Ne pas revenir aux cartes volantes.

## La règle (ne pas l'affaiblir)

- **« En ligne sur … » ne se dit que si la publication est PROUVÉE.** La preuve est l'identifiant de l'annonce rendu par
  le site, jamais un mot :
  - « Publier aussi sur… » (file `vrm_aussi_file`) : tâche `fait` AVEC `id` (`issueTache`) ;
  - eBay (`EbayPublier`, src/ecrans/Ebay.jsx) : réponse `ok` AVEC `itemId` numérique (`issueEbay`).
  « Pas su », arrêtée, annulée, à choisir, refusée, « faite » sans identifiant, coupure ⇒ « Pas publiée », la raison et UN
  geste ; l'île reste jusqu'à ce qu'on la touche ou la balaie.
- **« Reliés » ne se dit qu'APRÈS l'écriture réussie** : l'état du geste annulable (`_gestes.etatDe`) — `enregistre` / `garde`
  ⇒ reliés ; `echec` ⇒ « Pas reliés » + la raison ; annulé ou pas su ⇒ l'île se referme sans rien affirmer.
  `gestes.dernierId()` (ajouté) donne le geste lancé par l'écriture.
- **Rien n'attend l'île** : l'écriture part avant, à côté.

## Ce que fait l'île

- **Publier** : petite pilule (photo 28, « Leboncoin · envoi… », fil fin ; plusieurs sites : « 1/2 en ligne » et le fil
  donne la part faite) ⇒ PROUVÉE : elle s'ouvre (« En ligne sur Leboncoin », N° · titre, pilule « Voir » à droite qui ouvre
  l'annonce ; le toucher aussi), ≈ 2,5 s, puis se resserre vers les sites encore en route ou s'en va ⇒ pas de preuve :
  « Pas publiée · N° », la raison, UN geste à droite (En attente : « Vérifier » / « Remettre en file » / « Choisir » /
  « Réessayer » rouvrent « Autres sites » ; eBay : « Pourquoi ? » amène le message d'eBay à l'écran). Un échec n'est pas
  perdu sous une arrivée : il se redit à la fin.
- **Relier** : les deux photos côte à côte + « Relier… » (fil) ⇒ réussi : elles glissent l'une dans l'autre (vibration 10 ms),
  « Reliés · N°412 », le toucher ouvre la paire (`vrm:fiche-paire`) ⇒ refusé : « Pas reliés » + la raison.
- Pratique : chaque changement ≤ 0,4 s (ressort vif `--n-ile-vif`), le contenu lisible tout de suite ; balayer vers le haut
  renvoie ; une croix de feuille dans la bande du haut limite la largeur de l'île (`libre()`), et une feuille ouverte à
  l'ordinateur centre l'île sur l'écran ; mouvement réduit : le fondu de l'île.

## Où

| fichier | rôle |
|---|---|
| `src/natif/voyage.js` | `issueTache`, `issueEbay` (pures) ; `partir()` ⇒ `arrive(site, { lien })` / `retour(site, phrase, { libelle, faire })` / `lacher()` ; un article = un groupe = UNE île (clé `voyage:N°`) |
| `src/natif/relier-anim.js` | `relierDeux`, `issueGeste`, `relierFusion`, `relierAchatCible`, `mesurer` |
| `src/natif/Ile.jsx`, `ile.js`, `ile.css` | ajouts : `enPlace`, `compact`, `progres`, `photos` + `fusion`, `t2`, `garder`, `actionDroite`, `fermerIle()`, `libre()` |
| `src/enAttente/EnAttente.jsx` | « Autres sites » suivi de la file ; relier un achat ou une annonce LBC/VC |
| `src/ecrans/Ebay.jsx` | publication eBay (`data-ebay-res-err` ajouté pour « Pourquoi ? ») |
| `src/ecrans/FichePaire.jsx`, `Comptabilite.jsx`, `src/RelierGlisser.jsx` | « C'est la même paire », « Relier achats et ventes » |

Textes : clés `voy.*` et `lienAnim.*` dans `avantPublier.js` (5 langues). Ligne « Quoi de neuf » : `animations-voyage`.

## Ce qui n'est PAS animé (pas de preuve côté app)

- **« Préparer / Déposer » (`depotTick`)** : le dépôt se lance et se suit dans le panneau de l'extension ; son résultat
  (`itemId`, `draftId`) reste dans `chrome.storage.local` de l'extension (`DEPOT_CLE`) et le journal — l'app ne le reçoit
  pas au moment où il arrive (seule la relecture du dressing le prouve, plus tard). Animer ici demanderait que l'extension
  annonce le résultat à l'app (nouvelle version). Pas fait.
- La publication Vinted depuis l'app (« Publier avec l'extension ») : même raison.

## Preuves

- Banc `scripts/bancs/animations-voyage.cjs` (vrai dossier En attente, vraie `FeuilleFusion`, vrai `RelierGlisser`, vrai moteur
  de gestes, VRAIE île, base inventée) : V1–V4, E1–E2, L0–L2, R1–R3, plus « l'île ne couvre pas la croix » ; 390 et 1512.
  `--prouve` : 4 mutations ⇒ chacune rougit.
- `VIDEO=<dossier> LARGEURS=390 THEMES=sombre` : MP4 publier-ok, publier-ko, relier.
- `npm run build`, `audit-traduction`, `audit-quoi-de-neuf`, `audit-coherence` verts.

Geste de Julien : aucun.
