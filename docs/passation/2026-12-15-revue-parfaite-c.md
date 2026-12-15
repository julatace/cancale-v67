# 15 déc. 2026 — Revue parfaite C (revue-parfaite-c)

Demande de Julien (15 déc.) : « que tout soit absolument parfait et irréprochable. Il ne peut pas y
avoir le moindre bug dans l'application. Chaque onglet doit être revu, chaque bouton doit être revu »,
« Tout doit respecter le design sobre et minimaliste du site. »

Périmètre C : Messages / Favoris / offres, E-mails, Argent (Mois, Factures, URSSAF), Paramètres
(comptes, connexions, automatismes, extension, à distance, serveur, apparence, langue, sécurité des
données), Communauté / Parrainage / Organisation, menu du compte, connexion et abonnement.

Méthode : base INVENTÉE (`_bt-commun.cjs`), chaque écran à 390 tactile et 1512, clair et sombre,
plein / vide / chargement / pas su / panne, en français et en anglais ; captures regardées.
Aucune donnée réelle, rien écrit en base.

## Défauts corrigés

| # | écran | défaut | correction |
|---|---|---|---|
| 1 | Argent → Factures | 4 boutons « × » avec DEUX `aria-label` (vite : « Duplicate attribute ») | un seul ; `scripts/audit-attributs-jsx-doubles.cjs` (esbuild sur tout `src/`, rouge sur l'ancien : 4 doublons, `--mutation`) |
| 2 | E-mails (panne) | « Ta boîte VRM : pas encore chargé » (accord faux, phrase recomposée) | une clé par phrase (`mail.passu.*`, 5 langues) |
| 3 | E-mails (1512) | la boîte décalée de 24 px par rapport au titre | `.n-mail` sans marge latérale à l'ordinateur |
| 4 | Communauté, toute panne `EtatPanne` | phrase, raison et « Réessayer » en français dans toutes les langues | `tr('panne.*')` |
| 5 | Menu du compte | « Mon compte » en dur (anglais : « Mon compte ») | `tr('menu.compte')` |
| 6 | Paramètres → À distance | « Revoir l'accueil des comptes reliés » en dur (×2) | `tr('cnx.revoirAccueil')` |
| 7 | Paramètres → Extension | « 0 automatisme actif » alors que l'écran Automatismes ne sait pas (pas su ≠ 0) | une seule règle `automatismesAllumes` (src/automatisationsEtat.js), partagée par les deux écrans ; pas su ⇒ rien |
| 8 | Favoris, feuille « ⋯ » | « 0 à contacter » sur des favoris pas encore lus ; contenu collé au bord de la feuille | compteur seulement si lu ; gouttière 16 px |
| 9 | Messages, feuille « ⋯ » | ligne d'état de l'extension collée au bord | gouttière 16 px |
| 10 | Argent | le titre « Argent » saute de 6 px entre Mois et Factures (ordinateur) | même marge haute |
| 11 | Organisation (390) | phrase d'accroche décalée par rapport au titre (styles-iphone.css gagnait) ; couleurs interdites #2E3339/#383E45 en sombre | gouttière 22 px ; jetons `--n-carte`, `--n-carte-2`, `--n-bord` |

Banc : `scripts/bancs/revue-parfaite-c.cjs` (C1–C10, 4 vues) — 14 rouges sur origin/main
(+ C10 rouge sur l'ancien), 32 verts / 0 rouge après.

## Suite, à la demande du coordinateur (même jour)

| # | écran | défaut | correction |
|---|---|---|---|
| 12 | **Paramètres → Abonnement (production)** | plantage « Cannot read properties of undefined (reading 'length') » : `PartageAidant` lisait `E.liens.length` quand la route répond `{ok:true}` sans `liens` | `lectureAidant` (src/PartageAidant.jsx) : sans liste ⇒ « pas su » affiché, jamais un plantage ; banc C11 (rouge sur l'ancien : l'écran tombe) |
| 13 | Argent (390) | ~58 px vides sous « — 42 prix manquants » (la ligne du dessous, vide, gardée) | bénéfice pas su : la ligne vide est retirée (`v4-argent.css`) ; C12 |
| 14 | Paramètres (1512) | l'adresse du compte deux fois (carte à gauche + carte « Photo et prénom » à droite) ; « Sur cet appareil seulement » en exposant au bout du titre | à droite, la rangée dit seulement « Photo et prénom » ; l'état passe sous le titre, sur sa ligne, et ses 5 textes sont traduits (c'est l'état de la synchronisation des réglages : affiché quand la base ne sait pas séparer les vendeurs) ; C13 |
| 15 | E-mails | « Tous » au téléphone, « Tout » à l'ordinateur ; deux cartes « Réessayer » en panne | « Tout » partout ; boîte en panne ⇒ UNE carte, son « Réessayer » relit aussi les e-mails à rattacher ; C14 |
| 16 | Notifications | glyphe « ▾ » ; phrase de 11 mots en tête | le chevron du jeu d'icônes (`chevronBas`) ; « Ventes, bordereaux, argent reçu : en direct. », « Sur l'adresse de ton compte, 3 par heure. » ; C15 |
| 17 | Parrainage | deux gestes « copier » (le lien-bouton et la tuile) | le lien est LU (texte sélectionnable), la tuile « Copier » copie ; C16 |
| 18 | Aujourd'hui (ligne d'alertes) | « Tout va bien » alors que « Tout va bien ? » n'a jamais vérifié (l'extension peut n'avoir jamais été vue) | pas de nombre publié ⇒ « À vérifier », qui ouvre « Tout va bien ? » ; C17 |
| 19 | Menu (390) | « Une question ? » sur deux lignes dans la tuile | « Questions » (5 langues) ; C18 |
| 20 | Fraîcheur (coque, « Tout va bien ? ») | toutes les phrases en français dans toutes les langues ; « masqué » reconnu en lisant le TEXTE | `src/fraicheurTextes.js` (`tf`, `ageTraduit`) : clés `fraiche.*`, `tvb.l.*` ; hors de l'app (audits Node), le français tel quel ; `ligneFraicheur` rend le drapeau `masque`, lu par fraicheur.js, ToutVaBien, fiabilite/regles.js, toutVaBienSondes.js. `src/comptesLies.js` (`ageLecture`) est partagé avec api/ : pas touché. |
| 21 | E-mails (390, panne) | la rangée « Ma boîte e-mail » collée à la carte d'au-dessus (0 px) | `src/boite-emails.css` : 12 px d'air au-dessus ; banc C19. |
| 22 | Audits | `audit-une-question` lisait l'ancien libellé de la tuile, et sa mutation « entrée retirée du Menu » ne trouvait plus son motif (déjà cassée sur main) ; `audit-francais-differe` : +1 Ko au démarrage (la fraîcheur traduite, texte déplacé) | motif `question.(titre\|tuile)`, mutation réparée (7/7 rougissent) ; budget 86 → 87 Ko, raison écrite. |

Banc `revue-parfaite-c` : C1–C19, 4 vues — sur origin/main 2 verts / 29 rouges (tel+ordi), après 0 rouge.

## Laissés, avec la raison

- **Organisation** (`src/operations/Operations.jsx`) : le module entier est écrit en français, sans
  `tr()` ; retiré du menu (29 oct.), joignable par Réglages → Stock et rangement — laissé sur décision du
  coordinateur, demande un lot dédié.
- Notifications : les descriptions de chaque type (dans « Ce que tu reçois », une fois déplié) restent longues
  (jusqu'à 40 mots, « rappels ») : ce sont les explications qu'il ouvre ; les raccourcir est un lot de texte
  (15 types × 5 langues).
- « Supprimer mon compte » (Paramètres → Mon compte) : son titre et sa phrase sont en dur en français.
- `abonnement-propre` : 15 rouges restants, les mêmes que sur main (18 sur main, dont le plantage) : lecture du
  texte de la page vide alors que la capture la montre pleine, « Gérer » qui lit la page encore « chargement »,
  « compte neuf » et « Page crashed » sur une machine chargée — attentes du banc, pas l'app ; le plantage
  `PartageAidant` n'y est plus (C11).
- `tout-va-bien` : 8 rouges, les MÊMES sur main et ici (scénarios « panne »/« forme » qui ne trouvent plus leur
  bouton, « ok » qui attend « Tout va bien » d'un état pas vérifié).
- Bancs périmés observés sur origin/main (attentes d'avant le v4, pas des défauts) : `messages-parfaits`
  (filtres rangés dans « ⋯ », initiales à deux lettres), `emails-propre` (badges M5, « ? » M4),
  `reglages-13dec` (titre « Classement »), `communaute` (l'email et le login du vendeur CONNECTÉ dans la
  carte du compte — ses propres données, pas une fuite).

Captures : avant / après dans le dossier de travail de la session (non versionnées).
