# 23 déc. 2026 — eBay : l'IA remplit l'annonce (lot `ebay-publier-ia`)

Décision de Julien (23 déc., 22 h 40) : tout ce qui aide à publier sur eBay est fait PAR L'IA et réservé à
Tout VRM 19,99 ; à 9,99 les **10 annonces IA offertes** du mois l'ouvrent (avant-goût, compteur serveur, pas pendant
l'essai) ; au-delà, et au Gratuit, les aides restent **visibles et éteintes** avec la carte Tout VRM. Aucune version
« règles ».

## Où
- `src/ebay/publierIa/` : règles pures (`porte.js`, `passe.js`, `moteur.js`, `etatsEbay.js`, `description.js`,
  `mesures.js`, `photos.js`, `recevras.js`, `prix.js`, `semblable.js`, `groupe.js`, `vocal.js`), le bloc
  `AidesIaEbay.jsx` (+ `publier-ia.css`) et le crochet `useAidesIaEbay.jsx` qui le branche dans `EbayPublier`
  (`src/ecrans/Ebay.jsx`, avant « 2 — Titre & catégorie »).
- Textes : `src/i18n/langues/{fr,en,es,it,de}/ebayPublierIa.js` (`epia.*`). Quoi de neuf : `ebay-publier-ia`.
- Clé synchronisée : `vrm_ebay_modeles_desc` (SES modèles de description, général et par catégorie).

## Les règles
- **Porte** : `porteAidesEbay` — `iaOuverte()` (plan lu chez le serveur) ⇒ ouverte ; sinon compteur `etatEnLigne`
  avec `offertes:true` et crédit ⇒ offertes ; plan ou compteur pas lus ⇒ rien d'affiché ; sinon hors offre (éteint +
  `BoutonIaHorsOffre`). Le serveur reste juge de chaque génération (`/api/ai?mode=en-ligne`).
- **Une génération par annonce** (≤ 3 demandes : texte, catégorie parmi les suggestions d'eBay, détails), sorte
  serveur `annonce` existante (aucune consigne serveur changée : l'empreinte du banc IA reste valable). L'IA de
  Chrome reçoit `CONSIGNE_EBAY` locale. Échec ⇒ dit, « rien n'a été compté », aucun champ changé.
- **Jamais inventé** : catégorie/état/valeurs de liste seulement parmi ce qu'eBay propose, sinon vide + « À vérifier » ;
  titre ≤ 80 ; aucun prix demandé à l'IA. **Un champ qu'il a touché n'est jamais réécrit** (`fusionnerIa`, touches
  marquées dans chaque `onChange` du formulaire, gardées dans le brouillon `ia.touches`).
- État : définition officielle eBay.fr (page « États des objets par catégorie », lue le 23 déc.) par famille.
- Description : texte nettoyé (ni lien, ni e-mail, ni téléphone, ni code), SON modèle par catégorie ({description},
  {mesures}, {etat}, {titre}), HTML simple lisible au téléphone posé à l'envoi (`itemDeBrouillon`, seulement si
  `d.ia.mobile` et rien d'autre n'a composé la description ; `codeRefuse` vide).
- Mesures (vêtements) : champs dédiés + petit schéma ; remplies seulement si lisibles, sinon « À vérifier ».
- Photos vérifiées sur l'appareil (≥ 500 px eBay, carré, netteté, fond) — rien n'est envoyé.
- « Ce que tu recevras » : `modeleFraisEbay` (lu sur SES ventes ou grille officielle) ; pas sûr ⇒ dit, jamais 0.
- Prix : « Tu es d'accord avec ce prix ? » sur SON prix ; jamais de oui sous SON prix minimum ; le oui vaut pour CE
  prix (`ouiVautPour`, même règle que Nouvel article).
- Semblable : copie les champs, ni photos ni N° ni identifiants ; prix et caractéristiques qui changent « À vérifier ».
- Plusieurs d'un coup : un brouillon par article coché (brouillons partagés téléphone/ordinateur), arrêt au crédit
  épuisé (le reste « pas fait ») ; Lot : articles choisis PAR LUI (2 à 20).
- Voix : « publie l'article 12 sur eBay à 39 € » (reconnaissance du navigateur) ⇒ choisit l'article par N° et pose le
  prix ; **ne publie jamais** seul.

## Preuves
- `node scripts/audit-ebay-publier-ia.cjs` (IA simulée par réponse fixe, P1–P14) ; `--prouve` : 21 mutations, chacune
  rouge ; arbre d'avant (`origin/claude/article-pilote-23dec`) : rouge (P0).
- audit-traduction, audit-ia-invisible, audit-article-pas-paire, audit-icones, audit-quoi-de-neuf, audit-ia-sans-cle : verts.
- ⚠️ Build vite et banc de rendu **pas encore faits** (machine saturée, attente du feu vert de l'intendant) :
  banc à écrire `scripts/bancs/ebay-publier-ia.cjs` (390, 360×780, 1512 ; hors offre, offertes, active, échec).
