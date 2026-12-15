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

## Laissés, avec la raison

- **Paramètres → Abonnement plante** (« Cannot read properties of undefined (reading 'length') »
  dans `PartageAidant` quand `/api` aidant répond `{ok:true}` sans `liens`) : c'est la cause des
  18 rouges d'`abonnement-propre` ; corrigé par la PR ouverte #2056, pas refait ici.
- **Organisation** (`src/operations/Operations.jsx`) : le module entier est écrit en français, sans
  `tr()` ; retiré du menu (29 oct.) — demande un lot dédié.
- **Phrases de fraîcheur de la coque** (`src/fraicheur.js`, ex. « Extension jamais vue sur tes
  comptes ») : français seulement, partagées avec `api/` — lot de la coque ; idem « Tout va bien »
  quand l'extension n'a jamais été vue.
- E-mails : puces « Tous » (téléphone) / « Tout » (ordinateur) ; deux cartes « Réessayer » en panne.
- Notifications : glyphe ▾ d'ancien style et phrase longue.
- Parrainage : le lien présent deux fois (rangée + tuile) — choix de maquette.
- Argent : espace sous « — 42 prix manquants » ; menu : « Une question ? » passe à la ligne à 390.
- Bancs périmés observés sur origin/main (attentes d'avant le v4, pas des défauts) : `messages-parfaits`
  (filtres rangés dans « ⋯ », initiales à deux lettres), `emails-propre` (badges M5, « ? » M4),
  `reglages-13dec` (titre « Classement »), `communaute` (l'email et le login du vendeur CONNECTÉ dans la
  carte du compte — ses propres données, pas une fuite).

Captures : avant / après dans le dossier de travail de la session (non versionnées).
