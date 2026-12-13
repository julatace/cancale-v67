# 11 déc. 2026 — Le retour d'une action : un pop-up qui rassure sur l'état RÉEL (ext. 5.599.0, `retourrassurant`)

Branche `claude/extension-rassure-11dec`. Julien, mot pour mot :

> « quand une action ne réussit pas sur l'extension, on a un pop-up qui informe que ça n'a pas réussi. Par exemple, quand on
> veut republier, que ça rassure bien la personne en disant que l'annonce est toujours bien en ligne. Des choses comme ça,
> qui viennent rassurer même si ça ne marche pas. Je veux que tu me fasses ça parfaitement. »

> « quand j'appuie depuis VRM pour republier quelque chose, je veux que quand une action réussit, on reçoit le pop-up ou une
> info. Quand par exemple on envoie un message aux favoris […] et même quand ça réussit pas, donc dire un peu où ça en est.
> N'hésite pas également à mettre le petit robot qu'on a mis sur l'extension. »

Et (11 déc.) : « dis article, pas paires » — aucun texte neuf ne dit « paire ».

## 1. La règle (une seule, un seul propriétaire)

`vinted-sync-extension/background.js`, bloc `<retour-action-regle>` :

- `echecRassurant(action, contexte)` → `{ v:1, issue:'echec', action, cause, etat, phrase, geste, vars }` — **aucun texte**, des
  codes. Trois états, jamais un quatrième :
  - **`intact`** — PROUVÉ inchangé : une garde a refusé AVANT tout envoi (`CODES_AVANT_ENVOI`), le journal de la
    republication ne porte aucun geste (étape « coffre »), ou une RELECTURE (budget de lecture `gardeLecture 'clic'`, compte de
    l'onglet, une requête à la fois) montre l'état d'avant ;
  - **`change`** — PROUVÉ changé : l'étape DATÉE de la republication (`etatRepubDeBase`), les messages PROUVÉS partis (la
    file), ou la relecture ;
  - **`inconnu`** — rien de prouvé (relecture ratée, geste parti sans réponse lue) ⇒ « Je n'ai pas pu vérifier. Ouvre ton
    dressing pour regarder. » — **jamais** « toujours en ligne ».
- `reussiteRetour(action, ctx)` : seulement sur la preuve que l'appelant a LUE (réponse du site, étape « fait », messages
  comptés partis). Un geste **rangé en file** (prix, atelier, favoris) n'est JAMAIS un « réussi » au moment du dépôt : son issue
  vient de son moteur.
- `coursRetour` (étape N sur 4, N sur M) : jamais un pop-up (la ligne « En direct » le dit).
- « Réessayer » n'est proposé que si RIEN n'a pu bouger (`intact`) ; sinon « Reprendre » (relit chez Vinted avant d'agir,
  jamais deux en ligne) ou « Ouvrir Vinted ».
- Plafond / pause du site avec une heure : « Rien n'est perdu, ça reprend à 20:45. » ; des favoris partis puis le plafond :
  une INFO « 12 envoyés · 3 restent pour 20:45 » (pas un échec : la file reprend seule).

