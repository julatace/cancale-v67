# 29 nov. — Republier sans risque (extension 5.464.0, capacité `repubsansrisque`)

Branche `claude/republier-sans-risque` (partie de `claude/ext-connexion-panneau`, 5.460.0, puis `origin/main` fusionné).
Numéro 5.464.0 : la PR des offres (5.463.0) part avant ; les versions publiées ne font que monter.

Julien, mot pour mot : « fait pareil avec la publication je veux pouvoir republier sans risque fait ca bien ». Avant :
« reprendre c'est pour les repu qui ont pas été jusqu'au bout ».

## Ce que l'audit du chemin a trouvé (rejoué sur le vrai background.js d'avant — `audit-republier-sans-risque`, 19 rouges sur 22)

| # | où | ce qui pouvait arriver |
|---|---|---|
| 1 | `atelierRepubTick` | service worker tué au milieu d'une paire ⇒ le tick suivant RELANÇAIT la même paire de zéro (second brouillon ; ou « elle n'existe plus » d'une annonce que VRM venait de retirer) |
| 2 | `reprendreParFormulaire` | « Ajouter » sans relire le brouillon (seul un verrou local de 30 min protégeait) ⇒ **deux mises en ligne** mesurées (K4, D1 : `p:2`) |
| 3 | idem | le coffre de la NOUVELLE annonce écrit par une reprise sans photos ni description (la republication suivante n'aurait rien eu) |
| 4 | tous les gestes | un geste parti sans réponse lue (brouillon, suppression, mise en ligne) ne laissait aucune trace : « fait » ou « intacte » sans preuve |
| 5 | `recreerParFormulaire` | arrêt avant tout geste (captcha, « Tout arrêter », onglet) noté « fait » ⇒ « Reprendre » répondait « déjà fait », l'atelier la comptait faite |
| 6 | idem | arrêt APRÈS le brouillon, AVANT la suppression (« Tout arrêter », onglet perdu) noté « fait » ⇒ « Reprendre » ne finissait rien |
| 7 | idem | brouillon refait (ancienne déjà supprimée) arrêté avant le geste noté « fait » ⇒ annonce invisible, plus listée nulle part |
| 8 | `recreerVinted` | une nouvelle republication d'une annonce dont la précédente n'était pas finie repartait après 30 min (second brouillon, ou « n'existe plus ») |
| 9 | `reprendreParFormulaire` | réponse du brouillon perdue (page qui navigue, worker tué) : la page l'avait rangée (`sessionStorage`), personne ne la relisait |

## Ce qui change

- **« Parti » noté AVANT chaque geste irréversible** (`noterEnvoi` : `versBrouillon.envoi` = brouillon · suppression ·
  mise-en-ligne, dans le coffre ET dans ce navigateur, `vrmRepubJournal`) ; écriture impossible ⇒ le geste ne part pas.
  La PREUVE (identifiant du brouillon, suppression acceptée, identifiant en ligne) l'efface (`vbAvecEtapes`).
- **La copie du navigateur** (`journalRepubLocal`, liée au passage par `versBrouillon.at`) : une preuve que la base n'a
  pas reçue n'est pas perdue (`vbAvecJournal`).
- **Une règle d'état** (`etatRepub`) : rien · en-ligne · brouillon · intacte · finie · arrêtée ; `derniere` (étape
  prouvée), `enVol`, `cachee` (ancienne supprimée, nouvelle pas en ligne), `geste`, `bloque`.
- **« Reprendre »** (`reprendreParFormulaire`, réécrit) : coffre relu DANS la file ; réponse du brouillon relue dans
  l'onglet de travail ; brouillon relu chez Vinted avant tout (en ligne ⇒ rien ne repart ; disparu ⇒ ancienne là =
  rien perdu, ancienne partie = recréé depuis le coffre) ; ancienne relue (partie ⇒ prouvé ; vendue entre-temps ⇒ rien ;
  là ⇒ supprimée) ; « Ajouter » seulement après. Une reprise à la fois par annonce. Arrêtée avant tout geste ⇒ relancée
  entière (`relancerRepub`, le chemin gardé de `recreerVinted`). Le coffre de la nouvelle garde photos et description.
