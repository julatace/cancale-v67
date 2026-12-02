# 1er déc. 2026 — Coque : la marque, le nom, les notifications, les e-mails (`claude/coque-logo-nom`)

Julien :
- « En haut à gauche, le logo VRM est en carré, j'aime pas du tout. »
- « Il y a mon nom, prénom, numéro d'entreprise en haut, mais c'est aussi en bas. »
- « Les notifications, l'onglet à gauche, doit être beaucoup mieux, là ça fait un pop-up qui apparaît comme ça. »
- « Les emails peuvent encore être améliorés, c'est déjà mieux, mais tu peux faire 10 fois mieux. »

## 1. La marque (barre latérale de l'ordinateur)

Avant : l'image carrée de l'icône d'application (`/vrm-logo-v5-*.png`, coins arrondis, ombre) en tête de la colonne.
Après : le symbole de `public/vrm-marque.svg` — « VRM » TRACÉ (aucune police) et une petite PERLE, en `currentColor` (l'encre
du thème), posé par `<svg><use href>` de 61 × 24 : ni JS de dessin (démarrage au plafond, budget-vitesse), ni `<img>`
(audit-photos-vinted, liste fermée). Aucune tuile, aucun fond, aucun bord. L'icône carrée reste l'icône
d'application (écran d'accueil, onglet du navigateur) : rien n'a changé là.

Trois dessins ont été montrés avant le choix (captures dans le rapport de la session, non versionnées) :
- **A « trait »** : monoligne fine. Propre mais pâle et banal à 17 px.
- **B « gras »** (RETENU) : traits épais, angles vifs, la perle. Se lit comme une marque, tient à petite taille.
- **C « diode »** : monoligne + le trait d'accent de l'entrée active sous le V. Se confond avec un état « actif ».

## 2. Le nom une seule fois

Déjà vrai sur `main` depuis le 30 nov. (`2026-11-30-coque-ordi-boutons.md`) : la tête porte la marque seule, le nom est dans la
carte du compte en pied (« 2 comptes Vinted · Pro »). Le SIRET n'est NULLE PART dans la barre (il vit dans Paramètres → Ma
facture). Le banc le garde (L2 : nom une fois, en pied ; SIRET absent ; la tête ne porte que la marque).

## 3. Le centre de notifications

Avant, à l'ordinateur : une fenêtre de 1 080 px posée au milieu (`NotificationsTableau`, cases à cocher, colonnes, filtres
« Statut / Période / Colonnes ») — le « pop-up ». Après : LA feuille unique (`SheetShell`) en PANNEAU ancré au bord droit,
classe `vrm-fs-droite` (`src/centre-notifs-panneau.css` : SheetShell inchangé, la glissade verticale neutralisée, l'entrée par la droite en CSS) : 400 px, pleine hauteur, entre par la droite (260 ms, courbe des
tiroirs d'iOS), se ferme à la croix ou au voile (sans animation de sortie : budget du JS de démarrage au plafond) ; voile léger sans flou ; focus gardé, Échap et
le retour du navigateur ferment (comme toute feuille) ; mouvement réduit ⇒ rien ne glisse. Pas de poignée (on ne tire pas un
panneau à la souris).
Contenu, le même au téléphone (feuille du bas) et à l'ordinateur : une barre d'outils (« 3 non lues ici » + « Tout marquer
lu »), les filtres par type (dessinés à 32 dans une cible de 44), rangé par jour, une icône par famille, le point des non-lues,
le chevron ; la ligne « Voir la vente » sous chaque entrée est retirée (le chevron le dit — moins de texte). Toucher ⇒ lue +
l'objet s'ouvre (inchangé). `NotificationsTableau.jsx` n'est plus monté par le centre (le banc `app-tableaux` l'exerce encore).
L'entrée « Notifications » du menu est remplacée par « Favoris » (branche `claude/nav-favoris`, fusionnée ici) : le centre
s'ouvre par la cloche et `vrm:centre-notifs`.

## 4. Les e-mails

- À l'ordinateur : la liste prend toute la largeur tant que rien n'est ouvert, la lecture s'ouvre dans un volet À CÔTÉ
  (liste 340–400 px | lecture) — sa décision du 19 nov. (« quand je ne clique sur rien tout est regroupé à gauche,
  condensé »). « Deux volets en permanence » a été essayé ici puis RETIRÉ pour cette raison (les bancs `boite-emails`,
  `emails-mail`, `emails-densite` la gardent) : ne pas le remettre sans lui.
- Les NATURES en pastilles qui défilent : Tout · À traiter · Non lus · Ventes · Colis · Retraits · Offres · Achats (mêmes
  requêtes qu'avant : `boite`, `etat`, `nonlus`) ; nombres lus de la route seulement. La feuille « ⋯ » ne les répète plus.
- Le COMPTE : menu dans la barre (ordinateur) ; au téléphone, première pastille (« Tous les comptes ▾ »).
- Chaque rangée : logo du site / du transporteur, titre (l'article lu, sinon le sujet), heure, la nature en étiquette, et un
  APERÇU d'une ligne (ce que VRM a lu ; sinon le sujet ; sinon l'expéditeur) — jamais une rangée sans aperçu.
- Au téléphone, la lecture pousse un écran plein (inchangé) ; retour ⇒ la liste.
- Le lien vers la vente / le colis / l'achat reste PAR IDENTITÉ (`gestesEmail`, n° de transaction, suivi, code) — rien de
  rapproché par titre. Toutes les règles de CLAUDE.md « Les emails » sont intactes (rien côté serveur n'a bougé).

## Preuves

- Banc `scripts/bancs/coque-logo-nom.cjs` (L1–L2, N1–N3, E1–E4, X ; 390 tactile et 1512, clair et sombre) : **20 rouges sur
  le build d'avant**, vert après (54 contrôles). Mutations : `MUTATION=carre` (tuile sous la marque) ⇒ L1 rouge,
  `MUTATION=nom` ⇒ L2, `MUTATION=popup` ⇒ N1, `MUTATION=volet` (volet de lecture caché) ⇒ E1.
- `audit-coque-parametres` mis à jour : la cloche passe par `SheetShell` (titre par `tr()`, classe `vrm-fs-droite` à l'ordinateur),
  jamais un calque fait main.
- Textes : clés existantes (`tete.notifs`, `journee.toutes`, `emails.toutMarquerLu`), aucune nouvelle (budget de démarrage) ; Quoi de neuf : `coque-logo-nom`.
- 2 déc. (retour du train) : natures en boutons à bascule (`aria-pressed`, `role=group`) — axe refusait `aria-pressed` sur un `role=tab` ; la marque dans une boîte de 24 px ; tout le CSS de la feuille chargé avec le centre (`src/centre-notifs-panneau.css`) ; SheetShell rendu tel quel (aucun JS de démarrage en plus).
- Options de la marque montrées (A trait · B gras, retenue · C diode ; rangée du haut nuit, du bas jour) : `docs/design/avant-apres/coque-marque-options.png` ; avant/après : `coque-marque-*`, `coque-notifications-ordinateur-*`, `coque-emails-telephone-*`.
