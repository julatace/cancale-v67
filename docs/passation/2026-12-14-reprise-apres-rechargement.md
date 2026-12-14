# 14 déc. 2026 — Après un rechargement, tout revient (reprise-apres-rechargement)

## Ce que Julien a dit
Sur son iPhone, en pleine « Republier à la main » : « quand l'application recharge, je veux retourner au même endroit ou
voir l'action en cours qui a été faite avec le pop-up Island. Parce que du coup là ça s'est rechargé, j'ai tout perdu. »

## Ce qui existait déjà (et qui reste)
- L'écran revenait : onglet, section, onglet de Colis (`src/repriseEcran.js`, 5 nov.), filtres/tri/recherche
  (`useVueSession`, synchronisés), défilement (`MemoireDefilement`). Un lien `?tab=` reçu gagne.
- Ce qui manquait : la FEUILLE ouverte par-dessus l'écran, son étape, et l'action en cours (l'île).

## Ce qui est fait
### 1. Le registre des feuilles — `src/reprise/feuilles.js` + `src/reprise/useReprise.js`
- Liste blanche `FEUILLES_REPRENABLES` : `repub-main` (uid + id de l'annonce), `publier-main` (id de la fiche),
  `fiche` (N°), `publier` (N° + site). Rien d'autre n'est rangé : ni titre, ni prix, ni photo, ni texte saisi.
- Rangé dans `vrm_parcours:<owner>:feuilles` (sessionStorage ET localStorage, try/catch), 30 min au plus, effacé à la
  déconnexion / au changement de vendeur (`viderParcours`). Un lien `?tab=` au chargement ⇒ rien n'est repris.
- Trois crochets posés par l'écran qui PORTE la feuille (jamais dans la feuille) :
  `useFeuilleReprise(nom, identite)` note / oublie (fermée, ou écran quitté) ; `useReprendreFeuille(nom, pret, ouvrir)`
  rouvre UNE fois, après `onCloudReady` (§5) et quand l'écran a lu ses données ; `ouvrir` rend true / false (cible
  disparue ⇒ oubliée + une phrase dans l'île « Cet article n'est plus là : feuille fermée. ») / null (pas su : on attend) ;
  `useEtapeReprise` reprend l'étape, jamais en arrière d'une étape prouvée (le suivi `vrm_repub_main`).
- Branché : Annonces (`src/ecrans/Comptabilite.jsx`) « Republier à la main » — l'annonce en ligne par identité, sinon SON
  suivi (ancienne déjà supprimée) ; absente d'une lecture COMPLÈTE du compte ou compte retiré ⇒ phrase ; lecture partielle
  ⇒ on attend. « Publier à la main » (fiche « À publier »). App : la fiche d'un article, « Publier ailleurs ».
  `src/ecrans/Republier.jsx` : UNE ligne (l'étape par `useEtapeReprise`) — la feuille est par ailleurs retouchée par
  `claude/republier-main-cote`, on s'y accroche par le mécanisme général.
- Déjà synchronisés, donc revenus avec la feuille : les réglages photo (`useReglagesRepub`), le suivi de la
  republication (photos enregistrées, suppression demandée, nouvelle annonce désignée).
- Pas repris (volontairement) : la sélection de photos en cours non enregistrée, les champs tapés — rien de saisi n'est
  rangé sur l'appareil.

### 2. L'action en cours dans l'île — `src/reprise/actions.js` + `src/reprise/RepriseActions.jsx`
- Noté pendant que ça tourne : chaque commande déposée dans la file de l'extension (l'évènement `vrm:agir-envoye`,
  émis par l'app après le dépôt : republier, supprimer, prix, offre…) et chaque geste de la page en phase « pendant »
  (`accompagner`, src/accompagnement.js). Identités seules, 12 au plus, 30 min.
- Au chargement suivant, après le nuage : l'île « Reprise après rechargement » dit l'état RELU — `suivreCommande`
  (src/agir/porte.js, la lecture projetée de la commande) : en cours (fil qui avance, l'île reste), en file, fait,
  refusé + SA raison, « pas su ». Un geste de la page : « Interrompu au rechargement, rien relancé ». Plusieurs : une
  île qui compte (« 2 en cours · 1 faite »), dépliable.
- RIEN N'EST REJOUÉ : `src/reprise/` ne dépose, n'envoie, n'écrit rien en base (l'audit le vérifie).

## Preuves
- `node scripts/audit-reprise-rechargement.cjs` : 29 contrôles verts ; `--mutation=titre|duree|lien|deuxfois|arriere|
  invente|geste` : chacune rouge.
- Banc `scripts/bancs/reprise-rechargement.cjs` (dist/, données inventées, 390 tactile sombre et 1512 clair) : feuille
  « Republier à la main » ouverte, étape Supprimer, commande déposée, RECHARGEMENT ⇒ Annonces, la feuille de 9210 à
  l'étape Supprimer, l'île « en cours » lue dans la file puis « fait » quand la file le dit, aucune commande redéposée ;
  annonce partie ⇒ pas de feuille, une phrase. Vert ici ; sur origin/main (git archive) R3, R4 et R6 rouges.
- Audits verts : reprise-ecran, reprise-synchro, republier-guide, article-pas-paire, icones, traduction, quoi-de-neuf,
  style-vintex, accompagnement, agir-si-connecte, safari, coherence ; `npm run build`.

## Limites connues
- Les séries menées par l'extension elle-même (atelier Republier de l'extension, série de favoris) ont leur propre
  suivi (panneau, présence) : elles ne passent par l'île reprise que pour les commandes déposées par l'app.
- Une commande lancée dans la page puis finie avant le rechargement est redite une fois (« fait ») au rechargement
  suivant dans les 30 min : c'est son état réel, relu.
- Vu sur les captures (préexistant, pas touché ici) : au pied de « Republier à la main » à 390, « Retour » et « Passer »
  se chevauchent.
