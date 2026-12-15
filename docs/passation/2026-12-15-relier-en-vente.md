# 15 déc. 2026 — Relier : d'abord les articles en vente (relier-en-vente)

## La demande (Julien, mot pour mot)

> « Quand je relie un article, une annonce en ligne à une autre annonce, en règle générale, elle n'est pas vendue.
> Donc, essaye de me proposer que des articles qui sont en vente. Ou alors, tu me fais un vendu et en vente. Et si
> c'est vendu, ça te dit qu'il faudrait le supprimer. »
> « Ce genre de choses ne doit pas être prise à la légère… fonctionnalité qui ne doit pas gêner l'utilisateur… absolument parfait. »

## Ce qui a été mesuré avant de coder

- **Toutes les entrées passent par UN cœur** : le parcours « Relier mes annonces » (`src/LiaisonSites.jsx`, règles
  `src/liaisonSites.js`, gestes `src/liaisonActions.js`, lectures `src/liaisonDonnees.js`). Y entrent : Leboncoin
  « Relier à Vinted » (`ouvrirLiaison`), eBay / Vestiaire « à relier », la fiche d'un article (« Relier à Leboncoin /
  Vestiaire »), l'aperçu avant impression, les propositions sous une annonce (`propositionsDe` / `relierDepuisListe`,
  Annonces à égalité) et le lot « Relier les N sûres » (`sursDuLot`). L'ancienne feuille `FeuilleLienVc` est morte
  (`HoteLienVc` redirige vers le parcours).
- **Hors du sujet, laissés tels quels** : le panneau « N° tapé » de l'écran eBay (aucune proposition, il tape le N°) ;
  « N°X republiée ? » (`src/republieTelephone.js`), qui écarte déjà les vendus ; l'extension ne propose aucun lien
  entre annonces (vérifié : aucune liste de candidates dans `vinted-sync-extension/`), donc aucun changement d'extension.
- **Avant** : les candidates Vinted étaient les articles EN LIGNE + « toujours chez moi » ; un article vendu n'y était
  jamais, et un compte lu il y a plus de 24 h faisait disparaître ses annonces sans le dire. Il ne pouvait donc ni
  voir qu'un modèle était vendu, ni apprendre que l'annonce Leboncoin était à supprimer.

## La règle (une seule, `src/relierEnVente.js`, partagée)

Chaque candidate porte un STATUT, par identité (jamais par titre) :

| statut | d'où | où il apparaît |
|---|---|---|
| `enVente` | lecture complète du dressing < 24 h (`<enligne-regle>`) ; annonce d'un autre site lue active | la grille par défaut |
| `aConfirmer` | lue il y a plus de 24 h (`_vrmAConfirmer`) ; statut inconnu ⇒ jamais « en vente » | sous SON titre « À confirmer · N », jamais mêlé |
| `pasEnLigne` | « toujours chez moi » (`chezMoiProposables`) | groupe REPLIÉ |
| `vendu` | vente PROUVÉE (`lirePreuvesVenteVinted`, `<preuve-vente-regle>`) — gagne sur « en ligne » | groupe « Vendus · N » REPLIÉ |

- Un groupe replié s'ouvre par SON toucher (chevron, `aria-expanded`) ou par un N° tapé qui y désigne un article.
- Dans chaque groupe, l'ordre de `candidatesPour` : l'identité d'abord, la ressemblance ensuite.
- Une carte vendue dit « Vendu sur Vinted — supprime l'annonce Leboncoin » (`ligneVendu`, data-`liaison-vendu-indice`).
- **Relier à un vendu = une question** (`jugerLien` ⇒ `confirmer: ['vendu', …]`, `confirmerVendu`) : « N°13 est vendu
  sur Vinted. Relie seulement si c'est le même article : l'annonce Leboncoin sera à supprimer. » — « Oui, c'est N°13 » /
  « Ne pas relier ». Accepter le prix ne vaut pas accepter « vendu ».