- **L'atelier** : une paire « en cours » d'un worker mort est arrêtée et dite (« Interrompue en route »), jamais relancée ;
  chaque paire porte son étape prouvée (`derniere`) ; « Reprendre » passe SES réglages de série (photo, plancher, réponses).
- **Nouvelle republication refusée** (`code: 'a-reprendre'`) tant que la précédente n'est pas finie — à n'importe quel âge.
  L'app propose alors « Reprendre » (`src/repubEtapes.js`, `gesteProbleme`). Exception gardée : Stock auto (`dupliquer`).
- **Écran plein** : une republication arrêtée avant tout geste par un arrêt qui passe (« Tout arrêter », vérification,
  pause, onglet…) a aussi « Reprendre » (`finModif`).
- **Panneau** : chaque paire de l'atelier dit « À faire » · « En cours : brouillon » · « En ligne ✓ » · « Arrêtée après :
  suppression » (+ « Plus visible sur Vinted : reprends-la ») ; « Reprendre » plein, UN seul à l'écran, éteint pendant.
  Nouveau bloc « Republications à finir · N » (`repubsAFinir`, projections scalaires, hors atelier : autre Chrome, l'app,
  série finie), chacune SON « Reprendre » (`repubReprendre`). Textes `rs_*` en 5 langues (`vrm-ui.js`).

Inchangé : l'ordre coffre → brouillon → suppression → mise en ligne ; compte de l'onglet ; 50/h et la cadence ; quota
du jour (`REPUB_PAR_JOUR`) ; captcha, pause 403/429, « Tout arrêter », une requête à la fois ; rien de retiré n'est
remis (ni `completionSecoursPhotos`, ni `photosNeuvesBrouillon`, ni `secoursTaille`, ni réglage photo par annonce, ni « Varier »).

## Preuves

| contrôle | résultat |
|---|---|
| `node scripts/audit-republier-sans-risque.cjs` (vrai background.js, worker tué joué par DEUX fonds sur le même monde) | 23 verts : O1–O3, K1–K5, C1–C2, F1, T1, D1, A1, N1, E1, G1 |
| idem sur `origin/claude/ext-connexion-panneau` (copie git) | **19 rouges / 22** (double mise en ligne K4/D1, coffre vide K4b/K5c, « déjà fait » C1/T1, second brouillon K2b…) ; G1 rouge sur l'ancien `repubEtapes.js` |
| `--prouve` | rouge sur la branche de départ et sur `origin/main` ; 11 mutations rouges |
| banc `scripts/bancs/republier-a-finir.cjs` (390 Orion, 390 sombre, 1512) | 39 verts ; **27 rouges** sur l'ancien arbre ; captures regardées |
| `audit-*repub*`, `audit-recreer`, `audit-comme-bleam`, `audit-republication-parfaite`, `audit-ext-arrets-formulaire`, `audit-coherence`, `audit-extension-zip`, `audit-traduction`, `audit-quoi-de-neuf`, `audit-tout-interface`, `audit-discretion`, `audit-boutons`, `audit-icones`, `audit-fonctions-api`, `audit-identite`, `audit-bleam-suite` | verts |
| banc `panneau-5437` | vert ; banc `file-actions` : 3 rouges B4 **déjà rouges sur l'ancien arbre** (pas ce lot) |
| `npm run build` | vert |

## Non vérifié

- Aucun essai contre le vrai Vinted (dépôt public, aucune donnée réelle) : la relecture `GET item_upload/items/{id}`
  pour un brouillon déjà publié et pour une annonce vendue (`is_closed`) suit la forme déjà utilisée par la 5.408.
- Deux Chrome qui « Reprennent » la même annonce au même instant : le coffre relu dans la file et le brouillon relu chez
  Vinted la protègent, le verrou de reprise est par navigateur.

## Geste de Julien

Installer l'extension **5.464.0** (remplacer le dossier, ⟳ dans chaque Chrome). Rien d'autre : une republication
interrompue apparaît dans le panneau (Articles) avec son « Reprendre ».
