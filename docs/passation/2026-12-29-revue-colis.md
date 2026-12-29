# 29 déc. 2026 — revue « colis » : 27 constats, 26 corrigés, 1 en patch

Branche `claude/v18-rv-colis-29dec` (base `claude/v18-suite-28dec`). Extension inchangée (5.818.0), aucun fichier de
`vinted-sync-extension/` touché.

## Corrigé (par thème, un commit chacun)

- **Widget et rappels relisent les lignes « en transit »** (`api/widget.js`, `api/ship-reminders.js`) : une ligne rangée
  « transit » que la relecture (`relireLigneSuivi`) rend « à retirer » était comptée « sortie » par le widget et n'avait aucun
  rappel du dernier jour. Contrôles ajoutés dans `audit-suivi-colis` (rouges sur l'ancien code, mutation faite).
- **« Retirée partout »** (`src/retrait/FeuilleRetrait.jsx`) : un seul bouton plein (la confirmation ouverte, le pied se tait) ;
  un envoi en échec redevient « à moi » et sa ligne s'ouvre (raison + pas à pas) ; la carte de Ma journée garde la clé de la
  ligne envoyée et dit « Pas confirmé · ouvrir » ; relectures de 5 s sautées onglet caché ; la grande coche ne bondit que si la
  vente devient finie feuille ouverte ; clé `rpg.raison.vintedCompte` ajoutée ; eBay : la confirmation dit « en pause, ou
  terminée si « en rupture » est coupé » et qu'une annonce eBay terminée se remet à la main.
- **Traduction** : « À retirer » (`src/CarteRelais.jsx`, plafond 74 → 44), le scanner, la ligne de suivi, « Voir l'e-mail »,
  « pourquoi pas lu » (« tes e-mails »), le délai de retrait, les erreurs de « Bordereaux auto » — dictionnaire
  `src/i18n/langues/*/colisRevue.js`. `retraitSuivi.js` et `delaiRetrait.js` passent par `trOu` (le français reste dit en Node).
- **Même nombre deux fois** : une section d'un seul point ne met plus de nombre à son titre ; une seule ville ⇒ pas de nombre.
- **Scanner** : le geste et « OK » en blanc plein sur le fond noir (l'encre #16181D ne se voyait pas) ; ZXing chargé avec son
  empreinte SRI (le fichier 0.20.0 du paquet npm ; le CDN n'était pas joignable d'ici pour comparer, les bancs servent ce fichier).
- **Ma journée** : la place de la rangée n'est réservée que pour une annonce prouvée en ligne sur un site MONTRÉ et pas déjà
  « C'est fait » (`src/retrait/placeReservee.js`, même test dans le squelette) ; la carte est toujours montée dans les alertes de
  tête (une liste arrivée en cours de visite passe par le pop-up). `audit-vendue-bandeau` V8 renforcé.
- **Suivi du colis** (`AchatsSuivi.jsx`) : la fonction de lecture en réf, plus de frise vidée à chaque rendu.
- **Notifications** : bilan « Retirée partout » et rappel groupé dans la langue du compte (sorte `retraitBilan`, `autres`).
- **Ligne de suivi** : ↗ et › larges de 44 px. **Arrivée de bordereau** : le lot noté « joué » au départ de la scène seulement.

## Pas fait

- **#16** (`src/etiquetage/etiquetteBordereau.js`, « annonce pas lue » au lieu de « n° pas trouvé ») : sa copie vit dans
  `background.js` (autre lot). Patch prêt hors dépôt (`patch-colis.patch`) : l'appliquer, puis `recopier-gardes-extension.cjs`
  et `zip-extension.cjs`.
- `texteSortie` (`src/retraitSuivi.js`) reste en français (ancre de mutation de `audit-retraits-suivi`).
- Aucun banc ni capture : la machine avait 1 Go de mémoire libre (autres sessions) ; à refaire : `retrait-guide`,
  `colis-retirer-propre`, `scanner-colis-achats`, `suivi-commandes`.

## Geste de Julien

Aucun.
