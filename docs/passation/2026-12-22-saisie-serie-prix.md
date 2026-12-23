# 22 déc. 2026 — La saisie en série des prix d'achat redevient joignable (régression de main)

## Ce qui était cassé
CLAUDE.md §5 « Les chiffres » : « le chiffre faux est la porte pour le corriger » (« Coût d'achat · 1/184 renseigné » ouvre la
saisie en série). Mesuré le 22 déc. (banc du ticket, branche `claude/ticket-achat-22dec`) : **aucun écran natif ne l'ouvrait plus**.
- La feuille (`fillBuyOpen`, `src/ecrans/Comptabilite.jsx`) naît dans l'écran Annonces d'hier, que la coque monte **caché**
  derrière l'écran natif (`CacheSiV2`, display:none, `src/App.jsx`). Argent et Paramètres → Prix d'achat posaient bien
  `DEMANDE_SAISIE_PRIX` et allaient sur Annonces : la feuille s'ouvrait… invisible.
- Ventes natif (`src/natif/ecrans/Ventes.jsx`) n'avait plus ni « Coût d'achat · N/M » ni porte dans la fiche d'une vente.
- Sur la fiche d'une vente (page poussée, z 18000), la feuille (z 1000) se serait ouverte dessous.

## Ce qui est fait (aucun second registre : la demande existante `DEMANDE_SAISIE_PRIX`)
- La feuille est **portée vers `document.body`** (`createPortal`) et passe au-dessus d'une page poussée, sous les confirmations
  (`Z_SAISIE_SERIE` = 18500 ; « Coller un tableau » au-dessus d'elle, `SheetShellSurSaisie`).
- Ventes natif : « **Coût d'achat · N/M renseignés** » (règle `bandeauPrixAchat`, sur toutes les ventes lues ; tout connu ou pas
  su ⇒ pas de ligne), téléphone (deux mises en page) et ordinateur ; son toucher ouvre la feuille (`g.saisieSerie`).
- La fiche d'une vente sans prix (téléphone v4, sa feuille « plus », l'ancienne, ordinateur) : « **Tous les prix d'achat à
  compléter** ».
- Rien n'est deviné : la feuille ne pose aucun prix seule (un champ par ligne, SA saisie) ; le banc vérifie que l'ouverture
  n'écrit aucun prix.
- Quoi de neuf : `saisie-serie-prix-ventes`.

## Preuves
- `scripts/audit-saisie-serie-prix.cjs` : vert ; **rouge sur origin/main** (9 rouges) ; `--mutations` 7/7 tuées.
- `scripts/bancs/saisie-serie-prix.cjs` (390 et 1512, clair et sombre) : Paramètres → Argent et compta → Prix d'achat, Ventes →
  « Coût d'achat · N/M », la fiche d'une vente → la feuille VUE (rien posé dessus, `elementFromPoint`) ; Argent (bénéfice →
  « prix à saisir ») selon que la base du banc publie le bénéfice.

## Suite du 23 déc. : la feuille montée dans la COQUE (vendeur eBay seul, Leboncoin seul — §2.11)
- Un vendeur sans compte Vinted ne montait jamais l'écran Annonces de Vinted : la demande d'Argent, de Paramètres, du Stock
  n'était consommée par personne. La MÊME demande (`DEMANDE_SAISIE_PRIX`, `src/App.jsx`) émet maintenant `EVT_SAISIE_PRIX`
  (`ouvrir()`, et `on = true` pour les appelants anciens) ; la coque (`AppCoeur`) monte `<Comptabilite only="saisieserie">` dans
  un hôte caché (`data-saisie-serie-hote`, comme « Compléter »), qui ouvre la feuille (portée vers body) à son montage et se
  démonte quand on la ferme. Plus aucun appelant ne va sur `vinted_annonces` pour cela ; l'écran Annonces ne l'attend plus.
- Ventes et la fiche d'une vente gardent leur ouverture sur place (`g.saisieSerie`).
- Audit : 20 verts, 9/9 mutations (dont « hôte réservé aux comptes Vinted » et « la demande attend de nouveau Annonces ») ;
  `audit-cout-vente` et `audit-sante-donnees` acceptent `ouvrir()`. Banc : scénario E « vendeur eBay seul » (aucun compte
  Vinted, aucune ligne Vinted) : Paramètres → Prix d'achat ⇒ la feuille VUE et ses articles listés.
