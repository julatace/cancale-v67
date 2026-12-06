# 4 déc. 2026 · parite-app (chantier F5) — Leboncoin et Vestiaire comme Vinted dans l'app

Règle (CLAUDE.md §2.11) : l'objet central est l'ARTICLE ; chaque site a les mêmes informations et les mêmes gestes.
Branche `claude/parite-app`. Audit : `node scripts/audit-parite-app.cjs` (`--prouve` joue les 22 mutations).

## Ce qui est fait

| lot | quoi | où |
|---|---|---|
| S | Stats : temps pour vendre, taux de vente, « ce qui part vite » pour Leboncoin et Vestiaire. Date de mise en ligne PAR IDENTITÉ (Leboncoin `itemId` → `publieeLe` ; Vestiaire `productId` → `misEnLigne` exact, jamais la borne basse `vueDepuis`) ; couverture dite (« k datées sur n ») ; classement à 5 ventes datées au moins ; « en ligne » prouvé (sinon `null`). | `src/delaisSites.js`, `src/ecrans/Stats.jsx`, `src/statsPlus.js` |
| M | Messages Leboncoin et Vestiaire : réponses rapides (la règle de Vinted, site passé) et « Traduire » sur l'appareil, sans clé ni serveur. | `src/ecrans/MessagesLeboncoin.jsx`, `src/ecrans/Vestiaire.jsx` |
| D | Douchette : une étiquette Vestiaire (n° de suivi, n° de vente) ouvre SA vente ; titre et N° nu ne désignent rien ; annulée écartée. | `src/douchette.js`, `src/ecrans/Comptabilite.jsx` |
| C | Fiche : vues et favoris d'une annonce Leboncoin / Vestiaire tels que relevés (une lecture ⇒ pas de courbe ; Vestiaire ne donne pas les vues ⇒ « — ») ; jamais une courbe inventée. | `src/courbeAutresSites.js`, `src/natif/CourbeAutreSite.jsx` |
| L | « Tout sur le N° » (la loupe) : les ventes Vestiaire (N° posé par `ventesVcDe`, par identité) et les annonces Leboncoin (`numeroLbcIdentite`) et Vestiaire (`numeroVcIdentite`) de CE N°, leur état par la règle du site ; pas lu ⇒ dit dans les manques ; un toucher mène à l'écran du site. Le titre déjà dans l'en-tête ne se répète pas (comme la ligne Vinted). | `src/rechercheNumero.js`, `src/App.jsx` (`rechercheParNumero`, lecture `numData`), `src/ecrans/Loupe.jsx` |

## Preuves

- `audit-parite-app.cjs` : 40 contrôles ; rouge sur un arbre `git archive origin/main` (L1–L4, L6–L9 rouges) ; 22/22 mutations attrapées.
- Banc `scripts/bancs/recherche-numero.cjs` scénario H (N°70 / 71 au même titre partout : chacun SA vente Vestiaire, SES annonces ;
  toucher ⇒ écran Vestiaire), captures 390 et 1512 regardées. Le banc ouvre maintenant la recherche par Ctrl+K à l'ordinateur
  (la loupe de l'en-tête n'y est plus montrée : 6 rouges d'avant levés).

## Ce qui reste / vu ailleurs

- Banc `recherche-numero` « D : le bloc double est en rouge » : rouge AVANT ce lot — le seuil attend un rouge foncé, le thème
  sombre par défaut rend `#FF7A6E`. Hors de ce chantier (couleurs : R1 style-ile).
- La loupe : les anciennes lignes (Vinted, Leboncoin, eBay, bordereaux, manques) gardent leurs textes en français en dur.
- Une vente Vestiaire « à expédier » n'entre pas dans les porteurs du rouge « deux paires sous ce N° » (`conflitsDeNumeros`) :
  pas changé ici (règle des doublons, décision à prendre avec Julien).
- Favoris par site : côté extension (chantier F6).