Les mots : `vinted-sync-extension/vrm-ui.js`, clés `rt_*` (cinq langues) et le bloc `<retour-textes>` (composition : quoi ·
cause · phrase · geste · robot). L'app en a une **copie refabriquée** : `src/retourAction/textes.gen.js`
(`node scripts/audit-retours-rassurants.cjs --recopie` ; l'audit rougit si elle diffère).

## 2. Où les retours naissent

| d'où | quoi | origine |
|---|---|---|
| le panneau / la carte du site (`from: 'vrm-badge'`) | `avecRetours` enveloppe l'écouteur : `masquerCarte`, `offreCarte`, `lbcOffreCarte`, `vcOffreCarte`, `repondreCarte`, `repubReprendre`, `atelierReprendre`, `atelierLancer`*, `prixCarte`*, `publierCarte`, `publierFicheCarte`, `depotPublierUn`, `republierLbcCarte`*, `remettreLbcCarte`, `bordereauCarte`, `favorisPerso` (envoi)*, `supprimerVintedCarte`, `supprimerLbcCarte`, `supprimerVcCarte`, `relancesEnvoyer`*, `ecrireInteressesLbc`*, `publierAussiLancer`* — la réponse part AVEC `retour` | `clic` |
| l'atelier Republier (`atelierRepubTick`) | une paire arrêtée ⇒ l'étape datée + l'ancienne relue ; la série finie, CHAQUE paire « fait » ⇒ UNE info | `clic` |
| le prix en attente (`prixAttenteTickUn`) | prix relu (`prixVu`) | `clic` (panneau) · `app` (VRM) · `auto` (règle) |
| les favoris (`finirActionEnCours`) | la file : envoyés, sautés, pas sûrs, restent | `clic` |
| une commande de VRM (`cmd_dist_*`, `distanceTick`) | `retourDistance` : le retour À PLAT dans la ligne (`retourIssue`, `retourPhrase`… lus par `meta->>`) | `app` |

\* rangé en file : seul un refus AU LANCEMENT a un retour immédiat ; l'issue vient du moteur.

Rangés dans `chrome.storage.local.vrmRetours` (12 au plus, 24 h) ; `etatPourApp().retours` les donne à l'app (sans le message
d'origine).

## 3. Où ils se disent — LE ROBOT QUI PARLE (11 déc., soir)

Julien, en voyant la feuille du bas (et sa croix vide) : « **Tu peux juste faire le robot qui parle** ». Plus de feuille, plus
de voile : le robot et UNE bulle de parole compacte à côté de lui, non bloquante (rien n'est couvert ni éteint derrière).

- **Forme commune** (site et VRM) : le robot (souci : état prouvé ; yeux éteints : pas su ; sourire : réussi) · la bulle :
  ce qui n'a pas marché + l'état RELU (la phrase choisie par le fond, jamais par l'affichage) + le geste court
  (« Réessayer » / « Reprendre » / « Ouvrir Vinted ») + une croix DESSINÉE (un trait SVG dans le composant, 44 px au doigt —
  jamais un glyphe posé par l'app : la croix vide de la capture venait d'un `Glyphe` sans `poserIcone`, monté hors de l'app).
  Réussi prouvé : `role="status"`, la bulle part seule après 4 s (tenue sous le doigt / la souris / le focus). Échec ou pas
  su : `role="alert"`, elle reste jusqu'à son geste ou la croix ; Échap la ferme. Plusieurs retours ⇒ UNE bulle « 3 retours »
  qui se déplie (`rt_n_retours`), jamais une pile ; l'échec d'abord. `prefers-reduced-motion` ⇒ des fondus.
- **Sur la page du site** (`vrm-capte.js`, hôte `<vrm-retour>`) : dans le coin du robot (en bas à gauche) ; le robot du coin
  se tait (`coin.hidden`) pendant qu'il parle d'un retour — un seul robot à l'écran. Dit UNE fois (`retourVu`), onglet
  visible, moins de 2 min. Un retour `auto` n'est **jamais** dit (§2.10 : journal, « Depuis ta dernière visite »).
- **Dans VRM** : `RetoursExtension` (App.jsx, une porte de quelques lignes) lit `__vmrEtat.retours` par `onVmrExt` et
  l'évènement `maj · retour-action` ; la vue (`src/retourAction/RetoursAction.jsx`, le robot PARTAGÉ `src/robot/Robot.jsx`)
  et ses mots sont **chargés à la demande**. Téléphone : au-dessus de la barre d'onglets (sa place MESURÉE, jamais sur un
  bouton plein) ; ordinateur : en bas à droite. App fermée pendant l'action ⇒ l'info l'attend à la réouverture (24 h), dite
  une fois (`vrm_retours_vus`). Une commande de VRM dit la MÊME phrase sous son état (`EtatEnvoi`, `PhraseRetour`).
- **« Article », pas « paire »** (Julien, 11 déc.) : les 16 textes de `vrm-ui.js` qui disaient « paire » (et leur
  traduction « pair / par / paio / Paar ») prennent le texte de leur variante `_art`, dans la même 5.599.0 (pas encore
  servie par `main`).

## 4. Inventaire — action, échec, ce qu'il voit, état vérifié

| action | échec possible | avant (ce qu'il voyait) | maintenant (pop-up) | état vérifié |
|---|---|---|---|---|
| Republier · coffre | réseau, refus | « Arrêtée » sur la ligne | « La republication n'a pas abouti. Le site n'a pas répondu. » · « Ton annonce est toujours en ligne. Rien n'a changé. » · Réessayer | journal (aucun geste) + relecture `item_upload` ; relecture ratée ⇒ « Rien n'est parti. Rien n'a changé. » |
| Republier · brouillon créé | réseau | idem | « L'ancienne annonce est toujours en ligne. Le brouillon est gardé. » · Reprendre | étape datée + relecture de l'ancienne ; ratée ⇒ « Je n'ai pas pu vérifier » |
| Republier · ancienne supprimée | réseau | idem | « L'ancienne est supprimée, la nouvelle est en brouillon : touche Reprendre pour la mettre en ligne. » · Reprendre | étape datée |
| Republier · geste en vol | coupure | idem | « Je n'ai pas pu vérifier. Ouvre ton dressing pour regarder. » · Reprendre | — (jamais deviné) |
| Prix / baisse | refus, réseau | ligne « refusé » | « Le prix n'a pas été changé. » · « Ton prix n'a pas changé : 60 €. » / « Le prix affiché est 49 €. » | `prixVu` relu |
| Masquer / afficher | `pas-applique`, réseau | ligne | « Ton annonce est toujours visible. » / « …est masquée. » / pas su | Vinted relu (`relu:false`) ou relecture |
| Favoris (série) | plafond, vérification, réseau | bilan dans le panneau | « 12 envoyés · 3 restent pour 20:45 » (info) · « 12 envoyés, 3 restent en file. Rien n'est perdu. » · « Certains envois ne sont pas sûrs… » | la file (envoyés, pas sûrs) |
| Accepter / refuser / contre-offre | refus, réseau | ligne | « L'offre attend toujours ta réponse. » / « L'offre n'attend plus : regarde la conversation. » | `offresEnAttente` relu |
| Répondre | garde | ligne | « Rien n'est parti dans la conversation. » | garde avant envoi |
| Publier (LBC / VC / fiche) | garde, réseau | ligne | « Rien n'a été publié. » / « Rien n'est en ligne. Le brouillon est gardé. » / « Je n'ai pas pu vérifier. Ouvre Leboncoin pour regarder. » | garde / réponse |
| Supprimer (Vinted / LBC / VC) | garde, refus | ligne | « Le retrait n'a pas abouti. » · « Rien n'est parti. Rien n'a changé. » / pas su | garde avant envoi |
| Bordereau | lecture ratée | ligne | « Le bordereau n'a pas pu s'ouvrir. » · « Ta vente n'a pas bougé. » | une lecture n'écrit rien |
| Session expirée · onglet fermé · autre compte · captcha · plafond · pause 403/429 · tout arrêté · extension pas à jour | garde | ligne | la cause en une phrase (« Reconnecte l'extension à VRM. », « L'onglet du site est fermé. »…) + Me connecter / Ouvrir Vinted ; plafond/pause : « Rien n'est perdu, ça reprend à HH:MM. » | la garde a refusé AVANT l'envoi |
| Commande de VRM (`cmd_dist_*`) | refusé, pas sûr, périmé | état de la commande | la même phrase sous l'état + le dialogue | retour à plat dans la ligne |

**Pas couvert (dit honnêtement)** : « Retirer partout » automatique et pause Leboncoin automatique (gestes `auto` : journal
seulement, comme voulu) ; `offreAcheteurCarte` (faire une offre comme acheteur : ses textes existants restent) ; les lectures
ratées du panneau gardent leur ligne « — · pas su » (aucune action de SA part). L'atelier ne dit « Republiée · en ligne à… »
que si CHAQUE annonce est prouvée en ligne ; une mise en ligne planifiée (+1–3 min) n'est pas dite « en ligne ».

## 5. Preuves

- `node scripts/audit-retours-rassurants.cjs [--prouve]` — EXÉCUTE le vrai background.js (`_fond-vm.cjs`) : 20 cas de règle,
  un balayage de 6 912 contextes (aucune phrase rassurante sans sa preuve, « Réessayer » seulement si rien n'a bougé), le vrai
  écouteur (republication à chaque étape avec faux Vinted en ligne / 500 / 404, masquer, prix rangé, question posée, plafond),
  les moteurs (commande de VRM, favoris), l'app (`retoursAMontrer`, commande sans retour ⇒ rien), les mots (5 langues, aucun
  « paire », ≤ 110 signes, copie de l'app). `--prouve` : 3 mutations rouges (« toujours en ligne » sans relecture ; un rangé dit
  « réussi » ; l'app qui montre un geste automatique). Sur le code d'avant (`--src` de c8cbaaed5d) : rouge.
- `node scripts/bancs/retours-rassurants.cjs` — le VRAI vrm-capte.js sur vinted.fr relié au VRAI fond : P1–P7 (P7 : trois
  retours ⇒ une bulle « 3 retours » qui se déplie, Échap), la croix dessinée (trait ≥ 6 px, contraste), une bulle, aucun
  voile, un seul robot ; 390 / 1512, clair / sombre.
- `node scripts/bancs/retours-app.cjs` — LA VRAIE APP (`dist/`, coque, barre d'onglets, vendeur inventé) et une extension
  inventée qui sert les retours publiés par le vrai fond : A1–A6, A8 (place au-dessus de la barre / en bas à droite, aucun
  bouton plein couvert, croix visible 44 px, aucun voile, role) ; A7 (pièces, esbuild) la phrase d'une commande.
  `MUTATION=croix` (trait caché) ⇒ rouge.

## 6. Ce qui n'est pas vérifié

Le vrai vinted.fr (inaccessible d'ici) : la forme de `item_upload/items/{id}` (`is_draft`, `is_hidden`, `is_closed`, `price`)
est celle que le code lit déjà ailleurs (`lireVerifAnnonce`). Geste de Julien : installer la 5.599.0, essayer UNE
republication et UN masquer, regarder le pop-up.
