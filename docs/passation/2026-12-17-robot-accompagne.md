# 17 déc. 2026 — Le robot accompagne (extension 5.680.0)

Branche `claude/robot-accompagne-17dec`. Demande de Julien : « Je veux que le robot parle plus, qu'il
donne un peu plus d'infos, que tout soit beaucoup plus accompagné pour l'utilisateur », puis « de beaux
interrupteurs… pas trop de texte, pouvoir tout contrôler soi-même ». Des mots et de l'interface
seulement : **aucune requête Vinted nouvelle, aucun garde-fou touché** (plafonds, pauses, compte de
l'onglet, une requête à la fois).

## Inventaire : ce que le robot disait, et où il se taisait

| moment | avant (5.676) | maintenant (5.680) |
|---|---|---|
| premier jour | rien dans l'extension (le guide vivait dans l'app) | Accueil : « Premiers pas », 4 étapes **LUES** (relié, site ouvert, une écriture acceptée ; la 4ᵉ = lien vers VRM), « × » pour de bon |
| pas relié | « Pas relié à VRM : touche… » (une phrase longue) | « Pas relié à VRM » · Ensuite « Touche l’icône VRM, puis « Se connecter » » |
| pause 429/403 | phrase de 11 mots, fait + geste mêlés | « En pause jusqu’à 14:05 · trop de requêtes » · Ensuite « Rien à faire : ça reprend seul » |
| pause dans l'Accueil | **« tout va bien »** pendant une pause (la pause n'était lue que pour l'onglet vinted) | la pause est lue aussi pour l'Accueil (`site === ''`) |
| captcha / vérification | dit | + Ensuite « Fais-la dans l’onglet vinted.fr, puis reviens » |
| limite de l'heure / du jour | dit | + Ensuite « ça reprend seul » / « je reprends demain » |
| favori en file | « Prochaine action : Message à un favori à 07:26 » (9 mots) | « Prochaine : Message à un favori à 07:26 » · Ensuite « Laisse le navigateur ouvert, je m’en occupe » |
| tout arrêté | « Tout est arrêté : touche Reprendre » | « Tout est arrêté (ton choix) » · Ensuite « Touche « Reprendre » dans le panneau VRM » |
| abonnement fini | **jamais dit** dans « Maintenant » | « Abonnement VRM fini : je n’agis plus » · Ensuite « Reprends-le : VRM → Paramètres → Abonnement » (lu dans la DERNIÈRE réponse de la base pour CE compte VRM, < 1 h ; sinon rien n'est dit) |
| nouvelle version | bulle + bouton | + « Nouvelle version de l’extension prête » · Ensuite « Installe-la : VRM → Extension » |
| pas su | « Ce que je fais : pas su » | + Ensuite « Ouvre l’onglet du site pour que je vérifie » ; Accueil sans réponse du fond ⇒ « pas su » + « Rouvre cette fenêtre dans un instant » (jamais « tout va bien ») |
| tout va bien | « Rien en cours » | + Ensuite « Rien à faire : je veille sur tes onglets » |
| déjà couvert, inchangé | onglet absent (« Pas ouvert » + Ouvrir), Leboncoin/Vestiaire pas lus (« Reste à capter »), limite du jour | — |

## La règle

- `src/robotJournal.js` : `rjGeste(m)` — chaque clé `m_*` de « Maintenant » a sa suite `g_*` (une table
  `RJ_GESTES`) ; une clé inconnue ⇒ `null` (rien d'inventé). Recopiée dans `background.js`
  (`GARDES_APP`, `node scripts/recopier-gardes-extension.cjs`), la même dans l'app.
- Phrase ET suite ≤ 8 mots, variables remplies avec la sorte la plus longue, aucun mot vague
  (bientôt, quelques, peut-être…), 5 langues (`src/i18n/langues/*/robotJournal.js`).
- Où on la voit : la fiche du robot des pages (« Ensuite »), sa salutation, après un arrêt dit ;
  l'Accueil (fenêtre et panneau) commence par le robot ; l'app (Mes comptes, `RobotMaintenant`) :
  sous-titre « compte · suite ».

## Les interrupteurs (Paramètres → Affichage → « Le robot parle »)

Le choix Tout / Ventes, achats, messages / Seulement les ventes / Non reste ; dessous, deux
interrupteurs iOS (`sw7`, le composant partagé du panneau) :
- **Me dire quoi faire ensuite** (allumé par défaut, `vrmRobotSuite`) : après une pause, un arrêt, une limite.
- **Me dire chaque action** (éteint par défaut, `vrmRobotActions`) : « Refusé : Republier · N° B7 »… —
  le fond donne `aDireActions`, la page ne les dit que si l'interrupteur est allumé.
La page **Affichage** du panneau est refaite en liste groupée, sur la grille de l'Accueil : sections à 28 px, titre
gris 13 décalé de 4, groupe arrondi 22, rangées de 56 avec un filet décalé. Chaque oui/non est un interrupteur
(« Logo réduit », « Dire ce que VRM capte »), chaque geste une rangée (« Remettre le logo en place »), et « Pourquoi ? »
va sous le groupe. « Le robot parle » est un segment sur une ligne : Tout · Essentiel · Ventes · Non, la case choisie à
l'encre. En tête de chaque page de Paramètres, il y a UN retour (rond, chevron) et le titre de la page ; le premier titre
de la page n'est plus redit. Défaut trouvé au passage : la règle `.corps6 .vu-btn` de vrm-ui.js (spécificité 0,7,0,
!important) effaçait la case choisie de TOUS les segments sous `.corps6`. Corrigé pour tous dans vrm-ui.js
(`.corps6 :is(.seg6, .vu-seg) > button.vu-btn[aria-pressed|aria-selected=true]` ⇒ fond `--n-plein`, texte
`--n-sur-plein`) ; le banc (partie `segments`) parcourt les onglets et pages du panneau et exige que chaque segment
visible montre sa case choisie.
L'interrupteur `sw7` est dessiné comme le `n-switch` de l'app (#2150) : jetons `--n-sw-piste` (#CDCDD0 / nuit #404044),
`--n-sw-piste-on` (#16181D / #F5F5F7), `--n-sw-pouce`, `--n-sw-pouce-on` (blanc / nuit #F5F5F7 et #0B0B0D) ajoutés à
APP_CLAIR / APP_SOMBRE, ressort `cubic-bezier(.34,1.32,.52,1)` 320 ms, pouce étiré à l'appui.
Au téléphone (≤ 760 px), « Mis à jour » est une ligne grise DANS l'en-tête (44 px, sans fond) : il ne déborde plus sur
la page qui défile (banc : en-tête opaque, « Mis à jour » dedans, rien dessous au défilement).

## Preuves

- `node scripts/audit-robot-journal.cjs` : 31 contrôles (J8 suites et longueur, J9 abonnement,
  J10 Accueil, J11 premiers pas lus, J12 interrupteurs) ; `--prouve` : 10 mutations rouges ;
  rouge sur origin/main (J2, J7, `rjGeste` absent).
- Banc `scripts/bancs/robot-accompagne.cjs` (fenêtre 390, panneau 1512, robot des pages, réglages ;
  sombre et clair ; `BANC_PARTIES`, `BANC_THEMES` pour le couper en morceaux) ; `robot-journal.cjs`
  (R10 : la suite) ; `robot-maintenant-app.cjs` (A8 : sous-titre « compte · suite »).

## Ce qui manque encore (dit honnêtement)

- Bancs rouges qui ne viennent pas de cette branche : `extension-accueil` A5 et `popup` (6), qui attendent l'ancienne
  phrase de connexion (« Envoie tes ventes… ») alors que main dit « Connecte l’extension à ton compte VRM. » ;
  `audit-coherence` (« versions publiées illisibles » : le clone de la session est superficiel).

- La progression d'une lecture (« encore N à lire ») : le fond ne la connaît pas, rien n'est inventé.
- Les sous-étapes d'une republication dans le robot (elles restent dans la file d'actions).
- Un « mauvais compte » explicite dans « Maintenant » : il reste dit par les refus
  (« autre compte dans l’onglet », « aucun onglet du compte ») et « Deux comptes ouverts ».
- Le lien « Ajoute tes autres sites » pointe sur `https://vrm.center/?tab=premierspas` (`LIEN_MES_SITES`,
  `vrm-accueil.js`) en attendant « Mes sites » (branche `claude/brancher-sites-17dec`) : à changer
  quand elle arrive.

## Geste de Julien

Installer l’extension **5.680.0** (remplacer le dossier, ⟳ dans chaque Chrome).
