# 1er déc. 2026 — Le panneau de l'extension refait (5.478.0, branche `claude/panneau-refait`)

Base : la pointe de `claude/favoris-pause-claire` (#1561, 5.475.0). 5.476 est prise par `claude/favoris-par-page` et 5.477 par `claude/ventes-expediees`
: ce lot prend **5.478.0**. Rien n'a changé dans la façon dont les messages et les offres aux
favoris partent (aucune ligne de `favoris*` d'envoi touchée) : interface, réglages et textes seulement.

## Demandes de Julien (résumé) et ce qui est fait

| demande | fait |
|---|---|
| Plus simple, gris foncé de l'app, beaux boutons | Le panneau est **sombre par défaut comme l'app** (avant : clair si l'appareil était clair). Clair seulement si l'app est en « Clair », ou « Automatique » sur un appareil clair (`data-theme="auto"`, `vrm-ui.js` `CSS_COULEURS_APP`). Couche CSS « 5.478 » (`vrm-badge.js`) : 4 formes (plein en pilule, touche à aplat, lien, interrupteur), 44 px dessinés, appui `scale(.97)`, anneau de focus, segments 44 px. |
| Messagerie « Proposer une offre » comme Vinted | Feuille « Faire une offre » : l'article (photo, titre, prix), UN grand champ en €, « Proposer » qui **part aussitôt** (plus de « Proposer 42 € ? »). La garde du prix (plancher, chute, ×10) redemande le chiffre exact, comme avant ; vendue ailleurs, une réponse par offre, compte de l'onglet, plafonds : tenus par le fond (`offreAcheteurCarte`, inchangé). « Envoyer » d'un message partait déjà sans étape. |
| Paramètres sans texte inutile, formulaire seule méthode | Plus de bouton radio ni de choix : une ligne « Tout passe par la page de Vinted. », Description (Coller/Taper), un interrupteur « Garde l'ordinateur éveillé », le reste sous « Pourquoi ? ». La 2ᵉ ligne « Onglet de travail actif » (déjà en haut du panneau) n'est plus répétée. |
| Jamais de nom de concurrent visible | Retirés de tous les textes (5 langues de `vrm-ui.js`, « Quoi de neuf »). **`scripts/audit-sans-concurrents.cjs`** lit chaque TEXTE (chaînes, gabarits, JSX, HTML, manifeste) de `src/`, de l'extension et de `public/` — jamais un commentaire ni une clé technique — et refuse Bleam, Vintex, Vintalyze, Vinbot, Vintmate, Upvint, Dotb. Rouge sur la 5.475.0 (10 textes), vert après ; `--mutation` : 6/6. |
| Délai entre messages aux favoris : au hasard, jamais fixe | Cadence : « Pause entre deux messages : entre 20 s et 60 s, au hasard » — la fourchette RÉELLE de SON réglage (`cadenceCompte`, celle que l'envoi tire ; défaut 20–60 s depuis 5.419), jamais un nombre écrit dans le panneau (pas lue ⇒ « — »). Le « 40–90 » d'une première version venait d'une fixture de banc périmée ; `grand-panneau` pose 30 s et voit la phrase suivre (Paramètres et Automatisations) ; nombres écrits en dur ⇒ rouge (mutation) + deux curseurs « Au plus tôt / Au plus tard ». Offre après le message : « entre 11 s et 18 s, au hasard ». Aucune option d'intervalle fixe dans les favoris (le choix « Fixe / Aléatoire » de l'atelier Republier reste : §3, son choix). |
| Automatisations claires | Messages aux favoris : la ligne de titre dit ce que ça fait (« Une offre puis un message… », l’ordre réel depuis 5.476), UN interrupteur (`role="switch"`, allumer demande toujours « Oui, allumer »), « Réglages » : rythme « Entre X s et Y s, au hasard » (Normal / Prudent), au plus par heure, par jour, réduction, horaires ; les versions du message repliées ; « Pourquoi ? » pour le reste. |
| Onglet Notifications retiré, Favoris à sa place | Retiré par #1561 (5.473). Au téléphone, la barre du bas est **Accueil · Favoris · Commandes · Messagerie · Plus** (Articles passe dans « Plus ») ; à l'ordinateur, Favoris en tête de la plateforme (maquette A). `panneau-telephone` et `grand-panneau` jugent la nouvelle barre. |
| Plus de boîte « Arrêté… / à vérifier / OK » ; « Republications à finir » en une ligne | La fin d'un envoi aux favoris est UNE ligne (bilan, vraie cause, nombres, « Relancer » en lien, le détail et les messages à vérifier sous « Pourquoi ? »), sans « OK », qui **s'efface seule après 15 s** (60 s de plus si « Pourquoi ? » est ouvert). « 1 annonce hors ligne · 1 à finir · [Remettre en ligne] » (« annonce » : le mot vaut pour tous les vendeurs) : UN bouton reprend chacune par SA reprise, l'une après l'autre (la cachée d'abord) ; le détail se déplie. Aucun ambre. |
| Colis imprimés à jour, déposé ⇒ hors « à imprimer » | `carteListes` (fond) : pour une vente « à expédier », le n° de SON bordereau (e-mail, sinon SON étiquette `vrm_bord_transporteurs.pdf[tx].s`), sa prise en charge LUE (`depart_*.priseAt` du serveur, ou e-mail transporteur en route / disponible / livré sur CE n°), pas datée plus d'un jour avant la vente, n° porté par une seule vente ⇒ `depose`. Le panneau : plus « imprimable », « Déposé · Chronopost, 30/11 », la tuile « À expédier » ne la compte plus. Même règle que #1556 (`raisonDepartVente`). |
| Tous les comptes dans un sélecteur | La puce du compte (en-tête) ouvre la liste de TOUS ses comptes (Vinted, Vestiaire Collective, Leboncoin, eBay : nouveau message de lecture `comptesPanneau`, lectures projetées `vinted_accounts`, `lbc_accounts`, `vc_session`, `ebay_comptes`). Le compte de l'onglet : « Connecté ici · tu peux agir ». Un autre : « Lecture seule · ouvre ce compte pour agir » — la page n'a plus aucun bouton d'action (Vinted : ses annonces et ventes captées, `inert` ; les autres sites : « Voir dans VRM »). Le fond refuse toujours toute commande hors du compte de l'onglet. |
| Messages aux favoris écrits par l'IA (sa clé) | Paramètres → Messages aux favoris : « Messages écrits par l'IA · Ouvrir dans VRM › » (`https://vrm.center/?tab=settings&section=ia`, l'écran de la clé construit par l'autre agent). Aucune clé dans l'extension. |

## Preuves

- Audits verts : coherence, extension-zip, traduction, quoi-de-neuf, sans-concurrents (+ `--mutation`), sans-vintex,
  couleurs-app, couleur-panneau, comme-bleam, bleam-suite, favoris-vintex, favoris-requetes-vintex, confiance-publique
  (G5/G10 : la touche Entrée du champ d'offre appelle la fonction, jamais un `.click()` simulé), cadence, actions-app, lien-panneau.
- Bancs mis à jour (même règle, nouveau libellé) : `grand-panneau` (Paramètres, cadence « au hasard », Automatisations
  favoris), `offres-panneau` (« Proposer » part aussitôt, la garde reste), `republier-a-finir` (une ligne, un bouton).
  Sur l'extension 5.475.0 (`BANC_EXT=…`) les nouveaux contrôles de `grand-panneau` sont rouges (30), verts sur 5.478.0 ;
  les 2 rouges restants (« Choisir une action ▾ », liste des Automatisations) l'étaient déjà sur 5.475.0, à l'identique.
- Captures (390 tactile et 1512) regardées ; deux relectures `ui-review`, corrections faites (marges des replis, confirmation
  sur une ligne, Enregistrer à droite, chiffres d'Accueil en 28 px, « Prudent »).

## Geste de Julien
Installer l'extension **5.478.0** (remplacer le dossier, ⟳ dans chaque Chrome ; Orion : `VRM-Orion-dossier.zip`).