- **Après SON « Oui »** : le geste qui reste, avant l'annonce suivante — « Supprimer l'annonce Leboncoin » (UN plein, le
  geste existant `supprimerLbcAgir`, sa confirmation et le panneau compris), eBay « Retirer l'annonce eBay » (confirmation
  irréversible, route `/api/ebay` `retirer`, garde `__retraitEbayAutoTentes`), Vestiaire « Ouvrir sur Vestiaire ».
  « Plus tard » passe à la suivante (« À retirer ailleurs » la garde). **Rien n'est jamais supprimé seul.**
  Le bouton passe la PORTE du compte de CETTE annonce (`useJugerCibles`, comme « Supprimer » de l'écran Leboncoin) :
  fermée ⇒ éteint d'avance avec la ligne courte (« Extension pas connectée sur ce compte ») ; inventorié dans
  `audit-agir-boutons` (App.jsx : 5 départs).
- La mise en avant (« sûre », un toucher) n'est donnée qu'à un article EN VENTE ; les propositions sous une annonce
  (`propositionsDe`) et le lot n'en proposent que des « en vente ». Jamais un lien posé par ressemblance.
- Les preuves de vente (transactions + bordereaux) ne se lisent que parcours OUVERT (`_liaisonOuverte`, `vendusVoulus`) :
  le calcul de fond (« à relier » de Ma journée, d'Annonces) n'en a pas besoin — mesuré par `budget-vitesse` en CI
  (+455 Ko à la 2ᵉ ouverture de Ma journée sans cette garde), contrôlé par `audit-relier-en-vente` E3/E4.
- Preuves de vente pas lues ⇒ aucune « vendue » inventée, la ligne « Ventes pas encore lues » le dit (`vendusPasLus`).

## Fichiers

`src/relierEnVente.js` (nouveau) · `src/liaisonSites.js` (`articlesDe` horsVente, `jugerLien`, `avant`, `propositionsDe`)
· `src/liaisonDonnees.js` (`pairesVintedLiaison` : `paires` + `horsVente`, `vendusLus`) · `src/liaisonActions.js`
· `src/App.jsx` (`lireAnnoncesVintedEnLigne` rend `aConfirmer`/`infoAConfirmer`, `ACTIONS_LIAISON.supprimerAnnonce`)
· `src/LiaisonSites.jsx` (groupes, question, « à supprimer ») · `src/liaison-sites.css` · i18n `liaisonSites.js` ×5
· `src/nouveautes.js` + `src/nouveautesLangues.js`.

## Preuves

- `scripts/audit-relier-en-vente.cjs` : 28 contrôles, 18 mutations toutes rouges (vendu par défaut, « pas su » = en
  vente, vendus ouverts, sans indice, sans confirmation, « oui au prix » vaut « vendu », mise en avant hors vente,
  proposition vendue, relié seul, horsVente mêlé/perdu, app sans preuves, eBay sans confirmation, écran sans groupes…).
  Rouge sur `origin/main` (module absent) ET rouge (17 ❌) avec la seule règle recopiée dans l'arbre d'avant.
- `scripts/bancs/relier-en-vente.cjs` (base inventée : deux comptes dont un lu il y a 30 h, deux ventes prouvées par
  transaction « Commande finalisée ») : 29/29 à 390 et 1512, clair et sombre — grille en vente seule, « à confirmer » à
  part, « Vendus · 2 » replié, indice sur chaque vendu seulement, question, rien d'écrit avant SA réponse, « Oui » ⇒
  lien + « Supprimer l'annonce Leboncoin », aucune suppression partie, « Plus tard » ⇒ suivante, un article en vente
  relié en un toucher ; contrastes ≥ 4,5, cibles ≥ 44 px, un plein. Pas dans la CI (comme `liaison-sites`).
- Audits voisins verts : `liaison-sites` (117), `traduction`, `quoi-de-neuf`, `coherence`, `boutons-natifs`,
  `ebay-retrait-auto`, `liaison-numero`, `lien-vc`, `meme-photo`, `numeros-partout`, `article-pas-paire`, `icones`.

## Geste de Julien

Aucun.
